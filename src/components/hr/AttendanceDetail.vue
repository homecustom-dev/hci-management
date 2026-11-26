<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import { useRoute, useRouter } from "vue-router";
import {
  ArrowLeft,
  CalendarDays,
  Clock3,
  MapPin,
  UserRound,
  BriefcaseBusiness,
  CheckCircle2,
  XCircle,
  FileText,
  Navigation,
  Camera,
  ShieldCheck,
  AlertCircle,
  RefreshCw,
} from "lucide-vue-next";

import api from "@/services/api";
import BaseButton from "@/components/common/BaseButton.vue";

const route = useRoute();
const router = useRouter();

interface Employee {
  id: number;
  employee_code?: string;
  name?: string;
  full_name?: string;

  position?: {
    id: number;
    name: string;
  };

  area?: {
    id: number;
    name: string;
  };

  branch?: {
    id: number;
    name: string;
  };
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
  notes?: string | null;
  shift?: Shift | null;
}

interface AttendanceRecord {
  id: number;

  employee_id: number;
  employee?: Employee;

  work_schedule_id?: number | null;
  work_schedule?: WorkSchedule | null;

  attendance_date: string;

  location_type: string;
  location_id: number;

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
  };

  created_at?: string;
  updated_at?: string;
}

const loading = ref(false);
const errorMessage = ref("");
const record = ref<AttendanceRecord | null>(null);

const recordId = computed(() => route.params.id);

const employeeName = computed(() => {
  const employee = record.value?.employee;

  if (!employee) {
    return "-";
  }

  return (
    employee.name ||
    employee.full_name ||
    `Karyawan #${employee.id}`
  );
});

const employeeCode = computed(() => {
  return record.value?.employee?.employee_code || "-";
});

const positionName = computed(() => {
  return record.value?.employee?.position?.name || "-";
});

const areaName = computed(() => {
  return record.value?.employee?.area?.name || "-";
});

const branchName = computed(() => {
  return record.value?.employee?.branch?.name || "-";
});

const shiftName = computed(() => {
  return record.value?.work_schedule?.shift?.name || "-";
});

const shiftTime = computed(() => {
  const shift = record.value?.work_schedule?.shift;

  if (!shift) {
    return "-";
  }

  if (shift.start_time && shift.end_time) {
    return `${formatTime(shift.start_time)} - ${formatTime(
      shift.end_time
    )}`;
  }

  return "-";
});

const approvalLabel = computed(() => {
  return record.value?.approved_at
    ? "Disetujui"
    : "Menunggu Persetujuan";
});

const approvalClass = computed(() => {
  return record.value?.approved_at
    ? "border-emerald-200 bg-emerald-50 text-emerald-700"
    : "border-amber-200 bg-amber-50 text-amber-700";
});

const statusLabel = computed(() => {
  return getStatusLabel(record.value?.status || "");
});

const statusClass = computed(() => {
  return getStatusClass(record.value?.status || "");
});

function getStatusLabel(status: string) {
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

  return labels[status] || status || "-";
}

function getStatusClass(status: string) {
  const classes: Record<string, string> = {
    present: "border-emerald-200 bg-emerald-50 text-emerald-700",
    late: "border-amber-200 bg-amber-50 text-amber-700",
    izin: "border-blue-200 bg-blue-50 text-blue-700",
    sick: "border-purple-200 bg-purple-50 text-purple-700",
    wfh: "border-cyan-200 bg-cyan-50 text-cyan-700",
    dinas: "border-indigo-200 bg-indigo-50 text-indigo-700",
    cuti: "border-slate-200 bg-slate-100 text-slate-700",
    alpa: "border-red-200 bg-red-50 text-red-700",
    holiday: "border-orange-200 bg-orange-50 text-orange-700",
  };

  return (
    classes[status] ||
    "border-slate-200 bg-slate-100 text-slate-600"
  );
}

function formatDate(date?: string | null) {
  if (!date) {
    return "-";
  }

  const value = new Date(`${date}T00:00:00`);

  if (Number.isNaN(value.getTime())) {
    return date;
  }

  return value.toLocaleDateString("id-ID", {
    weekday: "long",
    day: "2-digit",
    month: "long",
    year: "numeric",
  });
}

