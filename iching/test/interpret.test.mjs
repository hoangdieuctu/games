// Chạy: node iching/test/interpret.test.mjs
// Giai đoạn 4 — luận quẻ bằng quy tắc. Kiểm tra phần chắc chắn: chọn Dụng thần, vai Nguyên / Kỵ / Cừu thần, các lý do cộng trừ lực,
// và rằng mọi quẻ đều luận được. Thang điểm là thang tự đặt nên test không khóa cứng con số, chỉ khóa hướng (mạnh hơn / yếu hơn).
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';
import assert from 'node:assert/strict';

const dir = join(dirname(fileURLToPath(import.meta.url)), '..');
for (const f of ['data.js', 'calendar.js', 'chart.js', 'interpret.js']) vm.runInThisContext(readFileSync(join(dir, f), 'utf8'), { filename: f });
const D = globalThis.LHData, Q = globalThis.LHChart, L = globalThis.LHInterpret;
const T = (y, m, d, h = 12, mi = 0) => ({ y, m, d, h, mi });
const GIAP_THIN = T(2024, 2, 10);   // tháng Bính Dần, ngày Giáp Thìn, tuần không Dần Mão
const tinh = ten => D.QUE.find(q => q.ten === ten).hao.map(b => (b ? 7 : 8));
const dong = (ten, ...viTri) => tinh(ten).map((v, i) => (viTri.includes(i + 1) ? (v === 7 ? 9 : 6) : v));
const luan = (hao, viec, thoiGian = GIAP_THIN) => L.luan(Q.anQue({ hao, thoiGian }), viec);
const coLy = (r, viTri, mau) => r.lucHao[viTri - 1].lyDo.some(l => mau.test(l.chu));

// vai Nguyên / Kỵ / Cừu thần theo từng Dụng thần (bảng quen thuộc)
{
  const VAI = { dungTAI: ['Thê Tài', 'Tử Tôn', 'Huynh Đệ', 'Phụ Mẫu'], dungQUAN: ['Quan Quỷ', 'Thê Tài', 'Tử Tôn', 'Huynh Đệ'],
    dungPM: ['Phụ Mẫu', 'Quan Quỷ', 'Thê Tài', 'Tử Tôn'], dungTT: ['Tử Tôn', 'Huynh Đệ', 'Phụ Mẫu', 'Quan Quỷ'], dungHD: ['Huynh Đệ', 'Phụ Mẫu', 'Quan Quỷ', 'Thê Tài'] };
  for (const ten of ['Thuần Càn', 'Thuần Ly', 'Thuần Chấn', 'Thuần Khảm', 'Thuần Khôn', 'Hỏa Thiên Đại Hữu'])
    for (const [viec, mong] of Object.entries(VAI)) {
      const r = luan(tinh(ten), viec);
      assert.deepEqual([r.dungThan.tenLucThan, r.nguyenThan.tenLucThan, r.kyThan.tenLucThan, r.cuuThan.tenLucThan], mong, ten + ' ' + viec);
      assert.ok(D.sinh(r.nguyenThan.hanh, r.dungThan.hanh) && D.khac(r.kyThan.hanh, r.dungThan.hanh));
      assert.ok(D.khac(r.cuuThan.hanh, r.nguyenThan.hanh) && D.sinh(r.cuuThan.hanh, r.kyThan.hanh));
    }
  // loại việc → Dụng thần
  const dung = viec => luan(tinh('Thuần Càn'), viec).dungThan;
  assert.equal(dung('taiLoc').tenLucThan, 'Thê Tài'); assert.equal(dung('vo').tenLucThan, 'Thê Tài');
  assert.equal(dung('congDanh').tenLucThan, 'Quan Quỷ'); assert.equal(dung('chong').tenLucThan, 'Quan Quỷ');
  assert.equal(dung('thiCu').tenLucThan, 'Phụ Mẫu'); assert.equal(dung('nhaXe').tenLucThan, 'Phụ Mẫu'); assert.equal(dung('chaMe').tenLucThan, 'Phụ Mẫu');
  assert.equal(dung('conCai').tenLucThan, 'Tử Tôn'); assert.equal(dung('anhEm').tenLucThan, 'Huynh Đệ');
  assert.deepEqual([dung('banThan').kieu, dung('banThan').hao], ['the', 6]); assert.deepEqual([dung('benh').kieu, dung('benh').hao], ['the', 6]);
  assert.deepEqual([dung('doiPhuong').kieu, dung('doiPhuong').hao], ['ung', 3]);
  assert.throws(() => luan(tinh('Thuần Càn'), 'khongCo'));
}

