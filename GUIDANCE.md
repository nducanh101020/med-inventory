# Hướng Dẫn Sử Dụng Bộ Skills Trong Dự Án `med-inventory`

Tài liệu này tổng hợp đầy đủ quy trình làm việc, danh sách các skill đã cài trong `.agents/skills/`, vai trò từng file cấu hình, và các tình huống thực tế khi phát triển dự án (đặc biệt là backend NestJS trong `med-api/`).

---

## 1. Tổng Quan Kiến Trúc Tài Liệu & Cấu Hình

| File / Thư mục | Vai trò |
| :--- | :--- |
| `AGENTS.md` | Quy tắc gốc của repo; trỏ tới cấu hình `docs/agents/*` và tóm tắt workflow 4 bước. Antigravity tự đọc khi mở repo. |
| `docs/agents/issue-tracker.md` | Quy ước lưu spec và ticket dưới dạng local markdown trong `.scratch/`. |
| `docs/agents/domain.md` | Quy tắc nhắc agent đọc `GLOSSARY.md` và `docs/adr/` trước khi thiết kế/code. |
| `PLAN_NGHIEP_VU.md` | Đặc tả nghiệp vụ gốc (4 màn hình: Kho Lẻ, Kho Chính, Thầu & Tiếp Liệu, Tổng Quan). |
| `SPEC.md` | Đặc tả kỹ thuật mức khái niệm (`SheetFeedPort`, domain shapes, cross-sheet joins, quy tắc parse/export). |
| `.scratch/<feature-slug>/` | Thư mục làm việc cho từng tính năng/giai đoạn: chứa `spec.md` và `issues/01-...md` (được **giữ tracked trong Git** để push/pull giữa các máy). |
| `GLOSSARY.md` *(tạo khi cần)* | Từ điển thuật ngữ nghiệp vụ chuẩn (ví dụ phân biệt `ID VT`, `Mã VT`, `Mã`, `Phần`, `Thực dùng`, ...). **Không** chứa workflow hay implementation details. |
| `docs/adr/` *(tạo khi cần)* | Ghi lại các quyết định kiến trúc khó đảo ngược (ADR). |
| `.agents/skills/` | Chứa toàn bộ skill của dự án (đồng bộ với `skills-lock.json`). |
| `graphify-out/` | Knowledge graph của repo; cập nhật sau khi `git commit` theo `.agents/rules/graphify.md`. |

---

## 2. Luồng Làm Việc Chuẩn (4 Bước Thủ Công)

Các skill điều phối chính (`grill-with-docs`, `grill-me`, `to-spec`, `to-tickets`, `implement`, `implement-spec`) đều có cờ `disable-model-invocation: true`, nghĩa là **agent sẽ không tự nhảy bước** — bạn chủ động gọi từng lệnh ở mỗi mốc chuyển pha để kiểm soát chất lượng thiết kế trước khi code.

```text
[1. /grill-with-docs] ──▶ [2. /to-spec] ──▶ [3. /to-tickets] ──▶ [4. /implement hoặc /implement-spec]
   Chốt kiến trúc,            Ghi spec vào       Cắt thành ticket       Tự chạy: tdd ──▶ code ──▶ commit
   seam, GLOSSARY, ADR        .scratch/...       dọc + Blocked by       ──▶ code-review ──▶ fix
```

### Bước 1: Chốt kiến trúc & nghiệp vụ — `/grill-with-docs` *(hoặc `/grill-me`)*
- **Khi nào dùng:** Bắt đầu một feature mới, hoặc chuyển từ `PLAN_NGHIEP_VU.md` / `SPEC.md` sang chốt kiến trúc code cụ thể trong `med-api/`.
- **Cách gọi ví dụ:**
  - `/grill-with-docs Dựa trên SPEC.md và PLAN_NGHIEP_VU.md, hãy chốt kiến trúc code cho med-api (Screen 4 trước: module, SheetFeedPort lấy dữ liệu từ đâu, cache trên Cloudflare Workers, và testing seam với Vitest).`
- **Kết quả:**
  - Agent sẽ phỏng vấn từng câu hỏi ngắn để làm rõ các điểm mơ hồ (sử dụng engine `grilling`).
  - Tự động gọi `domain-modeling` để cập nhật `GLOSSARY.md` (khi chốt thuật ngữ dễ nhầm) và `docs/adr/` (nếu có quyết định kiến trúc lớn, khó đảo ngược).
