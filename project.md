# OpenWA Project Reference

> Comprehensive technical and product reference for the repository as it exists on 2 July 2026.

## 1. Project identity

| Item | Value |
| --- | --- |
| Name | OpenWA |
| Package version | `0.7.4` |
| Purpose | Free, self-hosted HTTP gateway for WhatsApp |
| License | MIT |
| Runtime | Node.js 22 LTS |
| Backend | NestJS 11, TypeScript, Express |
| Dashboard | React 19, Vite 8, TypeScript |
| Default WhatsApp engine | `whatsapp-web.js` |
| Alternative engine | Baileys |
| Default database | SQLite |
| Production database option | PostgreSQL |
| Repository | `rmyndharis/OpenWA` |

OpenWA turns a linked WhatsApp account into an authenticated REST, WebSocket, webhook,
SDK, and optional Model Context Protocol (MCP) surface. It is designed for developers,
small businesses, agencies, automation systems, and self-hosters that want to own their
message data and deployment.

The central idea is separation between application behavior and the WhatsApp protocol
implementation. Business services talk to an engine-neutral interface. The active engine,
database, media storage, cache, queue, and deployment profile are selected through
configuration.

### 1.1 What the project provides

- Multiple WhatsApp sessions in one API process.
- QR-code or phone-number pairing.
- Text, image, video, audio, document, location, contact, sticker, reply, forward,
  reaction, template, product, and catalog messaging.
- Contact, chat, group, label, channel, status, and business catalog operations.
- Persisted message history and delivery-state tracking.
- Bulk-message batches with throttling, templating, progress, cancellation, and,
  in the current workspace, pause/resume and optional AI personalization.
- Signed webhooks, smart filters, retry support, and Socket.IO events.
- API keys with role, session, IP/CIDR, activation, and expiry controls.
- A browser dashboard for operations.
- Optional Redis caching, BullMQ webhook delivery, PostgreSQL, and S3/MinIO storage.
- A plugin platform with hooks, capability permissions, per-session configuration,
  and worker-thread isolation for disk-loaded plugins.
- An optional MCP server exposing a curated agent-safe subset of the API.
- Official JavaScript/TypeScript, Python, and PHP SDKs.
- Docker-first deployment, health checks, metrics, audit logs, backup/restore helpers,
  and infrastructure management.

### 1.2 Important status note

This document describes the **current workspace**, not only the last tagged release.
The worktree currently contains uncommitted implementation work for:

- Baileys anti-ban/warm-up settings.
- Pausable and automatically resumable bulk-message batches.
- Per-recipient AI-assisted bulk-message generation through Puter or Pollinations.
- Dashboard changes supporting those workflows.

Those items may change before they are committed or released. The package version remains
`0.7.4`.

## 2. Scope and boundaries

OpenWA is an unofficial WhatsApp Web integration. It is not the official Meta WhatsApp
Business Platform, is not affiliated with Meta, and cannot guarantee that upstream
protocol changes will not disrupt a session. Operators are responsible for consent,
message content, local privacy law, WhatsApp terms, rate limits, and account safety.

The project is an API gateway and operations console. It is not intended to be:

- An official Cloud API implementation.
- A complete CRM or ticketing system.
- A consumer mobile application.
- A billing platform.
- A guarantee against account bans.
- A fully horizontally scalable session runtime.

OpenWA can manage many sessions in one process, but live engine objects are held in an
in-memory map. The supported topology is currently one API instance per session-data
volume. Running multiple replicas against the same session credentials is unsafe unless
session ownership and routing are added.

## 3. System architecture

```mermaid
flowchart LR
    Clients[Dashboard / SDKs / REST clients / n8n] --> API[NestJS HTTP API]
    Agents[MCP clients] --> MCP[Optional MCP adapter]
    API --> Services[Domain services]
    MCP --> Tools[Protocol-neutral agent tools]
    Tools --> Services
    Socket[Socket.IO clients] <--> Events[Events gateway]
    Services --> Events
    Services --> Hooks[Plugin hooks]
    Services --> Factory[Engine factory]
    Factory --> WWeb[whatsapp-web.js + Chromium]
    Factory --> Baileys[Baileys WebSocket engine]
    WWeb --> WA[WhatsApp network]
    Baileys --> WA
    Services --> MainDB[(Main SQLite: auth + audit)]
    Services --> DataDB[(Data DB: SQLite or PostgreSQL)]
    Services --> Media[Local FS or S3 / MinIO]
    Services --> Cache[Optional Redis cache]
    Services --> Queue[Optional BullMQ webhook queue]
    Queue --> Receivers[Webhook receivers]
    Services --> Receivers
```

### 3.1 Architectural principles

1. **Engine-neutral core.** Domain services depend on `IWhatsAppEngine`, not directly on
   whatsapp-web.js or Baileys.
2. **Configuration-driven infrastructure.** Environment variables select infrastructure
   and features without source changes.
3. **NestJS dependency injection.** Modules own controllers, services, repositories, and
   cross-cutting providers.
4. **Security at shared boundaries.** Authentication, role checks, session scoping,
   validation, rate limiting, media caps, SSRF checks, and path containment are centralized.
5. **Optional features stay cold.** Queue and MCP modules are loaded only when explicitly
   enabled.
6. **Raw API contracts.** REST handlers return their actual object or array; there is no
   universal `{ success, data }` wrapper.
7. **State ownership is explicit.** Durable configuration and history live in databases or
   files; active WhatsApp clients and transient errors live in process memory.

## 4. Technology stack

### 4.1 Backend

| Concern | Technology |
| --- | --- |
| Runtime and language | Node.js 22, TypeScript 5 |
| Application framework | NestJS 11 |
| HTTP server | Express through `@nestjs/platform-express` |
| Validation | `class-validator`, `class-transformer` |
| API schema | OpenAPI/Swagger |
| ORM | TypeORM 0.3 |
| Databases | SQLite 3 and PostgreSQL |
| WhatsApp engines | whatsapp-web.js 1.34 and Baileys 6.7 |
| Browser automation | Puppeteer/Chromium, through whatsapp-web.js |
| Real-time transport | Socket.IO |
| Queue | BullMQ |
| Cache and queue store | Redis through ioredis |
| Object storage | AWS SDK S3 client; supports S3 and MinIO |
| Agent protocol | Model Context Protocol SDK |
| Security | Helmet, API-key guard, throttler, SSRF and path guards |
| Testing | Jest 30, ts-jest, Supertest |

