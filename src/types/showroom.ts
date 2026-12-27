export type ShowroomStatus = 'draft' | 'processing' | 'published' | 'archived';

export type ProcessingStatus = 'done' | 'running' | 'waiting';

export interface ProcessingStep {
  id: string;
  title: string;
  description: string;
  status: ProcessingStatus;
  progress: number;
}

export type TemplateCategory = 'luxury' | 'studio' | 'industrial' | 'cyber';

export interface ShowroomTemplate {
  id: string;
  name: string;
  category: TemplateCategory;
  contrast: string;
  lightTemp: string;
  area: string;
  image: string;
  description: string;
}

export type LayoutId = 'hero-center' | 'dynamic-angle' | 'linear-flow';

export interface LayoutOption {
  id: LayoutId;
  name: string;
  badge: string;
  score: number;
  highlight: string;
  description: string;
  clearance: string;
}

export type FurnitureCategory = 'lighting' | 'shelf' | 'platform' | 'decor';

export interface FurnitureItem {
  id: string;
  name: string;
  category: FurnitureCategory;
  description: string;
  isPlaced: boolean;
  price: number;
  position?: { x: number; y: number; z: number };
}

/** Xe ô tô (thay cho xe máy ở phiên bản trước). */
export interface Car {
  id: string;
  name: string;
  price: number;
  specs: string;
  segment: string;
  accentColor: string;
  story: string;
}

/** Hồ sơ 3D tương tác của sản phẩm — Step 8. */
export interface ProductInfo {
  name: string;
  workshop: string;
  price: number;
  negotiable: boolean;
  segment: string[];
  engineSpecs: string;
  drivetrainSpecs: string;
  features: string[];
  story: string;
}

export type ColorTemperature = 3200 | 5000 | 6500;

export interface LightingConfig {
  luxIntensity: number;
  colorTemperature: ColorTemperature;
  raytracedShadows: boolean;
}

export type FloorMaterialId = 'white-marble' | 'concrete' | 'oak-wood' | 'metal-strip' | 'brick-tile';

export interface FloorMaterial {
  id: FloorMaterialId;
  name: string;
  detail: string;
  gloss: string;
  swatch: string;
  swatchAlt: string;
}

export interface PublishData {
  qrCodeUrl: string;
  shareUrl: string;
  loadTime: string;
  fps: number;
  fileSize: string;
  compressionRate: string;
  publishedAt: string;
}

/** Một khung hình thật do camera điện thoại chụp được ở Step 2. */
export interface CapturedFrame {
  id: string;
  uri: string;
  angle: number;
  createdAt: string;
}

export interface ScanData {
  totalAngles: number;
  capturedAngles: number;
  scanProgress: number;
  lidarActive: boolean;
  /** Ảnh thật từ CameraView; mỗi phần tử tương ứng với một góc quét. */
  capturedFrames: CapturedFrame[];
}

export type Model3DSource = 'sample' | 'reconstructed';

export type Product3DSourceMode = 'scan' | 'upload';
export type Product3DStatus = 'draft' | 'processing' | 'ready' | 'failed';

/** Một sản phẩm 3D do doanh nghiệp tạo — dùng lại được trong nhiều showroom. */
export interface Product3D {
  id: string;
  name: string;
  price: number;
  segment: string;
  description: string;
  story: string;
  accentColor: string;
  /** ID xe mẫu để fallback mô hình minh họa khi chưa dựng được .glb thật. */
  coverCarId: string;
  modelUri: string;
  modelSource: Model3DSource;
  status: Product3DStatus;
  sourceMode: Product3DSourceMode;
  capturedFrames: CapturedFrame[];
  processingSteps: ProcessingStep[];
  /** Kích thước thật (mét) — dùng để tính diện tích chiếm chỗ. */
  dimensions: { width: number; length: number; height: number };
  /** Diện tích chiếm chỗ (m²) = width × length. */
  footprint: number;
  createdAt: string;
  updatedAt: string;
}

/** Một sản phẩm được đặt vào không gian showroom (instance của Product3D). */
export interface PlacedProduct {
  id: string;
  productId: string;
  /** Toạ độ X theo mét, tính từ mép trái sàn showroom. */
  x: number;
  /** Toạ độ Z theo mét, tính từ mép trên (chiều sâu) sàn showroom. */
  z: number;
  rotation: number;
  /** Tỷ lệ hiển thị 50–150%. */
  scale: number;
}


export interface Model3DData {
  polyCount: string;
  textureResolution: string;
  accuracy: string;
  processingSteps: ProcessingStep[];
  status: 'processing' | 'ready';
  /** URI file .glb do pipeline COLMAP tự tải tạo ra; rỗng = dùng mô hình minh họa. */
  modelUri: string;
  modelSource: Model3DSource;
}

export interface Showroom {
  id: string;
  name: string;
  status: ShowroomStatus;
  createdAt: string;
  updatedAt: string;
  scanData: ScanData;
  model3D: Model3DData;
  template: ShowroomTemplate | null;
  layout: LayoutOption | null;
  furniture: FurnitureItem[];
  position: { x: number; y: number; z: number };
  rotation: number;
  scale: number;
  floorOffset: number;
  productInfo: ProductInfo;
  lighting: LightingConfig;
  floorMaterial: FloorMaterial;
  publishData: PublishData | null;
  coverCarId: string;
  /** Các sản phẩm 3D đang được bày trong không gian (đa sản phẩm). */
  placedProducts: PlacedProduct[];
  /** Giới hạn diện tích sàn của showroom (m²). Hiện tại tối đa 30m². */
  areaLimit: number;
  /** Kích thước sàn thật (mét) — mặc định 6m × 5m = 30m². */
  floorWidth: number;
  floorDepth: number;
}

export interface PublishedShowroom {
  id: string;
  /** ID showroom gốc lúc xuất bản — dùng để nối với sự kiện analytics. */
  sourceShowroomId: string;
  name: string;
  price: number;
  templateName: string;
  templateCategory: TemplateCategory;
  floorMaterial: FloorMaterial;
  lighting: LightingConfig;
  shareUrl: string;
  qrPayload: string;
  publishedAt: string;
  segment: string[];
  coverCarId: string;
  ownerName: string;
  workshop: string;
  /** Bản chụp toàn bộ showroom tại thời điểm xuất bản — dùng để xem lại chính xác. */
  snapshot?: Showroom;
}

/** Showroom do chính doanh nghiệp tạo — dùng cho Tab 2. */
export interface MyShowroom {
  id: string;
  name: string;
  carName: string;
  price: number;
  status: 'live' | 'draft';
  templateCategory: TemplateCategory;
  views: number;
  qrScans: number;
  updatedAt: string;
  accentColor: string;
}

export interface AnalyticsSummary {
  views: number;
  qrScans: number;
  engagement: number;
  shares: number;
  viewsDelta: string;
  qrDelta: string;
  engagementDelta: string;
}

export interface AnalyticsPoint {
  label: string;
  views: number;
  scans: number;
}
