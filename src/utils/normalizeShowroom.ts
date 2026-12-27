import type {
  CapturedFrame,
  FloorMaterial,
  FurnitureItem,
  LayoutOption,
  LightingConfig,
  ProcessingStep,
  ProductInfo,
  PublishedShowroom,
  Showroom,
  ShowroomTemplate,
} from '../types';
import { BUSINESS_NAME, createDraftShowroom } from '../data/mockData';
import { normalizePlacedProducts } from './normalizeProduct';

/**
 * Chuẩn hóa dữ liệu lưu trữ (SQLite/AsyncStorage) trước khi đưa vào store.
 *
 * Bản nháp từ phiên bản cũ có thể thiếu field (ví dụ productInfo.segment /
 * productInfo.features) hoặc lưu sai kiểu (segment dạng string thay vì mảng).
 * Nếu đưa thẳng vào state, các màn hình gọi `.includes()` / `.map()` /
 * `.trim()` sẽ crash với "Cannot read property 'includes' of undefined".
 */
const asObject = (value: unknown): Record<string, unknown> =>
  value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};

const asString = (value: unknown, fallback: string): string =>
  typeof value === 'string' ? value : fallback;

const asNumber = (value: unknown, fallback: number): number =>
  typeof value === 'number' && Number.isFinite(value) ? value : fallback;

const asBoolean = (value: unknown, fallback: boolean): boolean =>
  typeof value === 'boolean' ? value : fallback;

const asStringArray = (value: unknown, fallback: string[]): string[] => {
  if (Array.isArray(value)) {
    return value.filter((item): item is string => typeof item === 'string');
  }
  // Bản cũ lưu segment dạng chuỗi đơn -> chuyển thành mảng 1 phần tử.
  if (typeof value === 'string') return [value];
  return fallback;
};

const normalizeProcessingSteps = (value: unknown, fallback: ProcessingStep[]): ProcessingStep[] => {
  if (!Array.isArray(value)) return fallback;
  const steps: ProcessingStep[] = value
    .filter((item) => {
      const step = asObject(item);
      return typeof step.id === 'string';
    })
    .map((item) => {
      const step = asObject(item);
      const status = step.status;
      return {
        id: asString(step.id, ''),
        title: asString(step.title, ''),
        description: asString(step.description, ''),
        status:
          status === 'done' || status === 'running' || status === 'waiting' ? status : 'waiting',
        progress: Math.min(100, Math.max(0, asNumber(step.progress, 0))),
      };
    });
  return steps.length > 0 ? steps : fallback;
};

/** Ảnh chụp thật: bản nháp cũ không có field này → luôn trả về mảng. */
const normalizeCapturedFrames = (value: unknown): CapturedFrame[] => {
  if (!Array.isArray(value)) return [];
  return value
    .filter((item) => {
      const frame = asObject(item);
      return typeof frame.id === 'string' && typeof frame.uri === 'string' && frame.uri.length > 0;
    })
    .map((item, index) => {
      const frame = asObject(item);
      return {
        id: asString(frame.id, `frame-${index}`),
        uri: asString(frame.uri, ''),
        angle: Math.max(0, asNumber(frame.angle, index + 1)),
        createdAt: asString(frame.createdAt, ''),
      };
    });
};

/** Nội thất: ép từng field về kiểu đúng (Mục 13 - RULE 9). */
const normalizeFurnitureList = (value: unknown, fallback: FurnitureItem[]): FurnitureItem[] => {
  if (!Array.isArray(value) || fallback.length === 0) return fallback;
  const items = value
    .map((item, index) => {
      const entry = asObject(item);
      const base = fallback.find((candidate) => candidate.id === entry.id) ?? fallback[index % fallback.length];
      const category = entry.category;
      const position = asObject(entry.position);
      return {
        id: asString(entry.id, base.id),
        name: asString(entry.name, base.name),
        category:
          category === 'lighting' || category === 'shelf' || category === 'platform' || category === 'decor'
            ? category
            : base.category,
        description: asString(entry.description, base.description),
        isPlaced: asBoolean(entry.isPlaced, base.isPlaced),
        price: Math.max(0, asNumber(entry.price, base.price)),
        position:
          entry.position && typeof entry.position === 'object'
            ? {
                x: asNumber(position.x, base.position?.x ?? 0),
                y: asNumber(position.y, base.position?.y ?? 0),
                z: asNumber(position.z, base.position?.z ?? 0),
              }
            : base.position,
      };
    })
    .filter((item) => item.id.length > 0);
  return items.length > 0 ? items : fallback;
};

