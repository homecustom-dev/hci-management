<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import { useRoute, useRouter } from "vue-router";
import {
  ArrowLeft,
  CalendarDays,
  CheckCircle2,
  Clock3,
  MapPin,
  Save,
  UserCheck,
} from "lucide-vue-next";

import api from "@/services/api";
import BaseButton from "@/components/common/BaseButton.vue";

const route = useRoute();
const router = useRouter();

const isEdit = computed(() => !!route.params.id);

interface Employee {
  id: number;
  employee_code?: string;
  name: string;
  position?: {
    id: number;
    name: string;
  };
}

interface Shift {
  id: number;
  name: string;
  start_time?: string;
  end_time?: string;
}

interface WorkSchedule {
  id: number;
  employee_id: number;
  schedule_date: string;
  status: string;
  shift?: Shift;
}

const employees = ref<Employee[]>([]);
const schedules = ref<WorkSchedule[]>([]);

const loading = ref(false);
const loadingEmployees = ref(false);
const loadingSchedules = ref(false);

const errorMessage = ref("");

const form = ref({
  employee_id: "",
  work_schedule_id: "",
  attendance_date: "",
  location_type: "branch",
  location_id: "",
  check_in_at: "",
  check_in_latitude: "",
  check_in_longitude: "",
  check_in_accuracy_meters: "",
  check_in_distance_meters: "",
  check_out_at: "",
  check_out_latitude: "",
  check_out_longitude: "",
  check_out_accuracy_meters: "",
  check_out_distance_meters: "",
  status: "present",
  notes: "",
});

const statusOptions = [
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

const locationOptions = [
  { value: "area", label: "Area" },
  { value: "branch", label: "Cabang" },
];

const selectedEmployee = computed(() => {
  return employees.value.find(
    (employee) =>
      employee.id === Number(form.value.employee_id)
  );
});

const selectedSchedule = computed(() => {
  return schedules.value.find(
    (schedule) =>
      schedule.id === Number(form.value.work_schedule_id)
  );
});

const selectedShift = computed(() => {
  return selectedSchedule.value?.shift ?? null;
});

function formatShiftTime(shift?: Shift | null) {
  if (!shift) return "-";

  const start = shift.start_time?.slice(0, 5) ?? "";
  const end = shift.end_time?.slice(0, 5) ?? "";

  if (!start && !end) {
    return shift.name;
  }

  return `${shift.name} (${start} - ${end})`;
}

function formatDateForInput(value?: string | null) {
  if (!value) return "";

  if (value.includes("T")) {
    return value.slice(0, 10);
  }

  return value.slice(0, 10);
}

function formatDateTimeForInput(value?: string | null) {
  if (!value) return "";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "";
  }

  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  const hours = String(date.getHours()).padStart(2, "0");
  const minutes = String(date.getMinutes()).padStart(2, "0");

  return `${year}-${month}-${day}T${hours}:${minutes}`;
}

async function loadEmployees() {
  loadingEmployees.value = true;

  try {
    const response = await api.get("/employees", {
      params: {
        per_page: 1000,
      },
    });

    const data = response.data;

    employees.value = Array.isArray(data)
      ? data
      : data.data ?? [];
  } catch (error) {
    console.error("Gagal memuat karyawan:", error);
    errorMessage.value = "Gagal memuat daftar karyawan.";
  } finally {
    loadingEmployees.value = false;
  }
}

async function loadSchedules() {
  if (!form.value.employee_id || !form.value.attendance_date) {
    schedules.value = [];
    form.value.work_schedule_id = "";
    return;
  }

  loadingSchedules.value = true;

  try {
    const response = await api.get("/hr/schedules", {
      params: {
        employee_id: form.value.employee_id,
        date: form.value.attendance_date,
        per_page: 100,
      },
    });

    const data = response.data;

    schedules.value = Array.isArray(data)
      ? data
      : data.data ?? [];

    /*
     * Jika hanya ada satu jadwal pada tanggal tersebut,
     * otomatis pilih jadwal tersebut.
     */
    if (
      schedules.value.length === 1 &&
      !form.value.work_schedule_id
    ) {
      form.value.work_schedule_id = String(
        schedules.value[0].id
      );
    }
  } catch (error) {
    console.error("Gagal memuat jadwal:", error);
    schedules.value = [];
  } finally {
    loadingSchedules.value = false;
  }
}

