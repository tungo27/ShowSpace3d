import AsyncStorage from '@react-native-async-storage/async-storage';
import * as FileSystem from 'expo-file-system/legacy';
import { Platform } from 'react-native';
import type { CapturedFrame } from '../types';

const SETTINGS_KEY = '@minhtu_showspace_reconstruct_url';
export const RECONSTRUCT_MIN_FRAMES = 8;

/** Web chạy cùng máy với server; điện thoại cần IP LAN của PC cài COLMAP. */
export const DEFAULT_RECONSTRUCT_URL =
  Platform.OS === 'web' ? 'http://localhost:8420' : 'http://192.168.1.10:8420';

export interface ReconstructJob {
  id: string;
  status: 'queued' | 'processing' | 'done' | 'error';
  progress: number;
  message: string;
  modelUrl?: string;
}

export const getReconstructBaseUrl = async (): Promise<string> => {
  try {
    const stored = await AsyncStorage.getItem(SETTINGS_KEY);
    return stored?.trim() || DEFAULT_RECONSTRUCT_URL;
  } catch (error) {
    console.error('[getReconstructBaseUrl] Lỗi đọc cấu hình:', error);
    return DEFAULT_RECONSTRUCT_URL;
  }
};

export const setReconstructBaseUrl = async (url: string): Promise<void> => {
  try {
    await AsyncStorage.setItem(SETTINGS_KEY, url.trim());
  } catch (error) {
    console.error('[setReconstructBaseUrl] Lỗi lưu cấu hình:', error);
  }
};

const normalizeBaseUrl = (url: string): string => url.trim().replace(/\/+$/, '');

export interface ReconstructServerStatus {
  /** Server có đang chạy hay không. */
  online: boolean;
  /** Server chạy VÀ đã cấu hình COLMAP — mới được phép dựng mô hình. */
  ready: boolean;
  note: string;
}

/** Kiểm tra server self-host: vừa đếm kết nối, vừa kiểm tra cấu hình COLMAP. */
export const getReconstructServerStatus = async (
  baseUrl: string
): Promise<ReconstructServerStatus> => {
  try {
    const response = await fetch(`${normalizeBaseUrl(baseUrl)}/health`, {
      method: 'GET',
      headers: { Accept: 'application/json' },
    });
    if (!response.ok) {
      return { online: false, ready: false, note: 'Server không phản hồi.' };
    }
    const data = (await response.json()) as {
      ok?: boolean;
      ready?: boolean;
      note?: string;
    };
    return {
      online: data.ok === true,
      ready: data.ok === true && data.ready === true,
      note: data.note ?? '',
    };
  } catch (error) {
    console.error('[getReconstructServerStatus] Không kết nối được server COLMAP:', error);
    return { online: false, ready: false, note: 'Không kết nối được server.' };
  }
};

/** True chỉ khi server sẵn sàng dựng 3D (đã cấu hình COLMAP_BAT). */
export const checkReconstructServer = async (baseUrl: string): Promise<boolean> => {
  const status = await getReconstructServerStatus(baseUrl);
  return status.ready;
};

const appendFramesToForm = async (form: FormData, frames: CapturedFrame[]): Promise<void> => {
  for (let index = 0; index < frames.length; index += 1) {
    const frame = frames[index];
    const name = `frame_${String(index).padStart(3, '0')}.jpg`;
    if (Platform.OS === 'web') {
      try {
        const response = await fetch(frame.uri);
        const blob = await response.blob();
        form.append('images', blob, name);
      } catch (error) {
        console.error('[appendFramesToForm] Lỗi đọc ảnh trên Web:', error);
      }
    } else {
      form.append('images', {
        uri: frame.uri,
        name,
        type: 'image/jpeg',
      } as unknown as Blob);
    }
  }
};

const wait = (ms: number): Promise<void> =>
  new Promise((resolve) => {
    setTimeout(resolve, ms);
  });

/**
 * Gửi ảnh chụp thật tới server COLMAP tự tải, chờ job xong rồi tải file .glb.
 * Trả về URI file có thể đưa thẳng cho <model-viewer>.
 */
export const reconstructFromFrames = async (
  frames: CapturedFrame[],
  baseUrl: string,
  onProgress?: (job: ReconstructJob) => void
): Promise<string> => {
  const root = normalizeBaseUrl(baseUrl);
  if (!root) throw new Error('Chưa cấu hình địa chỉ server dựng 3D.');

  const form = new FormData();
  await appendFramesToForm(form, frames);

  const startResponse = await fetch(`${root}/api/jobs`, { method: 'POST', body: form });
  if (!startResponse.ok) throw new Error(`Server từ chối nhận ảnh (HTTP ${startResponse.status}).`);
  const started = (await startResponse.json()) as ReconstructJob;
  if (!started?.id) throw new Error('Server không trả về mã công việc.');

  const maxPolls = 240; // 240 * 2s = 8 phút, đủ cho COLMAP CPU trên xe.
  for (let attempt = 0; attempt < maxPolls; attempt += 1) {
    await wait(2000);
    const statusResponse = await fetch(`${root}/api/jobs/${started.id}`);
    if (!statusResponse.ok) throw new Error('Không đọc được tiến độ công việc.');
    const job = (await statusResponse.json()) as ReconstructJob;
    onProgress?.(job);
    if (job.status === 'error') throw new Error(job.message || 'COLMAP dựng mô hình thất bại.');
    if (job.status === 'done') {
      const modelUrl = job.modelUrl ?? `${root}/api/jobs/${started.id}/model.glb`;
      return await downloadModel(modelUrl, started.id);
    }
  }
  throw new Error('Quá thời gian chờ COLMAP. Hãy thử lại với ít ảnh hơn hoặc bật CUDA.');
};

const downloadModel = async (url: string, jobId: string): Promise<string> => {
  if (Platform.OS === 'web') {
    const response = await fetch(url);
    if (!response.ok) throw new Error('Không tải được file .glb.');
    const blob = await response.blob();
    return URL.createObjectURL(blob);
  }
  const baseDir = FileSystem.documentDirectory ?? FileSystem.cacheDirectory;
  if (!baseDir) throw new Error('Thiết bị không có thư mục lưu trữ khả dụng.');
  const target = `${baseDir}models/${jobId}.glb`;
  const folder = `${baseDir}models`;
  const info = await FileSystem.getInfoAsync(folder);
  if (!info.exists) await FileSystem.makeDirectoryAsync(folder, { intermediates: true });
  const result = await FileSystem.downloadAsync(url, target);
  if (result.status !== 200) throw new Error('Không tải được file .glb về thiết bị.');
  return result.uri;
};
