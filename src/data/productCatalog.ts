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

export const createSeedProducts = (): Product3D[] =>
  MOCK_CARS.map((car, index) => buildSeedProduct(car.id, index));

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
