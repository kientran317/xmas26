# Cây thông đổi quà Giáng sinh: design doc và user flow

Dec 11, 2026 · @Kien

## Tóm tắt

Cây thông đổi quà là một web app host trên Vercel, đăng nhập bằng Google, để team Product (khoảng 10 người) chơi đổi quà Giáng sinh ẩn danh hai chiều. Người tặng chỉ nhận nickname và thiệp wishlist của người nhận, không nhận tên thật. Chỉ quản trò biết ai đứng sau nickname nào, và chính quản trò công bố trong buổi chia quà.

Trạng thái: đang ở bước thiết kế, chưa build.

Tài liệu đi kèm: giao diện ở canvas [Cây thông đổi quà: thiết kế giao diện](design/), bản giao kỹ thuật ở [ban-giao.md](ban-giao.md).

| Hạng mục | Thiết kế |
| --- | --- |
| Nền tảng | Web app host trên Vercel. Người chơi đăng nhập bằng Google và tự nhập tên; quản trò là tài khoản Google quản trò (khai ở biến ADMIN\_EMAIL) |
| Hình thức | Một cây thông chung; mỗi người vào là viết wishlist và treo thiệp lên cây luôn, thiệp hiện ngay dưới nickname |
| Danh tính | App gán cho mỗi người một nickname Giáng sinh ngẫu nhiên khi tham gia |
| Rút thiệp | Khi đủ thiệp, mỗi người được gán ngẫu nhiên một thiệp: nickname và wishlist của người nhận |
| Bí mật | Không ai, kể cả quản trò, thấy trong app ai đứng sau nickname nào trước buổi tặng quà, hay ai tặng ai. Quản trò cũng tham gia chơi |
| Công bố | Quản trò tự bấm trong buổi chia quà; màn hình chung hiện ai đứng sau nickname nào và ai tặng ai, sau đó điện thoại cũng xem lại được khi mở từng thiệp |
| Giai đoạn | Tham gia và gửi thiệp, Rút thiệp, Công bố |

**Có trong bản đầu:** tham gia và nhận nickname, đăng nhập bằng Google, viết và treo thiệp, cây thông chung, rút thiệp một nút, thiệp bạn tặng, tài khoản và bảng quản trò, màn Bắt đầu tặng quà (lật thiệp).

**Không có trong bản đầu:** xin thêm quyền từ tài khoản Google, mã cá nhân, loại trừ cặp, mời qua email, hỏi đáp ẩn danh giữa người tặng và người nhận, sửa thiệp sau khi rút thiệp, nhiều cuộc chơi trong một app, gợi ý mua quà.

### Tiền đề

1. App host trên Vercel, kèm một cơ sở dữ liệu cài từ Vercel Marketplace để lưu người chơi, thiệp và thiệp bạn tặng.
2. Người chơi đăng nhập bằng Google; ai có link cũng đăng nhập được. App chỉ dùng mã định danh của tài khoản để nhận ra người chơi, không xin thêm quyền nào; tên do người chơi tự nhập.
3. Quản trò là tài khoản Google quản trò (khai ở biến ADMIN\_EMAIL), khai báo trong biến môi trường. Riêng ở trang quản trò, app xin thêm quyền đọc email để kiểm tra đúng tài khoản này. Ai đăng nhập được tài khoản này, hoặc vào được project Vercel và cơ sở dữ liệu, đều đọc được mọi dữ liệu.
4. Gói Vercel dùng để chạy app còn chờ chốt ở quyết định 7.

## Quyết định

Năm điểm đầu đã chốt theo nhận xét của quản trò. Hai điểm phát sinh khi chuyển sang Vercel nằm ở bảng bên dưới: điểm 6 đã chốt, điểm 7 còn mở.

