<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import {
  Activity,
  CalendarDays,
  CheckCircle2,
  Clock3,
  LogIn,
  LogOut,
  MapPin,
  RefreshCw,
  Search,
  UserCheck,
  UserX,
} from "lucide-vue-next";

import api from "@/services/api";

interface Employee {
  id: number;
  employee_code?: string;
  name: string;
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

interface Attendance {
  id: number;
  employee_id: number;
  work_schedule_id?: number | null;
  attendance_date: string;

  check_in_at?: string | null;
  check_out_at?: string | null;

  check_in_distance_meters?: number | null;
  check_out_distance_meters?: number | null;

  location_type: string;
  location_id: number;

  status: string;

  employee?: Employee;
  work_schedule?: WorkSchedule;
}

interface MonitoringEmployee {
  employee: Employee;
  schedule?: WorkSchedule;
  attendance?: Attendance;
  monitoringStatus:
    | "not-scheduled"
    | "not-check-in"
    | "checked-in"
    | "late"
    | "checked-out";
}

const loading = ref(false);
const employees = ref<Employee[]>([]);
const schedules = ref<WorkSchedule[]>([]);
const attendances = ref<Attendance[]>([]);

const search = ref("");
const statusFilter = ref("");

const selectedDate = ref(getToday());

function getToday() {
  const date = new Date();

  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(
    2,
    "0"
  );
  const day = String(date.getDate()).padStart(
    2,
    "0"
  );

  return `${year}-${month}-${day}`;
}

function formatTime(value?: string | null) {
  if (!value) return "-";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "-";
  }

