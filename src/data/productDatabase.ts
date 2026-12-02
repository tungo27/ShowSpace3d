import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { Product3D } from '../types';

/**
 * Lưu trữ kép cho Thư viện sản phẩm 3D:
 * - iOS / Android: expo-sqlite (`minhTuShowspace_b15.db`, bảng `product_state`)
 * - Web: AsyncStorage (localStorage)
 * - Luôn mirror AsyncStorage để có bản dự phòng.
 */
const DB_NAME = 'minhTuShowspace_b15.db';
const PRODUCTS_KEY = '@minhtu_showspace_products_v1';
const TABLE = 'product_state';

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
      console.error('[productDatabase] Lỗi khởi tạo SQLite, dùng AsyncStorage:', error);
      return null;
    }
  })();

  return dbPromise;
};

const writeRow = async (payload: string): Promise<void> => {
  const db = await getDatabase();
  if (!db) return;
  try {
    await db.runAsync(
      `INSERT INTO ${TABLE} (stateKey, payload, updatedAt)
       VALUES (?, ?, ?)
       ON CONFLICT(stateKey) DO UPDATE SET payload = excluded.payload, updatedAt = excluded.updatedAt;`,
      ['products', payload, new Date().toISOString()]
    );
  } catch (error) {
    console.error('[productDatabase] Lỗi ghi SQLite:', error);
  }
};

const readRow = async (): Promise<string | null> => {
  const db = await getDatabase();
  if (!db) return null;
  try {
    const row = await db.getFirstAsync<{ payload: string }>(
      `SELECT payload FROM ${TABLE} WHERE stateKey = ? LIMIT 1;`,
      ['products']
    );
    return row?.payload ?? null;
  } catch (error) {
    console.error('[productDatabase] Lỗi đọc SQLite:', error);
    return null;
  }
};

export const saveProducts = async (products: Product3D[]): Promise<void> => {
  const payload = JSON.stringify(products);
  try {
    await AsyncStorage.setItem(PRODUCTS_KEY, payload);
  } catch (error) {
    console.error('[saveProducts] Lỗi ghi AsyncStorage:', error);
  }
  await writeRow(payload);
};

export const loadProducts = async (): Promise<Product3D[] | null> => {
  try {
    const sqlitePayload = await readRow();
    if (sqlitePayload) return JSON.parse(sqlitePayload) as Product3D[];

    const stored = await AsyncStorage.getItem(PRODUCTS_KEY);
    if (!stored) return null;
    return JSON.parse(stored) as Product3D[];
  } catch (error) {
    console.error('[loadProducts] Lỗi đọc thư viện sản phẩm:', error);
    return null;
  }
};
