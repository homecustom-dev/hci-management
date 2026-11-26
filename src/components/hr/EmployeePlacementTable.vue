<script setup lang="ts">
import {
  Edit,
  Trash2,
  MapPin,
  Building2,
  User,
  CalendarDays,
} from "lucide-vue-next";

import BaseActionButton from "@/components/common/BaseActionButton.vue";

interface Employee {
  id: number;
  name: string;
}

interface Area {
  id: number;
  name: string;
}

interface Branch {
  id: number;
  name: string;
  area_id?: number | null;
}

interface Placement {
  id: number;
  employee_id: number;
  area_id: number | null;
  branch_id: number | null;
  start_date: string;
  end_date: string | null;
  notes: string | null;

  employee?: Employee;
  area?: Area | null;
  branch?: Branch | null;
}

const props = withDefaults(
  defineProps<{
    placements: Placement[];
    loading?: boolean;
  }>(),
  {
    loading: false,
  }
);

const emit = defineEmits<{
  edit: [placement: Placement];
  delete: [placement: Placement];
}>();

function formatDate(date: string | null) {
  if (!date) {
    return "-";
  }

  const value = new Date(date);

  if (Number.isNaN(value.getTime())) {
    return date;
  }

  return value.toLocaleDateString("id-ID", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}
</script>

<template>
  <div
    class="overflow-hidden rounded-xl border border-slate-200 bg-white"
  >

    <!-- HEADER -->
    <div
      class="flex items-center justify-between border-b border-slate-200 px-5 py-4"
    >
      <div>
        <h2 class="text-sm font-semibold text-slate-800">
          Riwayat Penempatan Karyawan
        </h2>

        <p class="mt-1 text-xs text-slate-500">
          Daftar area dan cabang penempatan karyawan.
        </p>
      </div>

      <div
        class="rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-medium text-slate-600"
      >
        {{ placements.length }} Data
      </div>
    </div>

    <!-- LOADING -->
    <div
      v-if="loading"
      class="flex flex-col items-center justify-center px-6 py-12"
    >
      <div
        class="h-7 w-7 animate-spin rounded-full border-2 border-slate-300 border-t-slate-800"
      />

      <p class="mt-3 text-sm text-slate-500">
        Memuat data penempatan...
      </p>
    </div>

    <!-- EMPTY -->
    <div
      v-else-if="placements.length === 0"
      class="flex flex-col items-center justify-center px-6 py-14 text-center"
    >
      <div
        class="flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-400"
      >
        <MapPin :size="22" />
      </div>

      <h3 class="mt-4 text-sm font-semibold text-slate-700">
        Belum ada data penempatan
      </h3>

      <p class="mt-1 max-w-md text-xs leading-5 text-slate-500">
        Data penempatan karyawan akan muncul di sini setelah ditambahkan.
      </p>
    </div>

    <!-- TABLE -->
    <div
      v-else
      class="overflow-x-auto"
    >
      <table class="w-full min-w-[950px] text-left">

        <thead>
          <tr class="border-b border-slate-200 bg-slate-50">

            <th
              class="px-5 py-3 text-xs font-semibold uppercase tracking-wide text-slate-500"
            >
              Karyawan
            </th>

            <th
              class="px-5 py-3 text-xs font-semibold uppercase tracking-wide text-slate-500"
            >
              Area
            </th>

            <th
              class="px-5 py-3 text-xs font-semibold uppercase tracking-wide text-slate-500"
            >
              Cabang
            </th>

            <th
              class="px-5 py-3 text-xs font-semibold uppercase tracking-wide text-slate-500"
            >
              Mulai
            </th>

            <th
              class="px-5 py-3 text-xs font-semibold uppercase tracking-wide text-slate-500"
            >
              Selesai
            </th>

            <th
              class="px-5 py-3 text-xs font-semibold uppercase tracking-wide text-slate-500"
            >
              Status
            </th>

            <th
              class="px-5 py-3 text-right text-xs font-semibold uppercase tracking-wide text-slate-500"
            >
              Aksi
            </th>

          </tr>
        </thead>

        <tbody class="divide-y divide-slate-100">

          <tr
            v-for="placement in placements"
            :key="placement.id"
            class="transition hover:bg-slate-50"
          >

            <!-- KARYAWAN -->
            <td class="px-5 py-4">

              <div class="flex items-center gap-3">

                <div
                  class="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-500"
                >
                  <User :size="16" />
                </div>

                <div>
                  <p class="text-sm font-semibold text-slate-800">
                    {{ placement.employee?.name || "-" }}
                  </p>

                  <p class="mt-0.5 text-xs text-slate-400">
                    ID: {{ placement.employee_id }}
                  </p>
                </div>

              </div>

            </td>

            <!-- AREA -->
            <td class="px-5 py-4">

              <div class="flex items-center gap-2">

                <MapPin
                  :size="15"
                  class="text-slate-400"
                />

                <span class="text-sm text-slate-700">
                  {{ placement.area?.name || "-" }}
                </span>

              </div>

            </td>

            <!-- CABANG -->
            <td class="px-5 py-4">

              <div class="flex items-center gap-2">

                <Building2
                  :size="15"
                  class="text-slate-400"
                />

                <span class="text-sm text-slate-700">
                  {{ placement.branch?.name || "-" }}
                </span>

              </div>

            </td>

            <!-- MULAI -->
            <td class="px-5 py-4">

              <div class="flex items-center gap-2">

                <CalendarDays
                  :size="15"
                  class="text-slate-400"
                />

                <span class="text-sm text-slate-700">
                  {{ formatDate(placement.start_date) }}
                </span>

              </div>

            </td>

            <!-- SELESAI -->
            <td class="px-5 py-4">

              <span class="text-sm text-slate-600">
                {{ formatDate(placement.end_date) }}
              </span>

            </td>

            <!-- STATUS -->
            <td class="px-5 py-4">

              <span
                v-if="!placement.end_date"
                class="inline-flex items-center rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700"
              >
                Aktif
              </span>

              <span
                v-else
                class="inline-flex items-center rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600"
              >
                Selesai
              </span>

            </td>

            <!-- AKSI -->
            <td class="px-5 py-4">

              <div class="flex justify-end gap-2">

                <BaseActionButton
                  variant="primary"
                  title="Edit penempatan"
                  @click="emit('edit', placement)"
                >
                  <Edit :size="15" />
                </BaseActionButton>

                <BaseActionButton
                  variant="danger"
                  title="Hapus penempatan"
                  @click="emit('delete', placement)"
                >
                  <Trash2 :size="15" />
                </BaseActionButton>

              </div>

            </td>

          </tr>

        </tbody>

      </table>
    </div>

  </div>
</template>