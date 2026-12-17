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
  assert.ok(coLy(r, 2, /lâm nguyệt kiến/) && coLy(r, 2, /tuần không nhưng đang vượng tướng: không coi là không/));
  assert.ok(coLy(r, 1, /hồi đầu khắc/) && coLy(r, 1, /nhập mộ tại nhật/));
  assert.ok(coLy(r, 5, /nguyệt phá/)); assert.ok(coLy(r, 6, /nhật phá/)); assert.ok(coLy(r, 3, /lâm nhật thần/));
  assert.ok(r.lucHao[1].diem > r.lucHao[4].diem, 'Dần lâm nguyệt phải mạnh hơn Thân nguyệt phá');
  assert.ok(['mạnh', 'khá'].includes(r.dungThan.muc)); assert.equal(r.lucHao[4].diem, 1, 'Thân: nguyệt phá nhưng được ngày Thìn sinh trợ −1, nhật sinh +2');
  assert.ok(coLy(r, 5, /nguyệt phá nhưng được nhật thần hay hào động sinh trợ/));
  assert.equal(r.kyThan.coLuc, false, 'Kỵ thần tĩnh lâm nguyệt phá không hại được Dụng thần');
  assert.ok(r.loi.some(l => l.loai === 'tot' && /Kỵ thần.*không hại được Dụng thần \(tĩnh lại lâm tuần không, nguyệt phá\)/.test(l.chu)));
  assert.equal(r.nguyenThan.coLuc, false);
  assert.ok(r.loi.some(l => /Nguyên thần.*không có lực \(.*suy mà nhập mộ.*\): không sinh nổi Dụng thần/.test(l.chu)));
  assert.ok(r.loi.some(l => l.loai === 'xau' && /Quẻ phản ngâm ở nội quái/.test(l.chu)));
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
  // tháng Dần có nguyệt kiến Dần chính là Thê Tài: sách cho lấy luôn nguyệt kiến làm Dụng thần
  assert.ok(r.loi.some(l => l.loai === 'tot' && /nguyệt kiến Dần chính là Thê Tài: lấy luôn làm Dụng thần/.test(l.chu)));
  assert.ok(r.dungThan.phucThan.dungDuoc.includes('được phi thần sinh') && r.dungThan.phucThan.coDung);
  // Hỏa Địa Tấn hỏi con cái: Tử Tôn Tý phục dưới hào sơ Mùi Thổ (phi khắc phục)
  let r2 = luan(tinh('Hỏa Địa Tấn'), 'conCai');   // tháng Dần: phi thần Mùi bị tháng khắc, yếu → không tính là bị phi thần vượng tướng khắc
  assert.equal(r2.dungThan.phucDuoiHao, 1);
  assert.ok(r2.dungThan.phucThan.dungDuoc.includes('phi thần không, phá, hưu tù hoặc mộ tuyệt') && !r2.dungThan.phucThan.voDung.includes('bị phi thần vượng tướng khắc'));
  r2 = luan(tinh('Hỏa Địa Tấn'), 'conCai', T(2024, 6, 11));   // tháng Ngọ ngày Ngọ: phi thần Mùi được tháng sinh (tướng), khắc phục thần Tý; Tý lại nguyệt phá, nhật phá
  assert.ok(r2.dungThan.lyDo.some(l => /bị phi thần \(hào 1\) vượng tướng khắc/.test(l.chu)));
  assert.ok(r2.dungThan.phucThan.voDung.includes('bị phi thần vượng tướng khắc') && r2.dungThan.phucThan.voDung.includes('bị nhật nguyệt xung khắc') && !r2.dungThan.phucThan.coDung);
  assert.ok(r2.loi.some(l => l.loai === 'xau' && /Phục thần khó dùng/.test(l.chu)));
}

