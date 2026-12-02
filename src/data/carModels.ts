import { Platform } from 'react-native';
import { Asset } from 'expo-asset';

export interface CarModelAsset {
  /** Khớp với `Car.id` trong mockData. */
  id: string;
  /** Tên xe nghiệp vụ (Mercedes / BMW / VinFast). */
  carName: string;
  /** Tên mô hình minh họa thực sự được render. */
  modelName: string;
  license: string;
  asset: unknown;
}

/**
 * Ba mô hình glTF mẫu miễn phí (xem assets/models/ATTRIBUTION.md).
 * Đây là mô hình ĐẠI DIỆN — app luôn ghi nhãn "mô hình minh họa" để không
 * gây hiểu nhầm rằng đây là bản dựng chính thức của hãng xe.
 */
export const CAR_MODEL_ASSETS: CarModelAsset[] = [
  {
    id: 'mercedes-c300-amg',
    carName: 'Mercedes-Benz C300 AMG 2025',
    modelName: 'Toy Car (CC0)',
    license: 'CC0 1.0',
    asset: require('../../assets/models/toy_car.glb'),
  },
  {
    id: 'bmw-x5-xdrive40i',
    carName: 'BMW X5 xDrive40i M Sport',
    modelName: 'Car Concept (CC BY 4.0)',
    license: 'CC BY 4.0',
    asset: require('../../assets/models/concept_car.glb'),
  },
  {
    id: 'vinfast-vf8-plus',
    carName: 'VinFast VF8 Plus',
    modelName: 'Cesium Milk Truck (CC BY 4.0)',
    license: 'CC BY 4.0',
    asset: require('../../assets/models/milk_truck.glb'),
  },
];

const FALLBACK = CAR_MODEL_ASSETS[0];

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
