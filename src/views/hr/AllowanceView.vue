<script setup lang="ts">
import { ref } from "vue";
import {
  WalletCards,
  Plus,
  FileText,
} from "lucide-vue-next";

import AllowanceTable from "@/components/hr/AllowanceTable.vue";

const allowanceTable = ref<InstanceType<typeof AllowanceTable> | null>(null);

function addAllowance() {
  allowanceTable.value?.openCreateModal();
}

function openReports() {
  window.location.href = "/hr/reports";
}
</script>

<template>
  <div class="space-y-6">
    <!-- HEADER -->
    <div
      class="flex flex-col justify-between gap-4 sm:flex-row sm:items-center"
    >
      <div>
        <div class="flex items-center gap-2">
          <WalletCards
            :size="24"
            class="text-slate-600"
          />

          <h1 class="text-2xl font-bold text-slate-800">
            Master Tunjangan
          </h1>
        </div>

        <p class="mt-1 text-sm text-slate-500">
          Kelola jenis tunjangan yang digunakan dalam skema gaji
          karyawan Home Custom Indonesia.
        </p>
      </div>

      <div class="flex flex-wrap items-center gap-2">
        <!-- LAPORAN -->
        <button
          type="button"
          @click="openReports"
          class="flex h-10 items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 text-sm font-medium text-slate-600 transition hover:bg-slate-50"
        >
          <FileText :size="16" />
          Laporan HR
        </button>

        <!-- TAMBAH -->
        <button
          type="button"
          @click="addAllowance"
          class="flex h-10 items-center gap-2 rounded-lg bg-slate-800 px-4 text-sm font-semibold text-white transition hover:bg-slate-700"
        >
          <Plus :size="17" />
          Tambah Tunjangan
        </button>
      </div>
    </div>

    <!-- TABLE -->
    <AllowanceTable ref="allowanceTable" />
  </div>
</template>