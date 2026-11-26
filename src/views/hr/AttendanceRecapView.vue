<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import { Search, RefreshCw, Eye, X } from "lucide-vue-next";
import api from "@/services/api";
import BaseButton from "@/components/common/BaseButton.vue";
import BaseActionButton from "@/components/common/BaseActionButton.vue";

interface RecapItem {
  employee_id: number;
  employee_number: string;
  employee_name: string;
  position?: string;
  area?: string;
  area_id?: number;
  branch?: string;
  branch_id?: number;

  present: number;
  late: number;
  izin: number;
  sick: number;
  wfh: number;
  dinas: number;
  cuti: number;
  alpa: number;
  holiday: number;
  total: number;
}

interface AttendanceRecord {
  id: number;
  attendance_date: string;
  status: string;

  check_in_at?: string | null;
  check_out_at?: string | null;

  check_in_latitude?: number | null;
  check_in_longitude?: number | null;

  check_out_latitude?: number | null;
  check_out_longitude?: number | null;

  notes?: string | null;

  work_schedule?: {
    shift?: {
      name?: string;
      start_time?: string;
      end_time?: string;
    };
  };
}

const loading = ref(false);

const data = ref<RecapItem[]>([]);

const startDate = ref("");
const endDate = ref("");

const search = ref("");
const status = ref("");

const selectedEmployee = ref<any>(null);
const employeeDetail = ref<AttendanceRecord[]>([]);
const employeeSummary = ref<any>(null);

const showDetail = ref(false);
const detailLoading = ref(false);

const stats = ref({
  total_records: 0,
  present: 0,
  late: 0,
  izin: 0,
  sick: 0,
  wfh: 0,
  dinas: 0,
  cuti: 0,
  alpa: 0,
  holiday: 0,
});

const statusOptions = [
  {
    value: "",
    label: "Semua Status",
  },
  {
    value: "present",
    label: "Hadir",
  },
  {
    value: "late",
    label: "Terlambat",
  },
  {
    value: "izin",
    label: "Izin",
  },
  {
    value: "sick",
    label: "Sakit",
  },
  {
    value: "wfh",
    label: "WFH",
  },
  {
    value: "dinas",
    label: "Dinas",
  },
  {
    value: "cuti",
    label: "Cuti",
  },
  {
    value: "alpa",
    label: "Alpa",
  },
  {
    value: "holiday",
    label: "Libur",
  },
];

