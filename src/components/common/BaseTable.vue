
<script setup lang="ts">
import { computed } from "vue";
import { LoaderCircle, Database } from "lucide-vue-next";

export interface TableColumn {
  key: string;
  label: string;
  align?: "left" | "center" | "right";
  width?: string;
  sortable?: boolean;
}

const props = withDefaults(
  defineProps<{
    columns: TableColumn[];
    data: Record<string, any>[];
    loading?: boolean;
    emptyText?: string;
    showNumber?: boolean;
    startNumber?: number;
    rowKey?: string;
    striped?: boolean;
    hoverable?: boolean;
    compact?: boolean;
  }>(),
  {
    loading: false,
    emptyText: "Belum ada data yang tersedia.",
    showNumber: true,
    startNumber: 1,
    rowKey: "id",
    striped: false,
    hoverable: true,
    compact: false,
  }
);

const tableColumns = computed(() => {
  return props.showNumber
    ? [
        {
          key: "__number",
          label: "No.",
          align: "center" as const,
          width: "60px",
        },
        ...props.columns,
      ]
    : props.columns;
});

function getAlignment(align?: string) {
  if (align === "center") return "text-center";
  if (align === "right") return "text-right";
  return "text-left";
}

function getCellValue(row: Record<string, any>, key: string) {
  if (key === "__number") return "";

  return key.split(".").reduce((value, part) => {
    return value?.[part];
  }, row as any);
}

function getRowKey(row: Record<string, any>, index: number) {
  return row[props.rowKey] ?? index;
}
</script>

<template>
  <div class="w-full overflow-hidden rounded-xl border border-slate-200 bg-white">

    <!-- TABLE WRAPPER -->
    <div class="w-full overflow-x-auto">
      <table class="w-full border-collapse text-sm">

        <!-- HEADER -->
        <thead class="bg-slate-50">
          <tr>
            <th
              v-for="column in tableColumns"
              :key="column.key"
              :style="{ width: column.width }"
              class="whitespace-nowrap border-b border-slate-200 px-4 text-[11px] font-semibold uppercase tracking-wide text-slate-500"
              :class="[
                getAlignment(column.align),
                compact ? 'py-2.5' : 'py-3.5'
              ]"
            >
              {{ column.label }}
            </th>

            <th
              v-if="$slots.actions"
              class="whitespace-nowrap border-b border-slate-200 px-4 py-3.5 text-right text-[11px] font-semibold uppercase tracking-wide text-slate-500"
            >
              Aksi
            </th>
          </tr>
        </thead>

        <!-- BODY -->
        <tbody v-if="!loading && data.length > 0">
          <tr
            v-for="(row, index) in data"
            :key="getRowKey(row, index)"
            class="border-b border-slate-100 last:border-0"
            :class="{
              'hover:bg-slate-50 transition-colors': hoverable,
              'even:bg-slate-50/50': striped,
            }"
          >
            <td
              v-for="column in tableColumns"
              :key="column.key"
              class="px-4 text-xs text-slate-600"
              :class="[
                getAlignment(column.align),
                compact ? 'py-2.5' : 'py-3.5'
              ]"
            >
              <!-- NUMBER -->
              <span v-if="column.key === '__number'">
                {{ startNumber + index }}
              </span>

              <!-- CUSTOM SLOT -->
              <slot
                v-else
                :name="`cell-${column.key}`"
                :row="row"
                :value="getCellValue(row, column.key)"
                :index="index"
              >
                {{ getCellValue(row, column.key) ?? "-" }}
              </slot>
            </td>

            <!-- ACTIONS -->
            <td
              v-if="$slots.actions"
              class="whitespace-nowrap px-4 py-3 text-right"
            >
              <slot
                name="actions"
                :row="row"
                :index="index"
              />
            </td>
          </tr>
        </tbody>

        <!-- LOADING -->
        <tbody v-else-if="loading">
          <tr>
            <td
              :colspan="tableColumns.length + ($slots.actions ? 1 : 0)"
              class="px-4 py-12 text-center"
            >
              <div class="flex flex-col items-center gap-2 text-slate-400">
                <LoaderCircle
                  :size="24"
                  class="animate-spin text-blue-500"
                />
                <span class="text-xs">
                  Memuat data...
                </span>
              </div>
            </td>
          </tr>
        </tbody>

        <!-- EMPTY -->
        <tbody v-else>
          <tr>
            <td
              :colspan="tableColumns.length + ($slots.actions ? 1 : 0)"
              class="px-4 py-12 text-center"
            >
              <div class="flex flex-col items-center gap-2">
                <Database
                  :size="28"
                  class="text-slate-300"
                />

                <p class="text-xs font-medium text-slate-600">
                  {{ emptyText }}
                </p>

                <p class="text-[10px] text-slate-400">
                  Data akan muncul setelah tersedia.
                </p>
              </div>
            </td>
          </tr>
        </tbody>

      </table>
    </div>

    <!-- FOOTER -->
    <div
      v-if="$slots.footer"
      class="border-t border-slate-100"
    >
      <slot name="footer" />
    </div>

  </div>
</template>
