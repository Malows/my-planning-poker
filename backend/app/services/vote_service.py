import uuid
from collections import Counter

from sqlalchemy.orm import Session

from app.models.round import Round
from app.models.vote import Vote


def submit_vote(db: Session, round_: Round, player_id: str, value: str) -> Vote:
    if round_.status == "REVEALED":
        raise ValueError("Cannot vote on a revealed round")

    # Upsert: update existing vote or create new
    existing = (
        db.query(Vote)
        .filter(Vote.round_id == round_.id, Vote.player_id == player_id)
        .first()
    )

    if existing:
        existing.value = value
        db.commit()
        db.refresh(existing)
        return existing

    vote = Vote(
        id=str(uuid.uuid4()),
        round_id=round_.id,
        player_id=player_id,
        value=value,
    )
    db.add(vote)
    db.commit()
    db.refresh(vote)
    return vote


def reveal_votes(db: Session, round_: Round) -> Round:
    round_.status = "REVEALED"

    # Calculate stats and store result
    stats = calculate_stats(db, round_.id)
    if stats.get("average") is not None:
        round_.result = str(stats["average"])

    db.commit()
    db.refresh(round_)
    return round_


def reset_round(db: Session, round_: Round) -> Round:
    # Delete all votes for this round
    db.query(Vote).filter(Vote.round_id == round_.id).delete()
    round_.status = "VOTING"
    round_.result = None
    db.commit()
    db.refresh(round_)
    return round_


def calculate_stats(db: Session, round_id: str) -> dict:
    votes = db.query(Vote).filter(Vote.round_id == round_id).all()

    if not votes:
        return {"average": None, "mode": None, "distribution": {}}

    values = [v.value for v in votes]

    # Try to compute numeric stats
    numeric_values = []
    for v in values:
        try:
            numeric_values.append(float(v))
        except (ValueError, TypeError):
            pass

    average = (
        round(sum(numeric_values) / len(numeric_values), 1) if numeric_values else None
    )

    # Mode — most common value
    counter = Counter(values)
    mode = counter.most_common(1)[0][0] if counter else None

    # Distribution
    distribution = dict(counter)

    return {
        "average": average,
        "mode": mode,
        "distribution": distribution,
        "total_votes": len(votes),
    }


def get_votes_for_round(db: Session, round_id: str) -> list[Vote]:
    return db.query(Vote).filter(Vote.round_id == round_id).all()
