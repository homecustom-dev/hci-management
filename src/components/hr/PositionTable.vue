<script setup lang="ts">
import { ref, computed, onMounted } from "vue";
import { RouterLink } from "vue-router";
import {
  Search,
  Plus,
  Pencil,
  Trash2,
  Wallet,
  Users,
  X,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
} from "lucide-vue-next";

import api from "@/services/api";

import BaseSelect from "@/components/common/BaseSelect.vue";
import BaseActionButton from "@/components/common/BaseActionButton.vue";
import BaseDeleteModal from "@/components/common/BaseDeleteModal.vue";

interface Position {
  id: number;
  code: string;
  name: string;
  department: string | null;
  description: string | null;
  is_active: boolean;
  employees_count?: number;
}

const positions = ref<Position[]>([]);
const loading = ref(false);

const search = ref("");
const statusFilter = ref("");

const page = ref(1);
const lastPage = ref(1);

const showModal = ref(false);
const editingId = ref<number | null>(null);

const saving = ref(false);
const errorMessage = ref("");

const showDeleteModal = ref(false);
const deleteTarget = ref<Position | null>(null);
const deleting = ref(false);

const form = ref({
  code: "",
  name: "",
  department: "",
  description: "",
  is_active: true,
});

const statusOptions = [
  {
    value: "",
    label: "Semua Status",
  },
  {
    value: "active",
    label: "Aktif",
  },
  {
    value: "inactive",
    label: "Nonaktif",
  },
];

/*
|--------------------------------------------------------------------------
| Statistik
|--------------------------------------------------------------------------
*/

const totalPosition = computed(() => {
  return positions.value.length;
});

const activeCount = computed(() => {
  return positions.value.filter(
    (item) => Boolean(item.is_active)
  ).length;
});

const inactiveCount = computed(() => {
  return positions.value.filter(
    (item) => !Boolean(item.is_active)
  ).length;
});

/*
|--------------------------------------------------------------------------
| Form
|--------------------------------------------------------------------------
*/

function resetForm() {
  form.value = {
    code: "",
    name: "",
    department: "",
    description: "",
    is_active: true,
  };

  editingId.value = null;
  errorMessage.value = "";
}

/*
|--------------------------------------------------------------------------
| Load Position
|--------------------------------------------------------------------------
*/

async function loadPositions() {
  loading.value = true;
  errorMessage.value = "";

  try {
    const params: Record<string, any> = {
      page: page.value,
      per_page: 10,
    };

    if (search.value.trim()) {
      params.search = search.value.trim();
    }

    /*
     * Filter status dikirim sebagai is_active
     * sesuai pola endpoint Laravel.
     */
    if (statusFilter.value === "active") {
      params.is_active = 1;
    } else if (statusFilter.value === "inactive") {
      params.is_active = 0;
    }

    const response = await api.get("/positions", {
      params,
    });

    console.log(
      "RESPONSE POSITIONS:",
      response.data
    );

    const result = response.data;

    let rows: Position[] = [];
    let currentPage = page.value;
    let totalPages = 1;

    /*
     * Response langsung array
     */
    if (Array.isArray(result)) {
      rows = result;
      totalPages = 1;
    }

    /*
     * Response Laravel pagination:
     *
     * {
     *   data: [],
     *   current_page: 1,
     *   last_page: 2
     * }
     */
    else if (Array.isArray(result?.data)) {
      rows = result.data;

      currentPage = Number(
        result.current_page ??
          result.meta?.current_page ??
          page.value
      );

      totalPages = Number(
        result.last_page ??
          result.meta?.last_page ??
          1
      );
    }

    /*
     * Response nested:
     *
     * {
     *   data: {
     *      data: [],
     *      current_page: 1,
     *      last_page: 2
     *   }
     * }
     */
    else if (
      Array.isArray(result?.data?.data)
    ) {
      rows = result.data.data;

      currentPage = Number(
        result.data.current_page ??
          result.data.meta?.current_page ??
          page.value
      );

      totalPages = Number(
        result.data.last_page ??
          result.data.meta?.last_page ??
          1
      );
    }

    /*
     * Response dengan items
     */
    else if (
      Array.isArray(result?.items)
    ) {
      rows = result.items;

      currentPage = Number(
        result.current_page ??
          page.value
      );

      totalPages = Number(
        result.last_page ??
          1
      );
    }

    positions.value = rows;

    page.value = currentPage;
    lastPage.value = totalPages;

    /*
     * Normalisasi is_active.
     *
     * Laravel dapat mengirim:
     * true
     * false
     * 1
     * 0
     * "1"
     * "0"
     */
positions.value = positions.value.map((item) => ({
  ...item,
  is_active:
    item.is_active === true ||
    String(item.is_active) === "1",
}));

    console.log(
      "DATA POSITIONS:",
      positions.value
    );

    console.log(
      "JUMLAH DATA:",
      positions.value.length
    );
  } catch (error: any) {
    console.error(
      "ERROR LOAD POSITIONS:",
      error
    );

    console.error(
      "ERROR RESPONSE:",
      error.response?.data
    );

    errorMessage.value =
      error.response?.data?.message ||
      "Gagal memuat data jabatan.";
  } finally {
    loading.value = false;
  }
}

