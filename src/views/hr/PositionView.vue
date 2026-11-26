<script setup lang="ts">
import { ref } from "vue";
import {
  BriefcaseBusiness,
  Plus,
  FileText,
} from "lucide-vue-next";

import PositionTable from "@/components/hr/PositionTable.vue";

const positionTable = ref<InstanceType<typeof PositionTable> | null>(null);

function addPosition() {
  positionTable.value?.openCreateModal();
}

function openReports() {
  // sementara arahkan ke laporan HR
  window.location.href = "/hr/reports";
}
</script>

<template>
  <div class="space-y-6">

    <!-- HEADER -->
    <div
      class="flex flex-col justify-between gap-4 sm:flex-row sm:items-center"
    >

      <!-- TITLE -->
      <div>

        <div class="flex items-center gap-2">

          <BriefcaseBusiness
            :size="24"
            class="text-slate-600"
          />

          <h1 class="text-2xl font-bold text-slate-800">
            Manajemen Jabatan
          </h1>

        </div>

        <p class="mt-1 text-sm text-slate-500">
          Kelola data jabatan, posisi, dan struktur gaji karyawan Home Custom Indonesia.
        </p>

      </div>

      <!-- ACTION -->
      <div
        class="flex flex-wrap items-center gap-2"
      >

        <!-- LAPORAN -->
        <button
          type="button"
          @click="openReports"
          class="flex h-10 items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 text-sm font-medium text-slate-600 transition hover:bg-slate-50"
        >

          <FileText :size="16" />

          Laporan HR

        </button>

        <!-- TAMBAH JABATAN -->
        <button
          type="button"
          @click="addPosition"
          class="flex h-10 items-center gap-2 rounded-lg bg-slate-800 px-4 text-sm font-semibold text-white transition hover:bg-slate-700"
        >

          <Plus :size="17" />

          Tambah Jabatan

        </button>

      </div>

    </div>

    <!-- POSITION TABLE -->
    <PositionTable ref="positionTable" />

  </div>
</template>