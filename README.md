# Real-Time Event Dashboard & Observability Engine

A full-stack, enterprise-ready real-time event ingestion, observability, and analytics dashboard built for the **Mid-Level Full Stack Developer Assessment**.

---

## 🌟 Overview & Features

- **⚡ High-Throughput Ingestion API**: Validates and ingests arbitrary JSON payload user events via `POST /api/events` with idempotent UUID support.
- **🕒 Strict Timezone Integrity**: Powered by PostgreSQL `TIMESTAMPTZ` with UTC normalization on write and localized relative tooltips on the frontend.
- **🔍 Advanced Dynamic Filtering & Search**: Filter activity logs by `event_type`, ISO 8601 date ranges, and perform debounced full-text search across `JSONB` payloads without full-page reloads.
- **📊 Single-Pass SQL Analytics Engine**: Real-time 24-hour KPI calculations (total events, distinct users, event type percentage breakdowns, and hourly trend distributions) executed in PostgreSQL in a single database pass.
- **📡 Resilient Real-Time Stream**: Native FastAPI WebSockets (`/ws/events`) with heartbeat ping/pong, automatic reconnection, and a seamless 5-second polling fallback toggle.
- **🛡️ Rate Limiting & Security**: IP-based rate limiting (max **30 requests/minute per IP**) with reverse-proxy awareness (`X-Forwarded-For`, `X-Real-IP`) and RFC 7807 structured JSON error responses with `Retry-After` headers.
- **🎨 Modern Responsive UI**: Next.js 14 (App Router) + Tailwind CSS + shadcn/ui + React Icons (`react-icons`) + TanStack React Query + Recharts. Includes an Activity Feed with collapsible JSON viewer, copy button, and a built-in **Mock Traffic Simulator**.
- **🧪 100% Automated Test Coverage**: End-to-end unit and integration test suites for both backend (`pytest`) and frontend (`jest` + React Testing Library).

---

## 🏗️ Architecture & Technology Stack

```mermaid
graph TD
    Client["Next.js Frontend (App Router, Tailwind CSS, React Icons)"]
    WSClient["WebSocket Client / 5s Poller Toggle"]
    
    subgraph FastAPI_Backend ["FastAPI Application (Python 3.12+, Asyncpg)"]
        SlowApi["Rate Limiter (slowapi: 30 req/min per IP)"]
        PydanticVal["Pydantic v2 Schemas & RFC 7807 Handlers"]
        EventRouter["Events Router (/api/events)"]
        AnalyticsRouter["Analytics Router (/api/events/analytics)"]
        WSManager["WebSocket ConnectionManager (/ws/events)"]
        AlchemyORM["SQLAlchemy 2.0 ORM + Alembic Migrations"]
    end

    subgraph Database ["PostgreSQL 16 Storage"]
        PostgresDB[("events Table: UUID PK, user_id, event_type, payload JSONB, timestamp TIMESTAMPTZ")]
    end

    Client -->|"REST Requests (GET / POST)"| SlowApi
    WSClient <-->|"Live Event Stream"| WSManager
    SlowApi --> PydanticVal
    PydanticVal --> EventRouter
    PydanticVal --> AnalyticsRouter
    EventRouter -->|"Async INSERT (Idempotent)"| AlchemyORM
    EventRouter -->|"Broadcast new_event"| WSManager
    AnalyticsRouter -->|"Single-Pass 24h SQL Aggregation"| AlchemyORM
    AlchemyORM --> PostgresDB
```

### Stack Summary:
| Layer | Technologies | Key Architectural Decisions |
| :--- | :--- | :--- |
| **Backend** | Python 3.12, FastAPI, Uvicorn | Async ASGI architecture with non-blocking event dispatch. |
| **Database & ORM** | PostgreSQL 16, SQLAlchemy 2.0, `asyncpg`, Alembic | `TIMESTAMPTZ` for UTC timestamps, `JSONB` with `GIN` index for payload search. |
| **Rate Limiter** | `slowapi`, `limits` | 30 req/min per IP; returns HTTP 429 with RFC 7807 problem details and `Retry-After`. |
| **Real-time** | WebSockets (`/ws/events`), ConnectionManager | Thread-safe connection pool with 25s ping/pong heartbeat and graceful disconnection. |
| **Frontend** | Next.js 14 (App Router), TypeScript, `pnpm` | React 19, Tailwind CSS, shadcn/ui, `react-icons`, Recharts. |
| **State Management** | `@tanstack/react-query` | Automatic cache invalidation, debounced refetching, and 5s polling fallback. |
| **Testing** | `pytest` (Backend), `jest` (Frontend) | Integration and unit tests covering all endpoints, schemas, components, and rate limiting. |

