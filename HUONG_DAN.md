# Chi tiêu gia đình, bản web 2.0: hướng dẫn sử dụng

Bản 2.0 viết lại ứng dụng cũ (Python/Tkinter) thành **ứng dụng web cài được (PWA)**:
- Mở bằng Chrome hoặc Edge, rồi **cài như phần mềm**: có biểu tượng trên Desktop, mở ra thành cửa sổ riêng.
- **Dùng được khi mất mạng.** Dữ liệu lưu ngay trên máy.
- **Hai vợ chồng cùng nhập, cùng xem** khi bật đồng bộ Firebase (xem `HUONG_DAN_FIREBASE.md`).
- Sau này mở trên điện thoại cũng được, cùng địa chỉ, cùng dữ liệu.

Bản cũ (`QuanLyChiTieu.exe` và `chi_tieu.db` trên Desktop) **không bị sửa hay xóa**. Anh cứ giữ lại làm bản dự phòng.

---

## A. Chạy thử ngay trên máy (5 phút)

1. Bấm đúp **`ChayThu.bat`** trong thư mục này. Một cửa sổ đen hiện ra (cứ để mở), và trình duyệt tự mở trang `http://localhost:8123`.
   - Nên dùng **Chrome hoặc Edge**.
   - Nếu báo không tìm thấy Python: máy đã cài Python cho bản cũ thì thường không gặp lỗi này. Nếu vẫn gặp, chuyển sang phần C để đưa ứng dụng lên mạng.
2. Chuyển dữ liệu cũ: vào thẻ **Đồng bộ & dữ liệu**, bấm **Nhập từ file chi_tieu.db**, rồi chọn file `C:\Users\MINH HAU\Desktop\chi_tieu.db` (file cạnh `QuanLyChiTieu.exe`).
   - Ứng dụng báo số giao dịch và danh mục đã nhập. Nhập lại lần nữa cũng **không bị nhân đôi**, vì khoản nào trùng hệt sẽ tự bỏ qua.
3. Vào thẻ **Đồng bộ & dữ liệu**, mục **Tên của tôi**, ghi `Chồng` rồi bấm Lưu. Dữ liệu cũ đang ghi người là "Chồng" và "Vợ", nên ghi giống vậy để lọc theo người cho đúng.

> Lưu ý: dữ liệu gắn với **địa chỉ trang**. Trang `localhost:8123` và trang trên mạng (phần C) là hai kho riêng trên máy. Khi đã bật đồng bộ thì không cần để ý chuyện này, vì cả hai cùng lấy dữ liệu từ Firebase. Nếu chưa bật đồng bộ mà muốn chuyển, dùng **Tải bản sao lưu (.json)** ở trang này, rồi **Khôi phục** ở trang kia.

## B. Cài thành phần mềm trên máy

Khi đang mở ứng dụng trong Chrome hoặc Edge:
- Bấm nút **Cài ứng dụng** ở góc trên. Nếu không thấy nút, bấm biểu tượng ⊕ hoặc màn hình có mũi tên ở cuối thanh địa chỉ, rồi chọn **Cài đặt / Install**.
- Từ đó mở ứng dụng bằng biểu tượng **Chi tiêu** trên Desktop hoặc trong menu Start.

## C. Đưa lên mạng để vợ và điện thoại cùng dùng

Muốn máy khác dùng được thì ứng dụng cần một địa chỉ web `https://...`. Có hai cách miễn phí:

| | **GitHub Pages** (khuyên dùng) | **Netlify Drop** |
|---|---|---|
| Cách làm | Tạo tài khoản GitHub, tạo kho mã, tải thư mục lên | Kéo thả thư mục vào trang web |
| Ưu điểm | Kết nối GitHub với Claude thì **em đẩy bản cập nhật lên được ngay**, anh không phải làm gì | Nhanh nhất, khoảng 3 phút |
| Nhược điểm | Lần đầu mất khoảng 15 phút | Mỗi lần cập nhật anh phải tự kéo thả lại |
| Địa chỉ | `tenanh.github.io/chi-tieu` | `ten-tu-dat.netlify.app` |

**Cách 1: GitHub Pages**
1. Tạo tài khoản tại https://github.com, rồi bấm **New repository**. Đặt tên `chi-tieu`, chọn **Public**, rồi bấm **Create repository**.
2. Báo em tên kho này, đồng thời kết nối GitHub với Claude. Em sẽ đưa mã lên và bật trang web giúp anh.
   Nếu muốn tự làm: bấm **uploading an existing file**, kéo **toàn bộ nội dung** thư mục `web_pwa` vào, rồi bấm **Commit**. Sau đó vào **Settings → Pages**, chọn Branch `main` và thư mục `/ (root)`, rồi bấm **Save**. Đợi khoảng 1 phút là có địa chỉ.

**Cách 2: Netlify Drop**
1. Vào https://app.netlify.com/drop và đăng ký tài khoản miễn phí (đăng nhập bằng Google được).
2. Kéo **thư mục `web_pwa`** thả vào khung trên trang. Xong sẽ có địa chỉ dạng `https://xxx.netlify.app`. Có thể đổi tên trong **Site configuration → Change site name**.
3. Khi có bản cập nhật: vào trang site trên Netlify, mở thẻ **Deploys**, rồi kéo thả thư mục mới vào.

