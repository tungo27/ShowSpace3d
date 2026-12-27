# Hướng dẫn cài đặt & chạy ShowSpace 3D (`SETUP.md`)

Tài liệu này giúp bạn **clone repo về máy mới và chạy được ngay** trên **Web**, **Android** hoặc **iOS** mà không cần cấu hình backend hay API key.

> **Dự án:** `showspace-3d-minhtu` — ShowSpace 3D Virtual Showroom  
> **Phiên bản:** Expo SDK `~58.0.19` · React `19.3.0` · React Native `0.88.1` · TypeScript `~6.0.3`  
> **Giao diện & Theme:** Atelier Claret · Bronze · Precision Teal v2 · Font `OpenSans`

---

## 1. Yêu cầu trước khi bắt đầu

| Phần mềm | Phiên bản / Ghi chú | Kiểm tra bằng lệnh |
| :--- | :--- | :--- |
| **Git** | Bản mới nhất | `git --version` |
| **Node.js** | **LTS ≥ 20** (khuyên dùng 22 LTS; đã kiểm chứng trên Node 26) | `node -v` |
| **npm** | Đi kèm Node.js | `npm -v` |
| **Trình duyệt** | Chrome / Edge / Safari (để chạy Web & xem WebGL `<model-viewer>`) | — |
| **Điện thoại (tùy chọn)** | Cài ứng dụng **Expo Go** (Android / iOS) tương thích Expo SDK 58 | — |
| **Máy ảo (tùy chọn)** | Android Studio (Android Emulator) hoặc Xcode (chỉ macOS, iOS Simulator) | — |

> **Lưu ý:** Dự án **không cần** file `.env`, **không cần** API key, **không cần** cài Python, **không cần** Git LFS.

---

## 2. Clone dự án về máy

```bash
git clone https://github.com/tungo27/ShowSpace3d.git
cd ShowSpace3d
```

> **Lưu ý dung lượng khi clone:** Repo chứa sẵn toàn bộ tài nguyên 3D `.glb` (**~56 MB**, 13 model xe/tiếp tân/nội thất), ảnh studio (**~7.8 MB**), âm thanh giọng mẫu (**~1.5 MB**), font (**~3.5 MB**), script `model-viewer` nội bộ (**~1 MB**) và video demo (**~21 MB**). Vì vậy lệnh `git clone` có thể mất 30–90 giây tùy tốc độ mạng — cứ đợi tải xong là chạy được offline.

---

## 3. Cài đặt thư viện (Dependencies)

Chạy **một** trong hai lệnh sau ở thư mục gốc `ShowSpace3d`:

```bash
# Cách 1 (khuyên dùng — cài đúng phiên bản khóa trong package-lock.json)
npm ci

# Cách 2 (nếu npm ci báo lỗi khác hệ điều hành / phiên bản npm)
npm install
```

Nếu gặp xung đột peer dependency trên một số máy npm mới:

```bash
npm install --legacy-peer-deps
```

> **Cảnh báo phiên bản quan trọng (không tự ý nâng cấp):**
> - Giữ nguyên `react: "19.3.0"` và `react-dom: "19.3.0"` đồng bộ.
> - Giữ nguyên `react-native-webview: "13.16.1"` (không nâng lên bản 14).
> - Giữ nguyên `react-native-reanimated: "4.7.1"` và `react-native-worklets: "0.13.0"` theo đúng Expo SDK 58.
> - Giữ nguyên `expo-file-system: "~58.0.14"` (mã nguồn dùng entry `expo-file-system/legacy`).

---

## 4. Kiểm tra nhanh trước khi chạy

```bash
npm run typecheck
```

Kết quả mong đợi: lệnh kết thúc sạch (không có dòng lỗi TypeScript `error TS...`).

---

## 5. Chạy ứng dụng

### A. Chạy trên Web (nhanh nhất để kiểm thử giao diện & 3D)

```bash
npm run web
```

