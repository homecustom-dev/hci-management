<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import { useRouter } from "vue-router";
import {
  AlertCircle,
  CalendarCheck,
  Clock3,
  Eye,
  MapPin,
  Pencil,
  RefreshCw,
  Search,
  Trash2,
  UserCheck,
  LogIn,
  LogOut,
  Navigation,
} from "lucide-vue-next";

import api from "@/services/api";

import BaseButton from "@/components/common/BaseButton.vue";
import BaseActionButton from "@/components/common/BaseActionButton.vue";
import BaseDeleteModal from "@/components/common/BaseDeleteModal.vue";

const router = useRouter();

interface Relation {
  id: number;
  name?: string;
}

interface Employee {
  id: number;
  name?: string;
  employee_number?: string;
  employee_code?: string;
  position?: Relation | null;
  area?: Relation | null;
  branch?: Relation | null;
}

interface Shift {
  id: number;
  name?: string;
  code?: string;
  start_time?: string;
  end_time?: string;
}

interface WorkSchedule {
  id: number;
  schedule_date?: string;
  status?: string;
  shift?: Shift | null;
}

interface AttendanceRecord {
  id: number;
  employee_id: number;
  employee?: Employee | null;

  work_schedule_id?: number | null;
  workSchedule?: WorkSchedule | null;

  attendance_date: string;

  location_type?: string | null;
  location_id?: number | null;

  check_in_at?: string | null;
  check_in_latitude?: number | string | null;
  check_in_longitude?: number | string | null;
  check_in_accuracy_meters?: number | string | null;
  check_in_distance_meters?: number | null;
  check_in_photo_path?: string | null;

  check_out_at?: string | null;
  check_out_latitude?: number | string | null;
  check_out_longitude?: number | string | null;
  check_out_accuracy_meters?: number | string | null;
  check_out_distance_meters?: number | null;
  check_out_photo_path?: string | null;

  status: string;
  notes?: string | null;

  approved_by?: number | null;
  approved_at?: string | null;

  approvedBy?: {
    id: number;
    name?: string;
  } | null;
}

const records = ref<AttendanceRecord[]>([]);

const loading = ref(false);
const errorMessage = ref("");

const search = ref("");
const status = ref("");
const date = ref("");

const currentPage = ref(1);
const perPage = ref(15);
const lastPage = ref(1);
const total = ref(0);

const showDeleteModal = ref(false);
const deleteLoading = ref(false);
const selectedRecord =
  ref<AttendanceRecord | null>(null);

const statusOptions = [
  { value: "", label: "Semua Status" },
  { value: "present", label: "Hadir" },
  { value: "late", label: "Terlambat" },
  { value: "izin", label: "Izin" },
  { value: "sick", label: "Sakit" },
  { value: "wfh", label: "WFH" },
  { value: "dinas", label: "Dinas" },
  { value: "cuti", label: "Cuti" },
  { value: "alpa", label: "Alpa" },
  { value: "holiday", label: "Libur" },
];

const totalPages = computed(() =>
  Math.max(1, lastPage.value)
);

const showingFrom = computed(() => {
  if (total.value === 0) return 0;

  return (
    (currentPage.value - 1) *
      perPage.value +
    1
  );
});

const showingTo = computed(() => {
  if (total.value === 0) return 0;

  return Math.min(
    currentPage.value * perPage.value,
    total.value
  );
});

const stats = computed(() => ({
  total: total.value,

  present: records.value.filter(
    (item) => item.status === "present"
  ).length,

  late: records.value.filter(
    (item) => item.status === "late"
  ).length,

  notCheckout: records.value.filter(
    (item) =>
      !!item.check_in_at &&
      !item.check_out_at
  ).length,
}));

const visiblePages = computed(() => {
  const pages: number[] = [];

  const start = Math.max(
    1,
    currentPage.value - 2
  );

  const end = Math.min(
    totalPages.value,
    currentPage.value + 2
  );

  for (
    let page = start;
    page <= end;
    page++
  ) {
    pages.push(page);
  }

  return pages;
});

function employeeName(
  record: AttendanceRecord
): string {
  return (
    record.employee?.name ||
    `Karyawan #${record.employee_id}`
  );
}

function employeeNumber(
  record: AttendanceRecord
): string {
  return (
    record.employee?.employee_number ||
    record.employee?.employee_code ||
    "-"
  );
}

