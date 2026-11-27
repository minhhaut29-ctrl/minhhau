// Giao diện ứng dụng Chi tiêu gia đình (bản web cài được).
import * as C from "./core.js";
import { Kho, thongBaoLoi } from "./store.js";
import * as NX from "./nhapxuat.js";
import { CAU_HINH } from "../config.js";

export const PHIEN_BAN = "2.0";
const $ = (s, goc = document) => goc.querySelector(s);
const $$ = (s, goc = document) => [...goc.querySelectorAll(s)];
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const tien = (n) => C.dinhDangTien(n) + " ₫";
const pt = (x) => (x * 100).toFixed(0) + "%";
const luuTam = {
  doc(k, md = null) { try { const v = localStorage.getItem(k); return v === null ? md : JSON.parse(v); } catch { return md; } },
  ghi(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* bỏ qua */ } },
};

const kho = new Kho();
const ui = { tab: "tong-quan", thang: C.homNay().slice(0, 7), dangSuaGd: null, dangSuaDm: null, loc: {}, nam: null };
let fb = null;
let ngayGanNhat = null; // nhớ ngày vừa nhập trong phiên, để nhập nhiều khoản cùng ngày cho nhanh

// ================================================================ khởi động
async function khoiDong() {
  $("#phien-ban").textContent = "v" + PHIEN_BAN;
  try { await kho.khoiDong(); }
  catch (e) { document.body.innerHTML = `<main><div class="khung"><h3>Không mở được dữ liệu trên máy</h3><p>${esc(e.message)}</p><p>Hãy thử mở bằng Chrome hoặc Edge, và không dùng chế độ ẩn danh.</p></div></main>`; return; }
  ganSuKien();
  kho.addEventListener("thaydoi", veLai);
  kho.addEventListener("trangthai", veTrangThai);
  window.addEventListener("online", veTrangThai);
  window.addEventListener("offline", veTrangThai);
  datLaiFormGd();
  datLaiFormDm();
  veLai();
  veTrangThai();
  khoiDongDamMay();
  dangKyServiceWorker();
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
}

function thongBao(s, ms = 3500) {
  const t = $("#thong-bao");
  t.textContent = s; t.hidden = false;
  clearTimeout(thongBao._h); thongBao._h = setTimeout(() => (t.hidden = true), ms);
}
function hopThoai(html) { $("#hop-noi-dung").innerHTML = html; $("#hop-thoai").showModal(); }

function chuyenTab(tab) {
  ui.tab = tab;
  $$(".tab button").forEach((b) => b.classList.toggle("dang-chon", b.dataset.tab === tab));
  $$(".trang").forEach((s) => (s.hidden = s.id !== tab));
  veLai();
  window.scrollTo({ top: 0 });
}

function dmTheoId() { return new Map(kho.dsDanhMuc().map((d) => [d.id, d])); }
function tenDm(id, m = dmTheoId()) { return m.get(id)?.ten || "(danh mục đã xóa)"; }
function tenToi() { return luuTam.doc("ten_toi", "") || ""; }

function veLai() {
  if (ui.tab === "tong-quan") veTongQuan();
  if (ui.tab === "giao-dich") veGiaoDich();
  if (ui.tab === "danh-muc") veDanhMuc();
  if (ui.tab === "nam") veNam();
  if (ui.tab === "cai-dat") veCaiDat();
}

// ================================================================ trạng thái lưu trữ
function veTrangThai() {
  const el = $("#trang-thai");
  const tt = kho.trangThai;
  let lop = "", chu;
  if (tt.cheDo === "may") chu = "Chỉ lưu trên máy này";
  else if (tt.loi) { lop = "loi"; chu = "Lỗi đồng bộ"; }
  else if (!navigator.onLine) { lop = "cho"; chu = tt.choGui ? "Mất mạng, chờ gửi" : "Mất mạng, vẫn dùng được"; }
  else if (tt.choGui) { lop = "cho"; chu = "Đang đồng bộ…"; }
  else { lop = "tot"; chu = "Đã đồng bộ"; }
  el.className = "trang-thai " + lop;
  el.textContent = chu;
  el.title = tt.loi || (fb?.nguoiDung ? "Đăng nhập: " + fb.nguoiDung.email : "");
  if (ui.tab === "cai-dat") veCaiDat();
}

// ================================================================ TỔNG QUAN
let bdThang = null, bdNam = null;

