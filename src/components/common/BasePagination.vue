
<script setup lang="ts">
import { ChevronLeft, ChevronRight } from "lucide-vue-next";

const props = withDefaults(
  defineProps<{
    currentPage: number;
    totalPages: number;
    total?: number;
    perPage?: number;
  }>(),
  {
    total: 0,
    perPage: 20,
  }
);

const emit = defineEmits<{
  "update:currentPage": [value: number];
}>();

function changePage(page: number) {
  if (page < 1 || page > props.totalPages) return;
  emit("update:currentPage", page);
}
</script>

<template>
  <div class="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 px-4 py-3">
    <p class="text-xs text-slate-500">
      Total {{ total.toLocaleString("id-ID") }} data
    </p>

    <div class="flex items-center gap-2">
      <button
        type="button"
        :disabled="currentPage <= 1"
        @click="changePage(currentPage - 1)"
        class="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-600 disabled:opacity-40"
      >
        <ChevronLeft :size="16" />
      </button>

      <span class="text-xs font-medium text-slate-700">
        {{ currentPage }} / {{ Math.max(totalPages, 1) }}
      </span>

      <button
        type="button"
        :disabled="currentPage >= totalPages"
        @click="changePage(currentPage + 1)"
        class="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-600 disabled:opacity-40"
      >
        <ChevronRight :size="16" />
      </button>
    </div>
  </div>
</template>
