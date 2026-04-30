# HMS Project Task Center (Dev & AI Integration)

> This file is the central task list for cross-team, integration, and milestone tracking in HMS v3.1. For module-specific work, see TASKS.md in each app directory.

## How to Use

-   Track only tasks that require collaboration, integration, or affect multiple modules.
-   Reference API and Web task files for details and progress on each side.
-   Update status: `not-started`, `in-progress`, `completed`.
-   Both Dev team and AI agents must keep this file up-to-date for project-wide visibility.

---

## Integration & Milestone Tasks

| ID  | Title                         | Description / Context                                | Status      | Related Modules / Files                  |
| --- | ----------------------------- | ---------------------------------------------------- | ----------- | ---------------------------------------- |
| 1   | Core System Bootstrapping     | API & Web setup, shared config, initial health check | completed   | apps/api/TASKS.md, apps/web/TASKS.md     |
| 2   | Local Storage Integration     | Unified media/files API & UI, /media/\* route        | in-progress | apps/api/TASKS.md, apps/web/TASKS.md     |
| 3   | Auth & Roles Sync             | Shared JWT, role enums, UI/logic alignment           | completed   | packages/shared/, apps/api/, apps/web/   |
| 4   | Dashboard Implementation      | Overview metrics, statistics, today's summary        | in-progress | apps/api/TASKS.md, apps/web/TASKS.md     |
| 5   | Front Desk Module             | Check-in/out, room management (with grid), reservations | in-progress | apps/api/TASKS.md, apps/web/TASKS.md  |
| 6   | Room Operations Module        | Room inspection, housekeeping, maintenance           | in-progress | apps/api/TASKS.md, apps/web/TASKS.md     |
| 7   | Billing & Invoice Integration | API/UI contract, payments, refunds, reporting        | in-progress | apps/api/TASKS.md, apps/web/TASKS.md     |
| 8   | Settings & Master Data        | Room types, products, damage items, users            | in-progress | apps/api/TASKS.md, apps/web/TASKS.md     |
| 9   | Reports Module                | Revenue, occupancy, audit logs with export           | in-progress | apps/api/TASKS.md, apps/web/TASKS.md     |
| 10  | ER Diagram & Model Sync       | Keep ER.md, models, DTOs, and UI in sync             | in-progress | docs/context/ER.md, apps/api/, apps/web/ |
| 11  | Documentation & Instructions  | Update AGENTS.md, README.md, copilot-instructions.md | in-progress | docs/context/, .github/                  |
| 12  | CI/CD Pipeline                | Build, test, lint, deploy for all modules            | not-started | infra/, AGENTS.md                        |
| 13  | Release & Milestone Review    | Final integration, QA, release notes                 | not-started | all modules                              |

---

## Module-Specific Task Files

-   API tasks: `apps/api/TASKS.md`
-   Web tasks: `apps/web/TASKS.md`

> For full context, always review `docs/context/AGENTS.md`, `docs/context/ER.md`, and module TASKS.md before starting or updating any integration task.
