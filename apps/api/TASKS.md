# HMS API Task List (Dev & AI)

> งานสำหรับทีม API (NestJS) และ AI agent ที่เกี่ยวข้องกับ backend, business logic, database, integration
>
> **Note**: สำหรับรายละเอียด subtasks แบบละเอียด ดูที่ `TASKS_DETAILED.md`

## How to Use

-   ติดตามงานเฉพาะฝั่ง API ที่นี่ (High-level view)
-   อัปเดตสถานะ: `not-started`, `in-progress`, `completed`
-   อ้างอิงไฟล์, PR, หรือ context ที่เกี่ยวข้อง
-   สำหรับ subtasks ย่อยๆ แบบละเอียด ดูที่ **TASKS_DETAILED.md**

---

| ID  | Title                  | Description / Context                       | Status      | Related Files / PRs                      |
| --- | ---------------------- | ------------------------------------------- | ----------- | ---------------------------------------- |
| 1   | API Core Setup         | NestJS structure, main module, health check | completed   | src/main.ts, src/app.module.ts           |
| 2   | Auth & Roles           | JWT, role-based access, user management     | not-started | src/auth/, packages/shared/              |
| 3   | Dashboard API          | Overview metrics, statistics, today's summary | not-started | src/dashboard/, src/metrics/             |
| 4   | Room Management        | CRUD, status grid, room types, rates        | not-started | src/rooms/, src/room-types/              |
| 5   | Reservations API       | Booking, walk-in, guest management, license plate field | not-started | src/reservations/, src/guests/           |
| 6   | Check-in API           | Check-in flow with license plate recording  | not-started | src/checkin/                             |
| 7   | Check-out API          | Check-out, trigger inspection workflow      | not-started | src/checkout/                            |
| 8   | Room Transfer API      | Transfer guest between rooms                | not-started | src/transfer/                            |
| 9   | Room Inspection API    | Post-checkout inspection, consumption, damage | not-started | src/inspections/, storage/inspection/    |
| 10  | Housekeeping API       | Task management, room cleaning workflow     | not-started | src/housekeeping/                        |
| 11  | Maintenance API        | Repair tasks, maintenance workflow          | not-started | src/maintenance/, storage/maintenance/   |
| 12  | Invoice & Payment API  | Generate invoice, record payment (in check-out flow) | not-started | src/invoices/, src/payments/             |
| 13  | Local Storage API      | Serve media/files via /media/\* route       | not-started | src/media/, storage/, AGENTS.md          |
| 14  | Master Data API        | Products, damage items, room types          | not-started | src/products/, src/damage-items/         |
| 15  | Reports API            | Revenue, occupancy, audit logs              | not-started | src/reports/                             |
| 16  | SaaS Adapter Prep      | Adapter structure for SaaS integration      | not-started | adapters/, AGENTS.md                     |
| 17  | Data Migration/Seeding | Migration scripts, seed data                | not-started | tools/, infra/, AGENTS.md                |
| 18  | ER Diagram Sync        | Sync ER.md with models/entities             | not-started | docs/context/ER.md, src/entities/        |
| 19  | API Documentation      | Swagger/OpenAPI, README update              | not-started | src/, README.md, copilot-instructions.md |

---