### 4.2 Dashboard

| Concern | Technology |
| --- | --- |
| UI | React 19 |
| Build system | Vite 8 |
| Routing | React Router 7 |
| Server state | TanStack Query 5 |
| Tables | TanStack Table 8 |
| Charts | Recharts 3 |
| Icons | Lucide React |
| Internationalization | i18next and react-i18next |
| Real-time client | socket.io-client |

The UI uses project-owned CSS rather than a runtime component framework. It supports
English, Arabic, Spanish, French, Hebrew, Italian, Telugu, Simplified Chinese, and
Traditional Chinese locale files. RTL languages are included.

### 4.3 Packaging and operations

- Multi-stage Docker image based on `node:22-slim`.
- Chromium is installed in the production image.
- Docker Compose profiles provide PostgreSQL, Redis, and MinIO.
- A Docker socket proxy isolates daemon access.
- GitHub Actions performs audit, lint, formatting, tests, builds, and multi-architecture
  container publishing.

## 5. Repository layout

```text
openwa/
├── src/
│   ├── common/              Cross-cutting cache, storage, logging, security, utilities
│   ├── config/              Environment mapping, validation, Swagger, bootstrap security
│   ├── core/
│   │   ├── agent-tools/     Protocol-neutral MCP/agent tool registry
│   │   ├── hooks/           Plugin lifecycle hook bus
│   │   └── plugins/         Plugin loader, capabilities, storage, sandbox
│   ├── database/            Two TypeORM data sources and their migrations
│   ├── engine/              Engine interface, factory, adapters, identity normalization
│   ├── modules/             NestJS feature modules and REST controllers
│   ├── plugins/engines/     Built-in whatsapp-web.js and Baileys engine plugins
│   ├── app.module.ts        Root dependency graph
│   └── main.ts              Configuration precedence and HTTP bootstrap
├── dashboard/               React operations dashboard
├── sdk/
│   ├── javascript/          JavaScript/TypeScript SDK
│   ├── python/              Python SDK
│   └── php/                 PHP SDK
├── docs/                    Detailed design, API, operations, examples, and roadmap
├── scripts/                 Backup, restore, smoke, and helper scripts
├── test/                    Backend end-to-end tests and fixtures
├── data/                    Runtime databases, credentials, media, sessions, plugins
├── Dockerfile
├── docker-compose.yml       Production-oriented composition with optional profiles
├── docker-compose.dev.yml   Local production-image smoke composition
├── package.json
└── README.md
```

### 5.1 Backend module inventory

| Module | Responsibility |
| --- | --- |
| `auth` | API-key creation, validation, roles, IP and session scope |
| `audit` | Security and lifecycle audit records with retention |
| `session` | Session CRUD, startup, shutdown, reconnection, QR/pairing, chats |
| `message` | Messaging, history, delivery status, batches, templates, AI credentials |
| `contact` | Live contacts, number checks, phone resolution, block/unblock |
| `group` | Group reads, creation, participants, metadata, invites |
| `label` | WhatsApp Business label reads and chat assignments |
| `channel` | Newsletter/channel subscription and message reads |
| `status` | Status/story reads, posts, and deletion |
| `catalog` | Business catalog/product reads and product sends |
| `template` | Persisted, session-scoped reusable message templates |
| `webhook` | Webhook configuration, filtering, signing, dispatch, tests |
| `events` | Authenticated Socket.IO subscriptions and events |
| `queue` | Optional BullMQ webhook processing and Bull Board |
| `stats` | Session and message aggregates for the dashboard |
| `metrics` | Token-protected Prometheus text endpoint |
| `settings` | Application settings exposed to administrators |
| `infra` | Runtime status, engine selection, config, restart, data/storage migration |
| `plugins` | Plugin catalog, installation, activation, config, health |
| `mcp` | Optional Streamable HTTP MCP transport |
| `docker` | Controlled Docker service orchestration through Dockerode |
| `health` | Aggregate, liveness, and readiness probes |

## 6. Bootstrap and configuration

### 6.1 Configuration precedence

Configuration is loaded in this order, with earlier sources winning:

1. Process environment supplied by the shell, Docker, systemd, or orchestrator.
2. Project-level `.env`.
3. Dashboard-managed `data/.env.generated`.

On first boot, `main.ts` creates `data/.env.generated` with SQLite, local media storage,
and Redis/queue disabled. Blank values forwarded by Compose are cleared for selected
dashboard-managed keys so a meaningless empty environment variable does not shadow a
saved value.

Sensitive generated files are written with restrictive permissions where the platform
supports them:

- `data/.api-key` contains the initial plaintext administrator key.
- `data/.env.generated` may contain infrastructure credentials.
- `data/.ai-credentials.json` contains AI-provider tokens in the current workspace.

### 6.2 Startup sequence

1. Create the `data` directory if required.
2. Load environment sources and generate defaults on first run.
3. Apply the configured log level.
4. reject known default or missing production secrets for enabled PostgreSQL/S3 modes.
5. Construct `AppModule`, including optional queue, MCP, and static-dashboard modules.
6. Initialize the two database connections.
7. Register and enable built-in engine plugins.
8. Install request parsers with an explicit body limit.
9. Enable shutdown hooks, security headers, CORS, global validation, auth, and throttling.
10. Optionally mount Swagger.
11. Protect the Bull Board route with an explicit administrator check.
12. Listen on port `2785` by default.
13. Auto-start previously authenticated sessions only when configured.

### 6.3 Core environment variables

The canonical exhaustive template is `.env.example`. The following groups explain the
variables that materially change behavior.

