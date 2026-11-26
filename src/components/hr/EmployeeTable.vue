<script setup lang="ts">
import {
  onMounted,
  onBeforeUnmount,
  ref,
  watch,
} from "vue";

import { useRouter } from "vue-router";

import {
  Search,
  RefreshCw,
  Pencil,
  Eye,
  Users,
  UserCheck,
  UserCog,
  UserX,
  ChevronLeft,
  ChevronRight,
  Trash2,
} from "lucide-vue-next";

import api from "@/services/api";

import BaseSelect from "@/components/common/BaseSelect.vue";
import BaseActionButton from "@/components/common/BaseActionButton.vue";
import BaseDeleteModal from "@/components/common/BaseDeleteModal.vue";

type Employee = {
  id: number;
  employee_number: string;
  name: string;
  phone?: string;
  email?: string;

  position?: {
    id?: number;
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

  join_date?: string;
  employment_status: string;
};

type Pagination = {
  current_page: number;
  last_page: number;
  total: number;
};

type Statistics = {
  total: number;
  active: number;
  training: number;
  probation: number;
  resigned: number;
  terminated: number;
};

const router = useRouter();

/* =========================================================
 * DATA
 * ========================================================= */

const employees = ref<Employee[]>([]);

const search = ref("");

const status = ref<string | number | null>("");

const loading = ref(false);

const statisticsLoading = ref(false);

const error = ref("");

const statisticsError = ref("");

const pagination = ref<Pagination>({
  current_page: 1,
  last_page: 1,
  total: 0,
});

const statistics = ref<Statistics>({
  total: 0,
  active: 0,
  training: 0,
  probation: 0,
  resigned: 0,
  terminated: 0,
});

/* =========================================================
 * DELETE MODAL
 * ========================================================= */

const showDeleteModal = ref(false);

const deleteTarget = ref<Employee | null>(null);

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
    value: "training",
    label: "Training",
  },
  {
    value: "probation",
    label: "Probation",
  },
  {
    value: "active",
    label: "Aktif",
  },
  {
    value: "resigned",
    label: "Resign",
  },
  {
    value: "terminated",
    label: "Diberhentikan",
  },
];

/* =========================================================
 * STATISTICS
 * ========================================================= */

async function loadStatistics() {
  statisticsLoading.value = true;
  statisticsError.value = "";

  try {
    const [
      totalResponse,
      activeResponse,
      trainingResponse,
      probationResponse,
      resignedResponse,
      terminatedResponse,
    ] = await Promise.all([
      api.get("/employees", {
        params: {
          per_page: 1,
        },
      }),

      api.get("/employees", {
        params: {
          employment_status: "active",
          per_page: 1,
        },
      }),

      api.get("/employees", {
        params: {
          employment_status: "training",
          per_page: 1,
        },
      }),

      api.get("/employees", {
        params: {
          employment_status: "probation",
          per_page: 1,
        },
      }),

      api.get("/employees", {
        params: {
          employment_status: "resigned",
          per_page: 1,
        },
      }),

      api.get("/employees", {
        params: {
          employment_status: "terminated",
          per_page: 1,
        },
      }),
    ]);

    statistics.value = {
      total:
        totalResponse.data.data?.total ?? 0,

      active:
        activeResponse.data.data?.total ?? 0,

      training:
        trainingResponse.data.data?.total ?? 0,

      probation:
        probationResponse.data.data?.total ?? 0,

      resigned:
        resignedResponse.data.data?.total ?? 0,

      terminated:
        terminatedResponse.data.data?.total ?? 0,
    };
  } catch (err: any) {
    statisticsError.value =
      err.response?.data?.message ??
      "Gagal mengambil statistik karyawan.";
  } finally {
    statisticsLoading.value = false;
  }
}

/* =========================================================
 * HELPERS
 * ========================================================= */