const migrateBusinessBrand = (value: string, fallback: string): string => {
  if (!value.trim()) return fallback;
  if (/showspace auto gallery|showspace 3d atelier|showspace atelier|minh tú auto|hà nội/i.test(value)) {
    return value
      .replace(/ShowSpace Auto Gallery Hà Nội/gi, BUSINESS_NAME)
      .replace(/ShowSpace 3D Atelier Hà Nội/gi, BUSINESS_NAME)
      .replace(/ShowSpace Auto Gallery/gi, BUSINESS_NAME)
      .replace(/ShowSpace Atelier/gi, BUSINESS_NAME)
      .replace(/Minh Tú Auto Studio/gi, BUSINESS_NAME)
      .replace(/Hà Nội/gi, 'Đà Nẵng');
  }
  return value;
};

/** Luôn trả về ProductInfo đầy đủ, không bao giờ có undefined. */
export const normalizeProductInfo = (value: unknown): ProductInfo => {
  const defaults = createDraftShowroom().productInfo;
  const source = asObject(value);
  return {
    name: asString(source.name, defaults.name),
    workshop: migrateBusinessBrand(asString(source.workshop, defaults.workshop), defaults.workshop),
    price: asNumber(source.price, defaults.price),
    negotiable: asBoolean(source.negotiable, defaults.negotiable),
    segment: asStringArray(source.segment, defaults.segment),
    engineSpecs: asString(source.engineSpecs, defaults.engineSpecs),
    drivetrainSpecs: asString(source.drivetrainSpecs, defaults.drivetrainSpecs),
    features: asStringArray(source.features, defaults.features),
    story: migrateBusinessBrand(asString(source.story, defaults.story), defaults.story),
  };
};

/** Chuẩn hóa toàn bộ Showroom (dùng khi hydrate từ storage). */
export const normalizeShowroom = (value: unknown): Showroom => {
  const defaults = createDraftShowroom();
  if (!value || typeof value !== 'object' || Array.isArray(value)) return defaults;

  const source = asObject(value);
  const scan = asObject(source.scanData);
  const model = asObject(source.model3D);
  const position = asObject(source.position);
  const lighting = asObject(source.lighting);

  const status = source.status;
  const temperature = lighting.colorTemperature;
  const furniture = normalizeFurnitureList(source.furniture, defaults.furniture);

  const normalizedLighting: LightingConfig = {
    luxIntensity: Math.min(100, Math.max(0, asNumber(lighting.luxIntensity, defaults.lighting.luxIntensity))),
    colorTemperature:
      temperature === 3200 || temperature === 5000 || temperature === 6500
        ? temperature
        : defaults.lighting.colorTemperature,
    raytracedShadows: asBoolean(lighting.raytracedShadows, defaults.lighting.raytracedShadows),
  };

  return {
    ...defaults,
    id: asString(source.id, defaults.id),
    name: asString(source.name, defaults.name),
    status:
      status === 'draft' || status === 'processing' || status === 'published' || status === 'archived'
        ? status
        : defaults.status,
    createdAt: asString(source.createdAt, defaults.createdAt),
    updatedAt: asString(source.updatedAt, defaults.updatedAt),
    scanData: {
      totalAngles: Math.max(1, asNumber(scan.totalAngles, defaults.scanData.totalAngles)),
      capturedAngles: Math.max(0, asNumber(scan.capturedAngles, defaults.scanData.capturedAngles)),
      scanProgress: Math.min(100, Math.max(0, asNumber(scan.scanProgress, defaults.scanData.scanProgress))),
      lidarActive: asBoolean(scan.lidarActive, defaults.scanData.lidarActive),
      capturedFrames: normalizeCapturedFrames(scan.capturedFrames),
    },
    model3D: {
      ...defaults.model3D,
      polyCount: asString(model.polyCount, defaults.model3D.polyCount),
      textureResolution: asString(model.textureResolution, defaults.model3D.textureResolution),
      accuracy: asString(model.accuracy, defaults.model3D.accuracy),
      processingSteps: normalizeProcessingSteps(model.processingSteps, defaults.model3D.processingSteps),
      status: model.status === 'ready' || model.status === 'processing' ? model.status : defaults.model3D.status,
      modelUri: asString(model.modelUri, defaults.model3D.modelUri),
      modelSource: model.modelSource === 'reconstructed' ? 'reconstructed' : 'sample',
    },
    template:
      source.template && typeof source.template === 'object'
        ? (source.template as ShowroomTemplate)
        : null,
    layout:
      source.layout && typeof source.layout === 'object'
        ? (source.layout as LayoutOption)
        : null,
    furniture: furniture.length > 0 ? furniture : defaults.furniture,
    position: {
      x: asNumber(position.x, defaults.position.x),
      y: asNumber(position.y, defaults.position.y),
      z: asNumber(position.z, defaults.position.z),
    },
    rotation: asNumber(source.rotation, defaults.rotation),
    scale: Math.min(150, Math.max(50, asNumber(source.scale, defaults.scale))),
    floorOffset: asNumber(source.floorOffset, defaults.floorOffset),
    productInfo: normalizeProductInfo(source.productInfo),
    lighting: normalizedLighting,
    floorMaterial:
      source.floorMaterial && typeof source.floorMaterial === 'object'
        ? (source.floorMaterial as FloorMaterial)
        : defaults.floorMaterial,
    publishData:
      source.publishData && typeof source.publishData === 'object'
        ? (source.publishData as Showroom['publishData'])
        : null,
    coverCarId: asString(source.coverCarId, defaults.coverCarId),
    areaLimit: Math.max(1, asNumber(source.areaLimit, defaults.areaLimit)),
    floorWidth: Math.max(1, asNumber(source.floorWidth, defaults.floorWidth)),
    floorDepth: Math.max(1, asNumber(source.floorDepth, defaults.floorDepth)),
    // Bản nháp trước bản cập nhật đa sản phẩm không có field này → dùng bộ
    // sản phẩm mẫu để doanh nghiệp thấy ngay showroom nhiều sản phẩm.
    // Bản nháp cũ chỉ có đúng 1 sản phẩm mặc định cũng được nâng cấp lên bộ 3.
    placedProducts: (() => {
      if (!Array.isArray(source.placedProducts)) return defaults.placedProducts;
      const stored = normalizePlacedProducts(
        source.placedProducts,
        Math.max(1, asNumber(source.floorWidth, defaults.floorWidth)),
        Math.max(1, asNumber(source.floorDepth, defaults.floorDepth))
      );
      const isLegacyDefault =
        stored.length === 1 && stored[0].id === 'placed-mercedes-default';
      return isLegacyDefault ? defaults.placedProducts : stored;
    })(),
  };
};