// Thuần Càn động hào sơ, hỏi tài: Dụng Thê Tài Dần hào 2 (lâm nguyệt, tuần không mà có khí); Nguyên thần Tý hào sơ động hóa Sửu hồi đầu khắc; Kỵ thần Thân hào 5 nguyệt phá
{
  const r = luan(dong('Thuần Càn', 1), 'taiLoc');
  assert.deepEqual([r.dungThan.hao, r.dungThan.ten, r.dungThan.dong, r.dungThan.phucDuoiHao], [2, 'Giáp Dần', false, null]);
  assert.deepEqual(r.nguyenThan.hao, [1]); assert.deepEqual(r.nguyenThan.dong, [1]);
  assert.deepEqual(r.kyThan.hao, [5]); assert.deepEqual(r.kyThan.dong, []);
  assert.deepEqual(r.cuuThan.hao, [3, 6]);
  assert.ok(coLy(r, 2, /lâm nguyệt kiến/) && coLy(r, 2, /giả không/));
  assert.ok(coLy(r, 1, /hồi đầu khắc/) && coLy(r, 1, /nhập mộ tại nhật/));
  assert.ok(coLy(r, 5, /nguyệt phá/)); assert.ok(coLy(r, 6, /nhật phá/)); assert.ok(coLy(r, 3, /lâm nhật thần/));
  assert.ok(r.lucHao[1].diem > r.lucHao[4].diem, 'Dần lâm nguyệt phải mạnh hơn Thân nguyệt phá');
  assert.ok(['mạnh', 'khá'].includes(r.dungThan.muc)); assert.equal(r.lucHao[4].diem, -1, 'Thân: nguyệt phá −3, được ngày Thìn sinh +2');
  assert.ok(r.ungKy.some(x => /tuần không/.test(x) && /Dần/.test(x) && /Thân/.test(x)));
  assert.ok(r.loi.some(l => /Quẻ lục xung/.test(l.chu)));
  assert.ok(r.loi.some(l => /tam hợp Thủy cục/.test(l.chu) && /sinh Dụng thần/.test(l.chu)));
  assert.deepEqual(JSON.parse(JSON.stringify(r)), r, 'kết quả luận phải là dữ liệu thuần');
}

// Dụng thần không hiện → dùng phục thần
{
  const r = luan(tinh('Thiên Phong Cấu'), 'taiLoc');
  assert.deepEqual([r.dungThan.hao, r.dungThan.phucDuoiHao, r.dungThan.ten, r.dungThan.tenLucThan], [null, 2, 'Giáp Dần', 'Thê Tài']);
  assert.ok(r.dungThan.lyDo.some(l => /đang phục/.test(l.chu)));
  assert.ok(r.dungThan.lyDo.some(l => /được phi thần \(hào 2\) sinh/.test(l.chu)), 'phi thần Hợi Thủy sinh phục thần Dần Mộc');
  assert.ok(r.loi.some(l => /phục thần/.test(l.chu)));
  const r2 = luan(tinh('Hỏa Địa Tấn'), 'conCai');   // Tử Tôn Tý phục dưới hào sơ Mùi Thổ: phi khắc phục
  assert.equal(r2.dungThan.phucDuoiHao, 1); assert.ok(r2.dungThan.lyDo.some(l => /bị phi thần/.test(l.chu)));
}

