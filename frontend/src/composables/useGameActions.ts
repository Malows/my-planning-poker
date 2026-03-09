import { useGameStore } from "../stores/gameStore";
import type { useWebSocket } from "./useWebSocket";

type WsSend = ReturnType<typeof useWebSocket>["send"];

/**
 * Thin layer that maps user intents to WebSocket commands + optimistic store updates.
 * Keeps GamePage free from knowing the WS protocol details.
 */
export function useGameActions(send: WsSend) {
  const store = useGameStore();

  function submitVote(value: string) {
    store.setMyVote(value);
    send("vote", { value });
  }

  function revealVotes() {
    send("reveal", {});
  }

  function resetRound() {
    send("reset_round", {});
  }

  function startNewRound(title: string) {
    send("new_round", { title });
  }

  function endGame() {
    send("end_game", {});
  }

  return { submitVote, revealVotes, resetRound, startNewRound, endGame };
}
