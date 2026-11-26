<script setup lang="ts">
withDefaults(
  defineProps<{
    type?: "button" | "submit" | "reset";
    variant?: "primary" | "secondary" | "danger" | "outline";
    disabled?: boolean;
    loading?: boolean;
  }>(),
  {
    type: "button",
    variant: "primary",
    disabled: false,
    loading: false,
  }
);

defineEmits<{
  click: [];
}>();
</script>

<template>
  <button
    :type="type"
    :disabled="disabled || loading"
    @click="$emit('click')"
    class="inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-all duration-150 disabled:cursor-not-allowed disabled:opacity-50"
    :class="{
      /* PRIMARY */
      'bg-slate-800 text-white hover:bg-slate-700':
        variant === 'primary',

      /* SECONDARY */
      'bg-slate-100 text-slate-700 hover:bg-slate-200':
        variant === 'secondary',

      /* DANGER */
      'bg-red-600 text-white hover:bg-red-700':
        variant === 'danger',

      /* OUTLINE */
      'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50':
        variant === 'outline',
    }"
  >
    <span
      v-if="loading"
      class="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent"
    />

    <slot />
  </button>
</template>