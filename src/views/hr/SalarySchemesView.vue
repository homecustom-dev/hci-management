<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import { Plus, RefreshCw, Search } from "lucide-vue-next";

import api from "@/services/api";

import BaseSelect from "@/components/common/BaseSelect.vue";
import BaseButton from "@/components/common/BaseButton.vue";
import BaseDeleteModal from "@/components/common/BaseDeleteModal.vue";

import SalarySchemeTable from "@/components/hr/SalarySchemeTable.vue";
import SalarySchemeForm from "@/components/hr/SalarySchemeForm.vue";

/* =========================================================
   TYPES
========================================================= */

interface Position {
  id: number;
  name: string;
  code?: string;
}

interface Allowance {
  id: number;
  code: string;
  name: string;
  is_active?: boolean;
}

interface SalarySchemeAllowance {
  id: number;
  salary_scheme_id?: number;
  allowance_id: number;
  amount: number | string;
  allowance?: Allowance;
}

interface SalaryScheme {
  id: number;
  position_id: number;
  employment_status: "training" | "probation" | "active";
  basic_salary: number | string;

  total_allowances?: number | string;
  total_salary?: number | string;

  position?: Position;

  allowances?: SalarySchemeAllowance[];
}

/* =========================================================
   STATE
========================================================= */

const schemes = ref<SalaryScheme[]>([]);
const positions = ref<Position[]>([]);
const allowances = ref<Allowance[]>([]);

const loading = ref(false);
const loadingPositions = ref(false);
const loadingAllowances = ref(false);
const saving = ref(false);
const deleting = ref(false);

const errorMessage = ref("");
const successMessage = ref("");

const showForm = ref(false);
const showDeleteModal = ref(false);

const editingScheme = ref<SalaryScheme | null>(null);
const deletingScheme = ref<SalaryScheme | null>(null);

/* =========================================================
   FILTER
========================================================= */

const positionFilter = ref<number | string>("");
const statusFilter = ref<
  "" | "training" | "probation" | "active"
>("");

/* =========================================================
   PAGINATION
========================================================= */

const pagination = ref({
  current_page: 1,
  last_page: 1,
  per_page: 15,
  total: 0,
});

/* =========================================================
   COMPUTED
========================================================= */

const positionOptions = computed(() => {
  return positions.value.map((position) => ({
    value: position.id,
    label: position.code
      ? `${position.name} (${position.code})`
      : position.name,
  }));
});

const statusOptions = [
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
];

const filteredSchemesCount = computed(() => {
  return schemes.value.length;
});

/* =========================================================
   HELPERS
========================================================= */

function clearMessages() {
  errorMessage.value = "";
  successMessage.value = "";
}

function showSuccess(message: string) {
  successMessage.value = message;

  window.setTimeout(() => {
    successMessage.value = "";
  }, 3000);
}

function getErrorMessage(error: any, defaultMessage: string) {
  const response = error?.response;

  if (!response) {
    return `${defaultMessage} Periksa koneksi API.`;
  }

  const status = response.status;
  const backendMessage =
    response.data?.message ||
    response.data?.error ||
    "";

  if (status === 401) {
    return "Anda belum login atau sesi login sudah berakhir.";
  }

  if (status === 403) {
    return "Anda tidak memiliki akses ke data ini.";
  }

  if (status === 404) {
    return "Endpoint API tidak ditemukan. Periksa route Laravel.";
  }

  if (status === 422) {
    return backendMessage
      ? `Validasi gagal: ${backendMessage}`
      : "Data yang dikirim tidak valid.";
  }

  if (status === 500) {
    return backendMessage
      ? `Server Laravel error: ${backendMessage}`
      : "Terjadi error pada server Laravel.";
  }

  return backendMessage
    ? `${defaultMessage} ${backendMessage}`
    : `${defaultMessage} HTTP ${status}.`;
}

/* =========================================================
   LOAD POSITIONS
========================================================= */

