import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { PublishedShowroom, Showroom } from '../types';

/**
 * Lưu trữ kép (dual storage) theo ràng buộc của dự án:
 * - iOS / Android: expo-sqlite (`minhTuShowspace_b15.db`)
 * - Web: AsyncStorage (localStorage)
 * - Luôn mirror sang AsyncStorage để có bản dự phòng.
 * Mọi thao tác đều bọc try-catch và chỉ ghi log kỹ thuật, không ném lỗi ra UI.
 */
const DB_NAME = 'minhTuShowspace_b15.db';
const DRAFT_KEY = '@minhtu_showspace_b15_draft';
const PUBLISHED_KEY = '@minhtu_showspace_b15_published';
const TABLE = 'showroom_state';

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
      // Import động để Web không phải khởi tạo WASM worker khi không cần.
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
      console.error('[getDatabase] Lỗi khởi tạo SQLite, dùng AsyncStorage:', error);
      return null;
    }
  })();

  return dbPromise;
};

const writeRow = async (stateKey: string, payload: string): Promise<void> => {
  const db = await getDatabase();
  if (!db) return;
  try {
    await db.runAsync(
      `INSERT INTO ${TABLE} (stateKey, payload, updatedAt)
       VALUES (?, ?, ?)
       ON CONFLICT(stateKey) DO UPDATE SET payload = excluded.payload, updatedAt = excluded.updatedAt;`,
      [stateKey, payload, new Date().toISOString()]
    );
  } catch (error) {
    console.error('[writeRow] Lỗi ghi SQLite:', error);
  }
};

const readRow = async (stateKey: string): Promise<string | null> => {
  const db = await getDatabase();
  if (!db) return null;
  try {
    const row = await db.getFirstAsync<{ payload: string }>(
      `SELECT payload FROM ${TABLE} WHERE stateKey = ? LIMIT 1;`,
      [stateKey]
    );
    return row?.payload ?? null;
  } catch (error) {
    console.error('[readRow] Lỗi đọc SQLite:', error);
    return null;
  }
};

export const saveDraft = async (showroom: Showroom): Promise<void> => {
  const payload = JSON.stringify(showroom);
  try {
    await AsyncStorage.setItem(DRAFT_KEY, payload);
  } catch (error) {
    console.error('[saveDraft] Lỗi ghi AsyncStorage:', error);
  }
  await writeRow('draft', payload);
};

export const loadDraft = async (): Promise<Showroom | null> => {
  try {
    const sqlitePayload = await readRow('draft');
    if (sqlitePayload) return JSON.parse(sqlitePayload) as Showroom;

    const stored = await AsyncStorage.getItem(DRAFT_KEY);
    if (!stored) return null;
    return JSON.parse(stored) as Showroom;
  } catch (error) {
    console.error('[loadDraft] Lỗi đọc bản nháp:', error);
    return null;
  }
};

export const savePublished = async (list: PublishedShowroom[]): Promise<void> => {
  const payload = JSON.stringify(list);
  try {
    await AsyncStorage.setItem(PUBLISHED_KEY, payload);
  } catch (error) {
    console.error('[savePublished] Lỗi ghi AsyncStorage:', error);
  }
  await writeRow('published', payload);
};

export const loadPublished = async (): Promise<PublishedShowroom[]> => {
  try {
    const sqlitePayload = await readRow('published');
    if (sqlitePayload) return JSON.parse(sqlitePayload) as PublishedShowroom[];

    const stored = await AsyncStorage.getItem(PUBLISHED_KEY);
    if (!stored) return [];
    return JSON.parse(stored) as PublishedShowroom[];
  } catch (error) {
    console.error('[loadPublished] Lỗi đọc showroom đã xuất bản:', error);
    return [];
  }
};

export const clearDraftStorage = async (): Promise<void> => {
  try {
    await AsyncStorage.removeItem(DRAFT_KEY);
    await writeRow('draft', JSON.stringify(null));
  } catch (error) {
    console.error('[clearDraftStorage] Lỗi xóa bản nháp:', error);
  }
};