/*
|--------------------------------------------------------------------------
| Create
|--------------------------------------------------------------------------
*/

function openCreateModal() {
  resetForm();
  showModal.value = true;
}

defineExpose({
  openCreateModal,
});

/*
|--------------------------------------------------------------------------
| Edit
|--------------------------------------------------------------------------
*/

function openEditModal(
  position: Position
) {
  resetForm();

  editingId.value = position.id;

  form.value = {
    code: position.code ?? "",
    name: position.name ?? "",
    department:
      position.department ?? "",
    description:
      position.description ?? "",
    is_active:
      Boolean(position.is_active),
  };

  showModal.value = true;
}

/*
|--------------------------------------------------------------------------
| Save
|--------------------------------------------------------------------------
*/

async function savePosition() {
  errorMessage.value = "";

  if (!form.value.code.trim()) {
    errorMessage.value =
      "Kode jabatan wajib diisi.";

    return;
  }

  if (!form.value.name.trim()) {
    errorMessage.value =
      "Nama jabatan wajib diisi.";

    return;
  }

  saving.value = true;

  try {
    const payload = {
      code:
        form.value.code.trim(),

      name:
        form.value.name.trim(),

      department:
        form.value.department.trim() ||
        null,

      description:
        form.value.description.trim() ||
        null,

      is_active:
        form.value.is_active,
    };

    if (editingId.value) {
      await api.put(
        `/positions/${editingId.value}`,
        payload
      );
    } else {
      await api.post(
        "/positions",
        payload
      );
    }

    showModal.value = false;

    resetForm();

    await loadPositions();
  } catch (error: any) {
    console.error(
      "ERROR SAVE POSITION:",
      error
    );

    console.error(
      "SAVE RESPONSE:",
      error.response?.data
    );

    errorMessage.value =
      error.response?.data?.message ||
      "Gagal menyimpan data jabatan.";

    if (
      error.response?.data?.errors
    ) {
      const errors =
        error.response.data.errors;

      errorMessage.value =
        Object.values(errors)
          .flat()
          .join(" ");
    }
  } finally {
    saving.value = false;
  }
}

/*
|--------------------------------------------------------------------------
| Delete
|--------------------------------------------------------------------------
*/

function confirmDelete(
  position: Position
) {
  deleteTarget.value = position;
  showDeleteModal.value = true;
}

