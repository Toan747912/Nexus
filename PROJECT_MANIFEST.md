# Nexus — Project Manifest

**Ngày:** 2026-12-09 · **Quy tắc:** `PROJECT_RULES.md` v1.1 · **Giai đoạn:** 1 · **Ưu tiên:** sửa 1.2f, sau đó đối chiếu checklist

## Nền tảng đã hoàn thành

- [x] Git khởi tạo và bản sao đầu tiên trên GitHub (người dùng xác nhận; local có remote `origin`).
- [x] Quy tắc v1.1: `src/db/schema.ts` là Composition Root; `src/core/*` không import module. Bảng phân loại Root/User/Child; Server Components được đọc DB khi tải đầu; quy tắc được nâng phiên bản có ghi lý do.
- [x] Drizzle schema: Root `tags/courses/videos/vocabulary` có `user_id` + soft delete + partial index; `users` dùng ID Auth; `subtitle_cues` kế thừa video. FK kép chặn video gắn course khác owner.
- [x] Mã tách `MIGRATION_DATABASE_URL` (chỉ `drizzle-kit`) và `DATABASE_URL` (chỉ runtime); `.env.example` đã có cả hai. Máy hiện tại có `.env.local` bị Git ignore.
- [x] Migration gốc `drizzle/0000_mighty_caretaker.sql`: đã thử trên PostgreSQL WASM; Supabase hiện có 6 bảng và policy RLS, chưa đối chiếu lịch sử migration.
- [x] `npm run typecheck`, `npm run lint`: 0 lỗi/0 cảnh báo. UI không thay đổi trong đợt này.
- **Lý do v1.1:** xóa mâu thuẫn core/schema; bỏ cột dư ở child; phân quyền hai kết nối DB; dùng cơ chế Server Components của Next.js; cho phép sửa quy tắc có phiên bản.
- **Trạng thái Supabase cần đối chiếu:** đã có kết nối runtime và policy RLS trên DB thử; bài kiểm thử hai user đạt 3 bước đầu, xóa mềm lỗi `42501`. Migration `0001` sửa policy đã soạn, chưa áp dụng; chưa xác nhận Auth/UI.
- **Quy ước xóa mềm:** RLS kiểm tra owner; truy vấn dữ liệu thường lọc `deleted_at IS NULL`. Owner thấy bản đã xóa để khôi phục. Không mở schema `nexus` qua Data API trước khi kiểm thử lại.

## Quy trình

- ChatGPT: kiến trúc, Micro-Steps, manifest. Gemini: code và hướng dẫn từng thao tác cho một Step mỗi lượt.
- Chỉ manifest này lưu trạng thái (<120 dòng). Step đạt kiểm tra thì đổi `[ ]` thành `[x]` trước Step tiếp theo. Không gửi cây thư mục, chat cũ hoặc secret.
- Kiểm tra code: typecheck + lint; Step có UI phải kiểm tra trình duyệt Desktop/Mobile. Không coi bản thử PostgreSQL WASM là bằng chứng migration trên Supabase.

## Step 1.1 — Kết nối Supabase và áp dụng migration sạch

- [ ] **1.1a Tạo project Supabase.** Đạt: project hoạt động, chưa lưu dữ liệu thật.
- [ ] **1.1b Cấu hình `MIGRATION_DATABASE_URL` trong `.env.local`.** Đạt: admin URL kết nối được, file bị Git ignore.
- [ ] **1.1c Áp dụng `npm run db:migrate` lên project mới.** Đạt: schema `nexus` có đúng 6 bảng và migration được ghi nhận.
- [ ] **1.1d Tạo role runtime không `BYPASSRLS`.** Đạt: role đăng nhập được, chưa có quyền truy cập bảng trước khi RLS.
- [ ] **1.1e Cấu hình `DATABASE_URL` trong `.env.local`.** Đạt: ứng dụng kết nối bằng role runtime; không dùng tài khoản admin.

## Step 1.2 — Supabase Auth và RLS

- [ ] **1.2a Bật Email Auth.** Đạt: provider hoạt động.
- [ ] **1.2b Tạo helper `requireAuth()`.** Đạt: server đọc user ID từ phiên đã xác thực.
- [ ] **1.2c Tạo trang đăng nhập.** Đạt: đăng nhập/đăng xuất tài khoản thử được.
- [ ] **1.2d Tạo profile `nexus.users`.** Đạt: ID trùng `auth.users.id`.
- [ ] **1.2e Gắn claim Auth vào transaction Drizzle.** Đạt: `auth.uid()` đúng ID phiên.
- [ ] **1.2f Bật RLS và viết policy sở hữu cho 6 bảng.** Đạt: áp dụng migration `0001`; owner xóa mềm/khôi phục được, truy vấn thường lọc bản đã xóa.
- [ ] **1.2g Cấp quyền bảng tối thiểu cho role runtime.** Đạt: role chỉ đọc/ghi thao tác được policy cho phép.
- [ ] **1.2h Kiểm thử 2 tài khoản qua runtime thật.** Đạt: chạy `node scripts/verify-rls.mjs`; B không đọc/sửa dữ liệu A, xóa mềm/khôi phục đạt, dữ liệu thử rollback.

## Step 1.3 — Học tập: thêm/xem bài học

- [ ] **1.3a Tạo khóa học mẫu.** Đạt: course thuộc user đăng nhập.
- [ ] **1.3b Viết thao tác thêm bài học.** Đạt: video lưu dưới course của đúng owner.
- [ ] **1.3c Tạo form thêm bài học.** Đạt: gửi form lưu một bài học.
- [ ] **1.3d Viết truy vấn danh sách.** Đạt: chỉ trả bài học còn hiệu lực của course thuộc user.
- [ ] **1.3e Tạo màn hình danh sách.** Đạt: Loading/Empty/Error/Success hoạt động trên Desktop/Mobile.
- [ ] **1.3f Kiểm tra luồng hai tài khoản.** Đạt: typecheck, lint, Desktop/Mobile và cô lập dữ liệu đều đạt.

**Sau giai đoạn 1:** Micro-Steps riêng cho Update/Delete, phụ đề, từ vựng, Work và Finance.
