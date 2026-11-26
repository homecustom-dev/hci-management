<script setup lang="ts">
import { computed, onMounted, ref, watch } from "vue";
import { useRouter } from "vue-router";

import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Eye,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  Users,
} from "lucide-vue-next";

import api from "@/services/api";

import BaseSelect from "@/components/common/BaseSelect.vue";
import BaseActionButton from "@/components/common/BaseActionButton.vue";
import BaseDeleteModal from "@/components/common/BaseDeleteModal.vue";

interface Employee {
  id: number;
  employee_number?: string;
  name: string;

  position?: {
    id?: number;
    code?: string;
    name: string;
  };

  area?: {
    id?: number;
    name: string;
  };

  branch?: {
    id?: number;
    name: string;
  };

  employment_status?: string;
}

interface Shift {
  id: number;
  code: string;
  name: string;
  start_time: string;
  end_time: string;
  is_active?: boolean;
}

interface WorkSchedule {
  id: number;

  employee_id: number;
  shift_id?: number | null;

  schedule_date: string;

  status:
    | "scheduled"
    | "off"
    | "leave"
    | "permission"
    | "sick"
    | "holiday";

  notes?: string | null;

  employee?: Employee;
  shift?: Shift;
}

interface Pagination {
  current_page: number;
  last_page: number;
  per_page: number;
  total: number;
}

const router = useRouter();

/* =========================================================
 * DATA
 * ========================================================= */

const schedules = ref<WorkSchedule[]>([]);
const employees = ref<Employee[]>([]);
const shifts = ref<Shift[]>([]);

const loading = ref(false);
const loadingMaster = ref(false);
const errorMessage = ref("");

/* =========================================================
 * FILTER
 * ========================================================= */

const search = ref("");
const shiftFilter = ref("");
const statusFilter = ref("");
const dateFilter = ref("");

const pagination = ref<Pagination>({
  current_page: 1,
  last_page: 1,
  per_page: 15,
  total: 0,
});

/* =========================================================
 * DELETE
 * ========================================================= */

const showDeleteModal = ref(false);
const deletingSchedule = ref<WorkSchedule | null>(null);
const deleting = ref(false);

/* =========================================================
 * OPTIONS
 * ========================================================= */

const statusOptions = [
  {
    value: "",
    label: "Semua Status",
  },
  {
    value: "scheduled",
    label: "Terjadwal",
  },
  {
    value: "off",
    label: "Libur",
  },
  {
    value: "leave",
    label: "Cuti",
  },
  {
    value: "permission",
    label: "Izin",
  },
  {
    value: "sick",
    label: "Sakit",
  },
  {
    value: "holiday",
    label: "Hari Libur",
  },
];

const shiftOptions = computed(() => [
  {
    value: "",
    label: "Semua Shift",
  },

  ...shifts.value
    .filter((item) => item.is_active !== false)
    .map((item) => ({
      value: String(item.id),
      label: `${item.code} - ${item.name}`,
    })),
]);

/* =========================================================
 * COMPUTED
 * ========================================================= */

const totalSchedules = computed(() => {
  return pagination.value.total;
});

const scheduledCount = computed(() => {
  return schedules.value.filter(
    (item) => item.status === "scheduled"
  ).length;
});

const offCount = computed(() => {
  return schedules.value.filter(
    (item) => item.status === "off"
  ).length;
});

/* =========================================================
 * HELPERS
 * ========================================================= */

function extractList(response: any): any[] {
  const data = response?.data;

  if (Array.isArray(data)) {
    return data;
  }

  if (Array.isArray(data?.data)) {
    return data.data;
  }

  return [];
}

