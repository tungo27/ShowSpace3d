import { Platform, type ImageSourcePropType } from 'react-native';
import { Asset } from 'expo-asset';
import { getCarStudioImage } from './showroomImages';

export interface CarModelAsset {
  /** Khớp với `Car.id` trong mockData. */
  id: string;
  /** Tên xe nghiệp vụ (Mercedes / BMW / VinFast / Porsche). */
  carName: string;
  /** Tên mô hình 3D thực sự được render. */
  modelName: string;
  license: string;
  /** Góc camera mặc định đẹp nhất cho từng mẫu xe. */
  defaultOrbit: string;
  /** Ảnh chụp studio thực tế dùng làm poster tải nhanh / fallback sắc nét. */
  posterImage: ImageSourcePropType;
  asset: unknown;
}

// 5 mô hình XE 3D THẬT (glTF 2.0 PBR .glb nội bộ — không trùng lặp, không vẽ 2D).
// Xem assets/models/ATTRIBUTION.md.
const REAL_MERCEDES_SEDAN = require('../../assets/models/mercedes_sedan.glb');
const REAL_CONCEPT_CAR = require('../../assets/models/concept_car.glb');
const REAL_ELECTRIC_SUV = require('../../assets/models/electric_suv.glb');
const REAL_BMW_M8 = require('../../assets/models/bmw_m8_2020.glb');
const REAL_SPORTS_GT = require('../../assets/models/sports_gt.glb');

/**
 * Mỗi mẫu xe trong danh mục được gắn với một mô hình 3D `.glb` PBR thật riêng biệt
 * cùng ảnh studio thực tế làm poster. App vẫn gắn nhãn nguồn/giấy phép trung thực.
 */
export const CAR_MODEL_ASSETS: CarModelAsset[] = [
  {
    id: 'mercedes-c300-amg',
    carName: 'Mercedes-Benz C300 AMG 2025',
    modelName: 'Luxury Sport Sedan 3D (Real GLB)',
    license: 'CC BY 4.0',
    defaultOrbit: '42deg 74deg auto',
    posterImage: getCarStudioImage('mercedes-c300-amg'),
    asset: REAL_MERCEDES_SEDAN,
  },
  {
    id: 'bmw-x5-xdrive40i',
    carName: 'BMW X5 xDrive40i M Sport',
    modelName: 'Car Concept PBR (Khronos)',
    license: 'CC BY 4.0',
    defaultOrbit: '38deg 74deg auto',
    posterImage: getCarStudioImage('bmw-x5-xdrive40i'),
    asset: REAL_CONCEPT_CAR,
  },
  {
    id: 'vinfast-vf8-plus',
    carName: 'VinFast VF8 Plus',
    modelName: 'Electric Concept 037 (CC0)',
    license: 'CC0 1.0',
    defaultOrbit: '40deg 74deg auto',
    posterImage: getCarStudioImage('vinfast-vf8-plus'),
    asset: REAL_ELECTRIC_SUV,
  },
  {
    id: 'bmw-m8-2020',
    carName: 'BMW M8 Competition 2020',
    modelName: 'BMW M8 2020 (Real GLB)',
    license: 'CC BY 4.0',
    defaultOrbit: '45deg 74deg auto',
    posterImage: getCarStudioImage('bmw-m8-2020'),
    asset: REAL_BMW_M8,
  },
  {
    id: 'porsche-cayenne-gts',
    carName: 'Porsche Cayenne GTS 2025',
    modelName: 'Italian Sports GT 3D (Real GLB)',
    license: 'CC BY 4.0',
    defaultOrbit: '42deg 74deg auto',
    posterImage: getCarStudioImage('porsche-cayenne-gts'),
    asset: REAL_SPORTS_GT,
  },
  {
    id: 'mercedes-e300-amg',
    carName: 'Mercedes-Benz E300 AMG Line 2025',
    modelName: 'Executive Sport Sedan 3D (Real GLB)',
    license: 'CC BY 4.0',
    defaultOrbit: '-38deg 75deg auto',
    posterImage: getCarStudioImage('mercedes-e300-amg'),
    asset: REAL_MERCEDES_SEDAN,
  },
  {
    id: 'porsche-911-carrera',
    carName: 'Porsche 911 Carrera S 2025',
    modelName: 'Grand Tourer Coupe 3D (Real GLB)',
    license: 'CC BY 4.0',
    defaultOrbit: '-44deg 72deg auto',
    posterImage: getCarStudioImage('porsche-911-carrera'),
    asset: REAL_SPORTS_GT,
  },
  {
    id: 'vinfast-vf9-plus',
    carName: 'VinFast VF9 Plus Flagship',
    modelName: 'Electric Flagship SUV 3D (Real GLB)',
    license: 'CC0 1.0',
    defaultOrbit: '-40deg 74deg auto',
    posterImage: getCarStudioImage('vinfast-vf9-plus'),
    asset: REAL_ELECTRIC_SUV,
  },
];

const FALLBACK =
  CAR_MODEL_ASSETS.find((item) => item.id === 'bmw-m8-2020') ?? CAR_MODEL_ASSETS[0];

export const getCarModelAsset = (carId?: string | null): CarModelAsset =>
  CAR_MODEL_ASSETS.find((item) => item.id === carId) ?? FALLBACK;

/**
 * Lấy URI mà Metro đã đăng ký cho một asset tĩnh (.glb / .txt).
 * Dùng `expo-asset` thay vì `Image.resolveAssetSource` vì react-native-web
 * không export hàm đó (xem [BUG-020] trong history.md).
 */
export const resolveAssetUri = (asset: unknown): string => {
  try {
    const instance = Asset.fromModule(asset as number);
    return instance.localUri || instance.uri || '';
  } catch (error) {
    console.error('[resolveAssetUri] Không lấy được URI asset:', error);
    return '';
  }
};

/**
 * Đảm bảo asset có sẵn tại một URI đọc được bằng FileSystem trên native.
 * Trên Web, URI Metro đã dùng được trực tiếp nên không cần tải về máy.
 */
export const downloadAssetAsync = async (asset: unknown): Promise<string> => {
  try {
    const instance = Asset.fromModule(asset as number);
    if (Platform.OS !== 'web' && !instance.localUri) {
      await instance.downloadAsync();
    }
    return instance.localUri || instance.uri || '';
  } catch (error) {
    console.error('[downloadAssetAsync] Không tải được asset:', error);
    return '';
  }
};
