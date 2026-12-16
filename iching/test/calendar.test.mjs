// Chạy: node iching/test/calendar.test.mjs
// Giai đoạn 2 — lịch can chi: tiết khí theo kinh độ mặt trời, can chi năm/tháng/ngày/giờ, tuần không.
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';
import assert from 'node:assert/strict';

const dir = join(dirname(fileURLToPath(import.meta.url)), '..');
for (const f of ['data.js', 'calendar.js']) vm.runInThisContext(readFileSync(join(dir, f), 'utf8'), { filename: f });
const D = globalThis.LHData, C = globalThis.LHCalendar;
const cc = x => D.tenCanChi(x);
const T = (y, m, d, h = 12, mi = 0) => ({ y, m, d, h, mi });
const tru = (t, opt) => { const r = C.canChi(t, opt); return [cc(r.nam), cc(r.thang), cc(r.ngay), cc(r.gio)].join(' | '); };

// thời điểm tiết khí so với NASA/JPL Horizons (kinh độ hoàng đạo biểu kiến địa tâm của Mặt Trời, tra ngày 15/12/2026).
// Số quá khứ phải khớp trong 15 giây; số tương lai phụ thuộc ΔT ngoại suy nên cho lệch tới 60 giây.
{
  const JPL = [
    [1900, 'Lập Xuân', '1900-02-04T05:51:35Z'], [1925, 'Lập Hạ', '1925-05-06T01:17:53Z'], [1950, 'Lập Xuân', '1950-02-04T09:20:47Z'],
    [1975, 'Lập Thu', '1975-08-08T03:44:53Z'], [1984, 'Lập Xuân', '1984-02-04T15:18:45Z'], [2000, 'Lập Xuân', '2000-02-04T12:40:23Z'],
    [2010, 'Thanh Minh', '2010-04-04T21:30:29Z'], [2024, 'Lập Xuân', '2024-02-04T08:27:08Z'], [2025, 'Lập Xuân', '2025-02-03T14:10:29Z'],
    [2026, 'Lập Xuân', '2026-02-03T20:02:09Z'], [2026, 'Kinh Trập', '2026-03-05T13:59:00Z'], [2026, 'Đông Chí', '2026-12-21T20:50:15Z'],
    [2040, 'Hạ Chí', '2040-06-20T17:46:25Z'], [2060, 'Bạch Lộ', '2060-09-06T20:11:04Z'],
  ];
  for (const [nam, ten, utc] of JPL) {
    const giay = (C.timTietKhi(nam, C.TIET_KHI.indexOf(ten)) - 2440587.5) * 86400 - Date.parse(utc) / 1000;
    assert.ok(Math.abs(giay) < (nam <= 2026 ? 15 : 60), `${ten} ${nam} lệch ${giay.toFixed(1)} giây`);
  }
}

// 24 tiết khí của một năm: đủ, tăng dần từ Tiểu Hàn, cách nhau 14–16 ngày; kinh độ tại thời điểm tìm được đúng bội số của 15°
for (const nam of [1901, 1968, 2026, 2099]) {
  const jd = C.TIET_KHI.map((_, k) => C.timTietKhi(nam, k));
  jd.forEach((x, k) => {
    const t = C.gioTuJd(x); assert.equal(t.y, nam, C.TIET_KHI[k] + ' ' + nam);
    const lech = ((C.sunLongitude(x) - (315 + 15 * k)) % 360 + 540) % 360 - 180;
    assert.ok(Math.abs(lech) < 1e-5, C.TIET_KHI[k]);
  });
  const xep = [...jd.slice(22), ...jd.slice(0, 22)];
  for (let i = 1; i < 24; i++) assert.ok(xep[i] - xep[i - 1] > 14 && xep[i] - xep[i - 1] < 16.5);
}

// ngày mốc đã biết can chi
{
  assert.equal(tru(T(2000, 1, 1)), 'Kỷ Mão | Bính Tý | Mậu Ngọ | Mậu Ngọ');       // 1/1/2000 ngày Mậu Ngọ, còn trước Lập Xuân
  assert.equal(tru(T(2024, 2, 10)), 'Giáp Thìn | Bính Dần | Giáp Thìn | Canh Ngọ'); // mùng 1 Tết Giáp Thìn
  assert.equal(cc(C.canChi(T(1949, 10, 1)).ngay), 'Giáp Tý');
  assert.equal(tru(T(1949, 10, 1)), 'Kỷ Sửu | Quý Dậu | Giáp Tý | Canh Ngọ');
  assert.equal(cc(C.canChi(T(2023, 1, 22)).ngay), 'Canh Thìn');   // mùng 1 Tết Quý Mão
  assert.equal(cc(C.canChi(T(2025, 1, 29)).ngay), 'Mậu Tuất');    // mùng 1 Tết Ất Tỵ
  assert.equal(tru(T(2026, 12, 15, 21, 30)), 'Bính Ngọ | Canh Tý | Quý Hợi | Quý Hợi');
  assert.equal(C.jdn(2000, 1, 1), 2451545);
  // mùng 1 Tết trước Lập Xuân: năm và tháng vẫn tính theo tiết khí, chưa sang năm mới
  assert.equal(tru(T(2023, 1, 22)).split(' | ').slice(0, 2).join(' | '), 'Nhâm Dần | Quý Sửu');
}

