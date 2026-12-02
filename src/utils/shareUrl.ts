import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';

/**
 * Link chia sẻ THẬT — trỏ tới trình xem 3D chạy trên máy chủ/app đang dùng.
 * Không còn domain giả `showspace.vn`. Có thể đổi base URL trong Hồ sơ DN
 * (lưu tại AsyncStorage) để dùng IP LAN khi chạy trên điện thoại.
 */
const SHARE_BASE_KEY = '@minhtu_showspace_share_base';

const webOrigin =
  Platform.OS === 'web' && typeof window !== 'undefined' ? window.location.origin : '';

const DEFAULT_BASE = webOrigin || 'http://192.168.1.10:19006';

let currentBase = DEFAULT_BASE.replace(/\/+$/, '');

/** Đọc base URL đã cấu hình — gọi một lần lúc khởi động app. */
export const configureShareBase = async (): Promise<void> => {
  try {
    const stored = await AsyncStorage.getItem(SHARE_BASE_KEY);
    if (stored?.trim()) currentBase = stored.trim().replace(/\/+$/, '');
  } catch (error) {
    console.error('[configureShareBase] Lỗi đọc cấu hình:', error);
  }
};

/** Lưu base URL mới (IP LAN / domain thật) để QR và link dùng ngay. */
export const setShareBaseUrl = async (url: string): Promise<void> => {
  const clean = url.trim().replace(/\/+$/, '');
  if (!clean) return;
  currentBase = clean;
  try {
    await AsyncStorage.setItem(SHARE_BASE_KEY, clean);
  } catch (error) {
    console.error('[setShareBaseUrl] Lỗi lưu cấu hình:', error);
  }
};

export const getShareBaseUrl = (): string => currentBase;

/** Đường dẫn trình xem công khai: <base>/v/<slug>. */
export const buildShowroomShareUrl = (slugOrId: string): string =>
  `${currentBase}/v/${encodeURIComponent(slugOrId || 'showroom')}`;

export const OWNER_PROFILE_SHARE_URL = (): string => `${currentBase}/ngominh-tu`;
