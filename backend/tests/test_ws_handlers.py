"""Tests for WebSocket handlers (app.ws.handlers)."""

import uuid
from unittest.mock import AsyncMock, patch

import pytest
from sqlalchemy.orm import Session

from app.models import Deck, Game, Player, Round, Vote
from app.services import vote_service
from app.ws.handlers import handle_message


@pytest.fixture(autouse=True)
def mock_manager():
    """Override the manager singleton for all handler tests."""
    with patch("app.ws.handlers.manager") as m:
        m.send_to_player = AsyncMock()
        m.broadcast_to_game = AsyncMock()
        m.get_online_player_ids = lambda game_id: set()
        yield m


class TestHandleMessageDispatch:
    @pytest.mark.asyncio
    async def test_unknown_type_sends_error(self, db: Session, mock_manager):
        await handle_message("g1", "p1", "unknown_type", {}, db)

        mock_manager.send_to_player.assert_awaited_once()
        call_args = mock_manager.send_to_player.call_args
        assert call_args[0][2]["type"] == "error"
        assert "Unknown message type" in call_args[0][2]["payload"]["message"]

    @pytest.mark.asyncio
    async def test_ping_returns_pong(self, db: Session, mock_manager):
        await handle_message("g1", "p1", "ping", {}, db)

        mock_manager.send_to_player.assert_awaited_once()
        call_args = mock_manager.send_to_player.call_args
        assert call_args[0][2]["type"] == "pong"


class TestHandleJoin:
    @pytest.mark.asyncio
    async def test_join_sends_game_state(
        self, db: Session, sample_game: Game, sample_player: Player, mock_manager
    ):
        await handle_message(sample_game.id, sample_player.id, "join", {}, db)

        # Should send game_state to the player
        mock_manager.send_to_player.assert_awaited()
        state_call = mock_manager.send_to_player.call_args_list[0]
        assert state_call[0][2]["type"] == "game_state"
        payload = state_call[0][2]["payload"]
        assert payload["game_id"] == sample_game.id
        assert payload["my_player_id"] == sample_player.id

    @pytest.mark.asyncio
    async def test_join_broadcasts_player_joined(
        self, db: Session, sample_game: Game, sample_player: Player, mock_manager
    ):
        await handle_message(sample_game.id, sample_player.id, "join", {}, db)

        # Should broadcast player_joined
        mock_manager.broadcast_to_game.assert_awaited()
        bc_call = mock_manager.broadcast_to_game.call_args
        assert bc_call[0][1]["type"] == "player_joined"


class TestHandleVote:
    @pytest.mark.asyncio
    async def test_vote_success(
        self,
        db: Session,
        sample_game: Game,
        sample_player: Player,
        current_round: Round,
        mock_manager,
    ):
        await handle_message(
            sample_game.id, sample_player.id, "vote", {"value": "5"}, db
        )

        mock_manager.broadcast_to_game.assert_awaited_once()
        msg = mock_manager.broadcast_to_game.call_args[0][1]
        assert msg["type"] == "vote_received"
        assert msg["payload"]["player_id"] == sample_player.id

        # Verify vote was persisted
        vote = (
            db.query(Vote)
            .filter(
                Vote.round_id == current_round.id,
                Vote.player_id == sample_player.id,
            )
            .first()
        )
        assert vote is not None
        assert vote.value == "5"

    @pytest.mark.asyncio
    async def test_vote_missing_value_sends_error(
        self, db: Session, sample_game: Game, sample_player: Player, mock_manager
    ):
        await handle_message(sample_game.id, sample_player.id, "vote", {}, db)

        mock_manager.send_to_player.assert_awaited()
        msg = mock_manager.send_to_player.call_args[0][2]
        assert msg["type"] == "error"

    @pytest.mark.asyncio
    async def test_vote_no_round_sends_error(self, db: Session, mock_manager):
        # No game/round in DB
        game = Game(
            id=str(uuid.uuid4()),
            name="Empty",
            invite_code="empty2",
            status="ACTIVE",
        )
        db.add(game)
        db.commit()

        player = Player(
            id=str(uuid.uuid4()),
            display_name="X",
            game_id=game.id,
            session_token=str(uuid.uuid4()),
        )
        db.add(player)
        db.commit()

        await handle_message(game.id, player.id, "vote", {"value": "5"}, db)
        msg = mock_manager.send_to_player.call_args[0][2]
        assert msg["type"] == "error"


class TestHandleReveal:
    @pytest.mark.asyncio
    async def test_reveal_broadcasts_votes(
        self,
        db: Session,
        sample_game: Game,
        sample_player: Player,
        current_round: Round,
        mock_manager,
    ):
        vote_service.submit_vote(db, current_round, sample_player.id, "8")

        await handle_message(sample_game.id, sample_player.id, "reveal", {}, db)

        mock_manager.broadcast_to_game.assert_awaited_once()
        msg = mock_manager.broadcast_to_game.call_args[0][1]
        assert msg["type"] == "votes_revealed"
        assert msg["payload"]["result"] == "8.0"
        assert len(msg["payload"]["votes"]) == 1

    @pytest.mark.asyncio
    async def test_reveal_no_round_sends_error(self, db: Session, mock_manager):
        await handle_message("nonexistent", "p1", "reveal", {}, db)
        msg = mock_manager.send_to_player.call_args[0][2]
        assert msg["type"] == "error"