function statusLabel(value: string) {
  return (
    statusOptions.find(
      (item) => item.value === value
    )?.label ?? value
  );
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

/* =========================================================
 * LOAD EMPLOYEES
 * ========================================================= */

async function loadEmployees(page = 1) {
  loading.value = true;
  error.value = "";

  try {
    const response = await api.get(
      "/employees",
      {
        params: {
          search:
            search.value || undefined,

          employment_status:
            status.value || undefined,

          page,

          per_page: 10,
        },
      }
    );

    const result = response.data.data;

    employees.value =
      result.data ?? [];

    pagination.value = {
      current_page:
        result.current_page ?? 1,

      last_page:
        result.last_page ?? 1,

      total:
        result.total ?? 0,
    };
  } catch (err: any) {
    employees.value = [];

    if (err.response?.status === 401) {
      error.value =
        "Sesi login belum tersedia atau sudah berakhir.";
    } else if (err.response?.status === 403) {
      error.value =
        "Kamu tidak memiliki akses melihat data karyawan.";
    } else {
      error.value =
        err.response?.data?.message ??
        "Gagal mengambil data karyawan. Periksa koneksi Laravel API.";
    }
  } finally {
    loading.value = false;
  }
}

/* =========================================================
 * REFRESH ALL DATA
 * ========================================================= */

async function refreshData() {
  await Promise.all([
    loadEmployees(1),
    loadStatistics(),
  ]);
}

/* =========================================================
 * PAGINATION
 * ========================================================= */

function changePage(page: number) {
  if (
    page < 1 ||
    page > pagination.value.last_page ||
    loading.value
  ) {
    return;
  }

  loadEmployees(page);
}

/* =========================================================
 * SEARCH / FILTER
 * ========================================================= */

let searchTimeout:
  ReturnType<typeof setTimeout> | undefined;

watch(
  [search, status],
  () => {
    if (searchTimeout) {
      clearTimeout(searchTimeout);
    }

    searchTimeout = setTimeout(() => {
      loadEmployees(1);
    }, 400);
  }
);

/* =========================================================
 * NAVIGATION
 * ========================================================= */

function addEmployee() {
  router.push("/hr/employees/new");
}

function viewEmployee(id: number) {
  router.push(`/hr/employees/${id}`);
}

function editEmployee(id: number) {
  router.push(`/hr/employees/${id}/edit`);
}

/* =========================================================
 * DELETE EMPLOYEE
 * ========================================================= */

function deleteEmployee(employee: Employee) {
  deleteTarget.value = employee;
  showDeleteModal.value = true;
}

async function confirmDeleteEmployee() {
  if (!deleteTarget.value) {
    return;
  }

  try {
    deleting.value = true;
    error.value = "";

    await api.delete(
      `/employees/${deleteTarget.value.id}`
    );

    showDeleteModal.value = false;
    deleteTarget.value = null;

    await refreshData();
  } catch (err: any) {
    error.value =
      err.response?.data?.message ??
      "Gagal menghapus data karyawan.";
  } finally {
    deleting.value = false;
  }
}

function closeDeleteModal() {
  if (deleting.value) {
    return;
  }

  showDeleteModal.value = false;
  deleteTarget.value = null;
}

/* =========================================================
 * LIFECYCLE
 * ========================================================= */

onMounted(() => {
  loadEmployees();
  loadStatistics();
});

onBeforeUnmount(() => {
  if (searchTimeout) {
    clearTimeout(searchTimeout);
  }
});
</script>

<template>
  <div class="space-y-6">

    <!-- ================================================= -->
    <!-- STATISTIC CARDS -->
    <!-- ================================================= -->

    <div
      class="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
    >

      <!-- TOTAL KARYAWAN -->

      <div
        class="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
      >
        <div
          class="flex items-start justify-between"
        >

          <div>
            <p
              class="text-sm font-medium text-slate-500"
            >
              Total Karyawan
            </p>

            <p
              v-if="!statisticsLoading"
              class="mt-2 text-3xl font-bold text-slate-800"
            >
              {{ statistics.total }}
            </p>

            <div
              v-else
              class="mt-3 h-8 w-16 animate-pulse rounded-md bg-slate-100"
            ></div>

            <p
              class="mt-1 text-xs text-slate-400"
            >
              Seluruh karyawan terdaftar
            </p>
          </div>

          <div
            class="flex h-11 w-11 items-center justify-center rounded-xl bg-slate-100 text-slate-600"
          >
            <Users :size="21" />
          </div>

        </div>
      </div>

      <!-- AKTIF -->

      <div
        class="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
      >
        <div
          class="flex items-start justify-between"
        >

          <div>
            <p
              class="text-sm font-medium text-slate-500"
            >
              Karyawan Aktif
            </p>

            <p
              v-if="!statisticsLoading"
              class="mt-2 text-3xl font-bold text-slate-800"
            >
              {{ statistics.active }}
            </p>

            <div
              v-else
              class="mt-3 h-8 w-16 animate-pulse rounded-md bg-slate-100"
            ></div>

            <p
              class="mt-1 text-xs text-slate-400"
            >
              Status aktif
            </p>
          </div>

          <div
            class="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600"
          >
            <UserCheck :size="21" />
          </div>

        </div>
      </div>

      <!-- TRAINING / PROBATION -->

      <div
        class="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
      >
        <div
          class="flex items-start justify-between"
        >

          <div>
            <p
              class="text-sm font-medium text-slate-500"
            >
              Training / Probation
            </p>

            <p
              v-if="!statisticsLoading"
              class="mt-2 text-3xl font-bold text-slate-800"
            >
              {{
                statistics.training +
                statistics.probation
              }}
            </p>

            <div
              v-else
              class="mt-3 h-8 w-16 animate-pulse rounded-md bg-slate-100"
            ></div>

            <p
              class="mt-1 text-xs text-slate-400"
            >
              Karyawan tahap awal
            </p>
          </div>

          <div
            class="flex h-11 w-11 items-center justify-center rounded-xl bg-amber-50 text-amber-600"
          >
            <UserCog :size="21" />
          </div>

        </div>
      </div>

      <!-- TIDAK AKTIF -->

      <div
        class="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
      >
        <div
          class="flex items-start justify-between"
        >

          <div>
            <p
              class="text-sm font-medium text-slate-500"
            >
              Resign / Diberhentikan
            </p>

            <p
              v-if="!statisticsLoading"
              class="mt-2 text-3xl font-bold text-slate-800"
            >
              {{
                statistics.resigned +
                statistics.terminated
              }}
            </p>

            <div
              v-else
              class="mt-3 h-8 w-16 animate-pulse rounded-md bg-slate-100"
            ></div>

            <p
              class="mt-1 text-xs text-slate-400"
            >
              Karyawan tidak aktif
            </p>
          </div>

          <div
            class="flex h-11 w-11 items-center justify-center rounded-xl bg-red-50 text-red-600"
          >
            <UserX :size="21" />
          </div>

        </div>
      </div>

    </div>

    <!-- STATISTIC ERROR -->

    <div
      v-if="statisticsError"
      class="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-700"
    >
      {{ statisticsError }}
    </div>

    <!-- ================================================= -->
    <!-- FILTER -->
    <!-- ================================================= -->

    <div
      class="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"
    >

      <div
        class="grid grid-cols-1 gap-3 md:grid-cols-[1fr_220px_auto]"
      >

        <!-- SEARCH -->

        <div class="relative">

          <Search
            :size="18"
            class="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
          />

          <input
            v-model="search"
            type="text"
            placeholder="Cari nama, nomor karyawan, email, atau HP..."
            class="h-10 w-full rounded-lg border border-slate-200 bg-white pl-10 pr-3 text-sm text-slate-700 outline-none transition placeholder:text-slate-400 focus:border-slate-400 focus:ring-2 focus:ring-slate-100"
          />

        </div>

        <!-- STATUS -->

        <BaseSelect
          v-model="status"
          :options="statusOptions"
          placeholder="Semua Status"
        />

        <!-- REFRESH -->

        <button
          type="button"
          @click="refreshData"
          :disabled="
            loading ||
            statisticsLoading
          "
          class="flex h-10 items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-4 text-sm font-medium text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
        >

          <RefreshCw
            :size="16"
            :class="
              loading ||
              statisticsLoading
                ? 'animate-spin'
                : ''
            "
          />

          Refresh

        </button>

      </div>

    </div>

    <!-- ================================================= -->
    <!-- ERROR -->
    <!-- ================================================= -->

    <div
      v-if="error"
      class="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700"
    >
      {{ error }}
    </div>

    <!-- ================================================= -->
    <!-- TABLE -->
    <!-- ================================================= -->

    <div
      class="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm"
    >

      <div class="overflow-x-auto">

        <table
          class="w-full min-w-[1050px] text-left text-sm"
        >

          <!-- HEADER -->

          <thead
            class="bg-slate-50 text-xs uppercase text-slate-500"
          >

            <tr>

              <th class="px-5 py-4">
                No.
              </th>

              <th class="px-5 py-4">
                Karyawan
              </th>

              <th class="px-5 py-4">
                Jabatan
              </th>

              <th class="px-5 py-4">
                Area / Cabang
              </th>

              <th class="px-5 py-4">
                Tanggal Masuk
              </th>

              <th class="px-5 py-4">
                Status
              </th>

              <th class="px-5 py-4 text-center">
                Aksi
              </th>

            </tr>

          </thead>

          <!-- BODY -->

          <tbody
            class="divide-y divide-slate-100"
          >

            <!-- LOADING -->

            <tr v-if="loading">

              <td
                colspan="7"
                class="px-5 py-12 text-center text-slate-500"
              >

                <RefreshCw
                  :size="22"
                  class="mx-auto mb-2 animate-spin"
                />

                Memuat data karyawan...

              </td>

            </tr>

            <!-- EMPTY -->

            <tr
              v-else-if="
                employees.length === 0
              "
            >

              <td
                colspan="7"
                class="px-5 py-12 text-center text-slate-400"
              >

                <div
                  class="flex flex-col items-center"
                >

                  <Users
                    :size="30"
                    class="mb-2 text-slate-300"
                  />

                  <p>
                    Belum ada data karyawan.
                  </p>

                </div>

              </td>

            </tr>

            <!-- EMPLOYEE -->

            <tr
              v-for="(employee, index) in employees"
              v-else
              :key="employee.id"
              class="transition hover:bg-slate-50"
            >

              <!-- NO -->

              <td
                class="px-5 py-4 text-slate-500"
              >
                {{
                  (pagination.current_page - 1) *
                    10 +
                  index +
                  1
                }}
              </td>

              <!-- EMPLOYEE -->

              <td class="px-5 py-4">

                <p
                  class="font-semibold text-slate-800"
                >
                  {{ employee.name }}
                </p>

                <p
                  class="mt-1 text-xs text-slate-400"
                >
                  {{ employee.employee_number }}
                </p>

                <p
                  class="mt-1 text-xs text-slate-400"
                >
                  {{ employee.phone || "-" }}
                </p>

              </td>

              <!-- POSITION -->

              <td
                class="px-5 py-4 text-slate-600"
              >
                {{
                  employee.position?.name ||
                  "-"
                }}
              </td>

              <!-- AREA / BRANCH -->

              <td class="px-5 py-4">

                <p class="text-slate-700">
                  {{
                    employee.area?.name ||
                    "-"
                  }}
                </p>

                <p
                  class="mt-1 text-xs text-slate-400"
                >
                  {{
                    employee.branch?.name ||
                    "-"
                  }}
                </p>

              </td>

              <!-- JOIN DATE -->

              <td
                class="px-5 py-4 text-slate-600"
              >
                {{
                  formatDate(
                    employee.join_date
                  )
                }}
              </td>

              <!-- STATUS -->

              <td class="px-5 py-4">

                <span
                  class="inline-flex items-center rounded-md border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-medium text-slate-600"
                >
                  {{
                    statusLabel(
                      employee.employment_status
                    )
                  }}
                </span>

              </td>

              <!-- ACTION -->

              <td class="px-5 py-4">

                <div
                  class="flex items-center justify-center gap-2"
                >

                  <!-- DETAIL -->

                  <BaseActionButton
                    variant="primary"
                    title="Detail Karyawan"
                    @click="viewEmployee(employee.id)"
                  >
                    <Eye :size="15" />
                  </BaseActionButton>

                  <!-- EDIT -->

                  <BaseActionButton
                    title="Edit Karyawan"
                    @click="editEmployee(employee.id)"
                  >
                    <Pencil :size="15" />
                  </BaseActionButton>

                  <!-- DELETE -->

                  <BaseActionButton
                    variant="danger"
                    title="Hapus Karyawan"
                    @click="deleteEmployee(employee)"
                  >
                    <Trash2 :size="15" />
                  </BaseActionButton>

                </div>

              </td>

            </tr>

          </tbody>

        </table>

      </div>

      <!-- ================================================= -->
      <!-- PAGINATION -->
      <!-- ================================================= -->

      <div
        class="flex flex-col gap-3 border-t border-slate-100 px-5 py-4 sm:flex-row sm:items-center sm:justify-between"
      >

        <p class="text-xs text-slate-500">
          Total
          {{ pagination.total }}
          karyawan
        </p>

        <div
          class="flex items-center gap-2"
        >

          <!-- PREVIOUS -->

          <button
            type="button"
            @click="
              changePage(
                pagination.current_page -
                  1
              )
            "
            :disabled="
              pagination.current_page <=
                1 ||
              loading
            "
            class="rounded-lg border border-slate-200 bg-white p-2 text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
          >

            <ChevronLeft
              :size="17"
            />

          </button>

          <!-- PAGE -->

          <span
            class="px-2 text-xs text-slate-600"
          >
            Halaman
            {{ pagination.current_page }}
            dari
            {{ pagination.last_page }}
          </span>

          <!-- NEXT -->

          <button
            type="button"
            @click="
              changePage(
                pagination.current_page +
                  1
              )
            "
            :disabled="
              pagination.current_page >=
                pagination.last_page ||
              loading
            "
            class="rounded-lg border border-slate-200 bg-white p-2 text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
          >

            <ChevronRight
              :size="17"
            />

          </button>

        </div>

      </div>

    </div>

    <!-- ================================================= -->
    <!-- DELETE MODAL -->
    <!-- ================================================= -->

    <BaseDeleteModal
      :show="showDeleteModal"
      title="Hapus Karyawan"
      description="Apakah Anda yakin ingin menghapus data karyawan berikut?"
      :item-name="deleteTarget?.name"
      :item-code="deleteTarget?.employee_number"
      :loading="deleting"
      confirm-text="Hapus Karyawan"
      @close="closeDeleteModal"
      @confirm="confirmDeleteEmployee"
    />

  </div>
</template>