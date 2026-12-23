# Cây thông đổi quà

Web app đổi quà Giáng sinh ẩn danh cho team Product (khoảng 10 người), host trên Vercel.
Người dùng không rành kỹ thuật: mọi hướng dẫn cho họ viết từng bước, mỗi bước một việc, bằng tiếng Việt.

## Tài liệu (đọc hết trước khi viết code)

1. `docs/design-doc.md`: luật chơi, 3 giai đoạn, ai thấy gì, ngoại lệ, rủi ro. Sơ đồ luồng: `docs/user-flow.png`.
2. `docs/ban-giao.md`: stack, mô hình dữ liệu, quyền xem, hành động, thuật toán, design tokens, biến môi trường, tiêu chí nghiệm thu.
3. `docs/design/`: 10 màn hình thiết kế. Thứ tự và tên màn ở `docs/design/canvas.json`.

Khi tài liệu mâu thuẫn: design doc thắng về luật chơi, `docs/design/` thắng về giao diện.

## Cách đọc thư mục docs/design

- Mỗi file `.dc.html` là một màn hình, viết bằng HTML với style inline. Đây là bản thiết kế tham chiếu, không phải code để chạy: bỏ qua `support.js`, thẻ `<x-dc>`, `<helmet>`, `<sc-if>`, `<sc-for>` và các chỗ `{{...}}`.
- Lấy màu, cỡ chữ, khoảng cách, bo góc và bố cục từ style inline; token chuẩn nằm ở mục Design tokens trong `docs/ban-giao.md` và ở `NenTang.dc.html`.
- Tên người, nickname và wishlist trong thiết kế là dữ liệu mẫu.

| File | Màn hình | Đường dẫn |
| --- | --- | --- |
| Main.dc.html | Cây thông khi chưa đăng nhập, kèm lịch trình 3 giai đoạn; chạm thiệp sẽ dẫn tới đăng nhập | / |
| ThamGia.dc.html | Đăng nhập Google, nhập tên | /tham-gia |
| Nickname.dc.html | Nhận nickname | /tham-gia |
| VietThiep.dc.html | Thiệp của tôi: 3 món quà, lưu ý cho người tặng | /thiep |
| DocThiep.dc.html | Đọc một thiệp trên cây | / |
| LaTham.dc.html | Lá thăm của tôi | /la-tham |
| Desktop.dc.html | Cây thông trên màn hình lớn | / |
| QuanTro.dc.html | Bảng quản trò | /quan-tro |
| CongBo.dc.html | Màn công bố | /quan-tro/cong-bo |
| NenTang.dc.html | Nền tảng thị giác: màu, chữ, thành phần | (tham chiếu) |

## Quy tắc không được vi phạm

- Máy chủ không bao giờ trả tên thật kèm nickname cho người chơi trước khi công bố.
- Máy chủ không bao giờ trả "ai tặng ai" cho người chơi trước khi công bố (phase `revealed`). Sau khi công bố, chỉ trả cho người chơi và quản trò, không trả cho khách hay tài khoản chưa tham gia (chốt 23/12/2026). Trước đó, chỉ màn tặng quà của quản trò có, và chỉ phần đã lật tới.
- Người chơi đăng nhập Google chỉ với scope `openid`. Riêng trang quản trò xin thêm `email`, và chỉ cho vào khi email đã xác minh trùng `ADMIN_EMAIL`.

## Thứ tự làm

1. Dựng dự án và schema.
2. Luồng người chơi.
3. Bảng quản trò.
4. Rút thăm.
5. Màn công bố.
6. Hoàn thiện giao diện theo `docs/design/`.

Sau mỗi bước: chạy thử, đối chiếu với tiêu chí nghiệm thu trong `docs/ban-giao.md`, báo mục nào chưa đạt. Viết test cho thuật toán rút thăm và cho từng dòng của bảng quyền xem.

## Còn mở

- Gói Vercel (Hobby hay gói của công ty): nhắc người dùng ở cuối, kèm lưu ý trong design doc.
- Hướng dẫn người dùng tạo OAuth client trên Google Cloud Console từng bước, và nhắc chuyển sang In production.
