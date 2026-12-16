// Chạy: node iching/test/chart.test.mjs
// Giai đoạn 3 — gieo quẻ và an quẻ. Đáp án bên dưới gõ tay, độc lập với chart.js.
// Hai nhóm ví dụ:
//   A. Bảng an quẻ chuẩn của 11 quẻ (nạp giáp, lục thân, Thế/Ứng, phục thần) — theo bảng bát cung nạp giáp truyền thống.
//   B. Trạng thái hào (vượng suy, không vong, nguyệt phá, ám động, hóa tiến…) — ví dụ TỰ DỰNG theo quy tắc trong NOTES.md,
//      chưa phải quẻ trích nguyên văn từ Tăng San Bốc Dịch. Người biết Lục Hào nên bổ sung quẻ trong sách vào nhóm này để đối chiếu.
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';
import assert from 'node:assert/strict';

const dir = join(dirname(fileURLToPath(import.meta.url)), '..');
for (const f of ['data.js', 'calendar.js', 'chart.js']) vm.runInThisContext(readFileSync(join(dir, f), 'utf8'), { filename: f });
const D = globalThis.LHData, Q = globalThis.LHChart;
const T = (y, m, d, h = 12, mi = 0) => ({ y, m, d, h, mi });
const GIAP_THIN = T(2024, 2, 10);   // năm Giáp Thìn, tháng Bính Dần, ngày Giáp Thìn — tuần không Dần Mão
const tinh = ten => D.QUE.find(q => q.ten === ten).hao.map(b => (b ? 7 : 8));   // quẻ tĩnh (không hào động) theo tên
const dong = (ten, ...viTri) => tinh(ten).map((v, i) => (viTri.includes(i + 1) ? (v === 7 ? 9 : 6) : v));
const an = (hao, thoiGian = GIAP_THIN, tuyChon) => Q.anQue({ hao, thoiGian, tuyChon });
const dongHao = x => `${x.ten} ${D.HANH[x.hanh]} ${x.tenLucThan}`;

