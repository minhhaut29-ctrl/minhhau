// Nhập/xuất: Excel (cùng bố cục bản cũ và Google Trang tính), file chi_tieu.db của bản cũ, sao lưu JSON.
import { LOAI_CHI, LOAI_THU, docNgay, docSoTien, taoId, khoaTrung, homNay } from "./core.js";

function taiScript(src) {
  return new Promise((ok, loi) => {
    if (document.querySelector(`script[src="${src}"]`)) return ok();
    const s = document.createElement("script");
    s.src = src; s.onload = ok; s.onerror = () => loi(new Error("Không tải được " + src));
    document.head.appendChild(s);
  });
}
async function layXLSX() { await taiScript("vendor/xlsx.full.min.js"); return window.XLSX; }

/**
 * Gộp dữ liệu nhập vào kho. Danh mục so theo tên (không phân biệt hoa thường).
 * - Danh mục cùng tên, cùng loại: dùng lại, cập nhật hạn mức nếu capNhatHanMuc.
 * - Cùng tên khác loại: tạo danh mục mới "Tên (Thu)" để không làm sai giao dịch cũ.
 * - Giao dịch trùng hệt (ngày, loại, danh mục, nội dung, số tiền) thì bỏ qua.
 */
export async function gopVaoKho(kho, { danhMuc = [], giaoDich = [] }, { capNhatHanMuc = true, nguoiNhap = "" } = {}) {
  const kq = { danh_muc_moi: 0, han_muc_cap_nhat: 0, da_nhap: 0, trung: 0, loi: [] };
  const theoTen = new Map();
  for (const d of kho.dsDanhMuc()) theoTen.set(d.ten.toLowerCase() + "|" + d.loai, d);
  const dmGhi = new Map();
  let thuTu = Math.max(0, ...kho.dsDanhMuc().map((d) => d.thu_tu || 0)) + 1;
  const bay = Date.now();

  function layDanhMuc(ten, loai, hanMuc) {
    ten = String(ten || "").trim();
    if (!ten) throw new Error("Thiếu danh mục");
    if (loai !== LOAI_THU && loai !== LOAI_CHI) throw new Error(`Loại "${loai}" không hợp lệ (phải là Thu hoặc Chi)`);
    const k = ten.toLowerCase() + "|" + loai;
    let d = theoTen.get(k);
    if (d) {
      if (hanMuc != null && capNhatHanMuc && d.han_muc !== hanMuc) {
        d = { ...d, han_muc: hanMuc, cap_nhat_luc: bay };
        theoTen.set(k, d); dmGhi.set(d.id, d); kq.han_muc_cap_nhat++;
      }
      return d;
    }
    const khacLoai = theoTen.get(ten.toLowerCase() + "|" + (loai === LOAI_THU ? LOAI_CHI : LOAI_THU));
    d = { id: taoId("dm_"), ten: khacLoai ? `${ten} (${loai})` : ten, loai, han_muc: hanMuc || 0, thu_tu: thuTu++, cap_nhat_luc: bay };
    theoTen.set(k, d); dmGhi.set(d.id, d); kq.danh_muc_moi++;
    return d;
  }

  for (const d of danhMuc) {
    try { layDanhMuc(d.ten, d.loai, docSoTien(d.han_muc ?? 0)); } catch (e) { kq.loi.push(`Danh mục "${d.ten}": ${e.message}`); }
  }

  const daCo = new Set(kho.dsGiaoDich().map(khoaTrung));
  const gdGhi = [];
  for (const g of giaoDich) {
    try {
      const loai = String(g.loai || "").trim();
      const dm = layDanhMuc(g.danh_muc, loai, null);
      const so_tien = docSoTien(g.so_tien);
      if (so_tien <= 0) throw new Error("Số tiền phải lớn hơn 0");
      const gd = {
        id: taoId("gd_"), ngay: docNgay(g.ngay), loai, danh_muc_id: dm.id,
        noi_dung: String(g.noi_dung ?? "").trim(), so_tien,
        nguoi: String(g.nguoi ?? "").trim(), hinh_thuc: String(g.hinh_thuc ?? "").trim(), ghi_chu: String(g.ghi_chu ?? "").trim(),
        nguoi_nhap: nguoiNhap, tao_luc: bay + gdGhi.length, cap_nhat_luc: bay,
      };
      const k = khoaTrung(gd);
      if (daCo.has(k)) { kq.trung++; continue; }
      daCo.add(k); gdGhi.push(gd); kq.da_nhap++;
    } catch (e) { kq.loi.push(`${g._dong ? "Dòng " + g._dong + ": " : ""}${e.message}`); }
  }
  if (dmGhi.size) await kho.ghiNhieu("danh_muc", [...dmGhi.values()]);
  if (gdGhi.length) await kho.ghiNhieu("giao_dich", gdGhi);
  return kq;
}

