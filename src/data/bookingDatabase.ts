import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { Booking, BookingStatus } from '../types';
import { addDays, toDateKey } from '../utils/dateKeys';
import { BUSINESS_NAME } from './mockData';

/** Lịch đặt xem xe thật — lưu trên thiết bị, mirror sang SQLite như các module khác. */
const DB_NAME = 'minhTuShowspace_b15.db';
const TABLE = 'showroom_state';
const KEY = '@minhtu_showspace_bookings_b15';

type SQLiteDatabase = {
  execAsync: (source: string) => Promise<void>;
  runAsync: (source: string, params?: unknown[]) => Promise<unknown>;
  getFirstAsync: <T>(source: string, params?: unknown[]) => Promise<T | null>;
};

let dbPromise: Promise<SQLiteDatabase | null> | null = null;

const getDatabase = async (): Promise<SQLiteDatabase | null> => {
  if (Platform.OS === 'web') return null;
  if (dbPromise) return dbPromise;
  dbPromise = (async () => {
    try {
      const SQLite = await import('expo-sqlite');
      const db = (await SQLite.openDatabaseAsync(DB_NAME)) as unknown as SQLiteDatabase;
      await db.execAsync(
        `CREATE TABLE IF NOT EXISTS ${TABLE} (
           stateKey TEXT PRIMARY KEY NOT NULL,
           payload TEXT NOT NULL,
           updatedAt TEXT NOT NULL
         );`
      );
      return db;
    } catch (error) {
      console.error('[bookingDatabase] Không mở được SQLite:', error);
      return null;
    }
  })();
  return dbPromise;
};

const asString = (value: unknown, fallback: string): string =>
  typeof value === 'string' ? value : fallback;

const STATUSES: BookingStatus[] = ['pending', 'confirmed', 'rejected', 'rescheduled'];

export const normalizeBooking = (value: unknown): Booking | null => {
  if (!value || typeof value !== 'object') return null;
  const item = value as Partial<Booking>;
  const id = asString(item.id, '');
  if (!id) return null;
  const rawStatus = asString(item.status, 'pending') as BookingStatus;
  const rawShowroom = asString(item.showroomName, BUSINESS_NAME);
  return {
    id,
    customerName: asString(item.customerName, 'Khách hàng') || 'Khách hàng',
    phone: asString(item.phone, ''),
    carName: asString(item.carName, 'Mẫu xe chưa xác định'),
    date: asString(item.date, toDateKey(new Date())),
    time: asString(item.time, '10:00'),
    status: STATUSES.includes(rawStatus) ? rawStatus : 'pending',
    note: asString(item.note, ''),
    showroomName: /showspace|hà nội|atelier/i.test(rawShowroom) ? BUSINESS_NAME : rawShowroom,
    createdAt: asString(item.createdAt, new Date().toISOString()),
  };
};

/** Dữ liệu mẫu có thật ngày tháng tương đối để 3 chế độ xem luôn có dữ liệu. */
export const createSeedBookings = (): Booking[] => {
  const now = new Date();
  const rows: Array<[number, string, string, string, string, BookingStatus, string]> = [
    [-2, 'Nguyễn Văn An', '0905123456', 'BMW M8 Competition 2020', '09:30', 'confirmed', 'Muốn xem nội thất và thử lái.'],
    [-1, 'Trần Thị Bình', '0912345678', 'BMW X5 xDrive40i M Sport', '14:00', 'pending', 'Đi cùng gia đình, cần chỗ đậu xe.'],
    [0, 'Lê Hoàng Minh', '0988123456', 'VinFast VF8 Plus', '10:00', 'pending', 'Quan tâm phiên bản pin và sạc nhanh.'],
    [0, 'Phạm Thúy Hà', '0933456789', 'BMW M8 Competition 2020', '16:30', 'confirmed', 'Chụp ảnh showroom 3D cùng xe.'],
    [1, 'Hoàng Đức Tú', '0977654321', 'BMW X5 xDrive40i M Sport', '08:30', 'rescheduled', 'Đổi từ 15h hôm trước sang sáng nay.'],
    [1, 'Ngô Minh Tú', '0988666888', 'VinFast VF8 Plus', '15:00', 'pending', 'Gặp đại lý để ký hợp đồng.'],
    [2, 'Vũ Quang Huy', '0966123456', 'BMW M8 Competition 2020', '11:00', 'rejected', 'Khách báo bận, hẹn lại tuần sau.'],
    [3, 'Đặng Thu Trang', '0944234567', 'BMW X5 xDrive40i M Sport', '13:30', 'confirmed', 'Muốn xem gói bảo hành mở rộng.'],
    [5, 'Bùi Văn Long', '0999123456', 'VinFast VF8 Plus', '09:00', 'pending', 'Tư vấn màu xe và thời gian giao.'],
    [8, 'Cao Thị Mai', '0922334455', 'BMW M8 Competition 2020', '17:00', 'pending', 'Đặt lịch xem cuối tuần.'],
    [14, 'Dương Văn Sơn', '0917888999', 'BMW X5 xDrive40i M Sport', '10:30', 'pending', 'Khách VIP, cần tiếp tân ảo hỗ trợ.'],
  ];
  return rows.map((row, index) => ({
    id: `booking-seed-${index + 1}`,
    customerName: row[1],
    phone: row[2],
    carName: row[3],
    date: toDateKey(addDays(now, row[0])),
    time: row[4],
    status: row[5],
    note: row[6],
    showroomName: BUSINESS_NAME,
    createdAt: new Date(now.getTime() - (index + 1) * 3600_000).toISOString(),
  }));
};

export const loadBookings = async (): Promise<Booking[]> => {
  try {
    let raw: string | null = null;
    const db = await getDatabase();
    if (db) {
      const row = await db.getFirstAsync<{ payload: string }>(
        `SELECT payload FROM ${TABLE} WHERE stateKey = ? LIMIT 1;`,
        ['bookings']
      );
      raw = row?.payload ?? null;
    }
    if (!raw) raw = await AsyncStorage.getItem(KEY);
    if (!raw) return createSeedBookings();
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return createSeedBookings();
    const list = parsed.map(normalizeBooking).filter((item): item is Booking => item !== null);
    return list.length > 0 ? list : createSeedBookings();
  } catch (error) {
    console.error('[loadBookings] Lỗi đọc lịch đặt:', error);
    return createSeedBookings();
  }
};

export const saveBookings = async (list: Booking[]): Promise<void> => {
  const payload = JSON.stringify(list);
  try {
    await AsyncStorage.setItem(KEY, payload);
  } catch (error) {
    console.error('[saveBookings] Lỗi ghi AsyncStorage:', error);
  }
  try {
    const db = await getDatabase();
    if (!db) return;
    await db.runAsync(
      `INSERT INTO ${TABLE} (stateKey, payload, updatedAt) VALUES (?, ?, ?)
       ON CONFLICT(stateKey) DO UPDATE SET payload = excluded.payload, updatedAt = excluded.updatedAt;`,
      ['bookings', payload, new Date().toISOString()]
    );
  } catch (error) {
    console.error('[saveBookings] Lỗi ghi SQLite:', error);
  }
};
