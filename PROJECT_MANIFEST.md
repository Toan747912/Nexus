# Nexus — Project Manifest

**Ngày:** 2026-12-22 · **Quy tắc:** `PROJECT_RULES.md` v1.1 · **Giai đoạn:** 2 · **Micro-Step kế tiếp:** Hướng 3 — Build & Push

## Nền tảng và Database đã hoàn thành

- [x] Git khởi tạo, có remote GitHub; mốc Database/RLS đã commit và push (người dùng xác nhận).
- [x] Kiến trúc v1.1: `src/db/schema.ts` tập hợp schema; `src/core/*` không import module; bảng Root/User/Child tuân theo `PROJECT_RULES.md`.
- [x] Drizzle schema và migration `0000_mighty_caretaker.sql`: schema `nexus` có 6 bảng; Root có `user_id`, `deleted_at`, partial index; `users.id` trùng Auth ID; FK kép chặn video gắn course khác owner.
- [x] Tách `MIGRATION_DATABASE_URL` cho migration và `DATABASE_URL` cho runtime; `.env.local` bị Git ignore, không đưa secret vào Git.
- [x] Supabase Database đã thiết lập và áp dụng migration `0000`, `0001_rls-soft-delete-policy.sql` (người dùng xác nhận).
- [x] Role `nexus_runtime` có quyền bảng tối thiểu, không `BYPASSRLS`; runtime dùng `DATABASE_URL` của role này.
- [x] RLS trên cả 6 bảng, policy sở hữu và xóa mềm/khôi phục đã áp dụng qua migration `0001`.
- [x] `node scripts/verify-rls.mjs` chạy lại 2026-12-11 đạt 5/5: A tạo/đọc; B không đọc/sửa; A xóa mềm; A khôi phục; dữ liệu thử rollback.
- [x] `withUserDb()` gắn claim người dùng trong transaction Drizzle; kiểm thử A/B xác nhận DB cô lập theo claim.

## Quy trình