| Area | Important variables | Behavior |
| --- | --- | --- |
| Core | `NODE_ENV`, `PORT`, `LOG_LEVEL`, `AUTO_START_SESSIONS` | Runtime mode, listener, logs, session restoration |
| Browser access | `CORS_ORIGINS`, `TRUSTED_PROXIES`, `BODY_SIZE_LIMIT` | Browser origins, real-client-IP trust, JSON/base64 limit |
| Dashboard | `SERVE_DASHBOARD` | Enables bundled static UI when `dashboard/dist` exists |
| Engine | `ENGINE_TYPE`, `SESSION_DATA_PATH` | Select engine and whatsapp-web.js auth root |
| Chromium | `PUPPETEER_HEADLESS`, `PUPPETEER_ARGS`, `PUPPETEER_EXECUTABLE_PATH` | Browser process configuration |
| WhatsApp Web | `WWEBJS_WEB_VERSION`, `WWEBJS_WEB_VERSION_REMOTE_PATH`, `WWEBJS_AUTH_TIMEOUT_MS` | Web client version and initialization timeout |
| Baileys | `BAILEYS_AUTH_DIR`, `BAILEYS_SYNC_FULL_HISTORY`, `BAILEYS_LOG_LEVEL` | Auth root, history sync, wire logging |
| Identity | `RESOLVE_LID_TO_PHONE` | Adds best-effort sender phone resolution |
| Humanization | `SIMULATE_TYPING`, `SIMULATE_TYPING_MAX_MS` | Typing indicator and jitter before individual text sends |
| Data database | `DATABASE_TYPE`, `DATABASE_NAME`, `DATABASE_HOST`, `DATABASE_PORT`, `DATABASE_USERNAME`, `DATABASE_PASSWORD` | SQLite/PostgreSQL selection and connection |
| DB safety | `DATABASE_SYNCHRONIZE`, `MAIN_DATABASE_SYNCHRONIZE`, `DATABASE_SSL`, `DATABASE_SSL_REJECT_UNAUTHORIZED`, `DATABASE_POOL_SIZE` | Schema and PostgreSQL connection policy |
| Redis | `REDIS_ENABLED`, `REDIS_HOST`, `REDIS_PORT`, `REDIS_PASSWORD` | Session cache availability |
| Queue | `QUEUE_ENABLED` | Loads BullMQ webhook delivery |
| Media | `STORAGE_TYPE`, `STORAGE_LOCAL_PATH`, `S3_ENDPOINT`, `S3_BUCKET`, `S3_REGION`, `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY` | Local or S3-compatible media |
| Webhooks | `WEBHOOK_TIMEOUT`, `WEBHOOK_MAX_RETRIES`, `WEBHOOK_RETRY_DELAY`, `WEBHOOK_SSRF_PROTECT` | Delivery and retry policy |
| SSRF exceptions | `SSRF_ALLOWED_HOSTS` | Explicit trusted internal webhook/media hosts |
| Media limits | `MEDIA_DOWNLOAD_MAX_BYTES`, `MEDIA_DOWNLOAD_TIMEOUT_MS` | Remote, inbound, and base64 media caps |
| Rate limit | `RATE_LIMIT_SHORT_*`, `RATE_LIMIT_MEDIUM_*`, `RATE_LIMIT_LONG_*` | Request windows in milliseconds |
| Authentication | `API_MASTER_KEY`, `ALLOW_DEV_API_KEY` | Initial or fixed administrator access |
| Documentation | `ENABLE_SWAGGER` | Swagger availability |
| Metrics | `METRICS_TOKEN` | Enables and protects `/api/metrics` |
| Audit | `AUDIT_RETENTION_DAYS` | Daily pruning; non-positive disables pruning |
| Plugins | `PLUGINS_ENABLED`, `PLUGINS_DIR`, `PLUGIN_CATALOG_URL`, `PLUGIN_DOWNLOAD_MAX_BYTES` | Plugin platform and remote downloads |
| MCP | `MCP_ENABLED`, `MCP_READONLY`, `MCP_RATE_LIMIT_MAX`, `MCP_RATE_LIMIT_WINDOW_MS` | Agent server, mutation tier, per-key limits |
| AI worktree feature | `AI_CREDENTIALS_FILE` | Overrides the AI token file location |
| Storage migration | `STORAGE_IMPORT_MAX_BYTES`, `STORAGE_IMPORT_MAX_ENTRIES`, `STORAGE_EXPORT_TTL_MS` | Archive resource limits and cleanup |

Current Baileys anti-ban settings are mapped by `configuration.ts`:
`ANTIBAN_PRESET`, `ANTIBAN_WARMUP_DAYS`, `ANTIBAN_DAY1_LIMIT`,
`ANTIBAN_AUTO_PAUSE_AT`, `ANTIBAN_PERSIST`, `ANTIBAN_LOGGING`,
`ANTIBAN_MAX_NEW_CONTACTS_PER_HOUR`, and `ANTIBAN_MAX_NEW_CONTACTS_PER_DAY`.
Their defaults are conservative: seven warm-up days, a day-one limit of 20, 50 new
contacts per hour, and 200 per day.

## 7. WhatsApp engine layer

### 7.1 Engine contract

`IWhatsAppEngine` is the anti-corruption boundary between the application and a WhatsApp
library. It defines:

- Lifecycle: initialize, disconnect, logout, destroy, and force-destroy.
- Authentication: QR retrieval and phone-number pairing code.
- Identity: current phone number and push name.
- Basic and extended sends.
- Reply, forward, reaction, deletion, and history.
- Contacts and profile operations.
- Group management.
- Labels, channels, status/stories, and catalogs.
- Chat listing, read/unread state, deletion, and presence.
- Normalized event callbacks for QR, ready, message, ack, revoke, reaction, history,
  disconnect, state, and terminal errors.

Engine status values are:
`disconnected`, `initializing`, `qr_ready`, `authenticating`, `ready`, and `failed`.
Persisted session state also includes the initial `created` status.

### 7.2 whatsapp-web.js engine

This is the default and broadest-capability engine. Each session launches or controls a
Chromium-backed WhatsApp Web client. Authentication data is stored below
`SESSION_DATA_PATH`. It supports per-session HTTP/HTTPS/SOCKS proxy settings.

Advantages:

- Broad compatibility with the extended API.
- Real browser behavior and WhatsApp Web feature access.
- Mature mapping for chats, contacts, groups, labels, status, and catalog features.

Costs:

- A browser process consumes substantially more memory and process slots per session.
- Chromium needs writable profile/cache locations and OS dependencies.
- Container deployments use `--no-sandbox`, making container hardening especially important.

### 7.3 Baileys engine

Baileys connects through the WhatsApp WebSocket protocol without Chromium. Credentials
are stored in a per-session directory under `BAILEYS_AUTH_DIR`; synchronized messages use
the data database.

Advantages:

- Lower memory and startup cost.
- No browser process.
- Suitable for denser session deployments.

Tradeoffs:

- Feature parity varies; callers must expect `501 Not Implemented` for unsupported engine
  capabilities.
