export interface Player {
  id: string;
  display_name: string;
  is_spectator: boolean;
  is_online: boolean;
  session_token?: string;
  has_voted?: boolean;
}

export interface Deck {
  id: string;
  name: string;
  cards: string[];
  is_default: boolean;
  created_by_game_id: string | null;
}

export interface Game {
  id: string;
  name: string;
  invite_code: string;
  status: GameStatus;
  deck_id: string | null;
  created_at: string;
  players: Player[];
  current_round: Round | null;
  deck: Deck | null;
}

export type GameStatus = "WAITING" | "ACTIVE" | "FINISHED";

export type RoundStatus = "PENDING" | "VOTING" | "REVEALED";

export interface Round {
  id: string;
  title: string;
  status: RoundStatus;
  sequence_number: number;
  result: string | null;
  votes: Vote[];
}

export interface Vote {
  player_id: string;
  value: string;
}

export interface VoteStats {
  average: number | null;
  mode: string | null;
  distribution: Record<string, number>;
  total_votes: number;
}
