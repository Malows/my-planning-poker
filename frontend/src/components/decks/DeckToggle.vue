<script setup lang="ts">
const useCustomDeck = defineModel<boolean>({ default: false });
</script>

<template>
  <div class="deck-toggle">
    <button
      type="button"
      class="btn btn--sm"
      :class="{ 'btn--primary': !useCustomDeck, 'btn--ghost': useCustomDeck }"
      @click="useCustomDeck = false"
    >
      Prebuilt
    </button>
    <button
      type="button"
      class="btn btn--sm"
      :class="{ 'btn--primary': useCustomDeck, 'btn--ghost': !useCustomDeck }"
      @click="useCustomDeck = true"
    >
      Custom
    </button>
  </div>
</template>

<style lang="css" scoped>
.deck-toggle {
  display: flex;
  gap: 0.5rem;
  margin-bottom: 1rem;
}
</style>
