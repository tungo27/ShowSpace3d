import type {
  AnalyticsPoint,
  AnalyticsSummary,
  Car,
  FloorMaterial,
  FurnitureItem,
  LayoutOption,
  MyShowroom,
  ProcessingStep,
  ProductInfo,
  Showroom,
  ShowroomTemplate,
} from '../types';
import { COLORS } from '../theme';

export const OWNER_NAME = 'Ngô Minh Tú';
export const BUSINESS_NAME = 'ShowSpace Auto Gallery Hà Nội';
export const WORKSHOP_NAME = BUSINESS_NAME;
export const WORKSHOP_OPTIONS = [
  'ShowSpace Auto Gallery Hà Nội',
  'Minh Tú Auto Studio',
  'ShowSpace 3D Atelier Hà Nội',
];

/* ==================== XE MẪU (BUSINESS SAMPLE DATA) ==================== */
export const MOCK_CARS: Car[] = [
  {
    id: 'mercedes-c300-amg',
    name: 'Mercedes-Benz C300 AMG 2025',
    price: 2150000000,
    specs: '2.0L Turbo • 258HP • Trắng Polar',
    segment: 'Sedan',
    accentColor: COLORS.metalLight,
    story:
      'C300 AMG 2025 là chuẩn mực của sedan thể thao Đức: động cơ 2.0L Turbo 258HP, hộp số 9G-Tronic và gói AMG Line tạo nên đường nét vừa sắc sảo vừa thực dụng. Từng đường gân thân xe và cụm đèn Multibeam được tái tạo chính xác cho trải nghiệm AR 1:1.',
  },
  {
    id: 'bmw-x5-xdrive40i',
    name: 'BMW X5 xDrive40i M Sport',
    price: 3950000000,
    specs: '3.0L I6 • 381HP • Đen Sapphire',
    segment: 'SUV/CUV',
    accentColor: COLORS.navySlate,
    story:
      'X5 xDrive40i M Sport mang sức mạnh 381HP từ động cơ I6 3.0L kết hợp hệ dẫn động xDrive. Lớp sơn Đen Sapphire phản chiếu sâu dưới ánh sáng studio — lý tưởng khi trình diễn cùng template Luxury Marble Showroom.',
  },
  {
    id: 'vinfast-vf8-plus',
    name: 'VinFast VF8 Plus',
    price: 1359000000,
    specs: 'Electric • 402HP • Xanh Cyan',
    segment: 'Electric',
    accentColor: COLORS.teal,
    story:
      'VF8 Plus là mẫu SUV điện chủ lực với công suất 402HP và thiết kế tối giản tương lai. Mô hình 3D tải nhanh trên mọi thiết bị, phù hợp cho các chiến dịch trưng bày xe điện tại showroom.',
  },
  {
    id: 'porsche-cayenne-gts',
    name: 'Porsche Cayenne GTS 2025',
    price: 6850000000,
    specs: '4.0L V8 Biturbo • 460HP • Đỏ Carmine',
    segment: 'SUV/CUV',
    accentColor: '#C0392B',
    story:
      'Cayenne GTS 2025 là đỉnh cao của SUV thể thao: động cơ V8 4.0L Biturbo 460HP, hệ thống treo thể thao PASM và gói GTS Sport Design. Màu Đỏ Carmine đặc trưng tôn lên từng đường cong của thân xe trong không gian showroom 3D.',
  },
];

/* ==================== STEP 4 — TEMPLATE KHÔNG GIAN ==================== */
export const SHOWROOM_TEMPLATES: ShowroomTemplate[] = [
  {
    id: 'luxury-marble',
    name: 'Luxury Marble Showroom',
    category: 'luxury',
    contrast: 'Độ bóng 98%',
    lightTemp: '5000K Studio',
    area: '120m²',
    image: 'luxury',
    description:
      'Sàn cẩm thạch trắng bóng, cột kim loại và chandelier pha lê — tôn trọn vẹn sơn metallic của xe cao cấp.',
  },
  {
    id: 'minimalist-studio',
    name: 'Minimalist White Studio Pro',
    category: 'studio',
    contrast: 'Độ bóng 92%',
    lightTemp: '5000K Softbox',
    area: '90m²',
    image: 'studio',
    description:
      'Không gian trắng liền mạch với hệ softbox khuếch tán, làm nổi bật đường nét thân xe và mâm hợp kim.',
  },
  {
    id: 'industrial-loft',
    name: 'Industrial Loft & Garage',
    category: 'industrial',
    contrast: 'Độ bóng 88%',
    lightTemp: '3500K Warm',
    area: '100m²',
    image: 'industrial',
    description:
      'Tường gạch mộc, trần lộ dầm thép và ánh sáng vàng ấm — mang lại chiều sâu cơ khí cho showroom độ xe.',
  },
  {
    id: 'cyber-neon',
    name: 'Cyber Neon Showroom',
    category: 'cyber',
    contrast: 'Độ bóng 96%',
    lightTemp: '6500K Cool',
    area: '85m²',
    image: 'cyber',
    description:
      'LED RGB, sàn kim loại đen phản chiếu và neon teal dọc cạnh trưng bày — dành cho xe thể thao và xe điện.',
  },
];

