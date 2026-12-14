# Hướng dẫn đưa app lên mạng

> Trạng thái ngày 13/12/2026: Phần 1 tới 7 đã xong. Repo `kientran317/xmas26`, project Vercel `xmas26`, **ĐỊA_CHỈ_APP** là `xmas26-beryl.vercel.app`, cơ sở dữ liệu Neon `xmas26-db` (gói Free). Đăng nhập Google: project Google Cloud `Cay thong doi qua` (tạo bằng Gmail cá nhân vì tài khoản công ty không được tạo project), client `Cay thong web`, trạng thái In production, trang quyền riêng tư `/rieng-tu`. Biến trên Vercel: `ADMIN_EMAIL`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` (không dùng `SESSION_SECRET`). Còn lại: Phần 8.

Làm lần lượt từ trên xuống. Mỗi bước chỉ một việc. Cả quá trình mất khoảng 30 phút.

Bạn cần sẵn:

- Tài khoản Google quản trò: email đã khai ở biến `ADMIN_EMAIL`
- Một tài khoản GitHub
- Một tài khoản Vercel (đăng nhập bằng GitHub là tiện nhất)

## Phần 1. Đưa code lên GitHub

1. Mở https://github.com/new.
2. Ô **Repository name**: gõ `cay-thong-doi-qua`.
3. Chọn **Private**.
4. Bấm **Create repository**.
5. Nhắn Claude Code: "đẩy code lên repo GitHub vừa tạo", kèm link repo. Claude Code sẽ làm phần còn lại.

## Phần 2. Tạo project trên Vercel

1. Mở https://vercel.com/new.
2. Ở dòng repo `cay-thong-doi-qua`, bấm **Import**.
3. Không đổi gì, bấm **Deploy**.
4. Đợi tới khi hiện chữ **Congratulations**. Lúc này mở app sẽ báo lỗi vì chưa có cơ sở dữ liệu; bình thường.
5. Bấm **Continue to Dashboard**.
6. Ở mục **Domains**, chép lại địa chỉ app, dạng `cay-thong-doi-qua.vercel.app`. Từ đây gọi là **ĐỊA_CHỈ_APP**.

## Phần 3. Cài cơ sở dữ liệu

1. Trong project trên Vercel, bấm tab **Storage**.
2. Bấm **Create Database**.
3. Chọn **Neon** (Postgres), bấm **Continue**.
4. Chọn gói **Free**, vùng gần Việt Nam nhất (ví dụ Singapore), bấm **Continue**.
5. Đặt tên tuỳ ý, bấm **Create**.
6. Ở màn tiếp theo, bấm **Connect** để nối vào project `xmas26`.

Vercel tự nạp thông tin kết nối vào biến môi trường. App tự tạo bảng ở lần chạy đầu tiên.

## Phần 4. Tạo đăng nhập Google

Làm bằng tài khoản Google quản trò.

1. Mở https://console.cloud.google.com.
2. Bấm ô chọn project ở thanh trên cùng, bấm **New project**.
3. Ô **Project name**: gõ `Cay thong doi qua`. Bấm **Create**.
4. Đợi xong, chọn project vừa tạo ở ô chọn project.
5. Mở https://console.cloud.google.com/auth/overview, bấm **Get started**.
6. **App name**: gõ `Cây thông đổi quà`. **User support email**: chọn email của bạn. Bấm **Next**.
7. **Audience**: chọn **External**. Bấm **Next**.
8. **Contact information**: gõ email của bạn. Bấm **Next**.
9. Tích ô đồng ý, bấm **Continue**, rồi **Create**.
10. Ở menu trái, bấm **Clients**, rồi **Create client**.
11. **Application type**: chọn **Web application**.
12. **Name**: gõ `Cay thong web`.
13. Ở mục **Authorized redirect URIs**, bấm **Add URI**, dán: `https://ĐỊA_CHỈ_APP/auth/callback` (thay ĐỊA_CHỈ_APP bằng địa chỉ ở Phần 2).
14. Bấm **Create**.
15. Một cửa sổ hiện **Client ID** và **Client secret**. Chép cả hai vào một chỗ tạm. Không gửi hai mã này cho ai.
16. Ở menu trái, bấm **Audience**.
17. Ở mục **Publishing status**, bấm **Publish app**, rồi **Confirm**. Trạng thái phải đổi thành **In production**.

