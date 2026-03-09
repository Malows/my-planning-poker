import type { GameStatus, Player, Round, Vote, VoteStats } from "./domain";

export interface GameStateMessage {
  game_id: string;
  game_name: string;
  game_status: GameStatus;
  invite_code: string;
  created_at: string;
  players: Player[];
  current_round: Round | null;
  deck: string[];
  votes: Vote[];
  my_player_id: string;
  my_vote: string | null;
  is_host: boolean;
  stats: VoteStats | null;
}
