// Chạy: node iching/test/data.test.mjs
// Giai đoạn 1 — dữ liệu nền: 8 quái, 64 quẻ sinh bằng thuật toán, nạp giáp, bảng tra.
// Các bảng "mong đợi" dưới đây gõ tay độc lập với data.js để đối chiếu chéo.
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';
import assert from 'node:assert/strict';

const dir = join(dirname(fileURLToPath(import.meta.url)), '..');
vm.runInThisContext(readFileSync(join(dir, 'data.js'), 'utf8'), { filename: 'data.js' });
const D = globalThis.LHData;
const cc = x => D.tenCanChi(x);
const que = ten => { const q = D.QUE.find(x => x.ten === ten); assert.ok(q, 'không có quẻ ' + ten); return q; };

// đủ 64 quẻ, không trùng, mỗi cung 8 quẻ, tên không trùng
{
  assert.equal(D.QUE.length, 64);
  assert.equal(new Set(D.QUE.map(q => q.khoa)).size, 64, 'trùng quẻ');
  assert.equal(new Set(D.QUE.map(q => q.ten)).size, 64, 'trùng tên');
  for (let c = 0; c < 8; c++) assert.deepEqual(D.QUE.filter(q => q.cung === c).map(q => q.thuTu), [0, 1, 2, 3, 4, 5, 6, 7]);
}

// bảng bát cung đối chiếu (thứ tự: bát thuần, nhất → ngũ thế, du hồn, quy hồn)
{
  const BAT_CUNG = {
    'Càn': ['Thuần Càn', 'Thiên Phong Cấu', 'Thiên Sơn Độn', 'Thiên Địa Bĩ', 'Phong Địa Quan', 'Sơn Địa Bác', 'Hỏa Địa Tấn', 'Hỏa Thiên Đại Hữu'],
    'Đoài': ['Thuần Đoài', 'Trạch Thủy Khốn', 'Trạch Địa Tụy', 'Trạch Sơn Hàm', 'Thủy Sơn Kiển', 'Địa Sơn Khiêm', 'Lôi Sơn Tiểu Quá', 'Lôi Trạch Quy Muội'],
    'Ly': ['Thuần Ly', 'Hỏa Sơn Lữ', 'Hỏa Phong Đỉnh', 'Hỏa Thủy Vị Tế', 'Sơn Thủy Mông', 'Phong Thủy Hoán', 'Thiên Thủy Tụng', 'Thiên Hỏa Đồng Nhân'],
    'Chấn': ['Thuần Chấn', 'Lôi Địa Dự', 'Lôi Thủy Giải', 'Lôi Phong Hằng', 'Địa Phong Thăng', 'Thủy Phong Tỉnh', 'Trạch Phong Đại Quá', 'Trạch Lôi Tùy'],
    'Tốn': ['Thuần Tốn', 'Phong Thiên Tiểu Súc', 'Phong Hỏa Gia Nhân', 'Phong Lôi Ích', 'Thiên Lôi Vô Vọng', 'Hỏa Lôi Phệ Hạp', 'Sơn Lôi Di', 'Sơn Phong Cổ'],
    'Khảm': ['Thuần Khảm', 'Thủy Trạch Tiết', 'Thủy Lôi Truân', 'Thủy Hỏa Ký Tế', 'Trạch Hỏa Cách', 'Lôi Hỏa Phong', 'Địa Hỏa Minh Di', 'Địa Thủy Sư'],
    'Cấn': ['Thuần Cấn', 'Sơn Hỏa Bí', 'Sơn Thiên Đại Súc', 'Sơn Trạch Tổn', 'Hỏa Trạch Khuê', 'Thiên Trạch Lý', 'Phong Trạch Trung Phu', 'Phong Sơn Tiệm'],
    'Khôn': ['Thuần Khôn', 'Địa Lôi Phục', 'Địa Trạch Lâm', 'Địa Thiên Thái', 'Lôi Thiên Đại Tráng', 'Trạch Thiên Quải', 'Thủy Thiên Nhu', 'Thủy Địa Tỷ'],
  };
  D.QUAI.forEach((q, c) => assert.deepEqual(D.QUE.filter(x => x.cung === c).map(x => x.ten), BAT_CUNG[q.ten], 'cung ' + q.ten));
}

// ngũ hành của cung
assert.deepEqual(D.QUAI.map(q => q.ten + ' ' + D.HANH[q.hanh]),
  ['Càn Kim', 'Đoài Kim', 'Ly Hỏa', 'Chấn Mộc', 'Tốn Mộc', 'Khảm Thủy', 'Cấn Thổ', 'Khôn Thổ']);

