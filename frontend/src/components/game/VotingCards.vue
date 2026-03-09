<script setup lang="ts">
defineProps<{
  cards: string[];
  selected: string | null;
  disabled: boolean;
}>();

const emit = defineEmits<{ select: [value: string] }>();
</script>

<template>
  <div class="voting-cards">
    <p v-if="disabled" class="voting-cards__spectator">You are spectating this round.</p>
    <div class="voting-cards__grid">
      <button
        v-for="card in cards"
        :key="card"
        class="voting-cards__card"
        :class="{
          'voting-cards__card--selected': selected === card,
          'voting-cards__card--disabled': disabled,
        }"
        :disabled="disabled"
        @click="emit('select', card)"
      >
        {{ card }}
      </button>
    </div>
  </div>
</template>

<style scoped>
.voting-cards {
  background: var(--color-surface);
  border: 1px solid var(--color-border);
  border-radius: 12px;
  padding: 1.5rem;
}

.voting-cards__spectator {
  text-align: center;
  color: var(--color-text-muted);
  font-style: italic;
  margin: 0 0 1rem;
}

.voting-cards__grid {
  display: flex;
  flex-wrap: wrap;
  gap: 0.75rem;
  justify-content: center;
}

.voting-cards__card {
  width: 64px;
  height: 88px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 1.2rem;
  font-weight: 700;
  border: 2px solid var(--color-border);
  border-radius: 10px;
  background: var(--color-bg);
  color: var(--color-text);
  cursor: pointer;
  transition: all 0.15s ease;
  user-select: none;
}

.voting-cards__card:hover:not(:disabled) {
  border-color: var(--color-primary);
  transform: translateY(-4px);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
}

.voting-cards__card--selected {
  border-color: var(--color-primary);
  background: var(--color-primary);
  color: #fff;
  transform: translateY(-4px);
  box-shadow: 0 4px 12px rgba(99, 102, 241, 0.3);
}

.voting-cards__card--selected:hover:not(:disabled) {
  background: var(--color-primary-hover);
}

.voting-cards__card--disabled {
  opacity: 0.5;
  cursor: not-allowed;
}
</style>
