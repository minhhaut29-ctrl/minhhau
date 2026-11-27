// Phần lõi: đọc số tiền, ngày tháng, tính thống kê. Không phụ thuộc giao diện.
export const LOAI_THU = "Thu";
export const LOAI_CHI = "Chi";
export const HINH_THUC = ["Tiền mặt", "Chuyển khoản", "Thẻ", "Ví điện tử"];

// Mã cố định cho danh mục mặc định, để hai máy cùng tạo không bị trùng lặp
export const DANH_MUC_MAC_DINH = [
  ["Lương", LOAI_THU, 0], ["Thưởng", LOAI_THU, 0], ["Kinh doanh phụ", LOAI_THU, 0],
  ["Lãi tiết kiệm", LOAI_THU, 0], ["Thu khác", LOAI_THU, 0],
  ["Ăn uống", LOAI_CHI, 4000000], ["Điện, nước, internet", LOAI_CHI, 1200000],
  ["Học tập con cái", LOAI_CHI, 1500000], ["Xăng xe, đi lại", LOAI_CHI, 800000],
  ["Y tế", LOAI_CHI, 500000], ["Hiếu hỉ", LOAI_CHI, 600000],
  ["Mua sắm gia dụng", LOAI_CHI, 500000], ["Quần áo", LOAI_CHI, 400000],
  ["Giải trí", LOAI_CHI, 500000], ["Tiết kiệm", LOAI_CHI, 2000000],
  ["Trả nợ, trả góp", LOAI_CHI, 0], ["Chi khác", LOAI_CHI, 300000],
].map(([ten, loai, han_muc], i) => ({ id: "dm_mac_dinh_" + i, ten, loai, han_muc, thu_tu: i }));

export function taoId(tienTo = "") {
  const r = (globalThis.crypto && crypto.randomUUID) ? crypto.randomUUID()
    : Date.now().toString(36) + Math.random().toString(36).slice(2);
  return tienTo + r.replace(/-/g, "");
}

// ---------------------------------------------------------------- tiền
export function dinhDangTien(so) {
  so = Math.round(Number(so) || 0);
  const s = Math.abs(so).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  return (so < 0 ? "-" : "") + s;
}

export function rutGon(so) {
  const a = Math.abs(so);
  if (a >= 1e9) return (so / 1e9).toFixed(1).replace(".", ",").replace(",0", "") + " tỷ";
  if (a >= 1e6) return (so / 1e6).toFixed(1).replace(".", ",").replace(",0", "") + " tr";
  if (a >= 1e3) return Math.round(so / 1e3) + "k";
  return String(so);
}

const DON_VI = [
  [/(tỷ|tỉ|ty|ti|b)$/, 1e9],
  [/(triệu|trieu|tr|m)$/, 1e6],
  [/(nghìn|nghin|ngàn|ngan|ng|k)$/, 1e3],
];

/**
 * Đọc số tiền người dùng gõ. Ví dụ:
 *  "350.000", "350,000", "350000" -> 350000
 *  "1.5tr", "1,5tr", "1.5 triệu" -> 1500000 (có đơn vị thì dấu chấm/phẩy là phần lẻ)
 *  "12,5k" -> 12500 ; "200k" -> 200000 ; "2 tỷ" -> 2000000000
 *  "12,5" (có phần lẻ nhưng không có đơn vị) -> báo lỗi, vì tiền đồng không có số lẻ
 *  Bản cũ đọc "12,5" thành 125 và "1.5tr" thành 15: đã sửa.
 */
export function docSoTien(dauVao) {
  if (typeof dauVao === "number") {
    if (!isFinite(dauVao)) throw new Error("Số tiền không hợp lệ");
    return Math.round(dauVao);
  }
  let s = String(dauVao ?? "").trim().toLowerCase().replace(/\s+/g, "");
  s = s.replace(/(₫|đồng|dong|vnđ|vnd|đ)$/, "");
  if (s === "" || s === "-") return 0;
  if (s.startsWith("-")) throw new Error("Số tiền không được âm");
  let heSo = 1;
  for (const [mau, hs] of DON_VI) {
    if (mau.test(s)) { s = s.replace(mau, ""); heSo = hs; break; }
  }
  if (!/^\d+([.,]\d+)*$/.test(s)) throw new Error("Số tiền không hợp lệ: chỉ gõ chữ số, dấu chấm/phẩy và đơn vị k, tr, tỷ");
  const coCham = s.includes("."), coPhay = s.includes(",");
  let giaTri;
  if (coCham && coPhay) {
    // Dấu xuất hiện sau cùng là dấu thập phân, dấu còn lại là phân cách nghìn
    const thapPhan = s.lastIndexOf(".") > s.lastIndexOf(",") ? "." : ",";
    const nghin = thapPhan === "." ? "," : ".";
    const [nguyen, le] = s.split(thapPhan);
    if (s.split(thapPhan).length !== 2 || !laNhomNghin(nguyen.split(nghin))) throw new Error("Số tiền không hợp lệ");
    giaTri = Number(nguyen.split(nghin).join("") + "." + le);
  } else if (coCham || coPhay) {
    const nhom = s.split(/[.,]/);
    if (laNhomNghin(nhom) && !(heSo > 1 && nhom.length === 2)) {
      giaTri = Number(nhom.join(""));        // 350.000 hoặc 1,250,000
    } else if (nhom.length === 2) {
      giaTri = Number(nhom[0] + "." + nhom[1]); // 1.5 hoặc 12,5
    } else {
      throw new Error("Số tiền không hợp lệ");
    }
  } else {
    giaTri = Number(s);
  }
  const ketQua = giaTri * heSo;
  if (heSo === 1 && !Number.isInteger(giaTri)) {
    throw new Error(`"${dauVao}" có phần lẻ. Tiền đồng không có số lẻ: nếu ý là ${String(giaTri).replace(".", ",")} nghìn hãy gõ ${String(giaTri).replace(".", ",")}k, nếu là triệu hãy gõ ${String(giaTri).replace(".", ",")}tr`);
  }
  return Math.round(ketQua);
}

