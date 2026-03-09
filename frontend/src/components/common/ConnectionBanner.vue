<script setup lang="ts">
import type { ConnectionStatus } from "../../types";

defineProps<{
  status: ConnectionStatus;
  error: string | null;
}>();
</script>

<template>
  <Transition name="banner">
    <div v-if="status === 'reconnecting' || status === 'disconnected'" class="connection-banner">
      <template v-if="status === 'reconnecting'">
        <span class="connection-banner__spinner" />
        Reconnecting…
      </template>
      <template v-else-if="error">
        {{ error }}
      </template>
      <template v-else> Disconnected from server </template>
    </div>
  </Transition>
</template>

<style scoped>
.connection-banner {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.5rem;
  padding: 0.5rem 1rem;
  background: var(--color-warning);
  color: #000;
  font-size: 0.85rem;
  font-weight: 600;
  border-radius: 8px;
  margin-bottom: 1rem;
}

.connection-banner__spinner {
  width: 14px;
  height: 14px;
  border: 2px solid rgba(0, 0, 0, 0.3);
  border-top-color: #000;
  border-radius: 50%;
  animation: spin 0.6s linear infinite;
}

@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}

.banner-enter-active,
.banner-leave-active {
  transition: all 0.3s ease;
}

.banner-enter-from,
.banner-leave-to {
  opacity: 0;
  transform: translateY(-0.5rem);
}
</style>
