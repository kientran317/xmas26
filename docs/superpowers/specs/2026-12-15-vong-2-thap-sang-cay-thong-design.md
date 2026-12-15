# Vòng 2: cả team cùng thắp sáng cây thông

Ngày: 15/12/2026. Bản mẫu bấm thử đã duyệt hướng: `de-xuat-vong-2/index.html` (không commit, chỉ để tham chiếu giao diện). Đã gồm 11 + 13 ghi chú của quản trò trên bản mẫu ngày 15/12. Vòng 2 dời sang Thứ Tư 16/12.

## Vì sao làm

Vòng 2 hiện chỉ có một nút "💌 Xem thiệp và gói quà" nằm dưới cây, phải cuộn mới thấy. Người chơi mở app chủ yếu bằng điện thoại. Quản trò muốn Vòng 2 vui và có không khí: mỗi người tự "rút" thiệp của mình bằng một màn đèn chạy trên cây, cây sáng dần lên khi càng nhiều người rút, và mọi người giục nhau rút cho ngôi sao sáng hết.

Thành công là: ai vào app ở Vòng 2 cũng thấy ngay việc cần làm (rút thiệp, rồi xem thiệp mình tặng), màn rút thiệp đủ vui để mọi người khoe trong group, và không ai đoán được ai tặng ai từ những gì hiện trên cây.

## Mục tiêu

1. Popup mời rút thiệp khi người chơi vào app ở Vòng 2 mà chưa rút.
2. Màn đèn chạy trên cây, dừng ở thiệp người chơi được chia, rồi mở thiệp đó.
3. Cây sáng dần theo số người đã rút; ngôi sao đầy và sáng dần, dồn mạnh về những người rút cuối; đủ người thì bừng sáng.
4. Hộp quà dưới gốc cây theo số người đã gói quà.
5. Màn hình đầu trên điện thoại gọn: thanh trên thấp lại, cây nằm trọn, nút chính luôn ở đáy.
6. Cây xếp tối đa 4 thiệp một hàng (17 thiệp: 1-2-3-3-4-4), áp dụng cho mọi vòng.

## Không làm

- Không đổi cách chia ai tặng ai: vẫn chia một lần lúc quản trò mở Vòng 2, một vòng khép kín, không ai tặng chính mình.
- Không đổi Vòng 1 và Vòng 3 ngoài cách xếp cây và thanh trên gọn ở Vòng 3.
- Không âm thanh, không ảnh nặng.

## Không được xảy ra (dù chạy đúng)

- Thiệp sáng trên cây cho biết thiệp nào đã có người rút. Đèn chỉ thể hiện **số lượng**, sáng ở thiệp ngẫu nhiên, mỗi lần mở app một khác.
- Thiệp mình rút được đánh dấu trên cây (ảnh chụp màn hình sẽ lộ).
- Người chơi biết được ai tặng ai, ở bất kỳ vòng nào (quy tắc trong CLAUDE.md).

## Cách đã cân nhắc

| Cách | Được | Mất |
| --- | --- | --- |
| **A. Đèn ngẫu nhiên theo số lượng (đã chọn)** | Giống hình quản trò tả, không lộ gì ngoài con số | Đèn không nói thật "thiệp này đã có người rút", nên có một dòng nhỏ dưới cây nói rõ |
| B. Đèn đúng thiệp thật | Đúng ý ban đầu | Lộ ai tặng ai: ai đó vừa nhắn "mình rút rồi" đúng lúc một thiệp sáng lên |
| C. Dây đèn quanh cây | Không ai hiểu nhầm | Thiệp không sáng lên, cây 17 thiệp sẽ rối |

Quản trò chọn A ngày 15/12.

## Thiết kế

### Luồng người chơi (Vòng 2)

