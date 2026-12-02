import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useReducer,
  type ReactNode,
} from 'react';
import type { Booking, BookingStatus } from '../types';
import { loadBookings, normalizeBooking, saveBookings } from '../data/bookingDatabase';

type Action =
  | { type: 'HYDRATE'; list: Booking[] }
  | { type: 'UPDATE_STATUS'; id: string; status: BookingStatus }
  | { type: 'RESCHEDULE'; id: string; date: string; time: string }
  | { type: 'ADD'; item: Booking };

interface BookingState {
  bookings: Booking[];
  hydrated: boolean;
}

const initialState: BookingState = { bookings: [], hydrated: false };

const touch = (item: Booking): Booking => ({ ...item, createdAt: item.createdAt });

const reducer = (state: BookingState, action: Action): BookingState => {
  switch (action.type) {
    case 'HYDRATE':
      return {
        bookings: (action.list ?? [])
          .map((item) => normalizeBooking(item))
          .filter((item): item is Booking => item !== null),
        hydrated: true,
      };
    case 'UPDATE_STATUS':
      return {
        ...state,
        bookings: state.bookings.map((item) =>
          item.id === action.id
            ? touch({ ...item, status: action.status, createdAt: item.createdAt })
            : item
        ),
      };
    case 'RESCHEDULE':
      return {
        ...state,
        bookings: state.bookings.map((item) =>
          item.id === action.id
            ? touch({
                ...item,
                date: action.date,
                time: action.time,
                status: 'rescheduled',
                createdAt: item.createdAt,
              })
            : item
        ),
      };
    case 'ADD': {
      const item = normalizeBooking(action.item);
      if (!item) return state;
      return { ...state, bookings: [item, ...state.bookings] };
    }
    default:
      return state;
  }
};

interface BookingContextValue extends BookingState {
  dispatch: React.Dispatch<Action>;
  counts: { all: number; pending: number; confirmed: number; rejected: number; rescheduled: number };
}

const BookingContext = createContext<BookingContextValue | null>(null);

export const BookingProvider = ({ children }: { children: ReactNode }) => {
  const [state, dispatch] = useReducer(reducer, initialState);

  useEffect(() => {
    let active = true;
    loadBookings()
      .then((list) => {
        if (active) dispatch({ type: 'HYDRATE', list });
      })
      .catch((error) => {
        console.error('[BookingProvider] Lỗi khôi phục lịch đặt:', error);
        if (active) dispatch({ type: 'HYDRATE', list: [] });
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!state.hydrated) return;
    void saveBookings(state.bookings);
  }, [state.hydrated, state.bookings]);

  const counts = useMemo(
    () => ({
      all: state.bookings.length,
      pending: state.bookings.filter((item) => item.status === 'pending').length,
      confirmed: state.bookings.filter((item) => item.status === 'confirmed').length,
      rejected: state.bookings.filter((item) => item.status === 'rejected').length,
      rescheduled: state.bookings.filter((item) => item.status === 'rescheduled').length,
    }),
    [state.bookings]
  );

  const value = useMemo<BookingContextValue>(() => ({ ...state, dispatch, counts }), [state, counts]);

  return <BookingContext.Provider value={value}>{children}</BookingContext.Provider>;
};

export const useBooking = (): BookingContextValue => {
  const context = useContext(BookingContext);
  if (!context) throw new Error('useBooking phải dùng trong BookingProvider');
  return context;
};

/** Nhãn trạng thái dùng chung cho cả 3 chế độ xem lịch. */
export const BOOKING_STATUS_META: Record<
  BookingStatus,
  { label: string; short: string; color: string; tone: 'orange' | 'teal' | 'success' | 'error' }
> = {
  pending: { label: 'Chờ xác nhận', short: 'Chờ', color: '#A8550F', tone: 'orange' },
  confirmed: { label: 'Đã xác nhận', short: 'Xác nhận', color: '#12805C', tone: 'success' },
  rejected: { label: 'Đã từ chối', short: 'Từ chối', color: '#BA1A1A', tone: 'error' },
  rescheduled: { label: 'Đã đổi giờ', short: 'Đổi giờ', color: '#0B6E7E', tone: 'teal' },
};
