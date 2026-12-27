import type { Product3D, ProcessingStep } from '../types';
import { MOCK_CARS, PROCESSING_STEPS } from './mockData';

/**
 * Danh mục sản phẩm 3D khởi tạo cho doanh nghiệp.
 * Đây là dữ liệu thật của thư viện: mỗi sản phẩm có kích thước, diện tích
 * chiếm chỗ và mô hình 3D riêng; người dùng có thể thêm sản phẩm mới từ
 * ảnh chụp/upload ở màn hình ProductScan.
 */
export const AREA_LIMIT_M2 = 30;

const cloneProcessingSteps = (): ProcessingStep[] =>
  PROCESSING_STEPS.map((step) => ({ ...step }));

const DIMENSIONS: Record<string, { width: number; length: number; height: number }> = {
  'mercedes-c300-amg': { width: 1.82, length: 4.75, height: 1.45 },
  'bmw-x5-xdrive40i': { width: 2.0, length: 4.92, height: 1.75 },
  'vinfast-vf8-plus': { width: 1.9, length: 4.75, height: 1.67 },
  'bmw-m8-2020': { width: 1.98, length: 4.87, height: 1.71 },
  'porsche-cayenne-gts': { width: 1.98, length: 4.93, height: 1.68 },
  'mercedes-e300-amg': { width: 1.88, length: 4.95, height: 1.47 },
  'porsche-911-carrera': { width: 1.85, length: 4.54, height: 1.30 },
  'vinfast-vf9-plus': { width: 2.00, length: 5.12, height: 1.70 },
};

const buildSeedProduct = (
  carId: string,
  index: number
): Product3D => {
  const car = MOCK_CARS.find((item) => item.id === carId) ?? MOCK_CARS[0];
  const dimensions = DIMENSIONS[car.id] ?? { width: 1.85, length: 4.7, height: 1.5 };
  const now = new Date(Date.now() - index * 60_000).toISOString();
  return {
    id: `product-${car.id}`,
    name: car.name,
    price: car.price,
    segment: car.segment,
    description: car.specs,
    story: car.story,
    accentColor: car.accentColor,
    coverCarId: car.id,
    modelUri: '',
    modelSource: 'sample',
    status: 'ready',
    sourceMode: 'scan',
    capturedFrames: [],
    processingSteps: cloneProcessingSteps(),
    dimensions,
    footprint: Number((dimensions.width * dimensions.length).toFixed(2)),
    createdAt: now,
    updatedAt: now,
  };
};

/**
 * Khởi tạo sẵn 8 mẫu xe 3D PBR thật đa dạng trong thư viện để showroom hiện tại
 * hiển thị phong phú ngay từ đầu; doanh nghiệp vẫn có thể quét/thêm xe mới bất kỳ lúc nào.
 */
export const createSeedProducts = (): Product3D[] => [
  buildSeedProduct('bmw-m8-2020', 0),
  buildSeedProduct('mercedes-c300-amg', 1),
  buildSeedProduct('bmw-x5-xdrive40i', 2),
  buildSeedProduct('porsche-cayenne-gts', 3),
  buildSeedProduct('vinfast-vf8-plus', 4),
  buildSeedProduct('mercedes-e300-amg', 5),
  buildSeedProduct('porsche-911-carrera', 6),
  buildSeedProduct('vinfast-vf9-plus', 7),
];

export const createEmptyProduct = (sourceMode: Product3D['sourceMode']): Product3D => {
  const now = new Date().toISOString();
  const dimensions = { width: 1.85, length: 4.7, height: 1.5 };
  return {
    id: `product-${Date.now()}`,
    name: '',
    price: 0,
    segment: 'Sedan',
    description: '',
    story: '',
    accentColor: MOCK_CARS[0].accentColor,
    coverCarId: MOCK_CARS[0].id,
    modelUri: '',
    modelSource: 'sample',
    status: 'draft',
    sourceMode,
    capturedFrames: [],
    processingSteps: cloneProcessingSteps(),
    dimensions,
    footprint: Number((dimensions.width * dimensions.length).toFixed(2)),
    createdAt: now,
    updatedAt: now,
  };
};

/** Kích thước gợi ý theo phân khúc để doanh nghiệp không phải nhập tay. */
export const PRODUCT_SIZE_PRESETS: {
  segment: string;
  width: number;
  length: number;
  height: number;
}[] = [
  { segment: 'Sedan', width: 1.82, length: 4.75, height: 1.45 },
  { segment: 'SUV/CUV', width: 2.0, length: 4.92, height: 1.75 },
  { segment: 'Hatchback', width: 1.78, length: 4.3, height: 1.5 },
  { segment: 'Coupe', width: 1.9, length: 4.6, height: 1.38 },
  { segment: 'MPV', width: 1.9, length: 5.0, height: 1.8 },
  { segment: 'Pickup', width: 2.0, length: 5.3, height: 1.85 },
  { segment: 'Electric', width: 1.9, length: 4.75, height: 1.67 },
];