async function loadDetail() {
  if (!route.params.id) return;

  loading.value = true;
  errorMessage.value = "";

  try {
    const response = await api.get(
      `/hr/attendance/${route.params.id}`
    );

    const data = response.data.data ?? response.data;

    form.value = {
      employee_id: String(data.employee_id ?? ""),
      work_schedule_id: data.work_schedule_id
        ? String(data.work_schedule_id)
        : "",
      attendance_date: formatDateForInput(
        data.attendance_date
      ),
      location_type: data.location_type ?? "branch",
      location_id: data.location_id
        ? String(data.location_id)
        : "",
      check_in_at: formatDateTimeForInput(
        data.check_in_at
      ),
      check_in_latitude:
        data.check_in_latitude != null
          ? String(data.check_in_latitude)
          : "",
      check_in_longitude:
        data.check_in_longitude != null
          ? String(data.check_in_longitude)
          : "",
      check_in_accuracy_meters:
        data.check_in_accuracy_meters != null
          ? String(data.check_in_accuracy_meters)
          : "",
      check_in_distance_meters:
        data.check_in_distance_meters != null
          ? String(data.check_in_distance_meters)
          : "",
      check_out_at: formatDateTimeForInput(
        data.check_out_at
      ),
      check_out_latitude:
        data.check_out_latitude != null
          ? String(data.check_out_latitude)
          : "",
      check_out_longitude:
        data.check_out_longitude != null
          ? String(data.check_out_longitude)
          : "",
      check_out_accuracy_meters:
        data.check_out_accuracy_meters != null
          ? String(data.check_out_accuracy_meters)
          : "",
      check_out_distance_meters:
        data.check_out_distance_meters != null
          ? String(data.check_out_distance_meters)
          : "",
      status: data.status ?? "present",
      notes: data.notes ?? "",
    };

    await loadSchedules();
  } catch (error) {
    console.error("Gagal memuat detail absensi:", error);
    errorMessage.value =
      "Data absensi tidak dapat dimuat.";
  } finally {
    loading.value = false;
  }
}

function toNullableNumber(value: string) {
  if (value === "") return null;

  const number = Number(value);

  return Number.isNaN(number) ? null : number;
}

function buildPayload() {
  return {
    employee_id: Number(form.value.employee_id),
    work_schedule_id: form.value.work_schedule_id
      ? Number(form.value.work_schedule_id)
      : null,

    attendance_date: form.value.attendance_date,

    location_type: form.value.location_type,
    location_id: Number(form.value.location_id),

    check_in_at: form.value.check_in_at || null,
    check_in_latitude: toNullableNumber(
      form.value.check_in_latitude
    ),
    check_in_longitude: toNullableNumber(
      form.value.check_in_longitude
    ),
    check_in_accuracy_meters: toNullableNumber(
      form.value.check_in_accuracy_meters
    ),
    check_in_distance_meters:
      form.value.check_in_distance_meters
        ? Number(form.value.check_in_distance_meters)
        : null,

    check_out_at: form.value.check_out_at || null,
    check_out_latitude: toNullableNumber(
      form.value.check_out_latitude
    ),
    check_out_longitude: toNullableNumber(
      form.value.check_out_longitude
    ),
    check_out_accuracy_meters: toNullableNumber(
      form.value.check_out_accuracy_meters
    ),
    check_out_distance_meters:
      form.value.check_out_distance_meters
        ? Number(form.value.check_out_distance_meters)
        : null,

    status: form.value.status,
    notes: form.value.notes || null,
  };
}

function validateForm() {
  if (!form.value.employee_id) {
    errorMessage.value = "Karyawan wajib dipilih.";
    return false;
  }

  if (!form.value.attendance_date) {
    errorMessage.value = "Tanggal absensi wajib diisi.";
    return false;
  }

  if (!form.value.location_id) {
    errorMessage.value = "Lokasi absensi wajib diisi.";
    return false;
  }

  if (
    form.value.check_in_at &&
    form.value.check_out_at
  ) {
    const checkIn = new Date(form.value.check_in_at);
    const checkOut = new Date(form.value.check_out_at);

    if (checkOut < checkIn) {
      errorMessage.value =
        "Check out tidak boleh lebih awal dari check in.";
      return false;
    }
  }

  return true;
}