- Proxy configuration is not currently supported.
- Full-history synchronization is optional because it can be large.
- Protocol and identity mapping require careful normalization.

The current workspace integrates `baileys-antiban` to enforce warm-up, health, reach-out,
new-contact, and cooldown policy. Bulk processing recognizes protection errors and can
pause until a safe retry time.

### 7.4 Neutral WhatsApp identifiers

Application services should see only this dialect:

| Form | Meaning |
| --- | --- |
| `<phone>@c.us` | User known by phone number |
| `<group-id>@g.us` | Group |
| `<privacy-id>@lid` | User known only by a privacy identifier |
| `status@broadcast` | Status/story broadcast |
| `<id>@newsletter` | Channel/newsletter |
| `<id>@broadcast` | Other broadcast address |

Raw Baileys `@s.whatsapp.net` values and device suffixes must not leak beyond adapters.
Known LID-to-phone mappings are stored in `lid_mappings`; unresolved LIDs remain honest
`@lid` identities rather than being fabricated as phone numbers.

## 8. Core runtime flows

### 8.1 Session lifecycle

1. A client creates a unique session record with optional engine config and proxy.
2. Starting the session asks `EngineFactory` for the configured engine.
3. The engine emits a QR code or pairing state.
4. QR and state are exposed through REST, Socket.IO, hooks, and subscribed webhooks.
5. Successful authentication records phone, push name, connection time, and `ready`.
6. The engine instance remains in the process-local session map.
7. Recoverable disconnects use bounded reconnect attempts and backoff.
8. Stop disconnects while retaining credentials; delete logs out and removes session data.
9. Force-kill terminates only the stuck engine's owned resources.

`AUTO_START_SESSIONS=true` restores eligible sessions on process boot. This assumes the
same process owns their credentials.

### 8.2 Outbound message flow

1. The global API-key guard authenticates the request and checks session/IP scope.
2. Role metadata checks that the caller is at least an operator for mutations.
3. The global validation pipe transforms and validates the DTO, rejects unknown fields,
   and strips nothing silently because `forbidNonWhitelisted` is enabled.
4. `MessageService` verifies that the session engine is ready.
5. URLs pass SSRF checks; base64 and remote content pass media size limits.
6. Template variables are rendered where relevant.
7. Optional simulated typing adds a capped delay to individual text messages.
8. The engine adapter converts the neutral request to its native library.
9. The result is stored as an outgoing message.
10. Ack callbacks advance `pending → sent → delivered → read` or mark failure.
11. Socket.IO, webhook, audit, and plugin events are emitted where applicable.

### 8.3 Inbound message flow

1. The active engine maps a native event to `IncomingMessage`.
2. IDs, message type, delivery concepts, contact details, quoted content, location, and
   media are normalized.
3. Oversized inbound media is omitted while preserving its message envelope and size.
4. Optional LID resolution attaches a best-effort phone number.
5. Live messages are deduplicated by `(sessionId, waMessageId)` and persisted.
6. Initial history-sync messages are stored but are not dispatched as new live events.
7. The event reaches Socket.IO and matching webhooks.
8. Plugin hooks can inspect or transform supported lifecycle data.

### 8.4 Bulk-message flow

A bulk request contains at most 500 unique recipients and supports text, image, video,
audio, or document items. Each item can carry template variables and a source CSV row.

The service:

- Persists a `message_batches` record before processing.
- Applies a delay of at least one second; the current service default is 15 seconds when
  no value is supplied, with optional 0–2 second jitter.
- Tracks total, sent, failed, pending, and cancelled counts.
- Can stop on the first error.
- Persists per-recipient result, message ID, sanitized error, send time, and AI metadata.
- Avoids retrying an item left in `sending` across a restart because delivery is ambiguous
  and an automatic retry could duplicate it.
- Limits one active batch per session.
- Supports manual pause, resume, and cancellation in the current workspace.
- Can auto-resume after a restart, reconnect, or account-protection cooldown.

Optional AI personalization runs immediately before a text send. It uses only the current
row's variables, requests strict structured JSON, retries one malformed or ungrounded
response, rejects unresolved tokens and values leaking from other rows, and persists the
accepted text before sending. Puter is attempted first when configured, followed by
Pollinations. Template fallback is configurable.

## 9. Persistence model

### 9.1 Two database connections

| Connection | Backend | Default file | Ownership |
| --- | --- | --- | --- |
| `main` | Always SQLite | `./data/main.sqlite` | API keys and audit logs |
| `data` | SQLite or PostgreSQL | `./data/openwa.sqlite` | Sessions, webhooks, messages, batches, templates, Baileys store, LID mappings |

Keeping auth and audit in the always-local main database allows the service to boot and
authorize infrastructure operations even while the user-selected data backend is being
changed or repaired.

Each connection has an independent TypeORM data source and migration directory:

- `src/database/migrations-main/`
- `src/database/migrations/`

In production, migrations are preferred over `synchronize`. PostgreSQL data migrations
run automatically at application startup. Main schema behavior is selected with
`MAIN_DATABASE_SYNCHRONIZE`.

### 9.2 Entities

#### `sessions`

Stores unique name, lifecycle status, linked phone and push name, opaque config,
per-session proxy URL/type, connection and activity timestamps, and create/update times.
The latest terminal error is transient and not persisted.

#### `webhooks`

Stores session ownership, URL, subscribed events, HMAC secret, custom headers, optional
filter tree, active flag, retry count, last trigger time, and timestamps. The session
foreign key cascades on deletion.

#### `messages`

Stores session, WhatsApp message ID, chat/from/to addresses, body, normalized type,
incoming/outgoing direction, WhatsApp epoch timestamp, JSON metadata, delivery status,
and creation time.

Indexes cover session/time pagination, chat lookup, status, and unique
`(sessionId, waMessageId)` deduplication. This is a normal table on both SQLite and
PostgreSQL; it is not partitioned.

#### `message_batches`

Stores public batch ID, session, status, all message inputs, options, aggregate progress,
per-item results, current index, pause reason, resume time, pause request, and lifecycle
timestamps. Current statuses are `pending`, `processing`, `paused`, `completed`,
`cancelled`, and `failed`.

#### `templates`

Stores a session-scoped name, body, optional header/footer, and timestamps. The pair
`(sessionId, name)` is unique.

#### `baileys_stored_messages`

Stores serialized Baileys message protocol objects needed for history and message
lookups. Baileys credentials remain on the filesystem.

