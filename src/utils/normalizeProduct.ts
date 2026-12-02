import type { CapturedFrame, PlacedProduct, ProcessingStep, Product3D } from '../types';
import { createEmptyProduct } from '../data/productCatalog';

const asObject = (value: unknown): Record<string, unknown> =>
  value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};

const asString = (value: unknown, fallback: string): string =>
  typeof value === 'string' ? value : fallback;

const asNumber = (value: unknown, fallback: number): number =>
  typeof value === 'number' && Number.isFinite(value) ? value : fallback;

const normalizeFrames = (value: unknown): CapturedFrame[] => {
  if (!Array.isArray(value)) return [];
  return value
    .map((item, index) => {
      const frame = asObject(item);
      const uri = asString(frame.uri, '');
      if (!uri) return null;
      return {
        id: asString(frame.id, `frame-${index}`),
        uri,
        angle: Math.max(0, asNumber(frame.angle, index + 1)),
        createdAt: asString(frame.createdAt, ''),
      } satisfies CapturedFrame;
    })
    .filter((frame): frame is CapturedFrame => frame !== null);
};

const normalizeSteps = (value: unknown, fallback: ProcessingStep[]): ProcessingStep[] => {
  if (!Array.isArray(value)) return fallback;
  const steps = value
    .map((item) => {
      const step = asObject(item);
      if (typeof step.id !== 'string') return null;
      const status = step.status;
      return {
        id: step.id,
        title: asString(step.title, ''),
        description: asString(step.description, ''),
        status: status === 'done' || status === 'running' || status === 'waiting' ? status : 'waiting',
        progress: Math.min(100, Math.max(0, asNumber(step.progress, 0))),
      } satisfies ProcessingStep;
    })
    .filter((step): step is ProcessingStep => step !== null);
  return steps.length > 0 ? steps : fallback;
};

export const normalizeProduct3D = (value: unknown): Product3D | null => {
  const source = asObject(value);
  if (typeof source.id !== 'string' || source.id.length === 0) return null;
  const defaults = createEmptyProduct('scan');
  const dimensions = asObject(source.dimensions);
  const width = Math.max(0.5, asNumber(dimensions.width, defaults.dimensions.width));
  const length = Math.max(0.5, asNumber(dimensions.length, defaults.dimensions.length));
  const status = source.status;
  return {
    id: source.id,
    name: asString(source.name, defaults.name),
    price: Math.max(0, asNumber(source.price, defaults.price)),
    segment: asString(source.segment, defaults.segment),
    description: asString(source.description, defaults.description),
    story: asString(source.story, defaults.story),
    accentColor: asString(source.accentColor, defaults.accentColor),
    coverCarId: asString(source.coverCarId, defaults.coverCarId),
    modelUri: asString(source.modelUri, ''),
    modelSource: source.modelSource === 'reconstructed' ? 'reconstructed' : 'sample',
    status: status === 'processing' || status === 'ready' || status === 'failed' ? status : 'draft',
    sourceMode: source.sourceMode === 'upload' ? 'upload' : 'scan',
    capturedFrames: normalizeFrames(source.capturedFrames),
    processingSteps: normalizeSteps(source.processingSteps, defaults.processingSteps),
    dimensions: {
      width,
      length,
      height: Math.max(0.5, asNumber(dimensions.height, defaults.dimensions.height)),
    },
    footprint: Number(
      (width * length).toFixed(2)
    ),
    createdAt: asString(source.createdAt, defaults.createdAt),
    updatedAt: asString(source.updatedAt, defaults.updatedAt),
  };
};

export const normalizeProductList = (value: unknown): Product3D[] => {
  if (!Array.isArray(value)) return [];
  return value
    .map(normalizeProduct3D)
    .filter((item): item is Product3D => item !== null);
};

/** Vị trí đặt sản phẩm: luôn kẹp trong sàn và trả về số hữu hạn. */
export const normalizePlacedProducts = (
  value: unknown,
  floorWidth: number,
  floorDepth: number
): PlacedProduct[] => {
  if (!Array.isArray(value)) return [];
  return value
    .map((item, index) => {
      const entry = asObject(item);
      if (typeof entry.productId !== 'string' || entry.productId.length === 0) return null;
      return {
        id: asString(entry.id, `placed-${index}-${entry.productId}`),
        productId: entry.productId,
        x: Math.min(floorWidth, Math.max(0, asNumber(entry.x, floorWidth / 2))),
        z: Math.min(floorDepth, Math.max(0, asNumber(entry.z, floorDepth / 2))),
        rotation: Math.min(360, Math.max(0, asNumber(entry.rotation, 0))),
        scale: Math.min(150, Math.max(50, asNumber(entry.scale, 100))),
      } satisfies PlacedProduct;
    })
    .filter((item): item is PlacedProduct => item !== null);
};
