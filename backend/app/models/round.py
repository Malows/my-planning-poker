import uuid

from sqlalchemy import ForeignKey, Integer, String
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base


class Round(Base):
    __tablename__ = "rounds"

    id: Mapped[str] = mapped_column(
        String(36), primary_key=True, default=lambda: str(uuid.uuid4())
    )
    game_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("games.id"), nullable=False
    )
    title: Mapped[str] = mapped_column(String(255), nullable=False, default="")
    status: Mapped[str] = mapped_column(
        String(20), nullable=False, default="VOTING"
    )  # PENDING, VOTING, REVEALED
    sequence_number: Mapped[int] = mapped_column(Integer, nullable=False, default=1)
    result: Mapped[str | None] = mapped_column(String(50), nullable=True)

    # Relationships
    game: Mapped["Game"] = relationship("Game", back_populates="rounds")  # noqa: F821
    votes: Mapped[list["Vote"]] = relationship(  # noqa: F821
        "Vote", back_populates="round", cascade="all, delete-orphan"
    )
