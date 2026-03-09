import uuid
from datetime import datetime, timezone

from sqlalchemy import DateTime, ForeignKey, String
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base


class Game(Base):
    __tablename__ = "games"

    id: Mapped[str] = mapped_column(
        String(36), primary_key=True, default=lambda: str(uuid.uuid4())
    )
    name: Mapped[str] = mapped_column(String(255), nullable=False)
    invite_code: Mapped[str] = mapped_column(
        String(20), unique=True, nullable=False, index=True
    )
    status: Mapped[str] = mapped_column(
        String(20), nullable=False, default="WAITING"
    )  # WAITING, ACTIVE, FINISHED
    deck_id: Mapped[str | None] = mapped_column(
        String(36), ForeignKey("decks.id"), nullable=True
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime, default=lambda: datetime.now(timezone.utc)
    )

    # Relationships
    players: Mapped[list["Player"]] = relationship(  # noqa: F821
        "Player", back_populates="game", cascade="all, delete-orphan"
    )
    rounds: Mapped[list["Round"]] = relationship(  # noqa: F821
        "Round", back_populates="game", cascade="all, delete-orphan"
    )
    deck: Mapped["Deck | None"] = relationship("Deck", foreign_keys=[deck_id])  # noqa: F821
