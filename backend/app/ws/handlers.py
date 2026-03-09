import logging

from sqlalchemy.orm import Session

from app.models.vote import Vote
from app.services import game_service, vote_service
from app.ws.manager import manager
from app.ws.messages import (
    GameStatePayload,
    PlayerInfo,
    RoundInfo,
    VoteInfo,
)

logger = logging.getLogger(__name__)


async def handle_message(
    game_id: str, player_id: str, msg_type: str, payload: dict, db: Session
):
    handlers = {
        "join": _handle_join,
        "vote": _handle_vote,
        "reveal": _handle_reveal,
        "reset_round": _handle_reset_round,
        "new_round": _handle_new_round,
        "end_game": _handle_end_game,
        "ping": _handle_ping,
    }

    handler = handlers.get(msg_type)
    if not handler:
        await manager.send_to_player(
            game_id,
            player_id,
            {
                "type": "error",
                "payload": {"message": f"Unknown message type: {msg_type}"},
            },
        )
        return

    try:
        await handler(game_id, player_id, payload, db)
    except ValueError as e:
        await manager.send_to_player(
            game_id,
            player_id,
            {
                "type": "error",
                "payload": {"message": str(e)},
            },
        )
    except Exception:
        logger.exception(
            f"Error handling {msg_type} for player {player_id} in game {game_id}"
        )
        await manager.send_to_player(
            game_id,
            player_id,
            {
                "type": "error",
                "payload": {"message": "Internal server error"},
            },
        )


async def _handle_join(game_id: str, player_id: str, payload: dict, db: Session):
    # Send full game state to the joining player
    await _send_game_state(game_id, player_id, db)

    # Broadcast player_joined to others
    player = (
        db.query(game_service.Player)
        .filter(game_service.Player.id == player_id)
        .first()
    )
    if player:
        await manager.broadcast_to_game(
            game_id,
            {
                "type": "player_joined",
                "payload": {
                    "id": player.id,
                    "display_name": player.display_name,
                    "is_spectator": player.is_spectator,
                    "is_online": True,
                },
            },
            exclude_player=player_id,
        )


async def _handle_vote(game_id: str, player_id: str, payload: dict, db: Session):
    value = payload.get("value")
    if not value:
        raise ValueError("Vote value is required")

    current_round = game_service.get_current_round(db, game_id)
    if not current_round:
        raise ValueError("No active round")

    if current_round.status == "REVEALED":
        raise ValueError("Round already revealed")

    vote_service.submit_vote(db, current_round, player_id, value)

    # Broadcast vote_received WITHOUT the value
    await manager.broadcast_to_game(
        game_id,
        {
            "type": "vote_received",
            "payload": {"player_id": player_id},
        },
    )


async def _handle_reveal(game_id: str, player_id: str, payload: dict, db: Session):
    current_round = game_service.get_current_round(db, game_id)
    if not current_round:
        raise ValueError("No active round")

    revealed = vote_service.reveal_votes(db, current_round)
    votes = vote_service.get_votes_for_round(db, revealed.id)
    stats = vote_service.calculate_stats(db, revealed.id)

    await manager.broadcast_to_game(
        game_id,
        {
            "type": "votes_revealed",
            "payload": {
                "round_id": revealed.id,
                "votes": [{"player_id": v.player_id, "value": v.value} for v in votes],
                "stats": stats,
                "result": revealed.result,
            },
        },
    )


async def _handle_reset_round(game_id: str, player_id: str, payload: dict, db: Session):
    current_round = game_service.get_current_round(db, game_id)
    if not current_round:
        raise ValueError("No active round")

    vote_service.reset_round(db, current_round)

    await manager.broadcast_to_game(
        game_id,
        {
            "type": "round_reset",
            "payload": {
                "round_id": current_round.id,
                "title": current_round.title,
                "sequence_number": current_round.sequence_number,
            },
        },
    )


async def _handle_new_round(game_id: str, player_id: str, payload: dict, db: Session):
    title = payload.get("title", "")
    new_round = game_service.create_new_round(db, game_id, title)

    await manager.broadcast_to_game(
        game_id,
        {
            "type": "round_started",
            "payload": {
                "round_id": new_round.id,
                "title": new_round.title,
                "sequence_number": new_round.sequence_number,
            },
        },
    )


async def _handle_end_game(game_id: str, player_id: str, payload: dict, db: Session):
    from app.models.game import Game

    game = db.query(Game).filter(Game.id == game_id).first()
    if not game:
        raise ValueError("Game not found")

    game_service.end_game(db, game)

    await manager.broadcast_to_game(
        game_id,
        {
            "type": "game_ended",
            "payload": {"game_id": game_id},
        },
    )


async def _handle_ping(game_id: str, player_id: str, payload: dict, db: Session):
    await manager.send_to_player(
        game_id,
        player_id,
        {
            "type": "pong",
            "payload": {},
        },
    )


async def _send_game_state(game_id: str, player_id: str, db: Session):
    from app.models.game import Game

    game = db.query(Game).filter(Game.id == game_id).first()
    if not game:
        return

    current_round = game_service.get_current_round(db, game_id)

    # Build player list with vote status
    players_info = []
    voted_player_ids = set()

    if current_round:
        votes = db.query(Vote).filter(Vote.round_id == current_round.id).all()
        voted_player_ids = {v.player_id for v in votes}

    for p in game.players:
        players_info.append(
            PlayerInfo(
                id=p.id,
                display_name=p.display_name,
                is_spectator=p.is_spectator,
                is_online=p.id in manager.get_online_player_ids(game_id),
                has_voted=p.id in voted_player_ids,
            )
        )

    # Votes only if revealed
    vote_infos = []
    stats = None
    if current_round and current_round.status == "REVEALED":
        votes = vote_service.get_votes_for_round(db, current_round.id)
        vote_infos = [VoteInfo(player_id=v.player_id, value=v.value) for v in votes]
        stats = vote_service.calculate_stats(db, current_round.id)

    # My vote in current round
    my_vote = None
    if current_round:
        my_vote_obj = (
            db.query(Vote)
            .filter(Vote.round_id == current_round.id, Vote.player_id == player_id)
            .first()
        )
        if my_vote_obj:
            my_vote = my_vote_obj.value

    # Deck cards
    deck_cards = game.deck.cards if game.deck else []

    # First player to join is the host
    is_host = False
    if game.players:
        first_player = min(game.players, key=lambda p: p.last_seen_at)
        is_host = first_player.id == player_id

    round_info = None
    if current_round:
        round_info = RoundInfo(
            id=current_round.id,
            title=current_round.title,
            status=current_round.status,
            sequence_number=current_round.sequence_number,
            result=current_round.result,
        )

    state = GameStatePayload(
        game_id=game.id,
        game_name=game.name,
        game_status=game.status,
        invite_code=game.invite_code,
        players=players_info,
        current_round=round_info,
        votes=vote_infos,
        my_player_id=player_id,
        my_vote=my_vote,
        deck=deck_cards,
        is_host=is_host,
        stats=stats,
    )

    await manager.send_to_player(
        game_id,
        player_id,
        {
            "type": "game_state",
            "payload": state.model_dump(),
        },
    )