  return new Intl.DateTimeFormat("id-ID", {
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

function formatDate(value: string) {
  if (!value) return "-";

  const date = new Date(`${value}T00:00:00`);

  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  }).format(date);
}

function employeeName(employee?: Employee) {
  return employee?.name ?? "-";
}

function employeeCode(employee?: Employee) {
  return employee?.employee_code ?? "-";
}

function shiftName(schedule?: WorkSchedule) {
  if (!schedule?.shift) {
    return "Tanpa Shift";
  }

  const start =
    schedule.shift.start_time?.slice(0, 5) ?? "";

  const end =
    schedule.shift.end_time?.slice(0, 5) ?? "";

  if (start || end) {
    return `${schedule.shift.name} (${start} - ${end})`;
  }

  return schedule.shift.name;
}

function statusLabel(status: MonitoringEmployee["monitoringStatus"]) {
  switch (status) {
    case "not-scheduled":
      return "Tidak Terjadwal";

    case "not-check-in":
      return "Belum Check In";

    case "checked-in":
      return "Sudah Check In";

    case "late":
      return "Terlambat";

    case "checked-out":
      return "Selesai";

    default:
      return "-";
  }
}

function statusClass(status: MonitoringEmployee["monitoringStatus"]) {
  switch (status) {
    case "not-scheduled":
      return "border-slate-200 bg-slate-100 text-slate-600";

    case "not-check-in":
      return "border-red-100 bg-red-50 text-red-700";

    case "checked-in":
      return "border-blue-100 bg-blue-50 text-blue-700";

    case "late":
      return "border-amber-100 bg-amber-50 text-amber-700";

    case "checked-out":
      return "border-emerald-100 bg-emerald-50 text-emerald-700";

    default:
      return "border-slate-200 bg-slate-100 text-slate-600";
  }
}

function calculateMonitoringStatus(
  schedule?: WorkSchedule,
  attendance?: Attendance
): MonitoringEmployee["monitoringStatus"] {
  if (!schedule) {
    return "not-scheduled";
  }

  if (!attendance || !attendance.check_in_at) {
    return "not-check-in";
  }

  if (attendance.check_out_at) {
    return "checked-out";
  }

  if (attendance.status === "late") {
    return "late";
  }

  return "checked-in";
}

async function loadData() {
  loading.value = true;

  try {
    const [employeeResponse, scheduleResponse, attendanceResponse] =
      await Promise.all([
        api.get("/employees", {
          params: {
            per_page: 1000,
          },
        }),

        api.get("/hr/schedules", {
          params: {
            date: selectedDate.value,
            per_page: 1000,
          },
        }),

        api.get("/hr/attendance", {
          params: {
            date: selectedDate.value,
            per_page: 1000,
          },
        }),
      ]);

    const employeeData = employeeResponse.data;
    const scheduleData = scheduleResponse.data;
    const attendanceData = attendanceResponse.data;

    employees.value = Array.isArray(employeeData)
      ? employeeData
      : employeeData.data ?? [];

    schedules.value = Array.isArray(scheduleData)
      ? scheduleData
      : scheduleData.data ?? [];

    attendances.value = Array.isArray(attendanceData)
      ? attendanceData
      : attendanceData.data ?? [];
  } catch (error) {
    console.error(
      "Gagal memuat monitoring absensi:",
      error
    );
  } finally {
    loading.value = false;
  }
}

const monitoringRows = computed<MonitoringEmployee[]>(() => {
  const rows: MonitoringEmployee[] = [];

  /*
   * Monitoring difokuskan kepada karyawan yang memiliki
   * jadwal pada tanggal yang dipilih.
   */
  const scheduledEmployeeIds = new Set(
    schedules.value.map(
      (schedule) => schedule.employee_id
    )
  );

  const scheduleMap = new Map<number, WorkSchedule>();

  for (const schedule of schedules.value) {
    scheduleMap.set(
      schedule.employee_id,
      schedule
    );
  }

  const attendanceMap = new Map<number, Attendance>();

  for (const attendance of attendances.value) {
    attendanceMap.set(
      attendance.employee_id,
      attendance
    );
  }

  for (const employee of employees.value) {
    if (!scheduledEmployeeIds.has(employee.id)) {
      continue;
    }

    const schedule = scheduleMap.get(employee.id);
    const attendance = attendanceMap.get(employee.id);

    rows.push({
      employee,
      schedule,
      attendance,
      monitoringStatus:
        calculateMonitoringStatus(
          schedule,
          attendance
        ),
    });
  }

  return rows;
});

const filteredRows = computed(() => {
  const keyword = search.value
    .trim()
    .toLowerCase();

  return monitoringRows.value.filter((row) => {
    const matchesSearch =
      !keyword ||
      row.employee.name
        .toLowerCase()
        .includes(keyword) ||
      (row.employee.employee_code ?? "")
        .toLowerCase()
        .includes(keyword);

    const matchesStatus =
      !statusFilter.value ||
      row.monitoringStatus === statusFilter.value;

    return matchesSearch && matchesStatus;
  });
});

const stats = computed(() => {
  const rows = monitoringRows.value;

  return {
    total: rows.length,

    notCheckIn: rows.filter(
      (row) =>
        row.monitoringStatus === "not-check-in"
    ).length,

    checkedIn: rows.filter(
      (row) =>
        row.monitoringStatus === "checked-in"
    ).length,

    late: rows.filter(
      (row) =>
        row.monitoringStatus === "late"
    ).length,

    checkedOut: rows.filter(
      (row) =>
        row.monitoringStatus === "checked-out"
    ).length,
  };
});

async function refresh() {
  await loadData();
}

async function changeDate() {
  await loadData();
}

onMounted(async () => {
  await loadData();
});
</script>

<template>
  <div class="space-y-6 p-6">
    <!-- HEADER -->
    <div
      class="flex flex-col gap-4 md:flex-row md:items-center md:justify-between"
    >
      <div class="flex items-center gap-3">
        <div
          class="flex h-10 w-10 items-center justify-center rounded-lg bg-slate-800 text-white"
        >
          <Activity :size="20" />
        </div>

        <div>
          <h1 class="text-xl font-bold text-slate-800">
            Monitoring Absensi
          </h1>

          <p class="mt-1 text-sm text-slate-500">
            Pantau kehadiran karyawan berdasarkan jadwal kerja.
          </p>
        </div>
      </div>

      <button
        type="button"
        :disabled="loading"
        @click="refresh"
        class="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
      >
        <RefreshCw
          :size="16"
          :class="loading ? 'animate-spin' : ''"
        />
        Refresh
      </button>
    </div>

