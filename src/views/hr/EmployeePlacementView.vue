<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import { useRouter } from "vue-router";
import {
  MapPin,
  Plus,
  FileText,
  Search,
} from "lucide-vue-next";

import api from "@/services/api";

import BaseButton from "@/components/common/BaseButton.vue";
import BaseSelect from "@/components/common/BaseSelect.vue";
import BaseDeleteModal from "@/components/common/BaseDeleteModal.vue";

import EmployeePlacementTable from "@/components/hr/EmployeePlacementTable.vue";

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

const router = useRouter();

const placements = ref<Placement[]>([]);
const loading = ref(false);

const showDeleteModal = ref(false);
const deletingPlacement = ref<Placement | null>(null);
const deleting = ref(false);

const search = ref("");
const filterArea = ref<number | null>(null);
const filterStatus = ref<"all" | "active" | "inactive">("all");

/* =========================================================
   OPTIONS
========================================================= */

const areaOptions = computed(() => [
  {
    value: "",
    label: "Semua Area",
  },

  ...areas.value.map((area) => ({
    value: area.id,
    label: area.name,
  })),
]);

const statusOptions = [
  {
    value: "all",
    label: "Semua Status",
  },
  {
    value: "active",
    label: "Aktif",
  },
  {
    value: "inactive",
    label: "Selesai",
  },
];

/* =========================================================
   MASTER DATA
========================================================= */

const areas = ref<Area[]>([]);

async function loadAreas() {
  try {
    const response = await api.get("/organization/areas");

    areas.value = response.data?.data ?? [];
  } catch (error) {
    console.error("Gagal memuat area:", error);
  }
}

/* =========================================================
   LOAD PLACEMENTS
========================================================= */

async function loadPlacements() {
  loading.value = true;

  try {
    const params: Record<string, unknown> = {};

    if (search.value.trim()) {
      params.search = search.value.trim();
    }

    if (filterArea.value !== null) {
      params.area_id = filterArea.value;
    }

    if (filterStatus.value !== "all") {
      params.status = filterStatus.value;
    }

    const response = await api.get(
      "/employee-placement-histories",
      {
        params,
      }
    );

    placements.value = response.data?.data ?? [];
  } catch (error: any) {
    console.error(
      "Gagal memuat penempatan:",
      error
    );

    console.error(
      "Response:",
      error?.response?.data
    );

    alert(
      error?.response?.data?.message ||
        "Gagal memuat data penempatan karyawan."
    );
  } finally {
    loading.value = false;
  }
}

/* =========================================================
   TAMBAH
========================================================= */

function addPlacement() {
  router.push("/hr/placements/new");
}

/* =========================================================
   EDIT
========================================================= */

function openEdit(placement: Placement) {
  router.push(
    `/hr/placements/${placement.id}/edit`
  );
}

/* =========================================================
   REPORT
========================================================= */

function openReports() {
  // Belum ada route laporan penempatan.
  // Jangan diarahkan ke route yang belum dibuat.
  alert("Fitur laporan penempatan belum tersedia.");
}

/* =========================================================
   DELETE
========================================================= */

function openDelete(placement: Placement) {
  deletingPlacement.value = placement;
  showDeleteModal.value = true;
}

function closeDelete() {
  if (deleting.value) {
    return;
  }

  showDeleteModal.value = false;
  deletingPlacement.value = null;
}

async function handleDelete() {
  if (!deletingPlacement.value?.id) {
    return;
  }

  if (deleting.value) {
    return;
  }

  deleting.value = true;

  try {
    await api.delete(
      `/employee-placement-histories/${deletingPlacement.value.id}`
    );

    showDeleteModal.value = false;
    deletingPlacement.value = null;

    await loadPlacements();
  } catch (error: any) {
    console.error(
      "Gagal menghapus penempatan:",
      error
    );

    alert(
      error?.response?.data?.message ||
        "Gagal menghapus riwayat penempatan."
    );
  } finally {
    deleting.value = false;
  }
}

/* =========================================================
   INITIAL LOAD
========================================================= */

async function loadInitialData() {
  try {
    await Promise.all([
      loadAreas(),
      loadPlacements(),
    ]);
  } catch (error) {
    console.error(
      "Gagal memuat data penempatan:",
      error
    );
  }
}

onMounted(() => {
  loadInitialData();
});
</script>

<template>
  <div class="space-y-6">

    <!-- HEADER -->
    <div
      class="flex flex-col justify-between gap-4 sm:flex-row sm:items-center"
    >
      <div>
        <div class="flex items-center gap-2">

          <MapPin
            :size="24"
            class="text-slate-600"
          />

          <h1 class="text-2xl font-bold text-slate-800">
            Penempatan Karyawan
          </h1>

        </div>

        <p class="mt-1 text-sm text-slate-500">
          Kelola penempatan area, cabang, dan riwayat penempatan karyawan.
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
          Laporan Penempatan
        </button>

        <!-- TAMBAH -->
        <button
          type="button"
          @click="addPlacement"
          class="flex h-10 items-center gap-2 rounded-lg bg-slate-800 px-4 text-sm font-semibold text-white transition hover:bg-slate-700"
        >
          <Plus :size="17" />
          Tambah Penempatan
        </button>

      </div>
    </div>

    <!-- FILTER -->
    <div
      class="rounded-xl border border-slate-200 bg-white p-4"
    >
      <div
        class="grid grid-cols-1 gap-3 md:grid-cols-[minmax(0,1fr)_220px_180px_auto]"
      >

        <!-- SEARCH -->
        <div class="relative">

          <Search
            :size="17"
            class="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
          />

          <input
            v-model="search"
            type="text"
            placeholder="Cari nama karyawan..."
            class="w-full rounded-lg border border-slate-300 bg-white py-2.5 pl-10 pr-3 text-sm outline-none transition focus:border-slate-500 focus:ring-1 focus:ring-slate-500"
            @keyup.enter="loadPlacements"
          />

        </div>

        <!-- AREA -->
        <BaseSelect
          v-model="filterArea"
          placeholder="Semua Area"
          :options="areaOptions"
        />

        <!-- STATUS -->
        <BaseSelect
          v-model="filterStatus"
          placeholder="Semua Status"
          :options="statusOptions"
        />

        <!-- CARI -->
        <BaseButton
          type="button"
          variant="secondary"
          :disabled="loading"
          @click="loadPlacements"
        >
          <Search :size="16" />
          Cari
        </BaseButton>

      </div>
    </div>

    <!-- TABLE -->
    <EmployeePlacementTable
      :placements="placements"
      :loading="loading"
      @edit="openEdit"
      @delete="openDelete"
    />

    <!-- DELETE MODAL -->
    <BaseDeleteModal
      :show="showDeleteModal"
      title="Hapus Riwayat Penempatan"
      description="Apakah Anda yakin ingin menghapus riwayat penempatan karyawan berikut?"
      :item-name="
        deletingPlacement?.employee?.name || ''
      "
      :item-code="
        deletingPlacement?.branch?.name ||
        deletingPlacement?.area?.name ||
        ''
      "
      :loading="deleting"
      confirm-text="Hapus"
      @close="closeDelete"
      @confirm="handleDelete"
    />

  </div>
</template>