async function deletePosition() {
  if (!deleteTarget.value) {
    return;
  }

  deleting.value = true;
  errorMessage.value = "";

  try {
    await api.delete(
      `/positions/${deleteTarget.value.id}`
    );

    showDeleteModal.value = false;
    deleteTarget.value = null;

    /*
     * Kalau data terakhir di halaman
     * dihapus, kembali ke halaman sebelumnya.
     */
    if (
      positions.value.length === 1 &&
      page.value > 1
    ) {
      page.value--;
    }

    await loadPositions();
  } catch (error: any) {
    console.error(
      "ERROR DELETE POSITION:",
      error
    );

    console.error(
      "DELETE RESPONSE:",
      error.response?.data
    );

    errorMessage.value =
      error.response?.data?.message ||
      "Jabatan gagal dihapus.";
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

/*
|--------------------------------------------------------------------------
| Pagination
|--------------------------------------------------------------------------
*/

function changePage(
  nextPage: number
) {
  if (
    nextPage < 1 ||
    nextPage > lastPage.value ||
    loading.value
  ) {
    return;
  }

  page.value = nextPage;

  loadPositions();
}

/*
|--------------------------------------------------------------------------
| Search
|--------------------------------------------------------------------------
*/

let searchTimer:
  ReturnType<typeof setTimeout> | undefined;

function handleSearch() {
  if (searchTimer) {
    clearTimeout(searchTimer);
  }

  searchTimer = setTimeout(() => {
    page.value = 1;
    loadPositions();
  }, 350);
}

function handleFilter() {
  page.value = 1;
  loadPositions();
}

/*
|--------------------------------------------------------------------------
| Format
|--------------------------------------------------------------------------
*/

function formatNumber(
  value: number | undefined
) {
  return new Intl.NumberFormat(
    "id-ID"
  ).format(value ?? 0);
}

/*
|--------------------------------------------------------------------------
| Lifecycle
|--------------------------------------------------------------------------
*/

onMounted(() => {
  loadPositions();
});
</script>

<template>
  <div class="space-y-6">

    <!-- ===================================================== -->
    <!-- STATISTIC CARDS -->
    <!-- ===================================================== -->

    <div
      class="grid grid-cols-1 gap-4 sm:grid-cols-3"
    >

      <!-- TOTAL -->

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
              Total Jabatan
            </p>

            <p
              class="mt-2 text-3xl font-bold text-slate-800"
            >
              {{ formatNumber(totalPosition) }}
            </p>

            <p
              class="mt-1 text-xs text-slate-400"
            >
              Jabatan pada halaman ini
            </p>
          </div>

          <div
            class="flex h-11 w-11 items-center justify-center rounded-xl bg-slate-100 text-slate-600"
          >
            <Users :size="20" />
          </div>
        </div>
      </div>

      <!-- ACTIVE -->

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
              Jabatan Aktif
            </p>

            <p
              class="mt-2 text-3xl font-bold text-emerald-600"
            >
              {{ formatNumber(activeCount) }}
            </p>

            <p
              class="mt-1 text-xs text-slate-400"
            >
              Jabatan yang masih digunakan
            </p>
          </div>

          <div
            class="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600"
          >
            <Users :size="20" />
          </div>
        </div>
      </div>

      <!-- INACTIVE -->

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
              Jabatan Nonaktif
            </p>

            <p
              class="mt-2 text-3xl font-bold text-slate-500"
            >
              {{ formatNumber(inactiveCount) }}
            </p>

            <p
              class="mt-1 text-xs text-slate-400"
            >
              Jabatan yang tidak digunakan
            </p>
          </div>

          <div
            class="flex h-11 w-11 items-center justify-center rounded-xl bg-slate-100 text-slate-500"
          >
            <Users :size="20" />
          </div>
        </div>
      </div>

    </div>

    <!-- ===================================================== -->
    <!-- ERROR -->
    <!-- ===================================================== -->

    <div
      v-if="
        errorMessage &&
        !showModal
      "
      class="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
    >
      {{ errorMessage }}
    </div>

    <!-- ===================================================== -->
    <!-- TABLE CARD -->
    <!-- ===================================================== -->

    <div
      class="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm"
    >

      <!-- FILTER -->

      <div
        class="flex flex-col gap-3 border-b border-slate-100 p-4 lg:flex-row"
      >

        <!-- SEARCH -->

        <div
          class="relative flex-1"
        >
          <Search
            :size="18"
            class="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
          />

          <input
            v-model="search"
            @input="handleSearch"
            type="text"
            placeholder="Cari kode, jabatan, atau divisi..."
            class="h-10 w-full rounded-lg border border-slate-200 bg-white pl-10 pr-3 text-sm text-slate-700 outline-none transition placeholder:text-slate-400 focus:border-slate-400 focus:ring-2 focus:ring-slate-100"
          />
        </div>

        <!-- STATUS -->

        <div
          class="w-full lg:w-52"
        >
          <BaseSelect
            v-model="statusFilter"
            :options="statusOptions"
            placeholder="Semua Status"
            @change="handleFilter"
          />
        </div>

        <!-- REFRESH -->

        <button
          type="button"
          @click="loadPositions"
          :disabled="loading"
          class="inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-4 text-sm font-medium text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <RefreshCw
            :size="16"
            :class="
              loading
                ? 'animate-spin'
                : ''
            "
          />

          Refresh
        </button>

      </div>

      <!-- TABLE -->

      <div
        class="overflow-x-auto"
      >
        <table
          class="w-full min-w-[1000px] text-left text-sm"
        >

          <thead
            class="bg-slate-50 text-xs uppercase text-slate-500"
          >
            <tr>

              <th
                class="px-5 py-4"
              >
                No.
              </th>

              <th
                class="px-5 py-4"
              >
                Kode
              </th>

              <th
                class="px-5 py-4"
              >
                Nama Jabatan
              </th>

              <th
                class="px-5 py-4"
              >
                Divisi
              </th>

              <th
                class="px-5 py-4 text-center"
              >
                Karyawan
              </th>

              <th
                class="px-5 py-4 text-center"
              >
                Status
              </th>

              <th
                class="px-5 py-4 text-center"
              >
                Aksi
              </th>

            </tr>
          </thead>

          <tbody
            class="divide-y divide-slate-100"
          >

            <!-- LOADING -->

            <tr
              v-if="loading"
            >
              <td
                colspan="7"
                class="px-5 py-14 text-center text-slate-500"
              >
                <RefreshCw
                  :size="24"
                  class="mx-auto mb-3 animate-spin text-slate-400"
                />

                <p class="text-sm">
                  Memuat data jabatan...
                </p>
              </td>
            </tr>

            <!-- EMPTY -->

            <tr
              v-else-if="
                positions.length === 0
              "
            >
              <td
                colspan="7"
                class="px-5 py-14 text-center"
              >

                <div
                  class="mx-auto flex max-w-sm flex-col items-center"
                >

                  <div
                    class="flex h-12 w-12 items-center justify-center rounded-xl bg-slate-100 text-slate-400"
                  >
                    <Users :size="22" />
                  </div>

                  <p
                    class="mt-3 text-sm font-semibold text-slate-700"
                  >
                    Belum ada data jabatan
                  </p>

                  <p
                    class="mt-1 text-xs text-slate-400"
                  >
                    Tambahkan jabatan untuk mulai mengatur struktur posisi karyawan.
                  </p>

                  <button
                    type="button"
                    @click="openCreateModal"
                    class="mt-4 inline-flex items-center gap-2 rounded-lg bg-slate-800 px-4 py-2 text-xs font-semibold text-white transition hover:bg-slate-700"
                  >
                    <Plus :size="15" />
                    Tambah Jabatan
                  </button>

                </div>

              </td>
            </tr>

            <!-- DATA -->

            <tr
              v-for="(position, index) in positions"
              v-else
              :key="position.id"
              class="transition hover:bg-slate-50"
            >

              <!-- NO -->

              <td
                class="px-5 py-4 text-slate-500"
              >
                {{
                  (page - 1) * 10 +
                  index +
                  1
                }}
              </td>

              <!-- CODE -->

              <td
                class="px-5 py-4"
              >
                <span
                  class="inline-flex rounded-lg bg-slate-100 px-3 py-1.5 font-mono text-xs font-semibold text-slate-700"
                >
                  {{ position.code }}
                </span>
              </td>

              <!-- NAME -->

              <td
                class="px-5 py-4"
              >
                <p
                  class="font-semibold text-slate-800"
                >
                  {{ position.name }}
                </p>

                <p
                  v-if="
                    position.description
                  "
                  class="mt-1 max-w-xs truncate text-xs text-slate-400"
                >
                  {{ position.description }}
                </p>
              </td>

              <!-- DEPARTMENT -->

              <td
                class="px-5 py-4 text-slate-600"
              >
                {{
                  position.department ||
                  "-"
                }}
              </td>

              <!-- EMPLOYEES -->

              <td
                class="px-5 py-4 text-center"
              >
                <span
                  class="inline-flex items-center gap-1.5 text-slate-600"
                >
                  <Users
                    :size="15"
                  />

                  {{
                    position.employees_count ??
                    0
                  }}
                </span>
              </td>

              <!-- STATUS -->

              <td
                class="px-5 py-4 text-center"
              >
                <span
                  :class="
                    position.is_active
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-100'
                      : 'bg-slate-100 text-slate-500 border-slate-200'
                  "
                  class="inline-flex items-center rounded-md border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-medium text-slate-600"
                >
                  {{
                    position.is_active
                      ? "Aktif"
                      : "Nonaktif"
                  }}
                </span>
              </td>

              <!-- ACTION -->

              <td
                class="px-5 py-4"
              >
                <div
                  class="flex items-center justify-center gap-2"
                >

                  <!-- ATUR GAJI -->

                  <RouterLink
                    :to="{
                      path: '/hr/salary-schemes',
                      query: {
                        position_id:
                          position.id,
                      },
                    }"
                    title="Atur Gaji"
                    class="inline-flex h-9 items-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50 px-3 text-xs font-semibold text-blue-700 transition hover:bg-blue-100"
                  >
                    <Wallet
                      :size="15"
                    />

                    Atur Gaji
                  </RouterLink>

                  <!-- EDIT -->

                  <BaseActionButton
                    title="Edit Jabatan"
                    @click="
                      openEditModal(
                        position
                      )
                    "
                  >
                    <Pencil
                      :size="15"
                    />
                  </BaseActionButton>

                  <!-- DELETE -->

                  <BaseActionButton
                    variant="danger"
                    title="Hapus Jabatan"
                    @click="
                      confirmDelete(
                        position
                      )
                    "
                  >
                    <Trash2
                      :size="15"
                    />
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
          Halaman
          <span
            class="font-semibold text-slate-700"
          >
            {{ page }}
          </span>
          dari
          <span
            class="font-semibold text-slate-700"
          >
            {{ lastPage }}
          </span>
        </p>

        <div
          class="flex items-center gap-2"
        >

          <button
            type="button"
            @click="
              changePage(
                page - 1
              )
            "
            :disabled="
              page <= 1 ||
              loading
            "
            class="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <ChevronLeft
              :size="17"
            />
          </button>

          <span
            class="min-w-[90px] text-center text-xs text-slate-500"
          >
            {{ page }} /
            {{ lastPage }}
          </span>

          <button
            type="button"
            @click="
              changePage(
                page + 1
              )
            "
            :disabled="
              page >= lastPage ||
              loading
            "
            class="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <ChevronRight
              :size="17"
            />
          </button>

        </div>
      </div>

    </div>

    <!-- ===================================================== -->
    <!-- MODAL TAMBAH / EDIT -->
    <!-- ===================================================== -->

    <div
      v-if="showModal"
      class="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm"
      @click.self="
        showModal = false
      "
    >

      <div
        class="w-full max-w-xl overflow-hidden rounded-2xl bg-white shadow-2xl"
      >

        <!-- HEADER -->

        <div
          class="flex items-center justify-between border-b border-slate-100 px-6 py-5"
        >

          <div>
            <h2
              class="text-lg font-bold text-slate-800"
            >
              {{
                editingId
                  ? "Edit Jabatan"
                  : "Tambah Jabatan"
              }}
            </h2>

            <p
              class="mt-1 text-xs text-slate-500"
            >
              Isi informasi dasar jabatan.
            </p>
          </div>

          <button
            type="button"
            @click="
              showModal = false
            "
            class="inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
          >
            <X :size="20" />
          </button>

        </div>

        <!-- FORM -->

        <form
          @submit.prevent="savePosition"
          class="space-y-5 p-6"
        >

          <!-- CODE -->

          <div>
            <label
              class="mb-1.5 block text-sm font-medium text-slate-700"
            >
              Kode Jabatan
              <span
                class="text-red-500"
              >
                *
              </span>
            </label>

            <input
              v-model="form.code"
              required
              maxlength="50"
              placeholder="Contoh: ADM-CBG"
              class="h-10 w-full rounded-lg border border-slate-200 px-3 text-sm text-slate-700 outline-none transition placeholder:text-slate-400 focus:border-slate-400 focus:ring-2 focus:ring-slate-100"
            />
          </div>

          <!-- NAME -->

          <div>
            <label
              class="mb-1.5 block text-sm font-medium text-slate-700"
            >
              Nama Jabatan
              <span
                class="text-red-500"
              >
                *
              </span>
            </label>

            <input
              v-model="form.name"
              required
              placeholder="Contoh: Admin Cabang"
              class="h-10 w-full rounded-lg border border-slate-200 px-3 text-sm text-slate-700 outline-none transition placeholder:text-slate-400 focus:border-slate-400 focus:ring-2 focus:ring-slate-100"
            />
          </div>

          <!-- DEPARTMENT -->

          <div>
            <label
              class="mb-1.5 block text-sm font-medium text-slate-700"
            >
              Divisi
            </label>

            <input
              v-model="form.department"
              placeholder="Contoh: HRD, Finance, Operasional"
              class="h-10 w-full rounded-lg border border-slate-200 px-3 text-sm text-slate-700 outline-none transition placeholder:text-slate-400 focus:border-slate-400 focus:ring-2 focus:ring-slate-100"
            />
          </div>

          <!-- DESCRIPTION -->

          <div>
            <label
              class="mb-1.5 block text-sm font-medium text-slate-700"
            >
              Deskripsi
            </label>

            <textarea
              v-model="form.description"
              rows="4"
              placeholder="Deskripsi singkat jabatan..."
              class="w-full resize-none rounded-lg border border-slate-200 px-3 py-2.5 text-sm text-slate-700 outline-none transition placeholder:text-slate-400 focus:border-slate-400 focus:ring-2 focus:ring-slate-100"
            />
          </div>

          <!-- ACTIVE -->

          <label
            class="flex cursor-pointer items-center gap-3 rounded-lg border border-slate-200 bg-slate-50 px-4 py-3"
          >

            <input
              v-model="form.is_active"
              type="checkbox"
              class="h-4 w-4 rounded border-slate-300 text-slate-800 focus:ring-slate-200"
            />

            <div>
              <p
                class="text-sm font-medium text-slate-700"
              >
                Jabatan aktif
              </p>

              <p
                class="text-xs text-slate-400"
              >
                Jabatan dapat dipilih saat menambahkan karyawan.
              </p>
            </div>

          </label>

          <!-- ERROR -->

          <div
            v-if="errorMessage"
            class="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600"
          >
            {{ errorMessage }}
          </div>

          <!-- ACTION -->

          <div
            class="flex justify-end gap-2 border-t border-slate-100 pt-5"
          >

            <button
              type="button"
              @click="
                showModal = false
              "
              class="rounded-lg border border-slate-200 px-4 py-2.5 text-sm font-medium text-slate-600 transition hover:bg-slate-50"
            >
              Batal
            </button>

            <button
              type="submit"
              :disabled="saving"
              class="inline-flex items-center gap-2 rounded-lg bg-slate-800 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-50"
            >

              <RefreshCw
                v-if="saving"
                :size="15"
                class="animate-spin"
              />

              {{
                saving
                  ? "Menyimpan..."
                  : "Simpan"
              }}

            </button>

          </div>

        </form>

      </div>
    </div>

    <!-- ===================================================== -->
    <!-- BASE DELETE MODAL -->
    <!-- ===================================================== -->

    <BaseDeleteModal
      :show="showDeleteModal"
      title="Hapus Jabatan"
      description="Apakah Anda yakin ingin menghapus data jabatan berikut?"
      :item-name="deleteTarget?.name"
      :item-code="deleteTarget?.code"
      :loading="deleting"
      confirm-text="Hapus Jabatan"
      @close="closeDeleteModal"
      @confirm="deletePosition"
    />

  </div>
</template>