// ── A. 11 quẻ chuẩn: cung, Thế/Ứng, từng hào (sơ → thượng), phục thần "lục thân can chi @ hào" ──
const CHUAN = [
  ['Thuần Càn', 'Càn', 6, 3, ['Giáp Tý Thủy Tử Tôn', 'Giáp Dần Mộc Thê Tài', 'Giáp Thìn Thổ Phụ Mẫu', 'Nhâm Ngọ Hỏa Quan Quỷ', 'Nhâm Thân Kim Huynh Đệ', 'Nhâm Tuất Thổ Phụ Mẫu'], []],
  ['Thiên Phong Cấu', 'Càn', 1, 4, ['Tân Sửu Thổ Phụ Mẫu', 'Tân Hợi Thủy Tử Tôn', 'Tân Dậu Kim Huynh Đệ', 'Nhâm Ngọ Hỏa Quan Quỷ', 'Nhâm Thân Kim Huynh Đệ', 'Nhâm Tuất Thổ Phụ Mẫu'], ['Giáp Dần Mộc Thê Tài @2']],
  ['Hỏa Địa Tấn', 'Càn', 4, 1, ['Ất Mùi Thổ Phụ Mẫu', 'Ất Tỵ Hỏa Quan Quỷ', 'Ất Mão Mộc Thê Tài', 'Kỷ Dậu Kim Huynh Đệ', 'Kỷ Mùi Thổ Phụ Mẫu', 'Kỷ Tỵ Hỏa Quan Quỷ'], ['Giáp Tý Thủy Tử Tôn @1']],
  ['Hỏa Thiên Đại Hữu', 'Càn', 3, 6, ['Giáp Tý Thủy Tử Tôn', 'Giáp Dần Mộc Thê Tài', 'Giáp Thìn Thổ Phụ Mẫu', 'Kỷ Dậu Kim Huynh Đệ', 'Kỷ Mùi Thổ Phụ Mẫu', 'Kỷ Tỵ Hỏa Quan Quỷ'], []],
  ['Trạch Hỏa Cách', 'Khảm', 4, 1, ['Kỷ Mão Mộc Tử Tôn', 'Kỷ Sửu Thổ Quan Quỷ', 'Kỷ Hợi Thủy Huynh Đệ', 'Đinh Hợi Thủy Huynh Đệ', 'Đinh Dậu Kim Phụ Mẫu', 'Đinh Mùi Thổ Quan Quỷ'], ['Mậu Ngọ Hỏa Thê Tài @3']],
  ['Địa Thiên Thái', 'Khôn', 3, 6, ['Giáp Tý Thủy Thê Tài', 'Giáp Dần Mộc Quan Quỷ', 'Giáp Thìn Thổ Huynh Đệ', 'Quý Sửu Thổ Huynh Đệ', 'Quý Hợi Thủy Thê Tài', 'Quý Dậu Kim Tử Tôn'], ['Ất Tỵ Hỏa Phụ Mẫu @2']],
  ['Thủy Hỏa Ký Tế', 'Khảm', 3, 6, ['Kỷ Mão Mộc Tử Tôn', 'Kỷ Sửu Thổ Quan Quỷ', 'Kỷ Hợi Thủy Huynh Đệ', 'Mậu Thân Kim Phụ Mẫu', 'Mậu Tuất Thổ Quan Quỷ', 'Mậu Tý Thủy Huynh Đệ'], ['Mậu Ngọ Hỏa Thê Tài @3']],
  ['Sơn Hỏa Bí', 'Cấn', 1, 4, ['Kỷ Mão Mộc Quan Quỷ', 'Kỷ Sửu Thổ Huynh Đệ', 'Kỷ Hợi Thủy Thê Tài', 'Bính Tuất Thổ Huynh Đệ', 'Bính Tý Thủy Thê Tài', 'Bính Dần Mộc Quan Quỷ'], ['Bính Ngọ Hỏa Phụ Mẫu @2', 'Bính Thân Kim Tử Tôn @3']],
  ['Lôi Thiên Đại Tráng', 'Khôn', 4, 1, ['Giáp Tý Thủy Thê Tài', 'Giáp Dần Mộc Quan Quỷ', 'Giáp Thìn Thổ Huynh Đệ', 'Canh Ngọ Hỏa Phụ Mẫu', 'Canh Thân Kim Tử Tôn', 'Canh Tuất Thổ Huynh Đệ'], []],
  ['Phong Lôi Ích', 'Tốn', 3, 6, ['Canh Tý Thủy Phụ Mẫu', 'Canh Dần Mộc Huynh Đệ', 'Canh Thìn Thổ Thê Tài', 'Tân Mùi Thổ Thê Tài', 'Tân Tỵ Hỏa Tử Tôn', 'Tân Mão Mộc Huynh Đệ'], ['Tân Dậu Kim Quan Quỷ @3']],
  ['Trạch Sơn Hàm', 'Đoài', 3, 6, ['Bính Thìn Thổ Phụ Mẫu', 'Bính Ngọ Hỏa Quan Quỷ', 'Bính Thân Kim Huynh Đệ', 'Đinh Hợi Thủy Tử Tôn', 'Đinh Dậu Kim Huynh Đệ', 'Đinh Mùi Thổ Phụ Mẫu'], ['Đinh Mão Mộc Thê Tài @2']],
];
for (const [ten, cung, the, ung, haoMong, phucMong] of CHUAN) {
  const r = an(tinh(ten));
  assert.equal(r.queChu.ten, ten); assert.equal(r.queChu.tenCung, cung, ten);
  assert.deepEqual(r.hao.map(dongHao), haoMong, ten);
  assert.deepEqual(r.hao.filter(x => x.the).map(x => x.viTri), [the], ten + ' Thế');
  assert.deepEqual(r.hao.filter(x => x.ung).map(x => x.viTri), [ung], ten + ' Ứng');
  assert.deepEqual(r.hao.filter(x => x.phucThan).map(x => dongHao(x.phucThan) + ' @' + x.viTri), phucMong, ten + ' phục thần');
  assert.equal(r.queBien, null); assert.ok(r.hao.every(x => !x.dong && !x.bien));
  assert.deepEqual(JSON.parse(JSON.stringify(r)), r, ten + ' phải là dữ liệu thuần');
}
// mọi quẻ: phục thần bù đúng những lục thân còn thiếu
for (const q of D.QUE) {
  const r = an(q.hao.map(b => (b ? 7 : 8)));
  const co = new Set(r.hao.map(x => x.lucThan)), phuc = new Set(r.hao.filter(x => x.phucThan).map(x => x.phucThan.lucThan));
  assert.deepEqual([...phuc].sort(), r.lucThanThieu, q.ten);
  assert.equal(new Set([...co, ...phuc]).size, 5, q.ten);
  if (q.thuTu === 0) assert.equal(r.lucThanThieu.length, 0, q.ten + ': quẻ bát thuần đủ lục thân');
}

