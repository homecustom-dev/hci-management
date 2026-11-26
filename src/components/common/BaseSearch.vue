<script setup lang="ts">
import { Search, X } from "lucide-vue-next";

withDefaults(
  defineProps<{
    modelValue: string;
    placeholder?: string;
  }>(),
  {
    placeholder: "Cari data...",
  }
);

const emit = defineEmits<{
  "update:modelValue": [value: string];
}>();
</script>

<template>
  <div class="relative w-full">
    <Search
      :size="17"
      class="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
    />

    <input
      :value="modelValue"
      :placeholder="placeholder"
      @input="emit('update:modelValue', ($event.target as HTMLInputElement).value)"
      class="h-10 w-full rounded-lg border border-slate-200 bg-white pl-10 pr-10 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
    />

    <button
      v-if="modelValue"
      type="button"
      @click="emit('update:modelValue', '')"
      class="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
    >
      <X :size="16" />
    </button>
  </div>
</template>
