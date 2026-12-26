# Thiết kế trang hồ sơ

**Ý tưởng:** máy soạn sẵn, người bấm duyệt, kể bằng một bàn phím cơ 3D.

**Nét nhận diện:** các phím PHÙNG HỮU LUÂN tự gõ (phần của máy), dừng lại chờ, rồi phím `ok` lún xuống (phần của người) và sóng ánh sáng lan khắp bàn phím. Bên dưới, mỗi dự án là một phím sưu tầm có cảnh nhỏ bên trên.

## Luật

- Chữ in trên phím phải là nút có thật trong dự án. Đổi nhãn trong sản phẩm thì đổi ở đây.
- Màu lấy từ ảnh đại diện: nước `#4fc3d4`, đáy sâu `#0b4d5b`, phím kem `#efe7d6`, cá vàng `#f2bd3f`, san hô `#e0664a`. Bảng màu nằm trong `studio/src/kit.js`.
- Dấu tiếng Việt (Ù, Ữ, Â) phải nằm trọn trên mặt phím. Đổi cỡ chữ thì xem lại ảnh.
- Tổng ảnh động dưới 7 MB. Mỗi ảnh động có một ảnh tĩnh cho người đặt giảm chuyển động.
- Bảng ba cột. Trên điện thoại bảng cuộn ngang, cột thứ ba phải ló ra để người xem biết còn nữa.

| Phím | Nguồn |
| --- | --- |
| `Phê duyệt` | HUIT-SSIIIC-2027, `web/src/components/console/dispatch-view.tsx` |
| `Duyệt & Đăng` | StockAI-Studio, `demo/assets/app.js` |
| `ok`, `thôi` | setup-bot-tele, `src/core/dispatcher.ts` |
| `Nghe câu mẫu` | VocaVerse, trang chủ |
| `Bắt đầu` | MemeBooth-Studio, trang chủ |
| `Đánh` | gi-i-tr-, `src/ui/components/ActionBar.tsx` |

## Dựng lại ảnh

Cần Node, uv và Google Chrome. GitHub không chạy JavaScript trong README, nên cảnh được dựng bằng three.js rồi kết xuất thành WebP động.

```sh
cd studio && npm install
node render.mjs hero --at 0,72 --out frames/test   # xem thử vài khung
node render.mjs hero --samples 20                  # cả vòng lặp; thêm --shard 0/4 … 3/4 để chạy song song
node render.mjs rescue --width 600 --samples 18    # rescue, stockai, bekane, vocaverse, memebooth, danhbai
cd .. && uv run studio/encode.py                   # hoặc kèm tên cảnh
```

Cảnh nằm trong `studio/src/hero.js` và `studio/src/minis.js`. Phông Be Vietnam Pro dùng giấy phép OFL (`fonts/OFL.txt`).