#### `lid_mappings`

Stores observed WhatsApp privacy-ID to phone-number relationships.

#### `api_keys`

Stores name, SHA-256 key hash, display prefix, role, optional allowed IP/CIDR and session
lists, active state, expiry, last use, usage count, and timestamps. The plaintext key is
never persisted in this table.

#### `audit_logs`

Stores typed action and severity, API-key/session identity, request origin and path,
status, metadata, error, and time. Actions cover API-key, session, message, and webhook
lifecycle operations.

There is no contacts table: contacts are read live from the engine. There are also no
separate session-log, webhook-log, API-key-log, webhook-idempotency, or IP-whitelist
tables.

### 9.3 Data retention

- Sessions, webhooks, messages, batches, templates, and engine state are retained until
  explicit deletion or operational cleanup.
- Audit records default to 90 days.
- Audit cleanup runs once at startup and then every 24 hours.
- `AUDIT_RETENTION_DAYS=0` disables automatic audit pruning.

## 10. HTTP API

The default base URL is `http://localhost:2785/api`. Swagger is normally available at
`/api/docs` in development and must be explicitly enabled in exposed production.

Authentication accepts:

```http
X-API-Key: owa_k1_...
```

REST response bodies are raw resources, arrays, or endpoint-specific pagination objects.
Errors use NestJS HTTP error structures. Timestamps are ISO strings for database dates
unless an endpoint explicitly exposes WhatsApp epoch seconds.

### 10.1 API route families

| Family | Base path | Main operations |
| --- | --- | --- |
| Sessions | `/api/sessions` | CRUD, start, stop, force-kill, QR, pairing, chats, stats |
| Messages | `/api/sessions/:sessionId/messages` | List/history, all send types, reply, forward, react, delete, bulk |
| Batches | `/api/sessions/:sessionId/messages/batch*` | List/get, pause, resume, cancel |
| Contacts | `/api/sessions/:sessionId/contacts` | List/get/check/resolve/profile/block |
| Groups | `/api/sessions/:sessionId/groups` | CRUD-like management, participants, roles, invite |
| Templates | `/api/sessions/:sessionId/templates` | Session-scoped CRUD |
| Labels | `/api/sessions/:sessionId/labels` | Read labels and assign/remove from chats |
| Channels | `/api/sessions/:sessionId/channels` | List/get/messages/subscribe/unsubscribe |
| Status | `/api/sessions/:sessionId/status` | Read, post text/image/video, delete |
| Catalog | `/api/sessions/:sessionId/catalog` | Catalog/products and product/catalog sends |
| Webhooks | `/api/sessions/:sessionId/webhooks` | CRUD and test |
| Cross-session webhooks | `/api/webhooks` | Scope-filtered list |
| API keys | `/api/auth/api-keys` | Administrator CRUD and revoke |
| Auth validation | `/api/auth/validate` | Validate current key and return role |
| AI credentials | `/api/ai` | Masked status, save provider tokens, disconnect Puter |
| Audit | `/api/audit` | Filtered audit-log reads |
| Stats | `/api/stats` | Overview, message, and per-session statistics |
| Settings | `/api/settings` | Read/update settings |
| Health | `/api/health` | Aggregate, live, and ready checks |
| Metrics | `/api/metrics` | Prometheus text when token-enabled |
| Infrastructure | `/api/infra` | Status, engines, config, restart, data/storage migration |
| Plugins | `/api/plugins` | Catalog, install, update, enable, config, scope, health |
| Queue dashboard | `/api/admin/queues` | Administrator-only Bull Board when queue enabled |
| MCP | `/mcp` | Optional JSON-RPC/Streamable HTTP; intentionally outside `/api` |

The detailed DTOs, query parameters, status codes, response fields, and examples live in
`docs/06-api-specification.md`. The controller source is authoritative for current
worktree additions.

### 10.2 Roles and scopes

| Role | Rank | Intended access |
| --- | --- | --- |
| `viewer` | 1 | Authenticated reads without a higher role annotation |
| `operator` | 2 | Viewer access plus sends and normal resource mutations |
| `admin` | 3 | Full access including keys, settings, plugins, and infrastructure |

Roles are hierarchical. Each key can also be limited to `allowedSessions`, `allowedIps`,
an expiry time, and active status. Session and IP scope checks occur before role checks.

The initial administrator key is either:

- A cryptographically random `owa_k1_...` value written to `data/.api-key`.
- The explicit `API_MASTER_KEY`.
- The insecure `dev-admin-key` only when `ALLOW_DEV_API_KEY=true`.

New plaintext keys are returned once at creation. Rotation means creating a replacement
and then revoking or deleting the old key.

## 11. Events and webhooks

### 11.1 Socket.IO

The authenticated namespace is `/events`. Clients send a small message protocol:

- `subscribe` with a session ID and event list.
- `unsubscribe` with a session ID.
- `ping`.

Server replies with `subscribed`, `unsubscribed`, `event`, `error`, or `pong`.

Subscribable events are:

- `message.received`
- `message.sent`
- `message.ack`
- `message.revoked`
- `message.reaction`
- `session.status`
- `session.qr`
- `session.authenticated`
- `session.disconnected`

A wildcard can subscribe to all events. A session-scoped key cannot subscribe to the
global session wildcard or a session outside its allowlist. The API key is revalidated
on subscription so revocation affects long-lived sockets.

### 11.2 Webhook delivery

Webhook configurations subscribe to lifecycle events such as message, session, and
reserved group events. Dispatch:

1. Loads active hooks for the session and event.
2. Evaluates all configured filter conditions.
3. Builds a stable envelope and delivery/idempotency headers.
4. Signs the exact body with HMAC-SHA256 when a secret is present.
5. Delivers directly or enqueues a BullMQ job.
6. Retries with backoff up to the configured limit.
7. Emits plugin lifecycle hooks and records failures.

Smart filters support sender, recipient, body, type, mentions, `fromMe`, media presence,
and group state with operators defined by the filter evaluator. A webhook without filters
receives every subscribed event.

Delivery is at least once. Consumers must use the idempotency/delivery headers to dedupe.
Redirects are not followed. Registration and delivery perform DNS/IP SSRF validation when
protection is enabled.

### 11.3 Optional queue

`QUEUE_ENABLED=true` loads Redis, BullMQ, a webhook worker, and Bull Board. Finished jobs
are bounded by age and count:

