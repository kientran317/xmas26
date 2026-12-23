# Bản giao cho Claude Code

Tab này gom những gì Claude Code cần để build app Cây thông đổi quà: stack, dữ liệu, quyền xem, hành động, token giao diện và tiêu chí nghiệm thu. Luật chơi và lý do nằm ở tab design doc; giao diện nằm ở canvas thiết kế.

## Tài liệu nguồn và giả định

Ba tài liệu đi cùng nhau; khi chúng mâu thuẫn, design doc thắng về luật chơi và canvas thắng về giao diện.

| Tài liệu | Dùng để | Ở đâu |
| --- | --- | --- |
| Design doc | Luật chơi, giai đoạn, ai thấy gì, ngoại lệ, rủi ro | [design-doc.md](design-doc.md) |
| Canvas thiết kế | 10 màn hình và nền tảng thị giác | [Cây thông đổi quà: thiết kế giao diện](design/) |
| Bản giao này | Dữ liệu, quyền xem, hành động, token, nghiệm thu | Tab này |

Giả định đang dùng:

1. Người chơi đăng nhập bằng Google, ai có link cũng đăng nhập được. App không xin quyền nào ngoài đăng nhập cơ bản và không lấy tên, email hay ảnh; người chơi tự nhập tên. Số người chơi là số người đã tham gia.
2. Quyết định 7 về gói Vercel chưa chốt và không ảnh hưởng tới code. Ngân sách mặc định 350.000 đến 500.000 đ.
3. Một app chỉ chạy một cuộc chơi.
4. Giao diện chỉ có tiếng Việt.

## Kiến trúc và stack

App là một dự án Next.js chạy trên Vercel, và mọi quy tắc bí mật nằm ở máy chủ. Phiên bản và thư viện cụ thể do Claude Code chọn theo tài liệu hiện hành của Next.js và Vercel.

| Lớp | Lựa chọn | Ghi chú |
| --- | --- | --- |
| Web app | Next.js (App Router) và TypeScript | Giao diện theo canvas; dùng được từ chiều rộng 360px |
| Máy chủ | Route handler hoặc server action của Next.js | Mọi kiểm tra quyền và việc rút thiệp chạy ở đây, không chạy ở trình duyệt |
| Dữ liệu | Postgres cài từ Vercel Marketplace | Rút thiệp cần một transaction; thông tin kết nối lấy từ biến môi trường do tích hợp nạp |
| Phiên người chơi | Đăng nhập Google theo OpenID Connect, chỉ scope openid; lưu mã sub của tài khoản; phiên bằng cookie httpOnly | Không xin scope email hay profile; tên do người chơi tự nhập |
| Phiên quản trò | Ở /quan-tro, đăng nhập Google với scope openid và email; chỉ cho vào khi email đã xác minh và trùng ADMIN\_EMAIL (email quản trò (ADMIN\_EMAIL)) | Người chơi vẫn chỉ được xin openid; quản trò cũng là một người chơi qua cùng tài khoản |
| Cập nhật cây | Tải lại định kỳ vài giây và khi quay lại tab | Không cần realtime |
| Phông chữ | Google Fonts: Baloo 2, Be Vietnam Pro, Mali, kèm subset tiếng Việt | Nạp bằng cơ chế phông của framework |

## Mô hình dữ liệu

Hai bảng là đủ: một dòng cho cuộc chơi và một dòng cho mỗi người chơi. Thiệp và thiệp bạn tặng là các cột của người chơi.

### Bảng game, đúng một dòng

| Cột | Kiểu | Ý nghĩa |
| --- | --- | --- |
| name | text | Tên cuộc chơi |
| budget | text | Mặc định "350.000 đến 500.000 đ"; hiện trên cây, form viết thiệp và thiệp bạn tặng |
| phase | join, drawn hoặc revealed | Ba trạng thái trong design doc |
| reveal\_order | mảng id người chơi | Xáo riêng khi rút thiệp; người đầu tiên là người mở đầu buổi lật |
| reveal\_log | mảng text | Những gì đã lật trong buổi tặng quà, theo thứ tự (`lib/reveal.ts`) |

