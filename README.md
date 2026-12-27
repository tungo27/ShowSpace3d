# ShowSpace 3D — Virtual Showroom · NGÔ MINH TÚ

> **Cài đặt nhanh cho người mới pull về:** xem hướng dẫn chi tiết từng bước tại **[SETUP.md](./SETUP.md)**.

Ứng dụng di động **đa nền tảng (Web / Android / iOS)** giúp doanh nghiệp showroom ô tô tạo không gian trưng bày **3D tương tác**, dựng mô hình từ ảnh chụp thật, bổ sung **tiếp tân ảo 3D biết nói** và quản lý **lịch đặt xem xe** của khách.

> Tác giả: **Ngô Minh Tú** · CSDL: `minhTuShowspace_b15.db` · Expo SDK 58 · Ngôn ngữ giao diện: Tiếng Việt.

---

## 1. Tính năng chính

### A. Quy trình 10 bước tạo showroom (phía doanh nghiệp)
1. **Trang chủ** — thống kê thật từ thiết bị, lối tắt quét xe / kho 3D / sơ đồ sàn / xem trước / tiếp tân / lịch đặt.
2. **Quét xe 360°** — camera thật (`expo-camera`), ≥48/60 góc, LiDAR ±0.5mm; Web tự động fallback chọn ảnh.
3. **AI tạo 3D** — pipeline tự tải bằng Node.js + COLMAP (`tools/reconstruct_local/`), không cloud, không API key; offline thì dùng mô hình minh họa kèm nhãn license.
4. **Chọn mẫu không gian** — Luxury / Studio / Industrial / Cyber.
5. **Bố cục thông minh** — hero-center / dynamic-angle / linear-flow.
6. **Nội thất & trang trí** — bục xoay, kệ, ánh sáng (có thể bỏ qua).
7. **Chỉnh vị trí & tỷ lệ** — 50–150%, snap 1mm.
8. **Hồ sơ sản phẩm** — tên ≥5 ký tự, giá > 0, ≥1 phân khúc.
9. **Ánh sáng & vật liệu** — mặc định Cẩm Thạch Trắng 98%, 85% Lux, 5000K, ray tracing ON.
10. **Xuất bản** — sinh mã QR + link chia sẻ AR; publish là bước cuối, không undo.

### B. Showroom đa sản phẩm
- Thư viện sản phẩm 3D (`ProductLibrary`), quét/tải ảnh → dựng `.glb` (`ProductScan`).
- Sơ đồ sàn tối đa **30m²** — kéo thả nhiều sản phẩm, tính diện tích chiếm chỗ (`ShowroomPlanner`).
- Xem trước nội bộ bản nháp lẫn showroom đã xuất bản (`ShowroomPreview`).
- AR 1:1 (`ARQuickLook`), xem ảnh toàn màn hình, chia sẻ (`ShareSheet`).

### C. Tiếp tân ảo 3D — 4 bước (`ReceptionistBuilder`) — bản dựng lại
1. **Chọn avatar** — grid 6 mẫu, kéo xoay 360°, đổi màu áo / màu nhấn / tên nhãn theo brand; xem mô hình GLB đẹp hơn (`RobotExpressive`, CC0) hoặc avatar View 3D.
2. **Thiết lập tính cách** — tên, 4 giọng TTS thật, 4 phong cách giao tiếp. **Ngôn ngữ không cài riêng**: tiếp tân luôn nói theo ngôn ngữ nền tảng (nút `VI / EN` trên Trang Chủ, Xem trước showroom hoặc Hồ Sơ DN).
3. **Viết kịch bản** — lời chào, FAQ thêm/xoá, bật hành động đặc biệt (dẫn xem xe, mở đặt lịch, gửi QR, ưu đãi).
4. **Preview & gắn vào showroom** — nghe lời chào bằng TTS, môi mấp máy + sóng âm, kéo vị trí đứng trên sàn (nút “Về cửa” đưa tiếp tân về **cửa showroom** — vị trí mặc định), chọn showroom và xuất bản.

