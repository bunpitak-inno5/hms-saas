---
title: Hotel Management System (HMS)
version: 3.1.0
type: product
mode: standalone (single-tenant) — SaaS-ready
parent: SaaS Kit Framework (optional, future)
author: Theeradej Thisthasa
organization: Peter Vision Co., Ltd.
tags: [hms, standalone, single-tenant, saas-ready, nestjs, react, postgres, billing, vms, lpr-ready, local-storage]
description: >
    HMS v3.1 is a Standalone-first, single-tenant hotel management system designed for local deployment.
    Files are stored locally under /apps/api/storage/. 
    Clients may use their own cameras/VMS and key in plate numbers manually at check-in. 
    The system remains LPR-ready and SaaS-integrable in the future.
---

# AGENTS.md – Hotel Management System (v3.1: Standalone + Local Storage)

## 1. Overview

HMS v3.1 is a **standalone, single-tenant** hotel management system.
It can operate completely offline (in LAN/local server) and manage all hotel operations.

It provides:

-   Guest check-in / check-out
-   Room & housekeeping management
-   Billing and invoices
-   Master data (rooms, room types, minibar, damage, etc.)
-   Manual license plate entry (view camera feed from client VMS)

All uploaded data (images, receipts, etc.) are stored **locally under `apps/api/storage/`**.
No cloud storage or external S3 required.
The architecture remains **LPR-ready** for future upgrades.

---

## 2. Objectives

| Goal             | Description                                                 |
| ---------------- | ----------------------------------------------------------- |
| Fully Standalone | Run without cloud dependencies (local DB + local storage).  |
| Core HMS Ready   | Check-in/out, room status, billing, master data management. |
| LPR-Ready        | Allow future integration with automatic plate recognition.  |
| Local Storage    | Store all images/files under `/apps/api/storage/`.          |
| SaaS Transition  | Can later integrate with SaaS Control Plane via adapters.   |

---

## 3. Architecture Overview

```
hms/
├── apps/
│   ├── api/ (NestJS + TypeORM)
│   │   ├── src/
│   │   ├── storage/        # Local file storage (images, invoices, damage photos)
│   │   └── package.json
│   └── web/ (React + MUI)
├── packages/
│   ├── shared/   (DTOs, types, enums)
│   ├── ui/        (MUI components, theme)
│   ├── config/    (eslint, prettier, tsconfig)
│   └── client/    (OpenAPI-generated hooks)
├── adapters/       (auth, entitlements, config, metering, lpr stubs)
├── infra/          (Docker, Nginx, Database)
└── tools/          (scripts, migrations, seed)
```

---

## 4. Storage Specification (Local)

**Directory:**  
`apps/api/storage/`

| Folder                  | Purpose                                                      |
| ----------------------- | ------------------------------------------------------------ |
| `/storage/invoices/`    | PDF/receipt files generated for billing                      |
| `/storage/rooms/`       | Room and property photos                                     |
| `/storage/damage/`      | Uploaded images of damaged items during inspection           |
| `/storage/inspection/`  | Room inspection photos and evidence                          |
| `/storage/maintenance/` | Maintenance task photos and documentation                    |
| `/storage/lpr/`         | Captured images or manual uploads of vehicle plates (if any) |

> Access controlled by the API — static serving via `/media/*` route.
> Backup can be done manually or synced via rsync/NAS.
> Future versions can replace this with S3-compatible storage if needed.

---

## 5. Runtime Mode

| Mode                           | Description                                  |
| ------------------------------ | -------------------------------------------- |
| **Standalone (Default)**       | LocalAuth, LocalConfig, LocalStorage         |
| **SaaS-Integrated (Optional)** | Switch to OIDCAuth, SaaSConfig, SaaSMetering |

**.env Example (Local):**

```
TENANT_MODE=single
TENANT_ID=hotel_1
USE_SAAS=false
USE_LPR=false
USE_LOCAL_STORAGE=true

DB_HOST=postgres
DB_PORT=5432
DB_USER=postgres
DB_PASS=postgres
DB_NAME=hms

JWT_SECRET=dev-secret
STORAGE_PATH=apps/api/storage/
```

---

## 6. Core Features