### Bảng players

| Cột | Kiểu | Ý nghĩa |
| --- | --- | --- |
| id | uuid | Khoá chính |
| google\_sub | text, duy nhất | Mã định danh tài khoản Google; mỗi tài khoản một người chơi |
| real\_name | text | Tên tự nhập; trước khi công bố chỉ quản trò đọc được kèm nickname |
| nickname | text, duy nhất | Gán khi tham gia |
| slot | int | Vị trí trên cây, ngẫu nhiên |
| wishes | mảng đúng 3 chuỗi | 3 món quà mong muốn được nhận, mỗi dòng tối đa 60 ký tự |
| note | text, có thể rỗng | Lưu ý cho người tặng, tối đa 80 ký tự |
| card\_hung\_at | timestamp, có thể rỗng | Rỗng nghĩa là đã tham gia nhưng chưa treo thiệp; vẫn tính là người chơi |
| recipient\_id | uuid, có thể rỗng | Người nhận, gán khi rút thiệp |
| gift\_ready | boolean | Đã báo chuẩn bị quà |

## Quyền xem do máy chủ quyết định

Máy chủ chỉ trả cho mỗi người phần họ được xem; trình duyệt không bao giờ nhận dữ liệu rồi tự giấu. Khách chưa đăng nhập chỉ nhận số đếm, nickname và slot, không nhận wishes hay note.

| Dữ liệu trả về | Người chơi, phase join | Người chơi, phase drawn | Người chơi, phase revealed | Quản trò |
| --- | --- | --- | --- | --- |
| Cây: nickname, wishes, note, slot của thiệp đã treo | Có | Có | Có, thêm real\_name | Có |
| Số thiệp đã treo (không kèm tổng số người) | Có | Có | Có | Có |
| Danh sách real\_name, xếp theo bảng chữ cái, không kèm nickname | Không | Có | Có | Có |
| Bản ghi của chính mình: tên, nickname, thiệp | Có | Có | Có | Có |
| Thiệp bạn tặng của mình: nickname và thiệp của người nhận | Không | Có | Có | Chỉ của mình |
| Ai tặng ai | Không | Không | Có, khi mở từng thiệp; tài khoản chưa tham gia thì không | Trên màn tặng quà, từng người khi lật tới; sau công bố thì như người chơi |
| Bảng quản trò: real\_name kèm gift\_ready, và riêng danh sách thiệp theo slot | Không | Không | Không | Có, không nối tên với nickname |
| Màn tặng quà: nickname kèm real\_name và người tặng, nối vòng | Không | Không | Trên cây: nickname kèm real\_name và người tặng | Chỉ phần đã lật tới, sau khi bấm Lật thiệp đầu tiên; mốc mở hiện cho mọi người |

Danh sách tên và danh sách thiệp trả cho người chơi và cho quản trò không dùng chung id hay chung thứ tự, để không ai nối được tên với nickname. Danh sách tên của quản trò không có id và không có thao tác; gỡ người chơi làm từ danh sách nickname, theo slot. Thiệp trả về cũng không kèm giờ treo.

## Hành động

Mỗi hành động kiểm tra vai trò và phase ở máy chủ trước khi ghi.