- **Khác biệt giữa 2 lệnh:**
  - Dùng **`/grill-with-docs`** khi làm việc trên codebase thật (muốn lưu thuật ngữ/ADR).
  - Dùng **`/grill-me`** khi chỉ muốn phỏng vấn nhanh ý tưởng/nghiệp vụ thuần túy.

### Bước 2: Đóng gói thành Spec — `/to-spec`
- **Khi nào dùng:** Ngay sau khi bạn và agent đã thảo luận xong ở Bước 1 và mọi câu hỏi thiết kế đã rõ.
- **Cách gọi ví dụ:**
  - `/to-spec Lưu spec cho màn hình Quản lý Thầu (Screen 4) vào .scratch/screen-4-tenders/spec.md`
- **Kết quả:**
  - Không hỏi lại dài dòng — tổng hợp toàn bộ thống nhất ở Bước 1 thành file `.scratch/<feature-slug>/spec.md`, gồm: Problem Statement, Solution, User Stories, Implementation Decisions, Testing Seams (cần bạn xác nhận seam lần cuối), Out of Scope.

### Bước 3: Bóc tách thành các Ticket cắt dọc — `/to-tickets`
- **Khi nào dùng:** Sau khi đã có `spec.md` (hoặc sau khi thống nhất kế hoạch rõ ràng).
- **Cách gọi ví dụ:**
  - `/to-tickets Đọc .scratch/screen-4-tenders/spec.md và chia thành các ticket cắt dọc`
- **Kết quả:**
  - Agent đề xuất danh sách ticket dạng **vertical slice** (mỗi ticket chạy xuyên từ port/parser → service → controller/endpoint → test, không tách ngang theo kiểu 1 ticket toàn DTO, 1 ticket toàn service).
  - Hỏi lại bạn về độ mịn và thứ tự phụ thuộc (`Blocked by`).
  - Khi bạn duyệt xong, ghi từng file vào `.scratch/<feature-slug>/issues/01-<slug>.md`, `02-<slug>.md`, ... với `Status: ready-for-agent`.

### Bước 4: Code, Test & Review — `/implement` hoặc `/implement-spec`
- **Chọn 1 trong 2 cách:**
  - **Làm từng ticket (khuyên dùng khi muốn kiểm soát sát từng bước):**
    - `/implement .scratch/screen-4-tenders/issues/01-ten-ticket.md`
  - **Chạy tự động toàn bộ spec (nhiều subagent song song theo task graph):**
    - `/implement-spec .scratch/screen-4-tenders/spec.md`
- **Điều gì xảy ra tự động bên trong Bước 4:**
  - Bạn **không** cần gọi riêng `tdd` hay `code-review`: `implement` / `implement-spec` sẽ tự động:
    1. Gọi **`tdd`** để viết test trước theo đúng testing seam đã chốt (Vitest), rồi implement code đạt chuẩn **`nestjs-best-practices`**.
    2. Chạy typecheck và test thường xuyên.
    3. Commit code trên branch hiện tại.
    4. Gọi **`code-review`** (chạy song song 2 luồng: kiểm tra coding standards + 12 Fowler code smells, và đối chiếu ngược lại `spec.md`) rồi sửa tiếp các vấn đề phát hiện được.

---

## 3. Bảng Tra Cứu Toàn Bộ Skills Đã Cài

### Nhóm lập kế hoạch & mô hình hóa
| Skill | Cách kích hoạt | Công dụng chính |
| :--- | :--- | :--- |
| `grill-with-docs` | Gõ `/grill-with-docs` | Phỏng vấn chốt thiết kế/kiến trúc + tạo `GLOSSARY.md` và `docs/adr/`. |
| `grill-me` | Gõ `/grill-me` | Phỏng vấn nhanh để làm rõ ý tưởng/nghiệp vụ (không tạo glossary/ADR). |
| `grilling` | *Tự chạy ngầm* | Bộ quy tắc phỏng vấn nền cho `grill-me` và `grill-with-docs`. |
| `domain-modeling` | *Tự chạy hoặc `/domain-modeling`* | Chuẩn hóa thuật ngữ trong `GLOSSARY.md` và ghi quyết định ở `docs/adr/`. |
| `codebase-design` | *Tự tham chiếu hoặc `/codebase-design`* | Thiết kế deep modules, chọn ranh giới module và testing seam. |
| `to-spec` | Gõ `/to-spec` | Tổng hợp cuộc trao đổi thành `.scratch/<feature-slug>/spec.md`. |
| `to-tickets` | Gõ `/to-tickets` | Chia spec thành các vertical-slice tickets kèm `Blocked by`. |

