"""Integration tests for the WebSocket endpoint in main.py."""

import json
from unittest.mock import patch

import pytest
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.main import app
from app.models import Game


# ---- Helpers ----


def _make_join_msg(
    session_token: str = "tok",
    display_name: str = "Player1",
    is_spectator: bool = False,
):
    return json.dumps(
        {
            "type": "join",
            "payload": {
                "session_token": session_token,
                "display_name": display_name,
                "is_spectator": is_spectator,
            },
        }
    )


# We need to patch SessionLocal in main.py so that the WS endpoint
# (which creates its own sessions) uses the same in-memory DB as the test fixtures.
@pytest.fixture()
def _patch_session(db: Session):
    """Patch main.SessionLocal to return sessions from the test engine."""
    from tests.conftest import TestingSessionLocal

    with patch("app.main.SessionLocal", TestingSessionLocal):
        yield


@pytest.fixture()
def ws_app(_patch_session, db: Session):
    """TestClient with patched SessionLocal for WS tests."""
    with TestClient(app) as c:
        yield c


class TestWebSocketJoinFlow:
    def test_first_message_must_be_join(self, ws_app: TestClient, sample_game: Game):
        with ws_app.websocket_connect(f"/ws/{sample_game.id}") as ws:
            ws.send_text(json.dumps({"type": "ping", "payload": {}}))
            resp = ws.receive_json()
            assert resp["type"] == "error"
            assert "First message must be 'join'" in resp["payload"]["message"]

    def test_join_nonexistent_game(self, ws_app: TestClient):
        with ws_app.websocket_connect("/ws/nonexistent-game") as ws:
            ws.send_text(_make_join_msg())
            resp = ws.receive_json()
            assert resp["type"] == "error"
            assert "Game not found" in resp["payload"]["message"]

    def test_join_success_receives_game_state(
        self, ws_app: TestClient, sample_game: Game
    ):
        with ws_app.websocket_connect(f"/ws/{sample_game.id}") as ws:
            ws.send_text(
                _make_join_msg(session_token="int-test-token", display_name="IntPlayer")
            )
            resp = ws.receive_json()
            assert resp["type"] == "game_state"
            payload = resp["payload"]
            assert payload["game_id"] == sample_game.id
            assert payload["game_name"] == sample_game.name
            assert len(payload["players"]) >= 1


class TestWebSocketVoteFlow:
    def test_vote_and_reveal(
        self, ws_app: TestClient, sample_game: Game, current_round
    ):
        with ws_app.websocket_connect(f"/ws/{sample_game.id}") as ws:
            ws.send_text(
                _make_join_msg(session_token="voter-tok", display_name="Voter")
            )
            state = ws.receive_json()
            assert state["type"] == "game_state"
            player_id = state["payload"]["my_player_id"]

            # Vote
            ws.send_text(json.dumps({"type": "vote", "payload": {"value": "5"}}))
            vote_resp = ws.receive_json()
            assert vote_resp["type"] == "vote_received"
            assert vote_resp["payload"]["player_id"] == player_id

            # Reveal
            ws.send_text(json.dumps({"type": "reveal", "payload": {}}))
            reveal_resp = ws.receive_json()
            assert reveal_resp["type"] == "votes_revealed"
            assert len(reveal_resp["payload"]["votes"]) >= 1

    def test_new_round(self, ws_app: TestClient, sample_game: Game):
        with ws_app.websocket_connect(f"/ws/{sample_game.id}") as ws:
            ws.send_text(_make_join_msg(session_token="round-tok"))
            ws.receive_json()  # game_state

            ws.send_text(
                json.dumps({"type": "new_round", "payload": {"title": "New Story"}})
            )
            round_resp = ws.receive_json()
            assert round_resp["type"] == "round_started"
            assert round_resp["payload"]["title"] == "New Story"

    def test_end_game(self, ws_app: TestClient, sample_game: Game):
        with ws_app.websocket_connect(f"/ws/{sample_game.id}") as ws:
            ws.send_text(_make_join_msg(session_token="end-tok"))
            ws.receive_json()  # game_state

            ws.send_text(json.dumps({"type": "end_game", "payload": {}}))
            resp = ws.receive_json()
            assert resp["type"] == "game_ended"

    def test_ping_pong(self, ws_app: TestClient, sample_game: Game):
        with ws_app.websocket_connect(f"/ws/{sample_game.id}") as ws:
            ws.send_text(_make_join_msg(session_token="ping-tok"))
            ws.receive_json()  # game_state

            ws.send_text(json.dumps({"type": "ping", "payload": {}}))
            resp = ws.receive_json()
            assert resp["type"] == "pong"

    def test_reset_round(self, ws_app: TestClient, sample_game: Game, current_round):
        with ws_app.websocket_connect(f"/ws/{sample_game.id}") as ws:
            ws.send_text(_make_join_msg(session_token="reset-tok"))
            ws.receive_json()  # game_state

            # Vote and reveal first
            ws.send_text(json.dumps({"type": "vote", "payload": {"value": "3"}}))
            ws.receive_json()  # vote_received
            ws.send_text(json.dumps({"type": "reveal", "payload": {}}))
            ws.receive_json()  # votes_revealed

            ws.send_text(json.dumps({"type": "reset_round", "payload": {}}))
            resp = ws.receive_json()
            assert resp["type"] == "round_reset"