| Ai | Hành động | Điều kiện | Kết quả |
| --- | --- | --- | --- |
| Bất kỳ ai có link | Đăng nhập bằng Google | Mọi lúc | Đặt cookie phiên; nếu google\_sub đã là người chơi thì vào đúng người đó |
| Người đã đăng nhập | Tham gia bằng tên | phase join; google\_sub chưa tham gia | Tạo người chơi; gán nickname và slot |
| Người chơi | Lưu thiệp | phase join; đủ 3 dòng wishes | Lần đầu thì ghi card\_hung\_at; thiệp hiện ngay trên cây |
| Người chơi | Xem thiệp bạn tặng | phase drawn hoặc revealed | Trả nickname và thiệp của người nhận |
| Người chơi | Báo đã chuẩn bị quà | phase drawn hoặc revealed | gift\_ready = true |
| Quản trò | Mở trang quản trò | Email Google đã xác minh trùng ADMIN\_EMAIL | Đánh dấu phiên là quản trò; email chỉ dùng để so sánh, không lưu |
| Quản trò | Sửa thiết lập | Mọi lúc trước khi công bố | Cập nhật game |
| Quản trò | Gỡ người chơi (theo slot, từ danh sách nickname) | Trước khi công bố | Phase join: xoá người chơi và thiệp; họ tham gia lại được bằng link và nhận nickname mới. Phase drawn: người tặng của họ nhận người nhận của họ, rồi xoá |
| Quản trò | Rút thiệp | phase join; mọi người chơi đã treo thiệp; tối thiểu 3 người | Trong một transaction: gán recipient\_id, tạo reveal\_order, phase = drawn |
| Quản trò | Rút lại | phase drawn | Xoá recipient\_id, gift\_ready, reveal\_order; phase = join |
| Quản trò | Đặt lại màn tặng quà | phase drawn, đã bắt đầu | Xoá reveal\_started\_at và reveal\_log, xáo lại reveal\_order; giữ kết quả rút thiệp và gift\_ready |
| Quản trò | Hiện tên cho cả team | phase drawn | phase = revealed |

Màn tặng quà chạy trên máy quản trò, dùng chính cây thông của trang chủ: thiệp mở ra thành tấm đọc thiệp có hai ô úp (Đây là, Santa tặng quà) để chạm lật; thiệp lật xong thì sáng đèn và hiện tên trên cây. Từ lúc bắt đầu, cây trang chủ và cây trên màn tặng quà cùng hiện đủ quà của mọi người dưới gốc, kể cả ai chưa bấm Đã gói quà; Bảng quản trò vẫn đếm số thật. Có hai cách lật dùng lẫn nhau: nút chính đi nối vòng (bắt đầu từ người đầu tiên của reveal\_order, Santa vừa lộ là người nhận kế tiếp, bỏ qua thiệp đã lật xong); chạm một thiệp trên cây thì mở đúng thiệp đó, rồi nút chính nối vòng tiếp từ đấy. Quản trò bấm Lật thiệp đầu tiên (ghi reveal\_started\_at, hiện trên app của mọi người, khoá Rút lại và Gỡ người chơi) rồi lật từng bước; máy chủ ghi reveal\_log và chỉ trả phần đã lật, nên tải lại trang vẫn ở đúng thiệp. Nó không đổi phase cho tới khi quản trò bấm Hiện tên cho cả team.

## Thuật toán

Mọi bước ngẫu nhiên chạy ở máy chủ, bằng nguồn ngẫu nhiên mật mã.

