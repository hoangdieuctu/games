# Gieo Quẻ Lục Hào — ghi chú

Ứng dụng gieo và an quẻ Lục Hào (Kinh Dịch, phái Bốc Phệ), quy tắc theo Tăng San Bốc Dịch.
Trang tĩnh, JS thuần, không cần build. Toàn bộ phép tính là code có test, không gọi AI.

## Tệp

| Tệp | Việc |
|---|---|
| `data.js` | 8 quái, 64 quẻ (sinh bằng thuật toán bát cung), nạp giáp, các bảng tra |
| `calendar.js` | tiết khí theo kinh độ mặt trời, can chi năm/tháng/ngày/giờ, tuần không |
| `chart.js` | gieo xu, an quẻ, trạng thái hào → một object JSON thuần |
| `store.js` | lịch sử quẻ, cài đặt, phiên đang dở (localStorage) |
| `view.js`, `lookup.js`, `ui.js` | hiển thị: bảng quẻ, mục tra cứu, màn gieo / lịch sử / cài đặt |
| `test/*.test.mjs` | test của ba tệp tính toán |

Chạy test:

```
node iching/test/data.test.mjs
node iching/test/calendar.test.mjs
node iching/test/chart.test.mjs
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
- Hóa tiến / hóa thoái: Dần↔Mão, Tỵ↔Ngọ, Thân↔Dậu, Hợi↔Tý; Thổ: Sửu→Thìn→Mùi→Tuất→Sửu là tiến.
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

1. **Vòng tiến thoái của bốn chi Thổ** (`HOA_TIEN` trong `data.js`): Sửu→Thìn→Mùi→Tuất→Sửu.
2. **Trường sinh của Thổ** (`TRUONG_SINH_KHOI`): mặc định theo Thủy.
3. **Điều kiện ám động / nhật phá**: hiện chỉ xét vượng suy theo tháng; sách có thể xét thêm hào động khác sinh phù.
4. **Tam hợp cục**: ứng dụng chỉ liệt kê thành phần, không kết luận "thành cục". Cần đối chiếu điều kiện thành cục (hai hào động một hào tĩnh, hào động với hào biến, mượn nhật nguyệt…).
5. **Phục thần khi quẻ thuần có hai hào cùng lục thân**: hiện ghi cả hai.
6. **Tên gọi "nhật phù"** cho trường hợp nhật thần đồng hành với hào.
7. **Bảng tên 64 quẻ tiếng Việt** (`TEN_QUE`) và **bảng nạp giáp** (`QUAI`): đã tự đối chiếu chéo (64 quẻ đủ, bảng bát cung gõ tay trong test khớp với bảng sinh bằng thuật toán, âm dương can chi nhất quán) nhưng vẫn nên soát lại chính tả tên quẻ.
8. **Quẻ ví dụ trong sách**: `test/chart.test.mjs` có 11 bảng an quẻ chuẩn (nạp giáp, lục thân, Thế/Ứng, phục thần) và 5 nhóm ví dụ trạng thái hào **tự dựng theo các quy tắc trên**. Chưa có quẻ nào trích nguyên văn từ sách kèm ngày tháng — tôi không chắc nguyên văn nên không đưa vào. Nên bổ sung vài quẻ trong sách vào nhóm B của tệp test.

Không thấy chỗ nào sai trong các bảng đề bài cung cấp (nạp giáp, lục thú, Thế/Ứng, hành của cung).

## Chưa làm trong bản này

- Hóa mộ, hóa tuyệt, phản ngâm, phục ngâm, tam hình, lục hại.
- Giờ mặt trời thực theo kinh độ nơi gieo; lịch sử múi giờ Việt Nam trước 1975.

## Chỗ nối giai đoạn 4 (luận giải)

Chưa làm; thiết kế sẵn như sau:

- `LHChart.anQue(...)` trả về object JSON thuần có `phienBan: 1`. Mỗi hào mang đủ `can`, `chi`, `hanh`, `lucThan`, `lucThu`, `the`, `ung`, `dong`, `bien`, `phucThan`, `trangThai`, `amDong`, `nhatPha`; ngoài ra có `canChi`, `queChu`, `queBien`, `tamHop`, `lucThanThieu`.
- Trường `luanGiai` hiện là `null`, dành cho lớp luận giải điền: loại việc, Dụng thần, Nguyên thần, Kỵ thần, Cừu thần, điểm lực từng hào, lời luận.
- Giao diện: nếu có `window.LHInterpret`, `ui.js` gọi `LHInterpret.ve(q)` và chèn phần tử trả về vào dưới bảng quẻ. Lớp này nên tách thành `interpret.js` (code thuần: chọn Dụng thần, chấm lực hào bằng quy tắc) và phần sinh lời (mẫu câu hoặc AI) chỉ đọc object an quẻ.
- Nút "Sao chép dữ liệu quẻ (JSON)" ở bảng quẻ cho ra đúng object này.
