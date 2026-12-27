# Nguồn mô hình 3D & bản quyền (ShowSpace 3D — Ngô Minh Tú)

Các mô hình glTF 2.0 PBR (`.glb`) đóng gói nội bộ dùng để hiển thị 3D thực tế trong ứng dụng (xe ô tô, tiếp tân ảo 3D và nội thất showroom):

## 1. Mô hình Xe Ô Tô 3D Thật (5 mẫu riêng biệt)
| File trong app | Mô hình gốc | Nguồn | Giấy phép | Dùng cho |
|---|---|---|---|---|
| `bmw_m8_2020.glb` | BMW M8 2020 | [Vivekkk-1/3D-Models](https://github.com/Vivekkk-1/3D-Models/tree/main/Cars) | **CC BY 4.0** | BMW M8 Competition 2020 |
| `mercedes_sedan.glb` | BMW 2018 Luxury Sedan | [Vivekkk-1/3D-Models](https://github.com/Vivekkk-1/3D-Models/tree/main/Cars) | **CC BY 4.0** | Mercedes-Benz C300 AMG 2025 (mô hình sedan 3D thật) |
| `concept_car.glb` | Car Concept PBR | [Khronos glTF-Sample-Assets](https://github.com/KhronosGroup/glTF-Sample-Assets/tree/main/Models/CarConcept) | **CC BY 4.0** | BMW X5 xDrive40i M Sport (mô hình PBR thật) |
| `electric_suv.glb` | Concept Car 037 | [Vivekkk-1/3D-Models](https://github.com/Vivekkk-1/3D-Models/tree/main/Cars) | **CC0 1.0** | VinFast VF8 Plus (xe điện 3D thật) |
| `sports_gt.glb` | Lancia 037 Stradale 1978 | [Vivekkk-1/3D-Models](https://github.com/Vivekkk-1/3D-Models/tree/main/Cars) | **CC BY 4.0** | Porsche Cayenne GTS 2025 (xe thể thao đỏ 3D thật) |

## 2. Mô hình Tiếp Tân Người Thật 3D (3 mẫu điêu khắc từ ảnh người thật)
| File trong app | Nguồn ảnh người thật | Kiểu dựng 3D | Dùng cho |
|---|---|---|---|
| `avatar_mc_nam_3d.glb` | `assets/images/host_mc_nam.jpg` | Photo-to-3D Relief Dome + Bục Luxury | Minh Khang (`host`) — MC Nam ấm áp |
| `avatar_nu_luxury_3d.glb` | `assets/images/host_nu_luxury.jpg` | Photo-to-3D Relief Dome + Bục Luxury | Thanh Thảo (`luma`) — Nữ Tiếp tân cao cấp |
| `avatar_nam_nhiethuyet_3d.glb` | `assets/images/host_nam_nhiethuyet.jpg` | Photo-to-3D Relief Dome + Bục Luxury | Hoàng Nam (`guide`) — Nam Tư vấn nhiệt huyết |

## 3. Mô hình Nội Thất & Decor Showroom 3D Thật (5 mẫu)
| File trong app | Mô hình | Nguồn | Giấy phép | Dùng cho |
|---|---|---|---|---|
| `furniture_lamp.glb` | Anisotropy Barn Lamp | [three.js / Khronos](https://github.com/mrdoob/three.js/tree/dev/examples/models/gltf) | **CC0 1.0** | Đèn Track Rail Ceiling 360° |
| `furniture_shelf.glb` | 4-Tier Alloy Wheel & Accessory Rack | ShowSpace PBR GLB | **ShowSpace PBR** | Kệ Trưng Bày Mâm & Phụ Kiện |
| `furniture_turntable.glb` | Electric Showroom Turntable Ø4m | ShowSpace PBR GLB | **ShowSpace PBR** | Bục Xoay Điện Ø4m Tải Trọng 2.5T |
| `furniture_led_backdrop.glb` | Brand LED Video Wall P2.5 | ShowSpace PBR GLB | **ShowSpace PBR** | Backdrop LED Wall Thương Hiệu |
| `furniture_logo_pillar.glb` | Inox 304 Showroom Monolith Pillar | ShowSpace PBR GLB | **ShowSpace PBR** | Trụ Logo Showroom Inox |

**Viewer:** `assets/web/model-viewer.min.txt` là bản đóng gói `@google/model-viewer@4.4.0` (Apache License 2.0, © 2018-2025 Google Inc.). Đổi đuôi thành `.txt` để Metro coi là asset tĩnh thay vì module JS.