- Successful jobs: up to 1 hour or 1,000 recent records.
- Failed jobs: up to 24 hours or 5,000 recent records.

When queueing is disabled, webhooks use direct asynchronous delivery.

## 12. Security design

### 12.1 Application controls

- API key hashes are stored instead of plaintext.
- Global API-key authentication covers NestJS API controllers except explicitly public
  health paths.
- Role hierarchy and per-session/IP scopes enforce least privilege.
- Trusted-proxy CIDRs control whether `X-Forwarded-For` is honored.
- Three configurable throttling windows protect the HTTP API.
- The validation pipe rejects undeclared DTO fields.
- Production can hide validation details.
- `BODY_SIZE_LIMIT` bounds JSON and URL-encoded bodies.
- Media has decoded-byte and download-time caps.
- Remote media is always SSRF checked.
- Webhook SSRF protection blocks loopback, private, link-local, metadata, and other
  reserved destinations unless explicitly allowlisted.
- SSRF checks pin validated DNS addresses during the actual request to limit rebinding.
- Webhook redirects are disabled.
- Local and S3 storage keys are path/traversal checked.
- Import archives have entry-count and per-entry decompressed-size limits.
- Helmet installs CSP, HSTS, MIME sniffing, referrer, and resource policies.
- Production refuses wildcard CORS and placeholder secrets.
- Swagger defaults off in production unless enabled.
- Metrics require a separate bearer token.
- Bull Board has an explicit administrator middleware because it is raw Express middleware.

Some infrastructure request bodies are plain TypeScript interfaces rather than validated
DTO classes. Their endpoint-specific checks still apply, but unknown-field rejection from
the global validation pipe does not. Consult the API specification before exposing
administrative routes.

### 12.2 Container controls

The production container:

- Uses `dumb-init` as PID 1.
- Starts with a small capability set only for volume ownership repair and privilege drop.
- Uses `gosu` to execute Node as the non-root `openwa` user.
- Drops effective capabilities from the application and Chromium.
- Enables `no-new-privileges`.
- Uses a read-only root filesystem and writable `/tmp`.
- Applies process and memory limits in Compose.
- Stores persistent files on `/app/data`.

The API never mounts `/var/run/docker.sock` directly in the production composition.
`tecnativa/docker-socket-proxy` exposes only the Docker operations needed by the
infrastructure service over an isolated internal network.

### 12.3 Deployment responsibilities

OpenWA does not terminate TLS. Public deployments must place nginx, Caddy, a cloud load
balancer, or an ingress in front of it. API keys are bearer-equivalent and must not travel
over plaintext HTTP outside a trusted local network.

Backups and exported data can contain messages, session configuration, API metadata, and
credentials. Operators must encrypt and control them externally.

## 13. Cache and media storage

### 13.1 Redis cache

Redis is optional and fail-open. If disabled or unavailable, database and engine reads
continue. Cached values include:

| Key class | Default TTL |
| --- | --- |
| Session status | 5 minutes |
| Session info | 10 minutes |
| Session QR | 1 minute |
| Session list | 30 seconds |
| Session statistics | 15 seconds |

Connections are lazy and bounded. Graceful shutdown waits at most two seconds for Redis
before force-disconnecting.

### 13.2 Media storage

`StorageService` branches between:

- Local filesystem below `STORAGE_LOCAL_PATH`.
- An S3-compatible bucket below the `media/` prefix.

It provides list, read, write, count/size, tar-gzip export, and tar-gzip import.
S3 initialization checks or creates the bucket. If configured S3 is unavailable, current
service behavior falls back to local operations.

Storage import is best-effort and not atomic. Unsafe entries are skipped; a resource-cap
breach aborts the remaining stream but does not roll back files already written.

## 14. Dashboard

The dashboard is an authenticated operational client of the same REST and Socket.IO API.
It stores the API key in `sessionStorage`, validates it at login/mount, and obtains the
role from `/api/auth/validate`. Administrator-only routes are hidden for lower roles,
although the backend guard remains the security authority.

### 14.1 Pages

| Route/page | Purpose |
| --- | --- |
| Login | Validate and retain an API key for the browser session |
| Dashboard | Health, activity, session, and message summaries |
| Sessions | Create, start, inspect, stop, and delete sessions |
| Chats | Session/chat selection, history, media, reactions, live updates |
| Webhooks | Configure endpoints, events, filters, secrets, and tests |
| Templates | Manage reusable session templates |
| Message Tester | Exercise sends and current bulk/AI workflows |
| Logs | Browse audit/application activity |
| API Keys | Administrator key management |
| Infrastructure | Engine and backend configuration/status |
| Plugins | Administrator plugin catalog and lifecycle |

TanStack Query uses a 30-second default stale time, one retry, and refetch-on-focus.
Pages are lazy-loaded. An error boundary protects the root UI, and a toast provider
handles transient feedback.

### 14.2 Development and production serving

- `npm run dev` starts NestJS with watch mode and Vite with hot reload.
- The API uses port `2785`.
- Vite uses port `2886` and proxies API traffic during development.
- `npm run build:all` builds `dist/` and `dashboard/dist/`.
- In production, NestJS serves the SPA on the same port unless
  `SERVE_DASHBOARD=false`.
- API, Socket.IO, and MCP paths are excluded from SPA fallback.

## 15. Plugin platform

### 15.1 Plugin concepts

Plugins have a manifest, type, lifecycle methods, optional configuration schema,
declared permissions, optional session scope, and a main module. Supported conceptual
types include engines and extension/integration behavior.

Lifecycle methods are:

- `onLoad`
- `onEnable`
- `onDisable`
- `onUnload`

The plugin context exposes mediated message, engine, storage, configuration, plugin
storage, and hook registration capabilities.

### 15.2 Hook bus

Current hook events cover:

- Session: created, starting, ready, QR, disconnected, error, deleted.
- Message: received, sending, sent, failed, ack.
- Webhook: before, queued, delivered, after, error.

Handlers run by ascending priority and can continue, stop, or return transformed data.
The runtime event registry is compile-time checked against the TypeScript union.

### 15.3 Trust tiers and sandbox

Built-in engine plugins are trusted and run in process. Plugins loaded from the configured
plugins directory run in a worker thread with:

- No direct host service references.
- A host-validated capability bridge.
- Manifest permission and session-scope enforcement.
- Serializable arguments/results only.
- A default five-second hook budget.
- A default 256 MiB old-generation heap cap.
- Worker termination for hangs or crashes without terminating the host.