// Thế / Ứng: theo loại quẻ, Ứng cách Thế 3 hào
{
  const THE = { 'Bát thuần': 6, 'Nhất thế': 1, 'Nhị thế': 2, 'Tam thế': 3, 'Tứ thế': 4, 'Ngũ thế': 5, 'Du hồn': 4, 'Quy hồn': 3 };
  for (const q of D.QUE) { assert.equal(q.the, THE[q.loai], q.ten); assert.equal(Math.abs(q.the - q.ung), 3, q.ten); }
  const tu = ten => [que(ten).the, que(ten).ung];
  assert.deepEqual(tu('Thuần Càn'), [6, 3]);
  assert.deepEqual(tu('Thiên Phong Cấu'), [1, 4]);
  assert.deepEqual(tu('Hỏa Địa Tấn'), [4, 1]);
  assert.deepEqual(tu('Hỏa Thiên Đại Hữu'), [3, 6]);
  assert.deepEqual(tu('Địa Thiên Thái'), [3, 6]);
  assert.deepEqual(tu('Sơn Địa Bác'), [5, 2]);
}

// nạp giáp các quẻ mẫu (hào sơ → hào thượng)
{
  const nap = ten => que(ten).napGiap.map(cc);
  assert.deepEqual(nap('Thuần Càn'), ['Giáp Tý', 'Giáp Dần', 'Giáp Thìn', 'Nhâm Ngọ', 'Nhâm Thân', 'Nhâm Tuất']);
  assert.deepEqual(nap('Thuần Khôn'), ['Ất Mùi', 'Ất Tỵ', 'Ất Mão', 'Quý Sửu', 'Quý Hợi', 'Quý Dậu']);
  assert.deepEqual(nap('Thuần Chấn'), ['Canh Tý', 'Canh Dần', 'Canh Thìn', 'Canh Ngọ', 'Canh Thân', 'Canh Tuất']);
  assert.deepEqual(nap('Thuần Tốn'), ['Tân Sửu', 'Tân Hợi', 'Tân Dậu', 'Tân Mùi', 'Tân Tỵ', 'Tân Mão']);
  assert.deepEqual(nap('Thuần Khảm'), ['Mậu Dần', 'Mậu Thìn', 'Mậu Ngọ', 'Mậu Thân', 'Mậu Tuất', 'Mậu Tý']);
  assert.deepEqual(nap('Thuần Ly'), ['Kỷ Mão', 'Kỷ Sửu', 'Kỷ Hợi', 'Kỷ Dậu', 'Kỷ Mùi', 'Kỷ Tỵ']);
  assert.deepEqual(nap('Thuần Cấn'), ['Bính Thìn', 'Bính Ngọ', 'Bính Thân', 'Bính Tuất', 'Bính Tý', 'Bính Dần']);
  assert.deepEqual(nap('Thuần Đoài'), ['Đinh Tỵ', 'Đinh Mão', 'Đinh Sửu', 'Đinh Hợi', 'Đinh Dậu', 'Đinh Mùi']);
  assert.deepEqual(nap('Thiên Phong Cấu'), ['Tân Sửu', 'Tân Hợi', 'Tân Dậu', 'Nhâm Ngọ', 'Nhâm Thân', 'Nhâm Tuất']);
  assert.deepEqual(nap('Hỏa Địa Tấn'), ['Ất Mùi', 'Ất Tỵ', 'Ất Mão', 'Kỷ Dậu', 'Kỷ Mùi', 'Kỷ Tỵ']);
  assert.deepEqual(nap('Hỏa Thiên Đại Hữu'), ['Giáp Tý', 'Giáp Dần', 'Giáp Thìn', 'Kỷ Dậu', 'Kỷ Mùi', 'Kỷ Tỵ']);
  assert.deepEqual(nap('Thủy Hỏa Ký Tế'), ['Kỷ Mão', 'Kỷ Sửu', 'Kỷ Hợi', 'Mậu Thân', 'Mậu Tuất', 'Mậu Tý']);
  // âm dương can chi nhất quán: can dương đi với chi dương, quái dương nạp chi dương
  for (const q of D.QUE) for (const x of q.napGiap) assert.equal(x.can % 2, x.chi % 2, q.ten + ' ' + cc(x));
  for (const q of D.QUAI) for (const p of [q.noi, q.ngoai]) assert.equal(new Set(p.chi.map(c => c % 2)).size, 1, q.ten);
}

