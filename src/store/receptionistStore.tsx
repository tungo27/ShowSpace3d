import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useReducer,
  type ReactNode,
} from 'react';
import type { Receptionist } from '../types';
import { loadReceptionists, saveReceptionists } from '../data/receptionistDatabase';
import { createReceptionist, normalizeReceptionist } from '../data/receptionistAvatars';

type Action =
  | { type: 'HYDRATE'; list: Receptionist[] }
  | { type: 'UPSERT'; item: Receptionist }
  | { type: 'REMOVE'; id: string }
  | { type: 'SET_ATTACHED'; id: string; showroomId: string | null };

interface ReceptionistState {
  receptionists: Receptionist[];
  hydrated: boolean;
}

const initialState: ReceptionistState = { receptionists: [], hydrated: false };

const reducer = (state: ReceptionistState, action: Action): ReceptionistState => {
  switch (action.type) {
    case 'HYDRATE': {
      const loaded = (action.list ?? [])
        .map((item) => normalizeReceptionist(item))
        .filter((item): item is Receptionist => item !== null);
      if (loaded.length > 0) return { receptionists: loaded, hydrated: true };
      // Lần đầu mở app: có sẵn một tiếp tân mẫu đứng ở cửa showroom.
      const seed = createReceptionist('host');
      return { receptionists: [{ ...seed, published: true }], hydrated: true };
    }
    case 'UPSERT': {
      const item = normalizeReceptionist(action.item);
      if (!item) return state;
      const exists = state.receptionists.some((entry) => entry.id === item.id);
      return {
        ...state,
        receptionists: exists
          ? state.receptionists.map((entry) => (entry.id === item.id ? item : entry))
          : [item, ...state.receptionists],
      };
    }
    case 'REMOVE':
      return {
        ...state,
        receptionists: state.receptionists.filter((entry) => entry.id !== action.id),
      };
    case 'SET_ATTACHED':
      return {
        ...state,
        receptionists: state.receptionists.map((entry) =>
          entry.id === action.id
            ? {
                ...entry,
                attachedToShowroomId: action.showroomId,
                published: action.showroomId !== null,
                updatedAt: new Date().toISOString(),
              }
            : action.showroomId !== null && entry.attachedToShowroomId === action.showroomId
            ? { ...entry, attachedToShowroomId: null, published: false }
            : entry
        ),
      };
    default:
      return state;
  }
};

interface ReceptionistContextValue extends ReceptionistState {
  dispatch: React.Dispatch<Action>;
  getById: (id?: string | null) => Receptionist | null;
  getAttachedTo: (showroomId?: string | null) => Receptionist | null;
}

const ReceptionistContext = createContext<ReceptionistContextValue | null>(null);

export const ReceptionistProvider = ({ children }: { children: ReactNode }) => {
  const [state, dispatch] = useReducer(reducer, initialState);

  useEffect(() => {
    let active = true;
    loadReceptionists()
      .then((list) => {
        if (active) dispatch({ type: 'HYDRATE', list });
      })
      .catch((error) => {
        console.error('[ReceptionistProvider] Lỗi khôi phục:', error);
        if (active) dispatch({ type: 'HYDRATE', list: [] });
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!state.hydrated) return;
    void saveReceptionists(state.receptionists);
  }, [state.hydrated, state.receptionists]);

  const getById = useCallback(
    (id?: string | null) => (id ? state.receptionists.find((item) => item.id === id) ?? null : null),
    [state.receptionists]
  );

  const getAttachedTo = useCallback(
    (showroomId?: string | null) =>
      showroomId
        ? state.receptionists.find((item) => item.attachedToShowroomId === showroomId && item.published) ?? null
        : null,
    [state.receptionists]
  );

  const value = useMemo<ReceptionistContextValue>(
    () => ({ ...state, dispatch, getById, getAttachedTo }),
    [state, getById, getAttachedTo]
  );

  return <ReceptionistContext.Provider value={value}>{children}</ReceptionistContext.Provider>;
};

export const useReceptionist = (): ReceptionistContextValue => {
  const context = useContext(ReceptionistContext);
  if (!context) throw new Error('useReceptionist phải dùng trong ReceptionistProvider');
  return context;
};