async function loadPositions() {
  loadingPositions.value = true;

  try {
    const response = await api.get("/positions");

    console.log("RESPONSE POSITIONS:", response.data);

    const data = response.data?.data;

    if (Array.isArray(data)) {
      positions.value = data;
    } else if (data && Array.isArray(data.data)) {
      positions.value = data.data;
    } else {
      positions.value = [];
      console.error(
        "Format response positions tidak sesuai:",
        response.data
      );
    }
  } catch (error: any) {
    console.error("GAGAL LOAD POSITIONS:", error);
    console.error("STATUS:", error?.response?.status);
    console.error("DATA:", error?.response?.data);

    errorMessage.value = getErrorMessage(
      error,
      "Gagal memuat data posisi."
    );
  } finally {
    loadingPositions.value = false;
  }
}

/* =========================================================
   LOAD ALLOWANCES
========================================================= */

async function loadAllowances() {
  loadingAllowances.value = true;

  try {
    const response = await api.get("/allowances");

    console.log("RESPONSE ALLOWANCES:", response.data);

    const data = response.data?.data;

    if (Array.isArray(data)) {
      allowances.value = data.filter(
        (item: Allowance) =>
          item.is_active === undefined || item.is_active
      );
    } else if (data && Array.isArray(data.data)) {
      allowances.value = data.data.filter(
        (item: Allowance) =>
          item.is_active === undefined || item.is_active
      );
    } else {
      allowances.value = [];

      console.error(
        "Format response allowances tidak sesuai:",
        response.data
      );
    }
  } catch (error: any) {
    console.error("GAGAL LOAD ALLOWANCES:", error);
    console.error("STATUS:", error?.response?.status);
    console.error("DATA:", error?.response?.data);

    errorMessage.value = getErrorMessage(
      error,
      "Gagal memuat data tunjangan."
    );
  } finally {
    loadingAllowances.value = false;
  }
}

/* =========================================================
   LOAD SALARY SCHEMES
========================================================= */

async function loadSchemes() {
  loading.value = true;
  errorMessage.value = "";

  try {
    const params: Record<string, string | number> = {};

    if (positionFilter.value !== "") {
      params.position_id = Number(positionFilter.value);
    }

    if (statusFilter.value !== "") {
      params.employment_status = statusFilter.value;
    }

    console.log("=================================");
    console.log("LOAD SALARY SCHEMES");
    console.log("BASE URL:", api.defaults.baseURL);
    console.log("PARAMS:", params);
    console.log("ENDPOINT:", "/position-salary-schemes");
    console.log("=================================");

    const response = await api.get(
      "/position-salary-schemes",
      {
        params,
      }
    );

    console.log("SALARY SCHEME STATUS:", response.status);
    console.log("SALARY SCHEME RESPONSE:", response.data);

    const responseData = response.data?.data;

    /*
     * Laravel controller saat ini:
     *
     * return response()->json([
     *     'data' => $query->latest()->get(),
     * ]);
     *
     * Jadi normalnya responseData adalah ARRAY.
     */

    if (Array.isArray(responseData)) {
      schemes.value = responseData;

      pagination.value = {
        current_page: 1,
        last_page: 1,
        per_page: responseData.length || 15,
        total: responseData.length,
      };

      console.log(
        "SALARY SCHEMES BERHASIL DIMUAT:",
        responseData
      );

      return;
    }

    /*
     * Antisipasi kalau nanti backend diubah menjadi pagination.
     */
    if (
      responseData &&
      Array.isArray(responseData.data)
    ) {
      schemes.value = responseData.data;

      pagination.value = {
        current_page:
          responseData.current_page ?? 1,

        last_page:
          responseData.last_page ?? 1,

        per_page:
          responseData.per_page ?? 15,

        total:
          responseData.total ??
          responseData.data.length,
      };

      return;
    }

    schemes.value = [];

    console.error(
      "FORMAT RESPONSE SALARY SCHEME TIDAK SESUAI:",
      response.data
    );

    errorMessage.value =
      "Format data skema gaji dari server tidak sesuai.";
  } catch (error: any) {
    console.error("=================================");
    console.error("GAGAL LOAD SALARY SCHEME");
    console.error("=================================");

    console.error("ERROR:", error);
    console.error("MESSAGE:", error?.message);
    console.error("STATUS:", error?.response?.status);
    console.error(
      "RESPONSE DATA:",
      error?.response?.data
    );
    console.error(
      "REQUEST URL:",
      error?.config?.url
    );
    console.error(
      "BASE URL:",
      error?.config?.baseURL
    );

    schemes.value = [];

    errorMessage.value = getErrorMessage(
      error,
      "Gagal memuat skema gaji."
    );
  } finally {
    loading.value = false;
  }
}

