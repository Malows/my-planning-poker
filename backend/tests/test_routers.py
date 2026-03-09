"""Tests for REST API routers (games, decks, health)."""

import uuid

from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.models import Deck, Game


class TestHealthRouter:
    def test_health_check(self, client: TestClient):
        res = client.get("/api/health")
        assert res.status_code == 200
        assert res.json() == {"status": "ok"}


class TestDecksRouter:
    def test_list_decks_empty(self, client: TestClient):
        res = client.get("/api/decks")
        assert res.status_code == 200
        assert res.json() == []

    def test_list_default_decks(self, client: TestClient, default_deck: Deck):
        res = client.get("/api/decks")
        assert res.status_code == 200
        data = res.json()
        assert len(data) == 1
        assert data[0]["name"] == "Test Fibonacci"

    def test_list_decks_with_game_filter(
        self, client: TestClient, db: Session, default_deck: Deck
    ):
        # Create a custom deck for a specific game
        custom = Deck(
            id=str(uuid.uuid4()),
            name="Custom",
            cards=["A", "B"],
            is_default=False,
            created_by_game_id="game-123",
        )
        db.add(custom)
        db.commit()

        res = client.get("/api/decks", params={"game_id": "game-123"})
        assert res.status_code == 200
        data = res.json()
        names = {d["name"] for d in data}
        assert "Test Fibonacci" in names
        assert "Custom" in names

    def test_create_deck(self, client: TestClient):
        res = client.post(
            "/api/decks",
            json={"name": "New Deck", "cards": ["1", "2", "3"]},
        )
        assert res.status_code == 201
        data = res.json()
        assert data["name"] == "New Deck"
        assert data["cards"] == ["1", "2", "3", "?", "∞", "☕"]
        assert data["is_default"] is False


class TestGamesRouter:
    def test_create_game(self, client: TestClient, default_deck: Deck):
        res = client.post(
            "/api/games",
            json={"name": "Sprint 42", "deck_id": default_deck.id},
        )
        assert res.status_code == 201
        data = res.json()
        assert data["name"] == "Sprint 42"
        assert data["status"] == "WAITING"
        assert data["invite_code"]
        assert data["current_round"] is not None

    def test_create_game_with_custom_deck(self, client: TestClient):
        res = client.post(
            "/api/games",
            json={
                "name": "Custom Game",
                "custom_deck": {"name": "My Deck", "cards": ["S", "M", "L"]},
            },
        )
        assert res.status_code == 201
        data = res.json()
        assert data["deck"] is not None
        assert data["deck"]["name"] == "My Deck"

    def test_create_game_validation_error(self, client: TestClient):
        res = client.post("/api/games", json={"name": ""})
        assert res.status_code == 422

    def test_get_game(self, client: TestClient, default_deck: Deck):
        create_res = client.post(
            "/api/games",
            json={"name": "Lookup Test", "deck_id": default_deck.id},
        )
        invite_code = create_res.json()["invite_code"]

        res = client.get(f"/api/games/{invite_code}")
        assert res.status_code == 200
        assert res.json()["name"] == "Lookup Test"

    def test_get_game_not_found(self, client: TestClient):
        res = client.get("/api/games/invalid99")
        assert res.status_code == 404

    def test_join_game(self, client: TestClient, default_deck: Deck):
        create_res = client.post(
            "/api/games",
            json={"name": "Join Test", "deck_id": default_deck.id},
        )
        invite_code = create_res.json()["invite_code"]

        res = client.post(
            f"/api/games/{invite_code}/join",
            json={"display_name": "Alice"},
        )
        assert res.status_code == 200
        data = res.json()
        assert data["display_name"] == "Alice"
        assert data["session_token"]

    def test_join_game_not_found(self, client: TestClient):
        res = client.post(
            "/api/games/nope123/join",
            json={"display_name": "Bob"},
        )
        assert res.status_code == 404

    def test_join_finished_game(
        self, client: TestClient, db: Session, default_deck: Deck
    ):
        create_res = client.post(
            "/api/games",
            json={"name": "Finished Game", "deck_id": default_deck.id},
        )
        invite_code = create_res.json()["invite_code"]
        game_id = create_res.json()["id"]

        game = db.query(Game).filter(Game.id == game_id).first()
        game.status = "FINISHED"
        db.commit()

        res = client.post(
            f"/api/games/{invite_code}/join",
            json={"display_name": "Charlie"},
        )
        assert res.status_code == 400

    def test_get_rounds(self, client: TestClient, default_deck: Deck):
        create_res = client.post(
            "/api/games",
            json={"name": "Rounds Test", "deck_id": default_deck.id},
        )
        invite_code = create_res.json()["invite_code"]

        res = client.get(f"/api/games/{invite_code}/rounds")
        assert res.status_code == 200
        data = res.json()
        assert len(data) == 1
        assert data[0]["title"] == "Round 1"

    def test_get_rounds_not_found(self, client: TestClient):
        res = client.get("/api/games/nope999/rounds")
        assert res.status_code == 404

    def test_join_with_session_token(self, client: TestClient, default_deck: Deck):
        create_res = client.post(
            "/api/games",
            json={"name": "Session Test", "deck_id": default_deck.id},
        )
        invite_code = create_res.json()["invite_code"]

        token = str(uuid.uuid4())
        res1 = client.post(
            f"/api/games/{invite_code}/join",
            json={"display_name": "Eve", "session_token": token},
        )
        player_id = res1.json()["id"]

        # Rejoin with same token should return same player
        res2 = client.post(
            f"/api/games/{invite_code}/join",
            json={"display_name": "Eve v2", "session_token": token},
        )
        assert res2.json()["id"] == player_id
        assert res2.json()["display_name"] == "Eve v2"
