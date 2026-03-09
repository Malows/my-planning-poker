<script setup lang="ts">
import type { Vote, Player, VoteStats } from "../../types";

const props = defineProps<{
  votes: Vote[];
  players: Record<string, Player>;
  stats: VoteStats | null;
}>();

function getPlayerName(playerId: string): string {
  return props.players[playerId]?.display_name ?? "Unknown";
}
</script>

<template>
  <div class="vote-results">
    <h3 class="vote-results__title">Results</h3>

    <!-- Stats -->
    <div v-if="stats" class="vote-results__stats">
      <div v-if="stats.average !== null" class="vote-results__stat">
        <span class="vote-results__stat-label">Average</span>
        <span class="vote-results__stat-value">{{ stats.average }}</span>
      </div>
      <div v-if="stats.mode" class="vote-results__stat">
        <span class="vote-results__stat-label">Most Common</span>
        <span class="vote-results__stat-value">{{ stats.mode }}</span>
      </div>
      <div class="vote-results__stat">
        <span class="vote-results__stat-label">Total Votes</span>
        <span class="vote-results__stat-value">{{ stats.total_votes }}</span>
      </div>
    </div>

    <!-- Individual votes -->
    <div class="vote-results__cards">
      <div v-for="vote in votes" :key="vote.player_id" class="vote-results__card">
        <span class="vote-results__card-value">{{ vote.value }}</span>
        <span class="vote-results__card-name">{{ getPlayerName(vote.player_id) }}</span>
      </div>
    </div>

    <!-- Distribution -->
    <div
      v-if="stats && Object.keys(stats.distribution).length > 0"
      class="vote-results__distribution"
    >
      <h4 class="vote-results__dist-title">Distribution</h4>
      <div class="vote-results__dist-bars">
        <div
          v-for="(count, value) in stats.distribution"
          :key="value"
          class="vote-results__dist-bar"
        >
          <div
            class="vote-results__dist-fill"
            :style="{ height: `${(count / stats.total_votes) * 100}%` }"
          />
          <span class="vote-results__dist-label">{{ value }}</span>
          <span class="vote-results__dist-count">{{ count }}</span>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.vote-results {
  background: var(--color-surface);
  border: 1px solid var(--color-border);
  border-radius: 12px;
  padding: 1.5rem;
}

.vote-results__title {
  font-size: 1rem;
  font-weight: 600;
  margin: 0 0 1rem;
}

.vote-results__stats {
  display: flex;
  gap: 1.5rem;
  margin-bottom: 1.5rem;
  flex-wrap: wrap;
}

.vote-results__stat {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.25rem;
}

.vote-results__stat-label {
  font-size: 0.75rem;
  color: var(--color-text-muted);
  text-transform: uppercase;
  letter-spacing: 0.05em;
}

.vote-results__stat-value {
  font-size: 1.5rem;
  font-weight: 700;
  color: var(--color-primary);
}

.vote-results__cards {
  display: flex;
  flex-wrap: wrap;
  gap: 0.75rem;
  margin-bottom: 1.5rem;
}

.vote-results__card {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.5rem;
}

.vote-results__card-value {
  width: 56px;
  height: 76px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 1.1rem;
  font-weight: 700;
  border: 2px solid var(--color-primary);
  border-radius: 8px;
  background: var(--color-primary-bg);
  color: var(--color-primary);
  animation: flipIn 0.4s ease;
}

.vote-results__card-name {
  font-size: 0.75rem;
  color: var(--color-text-muted);
  max-width: 56px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  text-align: center;
}

.vote-results__distribution {
  border-top: 1px solid var(--color-border);
  padding-top: 1rem;
}

.vote-results__dist-title {
  font-size: 0.85rem;
  font-weight: 600;
  margin: 0 0 0.75rem;
  color: var(--color-text-muted);
}

.vote-results__dist-bars {
  display: flex;
  gap: 1rem;
  align-items: flex-end;
  height: 100px;
}

.vote-results__dist-bar {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.25rem;
  flex: 1;
  min-width: 30px;
  height: 100%;
  justify-content: flex-end;
}

.vote-results__dist-fill {
  width: 100%;
  max-width: 40px;
  background: var(--color-primary);
  border-radius: 4px 4px 0 0;
  min-height: 4px;
  transition: height 0.5s ease;
}

.vote-results__dist-label {
  font-size: 0.8rem;
  font-weight: 600;
}

.vote-results__dist-count {
  font-size: 0.7rem;
  color: var(--color-text-muted);
}

@keyframes flipIn {
  0% {
    transform: rotateY(90deg);
    opacity: 0;
  }
  100% {
    transform: rotateY(0deg);
    opacity: 1;
  }
}
</style>