class TestHandleResetRound:
    @pytest.mark.asyncio
    async def test_reset_broadcasts(
        self,
        db: Session,
        sample_game: Game,
        sample_player: Player,
        current_round: Round,
        mock_manager,
    ):
        vote_service.submit_vote(db, current_round, sample_player.id, "5")
        vote_service.reveal_votes(db, current_round)

        await handle_message(sample_game.id, sample_player.id, "reset_round", {}, db)

        mock_manager.broadcast_to_game.assert_awaited_once()
        msg = mock_manager.broadcast_to_game.call_args[0][1]
        assert msg["type"] == "round_reset"

    @pytest.mark.asyncio
    async def test_reset_no_round_sends_error(self, db: Session, mock_manager):
        await handle_message("nonexistent", "p1", "reset_round", {}, db)
        msg = mock_manager.send_to_player.call_args[0][2]
        assert msg["type"] == "error"


class TestHandleNewRound:
    @pytest.mark.asyncio
    async def test_new_round_broadcasts(
        self, db: Session, sample_game: Game, sample_player: Player, mock_manager
    ):
        await handle_message(
            sample_game.id, sample_player.id, "new_round", {"title": "Story ABC"}, db
        )

        mock_manager.broadcast_to_game.assert_awaited_once()
        msg = mock_manager.broadcast_to_game.call_args[0][1]
        assert msg["type"] == "round_started"
        assert msg["payload"]["title"] == "Story ABC"
        assert msg["payload"]["sequence_number"] == 2


class TestHandleEndGame:
    @pytest.mark.asyncio
    async def test_end_game_broadcasts(
        self, db: Session, sample_game: Game, sample_player: Player, mock_manager
    ):
        await handle_message(sample_game.id, sample_player.id, "end_game", {}, db)

        mock_manager.broadcast_to_game.assert_awaited_once()
        msg = mock_manager.broadcast_to_game.call_args[0][1]
        assert msg["type"] == "game_ended"

        db.refresh(sample_game)
        assert sample_game.status == "FINISHED"

    @pytest.mark.asyncio
    async def test_end_game_not_found(self, db: Session, mock_manager):
        await handle_message("nope", "p1", "end_game", {}, db)
        msg = mock_manager.send_to_player.call_args[0][2]
        assert msg["type"] == "error"


class TestSendGameState:
    @pytest.mark.asyncio
    async def test_game_state_includes_deck(
        self,
        db: Session,
        sample_game: Game,
        sample_player: Player,
        default_deck: Deck,
        mock_manager,
    ):
        await handle_message(sample_game.id, sample_player.id, "join", {}, db)

        state_call = mock_manager.send_to_player.call_args_list[0]
        payload = state_call[0][2]["payload"]
        assert payload["deck"] == default_deck.cards

    @pytest.mark.asyncio
    async def test_game_state_nonexistent_game(self, db: Session, mock_manager):
        """_send_game_state should silently return when game doesn't exist."""
        # Call join with a non-existent game — should not crash
        await handle_message("nonexistent-game", "p1", "join", {}, db)
        # The join handler calls _send_game_state which returns early;
        # then tries to query player — no crash expected

    @pytest.mark.asyncio
    async def test_game_state_with_revealed_round(
        self,
        db: Session,
        sample_game: Game,
        sample_player: Player,
        second_player: Player,
        current_round: Round,
        mock_manager,
    ):
        vote_service.submit_vote(db, current_round, sample_player.id, "3")
        vote_service.submit_vote(db, current_round, second_player.id, "5")
        vote_service.reveal_votes(db, current_round)

        await handle_message(sample_game.id, sample_player.id, "join", {}, db)

        state_call = mock_manager.send_to_player.call_args_list[0]
        payload = state_call[0][2]["payload"]
        assert payload["current_round"]["status"] == "REVEALED"
        assert len(payload["votes"]) == 2
        assert payload["stats"] is not None
        assert payload["my_vote"] == "3"

    @pytest.mark.asyncio
    async def test_handler_exception_sends_internal_error(
        self,
        db: Session,
        sample_game: Game,
        sample_player: Player,
        current_round: Round,
        mock_manager,
    ):
        """An unexpected exception in a handler sends 'Internal server error'."""
        with patch(
            "app.ws.handlers.vote_service.submit_vote", side_effect=RuntimeError("boom")
        ):
            await handle_message(
                sample_game.id, sample_player.id, "vote", {"value": "5"}, db
            )

        msg = mock_manager.send_to_player.call_args[0][2]
        assert msg["type"] == "error"
        assert "Internal server error" in msg["payload"]["message"]