// ── B1. Thuần Càn động hào sơ → Thiên Phong Cấu, tháng Dần ngày Giáp Thìn (không vong Dần Mão) ──
{
  const r = an(dong('Thuần Càn', 1));
  assert.equal([r.canChi.nam.ten, r.canChi.thang.ten, r.canChi.ngay.ten, r.canChi.gio.ten].join(' | '), 'Giáp Thìn | Bính Dần | Giáp Thìn | Canh Ngọ');
  assert.deepEqual(r.canChi.tuanKhong.chi.map(c => D.CHI[c]), ['Dần', 'Mão']);
  assert.equal(r.queChu.ten, 'Thuần Càn'); assert.equal(r.queBien.ten, 'Thiên Phong Cấu');
  assert.ok(r.queChu.lucXung && !r.queChu.lucHop && !r.queBien.lucXung);
  // lục thú ngày Giáp: Thanh Long ở hào sơ
  assert.deepEqual(r.hao.map(x => x.tenLucThu), ['Thanh Long', 'Chu Tước', 'Câu Trần', 'Đằng Xà', 'Bạch Hổ', 'Huyền Vũ']);
  // vượng suy theo tháng Dần (Mộc)
  assert.deepEqual(r.hao.map(x => x.trangThai.vuongSuy), ['Hưu', 'Vượng', 'Tử', 'Tướng', 'Tù', 'Tử']);
  const [h1, h2, h3, h4, h5, h6] = r.hao;
  // hào sơ Tý Thủy động hóa Sửu Thổ: hồi đầu khắc; Thủy nhập mộ ở ngày Thìn
  assert.ok(h1.dong && h1.giaTri === 9);
  assert.equal(dongHao(h1.bien), 'Tân Sửu Thổ Phụ Mẫu');
  assert.deepEqual([h1.bien.hoiDauKhac, h1.bien.hoiDauSinh, h1.bien.hoaTien, h1.bien.hoaThoai], [true, false, false, false]);
  assert.equal(h1.trangThai.tenTruongSinh, 'Mộ'); assert.equal(h1.trangThai.nhat, 'khac');
  // hào 2 Dần: lâm nguyệt kiến nhưng tuần không
  assert.ok(h2.trangThai.lamNguyet && h2.trangThai.tuanKhong);
  assert.deepEqual(r.hao.filter(x => x.trangThai.tuanKhong).map(x => x.viTri), [2]);
  // hào 3 Thìn lâm nhật; hào 5 Thân nguyệt phá; hào thượng Tuất hưu tù bị nhật xung → nhật phá, không phải ám động
  assert.ok(h3.trangThai.lamNhat && !h3.trangThai.nhatXung);
  assert.deepEqual(r.hao.filter(x => x.trangThai.nguyetPha).map(x => x.viTri), [5]);
  assert.ok(h6.trangThai.nhatXung && h6.nhatPha && !h6.amDong);
  assert.ok(!h4.nhatPha && !h4.amDong && !h5.nhatPha);
  // tam hợp Thủy cục: Tý (hào sơ động), Thìn (hào 3 tĩnh + nhật thần), Thân (hào 5 tĩnh) → còn chờ hào tĩnh
  assert.equal(r.tamHop.length, 1);
  assert.equal(r.tamHop[0].ten, 'Thủy cục'); assert.equal(r.tamHop[0].coHaoTinh, true);
  assert.deepEqual(r.tamHop[0].thanhPhan.map(t => D.CHI[t.chi] + ':' + t.nguon.map(n => n.loai + (n.hao || '')).join(',')), ['Thân:tinh5', 'Tý:dong1', 'Thìn:tinh3,nhat']);
  // quẻ biến liệt kê đủ 6 hào, lục thân vẫn theo cung quẻ chủ (Càn – Kim)
  assert.deepEqual(r.queBien.hao.map(dongHao), CHUAN[1][4]);
}

