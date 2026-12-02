# WREN STATS · Cloudflare Pages Edition

Website fan-made theo dõi YouTube Views, Spotify (dữ liệu nhập có nguồn), album & EP, các tiết mục Tinh Hà Say Hi. Giao diện đỏ, không hình nghệ sĩ/mascot. Có ảnh thumbnail video YouTube khi truy cập, nút liên kết YouTube/Spotify, responsive.

## 1. Cấu trúc — quan trọng

```
wren-cloudflare/
├── public/
│   ├── index.html
│   ├── styles.css
│   ├── app.js
│   ├── _routes.json
│   └── data/
│       ├── releases.json
│       └── spotify.json
├── functions/
│   └── api/
│       └── youtube.js
├── package.json
└── README.md
```

**Không** đưa `functions` vào `public`. Không đổi tên `.js`, không tạo thêm thư mục bọc bên ngoài khi upload GitHub. **Không** đưa API Key vào GitHub hoặc vào file `public`.

## 2. Đăng Cloudflare Pages từ GitHub

1. Giải nén ZIP. Mở GitHub → New repository (ví dụ `wren-stats-cloudflare`). Đưa **toàn bộ nội dung bên trong** thư mục `wren-cloudflare` lên repository, giữ đúng cấu trúc trên. Tại trang gốc GitHub phải nhìn thấy hai thư mục `public` và `functions`.
2. Mở https://dash.cloudflare.com/ → **Workers & Pages → Create application → Pages → Connect to Git** (tên nút có thể khác chút tùy giao diện). Cho phép Cloudflare đọc repo vừa tạo, chọn nhánh `main`.
3. Framework preset: **None**; Root directory: để trống; **Build command**: `exit 0` (hoặc để trống nếu cho phép); **Build output directory**: `public`.
4. Chọn **Save and Deploy**. Web nhận URL dạng `https://<ten>.pages.dev`.
5. Cloudflare → Workers & Pages → dự án Pages → **Settings → Variables and Secrets → Add** (giao diện cũ: Environment variables). Thêm **Secret** tên **`YOUTUBE_API_KEY`** với *value* là khóa API của bạn trong Google Cloud. Áp dụng Production. **Deploy lại từ GitHub** để chắc chắn cấu hình đã nhận.
6. YouTube Data API v3 phải được Enable trên đúng Google Cloud project. Khóa cần được giới hạn API restrictions = YouTube Data API v3. Nếu trước đây dùng *Website/HTTP referrer restrictions* trên Netlify thì khóa có thể bị YouTube từ chối khi gọi từ Cloudflare Worker; cần thay bằng một khóa phù hợp cho máy chủ và chỉ giới hạn API, kiểm soát quota, giữ khóa bí mật.
7. Kiểm tra `https://<ten>.pages.dev/api/youtube`. Thành công trả `{"ok":true,"videos":[...]}`. Thiếu khóa trả `MISSING_KEY`, khóa sai trả `YOUTUBE_API_ERROR`; 404 nghĩa là `functions/api/youtube.js` chưa được triển khai đúng.
8. Mở trang chính, bấm **Làm mới view**. Người xem không cần API Key; máy chủ dùng bộ đệm 15 phút để tiết kiệm quota.

## 3. Spotify stream

Spotify Web API không cung cấp tổng lượt stream từng bài theo cách tương đương YouTube views. `public/data/spotify.json` chứa danh sách bài; các trường `streams:null` sẽ hiển thị **Chưa có stream** thay vì số bịa. Khi có số liệu đáng tin cậy, thay `null` bằng số nguyên, cập nhật `updatedAt`/`source`, commit và Cloudflare tự cập nhật bản web mới. Phải ghi rõ ngày chụp số liệu. Link từng bài mở tìm kiếm trên Spotify, tránh đoán sai Track ID.

## 4. Thumbnail và album

Ảnh YouTube dùng `i.ytimg.com/vi/<video-id>/mqdefault.jpg`; chỉ chính xác với video ID tương ứng. Bìa phát hành dùng ảnh thumbnail video full album nếu file `releases.json` có URL video nguồn. Không gán ảnh của ca khúc khác khi chưa có link xác minh.

## 5. Chạy thử, kiểm thử

Trình duyệt cần HTTP server: `python3 -m http.server 8080 --directory public` rồi mở `http://localhost:8080`. **Trang tĩnh sẽ không có API YouTube** khi chạy bằng Python; phải deploy Cloudflare hoặc dùng Wrangler để thử Function.

Kiểm tra syntax: `npm run check` (Node 18+). Nếu có Wrangler: `npx wrangler pages dev public --binding YOUTUBE_API_KEY=YOUR_KEY` (chỉ dùng trên máy cá nhân; không commit khóa). Tránh viết key vào lịch sử terminal trên máy dùng chung.

## 6. Lưu ý quan trọng

- Website là fan-made, không trực thuộc nghệ sĩ, YouTube hoặc Spotify.
- View tổng là tổng của **video YouTube được khai báo**, không phải mọi video của nghệ sĩ trên toàn nền tảng.
- Stream cùng một bài trên nhiều phát hành cần tránh cộng trùng; số stream của track không phải tự động chia cho từng album.
- Không được tải nguyên ZIP vào vị trí root GitHub như một file; phải tải các file sau khi giải nén, giữ thư mục.
- Dự án Netlify cũ không bị ảnh hưởng.
