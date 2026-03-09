import { computed, ref } from "vue";
import type { Deck, GameCreateRequest } from "../types";
import * as decksService from "../services/decks";

export function useCreatingGame() {
  const gameName = ref("");
  const playerName = ref("");

  const loading = ref(false);
  const error = ref<string | null>(null);

  const decks = ref<Deck[]>([]);
  const selectedDeckId = ref<string | null>(null);

  const useCustomDeck = ref(false);
  const customDeckName = ref("");
  const customDeckCards = ref("");

  const fetchDecksAndSelectDefault = async () => {
    try {
      decks.value = await decksService.listDecks();
      if (decks.value.length > 0) {
        selectedDeckId.value = decks.value[0].id;
      }
    } catch {
      error.value = "Failed to load decks";
    }
  };

  const deckCards = computed(() =>
    useCustomDeck.value
      ? customDeckCards.value
          .split(",")
          .map((c) => c.trim())
          .filter((c) => c.length > 0)
      : [],
  );

  const gamePayload = computed(() => {
    const body: GameCreateRequest = { name: gameName.value };

    if (!useCustomDeck.value) {
      body.deck_id = selectedDeckId.value;
    } else {
      body.custom_deck = {
        name: customDeckName.value.trim() || "Custom Deck",
        cards: deckCards.value,
      };
    }

    return body;
  });

  return {
    loading,
    error,
    gameName,
    playerName,
    decks,
    selectedDeckId,
    useCustomDeck,
    customDeckName,
    customDeckCards,
    gamePayload,
    fetchDecksAndSelectDefault,
    deckCards, // export for testing
  };
}