// quẻ lục xung, lục hợp (tính từ nạp chi) khớp danh sách quen thuộc
{
  const ten = f => D.QUE.filter(f).map(q => q.ten).sort();
  assert.deepEqual(ten(q => q.lucXung), ['Thuần Càn', 'Thuần Đoài', 'Thuần Ly', 'Thuần Chấn', 'Thuần Tốn', 'Thuần Khảm', 'Thuần Cấn', 'Thuần Khôn',
    'Thiên Lôi Vô Vọng', 'Lôi Thiên Đại Tráng'].sort());
  assert.deepEqual(ten(q => q.lucHop), ['Thiên Địa Bĩ', 'Địa Thiên Thái', 'Trạch Thủy Khốn', 'Thủy Trạch Tiết', 'Hỏa Sơn Lữ', 'Sơn Hỏa Bí',
    'Lôi Địa Dự', 'Địa Lôi Phục'].sort());
}

// ngũ hành can chi, sinh khắc
{
  const h = D.HANH;
  assert.deepEqual(D.CHI.map((c, i) => c + ' ' + h[D.CHI_HANH[i]]), ['Tý Thủy', 'Sửu Thổ', 'Dần Mộc', 'Mão Mộc', 'Thìn Thổ', 'Tỵ Hỏa',
    'Ngọ Hỏa', 'Mùi Thổ', 'Thân Kim', 'Dậu Kim', 'Tuất Thổ', 'Hợi Thủy']);
  assert.deepEqual(D.CAN.map((c, i) => c + ' ' + h[D.CAN_HANH[i]]), ['Giáp Mộc', 'Ất Mộc', 'Bính Hỏa', 'Đinh Hỏa', 'Mậu Thổ', 'Kỷ Thổ',
    'Canh Kim', 'Tân Kim', 'Nhâm Thủy', 'Quý Thủy']);
  const i = t => h.indexOf(t);
  for (const [a, b] of [['Mộc', 'Hỏa'], ['Hỏa', 'Thổ'], ['Thổ', 'Kim'], ['Kim', 'Thủy'], ['Thủy', 'Mộc']]) {
    assert.ok(D.sinh(i(a), i(b)), a + ' sinh ' + b); assert.equal(D.quanHe(i(a), i(b)), 'sinh'); assert.equal(D.quanHe(i(b), i(a)), 'duocSinh');
  }
  for (const [a, b] of [['Mộc', 'Thổ'], ['Thổ', 'Thủy'], ['Thủy', 'Hỏa'], ['Hỏa', 'Kim'], ['Kim', 'Mộc']]) {
    assert.ok(D.khac(i(a), i(b)), a + ' khắc ' + b); assert.equal(D.quanHe(i(a), i(b)), 'khac'); assert.equal(D.quanHe(i(b), i(a)), 'biKhac');
  }
  let n = 0; for (let a = 0; a < 5; a++) for (let b = 0; b < 5; b++) n += D.sinh(a, b) + D.khac(a, b);
  assert.equal(n, 10);
}

// lục hợp, lục xung, tam hợp
{
  const c = t => D.CHI.indexOf(t);
  for (const [a, b] of [['Tý', 'Sửu'], ['Dần', 'Hợi'], ['Mão', 'Tuất'], ['Thìn', 'Dậu'], ['Tỵ', 'Thân'], ['Ngọ', 'Mùi']]) {
    assert.equal(D.LUC_HOP[c(a)], c(b)); assert.equal(D.LUC_HOP[c(b)], c(a));
  }
  for (const [a, b] of [['Tý', 'Ngọ'], ['Sửu', 'Mùi'], ['Dần', 'Thân'], ['Mão', 'Dậu'], ['Thìn', 'Tuất'], ['Tỵ', 'Hợi']]) {
    assert.equal(D.LUC_XUNG[c(a)], c(b)); assert.equal(D.LUC_XUNG[c(b)], c(a));
  }
  assert.deepEqual(D.TAM_HOP.map(t => t.chi.map(x => D.CHI[x]).join(' ') + ' → ' + D.HANH[t.hanh]),
    ['Thân Tý Thìn → Thủy', 'Hợi Mão Mùi → Mộc', 'Dần Ngọ Tuất → Hỏa', 'Tỵ Dậu Sửu → Kim']);
  assert.equal(new Set(D.TAM_HOP.flatMap(t => t.chi)).size, 12);
  // chi giữa của tam hợp cục là chi vượng, cùng hành với cục
  for (const t of D.TAM_HOP) assert.equal(D.CHI_HANH[t.chi[1]], t.hanh);
}