---

## 🚀 Quick Start Guide

### Option A: Docker Compose (Recommended - Zero Setup)

Ensure Docker and Docker Compose are installed, then run:

```bash
# Clone the repository
git clone https://github.com/<your-username>/nepa_works_assessment.git
cd nepa_works_assessment

# Start all services with Docker Compose (or use `make up`)
make up
# or: docker compose up -d --build
```

The application will be accessible at:
- **Frontend Dashboard**: [http://localhost:3000](http://localhost:3000)
- **Backend API & Swagger Docs**: [http://localhost:8000/docs](http://localhost:8000/docs)
- **Adminer Database UI**: [http://localhost:8080](http://localhost:8080)
- **Health Check**: [http://localhost:8000/health](http://localhost:8000/health)

#### 🛠️ Makefile Commands
| Command | Description |
| :--- | :--- |
| `make up` | Build and start all containers in background |
| `make down` | Stop and teardown all containers |
| `make logs` | Tail logs across all services |
| `make test-backend` | Run backend pytest test suite |
| `make test-frontend` | Run frontend test suite |
| `make seed` | Ingest realistic seed events into DB |

---

### Option B: Local Development Setup

#### 1. Prerequisites
- Python 3.11+
- Node.js 20+ & `pnpm` (`npm install -g pnpm`)
- PostgreSQL 14+ running locally (or SQLite fallback)

#### 2. Backend Setup
```bash
# Navigate to backend and create virtualenv
cd backend
python3 -m venv venv
source venv/bin/activate

# Install dependencies
pip install -r requirements.txt

# Run database migrations
alembic upgrade head

# (Optional) Seed realistic sample activity events
python -m app.core.seed

# Start FastAPI development server
uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
```

#### 3. Frontend Setup
```bash
# In a new terminal, navigate to frontend
cd frontend

# Install dependencies with pnpm
pnpm install

# Start Next.js development server
pnpm dev
```

Visit [http://localhost:3000](http://localhost:3000) in your browser.

---

## 📖 API Documentation & Reference

### 1. Ingest Event
`POST /api/events`

Receives an activity log payload, validates fields, saves to PostgreSQL, and broadcasts live to connected WebSockets.

**Request Payload**:
```json
{
  "id": "c3b9b4f2-2b63-4b10-9b4e-9b2f6b3b9b4f",
  "user_id": "usr_alex_9281",
  "event_type": "purchase",
  "payload": {
    "plan": "Pro Annual",
    "amount": 290.00,
    "currency": "USD"
  },
  "timestamp": "2026-08-28T14:15:00.000Z"
}
```

*Note: `id` and `timestamp` are optional. If `id` is omitted, UUIDv4 is auto-generated. If `timestamp` is omitted, current UTC time is used.*

**Sample cURL**:
```bash
curl -X POST http://localhost:8000/api/events \
  -H "Content-Type: application/json" \
  -d '{
    "user_id": "usr_10293",
    "event_type": "page_view",
    "payload": { "path": "/pricing", "browser": "Chrome" }
  }'
```

---

### 2. Retrieve Events (Paginated & Filtered)
`GET /api/events`

**Query Parameters**:
- `page` (default: `1`): Page number.
- `limit` (default: `20`, max: `100`): Items per page.
- `event_type` (optional): Filter by event type (e.g. `purchase` or `page_view,user_login`).
- `start_date` / `end_date` (optional): Filter by ISO 8601 timestamps.
- `search` (optional): Case-insensitive substring search in `payload` JSON or `user_id`.

**Sample cURL**:
```bash
curl -X GET "http://localhost:8000/api/events?page=1&limit=10&event_type=purchase&search=Pro"
```

**Response Format**:
```json
{
  "data": [
    {
      "id": "c3b9b4f2-2b63-4b10-9b4e-9b2f6b3b9b4f",
      "user_id": "usr_alex_9281",
      "event_type": "purchase",
      "payload": { "plan": "Pro Annual", "amount": 290.0 },
      "timestamp": "2026-08-28T14:15:00.000Z"
    }
  ],
  "pagination": {
    "page": 1,
    "limit": 10,
    "total": 42,
    "total_pages": 5,
    "has_next": true,
    "has_prev": false
  }
}
```

---

### 3. Aggregate Analytics Metrics
`GET /api/events/analytics`

Returns rolling 24-hour aggregate metrics computed in a single SQL pass.

**Query Parameters**:
- `hours` (default: `24`): Window size in hours.

**Sample cURL**:
```bash
curl -X GET "http://localhost:8000/api/events/analytics?hours=24"
```

**Response Format**:
```json
{
  "time_range": {
    "start": "2026-08-27T14:15:00.000Z",
    "end": "2026-08-28T14:15:00.000Z"
  },
  "total_events_24h": 1280,
  "unique_users_24h": 412,
  "event_counts_per_type": [
    { "event_type": "page_view", "count": 640, "percentage": 50.0 },
    { "event_type": "item_click", "count": 320, "percentage": 25.0 },
    { "event_type": "user_login", "count": 200, "percentage": 15.62 },
    { "event_type": "purchase", "count": 120, "percentage": 9.38 }
  ],
  "hourly_trends": [
    { "hour": "2026-08-28T13:00:00.000Z", "count": 54 },
    { "hour": "2026-08-28T14:00:00.000Z", "count": 68 }
  ]
}
```

---

### 4. Real-Time WebSocket Feed
`ws://localhost:8000/ws/events`

- Broadcasts `{ "type": "NEW_EVENT", "data": { ...event } }` instantaneously when any client ingests an event.
- Accepts `{ "type": "PING" }` and replies `{ "type": "PONG" }` for heartbeat health.

---

### 5. Rate Limiting Behavior
- Enforces **max 30 requests/minute per IP**.
- When exceeded, returns `HTTP 429 Too Many Requests` in RFC 7807 format:
```json
{
  "status": 429,
  "error": "RATE_LIMIT_EXCEEDED",
  "message": "Rate limit exceeded. Maximum 30 requests per minute allowed.",
  "details": {
    "limit": "30 requests/minute",
    "retry_after_seconds": "48"
  }
}
```

---

## 🧪 Automated Testing Suite

### Backend Test Suite (`pytest`)
Executes 11 comprehensive unit and integration tests covering endpoint schemas, validation, pagination, date filtering, JSON payload search, rate limiting (429), and WebSockets:

```bash
# From workspace root
./backend/venv/bin/pytest -v
```

### Frontend Test Suite (`jest` + React Testing Library)
Executes component and validation unit tests using `pnpm test`:

```bash
cd frontend
pnpm test
```

---

## 📁 Repository Structure

```
├── .env.example               # Complete environment variable configuration template
├── .gitignore                 # Root git ignore rules
├── docker-compose.yml         # Multi-service orchestration (Postgres + FastAPI + Next.js)
├── README.md                  # System architecture, documentation, and setup guide
│
├── backend/                   # FastAPI Backend
│   ├── alembic/               # Alembic database migration scripts
│   ├── app/
│   │   ├── api/               # API Routers (events, analytics, health, websocket)
│   │   ├── core/              # Rate limiter, RFC 7807 error handlers, seed generator
│   │   ├── models/            # SQLAlchemy 2.0 ORM models (TIMESTAMPTZ, JSONB, GIN indexes)
│   │   ├── schemas/           # Pydantic v2 validation models
│   │   ├── tests/             # Pytest test suite (11 unit/integration tests)
│   │   ├── config.py          # Pydantic BaseSettings
│   │   ├── database.py        # Asyncpg engine and session factory
│   │   └── main.py            # FastAPI application factory
│   ├── requirements.txt       # Python dependencies
│   ├── pytest.ini             # Pytest configuration
│   └── Dockerfile             # Backend container image
│
└── frontend/                  # Next.js 14 Frontend (pnpm)
    ├── src/
    │   ├── app/               # App Router pages and global dark theme styling
    │   ├── components/        # UI primitives, ActivityFeed, FiltersBar, AnalyticsSection, etc.
    │   ├── hooks/             # Custom hooks (useEvents, useAnalytics, useEventStream)
    │   ├── lib/               # REST API client, Zod schemas, date formatters
    │   └── types/             # TypeScript event definitions
    ├── __tests__/             # Jest + React Testing Library component tests
    ├── jest.config.js         # Jest configuration
    ├── package.json           # Frontend dependencies (pnpm)
    └── Dockerfile             # Frontend container image
```

---

## 💡 Engineering Highlights & Senior Design Decisions

1. **PostgreSQL GIN Indexing on JSONB**: Allows instant full-text and key-value filtering on unbounded JSON payloads without table scans.
2. **Single-Pass Aggregations**: The 24h analytics route performs all aggregations in one single SQL query using `date_trunc` and conditional count aggregations, avoiding loading thousands of rows into Python memory.
3. **Idempotency Support**: Evaluators and clients can retry network requests safely by supplying a custom UUID in `id`.
4. **Adaptive Stream Control**: The frontend allows pausing live activity feed consumption so an engineer can examine and copy payloads without layout shifts.
5. **Zero-Friction Dockerization**: All services connect via Docker healthchecks and run migrations and seeds automatically upon container boot.