- ChatGPT lập kiến trúc, Micro-Steps và cập nhật manifest; Gemini viết code, hướng dẫn từng thao tác cho một Micro-Step mỗi lượt.
- Chỉ manifest này lưu trạng thái (<120 dòng). Hoàn tất kiểm tra của Micro-Step rồi đánh dấu `[x]` trước khi bắt đầu bước tiếp theo. Không gửi cây thư mục, chat cũ hoặc secret.
- Code phải đạt `npm run typecheck` và `npm run lint`; Step có UI phải kiểm tra thực tế trên trình duyệt Desktop và Mobile.
- Xóa mềm: truy vấn thường lọc `deleted_at IS NULL`; owner vẫn có thể tìm bản đã xóa để khôi phục. Không mở schema `nexus` qua Data API nếu chưa kiểm tra quyền truy cập riêng.
- Migration `0002` đã xác nhận trong DB (bảng cache/RLS/quyền runtime). Đã sửa lỗi cache client ghi `null` đè lên bài nạp từ server; bỏ `thinkingBudget: 0` và đổi Gemini mặc định sang `gemini-3.5-flash-lite`. `npm run typecheck` và `npm run lint` chạy lại 2026-12-22: 0 lỗi. Chưa nghiệm thu F5, tạo bài mới với model này, UI Desktop/Mobile và profile `nexus.users`.
- Phương án A: migration `0003` đã áp dụng, bảng `learning_lesson_progress` bật RLS/policy owner/quyền runtime. Nghiệm thu trình duyệt 2026-12-22: tài khoản A lưu nháp khi rời trang, AI chấm tiếng Việt và trích đúng đoạn nguồn, F5 giữ câu trả lời/điểm/nhận xét/bằng chứng trên Desktop/Mobile; tài khoản B không thấy dữ liệu A. Đối chiếu bản ghi DB khớp điểm và chỉ số bằng chứng. Gemini đôi lúc trả HTTP 503; thử lại đã thành công. Typecheck/lint 0 lỗi.
- Phương án B: tải `.srt` hoặc dán `.vtt`, phân tích cue theo mốc thời gian trong file và hiển thị `MM:SS`; khi nguồn thay đổi, tạo phiên bản bài học mới để giữ cue/tiến độ cũ. Trình duyệt Desktop/Mobile đã lưu và F5 giữ timeline, AI hai lớp tạo bài từ VTT; PostgreSQL xác nhận start/end ms khớp file thử. Chưa kiểm tra đồng bộ với video thật.
- Phương án C: `/` đọc số bài học, lần chấm, điểm gần nhất, bài mới nhất và số cue qua `requireAuth()` + `withUserDb()` dưới RLS. Nghiệm thu 2026-12-22: A thấy 2 phiên bản bài, 1 lần chấm, 100/100, 5 cue và lối vào `/learning`; B mới thấy 0/0/chưa có điểm. Desktop/Mobile, typecheck/lint đều đạt.
- Hướng 1: video MP4/WebM chọn từ máy, cue đã lưu sáng theo `start_ms`–`end_ms`; bấm cue đưa video tới mốc đầu. Chrome Desktop/Mobile kiểm tra với MP4 thử 45 giây và VTT mẫu: sáng ở 1,5 giây, tắt sau mốc kết thúc, bấm cue nhảy tới 35,00 giây. Video chỉ dùng cục bộ trong phiên trình duyệt; chưa kiểm tra khớp với video bài học thật.
- Hướng 2: thư viện liệt kê phiên bản đang hoạt động theo thời điểm tạo, mở bài kèm cue và bài giảng cache, xóa mềm theo owner qua RLS. Nghiệm thu Chrome Desktop/Mobile: A thấy 2 phiên bản, chuyển từ 4 cue sang 3 cue và khôi phục đúng bài giảng cache; xóa mềm bản cũ, F5 giữ bản còn lại. PostgreSQL xác nhận `deleted_at` và 3 cue cũ còn nguyên; B thấy 0 bài, role runtime B đọc/xóa bài A đều 0 hàng. Typecheck/lint 0 lỗi.
- Theo quyết định người dùng, bỏ tính năng tạo/CRUD Khóa học và code nháp của nó. Giữ bảng `learning_courses` đã có trong migration để không phá dữ liệu/RLS; bản thử Giảng viên AI không yêu cầu người dùng tự tạo khóa học.

## Step 2.1 — Supabase SSR, biến môi trường và Auth server

- [x] **2.1a Cài `@supabase/ssr` và `@supabase/supabase-js`.** Đạt: cập nhật `package.json` và lockfile; typecheck/lint đạt.
- [x] **2.1b Cấu hình Supabase URL và anon key.** Đạt: `.env.example` mô tả `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`; `.env.local` có giá trị thật và bị Git ignore; không dùng service role key ở client.
- [x] **2.1c Tạo helper `requireAuth()` tại `src/core/auth/`.** Đạt: lấy `userId` từ session đã xác thực trên server; từ chối khi chưa đăng nhập; không nhận `userId` từ trình duyệt; typecheck/lint đạt.

## Step 2.2 — Đăng nhập, đăng ký và phiên trình duyệt

- [x] **2.2a Cấu hình Email + Password trong Supabase Auth.** `/auth/v1/settings` kiểm tra lại 2026-12-11: HTTP 200, Email bật, đăng ký mở, auto-confirm bật. Nếu bật xác nhận qua email sau này, cần cấu hình URL callback.
- [ ] **2.2b Tạo trang Đăng nhập / Đăng ký tối giản.** Đạt: người dùng thật tạo tài khoản và đăng nhập bằng email + mật khẩu; có trạng thái lỗi và chờ.
- [ ] **2.2c Tạo Callback và Sign-out.** Đạt: callback thiết lập session server, đăng xuất xóa phiên; tải lại trang vẫn nhận đúng trạng thái đăng nhập.
- [ ] **2.2d Tạo profile người dùng sau đăng ký.** Đạt: mỗi tài khoản thật có đúng một `nexus.users` với ID trùng `auth.users.id`; kiểm tra quyền RLS bằng hai tài khoản.
- [ ] **2.2e Kiểm tra Auth trên trình duyệt.** Đạt: đăng ký/đăng nhập/đăng xuất, tải lại phiên, lỗi và trạng thái chờ; Desktop/Mobile, typecheck/lint đều đạt.

