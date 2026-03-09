import asyncio
import logging
from collections import defaultdict

from fastapi import WebSocket

logger = logging.getLogger(__name__)


class ConnectionManager:
    def __init__(self):
        # game_id → {player_id: WebSocket}
        self.active_connections: dict[str, dict[str, WebSocket]] = defaultdict(dict)
        self._heartbeat_tasks: dict[str, asyncio.Task] = {}

    async def connect(self, game_id: str, player_id: str, websocket: WebSocket):
        # Close existing connection for the same player (duplicate tab)
        existing = self.active_connections[game_id].get(player_id)
        if existing:
            try:
                await existing.close(code=4001, reason="Connected from another tab")
            except Exception:
                pass

        await websocket.accept()
        self.active_connections[game_id][player_id] = websocket
        logger.info(f"Player {player_id} connected to game {game_id}")

    def disconnect(self, game_id: str, player_id: str):
        self.active_connections[game_id].pop(player_id, None)
        if not self.active_connections[game_id]:
            del self.active_connections[game_id]
        logger.info(f"Player {player_id} disconnected from game {game_id}")

    async def broadcast_to_game(
        self, game_id: str, message: dict, exclude_player: str | None = None
    ):
        connections = self.active_connections.get(game_id, {})
        disconnected = []

        for pid, ws in connections.items():
            if pid == exclude_player:
                continue
            try:
                await ws.send_json(message)
            except Exception:
                disconnected.append(pid)

        for pid in disconnected:
            self.disconnect(game_id, pid)

    async def send_to_player(self, game_id: str, player_id: str, message: dict):
        ws = self.active_connections.get(game_id, {}).get(player_id)
        if ws:
            try:
                await ws.send_json(message)
            except Exception:
                self.disconnect(game_id, player_id)

    def get_online_player_ids(self, game_id: str) -> set[str]:
        return set(self.active_connections.get(game_id, {}).keys())


manager = ConnectionManager()