function veTongQuan() {
  const ds = kho.dsGiaoDich(), dm = kho.dsDanhMuc();
  $("#tq-thang").value = ui.thang;
  const th = C.tongHopThang(ds, dm, ui.thang);
  let soSanh = "Chưa có tháng trước để so sánh";
  if (th.thay_doi_chi != null) soSanh = `${th.thay_doi_chi >= 0 ? "Tăng" : "Giảm"} ${pt(Math.abs(th.thay_doi_chi))} so với tháng trước (${tien(th.chi_thang_truoc)})`;
  else if (th.chi_thang_truoc === 0) soSanh = "Tháng trước không có khoản chi";
  const the = [
    ["Tổng thu", tien(th.thu), "thu", "Lương, thưởng và các khoản thu khác"],
    ["Tổng chi", tien(th.chi), "chi", soSanh],
    ["Số dư", tien(th.so_du), th.so_du < 0 ? "chi" : "thu", th.thu ? `Đã chi ${pt(th.ty_le_chi)} số thu` : "Số âm là chi vượt thu"],
    ["So với hạn mức", th.tong_han_muc ? pt(th.pct_han_muc) : "—", th.pct_han_muc > 1 ? "chi" : "", th.tong_han_muc ? `Tổng hạn mức ${tien(th.tong_han_muc)}${th.so_vuot ? `, ${th.so_vuot} danh mục vượt` : ""}` : "Chưa đặt hạn mức"],
  ];
  $("#tq-the").innerHTML = the.map(([n, g, l, p]) => `<div class="the"><div class="nhan-the">${n}</div><div class="gia-tri ${l}">${g}</div><div class="phu">${esc(p)}</div></div>`).join("");

  const vuot = th.theo_danh_muc.filter((d) => d.vuot), gan = th.theo_danh_muc.filter((d) => d.canh_bao && !d.vuot);
  let cb = "";
  if (vuot.length) cb += `<div class="canh-bao vuot"><strong>Vượt hạn mức:</strong> ${vuot.map((d) => `${esc(d.ten)} (vượt ${tien(-d.con_lai)})`).join("; ")}</div>`;
  if (gan.length) cb += `<div class="canh-bao"><strong>Sắp chạm hoặc đã dùng hết hạn mức:</strong> ${gan.map((d) => `${esc(d.ten)} (${d.ty_le >= 1 ? "đã dùng hết" : pt(d.ty_le)})`).join("; ")}</div>`;
  if (!ds.length) cb += `<div class="canh-bao">Chưa có giao dịch nào. Vào tab <strong>Giao dịch</strong> để thêm, hoặc tab <strong>Đồng bộ &amp; dữ liệu</strong> để nhập từ bản cũ hoặc Excel.</div>`;
  $("#tq-canh-bao").innerHTML = cb;

  // danh sách chi theo danh mục (sắp theo số đã chi)
  const dong = th.theo_danh_muc.filter((d) => d.chi > 0 || d.han_muc > 0).sort((a, b) => b.chi - a.chi || b.han_muc - a.han_muc);
  $("#tq-danh-muc").innerHTML = dong.length ? dong.map((d) => {
    const ty = d.han_muc ? Math.min(1, d.ty_le) : (d.chi ? 1 : 0);
    const lop = d.vuot ? "vuot" : d.canh_bao ? "canh" : "";
    const phai = d.han_muc ? `${C.dinhDangTien(d.chi)} / ${C.dinhDangTien(d.han_muc)}<br><span class="${d.vuot ? "chi" : "phu"}">${d.vuot ? "Vượt " + C.dinhDangTien(-d.con_lai) : "Còn " + C.dinhDangTien(d.con_lai)}</span>` : `${C.dinhDangTien(d.chi)}<br><span class="phu">không đặt hạn mức</span>`;
    return `<div class="dm-dong" data-dm="${esc(d.id)}" role="button" tabindex="0"><div class="ten">${esc(d.ten)}</div><div class="so-lieu">${phai}</div><div class="thanh ${lop}"><i style="width:${(ty * 100).toFixed(1)}%"></i></div></div>`;
  }).join("") : `<p class="phu">Tháng này chưa có khoản chi.</p>`;

  // biểu đồ 12 tháng
  if (!window.Chart) return;
  const nhan = [], thu = [], chi = [];
  let t = ui.thang;
  const thangDs = [];
  for (let i = 0; i < 12; i++) { thangDs.unshift(t); t = C.thangTruoc(t); }
  for (const m of thangDs) { const x = C.tongHopThang(ds, [], m); nhan.push(C.thangHienThi(m)); thu.push(x.thu); chi.push(x.chi); }
  const mau = mauBieuDo();
  const cfg = {
    type: "bar",
    data: { labels: nhan, datasets: [{ label: "Thu", data: thu, backgroundColor: mau.thu, borderRadius: 3 }, { label: "Chi", data: chi, backgroundColor: mau.chi, borderRadius: 3 }] },
    options: tuyChonBieuDo(mau, (i) => { ui.thang = thangDs[i]; veTongQuan(); }),
  };
  if (bdThang) { bdThang.data = cfg.data; bdThang.options = cfg.options; bdThang.update(); }
  else bdThang = new Chart($("#bd-thang"), cfg);
}

function mauBieuDo() {
  const s = getComputedStyle(document.documentElement);
  return { thu: s.getPropertyValue("--thu").trim(), chi: s.getPropertyValue("--chi").trim(), chu: s.getPropertyValue("--phu").trim(), luoi: s.getPropertyValue("--vien").trim(), chinh: s.getPropertyValue("--chinh").trim() };
}
function tuyChonBieuDo(mau, khiBam) {
  return {
    responsive: true, maintainAspectRatio: false, animation: false,
    plugins: { legend: { labels: { color: mau.chu } }, tooltip: { callbacks: { label: (c) => `${c.dataset.label}: ${tien(c.parsed.y)}` } } },
    scales: { x: { ticks: { color: mau.chu }, grid: { display: false } }, y: { ticks: { color: mau.chu, callback: (v) => C.rutGon(v) }, grid: { color: mau.luoi } } },
    onClick: (_e, el) => { if (el.length && khiBam) khiBam(el[0].index); },
  };
}

function moChiTietDanhMuc(id) {
  const m = dmTheoId(), d = m.get(id);
  const ds = kho.dsGiaoDich().filter((g) => g.danh_muc_id === id && C.thangCua(g.ngay) === ui.thang).sort(C.soSanhGiaoDich);
  const tong = ds.reduce((a, g) => a + g.so_tien, 0);
  let tt = `Đã chi <strong>${tien(tong)}</strong>`;
  if (d?.han_muc) tt += `, hạn mức ${tien(d.han_muc)}, ${tong > d.han_muc ? `<span class="chi">vượt ${tien(tong - d.han_muc)}</span>` : `còn ${tien(d.han_muc - tong)}`}`;
  hopThoai(`<h3>${esc(d?.ten)} · tháng ${C.thangHienThi(ui.thang)}</h3><p>${tt}</p>
    ${ds.length ? `<div class="cuon-bang"><table class="bang"><thead><tr><th>Ngày</th><th>Nội dung</th><th class="so">Số tiền</th><th>Người</th><th>Ghi chú</th></tr></thead><tbody>
    ${ds.map((g) => `<tr data-sua="${esc(g.id)}"><td>${C.ngayHienThi(g.ngay)}</td><td>${esc(g.noi_dung)}</td><td class="so">${C.dinhDangTien(g.so_tien)}</td><td>${esc(g.nguoi)}</td><td>${esc(g.ghi_chu)}</td></tr>`).join("")}
    </tbody></table></div><p class="phu">${ds.length} khoản chi. Bấm một dòng để sửa.</p>` : `<p class="phu">Tháng này chưa có khoản chi nào trong danh mục.</p>`}
    <div class="hang-nut"><button class="nut" data-loc-dm="${esc(id)}">Xem trong tab Giao dịch</button></div>`);
}