/** Một showroom đã xuất bản: mọi field đều có default, không undefined. */
const normalizePublishedItem = (value: unknown): PublishedShowroom | null => {
  const source = asObject(value);
  if (typeof source.id !== 'string' || source.id.length === 0) return null;
  const defaults = createDraftShowroom();
  const lighting = asObject(source.lighting);
  const temperature = lighting.colorTemperature;
  const category = source.templateCategory;
  return {
    id: source.id,
    sourceShowroomId: asString(source.sourceShowroomId, source.id),
    name: asString(source.name, defaults.productInfo.name),
    price: Math.max(0, asNumber(source.price, defaults.productInfo.price)),
    templateName: asString(source.templateName, defaults.template?.name ?? BUSINESS_NAME),
    templateCategory:
      category === 'luxury' || category === 'studio' || category === 'industrial' || category === 'cyber'
        ? category
        : 'luxury',
    floorMaterial:
      source.floorMaterial && typeof source.floorMaterial === 'object'
        ? (source.floorMaterial as FloorMaterial)
        : defaults.floorMaterial,
    lighting: {
      luxIntensity: Math.min(100, Math.max(0, asNumber(lighting.luxIntensity, defaults.lighting.luxIntensity))),
      colorTemperature:
        temperature === 3200 || temperature === 5000 || temperature === 6500
          ? temperature
          : defaults.lighting.colorTemperature,
      raytracedShadows: asBoolean(lighting.raytracedShadows, defaults.lighting.raytracedShadows),
    },
    shareUrl: asString(source.shareUrl, ''),
    qrPayload: asString(source.qrPayload, asString(source.shareUrl, '')),
    publishedAt: asString(source.publishedAt, defaults.updatedAt),
    segment: asStringArray(source.segment, defaults.productInfo.segment),
    coverCarId: asString(source.coverCarId, defaults.coverCarId),
    ownerName: asString(source.ownerName, defaults.name),
    workshop: migrateBusinessBrand(asString(source.workshop, defaults.productInfo.workshop), defaults.productInfo.workshop),
    snapshot: source.snapshot ? normalizeShowroom(source.snapshot) : undefined,
  };
};

/** Chuẩn hóa danh sách showroom đã xuất bản. */
export const normalizePublishedList = (value: unknown): PublishedShowroom[] => {
  if (!Array.isArray(value)) return [];
  return value
    .map(normalizePublishedItem)
    .filter((item): item is PublishedShowroom => item !== null);
};
