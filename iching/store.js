// Lưu trên máy (localStorage): lịch sử quẻ kèm ghi chú, cài đặt theo phái, và phiên đang dở để lần sau mở lại làm tiếp.
// Lịch sử chỉ lưu đầu vào (câu hỏi, ngày giờ, 6 hào, tùy chọn); bảng quẻ luôn được an lại từ đầu vào bằng chart.js.
(function (root) {
  const KHOA = 'iching.v1';
  const MAC_DINH = () => ({
    lichSu: [],                                                              // [{id, cauHoi, thoiGian, hao, tuyChon, ghiChu, loaiViec?, namSinh?}], mới nhất đứng đầu
    caiDat: { tz: 420, doiNgay23: true, thoTruongSinh: 'than', amDong: 'vt' },   // amDong: 'vt' = Vượng hoặc Tướng, 'v' = chỉ Vượng
    phien: { tab: 'gieo', dangXem: null, cauHoi: '', cheDo: 'xu', luc: 'now', gio: '', xu: [], tay: [null, null, null, null, null, null], dan: '' },
  });
  function doc() {
    const s = MAC_DINH();
    try {
      const luu = JSON.parse(root.localStorage.getItem(KHOA) || '{}');
      if (Array.isArray(luu.lichSu)) s.lichSu = luu.lichSu;
      Object.assign(s.caiDat, luu.caiDat); Object.assign(s.phien, luu.phien);
    } catch (e) { /* dữ liệu hỏng hoặc trình duyệt chặn lưu: dùng mặc định */ }
    return s;
  }
  function ghi(s) { try { root.localStorage.setItem(KHOA, JSON.stringify(s)); } catch (e) { /* hết chỗ hoặc bị chặn: bỏ qua */ } }
  root.LHStore = { doc, ghi };
})(typeof window !== 'undefined' ? window : globalThis);