| Việc | Cách làm | Ràng buộc |
| --- | --- | --- |
| Gán nickname | Ghép ngẫu nhiên một tính từ tiếng Anh đứng trước với một nhân vật, ví dụ Sleepy Santa; trùng thì bốc lại | Tính từ tối đa 10 ký tự, nhân vật tối đa 12 ký tự; trên cây hiện hai dòng, tính từ trên, nhân vật dưới, để vừa thiệp trên cây |
| Vị trí trên cây | Không có số ô cố định: cây mọc thêm hàng khi thêm người (hàng 1, 2, 3, 4… từ đỉnh xuống). Mỗi thiệp mới vào một ô trống ngẫu nhiên trong các hàng đang có | Không theo thứ tự tham gia |
| Rút thiệp | Xáo danh sách người chơi; người thứ i tặng người thứ i+1, người cuối tặng người đầu. Ưu tiên cùng gu (`lib/taste.ts`): đọc gu từ 3 món quà và lưu ý của mỗi thiệp theo từ khoá (cà phê và trà, bàn làm việc, công nghệ, đồ mặc, chăm sóc, ngủ nghỉ, ăn vặt, bình ly, đọc xem chơi); xáo 40 vòng, giữ vòng có tổng số gu chung giữa người tặng và người nhận cao nhất | Một vòng duy nhất: không ai tự tặng mình, không có cặp tặng qua lại. Chỉ ưu tiên, không bắt buộc, để kết quả vẫn ngẫu nhiên và khó đoán người tặng; không ai xem được kết quả |
| Thứ tự công bố | Nối vòng, đi từ người nhận tới người tặng; người mở đầu là người đầu của reveal\_order (đã xáo) | Đủ mọi người, mỗi người một lần |
| Gỡ người sau khi rút | Người tặng của người bị gỡ nhận recipient\_id của người bị gỡ | Sau khi gỡ còn tối thiểu 3 người |

Kho nickname khởi đầu, toàn bộ bằng tiếng Anh, 16 tính từ nhân 16 nhân vật:

- **Tính từ:** Giggly, Sunburnt, Grumpy, Sleepy, Chatty, Sneaky, Sleepless, Lonely, Hungry, Lazy, Cozy, Forgetful, Nosy, Shivering, Fancy, Wandering.
- **Nhân vật:** Reindeer, Snowman, Gingerbread, Santa, Candy Cane, Elf, Jingle Bell, Stocking, Star, Pine Tree, Snow Owl, Polar Bear, Gift Box, Snowflake, Robin, Nutcracker.

## Màn hình và đường dẫn

App có sáu đường dẫn; mỗi đường dẫn ứng với một hoặc vài artboard trên canvas.

| Đường dẫn | Màn hình | Artboard |
| --- | --- | --- |
| / | Cây thông; chạm một thiệp mở tấm đọc thiệp | [01 Cây thông](design/Main.dc.html), [05 Đọc thiệp](design/DocThiep.dc.html), [07 Màn hình lớn](design/Desktop.dc.html) |
| /tham-gia | Đăng nhập Google, nhập tên, nhận nickname | [02 Tham gia](design/ThamGia.dc.html), [03 Nhận nickname](design/Nickname.dc.html) |
| /thiep | Thiệp của tôi | [04 Thiệp của tôi](design/VietThiep.dc.html) |
| /la-tham | Thiệp bạn tặng | [06 Thiệp bạn tặng](design/LaTham.dc.html) |
| /quan-tro | Đăng nhập quản trò và bảng quản trò | [08 Bảng quản trò](design/QuanTro.dc.html) |
| /quan-tro/cong-bo | Màn công bố | [09 Màn công bố](design/CongBo.dc.html) |

Bốn chỗ chưa có artboard riêng:

- Form đăng nhập quản trò: dùng ô nhập và nút chính trong [10 Nền tảng thị giác](design/NenTang.dc.html).
- Cây thông sau công bố: mỗi thiệp hiện thêm tên thật dưới nickname.
- Bảng quản trò ở phase join: thẻ giai đoạn 2 hiện nút Rút thiệp, bị khoá kèm lý do khi chưa đủ thiệp, như nút mẫu trong artboard 10.
- Danh sách nickname của bảng quản trò hiện đủ nội dung thiệp ngay trong bảng (3 món quà, lưu ý), kể cả người chưa treo thiệp (ghi Chưa treo thiệp), mỗi dòng có nút Gỡ. Danh sách tên chỉ có tên, sau khi rút thiệp kèm tình trạng chuẩn bị quà, không có thao tác.

## Design tokens

Giao diện dùng một bộ token duy nhất, khai báo thành biến CSS.

