<script setup lang="ts">
import { onMounted } from "vue";
import { useRouter } from "vue-router";

import type { GameStateResponse } from "../types";
import { useGameStore } from "../stores/gameStore";
import * as gamesService from "../services/games";
import { useCreatingGame } from "../composables/useCreatingGame";

import TextInput from "../components/common/TextInput.vue";
import DeckListItem from "../components/decks/DeckListItem.vue";
import DeckToggle from "../components/decks/DeckToggle.vue";

const router = useRouter();
const store = useGameStore();

const {
  loading,
  error,
  gameName,
  decks,
  selectedDeckId,
  useCustomDeck,
  customDeckName,
  customDeckCards,
  gamePayload,
  fetchDecksAndSelectDefault,
} = useCreatingGame();

onMounted(fetchDecksAndSelectDefault);

async function createGame() {
  if (!gameName.value) return;
  loading.value = true;
  error.value = null;

  try {
    if (useCustomDeck.value && customDeckCards.value.length === 0) {
      error.value = "Custom deck must have at least one card";
      loading.value = false;
      return;
    }

    const res = await gamesService.createGame(gamePayload.value);

    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      throw new Error(data.detail || "Failed to create game");
    }

    const game = (await res.json()) as GameStateResponse;
    store.$reset();
    router.push(`/game/${game.invite_code}`);
  } catch (e: unknown) {
    error.value = e instanceof Error ? e.message : "Something went wrong";
  } finally {
    loading.value = false;
  }
}
</script>

<template>
  <div class="container">
    <button class="btn btn--ghost back-btn" @click="router.push('/')">← Back</button>

    <div class="card">
      <h1 class="title">Create a Game</h1>

      <form @submit.prevent="createGame">
        <div class="form-group">
          <text-input
            id="game-name"
            v-model.trim="gameName"
            label="Game Name"
            placeholder="Sprint 42 Planning"
            maxlength="255"
            required
          />
        </div>

        <div class="form-group">
          <label class="label">Deck</label>
          <deck-toggle v-model="useCustomDeck" />

          <div v-if="!useCustomDeck" class="deck-list">
            <deck-list-item v-for="d in decks" :key="d.id" :deck="d" v-model="selectedDeckId" />
          </div>

          <div v-else class="custom-deck">
            <text-input v-model="customDeckName" placeholder="Deck name (optional)" />
            <textarea
              v-model="customDeckCards"
              class="input create__textarea"
              placeholder="Cards separated by commas, e.g.: 1, 2, 3, 5, 8, 13"
              rows="3"
            />
          </div>
        </div>

        <div v-if="error" class="create__error">
          {{ error }}
        </div>

        <button
          type="submit"
          class="btn btn--primary btn--lg btn--block"
          :disabled="loading || !gameName.trim()"
        >
          {{ loading ? "Creating..." : "Create Game" }}
        </button>
      </form>
    </div>
  </div>
</template>

<style scoped>
.container {
  max-width: 560px;
  margin: 0 auto;
  padding: 2rem;
}

.back-btn {
  margin-bottom: 1rem;
}

.card {
  background: var(--color-surface);
  border: 1px solid var(--color-border);
  border-radius: 12px;
  padding: 2rem;
}

.title {
  font-size: 1.6rem;
  margin: 0 0 1.5rem;
}

.deck-list {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.custom-deck {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.create__textarea {
  resize: vertical;
}

.create__error {
  color: var(--color-danger);
  font-size: 0.9rem;
  margin-bottom: 1rem;
  padding: 0.5rem 0.75rem;
  background: var(--color-danger-bg);
  border-radius: 6px;
}
</style>
