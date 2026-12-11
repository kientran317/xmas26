# Cây thông đổi quà

Web app đổi quà Giáng sinh ẩn danh cho team. Luật chơi ở [docs/design-doc.md](docs/design-doc.md), bản giao kỹ thuật ở [docs/ban-giao.md](docs/ban-giao.md).

**Đưa app lên mạng:** làm theo [docs/trien-khai.md](docs/trien-khai.md).

## Chạy thử trên máy

```bash
npm install
cp .env.example .env.local
npm run dev
```

Mở http://localhost:3000. Khi chưa có `DATABASE_URL`, app dùng Postgres nhúng (PGlite) lưu ở `.data/`. Với `DEV_LOGIN=1`, trang Tham gia và trang Quản trò có ô đăng nhập giả, không cần Google; tắt hẳn trên bản deploy.

Tạo nhanh 9 người chơi mẫu đã treo thiệp:

```bash
curl -X POST "http://localhost:3000/auth/dev/seed?n=9"
```

Xoá dữ liệu thử: dừng app rồi xoá thư mục `.data/`.

## Test

```bash
npm test
```

| File | Kiểm tra |
| --- | --- |
| `tests/algo.test.ts` | Thuật toán rút thăm, thứ tự công bố, gỡ người sau khi rút, nickname, vị trí trên cây |
| `tests/views.test.ts` | Từng dòng của bảng quyền xem, cho người chơi ở 3 giai đoạn, khách và quản trò |
| `tests/game.test.ts` | Luồng nghiệp vụ trên Postgres nhúng, theo tiêu chí nghiệm thu |
| `tests/google.test.ts` | Scope đăng nhập Google và kiểm tra email quản trò |

## Cấu trúc

| Đường dẫn | Nội dung |
| --- | --- |
| `lib/algo.ts` | Thuật toán thuần: nickname, slot, vòng tặng, thứ tự công bố |
| `lib/views.ts` | Quyền xem: cắt dữ liệu theo người xem trước khi trả về |
| `lib/game.ts` | Nghiệp vụ, mỗi hành động kiểm tra phase trong transaction |
| `lib/db.ts` | Kết nối Postgres (Vercel Marketplace) hoặc PGlite; schema tự tạo |
| `lib/session.ts`, `lib/google.ts` | Phiên cookie httpOnly, đăng nhập Google OIDC + PKCE |
| `app/actions.ts` | Server Actions, kiểm tra người chơi hay quản trò |
| `app/` | Các trang: `/`, `/tham-gia`, `/thiep`, `/la-tham`, `/quan-tro`, `/quan-tro/cong-bo` |