// giáp ranh tiết khí (giờ Việt Nam)
{
  const nt = t => tru(t).split(' | ').slice(0, 2).join(' | ');
  // Lập Xuân 2026 lúc 03:02:09 ngày 4/2: đổi cả năm lẫn tháng
  assert.equal(nt(T(2026, 2, 4, 3, 1)), 'Ất Tỵ | Kỷ Sửu');
  assert.equal(nt(T(2026, 2, 4, 3, 3)), 'Bính Ngọ | Canh Dần');
  assert.deepEqual(C.canChi(T(2026, 2, 4, 3, 3)).tietKhi.batDau, T(2026, 2, 4, 3, 2));
  assert.equal(C.canChi(T(2026, 2, 4, 3, 1)).tietKhi.ten, 'Đại Hàn');
  assert.equal(C.canChi(T(2026, 2, 4, 3, 1)).tietKhi.ke.ten, 'Lập Xuân');
  // Lập Xuân 2025 lúc 21:10:29 ngày 3/2
  assert.equal(nt(T(2025, 2, 3, 21, 9)), 'Giáp Thìn | Đinh Sửu');
  assert.equal(nt(T(2025, 2, 3, 21, 12)), 'Ất Tỵ | Mậu Dần');
  // Thanh Minh 2010 lúc 04:30:29 ngày 5/4: Mão → Thìn
  assert.equal(nt(T(2010, 4, 5, 4, 29)), 'Canh Dần | Kỷ Mão');
  assert.equal(nt(T(2010, 4, 5, 4, 32)), 'Canh Dần | Canh Thìn');
  // Đại Tuyết 2026 (7/12): Hợi → Tý; Đông Chí là trung khí nên không đổi tháng
  assert.equal(nt(T(2026, 12, 6)), 'Bính Ngọ | Kỷ Hợi');
  assert.equal(nt(T(2026, 12, 8)), 'Bính Ngọ | Canh Tý');
  assert.equal(nt(T(2026, 12, 21)), nt(T(2026, 12, 23)));
  // Tiểu Hàn 2027 (5/1): sang tháng Sửu nhưng vẫn năm Bính Ngọ cho tới Lập Xuân
  assert.equal(nt(T(2027, 1, 3)), 'Bính Ngọ | Canh Tý');
  assert.equal(nt(T(2027, 1, 10)), 'Bính Ngọ | Tân Sửu');
  assert.equal(nt(T(2027, 2, 10)), 'Đinh Mùi | Nhâm Dần');
  // 12 tháng của năm Giáp Thìn: can tháng theo ngũ hổ độn (Giáp/Kỷ khởi Bính Dần)
  const ngay = [[2024, 2, 20], [2024, 3, 20], [2024, 4, 20], [2024, 5, 20], [2024, 6, 20], [2024, 7, 20], [2024, 8, 20], [2024, 9, 20], [2024, 10, 20],
    [2024, 11, 20], [2024, 12, 20], [2025, 1, 20]];
  assert.deepEqual(ngay.map(x => nt(T(...x))), ['Bính Dần', 'Đinh Mão', 'Mậu Thìn', 'Kỷ Tỵ', 'Canh Ngọ', 'Tân Mùi', 'Nhâm Thân', 'Quý Dậu', 'Giáp Tuất',
    'Ất Hợi', 'Bính Tý', 'Đinh Sửu'].map(x => 'Giáp Thìn | ' + x));
}

