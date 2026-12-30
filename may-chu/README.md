# Máy chủ nhận tiền (BankOpenAPI hoặc SePay)

Khách chuyển tiền, bên báo giao dịch gửi tin cho máy chủ này, app của nhân viên hỏi máy chủ mỗi 5 giây và tự hiện **Đã nhận**.

```
Khách quét mã  →  Ngân hàng  →  BankOpenAPI hoặc SePay  →  Máy chủ này  →  App nhân viên
```

Chọn một bên theo ngân hàng nhận tiền:

| Ngân hàng nhận tiền | Dùng |
|---|---|
| VIB | [BankOpenAPI](https://bankopenapi.com/lien-ket-ngan-hang) |
| MB, ACB và các ngân hàng cả hai bên cùng có | Bên nào cũng được, so giá trước khi chọn |
| VietinBank | Không dùng BankOpenAPI, vì không có nội dung chuyển khoản để tìm mã |

Cần thêm tài khoản [Cloudflare](https://dash.cloudflare.com). Các bên đều có gói và giới hạn riêng, xem giá trên trang của họ. Tên nút trên màn hình có thể đổi theo thời gian.

## 1. Tạo khóa cho app

Chạy lệnh này hai lần, lưu hai kết quả vào chỗ an toàn:

```bash
openssl rand -hex 32
```

| Tên | Dùng cho |
|---|---|
| `APP_KEY` | Máy của quản lý, xem được toàn bộ tiền vào |
| `STAFF_KEY` | Máy của nhân viên, chỉ kiểm tra được khoản đang chờ |

Nếu dùng SePay, chạy thêm một lần nữa để có `SEPAY_SECRET`. BankOpenAPI tự cấp khóa ở bước 3.

## 2. Dựng máy chủ trên Cloudflare

1. Vào Storage & Databases, D1, tạo một database tên `nhan-tien`.
2. Vào Workers & Pages, tạo một Worker tên `nhan-tien`, bấm Deploy.
3. Bấm Edit code, xóa hết, dán nội dung [`worker.js`](worker.js), bấm Deploy.
4. Trong Settings của Worker, mục Bindings, thêm D1 database: tên biến `DB`, chọn `nhan-tien`.
5. Trong Settings, mục Variables and Secrets, thêm các khóa ở bước 1, kiểu Secret.
6. Thêm biến `ORIGIN`, kiểu Text, là địa chỉ gốc của trang web, không có gạch chéo cuối: `https://jaynguyen140159.github.io`

Địa chỉ máy chủ có dạng `https://nhan-tien.TEN-BAN.workers.dev`. Bảng dữ liệu tự tạo ở lần dùng đầu.

## 3A. Nối BankOpenAPI

**Chạy thử trước, không cần ngân hàng và không tốn phí:**

1. Đăng ký BankOpenAPI, bật công tắc **Sandbox** ở thanh trên cùng.
2. Vào trang Webhook, bấm Thêm endpoint:

| Ô | Điền |
|---|---|
| URL | `https://nhan-tien.TEN-BAN.workers.dev/bankopenapi` |
| Sự kiện | `transaction.received`, chỉ chọn loại này |
| Nội dung chứa | Để trống. Xem mục Chỉ báo khoản có mã ở dưới |

3. Copy Signing secret (dạng `whsec_...`). Trên Cloudflare thêm Secret tên `BANKOPENAPI_SECRET` với giá trị đó.
4. Quay lại trang Webhook, bấm Gửi thử. Kết quả phải là thành công.
5. Nối app theo bước 4, tạo một phiếu nhận tiền. Trong BankOpenAPI, thêm tài khoản thử, bấm Giả lập tiền vào, nhập đúng số tiền và mã `TT...` của phiếu. Phiếu phải đổi sang Đã nhận.

**Chuyển sang tiền thật:**

1. Tắt Sandbox, liên kết tài khoản ngân hàng. Với VIB: đăng ký MyVIB, gói iBusiness, bật **Đăng ký nhận loa** trên VIB iBusiness trước. Tài khoản VIB doanh nghiệp phải bấm Gửi yêu cầu để được hỗ trợ.
2. Tạo endpoint mới như trên, lúc Sandbox đã tắt. Thay `BANKOPENAPI_SECRET` bằng khóa của endpoint mới. **Bắt buộc thay**, nếu không máy chủ sẽ nhận tin thử và từ chối tin thật.
3. Trong app, mục Nhận tiền, nhập **số nhận báo có** mà BankOpenAPI hiện ra. Với VIB đó là số tài khoản ảo (VA), không phải số tài khoản chính. Khách chuyển vào số chính thì app không được báo.

Tin của tiền thử có chữ `TIỀN THỬ` trước tên ngân hàng trong mục Tiền vào.

## 3B. Hoặc nối SePay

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

Trên từng máy: Cài đặt, Tự báo tiền vào, nhập địa chỉ máy chủ và khóa. Máy quản lý dùng `APP_KEY`, máy nhân viên dùng `STAFF_KEY`.

Sau đó chuyển thử một khoản nhỏ. Phiếu phải tự đổi sang Đã nhận trước khi dùng với khách thật.

## Chỉ báo khoản có mã

Phiếu chỉ đổi sang Đã nhận khi nội dung chuyển khoản có mã `TT...` của phiếu đó. Mục **Tiền vào có mã** cũng chỉ hiện các khoản có mã. Khoản khác được gom vào một dòng thu gọn bên dưới, để quản lý tìm lại khi khách lỡ xóa mã.

Không muốn các khoản đó tới máy chủ: trong endpoint của BankOpenAPI, điền `TT` vào ô Nội dung chứa. Khi đó khách xóa mã thì phải tra trong app ngân hàng. Bộ lọc này không giảm phí, BankOpenAPI vẫn tính mọi khoản tiền vào mà họ báo có.

Bán vé thì ghi số vé vào ô Khách hoặc ghi chú. Số vé đi theo nội dung chuyển khoản, sau mã `TT...`.

## Nhân viên cần biết

- Chỉ giao hàng khi phiếu hiện **Đã nhận**. Ảnh chụp màn hình của khách không phải bằng chứng.
- Khách phải giữ nguyên nội dung có mã `TT...`. Khách xóa mã thì tiền vẫn vào nhưng app không tự khớp, và quản lý thấy khoản đó ở dòng khoản không có mã.
- Khách chuyển thiếu thì phiếu ghi rõ còn thiếu bao nhiêu.
- App chỉ kiểm tra khi đang mở. Chưa có thông báo đẩy khi app đóng.
- Nhân viên nghỉ việc thì đổi `STAFF_KEY` trên Cloudflare rồi nhập lại ở các máy còn dùng.

## API

| Đường dẫn | Khóa | Việc |
|---|---|---|
| `POST /bankopenapi` | Chữ ký Standard Webhooks | Nhận giao dịch từ BankOpenAPI. Tin cũ quá 5 phút bị từ chối |
| `POST /sepay` | Chữ ký HMAC | Nhận giao dịch từ SePay. Giao dịch gửi lại nhiều lần chỉ tính một lần |
| `GET /kiem-tra?ma=TT...,TT...` | Nhân viên hoặc quản lý | Số tiền đã nhận theo từng mã |
| `GET /giao-dich?sau=0` | Quản lý | Tiền vào có số thứ tự lớn hơn `sau`, tối đa 200 dòng |

Máy chủ không lưu số dư tài khoản và bỏ qua tiền ra.

## Dùng bên khác

Viết một hàm giống `fromSePay` hoặc `fromBOA` trong `worker.js` để đổi tin của bên đó về dạng chung, rồi thêm một đường dẫn `POST` có kiểm tra chữ ký theo tài liệu của họ. App không cần sửa. Bản hiện tại có sẵn BankOpenAPI và SePay.
