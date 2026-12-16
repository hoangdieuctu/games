# Gieo Quẻ Lục Hào — ghi chú

Ứng dụng gieo và an quẻ Lục Hào (Kinh Dịch, phái Bốc Phệ), quy tắc theo Tăng San Bốc Dịch.
Trang tĩnh, JS thuần, không cần build. Toàn bộ phép tính là code có test, không gọi AI.

## Tệp

| Tệp | Việc |
|---|---|
| `data.js` | 8 quái, 64 quẻ (sinh bằng thuật toán bát cung), nạp giáp, các bảng tra |
| `calendar.js` | tiết khí theo kinh độ mặt trời, can chi năm/tháng/ngày/giờ, tuần không, âm lịch Việt Nam |
| `chart.js` | gieo xu, an quẻ, trạng thái hào → một object JSON thuần; đọc quẻ dán vào |
| `interpret.js` | luận quẻ bằng quy tắc: Dụng thần, Nguyên/Kỵ/Cừu thần, lực sáu hào, lời luận, ứng kỳ |
| `store.js` | lịch sử quẻ, cài đặt, phiên đang dở (localStorage) |
| `view.js`, `lookup.js`, `ui.js` | hiển thị: bảng quẻ, mục tra cứu, màn gieo / lịch sử / cài đặt |
| `test/*.test.mjs` | test của bốn tệp tính toán |

Chạy test:

```
node iching/test/data.test.mjs
node iching/test/calendar.test.mjs
node iching/test/chart.test.mjs
node iching/test/interpret.test.mjs
```

## Quy tắc đã áp dụng

**Quẻ và nạp giáp**
- Bát cung: từ quẻ bát thuần biến lần lượt hào 1→5 (nhất thế … ngũ thế); du hồn = biến lại hào 4 của quẻ ngũ thế; quy hồn = trả nội quái về quái của cung.
- Thế: bát thuần hào 6, nhất…ngũ thế hào 1…5, du hồn hào 4, quy hồn hào 3. Ứng cách Thế 3 hào.
- Hành của cung: Càn, Đoài Kim; Ly Hỏa; Chấn, Tốn Mộc; Khảm Thủy; Cấn, Khôn Thổ.
- Nạp giáp theo bảng trong `data.js` (`QUAI`). Quẻ lục xung, lục hợp được tính từ nạp chi (hào 1–4, 2–5, 3–6) chứ không gõ tay.
- Lục thân tính theo hành cung của **quẻ chủ**, áp dụng cho cả hào biến và phục thần.
- Phục thần: lục thân nào quẻ chủ không có thì lấy ở quẻ bát thuần của cung, phục dưới hào cùng vị trí.
- Lục thú khởi ở hào sơ theo can ngày: Giáp Ất Thanh Long, Bính Đinh Chu Tước, Mậu Câu Trần, Kỷ Đằng Xà, Canh Tân Bạch Hổ, Nhâm Quý Huyền Vũ.

**Lịch**
- Tháng (nguyệt kiến) theo 12 tiết: Dần từ Lập Xuân, Mão từ Kinh Trập… Năm đổi ở Lập Xuân. Không dùng tháng âm lịch.
- Tiết khí: kinh độ biểu kiến của mặt trời theo VSOP87D rút gọn + chương động + quang sai. So với NASA/JPL Horizons lệch dưới 4 giây cho 1900–2026; sau đó phụ thuộc ΔT ngoại suy (khoảng 10–15 giây vào năm 2060). Phạm vi dùng: 1900–2100.
- Can chi ngày từ số ngày Julius (mốc: 1/1/2000 là ngày Mậu Ngọ). Can tháng theo ngũ hổ độn, can giờ theo ngũ thử độn.
- Giờ Tý từ 23:00. Múi giờ cố định, mặc định UTC+7; không quy về giờ mặt trời thực.

**Gieo**
- Ba đồng xu, 6 lần, từ hào sơ lên. Ngửa (mặt chữ) = 3, sấp = 2; tổng 6 lão âm (động), 7 thiếu dương, 8 thiếu âm, 9 lão dương (động).
- Ngẫu nhiên lấy từ `crypto.getRandomValues`.