function laNhomNghin(nhom) {
  if (nhom.length < 2) return false;
  return /^\d{1,3}$/.test(nhom[0]) && nhom.slice(1).every((g) => /^\d{3}$/.test(g));
}

// ---------------------------------------------------------------- ngày
export function homNay() {
  const d = new Date();
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}
function pad(n) { return String(n).padStart(2, "0"); }

/** Nhận Date, số ngày kiểu Excel, "dd/mm/yyyy", "yyyy-mm-dd". Trả về "yyyy-mm-dd". */
export function docNgay(v) {
  if (v instanceof Date && !isNaN(v)) return `${v.getFullYear()}-${pad(v.getMonth() + 1)}-${pad(v.getDate())}`;
  if (typeof v === "number" && v > 20000 && v < 80000) { // số seri ngày Excel
    const d = new Date(Math.round((v - 25569) * 86400000));
    return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
  }
  const s = String(v ?? "").trim();
  let m = s.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/);
  let y, mo, d;
  if (m) { d = +m[1]; mo = +m[2]; y = +m[3]; }
  else if ((m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/))) { y = +m[1]; mo = +m[2]; d = +m[3]; }
  if (y) {
    const t = new Date(y, mo - 1, d);
    if (t.getFullYear() === y && t.getMonth() === mo - 1 && t.getDate() === d) return `${y}-${pad(mo)}-${pad(d)}`;
  }
  throw new Error(`Ngày không hợp lệ: "${s}" (nhập dạng dd/mm/yyyy)`);
}

export const ngayHienThi = (iso) => { const [y, m, d] = iso.split("-"); return `${d}/${m}/${y}`; };
export const thangHienThi = (t) => { const [y, m] = t.split("-"); return `${m}/${y}`; };
export const thangCua = (iso) => iso.slice(0, 7);
export function thangTruoc(t) {
  let [y, m] = t.split("-").map(Number);
  if (m === 1) { y -= 1; m = 12; } else m -= 1;
  return `${y}-${pad(m)}`;
}

// ---------------------------------------------------------------- kiểm tra dữ liệu
export function chuanHoaGiaoDich(gd, danhMucTheoId) {
  const ngay = docNgay(gd.ngay);
  const dm = danhMucTheoId.get(gd.danh_muc_id);
  if (!dm) throw new Error("Hãy chọn danh mục");
  const loai = gd.loai;
  if (loai !== LOAI_THU && loai !== LOAI_CHI) throw new Error("Loại phải là Thu hoặc Chi");
  if (dm.loai !== loai) throw new Error(`Danh mục "${dm.ten}" thuộc loại ${dm.loai}, không dùng cho khoản ${loai}`);
  const so_tien = docSoTien(gd.so_tien);
  if (so_tien <= 0) throw new Error("Số tiền phải lớn hơn 0");
  const s = (x) => String(x ?? "").trim();
  return { ...gd, ngay, loai, so_tien, noi_dung: s(gd.noi_dung), nguoi: s(gd.nguoi), hinh_thuc: s(gd.hinh_thuc), ghi_chu: s(gd.ghi_chu) };
}