function formatDate(date: string) {
  if (!date) return "-";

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

function formatDateTime(value?: string | null) {
  if (!value) return "-";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return date.toLocaleString("id-ID", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function statusLabel(value: string) {
  const labels: Record<string, string> = {
    present: "Hadir",
    late: "Terlambat",
    izin: "Izin",
    sick: "Sakit",
    wfh: "WFH",
    dinas: "Dinas",
    cuti: "Cuti",
    alpa: "Alpa",
    holiday: "Libur",
  };

  return labels[value] ?? value;
}

function statusClass(value: string) {
  const classes: Record<string, string> = {
    present:
      "bg-emerald-50 text-emerald-700 border border-emerald-100",
    late:
      "bg-amber-50 text-amber-700 border border-amber-100",
    izin:
      "bg-blue-50 text-blue-700 border border-blue-100",
    sick:
      "bg-purple-50 text-purple-700 border border-purple-100",
    wfh:
      "bg-cyan-50 text-cyan-700 border border-cyan-100",
    dinas:
      "bg-indigo-50 text-indigo-700 border border-indigo-100",
    cuti:
      "bg-sky-50 text-sky-700 border border-sky-100",
    alpa:
      "bg-red-50 text-red-700 border border-red-100",
    holiday:
      "bg-slate-100 text-slate-600 border border-slate-200",
  };

  return classes[value] ?? "bg-slate-100 text-slate-600";
}

async function loadData() {
  loading.value = true;

  try {
    const response = await api.get("/attendance/recap", {
      params: {
        start_date: startDate.value || undefined,
        end_date: endDate.value || undefined,
        search: search.value || undefined,
        status: status.value || undefined,
      },
    });

    data.value = response.data.data ?? [];

    stats.value = {
      total_records: response.data.stats?.total_records ?? 0,
      present: response.data.stats?.present ?? 0,
      late: response.data.stats?.late ?? 0,
      izin: response.data.stats?.izin ?? 0,
      sick: response.data.stats?.sick ?? 0,
      wfh: response.data.stats?.wfh ?? 0,
      dinas: response.data.stats?.dinas ?? 0,
      cuti: response.data.stats?.cuti ?? 0,
      alpa: response.data.stats?.alpa ?? 0,
      holiday: response.data.stats?.holiday ?? 0,
    };
  } catch (error: any) {
    console.error("Gagal memuat rekap absensi:", error);

    alert(
      error?.response?.data?.message ??
        "Gagal memuat rekap absensi."
    );
  } finally {
    loading.value = false;
  }
}

async function openDetail(item: RecapItem) {
  selectedEmployee.value = item;
  showDetail.value = true;
  detailLoading.value = true;
  employeeDetail.value = [];
  employeeSummary.value = null;

  try {
    const response = await api.get(
      `/attendance/recap/employee/${item.employee_id}`,
      {
        params: {
          start_date: startDate.value || undefined,
          end_date: endDate.value || undefined,
        },
      }
    );

    selectedEmployee.value = response.data.employee;
    employeeDetail.value = response.data.data ?? [];
    employeeSummary.value = response.data.summary ?? null;
  } catch (error: any) {
    console.error("Gagal memuat detail:", error);

    alert(
      error?.response?.data?.message ??
        "Gagal memuat detail absensi."
    );

    showDetail.value = false;
  } finally {
    detailLoading.value = false;
  }
}

function closeDetail() {
  showDetail.value = false;
  selectedEmployee.value = null;
  employeeDetail.value = [];
  employeeSummary.value = null;
}

function resetFilter() {
  search.value = "";
  status.value = "";

  setDefaultPeriod();

  loadData();
}

function setDefaultPeriod() {
  const now = new Date();

  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");

  startDate.value = `${year}-${month}-01`;

  const lastDay = new Date(year, now.getMonth() + 1, 0)
    .getDate();

  endDate.value =
    `${year}-${month}-${String(lastDay).padStart(2, "0")}`;
}

const totalEmployees = computed(() => data.value.length);

const attendancePercentage = computed(() => {
  if (!stats.value.total_records) return 0;

  return Math.round(
    ((stats.value.present + stats.value.late) /
      stats.value.total_records) *
      100
  );
});

onMounted(() => {
  setDefaultPeriod();
  loadData();
});
</script>

<template>
  <div class="space-y-6">

    <!-- HEADER -->
    <div class="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
      <div>
        <h1 class="text-2xl font-bold text-slate-800">
          Rekap Absensi
        </h1>

        <p class="mt-1 text-sm text-slate-500">
          Rekap kehadiran karyawan berdasarkan periode absensi.
        </p>
      </div>

      <BaseButton
        variant="secondary"
        :loading="loading"
        @click="loadData"
      >
        <RefreshCw :size="16" />
        Refresh
      </BaseButton>
    </div>

    <!-- FILTER -->
    <div class="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <div class="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-5">

        <!-- START DATE -->
        <div>
          <label class="mb-1.5 block text-xs font-medium text-slate-600">
            Dari Tanggal
          </label>

          <input
            v-model="startDate"
            type="date"
            class="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none transition focus:border-slate-400"
          />
        </div>

        <!-- END DATE -->
        <div>
          <label class="mb-1.5 block text-xs font-medium text-slate-600">
            Sampai Tanggal
          </label>

          <input
            v-model="endDate"
            type="date"
            class="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none transition focus:border-slate-400"
          />
        </div>

        <!-- SEARCH -->
        <div>
          <label class="mb-1.5 block text-xs font-medium text-slate-600">
            Karyawan
          </label>

          <div class="relative">
            <Search
              :size="16"
              class="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            />

            <input
              v-model="search"
              type="text"
              placeholder="Nama / NIK..."
              class="w-full rounded-lg border border-slate-200 py-2 pl-9 pr-3 text-sm outline-none transition focus:border-slate-400"
              @keyup.enter="loadData"
            />
          </div>
        </div>

        <!-- STATUS -->
        <div>
          <label class="mb-1.5 block text-xs font-medium text-slate-600">
            Status
          </label>

          <select
            v-model="status"
            class="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-slate-400"
          >
            <option
              v-for="option in statusOptions"
              :key="option.value"
              :value="option.value"
            >
              {{ option.label }}
            </option>
          </select>
        </div>

        <!-- BUTTON -->
        <div class="flex items-end gap-2">
          <BaseButton
            :loading="loading"
            @click="loadData"
          >
            <Search :size="16" />
            Tampilkan
          </BaseButton>

          <BaseButton
            variant="outline"
            @click="resetFilter"
          >
            Reset
          </BaseButton>
        </div>
      </div>
    </div>

    <!-- STATISTIK -->
    <div class="grid grid-cols-2 gap-4 md:grid-cols-4 lg:grid-cols-5">

      <div class="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <p class="text-xs font-medium text-slate-500">
          Karyawan
        </p>

        <p class="mt-2 text-2xl font-bold text-slate-800">
          {{ totalEmployees }}
        </p>
      </div>

      <div class="rounded-xl border border-emerald-100 bg-emerald-50 p-4">
        <p class="text-xs font-medium text-emerald-600">
          Hadir
        </p>

        <p class="mt-2 text-2xl font-bold text-emerald-700">
          {{ stats.present }}
        </p>
      </div>

      <div class="rounded-xl border border-amber-100 bg-amber-50 p-4">
        <p class="text-xs font-medium text-amber-600">
          Terlambat
        </p>

        <p class="mt-2 text-2xl font-bold text-amber-700">
          {{ stats.late }}
        </p>
      </div>

      <div class="rounded-xl border border-blue-100 bg-blue-50 p-4">
        <p class="text-xs font-medium text-blue-600">
          Izin
        </p>

        <p class="mt-2 text-2xl font-bold text-blue-700">
          {{ stats.izin }}
        </p>
      </div>

      <div class="rounded-xl border border-red-100 bg-red-50 p-4">
        <p class="text-xs font-medium text-red-600">
          Alpa
        </p>

        <p class="mt-2 text-2xl font-bold text-red-700">
          {{ stats.alpa }}
        </p>
      </div>
    </div>

    <!-- STATISTIK LAIN -->
    <div class="grid grid-cols-2 gap-4 md:grid-cols-5">

      <div class="rounded-xl border border-purple-100 bg-purple-50 p-4">
        <p class="text-xs text-purple-600">Sakit</p>
        <p class="mt-2 text-xl font-bold text-purple-700">
          {{ stats.sick }}
        </p>
      </div>

      <div class="rounded-xl border border-cyan-100 bg-cyan-50 p-4">
        <p class="text-xs text-cyan-600">WFH</p>
        <p class="mt-2 text-xl font-bold text-cyan-700">
          {{ stats.wfh }}
        </p>
      </div>

      <div class="rounded-xl border border-indigo-100 bg-indigo-50 p-4">
        <p class="text-xs text-indigo-600">Dinas</p>
        <p class="mt-2 text-xl font-bold text-indigo-700">
          {{ stats.dinas }}
        </p>
      </div>

      <div class="rounded-xl border border-sky-100 bg-sky-50 p-4">
        <p class="text-xs text-sky-600">Cuti</p>
        <p class="mt-2 text-xl font-bold text-sky-700">
          {{ stats.cuti }}
        </p>
      </div>

      <div class="rounded-xl border border-slate-200 bg-slate-50 p-4">
        <p class="text-xs text-slate-500">Libur</p>
        <p class="mt-2 text-xl font-bold text-slate-700">
          {{ stats.holiday }}
        </p>
      </div>
    </div>

    <!-- TABLE -->
    <div class="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">

      <div class="flex items-center justify-between border-b border-slate-100 px-5 py-4">
        <div>
          <h2 class="font-semibold text-slate-800">
            Rekap Per Karyawan
          </h2>

          <p class="mt-1 text-xs text-slate-500">
            Tingkat kehadiran:
            <span class="font-semibold text-slate-700">
              {{ attendancePercentage }}%
            </span>
          </p>
        </div>
      </div>

      <div class="overflow-x-auto">

        <table class="min-w-[1250px] w-full text-sm">

          <thead class="bg-slate-50 text-xs text-slate-500">
            <tr>
              <th class="px-4 py-3 text-left font-semibold">
                Karyawan
              </th>

              <th class="px-4 py-3 text-left font-semibold">
                Jabatan
              </th>

              <th class="px-4 py-3 text-left font-semibold">
                Area
              </th>

              <th class="px-4 py-3 text-left font-semibold">
                Cabang
              </th>

              <th class="px-4 py-3 text-center font-semibold">
                Hadir
              </th>

              <th class="px-4 py-3 text-center font-semibold">
                Telat
              </th>

              <th class="px-4 py-3 text-center font-semibold">
                Izin
              </th>

              <th class="px-4 py-3 text-center font-semibold">
                Sakit
              </th>

              <th class="px-4 py-3 text-center font-semibold">
                WFH
              </th>

              <th class="px-4 py-3 text-center font-semibold">
                Dinas
              </th>

              <th class="px-4 py-3 text-center font-semibold">
                Cuti
              </th>

              <th class="px-4 py-3 text-center font-semibold">
                Alpa
              </th>

              <th class="px-4 py-3 text-center font-semibold">
                Total
              </th>

              <th class="px-4 py-3 text-center font-semibold">
                Aksi
              </th>
            </tr>
          </thead>

          <tbody class="divide-y divide-slate-100">

            <tr
              v-for="item in data"
              :key="item.employee_id"
              class="transition hover:bg-slate-50"
            >
              <td class="px-4 py-4">
                <div>
                  <p class="font-semibold text-slate-800">
                    {{ item.employee_name }}
                  </p>

                  <p class="mt-1 text-xs text-slate-500">
                    {{ item.employee_number }}
                  </p>
                </div>
              </td>

              <td class="px-4 py-4 text-slate-600">
                {{ item.position || "-" }}
              </td>

              <td class="px-4 py-4 text-slate-600">
                {{ item.area || "-" }}
              </td>

              <td class="px-4 py-4 text-slate-600">
                {{ item.branch || "-" }}
              </td>

              <td class="px-4 py-4 text-center">
                <span class="font-semibold text-emerald-600">
                  {{ item.present }}
                </span>
              </td>

              <td class="px-4 py-4 text-center">
                <span class="font-semibold text-amber-600">
                  {{ item.late }}
                </span>
              </td>

              <td class="px-4 py-4 text-center">
                {{ item.izin }}
              </td>

              <td class="px-4 py-4 text-center">
                {{ item.sick }}
              </td>

              <td class="px-4 py-4 text-center">
                {{ item.wfh }}
              </td>

              <td class="px-4 py-4 text-center">
                {{ item.dinas }}
              </td>

              <td class="px-4 py-4 text-center">
                {{ item.cuti }}
              </td>

              <td class="px-4 py-4 text-center">
                <span
                  :class="
                    item.alpa > 0
                      ? 'font-bold text-red-600'
                      : 'text-slate-600'
                  "
                >
                  {{ item.alpa }}
                </span>
              </td>

              <td class="px-4 py-4 text-center font-bold text-slate-800">
                {{ item.total }}
              </td>

              <td class="px-4 py-4 text-center">
                <BaseActionButton
                  variant="primary"
                  title="Lihat Detail"
                  @click="openDetail(item)"
                >
                  <Eye :size="16" />
                </BaseActionButton>
              </td>
            </tr>

            <tr v-if="!loading && data.length === 0">
              <td
                colspan="14"
                class="px-6 py-12 text-center"
              >
                <p class="font-medium text-slate-600">
                  Tidak ada data rekap absensi.
                </p>

                <p class="mt-1 text-xs text-slate-400">
                  Coba ubah periode atau filter pencarian.
                </p>
              </td>
            </tr>

            <tr v-if="loading">
              <td
                colspan="14"
                class="px-6 py-12 text-center"
              >
                <div class="inline-flex items-center gap-2 text-sm text-slate-500">
                  <span
                    class="h-4 w-4 animate-spin rounded-full border-2 border-slate-300 border-t-slate-700"
                  />

                  Memuat rekap absensi...
                </div>
              </td>
            </tr>

          </tbody>
        </table>
      </div>
    </div>

    <!-- DETAIL MODAL -->
    <div
      v-if="showDetail"
      class="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4 py-6"
      @click.self="closeDetail"
    >
      <div
        class="max-h-[90vh] w-full max-w-6xl overflow-hidden rounded-xl bg-white shadow-2xl"
      >

        <!-- MODAL HEADER -->
        <div class="flex items-center justify-between border-b border-slate-100 px-6 py-5">

          <div>
            <h2 class="text-lg font-bold text-slate-800">
              Detail Rekap Absensi
            </h2>

            <p class="mt-1 text-sm text-slate-500">
              {{ selectedEmployee?.name || selectedEmployee?.employee_name || "-" }}
            </p>
          </div>

          <button
            type="button"
            class="flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 transition hover:bg-slate-100"
            @click="closeDetail"
          >
            <X :size="18" />
          </button>
        </div>

        <!-- MODAL BODY -->
        <div class="max-h-[calc(90vh-80px)] overflow-y-auto p-6">

          <div
            v-if="detailLoading"
            class="flex items-center justify-center py-16"
          >
            <div class="flex items-center gap-2 text-sm text-slate-500">
              <span
                class="h-5 w-5 animate-spin rounded-full border-2 border-slate-300 border-t-slate-700"
              />

              Memuat detail...
            </div>
          </div>

          <template v-else>

            <!-- EMPLOYEE INFO -->
            <div class="grid grid-cols-1 gap-4 md:grid-cols-4">

              <div class="rounded-lg border border-slate-200 bg-slate-50 p-4">
                <p class="text-xs text-slate-500">
                  NIK
                </p>

                <p class="mt-1 font-semibold text-slate-800">
                  {{ selectedEmployee?.employee_number || "-" }}
                </p>
              </div>

              <div class="rounded-lg border border-slate-200 bg-slate-50 p-4">
                <p class="text-xs text-slate-500">
                  Jabatan
                </p>

                <p class="mt-1 font-semibold text-slate-800">
                  {{ selectedEmployee?.position?.name || "-" }}
                </p>
              </div>

              <div class="rounded-lg border border-slate-200 bg-slate-50 p-4">
                <p class="text-xs text-slate-500">
                  Area
                </p>

                <p class="mt-1 font-semibold text-slate-800">
                  {{ selectedEmployee?.area?.name || "-" }}
                </p>
              </div>

              <div class="rounded-lg border border-slate-200 bg-slate-50 p-4">
                <p class="text-xs text-slate-500">
                  Cabang
                </p>

                <p class="mt-1 font-semibold text-slate-800">
                  {{ selectedEmployee?.branch?.name || "-" }}
                </p>
              </div>

            </div>

            <!-- SUMMARY -->
            <div class="mt-5 grid grid-cols-2 gap-3 md:grid-cols-5">

              <div class="rounded-lg border border-emerald-100 bg-emerald-50 p-3">
                <p class="text-xs text-emerald-600">Hadir</p>
                <p class="mt-1 text-xl font-bold text-emerald-700">
                  {{ employeeSummary?.present ?? 0 }}
                </p>
              </div>

              <div class="rounded-lg border border-amber-100 bg-amber-50 p-3">
                <p class="text-xs text-amber-600">Terlambat</p>
                <p class="mt-1 text-xl font-bold text-amber-700">
                  {{ employeeSummary?.late ?? 0 }}
                </p>
              </div>

              <div class="rounded-lg border border-blue-100 bg-blue-50 p-3">
                <p class="text-xs text-blue-600">Izin</p>
                <p class="mt-1 text-xl font-bold text-blue-700">
                  {{ employeeSummary?.izin ?? 0 }}
                </p>
              </div>

              <div class="rounded-lg border border-purple-100 bg-purple-50 p-3">
                <p class="text-xs text-purple-600">Sakit</p>
                <p class="mt-1 text-xl font-bold text-purple-700">
                  {{ employeeSummary?.sick ?? 0 }}
                </p>
              </div>

              <div class="rounded-lg border border-red-100 bg-red-50 p-3">
                <p class="text-xs text-red-600">Alpa</p>
                <p class="mt-1 text-xl font-bold text-red-700">
                  {{ employeeSummary?.alpa ?? 0 }}
                </p>
              </div>

            </div>

            <!-- DETAIL TABLE -->
            <div class="mt-6 overflow-hidden rounded-lg border border-slate-200">

              <div class="overflow-x-auto">

                <table class="min-w-[1000px] w-full text-sm">

                  <thead class="bg-slate-50 text-xs text-slate-500">
                    <tr>
                      <th class="px-4 py-3 text-left">
                        Tanggal
                      </th>

                      <th class="px-4 py-3 text-left">
                        Shift
                      </th>

                      <th class="px-4 py-3 text-left">
                        Check In
                      </th>

                      <th class="px-4 py-3 text-left">
                        Check Out
                      </th>

                      <th class="px-4 py-3 text-center">
                        Status
                      </th>

                      <th class="px-4 py-3 text-left">
                        Keterangan
                      </th>
                    </tr>
                  </thead>

                  <tbody class="divide-y divide-slate-100">

                    <tr
                      v-for="record in employeeDetail"
                      :key="record.id"
                      class="hover:bg-slate-50"
                    >
                      <td class="px-4 py-3 text-slate-700">
                        {{ formatDate(record.attendance_date) }}
                      </td>

                      <td class="px-4 py-3 text-slate-600">
                        <div v-if="record.work_schedule?.shift">
                          <p class="font-medium">
                            {{ record.work_schedule.shift.name }}
                          </p>

                          <p class="text-xs text-slate-400">
                            {{ record.work_schedule.shift.start_time }}
                            -
                            {{ record.work_schedule.shift.end_time }}
                          </p>
                        </div>

                        <span v-else>
                          -
                        </span>
                      </td>

                      <td class="px-4 py-3 text-slate-600">
                        {{ formatDateTime(record.check_in_at) }}
                      </td>

                      <td class="px-4 py-3 text-slate-600">
                        {{ formatDateTime(record.check_out_at) }}
                      </td>

                      <td class="px-4 py-3 text-center">
                        <span
                          class="inline-flex rounded-full px-2.5 py-1 text-xs font-semibold"
                          :class="statusClass(record.status)"
                        >
                          {{ statusLabel(record.status) }}
                        </span>
                      </td>

                      <td class="max-w-xs px-4 py-3 text-slate-600">
                        {{ record.notes || "-" }}
                      </td>
                    </tr>

                    <tr v-if="employeeDetail.length === 0">
                      <td
                        colspan="6"
                        class="px-6 py-10 text-center text-sm text-slate-500"
                      >
                        Tidak ada data absensi pada periode ini.
                      </td>
                    </tr>

                  </tbody>

                </table>
              </div>
            </div>

          </template>
        </div>
      </div>
    </div>

  </div>
</template>