function formatDate(value?: string) {
  if (!value) {
    return "-";
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "-";
  }

  return date.toLocaleDateString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function statusLabel(status: string) {
  const found = statusOptions.find(
    (item) => item.value === status
  );

  return found?.label ?? status;
}

function statusClass(status: string) {
  switch (status) {
    case "scheduled":
      return "bg-emerald-50 text-emerald-700 border-emerald-100";

    case "off":
      return "bg-slate-100 text-slate-600 border-slate-200";

    case "leave":
      return "bg-blue-50 text-blue-700 border-blue-100";

    case "permission":
      return "bg-amber-50 text-amber-700 border-amber-100";

    case "sick":
      return "bg-red-50 text-red-700 border-red-100";

    case "holiday":
      return "bg-purple-50 text-purple-700 border-purple-100";

    default:
      return "bg-slate-100 text-slate-600 border-slate-200";
  }
}

function shiftLabel(schedule: WorkSchedule) {
  if (!schedule.shift) {
    return "-";
  }

  return `${schedule.shift.code} - ${schedule.shift.name}`;
}

/* =========================================================
 * LOAD MASTER
 * ========================================================= */

async function loadEmployees() {
  const response = await api.get("/employees", {
    params: {
      per_page: 1000,
      employment_status: "active",
    },
  });

  const result = response.data?.data;

  employees.value = Array.isArray(result)
    ? result
    : result?.data ?? [];
}

async function loadShifts() {
  const response = await api.get("/hr/shifts", {
    params: {
      per_page: 1000,
      status: "active",
    },
  });

  shifts.value = extractList(response);
}

async function loadMasterData() {
  loadingMaster.value = true;

  try {
    await Promise.all([
      loadEmployees(),
      loadShifts(),
    ]);
  } catch (error: any) {
    console.error(error);
  } finally {
    loadingMaster.value = false;
  }
}

/* =========================================================
 * LOAD SCHEDULE
 * ========================================================= */

async function loadSchedules(page = 1) {
  loading.value = true;
  errorMessage.value = "";

  try {
    const response = await api.get("/hr/schedules", {
      params: {
        page,
        per_page: pagination.value.per_page,

        search:
          search.value.trim() || undefined,

        shift_id:
          shiftFilter.value || undefined,

        status:
          statusFilter.value || undefined,

        schedule_date:
          dateFilter.value || undefined,
      },
    });

    const result = response.data;

    if (
      result?.data &&
      Array.isArray(result.data.data)
    ) {
      schedules.value = result.data.data;

      pagination.value = {
        current_page:
          result.data.current_page ?? page,

        last_page:
          result.data.last_page ?? 1,

        per_page:
          result.data.per_page ??
          pagination.value.per_page,

        total:
          result.data.total ?? 0,
      };

      return;
    }

    if (Array.isArray(result?.data)) {
      schedules.value = result.data;

      pagination.value = {
        current_page: page,
        last_page: 1,
        per_page: pagination.value.per_page,
        total: result.data.length,
      };

      return;
    }

    schedules.value = [];
  } catch (error: any) {
    console.error(error);

    schedules.value = [];

    if (error.response?.status === 401) {
      errorMessage.value =
        "Sesi login telah berakhir.";
    } else if (error.response?.status === 403) {
      errorMessage.value =
        "Anda tidak memiliki izin melihat jadwal kerja.";
    } else {
      errorMessage.value =
        error.response?.data?.message ??
        "Gagal mengambil data jadwal kerja.";
    }
  } finally {
    loading.value = false;
  }
}

/* =========================================================
 * NAVIGATION
 * ========================================================= */

function addSchedule() {
  router.push("/hr/schedules/new");
}

function openBulkSchedule() {
  router.push("/hr/schedules/bulk");
}

function openEdit(schedule: WorkSchedule) {
  router.push(
    `/hr/schedules/${schedule.id}/edit`
  );
}

/* =========================================================
 * DELETE
 * ========================================================= */

function openDelete(schedule: WorkSchedule) {
  deletingSchedule.value = schedule;
  showDeleteModal.value = true;
}

function closeDeleteModal() {
  if (!deleting.value) {
    showDeleteModal.value = false;
    deletingSchedule.value = null;
  }
}

async function confirmDelete() {
  if (!deletingSchedule.value) {
    return;
  }

  deleting.value = true;

  try {
    await api.delete(
      `/hr/schedules/${deletingSchedule.value.id}`
    );

    showDeleteModal.value = false;
    deletingSchedule.value = null;

    await loadSchedules(
      pagination.value.current_page
    );
  } catch (error: any) {
    console.error(error);

    errorMessage.value =
      error.response?.data?.message ??
      "Gagal menghapus jadwal kerja.";
  } finally {
    deleting.value = false;
  }
}

/* =========================================================
 * PAGINATION
 * ========================================================= */

function changePage(page: number) {
  if (
    loading.value ||
    page < 1 ||
    page > pagination.value.last_page
  ) {
    return;
  }

  loadSchedules(page);
}

function refreshData() {
  loadSchedules(
    pagination.value.current_page
  );
}

/* =========================================================
 * WATCH FILTER
 * ========================================================= */

let searchTimer: ReturnType<
  typeof setTimeout
> | null = null;

watch(
  search,
  () => {
    if (searchTimer) {
      clearTimeout(searchTimer);
    }

    searchTimer = setTimeout(() => {
      loadSchedules(1);
    }, 400);
  }
);

watch(
  [shiftFilter, statusFilter, dateFilter],
  () => {
    loadSchedules(1);
  }
);

/* =========================================================
 * INITIAL
 * ========================================================= */

onMounted(async () => {
  await loadMasterData();
  await loadSchedules(1);
});
</script>

<template>
  <div class="space-y-6">

    <!-- HEADER -->
    <div
      class="flex flex-col justify-between gap-4 lg:flex-row lg:items-center"
    >
      <div>
        <div class="flex items-center gap-2">
          <CalendarDays
            :size="24"
            class="text-slate-600"
          />

          <h1
            class="text-2xl font-bold text-slate-800"
          >
            Jadwal Kerja
          </h1>
        </div>

        <p
          class="mt-1 text-sm text-slate-500"
        >
          Kelola jadwal kerja karyawan berdasarkan
          shift dan tanggal kerja.
        </p>
      </div>

      <div
        class="flex flex-wrap items-center gap-2"
      >
        <!-- MASSAL -->
        <button
          type="button"
          @click="openBulkSchedule"
          class="inline-flex h-10 items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
        >
          <Users :size="16" />
          Jadwal Massal
        </button>

        <!-- TAMBAH -->
        <button
          type="button"
          @click="addSchedule"
          class="inline-flex h-10 items-center gap-2 rounded-lg bg-slate-800 px-4 text-sm font-semibold text-white transition hover:bg-slate-700"
        >
          <Plus :size="17" />
          Tambah Jadwal
        </button>
      </div>
    </div>

    <!-- STATISTICS -->
    <div
      class="grid grid-cols-1 gap-4 sm:grid-cols-3"
    >
      <div
        class="rounded-xl border border-slate-200 bg-white p-5"
      >
        <div
          class="flex items-center justify-between"
        >
          <div>
            <p
              class="text-xs font-medium uppercase tracking-wide text-slate-400"
            >
              Total Jadwal
            </p>

            <p
              class="mt-2 text-2xl font-bold text-slate-800"
            >
              {{ totalSchedules }}
            </p>
          </div>

          <div
            class="flex h-10 w-10 items-center justify-center rounded-lg bg-slate-100 text-slate-600"
          >
            <CalendarDays :size="19" />
          </div>
        </div>
      </div>

      <div
        class="rounded-xl border border-emerald-100 bg-white p-5"
      >
        <div
          class="flex items-center justify-between"
        >
          <div>
            <p
              class="text-xs font-medium uppercase tracking-wide text-slate-400"
            >
              Terjadwal
            </p>

            <p
              class="mt-2 text-2xl font-bold text-emerald-600"
            >
              {{ scheduledCount }}
            </p>
          </div>

          <div
            class="flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600"
          >
            <CalendarDays :size="19" />
          </div>
        </div>
      </div>

      <div
        class="rounded-xl border border-slate-200 bg-white p-5"
      >
        <div
          class="flex items-center justify-between"
        >
          <div>
            <p
              class="text-xs font-medium uppercase tracking-wide text-slate-400"
            >
              Libur
            </p>

            <p
              class="mt-2 text-2xl font-bold text-slate-600"
            >
              {{ offCount }}
            </p>
          </div>

          <div
            class="flex h-10 w-10 items-center justify-center rounded-lg bg-slate-100 text-slate-600"
          >
            <CalendarDays :size="19" />
          </div>
        </div>
      </div>
    </div>

    <!-- ERROR -->
    <div
      v-if="errorMessage"
      class="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
    >
      {{ errorMessage }}
    </div>

    <!-- FILTER -->
    <div
      class="rounded-xl border border-slate-200 bg-white p-4"
    >
      <div
        class="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-4"
      >
        <!-- SEARCH -->
        <div class="relative">
          <Search
            :size="16"
            class="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
          />

          <input
            v-model="search"
            type="text"
            placeholder="Cari karyawan..."
            class="h-10 w-full rounded-lg border border-slate-200 bg-white pl-9 pr-3 text-sm outline-none transition focus:border-slate-400 focus:ring-1 focus:ring-slate-300"
          />
        </div>

        <!-- SHIFT -->
        <BaseSelect
          v-model="shiftFilter"
          :options="shiftOptions"
          placeholder="Semua Shift"
        />

        <!-- STATUS -->
        <BaseSelect
          v-model="statusFilter"
          :options="statusOptions"
          placeholder="Semua Status"
        />

        <!-- DATE -->
        <div class="flex gap-2">
          <input
            v-model="dateFilter"
            type="date"
            class="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm outline-none transition focus:border-slate-400 focus:ring-1 focus:ring-slate-300"
          />

          <button
            type="button"
            title="Refresh"
            @click="refreshData"
            class="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-50"
          >
            <RefreshCw
              :size="16"
              :class="{
                'animate-spin': loading,
              }"
            />
          </button>
        </div>
      </div>
    </div>

    <!-- TABLE -->
    <div
      class="overflow-hidden rounded-xl border border-slate-200 bg-white"
    >
      <div
        class="overflow-x-auto"
      >
        <table
          class="min-w-[1050px] w-full text-sm"
        >
          <thead
            class="border-b border-slate-200 bg-slate-50"
          >
            <tr>
              <th
                class="px-5 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-500"
              >
                Tanggal
              </th>

              <th
                class="px-5 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-500"
              >
                Karyawan
              </th>

              <th
                class="px-5 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-500"
              >
                Jabatan
              </th>

              <th
                class="px-5 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-500"
              >
                Area / Cabang
              </th>

              <th
                class="px-5 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-500"
              >
                Shift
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
            <!-- LOADING -->
            <tr v-if="loading">
              <td
                colspan="7"
                class="px-5 py-12 text-center"
              >
                <div
                  class="inline-flex items-center gap-2 text-sm text-slate-500"
                >
                  <span
                    class="h-4 w-4 animate-spin rounded-full border-2 border-slate-300 border-t-slate-700"
                  />

                  Memuat jadwal...
                </div>
              </td>
            </tr>

            <!-- EMPTY -->
            <tr
              v-else-if="!schedules.length"
            >
              <td
                colspan="7"
                class="px-5 py-12 text-center"
              >
                <div
                  class="mx-auto flex max-w-sm flex-col items-center"
                >
                  <div
                    class="flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-500"
                  >
                    <CalendarDays :size="22" />
                  </div>

                  <p
                    class="mt-3 font-semibold text-slate-700"
                  >
                    Belum ada jadwal
                  </p>

                  <p
                    class="mt-1 text-xs text-slate-400"
                  >
                    Tambahkan jadwal secara manual
                    atau gunakan fitur Jadwal Massal.
                  </p>
                </div>
              </td>
            </tr>

            <!-- DATA -->
            <tr
              v-for="schedule in schedules"
              :key="schedule.id"
              class="transition hover:bg-slate-50"
            >
              <!-- DATE -->
              <td class="px-5 py-4">
                <p
                  class="font-semibold text-slate-700"
                >
                  {{ formatDate(schedule.schedule_date) }}
                </p>
              </td>

              <!-- EMPLOYEE -->
              <td class="px-5 py-4">
                <div class="flex items-center gap-3">
                  <div
                    class="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-slate-100 text-xs font-bold text-slate-600"
                  >
                    {{
                      schedule.employee?.name
                        ?.charAt(0)
                        ?.toUpperCase() ?? "?"
                    }}
                  </div>

                  <div>
                    <p
                      class="font-semibold text-slate-800"
                    >
                      {{
                        schedule.employee?.name ??
                        "-"
                      }}
                    </p>

                    <p
                      class="mt-0.5 text-xs text-slate-400"
                    >
                      {{
                        schedule.employee
                          ?.employee_number ?? "-"
                      }}
                    </p>
                  </div>
                </div>
              </td>

              <!-- POSITION -->
              <td class="px-5 py-4">
                <p
                  class="text-sm text-slate-700"
                >
                  {{
                    schedule.employee?.position
                      ?.name ?? "-"
                  }}
                </p>
              </td>

              <!-- AREA BRANCH -->
              <td class="px-5 py-4">
                <p
                  class="text-sm text-slate-700"
                >
                  {{
                    schedule.employee?.area
                      ?.name ?? "-"
                  }}
                </p>

                <p
                  class="mt-0.5 text-xs text-slate-400"
                >
                  {{
                    schedule.employee?.branch
                      ?.name ?? "-"
                  }}
                </p>
              </td>

              <!-- SHIFT -->
              <td class="px-5 py-4">
                <div
                  v-if="schedule.shift"
                >
                  <p
                    class="font-medium text-slate-700"
                  >
                    {{ schedule.shift.name }}
                  </p>

                  <p
                    class="mt-0.5 text-xs text-slate-400"
                  >
                    {{ schedule.shift.code }}
                    ·
                    {{ schedule.shift.start_time }}
                    -
                    {{ schedule.shift.end_time }}
                  </p>
                </div>

                <span
                  v-else
                  class="text-slate-400"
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
                      schedule.status
                    )
                  "
                >
                  {{
                    statusLabel(
                      schedule.status
                    )
                  }}
                </span>
              </td>

              <!-- ACTION -->
              <td class="px-5 py-4">
                <div
                  class="flex justify-end gap-1.5"
                >
                  <BaseActionButton
                    title="Lihat"
                    @click="
                      router.push(
                        `/hr/schedules/${schedule.id}/edit`
                      )
                    "
                  >
                    <Eye :size="15" />
                  </BaseActionButton>

                  <BaseActionButton
                    variant="primary"
                    title="Edit"
                    @click="
                      openEdit(schedule)
                    "
                  >
                    <Pencil :size="15" />
                  </BaseActionButton>

                  <BaseActionButton
                    variant="danger"
                    title="Hapus"
                    @click="
                      openDelete(schedule)
                    "
                  >
                    <Trash2 :size="15" />
                  </BaseActionButton>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <!-- PAGINATION -->
      <div
        v-if="pagination.total > 0"
        class="flex flex-col gap-3 border-t border-slate-200 px-5 py-4 sm:flex-row sm:items-center sm:justify-between"
      >
        <p
          class="text-xs text-slate-500"
        >
          Menampilkan
          <span class="font-semibold text-slate-700">
            {{ schedules.length }}
          </span>
          dari
          <span class="font-semibold text-slate-700">
            {{ pagination.total }}
          </span>
          jadwal
        </p>

        <div
          class="flex items-center gap-1"
        >
          <button
            type="button"
            :disabled="
              pagination.current_page <= 1 ||
              loading
            "
            @click="
              changePage(
                pagination.current_page - 1
              )
            "
            class="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-500 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <ChevronLeft :size="16" />
          </button>

          <div
            class="flex h-9 min-w-9 items-center justify-center rounded-lg bg-slate-800 px-3 text-xs font-semibold text-white"
          >
            {{ pagination.current_page }}
          </div>

          <button
            type="button"
            :disabled="
              pagination.current_page >=
                pagination.last_page ||
              loading
            "
            @click="
              changePage(
                pagination.current_page + 1
              )
            "
            class="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-500 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <ChevronRight :size="16" />
          </button>
        </div>
      </div>
    </div>

    <!-- DELETE MODAL -->
    <BaseDeleteModal
      :show="showDeleteModal"
      title="Hapus Jadwal Kerja"
      description="Apakah Anda yakin ingin menghapus jadwal kerja berikut?"
      :item-name="
        deletingSchedule?.employee?.name ??
        ''
      "
      :item-code="
        deletingSchedule
          ? formatDate(
              deletingSchedule.schedule_date
            )
          : ''
      "
      :loading="deleting"
      @close="closeDeleteModal"
      @confirm="confirmDelete"
    />
  </div>
</template>