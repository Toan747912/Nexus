# Spec 01 — Bản thử Giảng viên AI (Step 2.3)

## 1. Kiến trúc & Bảo mật API
- **Khóa API AI (`GEMINI_API_KEY`, `OPENAI_API_KEY`):** chỉ lưu trong `.env.local` (Git ignored), không có tiền tố `NEXT_PUBLIC_`, chỉ đọc trong các module `server-only` (Route Handler / Server Action).
- **Phân quyền:** Mọi thao tác lưu/đọc dữ liệu bài học, đoạn nguồn, hồ sơ đánh giá đều lấy `userId` từ `requireAuth()` và thực thi qua `withUserDb(userId, ...)`.

## 2. Dữ liệu & Truy xuất nguồn (2.3a – 2.3b)
- **Nguồn bài học:** Hỗ trợ trích xuất phụ đề/transcript công khai từ URL hợp lệ (ví dụ YouTube) hoặc nhập trực tiếp văn bản/transcript kèm mốc thời gian/thứ tự đoạn khi nguồn yêu cầu đăng nhập hoặc chặn trích xuất.
- **Chuẩn hóa đoạn nguồn:** Chia nội dung thành các đoạn ngắn (`segments`) có đánh số vị trí (`index` / `startMs`–`endMs`), câu tiếng Anh gốc (`enText`), nghĩa/giải thích tiếng Việt (`viText` tùy chọn) và nguồn gốc bài học.

## 3. Cơ chế Dạy, Dẫn dắt & Đánh giá (2.3c – 2.3f)
- **Hai lớp nội dung:** Giải thích kiến thức bằng tiếng Việt trước, đối chiếu trực tiếp câu tiếng Anh gốc; giảm dần hỗ trợ dịch khi người học tiến bộ.
- **Chẩn đoán & Đánh giá:** Không cố định số câu hỏi; phân biệt kẹt do từ vựng, nghe hay kiến thức nền; đối chiếu câu trả lời với đoạn nguồn để nêu phần đã hiểu/chưa chắc/cần học lại; lưu hồ sơ tiến bộ riêng (kiến thức vs tiếng Anh) có thể xem/sửa.

## 4. Giao diện & Nghiệm thu (2.3g)
- Đủ 4 trạng thái UI (`Loading`, `Empty`, `Error`, `Success`) trên Desktop và Mobile.
- Đạt `npm run typecheck`, `npm run lint`, kiểm thử 2 tài khoản A/B độc lập.