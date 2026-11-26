<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import api from "@/services/api";

import BaseButton from "@/components/common/BaseButton.vue";
import BaseActionButton from "@/components/common/BaseActionButton.vue";
import BaseDeleteModal from "@/components/common/BaseDeleteModal.vue";

import {
  Search,
  RefreshCw,
  Plus,
  Pencil,
  Trash2,
  Eye,
  Calculator,
  Users,
  Wallet,
  TrendingDown,
  Banknote,
  X,
} from "lucide-vue-next";

interface PayrollPeriod {
  id: number;
  code: string;
  name: string;
  period_start: string;
  period_end: string;
  payroll_date?: string | null;
  status: string;
  status_label?: string;
}

interface Employee {
  id: number;
  employee_code?: string;
  name: string;
  position?: {
    id: number;
    name: string;
  } | null;
  area?: {
    id: number;
    name: string;
  } | null;
  branch?: {
    id: number;
    name: string;
  } | null;
}

interface PayrollItem {
  id: number;
  payroll_period_id: number;
  employee_id: number;

  basic_salary: number;
  total_allowance: number;
  total_deduction: number;
  gross_salary: number;
  net_salary: number;

  notes?: string | null;

  employee: Employee;
  payrollPeriod: PayrollPeriod;
}

interface Pagination {
  current_page: number;
  last_page: number;
  per_page: number;
  total: number;
}

interface ApiResponse<T> {
  data: T;
}

const loading = ref(false);
const saving = ref(false);
const generating = ref(false);

const items = ref<PayrollItem[]>([]);
const periods = ref<PayrollPeriod[]>([]);
const employees = ref<Employee[]>([]);

const pagination = ref<Pagination>({
  current_page: 1,
  last_page: 1,
  per_page: 50,
  total: 0,
});

const search = ref("");
const selectedPeriodId = ref<number | "">("");

const showForm = ref(false);
const showDetail = ref(false);

const editingItem = ref<PayrollItem | null>(null);
const selectedItem = ref<PayrollItem | null>(null);

const showDeleteModal = ref(false);
const deletingItem = ref<PayrollItem | null>(null);
const deleting = ref(false);

const showGenerateModal = ref(false);
const generatePeriodId = ref<number | "">("");

const form = ref({
  payroll_period_id: "",
  employee_id: "",
  basic_salary: 0,
  total_allowance: 0,
  total_deduction: 0,
  notes: "",
});

const errorMessage = ref("");
const successMessage = ref("");

const filteredItems = computed(() => {
  let result = [...items.value];

  if (search.value.trim()) {
    const keyword = search.value.toLowerCase();

    result = result.filter((item) => {
      const name = item.employee?.name?.toLowerCase() ?? "";
      const code = item.employee?.employee_code?.toLowerCase() ?? "";
      const position = item.employee?.position?.name?.toLowerCase() ?? "";
      const branch = item.employee?.branch?.name?.toLowerCase() ?? "";

      return (
        name.includes(keyword) ||
        code.includes(keyword) ||
        position.includes(keyword) ||
        branch.includes(keyword)
      );
    });
  }

  return result;
});

const totalEmployees = computed(() => filteredItems.value.length);

const totalGross = computed(() =>
  filteredItems.value.reduce(
    (total, item) => total + Number(item.gross_salary || 0),
    0
  )
);

const totalDeduction = computed(() =>
  filteredItems.value.reduce(
    (total, item) => total + Number(item.total_deduction || 0),
    0
  )
);

const totalNet = computed(() =>
  filteredItems.value.reduce(
    (total, item) => total + Number(item.net_salary || 0),
    0
  )
);

const selectedPeriod = computed(() => {
  return periods.value.find(
    (period) => period.id === Number(selectedPeriodId.value)
  );
});

const formGrossSalary = computed(() => {
  return (
    Number(form.value.basic_salary || 0) +
    Number(form.value.total_allowance || 0)
  );
});

const formNetSalary = computed(() => {
  return Math.max(
    0,
    formGrossSalary.value - Number(form.value.total_deduction || 0)
  );
});

function formatCurrency(value: number | string | null | undefined) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(Number(value || 0));
}