/* ==================== STEP 5 — AI SMART LAYOUT ==================== */
export const LAYOUT_OPTIONS: LayoutOption[] = [
  {
    id: 'hero-center',
    name: 'Tâm Điểm Trọng Lực (Hero Center)',
    badge: '98% • AI Khuyên Dùng',
    score: 98,
    highlight: 'Tối Ưu Tầm Nhìn 360°',
    clearance: '3.5m quanh xe',
    description:
      'Đặt chính giữa bục xoay 360°, spotlight 45° tôn đường nét thân xe và mâm xe. Vùng đệm 3.5m đạt chuẩn AR.',
  },
  {
    id: 'dynamic-angle',
    name: 'Góc Chéo Showroom (Dynamic Angle)',
    badge: '94% • Đề Xuất',
    score: 94,
    highlight: 'Chiều Sâu Không Gian',
    clearance: '3.2m quanh xe',
    description:
      'Xe nghiêng 20° tạo chiều sâu không gian, lộ trọn hông xe sang trọng và góc nhìn mới cho video ngắn.',
  },
  {
    id: 'linear-flow',
    name: 'Runway Triển Lãm (Linear Flow)',
    badge: '91% • Thử Nghiệm',
    score: 91,
    highlight: 'Dẫn Hướng Thị Giác',
    clearance: '3.0m quanh xe',
    description:
      'Xe đặt dọc runway trắng, camera di chuyển tuyến tính quanh xe — phù hợp showroom có lối đi dài.',
  },
];

/* ==================== STEP 6 — NỘI THẤT & DECOR ==================== */
export const FURNITURE_CATALOG: FurnitureItem[] = [
  {
    id: 'track-rail-ceiling',
    name: 'Đèn Track Rail Ceiling 360°',
    category: 'lighting',
    description: '8 đầu rời • 5000K • Dimmable 10–100%',
    isPlaced: true,
    price: 12500000,
    position: { x: -1.6, y: 3.2, z: -0.8 },
  },
  {
    id: 'accessory-shelf',
    name: 'Kệ Trưng Bày Mâm & Phụ Kiện',
    category: 'shelf',
    description: 'Thép sơn tĩnh điện • 4 tầng • LED viền',
    isPlaced: false,
    price: 9800000,
  },
  {
    id: 'turntable-4m',
    name: 'Bục Xoay Điện Ø4m Tải Trọng 2.5T',
    category: 'platform',
    description: 'Đường kính 4m • Tải 2.5 tấn • LED viền teal',
    isPlaced: true,
    price: 128000000,
    position: { x: 0, y: 0.1, z: 0 },
  },
  {
    id: 'led-backdrop',
    name: 'Backdrop LED Wall Thương Hiệu',
    category: 'decor',
    description: 'P2.5 • 6m × 3m • Nội dung động',
    isPlaced: false,
    price: 74000000,
  },
  {
    id: 'logo-pillar',
    name: 'Trụ Logo Showroom Inox',
    category: 'decor',
    description: 'Inox 304 • Chiều cao 1.8m • Đèn hắt sau',
    isPlaced: false,
    price: 16500000,
  },
];