// ---------------------------------------------------------------- file .db của bản cũ (SQLite)
export async function docFileDbCu(file) {
  await taiScript("vendor/sql-wasm.js");
  const SQL = await window.initSqlJs({ locateFile: (f) => "vendor/" + f });
  const db = new SQL.Database(new Uint8Array(await file.arrayBuffer()));
  const bang = (sql) => {
    try {
      const r = db.exec(sql)[0];
      if (!r) return [];
      return r.values.map((v) => Object.fromEntries(r.columns.map((c, i) => [c, v[i]])));
    } catch { return null; }
  };
  const danhMuc = bang("SELECT ten, loai, han_muc FROM danh_muc ORDER BY thu_tu, id");
  const giaoDich = bang("SELECT id, ngay, loai, danh_muc, noi_dung, so_tien, nguoi, hinh_thuc, ghi_chu FROM giao_dich ORDER BY ngay, id");
  db.close();
  if (danhMuc === null || giaoDich === null) throw new Error("File này không phải dữ liệu của ứng dụng Quản lý chi tiêu bản cũ");
  return { danhMuc, giaoDich: giaoDich.map((g) => ({ ...g, _dong: "id " + g.id })) };
}

// ---------------------------------------------------------------- Excel
export async function docExcel(file) {
  const XLSX = await layXLSX();
  const wb = XLSX.read(await file.arrayBuffer(), { cellDates: true });
  const tenNhatKy = wb.SheetNames.find((n) => n.trim().toLowerCase() === "nhật ký thu chi");
  if (!tenNhatKy) throw new Error("File không có sheet 'Nhật ký thu chi'");
  const danhMuc = [];
  const tenNs = wb.SheetNames.find((n) => n.trim().toLowerCase() === "ngân sách tháng");
  if (tenNs) {
    const rows = XLSX.utils.sheet_to_json(wb.Sheets[tenNs], { header: 1, raw: true });
    let batDau = false;
    for (const r of rows) {
      const ten = r && r[0] != null ? String(r[0]).trim() : "";
      if (!ten) continue;
      if (ten === "Danh mục chi") { batDau = true; continue; }
      if (!batDau) continue;
      if (ten === "Tổng cộng") break;
      danhMuc.push({ ten, loai: LOAI_CHI, han_muc: r[1] ?? 0 });
    }
  }
  const rows = XLSX.utils.sheet_to_json(wb.Sheets[tenNhatKy], { header: 1, raw: true });
  let cot = null;
  const giaoDich = [];
  rows.forEach((r, i) => {
    if (!r) return;
    if (!cot) {
      const td = r.map((v) => (v == null ? "" : String(v).trim()));
      if (td.includes("Ngày")) {
        const vt = (t) => td.findIndex((v) => v.startsWith(t));
        cot = { ngay: vt("Ngày"), loai: vt("Loại"), danh_muc: vt("Danh mục"), noi_dung: vt("Nội dung"), so_tien: vt("Số tiền"), nguoi: vt("Người"), hinh_thuc: vt("Hình thức"), ghi_chu: vt("Ghi chú") };
      }
      return;
    }
    const lay = (k) => (cot[k] >= 0 ? r[cot[k]] : undefined);
    if (lay("ngay") == null || lay("ngay") === "" || lay("so_tien") == null || lay("so_tien") === "") return;
    giaoDich.push({ _dong: i + 1, ngay: lay("ngay"), loai: lay("loai"), danh_muc: lay("danh_muc"), noi_dung: lay("noi_dung"), so_tien: lay("so_tien"), nguoi: lay("nguoi"), hinh_thuc: lay("hinh_thuc"), ghi_chu: lay("ghi_chu") });
  });
  if (!cot) throw new Error("Không tìm thấy dòng tiêu đề (có cột 'Ngày') trong sheet 'Nhật ký thu chi'");
  return { danhMuc, giaoDich };
}

