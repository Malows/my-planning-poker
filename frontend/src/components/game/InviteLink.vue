<script setup lang="ts">
import { ref } from "vue";

const { inviteCode } = defineProps<{ inviteCode: string }>();

const copied = ref(false);

function getInviteUrl(): string {
  return `${window.location.origin}/game/${inviteCode}`;
}

async function copyLink() {
  try {
    await navigator.clipboard.writeText(getInviteUrl());
    copied.value = true;
    setTimeout(() => (copied.value = false), 2000);
  } catch {
    // Fallback
    const input = document.createElement("input");
    input.value = getInviteUrl();
    document.body.appendChild(input);
    input.select();
    document.execCommand("copy");
    document.body.removeChild(input);
    copied.value = true;
    setTimeout(() => (copied.value = false), 2000);
  }
}
</script>

<template>
  <div class="invite-link">
    <code class="invite-link__code">{{ inviteCode }}</code>
    <button class="btn btn--sm btn--ghost" @click="copyLink">
      {{ copied ? "✓ Copied!" : "📋 Copy Link" }}
    </button>
  </div>
</template>

<style scoped>
.invite-link {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.invite-link__code {
  font-size: 0.9rem;
  padding: 0.25rem 0.75rem;
  background: var(--color-hover);
  border-radius: 6px;
  font-weight: 600;
  letter-spacing: 0.05em;
}
</style>