| **#** | **Cần chốt** | **Phương án** | **Đề xuất** | **Lý do** | **Đã chốt** |
| --- | --- | --- | --- | --- | --- |
| 1 | Cả team có đăng nhập được Claude trong tổ chức của quản trò không? | Có; Không | Phải là Có | Nếu Không, cây thông chung không chạy được trên nền này. Khi đó quản trò phải nhập thiệp hộ, hoặc app phải dựng trên hạ tầng riêng | Không. App host trên Vercel; người chơi đăng nhập bằng Google, tự nhập tên |
| 2 | Quản trò có tham gia chơi không? | (a) Không chơi, chỉ điều hành; (b) Có chơi, bảng bí mật đóng mặc định; (c) Có chơi và xem hết | (b) | Có quyền xem không có nghĩa là buộc phải xem. Ở (c), quản trò biết trước mình tặng ai và ai tặng mình | Chốt lại ngày 13/12/2026: quản trò có chơi, nhưng bảng quản trò không nối tên thật với nickname và không có ai tặng ai |
| 3 | Thiệp hiện trên cây lúc nào? | (a) Ngay khi treo; (b) Niêm phong tới lúc rút thiệp, rồi mở đồng loạt | (b) | Ở (a), thấy ai vừa vào app là đoán được thiệp mới của ai. (b) còn tạo khoảnh khắc cả cây cùng sáng lên | (a) Ngay khi treo |
| 4 | Sau khi rút thiệp, ai đọc được nội dung thiệp? | (a) Cả team, dưới nickname; (b) Chỉ người rút trúng | (a) | Đúng tinh thần cây thông chung và cho cả team cùng đoán. Đổi lại, nội dung thiệp có thể làm lộ người viết | (a) Cả team đọc được, chỉ hiện nickname |
| 5 | Buổi tặng quà lộ những gì? | (a) Chỉ ai đứng sau nickname nào; (b) Thêm cả ai tặng ai | (b) | Người nhận biết cần cảm ơn ai, và việc lật thiệp đi được theo vòng tặng quà | (a) Chỉ ai đứng sau nickname nào. Đổi thành (b) ngày 23/12/2026: hiện cả ai tặng ai, trên màn hình chung rồi trên app |

### Phát sinh khi chuyển sang Vercel