    <!-- DATE -->
    <div
      class="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"
    >
      <div
        class="flex flex-col gap-3 md:flex-row md:items-end"
      >
        <div class="w-full md:max-w-xs">
          <label
            class="mb-1.5 block text-xs font-medium text-slate-500"
          >
            Tanggal Monitoring
          </label>

          <div class="relative">
            <CalendarDays
              :size="17"
              class="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            />

            <input
              v-model="selectedDate"
              type="date"
              @change="changeDate"
              class="h-10 w-full rounded-lg border border-slate-200 pl-10 pr-3 text-sm text-slate-700 outline-none focus:border-slate-400 focus:ring-2 focus:ring-slate-100"
            />
          </div>
        </div>

        <div>
          <p class="text-sm font-semibold text-slate-800">
            {{ formatDate(selectedDate) }}
          </p>

          <p class="mt-1 text-xs text-slate-500">
            Monitoring berdasarkan jadwal kerja pada tanggal tersebut.
          </p>
        </div>
      </div>
    </div>

    <!-- STATISTICS -->
    <div class="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
      <!-- TOTAL -->
      <div
        class="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"
      >
        <div class="flex items-center justify-between">
          <div>
            <p class="text-xs font-medium uppercase tracking-wide text-slate-500">
              Terjadwal
            </p>

            <p class="mt-2 text-2xl font-bold text-slate-800">
              {{ stats.total }}
            </p>
          </div>

          <div
            class="flex h-10 w-10 items-center justify-center rounded-lg bg-slate-100 text-slate-600"
          >
            <UserCheck :size="19" />
          </div>
        </div>
      </div>

      <!-- NOT CHECK IN -->
      <div
        class="rounded-xl border border-red-100 bg-white p-4 shadow-sm"
      >
        <div class="flex items-center justify-between">
          <div>
            <p class="text-xs font-medium uppercase tracking-wide text-slate-500">
              Belum Check In
            </p>

            <p class="mt-2 text-2xl font-bold text-red-600">
              {{ stats.notCheckIn }}
            </p>
          </div>

          <div
            class="flex h-10 w-10 items-center justify-center rounded-lg bg-red-50 text-red-600"
          >
            <UserX :size="19" />
          </div>
        </div>
      </div>

      <!-- CHECK IN -->
      <div
        class="rounded-xl border border-blue-100 bg-white p-4 shadow-sm"
      >
        <div class="flex items-center justify-between">
          <div>
            <p class="text-xs font-medium uppercase tracking-wide text-slate-500">
              Sudah Check In
            </p>

            <p class="mt-2 text-2xl font-bold text-blue-600">
              {{ stats.checkedIn }}
            </p>
          </div>

          <div
            class="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-50 text-blue-600"
          >
            <LogIn :size="19" />
          </div>
        </div>
      </div>

      <!-- LATE -->
      <div
        class="rounded-xl border border-amber-100 bg-white p-4 shadow-sm"
      >
        <div class="flex items-center justify-between">
          <div>
            <p class="text-xs font-medium uppercase tracking-wide text-slate-500">
              Terlambat
            </p>

            <p class="mt-2 text-2xl font-bold text-amber-600">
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

      <!-- CHECK OUT -->
      <div
        class="rounded-xl border border-emerald-100 bg-white p-4 shadow-sm"
      >
        <div class="flex items-center justify-between">
          <div>
            <p class="text-xs font-medium uppercase tracking-wide text-slate-500">
              Sudah Check Out
            </p>

            <p class="mt-2 text-2xl font-bold text-emerald-600">
              {{ stats.checkedOut }}
            </p>
          </div>

          <div
            class="flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600"
          >
            <LogOut :size="19" />
          </div>
        </div>
      </div>
    </div>

    <!-- FILTER -->
    <div
      class="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"
    >
      <div class="grid grid-cols-1 gap-3 md:grid-cols-2">
        <!-- SEARCH -->
        <div class="relative">
          <Search
            :size="17"
            class="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
          />