Bước 17 bắt buộc. Nếu để **Testing**, chỉ những tài khoản trong danh sách thử mới đăng nhập được.

App chỉ xin quyền đăng nhập cơ bản (`openid`; riêng trang quản trò thêm `email`), nên Google không đòi xét duyệt. Không cần thêm quyền nào ở mục **Data access**.

## Phần 5. Tạo chuỗi bí mật cho phiên đăng nhập

Không bắt buộc: nếu bỏ qua phần này, app tự tạo khoá phiên từ Client secret ở Phần 4.

1. Mở ứng dụng **Terminal** trên máy Mac.
2. Dán lệnh sau rồi bấm Enter:

```bash
openssl rand -base64 32
```

3. Chép dòng chữ vừa hiện ra. Từ đây gọi là **CHUỖI_BÍ_MẬT**.

## Phần 6. Khai báo biến môi trường trên Vercel

1. Trong project trên Vercel, bấm tab **Settings**, rồi **Environment Variables**.
2. Thêm biến `GOOGLE_CLIENT_ID`, giá trị là Client ID ở Phần 4. Bấm **Save**.
3. Thêm biến `GOOGLE_CLIENT_SECRET`, giá trị là Client secret ở Phần 4. Bấm **Save**.
4. Thêm biến `ADMIN_EMAIL`, giá trị là email tài khoản Google quản trò. Bấm **Save**.
5. Nếu đã làm Phần 5: thêm biến `SESSION_SECRET`, giá trị là CHUỖI_BÍ_MẬT. Bấm **Save**.

Không thêm biến `DEV_LOGIN` trên Vercel.

## Phần 7. Deploy lại để app nhận biến mới

1. Bấm tab **Deployments**.
2. Ở dòng trên cùng, bấm dấu ba chấm, chọn **Redeploy**, rồi **Redeploy**.
3. Đợi tới khi trạng thái là **Ready**.

## Phần 8. Mở cuộc chơi

1. Mở `https://ĐỊA_CHỈ_APP/quan-tro`.
2. Bấm **Đăng nhập Google (quản trò)**, chọn tài khoản Google quản trò.
3. Ở mục **Thiết lập**, sửa tên cuộc chơi và ngân sách nếu cần, bấm **Lưu thiết lập**.
4. Bấm **Sao chép link app**, dán vào group chat của team.
5. Bấm **Về cây thông**, tham gia và viết thiệp như mọi người.

Luôn gửi link dạng `https://ĐỊA_CHỈ_APP`. Các link dạng `cay-thong-doi-qua-abc123.vercel.app` (bản xem trước) sẽ không đăng nhập Google được, vì Google chỉ chấp nhận địa chỉ đã khai ở Phần 4.

## Trong lúc chơi

| Việc | Ở đâu |
| --- | --- |
| Xem ai đã tham gia, còn bao nhiêu người chưa treo thiệp | Bảng quản trò, mục Người đã tham gia và Thiệp trên cây |
| Gỡ tên lạ hoặc trùng | Nút **Gỡ** ở dòng của người đó |
| Gỡ thiệp phản cảm hoặc tự làm lộ người viết | **Xem thiệp**, rồi **Gỡ thiệp** |
| Rút thiệp | Thẻ Giai đoạn 2. Nút chỉ bấm được khi ai cũng đã treo thiệp và có từ 3 người |
| Thêm người sau khi đã rút thiệp | **Rút lại từ đầu** (chỉ nên làm khi chưa ai mua quà) |
| Nhắc người chưa chuẩn bị quà | Cột **Quà** trong danh sách người đã tham gia |
| Buổi chia quà | **Bắt đầu tặng quà**, lật từng thiệp, cuối cùng bấm **Hiện tên cho cả team** |

Chỉ bấm **Bắt đầu tặng quà** khi cả team đã tập trung: app của mọi người sẽ hiện lúc bạn mở, và sau đó không rút thiệp lại được nữa.

Bật xác minh hai bước cho tài khoản Google quản trò, và đừng để tài khoản này đăng nhập sẵn trên máy dùng chung: ai vào được tài khoản này là điều khiển được cuộc chơi và mở được màn công bố.
