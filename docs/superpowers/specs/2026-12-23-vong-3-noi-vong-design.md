# Vòng 3: lật thiệp nối vòng, có hiện người tặng

Người dùng chốt ngày 23/12/2026, sau khi bấm thử bản mẫu `de-xuat-vong-3/`.

**Mục đích:** quản trò share màn hình, cả team cùng đoán và biết ai tặng ai, buổi tặng quà liền mạch cho 17 người.

**Cách làm đã cân nhắc**
- Nối vòng (đã chọn): Santa vừa lộ là người nhận kế tiếp. Nhanh, 18 lần đoán; từ thiệp 2 không còn đoán nickname.
- Ngẫu nhiên: thiệp nào cũng đoán đủ hai lần (34 lần), nhưng dài và mỗi người phải lên hai lần rời nhau.

**Luồng:** màn "Giờ tặng quà!" → thiệp 1: lật tên, lật Santa → mỗi thiệp sau: lật Santa → màn kết đủ các cặp → Hiện tên cho cả team (bấm hai lần).

**Quy tắc**
- Vòng bắt đầu từ người đầu tiên trong `reveal_order`, rồi đi ngược từ người nhận tới người tặng.
- Bổ sung 24/12: màn chiếu dùng chính cây thông của trang chủ thay cho bố cục hai cột và dải nickname. Nút chính cho đèn chạy tới thiệp kế; thiệp mở ra giống tấm đọc thiệp, chạm ô úp để lật tên và Santa; thiệp lật xong sáng đèn, hiện tên trên cây.
- Bổ sung theo yêu cầu người dùng: quản trò chạm một thiệp trên cây để lật đúng thiệp đó, dùng lẫn với nối vòng lúc nào cũng được. Thiệp tự chọn luôn bắt đầu bằng lật tên, kể cả khi chủ thiệp đã lộ là Santa, vì cả team chưa biết nickname đó là của ai. Thiệp bỏ dở vẫn được nối vòng đi qua sau.
- Máy chủ giữ những gì đã lật (`game.reveal_log`) và chỉ trả cho màn chiếu phần đã lật, nên chính quản trò cũng không xem trước được. Tải lại trang vẫn ở đúng thiệp.
- Dải nickname xếp theo bảng chữ cái, để không lộ ai kế tiếp.
- Trước khi Hiện tên cho cả team, điện thoại không nhận ai tặng ai. Sau đó, người chơi mở thiệp nào cũng thấy tên thật và Santa (người dùng yêu cầu thêm ngày 23/12); khách và tài khoản chưa tham gia thì không.
- Đã bắt đầu thì không gỡ người chơi được nữa, vì vòng sẽ đổi giữa chừng.

**Tự quyết:** nhắc ai chưa rút thiệp, chưa gói quà nằm ở bảng quản trò, không nằm trên màn chiếu. Bảng quản trò vẫn giữ lối dự phòng để hiện tên từ xa khi quản trò vắng, gập lại để khó bấm nhầm.