| # | Cần chốt | Kết quả | Ghi chú |
| --- | --- | --- | --- |
| 6 | App nhận ra từng người chơi bằng cách nào? | Đã chốt: đăng nhập bằng Google. Ai có link cũng đăng nhập được; không xin thêm quyền từ Google; người chơi tự nhập tên; không có mã cá nhân. Số người chơi là số người đã tham gia, không đặt trước | Vì ai có link cũng vào được, quản trò soát danh sách tên trước khi rút thiệp |
| 7 | App chạy trên gói Vercel nào? | Chưa chốt: (a) Hobby, miễn phí; (b) Pro hoặc Enterprise của công ty | [Điều khoản của Vercel](https://vercel.com/legal/terms) giới hạn gói Hobby cho mục đích cá nhân hoặc phi thương mại. Gói Hobby cũng [không deploy được](https://vercel.com/docs/git) từ repo private thuộc một GitHub organization. Không ảnh hưởng tới code |

## Mô hình thông tin

Cuộc chơi có hai vai trò, năm đối tượng và ba trạng thái.

### Vai trò

| Vai trò | Số lượng | Làm được gì |
| --- | --- | --- |
| Quản trò | 1 | Chơi như mọi người chơi. Mở trang quản trò bằng tài khoản Google quản trò (khai ở biến ADMIN\_EMAIL) để thiết lập cuộc chơi, soát danh sách, rút thiệp, gỡ người chơi (theo nickname), công bố |
| Người chơi | Bao nhiêu người tham gia thì bấy nhiêu, gồm cả quản trò | Tham gia, viết và treo thiệp, mở thiệp bạn tặng, báo đã chuẩn bị quà |

### Đối tượng

| Đối tượng | Gồm những gì | Ai tạo | Số lượng |
| --- | --- | --- | --- |
| Cuộc chơi | Tên, ngân sách (350.000 đến 500.000 đ), trạng thái | Quản trò | 1 mỗi app |
| Người chơi | Mã định danh tài khoản Google, tên tự nhập, nickname, đã chuẩn bị quà hay chưa | App, khi một người bấm Tham gia | 1 mỗi người |
| Thiệp | Nickname, 3 món quà mong muốn được nhận, lưu ý cho người tặng, vị trí trên cây | Người chơi | 1 mỗi người chơi |
| Thiệp bạn tặng | Một thiệp được gán ngẫu nhiên cho người tặng: nickname và wishlist của người nhận | App, khi quản trò rút thiệp | 1 mỗi người chơi |
| Bảng quản trò | Danh sách tên (kèm tình trạng chuẩn bị quà) và danh sách thiệp, tách rời nhau | App | 1, chỉ tài khoản quản trò xem được |

### Trạng thái của cuộc chơi

| Trạng thái | Bắt đầu khi | Người chơi làm được | Kết thúc khi |
| --- | --- | --- | --- |
| Tham gia và gửi thiệp | Quản trò tạo cuộc chơi | Đăng nhập Google, nhập tên, nhận nickname, rồi viết và treo thiệp ngay; sửa thiệp; đọc thiệp của người khác dưới nickname | Đủ thiệp và quản trò bấm Rút thiệp |
| Đã rút thiệp | Quản trò bấm Rút thiệp | Xem thiệp bạn tặng, báo đã chuẩn bị quà | Quản trò bấm Hiện tên cho cả team |
| Đã công bố | Quản trò bấm Hiện tên cho cả team | Xem ai đứng sau nickname nào | Không kết thúc |

Đủ thiệp nghĩa là mọi người đã tham gia đều đã treo thiệp; không có số người cố định. Nút Rút lại của quản trò đưa cuộc chơi từ Đã rút thiệp về Tham gia và gửi thiệp.

## Ai thấy gì, khi nào

Trước buổi tặng quà, mỗi người chơi chỉ biết ba điều về danh tính: nickname của mình, thiệp của mình và nickname mình phải tặng. Quản trò cũng vậy: bảng quản trò có danh sách tên và danh sách thiệp, nhưng không nối hai danh sách với nhau.

| Thông tin | Tham gia và gửi thiệp | Đã rút thiệp | Đã công bố |
| --- | --- | --- | --- |
| Ai đã tham gia (tên) | Quản trò; cả team chỉ thấy số đếm | Cả team | Cả team |
| Nickname của một người | Người đó | Người đó | Cả team |
| Nội dung thiệp | Ai đã đăng nhập, dưới nickname, ngay khi treo; chưa đăng nhập chỉ thấy nickname | Cả team, dưới nickname | Cả team, kèm tên thật |
| Tôi tặng nickname nào | Chưa có | Người tặng | Người tặng |
| Ai tặng tôi | Chưa có | Không ai | Cả team, trên màn hình chung khi lật tới, rồi trên app khi mở từng thiệp |
| Ai đã chuẩn bị quà (theo tên) | Chưa có | Quản trò | Quản trò |

Từ 15/12, theo quyết định của quản trò, người đã đăng nhập thấy danh sách tên (khung "N Santa đang chơi") ở mọi vòng, kể cả giai đoạn đầu; danh sách không kèm nickname và không có thiệp mẫu. Lưu ý: ai theo dõi sát có thể đoán được nếu tên mới và thiệp mới hiện cùng lúc. Quản trò thấy danh sách tên để soát tên lạ, nhưng không kèm nickname. Màn Bắt đầu tặng quà là chỗ duy nhất app hiện tên kèm nickname trước khi hiện tên cho cả team; quản trò phải bấm bắt đầu, và app của mọi người hiện lúc bắt đầu. Từ 23/12, theo quyết định của quản trò, màn này hiện cả người tặng, từng người một khi lật tới; phần chưa lật thì chính quản trò cũng không nhận được. Sau khi quản trò bấm Hiện tên cho cả team, người chơi mở thiệp nào trên cây cũng thấy tên thật và Santa của người đó; khách và tài khoản chưa tham gia không thấy người tặng.

## User flow

Luồng chơi đi qua ba giai đoạn với chín bước, và mỗi lần chuyển giai đoạn đều do quản trò bấm.

![User flow: 9 bước, 3 giai đoạn](user-flow.png)

Cuộc chơi không tự chuyển giai đoạn, và nút Rút thiệp chỉ bấm được khi đã đủ thiệp. Bảng dưới đây ghi chi tiết từng bước theo đúng số thứ tự trên sơ đồ.

| # | Giai đoạn | Ai | Làm gì | Thấy gì trên màn hình |
| --- | --- | --- | --- | --- |
| 1 | Tham gia và gửi thiệp | Quản trò | Mở trang quản trò bằng tài khoản Google quản trò (khai ở biến ADMIN\_EMAIL); điền tên cuộc chơi, ngân sách (mặc định 350.000 đến 500.000 đ); dán link app vào group chat | Cây thông còn trống |
| 2 | Tham gia và gửi thiệp | Người chơi, gồm cả quản trò | Mở link, đăng nhập bằng Google, nhập tên, bấm Tham gia | Nickname app vừa gán, kèm lời nhắc giữ kín; app chuyển thẳng sang viết thiệp |
| 3 | Tham gia và gửi thiệp | Người chơi | Viết 3 món quà mong muốn được nhận và lưu ý cho người tặng ngay trong lượt đó, bấm Treo lên cây | Thiệp hiện ngay trên cây dưới nickname, cả team đọc được. Dòng đếm số thiệp đã treo, không kèm tổng |
| 4 | Rút thiệp | Quản trò | Soát danh sách tên và danh sách nickname, gỡ thiệp lạ hoặc người chưa treo thiệp, rồi bấm Rút thiệp khi đã đủ thiệp | Thiệp khoá; app gán ngẫu nhiên cho mỗi người một thiệp |
| 5 | Rút thiệp | Người chơi | Bấm Xem thiệp bạn tặng | Thiệp được gán: nickname và wishlist của người nhận, kèm ngân sách, mẫu nhãn quà |
| 6 | Rút thiệp | Người chơi | Mua quà, ghi nhãn "Gửi: nickname", bấm Đã chuẩn bị quà, đặt quà ở điểm tập kết trước giờ chia quà | Dấu xác nhận của mình. Quản trò thấy ai chưa xong |
| 7 | Tặng quà | Quản trò | Mở màn tặng quà, share màn hình, lật từng thiệp: nối vòng (Santa vừa lộ là người nhận kế tiếp) hoặc bấm vào một nickname để lật thiệp đó | Nickname, 3 món quà và lưu ý cho người tặng, tên thật của chủ thiệp, rồi người tặng |
| 8 | Công bố | Người chơi | Lên nhận món quà mang nhãn nickname của mình khi thiệp được lật | Ngoài app |
| 9 | Công bố | Quản trò | Bấm Hiện tên cho cả team | App của mọi người hiện ai đứng sau nickname nào |

## Màn hình

App có một trang chính là cây thông và năm màn phụ mở từ trang đó. Giao diện dùng tiếng Việt và phong cách Giáng sinh riêng của team.

| Màn hình | Ai dùng | Thành phần chính | Hành động |
| --- | --- | --- | --- |
| Cây thông | Cả team | Cây thông ở giữa, thiệp treo trên cây dưới nickname. Phía trên là tên cuộc chơi và lịch trình 3 giai đoạn: mỗi giai đoạn có trạng thái (đã xong, đang diễn ra, tiếp theo), tên mở đầu bằng icon thay cho số thứ tự (🎄, 🎁, 🎅🏻), ngày dự kiến (giai đoạn 2: Thứ Tư 16/12; giai đoạn 3: Thứ Năm 24/12, đêm Giáng sinh; ghi cứng trong components/Schedule.tsx) và một dòng mọi người sẽ làm gì. Ngày chỉ để mọi người biết trước, quản trò vẫn tự chuyển giai đoạn bằng nút; giai đoạn hiện tại được tô vàng. Ngân sách nằm trong dòng mô tả giai đoạn 2 và số thiệp đã treo, không kèm tổng vì số người không giới hạn | Nút chính đổi theo giai đoạn: Tham gia, Viết thiệp hoặc Sửa thiệp của tôi, Xem thiệp bạn tặng. Chạm một thiệp để đọc, kể cả thiệp của mình (mở giống hệt thiệp người khác, không có dòng đánh dấu); muốn sửa thiệp thì bấm nút Sửa thiệp của tôi; chưa đăng nhập thì chạm vào thiệp sẽ đưa tới đăng nhập Google |
| Tham gia | Người chơi | Nút Đăng nhập bằng Google, rồi ô nhập tên. Sau khi bấm: nickname vừa được gán, rồi chuyển thẳng sang Thiệp của tôi | Đăng nhập bằng Google; Tham gia |
| Thiệp của tôi | Người chơi | Nickname của mình; 3 món quà mong muốn được nhận (bắt buộc đủ 3); lưu ý cho người tặng (không bắt buộc, 1 dòng); lời nhắc đừng ghi chi tiết dễ lộ mình | Treo lên cây; sửa tới khi rút thiệp |
| Thiệp bạn tặng | Người chơi | Thiệp được gán: nickname và wishlist của người nhận, kèm 2 dòng: mua 1, 2 hay cả 3 món tuỳ cân đối trong ngân sách, và mức ngân sách. Một khung lưu ý: có thể viết vài dòng kèm quà; ghi nhãn quà theo mẫu "Gửi: nickname", ký tên hay không tuỳ người tặng, nhưng giữ kín mình tặng ai | Đã chuẩn bị quà |
| Bảng quản trò | Quản trò, sau khi đăng nhập | Thiết lập cuộc chơi; danh sách tên (chỉ tên, sau khi rút thiệp kèm tình trạng chuẩn bị quà, không có thao tác); danh sách nickname kèm đủ nội dung thiệp và nút Gỡ. Hai danh sách không nối với nhau | Rút thiệp, Rút lại, Gỡ người chơi theo nickname |
| Bắt đầu tặng quà | Quản trò, chiếu cho cả team | Màn mở đầu; từng thiệp một, nối vòng: nickname, 3 món quà, lưu ý, tên thật, rồi Santa của người đó; màn kết đủ các cặp | Lật tên; Lật Santa; Thiệp tiếp theo; bấm nickname để chọn thiệp; Hiện tên cho cả team (ở màn kết) |

### Cây thông theo trạng thái

| Trạng thái | Cây thông trông thế nào |
| --- | --- |
| Tham gia và gửi thiệp | Mỗi thiệp hiện ngay khi treo, dưới nickname, ở vị trí ngẫu nhiên; chạm để đọc. Dòng đếm số thiệp đã treo. Cây không có ô trống, mọc thêm hàng khi có thiệp mới |
| Đã rút thiệp | Đủ thiệp và thiệp đã khoá; thiệp mình được gán nổi bật hơn, chỉ mình thấy. Bên cạnh là tên những người chơi |
| Đã công bố | Cây sáng hết đèn và ngôi sao; thiệp hiện thêm tên thật, mở thiệp thì thấy cả Santa |

## Luật chơi và ngoại lệ

Rút thiệp gán ngẫu nhiên cho mỗi người đúng một thiệp, và mỗi thiệp có đúng một người tặng.

### Luật chơi

| Luật | Nội dung | Lý do |
| --- | --- | --- |
| Danh tính | Người chơi đăng nhập bằng Google, tự nhập tên và viết thiệp ngay trong lượt đó. Ai có link cũng đăng nhập được; app không xin thêm quyền nào từ Google | Đăng nhập lại trên máy nào cũng vào đúng người chơi, không cần nhớ mã |
| Nickname | App gán ngẫu nhiên khi bấm Tham gia, bằng tiếng Anh, ghép một tính từ với một nhân vật Giáng sinh: "Sleepy Santa", "Grumpy Gingerbread", "Sunburnt Snowman". Không trùng nhau, không tự chọn, không đổi | Tự chọn dễ lộ gu của từng người |
| Thiệp | Mỗi người một thiệp gồm 3 món quà mong muốn được nhận (bắt buộc; chưa chắc thì ghi chung một chủ đề cũng được) và một lưu ý cho người tặng (không bắt buộc), ví dụ màu yêu thích hay cỡ áo. Người tặng chỉ cần mua 1 trong 3 món; ngân sách còn dư thì mua thêm món khác tuỳ ý. Lời nhắc này hiện ở form viết thiệp, màn nhận nickname, lịch trình trên cây và thiệp bạn tặng. Thiệp hiện trên cây ngay khi treo; sửa được tới khi rút thiệp, sau đó khoá | Người tặng không hỏi được ai, nên thiệp là nguồn tin duy nhất |
| Điều kiện rút thiệp | Đủ thiệp: mọi người đã tham gia đều đã treo thiệp. Tối thiểu 3 người | Mỗi người phải có đúng một thiệp để gán cho người khác |
| Cách rút | App gán ngẫu nhiên cho mỗi người đúng một thiệp, không ai nhận thiệp của chính mình. Bên trong, app xáo thứ tự rồi nối thành một vòng tặng quà. Chốt ngày 16/12: app ưu tiên người tặng có gu giống người nhận (đọc từ thiệp của cả hai), bằng cách xáo nhiều vòng rồi giữ vòng hợp gu nhất | Mỗi thiệp có đúng một người tặng và không có cặp tặng qua lại. Người tặng hiểu món quà hơn. Chỉ ưu tiên, không bắt buộc, nên vẫn khó đoán ai tặng mình; quản trò cũng không xem được kết quả |
| Nhãn quà | Ghi nickname người nhận, không ghi tên người tặng. Quà trong khoảng 350.000 đến 500.000 đ | Người tặng không biết tên thật của người nhận |
| Công bố | Chỉ quản trò bấm được. Công bố ai đứng sau nickname nào và ai tặng ai, lật nối vòng trên màn hình chung (chốt 23/12/2026) | Người nhận biết cần cảm ơn ai, và buổi tặng quà liền mạch |
| Quản trò | Chơi như mọi người chơi; bảng quản trò không cho biết nickname nào của ai hay ai tặng ai | Cả team thoải mái hơn: chính quản trò cũng không biết |

### Ngoại lệ

| Tình huống | Xử lý | Ai bị ảnh hưởng |
| --- | --- | --- |
| Đã nhận nickname nhưng chưa treo thiệp | Vẫn tính là người chơi nên chặn nút Rút thiệp; đăng nhập lại để viết tiếp, hoặc quản trò gỡ người đó | Không ai |
| Tên lạ hoặc tên trùng trong danh sách | Danh sách tên không có nút gỡ, vì quản trò không biết tên nào ứng với nickname nào. Quản trò hỏi trong group chat; nếu là thiệp lạ hoặc trùng thì gỡ theo nickname | Người bị gỡ |
| Đợi lâu mà chưa đủ thiệp | Quản trò nhắc trong group chat, hoặc gỡ người chưa treo thiệp | Người chưa tham gia đứng ngoài cuộc chơi |
| Có thêm người muốn chơi trước khi rút thiệp | Người đó đăng nhập và tham gia như bình thường | Không ai |
| Thiệp phản cảm hoặc tự làm lộ người viết | Quản trò gỡ người đó theo nickname; họ tham gia lại bằng link, nhận nickname mới và viết thiệp mới | Người viết. Thiệp đã hiện từ lúc treo nên có thể đã có người đọc |
| Đổi máy hoặc mất dữ liệu trình duyệt | Đăng nhập lại bằng cùng tài khoản Google | Một người |
| Muốn thêm người sau khi rút thiệp | Quản trò bấm Rút lại: huỷ mọi thiệp bạn tặng, quay về Tham gia và gửi thiệp. Chỉ nên làm khi chưa ai mua quà | Cả team |
| Có người rút lui sau khi rút thiệp | Quản trò bấm Gỡ người chơi: người đang tặng cho người rút lui được gán sang thiệp mà người rút lui đang giữ | Một người |
| Quên nickname của mình | Nickname luôn hiện ở màn Thiệp của tôi | Không ai |
| Sát ngày mà có người chưa chuẩn bị quà | Quản trò thấy theo tên thật và nhắc riêng | Không ai lộ bí mật |
| Quản trò vắng buổi chia quà | Quản trò bấm Hiện tên cho cả team từ xa; cả team tự xem trên app | Mất phần lật từng thiệp |

## Rủi ro và cách chặn

Bí mật được giữ ở máy chủ: mỗi người chỉ nhận về phần mình được xem. Ba lựa chọn đã chốt làm bí mật lỏng hơn mức tối đa: thiệp hiện ngay khi treo, ai có link cũng đăng nhập được, và quản trò thấy danh sách tên từ giai đoạn đầu để soát.

| Rủi ro | Ví dụ | Cách chặn | Phần còn lại |
| --- | --- | --- | --- |
| Lộ qua thời điểm treo thiệp | Một người vừa báo đã tham gia thì cây có thiệp mới | Vị trí thiệp ngẫu nhiên; không hiện giờ treo; cả team chỉ thấy số đếm, không thấy tên ai đã tham gia cho tới khi rút thiệp; nhắc mọi người đừng báo trong group chat lúc vừa gửi | Ai theo dõi cây đúng lúc vẫn đoán được. Rủi ro đã chấp nhận khi chọn hiện thiệp ngay |
| Lộ qua nội dung thiệp | "Giày size 44", "đồ chơi cho mèo nhà mình" | Lời nhắc trên form; quản trò gỡ theo nickname khi thấy | Thiệp hiện ngay nên có thể đã có người đọc |
| Mạo danh khi tham gia | Một người nhập tên của người khác, hoặc người ngoài có link vào chơi | Quản trò soát danh sách tên rồi mới rút thiệp | App không xác minh tên thật, vì không lấy tên hay email từ Google |
| Lộ tài khoản quản trò | Ai có tài khoản quản trò thì xem được hết | Chỉ tài khoản Google quản trò (khai ở biến ADMIN\_EMAIL) mở được trang quản trò; bật xác minh hai bước cho tài khoản này | Không để tài khoản này đăng nhập sẵn trên máy dùng chung |
| Quản trò xem trước | Quản trò bắt đầu tặng quà trước buổi chia quà | App của mọi người hiện lúc quản trò bắt đầu tặng quà; sau đó không rút lại được | Người quản lý project Vercel hoặc cơ sở dữ liệu vẫn đọc được dữ liệu gốc |
| Lộ lúc mang quà tới | Thấy ai ôm hộp quà nào | Điểm tập kết nhận quà trước giờ; nhãn chỉ ghi nickname | Phụ thuộc quy ước ngoài app |
| Soi dữ liệu của app | Người rành kỹ thuật tìm cách đọc dữ liệu phía sau | Máy chủ chỉ trả cho mỗi người phần được xem; bảng quản trò chỉ trả cho tài khoản quản trò và không nối tên với nickname | Ai vào được project Vercel hoặc cơ sở dữ liệu thì đọc được hết |
| Thiệp sơ sài, quà lệch | Thiệp chỉ ghi "gì cũng được" | Thiệp bắt buộc đủ 3 món quà, có gợi ý mẫu và ngân sách hiện ngay trên form; mọi người đọc được thiệp của nhau để tham khảo | Chất lượng thiệp vẫn do người viết |
| Bỏ dở giữa chừng | Mỗi người phải vào app ít nhất hai lượt: tham gia kèm gửi thiệp, rồi mở thiệp bạn tặng | Dòng đếm trên cây; quản trò thấy tên người chưa chuẩn bị quà để nhắc | Cần quản trò nhắc trong group chat ở mỗi giai đoạn |
| Có người không nhận được quà | Người tặng quên mua | Nút Đã chuẩn bị quà; quản trò nhắc theo tên thật | Quản trò nên có một món quà dự phòng |

## Nền tảng và triển khai

App là một web app host trên Vercel; mọi dữ liệu bí mật nằm ở máy chủ và cơ sở dữ liệu, không nằm trên máy người chơi.

| Thành phần | Vai trò |
| --- | --- |
| Web app trên Vercel | Giao diện cây thông và các màn hình; người chơi mở bằng một link và đăng nhập bằng Google |
| Máy chủ của app, chạy trên Vercel | Gán nickname, rút thiệp, và chỉ trả cho mỗi người phần họ được xem |
| Cơ sở dữ liệu từ [Vercel Marketplace](https://vercel.com/docs/marketplace-storage) | Lưu cuộc chơi, người chơi, thiệp và thiệp bạn tặng. Marketplace có Postgres (Neon, Supabase) và Redis (Upstash), dùng được trên mọi gói |
| Tài khoản quản trò | Tài khoản Google của quản trò, khai báo trong biến môi trường ADMIN\_EMAIL |

Các bước triển khai:

1. Đưa code của app lên một GitHub repo.
2. Trên Vercel, bấm New Project, chọn repo đó và bấm Deploy. Từ đó mỗi lần code trên nhánh chính thay đổi, Vercel [tự deploy lại](https://vercel.com/docs/git).
3. Cài một cơ sở dữ liệu từ Vercel Marketplace và nối vào project. Vercel tự nạp thông tin kết nối vào biến môi trường.
4. Tạo một OAuth client loại Web application trên Google Cloud Console, chỉ dùng quyền đăng nhập cơ bản (openid, riêng trang quản trò thêm email), khai báo địa chỉ app làm đường dẫn chuyển hướng, và chuyển trạng thái sang In production. Nếu để Testing, chỉ những tài khoản được thêm vào danh sách thử mới đăng nhập được. Sau đó đặt mã client Google, email quản trò trong biến môi trường của project, rồi deploy lại để app nhận các biến mới.
5. Mở link app, vào trang quản trò bằng tài khoản Google quản trò và tạo cuộc chơi.

## Nguồn

- [Vercel: Deploying Git Repositories](https://vercel.com/docs/git)
- [Vercel: Storage on Vercel Marketplace](https://vercel.com/docs/marketplace-storage)
- [Vercel: Hobby Plan](https://vercel.com/docs/plans/hobby)
- [Vercel: Terms of Service](https://vercel.com/legal/terms)
