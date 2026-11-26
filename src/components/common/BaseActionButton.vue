<script setup lang="ts">
withDefaults(
  defineProps<{
    variant?: "default" | "primary" | "danger" | "success";
    title?: string;
    disabled?: boolean;
  }>(),
  {
    variant: "default",
    title: "",
    disabled: false,
  }
);

defineEmits<{
  click: [];
}>();
</script>

<template>
  <button
    type="button"
    :title="title"
    :disabled="disabled"
    @click="$emit('click')"
    class="inline-flex h-9 w-9 items-center justify-center rounded-lg border transition-all duration-150 disabled:cursor-not-allowed disabled:opacity-50"
    :class="{
      'border-slate-200 bg-white text-slate-600 hover:bg-slate-100 hover:text-slate-800':
        variant === 'default',

      'border-blue-200 bg-blue-50 text-blue-600 hover:bg-blue-100':
        variant === 'primary',

      'border-red-100 bg-white text-red-600 hover:bg-red-50':
        variant === 'danger',

      'border-emerald-200 bg-emerald-50 text-emerald-600 hover:bg-emerald-100':
        variant === 'success',
    }"
  >
    <slot />
  </button>
</template>