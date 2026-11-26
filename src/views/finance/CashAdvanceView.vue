<script setup lang="ts">
import {
  Check,
  ChevronLeft,
  ChevronRight,
  CircleDollarSign,
  Eye,
  FileText,
  Plus,
  RefreshCw,
  Search,
  Wallet,
  X,
  AlertCircle,
  Banknote,
  UserRound,
  CalendarDays,
  ReceiptText,
} from "lucide-vue-next";
import { computed, onMounted, reactive, ref, watch } from "vue";

import api from "@/services/api";

import BaseButton from "@/components/common/BaseButton.vue";
import BaseActionButton from "@/components/common/BaseActionButton.vue";
import BaseSelect from "@/components/common/BaseSelect.vue";

interface Employee {
  id: number;
  employee_number?: string;
  name: string;
}

interface CashAdvance {
  id: number;
  request_number: string;
  area_id?: number | null;
  employee_id?: number | null;

  request_date: string;
  amount: number | string;
  purpose: string;
  notes?: string | null;

  status:
    | "draft"
    | "submitted"
    | "approved"
    | "rejected"
    | "disbursed";

  approval_note?: string | null;
  rejection_reason?: string | null;

  requested_by?: number | null;
  approved_by?: number | null;
  disbursed_by?: number | null;

  approved_at?: string | null;
  disbursed_at?: string | null;

  created_at?: string | null;
  updated_at?: string | null;

  requester?: {
    id: number;
    name: string;
  };

  approver?: {
    id: number;
    name: string;
  };

  disburser?: {
    id: number;
    name: string;
  };

  employee?: Employee;
}

interface FinanceAccount {
  id: number;
  code?: string;
  name: string;
  type?: string;
  is_active?: boolean;
}

interface FinanceCategory {
  id: number;
  code?: string;
  name: string;
  type?: string;
  is_active?: boolean;
}

interface Pagination {
  current_page: number;
  last_page: number;
  per_page: number;
  total: number;
}

const loading = ref(false);
const saving = ref(false);
const approvingId = ref<number | null>(null);
const rejectingId = ref<number | null>(null);
const disbursingId = ref<number | null>(null);

const errorMessage = ref("");
const successMessage = ref("");

const cashAdvances = ref<CashAdvance[]>([]);
const employees = ref<Employee[]>([]);
const financeAccounts = ref<FinanceAccount[]>([]);
const financeCategories = ref<FinanceCategory[]>([]);

const search = ref("");
const filterStatus = ref("");

const currentPage = ref(1);
const perPage = ref(15);

const pagination = ref<Pagination>({
  current_page: 1,
  last_page: 1,
  per_page: 15,
  total: 0,
});

const showModal = ref(false);
const showDetailModal = ref(false);
const showRejectModal = ref(false);
const showDisburseModal = ref(false);

const selectedCashAdvance = ref<CashAdvance | null>(null);

const form = reactive({
  area_id: "",
  employee_id: "",
  request_date: "",
  amount: "",
  purpose: "",
  notes: "",
});

const rejectForm = reactive({
  rejection_reason: "",
});

const disburseForm = reactive({
  finance_account_id: "",
  finance_category_id: "",
  transaction_date: "",
  notes: "",
});

const statusOptions = [
  { value: "", label: "Semua Status" },
  { value: "draft", label: "Draft" },
  { value: "submitted", label: "Menunggu Approval" },
  { value: "approved", label: "Disetujui" },
  { value: "rejected", label: "Ditolak" },
  { value: "disbursed", label: "Sudah Dicairkan" },
];

const employeeOptions = computed(() => [
  {
    value: "",
    label: "Pilih Karyawan",
  },

  ...employees.value.map((employee) => ({
    value: String(employee.id),
    label: employee.employee_number
      ? `${employee.employee_number} - ${employee.name}`
      : employee.name,
  })),
]);

const accountOptions = computed(() => [
  {
    value: "",
    label: "Pilih Kas / Rekening",
  },

  ...financeAccounts.value.map((account) => ({
    value: String(account.id),
    label: account.code
      ? `${account.code} - ${account.name}`
      : account.name,
  })),
]);

const categoryOptions = computed(() => {
  return financeCategories.value.map((category: any) => ({
    value: String(category.id),
    label: `${category.code} - ${category.name}`,
  }));
});



const stats = computed(() => {
  const totalAmount = cashAdvances.value.reduce(
    (sum, item) => sum + Number(item.amount || 0),
    0
  );

  const submitted = cashAdvances.value.filter(
    (item) => item.status === "submitted"
  );

  const approved = cashAdvances.value.filter(
    (item) => item.status === "approved"
  );

  const rejected = cashAdvances.value.filter(
    (item) => item.status === "rejected"
  );

  const disbursed = cashAdvances.value.filter(
    (item) => item.status === "disbursed"
  );

  return {
    totalAmount,

    submittedCount: submitted.length,
    submittedAmount: submitted.reduce(
      (sum, item) => sum + Number(item.amount || 0),
      0
    ),

    approvedCount: approved.length,
    approvedAmount: approved.reduce(
      (sum, item) => sum + Number(item.amount || 0),
      0
    ),

    rejectedCount: rejected.length,
    rejectedAmount: rejected.reduce(
      (sum, item) => sum + Number(item.amount || 0),
      0
    ),

    disbursedCount: disbursed.length,
    disbursedAmount: disbursed.reduce(
      (sum, item) => sum + Number(item.amount || 0),
      0
    ),
  };
});

function clearMessages() {
  errorMessage.value = "";
  successMessage.value = "";
}

function showSuccess(message: string) {
  errorMessage.value = "";
  successMessage.value = message;

  window.setTimeout(() => {
    successMessage.value = "";
  }, 4000);
}

function showError(message: string) {
  successMessage.value = "";
  errorMessage.value = message;
}

function formatRupiah(value: number | string | null | undefined) {
  const amount = Number(value || 0);

  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(amount);
}

