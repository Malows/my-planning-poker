from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.round import Round
from app.schemas.schemas import (
    GameCreate,
    GameResponse,
    PlayerJoin,
    PlayerResponse,
    RoundResponse,
)
from app.services import game_service

router = APIRouter(prefix="/api/games", tags=["games"])


@router.post("", response_model=GameResponse, status_code=201)
def create_game(payload: GameCreate, db: Session = Depends(get_db)):
    custom_deck = None
    if payload.custom_deck:
        custom_deck = {
            "name": payload.custom_deck.name,
            "cards": payload.custom_deck.cards,
        }

    game = game_service.create_game(
        db=db,
        name=payload.name,
        deck_id=payload.deck_id,
        custom_deck=custom_deck,
    )
    return _build_game_response(db, game)


@router.get("/{invite_code}", response_model=GameResponse)
def get_game(invite_code: str, db: Session = Depends(get_db)):
    game = game_service.get_game_by_invite_code(db, invite_code)
    if not game:
        raise HTTPException(status_code=404, detail="Game not found")
    return _build_game_response(db, game)


@router.post("/{invite_code}/join", response_model=PlayerResponse)
def join_game(invite_code: str, payload: PlayerJoin, db: Session = Depends(get_db)):
    game = game_service.get_game_by_invite_code(db, invite_code)
    if not game:
        raise HTTPException(status_code=404, detail="Game not found")
    if game.status == "FINISHED":
        raise HTTPException(status_code=400, detail="Game has ended")

    player = game_service.join_game(
        db=db,
        game=game,
        display_name=payload.display_name,
        session_token=payload.session_token,
        is_spectator=payload.is_spectator,
    )
    return player


@router.get("/{invite_code}/rounds", response_model=list[RoundResponse])
def get_rounds(invite_code: str, db: Session = Depends(get_db)):
    game = game_service.get_game_by_invite_code(db, invite_code)
    if not game:
        raise HTTPException(status_code=404, detail="Game not found")

    rounds = (
        db.query(Round)
        .filter(Round.game_id == game.id)
        .order_by(Round.sequence_number)
        .all()
    )
    return rounds


def _build_game_response(db: Session, game) -> dict:
    current_round = game_service.get_current_round(db, game.id)
    return {
        "id": game.id,
        "name": game.name,
        "invite_code": game.invite_code,
        "status": game.status,
        "deck_id": game.deck_id,
        "created_at": game.created_at,
        "players": game.players,
        "current_round": current_round,
        "deck": game.deck,
    }
