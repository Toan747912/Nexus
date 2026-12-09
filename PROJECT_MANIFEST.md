# Nexus — Project Manifest

**Ngày:** 2026-12-09 · **Quy tắc:** `PROJECT_RULES.md` v1.0-FINAL (13 trụ cột) · **Giai đoạn:** 1 · **Bước kế tiếp:** 1.1a

## Hiện trạng

- Next.js App Router, TypeScript strict + `noUncheckedIndexedAccess`, Tailwind v4, shadcn/ui, Drizzle/PostgreSQL; UI sidebar desktop/tablet và bottom bar mobile.
- Có 6 bảng Core/Learning và migration nháp `drizzle/0000_mighty_victor_mancha.sql`; chưa áp dụng lên Supabase. Chưa có Auth, RLS, CRUD.
- ESLint có `max-lines` 250, `max-lines-per-function` 50, chặn `any`, `@ts-ignore`, `console.log` và import sai tầng; lint/typecheck đạt. Chưa kiểm tra UI Desktop/Mobile theo Definition of Done.
- **Chưa tuân thủ đầy đủ v1.0-FINAL:** schema hiện thiếu một số cột chuẩn, index và đường dẫn yêu cầu; cần sửa trước migration. Trụ cột 1 cấm core import module nhưng Trụ cột 2 yêu cầu core tập hợp schema module; phải thống nhất cách giải quyết mâu thuẫn này trước khi đổi đường dẫn schema. Không đánh dấu đạt khi còn blocker.
- npm audit production lúc khởi tạo: 0 cảnh báo; devDependencies: 4 cảnh báo mức vừa từ chuỗi `drizzle-kit`.

## Quy trình 2 AI

- **ChatGPT (Planner/Architect):** thiết kế luồng, chia Micro-Steps, giải quyết mâu thuẫn kiến trúc và cập nhật manifest.
- **Gemini (Builder/Tutor):** làm từng Step, hướng dẫn từng thao tác/lệnh; không chuyển Step trước khi kiểm tra đạt.
- Manifest này là nơi duy nhất ghi trạng thái (<120 dòng). Chỉ đọc file cần thiết; không yêu cầu cây thư mục hoặc chat cũ. Không ghi secret vào chat/Git.
- Sau mỗi Step: chạy `npm run typecheck`, `npm run lint`, kiểm tra thực tế Desktop/Mobile khi có UI; đạt thì đổi `[ ]` thành `[x]` ngay trước Step kế. Khi xuất code file, xuất toàn bộ nội dung file.

## Giai đoạn 1 — Micro-Steps

### Step 1.1 — Kết nối Supabase và đẩy migration

- [ ] **1.1a Tạo project Supabase.** Đạt: project hoạt động; giữ connection string bí mật.
- [ ] **1.1b Chốt vị trí tập hợp schema không phá quy tắc cô lập core.** Đạt: quyết định kiến trúc được ghi ngắn trong manifest; không còn mâu thuẫn Trụ cột 1/2.
- [ ] **1.1c Chuẩn hóa schema Drizzle theo v1.0-FINAL.** Đạt: cả 6 bảng đủ cột chuẩn, index và đường dẫn đã chốt.
- [ ] **1.1d Tạo lại migration chưa áp dụng.** Đạt: SQL khớp schema chuẩn và được rà soát.
- [ ] **1.1e Cấu hình `DATABASE_URL` trong `.env.local`.** Đạt: kết nối local thành công; file bị Git ignore.
- [ ] **1.1f Chạy `npm run db:migrate`.** Đạt: Supabase có schema `nexus` và đúng 6 bảng.

### Step 1.2 — Supabase Auth và RLS

- [ ] **1.2a Bật Email Auth.** Đạt: provider Email hoạt động.
- [ ] **1.2b Tạo helper `requireAuth()` phía server.** Đạt: đọc user ID từ phiên đã xác thực.
- [ ] **1.2c Tạo trang đăng nhập.** Đạt: đăng nhập/đăng xuất tài khoản thử được.
- [ ] **1.2d Tạo profile Core sau đăng nhập.** Đạt: profile UUID trùng `auth.users.id`.
- [ ] **1.2e Tạo DB role runtime không bypass RLS.** Đạt: role chỉ có quyền cần thiết trên `nexus`.
- [ ] **1.2f Gắn claim Auth vào transaction Drizzle.** Đạt: `auth.uid()` bằng ID phiên hiện tại.
- [ ] **1.2g Bật RLS và policy sở hữu cho 6 bảng.** Đạt: mọi bảng bật RLS và policy giới hạn đúng owner.
- [ ] **1.2h Kiểm thử 2 tài khoản.** Đạt: B không thể đọc/sửa dữ liệu A qua truy vấn thật.

### Step 1.3 — Module Học tập: thêm/xem bài học

- [ ] **1.3a Tạo khóa học mẫu.** Đạt: course thuộc đúng user đăng nhập.
- [ ] **1.3b Viết thao tác thêm bài học.** Đạt: video lưu dưới course của user hiện tại.
- [ ] **1.3c Tạo form thêm bài học.** Đạt: gửi form tạo một bài học thành công.
- [ ] **1.3d Viết truy vấn danh sách bài học.** Đạt: chỉ trả bài học của course thuộc user hiện tại.
- [ ] **1.3e Tạo màn hình danh sách.** Đạt: có Loading, Empty, Error, Success trên Desktop/Mobile.
- [ ] **1.3f Kiểm tra luồng thêm/xem.** Đạt: typecheck, lint, kiểm thử hai kích thước màn hình và cô lập hai user đều đạt.

**Phạm vi:** giai đoạn này chỉ Create/Read; Update/Delete, phụ đề, từ vựng, Work và Finance sẽ có Micro-Steps riêng.
