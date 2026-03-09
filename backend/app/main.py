import json
import logging
from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles

from app.config import settings
from app.database import Base, SessionLocal, engine
from app.domain.cards import add_utility_cards
from app.domain.decks import DEFAULT_DECKS
from app.models import Deck, Game, Player, Round, Vote  # noqa: F401
from app.routers import decks, games, health
from app.services import game_service
from app.ws.handlers import handle_message
from app.ws.manager import manager

logging.basicConfig(level=settings.LOG_LEVEL)
logger = logging.getLogger(__name__)




def seed_default_decks():
    db = SessionLocal()
    try:
        existing = db.query(Deck).filter(Deck.is_default == True).count()  # noqa: E712
        if existing == 0:
            for deck_data in DEFAULT_DECKS:
                deck = Deck(
                    name=deck_data["name"],
                    cards=add_utility_cards(deck_data["cards"]),
                    is_default=True,
                )
                db.add(deck)
            db.commit()
            logger.info(f"Seeded {len(DEFAULT_DECKS)} default decks")
    finally:
        db.close()


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup
    if ":memory:" in settings.DATABASE_URL:
        Base.metadata.create_all(bind=engine)
        logger.info("Created tables in-memory")
    else:
        Base.metadata.create_all(bind=engine)
        logger.info("Ensured tables exist")

    seed_default_decks()
    yield
    # Shutdown — nothing needed


app = FastAPI(title="Planning Poker", lifespan=lifespan)

# --- Register routers ---
app.include_router(health.router)
app.include_router(games.router)
app.include_router(decks.router)


# --- WebSocket endpoint ---
@app.websocket("/ws/{game_id}")
async def websocket_endpoint(websocket: WebSocket, game_id: str):
    player_id: str | None = None

    try:
        # Accept temporarily to receive the join message
        await websocket.accept()

        # Wait for the first message which should be 'join'
        raw = await websocket.receive_text()
        data = json.loads(raw)

        if data.get("type") != "join":
            await websocket.send_json(
                {
                    "type": "error",
                    "payload": {"message": "First message must be 'join'"},
                }
            )
            await websocket.close()
            return

        payload = data.get("payload", {})
        session_token = payload.get("session_token")
        display_name = payload.get("display_name", "Anonymous")
        is_spectator = payload.get("is_spectator", False)

        # Create DB session for join
        db = SessionLocal()
        try:
            game = db.query(Game).filter(Game.id == game_id).first()
            if not game:
                await websocket.send_json(
                    {
                        "type": "error",
                        "payload": {"message": "Game not found"},
                    }
                )
                await websocket.close()
                return

            player = game_service.join_game(
                db=db,
                game=game,
                display_name=display_name,
                session_token=session_token,
                is_spectator=is_spectator,
            )
            player_id = player.id
        finally:
            db.close()

        # Re-register in manager (accept already happened, so we store directly)
        existing = manager.active_connections[game_id].get(player_id)
        if existing:
            try:
                await existing.close(code=4001, reason="Connected from another tab")
            except Exception:
                pass

        manager.active_connections[game_id][player_id] = websocket
        logger.info(f"Player {player_id} connected to game {game_id}")

        # Send game state and broadcast join
        db = SessionLocal()
        try:
            await handle_message(game_id, player_id, "join", payload, db)
        finally:
            db.close()

        # Message loop
        while True:
            raw = await websocket.receive_text()
            data = json.loads(raw)
            msg_type = data.get("type", "")
            msg_payload = data.get("payload", {})

            db = SessionLocal()
            try:
                await handle_message(game_id, player_id, msg_type, msg_payload, db)
            finally:
                db.close()

    except WebSocketDisconnect:
        logger.info(f"WebSocket disconnected: player={player_id} game={game_id}")
    except Exception:
        logger.exception(f"WebSocket error: player={player_id} game={game_id}")
    finally:
        if player_id:
            manager.disconnect(game_id, player_id)

            # Mark player offline and broadcast
            db = SessionLocal()
            try:
                player = game_service.get_player_by_session(db, "", "")
                # Use direct query instead
                from app.models.player import Player as PlayerModel

                p = db.query(PlayerModel).filter(PlayerModel.id == player_id).first()
                if p:
                    p.is_online = False
                    db.commit()

                await manager.broadcast_to_game(
                    game_id,
                    {
                        "type": "player_left",
                        "payload": {"player_id": player_id},
                    },
                )
            except Exception:
                logger.exception("Error during disconnect cleanup")
            finally:
                db.close()


# --- Static files & SPA catch-all ---
STATIC_DIR = Path(__file__).parent.parent / "static"

if STATIC_DIR.exists():
    app.mount(
        "/assets", StaticFiles(directory=str(STATIC_DIR / "assets")), name="assets"
    )

    @app.get("/{full_path:path}")
    async def serve_spa(full_path: str):
        # Serve static file if it exists
        file_path = STATIC_DIR / full_path
        if full_path and file_path.exists() and file_path.is_file():
            return FileResponse(str(file_path))
        # Otherwise serve index.html for SPA routing
        return FileResponse(str(STATIC_DIR / "index.html"))
