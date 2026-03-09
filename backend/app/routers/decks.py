from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.database import get_db
from app.domain.cards import add_utility_cards
from app.models.deck import Deck
from app.schemas.schemas import DeckCreate, DeckResponse

router = APIRouter(prefix="/api/decks", tags=["decks"])


@router.get("", response_model=list[DeckResponse])
def list_decks(game_id: str | None = None, db: Session = Depends(get_db)):
    query = db.query(Deck).filter(Deck.is_default == True)  # noqa: E712

    if game_id:
        custom = db.query(Deck).filter(Deck.created_by_game_id == game_id)
        query = query.union(custom)

    return query.all()


@router.post("", response_model=DeckResponse, status_code=201)
def create_deck(payload: DeckCreate, db: Session = Depends(get_db)):
    deck = Deck(
        name=payload.name,
        cards=add_utility_cards(payload.cards),
        is_default=False,
        created_by_game_id=payload.game_id,
    )
    db.add(deck)
    db.commit()
    db.refresh(deck)
    return deck
