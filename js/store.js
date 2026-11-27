// Kho dữ liệu: luôn giữ một bản trong bộ nhớ, ghi xuống máy (IndexedDB)
// và, khi đã cấu hình Firebase và đăng nhập, đồng bộ lên Firestore.
// Firestore tự lưu đệm trên máy nên vẫn dùng được khi mất mạng; khi có mạng lại sẽ tự gửi lên.
import { DANH_MUC_MAC_DINH } from "./core.js";

const TEN_CSDL = "chi_tieu_gia_dinh";
const BANG = ["danh_muc", "giao_dich"];

// ---------------------------------------------------------------- IndexedDB đơn giản
function moCsdl() {
  return new Promise((ok, loi) => {
    const r = indexedDB.open(TEN_CSDL, 1);
    r.onupgradeneeded = () => { for (const b of BANG) if (!r.result.objectStoreNames.contains(b)) r.result.createObjectStore(b, { keyPath: "id" }); };
    r.onsuccess = () => ok(r.result);
    r.onerror = () => loi(r.error);
  });
}
function giaoTac(db, bang, cheDo, viec) {
  return new Promise((ok, loi) => {
    const t = db.transaction(bang, cheDo);
    const kq = viec(t.objectStore(bang));
    t.oncomplete = () => ok(kq && kq.result);
    t.onerror = () => loi(t.error);
    t.onabort = () => loi(t.error);
  });
}

class KhoMay {
  async mo() { this.db = await moCsdl(); }
  async docHet(bang) { return giaoTac(this.db, bang, "readonly", (s) => s.getAll()); }
  async ghiNhieu(bang, ds) { return giaoTac(this.db, bang, "readwrite", (s) => { for (const o of ds) s.put(o); }); }
  async xoa(bang, id) { return giaoTac(this.db, bang, "readwrite", (s) => s.delete(id)); }
  async xoaHet(bang) { return giaoTac(this.db, bang, "readwrite", (s) => s.clear()); }
}

// ---------------------------------------------------------------- Kho chung
export class Kho extends EventTarget {
  constructor() {
    super();
    this.danhMuc = new Map();
    this.giaoDich = new Map();
    this.may = new KhoMay();
    this.dam_may = null;   // { fs, maHo, api } khi đã kết nối
    this.trangThai = { cheDo: "may", choGui: false, loi: "" };
  }

  async khoiDong() {
    await this.may.mo();
    for (const o of await this.may.docHet("danh_muc")) this.danhMuc.set(o.id, o);
    for (const o of await this.may.docHet("giao_dich")) this.giaoDich.set(o.id, o);
    if (this.danhMuc.size === 0 && this.giaoDich.size === 0) {
      const bay = Date.now();
      await this.ghiNhieu("danh_muc", DANH_MUC_MAC_DINH.map((d) => ({ ...d, cap_nhat_luc: bay })), { khongDongBo: true });
    }
    this.baoThayDoi();
  }

  dsDanhMuc() { return [...this.danhMuc.values()].sort((a, b) => (a.loai === b.loai ? (a.thu_tu - b.thu_tu) || a.ten.localeCompare(b.ten, "vi") : a.loai === "Chi" ? 1 : -1)); }
  dsGiaoDich() { return [...this.giaoDich.values()]; }

  baoThayDoi() { this.dispatchEvent(new Event("thaydoi")); }
  datTrangThai(tt) { Object.assign(this.trangThai, tt); this.dispatchEvent(new Event("trangthai")); }

  _map(bang) { return bang === "danh_muc" ? this.danhMuc : this.giaoDich; }

  /** Ghi một hay nhiều bản ghi. Không chờ máy chủ, để dùng được khi mất mạng. */
  async ghiNhieu(bang, ds, { khongDongBo = false } = {}) {
    const m = this._map(bang);
    for (const o of ds) m.set(o.id, o);
    await this.may.ghiNhieu(bang, ds);
    if (this.dam_may && !khongDongBo) this.dam_may.gui(bang, ds);
    this.baoThayDoi();
  }
  ghi(bang, o) { return this.ghiNhieu(bang, [o]); }

  async xoa(bang, id) {
    this._map(bang).delete(id);
    await this.may.xoa(bang, id);
    if (this.dam_may) this.dam_may.xoa(bang, id);
    this.baoThayDoi();
  }