| Module                | Description                                                     |
| --------------------- | --------------------------------------------------------------- |
| **Auth**              | Local JWT auth, role-based (receptionist, housekeeper, manager) |
| **Dashboard**         | Overview metrics and statistics (revenue, occupancy, today's activity) |
| **Properties**        | Property/hotel info management                                  |
| **Room Types**        | Manage categories & base rates                                  |
| **Rooms**             | Room CRUD + live status tracking + room status grid display     |
| **Reservations**      | Booking, walk-in, check-in/out, room transfer                   |
| **Guests**            | Guest info + visit history                                      |
| **Room Inspection**   | Post-checkout room inspection, consumption & damage recording   |
| **Billing**           | Invoice generation, split/merge, refund, payment processing     |
| **Masterdata**        | Minibar items, amenities, damage types, room rate configuration |
| **Housekeeping**      | Task management, room cleaning workflow, status updates         |
| **Maintenance**       | Repair & maintenance task management (separate from housekeeping) |
| **Reports**           | Revenue, occupancy, audit logs with export capabilities         |
| **Settings**          | Master data management (room types, products, damage items, users) |

---

## 7. Business Workflows

### 7.1 Guest Check-in Flow
1. Select reservation or assign room directly (walk-in)
2. Enter guest information (optional)
3. Register license plate (manual entry or LPR simulation)
4. System validates and creates check-in record

### 7.2 Guest Check-out Flow
1. Select active reservation/guest
2. **Room Inspection** (NEW - Critical Step):
   - Staff inspects room after guest leaves
   - Records consumed items (minibar, amenities)
   - Documents damage with photos if any
   - System calculates inspection charges
3. Review all charges (room rate + consumption + damage)
4. Generate invoice (with split/merge options)
5. Process payment (cash, credit, transfer)
6. Update room status to "cleaning"

### 7.3 Room Operations Workflow
- **Inspection → Housekeeping → Maintenance**
- Inspection finds issues → Creates housekeeping tasks
- Complex repairs → Escalates to maintenance tasks
- All tasks tracked with status updates

### 7.4 Housekeeping Workflow
1. View pending cleaning tasks
2. Assign to staff or start cleaning
3. Update status: "cleaning" → "clean"
4. Mark room as "vacant" when complete

### 7.5 Maintenance Workflow
1. Create maintenance request (from damage report or inspection)
2. Assign priority and task type
3. Track repair progress
4. Complete and update room status

---

## 8. Manual Plate Entry (with Client VMS)

-   During **check-in**, staff can see live camera feed from client's VMS on screen.
-   Staff manually inputs the vehicle license plate (optional).
-   Plate info is stored under the reservation record.
-   Data is auditable and can link to LPR captures later.

**No LPR service is bundled.**  
Future integration can be done via an adapter:  
`adapters/lpr/lpr.provider.interface.ts`.

---

## 9. Local Development Workflow

### Run locally

```bash
pnpm install
docker compose up -d
pnpm dev:api
pnpm dev:web
```

### Database

```bash
pnpm migration:run
pnpm seed
```

### Codegen

```bash
tools/codegen-openapi.sh
```

### File access

Local media files can be served via:

```
http://localhost:8080/media/invoices/...
http://localhost:8080/media/rooms/...
http://localhost:8080/media/damage/...
http://localhost:8080/media/inspection/...
http://localhost:8080/media/maintenance/...
```

---

## 10. CI/CD (Standalone Setup)

| Stage    | Tool                       | Description                            |
| -------- | -------------------------- | -------------------------------------- |
| Build    | Turborepo                  | Parallel build for API & Web           |
| Test     | Jest + Supertest           | Unit/integration testing               |
| Lint     | ESLint + Prettier          | Code quality checks                    |
| Deploy   | Docker + Nginx             | Containerized deployment               |
| Database | PostgreSQL 16              | Tenant ID fixed, RLS optional          |
| Storage  | Local `/apps/api/storage/` | Managed by Node, file-based            |
| Queue    | Redis + BullMQ             | For housekeeping, reports, async tasks |

---

## 11. Data Boundary

| Domain                         | Managed by HMS   | Managed by SaaS          |
| ------------------------------ | ---------------- | ------------------------ |
| Guest billing & invoices       | Yes              | No                       |
| Room/reservation data          | Yes              | No                       |
| File storage (media)           | Yes (local path) | No                       |
| Tenant billing (subscriptions) | No               | Yes (future)             |
| Usage metrics                  | Yes (local logs) | Yes (future integration) |

---

## 12. Roadmap

-   [ ] Enable external LPR adapter
-   [ ] Add SaaS provisioning/usage sync adapters
-   [ ] Add mobile PWA for housekeeping
-   [ ] Add local backup automation (zip/rsync)
-   [ ] Export reports to CSV/PDF
-   [ ] Complete Dashboard with metrics and charts
-   [ ] Complete Room Inspection module with photo upload
-   [ ] Complete Maintenance task management

---

_"Fully local, fully functional — ready for hotels today, SaaS-ready for tomorrow."_
