<script setup lang="ts">
import type { Player } from "../../types";

defineProps<{
  players: Player[];
  myPlayerId: string | null;
  votes: Record<string, string>;
  isRevealed: boolean;
}>();
</script>

<template>
  <div class="player-list">
    <h3 class="player-list__title">
      Players ({{ players.filter((p) => p.is_online).length }}/{{ players.length }})
    </h3>

    <ul class="player-list__items">
      <li
        v-for="player in players"
        :key="player.id"
        class="player-list__item"
        :class="{
          'player-list__item--offline': !player.is_online,
          'player-list__item--me': player.id === myPlayerId,
        }"
      >
        <span class="player-list__status">
          <span v-if="!player.is_online" class="player-list__dot player-list__dot--offline" />
          <span v-else-if="player.has_voted" class="player-list__dot player-list__dot--voted" />
          <span v-else class="player-list__dot player-list__dot--waiting" />
        </span>

        <span class="player-list__name">
          {{ player.display_name }}
          <span v-if="player.id === myPlayerId" class="player-list__badge">(you)</span>
          <span v-if="player.is_spectator" class="player-list__badge">👁️</span>
        </span>

        <span v-if="isRevealed && votes[player.id]" class="player-list__vote">
          {{ votes[player.id] }}
        </span>
        <span v-else-if="player.has_voted && !player.is_spectator" class="player-list__check">
          ✓
        </span>
      </li>
    </ul>
  </div>
</template>

<style scoped>
.player-list {
  background: var(--color-surface);
  border: 1px solid var(--color-border);
  border-radius: 12px;
  padding: 1rem;
}

.player-list__title {
  font-size: 0.9rem;
  font-weight: 600;
  margin: 0 0 0.75rem;
  color: var(--color-text-muted);
  text-transform: uppercase;
  letter-spacing: 0.05em;
}

.player-list__items {
  list-style: none;
  padding: 0;
  margin: 0;
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
}

.player-list__item {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.5rem 0.5rem;
  border-radius: 6px;
  transition: background 0.15s;
}

.player-list__item:hover {
  background: var(--color-hover);
}

.player-list__item--offline {
  opacity: 0.5;
}

.player-list__item--me {
  font-weight: 600;
}

.player-list__dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  display: inline-block;
  flex-shrink: 0;
}

.player-list__dot--offline {
  background: var(--color-text-muted);
}

.player-list__dot--waiting {
  background: var(--color-warning);
}

.player-list__dot--voted {
  background: var(--color-success);
}

.player-list__name {
  flex: 1;
  font-size: 0.9rem;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.player-list__badge {
  font-size: 0.75rem;
  color: var(--color-text-muted);
  font-weight: 400;
}

.player-list__vote {
  background: var(--color-primary);
  color: #fff;
  font-size: 0.8rem;
  font-weight: 600;
  padding: 0.15rem 0.5rem;
  border-radius: 4px;
  min-width: 28px;
  text-align: center;
}

.player-list__check {
  color: var(--color-success);
  font-weight: 700;
}
</style>
