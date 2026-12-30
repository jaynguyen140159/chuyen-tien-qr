# Chuyển tiền QR

App tạo mã VietQR cho khoản cần chuyển và khoản cần nhận. Mở trên web, cài được như app trên điện thoại và máy tính, chạy được khi mất mạng.

Dùng thử: https://jaynguyen140159.github.io/chuyen-tien-qr/

- **Chuyển tiền:** dán tin nhắn, dán ảnh mã QR, đọc hóa đơn (ảnh, PDF, XML) hoặc nhập tay. Quét mã bằng app ngân hàng, chỉ còn nhập OTP.
- **Nhận tiền:** tạo mã có số tiền và mã nhận diện riêng. Nối BankOpenAPI hoặc SePay thì nhân viên thấy ngay khách đã trả hay chưa.
- **Sổ chi:** lưu khoản đã chuyển, tìm lại, cảnh báo trả trùng, tải về Excel.

Tin nhắn, hóa đơn và sổ nằm trên máy người dùng. Trang chỉ gọi ra ngoài khi bật Tự báo tiền vào, và chỉ tới máy chủ của chính bạn.

## Cài thành app

| Máy | Cách cài |
|---|---|
| iPhone, iPad | Mở bằng Safari, bấm Chia sẻ, chọn Thêm vào MH chính |
| Android | Mở bằng Chrome, bấm ba chấm, chọn Cài đặt ứng dụng hoặc Thêm vào màn hình chính |
| Mac, Windows | Chrome hoặc Edge: biểu tượng cài đặt ở cuối thanh địa chỉ |

Trên iPhone, app dùng sổ riêng với Safari. Muốn giữ sổ cũ thì vào Cài đặt, bấm Copy sổ, rồi Khôi phục trong app. Đọc PDF và chữ trong ảnh khi mất mạng chỉ được sau khi đã dùng chức năng đó một lần lúc có mạng.

## Các file

| File | Việc |
|---|---|
| `vietqr.js` | Phần lõi, dùng lại được ở hệ thống khác |
| `index.html` | Giao diện |
| `sw.js`, `manifest.webmanifest`, `icons/` | Phần cài app và chạy khi mất mạng |
| `qr/` | Thư viện đọc mã QR trong ảnh |
| `pdfjs/`, `ocr/` | Thư viện đọc PDF và chữ trong ảnh, chỉ tải khi cần |
| `may-chu/` | Máy chủ nhỏ nhận giao dịch từ BankOpenAPI hoặc SePay, có [hướng dẫn riêng](may-chu/README.md) |

## Dùng cho hệ thống khác

Chọn một trong bốn cách, từ dễ tới khó.

### 1. Mở app bằng link điền sẵn

Hệ thống của bạn chỉ cần một nút mở link:

```
https://jaynguyen140159.github.io/chuyen-tien-qr/#acct=0123456789&bank=vcb&amount=5000000&memo=DH%20123&name=Cong%20ty%20A
```

| Tham số | Ý nghĩa |
|---|---|
| `acct` | Số tài khoản, bắt buộc |
| `bank` | Tên, tên tắt hoặc mã BIN của ngân hàng |
| `amount` | Số tiền, ví dụ `5000000` |
| `memo` | Nội dung |
| `name` | Người nhận |

Mã hóa giá trị bằng `encodeURIComponent`. Phần sau dấu `#` không gửi lên máy chủ. App luôn bắt so lại trước khi hiện mã, vì ai cũng có thể tạo ra một link như vậy.

### 2. Dùng `vietqr.js` trong trang web

Chép `vietqr.js` sang dự án của bạn:

```html
<div id="ma"></div>
<script src="vietqr.js"></script>
<script>
  const noiDung = vietqr({
    bin: findBank("vietcombank"),
    acct: "0123456789",
    amount: 5000000,
    memo: cleanMemo("Tiền hàng T12")
  });
  document.getElementById("ma").innerHTML = qrSVG(noiDung);
</script>
```

### 3. Dùng `vietqr.js` trong Node

```js
const { vietqr, findBank, cleanMemo, qrSVG, readChat } = require("./vietqr.js");

const noiDung = vietqr({ bin: findBank("vcb"), acct: "0123456789", amount: 5000000, memo: cleanMemo("Tiền hàng T12") });
require("fs").writeFileSync("ma.svg", qrSVG(noiDung));

readChat("Ck giúp anh 5tr, stk 0123456789 MB Bank, NGUYEN VAN A, nội dung tiền hàng T12");
// { name: "NGUYEN VAN A", bin: "970422", acct: "0123456789", amount: "5.000.000", memo: "tiền hàng T12", ... }
```

Nếu dự án có `"type": "module"` trong `package.json`, đổi tên file thành `vietqr.cjs`.

