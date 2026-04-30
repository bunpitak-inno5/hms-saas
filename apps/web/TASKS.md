# HMS Web Task List (Dev & AI)

> งานสำหรับทีม Web (React/MUI) และ AI agent ที่เกี่ยวข้องกับ frontend, UI/UX, client integration
>
> **Note**: สำหรับรายละเอียด subtasks แบบละเอียด ดูที่ `TASKS_DETAILED.md`

## How to Use

-   ติดตามงานเฉพาะฝั่ง Web ที่นี่ (High-level view)
-   อัปเดตสถานะ: `not-started`, `in-progress`, `completed`
-   อ้างอิงไฟล์, PR, หรือ context ที่เกี่ยวข้อง
-   สำหรับ subtasks ย่อยๆ แบบละเอียด ดูที่ **TASKS_DETAILED.md**

---

| ID  | Title                 | Description / Context                         | Status      | Related Files / PRs                  |
| --- | --------------------- | --------------------------------------------- | ----------- | ------------------------------------ |
| 1   | Web Core Setup        | React 19 + TypeScript + Vite, MUI v6, MobX, React Router v7, Toolpad Core, project structure (features/, components/, services/, layout/) | completed   | src/main.tsx, src/App.tsx, vite.config.ts, tsconfig.json, package.json |
| 2   | Auth & Roles UI       | Login page, auth store, protected routes, role-based navigation | completed   | src/features/auth/, packages/shared/ |
| 3   | Dashboard UI          | Overview metrics cards, statistics, charts    | not-started | src/dashboard/, src/components/      |
| 4   | Room Management UI    | Room grid with 6 status cards, filters, search, 4 grid sizes, room detail modal, quick actions, dark mode support | completed   | src/features/FrontDesk/, src/stores/RoomsStore.ts |
| 5   | Check-in UI           | 3-column layout (Form/LPR/Summary), DatePicker, reservation auto-fill, room status chips, optional guest info, LPR placeholder (Work in Progress), MobX store, form validation | completed | src/features/FrontDesk/Views/CheckinView.tsx, src/stores/CheckinStore.ts, src/features/FrontDesk/Controllers/CheckinController.tsx |
| 6   | Check-out UI          | Check-out → Inspection → Invoice → Payment workflow | completed   | src/features/FrontDesk/, src/features/RoomOperations/, src/stores/CheckoutStore.ts, src/stores/InspectionStore.ts |
| 7   | Room Transfer UI      | Transfer guest between rooms                  | not-started | src/transfer/, src/components/       |
| 8   | Reservation UI        | Booking list (table view), form dialog, detail dialog, status filters, search, summary cards | completed | src/features/FrontDesk/Views/ReservationsView.tsx, src/stores/ReservationsStore.ts, src/features/FrontDesk/Components/ReservationFormDialog.tsx, src/features/FrontDesk/Components/ReservationDetailDialog.tsx |
| 9   | Room Inspection UI    | Post-checkout inspection form, consumption, damage (part of check-out) | completed   | src/features/RoomOperations/, src/stores/InspectionStore.ts     |
| 10  | Housekeeping UI       | Task dashboard, cleaning workflow             | not-started | src/housekeeping/, src/components/   |
| 11  | Maintenance UI        | Maintenance task list, form, status tracking  | not-started | src/maintenance/, src/components/    |
| 12  | Invoice & Payment UI  | Invoice dialog, payment form (integrated in check-out) | not-started | src/checkout/, src/components/       |
| 13  | Settings UI           | Master data management (room types, products, damage items, users) | completed   | src/features/Settings/, src/stores/ |
| 14  | Reports UI            | Revenue, occupancy, audit logs with charts    | not-started | src/reports/, src/components/        |
| 15  | SaaS Adapter Prep     | UI for SaaS integration, feature flags        | not-started | adapters/, AGENTS.md                 |
| 16  | Data Seeding/Fixtures | Mock data, UI fixtures for local dev          | not-started | tools/, infra/, AGENTS.md            |
| 17  | ER Diagram Reference  | Sync UI with ER.md entities                   | not-started | docs/context/ER.md, packages/shared/ |
| 18  | Web Documentation     | README, usage guide, copilot-instructions.md  | not-started | README.md, copilot-instructions.md   |

---