          <input
            v-model="search"
            type="text"
            placeholder="Cari nama / NIK karyawan..."
            class="h-10 w-full rounded-lg border border-slate-200 pl-10 pr-3 text-sm text-slate-700 outline-none focus:border-slate-400 focus:ring-2 focus:ring-slate-100"
          />
        </div>

        <!-- STATUS -->
        <select
          v-model="statusFilter"
          class="h-10 rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-700 outline-none focus:border-slate-400 focus:ring-2 focus:ring-slate-100"
        >
          <option value="">
            Semua Status
          </option>

          <option value="not-check-in">
            Belum Check In
          </option>

          <option value="checked-in">
            Sudah Check In
          </option>

          <option value="late">
            Terlambat
          </option>

          <option value="checked-out">
            Sudah Check Out
          </option>
        </select>
      </div>
    </div>

    <!-- TABLE -->
    <div
      class="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm"
    >
      <div
        class="flex items-center justify-between border-b border-slate-200 px-5 py-4"
      >
        <div>
          <h2 class="text-sm font-semibold text-slate-800">
            Monitoring Karyawan
          </h2>

          <p class="mt-1 text-xs text-slate-500">
            {{ filteredRows.length }} karyawan ditampilkan.
          </p>
        </div>

        <div
          v-if="loading"
          class="flex items-center gap-2 text-xs text-slate-500"
        >
          <span
            class="h-4 w-4 animate-spin rounded-full border-2 border-slate-300 border-t-slate-700"
          />
          Memuat...
        </div>
      </div>

      <div class="overflow-x-auto">
        <table class="w-full min-w-[1000px] text-left">
          <thead class="bg-slate-50">
            <tr class="border-b border-slate-200">
              <th
                class="px-5 py-3 text-xs font-semibold uppercase tracking-wide text-slate-500"
              >
                Karyawan
              </th>

              <th
                class="px-5 py-3 text-xs font-semibold uppercase tracking-wide text-slate-500"
              >
                Shift
              </th>

              <th
                class="px-5 py-3 text-xs font-semibold uppercase tracking-wide text-slate-500"
              >
                Check In
              </th>

              <th
                class="px-5 py-3 text-xs font-semibold uppercase tracking-wide text-slate-500"
              >
                Check Out
              </th>

              <th
                class="px-5 py-3 text-xs font-semibold uppercase tracking-wide text-slate-500"
              >
                Lokasi
              </th>

              <th
                class="px-5 py-3 text-xs font-semibold uppercase tracking-wide text-slate-500"
              >
                Status
              </th>
            </tr>
          </thead>

          <tbody class="divide-y divide-slate-100">
            <!-- LOADING -->
            <tr v-if="loading">
              <td colspan="6" class="px-5 py-12 text-center">
                <div class="flex flex-col items-center">
                  <span
                    class="h-8 w-8 animate-spin rounded-full border-2 border-slate-200 border-t-slate-700"
                  />

                  <p class="mt-3 text-sm text-slate-500">
                    Memuat monitoring absensi...
                  </p>
                </div>
              </td>
            </tr>

            <!-- EMPTY -->
            <tr v-else-if="filteredRows.length === 0">
              <td colspan="6" class="px-5 py-12 text-center">
                <div class="flex flex-col items-center">
                  <div
                    class="flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-400"
                  >
                    <Activity :size="22" />
                  </div>

                  <p class="mt-3 text-sm font-medium text-slate-700">
                    Tidak ada data monitoring
                  </p>

                  <p class="mt-1 text-xs text-slate-500">
                    Tidak ada karyawan yang sesuai dengan filter.
                  </p>
                </div>
              </td>
            </tr>

            <!-- DATA -->
            <tr
              v-for="row in filteredRows"
              :key="row.employee.id"
              class="transition hover:bg-slate-50"
            >
              <!-- EMPLOYEE -->
              <td class="px-5 py-4">
                <div>
                  <p class="text-sm font-semibold text-slate-800">
                    {{ employeeName(row.employee) }}
                  </p>

                  <p class="mt-1 text-xs text-slate-500">
                    {{ employeeCode(row.employee) }}
                  </p>
                </div>
              </td>