// giáp ranh giờ Tý
{
  const ng = (t, opt) => tru(t, opt).split(' | ').slice(2).join(' | ');
  assert.equal(ng(T(2024, 2, 10, 22, 59)), 'Giáp Thìn | Ất Hợi');
  assert.equal(ng(T(2024, 2, 10, 23, 0)), 'Ất Tỵ | Bính Tý');                          // mặc định: 23:00 sang ngày mới
  assert.equal(ng(T(2024, 2, 10, 23, 0), { doiNgay23: false }), 'Giáp Thìn | Bính Tý');  // tùy chọn: ngày đổi lúc 00:00, can giờ vẫn theo ngày sau
  assert.equal(ng(T(2024, 2, 11, 0, 30)), 'Ất Tỵ | Bính Tý');
  assert.equal(ng(T(2024, 2, 11, 0, 30), { doiNgay23: false }), 'Ất Tỵ | Bính Tý');
  assert.equal(ng(T(2024, 2, 11, 1, 0)), 'Ất Tỵ | Đinh Sửu');
  assert.equal(ng(T(2024, 12, 31, 23, 30)), ng(T(2025, 1, 1, 0, 30)));                  // qua cả ranh giới năm dương lịch
  // 12 giờ của ngày Giáp: ngũ thử độn (Giáp/Kỷ khởi Giáp Tý)
  assert.deepEqual([0, 2, 4, 6, 8, 10, 12, 14, 16, 18, 20, 22].map(h => cc(C.canChi(T(2024, 2, 10, h)).gio)),
    ['Giáp Tý', 'Ất Sửu', 'Bính Dần', 'Đinh Mão', 'Mậu Thìn', 'Kỷ Tỵ', 'Canh Ngọ', 'Tân Mùi', 'Nhâm Thân', 'Quý Dậu', 'Giáp Tuất', 'Ất Hợi']);
  // tuần không đổi theo ngày tính được
  const k = (t, opt) => C.canChi(t, opt).tuanKhong.chi.map(x => D.CHI[x]).join(' ');
  assert.equal(k(T(2024, 2, 10)), 'Dần Mão');             // Giáp Thìn tuần
  assert.equal(k(T(2024, 2, 19, 22, 0)), 'Dần Mão');      // Quý Sửu, ngày cuối tuần Giáp Thìn
  assert.equal(k(T(2024, 2, 19, 23, 0)), 'Tý Sửu');       // 23:00 đã là Giáp Dần
  assert.equal(k(T(2024, 2, 19, 23, 0), { doiNgay23: false }), 'Dần Mão');
}

// múi giờ: cùng một thời điểm, đổi múi giờ thì can chi tháng không đổi; ngày giờ đổi theo giờ địa phương
{
  const a = C.canChi(T(2026, 2, 4, 3, 3)), b = C.canChi(T(2026, 2, 4, 4, 3), { tz: 480 });
  assert.equal(cc(a.thang), cc(b.thang)); assert.equal(cc(a.nam), cc(b.nam));
  assert.deepEqual(b.tietKhi.batDau, T(2026, 2, 4, 4, 2));
  assert.deepEqual(C.gioTuJd(C.jdTuGio(T(2026, 12, 15, 21, 30))), T(2026, 12, 15, 21, 30));
  assert.equal(C.MUI_GIO, 420);
}

// âm lịch Việt Nam: các ngày mốc đã biết
{
  const al = (y, m, d) => { const r = C.amLich(y, m, d); return `${r.ngay}/${r.thang}${r.nhuan ? 'n' : ''}/${r.nam}`; };
  assert.equal(al(2024, 2, 10), '1/1/2024');    // Tết Giáp Thìn
  assert.equal(al(2024, 2, 9), '30/12/2023');
  assert.equal(al(2023, 1, 22), '1/1/2023');    // Tết Quý Mão
  assert.equal(al(2025, 1, 29), '1/1/2025');    // Tết Ất Tỵ
  assert.equal(al(2026, 2, 17), '1/1/2026');    // Tết Bính Ngọ
  assert.equal(al(2024, 9, 17), '15/8/2024');   // Trung thu 2024
  assert.equal(al(2023, 3, 22), '1/2n/2023');   // năm Quý Mão nhuận tháng 2
  assert.equal(al(2025, 7, 25), '1/6n/2025');   // năm Ất Tỵ nhuận tháng 6
  assert.equal(al(1985, 1, 21), '1/1/1985');    // Tết Ất Sửu ở Việt Nam sớm hơn Trung Quốc một tháng (khác múi giờ)
  assert.equal(al(2000, 1, 1), '25/11/1999');
  // mỗi tháng âm 29 hoặc 30 ngày, ngày tăng liên tục, sang tháng thì về mồng 1
  let truoc = C.amLich(2020, 1, 1);
  for (let n = C.jdn(2020, 1, 2); n < C.jdn(2031, 1, 1); n++) {
    const t = C.ngayTuJdn(n), r = C.amLich(t.y, t.m, t.d);
    if (r.ngay === 1) assert.ok(truoc.ngay === 29 || truoc.ngay === 30, `${t.d}/${t.m}/${t.y}`);
    else assert.deepEqual([r.ngay, r.thang, r.nam, r.nhuan], [truoc.ngay + 1, truoc.thang, truoc.nam, truoc.nhuan], `${t.d}/${t.m}/${t.y}`);
    truoc = r;
  }
  assert.deepEqual(C.ngayTuJdn(C.jdn(2026, 12, 16)), { y: 2026, m: 12, d: 16 });
}

console.log('calendar.test: OK');