// ── B2. Thuần Càn tĩnh, tháng Ngọ ngày Giáp Thìn (9/6/2024): ám động và nguyệt phá ──
{
  const r = an(tinh('Thuần Càn'), T(2024, 6, 9));
  assert.equal([r.canChi.thang.ten, r.canChi.ngay.ten].join(' | '), 'Canh Ngọ | Giáp Thìn');
  assert.deepEqual(r.hao.map(x => x.trangThai.vuongSuy), ['Tù', 'Hưu', 'Tướng', 'Vượng', 'Tử', 'Tướng']);   // Tý Thủy khắc tháng Hỏa → Tù; Thân Kim bị tháng Hỏa khắc → Tử
  assert.ok(r.hao[5].amDong && !r.hao[5].nhatPha, 'Tuất được tháng Ngọ sinh, bị ngày Thìn xung → ám động');
  assert.deepEqual(r.hao.filter(x => x.trangThai.nguyetPha).map(x => x.viTri), [1]);   // Tý bị tháng Ngọ xung
  assert.ok(r.hao[3].trangThai.lamNguyet);
  assert.ok(r.hao[5].trangThai.nguyetHop === false && r.hao[3].trangThai.nguyetHop === false);
  assert.deepEqual(r.tamHop, []);
  // đổi ngưỡng ám động (tùy chọn): chỉ "Vượng" mới tính → Tuất (Tướng) thành nhật phá
  const r2 = an(tinh('Thuần Càn'), T(2024, 6, 9), { amDongKhi: ['Vượng'] });
  assert.ok(r2.hao[5].nhatPha && !r2.hao[5].amDong);
}

// ── B3. Hóa tiến, hóa thoái, hồi đầu sinh ──
{
  let r = an(dong('Thuần Chấn', 5));   // hào 5 Canh Thân (âm động) hóa Đinh Dậu
  assert.equal(r.queBien.ten, 'Trạch Lôi Tùy'); assert.equal(r.hao[4].giaTri, 6);
  assert.equal(dongHao(r.hao[4]), 'Canh Thân Kim Quan Quỷ'); assert.equal(dongHao(r.hao[4].bien), 'Đinh Dậu Kim Quan Quỷ');
  assert.deepEqual([r.hao[4].bien.hoaTien, r.hao[4].bien.hoaThoai], [true, false]);

  r = an(dong('Thuần Đoài', 5));       // hào 5 Đinh Dậu hóa Canh Thân
  assert.equal(r.queBien.ten, 'Lôi Trạch Quy Muội');
  assert.deepEqual([r.hao[4].bien.ten, r.hao[4].bien.hoaTien, r.hao[4].bien.hoaThoai], ['Canh Thân', false, true]);

  r = an(dong('Thuần Đoài', 1));       // hào sơ Đinh Tỵ Hỏa hóa Mậu Dần Mộc: Mộc sinh Hỏa → hồi đầu sinh
  assert.equal(r.queBien.ten, 'Trạch Thủy Khốn');
  assert.equal(dongHao(r.hao[0]), 'Đinh Tỵ Hỏa Quan Quỷ'); assert.equal(dongHao(r.hao[0].bien), 'Mậu Dần Mộc Thê Tài');
  assert.deepEqual([r.hao[0].bien.hoiDauSinh, r.hao[0].bien.hoiDauKhac], [true, false]);
  assert.ok(r.hao[0].bien.trangThai.tuanKhong && r.hao[0].bien.trangThai.lamNguyet);   // hào biến Dần: lâm nguyệt, hóa không
  assert.ok(r.queChu.lucXung && r.queBien.lucHop);

  r = an(dong('Thuần Đoài', 3));       // vòng Thổ: hào 3 Đinh Sửu hóa Giáp Thìn là tiến
  assert.equal(r.queBien.ten, 'Trạch Thiên Quải');
  assert.deepEqual([r.hao[2].ten, r.hao[2].bien.ten, r.hao[2].bien.hoaTien, r.hao[2].bien.hoaThoai], ['Đinh Sửu', 'Giáp Thìn', true, false]);

  // Thuần Tốn hào sơ Tân Sửu (Thổ) động hóa Giáp Tý (Thủy): Thổ khắc Thủy, không tiến thoái, không hồi đầu sinh khắc
  r = an(dong('Thuần Tốn', 1));
  assert.equal(r.queBien.ten, 'Phong Thiên Tiểu Súc'); assert.equal(r.hao[0].bien.ten, 'Giáp Tý');
  assert.deepEqual([r.hao[0].bien.hoaTien, r.hao[0].bien.hoaThoai, r.hao[0].bien.hoiDauSinh, r.hao[0].bien.hoiDauKhac], [false, false, false, false]);
}

