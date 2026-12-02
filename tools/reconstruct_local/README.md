# ShowSpace — Máy chủ dựng 3D tự tải (COLMAP local) — Ngô Minh Tú

Không dùng cloud, không API key, không cần Python. Chạy bằng **Node.js đã có trên máy** (Node 18+; máy này đang dùng Node 26).

## 1. Tải COLMAP về máy

1. Vào <https://github.com/colmap/colmap/releases> → tải file Windows mới nhất, ví dụ `COLMAP-x.y.z-windows-cuda.zip` (có CUDA) hoặc bản CPU nếu máy không có NVIDIA GPU.
2. Giải nén, ví dụ ra `C:\COLMAP-windows-cuda\`. Kiểm tra có file `COLMAP.bat`.
3. (Khuyến nghị) tải thêm `vocab_tree_flickr100K_words32K.bin` từ trang release nếu dùng chế độ VOCABULARY_TREE.

> COLMAP là phần mềm mã nguồn mở, giấy phép BSD. Dense mesh chất lượng cao cần NVIDIA CUDA; CPU vẫn chạy được nhưng chậm hơn và mesh thô hơn.

## 2. Chạy server

PowerShell (dấu `;`, không dùng `&&`):

```powershell
cd "D:\Coding\Mobile 2\showspace3d\tools\reconstruct_local"
$env:COLMAP_BAT = "C:\COLMAP-windows-cuda\COLMAP.bat"
node server.js
```

Mặc định server nghe `0.0.0.0:8420`. Kiểm tra:

```powershell
curl.exe http://localhost:8420/health
curl.exe http://localhost:8420/api/system
```

## 3. Cấu hình trong app ShowSpace

- Mở **Hồ sơ DN → Máy chủ dựng 3D tự tải**:
  - Chạy Web `localhost`: giữ `http://localhost:8420`.
  - Chạy điện thoại: nhập `http://<IP-LAN-của-PC>:8420` (lấy bằng `ipconfig`, ví dụ `192.168.1.10`).
  - Bấm **Kiểm tra kết nối**.
- Vào Step 2 quét/chụp tối thiểu 8 ảnh thật (khuyến nghị 48/60 góc theo nghiệp vụ), rồi Step 3 bấm **Dựng 3D Từ Ảnh Chụp Thật**.
- Khi xong, app tự tải `.glb` về và dùng nó thay mô hình minh họa ở Step 3/5/7/9 và AR.

### Lưu ý mạng trên điện thoại
- **Android**: cần cho phép HTTP thường (cleartext) tới IP LAN. Expo có thể khai báo `android.usesCleartextTraffic: true` trong `app.json`; nếu vẫn bị chặn, dùng HTTPS/ngrok.
- **iOS**: ATS chặn HTTP thường. Dùng `localhost` khi chạy simulator hoặc cấu hình ATS exception/local network permission trong bản build thật.

## 4. Luồng xử lý

```
≥8 ảnh (tối thiểu) / 48 ảnh (khuyến nghị) --POST /api/jobs--> jobs/<id>/images
        -> COLMAP automatic_reconstructor (SfM + MVS + Poisson)
        -> dense/0/meshed-poisson.ply
        -> convert-ply-to-glb.js -> model.glb
        -> GET /api/jobs/<id>/model.glb -> <model-viewer> trong app
```

Các file tạm nằm trong `tools/reconstruct_local/jobs/<id>/`. Xóa thư mục `jobs` để dọn.

## 5. API

| Method | Endpoint | Mô tả |
|---|---|---|
| GET | `/health` | `{ ok, ready }` — `ready=true` chỉ khi đã cấu hình `COLMAP_BAT` |
| GET | `/api/system` | Thông tin cấu hình COLMAP |
| POST | `/api/jobs` | Multipart field `images` (nhiều file), trả `{ id }` |
| GET | `/api/jobs/{id}` | `{ status, progress, message, modelUrl }` |
| GET | `/api/jobs/{id}/model.glb` | Tải file GLB |

## 6. Chuyển PLY sang GLB độc lập

```powershell
node convert-ply-to-glb.js jobs\job-xxx\dense\0\meshed-poisson.ply out.glb
```