// Dụng thần hiện hai nơi: ưu tiên trì Thế, rồi hào động
{
  let r = luan(tinh('Thuần Càn'), 'chaMe');             // Phụ Mẫu ở hào 3 và hào 6 (Thế)
  assert.deepEqual([r.dungThan.hao, r.dungThan.haoKhac], [6, [3]]);
  r = luan(dong('Thiên Phong Cấu', 5), 'anhEm');        // Huynh Đệ ở hào 3 (Dậu) và hào 5 (Thân, động); Thế ở hào sơ
  assert.deepEqual([r.dungThan.hao, r.dungThan.haoKhac, r.dungThan.dong], [5, [3], true]);
  assert.ok(r.loi.some(l => /lấy hào 5 vì đang động/.test(l.chu)));
}

// Kỵ thần động một mình thì xấu; Kỵ và Nguyên cùng động thì thành tham sinh quên khắc
{
  const t = T(2024, 9, 20);   // tháng Dậu (Kim vượng): Kỵ thần Thân có lực, Nguyên thần Tý được tháng sinh
  const a = luan(dong('Thuần Càn', 5), 'taiLoc', t), b = luan(dong('Thuần Càn', 4, 5), 'taiLoc', t), c = luan(tinh('Thuần Càn'), 'taiLoc', t);
  assert.ok(a.loi.some(l => l.loai === 'xau' && /Kỵ thần.*động, khắc Dụng thần/.test(l.chu)));
  assert.ok(coLy(a, 2, /bị hào 5 Huynh Đệ động khắc/));
  assert.ok(a.ketLuan.diem < c.ketLuan.diem, 'Kỵ thần động phải xấu hơn quẻ tĩnh');
  assert.ok(c.loi.some(l => /Kỵ thần.*tĩnh/.test(l.chu)));
  assert.ok(b.loi.every(l => !/tham sinh/.test(l.chu)), 'hào 4 là Quan Quỷ, không phải Nguyên thần');
  const d = luan(dong('Thuần Càn', 1, 5), 'taiLoc', t);
  assert.ok(d.loi.some(l => l.loai === 'tot' && /tham sinh quên khắc/.test(l.chu)));
  assert.ok(d.ketLuan.diem > a.ketLuan.diem);
}