/* ==================== STEP 9 — VẬT LIỆU SÀN ==================== */
export const FLOOR_MATERIALS: FloorMaterial[] = [
  {
    id: 'white-marble',
    name: 'Cẩm Thạch Trắng Phản Chiếu',
    detail: 'Độ bóng 98% • Luxury',
    gloss: '98%',
    swatch: '#EDE8DF',
    swatchAlt: '#C9C0B2',
  },
  {
    id: 'concrete',
    name: 'Bê Tông Mài Công Nghiệp',
    detail: 'Độ bóng 92% • Modern',
    gloss: '92%',
    swatch: '#B9BFC8',
    swatchAlt: '#7D8594',
  },
  {
    id: 'oak-wood',
    name: 'Gỗ Sồi Premium',
    detail: 'Độ nhám 68% • Classic',
    gloss: '68%',
    swatch: '#B98A5E',
    swatchAlt: '#87603D',
  },
  {
    id: 'metal-strip',
    name: 'Kim Loại Sọc Đen',
    detail: 'Kháng trầy • Sporty',
    gloss: '86%',
    swatch: '#9AA5B5',
    swatchAlt: '#3C4654',
  },
];

/* ==================== STEP 3 — PIPELINE XỬ LÝ ==================== */
export const PROCESSING_STEPS: ProcessingStep[] = [
  {
    id: 'denoise',
    title: 'Tách nền & Khử nhiễu',
    description: 'Loại bỏ bối cảnh showroom, giữ chi tiết sơn xe và kính.',
    status: 'done',
    progress: 100,
  },
  {
    id: 'mesh',
    title: 'Dựng lưới 3D độ nét cao',
    description: 'Tái tạo hình dạng xe từ nhiều góc chụp.',
    status: 'done',
    progress: 100,
  },
  {
    id: 'pbr',
    title: 'Xử lý vật liệu (Sơn, Chrome, Kính)',
    description: 'Ứng xạ kim loại, lớp clearcoat và kính cách nhiệt.',
    status: 'running',
    progress: 92,
  },
  {
    id: 'lod',
    title: 'Tối ưu cho di động',
    description: 'Nén mô hình, xuất file 3D, mục tiêu 8.5MB.',
    status: 'waiting',
    progress: 0,
  },
];

/* ==================== STEP 8 — FORM SẢN PHẨM ==================== */
export const SEGMENT_OPTIONS = [
  'Sedan',
  'SUV/CUV',
  'Hatchback',
  'Coupe',
  'MPV',
  'Pickup',
  'Electric',
];

export const FEATURE_PRESETS = [
  'Cửa sổ trời Panoramic',
  "Màn hình MBUX 12.3''",
  'Camera 360°',
  'Ghế da Nappa',
  'Đèn LED Multibeam',
  'Hệ thống âm thanh Burmester',
  'Đỗ xe tự động',
  'Sạc không dây',
  'Điều hòa 4 vùng',
  'Cốp điện thông minh',
  'Hỗ trợ lái đường cao tốc',
  'Phanh gốm hiệu suất cao',
  'Mâm hợp kim 20 inch',
  'Kính chắn gió HUD',
  'Khóa cửa không chìa',
];

export const SALE_PRODUCT_INFO: ProductInfo = {
  name: 'Mercedes-Benz C300 AMG Line 2025',
  workshop: BUSINESS_NAME,
  price: 2150000000,
  negotiable: true,
  segment: ['Sedan'],
  engineSpecs: '2.0L Turbo I4, 258HP/370Nm',
  drivetrainSpecs: 'RWD (Cầu sau), Hộp số tự động 9G-Tronic 9 cấp',
  features: [
    'Cửa sổ trời Panoramic',
    "Màn hình MBUX 12.3''",
    'Camera 360°',
    'Ghế da Nappa',
    'Đèn LED Multibeam',
  ],
  story:
    'Mercedes-Benz C300 AMG Line 2025 được trưng bày tại ShowSpace Auto Gallery Hà Nội. Mọi đường nét — từ lưới tản nhiệt Diamante đến mâm AMG 19 inch — được tái tạo tỷ lệ 1:1 để khách hàng quan sát trực tiếp qua AR mà không cần cài đặt ứng dụng.',
};

export const AI_STORY_SUGGESTION =
  'Mercedes-Benz C300 AMG Line 2025 — nơi precision engineering gặp ngôn ngữ thiết kế thể thao. Động cơ 2.0L Turbo 258HP kết hợp hộp số 9G-Tronic mang lại cảm giác lái mượt mà, trong khi gói AMG Line và đèn Multibeam tạo nên diện mạo đầy cuốn hút. Mô hình 3D tỷ lệ 1:1 sẵn sàng xuất hiện trong không gian của bạn chỉ với một lần quét mã QR.';