// ================================================================ GIAO DỊCH
function luaChon(ds, chon, rong = null) {
  return (rong !== null ? `<option value="">${esc(rong)}</option>` : "") + ds.map(([v, t]) => `<option value="${esc(v)}"${v === chon ? " selected" : ""}>${esc(t)}</option>`).join("");
}

function loaiDangChon() { return $("#form-gd").querySelector("input[name=loai]:checked").value; }

function napDanhMucForm(chon) {
  const loai = loaiDangChon();
  const ds = kho.dsDanhMuc().filter((d) => d.loai === loai);
  const sel = $("#form-gd").danh_muc_id;
  const giu = chon ?? sel.value;
  sel.innerHTML = luaChon(ds.map((d) => [d.id, d.ten]), giu, "— chọn danh mục —");
  if (!ds.some((d) => d.id === giu)) sel.value = "";
}

function datLaiFormGd() {
  const f = $("#form-gd");
  ui.dangSuaGd = null;
  const loai = f.querySelector("input[name=loai]:checked")?.value || "Chi";
  f.reset();
  f.querySelector(`input[name=loai][value=${loai}]`).checked = true;
  f.ngay.value = ngayGanNhat || C.homNay();
  f.hinh_thuc.innerHTML = luaChon(C.HINH_THUC.map((h) => [h, h]), luuTam.doc("hinh_thuc_gan_nhat", "Tiền mặt"), "");
  f.nguoi.value = tenToi();
  napDanhMucForm("");
  $("#gd-tieu-de").textContent = "Thêm giao dịch";
  $("#gd-luu").textContent = "Thêm mới";
  $("#gd-xoa").hidden = true;
  $("#gd-loi").textContent = "";
  $("#gd-thong-tin").textContent = "";
  xemTruocTien(f.so_tien, $("#gd-xem-tien"), "Gõ được 150k (nghìn), 1,5tr (triệu)");
  $$("#bang-gd tr.dang-sua").forEach((r) => r.classList.remove("dang-sua"));
}

function moSuaGd(id) {
  const g = kho.giaoDich.get(id);
  if (!g) return;
  if (ui.tab !== "giao-dich") chuyenTab("giao-dich");
  const f = $("#form-gd");
  ui.dangSuaGd = id;
  f.querySelector(`input[name=loai][value=${g.loai}]`).checked = true;
  napDanhMucForm(g.danh_muc_id);
  f.ngay.value = g.ngay;
  f.so_tien.value = C.dinhDangTien(g.so_tien);
  f.noi_dung.value = g.noi_dung; f.nguoi.value = g.nguoi; f.ghi_chu.value = g.ghi_chu;
  if (g.hinh_thuc && !C.HINH_THUC.includes(g.hinh_thuc)) f.hinh_thuc.insertAdjacentHTML("beforeend", `<option>${esc(g.hinh_thuc)}</option>`);
  f.hinh_thuc.value = g.hinh_thuc || "";
  $("#gd-tieu-de").textContent = "Sửa giao dịch";
  $("#gd-luu").textContent = "Lưu thay đổi";
  $("#gd-xoa").hidden = false;
  $("#gd-loi").textContent = "";
  const tt = [];
  if (g.nguoi_nhap) tt.push("Người nhập: " + g.nguoi_nhap);
  if (g.cap_nhat_luc) tt.push("Sửa lần cuối: " + new Date(g.cap_nhat_luc).toLocaleString("vi-VN"));
  $("#gd-thong-tin").textContent = tt.join(" · ");
  xemTruocTien(f.so_tien, $("#gd-xem-tien"));
  $$("#bang-gd tbody tr").forEach((r) => r.classList.toggle("dang-sua", r.dataset.id === id));
  f.scrollIntoView({ behavior: "smooth", block: "start" });
  f.so_tien.focus();
}

function xemTruocTien(input, el, macDinh = "") {
  const v = input.value.trim();
  if (!v) { el.textContent = macDinh; el.className = "phu"; return; }
  try {
    const n = C.docSoTien(v);
    el.textContent = "= " + tien(n) + (n > 0 && n < 1000 ? " (có phải bạn quên chữ k?)" : "");
    el.className = n > 0 && n < 1000 ? "loi" : "phu";
  } catch (e) { el.textContent = e.message; el.className = "loi"; }
}

async function luuGd(ev) {
  ev.preventDefault();
  const f = $("#form-gd");
  const cu = ui.dangSuaGd ? kho.giaoDich.get(ui.dangSuaGd) : null;
  const bay = Date.now();
  try {
    const gd = C.chuanHoaGiaoDich({
      id: cu?.id || C.taoId("gd_"), ngay: f.ngay.value, loai: loaiDangChon(), danh_muc_id: f.danh_muc_id.value,
      noi_dung: f.noi_dung.value, so_tien: f.so_tien.value, nguoi: f.nguoi.value, hinh_thuc: f.hinh_thuc.value, ghi_chu: f.ghi_chu.value,
      nguoi_nhap: cu?.nguoi_nhap || nguoiNhapHienTai(), tao_luc: cu?.tao_luc || bay, cap_nhat_luc: bay,
    }, dmTheoId());
    if (cu && fb?.nguoiDung) gd.nguoi_sua = nguoiNhapHienTai();
    await kho.ghi("giao_dich", gd);
    if (!cu) ngayGanNhat = gd.ngay === C.homNay() ? null : gd.ngay;
    luuTam.ghi("hinh_thuc_gan_nhat", gd.hinh_thuc);
    thongBao(cu ? "Đã lưu thay đổi" : `Đã thêm: ${tenDm(gd.danh_muc_id)} ${tien(gd.so_tien)}`);
    const dm = gd.danh_muc_id;
    datLaiFormGd();
    if (!cu) { napDanhMucForm(dm); }
    f.so_tien.focus();
  } catch (e) { $("#gd-loi").textContent = e.message; }
}
function nguoiNhapHienTai() { return fb?.nguoiDung ? (fb.nguoiDung.displayName || fb.nguoiDung.email) : tenToi(); }

