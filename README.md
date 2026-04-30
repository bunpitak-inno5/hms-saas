# HMS SaaS

`hms-saas` = HMS variant wired for tenant-aware SaaS control-plane integration.

Base source came from local HMS project, then added:

- central auth support
- `delegated` and `local-first` auth modes
- tenant/project entitlement validation against core
- local user linkage with `externalUserId` and `externalTenantId`
- downstream user-count sync back to core
- HMS UI safeguards for core-managed users

## Repo Shape

```text
hms-saas/
├── apps/
│   ├── api/
│   └── web/
├── packages/
│   └── shared/
├── infra/
└── docs/
```

## Auth Modes

### 1. `delegated`

Use when core owns credentials and HMS only consumes them.

- HMS login -> core `/auth/login`
- HMS refresh -> core `/auth/refresh`
- HMS request validation -> core `/auth/me`

### 2. `local-first`

Recommended for split databases.

- HMS checks email/password in HMS DB first
- HMS then asks core whether tenant/project access still valid
- HMS issues local JWT only after core approves

This mode needs either:

- `CENTRAL_TENANT_CODE`
- or `CENTRAL_TENANT_ID`

## Quick Start

1. Install deps
```bash
pnpm install
```

2. Copy env examples
```bash
cp apps/api/.env.example apps/api/.env
cp apps/web/.env.example apps/web/.env
```

3. Start DB
```bash
docker compose up -d
```

4. Run app
```bash
pnpm dev
```

## Useful Scripts

```bash
pnpm dev
pnpm dev:api
pnpm dev:web
pnpm build
pnpm typecheck
```

## API Env Example

See `apps/api/.env.example`

Key SaaS vars:

```bash
USE_CENTRAL_AUTH=true
CENTRAL_AUTH_FLOW=local-first
CENTRAL_AUTH_API_URL=http://localhost:3101/api
CENTRAL_AUTH_PROJECT_KEY=hms-saas
CENTRAL_SERVICE_TOKEN=dev-hybrid-secret
CENTRAL_TENANT_CODE=customer-a
CENTRAL_SYNC_ROLE_FROM_CORE=true
CENTRAL_AUTH_DEFAULT_ROLE=admin
```

## Web Env Example

See `apps/web/.env.example`

Key web vars:

```bash
VITE_USE_CENTRAL_AUTH=true
VITE_CENTRAL_AUTH_FLOW=local-first
VITE_API_URL=http://localhost:3002
VITE_PORT=5174
```

## Current SaaS-Specific Behavior

- local HMS user create/update/delete syncs user count to core
- revoked tenant/project access blocks HMS on next request
- core-managed users cannot edit core-owned fields from HMS UI in delegated mode
- local-first mode still allows local credential/profile flow where intended

## Source Note

This repo was bootstrapped from `hms`, then SaaS tenant binding and central auth logic restored here for independent GitHub push and deployment.
