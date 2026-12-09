# PROJECT_RULES.md — HIẾN PHÁP KIẾN TRÚC & VẬN HÀNH TOÀN DIỆN (NEXUS v1.1)
*(Bắt buộc tuân thủ 100%. Mọi dòng code, bảng dữ liệu và thao tác của AI hoặc con người vi phạm bất kỳ điều khoản nào dưới đây đều bị từ chối.)*

---

## TRỤ CỘT 1: KIẾN TRÚC LÕI & CÔ LẬP TUYỆT ĐỐI (ISOLATION & SOLID)
1. **Phân tầng 3 lớp bất biến:**
   - `src/core/*`: Tầng hạ tầng thuần túy (Database, Auth, UI chuẩn, EventBus, AI Adapters, Utils). **Độc lập 100%**, cấm tuyệt đối import bất cứ thứ gì từ `src/modules/*` hay `src/app/*`.
   - `src/modules/<module-name>/*`: Tầng nghiệp vụ cô lập. Chỉ được phép gọi vào `src/core/*`.
   - `src/app/*`: Tầng định tuyến và lắp ráp trang. Chỉ được gọi vào cổng `index.ts` của các module và `src/core/*`.
   - **Ngoại lệ Composition Root:** `src/db/schema.ts` nằm ngoài `src/core/*`, chỉ tập hợp schema từ core và các module cho Drizzle; `src/core/*` không import module hoặc app.
2. **Nguyên tắc Hộp Đen (Strict Encapsulation):**
   - Mỗi module trong `src/modules/<module-name>/` là một thực thể độc lập, chỉ mở duy nhất **1 cổng giao tiếp công khai `src/modules/<module-name>/index.ts`** (Public API).
   - **Cấm tuyệt đối:** Import trực tiếp file nội bộ bên trong một module khác (`import ... from '@/modules/other/internal'`).
3. **Quy chuẩn Tái sử dụng Code (DRY & Pure Functions):**
   - Hàm/Component chỉ dùng trong nội bộ 1 module $\rightarrow$ đặt tại `src/modules/<module-name>/utils/` hoặc `components/`.
   - Hàm/Class dùng chung từ 2 module trở lên $\rightarrow$ bắt buộc đưa lên `src/core/lib/` hoặc `src/core/services/` dưới dạng **Pure Function** hoặc Service độc lập (không gắn logic nghiệp vụ riêng của bất kỳ module nào).
4. **Giao tiếp Phi Tập Trung & Cô Lập Lỗi (Event-Driven + Feature Flags):**
   - Các module không được gọi hàm trực tiếp của nhau. Mọi tương tác chéo giữa các module bắt buộc phải phát và lắng nghe thông qua **Typed Event Bus** tại `src/core/events/` (ví dụ: `eventBus.emit('learning:lesson_completed', payload)`). Nhờ đó, rút bỏ bất kỳ module nào cũng không gây lỗi biên dịch.
   - Mọi module đều phải đăng ký qua file cấu hình `src/core/config/modules.ts` (`enabled: boolean`) và được bọc **Error Boundary riêng** — một module bị lỗi crash chỉ hiển thị thông báo lỗi trong phạm vi ô của module đó, tuyệt đối không làm sập toàn bộ ứng dụng.
5. **Đảo ngược Phụ thuộc (OOP Contracts / Adapters):**
   - Mọi dịch vụ bên thứ ba có thể thay đổi trong tương lai (AI LLM, Dịch thuật, Speech-to-Text, Lưu trữ file) phải định nghĩa `Interface` chuẩn tại `src/core/contracts/` và triển khai lớp thực thi (`Adapter`) tại `src/core/services/`. Khi đổi nhà cung cấp API sau này chỉ cần sửa đúng 1 file Adapter, không chạm vào code nghiệp vụ.

---

## TRỤ CỘT 2: THIẾT KẾ DỮ LIỆU VĨNH CỬU (DATABASE & DATA INTEGRITY)
1. **Cô lập Schema & Chống Khóa Chết:**
   - Schema của từng module đặt tại `src/modules/<module-name>/db/schema.ts`; `src/db/schema.ts` là Composition Root tập hợp schema module và `src/core/db/schema.ts` mà không tạo phụ thuộc ngược từ core.
   - **Cấm Khóa Ngoại (Foreign Key) cứng giữa các Module:** Bảng của Module A tuyệt đối không được tạo FK cứng sang bảng của Module B (chỉ cho phép FK tới bảng lõi `users` hoặc `tags` của `core`, hoặc lưu dạng tham chiếu mềm `ref_id` + `ref_type`) để tách rời dữ liệu khi gỡ bỏ module mà không làm kẹt Database.