/* ==================== TAB 2 — SHOWROOM CỦA DOANH NGHIỆP ==================== */
export const MY_SHOWROOMS: MyShowroom[] = [
  {
    id: 'sr-c300',
    name: 'Luxury Marble — C300 AMG',
    carName: 'Mercedes-Benz C300 AMG 2025',
    price: 2150000000,
    status: 'live',
    templateCategory: 'luxury',
    views: 8420,
    qrScans: 1264,
    updatedAt: '2026-11-25',
    accentColor: COLORS.metalLight,
  },
  {
    id: 'sr-x5',
    name: 'Studio Pro — BMW X5 M Sport',
    carName: 'BMW X5 xDrive40i M Sport',
    price: 3950000000,
    status: 'live',
    templateCategory: 'studio',
    views: 3160,
    qrScans: 588,
    updatedAt: '2026-11-22',
    accentColor: COLORS.navySlate,
  },
  {
    id: 'sr-vf8',
    name: 'Cyber Neon — VinFast VF8 Plus',
    carName: 'VinFast VF8 Plus',
    price: 1359000000,
    status: 'draft',
    templateCategory: 'cyber',
    views: 0,
    qrScans: 0,
    updatedAt: '2026-11-24',
    accentColor: COLORS.teal,
  },
];

/* ==================== TAB 4 — THỐNG KÊ ==================== */
export const ANALYTICS_SUMMARY: AnalyticsSummary = {
  views: 12500,
  qrScans: 3860,
  engagement: 96,
  shares: 1284,
  viewsDelta: '+18.4%',
  qrDelta: '+12.7%',
  engagementDelta: '+2.1%',
};

export const ANALYTICS_TREND: AnalyticsPoint[] = [
  { label: 'T2', views: 1180, scans: 320 },
  { label: 'T3', views: 1420, scans: 410 },
  { label: 'T4', views: 1260, scans: 368 },
  { label: 'T5', views: 1780, scans: 520 },
  { label: 'T6', views: 2140, scans: 680 },
  { label: 'T7', views: 2680, scans: 840 },
  { label: 'CN', views: 3040, scans: 920 },
];

/* ==================== DRAFT MẶC ĐỊNH ==================== */
export const createDraftShowroom = (): Showroom => {
  const now = new Date().toISOString();
  return {
    id: `showroom-${Date.now()}`,
    name: 'Showroom mới',
    status: 'draft',
    createdAt: now,
    updatedAt: now,
    scanData: {
      totalAngles: 60,
      capturedAngles: 51,
      scanProgress: 85,
      lidarActive: true,
      capturedFrames: [],
    },
    model3D: {
      polyCount: '2.8M',
      textureResolution: '4K',
      accuracy: '±0.5mm',
      processingSteps: PROCESSING_STEPS,
      status: 'processing',
      modelUri: '',
      modelSource: 'sample',
    },
    template: SHOWROOM_TEMPLATES[0],
    layout: LAYOUT_OPTIONS[0],
    furniture: FURNITURE_CATALOG,
    position: { x: 0, y: 0.8, z: -0.6 },
    rotation: 45,
    scale: 100,
    floorOffset: 10,
    productInfo: SALE_PRODUCT_INFO,
    lighting: {
      luxIntensity: 85,
      colorTemperature: 5000,
      raytracedShadows: true,
    },
    floorMaterial: FLOOR_MATERIALS[0],
    publishData: null,
    coverCarId: 'mercedes-c300-amg',
    placedProducts: [
      {
        id: 'placed-mercedes-default',
        productId: 'product-mercedes-c300-amg',
        x: 1.7,
        z: 1.5,
        rotation: 0,
        scale: 100,
      },
      {
        id: 'placed-bmw-default',
        productId: 'product-bmw-x5-xdrive40i',
        x: 4.3,
        z: 1.5,
        rotation: 0,
        scale: 100,
      },
      {
        id: 'placed-vinfast-default',
        productId: 'product-vinfast-vf8-plus',
        x: 3,
        z: 3.7,
        rotation: 0,
        scale: 100,
      },
    ],
    areaLimit: 30,
    floorWidth: 6,
    floorDepth: 5,
  };
};
