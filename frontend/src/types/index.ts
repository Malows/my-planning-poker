export * from "./domain";
export * from "./api";

// ---- WebSocket messages ----

export interface WSMessage<T = Record<string, unknown>> {
  type: WSMessageType;
  payload: T;
}

export type WSInboundType =
  | "join"
  | "vote"
  | "reveal"
  | "reset_round"
  | "new_round"
  | "end_game"
  | "ping";

export type WSOutboundType =
  | "game_state"
  | "player_joined"
  | "player_left"
  | "vote_received"
  | "votes_revealed"
  | "round_started"
  | "round_reset"
  | "game_ended"
  | "error"
  | "pong";

export type WSMessageType = WSInboundType | WSOutboundType;

export type ConnectionStatus = "connecting" | "connected" | "disconnected" | "reconnecting";
