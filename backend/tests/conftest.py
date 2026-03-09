import os
import uuid

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import Session, sessionmaker
from sqlalchemy.pool import StaticPool

# Force in-memory DB before importing app modules
os.environ["DATABASE_URL"] = "sqlite:///:memory:"

from app.database import Base, get_db  # noqa: E402
from app.main import app  # noqa: E402
from app.models import Deck, Game, Player, Round  # noqa: E402

engine = create_engine(
    "sqlite:///:memory:",
    connect_args={"check_same_thread": False},
    poolclass=StaticPool,
)
TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)


@pytest.fixture(autouse=True)
def setup_db():
    """Create tables before each test, drop after."""
    Base.metadata.create_all(bind=engine)
    yield
    Base.metadata.drop_all(bind=engine)


@pytest.fixture()
def db():
    """Provide a transactional DB session for tests."""
    session = TestingSessionLocal()
    try:
        yield session
    finally:
        session.close()


@pytest.fixture()
def client(db: Session):
    """FastAPI test client with overridden DB dependency."""

    def _override_get_db():
        yield db

    app.dependency_overrides[get_db] = _override_get_db
    with TestClient(app) as c:
        yield c
    app.dependency_overrides.clear()


# ---- Helpers to create test data ----


@pytest.fixture()
def default_deck(db: Session) -> Deck:
    deck = Deck(
        id=str(uuid.uuid4()),
        name="Test Fibonacci",
        cards=["1", "2", "3", "5", "8", "13", "?"],
        is_default=True,
    )
    db.add(deck)
    db.commit()
    db.refresh(deck)
    return deck


@pytest.fixture()
def sample_game(db: Session, default_deck: Deck) -> Game:
    from app.services.game_service import create_game

    game = create_game(db, name="Test Game", deck_id=default_deck.id)
    return game


@pytest.fixture()
def sample_player(db: Session, sample_game: Game) -> Player:
    from app.services.game_service import join_game

    player = join_game(
        db, sample_game, display_name="Alice", session_token="token-alice"
    )
    return player


@pytest.fixture()
def second_player(db: Session, sample_game: Game) -> Player:
    from app.services.game_service import join_game

    player = join_game(db, sample_game, display_name="Bob", session_token="token-bob")
    return player


@pytest.fixture()
def current_round(db: Session, sample_game: Game) -> Round:
    from app.services.game_service import get_current_round

    r = get_current_round(db, sample_game.id)
    assert r is not None
    return r
