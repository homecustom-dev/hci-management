<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import {
  Calculator,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  CircleDollarSign,
  Eye,
  FileText,
  Loader2,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  Users,
  Wallet,
  X,
} from "lucide-vue-next";

import api from "@/services/api";
import BaseButton from "@/components/common/BaseButton.vue";
import BaseActionButton from "@/components/common/BaseActionButton.vue";
import BaseDeleteModal from "@/components/common/BaseDeleteModal.vue";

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

interface PayrollPeriod {
  id: number;
  code: string;
  name: string;
  period_start: string;
  period_end: string;
  payroll_date?: string | null;
  status: string;
}

interface PayrollItem {
  id: number;
  payroll_period_id: number;
  employee_id: number;
  basic_salary: number | string;
  total_allowance: number | string;
  total_deduction: number | string;
  gross_salary: number | string;
  net_salary: number | string;
  notes?: string | null;
  employee: Employee;
  payrollPeriod?: PayrollPeriod;
}

interface Pagination {
  current_page: number;
  last_page: number;
  per_page: number;
  total: number;
}

interface PayrollForm {
  employee_id: number | "";
  basic_salary: number | string;
  total_allowance: number | string;
  total_deduction: number | string;
  notes: string;
}

const loading = ref(false);
const saving = ref(false);
const generating = ref(false);

const items = ref<PayrollItem[]>([]);
const periods = ref<PayrollPeriod[]>([]);

const selectedPeriodId = ref<number | "">("");

const search = ref("");
const page = ref(1);

const pagination = ref<Pagination>({
  current_page: 1,
  last_page: 1,
  per_page: 50,
  total: 0,
});

const showForm = ref(false);
const showDetail = ref(false);

const editingItem = ref<PayrollItem | null>(null);
const selectedItem = ref<PayrollItem | null>(null);

const showDeleteModal = ref(false);
const deletingItem = ref<PayrollItem | null>(null);
const deleting = ref(false);

const form = ref<PayrollForm>({
  employee_id: "",
  basic_salary: 0,
  total_allowance: 0,
  total_deduction: 0,
  notes: "",
});

const employees = ref<Employee[]>([]);

const statusLabels: Record<string, string> = {
  draft: "Draft",
  processing: "Sedang Diproses",
  completed: "Selesai",
  locked: "Dikunci",
};

const selectedPeriod = computed(() => {
  return periods.value.find(
    (period) => period.id === selectedPeriodId.value
  );
});

const isPeriodLocked = computed(() => {
  return ["completed", "locked"].includes(
    selectedPeriod.value?.status ?? ""
  );
});

const totalBasicSalary = computed(() => {
  return items.value.reduce(
    (total, item) => total + Number(item.basic_salary || 0),
    0
  );
});

const totalAllowance = computed(() => {
  return items.value.reduce(
    (total, item) => total + Number(item.total_allowance || 0),
    0
  );
});

const totalDeduction = computed(() => {
  return items.value.reduce(
    (total, item) => total + Number(item.total_deduction || 0),
    0
  );
});

const totalGrossSalary = computed(() => {
  return items.value.reduce(
    (total, item) => total + Number(item.gross_salary || 0),
    0
  );
});

const totalNetSalary = computed(() => {
  return items.value.reduce(
    (total, item) => total + Number(item.net_salary || 0),
    0
  );
});

function formatCurrency(value: number | string | null | undefined) {
  const number = Number(value || 0);

  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(number);
}

function formatDate(value?: string | null) {
  if (!value) return "-";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(date);
}

function getStatusClass(status: string) {
  return {
    "bg-slate-100 text-slate-600": status === "draft",
    "bg-amber-100 text-amber-700": status === "processing",
    "bg-emerald-100 text-emerald-700": status === "completed",
    "bg-red-100 text-red-700": status === "locked",
  };
}

async function loadPeriods() {
  try {
    const response = await api.get("/payroll/periods", {
      params: {
        per_page: 100,
      },
    });

    periods.value = response.data.data ?? response.data;

    if (
      selectedPeriodId.value === "" &&
      periods.value.length > 0
    ) {
      selectedPeriodId.value = periods.value[0].id;
    }
  } catch (error) {
    console.error("Gagal memuat periode payroll:", error);
    alert("Gagal memuat periode payroll.");
  }
}

