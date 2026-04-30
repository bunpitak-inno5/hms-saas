# HMS API Detailed Task List

> รายละเอียด subtasks สำหรับแต่ละ module - สำหรับนำไปสร้าง task ในโปรแกรม task management

---

## [2] Auth & Roles - Subtasks

| ID  | Subtask                          | Description                           | Files                      |
|-----|----------------------------------|---------------------------------------|----------------------------|
| 2.1 | Setup JWT Strategy               | Configure Passport JWT                | src/auth/jwt.strategy.ts   |
| 2.2 | Implement Login Endpoint         | POST /auth/login                      | src/auth/auth.controller.ts|
| 2.3 | Implement Token Refresh          | Refresh token mechanism               | src/auth/refresh.service.ts|
| 2.4 | Create Role Guard                | Role-based access control             | src/auth/guards/           |
| 2.5 | Implement User CRUD              | User management endpoints             | src/users/                 |
| 2.6 | Add Password Hashing             | bcrypt for password security          | src/auth/hash.service.ts   |
| 2.7 | Create Auth DTOs                 | Login, register, token DTOs           | src/auth/dto/              |
| 2.8 | Add Auth Tests                   | Unit & E2E tests                      | src/auth/*.spec.ts         |

---

## [3] Dashboard API - Subtasks

| ID  | Subtask                          | Description                           | Files                      |
|-----|----------------------------------|---------------------------------------|----------------------------|
| 3.1 | Create Dashboard Module          | Setup NestJS module structure         | src/dashboard/             |
| 3.2 | Implement Occupancy Stats        | Calculate room occupancy rate         | src/dashboard/stats/       |
| 3.3 | Implement Revenue Summary        | Daily/monthly revenue aggregation     | src/dashboard/revenue/     |
| 3.4 | Implement Today's Activity       | Check-ins/outs count for today        | src/dashboard/activity/    |
| 3.5 | Implement Available Rooms        | Count vacant rooms                    | src/dashboard/availability/|
| 3.6 | Create Dashboard DTO             | Response DTOs for metrics             | src/dashboard/dto/         |
| 3.7 | Add Dashboard Caching            | Redis cache for performance           | src/dashboard/cache/       |
| 3.8 | Add Dashboard Tests              | Unit & integration tests              | src/dashboard/*.spec.ts    |
| 3.9 | Document Dashboard API           | Swagger/OpenAPI documentation         | src/dashboard/             |

---

## [4] Room Management - Subtasks

| ID  | Subtask                          | Description                           | Files                      |
|-----|----------------------------------|---------------------------------------|----------------------------|
| 4.1 | Create Room Entity               | TypeORM entity with relations         | -        | not-started | src/rooms/entities/room.entity.ts|
| 4.2 | Create Room Repository           | Custom repository methods             | -        | not-started | src/rooms/rooms.repository.ts|
| 4.3 | Implement Create Room            | POST /rooms endpoint                  | -        | not-started | src/rooms/rooms.controller.ts|
| 4.4 | Implement Get All Rooms          | GET /rooms with filters               | -        | not-started | src/rooms/rooms.controller.ts|
| 4.5 | Implement Get Room By ID         | GET /rooms/:id                        | -        | not-started | src/rooms/rooms.controller.ts|
| 4.6 | Implement Update Room            | PUT /rooms/:id                        | -        | not-started | src/rooms/rooms.controller.ts|
| 4.7 | Implement Delete Room            | DELETE /rooms/:id                     | -        | not-started | src/rooms/rooms.controller.ts|
| 4.8 | Implement Status Update          | PATCH /rooms/:id/status               | -        | not-started | src/rooms/status.service.ts|
| 4.9 | Implement Room Grid Query        | GET /rooms/grid for status display    | src/rooms/grid.service.ts  |
| 4.10| Add Room Validation              | Business rules & constraints          | -        | not-started | src/rooms/validators/      |
| 4.11| Create Room DTOs                 | Create, Update, Response DTOs         | -        | not-started | src/rooms/dto/             |
| 4.12| Add Room Photos Upload           | Handle room photos                    | -        | not-started | src/rooms/upload.service.ts|
| 4.13| Add Room Tests                   | Unit & integration tests              | -        | not-started | src/rooms/*.spec.ts        |

---

## [5] Reservations API - Subtasks

| ID  | Subtask                          | Description                           | Files                      |
|-----|----------------------------------|---------------------------------------|----------------------------|
| 5.1 | Create Reservation Entity        | TypeORM entity with relations         | src/reservations/entities/ |
| 5.2 | Implement Create Reservation     | POST /reservations                    | src/reservations/create/   |
| 5.3 | Implement Get Reservations       | GET /reservations with filters        | src/reservations/list/     |
| 5.4 | Implement Update Reservation     | PUT /reservations/:id                 | src/reservations/update/   |
| 5.5 | Implement Cancel Reservation     | PATCH /reservations/:id/cancel        | src/reservations/cancel/   |
| 5.6 | Implement Room Availability      | Check room availability for dates     | -        | not-started | src/reservations/availability/|
| 5.7 | Implement Reservation Status     | Status workflow management            | src/reservations/status/   |
| 5.8 | Create Reservation DTOs          | Request/Response DTOs                 | src/reservations/dto/      |
| 5.9 | Add Reservation Validation       | Date validation, room conflicts       | -        | not-started | src/reservations/validators/|
| 5.10| Add Reservation Tests            | Unit & integration tests              | -        | not-started | src/reservations/*.spec.ts |

---

## [6] Check-in API - Subtasks

| ID  | Subtask                          | Description                           | Files                      |
|-----|----------------------------------|---------------------------------------|----------------------------|
| 6.1 | Create Checkin Entity            | TypeORM entity + relations            | src/checkin/entities/      |
| 6.2 | Implement Check-in Process       | POST /checkin with license plate field| src/checkin/checkin.service.ts|
| 6.3 | Implement License Plate Field    | Add licensePlate to reservation/checkin | src/checkin/dto/        |
| 6.4 | Implement Guest Info Recording   | Link guest to reservation             | src/checkin/guest.service.ts|
| 6.5 | Update Room Status on Checkin    | Set room to occupied                  | src/checkin/status.service.ts|
| 6.6 | Create Checkin DTOs              | Request/Response DTOs with licensePlate | src/checkin/dto/        |
| 6.7 | Add Checkin Tests                | Unit & integration tests              | src/checkin/*.spec.ts      |

---

## [7] Check-out API - Subtasks

| ID  | Subtask                          | Description                           | Files                      |
|-----|----------------------------------|---------------------------------------|----------------------------|
| 7.1 | Create Checkout Entity           | TypeORM entity + relations            | src/checkout/entities/     |
| 7.2 | Implement Check-out Process      | POST /checkout (triggers inspection)  | src/checkout/checkout.service.ts|
| 7.3 | Trigger Room Inspection          | Auto-create inspection after checkout | src/checkout/inspection.service.ts|
| 7.4 | Update Room Status on Checkout   | Set room to inspection/cleaning       | src/checkout/status.service.ts|
| 7.5 | Create Checkout DTOs             | Request/Response DTOs                 | src/checkout/dto/          |
| 7.6 | Add Checkout Tests               | Unit & integration tests              | src/checkout/*.spec.ts     |

---

## [8] Room Transfer API - Subtasks

| ID  | Subtask                          | Description                           | Files                      |
|-----|----------------------------------|---------------------------------------|----------------------------|
| 8.1 | Create Transfer Entity           | TypeORM entity + relations            | src/transfer/entities/     |
| 8.2 | Implement Transfer Process       | POST /transfer                        | src/transfer/transfer.service.ts|
| 8.3 | Validate Room Availability       | Check target room is vacant           | src/transfer/validation/   |
| 8.4 | Update Reservations              | Update reservation room assignment    | src/transfer/reservation/  |
| 8.5 | Transfer Consumption Records     | Move consumption to new room          | src/transfer/consumption/  |
| 8.6 | Update Room Status               | Set old room to vacant, new to occupied | src/transfer/status/     |
| 8.7 | Create Transfer History          | Log transfer event                    | src/transfer/history/      |
| 8.8 | Create Transfer DTOs             | Request/Response DTOs                 | src/transfer/dto/          |
| 8.9 | Add Transfer Tests               | Unit & integration tests              | src/transfer/*.spec.ts     |

---

## [9] Room Inspection API - Subtasks

| ID  | Subtask                          | Description                           | Files                      |
|-----|----------------------------------|---------------------------------------|----------------------------|
| 9.1 | Create Inspection Entity         | TypeORM entity + relations            | src/inspections/entities/  |
| 9.2 | Create Inspection Module         | NestJS module structure               | src/inspections/           |
| 9.3 | Implement Create Inspection      | POST /inspections (triggered by checkout) | src/inspections/create/ |
| 9.4 | Implement Get Inspections        | GET /inspections with filters         | src/inspections/list/      |
| 9.5 | Implement Add Consumption        | POST /inspections/:id/consumptions    | src/inspections/consumption/|
| 9.6 | Implement Add Damage             | POST /inspections/:id/damages         | src/inspections/damage/    |
| 9.7 | Implement Charge Calculation     | Auto-calculate total charges          | src/inspections/calculate/ |
| 9.8 | Implement Photo Upload           | Handle inspection photos              | src/inspections/upload/    |
| 9.9 | Implement Complete Inspection    | PATCH /inspections/:id/complete       | src/inspections/complete/  |
| 9.10| Link Inspection to Invoice       | Prepare data for invoice generation   | src/inspections/invoice/   |
| 9.11| Create Inspection DTOs           | Request/Response DTOs                 | src/inspections/dto/       |
| 9.12| Add Inspection Validation        | Business rules validation             | src/inspections/validators/|
| 9.13| Add Inspection Tests             | Unit & integration tests              | src/inspections/*.spec.ts  |

---

## [10] Housekeeping API - Subtasks

| ID   | Subtask                          | Description                           | Files                      |
|------|----------------------------------|---------------------------------------|----------------------------|
| 10.1 | Create Housekeeping Entity       | TypeORM entity + relations            | src/housekeeping/entities/ |
| 10.2 | Implement Create Task            | POST /housekeeping                    | src/housekeeping/create/   |
| 10.3 | Implement Get Tasks              | GET /housekeeping with filters        | src/housekeeping/list/     |
| 10.4 | Implement Assign Task            | PATCH /housekeeping/:id/assign        | src/housekeeping/assign/   |
| 10.5 | Implement Start Task             | PATCH /housekeeping/:id/start         | src/housekeeping/start/    |
| 10.6 | Implement Complete Task          | PATCH /housekeeping/:id/complete      | src/housekeeping/complete/ |
| 10.7 | Implement Task Status Update     | Status workflow management            | src/housekeeping/status/   |
| 10.8 | Update Room Status Integration   | Set room to vacant after cleaning     | src/housekeeping/room-status/|
| 10.9 | Create Housekeeping DTOs         | Request/Response DTOs                 | src/housekeeping/dto/      |
| 10.10| Add Housekeeping Tests           | Unit & integration tests              | src/housekeeping/*.spec.ts |

---

## [11] Maintenance API - Subtasks


| ID   | Subtask                          | Description                           | Files                      |
|------|----------------------------------|---------------------------------------|----------------------------|
| 11.1 | Create Maintenance Entity        | TypeORM entity + relations            | src/maintenance/entities/  |
| 11.2 | Implement Create Task            | POST /maintenance                     | src/maintenance/create/    |
| 11.3 | Implement Get Tasks              | GET /maintenance with filters         | src/maintenance/list/      |
| 11.4 | Implement Update Task            | PUT /maintenance/:id                  | src/maintenance/update/    |
| 11.5 | Implement Assign Task            | PATCH /maintenance/:id/assign         | src/maintenance/assign/    |
| 11.6 | Implement Task Priority          | Set/update task priority              | src/maintenance/priority/  |
| 11.7 | Implement Task Status            | Status workflow (pending → completed) | src/maintenance/status/    |
| 11.8 | Implement Photo Upload           | Handle maintenance task photos        | src/maintenance/upload/    |
| 11.9 | Link to Damage Reports           | Create from damage report             | src/maintenance/damage-link/|
| 11.10| Create Maintenance DTOs          | Request/Response DTOs                 | src/maintenance/dto/       |
| 11.11| Add Maintenance Tests            | Unit & integration tests              | src/maintenance/*.spec.ts  |

---

## [12] Invoice & Payment API - Subtasks

| ID   | Subtask                          | Description                           | Files                      |
|------|----------------------------------|---------------------------------------|----------------------------|
| 12.1 | Create Invoice Entity            | TypeORM entity + relations            | src/invoices/entities/     |
| 12.2 | Create Payment Entity            | TypeORM entity + relations            | src/payments/entities/     |
| 12.3 | Implement Calculate Charges      | Room + consumption + damage (from inspection) | src/invoices/calculate/ |
| 12.4 | Implement Generate Invoice       | POST /invoices (called during checkout) | src/invoices/create/     |
| 12.5 | Implement Invoice Items          | Itemize all charges                   | src/invoices/items/        |
| 12.6 | Implement Payment Recording      | POST /payments                        | src/payments/create/       |
| 12.7 | Implement Payment Methods        | Cash, credit card, transfer           | src/payments/methods/      |
| 12.8 | Implement Invoice Status         | Status workflow (pending → paid)      | src/invoices/status/       |
| 12.9 | Create Invoice DTOs              | Request/Response DTOs                 | src/invoices/dto/          |
| 12.10| Create Payment DTOs              | Request/Response DTOs                 | src/payments/dto/          |
| 12.11| Add Invoice & Payment Tests      | Unit & integration tests              | src/invoices/*.spec.ts     |

---

## [13] Local Storage API - Subtasks

| ID   | Subtask                          | Description                           | Files                      |
|------|----------------------------------|---------------------------------------|----------------------------|
| 13.1 | Setup Storage Module             | NestJS module for file handling       | src/storage/               |
| 13.2 | Implement File Upload            | POST /upload endpoint                 | src/storage/upload.service.ts|
| 13.3 | Implement File Validation        | Size, type, security checks           | src/storage/validators/    |
| 13.4 | Implement File Storage           | Save to local /storage folders        | src/storage/storage.service.ts|
| 13.5 | Implement Media Serving          | GET /media/:type/:filename            | src/media/                 |
| 13.6 | Implement File Deletion          | DELETE /media/:id                     | src/storage/delete.service.ts|
| 13.7 | Add Image Resize/Optimize        | Optimize images on upload             | src/storage/image.service.ts|
| 13.8 | Implement Storage Quotas         | Track storage usage                   | src/storage/quota.service.ts|
| 13.9 | Add Storage Tests                | Unit & integration tests              | src/storage/*.spec.ts      |

---

## [14] Master Data API - Subtasks

| ID   | Subtask                          | Description                           | Files                      |
|------|----------------------------------|---------------------------------------|----------------------------|
| 14.1 | Create Product Entity            | Minibar items master                  | src/products/entities/     |
| 14.2 | Implement Product CRUD           | Create, Read, Update, Delete          | src/products/              |
| 14.3 | Create Damage Item Entity        | Damage items master                   | src/damage-items/entities/ |
| 14.4 | Implement Damage Item CRUD       | Create, Read, Update, Delete          | src/damage-items/          |
| 14.5 | Create Room Type Entity          | Room types master                     | src/room-types/entities/   |
| 14.6 | Implement Room Type CRUD         | Create, Read, Update, Delete          | src/room-types/            |
| 14.7 | Implement Rate Management        | Room rates by date/season             | src/room-rates/            |
| 14.8 | Create Master Data DTOs          | Request/Response DTOs                 | src/*/dto/                 |
| 14.9 | Add Master Data Tests            | Unit & integration tests              | src/*/*.spec.ts            |

---

## [15] Reports API - Subtasks

| ID   | Subtask                          | Description                           | Files                      |
|------|----------------------------------|---------------------------------------|----------------------------|
| 15.1 | Implement Revenue Report         | Daily/monthly revenue breakdown       | src/reports/revenue/       |
| 15.2 | Implement Occupancy Report       | Occupancy rate trends                 | src/reports/occupancy/     |
| 15.3 | Implement Audit Logs Query       | GET /audit-logs with filters          | src/reports/audit/         |
| 15.4 | Implement CSV Export             | Export reports as CSV                 | src/reports/export/csv/    |
| 15.5 | Implement PDF Export             | Export reports as PDF                 | src/reports/export/pdf/    |
| 15.6 | Implement Report Caching         | Cache report data                     | src/reports/cache/         |
| 15.7 | Implement Custom Date Range      | Flexible date filtering               | src/reports/filters/       |
| 15.8 | Create Reports DTOs              | Request/Response DTOs                 | src/reports/dto/           |
| 15.9 | Add Reports Tests                | Unit & integration tests              | src/reports/*.spec.ts      |

---

**Last Updated**: 2025-01-27

