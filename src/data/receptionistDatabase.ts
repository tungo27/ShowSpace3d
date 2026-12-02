import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { Receptionist } from '../types';
import { normalizeReceptionist } from './receptionistAvatars';

/** Lưu trữ kép cho tiếp tân ảo: SQLite trên native, AsyncStorage mirror. */
const DB_NAME = 'minhTuShowspace_b15.db';
const TABLE = 'showroom_state';
const KEY = '@minhtu_showspace_receptionists_b15';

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
      console.error('[receptionistDatabase] Không mở được SQLite:', error);
      return null;
    }
  })();
  return dbPromise;
};

export const loadReceptionists = async (): Promise<Receptionist[]> => {
  try {
    let raw: string | null = null;
    const db = await getDatabase();
    if (db) {
      const row = await db.getFirstAsync<{ payload: string }>(
        `SELECT payload FROM ${TABLE} WHERE stateKey = ? LIMIT 1;`,
        ['receptionists']
      );
      raw = row?.payload ?? null;
    }
    if (!raw) raw = await AsyncStorage.getItem(KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .map((item) => normalizeReceptionist(item))
      .filter((item): item is Receptionist => item !== null);
  } catch (error) {
    console.error('[loadReceptionists] Lỗi đọc danh sách tiếp tân:', error);
    return [];
  }
};

export const saveReceptionists = async (list: Receptionist[]): Promise<void> => {
  const payload = JSON.stringify(list);
  try {
    await AsyncStorage.setItem(KEY, payload);
  } catch (error) {
    console.error('[saveReceptionists] Lỗi ghi AsyncStorage:', error);
  }
  try {
    const db = await getDatabase();
    if (!db) return;
    await db.runAsync(
      `INSERT INTO ${TABLE} (stateKey, payload, updatedAt) VALUES (?, ?, ?)
       ON CONFLICT(stateKey) DO UPDATE SET payload = excluded.payload, updatedAt = excluded.updatedAt;`,
      ['receptionists', payload, new Date().toISOString()]
    );
  } catch (error) {
    console.error('[saveReceptionists] Lỗi ghi SQLite:', error);
  }
};
