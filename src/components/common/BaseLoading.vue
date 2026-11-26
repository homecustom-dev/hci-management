<script setup lang="ts">
withDefaults(
  defineProps<{
    text?: string;
  }>(),
  {
    text: "Memuat data...",
  }
);
</script>

<template>
  <div class="flex items-center justify-center gap-3 py-10 text-sm text-slate-500">
    <div class="h-5 w-5 animate-spin rounded-full border-2 border-blue-600 border-t-transparent" />
    {{ text }}
  </div>
</template>