async function xoaGd() {
  const g = kho.giaoDich.get(ui.dangSuaGd);
  if (!g) return;
  if (!confirm(`Xóa giao dịch ngày ${C.ngayHienThi(g.ngay)}: ${tenDm(g.danh_muc_id)} ${tien(g.so_tien)}?`)) return;
  await kho.xoa("giao_dich", g.id);
  datLaiFormGd();
  thongBao("Đã xóa giao dịch");
}

function docBoLoc() {
  return {
    thang: $("#loc-thang").value, tu_ngay: $("#loc-tu").value, den_ngay: $("#loc-den").value, loai: $("#loc-loai").value,
    danh_muc_id: $("#loc-dm").value, nguoi: $("#loc-nguoi").value, hinh_thuc: $("#loc-ht").value, tu_khoa: $("#loc-tim").value,
  };
}

function veGiaoDich() {
  const ds = kho.dsGiaoDich(), m = dmTheoId();
  const loc = ui.loc;
  // tùy chọn của bộ lọc
  const thangCo = [...new Set(ds.map((g) => C.thangCua(g.ngay)))].sort().reverse();
  if (loc.thang && !thangCo.includes(loc.thang)) thangCo.unshift(loc.thang);
  $("#loc-thang").innerHTML = luaChon(thangCo.map((t) => [t, C.thangHienThi(t)]), loc.thang || "", "Tất cả");
  const dmLoc = kho.dsDanhMuc().filter((d) => !loc.loai || d.loai === loc.loai);
  $("#loc-dm").innerHTML = luaChon(dmLoc.map((d) => [d.id, d.ten + (loc.loai ? "" : ` (${d.loai})`)]), loc.danh_muc_id || "", "Tất cả");
  const nguoi = [...new Set(ds.map((g) => g.nguoi).filter(Boolean))].sort((a, b) => a.localeCompare(b, "vi"));
  $("#loc-nguoi").innerHTML = luaChon(nguoi.map((n) => [n, n]), loc.nguoi || "", "Tất cả");
  const ht = [...new Set([...C.HINH_THUC, ...ds.map((g) => g.hinh_thuc).filter(Boolean)])];
  $("#loc-ht").innerHTML = luaChon(ht.map((h) => [h, h]), loc.hinh_thuc || "", "Tất cả");
  $("#ds-nguoi").innerHTML = nguoi.map((n) => `<option value="${esc(n)}">`).join("");
  $("#loc-tu").value = loc.tu_ngay || ""; $("#loc-den").value = loc.den_ngay || "";
  $("#loc-loai").value = loc.loai || ""; $("#loc-tim").value = loc.tu_khoa || "";

  const kq = C.locGiaoDich(ds, loc, m);
  ui.ketQuaLoc = kq;
  const thu = kq.filter((g) => g.loai === "Thu").reduce((a, g) => a + g.so_tien, 0);
  const chi = kq.filter((g) => g.loai === "Chi").reduce((a, g) => a + g.so_tien, 0);
  const coLoc = Object.values(loc).some(Boolean);
  $("#gd-tong").innerHTML = `${kq.length} giao dịch${coLoc ? " (theo bộ lọc)" : ""} · Thu <span class="thu">${tien(thu)}</span> · Chi <span class="chi">${tien(chi)}</span> · Chênh lệch ${tien(thu - chi)}`;
  const GIOI_HAN = 500;
  $("#bang-gd tbody").innerHTML = kq.slice(0, ui.hienHet ? kq.length : GIOI_HAN).map((g) => `<tr data-id="${esc(g.id)}"${g.id === ui.dangSuaGd ? ' class="dang-sua"' : ""}>
    <td>${C.ngayHienThi(g.ngay)}</td><td><span class="nhan ${g.loai === "Thu" ? "thu" : "chi"}">${g.loai}</span></td><td>${esc(tenDm(g.danh_muc_id, m))}</td>
    <td>${esc(g.noi_dung)}</td><td class="so ${g.loai === "Thu" ? "thu" : ""}">${C.dinhDangTien(g.so_tien)}</td><td>${esc(g.nguoi)}</td><td>${esc(g.hinh_thuc)}</td><td>${esc(g.ghi_chu)}</td></tr>`).join("")
    + (kq.length > GIOI_HAN && !ui.hienHet ? `<tr><td colspan="8"><button class="nut nho" id="hien-het">Hiện thêm ${kq.length - GIOI_HAN} giao dịch</button></td></tr>` : "")
    + (!kq.length ? `<tr><td colspan="8" class="phu">${coLoc ? "Không có giao dịch khớp bộ lọc." : "Chưa có giao dịch nào."}</td></tr>` : "");
  napDanhMucForm();
}

// ================================================================ DANH MỤC
function datLaiFormDm() {
  const f = $("#form-dm");
  ui.dangSuaDm = null;
  f.reset();
  f.loai.disabled = false;
  $("#dm-khoa-loai").hidden = true;
  $("#dm-tieu-de").textContent = "Thêm danh mục";
  $("#dm-luu").textContent = "Thêm danh mục";
  $("#dm-xoa").hidden = true;
  $("#dm-loi").textContent = "";
  $("#dm-xem-tien").textContent = "";
  $$("#bang-dm tr.dang-sua").forEach((r) => r.classList.remove("dang-sua"));
}
function soGdCuaDm(id) { let n = 0; for (const g of kho.giaoDich.values()) if (g.danh_muc_id === id) n++; return n; }

