<script setup lang="ts">
withDefaults(
  defineProps<{
    title?: string;
    description?: string;
  }>(),
  {
    title: "Data belum tersedia",
    description: "Belum ada data yang dapat ditampilkan.",
  }
);
</script>

<template>
  <div class="py-12 text-center">
    <div class="mb-2 text-sm font-semibold text-slate-700">
      {{ title }}
    </div>
    <p class="text-sm text-slate-500">
      {{ description }}
    </p>
    <slot />
  </div>
</template>