## Step 2.3 — Bản thử Giảng viên AI từ khóa học tiếng Anh (đang triển khai)

- **Mục tiêu:** chủ động dạy từ video và văn bản của một bài học thật; giúp người học hiểu kiến thức bằng tiếng Việt, rồi dần tự nghe/đọc hiểu tiếng Anh gốc. Đánh giá hiểu kiến thức và hiểu tiếng Anh riêng, dựa trên câu trả lời chứ không theo số câu hỏi cố định.
- [ ] **2.3a Chọn một bài học thật và kiểm tra nguồn.** Đạt: xác định video, văn bản, phụ đề/transcript có thể truy cập hợp lệ và cách lấy nội dung phù hợp. Dán URL chỉ là một phương án; nếu cần đăng nhập hoặc nguồn không trích xuất được, dùng nội dung người học cung cấp để thử trước.
- [x] **2.3b Lưu tham chiếu bài học có nguồn gốc (bản thử).** Lưu URL bài học, văn bản tiếng Anh chia 5 đoạn, thứ tự/mốc thời gian mẫu và owner qua `requireAuth()` + `withUserDb()`; dữ liệu chịu RLS. Chưa tự trích xuất video hoặc kiểm chứng mốc thời gian thực; phần này thuộc 2.3a/2.3g.
- [x] **2.3c Dạy hai lớp: kiến thức và tiếng Anh (bản thử).** Có tóm tắt tiếng Việt, đối chiếu từng câu tiếng Anh gốc, từ khóa, bản dịch tùy 3 mức hỗ trợ và câu hỏi kiểm tra. Gemini/OpenAI qua adapter server; JSON được kiểm tra, cache DB theo hash kể cả model được chọn. `/learning` nạp cache trên server và giữ bài khi client đọc cache trống; DB đã có 1 bài giảng khớp 5 đoạn. Chưa nghiệm thu F5, tạo bài mới với Gemini 3.5 và luyện nghe từ video; theo dõi tại 2.3g.
- [ ] **2.3d Dẫn dắt và chữa đúng nguyên nhân.** Đạt: giảng viên tự chọn điểm dừng, đặt câu hỏi theo các ý cốt lõi; phân biệt kẹt vì nghe, từ vựng hay kiến thức nền để đổi cách dạy trước khi đi tiếp.
- [x] **2.3e Đánh giá bằng chứng hiểu (bản thử Phương án A).** Đạt checklist A/B trên trình duyệt: nháp, chấm AI theo nguồn với điểm/nhận xét/bằng chứng, F5 giữ dữ liệu từ `learning_lesson_progress`, B không thấy dữ liệu A; Desktop/Mobile, typecheck/lint đạt. Mở rộng số câu hỏi và thử đoạn mới theo dõi tại 2.3g.
- [ ] **2.3f Cá nhân hóa sau mỗi buổi.** Đạt: hồ sơ học tập ghi riêng tiến bộ kiến thức và tiếng Anh, gắn từng nhận xét với câu trả lời; người học xem/sửa được, buổi sau điều chỉnh cách dạy từ bằng chứng đó.
- [ ] **2.3g Kiểm tra bản thử với người học.** Đạt: F5 giữ bài cache, tạo bài mới với model đã chọn, một bài thật học trọn luồng trên Desktop/Mobile; kiểm tra hai tài khoản, nguồn dẫn/mốc video thật, luyện nghe, nhiều câu hỏi tùy nội dung và một đoạn mới để đo khả năng tự hiểu, chất lượng nhận xét AI, chi phí gọi AI, typecheck và lint trước khi mở rộng.