// Tiến thần, thoái thần của Dụng / Nguyên / Kỵ thần
{
  const co = (r, loai, mau) => assert.ok(r.loi.some(l => l.loai === loai && mau.test(l.chu)), String(mau) + ' — ' + r.loi.map(l => l.chu).join(' | '));
  const THU = T(2024, 9, 20);   // tháng Dậu: Kim vượng → tiến được ngay, thoái thì chưa lùi ngay
  const XUAN = T(2024, 2, 12);  // tháng Dần ngày Bính Ngọ: Kim tù, bị ngày khắc → tiến phải chờ, thoái thì lùi liền
  // Thuần Chấn động hào 5: Canh Thân (Quan Quỷ) hóa Đinh Dậu → tiến thần
  const tien = v => luan(dong('Thuần Chấn', 5), v, THU);
  co(tien('dungQUAN'), 'tot', /Dụng thần Quan Quỷ \(hào 5\) hóa tiến thần \(Thân → Dậu\): việc càng về sau càng tiến triển\./);
  co(tien('dungPM'), 'tot', /Nguyên thần Quan Quỷ \(hào 5\) hóa tiến thần.*ngày càng mạnh\./);
  co(tien('dungHD'), 'xau', /Kỵ thần Quan Quỷ \(hào 5\) hóa tiến thần.*sức khắc Dụng thần ngày càng tăng\./);
  co(tien('dungTT'), 'xau', /Cừu thần Quan Quỷ \(hào 5\) hóa tiến thần/);
  co(luan(dong('Thuần Chấn', 5), 'dungQUAN', XUAN), 'thuong', /hóa tiến thần.*hào động đang hưu tù nên chưa tiến ngay/);
  // hào biến Dậu rơi vào tuần không (ngày Giáp Tuất 11/3/2024, không vong Thân Dậu) → tiến mà chưa tiến được
  const k = Q.anQue({ hao: dong('Thuần Chấn', 5), thoiGian: T(2024, 3, 11) });
  assert.deepEqual([k.canChi.ngay.ten, k.hao[4].bien.trangThai.tuanKhong], ['Giáp Tuất', true]);
  co(L.luan(k, 'dungQUAN'), 'thuong', /hóa tiến thần.*hào biến Dậu đang tuần không nên chưa tiến ngay/);
  // Thuần Đoài động hào 5: Đinh Dậu (Huynh Đệ) hóa Canh Thân → thoái thần
  const thoai = (v, t) => luan(dong('Thuần Đoài', 5), v, t);
  co(thoai('dungHD', XUAN), 'xau', /Dụng thần Huynh Đệ \(hào 5\) hóa thoái thần \(Dậu → Thân\): việc lùi dần, càng về sau càng giảm\./);
  co(thoai('dungTT', XUAN), 'xau', /Nguyên thần Huynh Đệ \(hào 5\) hóa thoái thần.*nguồn sinh cạn dần/);
  co(thoai('dungTAI', XUAN), 'tot', /Kỵ thần Huynh Đệ \(hào 5\) hóa thoái thần.*trở ngại rồi sẽ lui\./);
  co(thoai('dungHD', THU), 'thuong', /hóa thoái thần.*đang vượng tướng nên trước mắt chưa lùi ngay/);
  // Kỵ thần thoái thì nhận định phải khá hơn Kỵ thần tiến (cùng tháng, cùng cấu trúc)
  assert.ok(luan(dong('Thuần Chấn', 5), 'dungPM', THU).ketLuan.diem > luan(dong('Thuần Đoài', 5), 'dungTT', XUAN).ketLuan.diem);
  // quẻ không có tiến thoái thì không sinh câu nào
  assert.ok(luan(dong('Thuần Càn', 1), 'taiLoc').loi.every(l => !/tiến thần|thoái thần/.test(l.chu)));
}