// ── B4. Tam hợp cục đủ ba hào động; quẻ lục xung biến lục hợp ──
{
  let r = an(dong('Thuần Càn', 1, 3, 5));   // Tý, Thìn, Thân cùng động
  assert.equal(r.queBien.ten, 'Hỏa Thủy Vị Tế');
  assert.equal(r.tamHop.length, 1); assert.equal(r.tamHop[0].ten, 'Thủy cục'); assert.equal(r.tamHop[0].coHaoTinh, false);
  r = an(dong('Thuần Càn', 1, 2, 3));
  assert.equal(r.queBien.ten, 'Thiên Địa Bĩ'); assert.ok(r.queChu.lucXung && r.queBien.lucHop);
  r = an(dong('Thuần Khôn', 1, 2, 3, 4, 5, 6));
  assert.equal(r.queBien.ten, 'Thuần Càn'); assert.ok(r.hao.every(x => x.dong && x.bien));
}

// ── B4b. Tam mộ, hóa mộ, hóa tuyệt, hóa hợp, phản ngâm, phục ngâm ──
{
  let r = an(dong('Thuần Ly', 6));          // hào thượng Kỷ Tỵ (Hỏa) hóa Canh Tuất: Hỏa mộ ở Tuất
  assert.equal(r.queBien.ten, 'Lôi Hỏa Phong');
  assert.deepEqual([r.hao[5].ten, r.hao[5].bien.ten, r.hao[5].bien.hoaMo, r.hao[5].bien.hoaTuyet], ['Kỷ Tỵ', 'Canh Tuất', true, false]);
  r = an(dong('Thuần Khôn', 6));            // hào thượng Quý Dậu (Kim) hóa Bính Dần: Kim tuyệt ở Dần
  assert.equal(r.queBien.ten, 'Sơn Địa Bác');
  assert.deepEqual([r.hao[5].bien.ten, r.hao[5].bien.hoaTuyet, r.hao[5].bien.hoaMo], ['Bính Dần', true, false]);
  r = an(dong('Thuần Càn', 3));             // Thìn động: Thủy và Thổ mộ ở Thìn → hào sơ Tý, hào thượng Tuất nhập mộ ở hào 3
  assert.deepEqual(r.hao.map(x => x.nhapMo.dong.join('')), ['3', '', '', '', '', '3']);
  assert.deepEqual(r.hao.map(x => x.nhapMo.nhat), [true, false, false, false, false, false]);   // ngày Thìn: Tý nhập mộ tại nhật; Thìn lâm nhật, Tuất bị xung
  r = an(dong('Thuần Càn', 1));             // Tý hóa Sửu: hóa hợp; nội quái Càn biến Tốn: quẻ phản ngâm
  assert.ok(r.hao[0].bien.hoaHop && !r.hao[0].bien.phanNgam && !r.hao[0].bien.phucNgam);
  assert.deepEqual([r.phanNgam, r.phucNgam], [{ noi: true, ngoai: false }, { noi: false, ngoai: false }]);
  r = an(dong('Thuần Khôn', 2, 3));         // nội Khôn (Mùi Tỵ Mão) biến Tốn (Sửu Hợi Dậu): hào phản ngâm Tỵ–Hợi, Mão–Dậu
  assert.equal(r.queBien.ten, 'Địa Phong Thăng');
  assert.deepEqual(r.hao.slice(1, 3).map(x => x.bien.phanNgam), [true, true]);
  r = an(dong('Thuần Càn', 2, 3));          // nội Càn biến Chấn: Tý Dần Thìn giữ nguyên → phục ngâm
  assert.equal(r.queBien.ten, 'Thiên Lôi Vô Vọng');
  assert.deepEqual([r.phucNgam, r.phanNgam], [{ noi: true, ngoai: false }, { noi: false, ngoai: false }]);
  assert.deepEqual(r.hao.slice(1, 3).map(x => [x.ten, x.bien.ten, x.bien.phucNgam]), [['Giáp Dần', 'Canh Dần', true], ['Giáp Thìn', 'Canh Thìn', true]]);
  r = an(dong('Thuần Chấn', 1, 2, 3, 4, 5, 6));   // Chấn đảo hết sáu hào thành Tốn: không phải cặp đối xung (Chấn–Đoài) nên không là quẻ phản ngâm
  assert.equal(r.queBien.ten, 'Thuần Tốn'); assert.deepEqual(r.phanNgam, { noi: false, ngoai: false });
  r = an(dong('Thuần Khảm', 1, 2, 3, 4, 5, 6));   // Khảm biến Ly cả hai quái: phản ngâm nội lẫn ngoại
  assert.equal(r.queBien.ten, 'Thuần Ly'); assert.deepEqual(r.phanNgam, { noi: true, ngoai: true });
  assert.deepEqual(an(tinh('Thuần Càn')).phanNgam, { noi: false, ngoai: false });
}