**Hành vi mới trong showroom**
- Tiếp tân mặc định **đứng ở cửa showroom** và **đi theo người dùng từ phía sau**: trong `ShowroomPreview`, kéo điểm “BẠN” thì tiếp tân tự bám theo phía sau lưng.
- **Chạm vào sản phẩm / xe** (thẻ sản phẩm trong Preview, nút “Hỏi tiếp tân” trên Trang Chủ) → tiếp tân nói thuyết minh về sản phẩm đó.
- Nút **“Hỏi tiếp tân”** mở hộp hội thoại: câu hỏi gợi ý hoặc nhập tự do → tiếp tân trả lời bằng giọng nói.
- **Âm thanh tích hợp**: `expo-audio` phát tiếng chuông nội bộ (`assets/audio/receptionist_chime.wav`) ngay trước mỗi câu nói; giọng nói dùng `expo-speech`. Đổi `VI ↔ EN` là câu trả lời, lời chào và thuyết minh đổi ngôn ngữ ngay.
- Lần đầu mở app có sẵn một tiếp tân mẫu (Amelia) đứng ở cửa để dùng thử.

### D. Xem lịch đặt — 3 chế độ (`BookingCalendar`)
- **Danh sách**: thẻ chi tiết từng lịch, xác nhận / từ chối / đổi giờ (modal chọn ngày + khung giờ).
- **Lịch tuần**: 7 cột, block màu theo trạng thái, chuyển tuần, nhấn ngày xem chi tiết.
- **Lịch tháng**: lưới 7 cột, badge số lượng, chuyển tháng, nhấn ngày xem chi tiết.
- Dữ liệu mẫu được tạo theo ngày tương đối, mọi thao tác lưu thật trên thiết bị.

### E. Khác
- Thống kê lượt xem / quét QR / chia sẻ ghi thực tế (`analytics.ts`).
- Hồ sơ doanh nghiệp sửa được, cấu hình server COLMAP IP LAN (`BusinessProfile`).
- Dual storage: **SQLite native + AsyncStorage mirror/Web fallback**, mọi thao tác bọc `try-catch`.
- Design tokens riêng “Atelier Claret · Bronze · Precision Teal v2” (`#6E1230` / `#A8550F` / `#1FA8BC` / `#0B6E7E`), font **OpenSans**, không dùng emoji. Xem chi tiết tại [`docs/THEME_DESIGN_SYSTEM.md`](docs/THEME_DESIGN_SYSTEM.md).

---

## 2. Tech stack

| Thư viện | Phiên bản |
|:--|:--|
| Expo SDK | `~58.0.19` |
| React / React Native | `19.3.0` / `0.88.1` |
| React Navigation | `@react-navigation/native 7.5.1`, `native-stack 7.21.0`, `bottom-tabs 7.21.0` |
| expo-sqlite / AsyncStorage | `~58.0.14` / `2.2.0` |
| expo-camera / expo-file-system | `~58.0.14` |
| expo-font / expo-speech | `~58.0.11` / `58.0.4` |
| expo-audio | `58.0.12` (tiếng chuông tiếp tân) |
| react-native-webview | `13.16.1` |
| model-viewer (local) | `@google/model-viewer 4.4.0` (`assets/web/model-viewer.min.txt`) |
| TypeScript | `~6.0.3` |

---

## 3. Cấu trúc thư mục

```
showspace3d/
├── App.tsx                       # Providers + NavigationContainer
├── app.json / index.ts / metro.config.js
├── assets/
│   ├── audio/                    # Chuông + 14 file giọng/tone mẫu tiếp tân
│   ├── fonts/                    # OpenSans (chính) + Inter, Montserrat
│   ├── images/                   # Logo, 5 ảnh xe studio, 3 ảnh tiếp tân, 5 nền showroom
│   ├── models/                   # 5 xe + 3 tiếp tân người thật + 5 nội thất GLB + ATTRIBUTION.md
│   └── web/model-viewer.min.txt  # model-viewer đóng gói nội bộ
├── src/
│   ├── components/avatar/        # Avatar3D, AvatarModelViewer
│   ├── components/viewport/      # Model3DViewer, GridFloor, GlassHUD…
│   ├── data/                     # SQLite/AsyncStorage, analytics, speech, seeds
│   ├── navigation/               # AppNavigator, BottomTabBar
│   ├── screens/                  # Step1–Step10 + các màn hình nghiệp vụ
│   ├── store/                    # showroom / product / receptionist / booking
│   ├── theme/                    # colors, typography, spacing, shadows
│   ├── types/                    # showroom, navigation, receptionist
│   └── utils/                    # dateKeys, speech, normalize, shareUrl…
└── tools/reconstruct_local/      # Server COLMAP tự tải + PLY→GLB + README
```

