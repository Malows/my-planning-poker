import { describe, it, expect, beforeEach, vi } from "vitest";
import { createPinia, setActivePinia } from "pinia";
import { handleMessage } from "../services/messageHandler";
import { useGameStore } from "../stores/gameStore";

describe("handleMessage", () => {
  let store: ReturnType<typeof useGameStore>;

  beforeEach(() => {
    setActivePinia(createPinia());
    store = useGameStore();
  });

  it("clears error on every message", () => {
    store.setError("old error");

    handleMessage({ type: "pong", payload: {} });

    expect(store.lastError).toBe(null);
  });

  it("handles game_state message", () => {
    handleMessage({
      type: "game_state",
      payload: {
        game_id: "g1",
        game_name: "Poker Night",
        game_status: "ACTIVE",
        invite_code: "inv1",
        created_at: "2026-01-01",
        players: [
          {
            id: "p1",
            display_name: "Alice",
            is_spectator: false,
            is_online: true,
            has_voted: false,
          },
        ],
        current_round: {
          id: "r1",
          title: "Story 1",
          status: "VOTING",
          sequence_number: 1,
          result: null,
          votes: [],
        },
        deck: ["1", "2", "3", "5", "8"],
        votes: [{ player_id: "p1", value: "3" }],
        my_player_id: "p1",
        my_vote: "3",
        is_host: true,
        stats: null,
      },
    });

    expect(store.gameId).toBe("g1");
    expect(store.gameName).toBe("Poker Night");
    expect(store.gameStatus).toBe("ACTIVE");
    expect(store.inviteCode).toBe("inv1");
    expect(store.myPlayerId).toBe("p1");
    expect(store.isHost).toBe(true);
    expect(store.deck).toEqual(["1", "2", "3", "5", "8"]);
    expect(store.myVote).toBe("3");
    expect(store.playerList).toHaveLength(1);
    expect(store.votes).toEqual({ p1: "3" });
  });

  it("handles player_joined message", () => {
    handleMessage({
      type: "player_joined",
      payload: {
        id: "p2",
        display_name: "Bob",
        is_spectator: false,
        is_online: true,
      },
    });

    expect(store.players["p2"]).toBeDefined();
    expect(store.players["p2"].display_name).toBe("Bob");
    expect(store.players["p2"].has_voted).toBe(false);
  });

  it("handles player_left message", () => {
    store.upsertPlayer({
      id: "p1",
      display_name: "Alice",
      is_spectator: false,
      is_online: true,
      has_voted: false,
    });

    handleMessage({
      type: "player_left",
      payload: { player_id: "p1" },
    });

    expect(store.players["p1"].is_online).toBe(false);
  });

  it("handles vote_received message", () => {
    store.upsertPlayer({
      id: "p1",
      display_name: "Alice",
      is_spectator: false,
      is_online: true,
      has_voted: false,
    });

    handleMessage({
      type: "vote_received",
      payload: { player_id: "p1" },
    });

    expect(store.players["p1"].has_voted).toBe(true);
  });

  it("handles votes_revealed message", () => {
    store.currentRound = {
      id: "r1",
      title: "Round 1",
      status: "VOTING",
      sequence_number: 1,
      result: null,
      votes: [],
    };

    handleMessage({
      type: "votes_revealed",
      payload: {
        round_id: "r1",
        votes: [
          { player_id: "p1", value: "5" },
          { player_id: "p2", value: "8" },
        ],
        stats: { average: 6.5, mode: ["5", "8"], distribution: { "5": 1, "8": 1 }, total_votes: 2 },
        result: "5",
      },
    });

    expect(store.currentRound?.status).toBe("REVEALED");
    expect(store.currentRound?.result).toBe("5");
    expect(store.votes).toEqual({ p1: "5", p2: "8" });
    expect(store.stats?.average).toBe(6.5);
  });

  it("handles round_started message", () => {
    store.myVote = "5";
    store.votes = { p1: "5" };

    handleMessage({
      type: "round_started",
      payload: {
        round_id: "r2",
        title: "Story 2",
        sequence_number: 2,
      },
    });

    expect(store.currentRound?.id).toBe("r2");
    expect(store.currentRound?.title).toBe("Story 2");
    expect(store.currentRound?.status).toBe("VOTING");
    expect(store.myVote).toBe(null);
    expect(store.votes).toEqual({});
  });

  it("handles round_reset message", () => {
    store.currentRound = {
      id: "r1",
      title: "Round 1",
      status: "REVEALED",
      sequence_number: 1,
      result: "5",
      votes: [],
    };
    store.myVote = "5";
    store.votes = { p1: "5" };

    handleMessage({
      type: "round_reset",
      payload: { round_id: "r1", title: "Round 1", sequence_number: 1 },
    });

    expect(store.currentRound?.status).toBe("VOTING");
    expect(store.currentRound?.result).toBe(null);
    expect(store.votes).toEqual({});
    expect(store.myVote).toBe(null);
  });

  it("handles game_ended message", () => {
    store.gameStatus = "ACTIVE";

    handleMessage({
      type: "game_ended",
      payload: { game_id: "g1" },
    });

    expect(store.gameStatus).toBe("FINISHED");
  });

  it("handles error message", () => {
    handleMessage({
      type: "error",
      payload: { message: "Something went wrong" },
    });

    expect(store.lastError).toBe("Something went wrong");
  });

  it("handles pong message (no-op)", () => {
    const stateBefore = { ...store.$state };

    handleMessage({ type: "pong", payload: {} });

    // State should be unchanged (except clearing error)
    expect(store.gameId).toBe(stateBefore.gameId);
    expect(store.gameName).toBe(stateBefore.gameName);
  });

  it("handles unknown message type gracefully", () => {
    // Should not throw
    expect(() => {
      handleMessage({ type: "unknown_type" as any, payload: {} });
    }).not.toThrow();
  });
});
