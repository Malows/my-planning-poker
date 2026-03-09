import type { GameStatus, Player, Round, Vote, VoteStats } from "./domain";

export interface GameCreateRequest {
  name: string;
  deck_id?: string | null;
  custom_deck?: DeckCreateRequest | null;
}

export interface DeckCreateRequest {
  name: string;
  cards: string[];
  game_id?: string | null;
}

export interface PlayerJoinRequest {
  display_name: string;
  session_token?: string | null;
  is_spectator?: boolean;
}

export interface GameStateResponse {
  id: string;
  name: string;
  status: GameStatus;
  invite_code: string;
  created_at: string;
  players: Player[];
  current_round: Round | null;
  deck: string[];
  //   votes: Vote[];
  //   my_player_id: string;
  //   my_vote: string | null;
  //   is_host: boolean;
  //   stats: VoteStats | null;
}

export interface PlayerJoinedPayload {
  id: string;
  display_name: string;
  is_spectator: boolean;
  is_online: boolean;
}

export interface PlayerLeftPayload {
  player_id: string;
}

export interface VoteReceivedPayload {
  player_id: string;
}

export interface VotesRevealedPayload {
  round_id: string;
  votes: Vote[];
  stats: VoteStats;
  result: string | null;
}

export interface RoundStartedPayload {
  round_id: string;
  title: string;
  sequence_number: number;
}

export interface RoundResetPayload {
  round_id: string;
  title: string;
  sequence_number: number;
}

export interface GameEndedPayload {
  game_id: string;
}

export interface ErrorPayload {
  message: string;
}