function positionName(
  record: AttendanceRecord
): string {
  return (
    record.employee?.position?.name ||
    "-"
  );
}

function areaName(
  record: AttendanceRecord
): string {
  return (
    record.employee?.area?.name ||
    "-"
  );
}

function branchName(
  record: AttendanceRecord
): string {
  return (
    record.employee?.branch?.name ||
    "-"
  );
}

function statusLabel(
  value?: string | null
): string {
  switch (value) {
    case "present":
      return "Hadir";

    case "late":
      return "Terlambat";

    case "izin":
      return "Izin";

    case "sick":
      return "Sakit";

    case "wfh":
      return "WFH";

    case "dinas":
      return "Dinas";

    case "cuti":
      return "Cuti";

    case "alpa":
      return "Alpa";

    case "holiday":
      return "Libur";

    default:
      return value || "-";
  }
}

function statusClass(
  value?: string | null
): string {
  switch (value) {
    case "present":
      return "border-emerald-200 bg-emerald-50 text-emerald-700";

    case "late":
      return "border-amber-200 bg-amber-50 text-amber-700";

    case "izin":
      return "border-blue-200 bg-blue-50 text-blue-700";

    case "sick":
      return "border-purple-200 bg-purple-50 text-purple-700";

    case "wfh":
      return "border-cyan-200 bg-cyan-50 text-cyan-700";

    case "dinas":
      return "border-indigo-200 bg-indigo-50 text-indigo-700";

    case "cuti":
      return "border-pink-200 bg-pink-700";

    case "alpa":
      return "border-red-200 bg-red-50 text-red-700";

    case "holiday":
      return "border-slate-200 bg-slate-100 text-slate-600";

    default:
      return "border-slate-200 bg-slate-100 text-slate-600";
  }
}

function formatDate(
  value?: string | null
): string {
  if (!value) return "-";

  const parsed = new Date(value);

  if (Number.isNaN(parsed.getTime())) {
    return value;
  }

  return new Intl.DateTimeFormat(
    "id-ID",
    {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    }
  ).format(parsed);
}

function formatTime(
  value?: string | null
): string {
  if (!value) return "-";

  const parsed = new Date(value);

  if (Number.isNaN(parsed.getTime())) {
    return value;
  }

  return new Intl.DateTimeFormat(
    "id-ID",
    {
      hour: "2-digit",
      minute: "2-digit",
    }
  ).format(parsed);
}

function hasGps(record: AttendanceRecord) {
  return (
    record.check_in_latitude !== null &&
    record.check_in_latitude !== undefined &&
    record.check_in_longitude !== null &&
    record.check_in_longitude !== undefined
  );
}

function gpsText(record: AttendanceRecord) {
  if (!hasGps(record)) {
    return "GPS tidak tersedia";
  }

  return `${record.check_in_latitude}, ${record.check_in_longitude}`;
}

function openGoogleMaps(
  record: AttendanceRecord
) {
  if (!hasGps(record)) {
    return;
  }

  const url =
    `https://www.google.com/maps?q=` +
    `${record.check_in_latitude},` +
    `${record.check_in_longitude}`;

  window.open(
    url,
    "_blank",
    "noopener,noreferrer"
  );
}

function locationLabel(
  record: AttendanceRecord
) {
  if (record.location_type === "branch") {
    return "Cabang";
  }

  if (record.location_type === "area") {
    return "Area";
  }

  return "-";
}

