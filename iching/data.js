// Dữ liệu nền Lục Hào (phái Bốc Phệ, theo Tăng San Bốc Dịch): can chi, ngũ hành, 8 quái, 64 quẻ, nạp giáp, bảng tra.
// Code thuần, không đụng DOM — chạy được cả trên trình duyệt lẫn Node (test/data.test.mjs).
// Quy ước chung: hào đánh số 1..6 từ dưới lên; trong mảng thì phần tử 0 là hào sơ.
(function (root) {
  // Ngũ hành xếp theo vòng tương sinh: Mộc → Hỏa → Thổ → Kim → Thủy → Mộc.
  // Nhờ vậy: a sinh b ⇔ b = a+1; a khắc b ⇔ b = a+2 (mod 5).
  const HANH = ['Mộc', 'Hỏa', 'Thổ', 'Kim', 'Thủy'];
  const CAN = ['Giáp', 'Ất', 'Bính', 'Đinh', 'Mậu', 'Kỷ', 'Canh', 'Tân', 'Nhâm', 'Quý'];
  const CHI = ['Tý', 'Sửu', 'Dần', 'Mão', 'Thìn', 'Tỵ', 'Ngọ', 'Mùi', 'Thân', 'Dậu', 'Tuất', 'Hợi'];
  const CAN_HANH = [0, 0, 1, 1, 2, 2, 3, 3, 4, 4];
  const CHI_HANH = [4, 2, 0, 0, 2, 1, 1, 2, 3, 3, 2, 4];

  const sinh = (a, b) => (a + 1) % 5 === b;
  const khac = (a, b) => (a + 2) % 5 === b;
  // Quan hệ của hành a đối với hành b.
  function quanHe(a, b) {
    if (a === b) return 'dong';
    if (sinh(a, b)) return 'sinh';
    if (khac(a, b)) return 'khac';
    return sinh(b, a) ? 'duocSinh' : 'biKhac';
  }

  // Lục hợp (nhị hợp): Tý–Sửu, Dần–Hợi, Mão–Tuất, Thìn–Dậu, Tỵ–Thân, Ngọ–Mùi. LUC_HOP[chi] = chi hợp với nó.
  const LUC_HOP = [1, 0, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2];
  // Lục xung: Tý–Ngọ, Sửu–Mùi, Dần–Thân, Mão–Dậu, Thìn–Tuất, Tỵ–Hợi.
  const LUC_XUNG = [6, 7, 8, 9, 10, 11, 0, 1, 2, 3, 4, 5];
  // Tam hợp cục, ba chi xếp theo thứ tự sinh – vượng – mộ.
  const TAM_HOP = [
    { chi: [8, 0, 4], hanh: 4 },   // Thân Tý Thìn → Thủy cục
    { chi: [11, 3, 7], hanh: 0 },  // Hợi Mão Mùi → Mộc cục
    { chi: [2, 6, 10], hanh: 1 },  // Dần Ngọ Tuất → Hỏa cục
    { chi: [5, 9, 1], hanh: 3 },   // Tỵ Dậu Sửu → Kim cục
  ];

  // Vòng trường sinh 12 cung. Chi khởi Trường Sinh của từng hành: Mộc ở Hợi, Hỏa ở Dần, Kim ở Tỵ, Thủy ở Thân.
  // KHÁC PHÁI — hành Thổ: Tăng San Bốc Dịch cho Thổ đi cùng Thủy (trường sinh ở Thân, mộ ở Thìn) → mặc định 'than';
  // có phái cho Thổ đi cùng Hỏa (trường sinh ở Dần, mộ ở Tuất) → tùy chọn thoTruongSinh: 'dan'.
  const TRUONG_SINH = ['Trường Sinh', 'Mộc Dục', 'Quan Đới', 'Lâm Quan', 'Đế Vượng', 'Suy', 'Bệnh', 'Tử', 'Mộ', 'Tuyệt', 'Thai', 'Dưỡng'];
  const TRUONG_SINH_KHOI = [11, 2, 8, 5, 8];
  function truongSinh(hanh, chi, thoTruongSinh) {
    const khoi = hanh === 2 && thoTruongSinh === 'dan' ? 2 : TRUONG_SINH_KHOI[hanh];
    return (chi - khoi + 12) % 12;
  }

  // Hóa tiến thần: hào động biến sang chi cùng hành đứng kế sau. HOA_TIEN[chi động] = chi biến. Hóa thoái là chiều ngược lại.
  // Dần→Mão, Tỵ→Ngọ, Thân→Dậu, Hợi→Tý; riêng Thổ: Sửu→Thìn, Thìn→Mùi, Mùi→Tuất.
  // Theo Tăng San Bốc Dịch, chương Tiến thoái (bản chữ Hán trên Wikisource): Tuất hóa Sửu KHÔNG tính là tiến, Sửu hóa Tuất không tính là thoái.
  const HOA_TIEN = { 2: 3, 5: 6, 8: 9, 11: 0, 1: 4, 4: 7, 7: 10 };

  // Lục thân tính theo hành của cung: [đồng hành, cung sinh, cung khắc, khắc cung, sinh cung].
  const LUC_THAN = ['Huynh Đệ', 'Tử Tôn', 'Thê Tài', 'Quan Quỷ', 'Phụ Mẫu'];
  const lucThan = (hanhCung, hanh) => (hanh - hanhCung + 5) % 5;

  // Lục thú đi từ hào sơ lên; LUC_THU_KHOI[can ngày] = con thú ở hào sơ.
  const LUC_THU = ['Thanh Long', 'Chu Tước', 'Câu Trần', 'Đằng Xà', 'Bạch Hổ', 'Huyền Vũ'];
  const LUC_THU_KHOI = [0, 0, 1, 1, 2, 3, 4, 4, 5, 5];

  // 8 quái. hao: ba hào từ dưới lên (1 = dương). noi/ngoai: can và ba chi nạp giáp khi quái nằm ở nội / ngoại quái.
  const QUAI = [
    { ten: 'Càn',  tuong: 'Thiên', hao: [1, 1, 1], hanh: 3, noi: { can: 0, chi: [0, 2, 4] },  ngoai: { can: 8, chi: [6, 8, 10] } },
    { ten: 'Đoài', tuong: 'Trạch', hao: [1, 1, 0], hanh: 3, noi: { can: 3, chi: [5, 3, 1] },  ngoai: { can: 3, chi: [11, 9, 7] } },
    { ten: 'Ly',   tuong: 'Hỏa',   hao: [1, 0, 1], hanh: 1, noi: { can: 5, chi: [3, 1, 11] }, ngoai: { can: 5, chi: [9, 7, 5] } },
    { ten: 'Chấn', tuong: 'Lôi',   hao: [1, 0, 0], hanh: 0, noi: { can: 6, chi: [0, 2, 4] },  ngoai: { can: 6, chi: [6, 8, 10] } },
    { ten: 'Tốn',  tuong: 'Phong', hao: [0, 1, 1], hanh: 0, noi: { can: 7, chi: [1, 11, 9] }, ngoai: { can: 7, chi: [7, 5, 3] } },
    { ten: 'Khảm', tuong: 'Thủy',  hao: [0, 1, 0], hanh: 4, noi: { can: 4, chi: [2, 4, 6] },  ngoai: { can: 4, chi: [8, 10, 0] } },
    { ten: 'Cấn',  tuong: 'Sơn',   hao: [0, 0, 1], hanh: 2, noi: { can: 2, chi: [4, 6, 8] },  ngoai: { can: 2, chi: [10, 0, 2] } },
    { ten: 'Khôn', tuong: 'Địa',   hao: [0, 0, 0], hanh: 2, noi: { can: 1, chi: [7, 5, 3] },  ngoai: { can: 9, chi: [1, 11, 9] } },
  ];
  const quaiCua = bits => QUAI.findIndex(q => q.hao.join('') === bits.join(''));

  // Tên riêng của 64 quẻ: TEN_QUE[ngoại quái][nội quái], chỉ số quái theo QUAI ở trên. Quẻ bát thuần đọc là "Thuần …".
  const TEN_QUE = [
    ['Càn', 'Lý', 'Đồng Nhân', 'Vô Vọng', 'Cấu', 'Tụng', 'Độn', 'Bĩ'],
    ['Quải', 'Đoài', 'Cách', 'Tùy', 'Đại Quá', 'Khốn', 'Hàm', 'Tụy'],
    ['Đại Hữu', 'Khuê', 'Ly', 'Phệ Hạp', 'Đỉnh', 'Vị Tế', 'Lữ', 'Tấn'],
    ['Đại Tráng', 'Quy Muội', 'Phong', 'Chấn', 'Hằng', 'Giải', 'Tiểu Quá', 'Dự'],
    ['Tiểu Súc', 'Trung Phu', 'Gia Nhân', 'Ích', 'Tốn', 'Hoán', 'Tiệm', 'Quan'],
    ['Nhu', 'Tiết', 'Ký Tế', 'Truân', 'Tỉnh', 'Khảm', 'Kiển', 'Tỷ'],
    ['Đại Súc', 'Tổn', 'Bí', 'Di', 'Cổ', 'Mông', 'Cấn', 'Bác'],
    ['Thái', 'Lâm', 'Minh Di', 'Phục', 'Thăng', 'Sư', 'Khiêm', 'Khôn'],
  ];

  // Nạp giáp sáu hào của quẻ có nội quái `noi`, ngoại quái `ngoai`.
  function napGiap(noi, ngoai) {
    const a = QUAI[noi].noi, b = QUAI[ngoai].ngoai;
    return [...a.chi.map(chi => ({ can: a.can, chi })), ...b.chi.map(chi => ({ can: b.can, chi }))];
  }

  // Bát cung: từ quẻ bát thuần lần lượt biến hào 1..5 (nhất thế → ngũ thế); du hồn = biến lại hào 4 của quẻ ngũ thế;
  // quy hồn = trả nội quái của quẻ du hồn về nội quái của quẻ thuần.
  const LOAI_QUE = ['Bát thuần', 'Nhất thế', 'Nhị thế', 'Tam thế', 'Tứ thế', 'Ngũ thế', 'Du hồn', 'Quy hồn'];
  const HAO_THE = [6, 1, 2, 3, 4, 5, 4, 3];
  const QUE = [], QUE_THEO_KHOA = {};
  QUAI.forEach((cung, c) => {
    const h = [...cung.hao, ...cung.hao], day = [h.slice()];
    for (let i = 0; i < 5; i++) { h[i] ^= 1; day.push(h.slice()); }
    h[3] ^= 1; day.push(h.slice());
    day.push([...cung.hao, ...h.slice(3)]);
    day.forEach((hao, thuTu) => {
      const noi = quaiCua(hao.slice(0, 3)), ngoai = quaiCua(hao.slice(3));
      const nap = napGiap(noi, ngoai), the = HAO_THE[thuTu];
      const cap = f => [0, 1, 2].every(i => f[nap[i].chi] === nap[i + 3].chi);
      const que = {
        khoa: hao.join(''), hao, noi, ngoai,
        ten: noi === ngoai ? 'Thuần ' + TEN_QUE[ngoai][noi] : QUAI[ngoai].tuong + ' ' + QUAI[noi].tuong + ' ' + TEN_QUE[ngoai][noi],
        cung: c, thuTu, loai: LOAI_QUE[thuTu], the, ung: (the + 2) % 6 + 1, napGiap: nap,
        lucXung: cap(LUC_XUNG), lucHop: cap(LUC_HOP),   // hào 1–4, 2–5, 3–6 đều xung / đều hợp nhau
      };
      QUE.push(que); QUE_THEO_KHOA[que.khoa] = que;
    });
  });
  // Tra quẻ theo sáu hào từ dưới lên (mảng hoặc chuỗi '111111').
  const timQue = hao => QUE_THEO_KHOA[typeof hao === 'string' ? hao : hao.map(x => (x ? 1 : 0)).join('')];

  // Lục thập hoa giáp: số thứ tự 0..59 (0 = Giáp Tý) ↔ can, chi.
  const hoaGiap = n => ({ so: n, can: n % 10, chi: n % 12 });
  const soHoaGiap = (can, chi) => { for (let n = can; n < 60; n += 10) if (n % 12 === chi) return n; return -1; };
  const tenCanChi = x => CAN[x.can] + ' ' + CHI[x.chi];
  // Tuần không: mỗi tuần giáp 10 ngày dùng 10 chi, hai chi còn lại là không vong. Giáp Tý tuần → Tuất, Hợi.
  function tuanKhong(so) {
    const dau = so - so % 10;
    return { tuan: hoaGiap(dau), chi: [(dau + 10) % 12, (dau + 11) % 12] };
  }

  root.LHData = {
    HANH, CAN, CHI, CAN_HANH, CHI_HANH, sinh, khac, quanHe, LUC_HOP, LUC_XUNG, TAM_HOP, TRUONG_SINH, truongSinh, HOA_TIEN,
    LUC_THAN, lucThan, LUC_THU, LUC_THU_KHOI, QUAI, LOAI_QUE, QUE, timQue, napGiap, hoaGiap, soHoaGiap, tenCanChi, tuanKhong,
  };
})(typeof window !== 'undefined' ? window : globalThis);
