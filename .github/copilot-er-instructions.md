# Copilot ER Diagram Instructions for HMS v3.1

-   Keep this file updated as the schema evolves.

-   All primary keys are named `id` and are strings unless otherwise noted.
-   Foreign keys use the pattern `<entity>_id FK`.
-   Timestamps use `created_at`, `updated_at`, etc. in UTC.
-   Monetary fields use `decimal` type.
-   Relationships are explicitly mapped at the end of the file for clarity.

## Integration Patterns

-   Backend (NestJS/TypeORM): Map entities and relations directly from this diagram.
-   Frontend (React/MUI): Use entity names for DTOs and API contracts.
-   Adapters: Reference canonical entity names for cross-system integration.
-   AI Agents: Use this file to infer data boundaries, access patterns, and relationship logic.

## Example Entity Usage

-   To add a new billing feature, extend `BILLINGS`, `INVOICES`, and related entities.
-   For new room features, update `ROOMS`, `ROOM_TYPES`, and their relationships.
-   For room inspection, use `ROOM_INSPECTIONS`, `INSPECTION_CONSUMPTIONS`, `INSPECTION_DAMAGES`.
-   For maintenance tasks, use `MAINTENANCE_TASKS` linked to `DAMAGE_REPORTS` or `ROOMS`.
-   For audit or metering, use `AUDIT_LOGS`, `USAGE_METERS`, and `METER_LOGS`.

## Source

The ER diagram below is the single source of truth for HMS data structure. Update this file before making major schema changes.

---

```mermaid
%% See docs/context/ER.md for full diagram syntax and relationships
%% Copy-paste the erDiagram block below for codegen or documentation

...existing code...
```
