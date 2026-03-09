# 🃏 Planning Poker

Real-time Planning Poker app for agile estimation sessions.

**Monorepo** with a **Vue 3** (TypeScript) frontend and a **FastAPI** (Python, SQLite) backend. REST API for CRUD operations, WebSocket for in-game communication. No authentication — identity is based on a session token stored in `localStorage`.

## Features

- Create games with prebuilt or custom card decks
- Share an invite link/code with your team
- Real-time voting via WebSocket
- Votes are hidden until the host reveals them
- Statistics: average, mode, distribution
- Spectator mode

## Tech Stack

| Layer    | Technology                        |
| -------- | --------------------------------- |
| Frontend | Vue 3, TypeScript, Vite, Pinia 3, Vue Router 5 |
| Backend  | FastAPI, SQLAlchemy 2, Pydantic 2 |
| Database | SQLite (WAL mode)                 |
| Deploy   | Single Docker image               |

## Development

### Prerequisites

- [uv](https://docs.astral.sh/uv/) (Python package manager)
- Node.js 20+

### Backend

```bash
cd backend
uv sync
uv run uvicorn app.main:app --reload
```

Backend runs at `http://localhost:8000`. Test with:

```bash
curl http://localhost:8000/api/health
curl http://localhost:8000/api/decks
```

### Frontend

```bash
cd frontend
npm install
npm run dev
```

Frontend runs at `http://localhost:5173` with proxy to the backend.

### Tests

The backend includes a comprehensive test suite (90+ tests, **95 %+ coverage**) built with **pytest**.

```bash
cd backend

# Install dev dependencies (pytest, pytest-cov, httpx, …)
uv sync --group dev

# Run all tests
uv run pytest

# Run with coverage report
uv run pytest --cov --cov-report=term-missing

# Run a single test file
uv run pytest tests/test_game_service.py -v
```

Tests use an **in-memory SQLite** database, so nothing is written to disk and each test starts with a clean schema.

| File | What it covers |
| ---- | -------------- |
| `test_game_service.py` | Game creation, join/rejoin, rounds, end game |
| `test_vote_service.py` | Vote submission, reveal, reset, statistics |
| `test_routers.py` | REST endpoints (health, decks, games) via `TestClient` |
| `test_ws_manager.py` | `ConnectionManager` connect/disconnect/broadcast |
| `test_ws_handlers.py` | All WS message handlers (join, vote, reveal, etc.) |
| `test_ws_integration.py` | Full WebSocket flows end-to-end via `TestClient` |

Coverage threshold is configured at **80 %** in `pyproject.toml` (`[tool.coverage.report] fail_under = 80`). CI will fail if coverage drops below that.

### Docker Compose (development)

```bash
docker compose up
```

- Backend: `http://localhost:8000`
- Frontend: `http://localhost:5173`

## Production Build

```bash
docker build -t planning-poker .
docker run -p 8000:8000 -v planning-poker-data:/app/data planning-poker
```

Navigate to `http://localhost:8000`. The SPA and API are served from the same origin.

### Environment Variables

| Variable       | Default                              | Description                     |
| -------------- | ------------------------------------ | ------------------------------- |
| `DATABASE_URL` | `sqlite:///./data/planning_poker.db` | SQLAlchemy database URL         |
| `SECRET_KEY`   | *(auto-generated)*                   | Secret key                      |
| `LOG_LEVEL`    | `INFO`                               | Python logging level            |

> **Important**: For data persistence, mount a volume at `/app/data` in the container. Without it, the SQLite database is lost when the container is removed.

### In-Memory Mode

```bash
DATABASE_URL=sqlite:///:memory: docker run -p 8000:8000 planning-poker
```

Data is lost on restart (useful for testing).

## Architecture

```
├── backend/
│   ├── app/
│   │   ├── main.py          # App factory, WS endpoint, SPA catch-all
│   │   ├── config.py        # Settings via pydantic-settings
│   │   ├── database.py      # SQLAlchemy engine & session
│   │   ├── models/          # SQLAlchemy models (Game, Player, Round, Vote, Deck)
│   │   ├── schemas/         # Pydantic request/response schemas
│   │   ├── services/        # Business logic (game_service, vote_service)
│   │   ├── routers/         # REST endpoints (games, decks, health)
│   │   └── ws/              # WebSocket (manager, handlers, message types)
│   ├── alembic/             # Database migrations
│   └── pyproject.toml       # Python dependencies (uv)
├── frontend/
│   ├── src/
│   │   ├── views/           # HomeView, CreateGameView, GameView
│   │   ├── components/      # game/ and common/ components
│   │   ├── composables/     # useWebSocket
│   │   ├── stores/          # Pinia gameStore
│   │   ├── types/           # TypeScript interfaces
│   │   └── router/          # Vue Router config
│   └── package.json
├── Dockerfile               # Multi-stage build
├── docker-compose.yml       # Dev environment
└── .env.example
```

## Design Decisions

- **Server-authoritative**: Frontend state only updates from server broadcasts
- **Synchronous SQLAlchemy**: SQLite doesn't benefit from async, simpler code
- **CSS Scoped**: No external CSS framework, scoped styles per component
- **Ephemeral identity**: UUID session token in localStorage, no login
- **Single Docker image**: Frontend built as static files served by FastAPI