/* =========================================================
   REFRESH
========================================================= */

async function refresh() {
  clearMessages();

  await Promise.all([
    loadPositions(),
    loadAllowances(),
  ]);

  await loadSchemes();
}

/* =========================================================
   FILTER
========================================================= */

async function applyFilter() {
  await loadSchemes();
}

function resetFilter() {
  positionFilter.value = "";
  statusFilter.value = "";

  loadSchemes();
}

/* =========================================================
   ADD
========================================================= */

function openCreateForm() {
  clearMessages();

  editingScheme.value = null;
  showForm.value = true;
}

/* =========================================================
   EDIT
========================================================= */

function openEditForm(scheme: SalaryScheme) {
  clearMessages();

  editingScheme.value = scheme;
  showForm.value = true;
}

/* =========================================================
   CLOSE FORM
========================================================= */

function closeForm() {
  if (saving.value) {
    return;
  }

  showForm.value = false;
  editingScheme.value = null;
}

/* =========================================================
   SAVE
========================================================= */

async function handleSave(payload: any) {
  saving.value = true;
  clearMessages();

  try {
    console.log("PAYLOAD SALARY SCHEME:", payload);

    if (editingScheme.value) {
      const response = await api.put(
        `/position-salary-schemes/${editingScheme.value.id}`,
        payload
      );

      console.log(
        "UPDATE SALARY SCHEME RESPONSE:",
        response.data
      );

      showSuccess(
        "Skema gaji berhasil diperbarui."
      );
    } else {
      const response = await api.post(
        "/position-salary-schemes",
        payload
      );

      console.log(
        "CREATE SALARY SCHEME RESPONSE:",
        response.data
      );

      showSuccess(
        "Skema gaji berhasil ditambahkan."
      );
    }

    showForm.value = false;
    editingScheme.value = null;

    await loadSchemes();
  } catch (error: any) {
    console.error("GAGAL SAVE SALARY SCHEME:", error);
    console.error(
      "STATUS:",
      error?.response?.status
    );
    console.error(
      "DATA:",
      error?.response?.data
    );

    errorMessage.value = getErrorMessage(
      error,
      "Gagal menyimpan skema gaji."
    );
  } finally {
    saving.value = false;
  }
}

/* =========================================================
   DELETE MODAL
========================================================= */

function openDeleteModal(scheme: SalaryScheme) {
  clearMessages();

  deletingScheme.value = scheme;
  showDeleteModal.value = true;
}

function closeDeleteModal() {
  if (deleting.value) {
    return;
  }

  showDeleteModal.value = false;
  deletingScheme.value = null;
}

/* =========================================================
   DELETE
========================================================= */

async function confirmDelete() {
  if (!deletingScheme.value) {
    return;
  }

  deleting.value = true;
  clearMessages();

  try {
    await api.delete(
      `/position-salary-schemes/${deletingScheme.value.id}`
    );

    showDeleteModal.value = false;

    const deletedName =
      deletingScheme.value.position?.name ||
      "Skema gaji";

    deletingScheme.value = null;

    showSuccess(
      `${deletedName} berhasil dihapus.`
    );

    await loadSchemes();
  } catch (error: any) {
    console.error(
      "GAGAL DELETE SALARY SCHEME:",
      error
    );

    console.error(
      "STATUS:",
      error?.response?.status
    );

    console.error(
      "DATA:",
      error?.response?.data
    );

    errorMessage.value = getErrorMessage(
      error,
      "Gagal menghapus skema gaji."
    );
  } finally {
    deleting.value = false;
  }
}

/* =========================================================
   MOUNTED
========================================================= */

onMounted(async () => {
  await Promise.all([
    loadPositions(),
    loadAllowances(),
  ]);

  await loadSchemes();
});
</script>

