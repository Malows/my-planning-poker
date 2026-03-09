import { describe, it, expect, beforeEach, vi } from "vitest";
import { ref } from "vue";
import { useGameConnection } from "../composables/useGameConnection";
import { createTestingPinia } from "@pinia/testing";
import { setActivePinia } from "pinia";
import { useSession } from "../composables/useSession";
import { useWebSocket } from "../composables/useWebSocket";
import { useGameActions } from "../composables/useGameActions";
import * as gamesService from "../services/games";

// Mock dependencies
vi.mock("../composables/useSession", () => ({
  useSession: vi.fn(),
}));

vi.mock("../composables/useWebSocket", () => ({
  useWebSocket: vi.fn(),
}));

vi.mock("../composables/useGameActions", () => ({
  useGameActions: vi.fn(),
}));

vi.mock("../services/messageHandler", () => ({
  handleMessage: vi.fn(),
}));

vi.mock("../services/games", () => ({
  getGame: vi.fn(),
}));

vi.mock("vue", async () => {
  const actual = await vi.importActual("vue");
  return {
    ...actual,
    onMounted: vi.fn(),
    onUnmounted: vi.fn(),
  };
});

describe("useGameConnection", () => {
  let mockUseSession: any;
  let mockUseWebSocket: any;
  let mockUseGameActions: any;

  beforeEach(() => {
    setActivePinia(createTestingPinia());
    vi.clearAllMocks();

    mockUseSession = vi.fn(() => ({
      getToken: vi.fn(() => null),
      getOrCreateToken: vi.fn(() => "token123"),
    }));

    mockUseWebSocket = vi.fn(() => ({
      connectionStatus: ref("disconnected"),
      connectionError: ref(null),
      connect: vi.fn(),
      disconnect: vi.fn(),
      send: vi.fn(),
    }));

    mockUseGameActions = vi.fn(() => ({
      submitVote: vi.fn(),
    }));

    vi.mocked(useSession).mockImplementation(mockUseSession);
    vi.mocked(useWebSocket).mockImplementation(mockUseWebSocket);
    vi.mocked(useGameActions).mockImplementation(mockUseGameActions);
  });

  it("initializes with default state", () => {
    const mockSession = { getToken: vi.fn(() => null) };
    const mockWs = {
      connectionStatus: "disconnected",
      connectionError: null,
      connect: vi.fn(),
      disconnect: vi.fn(),
      send: vi.fn(),
    };
    const mockActions = { submitVote: vi.fn() };

    vi.mocked(useSession).mockReturnValue(mockSession);
    vi.mocked(useWebSocket).mockReturnValue(mockWs);
    vi.mocked(useGameActions).mockReturnValue(mockActions);

    const { showNameModal, displayName, isSpectator, gameNotFound } = useGameConnection("abc123");

    expect(showNameModal.value).toBe(false);
    expect(displayName.value).toBe("");
    expect(isSpectator.value).toBe(false);
    expect(gameNotFound.value).toBe(false);
  });

  it("verifyGame returns true if game exists", async () => {
    const mockResponse = { ok: true };
    vi.mocked(gamesService.getGame).mockResolvedValue(mockResponse as Response);

    const mockSession = { getToken: vi.fn(() => null) };
    const mockWs = {
      connectionStatus: "disconnected",
      connectionError: null,
      connect: vi.fn(),
      disconnect: vi.fn(),
      send: vi.fn(),
    };
    const mockActions = { submitVote: vi.fn() };

    vi.mocked(useSession).mockReturnValue(mockSession);
    vi.mocked(useWebSocket).mockReturnValue(mockWs);
    vi.mocked(useGameActions).mockReturnValue(mockActions);

    const { verifyGame } = useGameConnection("abc123");

    const result = await verifyGame();
    expect(result).toBe(true);
    expect(gamesService.getGame).toHaveBeenCalledWith("abc123");
  });

  it("verifyGame returns false if game not found", async () => {
    const mockResponse = { ok: false };
    vi.mocked(gamesService.getGame).mockResolvedValue(mockResponse as Response);

    const mockSession = { getToken: vi.fn(() => null) };
    const mockWs = {
      connectionStatus: "disconnected",
      connectionError: null,
      connect: vi.fn(),
      disconnect: vi.fn(),
      send: vi.fn(),
    };
    const mockActions = { submitVote: vi.fn() };

    vi.mocked(useSession).mockReturnValue(mockSession);
    vi.mocked(useWebSocket).mockReturnValue(mockWs);
    vi.mocked(useGameActions).mockReturnValue(mockActions);

    const { verifyGame, gameNotFound } = useGameConnection("abc123");

    const result = await verifyGame();
    expect(result).toBe(false);
    expect(gameNotFound.value).toBe(true);
  });

  it("joinGame connects if name provided", async () => {
    const mockGameData = { id: "game123" };
    const mockResponse = { ok: true, json: () => Promise.resolve(mockGameData) };
    vi.mocked(gamesService.getGame).mockResolvedValue(mockResponse as Response);

    const mockSession = { getOrCreateToken: vi.fn(() => "token123") };
    const mockWs = {
      connectionStatus: "disconnected",
      connectionError: null,
      connect: vi.fn(),
      disconnect: vi.fn(),
      send: vi.fn(),
    };
    const mockActions = { submitVote: vi.fn() };

    vi.mocked(useSession).mockReturnValue(mockSession);
    vi.mocked(useWebSocket).mockReturnValue(mockWs);
    vi.mocked(useGameActions).mockReturnValue(mockActions);

    const { joinGame, displayName, showNameModal } = useGameConnection("abc123");

    displayName.value = "Test User";
    joinGame();

    await new Promise((resolve) => setTimeout(resolve, 0));

    expect(showNameModal.value).toBe(false);
    expect(mockWs.connect).toHaveBeenCalledWith("game123", {
      session_token: "token123",
      display_name: "Test User",
      is_spectator: false,
    });
  });

  it("verifyGame returns false on error", async () => {
    vi.mocked(gamesService.getGame).mockRejectedValue(new Error("Network error"));

    const mockSession = { getToken: vi.fn(() => null) };
    const mockWs = {
      connectionStatus: "disconnected",
      connectionError: null,
      connect: vi.fn(),
      disconnect: vi.fn(),
      send: vi.fn(),
    };
    const mockActions = { submitVote: vi.fn() };

    vi.mocked(useSession).mockReturnValue(mockSession);
    vi.mocked(useWebSocket).mockReturnValue(mockWs);
    vi.mocked(useGameActions).mockReturnValue(mockActions);

    const { verifyGame, gameNotFound } = useGameConnection("abc123");

    const result = await verifyGame();
    expect(result).toBe(false);
    expect(gameNotFound.value).toBe(true);
  });

  it("joinGame does nothing if displayName is empty", () => {
    const mockSession = { getOrCreateToken: vi.fn(() => "token123") };
    const mockWs = {
      connectionStatus: ref("disconnected"),
      connectionError: ref(null),
      connect: vi.fn(),
      disconnect: vi.fn(),
      send: vi.fn(),
    };
    const mockActions = { submitVote: vi.fn() };

    vi.mocked(useSession).mockReturnValue(mockSession);
    vi.mocked(useWebSocket).mockReturnValue(mockWs);
    vi.mocked(useGameActions).mockReturnValue(mockActions);

    const { joinGame, displayName, showNameModal } = useGameConnection("abc123");
    showNameModal.value = true;
    displayName.value = "   ";

    joinGame();

    // Should not close modal or attempt connection
    expect(showNameModal.value).toBe(true);
    expect(mockWs.connect).not.toHaveBeenCalled();
  });

  it("joinGame with spaces-only name is treated as empty", () => {
    const mockWs = {
      connectionStatus: ref("disconnected"),
      connectionError: ref(null),
      connect: vi.fn(),
      disconnect: vi.fn(),
      send: vi.fn(),
    };

    vi.mocked(useSession).mockReturnValue({ getOrCreateToken: vi.fn(() => "tok") });
    vi.mocked(useWebSocket).mockReturnValue(mockWs);
    vi.mocked(useGameActions).mockReturnValue({ submitVote: vi.fn() });

    const { joinGame, displayName } = useGameConnection("abc123");
    displayName.value = "";

    joinGame();
    expect(mockWs.connect).not.toHaveBeenCalled();
  });

  it("connectToGame sets gameNotFound on error", async () => {
    vi.mocked(gamesService.getGame).mockRejectedValue(new Error("fetch failed"));

    const mockWs = {
      connectionStatus: ref("disconnected"),
      connectionError: ref(null),
      connect: vi.fn(),
      disconnect: vi.fn(),
      send: vi.fn(),
    };

    vi.mocked(useSession).mockReturnValue({ getOrCreateToken: vi.fn(() => "token") });
    vi.mocked(useWebSocket).mockReturnValue(mockWs);
    vi.mocked(useGameActions).mockReturnValue({ submitVote: vi.fn() });

    const { joinGame, displayName, gameNotFound } = useGameConnection("abc123");
    displayName.value = "Player";

    joinGame();

    // Wait for promise chain
    await new Promise((resolve) => setTimeout(resolve, 10));

    expect(gameNotFound.value).toBe(true);
  });

  it("joinGame as spectator sends is_spectator true", async () => {
    const mockGameData = { id: "game123" };
    const mockResponse = { ok: true, json: () => Promise.resolve(mockGameData) };
    vi.mocked(gamesService.getGame).mockResolvedValue(mockResponse as Response);

    const mockWs = {
      connectionStatus: ref("disconnected"),
      connectionError: ref(null),
      connect: vi.fn(),
      disconnect: vi.fn(),
      send: vi.fn(),
    };

    vi.mocked(useSession).mockReturnValue({ getOrCreateToken: vi.fn(() => "token") });
    vi.mocked(useWebSocket).mockReturnValue(mockWs);
    vi.mocked(useGameActions).mockReturnValue({ submitVote: vi.fn() });

    const { joinGame, displayName, isSpectator } = useGameConnection("abc123");
    displayName.value = "Spectator User";
    isSpectator.value = true;

    joinGame();

    await new Promise((resolve) => setTimeout(resolve, 10));

    expect(mockWs.connect).toHaveBeenCalledWith("game123", {
      session_token: "token",
      display_name: "Spectator User",
      is_spectator: true,
    });
  });

  it("exposes connectionStatus and connectionError from ws", () => {
    const mockWs = {
      connectionStatus: ref("reconnecting"),
      connectionError: ref("Some error"),
      connect: vi.fn(),
      disconnect: vi.fn(),
      send: vi.fn(),
    };

    vi.mocked(useSession).mockReturnValue({ getToken: vi.fn() });
    vi.mocked(useWebSocket).mockReturnValue(mockWs);
    vi.mocked(useGameActions).mockReturnValue({ submitVote: vi.fn() });

    const result = useGameConnection("abc123");

    expect(result.connectionStatus.value).toBe("reconnecting");
    expect(result.connectionError.value).toBe("Some error");
  });

  it("exposes game actions from useGameActions", () => {
    const mockActions = {
      submitVote: vi.fn(),
      revealVotes: vi.fn(),
      resetRound: vi.fn(),
      startNewRound: vi.fn(),
      endGame: vi.fn(),
    };

    const mockWs = {
      connectionStatus: ref("disconnected"),
      connectionError: ref(null),
      connect: vi.fn(),
      disconnect: vi.fn(),
      send: vi.fn(),
    };

    vi.mocked(useSession).mockReturnValue({ getToken: vi.fn() });
    vi.mocked(useWebSocket).mockReturnValue(mockWs);
    vi.mocked(useGameActions).mockReturnValue(mockActions);

    const result = useGameConnection("abc123");

    expect(result.submitVote).toBe(mockActions.submitVote);
    expect(result.revealVotes).toBe(mockActions.revealVotes);
    expect(result.resetRound).toBe(mockActions.resetRound);
    expect(result.startNewRound).toBe(mockActions.startNewRound);
    expect(result.endGame).toBe(mockActions.endGame);
  });
});
