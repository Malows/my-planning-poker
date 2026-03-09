<script setup lang="ts">
import { useGameStore } from "../stores/gameStore";
import { useGameConnection } from "../composables/useGameConnection";

import PlayerList from "../components/game/PlayerList.vue";
import VotingCards from "../components/game/VotingCards.vue";
import RoundInfo from "../components/game/RoundInfo.vue";
import VoteResults from "../components/game/VoteResults.vue";
import InviteLink from "../components/game/InviteLink.vue";
import ConnectionBanner from "../components/common/ConnectionBanner.vue";
import AppModal from "../components/common/AppModal.vue";

const { inviteCode } = defineProps<{ inviteCode: string }>();

const store = useGameStore();

const {
  showNameModal,
  displayName,
  isSpectator,
  gameNotFound,
  connectionStatus,
  connectionError,
  joinGame,
  submitVote,
  revealVotes,
  resetRound,
  startNewRound,
  endGame,
} = useGameConnection(inviteCode);
</script>

<template>
  <div class="game">
    <ConnectionBanner :status="connectionStatus" :error="connectionError" />

    <!-- Game not found -->
    <div v-if="gameNotFound" class="game__not-found">
      <h2>Game Not Found</h2>
      <p>The invite code "{{ inviteCode }}" doesn't match any game.</p>
      <RouterLink to="/" class="btn btn--primary">Go Home</RouterLink>
    </div>

    <!-- Name modal -->
    <AppModal :show="showNameModal" title="Join Game" @close="showNameModal = false">
      <form @submit.prevent="joinGame">
        <div class="form-group">
          <label for="display-name" class="label">Your Name</label>
          <input
            id="display-name"
            v-model="displayName"
            type="text"
            class="input"
            placeholder="Enter your name"
            maxlength="100"
            required
            autofocus
          />
        </div>

        <div class="form-group">
          <label class="checkbox-label">
            <input v-model="isSpectator" type="checkbox" />
            Join as spectator
          </label>
        </div>

        <button type="submit" class="btn btn--primary btn--block" :disabled="!displayName.trim()">
          Join
        </button>
      </form>
    </AppModal>

    <!-- Game board -->
    <template v-if="store.gameId && !gameNotFound">
      <header class="game__header">
        <h1 class="game__title">{{ store.gameName }}</h1>
        <InviteLink :invite-code="store.inviteCode" />
      </header>

      <!-- Finished state -->
      <div v-if="store.gameStatus === 'FINISHED'" class="game__finished">
        <h2>🏁 Game Finished</h2>
        <p>This game has ended. Thanks for playing!</p>
        <RouterLink to="/" class="btn btn--primary">Create a New Game</RouterLink>
      </div>

      <template v-else>
        <div class="game__layout">
          <aside class="game__sidebar">
            <PlayerList
              :players="store.playerList"
              :my-player-id="store.myPlayerId"
              :votes="store.votes"
              :is-revealed="store.isRevealedPhase"
            />
          </aside>

          <main class="game__main">
            <RoundInfo
              :round="store.currentRound"
              :is-host="store.isHost"
              :all-voted="store.allVoted"
              @reveal="revealVotes"
              @reset="resetRound"
              @new-round="startNewRound"
              @end-game="endGame"
            />

            <VoteResults
              v-if="store.isRevealedPhase"
              :votes="store.voteResults"
              :players="store.players"
              :stats="store.stats"
            />

            <VotingCards
              v-if="store.isVotingPhase"
              :cards="store.deck"
              :selected="store.myVote"
              :disabled="
                store.playerList.find((p) => p.id === store.myPlayerId)?.is_spectator ?? false
              "
              @select="submitVote"
            />
          </main>
        </div>
      </template>

      <!-- Error toast -->
      <div v-if="store.lastError" class="game__error">
        {{ store.lastError }}
      </div>
    </template>
  </div>
</template>

<style scoped>
.game {
  max-width: 1100px;
  margin: 0 auto;
  padding: 1rem 2rem;
}

.game__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  margin-bottom: 1.5rem;
  flex-wrap: wrap;
}

.game__title {
  font-size: 1.5rem;
  margin: 0;
}

.game__layout {
  display: grid;
  grid-template-columns: 240px 1fr;
  gap: 1.5rem;
  align-items: start;
}

.game__sidebar {
  position: sticky;
  top: 1rem;
}

.game__main {
  display: flex;
  flex-direction: column;
  gap: 1.5rem;
}

.game__not-found {
  text-align: center;
  padding: 4rem 2rem;
}

.game__not-found h2 {
  font-size: 1.5rem;
  margin-bottom: 0.5rem;
}

.game__not-found p {
  color: var(--color-text-muted);
  margin-bottom: 1.5rem;
}

.game__finished {
  text-align: center;
  padding: 3rem 2rem;
  background: var(--color-surface);
  border-radius: 12px;
  border: 1px solid var(--color-border);
}

.game__finished h2 {
  font-size: 1.5rem;
  margin-bottom: 0.5rem;
}

.game__finished p {
  color: var(--color-text-muted);
  margin-bottom: 1.5rem;
}

.game__error {
  position: fixed;
  bottom: 1.5rem;
  right: 1.5rem;
  background: var(--color-danger);
  color: #fff;
  padding: 0.75rem 1.25rem;
  border-radius: 8px;
  font-size: 0.9rem;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
  z-index: 1000;
  animation: slideUp 0.3s ease;
}

@keyframes slideUp {
  from {
    transform: translateY(1rem);
    opacity: 0;
  }
  to {
    transform: translateY(0);
    opacity: 1;
  }
}

@media (max-width: 768px) {
  .game__layout {
    grid-template-columns: 1fr;
  }

  .game__sidebar {
    position: static;
  }
}
</style>