// ── B5. Tùy chọn theo phái ──
{
  // 23:30 ngày 10/2/2024: mặc định đã sang ngày Ất Tỵ; đổi ngày lúc 00:00 thì vẫn Giáp Thìn → lục thú, tuần không khác nhau
  const a = an(tinh('Thuần Càn'), T(2024, 2, 10, 23, 30)), b = an(tinh('Thuần Càn'), T(2024, 2, 10, 23, 30), { doiNgay23: false });
  assert.equal(a.canChi.ngay.ten, 'Ất Tỵ'); assert.equal(b.canChi.ngay.ten, 'Giáp Thìn');
  assert.equal(a.canChi.gio.ten, 'Bính Tý'); assert.equal(b.canChi.gio.ten, 'Bính Tý');
  // trường sinh của Thổ: ngày Thìn là Mộ (theo Thủy) hay Quan Đới (theo Hỏa)
  assert.equal(b.hao[2].trangThai.tenTruongSinh, 'Mộ');
  assert.equal(an(tinh('Thuần Càn'), GIAP_THIN, { thoTruongSinh: 'dan' }).hao[2].trangThai.tenTruongSinh, 'Quan Đới');
  // lục thú các ngày khác
  const thu = t => an(tinh('Thuần Càn'), t).hao[0].tenLucThu;
  assert.equal(thu(T(2024, 2, 12)), 'Chu Tước');   // Bính Ngọ
  assert.equal(thu(T(2024, 2, 14)), 'Câu Trần');   // Mậu Thân
  assert.equal(thu(T(2024, 2, 15)), 'Đằng Xà');    // Kỷ Dậu
  assert.equal(thu(T(2024, 2, 16)), 'Bạch Hổ');    // Canh Tuất
  assert.equal(thu(T(2024, 2, 18)), 'Huyền Vũ');   // Nhâm Tý
}

// ── Gieo xu: ngửa 3, sấp 2; tổng 6–9 với xác suất 1/8, 3/8, 3/8, 1/8 ──
{
  const dem = { 6: 0, 7: 0, 8: 0, 9: 0 }, N = 40000;
  for (let i = 0; i < N; i++) {
    const g = Q.gieoXu();
    assert.equal(g.xu.length, 3); assert.ok(g.xu.every(x => x === 2 || x === 3)); assert.equal(g.tong, g.xu[0] + g.xu[1] + g.xu[2]);
    dem[g.tong]++;
  }
  for (const [tong, p] of [[6, 1 / 8], [7, 3 / 8], [8, 3 / 8], [9, 1 / 8]]) assert.ok(Math.abs(dem[tong] / N - p) < 0.015, `tổng ${tong}: ${dem[tong] / N}`);
  assert.throws(() => Q.anQue({ hao: [7, 7, 7] })); assert.throws(() => Q.anQue({ hao: [7, 7, 7, 7, 7, 5] }));
  assert.ok(Q.anQue({ hao: [7, 8, 7, 8, 9, 6] }).canChi.ngay.ten, 'bỏ trống thời gian = bây giờ');
}

