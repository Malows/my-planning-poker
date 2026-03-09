<script setup lang="ts">
import { ref } from "vue";
import type { Round } from "../../types";

defineProps<{
  round: Round | null;
  isHost: boolean;
  allVoted: boolean;
}>();

const emit = defineEmits<{
  reveal: [];
  reset: [];
  "new-round": [title: string];
  "end-game": [];
}>();

const showNewRound = ref(false);
const newRoundTitle = ref("");

function createNewRound() {
  emit("new-round", newRoundTitle.value.trim());
  newRoundTitle.value = "";
  showNewRound.value = false;
}
</script>

<template>
  <div class="round-info">
    <div v-if="round" class="round-info__content">
      <div class="round-info__header">
        <div>
          <h2 class="round-info__title">{{ round.title }}</h2>
          <span
            class="round-info__status"
            :class="`round-info__status--${round.status.toLowerCase()}`"
          >
            {{ round.status }}
          </span>
        </div>
      </div>

      <div v-if="isHost" class="round-info__actions">
        <template v-if="round.status === 'VOTING'">
          <button class="btn btn--primary" :disabled="!allVoted" @click="emit('reveal')">
            Reveal Votes
          </button>
          <button class="btn btn--ghost" @click="emit('reset')">Reset</button>
        </template>

        <template v-if="round.status === 'REVEALED'">
          <button v-if="!showNewRound" class="btn btn--primary" @click="showNewRound = true">
            New Round
          </button>

          <form v-else class="round-info__new-form" @submit.prevent="createNewRound">
            <input
              v-model="newRoundTitle"
              type="text"
              class="input input--sm"
              placeholder="Round title (optional)"
              autofocus
            />
            <button type="submit" class="btn btn--primary btn--sm">Start</button>
            <button type="button" class="btn btn--ghost btn--sm" @click="showNewRound = false">
              Cancel
            </button>
          </form>

          <button class="btn btn--danger btn--sm" @click="emit('end-game')">End Game</button>
        </template>
      </div>

      <p v-else-if="round.status === 'VOTING'" class="round-info__waiting">Waiting for votes…</p>
    </div>

    <div v-else class="round-info__empty">No active round.</div>
  </div>
</template>

<style scoped>
.round-info {
  background: var(--color-surface);
  border: 1px solid var(--color-border);
  border-radius: 12px;
  padding: 1.25rem 1.5rem;
}

.round-info__header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  margin-bottom: 0.75rem;
}

.round-info__title {
  font-size: 1.2rem;
  margin: 0;
}

.round-info__status {
  display: inline-block;
  font-size: 0.75rem;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  padding: 0.15rem 0.5rem;
  border-radius: 4px;
  margin-top: 0.25rem;
}

.round-info__status--voting {
  background: var(--color-warning-bg);
  color: var(--color-warning);
}

.round-info__status--revealed {
  background: var(--color-success-bg);
  color: var(--color-success);
}

.round-info__status--pending {
  background: var(--color-hover);
  color: var(--color-text-muted);
}

.round-info__actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  align-items: center;
}

.round-info__new-form {
  display: flex;
  gap: 0.5rem;
  align-items: center;
}

.round-info__waiting {
  color: var(--color-text-muted);
  font-style: italic;
  margin: 0;
}

.round-info__empty {
  color: var(--color-text-muted);
  text-align: center;
  padding: 1rem 0;
}
</style>