function formatDateShort(date?: string | null) {
  if (!date) {
    return "-";
  }

  const value = new Date(`${date}T00:00:00`);

  if (Number.isNaN(value.getTime())) {
    return date;
  }

  return value.toLocaleDateString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function formatDateTime(date?: string | null) {
  if (!date) {
    return "-";
  }

  const value = new Date(date);

  if (Number.isNaN(value.getTime())) {
    return date;
  }

  return value.toLocaleString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function formatTime(time?: string | null) {
  if (!time) {
    return "-";
  }

  return time.substring(0, 5);
}

function formatNumber(value?: number | string | null) {
  if (
    value === null ||
    value === undefined ||
    value === ""
  ) {
    return "-";
  }

  const number = Number(value);

  if (Number.isNaN(number)) {
    return String(value);
  }

  return new Intl.NumberFormat("id-ID", {
    maximumFractionDigits: 2,
  }).format(number);
}

function hasLocation(
  latitude?: number | string | null,
  longitude?: number | string | null
) {
  return (
    latitude !== null &&
    latitude !== undefined &&
    longitude !== null &&
    longitude !== undefined
  );
}

function googleMapsUrl(
  latitude?: number | string | null,
  longitude?: number | string | null
) {
  if (!hasLocation(latitude, longitude)) {
    return "#";
  }

  return `https://www.google.com/maps?q=${latitude},${longitude}`;
}

function photoUrl(path?: string | null) {
  if (!path) {
    return "";
  }

  if (
    path.startsWith("http://") ||
    path.startsWith("https://")
  ) {
    return path;
  }

  return `http://localhost:8000/storage/${path.replace(/^\/+/, "")}`;
}

async function loadDetail() {
  loading.value = true;
  errorMessage.value = "";

  try {
    const response = await api.get(
      `/hr/attendance/${recordId.value}`
    );

    record.value = response.data.data || response.data;
  } catch (error: any) {
    errorMessage.value =
      error?.response?.data?.message ||
      "Gagal mengambil detail absensi.";
  } finally {
    loading.value = false;
  }
}

function goBack() {
  router.push("/hr/attendance");
}

function editRecord() {
  if (!record.value) {
    return;
  }

  router.push(
    `/hr/attendance/${record.value.id}/edit`
  );
}

onMounted(() => {
  loadDetail();
});
</script>

<template>
  <div class="min-h-screen bg-slate-50 p-4 md:p-6">
    <div class="mx-auto max-w-6xl space-y-6">

      <!-- HEADER -->
      <div
        class="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between"
      >
        <div class="flex items-start gap-3">
          <button
            type="button"
            class="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-100"
            title="Kembali"
            @click="goBack"
          >
            <ArrowLeft :size="18" />
          </button>

          <div>
            <h1 class="text-2xl font-bold text-slate-800">
              Detail Absensi
            </h1>

            <p class="mt-1 text-sm text-slate-500">
              Detail lengkap data absensi karyawan.
            </p>
          </div>
        </div>

        <div class="flex items-center gap-2">
          <BaseButton
            variant="outline"
            :disabled="loading"
            @click="loadDetail"
          >
            <RefreshCw
              :size="16"
              :class="{ 'animate-spin': loading }"
            />
            Refresh
          </BaseButton>

          <BaseButton
            v-if="record"
            variant="secondary"
            @click="editRecord"
          >
            Edit
          </BaseButton>
        </div>
      </div>

      <!-- ERROR -->
      <div
        v-if="errorMessage"
        class="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
      >
        <AlertCircle
          :size="18"
          class="mt-0.5 shrink-0"
        />

        <div class="flex-1">
          {{ errorMessage }}
        </div>

        <button
          type="button"
          class="font-semibold hover:underline"
          @click="loadDetail"
        >
          Coba Lagi
        </button>
      </div>

      <!-- LOADING -->
      <div
        v-if="loading"
        class="rounded-xl border border-slate-200 bg-white px-6 py-16 shadow-sm"
      >
        <div class="flex flex-col items-center">
          <span
            class="h-8 w-8 animate-spin rounded-full border-2 border-slate-300 border-t-slate-700"
          />

          <p class="mt-4 text-sm text-slate-500">
            Memuat detail absensi...
          </p>
        </div>
      </div>

      <!-- DETAIL -->
      <template v-if="record && !loading">

        <!-- EMPLOYEE -->
        <div
          class="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm"
        >
          <div
            class="border-b border-slate-200 bg-slate-50 px-6 py-5"
          >
            <div
              class="flex flex-col gap-4 md:flex-row md:items-center md:justify-between"
            >
              <div class="flex items-center gap-4">
                <div
                  class="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-slate-800 text-white"
                >
                  <UserRound :size="24" />
                </div>

                <div>
                  <h2 class="text-lg font-bold text-slate-800">
                    {{ employeeName }}
                  </h2>

                  <p class="mt-1 text-sm text-slate-500">
                    {{ employeeCode }}
                  </p>
                </div>
              </div>

              <div class="flex flex-wrap gap-2">
                <span
                  class="inline-flex rounded-full border px-3 py-1.5 text-xs font-semibold"
                  :class="statusClass"
                >
                  {{ statusLabel }}
                </span>

                <span
                  class="inline-flex rounded-full border px-3 py-1.5 text-xs font-semibold"
                  :class="approvalClass"
                >
                  {{ approvalLabel }}
                </span>
              </div>
            </div>
          </div>

          <div
            class="grid grid-cols-1 divide-y divide-slate-100 md:grid-cols-4 md:divide-x md:divide-y-0"
          >
            <div class="px-6 py-5">
              <p class="text-xs font-medium text-slate-500">
                Posisi
              </p>

              <p class="mt-2 text-sm font-semibold text-slate-800">
                {{ positionName }}
              </p>
            </div>

            <div class="px-6 py-5">
              <p class="text-xs font-medium text-slate-500">
                Area
              </p>

              <p class="mt-2 text-sm font-semibold text-slate-800">
                {{ areaName }}
              </p>
            </div>

            <div class="px-6 py-5">
              <p class="text-xs font-medium text-slate-500">
                Cabang
              </p>

              <p class="mt-2 text-sm font-semibold text-slate-800">
                {{ branchName }}
              </p>
            </div>

            <div class="px-6 py-5">
              <p class="text-xs font-medium text-slate-500">
                Tanggal Absensi
              </p>

              <p class="mt-2 text-sm font-semibold text-slate-800">
                {{ formatDateShort(record.attendance_date) }}
              </p>
            </div>
          </div>
        </div>

        <!-- SCHEDULE -->
        <div
          class="rounded-xl border border-slate-200 bg-white shadow-sm"
        >
          <div
            class="border-b border-slate-200 px-6 py-4"
          >
            <div class="flex items-center gap-3">
              <div
                class="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-100 text-slate-600"
              >
                <Clock3 :size="18" />
              </div>

              <div>
                <h2 class="font-semibold text-slate-800">
                  Jadwal Kerja
                </h2>

                <p class="text-xs text-slate-500">
                  Jadwal yang terkait dengan absensi.
                </p>
              </div>
            </div>
          </div>

          <div
            class="grid grid-cols-1 gap-5 px-6 py-5 md:grid-cols-4"
          >
            <div>
              <p class="text-xs font-medium text-slate-500">
                ID Jadwal
              </p>

              <p class="mt-1 text-sm font-semibold text-slate-800">
                {{ record.work_schedule_id || "-" }}
              </p>
            </div>

            <div>
              <p class="text-xs font-medium text-slate-500">
                Shift
              </p>

              <p class="mt-1 text-sm font-semibold text-slate-800">
                {{ shiftName }}
              </p>
            </div>

            <div>
              <p class="text-xs font-medium text-slate-500">
                Jam Kerja
              </p>

              <p class="mt-1 text-sm font-semibold text-slate-800">
                {{ shiftTime }}
              </p>
            </div>

            <div>
              <p class="text-xs font-medium text-slate-500">
                Status Jadwal
              </p>

              <p class="mt-1 text-sm font-semibold text-slate-800">
                {{
                  record.work_schedule?.status || "-"
                }}
              </p>
            </div>
          </div>
        </div>

        <!-- CHECK IN / OUT -->
        <div class="grid grid-cols-1 gap-6 lg:grid-cols-2">

          <!-- CHECK IN -->
          <div
            class="rounded-xl border border-slate-200 bg-white shadow-sm"
          >
            <div
              class="border-b border-slate-200 px-6 py-4"
            >
              <div class="flex items-center gap-3">
                <div
                  class="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600"
                >
                  <CheckCircle2 :size="18" />
                </div>

                <div>
                  <h2 class="font-semibold text-slate-800">
                    Check In
                  </h2>

                  <p class="text-xs text-slate-500">
                    Data saat karyawan masuk.
                  </p>
                </div>
              </div>
            </div>

            <div class="space-y-5 px-6 py-5">

              <div>
                <p class="text-xs font-medium text-slate-500">
                  Waktu Check In
                </p>

                <p class="mt-1 text-base font-bold text-slate-800">
                  {{ formatDateTime(record.check_in_at) }}
                </p>
              </div>

              <div class="grid grid-cols-2 gap-4">
                <div>
                  <p class="text-xs font-medium text-slate-500">
                    Latitude
                  </p>

                  <p class="mt-1 text-sm font-medium text-slate-700">
                    {{ record.check_in_latitude ?? "-" }}
                  </p>
                </div>

                <div>
                  <p class="text-xs font-medium text-slate-500">
                    Longitude
                  </p>

                  <p class="mt-1 text-sm font-medium text-slate-700">
                    {{ record.check_in_longitude ?? "-" }}
                  </p>
                </div>
              </div>

              <div class="grid grid-cols-2 gap-4">
                <div>
                  <p class="text-xs font-medium text-slate-500">
                    Akurasi GPS
                  </p>

                  <p class="mt-1 text-sm font-medium text-slate-700">
                    {{
                      record.check_in_accuracy_meters !== null &&
                      record.check_in_accuracy_meters !== undefined
                        ? `${formatNumber(
                            record.check_in_accuracy_meters
                          )} meter`
                        : "-"
                    }}
                  </p>
                </div>

                <div>
                  <p class="text-xs font-medium text-slate-500">
                    Jarak
                  </p>

                  <p class="mt-1 text-sm font-medium text-slate-700">
                    {{
                      record.check_in_distance_meters !== null &&
                      record.check_in_distance_meters !== undefined
                        ? `${formatNumber(
                            record.check_in_distance_meters
                          )} meter`
                        : "-"
                    }}
                  </p>
                </div>
              </div>

              <div
                v-if="
                  hasLocation(
                    record.check_in_latitude,
                    record.check_in_longitude
                  )
                "
                class="rounded-lg border border-slate-200 bg-slate-50 p-3"
              >
                <div
                  class="flex items-center justify-between gap-3"
                >
                  <div
                    class="flex items-center gap-2 text-xs text-slate-600"
                  >
                    <Navigation :size="15" />
                    Lokasi Check In
                  </div>

                  <a
                    :href="
                      googleMapsUrl(
                        record.check_in_latitude,
                        record.check_in_longitude
                      )
                    "
                    target="_blank"
                    rel="noopener noreferrer"
                    class="text-xs font-semibold text-blue-600 hover:underline"
                  >
                    Buka Google Maps
                  </a>
                </div>
              </div>

              <div
                v-if="record.check_in_photo_path"
                class="overflow-hidden rounded-lg border border-slate-200"
              >
                <div
                  class="flex items-center gap-2 border-b border-slate-200 bg-slate-50 px-3 py-2"
                >
                  <Camera :size="15" />

                  <span
                    class="text-xs font-medium text-slate-600"
                  >
                    Foto Check In
                  </span>
                </div>

                <img
                  :src="
                    photoUrl(record.check_in_photo_path)
                  "
                  alt="Foto Check In"
                  class="max-h-72 w-full object-contain bg-slate-100"
                />
              </div>

            </div>
          </div>

          <!-- CHECK OUT -->
          <div
            class="rounded-xl border border-slate-200 bg-white shadow-sm"
          >
            <div
              class="border-b border-slate-200 px-6 py-4"
            >
              <div class="flex items-center gap-3">
                <div
                  class="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-50 text-blue-600"
                >
                  <XCircle :size="18" />
                </div>

                <div>
                  <h2 class="font-semibold text-slate-800">
                    Check Out
                  </h2>

                  <p class="text-xs text-slate-500">
                    Data saat karyawan selesai bekerja.
                  </p>
                </div>
              </div>
            </div>

            <div class="space-y-5 px-6 py-5">

              <div>
                <p class="text-xs font-medium text-slate-500">
                  Waktu Check Out
                </p>

                <p class="mt-1 text-base font-bold text-slate-800">
                  {{ formatDateTime(record.check_out_at) }}
                </p>
              </div>

              <div class="grid grid-cols-2 gap-4">
                <div>
                  <p class="text-xs font-medium text-slate-500">
                    Latitude
                  </p>

                  <p class="mt-1 text-sm font-medium text-slate-700">
                    {{ record.check_out_latitude ?? "-" }}
                  </p>
                </div>

                <div>
                  <p class="text-xs font-medium text-slate-500">
                    Longitude
                  </p>

                  <p class="mt-1 text-sm font-medium text-slate-700">
                    {{ record.check_out_longitude ?? "-" }}
                  </p>
                </div>
              </div>

              <div class="grid grid-cols-2 gap-4">
                <div>
                  <p class="text-xs font-medium text-slate-500">
                    Akurasi GPS
                  </p>

                  <p class="mt-1 text-sm font-medium text-slate-700">
                    {{
                      record.check_out_accuracy_meters !== null &&
                      record.check_out_accuracy_meters !== undefined
                        ? `${formatNumber(
                            record.check_out_accuracy_meters
                          )} meter`
                        : "-"
                    }}
                  </p>
                </div>

                <div>
                  <p class="text-xs font-medium text-slate-500">
                    Jarak
                  </p>

                  <p class="mt-1 text-sm font-medium text-slate-700">
                    {{
                      record.check_out_distance_meters !== null &&
                      record.check_out_distance_meters !== undefined
                        ? `${formatNumber(
                            record.check_out_distance_meters
                          )} meter`
                        : "-"
                    }}
                  </p>
                </div>
              </div>

              <div
                v-if="
                  hasLocation(
                    record.check_out_latitude,
                    record.check_out_longitude
                  )
                "
                class="rounded-lg border border-slate-200 bg-slate-50 p-3"
              >
                <div
                  class="flex items-center justify-between gap-3"
                >
                  <div
                    class="flex items-center gap-2 text-xs text-slate-600"
                  >
                    <Navigation :size="15" />
                    Lokasi Check Out
                  </div>

                  <a
                    :href="
                      googleMapsUrl(
                        record.check_out_latitude,
                        record.check_out_longitude
                      )
                    "
                    target="_blank"
                    rel="noopener noreferrer"
                    class="text-xs font-semibold text-blue-600 hover:underline"
                  >
                    Buka Google Maps
                  </a>
                </div>
              </div>

              <div
                v-if="record.check_out_photo_path"
                class="overflow-hidden rounded-lg border border-slate-200"
              >
                <div
                  class="flex items-center gap-2 border-b border-slate-200 bg-slate-50 px-3 py-2"
                >
                  <Camera :size="15" />

                  <span
                    class="text-xs font-medium text-slate-600"
                  >
                    Foto Check Out
                  </span>
                </div>

                <img
                  :src="
                    photoUrl(record.check_out_photo_path)
                  "
                  alt="Foto Check Out"
                  class="max-h-72 w-full object-contain bg-slate-100"
                />
              </div>

            </div>
          </div>
        </div>

        <!-- LOCATION -->
        <div
          class="rounded-xl border border-slate-200 bg-white shadow-sm"
        >
          <div
            class="border-b border-slate-200 px-6 py-4"
          >
            <div class="flex items-center gap-3">
              <div
                class="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600"
              >
                <MapPin :size="18" />
              </div>

              <div>
                <h2 class="font-semibold text-slate-800">
                  Informasi Lokasi
                </h2>

                <p class="text-xs text-slate-500">
                  Lokasi yang digunakan saat absensi.
                </p>
              </div>
            </div>
          </div>

          <div
            class="grid grid-cols-1 gap-5 px-6 py-5 md:grid-cols-3"
          >
            <div>
              <p class="text-xs font-medium text-slate-500">
                Tipe Lokasi
              </p>

              <p class="mt-1 text-sm font-semibold text-slate-800">
                {{ record.location_type || "-" }}
              </p>
            </div>

            <div>
              <p class="text-xs font-medium text-slate-500">
                Location ID
              </p>

              <p class="mt-1 text-sm font-semibold text-slate-800">
                {{ record.location_id || "-" }}
              </p>
            </div>

            <div>
              <p class="text-xs font-medium text-slate-500">
                Status Absensi
              </p>

              <div class="mt-1">
                <span
                  class="inline-flex rounded-full border px-3 py-1.5 text-xs font-semibold"
                  :class="statusClass"
                >
                  {{ statusLabel }}
                </span>
              </div>
            </div>
          </div>
        </div>

        <!-- NOTES -->
        <div
          class="rounded-xl border border-slate-200 bg-white shadow-sm"
        >
          <div
            class="border-b border-slate-200 px-6 py-4"
          >
            <div class="flex items-center gap-3">
              <div
                class="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-100 text-slate-600"
              >
                <FileText :size="18" />
              </div>

              <div>
                <h2 class="font-semibold text-slate-800">
                  Catatan
                </h2>

                <p class="text-xs text-slate-500">
                  Keterangan tambahan.
                </p>
              </div>
            </div>
          </div>

          <div class="px-6 py-5">
            <div
              class="rounded-lg border border-slate-200 bg-slate-50 p-4"
            >
              <p
                class="whitespace-pre-wrap text-sm leading-6 text-slate-700"
              >
                {{ record.notes || "Tidak ada catatan." }}
              </p>
            </div>
          </div>
        </div>

        <!-- APPROVAL -->
        <div
          class="rounded-xl border border-slate-200 bg-white shadow-sm"
        >
          <div
            class="border-b border-slate-200 px-6 py-4"
          >
            <div class="flex items-center gap-3">
              <div
                class="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600"
              >
                <ShieldCheck :size="18" />
              </div>

              <div>
                <h2 class="font-semibold text-slate-800">
                  Persetujuan
                </h2>

                <p class="text-xs text-slate-500">
                  Status verifikasi data absensi.
                </p>
              </div>
            </div>
          </div>

          <div
            class="grid grid-cols-1 gap-5 px-6 py-5 md:grid-cols-3"
          >
            <div>
              <p class="text-xs font-medium text-slate-500">
                Status
              </p>

              <div class="mt-2">
                <span
                  class="inline-flex rounded-full border px-3 py-1.5 text-xs font-semibold"
                  :class="approvalClass"
                >
                  {{ approvalLabel }}
                </span>
              </div>
            </div>

            <div>
              <p class="text-xs font-medium text-slate-500">
                Approved By
              </p>

              <p class="mt-2 text-sm font-semibold text-slate-800">
                {{
                  record.approvedBy?.name ||
                  (record.approved_by
                    ? `User #${record.approved_by}`
                    : "-")
                }}
              </p>
            </div>

            <div>
              <p class="text-xs font-medium text-slate-500">
                Approved At
              </p>

              <p class="mt-2 text-sm font-semibold text-slate-800">
                {{ formatDateTime(record.approved_at) }}
              </p>
            </div>
          </div>
        </div>

        <!-- FOOTER -->
        <div
          class="flex flex-col-reverse gap-2 sm:flex-row sm:justify-between"
        >
          <BaseButton
            variant="outline"
            @click="goBack"
          >
            <ArrowLeft :size="16" />
            Kembali
          </BaseButton>

          <BaseButton
            variant="primary"
            @click="editRecord"
          >
            Edit Absensi
          </BaseButton>
        </div>

      </template>

      <!-- NOT FOUND -->
      <div
        v-if="!loading && !record && !errorMessage"
        class="rounded-xl border border-slate-200 bg-white px-6 py-16 text-center shadow-sm"
      >
        <div class="flex flex-col items-center">
          <div
            class="flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-400"
          >
            <FileText :size="21" />
          </div>

          <h2 class="mt-4 font-semibold text-slate-800">
            Data absensi tidak ditemukan
          </h2>

          <p class="mt-1 text-sm text-slate-500">
            Data yang dicari tidak tersedia.
          </p>

          <div class="mt-5">
            <BaseButton
              variant="secondary"
              @click="goBack"
            >
              <ArrowLeft :size="16" />
              Kembali
            </BaseButton>
          </div>
        </div>
      </div>

    </div>
  </div>
</template>