1. Vào trang chủ, đã tham gia, chưa rút: popup trượt từ dưới lên, **không có nút đóng, bắt buộc rút**. Chỉ có icon 🎁, tiêu đề "Tới lượt bạn rút thiệp!", một dòng chữ thường "Xem một mình thôi nhé. Bạn tặng ai là bí mật." và nút **Rút thiệp**. Ai đang mở app lúc quản trò mở Vòng 2 thì popup tự hiện ở lượt cập nhật kế tiếp (trang chủ đã tự cập nhật mỗi 5 giây).
2. Bấm Rút thiệp: máy chủ ghi nhận "đã rút" và trả về thiệp được chia. Cây tối lại, một ánh đèn nhảy qua các thiệp, nhanh rồi chậm dần khoảng 4 giây, suýt dừng ở thiệp bên cạnh rồi dừng đúng thiệp được chia. Thiệp đó sáng rực, rung nhẹ khoảng 1,5 giây. Máy bật giảm chuyển động thì bỏ đèn chạy.
3. Tấm thiệp trượt lên: "Bạn sẽ tặng quà cho" + nickname, 3 món quà, lưu ý, 2 dòng ngân sách như trang Thiệp bạn tặng, nút **OK, mua quà thôi!**, dòng cuối "Xem lại lúc nào cũng được ở nút 💌 Xem thiệp và gói quà."
4. Về lại cây: thông báo "Cây vừa sáng thêm 1 đèn ngẫu nhiên nhờ bạn.", một thiệp ngẫu nhiên vừa sáng nảy nhẹ. Nút ở đáy đổi thành **💌 Xem thiệp và gói quà**, mở trang `/la-tham`.
5. Trang 💌 Xem thiệp và gói quà (`/la-tham`): thiệp người nhận, 2 dòng ngân sách, khung gợi ý gói quà gọn (nhãn quà minh hoạ dáng dài bên trái, có "Gửi: nickname" và vài dòng kẻ để viết lời chúc, không có chỗ ký tên; bên phải: "Ghi nhãn như mẫu nhé.", "Có thể viết vài dòng chúc Giáng sinh, hay vì sao bạn chọn món quà này.", "Đừng ký tên nhé."), nút **✓ Đã gói quà**, và một dòng "Nickname của bạn: … · Xem thiệp ›". Bấm dòng đó mở thiệp của chính mình dạng tấm trượt chỉ để xem, dòng cuối "Thiệp đã khoá sau khi rút thiệp, không sửa được nữa."
6. Bấm Đã gói quà: về trang chủ thấy thêm một hộp quà dưới gốc cây.
7. Bấm một thiệp bất kỳ trên cây (sau khi đã rút): mở nội dung thiệp như hiện nay.

Nếu chưa rút mà vào thẳng `/la-tham`: trang báo "Bạn chưa rút thiệp" và có nút về cây để rút.

### Trang chủ ở Vòng 2 (điện thoại 375 × 667)

Từ trên xuống:

- **Đầu trang một dòng:** "🎅🏿 Secret Santa" (24px) bên trái, tên cuộc chơi bên phải.
- **Thanh lịch trình gọn:** 3 cột 50px / còn lại / 66px. Bước 1 chỉ "🎄 ✓", bước 3 chỉ "🎅🏻 25/12", bước đang diễn ra có tên đầy đủ và một dòng ngắn: chưa rút thì "Rút thiệp để biết bạn tặng ai", đã rút thì dòng giục (vàng). Bấm vào thanh mở bảng lịch trình đầy đủ 3 giai đoạn như hiện nay.
- **Hàng trên đỉnh cây:** trái "💡 X/N đã rút thiệp", giữa ngôi sao kèm số %, phải "🎁 Y/N quà dưới gốc cây".
- **Cây:** thiệp chưa sáng màu giấy hơi xám; thiệp sáng màu vàng nhạt, viền vàng, quầng sáng, bóng đèn nhỏ nhấp nháy màu ngẫu nhiên và một sticker nhỏ ở góc. Có 17 sticker khác nhau (⭐ 🔔 🍬 ❄️ 🎀 🧦 🍪 🦌 🎶 🍭 ⛄ 🕯️ 🧸 🌟 🎈 🫖 🧁), mỗi thiệp một cái, không trùng, xáo lại mỗi lần mở trang. Hộp quà xếp thành hai đống hai bên thân cây.
- **Dòng nhỏ dưới cây:** "Đèn sáng ngẫu nhiên, thiệp được rút bí mật."
- **Dòng của mình:** đã gói quà thì "✓ Bạn đã gói quà, hộp quà của bạn đang nằm dưới gốc cây." (chưa thì không hiện gì), rồi "Xem nickname trong thiệp của bạn, nhớ giữ kín nhé."; chữ "thiệp của bạn" mở thiệp của mình dạng tấm trượt chỉ để xem.
- **"N Santa đang chơi"** (đổi tên từ "N người đã tham gia") ở cuối, bỏ dòng giải thích bên dưới danh sách tên.
- **Nút chính dính ở đáy màn hình**, cao 54px, nền mờ dần phía trên: chưa rút "🎁 Rút thiệp" (có nhịp sáng nhẹ), đã rút "💌 Xem thiệp và gói quà".
- Bỏ dòng "N thiệp, đã khoá".