async function submit() {
  errorMessage.value = "";

  if (!validateForm()) {
    return;
  }

  loading.value = true;

  try {
    const payload = buildPayload();

    if (isEdit.value) {
      await api.put(
        `/hr/attendance/${route.params.id}`,
        payload
      );
    } else {
      await api.post("/hr/attendance", payload);
    }

    router.push("/hr/attendance");
  } catch (error: any) {
    console.error("Gagal menyimpan absensi:", error);

    const responseMessage =
      error?.response?.data?.message;

    const validationErrors =
      error?.response?.data?.errors;

    if (validationErrors) {
      const firstError = Object.values(
        validationErrors
      )[0];

      if (Array.isArray(firstError)) {
        errorMessage.value = String(firstError[0]);
      } else {
        errorMessage.value = String(firstError);
      }
    } else {
      errorMessage.value =
        responseMessage ??
        "Data absensi gagal disimpan.";
    }
  } finally {
    loading.value = false;
  }
}

function back() {
  router.push("/hr/attendance");
}

async function useCurrentLocation(type: "in" | "out") {
  errorMessage.value = "";

  if (!navigator.geolocation) {
    errorMessage.value =
      "Browser tidak mendukung GPS.";
    return;
  }

  navigator.geolocation.getCurrentPosition(
    (position) => {
      const latitude =
        position.coords.latitude.toFixed(7);

      const longitude =
        position.coords.longitude.toFixed(7);

      const accuracy =
        position.coords.accuracy.toFixed(2);

      if (type === "in") {
        form.value.check_in_latitude = latitude;
        form.value.check_in_longitude = longitude;
        form.value.check_in_accuracy_meters =
          accuracy;
      } else {
        form.value.check_out_latitude = latitude;
        form.value.check_out_longitude = longitude;
        form.value.check_out_accuracy_meters =
          accuracy;
      }
    },
    (error) => {
      console.error(error);

      errorMessage.value =
        "Lokasi GPS tidak dapat diambil. Pastikan izin lokasi pada browser sudah diberikan.";
    },
    {
      enableHighAccuracy: true,
      timeout: 10000,
      maximumAge: 0,
    }
  );
}

function setCurrentCheckInTime() {
  const now = new Date();

  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(
    2,
    "0"
  );
  const day = String(now.getDate()).padStart(2, "0");
  const hours = String(now.getHours()).padStart(2, "0");
  const minutes = String(now.getMinutes()).padStart(
    2,
    "0"
  );

  form.value.check_in_at =
    `${year}-${month}-${day}T${hours}:${minutes}`;
}

function setCurrentCheckOutTime() {
  const now = new Date();

  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(
    2,
    "0"
  );
  const day = String(now.getDate()).padStart(2, "0");
  const hours = String(now.getHours()).padStart(2, "0");
  const minutes = String(now.getMinutes()).padStart(
    2,
    "0"
  );

  form.value.check_out_at =
    `${year}-${month}-${day}T${hours}:${minutes}`;
}

async function handleEmployeeChange() {
  form.value.work_schedule_id = "";
  schedules.value = [];

  await loadSchedules();
}

async function handleDateChange() {
  form.value.work_schedule_id = "";
  schedules.value = [];

  await loadSchedules();
}

onMounted(async () => {
  await loadEmployees();

  if (isEdit.value) {
    await loadDetail();
  } else {
    const today = new Date();

    const year = today.getFullYear();
    const month = String(
      today.getMonth() + 1
    ).padStart(2, "0");
    const day = String(
      today.getDate()
    ).padStart(2, "0");

    form.value.attendance_date =
      `${year}-${month}-${day}`;
  }
});
</script>

