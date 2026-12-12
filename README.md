# Infiniti CarOS 2.0

Dashboard tiếng Việt, phong cách kính và bố cục ưu tiên màn hình ngang. Hai bản chạy độc lập: **Web/PWA** để thử nhanh và **Flutter Android/iOS** để phát triển tích hợp điện thoại. Không phải sản phẩm của Apple và không thay thế giao diện CarPlay hay Android Auto. **Chỉ cấu hình, nhập đích hoặc thao tác khi đã đỗ xe.**

[Mở Infiniti CarOS Web](https://infiniti-money.github.io/CarOS/) · [Hướng dẫn Web/PWA](docs/WEBAPP.md) · [Lộ trình 48 tiêu chí](docs/ROADMAP.md)

## Mục lục

- [Bắt đầu](#bắt-đầu) · [Màn hình và chức năng](#màn-hình-và-chức-năng)
- [Kiến trúc](#kiến-trúc) · [Kiểm thử và phát hành](#kiểm-thử-và-phát-hành)
- [Ảnh giao diện](#ảnh-giao-diện) · [An toàn, quyền riêng tư và giấy phép](#an-toàn-quyền-riêng-tư-và-giấy-phép)

## Bắt đầu

### Web và PWA

Mở [bản Web](https://infiniti-money.github.io/CarOS/) hoặc chạy máy chủ cục bộ từ thư mục gốc:

```sh
python3 scripts/generate_web_icons.py
node --test webapp/*.test.mjs
python3 -m http.server 8080 --bind 127.0.0.1 --directory webapp
```

Mở `http://127.0.0.1:8080/`. Nếu cần kiểm MapLibre 3D, chuẩn bị bản **6.19.0** vào `webapp/vendor/` theo bước tương ứng trong [workflow Web](.github/workflows/webapp.yml). Không có DEM/OSRM mặc định: chỉ cấu hình nguồn HTTPS được phép, có CORS và ghi công phù hợp. Map và GPS không tự xác nhận là đã kết nối khi thiếu dữ liệu.

Trên iPhone mở bằng Safari → **Chia sẻ → Thêm vào màn hình chính**. Trên Android dùng **Cài ứng dụng** hoặc **Thêm vào màn hình chính** nếu trình duyệt hỗ trợ. PWA lưu khung giao diện, không tải trước bản đồ ngoại tuyến. Khoá ngang, GPS, camera và âm thanh tùy trình duyệt và quyền cấp. Thử sản phẩm trên thiết bị thật là bước riêng.

### Flutter Android/iOS

CI ghim Flutter **3.44.2**; iOS cần macOS/Xcode. Làm trên checkout thử để scaffold không ghi đè thay đổi đang làm. Ví dụ Android:

```sh
flutter create --platforms=android --org com.infinitimoney --project-name infiniti_caros .
python3 scripts/configure_location.py android
python3 scripts/configure_phone_audio.py android
flutter pub get
flutter analyze
flutter test
flutter run
```

Với iOS, tạo scaffold `--platforms=ios`, đổi hai lệnh cấu hình thành `ios`, rồi chạy `python3 scripts/configure_ios_floor.py`. [Workflow native](.github/workflows/verify.yml) là đối chiếu cho APK debug và iOS simulator; chúng không phải sản phẩm phân phối đã ký.

## Màn hình và chức năng

Web mở ở `/`; các chức năng dưới đây chuyển qua Launcher hoặc Settings, không phải các URL độc lập.

| Điểm vào trên Web | Dùng để | Điều kiện hoặc giới hạn |
| --- | --- | --- |
| Home, SmartBar, Settings | Chuyển màn hình; tùy chỉnh biểu tượng, sáng/tối, bố cục và chỉ số hiển thị theo hỗ trợ | Kính CSS, không phải Liquid Glass native; không có backend tài khoản |
| Maps, Parking | Bản đồ 2D, vị trí đỗ, tuyến và ETA khi đã cấu hình | Tile cần mạng; 3D cần WebGL và DEM hợp lệ; ETA không có dữ liệu giao thông |
| Music, Radio, Podcasts | Âm thanh người dùng chọn; mở dịch vụ ngoài; nghe nguồn radio cấu hình | Không tự đọc thư viện iOS hay tích hợp OAuth/MusicKit; radio phụ thuộc nguồn |
| Phone, Messages | Chọn/nhập số và xác nhận mở ứng dụng hệ thống | Không tự gọi hoặc sao chép lịch sử cuộc gọi |
| Dashcam, Safety | Đoạn ghi camera tiền cảnh theo quyền; lưu video thủ công | Không phải dashcam nền hoặc hệ thống an toàn được chứng nhận |
| Co-Pilot, Calendar, Shortcuts | Mở các màn hình hỗ trợ; Co-Pilot khởi hành/kết thúc thủ công | Không điều khiển Siri Web, không đọc lịch hệ thống trên Web |

Ở Flutter, xem [bản đồ và GPS](docs/GPS.md), [dẫn đường](docs/NAVIGATION.md), [giải trí](docs/ENTERTAINMENT.md), [liên lạc](docs/COMMUNICATION.md), [camera](docs/DASHCAM.md) và [launcher](docs/LAUNCHER.md). [CarPlay/Android Auto](docs/CAR_INTEGRATION.md) là thử nghiệm chọn bật riêng, cần quyền và phê duyệt chính thức; không mặc định có telemetry, dữ liệu OBD-II hay tích hợp xe đã nghiệm thu.

## Kiến trúc

```mermaid
flowchart LR
    W["Trình duyệt / PWA"] --> S["webapp: giao diện và dữ liệu cục bộ"]
    S -->|"khi người dùng cho phép"| M["Nguồn bản đồ / radio được cấu hình"]
    P["Android / iOS"] --> F["lib: Flutter"]
    F -->|"bản thử riêng"| N["native/car: host được cấp quyền"]
```

- [webapp/](webapp/) chứa shell, module bản đồ/media, Service Worker và manifest.
- [lib/](lib/) chứa bản Flutter, quyền, trạng thái giao diện và nghiệp vụ.
- [native/](native/) chứa tích hợp theo hệ điều hành; [scripts/](scripts/) hỗ trợ sinh icon, cấu hình và kiểm gói.
- [test/](test/) chứa kiểm thử Flutter; kiểm logic Web nằm trong `webapp/*.test.mjs`; [kịch bản E2E](scripts/webapp-e2e.cjs) chạy với fixture.

## Kiểm thử và phát hành

- [Web CI](.github/workflows/webapp.yml): Node, manifest, Chromium và fixture GPS/camera/radio/bản đồ. Chỉ job nhánh `main` phù hợp có quyền đưa Web lên GitHub Pages; README không phát hành bản mới.
- [Flutter CI](.github/workflows/verify.yml): phân tích, kiểm thử, APK debug kèm manifest SHA và bản dựng iOS simulator. Xem [xác minh APK và quay lui](docs/RELEASE_RECOVERY.md). Checksum không thay chữ ký.
- Thiết bị iPhone/Android và màn hình xe thật, provider GPS/tuyến/bản đồ, quyền native và hành vi âm thanh là các gate nghiệm thu riêng. [Ma trận lộ trình](docs/ROADMAP.md) ghi bằng chứng theo mốc, không coi mọi mục đã hoàn thành.
- Báo lỗi với trình duyệt/OS, bản Web hay Flutter, commit hoặc phiên bản, bước tái hiện và ảnh đã xóa số điện thoại, vị trí, biển số/tệp cá nhân.

## Ảnh giao diện

![Biểu tượng CarOS Web, không phải ảnh màn hình](webapp/icon.svg)

Ảnh **Home và SmartBar** chụp từ Web trên localhost, đúng nguồn `87bc8f0`, bằng Chromium. Không dùng vị trí, tài khoản hay danh bạ cá nhân.

| Desktop 1440 × 900 | Điện thoại ngang 844 × 390 (viewport mô phỏng) |
| --- | --- |
| ![Launcher trên desktop](docs/screenshots/qa-desktop.jpg) | ![Launcher trong khung điện thoại ngang](docs/screenshots/qa-mobile-ngang.jpg) |

Xem [tài liệu thiết kế](docs/DESIGN.md) và [đặc tả launcher](docs/LAUNCHER.md). Còn thiếu ảnh Maps, Parking, Media và Settings, cũng như ảnh iPhone hoặc màn hình xe thật.

## An toàn, quyền riêng tư và giấy phép

- Đọc [an toàn sử dụng](docs/SAFETY.md) và [quyền riêng tư](docs/PRIVACY.md). Không tự suy đoán tốc độ hoặc vị trí; việc mở ứng dụng ngoài vẫn cần người dùng xác nhận.
- Bật camera, GPS hoặc gửi tọa độ đến nhà cung cấp theo hành động và quyền rõ ràng. Xóa dữ liệu cục bộ khi dùng thiết bị chung.
- Giao diện không dùng tài sản Apple độc quyền. Giữ ghi công thư viện `flutter_carplay` theo [giấy phép MIT](licenses/flutter_carplay.MIT.txt).