async function loadAttendance() {
  loading.value = true;
  errorMessage.value = "";

  try {
    const response = await api.get(
      "/hr/attendance",
      {
        params: {
          page: currentPage.value,
          per_page: perPage.value,
          search:
            search.value || undefined,
          status:
            status.value || undefined,
          date:
            date.value || undefined,
        },
      }
    );

    const result = response.data;

    if (Array.isArray(result)) {
      records.value = result;

      currentPage.value = 1;
      lastPage.value = 1;
      total.value = result.length;

      return;
    }

    records.value = Array.isArray(
      result?.data
    )
      ? result.data
      : [];

    currentPage.value = Number(
      result?.current_page || 1
    );

    lastPage.value = Number(
      result?.last_page || 1
    );

    perPage.value = Number(
      result?.per_page || 15
    );

    total.value = Number(
      result?.total || 0
    );
  } catch (error: any) {
    console.error(
      "Gagal memuat data absensi:",
      error
    );

    records.value = [];

    if (error?.response) {
      const statusCode =
        error.response.status;

      if (statusCode === 401) {
        errorMessage.value =
          "Sesi login sudah berakhir. Silakan login kembali.";
      } else if (statusCode === 403) {
        errorMessage.value =
          "Anda tidak memiliki izin untuk melihat data absensi.";
      } else if (statusCode === 404) {
        errorMessage.value =
          "Endpoint API absensi tidak ditemukan.";
      } else if (statusCode === 422) {
        errorMessage.value =
          error.response.data?.message ||
          "Data yang dikirim tidak valid.";
      } else if (statusCode >= 500) {
        errorMessage.value =
          "Terjadi kesalahan pada server Laravel.";
      } else {
        errorMessage.value =
          error.response.data?.message ||
          "Gagal memuat data absensi.";
      }
    } else {
      errorMessage.value =
        "Tidak dapat terhubung ke server Laravel.";
    }
  } finally {
    loading.value = false;
  }
}

function applyFilter() {
  currentPage.value = 1;
  loadAttendance();
}

function resetFilter() {
  search.value = "";
  status.value = "";
  date.value = "";

  currentPage.value = 1;

  loadAttendance();
}

function goToPage(page: number) {
  if (
    page < 1 ||
    page > totalPages.value ||
    page === currentPage.value
  ) {
    return;
  }

  currentPage.value = page;

  loadAttendance();
}

function viewDetail(id: number) {
  router.push(
    `/hr/attendance/${id}`
  );
}

function editRecord(id: number) {
  router.push(
    `/hr/attendance/${id}/edit`
  );
}

function openDeleteModal(
  record: AttendanceRecord
) {
  selectedRecord.value = record;
  showDeleteModal.value = true;
}

function closeDeleteModal() {
  if (deleteLoading.value) {
    return;
  }

  showDeleteModal.value = false;
  selectedRecord.value = null;
}

async function deleteRecord() {
  if (!selectedRecord.value) {
    return;
  }

  deleteLoading.value = true;

  try {
    await api.delete(
      `/hr/attendance/${selectedRecord.value.id}`
    );

    showDeleteModal.value = false;
    selectedRecord.value = null;

    await loadAttendance();
  } catch (error: any) {
    console.error(
      "Gagal menghapus absensi:",
      error
    );

    alert(
      error?.response?.data?.message ||
        "Gagal menghapus data absensi."
    );
  } finally {
    deleteLoading.value = false;
  }
}

onMounted(() => {
  loadAttendance();
});
</script>

