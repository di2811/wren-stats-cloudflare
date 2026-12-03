# WREN STATS — Daily Analytics (Cloudflare Pages)

Bản nâng cấp giao diện đỏ, không ảnh idol và không mascot. Dành cho dashboard fan-made Wren Evans: tất cả bài trong các album/EP và các tiết mục được ghi trong `public/data/releases.json`, video YouTube được xác minh ID, dữ liệu Spotify Kworb theo ngày nguồn.

## Tải lên GitHub & Cloudflare Pages

**Cách ít lỗi nhất:** tạo repository mới trong GitHub hoặc dùng GitHub Desktop để chép **toàn bộ nội dung thư mục này** vào thư mục repo và commit. Không tải file ZIP nguyên vẹn lên GitHub, không đổi tên file bằng cách nhập thêm các thư mục lồng nhau.

Cấu trúc quan trọng:

```
public/
  index.html
  app.js
  styles.css
  _routes.json
  data/
    releases.json
    spotify.json
    spotify-seed.json
    videos.json
functions/
  api/
    youtube.js
    spotify.js
lib/
  collect.js
worker/                    (TÙY CHỌN - cron thật)
  index.js
  wrangler.example.toml
```

Trong Cloudflare: **Workers & Pages → Pages → Connect to Git** → repository đã chứa các file ở trên → Framework: None; Build command: để trống; Output directory: `public`; Root directory: để trống. Khi commit lên `main`, Pages sẽ build lại.

### Cấu hình YouTube

Cloudflare Pages → Settings → Variables and Secrets → Production → thêm **Secret** `YOUTUBE_API_KEY`, giá trị là API key của Google Cloud được hạn chế ở **YouTube Data API v3**. Không đưa key vào GitHub. Triển khai lại sau khi thêm Secret. Mở `https://<domain>.pages.dev/api/youtube` để xem JSON. Nếu key cũ từng lộ công khai, thu hồi key cũ trong Google Cloud.

### Cách tự cập nhật và tính tăng/giảm

1. **Nếu chỉ triển khai Pages, chưa liên kết KV:** YouTube được đọc trực tiếp mỗi lần gọi API; Spotify được thử lấy Kworb, khi không thành công sẽ hiển thị dữ liệu snapshot **25/11/2026**, đánh dấu là dữ liệu cũ. **Không có lịch sử qua các ngày**, nên cột tăng từ lần trước sẽ là `—`. Không nên mô tả cách này là tự đồng bộ định kỳ.
2. **Để lưu mốc ngày:** tạo Cloudflare **Workers KV namespace**, ví dụ `WREN_STATS_DAILY`. Vào Pages → Settings → Bindings → **Add → KV namespace**, bind với biến chính xác `WREN_KV`. Redeploy. Một lần mở API trong ngày sẽ kiểm tra và lưu snapshot; các lượt tiếp theo dùng cache của ngày. Nếu nguồn Kworb chưa công bố ngày mới, nó không tạo số liệu tăng giả.
3. **Để tự chạy hằng ngày kể cả không ai mở web:** tạo thêm **Cloudflare Worker** riêng từ `worker/index.js` và cấu hình cron ở `worker/wrangler.example.toml`. Đổi tên file thành `wrangler.toml`, thay `REPLACE_WITH_YOUR_KV_NAMESPACE_ID` bằng ID KV vừa tạo, thêm secret YouTube qua `npx wrangler secret put YOUTUBE_API_KEY` cho Worker. Cả Worker và Pages phải trỏ **cùng namespace KV** với binding tên `WREN_KV`. Deploy Worker bằng `npx wrangler deploy -c worker/wrangler.toml` khi chạy ở thư mục gốc. File config dùng `main = "index.js"` tương đối từ thư mục `worker/`. Cron `20 1 * * *` = khoảng **08:20 giờ Việt Nam** mỗi ngày. **Cloudflare Pages không tự có cron**; cần Worker này để chạy không cần người truy cập.

**Giới hạn:** Kworb là bên thứ ba, có thể chậm cập nhật, đổi HTML hoặc chặn truy cập tự động. Dữ liệu lấy từ Kworb là stream do nguồn này công bố, không phải Spotify Web API. `daily` là stream/ngày từ nguồn. `dailyChange` là thay đổi của chỉ số `daily` giữa hai ngày nguồn; *giảm tốc* không phải giảm tổng stream. `deltaSincePrevious` là tổng stream/view chênh lệch giữa **hai ngày nguồn khác nhau**. Không suy diễn số ngày chưa có mẫu.

## Dữ liệu bài hát, view theo album

- `public/data/releases.json`: album/EP và tracklist.
- `public/data/spotify-seed.json`: 47 bài từ Kworb snapshot **2026-11-25** (ngày nguồn, không phải ngày hiện tại).
- `public/data/videos.json` / `lib/collect.js`: video ID YouTube đã xác minh/đang theo dõi. Chỉ những bài có video ID này mới có số view; các bài còn lại hiển thị `—` và nút tìm YouTube. **Không phân bổ số lượt xem của video full album cho từng bài.**
- Ảnh thumbnail chỉ cho video có ID, không gán ảnh bài khác nếu chưa xác minh; các bài chưa có ảnh riêng dùng hình ký hiệu ♪.

## Xử lý lỗi

- `/api/youtube` trả `MISSING_KEY`: lưu Secret `YOUTUBE_API_KEY` đúng môi trường Production và redeploy.
- `/api/youtube` báo 403: kiểm tra hạn chế key/quota Google Cloud.
- `/api/spotify` báo 502: nguồn Kworb không truy cập được; giao diện dùng snapshot có **ngày 25/11/2026** và cảnh báo.
- Không thấy tăng/giảm ngày: chưa có **hai snapshot ngày nguồn khác nhau** hoặc chưa cấu hình KV. Không có dữ liệu quá khứ thì không thể tự dựng biểu đồ trung thực.
- Website báo 404 cho API: cần đúng `functions/api/youtube.js` và `functions/api/spotify.js` ở root GitHub, cùng cấu hình Pages (không phải Workers trực tiếp).

Các script không chứa API Key cá nhân. Để kiểm tra cú pháp: `npm run check`.