**Nhận quẻ đã gieo sẵn** (`LHChart.docKetQua`, cách gieo "Dán kết quả")
- Sáu số 6–9 từ hào sơ lên: `7 9 8 8 6 7` hoặc `798867`.
- Tên quẻ kèm hào động: `Sơn Trạch Tổn động 2, 5`; chỉ tên quẻ là quẻ tĩnh; hoặc quẻ chủ rồi quẻ biến: `Thuần Càn → Thiên Phong Cấu` (hào động suy ra từ chỗ hai quẻ khác nhau).
- JSON do nút "Sao chép dữ liệu quẻ" tạo ra: giữ cả câu hỏi, ngày giờ gieo, múi giờ.
- Tên quẻ gõ đầy đủ hay chỉ tên riêng, có dấu hay không dấu. Không dấu mà trùng (Bĩ/Bí, Càn/Cấn, Khôn/Khốn, Ly/Lý, Tùy/Tụy) thì báo lại chứ không đoán.

**Trạng thái hào**
- Vượng suy theo hành tháng: đồng hành Vượng, tháng sinh hào Tướng, hào sinh tháng Hưu, hào khắc tháng Tù, tháng khắc hào Tử.
- Lâm nguyệt, nguyệt phá (bị nguyệt kiến xung), nguyệt hợp; lâm nhật, nhật sinh, nhật khắc, nhật phù (đồng hành), nhật hợp, nhật xung.
- Hào **tĩnh** bị nhật xung: đang Vượng/Tướng là ám động, còn lại là nhật phá. Hào động bị nhật xung chỉ ghi "nhật xung".
- Tuần không theo tuần giáp của ngày.
- Hóa tiến / hóa thoái: Dần↔Mão, Tỵ↔Ngọ, Thân↔Dậu, Hợi↔Tý; Thổ: Sửu→Thìn, Thìn→Mùi, Mùi→Tuất là tiến (đã sửa theo sách: Tuất→Sửu không tính).
- Hồi đầu sinh / khắc: hành hào biến sinh / khắc hành hào động.
- Tam hợp cục: liệt kê khi đủ ba chi (lấy từ hào động, hào biến, hào tĩnh, nhật thần, nguyệt kiến) và có ít nhất một hào động; đánh dấu khi còn chờ hào tĩnh.

## Tùy chọn theo phái

Đổi trong nút ⚙ của ứng dụng; trong code là `tuyChon` của `LHChart.anQue` (mặc định ở `LHChart.MAC_DINH`).

| Tùy chọn | Mặc định | Lựa chọn khác |
|---|---|---|
| `doiNgay23` — lúc đổi ngày | `true`: 23:00 | `false`: 00:00. Khi đó 23:00–23:59 giữ can chi ngày cũ, can giờ Tý vẫn theo can ngày sau |
| `thoTruongSinh` — trường sinh của Thổ | `'than'`: theo Thủy, sinh ở Thân, mộ ở Thìn | `'dan'`: theo Hỏa, sinh ở Dần, mộ ở Tuất |
| `amDongKhi` — ngưỡng ám động | `['Vượng', 'Tướng']` | `['Vượng']` |
| `tz` — múi giờ (phút lệch UTC) | `420` | bất kỳ |

## Cần người biết Lục Hào đối chiếu với sách

Các mục dưới đây tôi làm theo hiểu biết chung, **chưa đối chiếu nguyên văn Tăng San Bốc Dịch**:

1. ~~Vòng tiến thoái của bốn chi Thổ~~ — đã đối chiếu và sửa, xem mục "Đối chiếu với Tăng San Bốc Dịch".
2. ~~Trường sinh của Thổ~~ — sách xác nhận Thổ trường sinh ở Thân.
3. **Điều kiện ám động / nhật phá**: hiện chỉ xét vượng suy theo tháng; sách có thể xét thêm hào động khác sinh phù.
4. **Tam hợp cục**: ứng dụng chỉ liệt kê thành phần, không kết luận "thành cục". Cần đối chiếu điều kiện thành cục (hai hào động một hào tĩnh, hào động với hào biến, mượn nhật nguyệt…).
5. **Phục thần khi quẻ thuần có hai hào cùng lục thân**: hiện ghi cả hai.
6. **Tên gọi "nhật phù"** cho trường hợp nhật thần đồng hành với hào.
7. **Bảng tên 64 quẻ tiếng Việt** (`TEN_QUE`) và **bảng nạp giáp** (`QUAI`): đã tự đối chiếu chéo (64 quẻ đủ, bảng bát cung gõ tay trong test khớp với bảng sinh bằng thuật toán, âm dương can chi nhất quán) nhưng vẫn nên soát lại chính tả tên quẻ.
8. **Quẻ ví dụ trong sách**: `test/chart.test.mjs` có 11 bảng an quẻ chuẩn (nạp giáp, lục thân, Thế/Ứng, phục thần) và 5 nhóm ví dụ trạng thái hào **tự dựng theo các quy tắc trên**. Chưa có quẻ nào trích nguyên văn từ sách kèm ngày tháng — tôi không chắc nguyên văn nên không đưa vào. Nên bổ sung vài quẻ trong sách vào nhóm B của tệp test.