Trên máy tính (từ 1024px) giữ bố cục 2 cột, nút nằm trong cột phải như hiện nay, không dính đáy.

Chưa đăng nhập ở Vòng 2: nút "Đăng nhập Google để rút thiệp", dòng nhỏ "Chỉ người đã tham gia ở Vòng 1 mới có thiệp để rút." Đã đăng nhập nhưng không tham gia: giữ khung báo hiện nay.

### Đèn, ngôi sao, quà

- **Số thiệp sáng** = số người chơi thật đã rút. Thiệp nào sáng: trình duyệt xáo ngẫu nhiên một lần khi mở trang, giữ nguyên thứ tự đó trong lúc trang tự cập nhật (đèn không nhảy chỗ mỗi 5 giây); có người rút thêm thì sáng thêm thiệp kế tiếp trong thứ tự đó. Sticker và màu bóng đèn cũng ngẫu nhiên theo lần mở trang.
- **Ngôi sao (mức Nhẹ, quản trò chốt):** độ sáng b = (đã rút ÷ tổng)^1,5. Số % hiện = làm tròn b × 100, nhưng đã có người rút thì ít nhất 1%. Phần sao tô vàng từ dưới lên theo b (ít nhất 5% khi đã có người rút), quầng sáng mạnh dần theo b. Đủ người: sao bừng sáng, nhấp nháy, có tia quay quanh, **không hiện số %**. Với 17 người: 1, 4, 7, 11, 16, 21, 26, 32, 39, 45, 52, 59, 67, 75, 83, 91, 100% (người cuối không thấy số, sao bừng sáng).
- **Dòng giục** (trên thanh lịch trình, sau khi mình đã rút): "Còn N người nữa là sao sáng hết", còn 1 người: "Còn 1 người nữa là sao sáng hết!", đủ: "Sao đã sáng: cả team rút xong!".
- **Hộp quà** = số người chơi thật đã bấm Đã gói quà.

### Cách xếp thiệp trên cây (mọi vòng)

Tối đa 4 thiệp một hàng, hàng dưới không hẹp hơn hàng trên, các hàng liền nhau chênh nhau không quá 1 thiệp khi có thể. 17 thiệp: 1-2-3-3-4-4. Trên điện thoại thiệp rộng khoảng 79px, cao 44px, chữ 12px, không gãy từ "Gingerbread". Hiện bản thật (16 thiệp) đang xếp 1-2-3-4-5-1 và gãy chữ; thay đổi này sửa luôn.

### Máy chủ và dữ liệu