2. **Cấu trúc Bảng Tiêu Chuẩn:**
   - **Root Entities** (`tags`, `courses`, `videos`, `vocabulary`): có `id` (UUID Primary Key), `user_id` (UUID), `created_at`, `updated_at`, `deleted_at` (Soft Delete) và partial index cho bản ghi chưa xóa.
   - **Bảng định danh `users`:** `id` trùng `auth.users.id`, có `created_at`, `updated_at`, `deleted_at`; không lặp `user_id`.
   - **Child Entities** (`subtitle_cues` thuộc video): có `id`, khóa ngoại `video_id` với `onDelete: 'cascade'`, `created_at`, `updated_at`; kế thừa quyền sở hữu và trạng thái xóa từ video, không lặp `user_id` hoặc `deleted_at`.
   - Quy ước đặt tên: Database (tên bảng, tên cột) dùng `snake_case`; code TypeScript dùng `camelCase`.
3. **Quy luật Nâng Cấp Không Phá Vỡ (Expand & Contract):**
   - Nghiêm cấm xóa hoặc đổi kiểu dữ liệu của cột đang hoạt động. Khi nâng cấp tính năng sau này, chỉ được **thêm cột mới (nullable)** hoặc **tạo bảng mới** để đảm bảo tương thích ngược 100% với dữ liệu cũ.
4. **Đánh Chỉ Mục Bắt Buộc (Indexing):**
   - Mọi cột dùng để lọc hoặc tìm kiếm thường xuyên (`user_id`, `deleted_at`, khóa ngoại, từ khóa tìm kiếm) bắt buộc phải đánh Index ngay trong schema Drizzle để tốc độ truy vấn không bị chậm đi khi dữ liệu tăng lên hàng triệu dòng.
5. **Tách quyền kết nối Database:**
   - `MIGRATION_DATABASE_URL` dùng quyền quản trị chỉ cho `drizzle-kit`; `DATABASE_URL` dùng role runtime quyền tối thiểu, không `BYPASSRLS`, và chịu RLS. Không dùng chung hai URL hoặc đưa quyền migration vào ứng dụng.

---

## TRỤ CỘT 3: QUẢN LÝ TRẠNG THÁI & LUỒNG DỮ LIỆU (STATE & CACHING)
1. **Phân tách rạch ròi 3 loại State:**
   - **Server State** (dữ liệu lấy từ Database): Next.js Server Components được đọc trực tiếp DB cho lần tải trang đầu tiên; dùng **TanStack Query** cho tương tác cập nhật và đồng bộ phía Client. Không sao chép dữ liệu DB vào `useState` cục bộ một cách thủ công.
   - **Global Client State** (trạng thái giao diện xuyên trang như trình phát Audio/Video, Theme, trạng thái đóng/mở Sidebar): Quản lý qua **Zustand** (chia nhỏ thành từng store độc lập theo chức năng).
   - **URL State** (bộ lọc, từ khóa tìm kiếm, tab đang mở, trang hiện tại): Lưu trực tiếp trên URL Search Params (`?tab=...&q=...`) để người dùng tải lại trang hoặc chia sẻ đường dẫn vẫn giữ nguyên đúng trạng thái.
2. **Chống Thao Tác Trùng Lặp (Idempotency & Optimistic UI):**
   - Mọi nút bấm lưu, tạo mới hoặc gửi dữ liệu bắt buộc phải khóa trạng thái (`isPending` / `disabled`) trong lúc đang xử lý để chống bấm đúp tạo ra dữ liệu rác trùng lặp.

---

## TRỤ CỘT 4: BẢO MẬT & PHÂN QUYỀN ĐA TẦNG (ZERO-TRUST SECURITY)
1. **Bảo vệ Kép (Defense in Depth):**
   - **Lớp 1 (Server Action / API):** Mọi hàm đọc/ghi dữ liệu đều phải gọi helper `requireAuth()` để lấy `userId` trực tiếp từ phiên đăng nhập trên máy chủ, **tuyệt đối không tin tưởng `userId` gửi từ trình duyệt lên**.
   - **Lớp 2 (Database RLS):** Bật 100% **Row Level Security (RLS)** trên Supabase cho toàn bộ các bảng dữ liệu.
2. **Kiểm soát Đầu Vào & Biến Môi Trường (Validation & Sanitization):**
   - 100% dữ liệu đầu vào từ người dùng hoặc API ngoài phải đi qua bộ lọc **Zod Schema** trước khi chạm vào Database.
   - Mọi biến môi trường bí mật (`MIGRATION_DATABASE_URL`, `DATABASE_URL`, API Keys) chỉ được đọc tại Server và phải được kiểm tra tính hợp lệ qua `src/core/config/env.ts` bằng Zod ngay khi khởi động ứng dụng; tuyệt đối không gắn tiền tố `NEXT_PUBLIC_`. `MIGRATION_DATABASE_URL` chỉ thuộc quy trình migration; runtime chỉ dùng `DATABASE_URL` với role bị ràng buộc RLS.