async function loadEmployees() {
  try {
    const response = await api.get("/employees", {
      params: {
        per_page: 1000,
      },
    });

    employees.value = response.data.data ?? response.data;
  } catch (error) {
    console.error("Gagal memuat karyawan:", error);
  }
}

async function loadPayrollItems() {
  if (!selectedPeriodId.value) {
    items.value = [];
    return;
  }

  loading.value = true;

  try {
    const response = await api.get("/payroll/items", {
      params: {
        payroll_period_id: selectedPeriodId.value,
        search: search.value || undefined,
        page: page.value,
        per_page: 50,
      },
    });

    items.value = response.data.data ?? [];

    pagination.value = {
      current_page: response.data.current_page ?? 1,
      last_page: response.data.last_page ?? 1,
      per_page: response.data.per_page ?? 50,
      total: response.data.total ?? items.value.length,
    };
  } catch (error) {
    console.error("Gagal memuat data payroll:", error);
    alert("Gagal memuat data payroll.");
  } finally {
    loading.value = false;
  }
}

async function refreshData() {
  await Promise.all([
    loadPeriods(),
    loadEmployees(),
  ]);

  await loadPayrollItems();
}

function changePeriod() {
  page.value = 1;
  loadPayrollItems();
}

function searchPayroll() {
  page.value = 1;
  loadPayrollItems();
}

function nextPage() {
  if (page.value < pagination.value.last_page) {
    page.value++;
    loadPayrollItems();
  }
}

function previousPage() {
  if (page.value > 1) {
    page.value--;
    loadPayrollItems();
  }
}

function resetForm() {
  form.value = {
    employee_id: "",
    basic_salary: 0,
    total_allowance: 0,
    total_deduction: 0,
    notes: "",
  };
}

function openCreate() {
  if (!selectedPeriodId.value) {
    alert("Pilih periode payroll terlebih dahulu.");
    return;
  }

  if (isPeriodLocked.value) {
    alert("Periode payroll sudah selesai atau dikunci.");
    return;
  }

  editingItem.value = null;
  resetForm();
  showForm.value = true;
}

function openEdit(item: PayrollItem) {
  if (isPeriodLocked.value) {
    alert("Periode payroll sudah selesai atau dikunci.");
    return;
  }

  editingItem.value = item;

  form.value = {
    employee_id: item.employee_id,
    basic_salary: Number(item.basic_salary || 0),
    total_allowance: Number(item.total_allowance || 0),
    total_deduction: Number(item.total_deduction || 0),
    notes: item.notes ?? "",
  };

  showForm.value = true;
}

function closeForm() {
  if (saving.value) return;

  showForm.value = false;
  editingItem.value = null;
  resetForm();
}

function openDetail(item: PayrollItem) {
  selectedItem.value = item;
  showDetail.value = true;
}

function closeDetail() {
  showDetail.value = false;
  selectedItem.value = null;
}

function onEmployeeChange() {
  if (!form.value.employee_id) return;

  const employee = employees.value.find(
    (item) => item.id === Number(form.value.employee_id)
  );

  if (!employee) return;

  /*
   * Untuk sementara basic salary tetap bisa diedit manual.
   * Nanti bisa kita otomatis ambil dari Salary Scheme.
   */
}

function calculateGross() {
  return (
    Number(form.value.basic_salary || 0) +
    Number(form.value.total_allowance || 0)
  );
}

function calculateNet() {
  return Math.max(
    0,
    calculateGross() - Number(form.value.total_deduction || 0)
  );
}

async function savePayroll() {
  if (!selectedPeriodId.value) {
    alert("Periode payroll belum dipilih.");
    return;
  }

  if (!form.value.employee_id) {
    alert("Pilih karyawan terlebih dahulu.");
    return;
  }

  if (Number(form.value.basic_salary || 0) < 0) {
    alert("Gaji pokok tidak valid.");
    return;
  }

  saving.value = true;

  try {
    const payload = {
      payroll_period_id: selectedPeriodId.value,
      employee_id: Number(form.value.employee_id),
      basic_salary: Number(form.value.basic_salary || 0),
      total_allowance: Number(form.value.total_allowance || 0),
      total_deduction: Number(form.value.total_deduction || 0),
      notes: form.value.notes || null,
    };

    if (editingItem.value) {
      await api.put(
        `/payroll/items/${editingItem.value.id}`,
        payload
      );
    } else {
      await api.post("/payroll/items", payload);
    }

    closeForm();
    await loadPayrollItems();

    alert(
      editingItem.value
        ? "Data payroll berhasil diperbarui."
        : "Data payroll berhasil ditambahkan."
    );
  } catch (error: any) {
    console.error("Gagal menyimpan payroll:", error);

    const message =
      error?.response?.data?.message ||
      "Gagal menyimpan data payroll.";

    alert(message);
  } finally {
    saving.value = false;
  }
}