A worker thread is **not an OS security boundary**. A malicious Node plugin can still try
to read files or open sockets as the same OS user. Container isolation reduces the blast
radius, but operators should install only trusted plugins.

### 15.4 Plugin administration

Administrator endpoints can list installed plugins, fetch a remote catalog, install from
upload or URL, enable/disable, update, remove, inspect health, edit global or per-session
configuration, and select allowed sessions. Downloads and archives are size/path checked.
Secret-looking configuration values are redacted in API responses.

## 16. Model Context Protocol

`MCP_ENABLED=true` mounts a stateless Streamable HTTP server at `POST /mcp`. Core agent
tools do not import the MCP SDK; the protocol adapter reads descriptors from
`src/core/agent-tools`.

Each invocation performs:

1. API-key extraction from `X-API-Key` or bearer authorization.
2. Normal API-key validation, role hierarchy, and session scoping.
3. A dedicated per-key sliding-window rate-limit check.
4. Zod input validation.
5. Existing service execution.
6. REST-compatible safe response shaping.

The curated surface contains roughly 39 tools across sessions, messages, contacts,
groups, and webhook reads. It deliberately excludes session creation/deletion/start/stop,
bulk sends, destructive message/group operations, keys, plugins, infrastructure,
settings writes, and webhook mutation.

`MCP_READONLY=true` removes all write-tier tools. Agent keys should be dedicated,
non-admin, and session-scoped. A key with an IP allowlist is rejected because the MCP
tool invocation does not carry a trustworthy client IP. Public internet exposure is not
recommended until an OAuth-capable front door is supplied.

## 17. SDKs and integrations

### 17.1 Official SDKs

| SDK | Package/runtime | HTTP implementation |
| --- | --- | --- |
| JavaScript/TypeScript | `@rmyndharis/openwa`, Node 18+ | Global or injected `fetch` |
| Python | `rmyndharis-openwa` | `httpx` with injectable transport |
| PHP | Composer package, PHP 8.1+ | Guzzle 7 with injectable client |

All SDKs provide resource clients for health, sessions, messages, contacts, groups,
webhooks, templates, labels, channels, catalog, and status. They:

- Send `X-API-Key`.
- Use a configurable base URL and timeout.
- Percent-encode dynamic path segments.
- Preserve base URL path prefixes.
- Never follow redirects, preventing key forwarding to another host.
- Do not automatically retry.
- Map HTTP classes to typed exceptions.
- Test exact paths with mocked transports.

### 17.2 Community automation

The documentation includes n8n community-node integration, an appointment-booking
workflow example, and links to community integrations such as ioBroker adapters.
These consumers use the public REST/webhook contract and are deployed separately.

## 18. Deployment

### 18.1 Local development

Prerequisites:

- Node.js 22 or newer.
- npm.
- A writable `data` directory.
- Chromium dependencies when using whatsapp-web.js outside the provided image.

```bash
npm install
Copy-Item .env.example .env
npm run dev
```

Endpoints:

- Dashboard: `http://localhost:2886`
- API: `http://localhost:2785/api`
- Swagger: `http://localhost:2785/api/docs`
- Health: `http://localhost:2785/api/health`

For a minimal configuration, copy `.env.minimal` instead.

### 18.2 Local Docker smoke deployment

```bash
docker compose -f docker-compose.dev.yml up -d --build
```

This is not a source-mounted hot-reload stack. It builds the production image, uses
SQLite and a local `./data` bind mount, and serves API plus dashboard on port `2785`.
It binds to localhost by default.

### 18.3 Production composition

```bash
# SQLite + local media
docker compose up -d

# Add PostgreSQL
docker compose --profile postgres up -d

# Add Redis
docker compose --profile redis up -d

# Add MinIO
docker compose --profile minio up -d

# PostgreSQL + Redis + MinIO
docker compose --profile full up -d
```

Production Compose uses named volumes and binds public service ports to `127.0.0.1` by
default. Required database and S3 passwords have no committed defaults. The dashboard is
part of the API image; there is no separate frontend container.

The official build is structured for `linux/amd64` and `linux/arm64`. Build artifacts are
architecture independent, while production dependencies are installed for the target
platform.

### 18.4 Health and shutdown

- `/api/health/live` answers whether the process is alive.
- `/api/health/ready` answers whether it should receive traffic.
- SIGTERM/SIGINT immediately mark readiness unavailable.
- Nest shutdown hooks then close engines, database clients, cache connections, workers,
  and the HTTP server.
- Docker checks readiness every 30 seconds after a startup grace period.

## 19. Development workflow

### 19.1 Main commands

| Command | Purpose |
| --- | --- |
| `npm run dev` | Backend watch mode and dashboard Vite server |
| `npm run start:dev` | Backend only in watch mode |
| `npm run build` | Compile the NestJS backend |
| `npm run dashboard:build` | Type-check and build the dashboard |
| `npm run build:all` | Build backend and dashboard |
| `npm run lint` | Backend ESLint |
| `npm run format` | Format backend and test TypeScript |
| `npm test` | Backend unit tests |
| `npm run test:cov` | Unit tests with coverage gates |
| `npm run test:e2e` | End-to-end smoke tests |
| `npm run migration:run` | Run data-database migrations |
| `npm run migration:run:main` | Run main SQLite migrations |
| `npm run check:versions` | Check documentation/package version consistency |

Dashboard-specific commands:

```bash
npm --prefix dashboard run lint
npm --prefix dashboard run i18n:check
npm --prefix dashboard run test:unit
npm --prefix dashboard run build
```

SDK commands are documented in `sdk/README.md`.

### 19.2 Code conventions

- Single quotes, semicolons, two-space indentation, and 120-column formatting.
- NestJS feature modules with controller/service/DTO/entity separation.
- DTO classes and `class-validator` for request bodies.
- Explicit types; avoid `any`.
- Project structured logger rather than ad hoc console output.
- Colocated `*.spec.ts` tests.
- A TypeORM migration for every durable schema change.
- Conventional Commits.
- User-visible behavior updates both documentation and the changelog.

### 19.3 Current test topology

At the date of this document the tree contains:

- 113 backend `*.spec.ts` files under `src`.
- 5 `*.e2e-spec.ts` files under `test`.
- 4 dashboard `*.test.ts` files.
- Separate test suites in all three SDKs.