---

## TRỤ CỘT 5: CHẤT LƯỢNG CODE & CHỐNG PHÌNH TO (CODE HYGIENE)
1. **Giới hạn Kích thước Nghiêm Ngặt (Anti-Bloat Limit):**
   - **Mỗi file code tối đa 200–250 dòng.** Mỗi hàm tối đa 40–50 dòng và chỉ làm **1 nhiệm vụ duy nhất (Single Responsibility)**. Nếu vượt ngưỡng bắt buộc phải tách nhỏ thành component con, custom hook (`use-*.ts`) hoặc service con.
2. **TypeScript Kỷ Luật Thép:**
   - Bật `strict: true` và `noUncheckedIndexedAccess: true`. Cấm tuyệt đối dùng kiểu `any`, `@ts-ignore`, và `console.log` rác trong code chính thức.
3. **Chuẩn Hóa Phản Hồi (Uniform Result Pattern):**
   - Mọi Server Action và Service đều phải trả về một định dạng thống nhất `Result<T>`: `{ success: true, data: T } | { success: false, code: string, message: string }`. Cấm ném lỗi tự do (unhandled throw) làm sập giao diện người dùng.

---

## TRỤ CỘT 6: GIAO DIỆN ĐA THIẾT BỊ & TRẢI NGHIỆM (ADAPTIVE UI/UX)
1. **Tương thích Tuyệt đối PC – iPad – Mobile:**
   - Thiết kế Mobile-First bằng Tailwind CSS + `shadcn/ui`; dùng `min-h-dvh` thay cho `100vh`; tôn trọng `safe-area-inset` của thiết bị di động để nội dung không bị che khuất.
   - Cỡ chữ ô nhập liệu (`input`, `textarea`) tối thiểu `16px` (`text-base`) để chống trình duyệt iOS Safari tự động phóng to màn hình khi chạm vào.
   - Vùng chạm của mọi nút bấm tối thiểu `44x44px`; cấm giấu tính năng sau thao tác rê chuột `hover` (mọi tính năng như tra từ, mở menu phải hoạt động mượt bằng thao tác chạm/click trên iPad và điện thoại).
2. **Đầy đủ 4 Trạng Thái Màn Hình:**
   - Mọi màn hình tải dữ liệu đều phải xử lý đủ 4 trạng thái: **Loading** (Skeleton), **Empty State** (giao diện trống kèm nút hướng dẫn hành động đầu tiên), **Error State** (thông báo lỗi thân thiện kèm nút thử lại), và **Success**.

---

## TRỤ CỘT 7: QUAN SÁT & XỬ LÝ SỰ CỐ (OBSERVABILITY)
1. **Ghi Log Có Cấu Trúc (Structured Logger):**
   - Mọi lỗi hệ thống ở tầng Server đều phải đi qua bộ ghi log trung tâm `Logger` (`src/core/lib/logger.ts`), ghi rõ định dạng `[Module] - [Action] - [UserId] - [ErrorDetail]` để truy vết chính xác nguyên nhân trong vòng 5 giây.

---

## TRỤ CỘT 8: TỐI ƯU TÀI NGUYÊN & CHI PHÍ AI (AI & PERFORMANCE)
1. **Kiểm soát Chi phí & Tốc độ API Ngoài (Content-Hash Cache):**
   - Mọi lệnh gọi dịch vụ AI bên ngoài (dịch thuật, tạo phụ đề song ngữ, phân tích ngữ pháp, tóm tắt) bắt buộc phải đi qua lớp Cache trong Database dựa trên mã băm nội dung (`content_hash`) — nội dung nào đã xử lý rồi thì lấy ngay từ DB, tuyệt đối không gọi lại API lần thứ hai cho cùng một nội dung.

---

## TRỤ CỘT 9: QUY TRÌNH KIỂM SOÁT CHẤT LƯỢNG (QUALITY GATES)
1. **Tiêu chuẩn Hoàn Thành (Definition of Done):**
   - Một bước phát triển chỉ được coi là hoàn thành khi đạt đủ cả 3 điều kiện:
     1. Chạy `npm run typecheck` đạt 0 lỗi TypeScript.
     2. Chạy `npm run lint` đạt 0 cảnh báo vi phạm quy tắc kiến trúc.
     3. Đã chạy kiểm thử thực tế trên trình duyệt ở cả hai khung hình Desktop và Mobile.

---