Không thấy chỗ nào sai trong các bảng đề bài cung cấp (nạp giáp, lục thú, Thế/Ứng, hành của cung).

## Đối chiếu với Tăng San Bốc Dịch (16/12/2026)

Nguồn: bản chữ Hán 增刪卜易 trên Wikisource (https://zh.wikisource.org/zh-hant/增刪卜易), đọc bằng công cụ tự động. Bản này ghi rõ là **chưa hiệu đính**, và tôi đọc qua bản tóm lược của công cụ chứ không tự soát từng chữ — nên coi đây là đối chiếu sơ bộ, người biết chữ Hán nên xem lại các chương được dẫn. Không tìm được bản dịch tiếng Việt toàn văn trên mạng.

**Sách xác nhận cách ứng dụng đang làm**
- Lục thú khởi theo can ngày; 10 quẻ lục xung; lục hợp, lục xung, tam hợp cục (chương 18–20).
- Thổ trường sinh ở Thân cùng Thủy; tác giả bác thuyết ở Dần (chương Sinh vượng mộ tuyệt).
- Hào tĩnh vượng tướng bị nhật xung là ám động, hưu tù là nhật phá (chương 22). Hào động bị nhật xung nói chung không "tán" (chương 23).
- Hào biến chỉ sinh khắc xung hợp được chính hào động sinh ra nó; hào khác không tác động được hào biến, chỉ nhật nguyệt mới được (chương 15).
- Nguyên, Kỵ, Cừu thần định nghĩa đúng (chương 9). Kỵ thần và Nguyên thần cùng động thì hóa hung thành cát (chương 10, có ví dụ).
- Lục thú chỉ là thần phụ thêm, không dùng để định cát hung (chương 18) — ứng dụng không chấm điểm lục thú là đúng hướng.
- Ứng kỳ: tĩnh gặp trị gặp xung, động gặp hợp gặp trị, nhập mộ chờ xung, bị hợp chờ xung, nguyệt phá chờ điền thực hoặc hợp, tuần không chờ điền hoặc xung.

**Đã sửa theo sách**
- Tiến thoái của Thổ (chương 29): chỉ có Sửu→Thìn, Thìn→Mùi, Mùi→Tuất là tiến và chiều ngược lại là thoái. Bản trước tính thêm Tuất→Sửu là tiến — sai, đã bỏ.

**Sách nói khác hoặc nói thêm — nên áp dụng, CHƯA làm** (xếp theo mức ảnh hưởng tới lời luận)
1. **Dụng thần lưỡng hiện** (chương 32). Cổ pháp: bỏ hưu tù dùng vượng tướng, bỏ tĩnh dùng động, bỏ phá dùng không phá, bỏ không dùng không không, bỏ bị thương dùng không thương. Dã Hạc nghiệm lại: ngược lại nên dùng hào **tuần không, nguyệt phá**. Ứng dụng đang ưu tiên trì Thế → động → lực mạnh; "trì Thế" không có trong sách.
2. **Nguyên thần, Kỵ thần có lực hay không** (chương 10): sách liệt kê hẳn 5 trường hợp Nguyên thần sinh được, 6 trường hợp không sinh được; 5 và 7 trường hợp cho Kỵ thần (vượng tướng, lâm nhật nguyệt, hóa hồi đầu sinh, hóa tiến/thoái, trường sinh đế vượng tại nhật, nhập tam mộ, suy mà tuyệt, hóa tuyệt/khắc/phá, lâm không…). Ứng dụng đang dùng thang điểm tự đặt thay cho các danh sách này; nên thay bằng đúng danh sách của sách. Sách còn nói Nguyên thần tĩnh mà vượng tướng vẫn sinh được, ứng dụng hiện đòi phải động.
3. **Tuần không** (chương 26): vượng, động, được nhật thần hay hào động sinh phù, động mà hóa không, phục mà vượng tướng đều không coi là không; chân không là hành bị tháng khắc (xuân Thổ, hạ Kim, thu Mộc, đông Hỏa). Ứng dụng xét gần đúng (có khí hay không), nên viết lại đúng từng điều.
4. **Nguyệt phá** (chương 27): phá mà động, hoặc được nhật thần, hào động sinh trợ thì ra khỏi tháng hết phá; tĩnh mà không ai sinh trợ mới là phá hẳn. Kỵ thần bị phá thì không hại được, Nguyên thần bị phá thì vô dụng.
5. **Phục thần** (chương 28): 6 trường hợp dùng được (được nhật nguyệt sinh; vượng tướng; được phi thần sinh; được hào động sinh; nhật nguyệt hoặc hào động xung khắc phi thần; phi thần không, phá, hưu tù, mộ tuyệt) và 5 trường hợp vô dụng. Ứng dụng mới xét phi thần sinh khắc và nhật nguyệt. Sách còn nói quẻ không có Dụng thần mà nguyệt kiến là Dụng thần thì dùng luôn, không cần tìm phục.
6. **Tam mộ, hóa mộ, hóa tuyệt** (chương 30): ba loại mộ là nhập mộ tại nhật, nhập mộ ở hào động, động mà hóa mộ; chỉ đáng lo khi Dụng thần hoặc Thế đang yếu. Ứng dụng mới có nhập mộ tại nhật.
7. **Hợp** (chương 19): hào tĩnh gặp hợp là hợp khởi (được nâng lên), hào động gặp hợp là hợp bán (bị giữ lại, không động được). Ứng dụng đang cộng điểm như nhau.
8. **Tam hợp cục** (chương 19): một động hai tĩnh, hai động một tĩnh, sơ và tam động cùng hào biến, tứ và lục động cùng hào biến; ám động cũng tính là động; mới có hai chi thì chờ chi thứ ba (hư nhất đãi dụng); cục có Thế hoặc sinh Thế là tốt, khắc Thế là xấu.
9. **Phản ngâm, phục ngâm** (chương 25): quẻ phản ngâm, hào phản ngâm (biến sang chi xung), phục ngâm (biến mà can chi không đổi); chủ thành rồi bại, bại rồi thành, phản ngâm nặng hơn. Ứng dụng chưa có.
10. **Hào tĩnh trong quẻ lục hào an tĩnh** (chương 14): hào tĩnh vượng tướng sinh khắc được hào tĩnh hưu tù. Ứng dụng đang coi hào tĩnh không tác động gì.
11. **Ứng kỳ còn thiếu** (chương Ứng kỳ tổng chú): quá vượng thì chờ mộ hoặc xung; suy tuyệt thì chờ sinh vượng; hóa tiến ứng lúc trị hoặc hợp; hóa thoái kỵ trị kỵ xung; đại tượng tốt mà bị khắc thì chờ thần khắc bị khắc; việc xa ứng năm tháng, việc gần ứng ngày giờ.
12. **Tiến thoái** (chương 29): sách chia bốn trường hợp cho tiến và bốn cho thoái (vượng tướng thì tiến ngay; hưu tù thì chờ thời; hào động hay hào biến gặp không phá thì chờ ngày điền thực) và **không** nhận thuyết "tiến mà không tiến". Câu chữ của ứng dụng ("chưa tiến ngay, phải chờ thời") cùng ý nhưng nên chỉnh cho khớp.
13. **Vượng suy theo tháng** (chương 15): sách chỉ chia ba bậc vượng, tướng, còn lại là hưu tù; tháng Thìn thì Thìn vượng, Sửu Mùi kém hơn. Ứng dụng chia năm bậc (thêm tù, tử) — là cách của sách khác, vô hại nhưng không phải của Dã Hạc.
14. **Bảng Dụng thần**: anh rể, em rể dùng hào Thế; xem bệnh cho người thân thì dùng lục thân của người ấy.

**Không thấy trong sách**: quy tắc Thế – Ứng sinh khắc hợp xung và gián hào. Phần "Thế và Ứng" của ứng dụng là theo hiểu biết chung (các sách khác như Bốc Phệ Chính Tông), không phải theo Tăng San Bốc Dịch; sách này coi Dụng thần là chính.

**Chưa đọc được**: Hoàng Kim Sách (chương 34), các chương chiêm theo từng loại việc (quyển 3 trở đi).

## Chưa làm trong bản này

- Hóa mộ, hóa tuyệt, phản ngâm, phục ngâm, tam hình, lục hại.
- Giờ mặt trời thực theo kinh độ nơi gieo; lịch sử múi giờ Việt Nam trước 1975.
- Đổi ngày âm sang ngày dương (hiện chỉ có dương sang âm).
- Chế độ toàn màn hình: đã bỏ theo yêu cầu (khác quy tắc 15 trong `RULES.md`).

## Luận quẻ (giai đoạn 4)

`LHInterpret.luan(q, maLoaiViec)` nhận object an quẻ và trả về object JSON thuần; giao diện gán vào `q.luanGiai` rồi hiển thị. Không gọi AI: lời luận ghép từ mẫu câu theo kết quả của quy tắc. Loại việc lưu theo từng quẻ trong lịch sử.

**Quy tắc đã áp dụng**
- Loại việc → Dụng thần (`LOAI_VIEC`): bản thân, bệnh của mình → hào Thế; tài lộc, vợ → Thê Tài; công danh, chồng → Quan Quỷ; thi cử, giấy tờ, nhà xe, cha mẹ → Phụ Mẫu; con cái → Tử Tôn; anh em, bạn bè → Huynh Đệ; đối phương → hào Ứng. Có thể tự chọn thẳng lục thân làm Dụng thần.
- Nguyên thần = hành sinh Dụng; Kỵ thần = hành khắc Dụng; Cừu thần = hành khắc Nguyên và sinh Kỵ.
- Dụng thần hiện hai nơi: ưu tiên hào trì Thế, rồi hào động, rồi hào có lực hơn. Dụng thần không hiện: dùng phục thần, xét phi thần sinh hay khắc phục thần.
- Lực hào (`chamCoBan`): cộng trừ theo nguyệt kiến, nhật thần, tuần không (vượng hoặc động thì coi là giả không), hào biến; sau đó cộng trừ phần sinh khắc của các hào động và ám động còn có lực.
- Kỵ thần và Nguyên thần cùng động: tham sinh quên khắc, tính là có lợi.
- Tiến thần, thoái thần của Dụng/Nguyên/Kỵ/Cừu thần: Dụng và Nguyên tiến là tốt, thoái là xấu; Kỵ và Cừu thì ngược lại. Tiến mà hào biến tuần không hoặc nguyệt phá, hay hào động đang hưu tù, thì chưa tiến ngay; thoái mà hào động đang vượng tướng thì chưa lùi ngay.
- Sinh khắc giữa các hào: chỉ hào động và hào ám động mới sinh, khắc, xung, hợp hào khác; hào tĩnh không tác động. Hào động quá yếu thì ghi rõ sinh khắc không đáng kể. Có nêu chuỗi liên tục tương sinh tới Dụng thần.
- Thế và Ứng: lực và động tĩnh của từng bên, Thế/Ứng động hóa gì, tương hợp, tương xung, sinh, khắc, tỷ hòa (bên tác động phải động và đủ lực mới coi là thật), so lực hai bên, tuần không, gián hào động.
- Nhận định chung = lực Dụng thần, cộng trừ theo Nguyên/Kỵ/Cừu thần động và lực hào Thế.
- Ứng kỳ của Dụng thần: tuần không → điền thực hoặc xung không; nguyệt phá → thực phá hoặc hợp phá; nhập mộ → xung mộ; bị hợp → gặp xung; động → trị hoặc hợp; tĩnh → trị hoặc xung.

**Cần đối chiếu sách — phần này độ tin cậy thấp hơn phần an quẻ**
1. **Thang điểm lực hào và ngưỡng nhận định là thang tự đặt** (ví dụ lâm nguyệt +3, nguyệt phá −3, hồi đầu khắc −3). Sách không chấm điểm; thang này chỉ để xếp mạnh yếu và có thể cho nhận định sai ở quẻ phức tạp.
2. Thứ tự ưu tiên khi Dụng thần hiện hai nơi.
3. Bảng loại việc → Dụng thần, nhất là xem bệnh (hiện chỉ lấy Thế, nhắc xem thêm Quan Quỷ và Tử Tôn) và các việc có Dụng thần đổi theo người hỏi.
4. Câu chữ về quan hệ Dụng thần – Thế, Thế – Ứng, gián hào, quẻ lục xung/lục hợp; và quy ước "bên tác động đang tĩnh thì mới là thế, chưa thành việc".
5. Quy tắc ứng kỳ: mới là gợi ý chi ngày/tháng, chưa xét xa gần (ngày, tháng hay năm).
6. Điều kiện "tiến chưa tiến, thoái chưa thoái" (đang lấy: hào biến không/phá, hào động hưu tù hay vượng tướng).
7. Chưa xét: độc phát, độc tĩnh, tam hình, lục hại, phản ngâm, phục ngâm, hóa mộ, hóa tuyệt, hợp xứ phùng xung, xung trung phùng hợp theo nhật nguyệt, lục thú.

Muốn thêm lớp sinh lời bằng AI sau này: chỉ cần đọc `q.luanGiai` (đã có đủ Dụng thần, lực hào, lý do) và viết lại thành văn; phần tính vẫn nằm ở `interpret.js`.