function moSuaDm(id) {
  const d = kho.danhMuc.get(id); if (!d) return;
  const f = $("#form-dm");
  ui.dangSuaDm = id;
  f.ten.value = d.ten; f.loai.value = d.loai; f.han_muc.value = d.han_muc ? C.dinhDangTien(d.han_muc) : "";
  const n = soGdCuaDm(id);
  f.loai.disabled = n > 0;
  $("#dm-khoa-loai").hidden = !n;
  $("#dm-khoa-loai").textContent = n ? `Đã có ${n} giao dịch nên không đổi được loại ${d.loai}. Muốn đổi, hãy tạo danh mục mới rồi sửa các giao dịch sang danh mục đó.` : "";
  $("#dm-tieu-de").textContent = "Sửa danh mục";
  $("#dm-luu").textContent = "Lưu thay đổi";
  $("#dm-xoa").hidden = false;
  $("#dm-loi").textContent = "";
  xemTruocTien(f.han_muc, $("#dm-xem-tien"));
  $$("#bang-dm tbody tr").forEach((r) => r.classList.toggle("dang-sua", r.dataset.id === id));
  f.scrollIntoView({ behavior: "smooth", block: "start" });
}

async function luuDm(ev) {
  ev.preventDefault();
  const f = $("#form-dm");
  try {
    const ten = f.ten.value.trim();
    if (!ten) throw new Error("Tên danh mục không được để trống");
    const cu = ui.dangSuaDm ? kho.danhMuc.get(ui.dangSuaDm) : null;
    const loai = cu && soGdCuaDm(cu.id) ? cu.loai : f.loai.value;
    if (kho.dsDanhMuc().some((d) => d.id !== cu?.id && d.ten.toLowerCase() === ten.toLowerCase())) throw new Error(`Danh mục "${ten}" đã có`);
    const han_muc = C.docSoTien(f.han_muc.value);
    if (cu && cu.loai !== loai && soGdCuaDm(cu.id)) throw new Error("Danh mục đã có giao dịch, không đổi được loại");
    const thu_tu = cu?.thu_tu ?? Math.max(0, ...kho.dsDanhMuc().map((d) => d.thu_tu || 0)) + 1;
    await kho.ghi("danh_muc", { id: cu?.id || C.taoId("dm_"), ten, loai, han_muc: loai === "Thu" ? 0 : han_muc, thu_tu, cap_nhat_luc: Date.now() });
    thongBao(cu ? "Đã lưu danh mục" : "Đã thêm danh mục " + ten);
    datLaiFormDm();
  } catch (e) { $("#dm-loi").textContent = e.message; }
}

async function xoaDm() {
  const d = kho.danhMuc.get(ui.dangSuaDm); if (!d) return;
  const n = soGdCuaDm(d.id);
  if (n) { $("#dm-loi").textContent = `Danh mục "${d.ten}" đang có ${n} giao dịch, không xóa được. Hãy chuyển các giao dịch sang danh mục khác trước.`; return; }
  if (!confirm(`Xóa danh mục "${d.ten}"?`)) return;
  await kho.xoa("danh_muc", d.id);
  datLaiFormDm();
  thongBao("Đã xóa danh mục");
}

function veDanhMuc() {
  const dem = new Map();
  for (const g of kho.giaoDich.values()) dem.set(g.danh_muc_id, (dem.get(g.danh_muc_id) || 0) + 1);
  const ds = kho.dsDanhMuc();
  $("#bang-dm tbody").innerHTML = ds.map((d) => `<tr data-id="${esc(d.id)}"${d.id === ui.dangSuaDm ? ' class="dang-sua"' : ""}><td>${esc(d.ten)}</td><td><span class="nhan ${d.loai === "Thu" ? "thu" : "chi"}">${d.loai}</span></td>
    <td class="so">${d.loai === "Chi" ? (d.han_muc ? C.dinhDangTien(d.han_muc) : '<span class="phu">không giới hạn</span>') : ""}</td><td class="so">${dem.get(d.id) || ""}</td></tr>`).join("");
  const hm = ds.filter((d) => d.loai === "Chi").reduce((a, d) => a + (d.han_muc || 0), 0);
  $("#dm-tong").textContent = `${ds.length} danh mục · Tổng hạn mức chi mỗi tháng: ${tien(hm)}`;
}

// ================================================================ NĂM
function veNam() {
  const ds = kho.dsGiaoDich();
  const namCo = new Set(ds.map((g) => +g.ngay.slice(0, 4)));
  namCo.add(new Date().getFullYear());
  const dsNam = [...namCo].sort((a, b) => b - a);
  if (!ui.nam) ui.nam = +ui.thang.slice(0, 4);
  $("#nam-chon").innerHTML = dsNam.map((n) => `<option${n === ui.nam ? " selected" : ""}>${n}</option>`).join("");
  const { dong, ca_nam } = C.tongHopNam(ds, ui.nam);
  const hang = (t, d, lop = "") => `<tr ${lop}><td>${t}</td><td class="so thu">${C.dinhDangTien(d.thu)}</td><td class="so chi">${C.dinhDangTien(d.chi)}</td><td class="so ${d.so_du < 0 ? "chi" : ""}">${C.dinhDangTien(d.so_du)}</td><td class="so ${d.luy_ke < 0 ? "chi" : ""}">${C.dinhDangTien(d.luy_ke)}</td><td class="so">${d.thu ? pt(d.ty_le_chi) : "—"}</td></tr>`;
  $("#bang-nam tbody").innerHTML = dong.map((d) => hang("Tháng " + C.thangHienThi(d.thang), d, `data-thang="${d.thang}"`)).join("");
  $("#bang-nam tfoot").innerHTML = hang("Cả năm", ca_nam);
  if (!window.Chart) return;
  const mau = mauBieuDo();
  const cfg = {
    data: { labels: dong.map((d) => "T" + +d.thang.slice(5)), datasets: [
      { type: "bar", label: "Thu", data: dong.map((d) => d.thu), backgroundColor: mau.thu, borderRadius: 3, order: 2 },
      { type: "bar", label: "Chi", data: dong.map((d) => d.chi), backgroundColor: mau.chi, borderRadius: 3, order: 2 },
      { type: "line", label: "Số dư lũy kế", data: dong.map((d) => d.luy_ke), borderColor: mau.chinh, backgroundColor: mau.chinh, tension: .25, pointRadius: 3, order: 1 },
    ] },
    options: tuyChonBieuDo(mau, (i) => { ui.thang = dong[i].thang; chuyenTab("tong-quan"); }),
  };
  if (bdNam) { bdNam.data = cfg.data; bdNam.options = cfg.options; bdNam.update(); }
  else bdNam = new Chart($("#bd-nam"), cfg);
}

