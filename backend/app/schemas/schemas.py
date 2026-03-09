from datetime import datetime

from pydantic import BaseModel, Field


class GameCreate(BaseModel):
    name: str = Field(..., min_length=1, max_length=255)
    deck_id: str | None = None
    custom_deck: "DeckCreate | None" = None


class GameResponse(BaseModel):
    id: str
    name: str
    invite_code: str
    status: str
    deck_id: str | None
    created_at: datetime
    players: list["PlayerResponse"] = []
    current_round: "RoundResponse | None" = None
    deck: "DeckResponse | None" = None

    model_config = {"from_attributes": True}


class PlayerJoin(BaseModel):
    display_name: str = Field(..., min_length=1, max_length=100)
    session_token: str | None = None
    is_spectator: bool = False


class PlayerResponse(BaseModel):
    id: str
    display_name: str
    is_spectator: bool
    is_online: bool
    session_token: str

    model_config = {"from_attributes": True}


class RoundCreate(BaseModel):
    title: str = Field("", max_length=255)


class RoundResponse(BaseModel):
    id: str
    title: str
    status: str
    sequence_number: int
    result: str | None
    votes: list["VoteResponse"] = []

    model_config = {"from_attributes": True}


class VoteResponse(BaseModel):
    id: str
    player_id: str
    value: str
    submitted_at: datetime

    model_config = {"from_attributes": True}


class DeckCreate(BaseModel):
    name: str = Field(..., min_length=1, max_length=100)
    cards: list[str] = Field(..., min_length=1)
    game_id: str | None = None


class DeckResponse(BaseModel):
    id: str
    name: str
    cards: list[str]
    is_default: bool
    created_by_game_id: str | None

    model_config = {"from_attributes": True}


class HealthResponse(BaseModel):
    status: str = "ok"


# Rebuild models to resolve forward references
GameCreate.model_rebuild()
GameResponse.model_rebuild()
