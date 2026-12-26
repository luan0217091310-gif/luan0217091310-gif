# Thiết kế trang hồ sơ

**Ý tưởng:** máy soạn sẵn, người bấm duyệt. Đây là điểm chung thật của các dự án, nên trang chỉ có một luật hình thức: *cái gì có hình phím là phần của người, còn lại là phần của máy.*

**Nét nhận diện:** hai phím `ok` và `thôi`, lấy từ bước xác nhận của Bekane Bot trên Telegram.

## Luật

- Nhãn trên phím phải có thật trong dự án. Đổi nhãn trong sản phẩm thì đổi ở đây.
- Một màu nhấn: màu nước trong ảnh đại diện, `#85d2df` cho nền tối và `#0b6b7a` cho nền sáng.
- Chữ mô tả là Markdown thường. Ảnh chỉ dùng cho tên ở đầu trang và các phím.
- Một chuyển động: phím `ok` lún xuống một lần khi mở trang, tắt khi máy đặt giảm chuyển động.
- Không thêm huy hiệu công nghệ, thẻ thống kê hay lịch đóng góp: GitHub đã hiện lịch ngay bên dưới.

| Phím | Nguồn |
| --- | --- |
| `Phê duyệt 3 lệnh` | HUIT-SSIIIC-2027, `web/src/components/console/dispatch-view.tsx` (số lệnh thay đổi theo lựa chọn) |
| `Duyệt & Đăng` | StockAI-Studio, `demo/assets/app.js` |
| `ok`, `thôi` | setup-bot-tele, `src/core/dispatcher.ts` |
| `Nghe câu mẫu` | VocaVerse, trang chủ |
| `Bắt đầu` | MemeBooth-Studio, trang chủ |
| `Bỏ lượt`, `Đánh` | gi-i-tr-, `src/ui/components/ActionBar.tsx` |

## Vì sao mỗi ảnh chỉ có bản sáng và bản tối

Khi người xem cố định GitHub ở nền tối, script của GitHub thay toàn bộ `media` của các `<source>` tối, kể cả điều kiện chiều rộng. Bản riêng cho điện thoại vì thế sẽ hiện nhầm trên máy tính. README co từ khoảng 846 px xuống 308 px, nên ảnh đầu trang chỉ chứa chữ lớn, còn phím giữ cỡ cố định.

## Sửa

Thêm hoặc đổi phím trong `KEYS` của `scripts/render_profile.py`, rồi chạy:

```sh
uv run scripts/render_profile.py
```

Phông Be Vietnam Pro (giấy phép OFL, xem `fonts/OFL.txt`) được đổi thành nét vẽ để dấu tiếng Việt giống nhau trên mọi máy.