## TRỤ CỘT 10: GIAO THỨC PHỐI HỢP 2 AI & TIẾT KIỆM TOKEN
1. **Phân Vai Cố Định:**
   - **ChatGPT (Architect & Planner):** Chịu trách nhiệm thiết kế luồng nghiệp vụ, bẻ nhỏ công việc thành danh sách Micro-Steps trong `PROJECT_MANIFEST.md` và cập nhật trạng thái tiến độ.
   - **Gemini (Builder & Step-by-Step Tutor):** Chịu trách nhiệm viết code chi tiết tuân thủ 100% 13 trụ cột này, hướng dẫn từng thao tác nhỏ theo kiểu cầm tay chỉ việc (xong 1 bước kiểm tra đạt mới sang bước tiếp theo).
2. **Luật Tiết Kiệm Token & Chống Vòng Lặp Sửa Lỗi:**
   - **Single Source of Truth:** Chỉ dùng file `PROJECT_MANIFEST.md` (giữ dưới 120 dòng) để đồng bộ trạng thái giữa các phiên chat. Không gửi lại toàn bộ cây thư mục hay lịch sử chat cũ.
   - **Full-File Output (Chống cắt xén code):** Khi xuất code cho bất kỳ file nào, AI phải xuất **100% nội dung hoàn chỉnh sạch sẽ của file đó** (nhờ giới hạn dưới 250 dòng nên file rất ngắn), tuyệt đối không viết tắt kiểu `// ... code cũ giữ nguyên`.
   - **Micro-Step Gate:** Chỉ làm đúng 1 bước nhỏ mỗi lượt; chỉ đánh dấu `[x]` vào `PROJECT_MANIFEST.md` sau khi đã chạy kiểm tra đạt chuẩn.

---

## TRỤ CỘT 11: AN TOÀN DỮ LIỆU, MÚI GIỜ & OFFLINE RESILIENCE
1. **Chuẩn Múi Giờ Toàn Cầu:**
   - Mọi cột thời gian trong Database bắt buộc dùng kiểu `timestamptz` (lưu chuẩn UTC), chỉ chuyển đổi sang múi giờ địa phương ở tầng giao diện hiển thị để chống lệch ngày hoặc đứt chuỗi streak giữa các thiết bị.
2. **Chống Mất Dữ Liệu Khi Mạng Yếu (Draft Auto-Save):**
   - Mọi form nhập liệu dài hoặc trình ghi chú bắt buộc phải tự động lưu nháp xuống bộ nhớ cục bộ (`localStorage` hoặc `IndexedDB`) theo thời gian thực trước khi gửi lên Server; chỉ xóa bản nháp sau khi nhận được phản hồi `success: true`.
3. **Quyền Sở Hữu & Xuất Dữ Liệu (Data Portability):**
   - Tích hợp tính năng cho phép người dùng xuất toàn bộ dữ liệu cá nhân ra file định dạng chuẩn (`JSON`) ngay trong phần Core Settings để phòng ngừa mọi rủi ro về hạ tầng.

---

## TRỤ CỘT 12: QUẢN TRỊ THƯ VIỆN & BẢO TRÌ DÀI HẠN (DEPENDENCY HYGIENE)
1. **Nguyên Tắc Tối Giản Thư Viện:**
   - Không cài thêm thư viện bên thứ ba cho các tác vụ nhỏ có thể tự viết bằng Pure TypeScript trong dưới 50 dòng code.
   - Bắt buộc commit file khóa phiên bản (`package-lock.json` hoặc `pnpm-lock.yaml`) và tạo một nhánh Git riêng trước mỗi lần nâng cấp phiên bản các gói thư viện lõi.

---

## TRỤ CỘT 13: CƯỠNG CHẾ TỰ ĐỘNG & KHÓA CHẶT KỶ LUẬT (AUTOMATED ENFORCEMENT)
1. **Hàng Rào Kỹ Thuật Tự Động (ESLint & TypeScript Gate):**
   - Cấu hình ESLint rule `max-lines: ["error", { "max": 250, "skipBlankLines": true, "skipComments": true }]` để hệ thống tự động báo lỗi nếu bất kỳ file nào phình quá 250 dòng code thực tế.
   - Cấu hình `no-restricted-imports` (hoặc `eslint-plugin-boundaries`) để tự động chặn đứng mọi hành vi `src/core` import từ `src/modules`, hoặc Module A import file nội bộ của Module B.
2. **Quản lý phiên bản Hiến pháp:**
   - `PROJECT_RULES.md` được nâng phiên bản có chủ đích (`v1.1`, `v1.2`...) khi cần thay đổi kiến trúc; mỗi lần phải ghi rõ lý do và cập nhật `PROJECT_MANIFEST.md`. Không sửa quy tắc tùy tiện giữa các Micro-Step.

---
