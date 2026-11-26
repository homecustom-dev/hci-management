<script setup lang="ts">
interface SelectOption {
  value: string | number;
  label: string;
}

withDefaults(
  defineProps<{
    modelValue: string | number | null;
    options: SelectOption[];
    label?: string;
    placeholder?: string;
    disabled?: boolean;
  }>(),
  {
    placeholder: "",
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

    <select
      :value="modelValue ?? ''"
      :disabled="disabled"
      @change="
        emit(
          'update:modelValue',
          ($event.target as HTMLSelectElement).value
        )
      "
      class="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-700 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 disabled:bg-slate-100"
    >
      <option v-if="placeholder" value="">
        {{ placeholder }}
      </option>

      <option
        v-for="option in options"
        :key="option.value"
        :value="option.value"
      >
        {{ option.label }}
      </option>
    </select>
  </div>
</template>