// ================================================================ CÀI ĐẶT & ĐỒNG BỘ
function layCauHinh() {
  const luu = luuTam.doc("cau_hinh_firebase", null);
  return { firebase: luu || CAU_HINH.firebase || null, tuFile: !luu && !!CAU_HINH.firebase, maHo: luuTam.doc("ma_ho", null) || CAU_HINH.maHo || "gia-dinh" };
}

function veCaiDat() {
  $("#ten-toi").value = luuTam.doc("ten_toi", "") || "";
  const ch = layCauHinh();
  const tt = kho.trangThai;
  let h = "";
  if (!ch.firebase) {
    h = `<p>Hiện dữ liệu <strong>chỉ lưu trên máy này</strong>. Vẫn dùng đầy đủ chức năng, kể cả khi mất mạng.</p>
      <p>Để anh/chị và vợ/chồng cùng nhập và thấy chung một dữ liệu, cần tạo một dự án Firebase miễn phí (làm một lần, khoảng 15 phút) theo file <code>HUONG_DAN_FIREBASE.md</code>, rồi dán đoạn cấu hình vào ô dưới.</p>
      <label>Đoạn cấu hình Firebase (firebaseConfig)<textarea id="o-cau-hinh" rows="6" placeholder='const firebaseConfig = {\n  apiKey: "...",\n  authDomain: "...",\n  projectId: "...",\n  ...\n};'></textarea></label>
      <label>Mã gia đình <input id="o-ma-ho" value="${esc(ch.maHo)}"><small class="phu">Hai người phải dùng cùng một mã. Để nguyên nếu không chắc.</small></label>
      <p id="loi-cau-hinh" class="loi"></p>
      <button class="nut chinh" id="luu-cau-hinh">Lưu cấu hình và bật đồng bộ</button>`;
  } else if (!fb || !fb.nguoiDung) {
    h = `<p>Đã có cấu hình Firebase (dự án <code>${esc(ch.firebase.projectId)}</code>, mã gia đình <code>${esc(ch.maHo)}</code>).</p>
      <p>Đăng nhập bằng tài khoản Google để đồng bộ. Mỗi người dùng tài khoản Google của mình; tài khoản phải có tên trong danh sách được phép (bước 5 của hướng dẫn).</p>
      <button class="nut chinh" id="dang-nhap" ${fb ? "" : "disabled"}>${fb ? "Đăng nhập bằng Google" : "Đang tải…"}</button>
      ${kho.trangThai.loi ? `<p class="loi">${esc(kho.trangThai.loi)}</p>` : ""}
      ${ch.tuFile ? "" : `<p><button class="nut nho" id="xoa-cau-hinh">Gỡ cấu hình (quay về chỉ lưu trên máy)</button></p>`}`;
  } else {
    const u = fb.nguoiDung;
    h = `<p>Đang đăng nhập: <strong>${esc(u.displayName || "")}</strong> (${esc(u.email)})</p>
      <p>Trạng thái: <strong>${esc($("#trang-thai").textContent)}</strong>${tt.loi ? `<br><span class="loi">${esc(tt.loi)}</span>` : ""}</p>
      <p class="phu">Dự án <code>${esc(ch.firebase.projectId)}</code> · mã gia đình <code>${esc(ch.maHo)}</code>. Khi mất mạng vẫn nhập bình thường, có mạng lại sẽ tự gửi lên.</p>
      <button class="nut" id="dang-xuat">Đăng xuất</button>`;
  }
  const dongBo = $("#dong-bo");
  if (dongBo.dataset.html !== h) { dongBo.innerHTML = h; dongBo.dataset.html = h; }
  const sg = kho.giaoDich.size, sd = kho.danhMuc.size;
  $("#thong-ke-du-lieu").textContent = `Hiện có ${sg} giao dịch, ${sd} danh mục.`;
}

async function khoiDongDamMay() {
  const ch = layCauHinh();
  if (!ch.firebase) return;
  try {
    const api = await import("../vendor/firebase.js");
    const app = api.initializeApp(ch.firebase);
    const auth = api.getAuth(app);
    const fs = api.initializeFirestore(app, { localCache: api.persistentLocalCache({ tabManager: api.persistentMultipleTabManager() }) });
    // Chỉ dùng khi kiểm thử trên máy lập trình (localhost + cờ dung_emulator)
    if (location.hostname === "localhost" && luuTam.doc("dung_emulator", false)) {
      api.connectAuthEmulator(auth, "http://localhost:9099", { disableWarnings: true });
      api.connectFirestoreEmulator(fs, "localhost", 8080);
      window.__kiemThu = { dangNhapGia: (email, ten) => api.signInWithCredential(auth, api.GoogleAuthProvider.credential(JSON.stringify({ sub: email, email, email_verified: true, name: ten }))) };
    }
    fb = { api, app, auth, fs, nguoiDung: null };
    api.getRedirectResult(auth).catch((e) => kho.datTrangThai({ loi: thongBaoLoi(e) }));
    api.onAuthStateChanged(auth, async (user) => {
      fb.nguoiDung = user;
      if (!user) { kho.ngatDamMay(); veCaiDat(); return; }
      const daCoMay = kho.giaoDich.size;
      const ok = await kho.ketNoiDamMay(api, fs, ch.maHo);
      veCaiDat();
      if (ok) dongBoLanDau(ch, daCoMay);
    });
  } catch (e) {
    kho.datTrangThai({ cheDo: "may", loi: "Không khởi động được Firebase: " + thongBaoLoi(e) });
  }
  veCaiDat();
}

