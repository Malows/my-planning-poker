"""Tests for app.services.vote_service"""

import pytest
from sqlalchemy.orm import Session

from app.models import Player, Round, Vote
from app.services import vote_service


class TestSubmitVote:
    def test_new_vote(self, db: Session, sample_player: Player, current_round: Round):
        vote = vote_service.submit_vote(db, current_round, sample_player.id, "5")

        assert vote.value == "5"
        assert vote.player_id == sample_player.id
        assert vote.round_id == current_round.id

    def test_update_existing_vote(
        self, db: Session, sample_player: Player, current_round: Round
    ):
        v1 = vote_service.submit_vote(db, current_round, sample_player.id, "3")
        v2 = vote_service.submit_vote(db, current_round, sample_player.id, "8")

        assert v1.id == v2.id
        assert v2.value == "8"

    def test_cannot_vote_on_revealed_round(
        self, db: Session, sample_player: Player, current_round: Round
    ):
        current_round.status = "REVEALED"
        db.commit()

        with pytest.raises(ValueError, match="Cannot vote on a revealed round"):
            vote_service.submit_vote(db, current_round, sample_player.id, "5")


class TestRevealVotes:
    def test_sets_status_revealed(
        self, db: Session, sample_player: Player, current_round: Round
    ):
        vote_service.submit_vote(db, current_round, sample_player.id, "5")
        revealed = vote_service.reveal_votes(db, current_round)

        assert revealed.status == "REVEALED"
        assert revealed.result == "5.0"

    def test_reveal_with_no_votes(self, db: Session, current_round: Round):
        revealed = vote_service.reveal_votes(db, current_round)
        assert revealed.status == "REVEALED"
        assert revealed.result is None

    def test_reveal_with_non_numeric_votes(
        self,
        db: Session,
        sample_player: Player,
        second_player: Player,
        current_round: Round,
    ):
        vote_service.submit_vote(db, current_round, sample_player.id, "?")
        vote_service.submit_vote(db, current_round, second_player.id, "☕")

        revealed = vote_service.reveal_votes(db, current_round)
        assert revealed.result is None  # No numeric values


class TestResetRound:
    def test_deletes_votes_and_resets_status(
        self, db: Session, sample_player: Player, current_round: Round
    ):
        vote_service.submit_vote(db, current_round, sample_player.id, "5")
        vote_service.reveal_votes(db, current_round)

        reset = vote_service.reset_round(db, current_round)

        assert reset.status == "VOTING"
        assert reset.result is None

        votes = db.query(Vote).filter(Vote.round_id == current_round.id).all()
        assert len(votes) == 0


class TestCalculateStats:
    def test_empty_round(self, db: Session, current_round: Round):
        stats = vote_service.calculate_stats(db, current_round.id)
        assert stats["average"] is None
        assert stats["mode"] is None
        assert stats["distribution"] == {}

    def test_numeric_votes(
        self,
        db: Session,
        sample_player: Player,
        second_player: Player,
        current_round: Round,
    ):
        vote_service.submit_vote(db, current_round, sample_player.id, "3")
        vote_service.submit_vote(db, current_round, second_player.id, "5")

        stats = vote_service.calculate_stats(db, current_round.id)
        assert stats["average"] == 4.0
        assert stats["total_votes"] == 2
        assert stats["distribution"] == {"3": 1, "5": 1}

    def test_mixed_votes(
        self,
        db: Session,
        sample_player: Player,
        second_player: Player,
        current_round: Round,
    ):
        vote_service.submit_vote(db, current_round, sample_player.id, "5")
        vote_service.submit_vote(db, current_round, second_player.id, "?")

        stats = vote_service.calculate_stats(db, current_round.id)
        # Only numeric values in average
        assert stats["average"] == 5.0
        assert stats["total_votes"] == 2

    def test_mode_calculation(
        self,
        db: Session,
        sample_player: Player,
        second_player: Player,
        current_round: Round,
    ):
        vote_service.submit_vote(db, current_round, sample_player.id, "5")
        vote_service.submit_vote(db, current_round, second_player.id, "5")

        stats = vote_service.calculate_stats(db, current_round.id)
        assert stats["mode"] == "5"

    def test_nonexistent_round(self, db: Session):
        stats = vote_service.calculate_stats(db, "no-round")
        assert stats["average"] is None


class TestGetVotesForRound:
    def test_returns_votes(
        self,
        db: Session,
        sample_player: Player,
        second_player: Player,
        current_round: Round,
    ):
        vote_service.submit_vote(db, current_round, sample_player.id, "3")
        vote_service.submit_vote(db, current_round, second_player.id, "8")

        votes = vote_service.get_votes_for_round(db, current_round.id)
        assert len(votes) == 2

    def test_empty_round(self, db: Session, current_round: Round):
        votes = vote_service.get_votes_for_round(db, current_round.id)
        assert len(votes) == 0
