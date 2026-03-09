import { describe, it, expect, vi } from "vitest";
import { getGame, createGame, joinGame, getGameRounds } from "../services/games";

// Mock fetch
global.fetch = vi.fn();

describe("games service", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("getGame", () => {
    it("calls fetch with correct URL", async () => {
      const mockResponse = { ok: true, json: () => Promise.resolve({}) };
      vi.mocked(fetch).mockResolvedValue(mockResponse as Response);

      await getGame("abc123");

      expect(fetch).toHaveBeenCalledWith("/api/games/abc123");
    });
  });

  describe("createGame", () => {
    it("calls fetch with POST and correct payload", async () => {
      const mockResponse = { ok: true, json: () => Promise.resolve({}) };
      vi.mocked(fetch).mockResolvedValue(mockResponse as Response);

      const payload = { name: "Test Game", deck_id: "1" };

      await createGame(payload);

      expect(fetch).toHaveBeenCalledWith("/api/games", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });
    });
  });

  describe("joinGame", () => {
    it("calls fetch with POST to join endpoint", async () => {
      const mockResponse = { ok: true, json: () => Promise.resolve({}) };
      vi.mocked(fetch).mockResolvedValue(mockResponse as Response);

      const payload = { name: "Player" };

      await joinGame("abc123", payload);

      expect(fetch).toHaveBeenCalledWith("/api/games/abc123/join", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });
    });
  });

  describe("getGameRounds", () => {
    it("calls fetch with GET for rounds", async () => {
      const mockResponse = { ok: true, json: () => Promise.resolve([]) };
      vi.mocked(fetch).mockResolvedValue(mockResponse as Response);

      await getGameRounds("abc123");

      expect(fetch).toHaveBeenCalledWith("/api/games/abc123/rounds", {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
        },
      });
    });
  });
});
