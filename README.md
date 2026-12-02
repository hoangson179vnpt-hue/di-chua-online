# Đi Chùa Online

Trang web dọc 9:16 để phát livestream TikTok: thắp hương, thỉnh chuông, gõ mõ, xin xăm, gửi điều ước.

## Các file

- `index.html`: toàn bộ trang (HTML, CSS, JS trong một file).
- `altar.jpg`: ảnh bàn thờ.
- `nhac-nen.mp3`: nhạc nền (có thể đổi bằng `?music=ten-file.mp3`).
- `server.js`: máy chủ trung gian đọc comment, quà, follow, share từ TikTok LIVE rồi gửi cho trang.

## Chạy trang

Mở `index.html` qua GitHub Pages hoặc bất kỳ máy chủ web tĩnh nào.
Phím `H` mở bảng điều khiển của host, phím `M` bật/tắt tiếng.

## Chạy máy chủ live (tùy chọn)

Cần Node.js 20 trở lên.

```bash
npm install
TIKTOK_USERNAME=ten_tiktok_cua_ban npm start
```

Biến môi trường:

- `TIKTOK_USERNAME`: tên TikTok của bạn, không cần dấu `@` (bắt buộc).
- `PORT`: cổng chạy, mặc định 3000.
- `SIGN_API_KEY`: key Euler Stream, không bắt buộc.
- `ALLOW_TEST=1`: bật `/test` để thử mà không cần live. Nhớ để tắt khi live thật.

Sau khi máy chủ chạy, mở bảng host trên trang, dán địa chỉ máy chủ vào ô "Địa chỉ máy chủ live" rồi bấm "Kết nối live TikTok".
