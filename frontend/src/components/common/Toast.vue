<script setup lang="ts">
import { ref, watch } from "vue";

const props = defineProps<{
  message: string;
  duration?: number;
}>();

const emit = defineEmits<{
  dismiss: [];
}>();

const visible = ref(true);

watch(
  () => props.message,
  () => {
    visible.value = true;
    if (props.duration) {
      setTimeout(() => {
        visible.value = false;
        emit("dismiss");
      }, props.duration);
    }
  },
  { immediate: true },
);
</script>

<template>
  <Transition name="toast">
    <div v-if="visible" class="toast" @click="emit('dismiss')">
      {{ message }}
    </div>
  </Transition>
</template>

<style scoped>
.toast {
  position: fixed;
  bottom: 1.5rem;
  right: 1.5rem;
  background: var(--color-text);
  color: var(--color-bg);
  padding: 0.75rem 1.25rem;
  border-radius: 8px;
  font-size: 0.9rem;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
  cursor: pointer;
  z-index: 10000;
}

.toast-enter-active,
.toast-leave-active {
  transition: all 0.3s ease;
}

.toast-enter-from,
.toast-leave-to {
  opacity: 0;
  transform: translateY(1rem);
}
</style>