- Mở đường dẫn Metro in ra trên terminal (thường là `http://localhost:8081` hoặc `http://localhost:19006`).
- `metro.config.js` đã cấu hình sẵn các đuôi `.wasm`, `.glb`, `.txt`, `.wav`, `.mp3` nên:
  - SQLite Web (`expo-sqlite` WASM + AsyncStorage fallback) tự động chạy.
  - Mô hình 3D (`<model-viewer>` local `assets/web/model-viewer.min.txt`) chạy offline không cần CDN.
  - Âm thanh tiếp tân (`expo-audio` + Web Speech API) hoạt động sau khi bạn bấm vào trang lần đầu.
- Trên Web, bước **Quét xe 360°** (camera native) sẽ tự động fallback sang **chọn ảnh từ máy tính**.

### B. Chạy trên điện thoại thật bằng Expo Go (Android / iOS)

1. Đảm bảo máy tính và điện thoại **cùng mạng Wi-Fi**.
2. Chạy:
   ```bash
   npx expo start
   ```
3. Mở **Expo Go** trên Android (hoặc ứng dụng Camera trên iPhone) → quét mã QR hiển thị trên terminal.

Nếu Wi-Fi công ty/trường học chặn kết nối LAN (điện thoại quay mãi không tải được app), hãy chạy chế độ tunnel:

```bash
npx expo start --tunnel
```

### C. Chạy bằng máy ảo (Emulator / Simulator)

```bash
# Android (cần mở sẵn Android Emulator trong Android Studio)
npm run android

# iOS (chỉ hỗ trợ trên macOS có cài Xcode)
npm run ios
```

### D. Build kiểm tra bundle Web (tùy chọn)

```bash
npx expo export --platform web --output-dir dist-check
```

> **Mẹo cho người dùng Windows PowerShell 5.1:** Không dùng toán tử `&&` để nối lệnh (PowerShell 5.1 không hỗ trợ). Dùng dấu `;` thay thế, ví dụ:
> ```powershell
> cd ShowSpace3d; npm ci; npm run typecheck; npm run web
> ```

---

## 6. Kiểm tra nhanh các tính năng sau khi mở app

1. **Trang Chủ (`Trang Chủ`):** hiện thống kê thật, banner/hero 3D, 6 ô lối tắt (`Quét Xe 360°`, `Kho 3D`, `Sơ Đồ Sàn`, `Xem Trước`, `Tiếp Tân 3D`, `Lịch Đặt`).
2. **Quy trình 10 bước tạo showroom:** bấm `AI Scan` (nút tròn giữa thanh dưới) → đi từ Step 2 đến Step 10 → `Xuất bản` → kiểm tra hiển thị trong tab `Showroom`.
3. **Xem mô hình 3D thật (không cần backend):** vào `Kho 3D` / `Xem Trước` / `Sơ Đồ Sàn` — có sẵn 5 mẫu xe 3D, 5 mô hình nội thất 3D và 3 tiếp tân người thật 3D (`assets/models/`).
4. **Tiếp tân ảo 3D biết nói:** mở `Tiếp Tân 3D` hoặc nút `Nghe chào` / `Hỏi tiếp tân` trong `Xem Trước`. Đổi ngôn ngữ **VI / EN** trên góc header để nghe cả tiếng Việt lẫn tiếng Anh.
5. **Lịch đặt:** mở `Lịch Đặt` để xem 3 chế độ **Danh sách / Tuần / Tháng**, dữ liệu seed theo ngày hiện tại.

---

## 7. Dữ liệu local & cách reset nếu bị dính dữ liệu cũ

Ứng dụng lưu toàn bộ dữ liệu trực tiếp trên thiết bị (không cần database server):

- **SQLite (Android / iOS):** `minhTuShowspace_b15.db`
- **AsyncStorage / Web `localStorage`:** các khóa tiền tố `@minhtu_showspace_*`
- **Cache mô hình 3D trên native:** gắn nhãn phiên bản `v5_human_studio` (trong `src/utils/viewerAssets.ts`)

Nếu muốn reset toàn bộ dữ liệu về mặc định ban đầu:
- **Trên Web:** mở DevTools (`F12`) → tab **Application** → **Storage** → **Clear site data** → tải lại trang (`Ctrl + Shift + R`).
- **Trên Android/iOS (Expo Go):** đóng app, xóa cache/dữ liệu của Expo Go (hoặc nhấn `r` trong terminal Metro sau khi xóa storage trong app).

