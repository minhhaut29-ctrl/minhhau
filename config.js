// CẤU HÌNH ĐỒNG BỘ (tùy chọn)
// Cách 1 (dễ nhất): để nguyên file này, vào tab "Đồng bộ & dữ liệu" trong ứng dụng và dán đoạn cấu hình.
// Cách 2: dán cấu hình Firebase vào đây (thay null), thì mọi máy mở ứng dụng sẽ tự có, không cần dán lại.
//   firebase: { apiKey: "...", authDomain: "...", projectId: "...", storageBucket: "...", messagingSenderId: "...", appId: "..." },
export const CAU_HINH = {
  firebase: {
    apiKey: "AIzaSyCPEi-0u3slI4PtCucojm9yKo2qPbOWUC4",
    authDomain: "chi-tieu-gia-dinh-eaf69.firebaseapp.com",
    projectId: "chi-tieu-gia-dinh-eaf69",
    storageBucket: "chi-tieu-gia-dinh-eaf69.firebasestorage.app",
    messagingSenderId: "281485421919",
    appId: "1:281485421919:web:dfdf263fc51ed4de049aea",
    measurementId: "G-5QJ9CZM30W"
  },
  maHo: "gia-dinh", // mã gia đình: hai người phải dùng cùng một mã
};
