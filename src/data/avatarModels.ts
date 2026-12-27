import { Platform, type ImageSourcePropType } from 'react-native';
import { Asset } from 'expo-asset';
import type { AvatarModelId } from '../types';

export interface AvatarModelAsset {
  id: AvatarModelId;
  label: string;
  modelName: string;
  license: string;
  cameraOrbit: string;
  /** Ảnh người thật gốc dùng để dựng mô hình 3D. */
  photoImage: ImageSourcePropType;
  asset: unknown;
}

const MC_NAM_PHOTO = require('../../assets/images/host_mc_nam.jpg');
const NU_LUXURY_PHOTO = require('../../assets/images/host_nu_luxury.jpg');
const NAM_NHIETHUYET_PHOTO = require('../../assets/images/host_nam_nhiethuyet.jpg');

const MC_NAM_GLB = require('../../assets/models/avatar_mc_nam_3d.glb');
const NU_LUXURY_GLB = require('../../assets/models/avatar_nu_luxury_3d.glb');
const NAM_NHIETHUYET_GLB = require('../../assets/models/avatar_nam_nhiethuyet_3d.glb');

/**
 * Mô hình 3D tiếp tân được dựng trực tiếp từ ảnh người thật Việt Nam —
 * không còn mô hình robot hay nhân vật hoạt hình.
 */
export const AVATAR_MODEL_ASSETS: AvatarModelAsset[] = [
  {
    id: 'host',
    label: 'Minh Khang • MC Nam truyền cảm',
    modelName: 'Mô hình 3D từ ảnh thật',
    license: 'Photo-to-3D',
    cameraOrbit: '8deg 84deg auto',
    photoImage: MC_NAM_PHOTO,
    asset: MC_NAM_GLB,
  },
  {
    id: 'luma',
    label: 'Thanh Thảo • Tiếp tân cao cấp',
    modelName: 'Mô hình 3D từ ảnh thật',
    license: 'Photo-to-3D',
    cameraOrbit: '8deg 84deg auto',
    photoImage: NU_LUXURY_PHOTO,
    asset: NU_LUXURY_GLB,
  },
  {
    id: 'guide',
    label: 'Hoàng Nam • Tư vấn nhiệt huyết',
    modelName: 'Mô hình 3D từ ảnh thật',
    license: 'Photo-to-3D',
    cameraOrbit: '8deg 84deg auto',
    photoImage: NAM_NHIETHUYET_PHOTO,
    asset: NAM_NHIETHUYET_GLB,
  },
  {
    id: 'atlas',
    label: 'Hoàng Nam • Tư vấn nhiệt huyết',
    modelName: 'Mô hình 3D từ ảnh thật',
    license: 'Photo-to-3D',
    cameraOrbit: '8deg 84deg auto',
    photoImage: NAM_NHIETHUYET_PHOTO,
    asset: NAM_NHIETHUYET_GLB,
  },
  {
    id: 'nova',
    label: 'Thanh Thảo • Tiếp tân cao cấp',
    modelName: 'Mô hình 3D từ ảnh thật',
    license: 'Photo-to-3D',
    cameraOrbit: '8deg 84deg auto',
    photoImage: NU_LUXURY_PHOTO,
    asset: NU_LUXURY_GLB,
  },
  {
    id: 'echo',
    label: 'Minh Khang • MC Nam truyền cảm',
    modelName: 'Mô hình 3D từ ảnh thật',
    license: 'Photo-to-3D',
    cameraOrbit: '8deg 84deg auto',
    photoImage: MC_NAM_PHOTO,
    asset: MC_NAM_GLB,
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