function formatDate(date: string | null | undefined) {
  if (!date) return "-";

  const parsed = new Date(date);

  if (Number.isNaN(parsed.getTime())) {
    return date;
  }

  return parsed.toLocaleDateString("id-ID", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

function periodStatusLabel(status: string) {
  return (
    {
      draft: "Draft",
      processing: "Sedang Diproses",
      completed: "Selesai",
      locked: "Dikunci",
    } as Record<string, string>
  )[status] ?? status;
}

function periodStatusClass(status: string) {
  return {
    draft: "bg-slate-100 text-slate-700",
    processing: "bg-blue-100 text-blue-700",
    completed: "bg-emerald-100 text-emerald-700",
    locked: "bg-red-100 text-red-700",
  }[status] ?? "bg-slate-100 text-slate-700";
}

function clearMessages() {
  errorMessage.value = "";
  successMessage.value = "";
}

function showSuccess(message: string) {
  successMessage.value = message;

  setTimeout(() => {
    successMessage.value = "";
  }, 3000);
}

function showError(message: string) {
  errorMessage.value = message;

  setTimeout(() => {
    errorMessage.value = "";
  }, 5000);
}

async function loadPeriods() {
  try {
    const response = await api.get<ApiResponse<PayrollPeriod[]>>(
      "/payroll/periods",
      {
        params: {
          per_page: 100,
        },
      }
    );

    const data = response.data.data;

    if (Array.isArray(data)) {
      periods.value = data;
    } else {
      periods.value = [];
    }
  } catch (error: any) {
    showError(
      error?.response?.data?.message ?? "Gagal memuat periode payroll."
    );
  }
}

async function loadEmployees() {
  try {
    const response = await api.get<ApiResponse<Employee[]>>("/employees", {
      params: {
        per_page: 1000,
      },
    });

    const data = response.data.data;

    employees.value = Array.isArray(data) ? data : [];
  } catch (error: any) {
    showError(error?.response?.data?.message ?? "Gagal memuat karyawan.");
  }
}

async function loadItems(page = 1) {
  loading.value = true;
  clearMessages();

  try {
    const params: Record<string, any> = {
      page,
      per_page: 100,
    };

    if (selectedPeriodId.value !== "") {
      params.payroll_period_id = selectedPeriodId.value;
    }

    if (search.value.trim()) {
      params.search = search.value.trim();
    }

    const response = await api.get("/payroll/items", {
      params,
    });

    items.value = response.data.data ?? [];

    pagination.value = {
      current_page: response.data.current_page ?? 1,
      last_page: response.data.last_page ?? 1,
      per_page: response.data.per_page ?? 100,
      total: response.data.total ?? 0,
    };
  } catch (error: any) {
    showError(
      error?.response?.data?.message ?? "Gagal memuat data payroll."
    );
  } finally {
    loading.value = false;
  }
}

async function refreshData() {
  await Promise.all([loadPeriods(), loadEmployees()]);
  await loadItems();
}

function openCreateForm() {
  clearMessages();

  editingItem.value = null;

  form.value = {
    payroll_period_id:
      selectedPeriodId.value !== "" ? String(selectedPeriodId.value) : "",
    employee_id: "",
    basic_salary: 0,
    total_allowance: 0,
    total_deduction: 0,
    notes: "",
  };

  showForm.value = true;
}

function openEditForm(item: PayrollItem) {
  clearMessages();

  editingItem.value = item;

  form.value = {
    payroll_period_id: String(item.payroll_period_id),
    employee_id: String(item.employee_id),
    basic_salary: Number(item.basic_salary || 0),
    total_allowance: Number(item.total_allowance || 0),
    total_deduction: Number(item.total_deduction || 0),
    notes: item.notes ?? "",
  };

  showForm.value = true;
}

function closeForm() {
  if (!saving.value) {
    showForm.value = false;
  }
}

function openDetail(item: PayrollItem) {
  selectedItem.value = item;
  showDetail.value = true;
}

function closeDetail() {
  showDetail.value = false;
  selectedItem.value = null;
}

function openDeleteModal(item: PayrollItem) {
  deletingItem.value = item;
  showDeleteModal.value = true;
}

function closeDeleteModal() {
  if (!deleting.value) {
    showDeleteModal.value = false;
    deletingItem.value = null;
  }
}

function openGenerateModal() {
  clearMessages();

  generatePeriodId.value =
    selectedPeriodId.value !== "" ? selectedPeriodId.value : "";

  showGenerateModal.value = true;
}

function closeGenerateModal() {
  if (!generating.value) {
    showGenerateModal.value = false;
  }
}

async function saveItem() {
  if (!form.value.payroll_period_id) {
    showError("Periode payroll wajib dipilih.");
    return;
  }

  if (!form.value.employee_id) {
    showError("Karyawan wajib dipilih.");
    return;
  }

  saving.value = true;
  clearMessages();

  try {
    const payload = {
      payroll_period_id: Number(form.value.payroll_period_id),
      employee_id: Number(form.value.employee_id),
      basic_salary: Number(form.value.basic_salary || 0),
      total_allowance: Number(form.value.total_allowance || 0),
      total_deduction: Number(form.value.total_deduction || 0),
      notes: form.value.notes || null,
    };

    if (editingItem.value) {
      await api.put(`/payroll/items/${editingItem.value.id}`, payload);

      showSuccess("Data payroll berhasil diperbarui.");
    } else {
      await api.post("/payroll/items", payload);

      showSuccess("Data payroll berhasil ditambahkan.");
    }

    showForm.value = false;

    await loadItems(pagination.value.current_page);
  } catch (error: any) {
    showError(
      error?.response?.data?.message ?? "Gagal menyimpan data payroll."
    );
  } finally {
    saving.value = false;
  }
}

async function deleteItem() {
  if (!deletingItem.value) return;

  deleting.value = true;
  clearMessages();

  try {
    await api.delete(`/payroll/items/${deletingItem.value.id}`);

    showSuccess("Data payroll berhasil dihapus.");

    closeDeleteModal();

    await loadItems(pagination.value.current_page);
  } catch (error: any) {
    showError(
      error?.response?.data?.message ?? "Gagal menghapus data payroll."
    );
  } finally {
    deleting.value = false;
  }
}

async function generatePayroll() {
  if (!generatePeriodId.value) {
    showError("Periode payroll wajib dipilih.");
    return;
  }

  generating.value = true;
  clearMessages();

  try {
    const response = await api.post("/payroll/items/generate", {
      payroll_period_id: Number(generatePeriodId.value),
    });

    const created = Number(response.data.created ?? 0);
    const skipped = Number(response.data.skipped ?? 0);

    showGenerateModal.value = false;

    selectedPeriodId.value = Number(generatePeriodId.value);

    showSuccess(
      `Payroll berhasil digenerate. ${created} karyawan ditambahkan, ${skipped} sudah tersedia.`
    );

    await loadItems();
  } catch (error: any) {
    showError(
      error?.response?.data?.message ?? "Gagal melakukan generate payroll."
    );
  } finally {
    generating.value = false;
  }
}

function changePage(page: number) {
  if (page < 1 || page > pagination.value.last_page) return;

  loadItems(page);
}

function handlePeriodChange() {
  loadItems(1);
}

function getEmployeeName(item: PayrollItem) {
  return item.employee?.name ?? "-";
}

function getEmployeeCode(item: PayrollItem) {
  return item.employee?.employee_code ?? "-";
}

function getPosition(item: PayrollItem) {
  return item.employee?.position?.name ?? "-";
}

function getBranch(item: PayrollItem) {
  return item.employee?.branch?.name ?? "-";
}

function getPeriodName(item: PayrollItem) {
  return item.payrollPeriod?.name ?? "-";
}

onMounted(async () => {
  await Promise.all([loadPeriods(), loadEmployees()]);
  await loadItems();
});
</script>

<template>
  <div class="space-y-6">
    <!-- HEADER -->
    <div class="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
      <div>
        <div class="flex items-center gap-2">
          <div
            class="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-900 text-white"
          >
            <Wallet :size="20" />
          </div>

          <div>
            <h1 class="text-2xl font-bold text-slate-800">
              Data Payroll
            </h1>

            <p class="mt-1 text-sm text-slate-500">
              Kelola data gaji karyawan berdasarkan periode payroll.
            </p>
          </div>
        </div>
      </div>

      <div class="flex flex-wrap items-center gap-2">
        <BaseButton
          variant="outline"
          :disabled="loading"
          @click="refreshData"
        >
          <RefreshCw
            :size="16"
            :class="{ 'animate-spin': loading }"
          />
          Refresh
        </BaseButton>

        <BaseButton
          variant="secondary"
          @click="openGenerateModal"
        >
          <Calculator :size="16" />
          Generate Payroll
        </BaseButton>

        <BaseButton @click="openCreateForm">
          <Plus :size="16" />
          Tambah Payroll
        </BaseButton>
      </div>
    </div>

    <!-- ALERT -->
    <div
      v-if="successMessage"
      class="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700"
    >
      {{ successMessage }}
    </div>

    <div
      v-if="errorMessage"
      class="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
    >
      {{ errorMessage }}
    </div>

    <!-- FILTER -->
    <div class="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <div class="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div class="lg:col-span-2">
          <label class="mb-1.5 block text-xs font-semibold text-slate-600">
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
              placeholder="Nama, NIK/kode karyawan, posisi, cabang..."
              class="w-full rounded-lg border border-slate-200 bg-white py-2.5 pl-10 pr-3 text-sm text-slate-700 outline-none transition focus:border-slate-400 focus:ring-2 focus:ring-slate-100"
              @keyup.enter="loadItems(1)"
            />
          </div>
        </div>

        <div>
          <label class="mb-1.5 block text-xs font-semibold text-slate-600">
            Periode Payroll
          </label>

          <select
            v-model="selectedPeriodId"
            class="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none focus:border-slate-400 focus:ring-2 focus:ring-slate-100"
            @change="handlePeriodChange"
          >
            <option value="">
              Semua Periode
            </option>

            <option
              v-for="period in periods"
              :key="period.id"
              :value="period.id"
            >
              {{ period.name }} — {{ period.code }}
            </option>
          </select>
        </div>
      </div>

      <div
        v-if="selectedPeriod"
        class="mt-4 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-4"
      >
        <span class="text-xs text-slate-500">
          Periode aktif:
        </span>

        <span
          class="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700"
        >
          {{ selectedPeriod.name }}
        </span>

        <span
          class="rounded-full px-3 py-1 text-xs font-semibold"
          :class="periodStatusClass(selectedPeriod.status)"
        >
          {{ periodStatusLabel(selectedPeriod.status) }}
        </span>

        <span class="text-xs text-slate-500">
          {{ formatDate(selectedPeriod.period_start) }}
          -
          {{ formatDate(selectedPeriod.period_end) }}
        </span>
      </div>
    </div>

    <!-- STATISTICS -->
    <div class="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
      <div class="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div class="flex items-start justify-between">
          <div>
            <p class="text-xs font-medium text-slate-500">
              Total Karyawan
            </p>

            <p class="mt-2 text-2xl font-bold text-slate-800">
              {{ totalEmployees }}
            </p>
          </div>

          <div
            class="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-50 text-blue-600"
          >
            <Users :size="19" />
          </div>
        </div>
      </div>

      <div class="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div class="flex items-start justify-between">
          <div>
            <p class="text-xs font-medium text-slate-500">
              Total Gross Salary
            </p>

            <p class="mt-2 text-xl font-bold text-slate-800">
              {{ formatCurrency(totalGross) }}
            </p>
          </div>

          <div
            class="flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600"
          >
            <Banknote :size="19" />
          </div>
        </div>
      </div>

      <div class="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div class="flex items-start justify-between">
          <div>
            <p class="text-xs font-medium text-slate-500">
              Total Potongan
            </p>

            <p class="mt-2 text-xl font-bold text-red-600">
              {{ formatCurrency(totalDeduction) }}
            </p>
          </div>

          <div
            class="flex h-10 w-10 items-center justify-center rounded-lg bg-red-50 text-red-600"
          >
            <TrendingDown :size="19" />
          </div>
        </div>
      </div>

      <div class="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div class="flex items-start justify-between">
          <div>
            <p class="text-xs font-medium text-slate-500">
              Total THP
            </p>

            <p class="mt-2 text-xl font-bold text-slate-800">
              {{ formatCurrency(totalNet) }}
            </p>
          </div>

          <div
            class="flex h-10 w-10 items-center justify-center rounded-lg bg-slate-100 text-slate-700"
          >
            <Wallet :size="19" />
          </div>
        </div>
      </div>
    </div>

    <!-- TABLE -->
    <div class="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
      <div
        class="flex flex-col gap-3 border-b border-slate-100 px-5 py-4 lg:flex-row lg:items-center lg:justify-between"
      >
        <div>
          <h2 class="text-sm font-bold text-slate-800">
            Daftar Data Payroll
          </h2>

          <p class="mt-1 text-xs text-slate-500">
            {{ pagination.total }} data payroll tersedia.
          </p>
        </div>

        <div class="text-xs text-slate-500">
          Halaman {{ pagination.current_page }}
          dari {{ pagination.last_page }}
        </div>
      </div>

      <div class="overflow-x-auto">
        <table class="min-w-[1200px] w-full">
          <thead>
            <tr class="border-b border-slate-200 bg-slate-50">
              <th class="px-4 py-3 text-left text-xs font-semibold text-slate-500">
                Karyawan
              </th>

              <th class="px-4 py-3 text-left text-xs font-semibold text-slate-500">
                Posisi
              </th>

              <th class="px-4 py-3 text-left text-xs font-semibold text-slate-500">
                Cabang
              </th>

              <th class="px-4 py-3 text-right text-xs font-semibold text-slate-500">
                Gaji Pokok
              </th>

              <th class="px-4 py-3 text-right text-xs font-semibold text-slate-500">
                Tunjangan
              </th>

              <th class="px-4 py-3 text-right text-xs font-semibold text-slate-500">
                Gross
              </th>

              <th class="px-4 py-3 text-right text-xs font-semibold text-red-500">
                Potongan
              </th>

              <th class="px-4 py-3 text-right text-xs font-semibold text-emerald-600">
                THP
              </th>

              <th class="px-4 py-3 text-center text-xs font-semibold text-slate-500">
                Aksi
              </th>
            </tr>
          </thead>

          <tbody>
            <tr v-if="loading">
              <td colspan="9" class="px-4 py-12 text-center">
                <div class="flex items-center justify-center gap-2 text-sm text-slate-500">
                  <span
                    class="h-5 w-5 animate-spin rounded-full border-2 border-slate-300 border-t-slate-800"
                  />
                  Memuat data payroll...
                </div>
              </td>
            </tr>

            <tr v-else-if="filteredItems.length === 0">
              <td colspan="9" class="px-4 py-12 text-center">
                <div class="mx-auto flex max-w-sm flex-col items-center">
                  <div
                    class="flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-400"
                  >
                    <Wallet :size="21" />
                  </div>

                  <p class="mt-3 text-sm font-semibold text-slate-700">
                    Belum ada data payroll
                  </p>

                  <p class="mt-1 text-xs leading-5 text-slate-500">
                    Silakan pilih periode lalu gunakan Generate Payroll
                    untuk membuat data payroll karyawan aktif.
                  </p>
                </div>
              </td>
            </tr>

            <tr
              v-for="item in filteredItems"
              :key="item.id"
              class="border-b border-slate-100 last:border-0 hover:bg-slate-50/70"
            >
              <!-- EMPLOYEE -->
              <td class="px-4 py-4">
                <div>
                  <p class="text-sm font-semibold text-slate-800">
                    {{ getEmployeeName(item) }}
                  </p>

                  <p class="mt-1 text-xs text-slate-500">
                    {{ getEmployeeCode(item) }}
                  </p>

                  <p class="mt-1 text-[11px] text-slate-400">
                    {{ getPeriodName(item) }}
                  </p>
                </div>
              </td>

              <!-- POSITION -->
              <td class="px-4 py-4">
                <span class="text-sm text-slate-700">
                  {{ getPosition(item) }}
                </span>
              </td>

              <!-- BRANCH -->
              <td class="px-4 py-4">
                <span class="text-sm text-slate-700">
                  {{ getBranch(item) }}
                </span>
              </td>

              <!-- BASIC -->
              <td class="px-4 py-4 text-right">
                <span class="text-sm font-medium text-slate-700">
                  {{ formatCurrency(item.basic_salary) }}
                </span>
              </td>

              <!-- ALLOWANCE -->
              <td class="px-4 py-4 text-right">
                <span class="text-sm text-slate-700">
                  {{ formatCurrency(item.total_allowance) }}
                </span>
              </td>

              <!-- GROSS -->
              <td class="px-4 py-4 text-right">
                <span class="text-sm font-semibold text-slate-800">
                  {{ formatCurrency(item.gross_salary) }}
                </span>
              </td>

              <!-- DEDUCTION -->
              <td class="px-4 py-4 text-right">
                <span
                  class="text-sm font-semibold"
                  :class="
                    Number(item.total_deduction) > 0
                      ? 'text-red-600'
                      : 'text-slate-400'
                  "
                >
                  {{ formatCurrency(item.total_deduction) }}
                </span>
              </td>

              <!-- NET -->
              <td class="px-4 py-4 text-right">
                <span class="text-sm font-bold text-emerald-600">
                  {{ formatCurrency(item.net_salary) }}
                </span>
              </td>

              <!-- ACTION -->
              <td class="px-4 py-4">
                <div class="flex items-center justify-center gap-1.5">
                  <BaseActionButton
                    title="Detail"
                    variant="default"
                    @click="openDetail(item)"
                  >
                    <Eye :size="16" />
                  </BaseActionButton>

                  <BaseActionButton
                    title="Edit"
                    variant="primary"
                    @click="openEditForm(item)"
                  >
                    <Pencil :size="15" />
                  </BaseActionButton>

                  <BaseActionButton
                    title="Hapus"
                    variant="danger"
                    @click="openDeleteModal(item)"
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
        v-if="pagination.last_page > 1"
        class="flex items-center justify-between border-t border-slate-100 px-5 py-4"
      >
        <p class="text-xs text-slate-500">
          Menampilkan
          {{ filteredItems.length }}
          dari
          {{ pagination.total }}
          data
        </p>

        <div class="flex items-center gap-1">
          <button
            type="button"
            :disabled="pagination.current_page <= 1"
            @click="changePage(pagination.current_page - 1)"
            class="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
          >
            Sebelumnya
          </button>

          <button
            v-for="page in pagination.last_page"
            :key="page"
            type="button"
            @click="changePage(page)"
            class="h-8 min-w-8 rounded-lg px-2 text-xs font-semibold transition"
            :class="
              page === pagination.current_page
                ? 'bg-slate-800 text-white'
                : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
            "
          >
            {{ page }}
          </button>

          <button
            type="button"
            :disabled="pagination.current_page >= pagination.last_page"
            @click="changePage(pagination.current_page + 1)"
            class="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
          >
            Berikutnya
          </button>
        </div>
      </div>
    </div>

    <!-- FORM MODAL -->
    <div
      v-if="showForm"
      class="fixed inset-0 z-40 flex items-center justify-center bg-black/40 px-4 py-6"
      @click.self="closeForm"
    >
      <div class="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-xl bg-white shadow-2xl">
        <div class="flex items-center justify-between border-b border-slate-100 px-6 py-5">
          <div>
            <h2 class="text-lg font-bold text-slate-800">
              {{ editingItem ? "Edit Data Payroll" : "Tambah Data Payroll" }}
            </h2>

            <p class="mt-1 text-xs text-slate-500">
              Isi komponen gaji karyawan untuk periode payroll.
            </p>
          </div>

          <button
            type="button"
            @click="closeForm"
            class="flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-600"
          >
            <X :size="18" />
          </button>
        </div>

        <form @submit.prevent="saveItem">
          <div class="space-y-5 px-6 py-6">
            <!-- PERIOD -->
            <div>
              <label class="mb-1.5 block text-xs font-semibold text-slate-600">
                Periode Payroll
              </label>

              <select
                v-model="form.payroll_period_id"
                required
                class="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none focus:border-slate-400 focus:ring-2 focus:ring-slate-100"
              >
                <option value="">
                  Pilih periode
                </option>

                <option
                  v-for="period in periods"
                  :key="period.id"
                  :value="period.id"
                  :disabled="
                    period.status === 'completed' ||
                    period.status === 'locked'
                  "
                >
                  {{ period.name }} — {{ period.code }}
                </option>
              </select>
            </div>

            <!-- EMPLOYEE -->
            <div>
              <label class="mb-1.5 block text-xs font-semibold text-slate-600">
                Karyawan
              </label>

              <select
                v-model="form.employee_id"
                required
                :disabled="!!editingItem"
                class="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none focus:border-slate-400 focus:ring-2 focus:ring-slate-100 disabled:bg-slate-100"
              >
                <option value="">
                  Pilih karyawan
                </option>

                <option
                  v-for="employee in employees"
                  :key="employee.id"
                  :value="employee.id"
                >
                  {{ employee.employee_code ?? "-" }}
                  —
                  {{ employee.name }}
                  —
                  {{ employee.position?.name ?? "-" }}
                </option>
              </select>
            </div>

            <!-- SALARY COMPONENT -->
            <div class="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div>
                <label class="mb-1.5 block text-xs font-semibold text-slate-600">
                  Gaji Pokok
                </label>

                <input
                  v-model.number="form.basic_salary"
                  type="number"
                  min="0"
                  required
                  class="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm text-slate-700 outline-none focus:border-slate-400 focus:ring-2 focus:ring-slate-100"
                />
              </div>

              <div>
                <label class="mb-1.5 block text-xs font-semibold text-slate-600">
                  Total Tunjangan
                </label>

                <input
                  v-model.number="form.total_allowance"
                  type="number"
                  min="0"
                  class="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm text-slate-700 outline-none focus:border-slate-400 focus:ring-2 focus:ring-slate-100"
                />
              </div>

              <div>
                <label class="mb-1.5 block text-xs font-semibold text-slate-600">
                  Total Potongan
                </label>

                <input
                  v-model.number="form.total_deduction"
                  type="number"
                  min="0"
                  class="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm text-slate-700 outline-none focus:border-slate-400 focus:ring-2 focus:ring-slate-100"
                />
              </div>

              <div>
                <label class="mb-1.5 block text-xs font-semibold text-slate-600">
                  Gross Salary
                </label>

                <div
                  class="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm font-semibold text-slate-800"
                >
                  {{ formatCurrency(formGrossSalary) }}
                </div>
              </div>
            </div>

            <!-- NET -->
            <div class="rounded-xl border border-emerald-200 bg-emerald-50 p-4">
              <div class="flex items-center justify-between gap-4">
                <div>
                  <p class="text-xs font-semibold text-emerald-700">
                    Take Home Pay
                  </p>

                  <p class="mt-1 text-xs text-emerald-600">
                    Gross Salary - Total Potongan
                  </p>
                </div>

                <p class="text-xl font-bold text-emerald-700">
                  {{ formatCurrency(formNetSalary) }}
                </p>
              </div>
            </div>

            <!-- NOTES -->
            <div>
              <label class="mb-1.5 block text-xs font-semibold text-slate-600">
                Catatan
              </label>

              <textarea
                v-model="form.notes"
                rows="3"
                placeholder="Catatan payroll..."
                class="w-full resize-none rounded-lg border border-slate-200 px-3 py-2.5 text-sm text-slate-700 outline-none focus:border-slate-400 focus:ring-2 focus:ring-slate-100"
              />
            </div>
          </div>

          <div class="flex items-center justify-end gap-2 border-t border-slate-100 px-6 py-4">
            <BaseButton
              variant="outline"
              type="button"
              :disabled="saving"
              @click="closeForm"
            >
              Batal
            </BaseButton>

            <BaseButton
              type="submit"
              :loading="saving"
            >
              {{ editingItem ? "Simpan Perubahan" : "Simpan Payroll" }}
            </BaseButton>
          </div>
        </form>
      </div>
    </div>

    <!-- DETAIL MODAL -->
    <div
      v-if="showDetail && selectedItem"
      class="fixed inset-0 z-40 flex items-center justify-center bg-black/40 px-4 py-6"
      @click.self="closeDetail"
    >
      <div class="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-xl bg-white shadow-2xl">
        <div class="flex items-center justify-between border-b border-slate-100 px-6 py-5">
          <div>
            <h2 class="text-lg font-bold text-slate-800">
              Detail Payroll
            </h2>

            <p class="mt-1 text-xs text-slate-500">
              Informasi lengkap data payroll karyawan.
            </p>
          </div>

          <button
            type="button"
            @click="closeDetail"
            class="flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-600"
          >
            <X :size="18" />
          </button>
        </div>

        <div class="space-y-5 px-6 py-6">
          <!-- EMPLOYEE INFO -->
          <div class="rounded-xl border border-slate-200 bg-slate-50 p-4">
            <div class="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div>
                <p class="text-[11px] font-medium uppercase tracking-wide text-slate-400">
                  Karyawan
                </p>

                <p class="mt-1 text-sm font-bold text-slate-800">
                  {{ getEmployeeName(selectedItem) }}
                </p>

                <p class="mt-1 text-xs text-slate-500">
                  {{ getEmployeeCode(selectedItem) }}
                </p>
              </div>

              <div>
                <p class="text-[11px] font-medium uppercase tracking-wide text-slate-400">
                  Posisi
                </p>

                <p class="mt-1 text-sm font-semibold text-slate-700">
                  {{ getPosition(selectedItem) }}
                </p>
              </div>

              <div>
                <p class="text-[11px] font-medium uppercase tracking-wide text-slate-400">
                  Cabang
                </p>

                <p class="mt-1 text-sm text-slate-700">
                  {{ getBranch(selectedItem) }}
                </p>
              </div>

              <div>
                <p class="text-[11px] font-medium uppercase tracking-wide text-slate-400">
                  Periode
                </p>

                <p class="mt-1 text-sm text-slate-700">
                  {{ getPeriodName(selectedItem) }}
                </p>
              </div>
            </div>
          </div>

          <!-- SALARY -->
          <div>
            <h3 class="mb-3 text-sm font-bold text-slate-800">
              Komponen Gaji
            </h3>

            <div class="overflow-hidden rounded-xl border border-slate-200">
              <div class="divide-y divide-slate-100">
                <div class="flex items-center justify-between px-4 py-3">
                  <span class="text-sm text-slate-500">
                    Gaji Pokok
                  </span>

                  <span class="text-sm font-semibold text-slate-800">
                    {{ formatCurrency(selectedItem.basic_salary) }}
                  </span>
                </div>

                <div class="flex items-center justify-between px-4 py-3">
                  <span class="text-sm text-slate-500">
                    Total Tunjangan
                  </span>

                  <span class="text-sm font-semibold text-slate-800">
                    {{ formatCurrency(selectedItem.total_allowance) }}
                  </span>
                </div>

                <div class="flex items-center justify-between bg-slate-50 px-4 py-3">
                  <span class="text-sm font-semibold text-slate-700">
                    Gross Salary
                  </span>

                  <span class="text-sm font-bold text-slate-900">
                    {{ formatCurrency(selectedItem.gross_salary) }}
                  </span>
                </div>

                <div class="flex items-center justify-between px-4 py-3">
                  <span class="text-sm text-red-500">
                    Total Potongan
                  </span>

                  <span class="text-sm font-semibold text-red-600">
                    {{ formatCurrency(selectedItem.total_deduction) }}
                  </span>
                </div>

                <div class="flex items-center justify-between bg-emerald-50 px-4 py-4">
                  <span class="text-sm font-bold text-emerald-700">
                    Take Home Pay
                  </span>

                  <span class="text-lg font-bold text-emerald-700">
                    {{ formatCurrency(selectedItem.net_salary) }}
                  </span>
                </div>
              </div>
            </div>
          </div>

          <!-- NOTES -->
          <div v-if="selectedItem.notes">
            <h3 class="mb-2 text-sm font-bold text-slate-800">
              Catatan
            </h3>

            <div class="rounded-lg border border-slate-200 bg-slate-50 px-4 py-3">
              <p class="whitespace-pre-line text-sm leading-6 text-slate-600">
                {{ selectedItem.notes }}
              </p>
            </div>
          </div>
        </div>

        <div class="flex justify-end border-t border-slate-100 px-6 py-4">
          <BaseButton
            variant="outline"
            @click="closeDetail"
          >
            Tutup
          </BaseButton>
        </div>
      </div>
    </div>

    <!-- GENERATE MODAL -->
    <div
      v-if="showGenerateModal"
      class="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4"
      @click.self="closeGenerateModal"
    >
      <div class="w-full max-w-md overflow-hidden rounded-xl bg-white shadow-2xl">
        <div class="border-b border-slate-100 px-6 py-5">
          <div class="flex items-start gap-3">
            <div
              class="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-blue-50 text-blue-600"
            >
              <Calculator :size="19" />
            </div>

            <div>
              <h2 class="text-lg font-bold text-slate-800">
                Generate Payroll
              </h2>

              <p class="mt-1 text-xs leading-5 text-slate-500">
                Sistem akan membuat data payroll untuk seluruh karyawan
                aktif yang belum memiliki payroll pada periode tersebut.
              </p>
            </div>
          </div>
        </div>

        <div class="px-6 py-5">
          <label class="mb-1.5 block text-xs font-semibold text-slate-600">
            Periode Payroll
          </label>

          <select
            v-model="generatePeriodId"
            class="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none focus:border-slate-400 focus:ring-2 focus:ring-slate-100"
          >
            <option value="">
              Pilih periode
            </option>

            <option
              v-for="period in periods"
              :key="period.id"
              :value="period.id"
              :disabled="
                period.status === 'completed' ||
                period.status === 'locked'
              "
            >
              {{ period.name }} — {{ period.code }}
            </option>
          </select>

          <div
            class="mt-4 rounded-lg border border-blue-100 bg-blue-50 px-4 py-3 text-xs leading-5 text-blue-700"
          >
            Data payroll yang sudah ada pada periode tersebut tidak akan
            dibuat ulang.
          </div>
        </div>

        <div class="flex items-center justify-end gap-2 border-t border-slate-100 px-6 py-4">
          <BaseButton
            variant="outline"
            type="button"
            :disabled="generating"
            @click="closeGenerateModal"
          >
            Batal
          </BaseButton>

          <BaseButton
            type="button"
            :loading="generating"
            @click="generatePayroll"
          >
            <Calculator :size="16" />
            Generate
          </BaseButton>
        </div>
      </div>
    </div>

    <!-- DELETE -->
    <BaseDeleteModal
      :show="showDeleteModal"
      :loading="deleting"
      title="Hapus Data Payroll"
      description="Apakah Anda yakin ingin menghapus data payroll berikut?"
      :item-name="
        deletingItem
          ? `${getEmployeeName(deletingItem)} — ${getPeriodName(deletingItem)}`
          : ''
      "
      :item-code="
        deletingItem
          ? getEmployeeCode(deletingItem)
          : ''
      "
      @close="closeDeleteModal"
      @confirm="deleteItem"
    />
  </div>
</template>