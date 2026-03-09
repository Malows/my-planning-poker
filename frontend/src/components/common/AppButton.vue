<script setup lang="ts">
defineProps<{
  variant?: "primary" | "secondary" | "ghost" | "danger";
  size?: "sm" | "md" | "lg";
  block?: boolean;
  disabled?: boolean;
  loading?: boolean;
}>();
</script>

<template>
  <button
    class="app-btn"
    :class="[
      `app-btn--${variant ?? 'primary'}`,
      `app-btn--${size ?? 'md'}`,
      { 'app-btn--block': block, 'app-btn--loading': loading },
    ]"
    :disabled="disabled || loading"
  >
    <slot />
  </button>
</template>

<style scoped>
.app-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.5rem;
  border: none;
  border-radius: 8px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.15s ease;
  white-space: nowrap;
}

.app-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

/* Sizes */
.app-btn--sm {
  padding: 0.35rem 0.75rem;
  font-size: 0.8rem;
}

.app-btn--md {
  padding: 0.6rem 1.25rem;
  font-size: 0.9rem;
}

.app-btn--lg {
  padding: 0.75rem 1.75rem;
  font-size: 1rem;
}

.app-btn--block {
  width: 100%;
}

/* Variants */
.app-btn--primary {
  background: var(--color-primary);
  color: #fff;
}

.app-btn--primary:hover:not(:disabled) {
  background: var(--color-primary-hover);
}

.app-btn--secondary {
  background: var(--color-hover);
  color: var(--color-text);
}

.app-btn--secondary:hover:not(:disabled) {
  background: var(--color-border);
}

.app-btn--ghost {
  background: transparent;
  color: var(--color-text);
}

.app-btn--ghost:hover:not(:disabled) {
  background: var(--color-hover);
}

.app-btn--danger {
  background: var(--color-danger);
  color: #fff;
}

.app-btn--danger:hover:not(:disabled) {
  opacity: 0.9;
}

.app-btn--loading {
  position: relative;
  color: transparent;
}

.app-btn--loading::after {
  content: "";
  position: absolute;
  width: 16px;
  height: 16px;
  border: 2px solid currentColor;
  border-right-color: transparent;
  border-radius: 50%;
  animation: spin 0.6s linear infinite;
}

@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}
</style>