---

## 4. Clone và chạy trên máy khác

### 4.1. Yêu cầu
- **Node.js ≥ 20** (khuyến nghị 22 LTS) và npm đi kèm.
- **Expo Go** trên điện thoại, hoặc Android Studio / Xcode nếu chạy simulator.
- (Tùy chọn) **COLMAP** cài trên PC nếu muốn dựng 3D thật từ ảnh chụp.

### 4.2. Clone

```bash
git clone https://github.com/tungo27/ShowSpace3d.git
cd ShowSpace3d
npm install
```

> Repository **không chứa** `node_modules`, `dist/`, file bộ nhớ agent hay file Word — đó là các file bị bỏ qua bằng `.gitignore`.

### 4.3. Chạy ứng dụng

```bash
# Web — mở http://localhost:19006
npm run web

# Android (Expo Go quét mã QR bằng camera, hoặc emulator)
npm run android

# iOS (cần macOS + Xcode)
npm run ios
```

Mọi lệnh trên đều gọi `expo start`; khi Metro hiện mã QR, mở **Expo Go** → quét mã → chạy app. Trên Web, mở trình duyệt tại địa chỉ Metro in ra terminal.

### 4.4. Kiểm tra kiểu & build Web

```bash
npm run typecheck
npx expo export --platform web      # xuất ra thư mục dist/
```

### 4.5. Cấu hình máy chủ dựng 3D tự tải (tùy chọn)

```bash
cd tools/reconstruct_local
# chỉnh COLMAP_BAT trong README, sau đó:
node server.js
```

- Web: `http://localhost:8420`
- Điện thoại: nhập **IP LAN của PC** vào tab `Hồ Sơ DN` → ô “Địa chỉ server” → bấm “Kiểm tra kết nối”.
- Chưa cấu hình COLMAP → app báo rõ và dùng mô hình minh họa, **không giả vờ dựng xong**.

### 4.6. Lỗi thường gặp

| Triệu chứng | Cách xử lý |
|:--|:--|
| `npm install` lỗi peer dependency | Xoá `node_modules` + `package-lock.json`, chạy lại `npm install`; dùng đúng Expo SDK 58. |
| Web trắng trang | Chạy `npm run typecheck` và `npx expo export --platform web`; đảm bảo `metro.config.js` giữ `.wasm`, `.glb`, `.txt` trong `assetExts`. |
| Điện thoại không gọi được server COLMAP | Kiểm tra cùng mạng Wi-Fi, tắt firewall, dùng IP LAN thay vì `localhost`. |
| Tiếp tân không nói | Trình duyệt/điện thoại cần bật quyền phát âm thanh; Web dùng `speechSynthesis` của trình duyệt. |

---

## 5. Dữ liệu & bản quyền mô hình

- Dữ liệu showroom, tiếp tân, lịch đặt, analytics lưu **trực tiếp trên thiết bị** (`minhTuShowspace_b15.db` + `@minhtu_showspace_*`), không cần backend.
- 5 mô hình xe, 3 mô hình tiếp tân người thật 3D (dựng từ ảnh) và 5 mô hình nội thất showroom được đóng gói nội bộ trong `assets/models/`. Xem chi tiết nguồn gốc và giấy phép tại [`assets/models/ATTRIBUTION.md`](assets/models/ATTRIBUTION.md).

---

© 2026 **Ngô Minh Tú** · ShowSpace 3D Virtual Showroom.