// ── Đọc quẻ đã gieo sẵn (dán vào) ──
{
  const doc = t => Q.docKetQua(t).hao.join('');
  // 1. sáu số từ hào sơ lên
  assert.equal(doc('7 9 8 8 6 7'), '798867'); assert.equal(doc('798867'), '798867'); assert.equal(doc(' 7,9,8 - 8;6|7 \n'), '798867');
  assert.equal(Q.anQue({ hao: Q.docKetQua('798867').hao, thoiGian: GIAP_THIN }).queChu.ten, 'Sơn Trạch Tổn');
  // 2. tên quẻ + hào động
  assert.equal(doc('Sơn Trạch Tổn động hào 2, 5'), '798867');
  assert.equal(doc('quẻ Tổn, động 2 và 5'), '798867');
  assert.equal(doc('son trach ton dong 2 5'), '798867');
  assert.equal(doc('SƠN TRẠCH TỔN'), '778887');
  assert.equal(doc('Thuần Càn'), '777777'); assert.equal(doc('Bát Thuần Càn tĩnh'), '777777'); assert.equal(doc('Càn'), '777777');
  assert.equal(doc('Thuần Càn động hào sơ'), '977777'); assert.equal(doc('Thuần Càn động hào thượng và hào 3'), '779779');
  assert.equal(doc('Lôi Hỏa Phong động 1'), D.QUE.find(q => q.ten === 'Lôi Hỏa Phong').hao.map((b, i) => (i ? (b ? 7 : 8) : b ? 9 : 6)).join(''));
  assert.equal(doc('Phong Lôi Ích'), tinh('Phong Lôi Ích').join(''));   // "Phong" đứng đầu là tượng quái, không phải quẻ Phong
  assert.equal(doc('Hỏa Thiên Đại Hữu'), tinh('Hỏa Thiên Đại Hữu').join('')); assert.equal(doc('đại hữu'), tinh('Hỏa Thiên Đại Hữu').join(''));
  // quẻ chủ → quẻ biến
  assert.equal(doc('Thuần Càn → Thiên Phong Cấu'), '977777');
  assert.equal(doc('Sơn Trạch Tổn biến Phong Lôi Ích'), '798867');
  assert.equal(doc('Thuần Khôn hóa Thuần Càn'), '666666');
  assert.equal(doc('Tổn -> Tổn'), '778887');
  // mọi quẻ đọc lại được bằng tên đầy đủ (có dấu) và phân biệt được với nhau
  for (const q of D.QUE) assert.equal(doc(q.ten), q.hao.map(b => (b ? 7 : 8)).join(''), q.ten);
  // 3. JSON: dữ liệu do chính ứng dụng sao chép ra, hoặc mảng 6 số
  const q0 = Q.anQue({ hao: [7, 9, 8, 8, 6, 7], thoiGian: T(2024, 2, 10, 9, 5), cauHoi: 'Hỏi việc', tuyChon: { tz: 480 } });
  assert.deepEqual(Q.docKetQua(JSON.stringify(q0)), { hao: [7, 9, 8, 8, 6, 7], thoiGian: T(2024, 2, 10, 9, 5), cauHoi: 'Hỏi việc', tz: 480 });
  assert.deepEqual(Q.docKetQua('[7,9,8,8,6,7]'), { hao: [7, 9, 8, 8, 6, 7] });
  assert.deepEqual(Q.docKetQua('{"hao":[6,6,6,9,9,9],"thoiGian":{"y":2024,"m":13,"d":1,"h":0,"mi":0}}'), { hao: [6, 6, 6, 9, 9, 9] });   // ngày giờ sai thì bỏ
  // không hiểu thì báo lỗi rõ ràng, không đoán
  const loi = (t, mau) => assert.throws(() => Q.docKetQua(t), mau, t);
  loi('', /Chưa có gì/); loi('xin chào', /Không nhận ra/); loi('7 9 8 8 6', /Không nhận ra/); loi('7 9 8 8 6 5', /Không nhận ra/);
  loi('{"hao":[1,2,3]}', /6 hào/); loi('{hỏng', /JSON không hợp lệ/); loi('{"hao":[{"chi":1}]}', /6 hào/);
  loi('Thuần Càn động hào 7', /từ 1/);
  loi('bi', /Thiên Địa Bĩ hoặc Sơn Hỏa Bí|Sơn Hỏa Bí hoặc Thiên Địa Bĩ/);   // không dấu thì Bĩ và Bí trùng nhau
  loi('thuan can', /chưa rõ/);                                              // Thuần Càn hay Thuần Cấn
  loi('Càn, Khôn, Ly', /hơn hai tên quẻ/);
}

console.log('chart.test: OK');
