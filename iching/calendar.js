// Lịch can chi cho Lục Hào: tiết khí tính bằng kinh độ mặt trời (thuật toán thiên văn), can chi năm – tháng – ngày – giờ, tuần không.
// Code thuần, không đụng DOM. Cần data.js nạp trước. Test: test/calendar.test.mjs.
// - Tháng (nguyệt kiến) và năm đổi theo TIẾT KHÍ: tháng Dần bắt đầu ở Lập Xuân, Mão ở Kinh Trập…; năm đổi ở Lập Xuân. Không dùng tháng âm lịch.
// - Giờ dân dụng theo múi giờ cố định (mặc định UTC+7), không quy về giờ mặt trời thực của nơi gieo.
// - Phạm vi đã kiểm: 1900–2100, sai số thời điểm tiết khí dưới một phút.
(function (root) {
  const D = root.LHData;
  const RAD = Math.PI / 180, TZ = 420;

  // 24 tiết khí kể từ Lập Xuân (kinh độ mặt trời 315°), mỗi tiết cách nhau 15°. Tiết ở vị trí chẵn mở đầu một tháng.
  const TIET_KHI = ['Lập Xuân', 'Vũ Thủy', 'Kinh Trập', 'Xuân Phân', 'Thanh Minh', 'Cốc Vũ', 'Lập Hạ', 'Tiểu Mãn', 'Mang Chủng', 'Hạ Chí', 'Tiểu Thử', 'Đại Thử',
    'Lập Thu', 'Xử Thử', 'Bạch Lộ', 'Thu Phân', 'Hàn Lộ', 'Sương Giáng', 'Lập Đông', 'Tiểu Tuyết', 'Đại Tuyết', 'Đông Chí', 'Tiểu Hàn', 'Đại Hàn'];

  // Kinh độ nhật tâm của Trái Đất theo VSOP87D (xuân phân của ngày), đã bỏ các số hạng nhỏ hơn 5e-8 rad:
  // lệch so với chuỗi đầy đủ dưới 0,15″ (≈ 4 giây thời gian) trong 1900–2100. Mỗi số hạng [A×1e8, B, C]: A·cos(B + C·τ), τ = thiên niên kỷ Julius từ J2000.
  const VSOP_L = [
    [[175347046,0,0],[3341656,4.6692568,6283.07585],[34894,4.6261024,12566.1517],[3418,2.8288658,3.523118],[3497,2.744118,5753.384885],[3136,3.6276704,77713.771468],[2676,4.4180835,7860.419392],[2343,6.1351624,3930.209696],[1273,2.0370966,529.690965],[1324,0.7424636,11506.76977],[902,2.0450544,26.29832],[1199,1.1096294,1577.343542],[857,3.5084916,398.149003],[780,1.1788265,5223.69392],[990,5.2326813,5884.926847],[753,2.5333905,5507.553239],[505,4.5829256,18849.22755],[492,4.2050664,775.522611],[357,2.9195412,0.06731],[284,1.8986903,796.298007],[243,0.3448114,5486.777843],[317,5.8490195,11790.629089],[271,0.3148861,10977.078805],[206,4.8064661,2544.31442],[205,1.8694781,5573.142801],[202,2.457678,6069.776755],[126,1.0830263,20.775395],[156,0.8330607,213.299095],[115,0.6454491,0.980321],[103,0.6359985,4694.002955],[102,4.2667982,7.113547],[99,6.2099294,2146.165416],[132,3.4111828,2942.463423],[98,0.6810127,155.420399],[85,1.2987074,6275.962303],[75,1.7550892,5088.62884],[102,0.9756922,15720.838785],[85,3.6708009,71430.695618],[74,4.6792657,801.820931],[74,3.5031944,3154.687085],[79,3.0369831,12036.460735],[80,1.8079133,17260.154655],[86,5.9832263,161000.685738],[57,2.784304,6286.598968],[61,1.8183981,7084.896781],[70,0.832976,9437.762935],[56,4.3869488,14143.495242],[62,3.9776388,8827.39027],[51,0.2830686,5856.477659],[56,3.4700601,6279.552732],[41,5.3681735,8429.241266],[52,1.3328275,1748.016413],[52,0.1891495,12139.553509],[49,0.4873507,1194.44701],[39,6.16833,10447.38784],[36,1.7759731,6812.766815],[37,6.0413386,10213.285546],[37,2.5695524,1059.38193],[33,0.593095,17789.84562],[36,1.7087611,2352.866154],[41,2.3985088,19651.048481],[30,2.7397512,1349.86741],[30,0.4429446,83996.847318],[24,0.4847357,8031.092263],[24,2.0652772,3340.612427],[21,4.1482546,951.718406],[25,0.2148476,3.590429],[25,3.1647095,4690.479836],[23,5.2219789,4705.732308],[21,1.4256374,16730.46369],[22,5.555943,553.569403],[17,4.560529,135.06508],[20,5.2220847,12168.002697],[20,5.7747017,6309.37417],[20,0.3713379,283.859319],[14,4.1931533,242.728604],[16,5.9883772,11769.853693],[15,4.1956718,6256.77753],[19,3.8222,23581.258177],[19,5.3862688,149854.400135],[14,3.7235508,38.027673],[18,2.2149074,13367.972631],[12,2.6222959,955.599742],[11,0.1773933,4164.31199],[14,4.4013814,6681.224853],[14,1.8893447,7632.94326],[13,1.1305241,5.522924],[10,5.3590952,1592.596014],[10,0.9994748,11371.70469],[9,4.5713861,4292.330833],[10,6.1998257,6438.496249],[12,1.0035146,632.783739],[11,0.3273452,103.092774],[8,4.5390269,25132.3034],[10,6.0291496,5746.271338],[8,3.2994674,7234.794256],[8,5.8214527,28.449187],[11,0.9387181,11926.254414],[8,3.1214236,7238.675592],[9,2.6241424,5760.498432],[8,6.11228,4732.030627],[9,0.4834397,522.577418],[10,5.2441399,27511.467874],[8,0.9959018,5643.178564],[8,6.2705301,426.598191],[9,5.3368634,6386.168624],[9,4.1653821,7058.598461],[6,4.7172482,6836.645253],[8,3.9738286,11499.656223],[8,2.9572906,23013.53954],[7,0.6065251,11513.883317],[6,2.8764105,6283.14316],[7,5.7907293,18073.704939],[7,3.9983151,74.781599],[7,4.3858237,316.39187],[5,5.3919902,419.484644],[5,2.3606285,10973.555686],[7,0.3225844,263.083923],[7,3.6647516,17298.182327],[7,5.9113254,90955.551694],[6,2.451526,12352.852605],[6,3.3205134,6283.00854],[6,1.4582333,233141.314404],[6,1.0749491,19804.827292],[5,4.0650386,6208.294251],[5,0.3821764,31441.67757]],
    [[628331966747,0,0],[206059,2.6782346,6283.07585],[4303,2.6351265,12566.1517],[425,1.5904698,3.523118],[109,2.96618,1577.343542],[93,2.5921284,18849.22755],[119,5.7955749,26.29832],[72,1.1384616,529.690965],[68,1.874723,398.149003],[67,4.4091824,5507.553239],[59,2.8879704,5223.69392],[56,2.1747168,155.420399],[45,0.3980308,796.298007],[36,0.4662474,775.522611],[29,2.6470738,7.113547],[19,1.8462833,5486.777843],[21,5.3413828,0.980321],[19,4.9685512,213.299095],[16,0.0321648,2544.31442],[17,2.9911686,6275.962303],[16,1.4304929,2146.165416],[15,1.2053237,10977.078805],[12,3.2580482,5088.62884],[12,2.0750242,4694.002955],[10,4.2392547,1349.86741],[10,1.3026299,6286.598968],[9,2.6995706,242.728604],[12,2.8343229,1748.016413],[12,5.2737979,1194.44701],[9,5.6447587,951.718406],[11,0.766142,553.569403],[8,5.3006266,2352.866154],[6,1.7664992,1059.38193],[6,2.6503398,9437.762935],[5,5.6613577,71430.695618],[5,0.9085752,3154.687085],[6,4.6663258,4690.479836],[5,1.424901,6438.496249],[5,1.853532,801.820931]],
    [[52919,0,0],[8720,1.0720967,6283.07585],[309,0.8672882,12566.1517],[27,0.0529787,3.523118],[16,5.1882669,26.29832],[16,3.6845789,155.420399],[10,0.757423,18849.22755],[9,2.0570542,77713.771468],[7,0.8267331,775.522611],[5,4.6628453,1577.343542]],
    [[289,5.843842,6283.07585],[35,0,0],[17,5.4876691,12566.1517]],
    [[114,3.1415927,0],[8,4.1344659,6283.07585]],
    []
  ];

  // ΔT = TT − UT (giây): đa thức Espenak–Meeus cho 1900–2005.
  function deltaT(y) {
    let t;
    if (y < 1900) { t = (y - 1820) / 100; return -20 + 32 * t * t; }
    if (y < 1920) { t = y - 1900; return -2.79 + 1.494119 * t - 0.0598939 * t * t + 0.0061966 * t ** 3 - 0.000197 * t ** 4; }
    if (y < 1941) { t = y - 1920; return 21.20 + 0.84493 * t - 0.076100 * t * t + 0.0020936 * t ** 3; }
    if (y < 1961) { t = y - 1950; return 29.07 + 0.407 * t - t * t / 233 + t ** 3 / 2547; }
    if (y < 1986) { t = y - 1975; return 45.45 + 1.067 * t - t * t / 260 - t ** 3 / 718; }
    if (y < 2005) { t = y - 2000; return 63.86 + 0.3345 * t - 0.060374 * t * t + 0.0017275 * t ** 3 + 0.000651814 * t ** 4 + 0.00002373599 * t ** 5; }
    // Từ 2005: nội suy theo số đo thực (IERS) tới 2025, sau đó ngoại suy +0,3 giây mỗi năm (tương lai chỉ đoán được cỡ chục giây).
    const DO = [64.69, 66.07, 67.64, 69.36, 69.2];   // 2005, 2010, 2015, 2020, 2025
    if (y >= 2025) return 69.2 + 0.3 * (y - 2025);
    const i = Math.floor((y - 2005) / 5), f = (y - 2005) / 5 - i;
    return DO[i] + (DO[i + 1] - DO[i]) * f;
  }

  const mod360 = x => ((x % 360) + 360) % 360;
  // Kinh độ biểu kiến của mặt trời (độ) tại ngày Julius jd tính theo giờ quốc tế (UT).
  function sunLongitude(jd) {
    const jde = jd + deltaT(2000 + (jd - 2451545) / 365.25) / 86400;
    const tau = (jde - 2451545) / 365250, T = tau * 10;
    let L = 0;
    for (let p = VSOP_L.length - 1; p >= 0; p--) {
      let s = 0; for (const [A, B, C] of VSOP_L[p]) s += A * Math.cos(B + C * tau);
      L = L * tau + s * 1e-8;
    }
    let lon = L / RAD + 180 - 0.09033 / 3600;   // nhật tâm → địa tâm, rồi quy về hệ FK5
    // chương động kinh độ Δψ (các số hạng lớn nhất của IAU 1980, đơn vị 0,0001″)
    const Dm = (297.85036 + 445267.111480 * T) * RAD, M = (357.52772 + 35999.050340 * T) * RAD, Mm = (134.96298 + 477198.867398 * T) * RAD,
      F = (93.27191 + 483202.017538 * T) * RAD, Om = (125.04452 - 1934.136261 * T) * RAD;
    const psi = (-171996 - 174.2 * T) * Math.sin(Om) + (-13187 - 1.6 * T) * Math.sin(2 * F - 2 * Dm + 2 * Om) + (-2274 - 0.2 * T) * Math.sin(2 * F + 2 * Om)
      + (2062 + 0.2 * T) * Math.sin(2 * Om) + (1426 - 3.4 * T) * Math.sin(M) + (712 + 0.1 * T) * Math.sin(Mm) + (-517 + 1.2 * T) * Math.sin(M + 2 * F - 2 * Dm + 2 * Om)
      + (-386 - 0.4 * T) * Math.sin(2 * F + Om) - 301 * Math.sin(Mm + 2 * F + 2 * Om) + (217 - 0.5 * T) * Math.sin(-M + 2 * F - 2 * Dm + 2 * Om)
      - 158 * Math.sin(Mm - 2 * Dm) + (129 + 0.1 * T) * Math.sin(2 * F - 2 * Dm + Om) + 123 * Math.sin(-Mm + 2 * F + 2 * Om);
    lon += psi / 36000000;
    // quang sai: −20,4898″ / R (R = khoảng cách Trái Đất – Mặt Trời, tính gần đúng là đủ)
    const Ms = (357.52911 + 35999.05029 * T - 0.0001537 * T * T) * RAD, e = 0.016708634 - 0.000042037 * T;
    const C = (1.914602 - 0.004817 * T) * Math.sin(Ms) + (0.019993 - 0.000101 * T) * Math.sin(2 * Ms) + 0.000289 * Math.sin(3 * Ms);
    const R = 1.000001018 * (1 - e * e) / (1 + e * Math.cos(Ms + C * RAD));
    return mod360(lon - 20.4898 / 3600 / R);
  }

  // Thời điểm (jd) mặt trời tới kinh độ `goc`, dò quanh jd0 bằng phép lặp Newton.
  function timKinhDo(jd0, goc) {
    let jd = jd0;
    for (let i = 0; i < 20; i++) {
      const lech = mod360(goc - sunLongitude(jd) + 180) - 180, buoc = lech * 365.2422 / 360;
      jd += buoc; if (Math.abs(buoc) < 1e-7) break;
    }
    return jd;
  }

  // Số ngày Julius (JDN) của ngày dương lịch Gregory.
  function jdn(y, m, d) {
    const a = Math.floor((14 - m) / 12), yy = y + 4800 - a, mm = m + 12 * a - 3;
    return d + Math.floor((153 * mm + 2) / 5) + 365 * yy + Math.floor(yy / 4) - Math.floor(yy / 100) + Math.floor(yy / 400) - 32045;
  }
  // Giờ dân dụng {y, m, d, h, mi} ở múi giờ tz (phút lệch so với UTC) ↔ ngày Julius theo UT.
  const jdTuGio = (t, tz = TZ) => jdn(t.y, t.m, t.d) - 0.5 + (t.h * 60 + (t.mi || 0) - tz) / 1440;
  function gioTuJd(jd, tz = TZ) {
    const x = new Date(Math.floor((jd - 2440587.5) * 1440 + tz + 1e-4) * 60000);   // bỏ phần giây (cộng 1e-4 phút để khỏi tụt phút vì sai số số thực)
    return { y: x.getUTCFullYear(), m: x.getUTCMonth() + 1, d: x.getUTCDate(), h: x.getUTCHours(), mi: x.getUTCMinutes() };
  }
  const bayGio = (tz = TZ) => gioTuJd(Date.now() / 86400000 + 2440587.5, tz);

  // Tiết khí đang chứa thời điểm jd: { so, ten, batDau (jd), ke: { so, ten, batDau } }.
  function tietKhi(jd) {
    const x = mod360(sunLongitude(jd) - 315), so = Math.floor(x / 15), du = x - so * 15, k = 365.2422 / 360;
    const ke = (so + 1) % 24;
    return {
      so, ten: TIET_KHI[so], batDau: timKinhDo(jd - du * k, 315 + so * 15),
      ke: { so: ke, ten: TIET_KHI[ke], batDau: timKinhDo(jd + (15 - du) * k, 315 + ke * 15) },
    };
  }
  // Thời điểm (jd) của tiết khí thứ `so` (0 = Lập Xuân … 23 = Đại Hàn) rơi trong năm dương lịch `nam`.
  function timTietKhi(nam, so) {
    const ngay = (so * 15.2184 + 35) % 365.2422;   // Lập Xuân khoảng 4/2, tức ngày thứ 35 của năm
    return timKinhDo(jdn(nam, 1, 1) - 0.5 + ngay, 315 + so * 15);
  }

  // ── Âm lịch Việt Nam (để đổi ngày ứng kỳ ra ngày âm) ──
  // Thuật toán của Hồ Ngọc Đức: tháng âm bắt đầu ở ngày có điểm sóc, tháng 11 chứa Đông Chí, tháng không có trung khí là tháng nhuận.
  // Tính theo kinh tuyến 105° Đông (UTC+7) như lịch nhà nước Việt Nam, không phụ thuộc múi giờ cài đặt.
  // Âm lịch chỉ để tra ngày; an quẻ KHÔNG dùng tháng âm (nguyệt kiến theo tiết khí).
  const ngayTuJdn = n => { const t = gioTuJd(n, 0); return { y: t.y, m: t.m, d: t.d }; };
  function ngaySoc(k) {   // JDN (giờ Việt Nam) của điểm sóc thứ k kể từ 1/1/1900
    const T = k / 1236.85, T2 = T * T, T3 = T2 * T;
    let jd = 2415020.75933 + 29.53058868 * k + 0.0001178 * T2 - 0.000000155 * T3 + 0.00033 * Math.sin((166.56 + 132.87 * T - 0.009173 * T2) * RAD);
    const M = (359.2242 + 29.10535608 * k - 0.0000333 * T2 - 0.00000347 * T3) * RAD, Mp = (306.0253 + 385.81691806 * k + 0.0107306 * T2 + 0.00001236 * T3) * RAD,
      F = (21.2964 + 390.67050646 * k - 0.0016528 * T2 - 0.00000239 * T3) * RAD;
    jd += (0.1734 - 0.000393 * T) * Math.sin(M) + 0.0021 * Math.sin(2 * M) - 0.4068 * Math.sin(Mp) + 0.0161 * Math.sin(2 * Mp) - 0.0004 * Math.sin(3 * Mp)
      + 0.0104 * Math.sin(2 * F) - 0.0051 * Math.sin(M + Mp) - 0.0074 * Math.sin(M - Mp) + 0.0004 * Math.sin(2 * F + M) - 0.0004 * Math.sin(2 * F - M)
      - 0.0006 * Math.sin(2 * F + Mp) + 0.0010 * Math.sin(2 * F - Mp) + 0.0005 * Math.sin(2 * Mp + M);
    jd -= T < -11 ? 0.001 + 0.000839 * T + 0.0002261 * T2 - 0.00000845 * T3 - 0.000000081 * T * T3 : -0.000278 + 0.000265 * T + 0.000262 * T2;
    return Math.floor(jd + 0.5 + 7 / 24);
  }
  const cungMatTroi = n => Math.floor(sunLongitude(n - 0.5 - 7 / 24) / 30);   // cung 30° của mặt trời lúc 0 giờ Việt Nam ngày n
  function thang11(nam) {   // ngày mồng 1 tháng 11 âm (tháng chứa Đông Chí) rơi trong năm dương `nam`
    const k = Math.floor((jdn(nam, 12, 31) - 2415021) / 29.530588853), s = ngaySoc(k);
    return cungMatTroi(s) >= 9 ? ngaySoc(k - 1) : s;
  }
  function viTriNhuan(a11) {   // tháng nhuận là tháng thứ mấy sau tháng 11
    const k = Math.floor((a11 - 2415021.076998695) / 29.530588853 + 0.5);
    let i = 1, cung = cungMatTroi(ngaySoc(k + i)), truoc;
    do { truoc = cung; i++; cung = cungMatTroi(ngaySoc(k + i)); } while (cung !== truoc && i < 14);
    return i - 1;
  }
  // Ngày dương (y, m, d) → ngày âm { ngay, thang, nam, nhuan }.
  function amLich(y, m, d) {
    const n = jdn(y, m, d), k = Math.floor((n - 2415021.076998695) / 29.530588853);
    let dau = ngaySoc(k + 1); if (dau > n) dau = ngaySoc(k);
    let a11 = thang11(y), b11 = a11, nam;
    if (a11 >= dau) { nam = y; a11 = thang11(y - 1); } else { nam = y + 1; b11 = thang11(y + 1); }
    const cach = Math.floor((dau - a11) / 29);
    let thang = cach + 11, nhuan = false;
    if (b11 - a11 > 365) { const vt = viTriNhuan(a11); if (cach >= vt) { thang = cach + 10; nhuan = cach === vt; } }
    if (thang > 12) thang -= 12;
    if (thang >= 11 && cach < 4) nam -= 1;
    return { ngay: n - dau + 1, thang, nam, nhuan };
  }

  // Can chi năm, tháng, ngày, giờ của giờ dân dụng t = {y, m, d, h, mi}.
  // opt.tz: phút lệch UTC (mặc định 420 = Asia/Ho_Chi_Minh).
  // opt.doiNgay23 — KHÁC PHÁI: true (mặc định) = sang ngày mới từ 23:00 (đầu giờ Tý); false = ngày đổi lúc 00:00,
  //   khi đó 23:00–23:59 vẫn mang can chi ngày cũ ("dạ Tý") nhưng can giờ Tý vẫn tính theo can ngày hôm sau.
  function canChi(t, opt = {}) {
    const tz = opt.tz == null ? TZ : opt.tz, jd = jdTuGio(t, tz), tk = tietKhi(jd);
    const nam = t.m <= 2 && tk.so >= 21 ? t.y - 1 : t.y;   // trước Lập Xuân còn thuộc năm cũ
    const soNam = (((nam - 4) % 60) + 60) % 60, thangThu = tk.so >> 1;   // 0 = tháng Dần
    const chiThang = (thangThu + 2) % 12, canThang = ((soNam % 5) * 2 + 2 + thangThu) % 10;   // ngũ hổ độn
    const n0 = jdn(t.y, t.m, t.d), khuya = t.h >= 23 ? 1 : 0;
    const soNgay = (n0 + (opt.doiNgay23 === false ? 0 : khuya) + 49) % 60;   // JDN 2451545 (1/1/2000) là ngày Mậu Ngọ
    const chiGio = (((t.h + 1) >> 1) % 12), canGio = ((((n0 + khuya + 49) % 10) % 5) * 2 + chiGio) % 10;   // ngũ thử độn
    return {
      nam: D.hoaGiap(soNam), thang: D.hoaGiap(D.soHoaGiap(canThang, chiThang)), ngay: D.hoaGiap(soNgay), gio: D.hoaGiap(D.soHoaGiap(canGio, chiGio)),
      tuanKhong: D.tuanKhong(soNgay),
      tietKhi: { so: tk.so, ten: tk.ten, batDau: gioTuJd(tk.batDau, tz), ke: { so: tk.ke.so, ten: tk.ke.ten, batDau: gioTuJd(tk.ke.batDau, tz) } },
    };
  }

  root.LHCalendar = { TIET_KHI, MUI_GIO: TZ, deltaT, sunLongitude, jdn, ngayTuJdn, jdTuGio, gioTuJd, bayGio, tietKhi, timTietKhi, canChi, amLich };
})(typeof window !== 'undefined' ? window : globalThis);
