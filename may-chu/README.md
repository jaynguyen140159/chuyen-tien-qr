# Máy chủ nhận tiền (SePay)

Khách chuyển tiền, SePay báo cho máy chủ này, app của nhân viên hỏi máy chủ mỗi 5 giây và tự hiện **Đã nhận**.

```
Khách quét mã  →  Ngân hàng  →  SePay  →  Máy chủ này  →  App nhân viên
```

Cần có: tài khoản [SePay](https://my.sepay.vn) đã nối với tài khoản ngân hàng nhận tiền, và tài khoản [Cloudflare](https://dash.cloudflare.com). Hai bên đều có gói và giới hạn riêng, xem giá trên trang của họ trước khi dùng. Tên nút trên màn hình có thể đổi theo thời gian.

## 1. Tạo ba khóa

Chạy lệnh này ba lần, lưu ba kết quả vào chỗ an toàn:

```bash
openssl rand -hex 32
```

| Tên | Dùng cho |
|---|---|
| `SEPAY_SECRET` | SePay ký tin gửi tới, để người khác không giả được giao dịch |
| `APP_KEY` | Máy của quản lý, xem được toàn bộ tiền vào |
| `STAFF_KEY` | Máy của nhân viên, chỉ kiểm tra được khoản đang chờ |

## 2. Dựng máy chủ trên Cloudflare

1. Vào Storage & Databases, D1, tạo một database tên `nhan-tien`.
2. Vào Workers & Pages, tạo một Worker tên `nhan-tien`, bấm Deploy.
3. Bấm Edit code, xóa hết, dán nội dung [`worker.js`](worker.js), bấm Deploy.
4. Trong Settings của Worker, mục Bindings, thêm D1 database: tên biến `DB`, chọn `nhan-tien`.
5. Trong Settings, mục Variables and Secrets, thêm ba khóa ở bước 1, kiểu Secret.
6. Thêm biến `ORIGIN`, kiểu Text, là địa chỉ gốc của trang web, không có gạch chéo cuối: `https://jaynguyen140159.github.io`

Địa chỉ máy chủ có dạng `https://nhan-tien.TEN-BAN.workers.dev`. Bảng dữ liệu tự tạo ở lần dùng đầu.

## 3. Tạo webhook trên SePay

Vào Webhooks, Thêm webhook:

| Ô | Điền |
|---|---|
| Sự kiện | Có tiền vào |
| URL | `https://nhan-tien.TEN-BAN.workers.dev/sepay` |
| Định dạng dữ liệu | JSON |
| Bảo mật | HMAC-SHA256, khóa là `SEPAY_SECRET` |
| Tự động gửi lại khi server trả lỗi | Bật |
| Lọc theo mã thanh toán | Không bật |

Bấm Gửi thử. Kết quả phải là Thành công.

SePay không gửi webhook cho tài khoản chỉ dùng QR tĩnh NAPAS. Với một số ngân hàng, SePay có thể yêu cầu nhận qua tài khoản ảo (VA). Khi đó nhập số tài khoản ảo làm tài khoản nhận trong app.

## 4. Nối app

Trên từng máy: Cài đặt, Kết nối SePay, nhập địa chỉ máy chủ và khóa. Máy quản lý dùng `APP_KEY`, máy nhân viên dùng `STAFF_KEY`.

Sau đó chuyển thử một khoản nhỏ. Phiếu phải tự đổi sang Đã nhận trước khi dùng với khách thật.

## Nhân viên cần biết

- Chỉ giao hàng khi phiếu hiện **Đã nhận**. Ảnh chụp màn hình của khách không phải bằng chứng.
- Khách phải giữ nguyên nội dung có mã `TT...`. Khách xóa mã thì tiền vẫn vào nhưng app không tự khớp, và quản lý thấy khoản đó ở mục Tiền vào gần đây.
- Khách chuyển thiếu thì phiếu ghi rõ còn thiếu bao nhiêu.
- App chỉ kiểm tra khi đang mở. Chưa có thông báo đẩy khi app đóng.
- Nhân viên nghỉ việc thì đổi `STAFF_KEY` trên Cloudflare rồi nhập lại ở các máy còn dùng.

## API

| Đường dẫn | Khóa | Việc |
|---|---|---|
| `POST /sepay` | Chữ ký HMAC | Nhận giao dịch từ SePay. Giao dịch gửi lại nhiều lần chỉ tính một lần |
| `GET /kiem-tra?ma=TT...,TT...` | Nhân viên hoặc quản lý | Số tiền đã nhận theo từng mã |
| `GET /giao-dich?sau=0` | Quản lý | Tiền vào có số thứ tự lớn hơn `sau`, tối đa 200 dòng |

Máy chủ không lưu số dư tài khoản và bỏ qua tiền ra.

## Dùng bên khác thay SePay

Viết một hàm giống `fromSePay` trong `worker.js` để đổi tin của bên đó về dạng chung, rồi thêm một đường dẫn `POST` có kiểm tra chữ ký theo tài liệu của họ. App không cần sửa. Bản hiện tại chỉ có sẵn SePay.