// Dụng thần hiện hai nơi (ch. 32): hào tuần không / nguyệt phá trước (nghiệm của Dã Hạc), rồi hào động, rồi hào vượng hơn
{
  let r = luan(tinh('Thuần Càn'), 'chaMe');             // Phụ Mẫu ở hào 3 (Thìn, lâm nhật) và hào 6 (Tuất, nhật phá), đều tĩnh → lấy hào vượng hơn
  assert.deepEqual([r.dungThan.hao, r.dungThan.haoKhac], [3, [6]]);
  assert.ok(r.loi.some(l => /lấy hào 3 vì vượng hơn/.test(l.chu)));
  r = luan(tinh('Thuần Càn'), 'chaMe', T(2024, 1, 31));  // ngày Giáp Ngọ, tuần không Thìn Tỵ → lấy hào 3 Thìn đang tuần không
  assert.deepEqual(Q.anQue({ hao: tinh('Thuần Càn'), thoiGian: T(2024, 1, 31) }).canChi.tuanKhong.chi.map(c => D.CHI[c]), ['Thìn', 'Tỵ']);
  assert.equal(r.dungThan.hao, 3); assert.ok(r.loi.some(l => /lấy hào 3 vì đang tuần không \(theo nghiệm của Dã Hạc/.test(l.chu)));
  r = luan(tinh('Thuần Càn'), 'chaMe', T(2024, 10, 20));  // tháng Tuất: Thìn nguyệt phá → lấy hào 3
  assert.equal(r.dungThan.hao, 3); assert.ok(r.loi.some(l => /lấy hào 3 vì đang nguyệt phá/.test(l.chu)));
  r = luan(dong('Thiên Phong Cấu', 5), 'anhEm', T(2024, 9, 20));   // Huynh Đệ ở hào 3 (Dậu) và hào 5 (Thân, động); không hào nào không, phá → lấy hào động
  assert.deepEqual([r.dungThan.hao, r.dungThan.haoKhac, r.dungThan.dong], [5, [3], true]);
  assert.ok(r.loi.some(l => /lấy hào 5 vì đang động/.test(l.chu)));
  r = luan(dong('Thiên Phong Cấu', 5), 'anhEm');                   // tháng Dần: hào 5 Thân nguyệt phá → lấy vì phá
  assert.equal(r.dungThan.hao, 5); assert.ok(r.loi.some(l => /lấy hào 5 vì đang nguyệt phá/.test(l.chu)));
}

// Nguyên thần, Kỵ thần có lực hay không (ch. 10): tĩnh mà vượng vẫn sinh khắc được; động mà bị khắc thì không; Kỵ và Nguyên cùng động thì tham sinh quên khắc
{
  const t = T(2024, 9, 20);   // tháng Dậu ngày Đinh Hợi: Kỵ thần Thân (Kim) vượng, Nguyên thần Tý (Thủy) được tháng sinh
  assert.equal(Q.anQue({ hao: tinh('Thuần Càn'), thoiGian: t }).canChi.ngay.ten, 'Đinh Hợi');
  const a = luan(dong('Thuần Càn', 5), 'taiLoc', t), c = luan(tinh('Thuần Càn'), 'taiLoc', t), d = luan(dong('Thuần Càn', 1, 5), 'taiLoc', t);
  // quẻ tĩnh: cả hai đều tĩnh mà có lực
  assert.deepEqual([c.nguyenThan.coLuc, c.kyThan.coLuc], [true, true]);
  assert.ok(c.loi.some(l => l.loai === 'tot' && /Nguyên thần.*tĩnh nhưng có lực \(vượng tướng.*\): vẫn sinh được Dụng thần/.test(l.chu)));
  assert.ok(c.loi.some(l => l.loai === 'xau' && /Kỵ thần.*tĩnh nhưng có lực \(vượng tướng.*\): vẫn khắc được Dụng thần/.test(l.chu)));
  // Kỵ thần động một mình: có lực, là cản trở chính
  assert.ok(a.loi.some(l => l.loai === 'xau' && /Kỵ thần.*động và có lực, khắc Dụng thần.*động hóa hồi đầu sinh/.test(l.chu)));
  assert.ok(coLy(a, 2, /bị hào 5 Huynh Đệ động khắc/));
  assert.ok(a.ketLuan.diem < c.ketLuan.diem, 'Kỵ thần động phải xấu hơn Kỵ thần tĩnh');
  assert.deepEqual(a.kyThan.xet.map(x => [x.hao, x.dong, x.coLuc]), [[5, true, true]]);
  // Kỵ và Nguyên cùng động
  assert.ok(d.loi.some(l => l.loai === 'tot' && /tham sinh quên khắc/.test(l.chu)));
  assert.ok(d.loi.some(l => /Nguyên thần.*động và có lực.*cùng động với Kỵ thần/.test(l.chu)));
  assert.equal(d.kyThan.coLuc, false); assert.ok(d.kyThan.xet[0].voLuc.includes('cùng động với Nguyên thần'));
  assert.ok(d.ketLuan.diem > a.ketLuan.diem && d.ketLuan.diem > c.ketLuan.diem);
  assert.ok(luan(dong('Thuần Càn', 4, 5), 'taiLoc', t).loi.every(l => !/tham sinh/.test(l.chu)), 'hào 4 là Quan Quỷ, không phải Nguyên thần');
  // tháng Ngọ ngày Bính Ngọ: Thân bị cả tháng lẫn ngày khắc → động cũng không hại được; Tý hưu tù, nguyệt phá → không sinh nổi
  const y = luan(dong('Thuần Càn', 5), 'taiLoc', T(2024, 6, 11));
  assert.equal(Q.anQue({ hao: tinh('Thuần Càn'), thoiGian: T(2024, 6, 11) }).canChi.ngay.ten, 'Bính Ngọ');
  assert.deepEqual([y.nguyenThan.coLuc, y.kyThan.coLuc], [false, false]);
  assert.ok(y.loi.some(l => l.loai === 'tot' && /Kỵ thần.*không hại được Dụng thần \(động mà bị nhật nguyệt hay hào động khắc\)/.test(l.chu)));
  assert.ok(y.loi.some(l => /Nguyên thần.*không có lực \(hưu tù lại không động; hưu tù lại gặp tuần không, nguyệt phá\)/.test(l.chu)));
  assert.ok(!coLy(y, 2, /bị hào 5/), 'hào động quá yếu không khắc nổi hào khác');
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
  const THU = T(2024, 9, 20);   // tháng Dậu ngày Đinh Hợi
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

// Các quy tắc đối chiếu từ Tăng San Bốc Dịch: hợp khởi / hợp bán, tuần không, nguyệt phá, tam mộ, phản ngâm, phục ngâm, ứng kỳ
{
  const ngay = t => Q.anQue({ hao: tinh('Thuần Càn'), thoiGian: t }).canChi;
  const THU = T(2024, 9, 20);   // tháng Dậu ngày Đinh Hợi
  // hợp (ch. 19): hào tĩnh Dần được ngày Hợi hợp là hợp khởi; Dần động mà gặp hợp là hợp bán, tạm không tác động được
  let r = luan(tinh('Thuần Càn'), 'taiLoc', THU);
  assert.ok(coLy(r, 2, /tĩnh mà được nhật thần hợp \(hợp khởi\)/));
  r = luan(dong('Thuần Càn', 2), 'dungPM', THU);
  assert.ok(coLy(r, 2, /động mà bị nhật thần hợp giữ \(hợp bán\)/) && r.lucHao[1].hopBan);
  assert.ok(!coLy(r, 3, /bị hào 2/), 'hào bị hợp bán không khắc được hào khác');
  assert.ok(r.sinhKhac.some(l => /^Hào 2 .*đang bị nhật nguyệt hợp giữ \(hợp bán\)/.test(l.chu)));

  // tuần không (ch. 26)
  assert.deepEqual([ngay(T(2024, 3, 3)).ngay.ten, ngay(T(2024, 3, 3)).thang.ten], ['Bính Dần', 'Bính Dần']);   // tuần Giáp Tý, không vong Tuất Hợi
  r = luan(tinh('Thuần Càn'), 'taiLoc', T(2024, 3, 3));
  assert.ok(coLy(r, 6, /tuần không lại bị tháng khắc \(chân không\)/), 'Tuất Thổ tháng Dần ngày Dần: xuân Thổ là chân không');
  r = luan(tinh('Thuần Càn'), 'taiLoc', T(2024, 3, 1));   // ngày Giáp Tý: hào 4 Ngọ ám động sinh Tuất → không coi là không
  assert.ok(coLy(r, 6, /tuần không nhưng được nhật thần hay hào động sinh phù/) && coLy(r, 6, /được hào 4 Quan Quỷ ám động sinh/));
  assert.equal(ngay(T(2024, 6, 17)).ngay.ten, 'Nhâm Tý');                                                     // tuần Giáp Thìn, không vong Dần Mão; tháng Ngọ
  r = luan(tinh('Thuần Càn'), 'taiLoc', T(2024, 6, 17));
  assert.ok(coLy(r, 2, /tuần không nhưng được nhật thần hay hào động sinh phù: không coi là không/), 'Dần hưu ở tháng Ngọ nhưng được ngày Tý sinh');
  r = luan(dong('Thuần Càn', 2), 'taiLoc');   // Dần tuần không mà động
  assert.ok(coLy(r, 2, /tuần không nhưng đang động: không coi là không/));

  // nguyệt phá (ch. 27): tĩnh mà không ai sinh trợ là phá hẳn; động thì vẫn tác động được
  r = luan(tinh('Thuần Càn'), 'taiLoc', T(2024, 6, 11));
  assert.ok(coLy(r, 1, /nguyệt phá, tĩnh mà không ai sinh trợ: phá hẳn/));
  r = luan(dong('Thuần Càn', 5), 'taiLoc');
  assert.ok(coLy(r, 5, /nguyệt phá nhưng đang động: vẫn tác động được/));

  // tam mộ (ch. 30): nhập mộ ở hào động; hóa mộ khi đang có khí thì không đáng lo
  r = luan(dong('Thuần Càn', 3), 'taiLoc');
  assert.ok(coLy(r, 1, /^nhập mộ ở hào 3 đang động$/) && coLy(r, 1, /hưu tù lại nhập mộ tại nhật/));
  r = luan(dong('Thuần Ly', 6), 'dungHD');    // Tỵ Hỏa (tháng Dần sinh) hóa Tuất
  assert.ok(coLy(r, 6, /hóa mộ \(Tuất\) nhưng đang có khí, không đáng lo/));
  assert.ok(r.ungKy.some(x => /Dụng thần hóa mộ: ứng lúc mộ bị xung mở, tức ngày hoặc tháng Thìn\./.test(x)));
  r = luan(dong('Thuần Khôn', 6), 'dungTT', T(2024, 2, 12));  // Dậu Kim (tháng Dần: tù, ngày Ngọ khắc) hóa Dần: hóa tuyệt
  assert.ok(coLy(r, 6, /hóa tuyệt \(Dần\)/) && r.ungKy.some(x => /Dụng thần hóa tuyệt: chờ lúc được sinh vượng/.test(x)));

  // phản ngâm, phục ngâm (ch. 25)
  r = luan(dong('Thuần Càn', 2, 3), 'taiLoc');
  assert.ok(r.loi.some(l => /Quẻ phục ngâm ở nội quái: động mà như không động/.test(l.chu)) && r.loi.some(l => /Dụng thần phục ngâm/.test(l.chu)));
  r = luan(dong('Thuần Khôn', 2, 3), 'dungPM');   // Phụ Mẫu Tỵ hóa Hợi
  assert.ok(r.loi.some(l => l.loai === 'xau' && /Dụng thần động hóa Hợi hồi đầu xung \(hào phản ngâm\)/.test(l.chu)));
  assert.ok(coLy(r, 2, /hóa Hợi hồi đầu xung \(hào phản ngâm\)/));
  r = luan(dong('Thuần Khảm', 1, 2, 3, 4, 5, 6), 'banThan');
  assert.ok(r.loi.some(l => /Quẻ phản ngâm ở nội và ngoại quái/.test(l.chu)));

  // ứng kỳ (chương Ứng kỳ tổng chú)
  const uk = (rr, mau) => assert.ok(rr.ungKy.some(x => mau.test(x)), String(mau) + ' — ' + rr.ungKy.join(' | '));
  uk(luan(dong('Thuần Chấn', 5), 'dungQUAN', THU), /hóa tiến thần: ứng vào ngày hoặc tháng Thân \(trị\) hay Tỵ \(hợp\)\./);
  uk(luan(dong('Thuần Đoài', 5), 'dungHD', THU), /hóa thoái thần: kỵ gặp trị, gặp xung — việc lùi rõ vào ngày hoặc tháng Thân hay Dần\./);
  assert.equal(ngay(T(2024, 2, 20)).ngay.ten, 'Giáp Dần');
  uk(luan(tinh('Thuần Càn'), 'taiLoc', T(2024, 2, 20)), /Dụng thần quá vượng: ứng lúc gặp mộ \(Mùi\) hay gặp xung \(Thân\)\./);
  assert.equal(ngay(T(2024, 9, 17)).ngay.ten, 'Giáp Thân');
  uk(luan(tinh('Thuần Càn'), 'taiLoc', T(2024, 9, 17)), /Dụng thần suy yếu: chờ lúc được sinh vượng, tức ngày hoặc tháng Tý hay Dần hay Mão hay Hợi\./);
  uk(luan(tinh('Thuần Càn'), 'taiLoc', THU), /Đại thể tốt nhưng Dụng thần đang bị Kỵ thần Thân khắc: chờ lúc Kỵ thần bị chế, tức ngày hoặc tháng Dần\./);
  uk(luan(dong('Thuần Càn', 5), 'taiLoc', THU), /Đại thể xấu, Dụng thần lại bị Kỵ thần khắc: đề phòng lúc Kỵ thần được sinh vượng, tức ngày hoặc tháng Thân hay Dậu\./);
  uk(luan(tinh('Thuần Càn'), 'taiLoc'), /Việc gần thì ứng theo ngày, giờ; việc xa thì ứng theo tháng, năm\./);
}

// Ngày, tháng nên dè chừng
{
  const co = (r, mau) => assert.ok(r.ngayTranh.some(x => mau.test(x)), String(mau) + ' — ' + r.ngayTranh.join(' | '));
  const THU = T(2024, 9, 20);
  let r = luan(tinh('Thuần Càn'), 'taiLoc', THU);   // Dụng thần Dần Mộc, Kỵ thần Kim đang có lực
  co(r, /^Ngày, tháng Thân, Dậu \(Kim, hành của Kỵ thần\) khắc Dụng thần Mộc: Kỵ thần trong quẻ đang có lực/);
  co(r, /Dụng thần đang có lực nên các ngày trên chỉ gây chậm trễ/);
  assert.deepEqual(r.ngayTranhChi.map(c => D.CHI[c]), ['Thân', 'Dậu']);
  r = luan(tinh('Thuần Càn'), 'taiLoc', T(2024, 9, 17));   // tháng Dậu ngày Thân: Dần tĩnh, rất yếu
  co(r, /Dụng thần đang yếu: ngày, tháng Mùi \(mộ của Mộc\) và Thân \(tuyệt\)/);
  co(r, /Dụng thần tĩnh mà yếu: ngày Thân xung nó thì dễ vỡ/);
  r = luan(dong('Thuần Đoài', 5), 'dungHD', T(2024, 2, 12));   // Dậu hóa Thân: thoái thần
  co(r, /Dụng thần hóa thoái thần: kỵ ngày, tháng Thân, Dần\./);
  r = luan(tinh('Thuần Càn'), 'taiLoc');   // tháng Dần: Kỵ thần Thân nguyệt phá, không có lực
  co(r, /Kỵ thần trong quẻ không có lực nên chỉ cần dè chừng/);
}

// Bản mệnh người hỏi (tùy chọn): địa chi năm sinh so với quẻ, năm tháng ngày gieo, Dụng thần; không đổi nhận định
{
  const bm = (hao, nam, viec = 'taiLoc') => L.luan(Q.anQue({ hao, thoiGian: GIAP_THIN }), viec, { namSinh: nam }).banMenh;
  const co = (b, mau) => assert.ok(b.loi.some(l => mau.test(l.chu)), String(mau) + ' không có trong: ' + b.loi.map(l => l.chu).join(' | '));
  const khong = (b, mau) => assert.ok(!b.loi.some(l => mau.test(l.chu)), String(mau) + ' không được có');
  const can = tinh('Thuần Càn');   // Tý Dần Thìn Ngọ Thân Tuất; gieo năm Giáp Thìn, tháng Dần, ngày Thìn, tuần không Dần Mão
  assert.equal(luan(can, 'taiLoc').banMenh, null);
  assert.equal(L.luan(Q.anQue({ hao: can, thoiGian: GIAP_THIN }), 'taiLoc', { namSinh: 'abc' }).banMenh, null);
  assert.deepEqual([bm(can, 1984).ten, bm(can, 1990).ten, bm(can, 2000).ten, bm(can, 1900).ten], ['Giáp Tý', 'Canh Ngọ', 'Canh Thìn', 'Canh Tý']);
  let b = bm(can, 1988);   // Mậu Thìn
  assert.deepEqual([b.chi, b.hanh], [4, D.CHI_HANH[4]]);
  co(b, /Bản mệnh Thìn hiện ở hào 3/); co(b, /đúng năm tuổi/); co(b, /Nhật thần Thìn trùng bản mệnh/);
  b = bm(can, 1986);       // Bính Dần: lâm nguyệt, lại tuần không; Dụng thần Thê Tài chính là hào Dần
  co(b, /Bản mệnh Dần hiện ở hào 2/); co(b, /Nguyệt kiến Dần trùng bản mệnh/); co(b, /rơi vào tuần không/); co(b, /Dụng thần mang đúng chi của bản mệnh/);
  b = bm(can, 1992);       // Nhâm Thân: bị nguyệt kiến Dần xung
  co(b, /Nguyệt kiến Dần xung bản mệnh Thân/); co(b, /Dụng thần Dần xung bản mệnh Thân/); khong(b, /năm tuổi|Thái Tuế/);
  b = bm(can, 1994);       // Giáp Tuất: Thái Tuế và nhật thần Thìn cùng xung
  co(b, /Thái Tuế Thìn xung bản mệnh Tuất/); co(b, /Nhật thần Thìn xung bản mệnh Tuất/); co(b, /trì Thế/);
  b = bm(can, 1985);       // Ất Sửu: quẻ Thuần Càn không có hào Sửu
  co(b, /Bản mệnh Sửu không hiện ở quẻ chủ/);
  b = bm(dong('Thuần Càn', 4), 1984);   // hào 4 Ngọ động xung bản mệnh Tý
  co(b, /^Hào 4 Quan Quỷ Ngọ động xung bản mệnh Tý/);
  co(bm(can, 1994, 'benh'), /Xem bệnh, xem thọ thì cổ pháp coi trọng bản mệnh/); khong(bm(can, 1994), /Xem bệnh/);
  // không đổi nhận định, lực hào, ứng kỳ
  const a = luan(dong('Thuần Càn', 4), 'taiLoc'), c = L.luan(Q.anQue({ hao: dong('Thuần Càn', 4), thoiGian: GIAP_THIN }), 'taiLoc', { namSinh: 1984 });
  assert.deepEqual({ ...c, banMenh: null }, a);
}

// Thọ nguyên: Dụng thần là hào Thế, có mục đọc riêng, không đoán số tuổi
{
  const co = (r, mau) => assert.ok(r.thoNguyen.loi.some(l => mau.test(l.chu)), String(mau) + ' không có trong: ' + r.thoNguyen.loi.map(l => l.chu).join(' | '));
  const MUC = ['Gốc thọ vững', 'Gốc thọ khá', 'Gốc thọ trung bình, cần giữ gìn', 'Gốc thọ yếu, cần chăm sóc sức khỏe kỹ'];
  assert.equal(luan(tinh('Thuần Càn'), 'banThan').thoNguyen, null);
  let r = luan(tinh('Thuần Càn'), 'thoNguyen');
  assert.deepEqual([r.dungThan.kieu, r.dungThan.hao], ['the', 6]); assert.ok(MUC.includes(r.thoNguyen.ten));
  assert.equal(r.ketLuan.diem, luan(tinh('Thuần Càn'), 'banThan').ketLuan.diem);   // cùng Dụng thần nên cùng điểm với việc bản thân
  co(r, /Hào Thế Nhâm Tuất \(Thổ\) là thân mình/); co(r, /Xem thọ là việc dài nên ứng theo năm: những năm /);
  r = luan(tinh('Thiên Phong Cấu'), 'thoNguyen');     // Thế hào 1 Sửu: Phụ Mẫu
  assert.equal(r.dungThan.hao, 1);
  r = luan(tinh('Thiên Sơn Độn'), 'thoNguyen');       // Thế hào 2 Ngọ: Quan Quỷ trì Thế
  co(r, /Quan Quỷ trì Thế/);
  r = luan(tinh('Thuần Đoài'), 'thoNguyen');          // Thế hào 6 Mùi... kiểm tra không lỗi
  assert.ok(r.thoNguyen.loi.length >= 3);
  let soTT = 0, soMuc = new Set();
  for (const q of D.QUE) for (const k of [0, 1, 2]) {
    const hao = q.hao.map((b, i) => (k && (i + q.thuTu) % (k + 1) === 0 ? (b ? 9 : 6) : b ? 7 : 8)), x = luan(hao, 'thoNguyen', T(2026, 12, 17));
    assert.ok(MUC.includes(x.thoNguyen.ten)); soMuc.add(x.thoNguyen.ten);
    assert.ok(x.thoNguyen.loi.every(l => l.chu && !/undefined|null|NaN|\d+ tuổi|năm mất|chết/.test(l.chu)), q.ten + ': ' + x.thoNguyen.loi.map(l => l.chu).join(' | '));
    if (x.thoNguyen.loi.some(l => /Tử Tôn trì Thế/.test(l.chu))) soTT++;
  }
  assert.ok(soTT > 0 && soMuc.size >= 3);
}

// Lục thú (tượng phụ): tả tính chất việc theo thú lâm Dụng thần, Thế, Kỵ thần, hào động; không đổi nhận định
{
  const co = (r, mau) => assert.ok(r.lucThu.some(l => mau.test(l.chu)), String(mau) + ' không có trong: ' + r.lucThu.map(l => l.chu).join(' | '));
  // ngày Giáp Thìn: Thanh Long khởi hào sơ → hào 1..6 = Thanh Long, Chu Tước, Câu Trần, Đằng Xà, Bạch Hổ, Huyền Vũ
  let r = luan(tinh('Thuần Càn'), 'taiLoc');   // Thê Tài Dần hào 2: Chu Tước; Thế hào 6: Huyền Vũ
  co(r, /^Chu Tước lâm Dụng thần \(hào 2\)/); co(r, /^Huyền Vũ lâm Thế \(hào 6\)/);
  r = luan(tinh('Thuần Càn'), 'banThan');
  co(r, /^Huyền Vũ lâm Dụng thần \(hào 6\)/); co(r, /Dụng thần cũng là hào Thế/);
  r = luan(dong('Thuần Càn', 4), 'taiLoc');    // hào 4 Quan Quỷ Ngọ động lâm Đằng Xà
  co(r, /Hào 4 Quan Quỷ động lâm Đằng Xà/); co(r, /Đằng Xà lâm Quan Quỷ \(hào 4, động\): kinh sợ/);
  assert.equal(r.ketLuan.diem, luan(dong('Thuần Càn', 4), 'taiLoc').ketLuan.diem);
  r = luan(tinh('Thuần Càn'), 'benh', T(2024, 2, 16));   // ngày Canh Tuất: Bạch Hổ khởi hào sơ → hào 4 (Quan Quỷ Ngọ) lâm Chu Tước... xem bệnh xét cả Quan Quỷ tĩnh
  const quy = Q.anQue({ hao: tinh('Thuần Càn'), thoiGian: T(2024, 2, 16) }).hao[3];
  co(r, new RegExp(quy.tenLucThu + ' lâm Quan Quỷ \\(hào 4, (tĩnh|ám động)\\)'));
  const thieu = Q.anQue({ hao: tinh('Thiên Phong Cấu'), thoiGian: GIAP_THIN }).lucThanThieu[0];   // quẻ Cấu thiếu một lục thân: Dụng thần phải lấy phục thần
  r = luan(tinh('Thiên Phong Cấu'), ['dungHD', 'dungTT', 'dungTAI', 'dungQUAN', 'dungPM'][thieu]);
  assert.equal(r.dungThan.hao, null); co(r, /Dụng thần đang phục nên không mang lục thú/);
  // cầu công danh: Quan Quỷ là Dụng thần thì không đọc theo nghĩa xấu của "thú lâm Quan Quỷ"
  r = L.luan(Q.anQue({ hao: [9, 7, 7, 9, 7, 8], thoiGian: T(2026, 12, 17, 10) }), 'congDanh');
  assert.ok(!r.lucThu.some(l => /lâm Quan Quỷ \(hào 2/.test(l.chu)));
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
        assert.ok(r.ngayTranh.length >= 1 && r.ngayTranh.every(x => !/undefined|null|NaN/.test(x)) && r.ngayTranhChi.every(c => r.ngayTranh.join(' ').includes(D.CHI[c])));
        for (const l of [...r.sinhKhac, ...r.theUng]) assert.ok(l.chu && !/undefined|null|NaN/.test(l.chu), q.ten + ' ' + v.ma + ': ' + l.chu);
        assert.ok(Number.isInteger(r.ketLuan.diem) && Number.isInteger(r.dungThan.diem));
        assert.ok(r.lucThu.length >= 2 && r.lucThu.every(l => l.chu && ['tot', 'xau', 'thuong'].includes(l.loai) && !/undefined|null|NaN/.test(l.chu)), q.ten + ' ' + v.ma + ': ' + r.lucThu.map(l => l.chu).join(' | '));
        const b = L.luan(que, v.ma, { namSinh: 1960 + n % 60 }).banMenh;
        assert.ok(b.loi.length >= 2 && b.loi.every(l => l.chu && ['tot', 'xau', 'thuong'].includes(l.loai) && !/undefined|null|NaN/.test(l.chu)), q.ten + ' ' + v.ma + ': ' + b.loi.map(l => l.chu).join(' | '));
        assert.ok(r.dungThan.hao || r.dungThan.phucDuoiHao);
        assert.ok(r.ungKyChi.length >= 1 && r.ungKyChi.every(c => Number.isInteger(c) && c >= 0 && c < 12 && r.ungKy.join(' ').includes(D.CHI[c])), 'chi ứng kỳ phải có trong lời gợi ý');
      }
    }
  assert.equal(n, 4 * 64 * 4 * L.LOAI_VIEC.length);
  assert.equal(new Set(L.LOAI_VIEC.map(v => v.ma)).size, L.LOAI_VIEC.length);
}

console.log('interpret.test: OK');