### Nhóm implement & đảm bảo chất lượng
| Skill | Cách kích hoạt | Công dụng chính |
| :--- | :--- | :--- |
| `implement` | Gõ `/implement <ticket>` | Implement 1 ticket (tự gọi `tdd`, commit, rồi gọi `code-review`). |
| `implement-spec` | Gõ `/implement-spec <spec>` | Điều phối subagent làm toàn bộ tickets của 1 spec theo task graph. |
| `tdd` | *Tự chạy trong `implement` hoặc `/tdd`* | Quy trình red → green → refactor tại seam đã thống nhất. |
| `code-review` | *Tự chạy trong `implement` hoặc `/code-review`* | Review diff theo 2 trục độc lập: Standards (kèm 12 Fowler smells) & Spec. |
| `nestjs-best-practices` | *Tự áp dụng khi đụng code NestJS* | Best practices về module, DI, bảo mật, hiệu năng, testing cho `med-api/`. |

### Nhóm vận hành repo & đồ thị kiến thức
| Skill / Công cụ | Cách kích hoạt | Công dụng chính |
| :--- | :--- | :--- |
| `graphify` | `/graphify . --update` hoặc `/graphify query "..."` | Cập nhật `graphify-out/` sau mỗi `git commit` và truy vấn kiến trúc codebase. |
| `setup-matt-pocock-skills` *(global)* | `/setup-matt-pocock-skills` | Chỉ dùng lại nếu sau này bạn muốn chuyển issue tracker từ `.scratch/` sang GitHub Issues / GitLab. |

---

## 4. Hướng Dẫn Áp Dụng Ngay Cho Dự Án Hiện Tại

Hiện tại bạn đã có sẵn `PLAN_NGHIEP_VU.md` và `SPEC.md` (chưa gắn chặt tech stack NestJS), cùng khung `med-api/` mới dựng. Thứ tự gợi ý để bắt đầu code mượt nhất:

1. **Chốt kiến trúc `med-api/` (nên làm theo từng màn hình hoặc 1 khung nền trước):**
   - Gõ `/grill-with-docs` kèm yêu cầu chốt kiến trúc cho `med-api/` dựa trên `SPEC.md` & `PLAN_NGHIEP_VU.md` (ví dụ: chốt cách `SheetFeedPort` đọc Google Sheets thực tế, nơi parse/sanitize dữ liệu, thư viện xuất `.xlsx` tương thích Cloudflare Workers, cấu trúc module trong `med-api/src/`).
2. **Xuất Spec & Ticket cho phần đầu tiên (ví dụ lõi parser + Screen 4):**
   - Gõ `/to-spec` → kiểm tra seam test → Gõ `/to-tickets` → duyệt danh sách tickets trong `.scratch/<feature-slug>/issues/`.
3. **Code từng ticket:**
   - Gõ `/implement .scratch/<feature-slug>/issues/01-...md` (hoặc `/implement-spec`).
4. **Sau khi commit xong:**
   - Cập nhật knowledge graph theo `.agents/rules/graphify.md` (`graphify update .` nếu chỉ sửa code, `/graphify . --update` nếu có sửa file `.md`).

---

## 5. Khi Push Lên Remote & Pull Về Máy Khác

- **Không cần chạy lại bất kỳ lệnh setup nào** sau khi `git pull`.
- Chỉ cần đảm bảo bạn đã commit: `AGENTS.md`, `docs/agents/`, `.agents/`, `skills-lock.json`, và thư mục `.scratch/` (nếu đang làm dở feature).
- Khi mở repo trên máy mới (hoặc bắt đầu phiên chat mới), Antigravity sẽ tự đọc `AGENTS.md` và nhận diện toàn bộ `.agents/skills/` cùng các ticket đang mở trong `.scratch/`.
- *(Mẹo dọn dẹp)*: Khi một feature trong `.scratch/<feature-slug>/` đã implement và merge xong hoàn toàn, bạn có thể giữ lại để tham khảo hoặc xóa thư mục feature đó đi cho gọn repo.