/** Lần đầu máy này kết nối: đưa dữ liệu đã nhập trên máy (chưa có trên đám mây) lên. */
function dongBoLanDau(ch, _daCoMay) {
  const khoa = "da_dong_bo_" + ch.firebase.projectId + "_" + ch.maHo;
  const conLai = kho.banGhiChiCoTrenMay();
  const n = conLai.giao_dich.length, d = conLai.danh_muc.length;
  if (!n && !d) { luuTam.ghi(khoa, true); return; }
  if (!luuTam.doc(khoa, false)) {
    const kq = kho.dayLenDamMay();
    luuTam.ghi(khoa, true);
    if (kq.giao_dich) thongBao(`Đã đưa ${kq.giao_dich} giao dịch trên máy này lên dữ liệu chung`, 6000);
  } else {
    // Máy đã đồng bộ trước đây: bản ghi không còn trên đám mây là do người kia đã xóa
    kho.boBanGhiChiCoTrenMay();
  }
}

async function luuCauHinh() {
  try {
    const cfg = C.docCauHinhFirebase($("#o-cau-hinh").value);
    const maHo = ($("#o-ma-ho").value || "gia-dinh").trim().toLowerCase().replace(/[^a-z0-9-]/g, "-");
    luuTam.ghi("cau_hinh_firebase", cfg);
    luuTam.ghi("ma_ho", maHo);
    thongBao("Đã lưu cấu hình, đang khởi động đồng bộ…");
    await khoiDongDamMay();
  } catch (e) { $("#loi-cau-hinh").textContent = e.message; }
}

async function dangNhap() {
  const { api, auth } = fb;
  const nhaCC = new api.GoogleAuthProvider();
  nhaCC.setCustomParameters({ prompt: "select_account" });
  try { await api.signInWithPopup(auth, nhaCC); }
  catch (e) {
    if (String(e.code).includes("popup-blocked") || String(e.code).includes("operation-not-supported")) await api.signInWithRedirect(auth, nhaCC);
    else if (!String(e.code).includes("popup-closed")) kho.datTrangThai({ loi: thongBaoLoi(e) });
  }
}

// ================================================================ nhập/xuất
async function nhapFile(loai, file) {
  const out = $("#ket-qua-nhap");
  out.innerHTML = `<p class="phu">Đang đọc ${esc(file.name)}…</p>`;
  try {
    if (loai === "json") {
      const kq = await NX.khoiPhucJson(kho, file);
      out.innerHTML = `<div class="canh-bao">Đã khôi phục ${kq.giao_dich} giao dịch, ${kq.danh_muc} danh mục.</div>`;
      return;
    }
    const du = loai === "db" ? await NX.docFileDbCu(file) : await NX.docExcel(file);
    const kq = await NX.gopVaoKho(kho, du, { nguoiNhap: nguoiNhapHienTai() });
    out.innerHTML = `<div class="canh-bao">
      <strong>Đã nhập từ ${esc(file.name)}</strong><br>
      Trong file: ${du.giaoDich.length} giao dịch, ${du.danhMuc.length} danh mục.<br>
      Đã thêm ${kq.da_nhap} giao dịch · bỏ qua ${kq.trung} giao dịch đã có · ${kq.danh_muc_moi} danh mục mới · cập nhật hạn mức ${kq.han_muc_cap_nhat} danh mục.
      ${kq.loi.length ? `<br><span class="chi">${kq.loi.length} dòng lỗi không nhập được:</span><ul>${kq.loi.slice(0, 30).map((l) => `<li>${esc(l)}</li>`).join("")}</ul>` : ""}</div>`;
  } catch (e) { out.innerHTML = `<p class="loi">${esc(e.message)}</p>`; }
}

