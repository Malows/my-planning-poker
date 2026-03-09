import { describe, it, expect, beforeEach } from "vitest";
import { createPinia, setActivePinia } from "pinia";
import { useGameStore } from "../stores/gameStore";

describe("useGameStore", () => {
  beforeEach(() => {
    setActivePinia(createPinia());
  });

  it("initializes with default state", () => {
    const store = useGameStore();
    expect(store.gameId).toBe(null);
    expect(store.gameStatus).toBe("WAITING");
    expect(store.players).toEqual({});
  });

  describe("getters", () => {
    it("playerList returns array of players", () => {
      const store = useGameStore();
      store.players = {
        "1": { id: "1", name: "Alice", is_online: true, has_voted: false, is_spectator: false },
      };
      expect(store.playerList).toEqual([
        { id: "1", name: "Alice", is_online: true, has_voted: false, is_spectator: false },
      ]);
    });

    it("activePlayers filters out spectators", () => {
      const store = useGameStore();
      store.players = {
        "1": { id: "1", name: "Alice", is_online: true, has_voted: false, is_spectator: false },
        "2": { id: "2", name: "Bob", is_online: true, has_voted: false, is_spectator: true },
      };
      expect(store.activePlayers).toHaveLength(1);
      expect(store.activePlayers[0].name).toBe("Alice");
    });

    it("allVoted returns true when all active players have voted", () => {
      const store = useGameStore();
      store.players = {
        "1": { id: "1", name: "Alice", is_online: true, has_voted: true, is_spectator: false },
        "2": { id: "2", name: "Bob", is_online: true, has_voted: true, is_spectator: false },
      };
      expect(store.allVoted).toBe(true);
    });

    it("allVoted returns false when not all active players voted", () => {
      const store = useGameStore();
      store.players = {
        "1": { id: "1", name: "Alice", is_online: true, has_voted: true, is_spectator: false },
        "2": { id: "2", name: "Bob", is_online: true, has_voted: false, is_spectator: false },
      };
      expect(store.allVoted).toBe(false);
    });

    it("allVoted returns false when no active players", () => {
      const store = useGameStore();
      store.players = {
        "1": { id: "1", name: "Alice", is_online: true, has_voted: false, is_spectator: true },
      };
      expect(store.allVoted).toBe(false);
    });

    it("isVotingPhase returns false when no round", () => {
      const store = useGameStore();
      store.currentRound = null;
      expect(store.isVotingPhase).toBe(false);
    });

    it("isRevealedPhase returns false when no round", () => {
      const store = useGameStore();
      store.currentRound = null;
      expect(store.isRevealedPhase).toBe(false);
    });

    it("voteResults maps votes to array", () => {
      const store = useGameStore();
      store.votes = { "1": "5", "2": "8" };
      expect(store.voteResults).toEqual([
        { player_id: "1", value: "5" },
        { player_id: "2", value: "8" },
      ]);
    });
  });

  describe("mutations", () => {
    it("setGameState updates game state with multiple players and votes", () => {
      const store = useGameStore();
      const data = {
        gameId: "123",
        gameName: "Test Game",
        gameStatus: "STARTED" as const,
        inviteCode: "abc",
        myPlayerId: "1",
        isHost: true,
        deck: ["1", "2", "3"],
        myVote: "5",
        stats: { average: 5, mode: ["5"] },
        currentRound: {
          id: "1",
          title: "Test",
          status: "VOTING",
          sequence_number: 1,
          result: null,
        },
        players: [
          { id: "1", name: "Alice", is_online: true, has_voted: true, is_spectator: false },
          { id: "2", name: "Bob", is_online: false, has_voted: false, is_spectator: false },
        ],
        votes: [
          { player_id: "1", value: "5" },
          { player_id: "2", value: "8" },
        ],
      };
      store.setGameState(data);
      expect(store.players).toEqual({
        "1": { id: "1", name: "Alice", is_online: true, has_voted: true, is_spectator: false },
        "2": { id: "2", name: "Bob", is_online: false, has_voted: false, is_spectator: false },
      });
      expect(store.votes).toEqual({ "1": "5", "2": "8" });
    });

    it("setMyVote updates vote and marks player as voted", () => {
      const store = useGameStore();
      store.myPlayerId = "1";
      store.players = {
        "1": { id: "1", name: "Alice", is_online: true, has_voted: false, is_spectator: false },
      };
      store.setMyVote("5");
      expect(store.myVote).toBe("5");
      expect(store.players["1"].has_voted).toBe(true);
    });

    it("startNewRound initializes new round and clears votes", () => {
      const store = useGameStore();
      store.votes = { "1": "5" };
      store.myVote = "5";
      store.stats = { average: 5, mode: ["5"] };
      store.players = {
        "1": { id: "1", name: "Alice", is_online: true, has_voted: true, is_spectator: false },
      };

      store.startNewRound({ roundId: "2", title: "New Round", sequenceNumber: 2 });

      expect(store.currentRound?.id).toBe("2");
      expect(store.currentRound?.status).toBe("VOTING");
      expect(store.votes).toEqual({});
      expect(store.myVote).toBe(null);
      expect(store.stats).toBe(null);
      expect(store.players["1"].has_voted).toBe(false);
    });

    it("resetCurrentRound clears votes and resets status", () => {
      const store = useGameStore();
      store.currentRound = {
        id: "1",
        title: "Test",
        status: "REVEALED",
        sequence_number: 1,
        result: "5",
        votes: [],
      };
      store.votes = { "1": "5" };
      store.myVote = "5";
      store.players = {
        "1": { id: "1", name: "Alice", is_online: true, has_voted: true, is_spectator: false },
      };

      store.resetCurrentRound();

      expect(store.currentRound?.status).toBe("VOTING");
      expect(store.currentRound?.result).toBe(null);
      expect(store.votes).toEqual({});
      expect(store.myVote).toBe(null);
      expect(store.players["1"].has_voted).toBe(false);
    });

    it("revealVotes updates round and votes", () => {
      const store = useGameStore();
      store.currentRound = {
        id: "1",
        title: "Test",
        status: "VOTING",
        sequence_number: 1,
        result: null,
        votes: [],
      };
      const data = {
        result: "5",
        votes: [{ player_id: "1", value: "5" }],
        stats: { average: 5, mode: ["5"] },
      };

      store.revealVotes(data);

      expect(store.currentRound?.status).toBe("REVEALED");
      expect(store.currentRound?.result).toBe("5");
      expect(store.votes).toEqual({ "1": "5" });
      expect(store.stats).toEqual({ average: 5, mode: ["5"] });
    });

    it("revealVotes does nothing if no current round", () => {
      const store = useGameStore();
      store.currentRound = null;
      const data = {
        result: "5",
        votes: [{ player_id: "1", value: "5" }],
        stats: { average: 5, mode: ["5"] },
      };
      store.revealVotes(data);
      expect(store.currentRound).toBe(null);
      expect(store.votes).toEqual({ "1": "5" }); // still sets votes
      expect(store.stats).toEqual({ average: 5, mode: ["5"] });
    });

    it("endGame sets status to FINISHED", () => {
      const store = useGameStore();
      store.gameStatus = "STARTED";
      store.endGame();
      expect(store.gameStatus).toBe("FINISHED");
    });

    it("upsertPlayer adds new player", () => {
      const store = useGameStore();
      const player = {
        id: "1",
        name: "Alice",
        is_online: true,
        has_voted: false,
        is_spectator: false,
      };
      store.upsertPlayer(player);
      expect(store.players["1"]).toEqual(player);
    });

    it("setPlayerOffline marks player offline", () => {
      const store = useGameStore();
      store.players = {
        "1": { id: "1", name: "Alice", is_online: true, has_voted: false, is_spectator: false },
      };
      store.setPlayerOffline("1");
      expect(store.players["1"].is_online).toBe(false);
    });

    it("setPlayerOffline does nothing if player not found", () => {
      const store = useGameStore();
      store.players = {};
      store.setPlayerOffline("1");
      expect(store.players).toEqual({});
    });

    it("markPlayerVoted does nothing if player not found", () => {
      const store = useGameStore();
      store.players = {};
      store.markPlayerVoted("1");
      expect(store.players).toEqual({});
    });

    it("setMyVote sets vote even if myPlayerId null", () => {
      const store = useGameStore();
      store.myPlayerId = null;
      store.setMyVote("5");
      expect(store.myVote).toBe("5");
    });

    it("setMyVote does nothing if player not found", () => {
      const store = useGameStore();
      store.myPlayerId = "1";
      store.players = {};
      store.setMyVote("5");
      expect(store.myVote).toBe("5"); // still sets myVote, but not mark voted
    });

    it("$reset clears all state back to defaults", () => {
      const store = useGameStore();
      // Set a bunch of state
      store.gameId = "123";
      store.gameName = "Test Game";
      store.gameStatus = "ACTIVE";
      store.inviteCode = "abc";
      store.players = {
        "1": { id: "1", name: "Alice", is_online: true, has_voted: true, is_spectator: false },
      };
      store.currentRound = {
        id: "r1",
        title: "Round 1",
        status: "VOTING",
        sequence_number: 1,
        result: null,
        votes: [],
      };
      store.votes = { "1": "5" };
      store.myPlayerId = "1";
      store.isHost = true;
      store.deck = ["1", "2", "3"];
      store.myVote = "5";
      store.stats = { average: 5, mode: ["5"] };
      store.lastError = "some error";
      store.connectionStatus = "connected";

      store.$reset();

      expect(store.gameId).toBe(null);
      expect(store.gameName).toBe("");
      expect(store.gameStatus).toBe("WAITING");
      expect(store.inviteCode).toBe("");
      expect(store.players).toEqual({});
      expect(store.currentRound).toBe(null);
      expect(store.votes).toEqual({});
      expect(store.myPlayerId).toBe(null);
      expect(store.isHost).toBe(false);
      expect(store.deck).toEqual([]);
      expect(store.myVote).toBe(null);
      expect(store.stats).toBe(null);
      expect(store.lastError).toBe(null);
      expect(store.connectionStatus).toBe("disconnected");
    });

    it("markPlayerVoted marks existing player as voted", () => {
      const store = useGameStore();
      store.players = {
        "1": { id: "1", name: "Alice", is_online: true, has_voted: false, is_spectator: false },
      };
      store.markPlayerVoted("1");
      expect(store.players["1"].has_voted).toBe(true);
    });

    it("setConnectionStatus updates connection status", () => {
      const store = useGameStore();
      expect(store.connectionStatus).toBe("disconnected");
      store.setConnectionStatus("connecting");
      expect(store.connectionStatus).toBe("connecting");
      store.setConnectionStatus("connected");
      expect(store.connectionStatus).toBe("connected");
    });

    it("setError and clearError manage error state", () => {
      const store = useGameStore();
      expect(store.lastError).toBe(null);
      store.setError("Something went wrong");
      expect(store.lastError).toBe("Something went wrong");
      store.clearError();
      expect(store.lastError).toBe(null);
    });

    it("setGameState sets all fields correctly", () => {
      const store = useGameStore();
      store.setGameState({
        gameId: "g1",
        gameName: "My Game",
        gameStatus: "ACTIVE",
        inviteCode: "inv1",
        myPlayerId: "p1",
        isHost: true,
        deck: ["1", "2", "3", "5", "8"],
        myVote: "3",
        stats: { average: 3, mode: ["3"] },
        currentRound: {
          id: "r1",
          title: "Story 1",
          status: "VOTING",
          sequence_number: 1,
          result: null,
        },
        players: [
          { id: "p1", name: "Alice", is_online: true, has_voted: true, is_spectator: false },
        ],
        votes: [{ player_id: "p1", value: "3" }],
      });

      expect(store.gameId).toBe("g1");
      expect(store.gameName).toBe("My Game");
      expect(store.gameStatus).toBe("ACTIVE");
      expect(store.inviteCode).toBe("inv1");
      expect(store.myPlayerId).toBe("p1");
      expect(store.isHost).toBe(true);
      expect(store.deck).toEqual(["1", "2", "3", "5", "8"]);
      expect(store.myVote).toBe("3");
      expect(store.stats).toEqual({ average: 3, mode: ["3"] });
      expect(store.currentRound?.title).toBe("Story 1");
    });
  });

  describe("getters edge cases", () => {
    it("isVotingPhase returns true when round status is VOTING", () => {
      const store = useGameStore();
      store.currentRound = {
        id: "r1",
        title: "Round 1",
        status: "VOTING",
        sequence_number: 1,
        result: null,
        votes: [],
      };
      expect(store.isVotingPhase).toBe(true);
    });

    it("isRevealedPhase returns true when round status is REVEALED", () => {
      const store = useGameStore();
      store.currentRound = {
        id: "r1",
        title: "Round 1",
        status: "REVEALED",
        sequence_number: 1,
        result: "5",
        votes: [],
      };
      expect(store.isRevealedPhase).toBe(true);
    });

    it("allVoted ignores offline active players", () => {
      const store = useGameStore();
      store.players = {
        "1": { id: "1", name: "Alice", is_online: true, has_voted: true, is_spectator: false },
        "2": { id: "2", name: "Bob", is_online: false, has_voted: false, is_spectator: false },
      };
      // Bob is offline and hasn't voted, but allVoted should be true since offline players are skipped
      expect(store.allVoted).toBe(true);
    });

    it("voteResults returns empty array when no votes", () => {
      const store = useGameStore();
      store.votes = {};
      expect(store.voteResults).toEqual([]);
    });

    it("playerList returns empty array when no players", () => {
      const store = useGameStore();
      store.players = {};
      expect(store.playerList).toEqual([]);
    });

    it("activePlayers returns empty when all are spectators", () => {
      const store = useGameStore();
      store.players = {
        "1": { id: "1", name: "Alice", is_online: true, has_voted: false, is_spectator: true },
        "2": { id: "2", name: "Bob", is_online: true, has_voted: false, is_spectator: true },
      };
      expect(store.activePlayers).toHaveLength(0);
    });
  });
});
