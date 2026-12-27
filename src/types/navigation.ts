import type { NavigatorScreenParams } from '@react-navigation/native';

export type RootStackParamList = {
  MainTabs: NavigatorScreenParams<MainTabParamList> | undefined;
  Step2_CameraScan360: { initialMode?: 'scan360' | 'photo' } | undefined;
  Step3_AIGenerate3D: undefined;
  Step4_ChooseShowroomTemplate: undefined;
  Step5_AISmartLayout: undefined;
  Step6_AddFurnitureDecor: undefined;
  Step7_AdjustPositionScale: undefined;
  Step8_ProductInfoForm: undefined;
  Step9_LightingMaterials: undefined;
  Step10_PublishQRAR: undefined;
  /** Preview nội bộ showroom hiện tại / một showroom đã xuất bản. */
  ShowroomPreview: { showroomId?: string; name?: string } | undefined;
  /** Thư viện sản phẩm 3D của doanh nghiệp. */
  ProductLibrary: undefined;
  /** Tạo/dựng mô hình 3D cho một sản phẩm mới hoặc chỉnh sửa sản phẩm có sẵn. */
  ProductScan: { sourceMode?: 'scan' | 'upload'; productId?: string } | undefined;
  /** Sơ đồ sàn showroom 30m² — kéo thả nhiều sản phẩm 3D vào không gian. */
  ShowroomPlanner: { productId?: string; placeAll?: boolean } | undefined;
  ARQuickLook: { showroomId?: string; name?: string } | undefined;
  ImageFullscreenViewer: { title?: string; kind?: string } | undefined;
  ShareSheet: { shareUrl?: string } | undefined;
  /** Trình tạo tiếp tân ảo 3D — 4 bước, có thể mở lại để chỉnh sửa. */
  ReceptionistBuilder: { receptionistId?: string } | undefined;
  /** Lịch đặt xem xe — 3 chế độ: danh sách / tuần / tháng. */
  BookingCalendar: undefined;
};

export type MainTabParamList = {
  /** Tab 1 — Trang chủ doanh nghiệp, đồng thời là Step 1. */
  Showroom: undefined;
  /** Tab 2 — Danh sách showroom đã tạo (không phải khám phá khách hàng). */
  MyShowroomList: undefined;
  /** Tab 3 — FAB AI Scan trung tâm, vào thẳng Step 2. */
  AIScanCenter: undefined;
  /** Tab 4 — Thống kê lượt xem / QR. Không có đơn hàng. */
  Analytics: undefined;
  /** Tab 5 — Hồ sơ doanh nghiệp. */
  BusinessProfile: undefined;
};