  // ------------------------------------------------------------ đám mây
  /** Kết nối Firestore (fs đã khởi tạo). api là mô-đun vendor/firebase.js.
   *  Trả về Promise xong khi đã nhận dữ liệu từ máy chủ lần đầu (hoặc lỗi). */
  ketNoiDamMay(api, fs, maHo) {
    this.idDamMay = { danh_muc: new Set(), giao_dich: new Set() };
    const goc = (bang) => api.collection(fs, "ho", maHo, bang);
    const kho = this;
    const daNhan = { danh_muc: false, giao_dich: false };
    const huy = [];
    this.dam_may = {
      gui(bang, ds) {
        for (let i = 0; i < ds.length; i += 400) {
          const b = api.writeBatch(fs);
          for (const o of ds.slice(i, i + 400)) b.set(api.doc(goc(bang), o.id), o);
          b.commit().catch((e) => kho.datTrangThai({ loi: thongBaoLoi(e) }));
        }
      },
      xoa(bang, id) { api.deleteDoc(api.doc(goc(bang), id)).catch((e) => kho.datTrangThai({ loi: thongBaoLoi(e) })); },
      ngat() { huy.forEach((f) => f()); },
    };
    this.datTrangThai({ cheDo: "dam_may", loi: "" });

    return new Promise((xong) => {
      for (const bang of BANG) {
        huy.push(api.onSnapshot(goc(bang), { includeMetadataChanges: true }, async (snap) => {
          const m = this._map(bang);
          const doi = [], bo = [];
          for (const c of snap.docChanges()) {
            if (c.type === "removed") { m.delete(c.doc.id); bo.push(c.doc.id); this.idDamMay[bang].delete(c.doc.id); }
            else { const o = { ...c.doc.data(), id: c.doc.id }; m.set(o.id, o); doi.push(o); this.idDamMay[bang].add(o.id); }
          }
          // Giữ bản sao trên máy giống đám mây (để mở được cả khi chưa đăng nhập)
          if (doi.length) await this.may.ghiNhieu(bang, doi);
          for (const id of bo) await this.may.xoa(bang, id);
          this.datTrangThai({ choGui: snap.metadata.hasPendingWrites });
          if (doi.length || bo.length) this.baoThayDoi();
          if (!snap.metadata.fromCache && !daNhan[bang]) {
            daNhan[bang] = true;
            if (daNhan.danh_muc && daNhan.giao_dich) xong(true);
          }
        }, (e) => { this.datTrangThai({ loi: thongBaoLoi(e) }); xong(false); }));
      }
    });
  }

  /** Các bản ghi đang có trên máy mà đám mây chưa có (vd. nhập lúc chưa đăng nhập). */
  banGhiChiCoTrenMay() {
    const kq = {};
    for (const b of BANG) kq[b] = [...this._map(b).values()].filter((o) => !this.idDamMay[b].has(o.id));
    return kq;
  }
  async boBanGhiChiCoTrenMay() {
    const ds = this.banGhiChiCoTrenMay();
    for (const b of BANG) for (const o of ds[b]) { this._map(b).delete(o.id); await this.may.xoa(b, o.id); }
    this.baoThayDoi();
  }
  dayLenDamMay() {
    const ds = this.banGhiChiCoTrenMay();
    for (const b of BANG) if (ds[b].length) this.dam_may.gui(b, ds[b]);
    return { danh_muc: ds.danh_muc.length, giao_dich: ds.giao_dich.length };
  }

  ngatDamMay() {
    if (this.dam_may) this.dam_may.ngat();
    this.dam_may = null;
    this.datTrangThai({ cheDo: "may", choGui: false, loi: "" });
  }
}

export function thongBaoLoi(e) {
  const ma = e && e.code || "";
  if (ma.includes("permission-denied")) return "Tài khoản này chưa được phép xem dữ liệu gia đình. Kiểm tra lại email trong Quy tắc (Rules) của Firestore.";
  if (ma.includes("unavailable")) return "Mất mạng, dữ liệu vẫn lưu trên máy và sẽ gửi lên khi có mạng.";
  return (e && e.message) || String(e);
}