async function generatePayroll() {
  if (!selectedPeriodId.value) {
    alert("Pilih periode payroll terlebih dahulu.");
    return;
  }

  if (isPeriodLocked.value) {
    alert("Periode payroll sudah selesai atau dikunci.");
    return;
  }

  const confirmed = window.confirm(
    "Generate payroll untuk seluruh karyawan aktif pada periode ini?"
  );

  if (!confirmed) return;

  generating.value = true;

  try {
    const response = await api.post("/payroll/items/generate", {
      payroll_period_id: selectedPeriodId.value,
    });

    await loadPayrollItems();

    const created = response.data.created ?? 0;
    const skipped = response.data.skipped ?? 0;

    alert(
      `Generate payroll selesai.\n\n` +
        `Berhasil dibuat: ${created} karyawan\n` +
        `Sudah ada: ${skipped} karyawan`
    );
  } catch (error: any) {
    console.error("Gagal generate payroll:", error);

    const message =
      error?.response?.data?.message ||
      "Gagal melakukan generate payroll.";

    alert(message);
  } finally {
    generating.value = false;
  }
}

function confirmDelete(item: PayrollItem) {
  if (isPeriodLocked.value) {
    alert("Periode payroll sudah selesai atau dikunci.");
    return;
  }

  deletingItem.value = item;
  showDeleteModal.value = true;
}

function closeDeleteModal() {
  if (deleting.value) return;

  showDeleteModal.value = false;
  deletingItem.value = null;
}

async function deletePayroll() {
  if (!deletingItem.value) return;

  deleting.value = true;

  try {
    await api.delete(
      `/payroll/items/${deletingItem.value.id}`
    );

    closeDeleteModal();
    await loadPayrollItems();

    alert("Data payroll berhasil dihapus.");
  } catch (error: any) {
    console.error("Gagal menghapus payroll:", error);

    const message =
      error?.response?.data?.message ||
      "Gagal menghapus data payroll.";

    alert(message);
  } finally {
    deleting.value = false;
  }
}

onMounted(async () => {
  await loadPeriods();
  await loadEmployees();
  await loadPayrollItems();
});
</script>