// ---------------------------------------------------------------- lọc và thống kê
export function locGiaoDich(ds, loc, danhMucTheoId) {
  const tk = (loc.tu_khoa || "").trim().toLowerCase();
  return ds.filter((g) => {
    if (loc.thang && thangCua(g.ngay) !== loc.thang) return false;
    if (loc.tu_ngay && g.ngay < loc.tu_ngay) return false;
    if (loc.den_ngay && g.ngay > loc.den_ngay) return false;
    if (loc.loai && g.loai !== loc.loai) return false;
    if (loc.danh_muc_id && g.danh_muc_id !== loc.danh_muc_id) return false;
    if (loc.nguoi && g.nguoi !== loc.nguoi) return false;
    if (loc.hinh_thuc && g.hinh_thuc !== loc.hinh_thuc) return false;
    if (tk) {
      const ten = danhMucTheoId.get(g.danh_muc_id)?.ten || "";
      const chuoi = [g.noi_dung, ten, g.nguoi, g.ghi_chu, g.hinh_thuc].join(" ").toLowerCase();
      if (!chuoi.includes(tk)) return false;
    }
    return true;
  }).sort(soSanhGiaoDich);
}

export function soSanhGiaoDich(a, b) {
  if (a.ngay !== b.ngay) return a.ngay < b.ngay ? 1 : -1;
  return (b.tao_luc || 0) - (a.tao_luc || 0);
}

function tong(ds, thang, loai) {
  let t = 0;
  for (const g of ds) if (g.loai === loai && thangCua(g.ngay) === thang) t += g.so_tien;
  return t;
}

export function chiTheoDanhMuc(ds, danhMuc, thang) {
  const chi = new Map();
  for (const g of ds) if (g.loai === LOAI_CHI && thangCua(g.ngay) === thang) chi.set(g.danh_muc_id, (chi.get(g.danh_muc_id) || 0) + g.so_tien);
  return danhMuc.filter((d) => d.loai === LOAI_CHI).map((d) => {
    const c = chi.get(d.id) || 0, hm = d.han_muc || 0;
    return { id: d.id, ten: d.ten, chi: c, han_muc: hm, con_lai: hm - c, ty_le: hm ? c / hm : 0, vuot: hm > 0 && c > hm, canh_bao: hm > 0 && c >= 0.8 * hm };
  });
}

export function tongHopThang(ds, danhMuc, thang) {
  const thu = tong(ds, thang, LOAI_THU), chi = tong(ds, thang, LOAI_CHI);
  const tr = thangTruoc(thang);
  const coThangTruoc = ds.some((g) => thangCua(g.ngay) === tr);
  const chiTruoc = tong(ds, tr, LOAI_CHI);
  const tongHm = danhMuc.filter((d) => d.loai === LOAI_CHI).reduce((a, d) => a + (d.han_muc || 0), 0);
  const theoDm = chiTheoDanhMuc(ds, danhMuc, thang);
  return {
    thang, thu, chi, so_du: thu - chi, ty_le_chi: thu ? chi / thu : 0,
    tong_han_muc: tongHm, pct_han_muc: tongHm ? chi / tongHm : 0,
    so_vuot: theoDm.filter((d) => d.vuot).length, theo_danh_muc: theoDm,
    chi_thang_truoc: coThangTruoc ? chiTruoc : null,
    thay_doi_chi: coThangTruoc && chiTruoc ? (chi - chiTruoc) / chiTruoc : null,
  };
}

export function tongHopNam(ds, nam) {
  const dong = [];
  let luyKe = 0;
  for (let m = 1; m <= 12; m++) {
    const th = `${nam}-${pad(m)}`;
    const thu = tong(ds, th, LOAI_THU), chi = tong(ds, th, LOAI_CHI);
    luyKe += thu - chi;
    dong.push({ thang: th, thu, chi, so_du: thu - chi, luy_ke: luyKe, ty_le_chi: thu ? chi / thu : 0 });
  }
  const tt = dong.reduce((a, d) => a + d.thu, 0), tc = dong.reduce((a, d) => a + d.chi, 0);
  return { dong, ca_nam: { thu: tt, chi: tc, so_du: tt - tc, luy_ke: luyKe, ty_le_chi: tt ? tc / tt : 0 } };
}

export function khoaTrung(g) {
  return [g.ngay, g.loai, g.danh_muc_id, (g.noi_dung || "").trim(), g.so_tien].join("|");
}

/** Lấy cấu hình Firebase từ đoạn mã người dùng dán (dạng const firebaseConfig = {...}). */
export function docCauHinhFirebase(chuoi) {
  const s = String(chuoi || "");
  try { const o = JSON.parse(s); if (o.apiKey) return o; } catch { /* không phải JSON */ }
  const kq = {};
  for (const k of ["apiKey", "authDomain", "projectId", "storageBucket", "messagingSenderId", "appId", "measurementId"]) {
    const m = s.match(new RegExp(`["']?${k}["']?\\s*:\\s*["']([^"']+)["']`));
    if (m) kq[k] = m[1];
  }
  if (!kq.apiKey || !kq.projectId || !kq.appId) throw new Error("Không đọc được cấu hình. Hãy dán nguyên đoạn firebaseConfig = { ... } lấy từ Firebase.");
  return kq;
}
