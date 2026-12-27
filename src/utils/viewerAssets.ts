import { Platform } from 'react-native';
import * as FileSystem from 'expo-file-system/legacy';
import { downloadAssetAsync, getCarModelAsset, resolveAssetUri } from '../data/carModels';
import { downloadAvatarAssetAsync, getAvatarModelAsset, resolveAvatarAssetUri } from '../data/avatarModels';
import {
  downloadFurnitureAssetAsync,
  getFurnitureModelAsset,
  resolveFurnitureAssetUri,
} from '../data/furnitureModels';
import type { AvatarModelId } from '../types';

const VIEWER_SCRIPT_ASSET = require('../../assets/web/model-viewer.min.txt');
/** Tăng phiên bản cache mỗi khi thay đổi bộ file .glb đóng gói để tránh đọc nhầm file cũ trên iOS/Android. */
const MODEL_CACHE_VERSION = 'v5_human_studio';

let scriptPromise: Promise<string> | null = null;

const hashUri = (value: string): string => {
  let h = 2166136261;
  for (let i = 0; i < value.length; i += 1) {
    h ^= value.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(36);
};

const readBundledGlbAsDataUri = async (uri: string, cacheKey: string): Promise<string> => {
  const baseDir = FileSystem.cacheDirectory ?? FileSystem.documentDirectory ?? '';
  if (!baseDir) return '';
  const safeKey = cacheKey.replace(/[^a-zA-Z0-9_-]/g, '_');
  const target = `${baseDir}showspace_${MODEL_CACHE_VERSION}_${safeKey}_${hashUri(uri)}.glb`;
  const info = await FileSystem.getInfoAsync(target);
  if (!info.exists || (typeof info.size === 'number' && info.size === 0)) {
    if (info.exists) {
      await FileSystem.deleteAsync(target, { idempotent: true });
    }
    await FileSystem.copyAsync({ from: uri, to: target });
  }
  return await toBase64DataUri(target);
};

/**
 * model-viewer.min.js được lưu dưới dạng .txt để Metro coi là asset tĩnh.
 * - Web: fetch URL asset rồi lấy text.
 * - Native: copy asset vào documentDirectory rồi đọc thành chuỗi để nhúng thẳng
 *   vào HTML của WebView (không cần CDN, chạy offline được).
 */
export const getViewerScript = (): Promise<string> => {
  if (scriptPromise) return scriptPromise;
  scriptPromise = (async () => {
    try {
      const uri = Platform.OS === 'web'
        ? resolveAssetUri(VIEWER_SCRIPT_ASSET)
        : await downloadAssetAsync(VIEWER_SCRIPT_ASSET);
      if (!uri) return '';
      if (Platform.OS === 'web') {
        const response = await fetch(uri);
        return await response.text();
      }
      const baseDir = FileSystem.documentDirectory ?? FileSystem.cacheDirectory ?? '';
      if (!baseDir) return '';
      const target = `${baseDir}showspace_model_viewer_${hashUri(uri)}.min.js`;
      const info = await FileSystem.getInfoAsync(target);
      if (!info.exists) {
        await FileSystem.copyAsync({ from: uri, to: target });
      }
      return await FileSystem.readAsStringAsync(target);
    } catch (error) {
      console.error('[getViewerScript] Lỗi nạp model-viewer:', error);
      scriptPromise = null;
      return '';
    }
  })();
  return scriptPromise;
};

/**
 * Chuyển một nguồn model thành URI mà <model-viewer> đọc được.
 * - `sample:<carId>` → file .glb đóng gói trong app.
 * - `avatar:<avatarId>` → file .glb tiếp tân 3D đóng gói trong app.
 * - `furniture:<furnitureId>` → file .glb nội thất 3D đóng gói trong app.
 * - `file://...` (kết quả pipeline COLMAP) → data URI base64 trên native,
 *   blob URL trên Web.
 * - `http(s)://...` / `data:...` → giữ nguyên.
 */
const sourceCache = new Map<string, Promise<string>>();

export const prepareModelSource = (source: string): Promise<string> => {
  const key = source || '__empty__';
  const cached = sourceCache.get(key);
  if (cached) return cached;
  const task = prepareModelSourceInternal(source);
  sourceCache.set(key, task);
  task.catch(() => sourceCache.delete(key));
  return task;
};

/** Xóa cache cho một source cụ thể — gọi khi model URI thay đổi sau reconstruct. */
export const invalidateModelSourceCache = (source: string): void => {
  sourceCache.delete(source || '__empty__');
};

const prepareModelSourceInternal = async (source: string): Promise<string> => {
  try {
    if (!source) return '';
    if (source.startsWith('data:')) return source;

    if (source.startsWith('sample:')) {
      const carId = source.slice('sample:'.length);
      const asset = getCarModelAsset(carId).asset;
      const uri = Platform.OS === 'web' ? resolveAssetUri(asset) : await downloadAssetAsync(asset);
      if (!uri) return '';
      if (Platform.OS === 'web') return uri;
      return await readBundledGlbAsDataUri(uri, `car_${carId || 'sample'}`);
    }

    // avatar:<modelId> — 6 mô hình tiếp tân 3D nội bộ.
    if (source.startsWith('avatar:')) {
      const avatarId = source.slice('avatar:'.length) as AvatarModelId;
      const asset = getAvatarModelAsset(avatarId).asset;
      const uri = Platform.OS === 'web'
        ? resolveAvatarAssetUri(asset)
        : await downloadAvatarAssetAsync(asset);
      if (!uri) return '';
      if (Platform.OS === 'web') return uri;
      return await readBundledGlbAsDataUri(uri, `avatar_${avatarId || 'host'}`);
    }

    // furniture:<furnitureId> — 5 mô hình nội thất & decor 3D nội bộ.
    if (source.startsWith('furniture:')) {
      const furnitureId = source.slice('furniture:'.length);
      const asset = getFurnitureModelAsset(furnitureId).asset;
      const uri = Platform.OS === 'web'
        ? resolveFurnitureAssetUri(asset)
        : await downloadFurnitureAssetAsync(asset);
      if (!uri) return '';
      if (Platform.OS === 'web') return uri;
      return await readBundledGlbAsDataUri(uri, `furniture_${furnitureId || 'lamp'}`);
    }

    if (Platform.OS === 'web') {
      if (source.startsWith('http://') || source.startsWith('https://') || source.startsWith('blob:')) {
        return source;
      }
      const response = await fetch(source);
      const blob = await response.blob();
      return URL.createObjectURL(blob);
    }

    return await toBase64DataUri(source);
  } catch (error) {
    console.error('[prepareModelSource] Lỗi chuẩn bị mô hình 3D:', error);
    return '';
  }
};

const toBase64DataUri = async (uri: string): Promise<string> => {
  const base64 = await FileSystem.readAsStringAsync(uri, {
    encoding: FileSystem.EncodingType.Base64,
  });
  return `data:model/gltf-binary;base64,${base64}`;
};
