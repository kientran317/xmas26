export const metadata = { title: 'Quyền riêng tư · Secret Santa' }

// Trang chính sách quyền riêng tư: Google yêu cầu có link này để mở đăng nhập cho mọi tài khoản.
export default function Page() {
  return (
    <main className="screen" style={{ gap: 16, maxWidth: 640, margin: '0 auto' }}>
      <a className="back" href="/">Cây thông</a>
      <h1 className="h-lg">Quyền riêng tư</h1>
      <p className="muted-d" style={{ fontSize: 15 }}>
        Secret Santa là app nội bộ để một nhóm nhỏ chơi đổi quà Giáng sinh ẩn danh.
      </p>
      <div className="info">
        <strong>App lưu những gì</strong>
        <span className="muted-d">
          Mã định danh tài khoản Google (một dãy số Google cấp, không phải email), tên bạn tự nhập,
          nickname app gán, thiệp bạn viết, thiệp bạn được gán để tặng và việc bạn đã chuẩn bị quà hay chưa.
        </span>
      </div>
      <div className="info">
        <strong>App không lấy gì từ Google</strong>
        <span className="muted-d">
          Người chơi đăng nhập chỉ với quyền cơ bản (openid): app không nhận tên, email hay ảnh của bạn.
          Riêng trang quản trò xin thêm email để kiểm tra đúng tài khoản quản trò; email chỉ dùng để so sánh, không lưu lại.
        </span>
      </div>
      <div className="info">
        <strong>Ai xem được</strong>
        <span className="muted-d">
          Mỗi người chỉ nhận phần mình được xem. Trước buổi tặng quà, không ai (kể cả quản trò) thấy trong app
          nickname nào là của ai. Ai tặng ai được lật trên màn hình chung trong buổi tặng quà; sau đó những người trong cuộc chơi xem lại được trên app. Dữ liệu không được bán hay chia sẻ cho bên nào khác.
        </span>
      </div>
      <div className="info">
        <strong>Xoá dữ liệu</strong>
        <span className="muted-d">
          Nhắn quản trò để được gỡ khỏi cuộc chơi; dữ liệu của bạn sẽ bị xoá. Sau mùa Giáng sinh, toàn bộ dữ liệu cuộc chơi sẽ được xoá.
        </span>
      </div>
    </main>
  )
}
