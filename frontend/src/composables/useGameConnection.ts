import { ref, onMounted, onUnmounted } from "vue";
import { useGameStore } from "../stores/gameStore";
import { useSession } from "./useSession";
import { useWebSocket } from "./useWebSocket";
import { useGameActions } from "./useGameActions";
import { handleMessage } from "../services/messageHandler";
import * as gamesService from "../services/games";

/**
 * Orchestrates the lifecycle of joining / reconnecting to a game room.
 *
 * Responsibilities:
 * - Verify the game exists via REST
 * - Decide whether to show the name modal or reconnect silently
 * - Wire up WebSocket ↔ message handler ↔ store
 * - Expose game actions (vote, reveal, etc.)
 */
export function useGameConnection(inviteCode: string) {
  const store = useGameStore();
  const session = useSession();

  const showNameModal = ref(false);
  const displayName = ref("");
  const isSpectator = ref(false);
  const gameNotFound = ref(false);

  const ws = useWebSocket({
    onMessage: handleMessage,
    onStatusChange: (status) => store.setConnectionStatus(status),
  });

  const actions = useGameActions(ws.send);

  // ---- Lifecycle ----

  onMounted(async () => {
    const exists = await verifyGame();
    if (!exists) return;

    const token = session.getToken();
    if (token) {
      connectToGame();
    } else {
      showNameModal.value = true;
    }
  });

  onUnmounted(() => {
    ws.disconnect();
    store.$reset();
  });

  // ---- Helpers ----

  async function verifyGame(): Promise<boolean> {
    try {
      const res = await gamesService.getGame(inviteCode);
      if (!res.ok) {
        gameNotFound.value = true;
        return false;
      }
      return true;
    } catch {
      gameNotFound.value = true;
      return false;
    }
  }

  function connectToGame() {
    const name = displayName.value.trim() || "Anonymous";

    gamesService
      .getGame(inviteCode)
      .then((res) => res.json())
      .then((game) => {
        const token = session.getOrCreateToken();

        ws.connect(game.id, {
          session_token: token,
          display_name: name,
          is_spectator: isSpectator.value,
        });
      })
      .catch(() => {
        gameNotFound.value = true;
      });
  }

  function joinGame() {
    if (!displayName.value.trim()) return;
    showNameModal.value = false;
    connectToGame();
  }

  return {
    // UI state
    showNameModal,
    displayName,
    isSpectator,
    gameNotFound,
    // Connection info (for banners etc.)
    connectionStatus: ws.connectionStatus,
    connectionError: ws.connectionError,
    // Actions
    joinGame,
    verifyGame,
    ...actions,
  };
}