// trường sinh: sinh – vượng – mộ của mỗi hành trùng với tam hợp cục của hành đó
{
  const ts = (hanh, chi, opt) => D.TRUONG_SINH[D.truongSinh(D.HANH.indexOf(hanh), D.CHI.indexOf(chi), opt)];
  for (const t of D.TAM_HOP) {
    assert.equal(D.TRUONG_SINH[D.truongSinh(t.hanh, t.chi[0])], 'Trường Sinh');
    assert.equal(D.TRUONG_SINH[D.truongSinh(t.hanh, t.chi[1])], 'Đế Vượng');
    assert.equal(D.TRUONG_SINH[D.truongSinh(t.hanh, t.chi[2])], 'Mộ');
  }
  assert.equal(ts('Kim', 'Dần'), 'Tuyệt'); assert.equal(ts('Mộc', 'Thân'), 'Tuyệt');
  assert.equal(ts('Thủy', 'Tỵ'), 'Tuyệt'); assert.equal(ts('Hỏa', 'Hợi'), 'Tuyệt');
  assert.equal(ts('Thổ', 'Thìn'), 'Mộ'); assert.equal(ts('Thổ', 'Tuất', 'dan'), 'Mộ');
}

// hóa tiến: cùng hành, không trùng chi
for (const [a, b] of Object.entries(D.HOA_TIEN)) { assert.equal(D.CHI_HANH[a], D.CHI_HANH[b]); assert.notEqual(+a, b); }
assert.equal(new Set(Object.values(D.HOA_TIEN)).size, 7);
assert.equal(D.HOA_TIEN[D.CHI.indexOf('Tuất')], undefined, 'Tuất hóa Sửu không phải tiến thần');

// lục thân theo hành cung
{
  const lt = (cung, hanh) => D.LUC_THAN[D.lucThan(D.HANH.indexOf(cung), D.HANH.indexOf(hanh))];
  assert.deepEqual(['Kim', 'Thủy', 'Mộc', 'Hỏa', 'Thổ'].map(h => lt('Kim', h)), ['Huynh Đệ', 'Tử Tôn', 'Thê Tài', 'Quan Quỷ', 'Phụ Mẫu']);
  assert.deepEqual(['Mộc', 'Hỏa', 'Thổ', 'Kim', 'Thủy'].map(h => lt('Mộc', h)), ['Huynh Đệ', 'Tử Tôn', 'Thê Tài', 'Quan Quỷ', 'Phụ Mẫu']);
  assert.equal(lt('Thủy', 'Hỏa'), 'Thê Tài'); assert.equal(lt('Thổ', 'Mộc'), 'Quan Quỷ'); assert.equal(lt('Hỏa', 'Mộc'), 'Phụ Mẫu');
}

// lục thú khởi theo can ngày
assert.deepEqual(D.CAN.map((c, i) => c + ' ' + D.LUC_THU[D.LUC_THU_KHOI[i]]), ['Giáp Thanh Long', 'Ất Thanh Long', 'Bính Chu Tước', 'Đinh Chu Tước',
  'Mậu Câu Trần', 'Kỷ Đằng Xà', 'Canh Bạch Hổ', 'Tân Bạch Hổ', 'Nhâm Huyền Vũ', 'Quý Huyền Vũ']);

// hoa giáp và tuần không
{
  const tk = (can, chi) => { const r = D.tuanKhong(D.soHoaGiap(D.CAN.indexOf(can), D.CHI.indexOf(chi))); return cc(r.tuan) + ': ' + r.chi.map(x => D.CHI[x]).join(' '); };
  assert.equal(tk('Giáp', 'Tý'), 'Giáp Tý: Tuất Hợi');
  assert.equal(tk('Quý', 'Dậu'), 'Giáp Tý: Tuất Hợi');
  assert.equal(tk('Giáp', 'Tuất'), 'Giáp Tuất: Thân Dậu');
  assert.equal(tk('Giáp', 'Thân'), 'Giáp Thân: Ngọ Mùi');
  assert.equal(tk('Giáp', 'Ngọ'), 'Giáp Ngọ: Thìn Tỵ');
  assert.equal(tk('Giáp', 'Thìn'), 'Giáp Thìn: Dần Mão');
  assert.equal(tk('Giáp', 'Dần'), 'Giáp Dần: Tý Sửu');
  assert.equal(tk('Mậu', 'Ngọ'), 'Giáp Dần: Tý Sửu');
  assert.equal(tk('Quý', 'Hợi'), 'Giáp Dần: Tý Sửu');
  for (let n = 0; n < 60; n++) { const x = D.hoaGiap(n); assert.equal(D.soHoaGiap(x.can, x.chi), n); }
  assert.equal(D.soHoaGiap(0, 1), -1, 'Giáp Sửu không tồn tại');
}

console.log('data.test: OK');