function formatDate(value: string | null | undefined) {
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

function formatDateLong(value: string | null | undefined) {
  if (!value) return "-";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return new Intl.DateTimeFormat("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(date);
}

function formatDateTime(value: string | null | undefined) {
  if (!value) return "-";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

function getStatusLabel(status: string) {
  switch (status) {
    case "draft":
      return "Draft";

    case "submitted":
      return "Menunggu Approval";

    case "approved":
      return "Disetujui";

    case "rejected":
      return "Ditolak";

    case "disbursed":
      return "Sudah Dicairkan";

    default:
      return status;
  }
}

function getStatusClass(status: string) {
  switch (status) {
    case "draft":
      return "border-slate-200 bg-slate-50 text-slate-600";

    case "submitted":
      return "border-amber-200 bg-amber-50 text-amber-700";

    case "approved":
      return "border-emerald-200 bg-emerald-50 text-emerald-700";

    case "rejected":
      return "border-red-200 bg-red-50 text-red-700";

    case "disbursed":
      return "border-blue-200 bg-blue-50 text-blue-700";

    default:
      return "border-slate-200 bg-slate-50 text-slate-600";
  }
}

function getEmployeeName(item: CashAdvance) {
  if (item.employee?.name) {
    return item.employee.name;
  }

  if (item.employee_id) {
    const employee = employees.value.find(
      (employee) => employee.id === Number(item.employee_id)
    );

    if (employee) {
      return employee.name;
    }
  }

  return "-";
}

function getEmployeeNumber(item: CashAdvance) {
  if (item.employee?.employee_number) {
    return item.employee.employee_number;
  }

  if (item.employee_id) {
    const employee = employees.value.find(
      (employee) => employee.id === Number(item.employee_id)
    );

    if (employee) {
      return employee.employee_number ?? "-";
    }
  }

  return "-";
}

function getPayloadData(payload: any) {
  if (Array.isArray(payload)) {
    return payload;
  }

  // Response langsung: { data: [...] }
  if (Array.isArray(payload?.data)) {
    return payload.data;
  }

  // Response Laravel pagination: { data: { data: [...] } }
  if (Array.isArray(payload?.data?.data)) {
    return payload.data.data;
  }

  return [];
}

function getPagination(payload: any, fallbackLength = 0) {
  // Response Laravel pagination biasanya berada di payload.data
  const pagination = payload?.data ?? payload;

  return {
    current_page: Number(pagination?.current_page ?? 1),
    last_page: Number(pagination?.last_page ?? 1),
    per_page: Number(pagination?.per_page ?? perPage.value),
    total: Number(pagination?.total ?? fallbackLength),
  };
}

async function loadEmployees() {
  try {
    const response = await api.get("/employees", {
      params: {
        per_page: 1000,
        employment_status: "active",
      },
    });

    const payload = response.data;

    employees.value = getPayloadData(payload);
  } catch (error: any) {
    showError(
      error?.response?.data?.message ||
        "Gagal memuat data karyawan."
    );
  }
}

async function loadFinanceAccounts() {
  try {
    const response = await api.get("/finance/accounts", {
      params: {
        per_page: 1000,
      },
    });

    const payload = response.data;

    const data = getPayloadData(payload);

    financeAccounts.value = data.filter(
      (item: FinanceAccount) =>
        item.is_active !== false
    );
  } catch (error: any) {
    showError(
      error?.response?.data?.message ||
        "Gagal memuat akun keuangan."
    );
  }
}

async function loadFinanceCategories() {
  try {
    const response = await api.get(
      "/finance/categories/expense-options"
    );

    console.log("KATEGORI PENGELUARAN:", response.data);

    const categories = Array.isArray(response.data?.data)
      ? response.data.data
      : [];

    financeCategories.value = categories;

  } catch (error: any) {
    console.error(
      "Gagal memuat kategori pengeluaran:",
      error?.response?.data || error
    );

    financeCategories.value = [];

    showError(
      error?.response?.data?.message ||
        "Gagal memuat kategori pengeluaran."
    );
  }
}

async function loadCashAdvances() {
  loading.value = true;
  clearMessages();

  try {
    const response = await api.get("/finance/cash-advances", {
      params: {
        search: search.value || undefined,
        status: filterStatus.value || undefined,
        page: currentPage.value,
        per_page: perPage.value,
      },
    });

    const payload = response.data;

    cashAdvances.value = getPayloadData(payload);

    pagination.value = getPagination(
      payload,
      cashAdvances.value.length
    );
  } catch (error: any) {
    cashAdvances.value = [];

    showError(
      error?.response?.data?.message ||
        "Gagal memuat data kasbon."
    );
  } finally {
    loading.value = false;
  }
}

function resetForm() {
  form.area_id = "";
  form.employee_id = "";

  const today = new Date();

  form.request_date = today
    .toISOString()
    .split("T")[0];

  form.amount = "";
  form.purpose = "";
  form.notes = "";
}

function openCreateModal() {
  resetForm();
  clearMessages();
  showModal.value = true;
}

function closeModal() {
  if (saving.value) return;

  showModal.value = false;
  resetForm();
}

function openDetail(item: CashAdvance) {
  selectedCashAdvance.value = item;
  showDetailModal.value = true;
}

function closeDetail() {
  showDetailModal.value = false;
  selectedCashAdvance.value = null;
}

function openRejectModal(item: CashAdvance) {
  if (item.status !== "submitted") {
    showError(
      "Kasbon ini tidak sedang menunggu persetujuan."
    );
    return;
  }

  selectedCashAdvance.value = item;
  rejectForm.rejection_reason = "";
  showRejectModal.value = true;
}

function closeRejectModal() {
  if (rejectingId.value !== null) return;

  showRejectModal.value = false;
  selectedCashAdvance.value = null;
  rejectForm.rejection_reason = "";
}

async function openDisburseModal(item: CashAdvance) {
  if (item.status !== "approved") {
    showError(
      "Kasbon harus disetujui terlebih dahulu sebelum dicairkan."
    );
    return;
  }

  selectedCashAdvance.value = item;

  disburseForm.finance_account_id = "";
  disburseForm.finance_category_id = "";
  disburseForm.transaction_date = new Date()
    .toISOString()
    .split("T")[0];
  disburseForm.notes = "";

  showDisburseModal.value = true;

  // Load data setelah modal dibuka
  await loadFinanceAccounts();
  await loadFinanceCategories();
}

function closeDisburseModal() {
  if (disbursingId.value !== null) return;

  showDisburseModal.value = false;
  selectedCashAdvance.value = null;

  disburseForm.finance_account_id = "";
  disburseForm.finance_category_id = "";
  disburseForm.transaction_date = "";
  disburseForm.notes = "";
}

async function saveCashAdvance() {
  clearMessages();

  if (!form.employee_id) {
    showError("Karyawan wajib dipilih.");
    return;
  }

  if (!form.request_date) {
    showError("Tanggal pengajuan wajib diisi.");
    return;
  }

  if (!form.amount || Number(form.amount) <= 0) {
    showError("Nominal kasbon harus lebih dari 0.");
    return;
  }

  if (!form.purpose.trim()) {
    showError("Keperluan kasbon wajib diisi.");
    return;
  }

  saving.value = true;

  try {
    await api.post("/finance/cash-advances", {
      area_id: form.area_id
        ? Number(form.area_id)
        : null,

      employee_id: Number(form.employee_id),

      request_date: form.request_date,

      amount: Number(form.amount),

      purpose: form.purpose.trim(),

      notes: form.notes.trim() || null,

      submit: true,
    });

    showSuccess(
      "Pengajuan kasbon berhasil dibuat."
    );

    closeModal();

    currentPage.value = 1;

    await loadCashAdvances();
  } catch (error: any) {
    const errors = error?.response?.data?.errors;

    if (errors) {
      const firstError = Object.values(errors)[0];

      if (Array.isArray(firstError)) {
        showError(String(firstError[0]));
      } else {
        showError(String(firstError));
      }
    } else {
      showError(
        error?.response?.data?.message ||
          "Gagal membuat pengajuan kasbon."
      );
    }
  } finally {
    saving.value = false;
  }
}

async function approveCashAdvance(
  item: CashAdvance
) {
  if (item.status !== "submitted") {
    showError(
      "Kasbon ini tidak sedang menunggu persetujuan."
    );
    return;
  }

  const confirmed = window.confirm(
    `Setujui pengajuan kasbon ${item.request_number} sebesar ${formatRupiah(
      item.amount
    )} untuk ${getEmployeeName(item)}?`
  );

  if (!confirmed) return;

  approvingId.value = item.id;
  clearMessages();

  try {
    await api.post(
      `/finance/cash-advances/${item.id}/approve`,
      {
        approval_note: null,
      }
    );

    showSuccess(
      "Pengajuan kasbon berhasil disetujui."
    );

    await loadCashAdvances();
  } catch (error: any) {
    showError(
      error?.response?.data?.message ||
        "Gagal menyetujui pengajuan kasbon."
    );
  } finally {
    approvingId.value = null;
  }
}

async function rejectCashAdvance() {
  if (!selectedCashAdvance.value) return;

  if (!rejectForm.rejection_reason.trim()) {
    showError(
      "Alasan penolakan wajib diisi."
    );
    return;
  }

  rejectingId.value =
    selectedCashAdvance.value.id;

  clearMessages();

  try {
    await api.post(
      `/finance/cash-advances/${selectedCashAdvance.value.id}/reject`,
      {
        rejection_reason:
          rejectForm.rejection_reason.trim(),
      }
    );

    showRejectModal.value = false;

    selectedCashAdvance.value = null;

    rejectForm.rejection_reason = "";

    showSuccess(
      "Pengajuan kasbon berhasil ditolak."
    );

    await loadCashAdvances();
  } catch (error: any) {
    showError(
      error?.response?.data?.message ||
        "Gagal menolak pengajuan kasbon."
    );
  } finally {
    rejectingId.value = null;
  }
}

async function disburseCashAdvance() {
  if (!selectedCashAdvance.value) return;

  if (
    !disburseForm.finance_account_id
  ) {
    showError(
      "Kas / rekening pencairan wajib dipilih."
    );
    return;
  }

  if (
    !disburseForm.finance_category_id
  ) {
    showError(
      "Kategori pengeluaran wajib dipilih."
    );
    return;
  }

  if (!disburseForm.transaction_date) {
    showError(
      "Tanggal transaksi wajib diisi."
    );
    return;
  }

  const confirmed = window.confirm(
    `Cairkan kasbon ${selectedCashAdvance.value.request_number} sebesar ${formatRupiah(
      selectedCashAdvance.value.amount
    )}?`
  );

  if (!confirmed) return;

  disbursingId.value =
    selectedCashAdvance.value.id;

  clearMessages();

  try {
    await api.post(
      `/finance/cash-advances/${selectedCashAdvance.value.id}/disburse`,
      {
        finance_account_id:
          Number(
            disburseForm.finance_account_id
          ),

        finance_category_id:
          Number(
            disburseForm.finance_category_id
          ),

        transaction_date:
          disburseForm.transaction_date,

        notes:
          disburseForm.notes.trim() ||
          null,
      }
    );

    showDisburseModal.value = false;

    selectedCashAdvance.value = null;

    showSuccess(
      "Kasbon berhasil dicairkan dan transaksi keuangan berhasil dibuat."
    );

    await loadCashAdvances();
  } catch (error: any) {
    showError(
      error?.response?.data?.message ||
        "Gagal mencairkan kasbon."
    );
  } finally {
    disbursingId.value = null;
  }
}

function resetFilters() {
  search.value = "";
  filterStatus.value = "";
  currentPage.value = 1;

  loadCashAdvances();
}

function goToPage(page: number) {
  if (
    page < 1 ||
    page > pagination.value.last_page ||
    page === currentPage.value
  ) {
    return;
  }

  currentPage.value = page;

  loadCashAdvances();
}

function previousPage() {
  goToPage(currentPage.value - 1);
}

function nextPage() {
  goToPage(currentPage.value + 1);
}

function getPageNumbers() {
  const current =
    pagination.value.current_page;

  const last =
    pagination.value.last_page;

  if (last <= 5) {
    return Array.from(
      { length: last },
      (_, index) => index + 1
    );
  }

  const pages: number[] = [];

  pages.push(1);

  if (current > 3) {
    pages.push(-1);
  }

  const start = Math.max(
    2,
    current - 1
  );

  const end = Math.min(
    last - 1,
    current + 1
  );

  for (
    let page = start;
    page <= end;
    page++
  ) {
    pages.push(page);
  }

  if (current < last - 2) {
    pages.push(-1);
  }

  pages.push(last);

  return pages;
}

watch(
  [search, filterStatus],
  () => {
    currentPage.value = 1;

    window.clearTimeout(
      (watch as any)._cashAdvanceSearchTimer
    );

    (
      watch as any
    )._cashAdvanceSearchTimer =
      window.setTimeout(() => {
        loadCashAdvances();
      }, 350);
  },
  {
    deep: true,
  }
);

onMounted(async () => {
  resetForm();

  await Promise.all([
    loadEmployees(),
    loadFinanceAccounts(),
    loadFinanceCategories(),
  ]);

  await loadCashAdvances();
});
</script>

<template>
  <div class="space-y-6">
    <!-- HEADER -->
    <div
      class="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between"
    >
      <div>
        <div class="flex items-center gap-3">
          <div
            class="flex h-11 w-11 items-center justify-center rounded-xl bg-slate-900 text-white shadow-sm"
          >
            <Wallet :size="21" />
          </div>

          <div>
            <h1 class="text-2xl font-bold tracking-tight text-slate-900">
              Kasbon
            </h1>

            <p class="mt-1 text-sm text-slate-500">
              Kelola pengajuan, persetujuan, dan pencairan kasbon karyawan.
            </p>
          </div>
        </div>
      </div>

      <BaseButton variant="primary" @click="openCreateModal">
        <Plus :size="16" />
        Ajukan Kasbon
      </BaseButton>
    </div>

    <!-- ALERT SUCCESS -->
    <div
      v-if="successMessage"
      class="flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700"
    >
      <Check :size="18" class="mt-0.5 shrink-0" />
      <p>{{ successMessage }}</p>
    </div>

    <!-- ALERT ERROR -->
    <div
      v-if="errorMessage"
      class="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
    >
      <AlertCircle :size="18" class="mt-0.5 shrink-0" />
      <p>{{ errorMessage }}</p>
    </div>

    <!-- STATISTICS -->
    <div class="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <div
        class="rounded-xl border border-amber-200 bg-amber-50/40 p-5 shadow-sm"
      >
        <div class="flex items-start justify-between">
          <div>
            <p
              class="text-xs font-medium uppercase tracking-wide text-amber-600"
            >
              Menunggu Approval
            </p>

            <p class="mt-2 text-xl font-bold text-amber-700">
              {{ formatRupiah(stats.submittedAmount) }}
            </p>
          </div>

          <div
            class="flex h-10 w-10 items-center justify-center rounded-lg bg-amber-100 text-amber-600"
          >
            <RefreshCw :size="19" />
          </div>
        </div>

        <p class="mt-2 text-xs text-amber-600">
          {{ stats.submittedCount }} pengajuan
        </p>
      </div>

      <div
        class="rounded-xl border border-emerald-200 bg-emerald-50/40 p-5 shadow-sm"
      >
        <div class="flex items-start justify-between">
          <div>
            <p
              class="text-xs font-medium uppercase tracking-wide text-emerald-600"
            >
              Disetujui
            </p>

            <p class="mt-2 text-xl font-bold text-emerald-700">
              {{ formatRupiah(stats.approvedAmount) }}
            </p>
          </div>

          <div
            class="flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-100 text-emerald-600"
          >
            <Check :size="19" />
          </div>
        </div>

        <p class="mt-2 text-xs text-emerald-600">
          {{ stats.approvedCount }} pengajuan
        </p>
      </div>

      <div
        class="rounded-xl border border-red-200 bg-red-50/40 p-5 shadow-sm"
      >
        <div class="flex items-start justify-between">
          <div>
            <p
              class="text-xs font-medium uppercase tracking-wide text-red-600"
            >
              Ditolak
            </p>

            <p class="mt-2 text-xl font-bold text-red-700">
              {{ formatRupiah(stats.rejectedAmount) }}
            </p>
          </div>

          <div
            class="flex h-10 w-10 items-center justify-center rounded-lg bg-red-100 text-red-600"
          >
            <X :size="19" />
          </div>
        </div>

        <p class="mt-2 text-xs text-red-600">
          {{ stats.rejectedCount }} pengajuan
        </p>
      </div>

      <div
        class="rounded-xl border border-blue-200 bg-blue-50/40 p-5 shadow-sm"
      >
        <div class="flex items-start justify-between">
          <div>
            <p
              class="text-xs font-medium uppercase tracking-wide text-blue-600"
            >
              Sudah Dicairkan
            </p>

            <p class="mt-2 text-xl font-bold text-blue-700">
              {{ formatRupiah(stats.disbursedAmount) }}
            </p>
          </div>

          <div
            class="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-100 text-blue-600"
          >
            <Banknote :size="19" />
          </div>
        </div>

        <p class="mt-2 text-xs text-blue-600">
          {{ stats.disbursedCount }} kasbon
        </p>
      </div>
    </div>

    <!-- FILTER -->
    <div
      class="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"
    >
      <div class="flex flex-col gap-3 xl:flex-row xl:items-end">
        <div class="w-full xl:flex-1">
          <label
            class="mb-1.5 block text-xs font-medium text-slate-600"
          >
            Cari
          </label>

          <div class="relative">
            <Search
              :size="17"
              class="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            />

            <input
              v-model="search"
              type="text"
              placeholder="Cari nomor kasbon, keperluan, atau nama..."
              class="h-10 w-full rounded-lg border border-slate-200 bg-white pl-10 pr-3 text-sm text-slate-700 outline-none transition focus:border-slate-400 focus:ring-2 focus:ring-slate-100"
            />
          </div>
        </div>

        <div class="w-full xl:w-60">
          <label
            class="mb-1.5 block text-xs font-medium text-slate-600"
          >
            Status
          </label>

          <BaseSelect
            v-model="filterStatus"
            :options="statusOptions"
          />
        </div>

        <BaseButton variant="outline" @click="resetFilters">
          <RefreshCw :size="15" />
          Reset
        </BaseButton>
      </div>
    </div>

    <!-- TABLE -->
    <div
      class="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm"
    >
      <div
        class="flex items-center justify-between border-b border-slate-100 px-5 py-4"
      >
        <div>
          <h2 class="text-sm font-semibold text-slate-800">
            Data Pengajuan Kasbon
          </h2>

          <p class="mt-1 text-xs text-slate-500">
            Daftar pengajuan kasbon karyawan.
          </p>
        </div>

        <button
          type="button"
          class="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
          :disabled="loading"
          @click="loadCashAdvances"
        >
          <RefreshCw
            :size="14"
            :class="{ 'animate-spin': loading }"
          />

          Refresh
        </button>
      </div>

      <div
        v-if="loading"
        class="flex min-h-[280px] items-center justify-center"
      >
        <div class="text-center">
          <div
            class="mx-auto h-8 w-8 animate-spin rounded-full border-2 border-slate-200 border-t-slate-700"
          />

          <p class="mt-3 text-sm text-slate-500">
            Memuat data kasbon...
          </p>
        </div>
      </div>

      <div
        v-else-if="cashAdvances.length === 0"
        class="flex min-h-[300px] flex-col items-center justify-center px-6 text-center"
      >
        <div
          class="flex h-14 w-14 items-center justify-center rounded-full bg-slate-100 text-slate-400"
        >
          <ReceiptText :size="25" />
        </div>

        <h3 class="mt-4 text-sm font-semibold text-slate-800">
          Belum ada pengajuan kasbon
        </h3>

        <p class="mt-1 max-w-md text-xs leading-5 text-slate-500">
          Belum ada data kasbon yang sesuai dengan filter yang dipilih.
        </p>
      </div>

      <div v-else class="overflow-x-auto">
        <table class="w-full min-w-[1200px]">
          <thead>
            <tr class="border-b border-slate-200 bg-slate-50">
              <th
                class="px-5 py-3 text-left text-[11px] font-semibold uppercase tracking-wide text-slate-500"
              >
                Nomor
              </th>

              <th
                class="px-4 py-3 text-left text-[11px] font-semibold uppercase tracking-wide text-slate-500"
              >
                Karyawan
              </th>

              <th
                class="px-4 py-3 text-left text-[11px] font-semibold uppercase tracking-wide text-slate-500"
              >
                Tanggal
              </th>

              <th
                class="px-4 py-3 text-left text-[11px] font-semibold uppercase tracking-wide text-slate-500"
              >
                Keperluan
              </th>

              <th
                class="px-4 py-3 text-right text-[11px] font-semibold uppercase tracking-wide text-slate-500"
              >
                Nominal
              </th>

              <th
                class="px-4 py-3 text-left text-[11px] font-semibold uppercase tracking-wide text-slate-500"
              >
                Status
              </th>

              <th
                class="px-5 py-3 text-right text-[11px] font-semibold uppercase tracking-wide text-slate-500"
              >
                Aksi
              </th>
            </tr>
          </thead>

          <tbody class="divide-y divide-slate-100">
            <tr
              v-for="item in cashAdvances"
              :key="item.id"
              class="transition hover:bg-slate-50/70"
            >
              <td class="px-5 py-4">
                <div>
                  <p class="text-sm font-semibold text-slate-800">
                    {{ item.request_number }}
                  </p>

                  <p class="mt-1 text-xs text-slate-400">
                    {{ formatDateTime(item.created_at) }}
                  </p>
                </div>
              </td>

              <td class="px-4 py-4">
                <div class="flex items-center gap-3">
                  <div
                    class="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-500"
                  >
                    <UserRound :size="16" />
                  </div>

                  <div>
                    <p class="text-sm font-semibold text-slate-800">
                      {{ getEmployeeName(item) }}
                    </p>

                    <p class="mt-1 text-xs text-slate-500">
                      {{ getEmployeeNumber(item) }}
                    </p>
                  </div>
                </div>
              </td>

              <td class="px-4 py-4">
                <div class="flex items-center gap-2">
                  <CalendarDays
                    :size="15"
                    class="text-slate-400"
                  />

                  <span class="text-sm text-slate-700">
                    {{ formatDate(item.request_date) }}
                  </span>
                </div>
              </td>

              <td class="max-w-[280px] px-4 py-4">
                <p
                  class="truncate text-sm font-medium text-slate-800"
                  :title="item.purpose"
                >
                  {{ item.purpose }}
                </p>

                <p
                  v-if="item.notes"
                  class="mt-1 truncate text-xs text-slate-400"
                  :title="item.notes"
                >
                  {{ item.notes }}
                </p>
              </td>

              <td class="px-4 py-4 text-right">
                <p class="text-sm font-bold text-slate-900">
                  {{ formatRupiah(item.amount) }}
                </p>
              </td>

              <td class="px-4 py-4">
                <span
                  class="inline-flex rounded-full border px-2.5 py-1 text-[11px] font-semibold"
                  :class="getStatusClass(item.status)"
                >
                  {{ getStatusLabel(item.status) }}
                </span>
              </td>

              <td class="px-5 py-4">
                <div class="flex items-center justify-end gap-1.5">
                  <BaseActionButton
                    title="Lihat detail"
                    @click="openDetail(item)"
                  >
                    <Eye :size="16" />
                  </BaseActionButton>

                  <BaseActionButton
                    v-if="item.status === 'submitted'"
                    variant="success"
                    title="Setujui"
                    :disabled="approvingId === item.id"
                    @click="approveCashAdvance(item)"
                  >
                    <span
                      v-if="approvingId === item.id"
                      class="h-4 w-4 animate-spin rounded-full border-2 border-emerald-600 border-t-transparent"
                    />

                    <Check
                      v-else
                      :size="16"
                    />
                  </BaseActionButton>

                  <BaseActionButton
                    v-if="item.status === 'submitted'"
                    variant="danger"
                    title="Tolak"
                    :disabled="rejectingId === item.id"
                    @click="openRejectModal(item)"
                  >
                    <X :size="16" />
                  </BaseActionButton>

                  <BaseActionButton
                    v-if="item.status === 'approved'"
                    variant="primary"
                    title="Cairkan"
                    :disabled="disbursingId === item.id"
                    @click="openDisburseModal(item)"
                  >
                    <Banknote :size="16" />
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
        class="flex flex-col gap-3 border-t border-slate-100 px-5 py-4 sm:flex-row sm:items-center sm:justify-between"
      >
        <p class="text-xs text-slate-500">
          Menampilkan

          <span class="font-semibold text-slate-700">
            {{
              Math.min(
                (pagination.current_page - 1) *
                  pagination.per_page +
                  1,
                pagination.total
              )
            }}
          </span>

          -

          <span class="font-semibold text-slate-700">
            {{
              Math.min(
                pagination.current_page *
                  pagination.per_page,
                pagination.total
              )
            }}
          </span>

          dari

          <span class="font-semibold text-slate-700">
            {{ pagination.total }}
          </span>

          data
        </p>

        <div class="flex items-center gap-1">
          <button
            type="button"
            :disabled="currentPage === 1"
            class="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
            @click="previousPage"
          >
            <ChevronLeft :size="16" />
          </button>

          <template
            v-for="(page, index) in getPageNumbers()"
            :key="`${page}-${index}`"
          >
            <span
              v-if="page === -1"
              class="flex h-9 w-9 items-center justify-center text-xs text-slate-400"
            >
              ...
            </span>

            <button
              v-else
              type="button"
              class="h-9 min-w-9 rounded-lg border px-2 text-xs font-medium transition"
              :class="
                page === currentPage
                  ? 'border-slate-800 bg-slate-800 text-white'
                  : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
              "
              @click="goToPage(page)"
            >
              {{ page }}
            </button>
          </template>

          <button
            type="button"
            :disabled="currentPage === pagination.last_page"
            class="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
            @click="nextPage"
          >
            <ChevronRight :size="16" />
          </button>
        </div>
      </div>
    </div>

    <!-- CREATE MODAL -->
    <div
      v-if="showModal"
      class="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4 py-6"
      @click.self="closeModal"
    >
      <div
        class="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-xl bg-white shadow-2xl"
      >
        <div
          class="sticky top-0 z-10 flex items-center justify-between border-b border-slate-100 bg-white px-6 py-5"
        >
          <div>
            <h2 class="text-lg font-semibold text-slate-800">
              Ajukan Kasbon
            </h2>

            <p class="mt-1 text-xs text-slate-500">
              Buat pengajuan kasbon untuk karyawan.
            </p>
          </div>

          <button
            type="button"
            :disabled="saving"
            class="rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600 disabled:opacity-50"
            @click="closeModal"
          >
            <X :size="19" />
          </button>
        </div>

        <form
          class="space-y-5 px-6 py-6"
          @submit.prevent="saveCashAdvance"
        >
          <div class="grid grid-cols-1 gap-4 md:grid-cols-2">
            <!-- EMPLOYEE -->
            <div>
              <label
                class="mb-1.5 block text-sm font-medium text-slate-700"
              >
                Karyawan
              </label>

              <BaseSelect
                v-model="form.employee_id"
                :options="employeeOptions"
                placeholder="Pilih Karyawan"
              />
            </div>

            <!-- DATE -->
            <div>
              <label
                class="mb-1.5 block text-sm font-medium text-slate-700"
              >
                Tanggal Pengajuan
              </label>

              <input
                v-model="form.request_date"
                type="date"
                class="h-10 w-full rounded-lg border border-slate-200 px-3 text-sm text-slate-700 outline-none transition focus:border-slate-400 focus:ring-2 focus:ring-slate-100"
              />
            </div>
          </div>

          <!-- AMOUNT -->
          <div>
            <label
              class="mb-1.5 block text-sm font-medium text-slate-700"
            >
              Nominal Kasbon
            </label>

            <div class="relative">
              <span
                class="absolute left-3 top-1/2 -translate-y-1/2 text-sm font-medium text-slate-500"
              >
                Rp
              </span>

              <input
                v-model="form.amount"
                type="number"
                min="1"
                placeholder="0"
                class="h-11 w-full rounded-lg border border-slate-200 pl-10 pr-3 text-sm font-semibold text-slate-800 outline-none transition focus:border-slate-400 focus:ring-2 focus:ring-slate-100"
              />
            </div>
          </div>

          <!-- PURPOSE -->
          <div>
            <label
              class="mb-1.5 block text-sm font-medium text-slate-700"
            >
              Keperluan
            </label>

            <input
              v-model="form.purpose"
              type="text"
              maxlength="255"
              placeholder="Contoh: Keperluan keluarga, kebutuhan mendesak, dll."
              class="h-10 w-full rounded-lg border border-slate-200 px-3 text-sm text-slate-700 outline-none transition focus:border-slate-400 focus:ring-2 focus:ring-slate-100"
            />
          </div>

          <!-- NOTES -->
          <div>
            <label
              class="mb-1.5 block text-sm font-medium text-slate-700"
            >
              Keterangan
              <span class="font-normal text-slate-400">
                (opsional)
              </span>
            </label>

            <textarea
              v-model="form.notes"
              rows="4"
              placeholder="Tambahkan keterangan jika diperlukan..."
              class="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-700 outline-none transition focus:border-slate-400 focus:ring-2 focus:ring-slate-100"
            />
          </div>

          <!-- INFO -->
          <div
            class="rounded-lg border border-blue-100 bg-blue-50 px-4 py-3"
          >
            <div class="flex gap-3">
              <CircleDollarSign
                :size="18"
                class="mt-0.5 shrink-0 text-blue-600"
              />

              <div>
                <p class="text-xs font-semibold text-blue-800">
                  Alur Kasbon
                </p>

                <p class="mt-1 text-xs leading-5 text-blue-700">
                  Pengajuan akan berstatus
                  <strong>Menunggu Approval</strong>
                  setelah disimpan. Setelah disetujui, Finance dapat melakukan
                  pencairan.
                </p>
              </div>
            </div>
          </div>

          <!-- FOOTER -->
          <div
            class="flex items-center justify-end gap-2 border-t border-slate-100 pt-5"
          >
            <BaseButton
              variant="outline"
              :disabled="saving"
              @click="closeModal"
            >
              Batal
            </BaseButton>

            <BaseButton
              type="submit"
              variant="primary"
              :loading="saving"
            >
              <Plus :size="16" />
              Ajukan Kasbon
            </BaseButton>
          </div>
        </form>
      </div>
    </div>

    <!-- DETAIL MODAL -->
    <div
      v-if="showDetailModal && selectedCashAdvance"
      class="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4 py-6"
      @click.self="closeDetail"
    >
      <div
        class="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-xl bg-white shadow-2xl"
      >
        <div
          class="flex items-center justify-between border-b border-slate-100 px-6 py-5"
        >
          <div>
            <h2 class="text-lg font-semibold text-slate-800">
              Detail Kasbon
            </h2>

            <p class="mt-1 text-xs text-slate-500">
              Informasi lengkap pengajuan kasbon.
            </p>
          </div>

          <button
            type="button"
            class="rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
            @click="closeDetail"
          >
            <X :size="19" />
          </button>
        </div>

        <div class="space-y-5 px-6 py-6">
          <div
            class="flex flex-col gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 sm:flex-row sm:items-center sm:justify-between"
          >
            <div>
              <p class="text-xs text-slate-500">
                Nomor Kasbon
              </p>

              <p class="mt-1 text-sm font-bold text-slate-900">
                {{ selectedCashAdvance.request_number }}
              </p>
            </div>

            <span
              class="inline-flex w-fit rounded-full border px-2.5 py-1 text-[11px] font-semibold"
              :class="getStatusClass(selectedCashAdvance.status)"
            >
              {{ getStatusLabel(selectedCashAdvance.status) }}
            </span>
          </div>

          <div
            class="rounded-xl border border-slate-200 p-4"
          >
            <div class="flex items-center gap-3">
              <div
                class="flex h-10 w-10 items-center justify-center rounded-full bg-slate-100 text-slate-500"
              >
                <UserRound :size="18" />
              </div>

              <div>
                <p class="text-xs text-slate-500">
                  Karyawan
                </p>

                <p class="mt-1 text-sm font-semibold text-slate-800">
                  {{ getEmployeeName(selectedCashAdvance) }}
                </p>

                <p class="mt-1 text-xs text-slate-500">
                  {{ getEmployeeNumber(selectedCashAdvance) }}
                </p>
              </div>
            </div>
          </div>

          <div class="grid grid-cols-2 gap-4">
            <div>
              <p class="text-xs text-slate-500">
                Tanggal Pengajuan
              </p>

              <p class="mt-1 text-sm font-medium text-slate-800">
                {{ formatDateLong(selectedCashAdvance.request_date) }}
              </p>
            </div>

            <div>
              <p class="text-xs text-slate-500">
                Nominal
              </p>

              <p class="mt-1 text-lg font-bold text-slate-900">
                {{ formatRupiah(selectedCashAdvance.amount) }}
              </p>
            </div>
          </div>

          <div>
            <p class="text-xs text-slate-500">
              Keperluan
            </p>

            <p class="mt-1 text-sm leading-6 text-slate-700">
              {{ selectedCashAdvance.purpose }}
            </p>
          </div>

          <div>
            <p class="text-xs text-slate-500">
              Keterangan
            </p>

            <p class="mt-1 whitespace-pre-wrap text-sm leading-6 text-slate-700">
              {{ selectedCashAdvance.notes || "-" }}
            </p>
          </div>

          <div
            v-if="selectedCashAdvance.approval_note"
            class="rounded-lg border border-emerald-200 bg-emerald-50 p-4"
          >
            <p class="text-xs font-semibold text-emerald-700">
              Catatan Persetujuan
            </p>

            <p class="mt-1 text-sm leading-6 text-emerald-700">
              {{ selectedCashAdvance.approval_note }}
            </p>
          </div>

          <div
            v-if="
              selectedCashAdvance.status === 'rejected' &&
              selectedCashAdvance.rejection_reason
            "
            class="rounded-lg border border-red-200 bg-red-50 p-4"
          >
            <p class="text-xs font-semibold text-red-700">
              Alasan Penolakan
            </p>

            <p class="mt-1 text-sm leading-6 text-red-700">
              {{ selectedCashAdvance.rejection_reason }}
            </p>
          </div>

          <div class="border-t border-slate-100 pt-4">
            <p class="mb-3 text-xs font-semibold text-slate-700">
              Riwayat Proses
            </p>

            <div class="space-y-3">
              <div class="flex gap-3">
                <div
                  class="mt-1 h-2 w-2 shrink-0 rounded-full bg-slate-400"
                />

                <div>
                  <p class="text-xs font-medium text-slate-700">
                    Pengajuan dibuat
                  </p>

                  <p class="mt-0.5 text-[11px] text-slate-400">
                    {{ formatDateTime(selectedCashAdvance.created_at) }}
                  </p>
                </div>
              </div>

              <div
                v-if="selectedCashAdvance.approved_at"
                class="flex gap-3"
              >
                <div
                  class="mt-1 h-2 w-2 shrink-0 rounded-full bg-emerald-500"
                />

                <div>
                  <p class="text-xs font-medium text-slate-700">
                    {{
                      selectedCashAdvance.status === "rejected"
                        ? "Pengajuan ditolak"
                        : "Pengajuan disetujui"
                    }}
                  </p>

                  <p class="mt-0.5 text-[11px] text-slate-400">
                    {{ formatDateTime(selectedCashAdvance.approved_at) }}
                  </p>

                  <p
                    v-if="selectedCashAdvance.approver?.name"
                    class="mt-0.5 text-[11px] text-slate-400"
                  >
                    Oleh:
                    {{ selectedCashAdvance.approver.name }}
                  </p>
                </div>
              </div>

              <div
                v-if="selectedCashAdvance.disbursed_at"
                class="flex gap-3"
              >
                <div
                  class="mt-1 h-2 w-2 shrink-0 rounded-full bg-blue-500"
                />

                <div>
                  <p class="text-xs font-medium text-slate-700">
                    Kasbon dicairkan
                  </p>

                  <p class="mt-0.5 text-[11px] text-slate-400">
                    {{ formatDateTime(selectedCashAdvance.disbursed_at) }}
                  </p>

                  <p
                    v-if="selectedCashAdvance.disburser?.name"
                    class="mt-0.5 text-[11px] text-slate-400"
                  >
                    Oleh:
                    {{ selectedCashAdvance.disburser.name }}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div
          class="flex justify-end gap-2 border-t border-slate-100 px-6 py-4"
        >
          <BaseButton
            variant="outline"
            @click="closeDetail"
          >
            Tutup
          </BaseButton>
        </div>
      </div>
    </div>

    <!-- REJECT MODAL -->
    <div
      v-if="showRejectModal && selectedCashAdvance"
      class="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4"
      @click.self="closeRejectModal"
    >
      <div class="w-full max-w-md rounded-xl bg-white shadow-2xl">
        <div class="border-b border-slate-100 px-6 py-5">
          <div class="flex items-center gap-3">
            <div
              class="flex h-10 w-10 items-center justify-center rounded-full bg-red-50 text-red-600"
            >
              <X :size="19" />
            </div>

            <div>
              <h2 class="text-lg font-semibold text-slate-800">
                Tolak Kasbon
              </h2>

              <p class="mt-1 text-xs text-slate-500">
                Masukkan alasan penolakan.
              </p>
            </div>
          </div>
        </div>

        <div class="px-6 py-5">
          <div
            class="mb-4 rounded-lg border border-slate-200 bg-slate-50 p-4"
          >
            <p class="text-sm font-semibold text-slate-800">
              {{ selectedCashAdvance.request_number }}
            </p>

            <p class="mt-1 text-xs text-slate-500">
              {{ getEmployeeName(selectedCashAdvance) }}
            </p>

            <p class="mt-2 text-sm font-bold text-slate-800">
              {{ formatRupiah(selectedCashAdvance.amount) }}
            </p>
          </div>

          <label
            class="mb-1.5 block text-sm font-medium text-slate-700"
          >
            Alasan Penolakan
          </label>

          <textarea
            v-model="rejectForm.rejection_reason"
            rows="4"
            placeholder="Contoh: Nominal kasbon tidak dapat disetujui karena..."
            class="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-700 outline-none transition focus:border-slate-400 focus:ring-2 focus:ring-slate-100"
          />
        </div>

        <div
          class="flex items-center justify-end gap-2 border-t border-slate-100 px-6 py-4"
        >
          <BaseButton
            variant="outline"
            :disabled="rejectingId !== null"
            @click="closeRejectModal"
          >
            Batal
          </BaseButton>

          <BaseButton
            variant="danger"
            :loading="rejectingId !== null"
            @click="rejectCashAdvance"
          >
            <X :size="16" />
            Tolak Kasbon
          </BaseButton>
        </div>
      </div>
    </div>

    <!-- DISBURSE MODAL -->
    <div
      v-if="showDisburseModal && selectedCashAdvance"
      class="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4 py-6"
      @click.self="closeDisburseModal"
    >
      <div
        class="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-xl bg-white shadow-2xl"
      >
        <div
          class="flex items-center justify-between border-b border-slate-100 px-6 py-5"
        >
          <div>
            <h2 class="text-lg font-semibold text-slate-800">
              Pencairan Kasbon
            </h2>

            <p class="mt-1 text-xs text-slate-500">
              Catat pencairan kasbon ke transaksi keuangan.
            </p>
          </div>

          <button
            type="button"
            :disabled="disbursingId !== null"
            class="rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600 disabled:opacity-50"
            @click="closeDisburseModal"
          >
            <X :size="19" />
          </button>
        </div>

        <div class="space-y-5 px-6 py-6">
          <div
            class="rounded-xl border border-blue-200 bg-blue-50 p-4"
          >
            <div class="flex items-start justify-between gap-4">
              <div>
                <p class="text-xs text-blue-600">
                  Kasbon
                </p>

                <p class="mt-1 text-sm font-semibold text-blue-900">
                  {{ selectedCashAdvance.request_number }}
                </p>

                <p class="mt-1 text-xs text-blue-700">
                  {{ getEmployeeName(selectedCashAdvance) }}
                </p>
              </div>

              <div class="text-right">
                <p class="text-xs text-blue-600">
                  Nominal
                </p>

                <p class="mt-1 text-lg font-bold text-blue-900">
                  {{ formatRupiah(selectedCashAdvance.amount) }}
                </p>
              </div>
            </div>
          </div>

          <!-- ACCOUNT -->
          <div>
            <label
              class="mb-1.5 block text-sm font-medium text-slate-700"
            >
              Kas / Rekening Pencairan
            </label>

            <BaseSelect
              v-model="disburseForm.finance_account_id"
              :options="accountOptions"
              placeholder="Pilih Kas / Rekening"
            />
          </div>

          <!-- CATEGORY -->
          <div>
            <label
              class="mb-1.5 block text-sm font-medium text-slate-700"
            >
              Kategori Pengeluaran
            </label>

<BaseSelect
  v-model="disburseForm.finance_category_id"
  :options="categoryOptions"
  placeholder="Pilih Kategori Pengeluaran"
/>
          </div>

          <!-- DATE -->
          <div>
            <label
              class="mb-1.5 block text-sm font-medium text-slate-700"
            >
              Tanggal Transaksi
            </label>

            <input
              v-model="disburseForm.transaction_date"
              type="date"
              class="h-10 w-full rounded-lg border border-slate-200 px-3 text-sm text-slate-700 outline-none transition focus:border-slate-400 focus:ring-2 focus:ring-slate-100"
            />
          </div>

          <!-- NOTES -->
          <div>
            <label
              class="mb-1.5 block text-sm font-medium text-slate-700"
            >
              Keterangan
              <span class="font-normal text-slate-400">
                (opsional)
              </span>
            </label>

            <textarea
              v-model="disburseForm.notes"
              rows="3"
              placeholder="Keterangan pencairan..."
              class="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-700 outline-none transition focus:border-slate-400 focus:ring-2 focus:ring-slate-100"
            />
          </div>

          <!-- WARNING -->
          <div
            class="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3"
          >
            <div class="flex gap-3">
              <AlertCircle
                :size="18"
                class="mt-0.5 shrink-0 text-amber-600"
              />

              <p class="text-xs leading-5 text-amber-700">
                Setelah dicairkan, status kasbon berubah menjadi
                <strong>Sudah Dicairkan</strong>
                dan transaksi pengeluaran akan dibuat secara otomatis.
              </p>
            </div>
          </div>
        </div>

        <div
          class="flex items-center justify-end gap-2 border-t border-slate-100 px-6 py-4"
        >
          <BaseButton
            variant="outline"
            :disabled="disbursingId !== null"
            @click="closeDisburseModal"
          >
            Batal
          </BaseButton>

          <BaseButton
            variant="primary"
            :loading="disbursingId !== null"
            @click="disburseCashAdvance"
          >
            <Banknote :size="16" />
            Cairkan Kasbon
          </BaseButton>
        </div>
      </div>
    </div>
  </div>
</template>