<template>
  <div class="space-y-6">

    <!-- =====================================================
         HEADER
    ====================================================== -->

    <div
      class="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between"
    >
      <div>
        <h1
          class="text-2xl font-bold tracking-tight text-slate-800"
        >
          Skema Gaji
        </h1>

        <p class="mt-1 text-sm text-slate-500">
          Kelola gaji pokok dan tunjangan berdasarkan posisi
          dan status karyawan.
        </p>
      </div>

      <div class="flex items-center gap-2">
        <BaseButton
          variant="outline"
          :disabled="loading"
          :loading="loading"
          @click="refresh"
        >
          <RefreshCw
            v-if="!loading"
            :size="16"
          />
          Refresh
        </BaseButton>

        <BaseButton
          variant="primary"
          @click="openCreateForm"
        >
          <Plus :size="17" />
          Tambah Skema Gaji
        </BaseButton>
      </div>
    </div>

    <!-- =====================================================
         SUCCESS MESSAGE
    ====================================================== -->

    <div
      v-if="successMessage"
      class="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700"
    >
      {{ successMessage }}
    </div>

    <!-- =====================================================
         ERROR MESSAGE
    ====================================================== -->

    <div
      v-if="errorMessage"
      class="rounded-lg border border-red-200 bg-red-50 px-4 py-3"
    >
      <p class="text-sm font-medium text-red-700">
        {{ errorMessage }}
      </p>

      <button
        type="button"
        class="mt-2 text-xs font-medium text-red-600 underline hover:text-red-800"
        @click="loadSchemes"
      >
        Coba lagi
      </button>
    </div>

    <!-- =====================================================
         FILTER
    ====================================================== -->

    <div
      class="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
    >
      <div
        class="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between"
      >
        <div>
          <h2
            class="text-sm font-semibold text-slate-800"
          >
            Filter Skema Gaji
          </h2>

          <p class="mt-1 text-xs text-slate-500">
            Gunakan filter untuk mencari skema berdasarkan
            posisi dan status.
          </p>
        </div>

        <span
          class="text-xs text-slate-400"
        >
          {{ filteredSchemesCount }} data
        </span>
      </div>

      <div
        class="grid grid-cols-1 gap-4 md:grid-cols-3"
      >
        <!-- Posisi -->
        <div>
          <label
            class="mb-1.5 block text-xs font-medium text-slate-600"
          >
            Posisi
          </label>

          <BaseSelect
            v-model="positionFilter"
            :options="[
              {
                value: '',
                label: 'Semua posisi',
              },
              ...positionOptions,
            ]"
            :disabled="loadingPositions"
          />
        </div>

        <!-- Status -->
        <div>
          <label
            class="mb-1.5 block text-xs font-medium text-slate-600"
          >
            Status
          </label>

          <BaseSelect
            v-model="statusFilter"
            :options="[
              {
                value: '',
                label: 'Semua status',
              },
              ...statusOptions,
            ]"
          />
        </div>

        <!-- Button -->
        <div
          class="flex items-end gap-2"
        >
          <BaseButton
            class="flex-1"
            variant="primary"
            :loading="loading"
            @click="applyFilter"
          >
            <Search :size="16" />
            Cari
          </BaseButton>

          <BaseButton
            variant="outline"
            :disabled="loading"
            @click="resetFilter"
          >
            Reset
          </BaseButton>
        </div>
      </div>
    </div>

    <!-- =====================================================
         TABLE
    ====================================================== -->

    <SalarySchemeTable
      :schemes="schemes"
      :loading="loading"
      @edit="openEditForm"
      @delete="openDeleteModal"
    />

    <!-- =====================================================
         FORM
    ====================================================== -->

    <SalarySchemeForm
      :show="showForm"
      :scheme="editingScheme"
      :positions="positions"
      :allowances="allowances"
      :default-position-id="
        positionFilter
          ? Number(positionFilter)
          : undefined
      "
      :loading="saving"
      @close="closeForm"
      @save="handleSave"
    />

    <!-- =====================================================
         DELETE MODAL
    ====================================================== -->

    <BaseDeleteModal
      :show="showDeleteModal"
      title="Hapus Skema Gaji"
      description="Apakah Anda yakin ingin menghapus skema gaji berikut?"
      :item-name="
        deletingScheme?.position?.name ||
        'Skema Gaji'
      "
      :item-code="
        deletingScheme
          ? getStatusLabel(deletingScheme.employment_status)
          : ''
      "
      :loading="deleting"
      confirm-text="Hapus Skema"
      @close="closeDeleteModal"
      @confirm="confirmDelete"
    />
  </div>
</template>