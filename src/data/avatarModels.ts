import { Platform } from 'react-native';
import { Asset } from 'expo-asset';
import type { AvatarModelId } from '../types';

export interface AvatarModelAsset {
  id: AvatarModelId;
  label: string;
  modelName: string;
  license: string;
  asset: unknown;
}

/**
 * Hai mô hình người nội bộ (xem assets/models/ATTRIBUTION.md) dùng để render
 * tiếp tân ảo bằng <model-viewer> thật — không tải từ CDN.
 */
export const AVATAR_MODEL_ASSETS: AvatarModelAsset[] = [
  {
    id: 'host',
    label: 'Tiếp tân chính',
    modelName: 'Cesium Man (CC BY 4.0)',
    license: 'CC BY 4.0',
    asset: require('../../assets/models/avatar_host.glb'),
  },
  {
    id: 'guide',
    label: 'Hướng dẫn viên',
    modelName: 'Rigged Figure (CC0)',
    license: 'CC0 1.0',
    asset: require('../../assets/models/avatar_guide.glb'),
  },
];

export const getAvatarModelAsset = (id?: AvatarModelId | null): AvatarModelAsset =>
  AVATAR_MODEL_ASSETS.find((item) => item.id === id) ?? AVATAR_MODEL_ASSETS[0];

export const resolveAvatarAssetUri = (asset: unknown): string => {
  try {
    const instance = Asset.fromModule(asset as number);
    return instance.localUri || instance.uri || '';
  } catch (error) {
    console.error('[resolveAvatarAssetUri] Lỗi lấy URI avatar:', error);
    return '';
  }
};

export const downloadAvatarAssetAsync = async (asset: unknown): Promise<string> => {
  try {
    const instance = Asset.fromModule(asset as number);
    if (Platform.OS !== 'web' && !instance.localUri) await instance.downloadAsync();
    return instance.localUri || instance.uri || '';
  } catch (error) {
    console.error('[downloadAvatarAssetAsync] Lỗi tải avatar:', error);
    return '';
  }
};