Có địa chỉ web rồi, nhớ làm **Bước 6 trong `HUONG_DAN_FIREBASE.md`**, tức là thêm tên miền đó vào Firebase.

---

## Cách dùng hằng ngày

**Thẻ Giao dịch**
- Chọn **Khoản chi** hoặc **Khoản thu**, nhập số tiền, chọn danh mục, rồi bấm **Thêm mới** (hoặc Enter).
- Số tiền gõ nhanh được, dòng nhỏ bên dưới cho xem trước số sẽ lưu:

  | Gõ | Lưu thành |
  |---|---|
  | `150000`, `150.000`, `150,000` | 150.000 ₫ |
  | `150k` | 150.000 ₫ |
  | `1,5tr` hoặc `1.5tr` hoặc `1,5 triệu` | 1.500.000 ₫ |
  | `12,5k` | 12.500 ₫ |
  | `12,5` (có phần lẻ mà không ghi đơn vị) | báo lỗi, hỏi anh muốn nghìn hay triệu |

- Bấm một dòng trong bảng để **sửa hoặc xóa**. Bấm **Nhập lại** (hoặc phím Esc) để quay về thêm mới.
- **Bộ lọc**: lọc theo tháng, khoảng ngày, loại, danh mục, người, hình thức, hoặc gõ chữ để tìm. Dòng tổng cho biết tổng thu, tổng chi theo bộ lọc. Bấm **Xuất danh sách này ra Excel** để lấy đúng những dòng đang lọc.

**Thẻ Tổng quan**: tổng thu, tổng chi, số dư, mức dùng hạn mức của tháng; cảnh báo danh mục vượt hạn mức hoặc đã dùng từ 80%; biểu đồ 12 tháng. **Bấm vào một danh mục** để xem từng khoản chi của danh mục đó, rồi bấm một khoản để sửa.

**Thẻ Danh mục & hạn mức**: thêm, sửa, xóa danh mục và đặt hạn mức chi mỗi tháng. Đổi tên danh mục thì giao dịch cũ tự hiện tên mới. Danh mục đã có giao dịch thì **không đổi được loại Thu/Chi** và không xóa được, để số liệu không bị sai.

**Thẻ Tổng hợp năm**: bảng 12 tháng gồm thu, chi, số dư, số dư lũy kế, tỷ lệ chi trên thu, kèm biểu đồ. Bấm một tháng để xem tổng quan tháng đó.

**Thẻ Đồng bộ & dữ liệu**
- Bật đồng bộ hai người (xem `HUONG_DAN_FIREBASE.md`).
- Nhập dữ liệu từ file `chi_tieu.db` cũ, từ Excel hoặc Google Trang tính (cùng mẫu với bản cũ), hoặc từ bản sao lưu.
- Xuất toàn bộ ra Excel. **Tải bản sao lưu (.json) mỗi tháng một lần** để cất giữ.

**Biểu tượng trạng thái** ở góc trên bên phải:
- *Chỉ lưu trên máy này*: chưa bật đồng bộ.
- *Đã đồng bộ* (xanh): dữ liệu đã lên Firebase.
- *Mất mạng, chờ gửi* (vàng): vẫn nhập bình thường, có mạng lại sẽ tự gửi lên.
- *Lỗi đồng bộ* (đỏ): rê chuột vào để xem lý do, rồi tra bảng lỗi trong `HUONG_DAN_FIREBASE.md`.

---

## Đã sửa so với bản cũ

1. Gõ `12,5` bản cũ lưu thành **125 ₫**, gõ `1.5tr` lưu thành **15 ₫**. Bản mới hiểu đúng đơn vị k, tr, tỷ, và báo lỗi khi số có phần lẻ mà không ghi đơn vị, thay vì tự đoán.
2. Bản cũ cho đổi loại Thu/Chi của danh mục đã có giao dịch, làm số liệu mâu thuẫn. Bản mới khóa việc này.
3. Giao dịch giờ gắn với **mã** danh mục thay vì tên, nên đổi tên danh mục không làm lệch dữ liệu.
4. Thêm: dùng khi mất mạng, đồng bộ hai người, ghi lại ai nhập và lúc sửa gần nhất, dùng được trên điện thoại.

## Thư mục gồm những gì

| File / thư mục | Dùng để |
|---|---|
| `index.html`, `style.css`, `js/` | Ứng dụng |
| `vendor/` | Thư viện kèm sẵn (biểu đồ, Excel, Firebase, đọc file .db), để chạy được khi mất mạng |
| `config.js` | Chỗ dán cấu hình Firebase (tùy chọn) |
| `firestore.rules` | Quy tắc bảo mật, dán vào Firebase (Bước 4) |
| `sw.js`, `manifest.webmanifest`, `icons/` | Phần giúp cài đặt và chạy khi mất mạng |
| `ChayThu.bat` | Chạy thử trên máy |
