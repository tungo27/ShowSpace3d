import { Platform } from 'react-native';
import { Asset } from 'expo-asset';

export interface FurnitureModelAsset {
  /** Khớp với `FurnitureItem.id` trong FURNITURE_CATALOG. */
  id: string;
  name: string;
  modelName: string;
  license: string;
  cameraOrbit: string;
  asset: unknown;
}

const LAMP_GLB = require('../../assets/models/furniture_lamp.glb');
const SHELF_GLB = require('../../assets/models/furniture_shelf.glb');
const TURNTABLE_GLB = require('../../assets/models/furniture_turntable.glb');
const LED_BACKDROP_GLB = require('../../assets/models/furniture_led_backdrop.glb');
const LOGO_PILLAR_GLB = require('../../assets/models/furniture_logo_pillar.glb');

/**
 * 5 mô hình 3D glTF PBR thật (.glb) tương ứng từng hạng mục nội thất & decor
 * trong Step 6 — thay cho khung hình chữ nhật 2D trước đây.
 */
export const FURNITURE_MODEL_ASSETS: FurnitureModelAsset[] = [
  {
    id: 'track-rail-ceiling',
    name: 'Đèn Track Rail Ceiling 360°',
    modelName: 'Anisotropy Barn Lamp (PBR)',
    license: 'CC0 1.0',
    cameraOrbit: '35deg 70deg auto',
    asset: LAMP_GLB,
  },
  {
    id: 'accessory-shelf',
    name: 'Kệ Trưng Bày Mâm & Phụ Kiện',
    modelName: 'ShowSpace 4-Tier Alloy Rack',
    license: 'ShowSpace PBR',
    cameraOrbit: '28deg 76deg auto',
    asset: SHELF_GLB,
  },
  {
    id: 'turntable-4m',
    name: 'Bục Xoay Điện Ø4m Tải Trọng 2.5T',
    modelName: 'ShowSpace Electric Turntable Ø4m',
    license: 'ShowSpace PBR',
    cameraOrbit: '35deg 62deg auto',
    asset: TURNTABLE_GLB,
  },
  {
    id: 'led-backdrop',
    name: 'Backdrop LED Wall Thương Hiệu',
    modelName: 'ShowSpace P2.5 LED Video Wall',
    license: 'ShowSpace PBR',
    cameraOrbit: '18deg 78deg auto',
    asset: LED_BACKDROP_GLB,
  },
  {
    id: 'logo-pillar',
    name: 'Trụ Logo Showroom Inox',
    modelName: 'ShowSpace Inox 304 Monolith Pillar',
    license: 'ShowSpace PBR',
    cameraOrbit: '24deg 78deg auto',
    asset: LOGO_PILLAR_GLB,
  },
];

export const getFurnitureModelAsset = (id?: string | null): FurnitureModelAsset =>
  FURNITURE_MODEL_ASSETS.find((item) => item.id === id) ?? FURNITURE_MODEL_ASSETS[0];

export const resolveFurnitureAssetUri = (asset: unknown): string => {
  try {
    const instance = Asset.fromModule(asset as number);
    return instance.localUri || instance.uri || '';
  } catch (error) {
    console.error('[resolveFurnitureAssetUri] Lỗi lấy URI nội thất 3D:', error);
    return '';
  }
};

export const downloadFurnitureAssetAsync = async (asset: unknown): Promise<string> => {
  try {
    const instance = Asset.fromModule(asset as number);
    if (Platform.OS !== 'web' && !instance.localUri) {
      await instance.downloadAsync();
    }
    return instance.localUri || instance.uri || '';
  } catch (error) {
    console.error('[downloadFurnitureAssetAsync] Lỗi tải nội thất 3D:', error);
    return '';
  }
};
