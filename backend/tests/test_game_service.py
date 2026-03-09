"""Tests for app.services.game_service"""

import uuid

from sqlalchemy.orm import Session

from app.models import Deck, Game, Player, Round
from app.services import game_service


class TestGenerateInviteCode:
    def test_default_length(self):
        code = game_service.generate_invite_code()
        assert len(code) == 6
        assert code.isalnum()

    def test_custom_length(self):
        code = game_service.generate_invite_code(10)
        assert len(code) == 10


class TestCreateGame:
    def test_creates_game_with_deck(self, db: Session, default_deck: Deck):
        game = game_service.create_game(db, name="Sprint 1", deck_id=default_deck.id)

        assert game.id is not None
        assert game.name == "Sprint 1"
        assert game.status == "WAITING"
        assert game.deck_id == default_deck.id
        assert len(game.invite_code) >= 6

    def test_creates_game_without_deck(self, db: Session):
        game = game_service.create_game(db, name="No-deck game")

        assert game.id is not None
        assert game.deck_id is None

    def test_creates_first_round(self, db: Session):
        game = game_service.create_game(db, name="Round test")
        rounds = db.query(Round).filter(Round.game_id == game.id).all()

        assert len(rounds) == 1
        assert rounds[0].title == "Round 1"
        assert rounds[0].status == "VOTING"
        assert rounds[0].sequence_number == 1

    def test_creates_game_with_custom_deck(self, db: Session):
        custom = {"name": "My Deck", "cards": ["S", "M", "L"]}
        game = game_service.create_game(db, name="Custom", custom_deck=custom)

        assert game.deck_id is not None
        deck = db.query(Deck).filter(Deck.id == game.deck_id).first()
        assert deck is not None
        assert deck.name == "My Deck"
        assert deck.cards == ["S", "M", "L", '?', '∞', '☕']
        assert deck.is_default is False
        assert deck.created_by_game_id == game.id


class TestGetGameByInviteCode:
    def test_found(self, db: Session, sample_game: Game):
        found = game_service.get_game_by_invite_code(db, sample_game.invite_code)
        assert found is not None
        assert found.id == sample_game.id

    def test_not_found(self, db: Session):
        found = game_service.get_game_by_invite_code(db, "nonexistent")
        assert found is None


class TestJoinGame:
    def test_new_player_joins(self, db: Session, sample_game: Game):
        player = game_service.join_game(db, sample_game, display_name="Charlie")

        assert player.display_name == "Charlie"
        assert player.game_id == sample_game.id
        assert player.is_spectator is False
        assert player.is_online is True
        assert player.session_token is not None

    def test_join_activates_waiting_game(self, db: Session, sample_game: Game):
        assert sample_game.status == "WAITING"
        game_service.join_game(db, sample_game, display_name="First")
        db.refresh(sample_game)
        assert sample_game.status == "ACTIVE"

    def test_rejoin_with_session_token(self, db: Session, sample_game: Game):
        p1 = game_service.join_game(
            db, sample_game, display_name="Dan", session_token="tok-1"
        )

        # Simulate disconnection
        p1.is_online = False
        db.commit()

        p2 = game_service.join_game(
            db, sample_game, display_name="Dan Updated", session_token="tok-1"
        )
        assert p2.id == p1.id
        assert p2.display_name == "Dan Updated"
        assert p2.is_online is True

    def test_join_as_spectator(self, db: Session, sample_game: Game):
        player = game_service.join_game(
            db, sample_game, display_name="Spec", is_spectator=True
        )
        assert player.is_spectator is True

    def test_join_does_not_reactivate_active_game(self, db: Session, sample_game: Game):
        game_service.join_game(db, sample_game, display_name="First")
        db.refresh(sample_game)
        assert sample_game.status == "ACTIVE"

        game_service.join_game(db, sample_game, display_name="Second")
        db.refresh(sample_game)
        assert sample_game.status == "ACTIVE"


class TestGetCurrentRound:
    def test_returns_latest_round(self, db: Session, sample_game: Game):
        r = game_service.get_current_round(db, sample_game.id)
        assert r is not None
        assert r.sequence_number == 1

    def test_returns_none_for_unknown_game(self, db: Session):
        r = game_service.get_current_round(db, "unknown-id")
        assert r is None


class TestCreateNewRound:
    def test_creates_sequential_round(self, db: Session, sample_game: Game):
        r2 = game_service.create_new_round(db, sample_game.id, title="Story X")

        assert r2.sequence_number == 2
        assert r2.title == "Story X"
        assert r2.status == "VOTING"

    def test_auto_title(self, db: Session, sample_game: Game):
        r2 = game_service.create_new_round(db, sample_game.id)
        assert r2.title == "Round 2"

    def test_first_round_when_none_exist(self, db: Session):
        game = Game(
            id=str(uuid.uuid4()),
            name="Empty",
            invite_code="empty1",
            status="ACTIVE",
        )
        db.add(game)
        db.commit()

        r = game_service.create_new_round(db, game.id)
        assert r.sequence_number == 1


class TestEndGame:
    def test_sets_status_finished(self, db: Session, sample_game: Game):
        game_service.end_game(db, sample_game)
        db.refresh(sample_game)
        assert sample_game.status == "FINISHED"


class TestGetPlayerBySession:
    def test_found(self, db: Session, sample_player: Player, sample_game: Game):
        found = game_service.get_player_by_session(db, "token-alice", sample_game.id)
        assert found is not None
        assert found.id == sample_player.id

    def test_not_found(self, db: Session, sample_game: Game):
        found = game_service.get_player_by_session(db, "no-token", sample_game.id)
        assert found is None


class TestSetPlayerOnline:
    def test_sets_offline(self, db: Session, sample_player: Player):
        game_service.set_player_online(db, sample_player, False)
        db.refresh(sample_player)
        assert sample_player.is_online is False

    def test_sets_online(self, db: Session, sample_player: Player):
        sample_player.is_online = False
        db.commit()
        game_service.set_player_online(db, sample_player, True)
        db.refresh(sample_player)
        assert sample_player.is_online is True
