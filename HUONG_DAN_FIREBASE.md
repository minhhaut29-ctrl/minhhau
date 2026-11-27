# Bật đồng bộ cho hai vợ chồng (Firebase): làm một lần, khoảng 15 phút

Firebase là dịch vụ của Google, **miễn phí** ở mức dùng của một gia đình: mỗi ngày được ghi 20.000 lần và đọc 50.000 lần, gia đình mình chỉ dùng chưa tới 1%. Không cần nhập thẻ thanh toán.

Sau khi làm xong:
- Anh và vợ đăng nhập bằng tài khoản Google của mỗi người và cùng thấy một dữ liệu.
- Ai nhập trên máy nào thì máy kia thấy ngay khi có mạng.
- Mất mạng vẫn nhập bình thường, có mạng lại thì ứng dụng tự gửi lên.
- Chỉ hai email anh khai báo mới xem được dữ liệu. Người ngoài có đường link ứng dụng cũng không xem được.

> Giao diện Firebase thỉnh thoảng đổi chữ hoặc vị trí nút. Nếu anh không thấy đúng chữ như hướng dẫn, tìm nút có ý tương tự, hoặc chụp màn hình gửi em.

---

## Bước 1. Tạo dự án

1. Mở **https://console.firebase.google.com** và đăng nhập bằng tài khoản Google của anh.
2. Bấm **Create a project** (Tạo dự án).
3. Đặt tên, ví dụ `chi-tieu-gia-dinh`, rồi bấm **Continue**.
4. Ở màn hình hỏi Google Analytics, **tắt** đi (không cần), rồi bấm **Create project**. Chờ khoảng 30 giây, rồi bấm **Continue**.

## Bước 2. Bật đăng nhập bằng Google

1. Ở menu bên trái, chọn **Build → Authentication** (Xác thực), rồi bấm **Get started**.
2. Vào thẻ **Sign-in method**, chọn **Google**.
3. Gạt nút **Enable** sang bật. Ở ô **Project support email**, chọn email của anh.
4. Bấm **Save**.

## Bước 3. Tạo kho dữ liệu Firestore

1. Ở menu bên trái, chọn **Build → Firestore Database**, rồi bấm **Create database**.
2. Ở ô **Location** (vị trí lưu), chọn **asia-southeast1 (Singapore)** cho nhanh. Vị trí này **không đổi được** về sau.
3. Chọn **Start in production mode**, rồi bấm **Create**.

## Bước 4. Chỉ cho phép hai vợ chồng xem dữ liệu (quan trọng)

1. Trong Firestore Database, mở thẻ **Rules** (Quy tắc).
2. Xóa hết nội dung đang có, rồi dán nội dung file `firestore.rules` trong thư mục ứng dụng vào.
3. Sửa dòng có hai email mẫu thành **email Google thật của anh và của vợ**, viết thường, giữ nguyên dấu nháy đơn. Ví dụ:
   ```
   && request.auth.token.email.lower() in ['nguyenvana@gmail.com', 'tranthib@gmail.com'];
   ```
4. Bấm **Publish**.

Sau này muốn thêm người, chẳng hạn con lớn, chỉ cần thêm email vào danh sách này rồi bấm Publish.

## Bước 5. Lấy đoạn cấu hình cho ứng dụng

1. Bấm hình **bánh răng ⚙** cạnh chữ *Project Overview*, rồi chọn **Project settings**.
2. Kéo xuống phần **Your apps** và bấm biểu tượng **`</>`** (Web).
3. Ở ô **App nickname**, gõ `web`. **Không** tích ô Firebase Hosting. Bấm **Register app**.
4. Màn hình hiện một đoạn mã có chữ `const firebaseConfig = { apiKey: "...", ... };`. **Bôi đen và sao chép từ `const firebaseConfig` đến dấu `};`**.
   (Đoạn này không phải mật khẩu, lộ ra cũng không sao. Lớp bảo vệ thật là danh sách email ở Bước 4.)

## Bước 6. Khai báo địa chỉ trang web (chỉ khi đã đưa ứng dụng lên mạng)

Nếu anh mới chạy thử trên máy bằng `ChayThu.bat` (địa chỉ `localhost`) thì **bỏ qua bước này**, vì `localhost` đã được cho phép sẵn.

Khi đã đưa ứng dụng lên mạng (xem `HUONG_DAN.md`, phần C), làm thêm:
1. Vào **Authentication → Settings → Authorized domains**, rồi bấm **Add domain**.
2. Gõ tên miền của trang, không có `https://` và không có dấu `/` ở cuối. Ví dụ: `tenanh.github.io` hoặc `chitieu-nhaminh.netlify.app`.
3. Bấm **Add**.

## Bước 7. Dán cấu hình vào ứng dụng và đăng nhập

1. Mở ứng dụng, vào thẻ **Đồng bộ & dữ liệu**.
2. Dán đoạn đã sao chép ở Bước 5 vào ô **Đoạn cấu hình Firebase**. Giữ nguyên **Mã gia đình** (`gia-dinh`).
3. Bấm **Lưu cấu hình và bật đồng bộ**, rồi bấm **Đăng nhập bằng Google** và chọn tài khoản.
4. Góc trên bên phải hiện **"Đã đồng bộ"** màu xanh là xong. Dữ liệu anh đã nhập trên máy, gồm cả 25 giao dịch chuyển từ bản cũ, sẽ tự được đưa lên.
5. **Máy của vợ:** mở cùng địa chỉ ứng dụng, dán **cùng đoạn cấu hình** và **cùng mã gia đình**, rồi đăng nhập bằng Google của vợ. Dữ liệu chung sẽ hiện ra.

> Mẹo: để máy nào mở ứng dụng cũng tự có cấu hình, không phải dán lại, dán đoạn cấu hình vào file `config.js` theo hướng dẫn ghi trong file đó, rồi đưa lại lên mạng.

---

## Gặp lỗi thì làm gì

| Hiện tượng | Cách xử lý |
|---|---|
| "Tài khoản này chưa được phép xem dữ liệu gia đình" | Email đăng nhập chưa có trong Bước 4, hoặc gõ sai hay viết hoa. Sửa lại rồi bấm Publish, sau đó tải lại ứng dụng. |
| Bấm Đăng nhập thì báo lỗi `unauthorized-domain` | Chưa làm Bước 6 cho địa chỉ trang đang mở. |
| Cửa sổ đăng nhập không bật lên | Trình duyệt đang chặn cửa sổ bật lên. Cho phép pop-up với trang này rồi bấm lại. |
| "Không đọc được cấu hình" | Sao chép thiếu. Chép lại từ `const firebaseConfig` đến `};`. |
| Hai người không thấy dữ liệu của nhau | Kiểm tra hai máy dùng **cùng đoạn cấu hình** và **cùng mã gia đình**. |
