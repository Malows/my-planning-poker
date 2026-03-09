import random
import string
import uuid

from sqlalchemy.orm import Session

from app.domain.cards import add_utility_cards
from app.models.deck import Deck
from app.models.game import Game
from app.models.player import Player
from app.models.round import Round


def generate_invite_code(length: int = 6) -> str:
    chars = string.ascii_lowercase + string.digits
    return "".join(random.choices(chars, k=length))


def create_game(
    db: Session, name: str, deck_id: str | None = None, custom_deck: dict | None = None
) -> Game:
    # Generate a unique invite code
    for _ in range(10):
        invite_code = generate_invite_code()
        existing = db.query(Game).filter(Game.invite_code == invite_code).first()
        if not existing:
            break
    else:
        invite_code = generate_invite_code(10)

    # Handle custom deck creation
    if custom_deck and not deck_id:
        deck = Deck(
            id=str(uuid.uuid4()),
            name=custom_deck["name"],
            cards=add_utility_cards(custom_deck["cards"]),
            is_default=False,
        )
        db.add(deck)
        db.flush()
        deck_id = deck.id

    game = Game(
        id=str(uuid.uuid4()),
        name=name,
        invite_code=invite_code,
        status="WAITING",
        deck_id=deck_id,
    )
    db.add(game)

    # If a custom deck was created, link it to the game
    if custom_deck:
        deck.created_by_game_id = game.id

    # Create the first round
    first_round = Round(
        id=str(uuid.uuid4()),
        game_id=game.id,
        title="Round 1",
        status="VOTING",
        sequence_number=1,
    )
    db.add(first_round)

    db.commit()
    db.refresh(game)
    return game


def get_game_by_invite_code(db: Session, invite_code: str) -> Game | None:
    return db.query(Game).filter(Game.invite_code == invite_code).first()


def join_game(
    db: Session,
    game: Game,
    display_name: str,
    session_token: str | None = None,
    is_spectator: bool = False,
) -> Player:
    # If session_token provided, check if player already exists
    if session_token:
        existing = (
            db.query(Player)
            .filter(Player.session_token == session_token, Player.game_id == game.id)
            .first()
        )
        if existing:
            existing.display_name = display_name
            existing.is_online = True
            existing.is_spectator = is_spectator
            db.commit()
            db.refresh(existing)
            return existing

    player = Player(
        id=str(uuid.uuid4()),
        display_name=display_name,
        game_id=game.id,
        is_spectator=is_spectator,
        session_token=session_token or str(uuid.uuid4()),
    )
    db.add(player)

    # Activate game if it's waiting
    if game.status == "WAITING":
        game.status = "ACTIVE"

    db.commit()
    db.refresh(player)
    return player


def get_current_round(db: Session, game_id: str) -> Round | None:
    return (
        db.query(Round)
        .filter(Round.game_id == game_id)
        .order_by(Round.sequence_number.desc())
        .first()
    )


def create_new_round(db: Session, game_id: str, title: str = "") -> Round:
    last_round = get_current_round(db, game_id)
    seq = (last_round.sequence_number + 1) if last_round else 1

    if not title:
        title = f"Round {seq}"

    new_round = Round(
        id=str(uuid.uuid4()),
        game_id=game_id,
        title=title,
        status="VOTING",
        sequence_number=seq,
    )
    db.add(new_round)
    db.commit()
    db.refresh(new_round)
    return new_round


def end_game(db: Session, game: Game) -> Game:
    game.status = "FINISHED"
    db.commit()
    db.refresh(game)
    return game


def get_player_by_session(
    db: Session, session_token: str, game_id: str
) -> Player | None:
    return (
        db.query(Player)
        .filter(Player.session_token == session_token, Player.game_id == game_id)
        .first()
    )


def set_player_online(db: Session, player: Player, online: bool) -> None:
    player.is_online = online
    db.commit()