Tests cover services, adapters, engine-neutral mappings, authentication, security helpers,
storage, migrations, plugin loading/sandboxing, MCP tools, WebSocket scoping, webhook
delivery, and application boot. External WhatsApp, Redis, S3, Docker, and internet
services are mocked in the default suite.

Coverage gates from `package.json` are:

| Scope | Branches | Functions | Lines | Statements |
| --- | ---: | ---: | ---: | ---: |
| Global | 30% | 30% | 33% | 33% |
| `src/common/security/` | 85% | 95% | 90% | 90% |
| `src/modules/auth/` | 30% | 50% | 45% | 45% |

Live WhatsApp connections, performance, and real PostgreSQL/Redis/S3 integration are not
part of the default CI suite.

## 20. Operations

### 20.1 Observability

- Structured application logs support `error`, `warn`, `info`, and `debug`.
- Audit logs record high-value security and lifecycle actions.
- Dashboard pages expose stats and logs.
- Health endpoints support load balancers and orchestrators.
- `/api/metrics` emits Prometheus format only when `METRICS_TOKEN` is configured.
- Bull Board exposes recent queue activity to administrators when queueing is active.

Monitor at minimum:

- Process memory and Chromium child count.
- Event-loop responsiveness and API latency.
- Session status and reconnect frequency.
- Message failure and ack progression.
- Webhook retry/failure rates.
- Database size, connections, and disk space.
- Redis availability and queue depth.
- Media storage usage.
- Authentication failures and rate-limit events.

### 20.2 Backup and restore

Repository helper scripts provide operational backup/restore building blocks:

- SQLite deployments must preserve `main.sqlite`, `openwa.sqlite`, session credentials,
  Baileys auth, media, plugins, generated configuration, and API/AI credential files.
- PostgreSQL deployments use `pg_dump` for the data connection and still preserve the
  local main SQLite database and session/media directories.
- Infrastructure JSON export/import is a portability tool, not a replacement for an
  atomic backup.
- Media storage can be exported/imported as tar-gzip through administrator endpoints.

Scheduling, off-site upload, encryption, retention, and restore drills belong to the
operator. Stop or quiesce writes where consistency matters.

### 20.3 Upgrade discipline

1. Read `CHANGELOG.md` and migration notes.
2. Back up databases and the entire data/auth volume.
3. Test the new image against a copy.
4. Run/show both main and data migrations as appropriate.
5. Verify health, dashboard login, sessions, send/receive, webhook signatures, and media.
6. Retain the prior image and backup for rollback.

Do not share one authenticated session directory between old and new live instances
during an upgrade.

## 21. Known limitations and risks

- WhatsApp Web and Baileys are unofficial integrations and can break when upstream
  behavior changes.
- Feature support differs by engine; advanced business features may be experimental.
- The live engine layer is process-local, so horizontal API replication is not complete.
- whatsapp-web.js uses substantial RAM per active session.
- The default CI suite cannot verify real WhatsApp compatibility.
- PostgreSQL, Redis, S3, Docker proxy, and live browser integration need operator smoke
  testing for production changes.
- Webhook delivery is at least once, so consumers must be idempotent.
- Storage import is not transactional.
- Plugin worker threads contain faults and mediate host capabilities but do not block
  Node filesystem or network access at the OS level.
- Static API keys are currently used for MCP; OAuth 2.1 is planned.
- Automatic message scheduling is not a general core feature.
- No automatic message-history retention policy exists.
- The application relies on an external reverse proxy for TLS.
- Bulk or unsolicited messaging can trigger WhatsApp protections; pacing features reduce
  risk but cannot make abusive behavior safe.

## 22. Documentation map

The `docs` directory remains the source for field-level and procedure-level detail:

| Document | Subject |
| --- | --- |
| `01-project-overview.md` | Vision, goals, scope |
| `02-requirements-specification.md` | Functional and non-functional requirements |
| `03-system-architecture.md` | Components, engine contracts, runtime flows |
| `04-security-design.md` | Authentication, transport, operations security |
| `05-database-design.md` | Entity schemas, indexes, migrations, retention |
| `06-api-specification.md` | Complete REST, Socket.IO, and webhook contract |
| `07-api-collection.md` | Request examples and API collection guidance |
| `08-development-guidelines.md` | Coding and contribution workflow |
| `09-testing-strategy.md` | Test design, CI, and coverage |
| `10-devops-infrastructure.md` | Containers, deployment, monitoring |
| `11-operational-runbooks.md` | Incident and maintenance procedures |
| `12-troubleshooting-faq.md` | Common startup, browser, database, and network issues |
| `13-horizontal-scaling.md` | Current scaling limits and future design |
| `14-migration-guide.md` | Version and backend migration |
| `15-project-roadmap.md` | Planned work |
| `16-risk-management.md` | Risk register and mitigations |
| `17-dashboard-design.md` | UI information architecture and serving |
| `18-sdk-design.md` | SDK contracts and release conventions |
| `19-plugin-architecture.md` | Plugin model, hooks, capabilities |
| `22-n8n-integration.md` | n8n community integration |
| `23-community-integrations.md` | Third-party adapters |
| `23-plugin-sandboxing.md` | Plugin trust and worker isolation |
| `24-mcp-integration.md` | Agent-tool architecture and setup |

When this overview and a specialized document disagree, use this precedence:

1. Executable source and tests in the current workspace.
2. `.env.example`, `package.json`, and Compose/Docker files.
3. `docs/06-api-specification.md` for the public API contract.
4. Other design documents.
5. Historical roadmap or overview statements.

## 23. Quick orientation for a new contributor

To understand a change end to end:

1. Find the controller in `src/modules/<domain>`.
2. Read its DTO and role annotation.
3. Follow the service call and repository/engine dependencies.
4. If WhatsApp behavior is involved, inspect `IWhatsAppEngine` and both adapters.
5. Check whether the action emits Socket.IO, webhook, audit, or plugin-hook events.
6. Check the matching dashboard API method and query hook.
7. Check all three SDK resource clients if the public REST contract changed.
8. Add a colocated test at the narrowest risky boundary.
9. Add a data migration if persistence changed.
10. Update the API specification, changelog, and this file for project-wide changes.

That path captures the project's real contract: authenticated request, validated domain
logic, engine-neutral execution, durable state, outbound events, and every public client.