<template>
  <div class="min-h-full p-6">
    <!-- HEADER -->
    <div class="mb-6 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
      <div class="flex items-center gap-3">
        <button
          type="button"
          @click="back"
          class="flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-50"
          title="Kembali"
        >
          <ArrowLeft :size="18" />
        </button>

        <div>
          <h1 class="text-xl font-bold text-slate-800">
            {{ isEdit ? "Edit Absensi" : "Input Absensi" }}
          </h1>

          <p class="mt-1 text-sm text-slate-500">
            {{
              isEdit
                ? "Perbarui data kehadiran karyawan."
                : "Input data kehadiran karyawan secara manual."
            }}
          </p>
        </div>
      </div>
    </div>

    <!-- ERROR -->
    <div
      v-if="errorMessage"
      class="mb-5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
    >
      {{ errorMessage }}
    </div>

    <!-- FORM -->
    <form
      class="space-y-6"
      @submit.prevent="submit"
    >
      <!-- IDENTITAS -->
      <section
        class="rounded-xl border border-slate-200 bg-white shadow-sm"
      >
        <div
          class="border-b border-slate-100 px-6 py-5"
        >
          <div class="flex items-center gap-3">
            <div
              class="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-100 text-slate-600"
            >
              <UserCheck :size="18" />
            </div>

            <div>
              <h2 class="text-sm font-semibold text-slate-800">
                Identitas Absensi
              </h2>

              <p class="mt-1 text-xs text-slate-500">
                Tentukan karyawan dan tanggal absensi.
              </p>
            </div>
          </div>
        </div>

        <div class="grid grid-cols-1 gap-5 p-6 md:grid-cols-2">
          <!-- EMPLOYEE -->
          <div>
            <label class="mb-1.5 block text-sm font-medium text-slate-700">
              Karyawan <span class="text-red-500">*</span>
            </label>

            <select
              v-model="form.employee_id"
              :disabled="loadingEmployees || isEdit"
              @change="handleEmployeeChange"
              class="h-11 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-700 outline-none transition focus:border-slate-400 focus:ring-2 focus:ring-slate-100 disabled:cursor-not-allowed disabled:bg-slate-50"
            >
              <option value="">
                {{
                  loadingEmployees
                    ? "Memuat karyawan..."
                    : "Pilih karyawan"
                }}
              </option>

              <option
                v-for="employee in employees"
                :key="employee.id"
                :value="employee.id"
              >
                {{
                  employee.employee_code
                    ? `${employee.employee_code} - `
                    : ""
                }}{{ employee.name }}
              </option>
            </select>

            <p
              v-if="selectedEmployee?.position"
              class="mt-1.5 text-xs text-slate-500"
            >
              {{ selectedEmployee.position.name }}
            </p>
          </div>

          <!-- DATE -->
          <div>
            <label class="mb-1.5 block text-sm font-medium text-slate-700">
              Tanggal Absensi <span class="text-red-500">*</span>
            </label>

            <div class="relative">
              <CalendarDays
                :size="17"
                class="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              />

              <input
                v-model="form.attendance_date"
                type="date"
                :disabled="isEdit"
                @change="handleDateChange"
                class="h-11 w-full rounded-lg border border-slate-200 bg-white pl-10 pr-3 text-sm text-slate-700 outline-none transition focus:border-slate-400 focus:ring-2 focus:ring-slate-100 disabled:cursor-not-allowed disabled:bg-slate-50"
              />
            </div>
          </div>

          <!-- SCHEDULE -->
          <div class="md:col-span-2">
            <label class="mb-1.5 block text-sm font-medium text-slate-700">
              Jadwal Kerja
            </label>

            <select
              v-model="form.work_schedule_id"
              :disabled="
                loadingSchedules ||
                !form.employee_id ||
                !form.attendance_date
              "
              class="h-11 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-700 outline-none transition focus:border-slate-400 focus:ring-2 focus:ring-slate-100 disabled:cursor-not-allowed disabled:bg-slate-50"
            >
              <option value="">
                {{
                  loadingSchedules
                    ? "Memuat jadwal..."
                    : "Pilih jadwal kerja"
                }}
              </option>

              <option
                v-for="schedule in schedules"
                :key="schedule.id"
                :value="schedule.id"
              >
                {{ schedule.shift?.name ?? "Tanpa Shift" }}
                -
                {{
                  schedule.shift
                    ? `${schedule.shift.start_time?.slice(0, 5) ?? ""} - ${schedule.shift.end_time?.slice(0, 5) ?? ""}`
                    : ""
                }}
                -
                {{ schedule.status }}
              </option>
            </select>

            <div
              v-if="selectedShift"
              class="mt-2 flex items-center gap-2 rounded-lg border border-blue-100 bg-blue-50 px-3 py-2 text-xs text-blue-700"
            >
              <Clock3 :size="15" />

              <span>
                Shift:
                <strong>
                  {{ formatShiftTime(selectedShift) }}
                </strong>
              </span>
            </div>

            <p
              v-else-if="
                form.employee_id &&
                form.attendance_date &&
                !loadingSchedules &&
                schedules.length === 0
              "
              class="mt-2 text-xs text-amber-600"
            >
              Tidak ditemukan jadwal kerja untuk karyawan pada tanggal
              tersebut.
            </p>
          </div>
        </div>
      </section>

      <!-- STATUS -->
      <section
        class="rounded-xl border border-slate-200 bg-white shadow-sm"
      >
        <div
          class="border-b border-slate-100 px-6 py-5"
        >
          <h2 class="text-sm font-semibold text-slate-800">
            Status Kehadiran
          </h2>

          <p class="mt-1 text-xs text-slate-500">
            Tentukan status kehadiran karyawan.
          </p>
        </div>

        <div class="p-6">
          <div class="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            <button
              v-for="option in statusOptions"
              :key="option.value"
              type="button"
              @click="form.status = option.value"
              class="rounded-lg border px-4 py-3 text-left transition"
              :class="
                form.status === option.value
                  ? 'border-slate-800 bg-slate-800 text-white shadow-sm'
                  : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
              "
            >
              <span class="text-xs font-semibold">
                {{ option.label }}
              </span>
            </button>
          </div>
        </div>
      </section>

      <!-- LOCATION -->
      <section
        class="rounded-xl border border-slate-200 bg-white shadow-sm"
      >
        <div
          class="border-b border-slate-100 px-6 py-5"
        >
          <div class="flex items-center gap-3">
            <div
              class="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-100 text-slate-600"
            >
              <MapPin :size="18" />
            </div>

            <div>
              <h2 class="text-sm font-semibold text-slate-800">
                Lokasi Absensi
              </h2>

              <p class="mt-1 text-xs text-slate-500">
                Tentukan lokasi absensi.
              </p>
            </div>
          </div>
        </div>

        <div class="grid grid-cols-1 gap-5 p-6 md:grid-cols-2">
          <!-- TYPE -->
          <div>
            <label class="mb-1.5 block text-sm font-medium text-slate-700">
              Tipe Lokasi
            </label>

            <select
              v-model="form.location_type"
              class="h-11 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-700 outline-none focus:border-slate-400 focus:ring-2 focus:ring-slate-100"
            >
              <option
                v-for="option in locationOptions"
                :key="option.value"
                :value="option.value"
              >
                {{ option.label }}
              </option>
            </select>
          </div>

          <!-- LOCATION ID -->
          <div>
            <label class="mb-1.5 block text-sm font-medium text-slate-700">
              ID Lokasi <span class="text-red-500">*</span>
            </label>

            <input
              v-model="form.location_id"
              type="number"
              min="1"
              placeholder="Contoh: 1"
              class="h-11 w-full rounded-lg border border-slate-200 px-3 text-sm text-slate-700 outline-none focus:border-slate-400 focus:ring-2 focus:ring-slate-100"
            />

            <p class="mt-1.5 text-xs text-slate-400">
              Masukkan ID area/cabang sesuai tipe lokasi.
            </p>
          </div>
        </div>
      </section>

      <!-- CHECK IN -->
      <section
        class="rounded-xl border border-slate-200 bg-white shadow-sm"
      >
        <div
          class="border-b border-slate-100 px-6 py-5"
        >
          <div class="flex items-center gap-3">
            <div
              class="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600"
            >
              <CheckCircle2 :size="18" />
            </div>

            <div>
              <h2 class="text-sm font-semibold text-slate-800">
                Check In
              </h2>

              <p class="mt-1 text-xs text-slate-500">
                Data waktu dan lokasi saat masuk.
              </p>
            </div>
          </div>
        </div>

        <div class="grid grid-cols-1 gap-5 p-6 md:grid-cols-2">
          <!-- TIME -->
          <div>
            <div class="mb-1.5 flex items-center justify-between">
              <label class="block text-sm font-medium text-slate-700">
                Waktu Check In
              </label>

              <button
                type="button"
                @click="setCurrentCheckInTime"
                class="text-xs font-medium text-blue-600 hover:text-blue-700"
              >
                Gunakan waktu sekarang
              </button>
            </div>

            <input
              v-model="form.check_in_at"
              type="datetime-local"
              class="h-11 w-full rounded-lg border border-slate-200 px-3 text-sm text-slate-700 outline-none focus:border-slate-400 focus:ring-2 focus:ring-slate-100"
            />
          </div>

          <!-- DISTANCE -->
          <div>
            <label class="mb-1.5 block text-sm font-medium text-slate-700">
              Jarak dari lokasi (meter)
            </label>

            <input
              v-model="form.check_in_distance_meters"
              type="number"
              min="0"
              placeholder="Contoh: 15"
              class="h-11 w-full rounded-lg border border-slate-200 px-3 text-sm text-slate-700 outline-none focus:border-slate-400 focus:ring-2 focus:ring-slate-100"
            />
          </div>

          <!-- LATITUDE -->
          <div>
            <label class="mb-1.5 block text-sm font-medium text-slate-700">
              Latitude
            </label>

            <input
              v-model="form.check_in_latitude"
              type="text"
              placeholder="-6.1234567"
              class="h-11 w-full rounded-lg border border-slate-200 px-3 text-sm text-slate-700 outline-none focus:border-slate-400 focus:ring-2 focus:ring-slate-100"
            />
          </div>

          <!-- LONGITUDE -->
          <div>
            <label class="mb-1.5 block text-sm font-medium text-slate-700">
              Longitude
            </label>

            <input
              v-model="form.check_in_longitude"
              type="text"
              placeholder="106.1234567"
              class="h-11 w-full rounded-lg border border-slate-200 px-3 text-sm text-slate-700 outline-none focus:border-slate-400 focus:ring-2 focus:ring-slate-100"
            />
          </div>

          <!-- ACCURACY -->
          <div>
            <label class="mb-1.5 block text-sm font-medium text-slate-700">
              Akurasi GPS (meter)
            </label>

            <input
              v-model="form.check_in_accuracy_meters"
              type="number"
              min="0"
              step="0.01"
              placeholder="Contoh: 8.50"
              class="h-11 w-full rounded-lg border border-slate-200 px-3 text-sm text-slate-700 outline-none focus:border-slate-400 focus:ring-2 focus:ring-slate-100"
            />
          </div>

          <!-- GPS BUTTON -->
          <div class="flex items-end">
            <button
              type="button"
              @click="useCurrentLocation('in')"
              class="inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-4 text-sm font-semibold text-emerald-700 transition hover:bg-emerald-100"
            >
              <MapPin :size="17" />
              Ambil Lokasi GPS
            </button>
          </div>
        </div>
      </section>

      <!-- CHECK OUT -->
      <section
        class="rounded-xl border border-slate-200 bg-white shadow-sm"
      >
        <div
          class="border-b border-slate-100 px-6 py-5"
        >
          <div class="flex items-center gap-3">
            <div
              class="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-50 text-blue-600"
            >
              <CheckCircle2 :size="18" />
            </div>

            <div>
              <h2 class="text-sm font-semibold text-slate-800">
                Check Out
              </h2>

              <p class="mt-1 text-xs text-slate-500">
                Data waktu dan lokasi saat pulang.
              </p>
            </div>
          </div>
        </div>

        <div class="grid grid-cols-1 gap-5 p-6 md:grid-cols-2">
          <!-- TIME -->
          <div>
            <div class="mb-1.5 flex items-center justify-between">
              <label class="block text-sm font-medium text-slate-700">
                Waktu Check Out
              </label>

              <button
                type="button"
                @click="setCurrentCheckOutTime"
                class="text-xs font-medium text-blue-600 hover:text-blue-700"
              >
                Gunakan waktu sekarang
              </button>
            </div>

            <input
              v-model="form.check_out_at"
              type="datetime-local"
              class="h-11 w-full rounded-lg border border-slate-200 px-3 text-sm text-slate-700 outline-none focus:border-slate-400 focus:ring-2 focus:ring-slate-100"
            />
          </div>

          <!-- DISTANCE -->
          <div>
            <label class="mb-1.5 block text-sm font-medium text-slate-700">
              Jarak dari lokasi (meter)
            </label>

            <input
              v-model="form.check_out_distance_meters"
              type="number"
              min="0"
              placeholder="Contoh: 20"
              class="h-11 w-full rounded-lg border border-slate-200 px-3 text-sm text-slate-700 outline-none focus:border-slate-400 focus:ring-2 focus:ring-slate-100"
            />
          </div>

          <!-- LATITUDE -->
          <div>
            <label class="mb-1.5 block text-sm font-medium text-slate-700">
              Latitude
            </label>

            <input
              v-model="form.check_out_latitude"
              type="text"
              placeholder="-6.1234567"
              class="h-11 w-full rounded-lg border border-slate-200 px-3 text-sm text-slate-700 outline-none focus:border-slate-400 focus:ring-2 focus:ring-slate-100"
            />
          </div>

          <!-- LONGITUDE -->
          <div>
            <label class="mb-1.5 block text-sm font-medium text-slate-700">
              Longitude
            </label>

            <input
              v-model="form.check_out_longitude"
              type="text"
              placeholder="106.1234567"
              class="h-11 w-full rounded-lg border border-slate-200 px-3 text-sm text-slate-700 outline-none focus:border-slate-400 focus:ring-2 focus:ring-slate-100"
            />
          </div>

          <!-- ACCURACY -->
          <div>
            <label class="mb-1.5 block text-sm font-medium text-slate-700">
              Akurasi GPS (meter)
            </label>

            <input
              v-model="form.check_out_accuracy_meters"
              type="number"
              min="0"
              step="0.01"
              placeholder="Contoh: 8.50"
              class="h-11 w-full rounded-lg border border-slate-200 px-3 text-sm text-slate-700 outline-none focus:border-slate-400 focus:ring-2 focus:ring-slate-100"
            />
          </div>

          <!-- GPS BUTTON -->
          <div class="flex items-end">
            <button
              type="button"
              @click="useCurrentLocation('out')"
              class="inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg border border-blue-200 bg-blue-50 px-4 text-sm font-semibold text-blue-700 transition hover:bg-blue-100"
            >
              <MapPin :size="17" />
              Ambil Lokasi GPS
            </button>
          </div>
        </div>
      </section>

      <!-- NOTES -->
      <section
        class="rounded-xl border border-slate-200 bg-white shadow-sm"
      >
        <div class="border-b border-slate-100 px-6 py-5">
          <h2 class="text-sm font-semibold text-slate-800">
            Catatan
          </h2>

          <p class="mt-1 text-xs text-slate-500">
            Tambahkan keterangan jika diperlukan.
          </p>
        </div>

        <div class="p-6">
          <textarea
            v-model="form.notes"
            rows="4"
            placeholder="Contoh: Absensi manual karena perangkat absensi bermasalah."
            class="w-full rounded-lg border border-slate-200 px-3 py-3 text-sm text-slate-700 outline-none transition focus:border-slate-400 focus:ring-2 focus:ring-slate-100"
          />
        </div>
      </section>

      <!-- ACTION -->
      <div
        class="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end"
      >
        <BaseButton
          type="button"
          variant="outline"
          :disabled="loading"
          @click="back"
        >
          Batal
        </BaseButton>

        <BaseButton
          type="submit"
          variant="primary"
          :loading="loading"
        >
          <Save :size="16" />
          {{ isEdit ? "Simpan Perubahan" : "Simpan Absensi" }}
        </BaseButton>
      </div>
    </form>
  </div>
</template>