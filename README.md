# Social App (TikTok + Facebook) - Java Spring Boot + React

## Chay nhanh (khong can Docker, khong can cai Maven)
Yeu cau: JDK 21 (`winget install EclipseAdoptium.Temurin.21.JDK --source winget`) va Node 18+.

```bat
:: Cua so 1 - backend (http://localhost:8080). Lan dau se tu tai Maven + thu vien.
run.bat

:: Cua so 2 - frontend (http://localhost:5173)
cd frontend
npm install
npm run dev
```
Doi den khi thay `Started SocialApplication` o cua so 1, roi mo http://localhost:5173.

- Du lieu: thu muc `data/` (H2). Anh/video: thu muc `uploads/`. Xoa 2 thu muc nay de reset.
- Co **FFmpeg** trong PATH thi video co anh bia (khong co van chay).

## Chay ban day du (Postgres + MinIO)
```bat
docker compose up -d
run.bat -Dspring-boot.run.profiles=docker
```
- Online/offline hien luu trong bo nho; khi chay nhieu server hay chuyen sang Redis.
- Doi `app.jwt.secret` trong `application.yml` truoc khi deploy.

## Tinh nang moi
- **Goi thoai / goi video** (WebRTC): bam bieu tuong dien thoai/video trong khung chat hoac tren trang ca nhan. Server chi chuyen tiep tin hieu (`/app/call.signal` -> `/user/queue/call`), audio/video di thang giua 2 trinh duyet. Can **localhost hoac HTTPS** de truy cap camera/micro. Dung STUN cong cong cua Google; muon goi on dinh qua mang NAT kho, them TURN server vao `RTC_CONFIG` trong `frontend/src/components/CallManager.jsx`.
- **Ghi chu** (toi da 280 ky tu, tu het han sau 24 gio): dai ghi chu o dau Bang tin; bam o cua ban de dang/sua/xoa. API: `GET/POST /api/notes`, `DELETE /api/notes/mine`. Co migration moi `V2__notes.sql`.
- **Luot video**: dai "Video cho ban" tren Bang tin; trang Video co nut len/xuong, phim mui ten (hoac J/K), phim M de tat/bat tieng, thanh tien do, bam de tam dung.
- **Icon**: bo icon SVG dong nhat o `frontend/src/components/Icons.jsx`.
- **Trang ca nhan**: 4 tab - Bai viet, Video, Da thich (tim), Da luu (chi minh xem). Co nut **Dang video** ngay trong tab Video, **Dang lai** (repost, kem loi binh tuy chon) va **Luu** tren moi bai viet/video. API moi: `POST /api/posts/{id}/repost`, `POST /api/interactions/{post|video}/{id}/save`, `GET /api/library/liked`, `GET /api/library/saved`. Migration `V3__repost_save.sql`.
- **Trang ca nhan kieu TikTok**: thanh tieu de (quay lai / @ten / menu), anh dai dien, 3 chi so (Dang follow, Follower, Thich nhan duoc), nut Sua ho so / Chia se ho so, bio + link website, thanh tab (Video, Rieng tu, Bai viet & dang lai, Da thich, Da luu) va luoi video 3 cot ti le 9:16 co luot xem. Video "Rieng tu" chi minh xem, khong len feed. Migration `V4__profile_private.sql`.
- Token dang nhap cua user khong con trong DB (vd. sau khi xoa `data/`) gio tu dong bi dang xuat thay vi bao "Nguoi dung khong ton tai".

- **Cai dat & quyen rieng tu** (`/settings`, bieu tuong banh rang tren thanh dieu huong): tim kiem cai dat, thong tin tai khoan, doi mat khau, chuyen doi/them tai khoan (luu phien tren thiet bi), tai khoan rieng tu, cho phep xem video da tim, cho phep dang lai, thong bao day theo loai, giao dien Sang/Toi/He thong, xoa bo nho dem, tro giup, dieu khoan, dang xuat. API moi: `GET/PUT /api/users/me/settings`, `POST /api/users/me/password`, `GET /api/library/liked/user/{username}`. Migration `V5__settings.sql`.
- **Lam moi giao dien**: font Inter, he token (bo goc/do cao/chuyen dong), vong focus cho ban phim, vung cham >= 44px, thanh tab o duoi tren dien thoai (co vung an toan), thanh dieu huong kinh mo, khung xuong khi dang tai, ton trong `prefers-reduced-motion`, chieu cao `100dvh`.

## Cap nhat: binh luan, dang lai video, luot xem
- **Binh luan**: khung binh luan trong trinh phat video to hon (co danh sach cuon rieng); moi binh luan co nut **thich** (`POST /api/interactions/comment/{id}/like`) va binh luan cua chinh minh co nut **xoa** (`DELETE /api/interactions/comments/{id}`). `GET .../comments` tra them `likedByMe`.
- **Dang lai video**: bam **Chia se** trong trinh phat video -> *Sao chep lien ket* hoac *Dang lai* (`POST /api/videos/{id}/repost`). Video dang lai hien o tab "Bai viet & dang lai" tren trang ca nhan va tren bang tin cua nguoi theo doi. Khong dang lai duoc video rieng tu, video cua chinh minh, hoac khi tac gia tat "cho phep dang lai". Lien ket chia se co dang `/reels?v=ID`. Migration `V6__video_repost.sql`.
- **Luot xem**: trang ca nhan hien tong luot xem (`viewsReceived`) va moi o video co icon con mat + so luot xem.
- **Tieu de video**: o nhap tieu de/mo ta khi dang video la o nhieu dong (toi da 500 ky tu); tieu de hien to hon trong trinh phat.
