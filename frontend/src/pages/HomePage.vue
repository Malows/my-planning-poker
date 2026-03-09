<script setup lang="ts">
import { ref } from "vue";
import { useRouter } from "vue-router";

const router = useRouter();
const joinCode = ref("");

function goToCreate() {
  router.push("/create");
}

function joinGame() {
  const code = joinCode.value.trim();
  if (!code) return;

  // Support pasting full URLs
  const match = code.match(/\/game\/([a-z0-9]+)/i);
  const inviteCode = match ? match[1] : code;

  router.push(`/game/${inviteCode}`);
}
</script>

<template>
  <div class="home">
    <div class="home__hero">
      <h1 class="home__title">🃏 Planning Poker</h1>
      <p class="home__subtitle">Estimate stories together in real time</p>
    </div>

    <div class="home__actions">
      <div class="home__card">
        <h2>Start a new session</h2>
        <p>Create a game room and invite your team.</p>
        <button class="btn btn--primary" @click="goToCreate">Create Game</button>
      </div>

      <div class="home__divider">
        <span>or</span>
      </div>

      <div class="home__card">
        <h2>Join an existing session</h2>
        <p>Enter an invite code or paste a link.</p>
        <form class="home__join-form" @submit.prevent="joinGame">
          <input v-model="joinCode" type="text" placeholder="Invite code or link" class="input" />
          <button type="submit" class="btn btn--secondary" :disabled="!joinCode.trim()">
            Join
          </button>
        </form>
      </div>
    </div>
  </div>
</template>

<style scoped>
.home {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  min-height: 80vh;
  padding: 2rem;
}

.home__hero {
  text-align: center;
  margin-bottom: 3rem;
}

.home__title {
  font-size: 3rem;
  font-weight: 800;
  margin: 0;
  color: var(--color-text);
}

.home__subtitle {
  font-size: 1.2rem;
  color: var(--color-text-muted);
  margin-top: 0.5rem;
}

.home__actions {
  display: flex;
  gap: 2rem;
  align-items: center;
  flex-wrap: wrap;
  justify-content: center;
  max-width: 750px;
  width: 100%;
}

.home__card {
  background: var(--color-surface);
  border: 1px solid var(--color-border);
  border-radius: 12px;
  padding: 2rem;
  flex: 1;
  min-width: 260px;
  text-align: center;
}

.home__card h2 {
  font-size: 1.2rem;
  margin: 0 0 0.5rem;
}

.home__card p {
  color: var(--color-text-muted);
  font-size: 0.9rem;
  margin: 0 0 1.5rem;
}

.home__divider {
  display: flex;
  align-items: center;
  color: var(--color-text-muted);
  font-weight: 600;
}

.home__join-form {
  display: flex;
  gap: 0.5rem;
}

.home__join-form .input {
  flex: 1;
}

@media (max-width: 640px) {
  .home__actions {
    flex-direction: column;
  }

  .home__divider {
    width: 100%;
    justify-content: center;
  }

  .home__card {
    width: 100%;
  }
}
</style>