| Token | Giá trị | Dùng cho |
| --- | --- | --- |
| pine-900 | #0E3B2E | Nền chính |
| pine-800 | #14503E | Tán cây, khối nổi trên nền |
| pine-700 | #1F6A52 | Viền trên nền xanh, nền nút bị khoá |
| pine-500 | #4E9A80 | Viền nét đứt của ô trống trên cây |
| sage-100 | #CFE3DA | Chữ phụ trên nền xanh |
| paper | #FFFDF7 | Thiệp và thẻ |
| paper-2 | #F3F1E8 | Nền phụ, nền trang quản trò |
| line | #E4E0D2 | Đường kẻ trên giấy |
| line-strong | #CFCAB8 | Viền ô nhập |
| ink | #12261F | Chữ chính trên giấy |
| ink-2 | #52655D | Chữ phụ trên giấy |
| star | #F2B84B | Nút chính, thiệp của bạn, ngôi sao, dây treo |
| berry | #C8372D | Nhãn giai đoạn, viền thiệp rút được, điểm nhấn |
| berry-100 | #FBE4E1 | Nền lời nhắc, chữ #5E1712 |
| mint-100 | #DDEFE6 | Nền trạng thái đã xong, chữ pine-900 |
| trunk | #6B4226 | Thân cây |
| font-display | Baloo 2, 700 và 800 | Tiêu đề, nickname, con số |
| font-ui | Be Vietnam Pro, 400 đến 600 | Giao diện và nội dung |
| font-hand | Mali, 500 | Nội dung wishlist và nhãn quà |
| radius | 10, 12, 14, 16, 20, 24, 999 | Thiệp trên cây, ô nhập, nút chính, thẻ, thẻ lớn, tấm trượt, nhãn |
| shadow | 0 6px 0 rgba(0,0,0,0.22) | Bóng cứng dưới thiệp và thẻ giấy |
| space | 4, 8, 12, 16, 20, 24, 32 | Khoảng cách; lề màn điện thoại 20 |

Nền xanh có chấm tuyết: radial-gradient(rgba(255,255,255,0.09) 1.5px, transparent 1.6px), ô lặp 26px. Vùng chạm tối thiểu 44px. Không dùng emoji; biểu tượng là SVG nét 2px.

## Biến môi trường

Bốn biến do quản trò đặt trong cấu hình project trên Vercel; biến kết nối cơ sở dữ liệu do tích hợp tự nạp.

| Biến | Ai đặt | Ý nghĩa |
| --- | --- | --- |
| GOOGLE\_CLIENT\_ID | Quản trò | Mã client của OAuth client loại Web trên Google Cloud Console |
| GOOGLE\_CLIENT\_SECRET | Quản trò | Mật khẩu của OAuth client; không ghi vào code hay repo |
| ADMIN\_EMAIL | Quản trò | Email tài khoản Google quản trò; tài khoản Google được mở trang quản trò |
| SESSION\_SECRET | Quản trò | Chuỗi ngẫu nhiên dài để ký cookie |
| Biến kết nối cơ sở dữ liệu | Tích hợp Marketplace | Tên biến tuỳ nhà cung cấp; Claude Code đọc tên biến trong project rồi dùng |

OAuth client phải ở trạng thái In production thì ai có link mới đăng nhập được; ở trạng thái Testing chỉ tài khoản trong danh sách thử đăng nhập được.

## Tiêu chí nghiệm thu

App đạt khi mọi mục dưới đây đều kiểm tra được trên bản deploy.

