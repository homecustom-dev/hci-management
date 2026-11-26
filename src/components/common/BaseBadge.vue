<script setup lang="ts">
withDefaults(
  defineProps<{
    variant?: "success" | "warning" | "danger" | "info" | "neutral";
  }>(),
  {
    variant: "neutral",
  }
);
</script>

<template>
  <span
    class="inline-flex rounded-full px-2.5 py-1 text-xs font-medium"
    :class="{
      'bg-green-100 text-green-700': variant === 'success',
      'bg-yellow-100 text-yellow-700': variant === 'warning',
      'bg-red-100 text-red-700': variant === 'danger',
      'bg-blue-100 text-blue-700': variant === 'info',
      'bg-slate-100 text-slate-600': variant === 'neutral',
    }"
  >
    <slot />
  </span>
</template>