# Copilot Instructions for Hotel Management System (HMS) v3.1

## Big Picture Architecture

-   HMS is a standalone-first, single-tenant hotel management system, designed for local deployment and future SaaS integration.
-   Major components:
    -   `apps/api/`: NestJS + TypeORM backend, handles business logic, data, and local file storage.
    -   `apps/web/`: React + MUI frontend, user interface for hotel operations.
    -   `packages/`: Shared DTOs, types, UI components, config, and OpenAPI client hooks.
    -   `adapters/`: Extensible integration points (auth, metering, config, LPR stubs).
    -   `infra/`: Docker, Nginx, database setup.
    -   `tools/`: Scripts for codegen, migrations, and seeding.
-   All media/files are stored locally under `apps/api/storage/` and served via `/media/*` route.
-   Core features include: Dashboard (overview metrics), Front Desk (Check-in/out, Room Management with status grid, Reservations), Room Operations (Inspection, Housekeeping, Maintenance), Settings, and Reports.

## Developer Workflows

-   Install dependencies: `pnpm install`
-   Start services: `docker compose up -d`
-   Run API: `pnpm dev:api`
-   Run Web: `pnpm dev:web`
-   Database migration: `pnpm migration:run`
-   Seed data: `pnpm seed`
-   Generate OpenAPI client: `tools/codegen-openapi.sh`
-   Media access: `http://localhost:8080/media/<type>/<filename>`

## Project-Specific Conventions

-   Local storage is default; S3/external storage is not used in v3.1.
-   Tenant mode and feature flags are set via `.env` (see `AGENTS.md` for example).
-   Manual license plate entry is supported; LPR integration is stubbed for future use.
-   All adapters are designed for easy extension (see `adapters/` directory).
-   Shared types and DTOs are centralized in `packages/shared/`.
-   Use role-based JWT auth (receptionist, housekeeper, manager).

## Integration Points & Patterns

-   API controls access to all media files; do not serve files directly from storage.
-   Adapters provide abstraction for future SaaS, LPR, and metering integrations.
-   Database: PostgreSQL 16, single-tenant, local only.
-   Queue: Redis + BullMQ for async tasks (housekeeping, reports).

## Key Files & Directories

-   `AGENTS.md`: Full architecture, objectives, and workflow reference.
-   `README.md`: Human-readable project summary and quickstart.
-   `apps/api/storage/`: Local file storage (invoices, rooms, damage, inspection, maintenance, lpr).
-   `adapters/`: Integration stubs and extension points.
-   `packages/shared/`: Types, DTOs, enums for API/Web.

## Example Patterns

-   To add a new adapter, create a provider interface in `adapters/` and register in API.
-   To extend media types, add a new subfolder under `apps/api/storage/` and update API routes.
-   For new roles, update JWT auth logic and role enums in shared types.

---

For full context, always review `docs/context/AGENTS.md` (architecture, workflows) and `docs/context/ER.md` (canonical ER diagram) before making architectural changes.