- [x] **Phương án B — phụ đề theo mốc thời gian (bản thử).** Nhập `.srt`/`.vtt`, lưu cue đúng mốc vào DB, hiển thị `MM:SS`; AI hai lớp hoạt động trên cue có thời gian, typecheck/lint và trình duyệt Desktop/Mobile đạt.
- [x] **Phương án C — trang Tổng quan `/`.** Hiển thị bài học gần đây, số cue, số lần chấm và điểm mới nhất; có lối vào `/learning`, trạng thái trống, Skeleton, giữ nút đăng xuất; nghiệm thu A/B trên Desktop/Mobile và typecheck/lint đạt.
- [x] **Hướng 1 — video cục bộ đồng bộ phụ đề.** Player ở trên giảng viên AI; chọn MP4/WebM, tự sáng cue theo thời gian và bấm cue để tua; nghiệm thu Desktop/Mobile với video thử, typecheck/lint đạt.
- [x] **Hướng 2 — thư viện bài học và lịch sử phiên bản.** Liệt kê, mở phiên bản khác và xóa mềm bài học theo owner; kiểm tra A/B, dữ liệu cũ được giữ, Desktop/Mobile, typecheck/lint đạt.
- [x] **Hướng 3 — Build & Push.** Chạy build, kiểm tra artifact/trạng thái Git và đẩy commit đã duyệt lên remote.
- [x] **Tạo bài học tùy chọn.** Nhập tên khóa học, tên bài, URL nguồn tùy chọn, văn bản hoặc `.srt`/`.vtt`; mẫu SAP chỉ điền khi chọn. Nháp lưu cục bộ theo tài khoản; bài không URL lưu và mở lại từ DB. Đã kiểm tra cue, F5, thư viện, video đồng bộ, bài giảng AI 2 lớp và giao diện Desktop/Mobile; typecheck/lint đạt.
- [x] **Flashcards từ khóa sau Lớp 2.** Gom `keyTerms` không trùng từ các đoạn AI, lật thẻ xem giải thích tiếng Việt và câu tiếng Anh gốc; nút Trước/Tiếp hoạt động trên Desktop/Mobile. Typecheck/lint đạt.
- [x] **Playwright E2E smoke test.** `npm run test:e2e` chạy Chromium headless trên Desktop và Mobile; xác nhận `/` và `/learning` chuyển khách về `/login`, form hiển thị, không tràn ngang hay lỗi console/page. Typecheck, lint và 2/2 test đạt.
- [x] **Playwright E2E luồng học tập A/B.** Tài khoản A tạo bài không URL, F5 và Thư viện giữ bài; đăng xuất rồi B không thấy bài của A. Bước flashcards chạy có điều kiện khi bài đã có cache. Suite Desktop/Mobile chạy tuần tự vì dùng chung tài khoản thử; `npm run test:e2e` đạt 4/4, typecheck/lint đạt.
- [x] **Tinh chỉnh UI Tổng quan và Thư viện Mobile.** Lời chào dài được rút gọn; hành động tiếp tục học đứng trước thống kê; chữ phụ Thư viện rõ hơn, tên bài hiển thị đủ và nút nằm hàng riêng; Thư viện/Form tự đóng lẫn nhau. Playwright Desktop/Mobile xác nhận CTA trong màn hình đầu, không tràn ngang và hai panel hoạt động đúng; E2E 4/4, typecheck/lint đạt.
- [x] **Icon Nexus và favicon.** `src/app/icon.svg` hiển thị biểu tượng N nền gradient; rewrite `/favicon.ico` sang `/icon.svg`. GET trực tiếp cả hai URL trả 200 SVG; Playwright Desktop/Mobile mở `/` và `/learning` không còn lỗi Console/HTTP. Typecheck/lint và E2E 4/4 đạt.

**Sau bản thử:** điều chỉnh theo trải nghiệm thật; rồi mới lập Step riêng cho nhiều bài học/website, bài viết/báo cáo, từ vựng, Work và Finance.
