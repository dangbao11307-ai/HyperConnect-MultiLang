# Gói Đa Ngôn Ngữ Xiaomi HyperConnect (Interconnectivity) `2.0.5.610`

Bộ mở khóa đa ngôn ngữ (**Tiếng Việt**, **English**, **简体中文**, **Theo hệ thống**) dành cho ứng dụng **Xiaomi Interconnectivity / Kết nối Xiaomi** (`C:\Program Files\MI\HyperConnect\2.0.5.610`) trên Windows.

## Tính năng đã tích hợp
- **Việt hóa toàn diện 100%**: Dịch đầy đủ **2.590** chuỗi giao diện chính, **108** chuỗi thông báo hệ thống / hộp thoại điều khiển, **20** tác vụ nhanh và toàn bộ **Menu khay hệ thống (System Tray)**.
- **Mở khóa Tiếng Anh chính chủ (`English`)**: Gỡ bỏ giới hạn khóa tiếng Trung trên Windows để sử dụng đầy đủ gói Tiếng Anh gốc của Xiaomi.
- **Menu chọn ngôn ngữ trực tiếp trong Cài đặt**:
  - Vào **Cài đặt (Settings)** -> **Chung (General)** -> **Ngôn ngữ hiển thị (Display Language)** để chuyển tức thì giữa **Tiếng Việt**, **English**, **简体中文**, hoặc **Theo hệ thống** mà không cần khởi động lại ứng dụng.
- **Đồng bộ Xiaomi Cloud tiếng Việt**: Tự động kích hoạt gói `vi-VN` cho Thư viện đám mây, Ghi chú đám mây và Tìm thiết bị.
- **Khay lưu trữ sao chép & File (Clipboard & File Shelf)**:
  - Nút nổi góc phải dưới màn hình (hoặc phím tắt **`Ctrl + Shift + V`** / mục **Khay lưu trữ** trong menu chuột phải dưới khay hệ thống).
  - **Tự động lưu lịch sử sao chép** (văn bản, đường link, hình ảnh chụp màn hình) và lưu bền vững qua các lần khởi động lại.
  - **Kéo thả File vào để giữ tạm**, hoặc **kéo File trực tiếp từ Khay ra ngoài** vào Zalo, Explorer, hay khung Truyền tệp của HyperConnect; hỗ trợ Ghim, Tìm kiếm, Lọc nhanh, Chép lại 1 chạm.
- **Tương thích Kéo & Thả (Drag & Drop)**: Trình cài đặt tự khởi chạy lại ứng dụng với quyền người dùng chuẩn qua Windows Explorer để giữ nguyên tính năng kéo thả truyền tệp.

## Cách cài đặt (1 cú nhấp chuột)
1. Nhấp đúp chạy file **`CaiDat-DaNgonNgu.bat`**.
2. Bấm **Yes** ở hộp thoại xác nhận quyền Administrator (Windows UAC).
3. Script sẽ tự động đóng bản đang mở, sao lưu bản gốc (`.bak`), chép gói đa ngôn ngữ và mở lại **Kết nối Xiaomi** bằng **Tiếng Việt** ngay trên màn hình.

## Khôi phục bản gốc
- Khi cần quay về bản gốc nguyên trạng của Xiaomi, chỉ cần nhấp đúp chạy **`KhoiPhuc-BanGoc.bat`** và bấm **Yes**.

## Cấu trúc thư mục
- `CaiDat-DaNgonNgu.bat` — Bộ cài đặt tự động 1 click (kèm tự sao lưu `.bak`).
- `KhoiPhuc-BanGoc.bat` — Bộ khôi phục bản gốc 1 click.
- `build/app.asar` & `build/hyperConnect.exe` — Gói ứng dụng đa ngôn ngữ đã kiểm chứng toàn vẹn SHA-256 (`archive_win.cc`).
- `dictionaries/` — Bộ từ điển nguồn Tiếng Việt (`renderer_vi.json`, `main_vi.json`, `quick_actions_vi.json`) lưu trữ sẵn để tái sử dụng nhanh khi Xiaomi cập nhật phiên bản mới.