// Sinh khắc giữa các hào; Thế và Ứng
{
  const co = (ds, loai, mau) => assert.ok(ds.some(l => (!loai || l.loai === loai) && mau.test(l.chu)), String(mau) + ' — ' + ds.map(l => l.chu).join(' | '));
  const THU = T(2024, 9, 20);   // tháng Dậu ngày Bính Tuất
  // quẻ tĩnh, không ám động: hào tĩnh không sinh khắc nhau
  let r = luan(tinh('Thuần Càn'), 'taiLoc', T(2024, 2, 12));
  co(r.sinhKhac, 'thuong', /các hào tĩnh không sinh khắc nhau/); assert.equal(r.sinhKhac.length, 1);
  // Thuần Càn động hào 5 (Huynh Đệ Thân, Kim vượng): khắc Dụng thần Dần, sinh Nguyên thần Tý, xung Dần
  r = luan(dong('Thuần Càn', 5), 'taiLoc', THU);
  co(r.sinhKhac, 'xau', /^Hào 5 Huynh Đệ Nhâm Thân \(Kim\) \[Kỵ thần\] động: sinh hào 1 Tử Tôn Tý \[Nguyên thần\]; khắc hào 2 Thê Tài Dần \[Dụng thần\]; xung hào 2 Thê Tài Dần \[Dụng thần\]\.$/);
  // hào động quá yếu: vẫn liệt kê nhưng ghi rõ sinh khắc không đáng kể
  r = luan(dong('Thuần Càn', 5), 'taiLoc', T(2024, 6, 11));
  co(r.sinhKhac, 'thuong', /^Hào 5 .*Nhưng hào này đang quá yếu nên sinh khắc không đáng kể\.$/);
  // liên tục tương sinh: hào 5 Thân (Kim) sinh hào 1 Tý (Thủy), Tý sinh Dụng thần Mộc
  r = luan(dong('Thuần Càn', 1, 5), 'taiLoc', THU);
  co(r.sinhKhac, 'tot', /Liên tục tương sinh: hào 5 Huynh Đệ sinh hào 1 Tử Tôn, hào 1 lại sinh Dụng thần\./);
  // ám động cũng là tác nhân: Thuần Càn tĩnh, tháng Ngọ ngày Thìn → hào 6 Tuất ám động, sinh Thân, khắc Tý
  r = luan(tinh('Thuần Càn'), 'taiLoc', T(2024, 6, 9));
  co(r.sinhKhac, null, /^Hào 6 Phụ Mẫu Nhâm Tuất \(Thổ\) \[Cừu thần, Thế\] ám động: sinh hào 5 Huynh Đệ Thân \[Kỵ thần\]; khắc hào 1 Tử Tôn Tý \[Nguyên thần\]/);

  // Thế – Ứng: Thuần Càn, Thế Tuất (hào 6) – Ứng Thìn (hào 3): tương xung
  r = luan(tinh('Thuần Càn'), 'taiLoc', T(2024, 2, 12));
  co(r.theUng, 'xau', /Thế Ứng tương xung \(Tuất – Thìn\)/);
  co(r.theUng, null, /^Hào Thế \(mình\) là Phụ Mẫu Nhâm Tuất \(Thổ\) ở hào 6, tĩnh, lực /); co(r.theUng, null, /^Hào Ứng .* ở hào 3, tĩnh, lực /);
  co(r.theUng, 'thuong', /Dụng thần khắc Thế.*Dụng thần đang tĩnh nên đây mới là thế, chưa thành việc\./);
  // Địa Thiên Thái: Thế Thìn (hào 3) – Ứng Dậu (hào 6): tương hợp
  co(luan(tinh('Địa Thiên Thái'), 'taiLoc').theUng, 'tot', /Thế Ứng tương hợp \(Thìn – Dậu\)/);
  // Thiên Phong Cấu: Thế Sửu Thổ (hào sơ) – Ứng Ngọ Hỏa (hào 4): Ứng sinh Thế; Ứng tĩnh thì mới là thế, Ứng động thì là thật
  co(luan(tinh('Thiên Phong Cấu'), 'taiLoc', THU).theUng, 'tot', /Ứng sinh Thế \(Hỏa sinh Thổ\).*Ứng đang tĩnh nên đây mới là thế của hai bên/);
  r = luan(dong('Thiên Phong Cấu', 4), 'taiLoc', T(2024, 6, 11));   // tháng Ngọ: Ứng Ngọ lâm nguyệt, động
  co(r.theUng, 'tot', /Ứng sinh Thế.*Ứng đang động nên việc này là thật\./); co(r.theUng, 'thuong', /^Ứng động hóa /);
  // Sơn Hỏa Bí: Thế Mão Mộc (hào sơ) – Ứng Tuất Thổ (hào 4): vừa hợp (Mão – Tuất) vừa khắc, lấy hợp
  co(luan(tinh('Sơn Hỏa Bí'), 'taiLoc').theUng, 'tot', /Thế Ứng tương hợp \(Mão – Tuất\)/);
  // Thế động: Thuần Càn động hào 6, Nhâm Tuất hóa Đinh Mùi
  r = luan(dong('Thuần Càn', 6), 'taiLoc');
  co(r.theUng, null, /^Hào Thế .* đang động, lực /); co(r.theUng, null, /^Thế động hóa Phụ Mẫu Đinh Mùi/);
  // gián hào động: Thuần Càn (Thế 6, Ứng 3) động hào 4 Ngọ Hỏa → sinh Thế Thổ
  co(luan(dong('Thuần Càn', 4), 'taiLoc', T(2024, 6, 11)).theUng, 'tot', /Gián hào 4 Quan Quỷ \(giữa Thế và Ứng\) động: có người hoặc việc chen vào giữa hai bên, sinh Thế: giúp cho mình\./);
  // Ứng tuần không: ngày Giáp Dần 20/2/2024 (không vong Tý Sửu), Thủy Hỏa Ký Tế có Ứng là Tý
  r = luan(tinh('Thủy Hỏa Ký Tế'), 'taiLoc', T(2024, 2, 20));
  assert.equal(Q.anQue({ hao: tinh('Thủy Hỏa Ký Tế'), thoiGian: T(2024, 2, 20) }).canChi.ngay.ten, 'Giáp Dần');
  co(r.theUng, 'xau', /^Ứng lâm tuần không/);
}

