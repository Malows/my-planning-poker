<script setup lang="ts">
import type { Deck } from "../../types/domain";

defineProps<{ deck: Deck }>();
defineEmits<{ select: [deckId: string] }>();
const model = defineModel<string | null>({ required: true });
</script>

<template>
  <label class="deck-item" :class="{ 'deck-item--selected': model === deck.id }">
    <input v-model="model" type="radio" name="deck" :value="deck.id" class="sr-only" />
    <span class="deck-item__name">{{ deck.name }}</span>
    <span class="deck-item__cards">{{ deck.cards.join(" · ") }}</span>
  </label>
</template>

<style lang="css" scoped>
.deck-item {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
  padding: 0.75rem 1rem;
  border: 2px solid var(--color-border);
  border-radius: 8px;
  cursor: pointer;
  transition:
    border-color 0.15s,
    background 0.15s;
}

.deck-item:hover {
  border-color: var(--color-primary-light);
}

.deck-item--selected {
  border-color: var(--color-primary);
  background: var(--color-primary-bg);
}
.deck-item__name {
  font-weight: 600;
  font-size: 0.95rem;
}

.deck-item__cards {
  font-size: 0.8rem;
  color: var(--color-text-muted);
}
</style>