// ================================================================ sự kiện
function ganSuKien() {
  $$(".tab button").forEach((b) => b.addEventListener("click", () => chuyenTab(b.dataset.tab)));
  $("#tq-thang").addEventListener("change", (e) => { if (e.target.value) { ui.thang = e.target.value; ui.nam = +ui.thang.slice(0, 4); veTongQuan(); } });
  $("#tq-danh-muc").addEventListener("click", (e) => { const d = e.target.closest("[data-dm]"); if (d) moChiTietDanhMuc(d.dataset.dm); });
  $("#tq-danh-muc").addEventListener("keydown", (e) => { const d = e.target.closest("[data-dm]"); if (d && e.key === "Enter") moChiTietDanhMuc(d.dataset.dm); });
  $("#hop-thoai").addEventListener("click", (e) => {
    const s = e.target.closest("[data-sua]");
    if (s) { $("#hop-thoai").close(); moSuaGd(s.dataset.sua); }
    const l = e.target.closest("[data-loc-dm]");
    if (l) { $("#hop-thoai").close(); ui.loc = { thang: ui.thang, loai: "Chi", danh_muc_id: l.dataset.locDm }; chuyenTab("giao-dich"); }
  });

  const f = $("#form-gd");
  f.addEventListener("submit", luuGd);
  $$("input[name=loai]", f).forEach((r) => r.addEventListener("change", () => napDanhMucForm("")));
  $("#gd-hom-nay").addEventListener("click", () => { f.ngay.value = C.homNay(); ngayGanNhat = null; });
  f.so_tien.addEventListener("input", () => xemTruocTien(f.so_tien, $("#gd-xem-tien"), "Gõ được 150k (nghìn), 1,5tr (triệu)"));
  f.so_tien.addEventListener("blur", () => { try { const n = C.docSoTien(f.so_tien.value); if (n) f.so_tien.value = C.dinhDangTien(n); } catch { /* giữ nguyên để báo lỗi */ } });
  $("#gd-moi").addEventListener("click", datLaiFormGd);
  $("#gd-xoa").addEventListener("click", xoaGd);
  $("#bang-gd tbody").addEventListener("click", (e) => {
    if (e.target.id === "hien-het") { ui.hienHet = true; veGiaoDich(); return; }
    const r = e.target.closest("tr[data-id]"); if (r) moSuaGd(r.dataset.id);
  });
  const capNhatLoc = () => { ui.loc = docBoLoc(); ui.hienHet = false; veGiaoDich(); };
  ["#loc-thang", "#loc-tu", "#loc-den", "#loc-loai", "#loc-dm", "#loc-nguoi", "#loc-ht"].forEach((s) => $(s).addEventListener("change", () => {
    if (s === "#loc-loai") $("#loc-dm").value = "";
    if ((s === "#loc-tu" || s === "#loc-den") && ($("#loc-tu").value || $("#loc-den").value)) $("#loc-thang").value = "";
    if (s === "#loc-thang" && $("#loc-thang").value) { $("#loc-tu").value = ""; $("#loc-den").value = ""; }
    capNhatLoc();
  }));
  let hTim; $("#loc-tim").addEventListener("input", () => { clearTimeout(hTim); hTim = setTimeout(capNhatLoc, 200); });
  $("#loc-xoa").addEventListener("click", () => { ui.loc = {}; veGiaoDich(); });
  $("#loc-xuat").addEventListener("click", () => NX.xuatExcel(kho, ui.ketQuaLoc).catch((e) => thongBao(e.message)));

  const fd = $("#form-dm");
  fd.addEventListener("submit", luuDm);
  $("#dm-moi").addEventListener("click", datLaiFormDm);
  $("#dm-xoa").addEventListener("click", xoaDm);
  fd.han_muc.addEventListener("input", () => xemTruocTien(fd.han_muc, $("#dm-xem-tien")));
  $("#bang-dm tbody").addEventListener("click", (e) => { const r = e.target.closest("tr[data-id]"); if (r) moSuaDm(r.dataset.id); });

  $("#nam-chon").addEventListener("change", (e) => { ui.nam = +e.target.value; veNam(); });
  $("#bang-nam tbody").addEventListener("click", (e) => { const r = e.target.closest("tr[data-thang]"); if (r) { ui.thang = r.dataset.thang; chuyenTab("tong-quan"); } });

  $("#luu-ten").addEventListener("click", () => { luuTam.ghi("ten_toi", $("#ten-toi").value.trim()); thongBao("Đã lưu tên"); if (!ui.dangSuaGd) $("#form-gd").nguoi.value = tenToi(); });
  for (const [id, loai] of [["#nhap-db", "db"], ["#nhap-excel", "excel"], ["#nhap-json", "json"]]) {
    $(id).addEventListener("change", (e) => { const file = e.target.files[0]; e.target.value = ""; if (file) nhapFile(loai, file); });
  }
  $("#xuat-excel").addEventListener("click", () => NX.xuatExcel(kho).catch((e) => thongBao(e.message)));
  $("#sao-luu").addEventListener("click", () => NX.saoLuuJson(kho));
  $("#dong-bo").addEventListener("click", (e) => {
    if (e.target.id === "luu-cau-hinh") luuCauHinh();
    if (e.target.id === "dang-nhap") dangNhap();
    if (e.target.id === "dang-xuat" && confirm("Đăng xuất? Dữ liệu vẫn còn trên đám mây, đăng nhập lại là thấy.")) fb.api.signOut(fb.auth);
    if (e.target.id === "xoa-cau-hinh" && confirm("Gỡ cấu hình Firebase trên máy này?")) { localStorage.removeItem("cau_hinh_firebase"); location.reload(); }
  });

  // Phím tắt: Esc để nhập lại
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !$("#hop-thoai").open) { if (ui.tab === "giao-dich") datLaiFormGd(); if (ui.tab === "danh-muc") datLaiFormDm(); }
  });
  // Đổi giao diện sáng/tối thì vẽ lại biểu đồ
  matchMedia("(prefers-color-scheme: dark)").addEventListener("change", () => { bdThang?.destroy(); bdNam?.destroy(); bdThang = bdNam = null; veLai(); });
  window.addEventListener("load", () => veLai()); // Chart.js tải xong
}

// ================================================================ cài đặt ứng dụng (PWA)
function dangKyServiceWorker() {
  if ("serviceWorker" in navigator && location.protocol !== "file:") {
    navigator.serviceWorker.register("sw.js").then((reg) => {
      reg.addEventListener("updatefound", () => {
        const sw = reg.installing;
        sw?.addEventListener("statechange", () => {
          if (sw.state === "installed" && navigator.serviceWorker.controller) thongBao("Có bản cập nhật mới. Đóng và mở lại ứng dụng để dùng bản mới.", 8000);
        });
      });
    }).catch(() => {});
  }
  let suKienCai = null;
  window.addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); suKienCai = e; $("#nut-cai-dat-app").hidden = false; });
  $("#nut-cai-dat-app").addEventListener("click", async () => { if (!suKienCai) return; suKienCai.prompt(); await suKienCai.userChoice; suKienCai = null; $("#nut-cai-dat-app").hidden = true; });
  window.addEventListener("appinstalled", () => { $("#nut-cai-dat-app").hidden = true; thongBao("Đã cài ứng dụng. Có thể mở từ màn hình Desktop hoặc menu Start."); });
}

khoiDong();
