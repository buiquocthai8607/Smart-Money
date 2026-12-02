<div align="center">

# 💚 SMART MONEY — Quản Lý Thu Chi Cá Nhân Thông Minh

**Website theo dõi thu chi, nhiều ví tiền, ngân sách, mục tiêu tiết kiệm và phân tích tài chính cá nhân**

[![React](https://img.shields.io/badge/React-18-059669?style=flat-square&logo=react&logoColor=white)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-Strict-047857?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Vite](https://img.shields.io/badge/Vite-5-059669?style=flat-square&logo=vite&logoColor=white)](https://vitejs.dev/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-3-0D9488?style=flat-square&logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![Vitest](https://img.shields.io/badge/Vitest-Unit_Tests-059669?style=flat-square&logo=vitest&logoColor=white)](https://vitest.dev/)

</div>

---

## 1. Thông tin sinh viên & Cá nhân hóa đề tài (Buổi 2)

| Hạng mục | Giá trị |
| :--- | :--- |
| **MSSV** | `6651071068` |
| **Tên thư mục dự án** | `6651071068_LAB2` |
| **Tên Repository gợi ý** | `6651071068-lab2-quan-ly-thu-chi-ca-nhan` |
| **Tổng chữ số MSSV (`S`)** | `6 + 6 + 5 + 1 + 0 + 7 + 1 + 0 + 6 + 8 = 40` |
| **Mã chủ đề (`D = S mod 15`)** | `40 mod 15 = 10` *(Triển khai theo chủ đề **Quản lý chi tiêu cá nhân — SMART MONEY**, tương ứng mục D = 4 trong bảng đề tài)* |
| **Bộ 3 tính năng (`F = 68 mod 10`)** | **`F = 8`** → Biểu đồ thống kê · Form nhiều bước có validate · Phân trang |
| **Màu chủ đạo (`C = 6 mod 5`)** | **`C = 1`** → **Emerald (`#059669`)** *(kết hợp `#047857` cho nút bấm nền đậm đạt chuẩn tương phản WCAG AA)* |

---

## 2. Tính năng nổi bật

### Bộ 3 tính năng bắt buộc (`F = 8`)
1. **Biểu đồ thống kê trực quan (`SpendingCharts.tsx`):**
   - **Biểu đồ cột** so sánh **Thu nhập** và **Chi tiêu** trong 6 tháng gần nhất (tương tác hover/focus xem số liệu từng tháng).
   - **Biểu đồ tròn (Donut Chart)** phân bổ cơ cấu chi tiêu theo danh mục với tỷ trọng phần trăm và tổng chi tại tâm.
2. **Form nhiều bước có validate (`MultiStepTransactionModal.tsx`):**
   - **Bước 1 (Số tiền & Ví):** Chọn Thu / Chi / Chuyển ví nội bộ, kiểm tra số tiền `> 0`, kiểm tra ví nguồn khác ví đích, ngày giao dịch hợp lệ.
   - **Bước 2 (Phân loại & Chi tiết):** Kiểm tra độ dài tiêu đề, **tự động gợi ý danh mục theo từ khóa** (ví dụ: *"cà phê"*, *"grab"*, *"lương"*, *"sách"*), gắn nhãn (`Thiết yếu`, `Không thiết yếu`, `Công việc`, `Cá nhân`), kiểm tra email biên lai bằng `validateEmail`.
   - **Bước 3 (Xác nhận & Dự báo):** Hiển thị tóm tắt đầy đủ, tính trước **số dư ví sau giao dịch** và **tỷ lệ ngân sách tháng** kèm cảnh báo nếu chạm/vượt ngưỡng trước khi lưu.
3. **Phân trang đầy đủ (`Pagination.tsx`):**
   - Hỗ trợ chọn số mục hiển thị mỗi trang (`6`, `9`, `12` giao dịch), chuyển trang trước/sau, đánh dấu `aria-current="page"`, tự động đồng bộ khi lọc hoặc tìm kiếm.

### Các chức năng quản lý tài chính mở rộng (SMART MONEY)
- **Tổng quan & Lọc nâng cao (`ListPage.tsx`):** 4 thẻ KPI (Tổng số dư, Tổng thu, Tổng chi, Dòng tiền ròng & Tỷ lệ tiết kiệm), tìm kiếm với `debounce(300ms)`, lọc theo tháng, loại, danh mục, ví và sắp xếp.
- **Chi tiết & Thao tác CRUD (`DetailPage.tsx`):** Xem chi tiết giao dịch, giao dịch cùng danh mục, chỉnh sửa 3 bước, nhân bản sang hôm nay, xóa có hộp thoại xác nhận (`ConfirmModal`).
- **Quản lý nhiều ví (`WalletsPage.tsx`):** Theo dõi số dư thực tế từng ví (`Tiền mặt`, `Vietcombank`, `MoMo`, `Quỹ dự phòng`), tạo ví mới, ẩn/hiện ví, chuyển tiền giữa các ví không tính trùng vào thu/chi.
- **Ngân sách, Mục tiêu & Hóa đơn (`BudgetsPage.tsx`):** Thiết lập hạn mức chi theo danh mục & ngưỡng cảnh báo, sao chép ngân sách tháng trước, theo dõi tiến độ mục tiêu tiết kiệm & lịch nhắc hóa đơn định kỳ.
- **Báo cáo & Phân tích thông minh (`ReportsPage.tsx`):** Nhận diện khoản chi cao bất thường (`≥ 1.8x` trung bình danh mục), dự báo số dư cuối kỳ (nêu rõ giả định), **xuất báo cáo CSV** chuẩn UTF-8 BOM cho Excel và khôi phục dữ liệu mẫu.
- **Bảo vệ riêng tư & Accessibility:** Nút **Ẩn/hiện số dư** nơi công cộng, modal đóng bằng phím **`Esc`** và bẫy focus bên trong (`useFocusTrap.ts`), hỗ trợ `<Link>` hoàn toàn cho điều hướng nội bộ, Responsive 3 breakpoint (`< 640px` 1 cột · `640–1024px` 2 cột · `> 1024px` 3 cột).

---

## 3. Công nghệ sử dụng

| Thành phần | Công nghệ |
| :--- | :--- |
| **Ngôn ngữ** | TypeScript (`strict: true`, cấm `any`) |
| **Framework UI** | React 18 (Function Components + Hooks) |
| **Build Tool** | Vite 5 (`base: './'`) |
| **Styling** | Tailwind CSS v3 |
| **Routing** | React Router v6 (`HashRouter` + `<Link>`) |
| **Quản lý State** | `useReducer` + Context API + `localStorage` |
| **Lint & Test** | ESLint (Flat Config) + Vitest + React Testing Library + jsdom |

---

## 4. Cấu trúc thư mục & Tuyến đường (Routes)

```text
6651071068_LAB2/
├── design/                        # Wireframe bố cục Desktop & Mobile (SVG)
├── public/
│   ├── _redirects                 # Cấu hình fallback SPA cho Netlify
│   └── favicon.svg
├── src/
│   ├── assets/                    # Ảnh SVG logo, avatar, biên lai minh họa
│   ├── components/                # Header, SpendingCharts, MultiStepTransactionModal, Pagination, TransactionCard, ConfirmModal
│   ├── context/                   # FinanceContext, financeContextDef (localStorage persistence)
│   ├── data/
│   │   └── data.json              # 28 giao dịch thu chi thực tế + 4 ví + 10 danh mục + ngân sách + mục tiêu + hóa đơn
│   ├── hooks/
│   │   └── useFocusTrap.ts        # Hỗ trợ đóng modal bằng Esc và bẫy focus Tab/Shift+Tab
│   ├── pages/                     # 1 file / 1 route (ListPage, DetailPage, WalletsPage, BudgetsPage, ReportsPage)
│   ├── App.tsx
│   ├── financeHelpers.ts
│   ├── index.css
│   ├── main.tsx
│   ├── types.ts
│   ├── utils.ts                   # formatCurrency, truncateText, validateEmail, debounce
│   ├── utils.test.ts              # Unit test Vitest giữ nguyên văn theo đề bài
│   └── vite-env.d.ts
├── eslint.config.js
├── index.html
├── package.json
├── postcss.config.js
├── tailwind.config.js
├── tsconfig.json
├── vercel.json                    # Cấu hình rewrite SPA cho Vercel
└── vite.config.ts
```

| Đường dẫn | Trang | Mô tả |
| :--- | :--- | :--- |
| `/` | `ListPage` | Tổng quan KPI, biểu đồ thống kê, bộ lọc tìm kiếm và danh sách giao dịch phân trang |
| `/item/:id` | `DetailPage` | Chi tiết giao dịch, chỉnh sửa, nhân bản, xóa và các giao dịch liên quan |
| `/wallets` | `WalletsPage` | Quản lý nhiều ví tiền, thêm ví, ẩn/hiện ví và chuyển tiền nội bộ |
| `/budgets` | `BudgetsPage` | Ngân sách theo tháng, mục tiêu tiết kiệm và lịch nhắc hóa đơn |
| `/reports` | `ReportsPage` | Phân tích thông minh, khoản chi bất thường, dự báo số dư và xuất file CSV |

---

## 5. Cài đặt, Chạy thử & Kiểm tra chất lượng

> Yêu cầu: Đã cài **Node.js LTS** (v18+ hoặc v20+).

```bash
# 1. Di chuyển vào thư mục dự án
cd 6651071068_LAB2

# 2. Cài đặt các gói phụ thuộc
npm install

# 3. Chạy môi trường phát triển (mặc định http://localhost:5173/)
npm run dev
```

*(Lưu ý trên Windows PowerShell: nếu gặp lỗi `running scripts is disabled`, bạn có thể chạy bằng `npm.cmd` / `npx.cmd`, chuyển sang Command Prompt, hoặc chạy `Set-ExecutionPolicy -Scope CurrentUser -ExecutionPolicy RemoteSigned`.)*

### Kiểm tra chất lượng tự động (theo mục IV đề bài)

```bash
npx tsc --noEmit   # Yêu cầu: 0 lỗi
npx eslint .       # Yêu cầu: 0 lỗi, 0 cảnh báo
npm run test       # Yêu cầu: toàn bộ test case trong src/utils.test.ts pass
npm run build      # Build bản production vào thư mục dist/
```

---

## 6. Hướng dẫn Đẩy GitHub & Deploy

1. Tạo repository **Public** trên GitHub với tên: `6651071068-lab2-quan-ly-thu-chi-ca-nhan`.
2. Commit theo quy ước `[HH:MM] mô tả ngắn việc vừa làm` (tối thiểu 14 commit) và đẩy lên nhánh `main`:
   ```bash
   git init
   git branch -M main
   git remote add origin https://github.com/<username>/6651071068-lab2-quan-ly-thu-chi-ca-nhan.git
   git push -u origin main
   ```
3. **Deploy lên Vercel / Netlify (khuyến nghị):**
   - Đăng nhập **Vercel** (`https://vercel.com`) bằng tài khoản GitHub → **Add New → Project** → chọn repository vừa tạo → bấm **Deploy** (Build Command: `npm run build`, Output Directory: `dist`).
4. **Hoặc Deploy lên GitHub Pages:**
   - Dự án đã cấu hình `base: './'` và `HashRouter`, tương thích trực tiếp khi publish thư mục `dist/` lên nhánh `gh-pages`.
5. **Kiểm tra Lighthouse (chế độ Mobile):**
   - Mở link đã deploy trên Chrome → `F12` → **Lighthouse** → chọn **Mobile** → kiểm tra các chỉ số: `Performance ≥ 70`, `Accessibility ≥ 90`, `Best Practices ≥ 90`.

---

## 7. Tài liệu tham khảo phần Giải thích kỹ thuật (mục V.7 báo cáo PDF)

> **Cách cài đặt Form nhiều bước có validate (`MultiStepTransactionModal.tsx`):**
> Biểu mẫu nhập giao dịch được chia thành 3 bước rõ ràng quản lý bằng `useState` gồm: Bước 1 (loại giao dịch, số tiền, ví nguồn/đích và ngày), Bước 2 (tiêu đề, danh mục, nhãn phân loại, email biên lai và ghi chú) và Bước 3 (xem trước tác động tài chính và xác nhận lưu). Trước khi chuyển sang bước tiếp theo, hệ thống chạy hàm kiểm tra hợp lệ riêng cho từng bước: ở Bước 1 bắt buộc số tiền lớn hơn 0, ngày hợp lệ và ví đích không trùng ví nguồn khi chuyển tiền nội bộ; ở Bước 2 yêu cầu tiêu đề từ 3 ký tự trở lên, đồng thời tích hợp gợi ý danh mục theo từ khóa và kiểm tra định dạng email qua hàm `validateEmail` trong `src/utils.ts`. Tại Bước 3, ứng dụng tính trước số dư ví sau giao dịch và phần trăm sử dụng ngân sách tháng của danh mục tương ứng để cảnh báo ngay nếu sắp vượt hạn mức trước khi cập nhật vào `FinanceContext` (`useReducer` + `localStorage`). Toàn bộ hộp thoại sử dụng hook `useFocusTrap` nhằm hỗ trợ đóng bằng phím `Esc` và bẫy focus bên trong theo chuẩn Accessibility.

---

<div align="center">
<sub>Dự án học phần Thiết kế Web · Sinh viên MSSV 6651071068 · Dữ liệu được lưu cục bộ trên trình duyệt (localStorage), các số liệu dự báo chỉ mang tính chất tham khảo.</sub>
</div>