- [ ] Người chưa đăng nhập thấy cây, dòng đếm và nickname trên các thiệp, nhưng không nhận được nội dung thiệp; chạm vào thiệp thì được đưa tới đăng nhập Google.
- [ ] Đăng nhập Google rồi nhập tên thì nhận một nickname không trùng và được đưa thẳng tới màn viết thiệp; màn đồng ý của Google không xin quyền nào ngoài đăng nhập.
- [ ] Đăng nhập cùng tài khoản Google trên máy khác thì vào đúng người chơi đó; một tài khoản chỉ tham gia được một lần.
- [ ] Thiệp hiện trên cây ngay sau khi treo, ở vị trí ngẫu nhiên; sửa được trước khi rút thiệp và bị khoá sau đó.
- [ ] Trước khi rút thiệp, người chơi chỉ thấy số đếm, không thấy tên ai đã tham gia.
- [ ] Không phản hồi nào của máy chủ gửi cho người chơi chứa tên thật kèm nickname trước khi công bố, hay chứa ai tặng ai trước khi công bố.
- [ ] Nút Rút thiệp bị khoá khi còn người đã tham gia chưa treo thiệp hoặc dưới 3 người, và nói rõ còn thiếu bao nhiêu thiệp. Thiệp chỉ lưu được khi đủ 3 món quà; ngân sách 350.000 đến 500.000 đ hiện trên form viết thiệp và thiệp bạn tặng.
- [ ] Sau khi rút thiệp, mỗi người thấy đúng một thiệp không phải của mình, mỗi thiệp có đúng một người tặng, và không có cặp tặng qua lại.
- [ ] Bảng quản trò chỉ mở được bằng tài khoản Google quản trò (khai ở biến ADMIN\_EMAIL); tài khoản khác bị từ chối, và hiện đủ tên thật, nickname, thiệp, người nhận, tình trạng quà.
- [ ] Gỡ một người chơi sau khi rút thiệp thì vòng tặng nối lại đúng và chỉ một thiệp bạn tặng thay đổi.
- [ ] Rút lại đưa cuộc chơi về giai đoạn đầu và xoá mọi thiệp bạn tặng.
- [ ] Màn tặng quà lật được nối vòng hoặc bấm chọn từng nickname, hiện tên thật rồi người tặng; không gửi trước phần chưa lật; tải lại trang vẫn ở đúng thiệp.
- [ ] Sau khi bấm Hiện tên cho cả team, cây sáng hết đèn và thiệp của mọi người hiện thêm tên thật; mở một thiệp thì thấy tên thật và Santa của người đó.
- [ ] Giao diện dùng đúng token và phông, chữ tiếng Việt đủ dấu, vùng chạm tối thiểu 44px, dùng được ở chiều rộng 360px.
- [ ] Có test tự động cho thuật toán rút thiệp và cho từng dòng của bảng quyền xem.

## Lời nhắn mở đầu cho Claude Code

Dán nguyên đoạn dưới đây vào phiên Claude Code để bắt đầu build.

```text
Bạn sẽ build web app "Cây thông đổi quà" cho một team khoảng 10 người, host trên Vercel.

Tài liệu:
1. Design doc (luật chơi, giai đoạn, ai thấy gì): docs/design-doc.md
2. Bản giao kỹ thuật (stack, dữ liệu, quyền xem, hành động, token, nghiệm thu): docs/ban-giao.md
3. Canvas thiết kế (10 màn hình): docs/design/

Yêu cầu:
- Đọc hết ba tài liệu trước khi viết code. Không mở được link nào thì dừng lại và nói rõ link đó.
- Làm theo thứ tự: dựng dự án và schema; luồng người chơi; bảng quản trò; rút thiệp; màn công bố; hoàn thiện giao diện theo canvas.
- Quy tắc không được vi phạm: máy chủ không bao giờ trả tên thật kèm nickname cho người chơi trước khi công bố, và không bao giờ trả ai tặng ai cho người chơi trước khi công bố.
- Viết test cho thuật toán rút thiệp và cho từng dòng của bảng quyền xem.
- Sau mỗi bước, chạy thử và đối chiếu với tiêu chí nghiệm thu; báo mục nào chưa đạt.
- Quyết định còn mở (gói Vercel): nhắc lại cho tôi ở cuối. Hướng dẫn tôi tạo OAuth client trên Google Cloud Console từng bước.
- Tôi không rành kỹ thuật: hướng dẫn deploy hãy viết từng bước, mỗi bước một việc.
```