| Hàm | Trả về |
|---|---|
| `vietqr({bin, acct, amount, memo})` | Chuỗi VietQR. Hàm không tự kiểm tra dữ liệu, xem các điều kiện ở dưới |
| `readVietQR(text)` | Đọc ngược chuỗi VietQR: `{bin, acct, amount, memo, name}`, hoặc `{error}` |
| `qrSVG(text)` | Ảnh mã QR dạng SVG |
| `qrMatrix(text)` | Lưới ô 0/1, để tự vẽ |
| `findBank(text)` | Mã BIN, hoặc `""` nếu không chắc |
| `readAmount(text)` | Số tiền từ `5.000.000`, `5tr`, `1tr5`, `500k`, hoặc `null` |
| `cleanMemo(text)` | Nội dung không dấu, bỏ ký tự ngân hàng không nhận |
| `okAcct(text)` | `true` nếu số tài khoản đúng dạng |
| `readChat(text)` | Thông tin chuyển khoản trong một tin nhắn |
| `parseInvoice(lines)` | Thông tin trong hóa đơn, nhận mảng các dòng chữ |

Điều kiện đầu vào của `vietqr`: `bin` 6 chữ số, `acct` 4 tới 19 chữ và số, `amount` là số nguyên dương, `memo` đã qua `cleanMemo` và tối đa 70 ký tự (nên dưới 50).

### 4. Viết lại bằng ngôn ngữ khác

Chuỗi VietQR gồm các đoạn nối nhau, mỗi đoạn là mã 2 số, độ dài 2 số, rồi giá trị:

| Mã | Giá trị |
|---|---|
| `00` | `01` |
| `01` | `12` (mã dùng cho một khoản có số tiền) |
| `38` | `00` = `A000000727`; `01` = (`00` = BIN, `01` = số tài khoản); `02` = `QRIBFTTA` |
| `53` | `704` (VNĐ) |
| `54` | Số tiền, chỉ có chữ số |
| `58` | `VN` |
| `62` | `08` = nội dung |
| `63` | `04` cộng CRC-16/CCITT-FALSE (đa thức `1021`, khởi đầu `FFFF`) của toàn bộ chuỗi, tính cả `6304`, viết hoa |

Để kiểm tra bản viết lại: Vietcombank `970436`, tài khoản `0123456789`, 5.000.000 VNĐ, nội dung `Tien hang T12` phải ra đúng:

```
00020101021238540010A00000072701240006970436011001234567890208QRIBFTTA5303704540750000005802VN62170813Tien hang T1263042A30
```

## Kiểm tra khách đã trả tiền chưa

Khi đã cài [máy chủ nhận tiền](may-chu/README.md), hệ thống khác hỏi theo mã nhận diện:

```bash
curl -H "Authorization: Bearer KHOA_NHAN_VIEN" "https://TEN-MAY-CHU.workers.dev/kiem-tra?ma=TT2345678"
```

```json
{"items":[{"code":"TT2345678","received":500000,"count":1,"last":"2026-12-30 11:08:33"}]}
```

`received` là tổng tiền đã vào có mã đó. So với số tiền của đơn trước khi coi là đã trả. Mã gồm `TT` và 7 ký tự chữ hoa hoặc số từ 2 tới 9. Hỏi tối đa 30 mã một lần, cách nhau bằng dấu phẩy.

Gọi API này từ máy chủ của bạn. Đừng đặt khóa trong mã nguồn trang web công khai.

## Tự đăng một bản riêng

1. Chép cả thư mục lên một chỗ chứa web tĩnh có HTTPS, ví dụ GitHub Pages.
2. Đổi tên app trong `manifest.webmanifest` và `index.html`, đổi màu ở dòng `:root` trong `index.html`.
3. Nếu máy chủ nhận tiền không dùng tên miền `workers.dev`, sửa `connect-src` ở đầu `index.html` và chỗ kiểm tra `.workers.dev` trong `sOn`.
4. Khi thay thư viện trong `pdfjs/` hoặc `ocr/`, tăng số `LIB` trong `sw.js`.

Thử trên máy: `python3 -m http.server 8000`, rồi mở `http://localhost:8000`.

## Giới hạn

- App không nối với ngân hàng và không tự chuyển tiền. Người dùng luôn kiểm tra tên chủ tài khoản trong app ngân hàng rồi mới nhập OTP.
- Đọc hóa đơn từ ảnh có thể nhầm số, nên app bắt so lại trước khi hiện mã.
- Danh sách ngân hàng nằm trong `vietqr.js`, lấy từ `api.vietqr.io/v2/banks`. Ngân hàng đổi tên hoặc sáp nhập thì phải sửa tay.

## Thư viện đi kèm

[jsQR](https://github.com/cozmo/jsQR) 1.4.0, [pdf.js](https://github.com/mozilla/pdf.js) 5.4.530 và [tesseract.js](https://github.com/naptha/tesseract.js) 7.0.0, giấy phép Apache 2.0. Dữ liệu tiếng Việt từ gói `@tesseract.js-data/vie` 1.0.0.
