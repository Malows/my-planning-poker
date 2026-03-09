<script setup lang="ts">
import { useId } from "vue";

defineProps<{
  label?: string;
  placeholder?: string;
  required?: boolean;
  maxlength?: number | string;
}>();

const model = defineModel<string>();

const inputId = useId();
</script>

<template>
  <label v-if="label" :for="inputId" class="label">
    {{ label }}
  </label>
  <input
    :id="inputId"
    v-model="model"
    type="text"
    class="input"
    :placeholder="placeholder"
    :maxlength="maxlength"
    :required="required"
  />
</template>
