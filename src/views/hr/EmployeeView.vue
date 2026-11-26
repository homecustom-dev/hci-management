
<script setup lang="ts">
import { useRouter } from "vue-router";
import { Users, UserPlus, FileText } from "lucide-vue-next";
import EmployeeTable from "@/components/hr/EmployeeTable.vue";

const router = useRouter();

function addEmployee() {
  router.push("/hr/employees/new");
}

function openReports() {
  router.push("/hr/reports");
}
</script>

<template>
  <div class="space-y-6">

    <!-- HEADER -->
    <div class="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
      <div>
        <div class="flex items-center gap-2">
          <Users :size="24" class="text-slate-600" />
          <h1 class="text-2xl font-bold text-slate-800">
            Manajemen Karyawan
          </h1>
        </div>

        <p class="mt-1 text-sm text-slate-500">
          Kelola data personalia dan informasi kepegawaian Home Custom Indonesia.
        </p>
      </div>

      <div class="flex flex-wrap items-center gap-2">
        <button
          type="button"
          @click="openReports"
          class="flex h-10 items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 text-sm font-medium text-slate-600 transition hover:bg-slate-50"
        >
          <FileText :size="16" />
          Laporan HR
        </button>

        <button
          type="button"
          @click="addEmployee"
          class="flex h-10 items-center gap-2 rounded-lg bg-slate-800 px-4 text-sm font-semibold text-white transition hover:bg-slate-700"
        >
          <UserPlus :size="17" />
          Tambah Karyawan
        </button>
      </div>
    </div>

    <!-- EMPLOYEE TABLE -->
    <EmployeeTable />

  </div>
</template>
