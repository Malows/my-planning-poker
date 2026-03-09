import { describe, it, expect, beforeEach, vi } from "vitest";
import { useCreatingGame } from "../composables/useCreatingGame";
import * as decksService from "../services/decks";

// Mock the decks service
vi.mock("../services/decks", () => ({
  listDecks: vi.fn(),
}));

describe("useCreatingGame", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("initializes with default values", () => {
    const { gameName, playerName, loading, error, decks, selectedDeckId, useCustomDeck } =
      useCreatingGame();

    expect(gameName.value).toBe("");
    expect(playerName.value).toBe("");
    expect(loading.value).toBe(false);
    expect(error.value).toBe(null);
    expect(decks.value).toEqual([]);
    expect(selectedDeckId.value).toBe(null);
    expect(useCustomDeck.value).toBe(false);
  });

  it("gamePayload computed with standard deck", () => {
    const { gamePayload, gameName, selectedDeckId, useCustomDeck } = useCreatingGame();

    gameName.value = "Test Game";
    selectedDeckId.value = "deck1";
    useCustomDeck.value = false;

    expect(gamePayload.value).toEqual({
      name: "Test Game",
      deck_id: "deck1",
    });
  });

  it("gamePayload computed with custom deck", () => {
    const { gamePayload, gameName, customDeckName, customDeckCards, useCustomDeck } =
      useCreatingGame();

    gameName.value = "Test Game";
    customDeckName.value = "My Deck";
    customDeckCards.value = "1,2,3,5";
    useCustomDeck.value = true;

    expect(gamePayload.value).toEqual({
      name: "Test Game",
      custom_deck: {
        name: "My Deck",
        cards: ["1", "2", "3", "5"],
      },
    });
  });

  it("fetchDecksAndSelectDefault loads decks and selects first", async () => {
    const mockDecks = [
      { id: "1", name: "Fibonacci", cards: ["1", "2", "3"] },
      { id: "2", name: "T-Shirt", cards: ["S", "M", "L"] },
    ];
    vi.mocked(decksService.listDecks).mockResolvedValue(mockDecks);

    const { decks, selectedDeckId, fetchDecksAndSelectDefault } = useCreatingGame();

    await fetchDecksAndSelectDefault();

    expect(decksService.listDecks).toHaveBeenCalled();
    expect(decks.value).toEqual(mockDecks);
    expect(selectedDeckId.value).toBe("1");
  });

  it("deckCards computed parses custom deck cards", () => {
    const { deckCards, customDeckCards, useCustomDeck } = useCreatingGame();

    customDeckCards.value = "1, 2 ,3,4";
    useCustomDeck.value = true;

    expect(deckCards.value).toEqual(["1", "2", "3", "4"]);
  });

  it("fetchDecksAndSelectDefault sets error on failure", async () => {
    vi.mocked(decksService.listDecks).mockRejectedValue(new Error("Network error"));

    const { error, fetchDecksAndSelectDefault } = useCreatingGame();

    await fetchDecksAndSelectDefault();

    expect(error.value).toBe("Failed to load decks");
  });

  it("fetchDecksAndSelectDefault does not select deck when list is empty", async () => {
    vi.mocked(decksService.listDecks).mockResolvedValue([]);

    const { decks, selectedDeckId, fetchDecksAndSelectDefault } = useCreatingGame();

    await fetchDecksAndSelectDefault();

    expect(decks.value).toEqual([]);
    expect(selectedDeckId.value).toBe(null);
  });

  it("gamePayload uses default name for custom deck when name is empty", () => {
    const { gamePayload, gameName, customDeckName, customDeckCards, useCustomDeck } =
      useCreatingGame();

    gameName.value = "Test Game";
    customDeckName.value = "   ";
    customDeckCards.value = "1,2,3";
    useCustomDeck.value = true;

    expect(gamePayload.value).toEqual({
      name: "Test Game",
      custom_deck: {
        name: "Custom Deck",
        cards: ["1", "2", "3"],
      },
    });
  });

  it("deckCards returns empty array when not using custom deck", () => {
    const { deckCards, customDeckCards, useCustomDeck } = useCreatingGame();

    customDeckCards.value = "1,2,3";
    useCustomDeck.value = false;

    expect(deckCards.value).toEqual([]);
  });

  it("deckCards filters out empty cards from trailing commas", () => {
    const { deckCards, customDeckCards, useCustomDeck } = useCreatingGame();

    customDeckCards.value = "1,2,,3,";
    useCustomDeck.value = true;

    expect(deckCards.value).toEqual(["1", "2", "3"]);
  });
});
