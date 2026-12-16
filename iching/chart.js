// Gieo quẻ và an quẻ Lục Hào. Code thuần, không đụng DOM; cần data.js và calendar.js nạp trước. Test: test/chart.test.mjs.
// anQue() trả về một object dữ liệu thuần (JSON hóa được): giao diện chỉ việc hiển thị, lớp luận giải (giai đoạn 4) đọc lại chính object này.
(function (root) {
  const D = root.LHData, C = root.LHCalendar;

  // Các chỗ phái khác nhau gom về đây. Giá trị mặc định theo Tăng San Bốc Dịch.
  const MAC_DINH = {
    tz: 420,                        // phút lệch UTC của giờ gieo (Asia/Ho_Chi_Minh)
    doiNgay23: true,                // true: 23:00 sang ngày mới; false: 00:00 (xem calendar.js)
    thoTruongSinh: 'than',          // vòng trường sinh của hành Thổ: 'than' (theo Thủy) | 'dan' (theo Hỏa)
    amDongKhi: ['Vượng', 'Tướng'],  // hào tĩnh bị nhật xung: vượng suy theo tháng thuộc nhóm này thì là ám động, còn lại là nhật phá
  };

  // Gieo ba đồng xu bằng nguồn ngẫu nhiên an toàn: ngửa = 3, sấp = 2.
  // Tổng 6 = lão âm (động), 7 = thiếu dương, 8 = thiếu âm, 9 = lão dương (động).
  function gieoXu() {
    const b = new Uint8Array(3); root.crypto.getRandomValues(b);
    const xu = [...b].map(x => (x & 1 ? 3 : 2));
    return { xu, tong: xu[0] + xu[1] + xu[2] };
  }

  const nhan = (can, chi) => ({ can, chi, hanh: D.CHI_HANH[chi], ten: D.CAN[can] + ' ' + D.CHI[chi] });

  // Trạng thái của một chi (hào chính, hào biến hay phục thần) so với nguyệt kiến, nhật thần và tuần không.
  function trangThai(chi, cc, opt) {
    const h = D.CHI_HANH[chi], nguyet = cc.thang.chi, nhat = cc.ngay.chi, hn = D.CHI_HANH[nguyet];
    const ts = D.truongSinh(h, nhat, opt.thoTruongSinh);
    return {
      // vượng suy theo hành của tháng: đồng hành = vượng, tháng sinh hào = tướng, hào sinh tháng = hưu, hào khắc tháng = tù, tháng khắc hào = tử
      vuongSuy: { dong: 'Vượng', sinh: 'Tướng', duocSinh: 'Hưu', biKhac: 'Tù', khac: 'Tử' }[D.quanHe(hn, h)],
      lamNguyet: chi === nguyet,              // hào lâm nguyệt kiến
      nguyetPha: D.LUC_XUNG[chi] === nguyet,  // hào bị nguyệt kiến xung
      nguyetHop: D.LUC_HOP[chi] === nguyet,
      // nhật thần đối với hào: 'dong' (cùng hành), 'sinh' (nhật sinh hào), 'khac' (nhật khắc hào), 'duocSinh' (hào sinh nhật), 'biKhac' (hào khắc nhật)
      nhat: D.quanHe(D.CHI_HANH[nhat], h),
      lamNhat: chi === nhat,
      nhatXung: D.LUC_XUNG[chi] === nhat,
      nhatHop: D.LUC_HOP[chi] === nhat,
      truongSinh: ts, tenTruongSinh: D.TRUONG_SINH[ts],   // cung trường sinh của hành hào tại chi ngày (Trường Sinh, Đế Vượng, Mộ, Tuyệt…)
      tuanKhong: cc.tuanKhong.chi.includes(chi),
    };
  }

  const tomTatQue = q => ({
    khoa: q.khoa, ten: q.ten, cung: q.cung, tenCung: D.QUAI[q.cung].ten, hanhCung: D.QUAI[q.cung].hanh, loai: q.loai,
    noi: q.noi, ngoai: q.ngoai, the: q.the, ung: q.ung, lucXung: q.lucXung, lucHop: q.lucHop,
  });

  // Tam hợp cục có mặt trong quẻ. Mỗi chi của cục ghi rõ nó đến từ đâu: hào động, hào biến, hào tĩnh, nhật thần, nguyệt kiến.
  // Chỉ liệt kê khi đủ ba chi và có ít nhất một hào động. coHaoTinh = có chi chỉ nằm ở hào tĩnh (cục chưa thành ngay, phải chờ).
  // CẦN ĐỐI CHIẾU SÁCH: điều kiện "thành cục" mỗi sách nói một khác, nên ở đây chỉ liệt kê thành phần, việc kết luận để lớp luận giải.
  function timTamHop(hao, cc) {
    const kq = [];
    for (const cuc of D.TAM_HOP) {
      const thanhPhan = cuc.chi.map(chi => {
        const nguon = [];
        for (const x of hao) {
          if (x.chi === chi) nguon.push({ loai: x.dong ? 'dong' : 'tinh', hao: x.viTri });
          if (x.bien && x.bien.chi === chi) nguon.push({ loai: 'bien', hao: x.viTri });
        }
        if (cc.ngay.chi === chi) nguon.push({ loai: 'nhat' });
        if (cc.thang.chi === chi) nguon.push({ loai: 'nguyet' });
        return { chi, nguon };
      });
      if (thanhPhan.some(t => !t.nguon.length) || !thanhPhan.some(t => t.nguon.some(n => n.loai === 'dong'))) continue;
      kq.push({ hanh: cuc.hanh, ten: D.HANH[cuc.hanh] + ' cục', thanhPhan, coHaoTinh: thanhPhan.some(t => t.nguon.every(n => n.loai === 'tinh')) });
    }
    return kq;
  }

  // An quẻ.
  //   dauVao.hao      : 6 số 6/7/8/9, từ hào sơ lên hào thượng
  //   dauVao.thoiGian : {y, m, d, h, mi} giờ dân dụng lúc gieo (bỏ trống = bây giờ)
  //   dauVao.cauHoi, dauVao.tuyChon (xem MAC_DINH)
  function anQue(dauVao) {
    const opt = Object.assign({}, MAC_DINH, dauVao.tuyChon), gieo = dauVao.hao;
    if (!Array.isArray(gieo) || gieo.length !== 6 || gieo.some(v => ![6, 7, 8, 9].includes(v))) throw new Error('Cần đủ 6 hào, mỗi hào là 6, 7, 8 hoặc 9');
    const thoiGian = dauVao.thoiGian || C.bayGio(opt.tz), cc = C.canChi(thoiGian, opt);
    for (const k of ['nam', 'thang', 'ngay', 'gio']) cc[k].ten = D.tenCanChi(cc[k]);
    cc.tuanKhong.tuan.ten = D.tenCanChi(cc.tuanKhong.tuan);

    const chu = D.timQue(gieo.map(v => v % 2)), coDong = gieo.some(v => v === 6 || v === 9);
    const bien = coDong ? D.timQue(gieo.map(v => (v === 6 ? 1 : v === 9 ? 0 : v % 2))) : null;
    const hanhCung = D.QUAI[chu.cung].hanh, thuan = D.QUE[chu.cung * 8];   // lục thân của mọi hào (kể cả hào biến, phục thần) đều theo cung quẻ chủ
    const mot = (g, c) => { const x = nhan(g.can, g.chi); x.lucThan = D.lucThan(hanhCung, x.hanh); x.tenLucThan = D.LUC_THAN[x.lucThan]; x.trangThai = trangThai(g.chi, c, opt); return x; };

    // chi mộ và chi tuyệt của một hành theo vòng trường sinh (Thổ theo tùy chọn thoTruongSinh)
    const chiCung = (h, cung) => (12 - D.truongSinh(h, 0, opt.thoTruongSinh) + cung) % 12, chiMo = h => chiCung(h, 8), chiTuyet = h => chiCung(h, 9);
    const hao = gieo.map((v, i) => {
      const x = mot(chu.napGiap[i], cc), dong = v === 6 || v === 9, tt = x.trangThai;
      const lucThu = (D.LUC_THU_KHOI[cc.ngay.can] + i) % 6;
      Object.assign(x, {
        viTri: i + 1, giaTri: v, duong: v % 2 === 1, dong, lucThu, tenLucThu: D.LUC_THU[lucThu], the: chu.the === i + 1, ung: chu.ung === i + 1,
        // hào tĩnh bị nhật thần xung: vượng tướng thì thành ám động, hưu tù thì là nhật phá
        amDong: !dong && tt.nhatXung && opt.amDongKhi.includes(tt.vuongSuy),
        nhatPha: !dong && tt.nhatXung && !opt.amDongKhi.includes(tt.vuongSuy),
        bien: null, phucThan: null,
      });
      if (dong) {
        const b = mot(bien.napGiap[i], cc);
        Object.assign(b, {
          duong: !x.duong,
          hoaTien: D.HOA_TIEN[x.chi] === b.chi, hoaThoai: D.HOA_TIEN[b.chi] === x.chi,
          hoiDauSinh: D.sinh(b.hanh, x.hanh), hoiDauKhac: D.khac(b.hanh, x.hanh),
          hoaMo: b.chi === chiMo(x.hanh), hoaTuyet: b.chi === chiTuyet(x.hanh),   // biến vào mộ / tuyệt của chính hào động
          hoaHop: D.LUC_HOP[x.chi] === b.chi,
          phanNgam: D.LUC_XUNG[x.chi] === b.chi,   // hào phản ngâm: biến sang chi xung với mình
          phucNgam: b.chi === x.chi,               // hào phục ngâm: động mà chi không đổi
        });
        x.bien = b;
      }
      return x;
    });

    // Tam mộ (Tăng San Bốc Dịch ch. 30): nhập mộ tại nhật thần, nhập mộ ở hào động khác, động mà hóa mộ (hoaMo ở hào biến).
    for (const x of hao) x.nhapMo = { nhat: !x.trangThai.lamNhat && !x.trangThai.nhatXung && x.trangThai.tenTruongSinh === 'Mộ', dong: hao.filter(y => y !== x && y.dong && y.chi === chiMo(x.hanh)).map(y => y.viTri) };
    // Quẻ phản ngâm: nội hoặc ngoại quái biến sang quái đối xung (Càn–Tốn, Khảm–Ly, Chấn–Đoài, Khôn–Cấn).
    // Quẻ phục ngâm: quái biến mà ba chi nạp giáp giữ nguyên (Càn–Chấn). Ch. 25.
    const DOI = { 0: 4, 4: 0, 5: 2, 2: 5, 3: 1, 1: 3, 7: 6, 6: 7 };
    const ngam = (a, b, tu) => ({ phan: a !== b && DOI[a] === b, phuc: a !== b && [0, 1, 2].every(i => chu.napGiap[tu + i].chi === bien.napGiap[tu + i].chi) });
    const nN = bien ? ngam(chu.noi, bien.noi, 0) : {}, nG = bien ? ngam(chu.ngoai, bien.ngoai, 3) : {};

    // Phục thần: lục thân nào quẻ chủ không có thì mượn ở quẻ bát thuần của cung, nằm phục dưới hào cùng vị trí (phi thần).
    // Nếu quẻ thuần có hai hào cùng lục thân ấy thì ghi cả hai.
    const thieu = [0, 1, 2, 3, 4].filter(lt => !hao.some(x => x.lucThan === lt));
    thuan.napGiap.forEach((g, i) => { const p = mot(g, cc); if (thieu.includes(p.lucThan)) hao[i].phucThan = p; });

    return {
      phienBan: 1, cauHoi: dauVao.cauHoi || '', thoiGian, tuyChon: opt, haoGieo: gieo.slice(), canChi: cc,
      queChu: tomTatQue(chu),
      queBien: bien && Object.assign(tomTatQue(bien), { hao: bien.napGiap.map((g, i) => Object.assign(mot(g, cc), { viTri: i + 1, duong: !!bien.hao[i] })) }),
      hao, lucThanThieu: thieu, tamHop: timTamHop(hao, cc),
      phanNgam: { noi: !!nN.phan, ngoai: !!nG.phan }, phucNgam: { noi: !!nN.phuc, ngoai: !!nG.phuc },
      luanGiai: null,   // chỗ nối giai đoạn 4: lớp luận giải sẽ điền Dụng thần, Nguyên/Kỵ/Cừu thần và lời luận vào đây
    };
  }

  // ── Đọc một quẻ đã gieo sẵn ở nơi khác (người dùng dán vào) ──
  // Nhận ba dạng, trả về { hao: [6 số 6–9 từ hào sơ], thoiGian?, cauHoi?, tz? }; không hiểu thì ném Error có lời giải thích:
  //   1. Sáu số 6/7/8/9 từ hào sơ lên hào thượng: "7 9 8 8 6 7" hoặc "798867".
  //   2. Tên quẻ kèm hào động: "Sơn Trạch Tổn động hào 2, 5", "Thuần Càn" (quẻ tĩnh); hoặc quẻ chủ rồi quẻ biến: "Thuần Càn → Thiên Phong Cấu".
  //      Tên gõ đầy đủ hay chỉ tên riêng ("Tổn"), có dấu hay không dấu đều được; không dấu mà trùng nhau (Bĩ/Bí, Càn/Cấn…) thì báo lại.
  //   3. JSON do nút "Sao chép dữ liệu quẻ" của ứng dụng này tạo ra (giữ luôn câu hỏi và ngày giờ gieo), hoặc mảng 6 số.
  const boDau = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd');
  const chuanHoa = s => s.normalize('NFC').toLowerCase().replace(/\s/g, ' ');
  const laChu = c => !!c && /[\p{L}\p{N}]/u.test(c);
  const laHao = h => Array.isArray(h) && h.length === 6 && h.every(v => [6, 7, 8, 9].includes(v));

  // Tìm tên quẻ trong chuỗi đã chuẩn hóa: lấy tên dài nhất ở vị trí sớm nhất, không chồng lên nhau.
  function timTenQue(chu, khongDau) {
    const bien = x => (khongDau ? boDau(chuanHoa(x)) : chuanHoa(x)), thay = {};
    for (const q of D.QUE) {
      const rieng = q.thuTu ? q.ten.split(' ').slice(2).join(' ') : q.ten.slice(6);
      for (const dang of [q.ten, rieng].concat(q.thuTu ? [] : ['Bát thuần ' + rieng])) {
        const d = bien(dang);
        for (let i = chu.indexOf(d); i >= 0; i = chu.indexOf(d, i + 1)) {
          if (laChu(chu[i - 1]) || laChu(chu[i + d.length])) continue;
          const k = i + ':' + d.length; (thay[k] = thay[k] || { viTri: i, dai: d.length, que: [] }).que.push(q);
        }
      }
    }
    const chon = []; let het = 0;
    for (const m of Object.values(thay).sort((a, b) => a.viTri - b.viTri || b.dai - a.dai)) if (m.viTri >= het) { chon.push(m); het = m.viTri + m.dai; }
    return chon;
  }

  function docKetQua(vanBan) {
    const goc = String(vanBan || '').trim();
    if (!goc) throw new Error('Chưa có gì để đọc.');
    if (goc[0] === '{' || goc[0] === '[') {
      let o; try { o = JSON.parse(goc); } catch (e) { throw new Error('Dữ liệu JSON không hợp lệ.'); }
      const hao = Array.isArray(o) ? o : o.haoGieo || o.hao;
      if (!laHao(hao)) throw new Error('JSON cần có 6 hào (haoGieo), mỗi hào là 6, 7, 8 hoặc 9.');
      const kq = { hao: hao.slice() }, t = o.thoiGian;
      if (t && ['y', 'm', 'd', 'h', 'mi'].every(k => Number.isInteger(t[k])) && t.y >= 1900 && t.y <= 2100 && t.m >= 1 && t.m <= 12 && t.d >= 1 && t.d <= 31 && t.h >= 0 && t.h <= 23 && t.mi >= 0 && t.mi <= 59)
        kq.thoiGian = { y: t.y, m: t.m, d: t.d, h: t.h, mi: t.mi };
      if (typeof o.cauHoi === 'string' && o.cauHoi) kq.cauHoi = o.cauHoi.slice(0, 300);
      if (o.tuyChon && Number.isInteger(o.tuyChon.tz) && Math.abs(o.tuyChon.tz) <= 840) kq.tz = o.tuyChon.tz;
      return kq;
    }
    if (/^([6-9][\s,;.|/–-]*){6}$/.test(goc)) return { hao: goc.match(/[6-9]/g).map(Number) };

    const chu = chuanHoa(goc), tron = boDau(chu);
    let ten = timTenQue(chu, false);
    if (!ten.length) ten = timTenQue(tron, true);
    if (!ten.length) throw new Error('Không nhận ra. Hãy dán 6 số 6–9 từ hào sơ lên (ví dụ 7 9 8 8 6 7), hoặc tên quẻ kèm hào động (ví dụ: Sơn Trạch Tổn động 2, 5).');
    if (ten.length > 2) throw new Error('Thấy hơn hai tên quẻ. Chỉ ghi quẻ chủ, hoặc quẻ chủ rồi quẻ biến.');
    for (const m of ten) if (m.que.length > 1) throw new Error(`Tên quẻ chưa rõ, có thể là ${m.que.map(q => q.ten).join(' hoặc ')}. Hãy gõ có dấu hoặc gõ tên đầy đủ.`);
    const chuQ = ten[0].que[0];
    if (ten.length === 2) {
      const b = ten[1].que[0];
      return { hao: chuQ.hao.map((x, i) => (x === b.hao[i] ? (x ? 7 : 8) : x ? 9 : 6)) };
    }
    // một tên quẻ: các số 1–6 còn lại (và chữ "sơ", "thượng") là hào động
    const con = tron.slice(0, ten[0].viTri) + ' '.repeat(ten[0].dai) + tron.slice(ten[0].viTri + ten[0].dai);
    const so = con.match(/\d+/g) || [];
    if (so.some(x => +x < 1 || +x > 6)) throw new Error('Hào động phải là số từ 1 (hào sơ) đến 6 (hào thượng).');
    const dong = new Set(so.map(Number));
    if (/(^|[^a-z])so($|[^a-z])/.test(con)) dong.add(1);
    if (/(^|[^a-z])thuong($|[^a-z])/.test(con)) dong.add(6);
    return { hao: chuQ.hao.map((x, i) => (dong.has(i + 1) ? (x ? 9 : 6) : x ? 7 : 8)) };
  }

  root.LHChart = { MAC_DINH, gieoXu, anQue, docKetQua };
})(typeof window !== 'undefined' ? window : globalThis);
