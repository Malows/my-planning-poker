from pydantic import BaseModel


class WSMessage(BaseModel):
    type: str
    payload: dict = {}


# --- Inbound message types ---


class JoinMessage(BaseModel):
    session_token: str
    display_name: str
    is_spectator: bool = False


class VoteMessage(BaseModel):
    value: str


class NewRoundMessage(BaseModel):
    title: str = ""


# --- Outbound payloads ---


class PlayerInfo(BaseModel):
    id: str
    display_name: str
    is_spectator: bool
    is_online: bool
    has_voted: bool = False

    model_config = {"from_attributes": True}


class RoundInfo(BaseModel):
    id: str
    title: str
    status: str
    sequence_number: int
    result: str | None = None


class VoteInfo(BaseModel):
    player_id: str
    value: str


class GameStatePayload(BaseModel):
    game_id: str
    game_name: str
    game_status: str
    invite_code: str
    players: list[PlayerInfo]
    current_round: RoundInfo | None = None
    votes: list[VoteInfo] = []  # Only populated after reveal
    my_player_id: str
    my_vote: str | None = None
    deck: list[str] = []
    is_host: bool = False
    stats: dict | None = None


# Message type constants
INBOUND_TYPES = {
    "join",
    "vote",
    "reveal",
    "reset_round",
    "new_round",
    "end_game",
    "ping",
}
OUTBOUND_TYPES = {
    "game_state",
    "player_joined",
    "player_left",
    "vote_received",
    "votes_revealed",
    "round_started",
    "round_reset",
    "game_ended",
    "error",
    "pong",
}