// Hào động quá yếu không sinh khắc được hào khác
{
  const r = luan(dong('Thuần Càn', 5), 'taiLoc', T(2024, 6, 11));   // tháng Ngọ ngày Bính Ngọ: Thân bị cả tháng lẫn ngày khắc, dù động cũng không khắc nổi Dần
  assert.equal(Q.anQue({ hao: tinh('Thuần Càn'), thoiGian: T(2024, 6, 11) }).canChi.ngay.ten, 'Bính Ngọ');
  assert.ok(!coLy(r, 2, /bị hào 5/)); assert.ok(r.loi.some(l => /Kỵ thần.*có động nhưng lực/.test(l.chu)));
}

// Mọi quẻ × mọi loại việc × vài thời điểm, tĩnh và động: luận được, đủ trường, lời luận không rỗng
{
  const KL = ['Thuận lợi', 'Tương đối thuận', 'Còn giằng co, chưa rõ', 'Khó', 'Bất lợi'];
  let n = 0;
  for (const t of [GIAP_THIN, T(2024, 6, 9), T(2026, 12, 15, 21, 30), T(1999, 11, 3, 23, 30)])
    for (const q of D.QUE) for (const k of [0, 1, 2, 3]) {
      const hao = q.hao.map((b, i) => (k && (i + q.thuTu) % (k + 1) === 0 ? (b ? 9 : 6) : b ? 7 : 8)), que = Q.anQue({ hao, thoiGian: t });
      for (const v of L.LOAI_VIEC) {
        const r = L.luan(que, v.ma); n++;
        assert.ok(KL.includes(r.ketLuan.ten)); assert.equal(r.lucHao.length, 6); assert.ok(r.loi.length >= 3 && r.ungKy.length >= 1 && r.sinhKhac.length >= 1 && r.theUng.length >= 3);
        assert.ok(r.loi.every(l => l.chu && !/undefined|null|NaN/.test(l.chu)), q.ten + ' ' + v.ma + ': ' + r.loi.map(l => l.chu).join(' | '));
        assert.ok(r.ungKy.every(x => !/undefined|null|NaN/.test(x)));
        for (const l of [...r.sinhKhac, ...r.theUng]) assert.ok(l.chu && !/undefined|null|NaN/.test(l.chu), q.ten + ' ' + v.ma + ': ' + l.chu);
        assert.ok(Number.isInteger(r.ketLuan.diem) && Number.isInteger(r.dungThan.diem));
        assert.ok(r.dungThan.hao || r.dungThan.phucDuoiHao);
        assert.ok(r.ungKyChi.length >= 1 && r.ungKyChi.every(c => Number.isInteger(c) && c >= 0 && c < 12 && r.ungKy.join(' ').includes(D.CHI[c])), 'chi ứng kỳ phải có trong lời gợi ý');
      }
    }
  assert.equal(n, 4 * 64 * 4 * L.LOAI_VIEC.length);
  assert.equal(new Set(L.LOAI_VIEC.map(v => v.ma)).size, L.LOAI_VIEC.length);
}

console.log('interpret.test: OK');