<template>
  <div class="space-y-6 p-6">

    <!-- HEADER -->
    <div
      class="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between"
    >
      <div>
        <div class="flex items-center gap-3">
          <div
            class="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-blue-600"
          >
            <CalendarCheck :size="22" />
          </div>

          <div>
            <h1
              class="text-2xl font-bold text-slate-800"
            >
              Data Absensi
            </h1>

            <p
              class="mt-1 text-sm text-slate-500"
            >
              Data absensi karyawan dari aplikasi dan sistem HR.
            </p>
          </div>
        </div>
      </div>

      <div class="flex items-center gap-2">
        <BaseButton
          variant="outline"
          :loading="loading"
          @click="loadAttendance"
        >
          <RefreshCw :size="16" />
          Refresh
        </BaseButton>
      </div>
    </div>

    <!-- ERROR -->
    <div
      v-if="errorMessage"
      class="rounded-xl border border-red-200 bg-red-50 px-4 py-4"
    >
      <div class="flex items-start gap-3">
        <AlertCircle
          :size="20"
          class="mt-0.5 text-red-600"
        />

        <div class="flex-1">
          <p
            class="text-sm font-semibold text-red-800"
          >
            Gagal memuat data absensi
          </p>

          <p
            class="mt-1 text-sm text-red-700"
          >
            {{ errorMessage }}
          </p>
        </div>

        <button
          type="button"
          class="text-sm font-semibold text-red-700 hover:text-red-900"
          @click="loadAttendance"
        >
          Coba Lagi
        </button>
      </div>
    </div>

    <!-- STATS -->
    <div
      class="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
    >
      <div
        class="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
      >
        <div
          class="flex items-center justify-between"
        >
          <div>
            <p
              class="text-xs font-medium uppercase tracking-wide text-slate-500"
            >
              Total Data
            </p>

            <p
              class="mt-2 text-2xl font-bold text-slate-800"
            >
              {{ stats.total }}
            </p>
          </div>

          <div
            class="flex h-10 w-10 items-center justify-center rounded-lg bg-slate-100 text-slate-600"
          >
            <CalendarCheck :size="19" />
          </div>
        </div>
      </div>

      <div
        class="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
      >
        <div
          class="flex items-center justify-between"
        >
          <div>
            <p
              class="text-xs font-medium uppercase tracking-wide text-slate-500"
            >
              Hadir
            </p>

            <p
              class="mt-2 text-2xl font-bold text-emerald-600"
            >
              {{ stats.present }}
            </p>
          </div>

          <div
            class="flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600"
          >
            <UserCheck :size="19" />
          </div>
        </div>
      </div>

      <div
        class="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
      >
        <div
          class="flex items-center justify-between"
        >
          <div>
            <p
              class="text-xs font-medium uppercase tracking-wide text-slate-500"
            >
              Terlambat
            </p>

            <p
              class="mt-2 text-2xl font-bold text-amber-600"
            >
              {{ stats.late }}
            </p>
          </div>

          <div
            class="flex h-10 w-10 items-center justify-center rounded-lg bg-amber-50 text-amber-600"
          >
            <Clock3 :size="19" />
          </div>
        </div>
      </div>

      <div
        class="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
      >
        <div
          class="flex items-center justify-between"
        >
          <div>
            <p
              class="text-xs font-medium uppercase tracking-wide text-slate-500"
            >
              Belum Check-out
            </p>

            <p
              class="mt-2 text-2xl font-bold text-blue-600"
            >
              {{ stats.notCheckout }}
            </p>
          </div>

          <div
            class="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-50 text-blue-600"
          >
            <LogOut :size="19" />
          </div>
        </div>
      </div>
    </div>

    <!-- FILTER -->
    <div
      class="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
    >
      <div
        class="grid grid-cols-1 gap-4 lg:grid-cols-4"
      >
        <div class="lg:col-span-2">
          <label
            class="mb-2 block text-xs font-semibold text-slate-600"
          >
            Cari Karyawan
          </label>

          <div class="relative">
            <Search
              :size="17"
              class="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            />

            <input
              v-model="search"
              type="text"
              placeholder="Nama atau nomor karyawan..."
              class="w-full rounded-lg border border-slate-200 bg-white py-2.5 pl-10 pr-3 text-sm outline-none transition focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
              @keyup.enter="applyFilter"
            />
          </div>
        </div>

        <div>
          <label
            class="mb-2 block text-xs font-semibold text-slate-600"
          >
            Status
          </label>

          <select
            v-model="status"
            class="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
          >
            <option
              v-for="item in statusOptions"
              :key="item.value"
              :value="item.value"
            >
              {{ item.label }}
            </option>
          </select>
        </div>

        <div>
          <label
            class="mb-2 block text-xs font-semibold text-slate-600"
          >
            Tanggal
          </label>

          <input
            v-model="date"
            type="date"
            class="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
          />
        </div>
      </div>

      <div class="mt-4 flex items-center gap-2">
        <BaseButton
          :loading="loading"
          @click="applyFilter"
        >
          <Search :size="16" />
          Cari
        </BaseButton>

        <BaseButton
          variant="secondary"
          :disabled="loading"
          @click="resetFilter"
        >
          Reset
        </BaseButton>
      </div>
    </div>

    <!-- TABLE -->
    <div
      class="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm"
    >
      <!-- LOADING -->
      <div
        v-if="loading"
        class="flex min-h-[320px] items-center justify-center"
      >
        <div class="text-center">
          <div
            class="mx-auto h-9 w-9 animate-spin rounded-full border-4 border-slate-200 border-t-blue-600"
          />

          <p
            class="mt-4 text-sm font-medium text-slate-600"
          >
            Memuat data absensi...
          </p>
        </div>
      </div>

      <!-- EMPTY -->
      <div
        v-else-if="records.length === 0"
        class="flex min-h-[320px] items-center justify-center"
      >
        <div class="text-center">
          <div
            class="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-slate-100 text-slate-400"
          >
            <CalendarCheck :size="26" />
          </div>

          <h3
            class="mt-4 text-sm font-semibold text-slate-700"
          >
            Belum ada data absensi
          </h3>

          <p
            class="mt-1 text-xs text-slate-500"
          >
            Data absensi akan muncul setelah karyawan melakukan absensi.
          </p>
        </div>
      </div>

      <!-- DATA -->
      <template v-else>
        <div class="overflow-x-auto">
          <table class="min-w-[1450px]">
            <thead>
              <tr
                class="border-b border-slate-200 bg-slate-50"
              >
                <th
                  class="px-5 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-500"
                >
                  Karyawan
                </th>

                <th
                  class="px-5 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-500"
                >
                  Posisi
                </th>

                <th
                  class="px-5 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-500"
                >
                  Area / Cabang
                </th>

                <th
                  class="px-5 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-500"
                >
                  Tanggal
                </th>

                <th
                  class="px-5 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-500"
                >
                  Check-in
                </th>

                <th
                  class="px-5 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-500"
                >
                  Check-out
                </th>

                <th
                  class="px-5 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-500"
                >
                  Lokasi GPS
                </th>

                <th
                  class="px-5 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-500"
                >
                  Jarak
                </th>

                <th
                  class="px-5 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-500"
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

            <tbody
              class="divide-y divide-slate-100"
            >
              <tr
                v-for="record in records"
                :key="record.id"
                class="transition hover:bg-slate-50"
              >

                <!-- KARYAWAN -->
                <td class="px-5 py-4">
                  <div
                    class="flex items-center gap-3"
                  >
                    <div
                      class="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-blue-50 text-xs font-bold text-blue-600"
                    >
                      {{
                        employeeName(record)
                          .charAt(0)
                          .toUpperCase()
                      }}
                    </div>

                    <div>
                      <p
                        class="text-sm font-semibold text-slate-800"
                      >
                        {{ employeeName(record) }}
                      </p>

                      <p
                        class="mt-0.5 text-xs text-slate-500"
                      >
                        {{ employeeNumber(record) }}
                      </p>
                    </div>
                  </div>
                </td>

                <!-- POSISI -->
                <td class="px-5 py-4">
                  <span
                    class="text-sm font-medium text-slate-700"
                  >
                    {{ positionName(record) }}
                  </span>
                </td>

                <!-- AREA / CABANG -->
                <td class="px-5 py-4">
                  <div>
                    <p
                      class="text-sm font-semibold text-slate-700"
                    >
                      {{ branchName(record) }}
                    </p>

                    <p
                      class="mt-1 text-xs text-slate-500"
                    >
                      {{ areaName(record) }}
                    </p>
                  </div>
                </td>

                <!-- TANGGAL -->
                <td class="px-5 py-4">
                  <span
                    class="text-sm font-medium text-slate-700"
                  >
                    {{
                      formatDate(
                        record.attendance_date
                      )
                    }}
                  </span>
                </td>

                <!-- CHECK IN -->
                <td class="px-5 py-4">
                  <div
                    class="flex items-center gap-2"
                  >
                    <LogIn
                      :size="15"
                      class="text-emerald-500"
                    />

                    <span
                      class="text-sm font-medium text-slate-700"
                    >
                      {{
                        formatTime(
                          record.check_in_at
                        )
                      }}
                    </span>
                  </div>
                </td>

                <!-- CHECK OUT -->
                <td class="px-5 py-4">
                  <div
                    class="flex items-center gap-2"
                  >
                    <LogOut
                      :size="15"
                      class="text-blue-500"
                    />

                    <span
                      class="text-sm font-medium text-slate-700"
                    >
                      {{
                        formatTime(
                          record.check_out_at
                        )
                      }}
                    </span>
                  </div>
                </td>

                <!-- GPS -->
                <td class="px-5 py-4">
                  <div
                    v-if="hasGps(record)"
                    class="min-w-[180px]"
                  >
                    <div
                      class="flex items-start gap-2"
                    >
                      <MapPin
                        :size="16"
                        class="mt-0.5 shrink-0 text-emerald-600"
                      />

                      <div>
                        <p
                          class="text-xs font-semibold text-slate-700"
                        >
                          {{ gpsText(record) }}
                        </p>

                        <p
                          v-if="
                            record.check_in_accuracy_meters
                          "
                          class="mt-1 text-[11px] text-slate-500"
                        >
                          Akurasi:
                          {{
                            record.check_in_accuracy_meters
                          }}
                          m
                        </p>

                        <button
                          type="button"
                          class="mt-1 inline-flex items-center gap-1 text-[11px] font-semibold text-blue-600 hover:text-blue-800"
                          @click="
                            openGoogleMaps(
                              record
                            )
                          "
                        >
                          <Navigation
                            :size="12"
                          />
                          Lihat Maps
                        </button>
                      </div>
                    </div>
                  </div>

                  <span
                    v-else
                    class="text-xs text-slate-400"
                  >
                    GPS tidak tersedia
                  </span>
                </td>

                <!-- JARAK -->
                <td class="px-5 py-4">
                  <span
                    v-if="
                      record.check_in_distance_meters !==
                      null &&
                      record.check_in_distance_meters !==
                        undefined
                    "
                    class="text-sm font-medium text-slate-700"
                  >
                    {{
                      record.check_in_distance_meters
                    }}
                    m
                  </span>

                  <span
                    v-else
                    class="text-xs text-slate-400"
                  >
                    -
                  </span>
                </td>

                <!-- STATUS -->
                <td class="px-5 py-4">
                  <span
                    class="inline-flex rounded-full border px-2.5 py-1 text-xs font-semibold"
                    :class="
                      statusClass(
                        record.status
                      )
                    "
                  >
                    {{
                      statusLabel(
                        record.status
                      )
                    }}
                  </span>
                </td>

                <!-- AKSI -->
                <td class="px-5 py-4">
                  <div
                    class="flex justify-end gap-2"
                  >
                    <BaseActionButton
                      title="Lihat detail"
                      @click="
                        viewDetail(
                          record.id
                        )
                      "
                    >
                      <Eye :size="16" />
                    </BaseActionButton>

                    <BaseActionButton
                      variant="primary"
                      title="Edit"
                      @click="
                        editRecord(
                          record.id
                        )
                      "
                    >
                      <Pencil :size="16" />
                    </BaseActionButton>

                    <BaseActionButton
                      variant="danger"
                      title="Hapus"
                      @click="
                        openDeleteModal(
                          record
                        )
                      "
                    >
                      <Trash2 :size="16" />
                    </BaseActionButton>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <!-- PAGINATION -->
        <div
          class="flex flex-col gap-3 border-t border-slate-100 px-5 py-4 sm:flex-row sm:items-center sm:justify-between"
        >
          <p
            class="text-xs text-slate-500"
          >
            Menampilkan
            <span
              class="font-semibold text-slate-700"
            >
              {{ showingFrom }}
            </span>
            -
            <span
              class="font-semibold text-slate-700"
            >
              {{ showingTo }}
            </span>
            dari
            <span
              class="font-semibold text-slate-700"
            >
              {{ total }}
            </span>
            data
          </p>

          <div
            class="flex items-center gap-1"
          >
            <button
              type="button"
              :disabled="
                currentPage === 1 ||
                loading
              "
              class="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
              @click="
                goToPage(
                  currentPage - 1
                )
              "
            >
              Sebelumnya
            </button>

            <button
              v-for="page in visiblePages"
              :key="page"
              type="button"
              :disabled="loading"
              class="h-9 min-w-9 rounded-lg border px-3 text-xs font-semibold transition"
              :class="
                page === currentPage
                  ? 'border-blue-600 bg-blue-600 text-white'
                  : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
              "
              @click="
                goToPage(page)
              "
            >
              {{ page }}
            </button>

            <button
              type="button"
              :disabled="
                currentPage ===
                  totalPages ||
                loading
              "
              class="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
              @click="
                goToPage(
                  currentPage + 1
                )
              "
            >
              Berikutnya
            </button>
          </div>
        </div>
      </template>
    </div>
  </div>

  <BaseDeleteModal
    :show="showDeleteModal"
    title="Hapus Data Absensi"
    description="Apakah Anda yakin ingin menghapus data absensi berikut?"
    :item-name="
      selectedRecord
        ? employeeName(
            selectedRecord
          )
        : ''
    "
    :item-code="
      selectedRecord
        ? formatDate(
            selectedRecord.attendance_date
          )
        : ''
    "
    :loading="deleteLoading"
    @close="closeDeleteModal"
    @confirm="deleteRecord"
  />
</template>