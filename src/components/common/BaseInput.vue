<script setup lang="ts">
withDefaults(
  defineProps<{
    modelValue: string | number;
    label?: string;
    placeholder?: string;
    type?: string;
    disabled?: boolean;
    error?: string;
  }>(),
  {
    type: "text",
    disabled: false,
  }
);

const emit = defineEmits<{
  "update:modelValue": [value: string];
}>();
</script>

<template>
  <div class="w-full space-y-1.5">
    <label v-if="label" class="text-sm font-medium text-slate-700">
      {{ label }}
    </label>

    <input
      :value="modelValue"
      :type="type"
      :placeholder="placeholder"
      :disabled="disabled"
      @input="emit('update:modelValue', ($event.target as HTMLInputElement).value)"
      class="h-10 w-full rounded-lg border border-slate-200 px-3 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100 disabled:bg-slate-100"
      :class="{ 'border-red-500': error }"
    />

    <p v-if="error" class="text-xs text-red-500">
      {{ error }}
    </p>
  </div>
</template>