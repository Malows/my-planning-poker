import type {
  WSMessage,
  PlayerJoinedPayload,
  PlayerLeftPayload,
  VoteReceivedPayload,
  VotesRevealedPayload,
  RoundStartedPayload,
  RoundResetPayload,
  GameEndedPayload,
  ErrorPayload,
} from "../types";
import type { GameStateMessage } from "../types/messages";
import { useGameStore } from "../stores/gameStore";

/**
 * Dispatches an incoming WebSocket message to the appropriate store mutations.
 * This keeps the store free from protocol awareness and gives us a single
 * place to map server events → state transitions.
 */
export function handleMessage(msg: WSMessage): void {
  const store = useGameStore();

  store.clearError();

  switch (msg.type) {
    case "game_state":
      applyGameState(store, msg.payload as unknown as GameStateMessage);
      break;
    case "player_joined":
      applyPlayerJoined(store, msg.payload as unknown as PlayerJoinedPayload);
      break;
    case "player_left":
      applyPlayerLeft(store, msg.payload as unknown as PlayerLeftPayload);
      break;
    case "vote_received":
      applyVoteReceived(store, msg.payload as unknown as VoteReceivedPayload);
      break;
    case "votes_revealed":
      applyVotesRevealed(store, msg.payload as unknown as VotesRevealedPayload);
      break;
    case "round_started":
      applyRoundStarted(store, msg.payload as unknown as RoundStartedPayload);
      break;
    case "round_reset":
      applyRoundReset(store, msg.payload as unknown as RoundResetPayload);
      break;
    case "game_ended":
      applyGameEnded(store, msg.payload as unknown as GameEndedPayload);
      break;
    case "error":
      applyError(store, msg.payload as unknown as ErrorPayload);
      break;
    case "pong":
      // Heartbeat acknowledged — nothing to do
      break;
  }
}

// ---- Individual handlers (pure store mutations) ----

type Store = ReturnType<typeof useGameStore>;

function applyGameState(store: Store, payload: GameStateMessage) {
  store.setGameState({
    gameId: payload.game_id,
    gameName: payload.game_name,
    gameStatus: payload.game_status,
    inviteCode: payload.invite_code,
    myPlayerId: payload.my_player_id,
    isHost: payload.is_host,
    deck: payload.deck,
    myVote: payload.my_vote,
    stats: payload.stats,
    currentRound: payload.current_round,
    players: payload.players,
    votes: payload.votes,
  });
}

function applyPlayerJoined(store: Store, payload: PlayerJoinedPayload) {
  store.upsertPlayer({
    id: payload.id,
    display_name: payload.display_name,
    is_spectator: payload.is_spectator,
    is_online: payload.is_online,
    has_voted: false,
  });
}

function applyPlayerLeft(store: Store, payload: PlayerLeftPayload) {
  store.setPlayerOffline(payload.player_id);
}

function applyVoteReceived(store: Store, payload: VoteReceivedPayload) {
  store.markPlayerVoted(payload.player_id);
}

function applyVotesRevealed(store: Store, payload: VotesRevealedPayload) {
  store.revealVotes({
    result: payload.result,
    votes: payload.votes,
    stats: payload.stats,
  });
}

function applyRoundStarted(store: Store, payload: RoundStartedPayload) {
  store.startNewRound({
    roundId: payload.round_id,
    title: payload.title,
    sequenceNumber: payload.sequence_number,
  });
}

function applyRoundReset(_store: Store, _payload: RoundResetPayload) {
  _store.resetCurrentRound();
}

function applyGameEnded(store: Store, _payload: GameEndedPayload) {
  store.endGame();
}

function applyError(store: Store, payload: ErrorPayload) {
  store.setError(payload.message);
}