export async function xuatExcel(kho, dsGiaoDich = null) {
  const XLSX = await layXLSX();
  const dm = new Map(kho.dsDanhMuc().map((d) => [d.id, d]));
  const ds = (dsGiaoDich || kho.dsGiaoDich()).slice().sort((a, b) => (a.ngay < b.ngay ? -1 : a.ngay > b.ngay ? 1 : (a.tao_luc || 0) - (b.tao_luc || 0)));
  const [y, m, d] = homNay().split("-");
  const aoa = [["NHẬT KÝ THU CHI GIA ĐÌNH"], [`Xuất từ ứng dụng ngày ${d}/${m}/${y}`],
    ["Ngày", "Tháng", "Loại", "Danh mục", "Nội dung", "Số tiền (VNĐ)", "Người chi/nhận", "Hình thức", "Ghi chú", "Người nhập"]];
  for (const g of ds) {
    const [yy, mm, dd] = g.ngay.split("-").map(Number);
    aoa.push([new Date(yy, mm - 1, dd), `${String(mm).padStart(2, "0")}/${yy}`, g.loai, dm.get(g.danh_muc_id)?.ten || "", g.noi_dung, g.so_tien, g.nguoi, g.hinh_thuc, g.ghi_chu, g.nguoi_nhap || ""]);
  }
  const ws = XLSX.utils.aoa_to_sheet(aoa, { cellDates: true, dateNF: "dd/mm/yyyy" });
  for (let r = 3; r < aoa.length; r++) {
    const a = ws[XLSX.utils.encode_cell({ r, c: 0 })]; if (a) a.z = "dd/mm/yyyy";
    const f = ws[XLSX.utils.encode_cell({ r, c: 5 })]; if (f) f.z = "#,##0";
  }
  ws["!cols"] = [12, 9, 6, 22, 32, 16, 16, 14, 24, 16].map((w) => ({ wch: w }));

  const chi = kho.dsDanhMuc().filter((x) => x.loai === LOAI_CHI);
  const ns = XLSX.utils.aoa_to_sheet([["NGÂN SÁCH CHI TIÊU THEO THÁNG"], [], [], ["Danh mục chi", "Hạn mức (VNĐ)"],
    ...chi.map((x) => [x.ten, x.han_muc]), ["Tổng cộng", chi.reduce((a, x) => a + (x.han_muc || 0), 0)]]);
  for (let r = 4; r < 5 + chi.length; r++) { const c = ns[XLSX.utils.encode_cell({ r, c: 1 })]; if (c) c.z = "#,##0"; }
  ns["!cols"] = [{ wch: 26 }, { wch: 16 }];

  const thu = kho.dsDanhMuc().filter((x) => x.loai === LOAI_THU);
  const dmt = XLSX.utils.aoa_to_sheet([["Danh mục thu"], ...thu.map((x) => [x.ten])]);

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "Nhật ký thu chi");
  XLSX.utils.book_append_sheet(wb, ns, "Ngân sách tháng");
  XLSX.utils.book_append_sheet(wb, dmt, "Danh mục thu");
  XLSX.writeFile(wb, `ChiTieu_${y}${m}${d}.xlsx`);
}

// ---------------------------------------------------------------- sao lưu JSON
export function saoLuuJson(kho) {
  const du = { ung_dung: "QuanLyChiTieu-web", phien_ban: 1, luc: new Date().toISOString(), danh_muc: kho.dsDanhMuc(), giao_dich: kho.dsGiaoDich() };
  taiXuong(new Blob([JSON.stringify(du, null, 1)], { type: "application/json" }), `SaoLuu_ChiTieu_${homNay()}.json`);
}

/** Khôi phục: ghi lại đúng bản ghi theo mã (không xóa thứ đang có). */
export async function khoiPhucJson(kho, file) {
  const du = JSON.parse(await file.text());
  if (du.ung_dung !== "QuanLyChiTieu-web" || !Array.isArray(du.danh_muc) || !Array.isArray(du.giao_dich)) throw new Error("File không phải bản sao lưu của ứng dụng này");
  await kho.ghiNhieu("danh_muc", du.danh_muc);
  await kho.ghiNhieu("giao_dich", du.giao_dich);
  return { danh_muc: du.danh_muc.length, giao_dich: du.giao_dich.length };
}

export function taiXuong(blob, ten) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob); a.download = ten;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