<template>
  <div class="min-h-screen bg-slate-50 p-6">
    <!-- HEADER -->
    <div class="mb-6 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
      <div>
        <div class="flex items-center gap-3">
          <div
            class="flex h-11 w-11 items-center justify-center rounded-xl bg-slate-800 text-white shadow-sm"
          >
            <Wallet :size="21" />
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
          :disabled="loading || generating"
          @click="refreshData"
        >
          <RefreshCw :size="16" />
          Refresh
        </BaseButton>

        <BaseButton
          variant="outline"
          :disabled="generating || isPeriodLocked || !selectedPeriodId"
          :loading="generating"
          @click="generatePayroll"
        >
          <Calculator v-if="!generating" :size="16" />
          Generate Payroll
        </BaseButton>

        <BaseButton
          :disabled="isPeriodLocked || !selectedPeriodId"
          @click="openCreate"
        >
          <Plus :size="16" />
          Tambah Payroll
        </BaseButton>
      </div>
    </div>

    <!-- PERIOD SELECTOR -->
    <div
      class="mb-6 rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
    >
      <div class="grid grid-cols-1 gap-4 lg:grid-cols-[1fr_auto] lg:items-end">
        <div>
          <label class="mb-2 block text-xs font-semibold uppercase tracking-wide text-slate-500">
            Periode Payroll
          </label>

          <select
            v-model="selectedPeriodId"
            @change="changePeriod"
            class="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none transition focus:border-slate-500 focus:ring-2 focus:ring-slate-100"
          >
            <option value="" disabled>
              Pilih periode payroll
            </option>

            <option
              v-for="period in periods"
              :key="period.id"
              :value="period.id"
            >
              {{ period.code }} - {{ period.name }}
            </option>
          </select>
        </div>

        <div
          v-if="selectedPeriod"
          class="rounded-lg border border-slate-200 bg-slate-50 px-4 py-3"
        >
          <div class="flex flex-wrap items-center gap-3">
            <span
              class="inline-flex rounded-full px-2.5 py-1 text-xs font-semibold"
              :class="getStatusClass(selectedPeriod.status)"
            >
              {{ statusLabels[selectedPeriod.status] ?? selectedPeriod.status }}
            </span>

            <span class="text-xs text-slate-500">
              {{ formatDate(selectedPeriod.period_start) }}
              -
              {{ formatDate(selectedPeriod.period_end) }}
            </span>

            <span
              v-if="selectedPeriod.payroll_date"
              class="text-xs text-slate-500"
            >
              Payroll:
              <span class="font-semibold text-slate-700">
                {{ formatDate(selectedPeriod.payroll_date) }}
              </span>
            </span>
          </div>
        </div>
      </div>
    </div>

    <!-- STATS -->
    <div class="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
      <div class="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div class="flex items-center justify-between">
          <div>
            <p class="text-xs font-medium text-slate-500">
              Karyawan
            </p>

            <p class="mt-2 text-2xl font-bold text-slate-800">
              {{ pagination.total }}
            </p>
          </div>

          <div class="rounded-lg bg-blue-50 p-2.5 text-blue-600">
            <Users :size="19" />
          </div>
        </div>
      </div>

      <div class="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div class="flex items-center justify-between">
          <div>
            <p class="text-xs font-medium text-slate-500">
              Gaji Pokok
            </p>

            <p class="mt-2 text-lg font-bold text-slate-800">
              {{ formatCurrency(totalBasicSalary) }}
            </p>
          </div>

          <div class="rounded-lg bg-slate-100 p-2.5 text-slate-600">
            <CircleDollarSign :size="19" />
          </div>
        </div>
      </div>

      <div class="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div class="flex items-center justify-between">
          <div>
            <p class="text-xs font-medium text-slate-500">
              Tunjangan
            </p>

            <p class="mt-2 text-lg font-bold text-emerald-600">
              {{ formatCurrency(totalAllowance) }}
            </p>
          </div>

          <div class="rounded-lg bg-emerald-50 p-2.5 text-emerald-600">
            <Wallet :size="19" />
          </div>
        </div>
      </div>

      <div class="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div class="flex items-center justify-between">
          <div>
            <p class="text-xs font-medium text-slate-500">
              Potongan
            </p>

            <p class="mt-2 text-lg font-bold text-red-600">
              {{ formatCurrency(totalDeduction) }}
            </p>
          </div>

          <div class="rounded-lg bg-red-50 p-2.5 text-red-600">
            <CircleDollarSign :size="19" />
          </div>
        </div>
      </div>

      <div class="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div class="flex items-center justify-between">
          <div>
            <p class="text-xs font-medium text-slate-500">
              Total THP
            </p>

            <p class="mt-2 text-lg font-bold text-slate-800">
              {{ formatCurrency(totalNetSalary) }}
            </p>
          </div>

          <div class="rounded-lg bg-amber-50 p-2.5 text-amber-600">
            <Wallet :size="19" />
          </div>
        </div>
      </div>
    </div>

    <!-- TABLE CARD -->
    <div class="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
      <!-- TOOLBAR -->
      <div class="flex flex-col gap-3 border-b border-slate-100 px-5 py-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h2 class="font-semibold text-slate-800">
            Daftar Payroll
          </h2>

          <p class="mt-1 text-xs text-slate-500">
            Data payroll pada periode yang dipilih.
          </p>
        </div>

        <div class="relative w-full lg:w-80">
          <Search
            :size="17"
            class="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
          />

          <input
            v-model="search"
            type="text"
            placeholder="Cari nama atau kode karyawan..."
            @keyup.enter="searchPayroll"
            class="w-full rounded-lg border border-slate-300 bg-white py-2.5 pl-10 pr-4 text-sm text-slate-700 outline-none transition focus:border-slate-500 focus:ring-2 focus:ring-slate-100"
          />
        </div>
      </div>

      <!-- LOADING -->
      <div
        v-if="loading"
        class="flex min-h-[300px] items-center justify-center"
      >
        <div class="flex items-center gap-3 text-sm text-slate-500">
          <Loader2
            :size="20"
            class="animate-spin"
          />
          Memuat data payroll...
        </div>
      </div>

      <!-- EMPTY -->
      <div
        v-else-if="items.length === 0"
        class="flex min-h-[320px] flex-col items-center justify-center px-6 text-center"
      >
        <div class="flex h-14 w-14 items-center justify-center rounded-full bg-slate-100 text-slate-400">
          <FileText :size="25" />
        </div>

        <h3 class="mt-4 text-sm font-semibold text-slate-700">
          Belum ada data payroll
        </h3>

        <p class="mt-1 max-w-md text-xs leading-5 text-slate-500">
          Belum ada karyawan pada periode payroll ini.
          Gunakan tombol Generate Payroll untuk membuat data
          payroll otomatis.
        </p>

        <div class="mt-4">
          <BaseButton
            :disabled="isPeriodLocked || !selectedPeriodId"
            :loading="generating"
            @click="generatePayroll"
          >
            <Calculator v-if="!generating" :size="16" />
            Generate Payroll
          </BaseButton>
        </div>
      </div>

      <!-- TABLE -->
      <div v-else class="overflow-x-auto">
        <table class="w-full min-w-[1200px] text-left">
          <thead class="bg-slate-50">
            <tr class="border-b border-slate-200">
              <th class="px-5 py-3 text-xs font-semibold text-slate-500">
                Karyawan
              </th>

              <th class="px-5 py-3 text-xs font-semibold text-slate-500">
                Posisi
              </th>

              <th class="px-5 py-3 text-right text-xs font-semibold text-slate-500">
                Gaji Pokok
              </th>

              <th class="px-5 py-3 text-right text-xs font-semibold text-slate-500">
                Tunjangan
              </th>

              <th class="px-5 py-3 text-right text-xs font-semibold text-slate-500">
                Gross
              </th>

              <th class="px-5 py-3 text-right text-xs font-semibold text-slate-500">
                Potongan
              </th>

              <th class="px-5 py-3 text-right text-xs font-semibold text-slate-500">
                THP
              </th>

              <th class="px-5 py-3 text-center text-xs font-semibold text-slate-500">
                Aksi
              </th>
            </tr>
          </thead>

          <tbody class="divide-y divide-slate-100">
            <tr
              v-for="item in items"
              :key="item.id"
              class="transition hover:bg-slate-50/70"
            >
              <td class="px-5 py-4">
                <div>
                  <p class="font-semibold text-slate-800">
                    {{ item.employee?.name ?? "-" }}
                  </p>

                  <p class="mt-1 text-xs text-slate-500">
                    {{ item.employee?.employee_code ?? "-" }}
                  </p>
                </div>
              </td>

              <td class="px-5 py-4">
                <p class="text-sm text-slate-700">
                  {{ item.employee?.position?.name ?? "-" }}
                </p>

                <p class="mt-1 text-xs text-slate-400">
                  {{ item.employee?.branch?.name ?? "-" }}
                </p>
              </td>

              <td class="px-5 py-4 text-right">
                <span class="text-sm font-medium text-slate-700">
                  {{ formatCurrency(item.basic_salary) }}
                </span>
              </td>

              <td class="px-5 py-4 text-right">
                <span class="text-sm font-medium text-emerald-600">
                  {{ formatCurrency(item.total_allowance) }}
                </span>
              </td>

              <td class="px-5 py-4 text-right">
                <span class="text-sm font-semibold text-slate-800">
                  {{ formatCurrency(item.gross_salary) }}
                </span>
              </td>

              <td class="px-5 py-4 text-right">
                <span class="text-sm font-medium text-red-600">
                  {{ formatCurrency(item.total_deduction) }}
                </span>
              </td>

              <td class="px-5 py-4 text-right">
                <span class="text-sm font-bold text-slate-800">
                  {{ formatCurrency(item.net_salary) }}
                </span>
              </td>

              <td class="px-5 py-4">
                <div class="flex items-center justify-center gap-2">
                  <BaseActionButton
                    title="Lihat detail"
                    @click="openDetail(item)"
                  >
                    <Eye :size="16" />
                  </BaseActionButton>

                  <BaseActionButton
                    variant="primary"
                    title="Edit payroll"
                    :disabled="isPeriodLocked"
                    @click="openEdit(item)"
                  >
                    <Pencil :size="15" />
                  </BaseActionButton>

                  <BaseActionButton
                    variant="danger"
                    title="Hapus payroll"
                    :disabled="isPeriodLocked"
                    @click="confirmDelete(item)"
                  >
                    <Trash2 :size="15" />
                  </BaseActionButton>
                </div>
              </td>
            </tr>
          </tbody>

          <!-- TOTAL -->
          <tfoot class="bg-slate-50">
            <tr class="border-t border-slate-200">
              <td
                colspan="2"
                class="px-5 py-4 text-sm font-bold text-slate-800"
              >
                TOTAL
              </td>

              <td class="px-5 py-4 text-right text-sm font-bold text-slate-800">
                {{ formatCurrency(totalBasicSalary) }}
              </td>

              <td class="px-5 py-4 text-right text-sm font-bold text-emerald-600">
                {{ formatCurrency(totalAllowance) }}
              </td>

              <td class="px-5 py-4 text-right text-sm font-bold text-slate-800">
                {{ formatCurrency(totalGrossSalary) }}
              </td>

              <td class="px-5 py-4 text-right text-sm font-bold text-red-600">
                {{ formatCurrency(totalDeduction) }}
              </td>

              <td class="px-5 py-4 text-right text-sm font-bold text-slate-900">
                {{ formatCurrency(totalNetSalary) }}
              </td>

              <td />
            </tr>
          </tfoot>
        </table>
      </div>

      <!-- PAGINATION -->
      <div
        v-if="!loading && items.length > 0"
        class="flex flex-col gap-3 border-t border-slate-100 px-5 py-4 sm:flex-row sm:items-center sm:justify-between"
      >
        <p class="text-xs text-slate-500">
          Menampilkan
          <span class="font-semibold text-slate-700">
            {{ items.length }}
          </span>
          dari
          <span class="font-semibold text-slate-700">
            {{ pagination.total }}
          </span>
          data
        </p>

        <div class="flex items-center gap-2">
          <button
            type="button"
            :disabled="page <= 1"
            @click="previousPage"
            class="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <ChevronLeft :size="17" />
          </button>

          <div
            class="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-600"
          >
            Halaman {{ pagination.current_page }}
            dari {{ pagination.last_page }}
          </div>

          <button
            type="button"
            :disabled="page >= pagination.last_page"
            @click="nextPage"
            class="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <ChevronRight :size="17" />
          </button>
        </div>
      </div>
    </div>

    <!-- FORM MODAL -->
    <div
      v-if="showForm"
      class="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4 py-6"
      @click.self="closeForm"
    >
      <div class="max-h-[90vh] w-full max-w-2xl overflow-hidden rounded-xl bg-white shadow-2xl">
        <!-- HEADER -->
        <div class="flex items-center justify-between border-b border-slate-100 px-6 py-5">
          <div>
            <h2 class="text-lg font-semibold text-slate-800">
              {{ editingItem ? "Edit Data Payroll" : "Tambah Data Payroll" }}
            </h2>

            <p class="mt-1 text-xs text-slate-500">
              {{ selectedPeriod?.name ?? "Periode payroll" }}
            </p>
          </div>

          <button
            type="button"
            :disabled="saving"
            @click="closeForm"
            class="rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600 disabled:opacity-50"
          >
            <X :size="19" />
          </button>
        </div>

        <!-- BODY -->
        <div class="max-h-[65vh] overflow-y-auto px-6 py-5">
          <div class="grid grid-cols-1 gap-5 md:grid-cols-2">
            <!-- EMPLOYEE -->
            <div class="md:col-span-2">
              <label class="mb-2 block text-sm font-medium text-slate-700">
                Karyawan <span class="text-red-500">*</span>
              </label>

              <select
                v-model="form.employee_id"
                :disabled="!!editingItem || saving"
                @change="onEmployeeChange"
                class="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none transition focus:border-slate-500 focus:ring-2 focus:ring-slate-100 disabled:cursor-not-allowed disabled:bg-slate-100"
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
                  -
                  {{ employee.name }}
                </option>
              </select>
            </div>

            <!-- BASIC -->
            <div>
              <label class="mb-2 block text-sm font-medium text-slate-700">
                Gaji Pokok
              </label>

              <input
                v-model="form.basic_salary"
                type="number"
                min="0"
                :disabled="saving"
                class="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm text-slate-700 outline-none transition focus:border-slate-500 focus:ring-2 focus:ring-slate-100"
              />
            </div>

            <!-- ALLOWANCE -->
            <div>
              <label class="mb-2 block text-sm font-medium text-slate-700">
                Total Tunjangan
              </label>

              <input
                v-model="form.total_allowance"
                type="number"
                min="0"
                :disabled="saving"
                class="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm text-slate-700 outline-none transition focus:border-slate-500 focus:ring-2 focus:ring-slate-100"
              />
            </div>

            <!-- DEDUCTION -->
            <div>
              <label class="mb-2 block text-sm font-medium text-slate-700">
                Total Potongan
              </label>

              <input
                v-model="form.total_deduction"
                type="number"
                min="0"
                :disabled="saving"
                class="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm text-slate-700 outline-none transition focus:border-slate-500 focus:ring-2 focus:ring-slate-100"
              />

              <p class="mt-1.5 text-[11px] text-slate-400">
                Nanti nilai ini akan otomatis berasal dari Finance.
              </p>
            </div>

            <!-- NOTES -->
            <div>
              <label class="mb-2 block text-sm font-medium text-slate-700">
                Catatan
              </label>

              <textarea
                v-model="form.notes"
                rows="3"
                :disabled="saving"
                placeholder="Catatan payroll..."
                class="w-full resize-none rounded-lg border border-slate-300 px-3 py-2.5 text-sm text-slate-700 outline-none transition focus:border-slate-500 focus:ring-2 focus:ring-slate-100"
              />
            </div>
          </div>

          <!-- CALCULATION -->
          <div class="mt-5 rounded-xl border border-slate-200 bg-slate-50 p-4">
            <div class="mb-3 flex items-center gap-2">
              <Calculator :size="16" class="text-slate-500" />

              <h3 class="text-sm font-semibold text-slate-700">
                Ringkasan Perhitungan
              </h3>
            </div>

            <div class="space-y-2 text-sm">
              <div class="flex justify-between gap-4">
                <span class="text-slate-500">
                  Gaji Pokok
                </span>

                <span class="font-medium text-slate-700">
                  {{ formatCurrency(form.basic_salary) }}
                </span>
              </div>

              <div class="flex justify-between gap-4">
                <span class="text-slate-500">
                  Tunjangan
                </span>

                <span class="font-medium text-emerald-600">
                  {{ formatCurrency(form.total_allowance) }}
                </span>
              </div>

              <div class="flex justify-between gap-4 border-t border-slate-200 pt-2">
                <span class="font-medium text-slate-600">
                  Gross Salary
                </span>

                <span class="font-bold text-slate-800">
                  {{ formatCurrency(calculateGross()) }}
                </span>
              </div>

              <div class="flex justify-between gap-4">
                <span class="text-slate-500">
                  Potongan
                </span>

                <span class="font-medium text-red-600">
                  {{ formatCurrency(form.total_deduction) }}
                </span>
              </div>

              <div class="flex justify-between gap-4 border-t border-slate-200 pt-2">
                <span class="font-semibold text-slate-700">
                  Take Home Pay
                </span>

                <span class="text-lg font-bold text-slate-900">
                  {{ formatCurrency(calculateNet()) }}
                </span>
              </div>
            </div>
          </div>
        </div>

        <!-- FOOTER -->
        <div class="flex items-center justify-end gap-2 border-t border-slate-100 px-6 py-4">
          <BaseButton
            variant="outline"
            :disabled="saving"
            @click="closeForm"
          >
            Batal
          </BaseButton>

          <BaseButton
            :loading="saving"
            :disabled="saving"
            @click="savePayroll"
          >
            <CheckCircle2 v-if="!saving" :size="16" />
            {{ editingItem ? "Simpan Perubahan" : "Simpan Payroll" }}
          </BaseButton>
        </div>
      </div>
    </div>

    <!-- DETAIL MODAL -->
    <div
      v-if="showDetail && selectedItem"
      class="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4 py-6"
      @click.self="closeDetail"
    >
      <div class="max-h-[90vh] w-full max-w-2xl overflow-hidden rounded-xl bg-white shadow-2xl">
        <div class="flex items-center justify-between border-b border-slate-100 px-6 py-5">
          <div>
            <h2 class="text-lg font-semibold text-slate-800">
              Detail Payroll
            </h2>

            <p class="mt-1 text-xs text-slate-500">
              {{ selectedItem.employee?.name }}
            </p>
          </div>

          <button
            type="button"
            @click="closeDetail"
            class="rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
          >
            <X :size="19" />
          </button>
        </div>

        <div class="max-h-[70vh] overflow-y-auto px-6 py-5">
          <!-- EMPLOYEE -->
          <div class="rounded-xl border border-slate-200 bg-slate-50 p-4">
            <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <p class="text-[11px] font-medium uppercase tracking-wide text-slate-400">
                  Karyawan
                </p>

                <p class="mt-1 text-sm font-semibold text-slate-800">
                  {{ selectedItem.employee?.name ?? "-" }}
                </p>
              </div>

              <div>
                <p class="text-[11px] font-medium uppercase tracking-wide text-slate-400">
                  Kode Karyawan
                </p>

                <p class="mt-1 text-sm font-semibold text-slate-800">
                  {{ selectedItem.employee?.employee_code ?? "-" }}
                </p>
              </div>

              <div>
                <p class="text-[11px] font-medium uppercase tracking-wide text-slate-400">
                  Posisi
                </p>

                <p class="mt-1 text-sm text-slate-700">
                  {{ selectedItem.employee?.position?.name ?? "-" }}
                </p>
              </div>

              <div>
                <p class="text-[11px] font-medium uppercase tracking-wide text-slate-400">
                  Cabang
                </p>

                <p class="mt-1 text-sm text-slate-700">
                  {{ selectedItem.employee?.branch?.name ?? "-" }}
                </p>
              </div>
            </div>
          </div>

          <!-- PAYROLL -->
          <div class="mt-5 rounded-xl border border-slate-200">
            <div class="border-b border-slate-100 px-4 py-3">
              <h3 class="text-sm font-semibold text-slate-700">
                Rincian Penghasilan
              </h3>
            </div>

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

                <span class="text-sm font-semibold text-emerald-600">
                  {{ formatCurrency(selectedItem.total_allowance) }}
                </span>
              </div>

              <div class="flex items-center justify-between bg-slate-50 px-4 py-3">
                <span class="text-sm font-semibold text-slate-700">
                  Gross Salary
                </span>

                <span class="text-sm font-bold text-slate-800">
                  {{ formatCurrency(selectedItem.gross_salary) }}
                </span>
              </div>

              <div class="flex items-center justify-between px-4 py-3">
                <span class="text-sm text-slate-500">
                  Total Potongan
                </span>

                <span class="text-sm font-semibold text-red-600">
                  {{ formatCurrency(selectedItem.total_deduction) }}
                </span>
              </div>

              <div class="flex items-center justify-between bg-slate-800 px-4 py-4">
                <span class="text-sm font-semibold text-white">
                  Take Home Pay
                </span>

                <span class="text-lg font-bold text-white">
                  {{ formatCurrency(selectedItem.net_salary) }}
                </span>
              </div>
            </div>
          </div>

          <!-- NOTES -->
          <div
            v-if="selectedItem.notes"
            class="mt-5 rounded-xl border border-slate-200 bg-white p-4"
          >
            <p class="text-xs font-semibold text-slate-500">
              Catatan
            </p>

            <p class="mt-2 whitespace-pre-line text-sm leading-6 text-slate-600">
              {{ selectedItem.notes }}
            </p>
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

    <!-- DELETE MODAL -->
    <BaseDeleteModal
      :show="showDeleteModal"
      title="Hapus Data Payroll"
      description="Apakah Anda yakin ingin menghapus data payroll karyawan berikut?"
      :item-name="deletingItem?.employee?.name ?? ''"
      :item-code="deletingItem?.employee?.employee_code ?? ''"
      :loading="deleting"
      @close="closeDeleteModal"
      @confirm="deletePayroll"
    />
  </div>
</template>