              <!-- SHIFT -->
              <td class="px-5 py-4">
                <div class="flex items-center gap-2">
                  <Clock3
                    :size="15"
                    class="text-slate-400"
                  />

                  <p class="text-xs text-slate-600">
                    {{ shiftName(row.schedule) }}
                  </p>
                </div>
              </td>

              <!-- CHECK IN -->
              <td class="px-5 py-4">
                <div class="flex items-center gap-2">
                  <LogIn
                    :size="15"
                    :class="
                      row.attendance?.check_in_at
                        ? 'text-blue-500'
                        : 'text-slate-300'
                    "
                  />

                  <div>
                    <p
                      class="text-sm font-semibold"
                      :class="
                        row.attendance?.check_in_at
                          ? 'text-slate-800'
                          : 'text-slate-400'
                      "
                    >
                      {{ formatTime(row.attendance?.check_in_at) }}
                    </p>

                    <p
                      v-if="
                        row.attendance?.check_in_distance_meters !==
                        null &&
                        row.attendance?.check_in_distance_meters !==
                        undefined
                      "
                      class="mt-1 text-[11px] text-slate-400"
                    >
                      {{
                        row.attendance.check_in_distance_meters
                      }}
                      meter
                    </p>
                  </div>
                </div>
              </td>

              <!-- CHECK OUT -->
              <td class="px-5 py-4">
                <div class="flex items-center gap-2">
                  <LogOut
                    :size="15"
                    :class="
                      row.attendance?.check_out_at
                        ? 'text-emerald-500'
                        : 'text-slate-300'
                    "
                  />

                  <div>
                    <p
                      class="text-sm font-semibold"
                      :class="
                        row.attendance?.check_out_at
                          ? 'text-slate-800'
                          : 'text-slate-400'
                      "
                    >
                      {{ formatTime(row.attendance?.check_out_at) }}
                    </p>

                    <p
                      v-if="
                        row.attendance?.check_out_distance_meters !==
                        null &&
                        row.attendance?.check_out_distance_meters !==
                        undefined
                      "
                      class="mt-1 text-[11px] text-slate-400"
                    >
                      {{
                        row.attendance.check_out_distance_meters
                      }}
                      meter
                    </p>
                  </div>
                </div>
              </td>

              <!-- LOCATION -->
              <td class="px-5 py-4">
                <div class="flex items-center gap-2">
                  <MapPin
                    :size="15"
                    class="text-slate-400"
                  />

                  <div>
                    <p class="text-xs font-semibold text-slate-700">
                      {{
                        row.attendance?.location_type ===
                        "branch"
                          ? "Cabang"
                          : row.attendance?.location_type ===
                            "area"
                            ? "Area"
                            : "-"
                      }}
                    </p>

                    <p
                      v-if="row.attendance"
                      class="mt-1 text-[11px] text-slate-400"
                    >
                      ID {{ row.attendance.location_id }}
                    </p>
                  </div>
                </div>
              </td>

              <!-- STATUS -->
              <td class="px-5 py-4">
                <span
                  class="inline-flex rounded-full border px-2.5 py-1 text-xs font-semibold"
                  :class="
                    statusClass(row.monitoringStatus)
                  "
                >
                  {{ statusLabel(row.monitoringStatus) }}
                </span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- INFORMATION -->
    <div
      class="rounded-xl border border-blue-100 bg-blue-50 px-5 py-4"
    >
      <div class="flex gap-3">
        <div
          class="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-blue-100 text-blue-600"
        >
          <Activity :size="16" />
        </div>

        <div>
          <p class="text-sm font-semibold text-blue-800">
            Cara kerja monitoring
          </p>

          <p class="mt-1 text-xs leading-5 text-blue-700">
            Sistem membandingkan jadwal kerja dengan data absensi.
            Karyawan yang memiliki jadwal tetapi belum memiliki
            check-in akan ditandai sebagai <strong>Belum Check In</strong>.
            Jika check-in sudah ada dan status absensinya terlambat,
            akan ditandai sebagai <strong>Terlambat</strong>.
          </p>
        </div>
      </div>
    </div>
  </div>
</template>