---

## 8. (Tùy chọn — KHÔNG bắt buộc) Server dựng 3D thật từ ảnh chụp (COLMAP local)

Ứng dụng **vẫn chạy đầy đủ** mà không cần bước này (khi không kết nối server, app tự báo rõ và dùng bộ mô hình 3D mẫu có sẵn).

Nếu bạn muốn thử dựng file `.glb` mới từ ảnh chụp điện thoại bằng máy tính cá nhân (miễn phí, chạy offline bằng Node.js + COLMAP):
- Xem hướng dẫn riêng tại [`tools/reconstruct_local/README.md`](./tools/reconstruct_local/README.md).
- Trên điện thoại thật, mở tab **`Hồ Sơ DN`** → nhập `http://<IP-LAN-của-PC>:8420` → bấm **`Kiểm tra kết nối`** (cần cùng mạng Wi-Fi và mở firewall cổng `8420`).

---

## 9. Bảng xử lý lỗi thường gặp

| Triệu chứng | Nguyên nhân | Cách khắc phục |
| :--- | :--- | :--- |
| `npm ci` / `npm install` báo lỗi peer dependency | Phiên bản npm khác hoặc xung đột patch `react-dom` | Chạy `npm install --legacy-peer-deps` hoặc xóa `node_modules` rồi chạy lại `npm ci`. |
| Lỗi `Port 8081 is already in use` | Đang có server Expo khác chiếm cổng | Tắt terminal cũ hoặc chạy `npx expo start --port 8082`. |
| Web bị trắng trang hoặc không load asset mới | Cache Metro cũ | Chạy `npx expo start --web -c` (xóa cache) rồi bấm `Ctrl + Shift + R` trên trình duyệt. |
| Lỗi `Unable to resolve ... .glb / .wav / .mp3 / .wasm` | Thiếu cấu hình trong `metro.config.js` hoặc clone thiếu file | Đảm bảo không sửa `metro.config.js`, kiểm tra `git status` không thiếu file trong `assets/`, rồi chạy lại với cờ `-c`. |
| Bấm `Nghe chào` / `Nghe mẫu` nhưng không có tiếng | Trình duyệt chặn autoplay hoặc điện thoại đang bật im lặng | Chạm trực tiếp vào nút phát trên màn hình, tăng âm lượng media, kiểm tra quyền âm thanh trình duyệt. |
| Không mở được camera ở Step 2 trên Web | Trình duyệt máy tính không hỗ trợ camera Expo native | Bình thường — trên Web app tự động chuyển sang chọn ảnh từ máy. Muốn test camera thật, mở bằng Expo Go trên điện thoại. |
| Mô hình 3D không hiện trên điện thoại | Cache file `.glb` cũ hoặc thiết bị hết bộ nhớ tạm | Xóa cache Expo Go / khởi động lại app; đảm bảo không nâng `react-native-webview` lên bản 14. |
| PowerShell báo `The token '&&' is not a valid statement separator` | Đang dùng Windows PowerShell 5.1 | Thay `&&` bằng dấu `;` giữa các lệnh. |
| Điện thoại không kết nối được server `npx expo start` | Khác Wi-Fi hoặc bị chặn mạng LAN | Chạy `npx expo start --tunnel`. |
| `tsc --noEmit` báo lỗi sau khi cài gói mới | Tự nâng version lệch Expo SDK 58 | Chạy `git checkout -- package.json package-lock.json` rồi chạy lại `npm ci`. |

---

## 10. Bản quyền mô hình 3D & tài nguyên

Xem chi tiết nguồn gốc và giấy phép của toàn bộ 5 xe 3D, 3 tiếp tân 3D từ ảnh thật, 5 nội thất 3D và `<model-viewer>` tại [`assets/models/ATTRIBUTION.md`](./assets/models/ATTRIBUTION.md).

---

© 2026 **Ngô Minh Tú** · ShowSpace 3D Virtual Showroom.