- Bảng `players` thêm `drawn_at timestamptz` (lúc người chơi bấm rút) và `assignment_changed boolean default false`.
- Hành động mới `drawMyCard`: chỉ ở Vòng 2, chỉ người đã tham gia; ghi `drawn_at = now()` nếu chưa có, xoá `assignment_changed`, trả về nickname, slot, 3 món quà, lưu ý của thiệp được chia. Gọi lại khi đã rút thì trả về đúng thiệp đó, không đổi gì.
- **Quyền xem:** trước khi người chơi rút, máy chủ không trả thiệp được chia cho họ ở bất kỳ đâu (trang chủ không có cờ `assigned`, `/la-tham` báo chưa rút). Trang chủ trả thêm cho mọi người: tổng số người chơi thật, số đã rút, số đã gói quà. Không trả gì nối số đếm với thiệp cụ thể. `me` có thêm `drawn` và `assignmentChanged`.
- **Rút lại từ đầu** (quản trò): xoá `drawn_at`, `assignment_changed` của mọi người như các cột khác.
- **Gỡ người sau khi rút:** người đang tặng cho người bị gỡ được chia thiệp mới như hiện nay; nếu người đó đã rút thì xoá `drawn_at` và bật `assignment_changed`. Lần vào app sau, popup hiện bản "Thiệp bạn tặng vừa đổi · Có người rút lui nên bạn được chia một tấm thiệp khác. Rút lại để xem nhé." với nút **Rút lại**.
- Thiệp mẫu không tính vào bất kỳ số đếm nào (đã bị xoá lúc mở Vòng 2).
- **Đã gói quà gắn với đã rút:** máy chủ từ chối đánh dấu Đã gói quà khi người chơi chưa rút. Khi thiệp được chia của một người đổi (vì có người rút lui), `gift_ready` của người đó cũng về chưa, vì họ cần mua quà khác.
- **Người chưa rút tới lúc tặng quà:** vẫn rút được trong suốt Vòng 2, kể cả sau khi quản trò bấm Bắt đầu tặng quà. Ở Vòng 3 (đã hiện tên cho cả team), trang Thiệp bạn tặng hiện thiệp luôn, không cần rút. Màn xác nhận Bắt đầu tặng quà của quản trò ghi thêm "Còn N người chưa rút thiệp" nếu có.
- **Số đếm cho cả khách chưa đăng nhập:** đèn, ngôi sao và hộp quà chỉ là con số, không lộ gì, nên khách cũng thấy cây sáng như mọi người.

### Bảng quản trò

- Nút **Rút thiệp** giữ tên như hiện nay (quản trò chốt); hộp hỏi lại đổi thành: "Rút thiệp cho N người? Sau khi rút, thiệp sẽ khoá và mỗi người tự vào app mở thiệp của mình."
- Thẻ Giai đoạn 2: "Đã rút thiệp. X/N người đã mở thiệp, Y/N đã gói quà."
- Danh sách tên: nhãn cạnh từng tên "Chưa rút thiệp", "Đã rút thiệp" hoặc "Đã gói quà". Vẫn không kèm nickname.

### Vòng 3

Dùng thanh lịch trình gọn như Vòng 2 (bước 3 nở rộng). Cây, tên thật dưới thiệp và các nút giữ như hiện nay; không có đèn ngẫu nhiên, ngôi sao giữ như hiện nay.

## Quyết định của Claude (quản trò có thể sửa khi duyệt)

1. Làm hộp quà dưới gốc cây cùng đợt này. Quản trò chốt.
2. Ngôi sao dồn sáng mức Nhẹ (mũ 1,5). Quản trò chốt.
3. Cả team chỉ thấy số người chưa rút; tên người chưa rút chỉ quản trò thấy. Quản trò chốt.
4. Nút của quản trò giữ tên "Rút thiệp". Quản trò chốt.
5. Chưa rút thì không bấm được Đã gói quà; thiệp được chia đổi thì trạng thái quà về chưa.
6. Người chưa rút vẫn rút được suốt Vòng 2; ở Vòng 3 thiệp bạn tặng hiện luôn; quản trò được nhắc số người chưa rút trước khi bắt đầu tặng quà.
7. Khách chưa đăng nhập cũng thấy đèn, ngôi sao và hộp quà.

## Để người làm tự quyết

Thời gian và nhịp đèn chạy, màu sticker, cách vẽ hộp quà, cách thanh lịch trình mở rộng khi bấm, miễn giữ đúng các điểm trên và bố cục bản mẫu.

## Kiểm tra

- Test: `drawMyCard` (ghi nhận, gọi lại không đổi, chưa tham gia bị từ chối, ngoài Vòng 2 bị từ chối); trước khi rút không có `assigned` và không có thiệp bạn tặng; số đếm chỉ tính người chơi thật; Rút lại xoá trạng thái đã rút; gỡ người làm người tặng của họ phải rút lại; cách xếp hàng cho 1 tới 40 thiệp; quyền xem bảng quản trò có trạng thái đã rút theo tên nhưng không kèm nickname.
- Chạy thử trên máy với 17 người chơi ở khổ 375 × 667: cây nằm trọn trên nút, không gãy chữ, popup, đèn chạy, thiệp mở, đèn và quà tăng đúng.
- Sau khi đưa lên: kiểm tra bản thật vẫn ở Vòng 1 và cây 16 thiệp đã xếp lại không gãy chữ.
