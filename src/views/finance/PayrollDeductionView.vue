<script setup lang="ts">
import { computed, onMounted, reactive, ref, watch } from "vue";
import {
  Activity,
  Check,
  ChevronLeft,
  ChevronRight,
  Eye,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  X,
  WalletCards,
  AlertCircle,
  FileText,
} from "lucide-vue-next";

import api from "@/services/api";

import BaseButton from "@/components/common/BaseButton.vue";
import BaseActionButton from "@/components/common/BaseActionButton.vue";
import BaseDeleteModal from "@/components/common/BaseDeleteModal.vue";
import BaseSelect from "@/components/common/BaseSelect.vue";

interface Employee {
  id: number;
  employee_number: string;
  name: string;
}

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

interface PayrollDeduction {
  id: number;
  payroll_period_id: number;
  employee_id: number;
  type: "kasbon" | "kerugian" | "absensi" | "lainnya";
  code?: string | null;
  name: string;
  amount: number | string;
  description?: string | null;
  attachment_path?: string | null;
  status: "pending" | "approved" | "rejected";
  rejection_reason?: string | null;
  created_at?: string;
  approved_at?: string | null;

  employee?: Employee;
  payroll_period?: PayrollPeriod;
  created_by?: {
    id: number;
    name: string;
  };
  approved_by?: {
    id: number;
    name: string;
  };
}

interface Pagination {
  current_page: number;
  last_page: number;
  per_page: number;
  total: number;
}

const loading = ref(false);
const saving = ref(false);
const generatingAttendance = ref(false);
const approvingId = ref<number | null>(null);
const rejectingId = ref<number | null>(null);
const deletingId = ref<number | null>(null);

const errorMessage = ref("");
const successMessage = ref("");

const periods = ref<PayrollPeriod[]>([]);
const employees = ref<Employee[]>([]);
const deductions = ref<PayrollDeduction[]>([]);

const selectedPeriodId = ref<number | "">("");

const search = ref("");
const filterType = ref("");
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

const editingId = ref<number | null>(null);
const selectedDeduction = ref<PayrollDeduction | null>(null);

const deleteModal = reactive({
  show: false,
  item: null as PayrollDeduction | null,
});

const rejectForm = reactive({
  reason: "",
});

const form = reactive({
  payroll_period_id: "",
  employee_id: "",
  type: "lainnya" as PayrollDeduction["type"],
  code: "",
  name: "",
  amount: "",
  description: "",
  attachment: null as File | null,
});

const typeOptions = [
  { value: "", label: "Semua Jenis" },
  { value: "kasbon", label: "Kasbon" },
  { value: "kerugian", label: "Kerugian" },
  { value: "absensi", label: "Absensi" },
  { value: "lainnya", label: "Lainnya" },
];

const formTypeOptions = [
  { value: "kasbon", label: "Kasbon" },
  { value: "kerugian", label: "Kerugian" },
  { value: "absensi", label: "Absensi" },
  { value: "lainnya", label: "Lainnya" },
];

const statusOptions = [
  { value: "", label: "Semua Status" },
  { value: "pending", label: "Pending" },
  { value: "approved", label: "Approved" },
  { value: "rejected", label: "Rejected" },
];

const periodOptions = computed(() => [
  { value: "", label: "Pilih Periode Payroll" },
  ...periods.value.map((period) => ({
    value: String(period.id),
    label: `${period.name} — ${formatDate(period.period_start)} s/d ${formatDate(
      period.period_end
    )}`,
  })),
]);

const employeeOptions = computed(() => [
  { value: "", label: "Pilih Karyawan" },
  ...employees.value.map((employee) => ({
    value: String(employee.id),
    label: `${employee.employee_number} - ${employee.name}`,
  })),
]);

const stats = computed(() => {
  const total = deductions.value.reduce(
    (sum, item) => sum + Number(item.amount || 0),
    0
  );

  const pending = deductions.value.filter(
    (item) => item.status === "pending"
  );

  const approved = deductions.value.filter(
    (item) => item.status === "approved"
  );

  const rejected = deductions.value.filter(
    (item) => item.status === "rejected"
  );

  return {
    total,
    pendingCount: pending.length,
    pendingAmount: pending.reduce(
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
  };
});

const modalTitle = computed(() =>
  editingId.value ? "Edit Potongan Payroll" : "Tambah Potongan Payroll"
);

const selectedPeriod = computed(() => {
  return periods.value.find(
    (period) => period.id === Number(selectedPeriodId.value)
  );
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

function getTypeLabel(type: string) {
  switch (type) {
    case "kasbon":
      return "Kasbon";
    case "kerugian":
      return "Kerugian";
    case "absensi":
      return "Absensi";
    case "lainnya":
      return "Lainnya";
    default:
      return type;
  }
}

function getStatusLabel(status: string) {
  switch (status) {
    case "pending":
      return "Pending";
    case "approved":
      return "Approved";
    case "rejected":
      return "Rejected";
    default:
      return status;
  }
}

function getStatusClass(status: string) {
  switch (status) {
    case "pending":
      return "bg-amber-50 text-amber-700 border-amber-200";

    case "approved":
      return "bg-emerald-50 text-emerald-700 border-emerald-200";

    case "rejected":
      return "bg-red-50 text-red-700 border-red-200";

    default:
      return "bg-slate-50 text-slate-600 border-slate-200";
  }
}

function getTypeClass(type: string) {
  switch (type) {
    case "kasbon":
      return "bg-blue-50 text-blue-700 border-blue-200";

    case "kerugian":
      return "bg-red-50 text-red-700 border-red-200";

    case "absensi":
      return "bg-orange-50 text-orange-700 border-orange-200";

    case "lainnya":
      return "bg-slate-50 text-slate-700 border-slate-200";

    default:
      return "bg-slate-50 text-slate-700 border-slate-200";
  }
}

function getEmployeeName(item: PayrollDeduction) {
  return item.employee?.name ?? "-";
}

function getEmployeeNumber(item: PayrollDeduction) {
  return item.employee?.employee_number ?? "-";
}

function getAttachmentUrl(path: string) {
  if (!path) return "";

  if (path.startsWith("http://") || path.startsWith("https://")) {
    return path;
  }

  return `http://localhost:8000/storage/${path}`;
}

async function loadPeriods() {
  try {
    const response = await api.get("/payroll/periods", {
      params: {
        per_page: 100,
      },
    });

    const payload = response.data;

    if (Array.isArray(payload)) {
      periods.value = payload;
    } else if (Array.isArray(payload.data)) {
      periods.value = payload.data;
    } else {
      periods.value = [];
    }

    if (!selectedPeriodId.value && periods.value.length > 0) {
      const draftPeriod =
        periods.value.find((item) => item.status === "draft") ??
        periods.value[0];

      selectedPeriodId.value = draftPeriod.id;
      form.payroll_period_id = String(draftPeriod.id);
    }
  } catch (error: any) {
    showError(
      error?.response?.data?.message ||
        "Gagal memuat periode payroll."
    );
  }
}

async function loadEmployees() {
  try {
    const response = await api.get("/employees", {
      params: {
        per_page: 1000,
        status: "active",
        employment_status: "active",
      },
    });

    const payload = response.data;

    if (Array.isArray(payload)) {
      employees.value = payload;
    } else if (Array.isArray(payload.data)) {
      employees.value = payload.data;
    } else {
      employees.value = [];
    }
  } catch (error: any) {
    showError(
      error?.response?.data?.message ||
        "Gagal memuat data karyawan."
    );
  }
}

async function loadDeductions() {
  if (!selectedPeriodId.value) {
    deductions.value = [];
    return;
  }

  loading.value = true;
  clearMessages();

  try {
    const response = await api.get("/payroll/deductions", {
      params: {
        payroll_period_id: selectedPeriodId.value,
        search: search.value || undefined,
        type: filterType.value || undefined,
        status: filterStatus.value || undefined,
        page: currentPage.value,
        per_page: perPage.value,
      },
    });

    const payload = response.data;

    if (Array.isArray(payload)) {
      deductions.value = payload;

      pagination.value = {
        current_page: 1,
        last_page: 1,
        per_page: payload.length || perPage.value,
        total: payload.length,
      };
    } else {
      deductions.value = Array.isArray(payload.data)
        ? payload.data
        : [];

      pagination.value = {
        current_page: payload.current_page ?? 1,
        last_page: payload.last_page ?? 1,
        per_page: payload.per_page ?? perPage.value,
        total: payload.total ?? deductions.value.length,
      };
    }
  } catch (error: any) {
    deductions.value = [];

    showError(
      error?.response?.data?.message ||
        "Gagal memuat data potongan payroll."
    );
  } finally {
    loading.value = false;
  }
}

function resetForm() {
  form.payroll_period_id = selectedPeriodId.value
    ? String(selectedPeriodId.value)
    : "";

  form.employee_id = "";
  form.type = "lainnya";
  form.code = "";
  form.name = "";
  form.amount = "";
  form.description = "";
  form.attachment = null;

  editingId.value = null;
}

function openCreateModal() {
  resetForm();
  showModal.value = true;
}

function openEditModal(item: PayrollDeduction) {
  if (item.status !== "pending") {
    showError(
      "Potongan yang sudah diproses tidak dapat diedit."
    );
    return;
  }

  editingId.value = item.id;

  form.payroll_period_id = String(item.payroll_period_id);
  form.employee_id = String(item.employee_id);
  form.type = item.type;
  form.code = item.code ?? "";
  form.name = item.name;
  form.amount = String(item.amount);
  form.description = item.description ?? "";
  form.attachment = null;

  showModal.value = true;
}

function closeModal() {
  if (saving.value) return;

  showModal.value = false;
  resetForm();
}

function openDetail(item: PayrollDeduction) {
  selectedDeduction.value = item;
  showDetailModal.value = true;
}

function closeDetail() {
  showDetailModal.value = false;
  selectedDeduction.value = null;
}

function openRejectModal(item: PayrollDeduction) {
  if (item.status !== "pending") {
    showError("Potongan ini sudah diproses.");
    return;
  }

  selectedDeduction.value = item;
  rejectForm.reason = "";
  showRejectModal.value = true;
}

function closeRejectModal() {
  if (rejectingId.value) return;

  showRejectModal.value = false;
  selectedDeduction.value = null;
  rejectForm.reason = "";
}

function handleAttachmentChange(event: Event) {
  const target = event.target as HTMLInputElement;

  form.attachment =
    target.files && target.files.length > 0
      ? target.files[0]
      : null;
}

async function saveDeduction() {
  clearMessages();

  if (!form.payroll_period_id) {
    showError("Periode payroll wajib dipilih.");
    return;
  }

  if (!form.employee_id) {
    showError("Karyawan wajib dipilih.");
    return;
  }

  if (!form.name.trim()) {
    showError("Nama potongan wajib diisi.");
    return;
  }

  if (!form.amount || Number(form.amount) <= 0) {
    showError("Nominal potongan harus lebih dari 0.");
    return;
  }

  saving.value = true;

  try {
    const data = new FormData();

    data.append(
      "payroll_period_id",
      String(form.payroll_period_id)
    );

    data.append(
      "employee_id",
      String(form.employee_id)
    );

    data.append("type", form.type);
    data.append("name", form.name.trim());
    data.append("amount", String(form.amount));

    if (form.code.trim()) {
      data.append("code", form.code.trim());
    }

    if (form.description.trim()) {
      data.append(
        "description",
        form.description.trim()
      );
    }

    if (form.attachment) {
      data.append("attachment", form.attachment);
    }

    if (editingId.value) {
      data.append("_method", "PUT");

      await api.post(
        `/payroll/deductions/${editingId.value}`,
        data,
        {
          headers: {
            "Content-Type": "multipart/form-data",
          },
        }
      );

      showSuccess("Potongan payroll berhasil diperbarui.");
    } else {
      await api.post("/payroll/deductions", data, {
        headers: {
          "Content-Type": "multipart/form-data",
        },
      });

      showSuccess("Potongan payroll berhasil ditambahkan.");
    }

    closeModal();
    await loadDeductions();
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
          "Gagal menyimpan potongan payroll."
      );
    }
  } finally {
    saving.value = false;
  }
}

async function approveDeduction(item: PayrollDeduction) {
  if (item.status !== "pending") {
    showError("Potongan ini sudah diproses.");
    return;
  }

  const confirmed = window.confirm(
    `Setujui potongan ${item.name} sebesar ${formatRupiah(
      item.amount
    )} untuk ${getEmployeeName(item)}?`
  );

  if (!confirmed) return;

  approvingId.value = item.id;
  clearMessages();

  try {
    await api.post(
      `/payroll/deductions/${item.id}/approve`
    );

    showSuccess(
      "Potongan berhasil disetujui dan payroll item disinkronkan."
    );

    await loadDeductions();
  } catch (error: any) {
    showError(
      error?.response?.data?.message ||
        "Gagal menyetujui potongan."
    );
  } finally {
    approvingId.value = null;
  }
}

async function rejectDeduction() {
  if (!selectedDeduction.value) return;

  if (!rejectForm.reason.trim()) {
    showError("Alasan penolakan wajib diisi.");
    return;
  }

  rejectingId.value = selectedDeduction.value.id;
  clearMessages();

  try {
    await api.post(
      `/payroll/deductions/${selectedDeduction.value.id}/reject`,
      {
        rejection_reason: rejectForm.reason.trim(),
      }
    );

    showRejectModal.value = false;
    selectedDeduction.value = null;
    rejectForm.reason = "";

    showSuccess(
      "Potongan berhasil ditolak dan payroll item disinkronkan."
    );

    await loadDeductions();
  } catch (error: any) {
    showError(
      error?.response?.data?.message ||
        "Gagal menolak potongan."
    );
  } finally {
    rejectingId.value = null;
  }
}

function openDeleteModal(item: PayrollDeduction) {
  if (item.status !== "pending") {
    showError(
      "Potongan yang sudah diproses tidak dapat dihapus."
    );
    return;
  }

  deleteModal.item = item;
  deleteModal.show = true;
}

function closeDeleteModal() {
  if (deletingId.value) return;

  deleteModal.show = false;
  deleteModal.item = null;
}

async function deleteDeduction() {
  if (!deleteModal.item) return;

  deletingId.value = deleteModal.item.id;
  clearMessages();

  try {
    await api.delete(
      `/payroll/deductions/${deleteModal.item.id}`
    );

    showSuccess("Potongan berhasil dihapus.");

    closeDeleteModal();
    await loadDeductions();
  } catch (error: any) {
    showError(
      error?.response?.data?.message ||
        "Gagal menghapus potongan."
    );
  } finally {
    deletingId.value = null;
  }
}

async function generateAttendanceDeductions() {
  if (!selectedPeriodId.value) {
    showError("Pilih periode payroll terlebih dahulu.");
    return;
  }

  if (
    selectedPeriod.value &&
    ["completed", "locked"].includes(
      selectedPeriod.value.status
    )
  ) {
    showError(
      "Periode payroll yang sudah selesai/terkunci tidak dapat diproses."
    );
    return;
  }

  const confirmed = window.confirm(
    "Generate potongan absensi untuk periode payroll ini?\n\n" +
      "Sistem akan mengambil data terlambat, izin, sakit, dan alpa " +
      "berdasarkan pengaturan payroll."
  );

  if (!confirmed) return;

  generatingAttendance.value = true;
  clearMessages();

  try {
    const response = await api.post(
      "/payroll/deductions/generate-attendance",
      {
        payroll_period_id: selectedPeriodId.value,
      }
    );

    const data = response.data?.data ?? response.data;

    const created = Number(data?.created ?? 0);
    const skipped = Number(data?.skipped ?? 0);
    const totalAmount = Number(data?.total_amount ?? 0);

    showSuccess(
      `Generate selesai. ${created} potongan dibuat, ${skipped} dilewati. Total ${formatRupiah(
        totalAmount
      )}.`
    );

    currentPage.value = 1;

    await loadDeductions();
  } catch (error: any) {
    showError(
      error?.response?.data?.message ||
        "Gagal generate potongan absensi."
    );
  } finally {
    generatingAttendance.value = false;
  }
}

async function syncPayrollItem(item: PayrollDeduction) {
  if (!item.payroll_period_id || !item.employee_id) {
    return;
  }

  try {
    await api.post(
      `/payroll/deductions/${item.payroll_period_id}/${item.employee_id}/sync`
    );
  } catch (error) {
    console.error("Gagal sync payroll item:", error);
  }
}

async function manualSync(item: PayrollDeduction) {
  clearMessages();

  try {
    await syncPayrollItem(item);

    showSuccess(
      "Payroll item berhasil disinkronkan."
    );
  } catch (error: any) {
    showError(
      error?.response?.data?.message ||
        "Gagal sinkronisasi payroll item."
    );
  }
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
  loadDeductions();
}

function previousPage() {
  goToPage(currentPage.value - 1);
}

function nextPage() {
  goToPage(currentPage.value + 1);
}

function resetFilters() {
  search.value = "";
  filterType.value = "";
  filterStatus.value = "";
  currentPage.value = 1;

  loadDeductions();
}

function getPageNumbers() {
  const current = pagination.value.current_page;
  const last = pagination.value.last_page;

  if (last <= 5) {
    return Array.from({ length: last }, (_, index) => index + 1);
  }

  const pages: number[] = [];

  pages.push(1);

  if (current > 3) {
    pages.push(-1);
  }

  const start = Math.max(2, current - 1);
  const end = Math.min(last - 1, current + 1);

  for (let page = start; page <= end; page++) {
    pages.push(page);
  }

  if (current < last - 2) {
    pages.push(-1);
  }

  pages.push(last);

  return pages;
}

watch(selectedPeriodId, async (value) => {
  form.payroll_period_id = value
    ? String(value)
    : "";

  currentPage.value = 1;

  await loadDeductions();
});

watch(
  [search, filterType, filterStatus],
  () => {
    currentPage.value = 1;

    window.clearTimeout(
      (watch as any)._payrollDeductionSearchTimer
    );

    (watch as any)._payrollDeductionSearchTimer =
      window.setTimeout(() => {
        loadDeductions();
      }, 350);
  },
  { deep: true }
);

onMounted(async () => {
  await Promise.all([
    loadPeriods(),
    loadEmployees(),
  ]);

  if (selectedPeriodId.value) {
    await loadDeductions();
  }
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
            <WalletCards :size="21" />
          </div>

          <div>
            <h1
              class="text-2xl font-bold tracking-tight text-slate-900"
            >
              Potongan Payroll
            </h1>

            <p class="mt-1 text-sm text-slate-500">
              Kelola kasbon, kerugian, potongan absensi,
              dan potongan lainnya.
            </p>
          </div>
        </div>
      </div>

      <div class="flex flex-wrap items-center gap-2">
        <BaseButton
          variant="outline"
          :loading="generatingAttendance"
          :disabled="!selectedPeriodId"
          @click="generateAttendanceDeductions"
        >
          <Activity :size="16" />
          Generate Potongan Absensi
        </BaseButton>

        <BaseButton
          variant="primary"
          @click="openCreateModal"
        >
          <Plus :size="16" />
          Tambah Potongan
        </BaseButton>
      </div>
    </div>

    <!-- ALERT -->
    <div
      v-if="successMessage"
      class="flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700"
    >
      <Check
        :size="18"
        class="mt-0.5 shrink-0"
      />

      <p>{{ successMessage }}</p>
    </div>

    <div
      v-if="errorMessage"
      class="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
    >
      <AlertCircle
        :size="18"
        class="mt-0.5 shrink-0"
      />

      <p>{{ errorMessage }}</p>
    </div>

    <!-- PERIOD -->
    <div
      class="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
    >
      <div
        class="flex flex-col gap-4 lg:flex-row lg:items-end"
      >
        <div class="w-full lg:max-w-xl">
          <label
            class="mb-1.5 block text-sm font-medium text-slate-700"
          >
            Periode Payroll
          </label>

          <BaseSelect
            v-model="selectedPeriodId"
            :options="periodOptions"
          />
        </div>

        <div
          v-if="selectedPeriod"
          class="rounded-lg border border-slate-200 bg-slate-50 px-4 py-2.5"
        >
          <p class="text-xs text-slate-500">
            Status Periode
          </p>

          <p
            class="mt-0.5 text-sm font-semibold capitalize text-slate-800"
          >
            {{
              selectedPeriod.status_label ||
              selectedPeriod.status
            }}
          </p>
        </div>

        <div
          v-if="selectedPeriod"
          class="rounded-lg border border-slate-200 bg-slate-50 px-4 py-2.5"
        >
          <p class="text-xs text-slate-500">
            Tanggal Payroll
          </p>

          <p
            class="mt-0.5 text-sm font-semibold text-slate-800"
          >
            {{ formatDate(selectedPeriod.payroll_date) }}
          </p>
        </div>
      </div>
    </div>

    <!-- STATISTICS -->
    <div
      class="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
    >
      <!-- TOTAL -->
      <div
        class="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
      >
        <div class="flex items-start justify-between">
          <div>
            <p class="text-xs font-medium uppercase tracking-wide text-slate-500">
              Total Potongan
            </p>

            <p
              class="mt-2 text-xl font-bold text-slate-900"
            >
              {{ formatRupiah(stats.total) }}
            </p>
          </div>

          <div
            class="flex h-10 w-10 items-center justify-center rounded-lg bg-slate-100 text-slate-600"
          >
            <WalletCards :size="19" />
          </div>
        </div>

        <p class="mt-2 text-xs text-slate-500">
          {{ pagination.total }} data
        </p>
      </div>

      <!-- PENDING -->
      <div
        class="rounded-xl border border-amber-200 bg-amber-50/40 p-5 shadow-sm"
      >
        <div class="flex items-start justify-between">
          <div>
            <p class="text-xs font-medium uppercase tracking-wide text-amber-600">
              Pending
            </p>

            <p
              class="mt-2 text-xl font-bold text-amber-700"
            >
              {{ formatRupiah(stats.pendingAmount) }}
            </p>
          </div>

          <div
            class="flex h-10 w-10 items-center justify-center rounded-lg bg-amber-100 text-amber-600"
          >
            <RefreshCw :size="19" />
          </div>
        </div>

        <p class="mt-2 text-xs text-amber-600">
          {{ stats.pendingCount }} data menunggu approval
        </p>
      </div>

      <!-- APPROVED -->
      <div
        class="rounded-xl border border-emerald-200 bg-emerald-50/40 p-5 shadow-sm"
      >
        <div class="flex items-start justify-between">
          <div>
            <p class="text-xs font-medium uppercase tracking-wide text-emerald-600">
              Approved
            </p>

            <p
              class="mt-2 text-xl font-bold text-emerald-700"
            >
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
          {{ stats.approvedCount }} data disetujui
        </p>
      </div>

      <!-- REJECTED -->
      <div
        class="rounded-xl border border-red-200 bg-red-50/40 p-5 shadow-sm"
      >
        <div class="flex items-start justify-between">
          <div>
            <p class="text-xs font-medium uppercase tracking-wide text-red-600">
              Rejected
            </p>

            <p
              class="mt-2 text-xl font-bold text-red-700"
            >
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
          {{ stats.rejectedCount }} data ditolak
        </p>
      </div>
    </div>

    <!-- FILTER -->
    <div
      class="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"
    >
      <div
        class="flex flex-col gap-3 xl:flex-row xl:items-end"
      >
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
              placeholder="Cari nama karyawan, kode, atau nama potongan..."
              class="h-10 w-full rounded-lg border border-slate-200 bg-white pl-10 pr-3 text-sm text-slate-700 outline-none transition focus:border-slate-400 focus:ring-2 focus:ring-slate-100"
            />
          </div>
        </div>

        <div class="w-full xl:w-52">
          <label
            class="mb-1.5 block text-xs font-medium text-slate-600"
          >
            Jenis Potongan
          </label>

          <BaseSelect
            v-model="filterType"
            :options="typeOptions"
          />
        </div>

        <div class="w-full xl:w-52">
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

        <BaseButton
          variant="outline"
          @click="resetFilters"
        >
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
            Data Potongan
          </h2>

          <p class="mt-1 text-xs text-slate-500">
            Daftar potongan pada periode payroll terpilih.
          </p>
        </div>

        <button
          type="button"
          class="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
          :disabled="loading"
          @click="loadDeductions"
        >
          <RefreshCw
            :size="14"
            :class="{ 'animate-spin': loading }"
          />
          Refresh
        </button>
      </div>

      <!-- LOADING -->
      <div
        v-if="loading"
        class="flex min-h-[260px] items-center justify-center"
      >
        <div class="text-center">
          <div
            class="mx-auto h-8 w-8 animate-spin rounded-full border-2 border-slate-200 border-t-slate-700"
          />

          <p class="mt-3 text-sm text-slate-500">
            Memuat data potongan...
          </p>
        </div>
      </div>

      <!-- EMPTY -->
      <div
        v-else-if="deductions.length === 0"
        class="flex min-h-[300px] flex-col items-center justify-center px-6 text-center"
      >
        <div
          class="flex h-14 w-14 items-center justify-center rounded-full bg-slate-100 text-slate-400"
        >
          <FileText :size="25" />
        </div>

        <h3
          class="mt-4 text-sm font-semibold text-slate-800"
        >
          Belum ada potongan
        </h3>

        <p
          class="mt-1 max-w-md text-xs leading-5 text-slate-500"
        >
          Belum ada data potongan payroll untuk periode
          yang dipilih.
        </p>
      </div>

      <!-- TABLE -->
      <div v-else class="overflow-x-auto">
        <table class="w-full min-w-[1100px]">
          <thead>
            <tr
              class="border-b border-slate-200 bg-slate-50"
            >
              <th
                class="px-5 py-3 text-left text-[11px] font-semibold uppercase tracking-wide text-slate-500"
              >
                Karyawan
              </th>

              <th
                class="px-4 py-3 text-left text-[11px] font-semibold uppercase tracking-wide text-slate-500"
              >
                Jenis
              </th>

              <th
                class="px-4 py-3 text-left text-[11px] font-semibold uppercase tracking-wide text-slate-500"
              >
                Potongan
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
                class="px-4 py-3 text-left text-[11px] font-semibold uppercase tracking-wide text-slate-500"
              >
                Keterangan
              </th>

              <th
                class="px-5 py-3 text-right text-[11px] font-semibold uppercase tracking-wide text-slate-500"
              >
                Aksi
              </th>
            </tr>
          </thead>

          <tbody
            class="divide-y divide-slate-100"
          >
            <tr
              v-for="item in deductions"
              :key="item.id"
              class="transition hover:bg-slate-50/70"
            >
              <!-- EMPLOYEE -->
              <td class="px-5 py-4">
                <div>
                  <p
                    class="text-sm font-semibold text-slate-800"
                  >
                    {{ getEmployeeName(item) }}
                  </p>

                  <p
                    class="mt-1 text-xs text-slate-500"
                  >
                    {{ getEmployeeNumber(item) }}
                  </p>
                </div>
              </td>

              <!-- TYPE -->
              <td class="px-4 py-4">
                <span
                  class="inline-flex rounded-full border px-2.5 py-1 text-[11px] font-semibold"
                  :class="getTypeClass(item.type)"
                >
                  {{ getTypeLabel(item.type) }}
                </span>
              </td>

              <!-- NAME -->
              <td class="px-4 py-4">
                <div>
                  <p
                    class="text-sm font-medium text-slate-800"
                  >
                    {{ item.name }}
                  </p>

                  <p
                    v-if="item.code"
                    class="mt-1 text-xs text-slate-400"
                  >
                    {{ item.code }}
                  </p>
                </div>
              </td>

              <!-- AMOUNT -->
              <td class="px-4 py-4 text-right">
                <p
                  class="text-sm font-bold text-slate-800"
                >
                  {{ formatRupiah(item.amount) }}
                </p>
              </td>

              <!-- STATUS -->
              <td class="px-4 py-4">
                <span
                  class="inline-flex rounded-full border px-2.5 py-1 text-[11px] font-semibold"
                  :class="getStatusClass(item.status)"
                >
                  {{ getStatusLabel(item.status) }}
                </span>
              </td>

              <!-- DESCRIPTION -->
              <td class="max-w-[280px] px-4 py-4">
                <p
                  class="truncate text-xs text-slate-500"
                  :title="item.description || ''"
                >
                  {{ item.description || "-" }}
                </p>

                <p
                  v-if="item.status === 'rejected' && item.rejection_reason"
                  class="mt-1 truncate text-xs text-red-500"
                  :title="item.rejection_reason"
                >
                  Alasan: {{ item.rejection_reason }}
                </p>
              </td>

              <!-- ACTION -->
              <td class="px-5 py-4">
                <div class="flex items-center justify-end gap-1.5">
                  <!-- DETAIL -->
                  <BaseActionButton
                    title="Lihat detail"
                    @click="openDetail(item)"
                  >
                    <Eye :size="16" />
                  </BaseActionButton>

                  <!-- APPROVE -->
                  <BaseActionButton
                    v-if="item.status === 'pending'"
                    variant="success"
                    title="Approve"
                    :disabled="approvingId === item.id"
                    @click="approveDeduction(item)"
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

                  <!-- REJECT -->
                  <BaseActionButton
                    v-if="item.status === 'pending'"
                    variant="danger"
                    title="Reject"
                    :disabled="rejectingId === item.id"
                    @click="openRejectModal(item)"
                  >
                    <X :size="16" />
                  </BaseActionButton>

                  <!-- EDIT -->
                  <BaseActionButton
                    v-if="item.status === 'pending'"
                    variant="primary"
                    title="Edit"
                    @click="openEditModal(item)"
                  >
                    <Pencil :size="15" />
                  </BaseActionButton>

                  <!-- SYNC -->
                  <BaseActionButton
                    v-if="item.status === 'approved'"
                    variant="default"
                    title="Sync ke Payroll Item"
                    @click="manualSync(item)"
                  >
                    <RefreshCw :size="15" />
                  </BaseActionButton>

                  <!-- DELETE -->
                  <BaseActionButton
                    v-if="item.status === 'pending'"
                    variant="danger"
                    title="Hapus"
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
            :disabled="
              currentPage === pagination.last_page
            "
            class="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
            @click="nextPage"
          >
            <ChevronRight :size="16" />
          </button>
        </div>
      </div>
    </div>

    <!-- ADD / EDIT MODAL -->
    <div
      v-if="showModal"
      class="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4 py-6"
      @click.self="closeModal"
    >
      <div
        class="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-xl bg-white shadow-2xl"
      >
        <!-- MODAL HEADER -->
        <div
          class="sticky top-0 z-10 flex items-center justify-between border-b border-slate-100 bg-white px-6 py-5"
        >
          <div>
            <h2
              class="text-lg font-semibold text-slate-800"
            >
              {{ modalTitle }}
            </h2>

            <p
              class="mt-1 text-xs text-slate-500"
            >
              Masukkan data potongan payroll.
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

        <!-- FORM -->
        <form
          class="space-y-5 px-6 py-6"
          @submit.prevent="saveDeduction"
        >
          <div
            class="grid grid-cols-1 gap-4 md:grid-cols-2"
          >
            <!-- PERIOD -->
            <div>
              <label
                class="mb-1.5 block text-sm font-medium text-slate-700"
              >
                Periode Payroll
              </label>

              <BaseSelect
                v-model="form.payroll_period_id"
                :options="periodOptions"
              />
            </div>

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
              />
            </div>

            <!-- TYPE -->
            <div>
              <label
                class="mb-1.5 block text-sm font-medium text-slate-700"
              >
                Jenis Potongan
              </label>

              <BaseSelect
                v-model="form.type"
                :options="formTypeOptions"
              />
            </div>

            <!-- CODE -->
            <div>
              <label
                class="mb-1.5 block text-sm font-medium text-slate-700"
              >
                Kode
                <span class="font-normal text-slate-400">
                  (opsional)
                </span>
              </label>

              <input
                v-model="form.code"
                type="text"
                placeholder="Contoh: KSB-001"
                class="h-10 w-full rounded-lg border border-slate-200 px-3 text-sm text-slate-700 outline-none transition focus:border-slate-400 focus:ring-2 focus:ring-slate-100"
              />
            </div>
          </div>

          <!-- NAME -->
          <div>
            <label
              class="mb-1.5 block text-sm font-medium text-slate-700"
            >
              Nama Potongan
            </label>

            <input
              v-model="form.name"
              type="text"
              placeholder="Contoh: Kasbon Karyawan"
              class="h-10 w-full rounded-lg border border-slate-200 px-3 text-sm text-slate-700 outline-none transition focus:border-slate-400 focus:ring-2 focus:ring-slate-100"
            />
          </div>

          <!-- AMOUNT -->
          <div>
            <label
              class="mb-1.5 block text-sm font-medium text-slate-700"
            >
              Nominal Potongan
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
                min="0"
                placeholder="0"
                class="h-10 w-full rounded-lg border border-slate-200 pl-10 pr-3 text-sm text-slate-700 outline-none transition focus:border-slate-400 focus:ring-2 focus:ring-slate-100"
              />
            </div>
          </div>

          <!-- DESCRIPTION -->
          <div>
            <label
              class="mb-1.5 block text-sm font-medium text-slate-700"
            >
              Keterangan
            </label>

            <textarea
              v-model="form.description"
              rows="4"
              placeholder="Masukkan keterangan potongan..."
              class="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-700 outline-none transition focus:border-slate-400 focus:ring-2 focus:ring-slate-100"
            />
          </div>

          <!-- ATTACHMENT -->
          <div>
            <label
              class="mb-1.5 block text-sm font-medium text-slate-700"
            >
              Lampiran
              <span class="font-normal text-slate-400">
                (opsional)
              </span>
            </label>

            <input
              type="file"
              accept=".jpg,.jpeg,.png,.pdf"
              @change="handleAttachmentChange"
              class="block w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-600"
            />

            <p class="mt-1.5 text-xs text-slate-400">
              Format JPG, PNG, PDF. Maksimal 5 MB.
            </p>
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
              {{ editingId ? "Simpan Perubahan" : "Simpan" }}
            </BaseButton>
          </div>
        </form>
      </div>
    </div>

    <!-- DETAIL MODAL -->
    <div
      v-if="showDetailModal && selectedDeduction"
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
            <h2
              class="text-lg font-semibold text-slate-800"
            >
              Detail Potongan
            </h2>

            <p
              class="mt-1 text-xs text-slate-500"
            >
              Informasi lengkap potongan payroll.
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
          <!-- EMPLOYEE -->
          <div
            class="rounded-xl border border-slate-200 bg-slate-50 p-4"
          >
            <p
              class="text-xs font-medium text-slate-500"
            >
              Karyawan
            </p>

            <p
              class="mt-1 text-sm font-semibold text-slate-800"
            >
              {{ getEmployeeName(selectedDeduction) }}
            </p>

            <p
              class="mt-1 text-xs text-slate-500"
            >
              {{ getEmployeeNumber(selectedDeduction) }}
            </p>
          </div>

          <!-- INFO -->
          <div
            class="grid grid-cols-2 gap-4"
          >
            <div>
              <p
                class="text-xs text-slate-500"
              >
                Jenis
              </p>

              <span
                class="mt-1 inline-flex rounded-full border px-2.5 py-1 text-[11px] font-semibold"
                :class="
                  getTypeClass(
                    selectedDeduction.type
                  )
                "
              >
                {{
                  getTypeLabel(
                    selectedDeduction.type
                  )
                }}
              </span>
            </div>

            <div>
              <p
                class="text-xs text-slate-500"
              >
                Status
              </p>

              <span
                class="mt-1 inline-flex rounded-full border px-2.5 py-1 text-[11px] font-semibold"
                :class="
                  getStatusClass(
                    selectedDeduction.status
                  )
                "
              >
                {{
                  getStatusLabel(
                    selectedDeduction.status
                  )
                }}
              </span>
            </div>
          </div>

          <!-- NAME -->
          <div>
            <p
              class="text-xs text-slate-500"
            >
              Nama Potongan
            </p>

            <p
              class="mt-1 text-sm font-semibold text-slate-800"
            >
              {{ selectedDeduction.name }}
            </p>
          </div>

          <!-- CODE -->
          <div>
            <p
              class="text-xs text-slate-500"
            >
              Kode
            </p>

            <p
              class="mt-1 text-sm text-slate-700"
            >
              {{ selectedDeduction.code || "-" }}
            </p>
          </div>

          <!-- AMOUNT -->
          <div>
            <p
              class="text-xs text-slate-500"
            >
              Nominal
            </p>

            <p
              class="mt-1 text-xl font-bold text-slate-900"
            >
              {{
                formatRupiah(
                  selectedDeduction.amount
                )
              }}
            </p>
          </div>

          <!-- DESCRIPTION -->
          <div>
            <p
              class="text-xs text-slate-500"
            >
              Keterangan
            </p>

            <p
              class="mt-1 whitespace-pre-wrap text-sm leading-6 text-slate-700"
            >
              {{
                selectedDeduction.description ||
                "-"
              }}
            </p>
          </div>

          <!-- REJECTION -->
          <div
            v-if="
              selectedDeduction.status === 'rejected' &&
              selectedDeduction.rejection_reason
            "
            class="rounded-lg border border-red-200 bg-red-50 p-4"
          >
            <p
              class="text-xs font-semibold text-red-700"
            >
              Alasan Penolakan
            </p>

            <p
              class="mt-1 text-sm leading-6 text-red-700"
            >
              {{ selectedDeduction.rejection_reason }}
            </p>
          </div>

          <!-- ATTACHMENT -->
          <div
            v-if="selectedDeduction.attachment_path"
          >
            <p
              class="text-xs text-slate-500"
            >
              Lampiran
            </p>

            <a
              :href="
                getAttachmentUrl(
                  selectedDeduction.attachment_path
                )
              "
              target="_blank"
              rel="noopener noreferrer"
              class="mt-2 inline-flex items-center gap-2 rounded-lg border border-blue-200 bg-blue-50 px-3 py-2 text-xs font-semibold text-blue-600 transition hover:bg-blue-100"
            >
              <FileText :size="15" />
              Lihat Lampiran
            </a>
          </div>

          <!-- DATE -->
          <div
            class="grid grid-cols-2 gap-4 border-t border-slate-100 pt-4"
          >
            <div>
              <p
                class="text-xs text-slate-500"
              >
                Dibuat
              </p>

              <p
                class="mt-1 text-xs text-slate-700"
              >
                {{
                  formatDateTime(
                    selectedDeduction.created_at
                  )
                }}
              </p>
            </div>

            <div>
              <p
                class="text-xs text-slate-500"
              >
                Disetujui
              </p>

              <p
                class="mt-1 text-xs text-slate-700"
              >
                {{
                  formatDateTime(
                    selectedDeduction.approved_at
                  )
                }}
              </p>
            </div>
          </div>
        </div>

        <div
          class="flex justify-end border-t border-slate-100 px-6 py-4"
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
      v-if="showRejectModal && selectedDeduction"
      class="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4"
      @click.self="closeRejectModal"
    >
      <div
        class="w-full max-w-md rounded-xl bg-white shadow-2xl"
      >
        <div
          class="border-b border-slate-100 px-6 py-5"
        >
          <div class="flex items-center gap-3">
            <div
              class="flex h-10 w-10 items-center justify-center rounded-full bg-red-50 text-red-600"
            >
              <X :size="19" />
            </div>

            <div>
              <h2
                class="text-lg font-semibold text-slate-800"
              >
                Tolak Potongan
              </h2>

              <p
                class="mt-1 text-xs text-slate-500"
              >
                Masukkan alasan penolakan.
              </p>
            </div>
          </div>
        </div>

        <div class="px-6 py-5">
          <div
            class="mb-4 rounded-lg border border-slate-200 bg-slate-50 p-4"
          >
            <p
              class="text-sm font-semibold text-slate-800"
            >
              {{ selectedDeduction.name }}
            </p>

            <p
              class="mt-1 text-xs text-slate-500"
            >
              {{ getEmployeeName(selectedDeduction) }}
            </p>

            <p
              class="mt-2 text-sm font-bold text-slate-800"
            >
              {{
                formatRupiah(
                  selectedDeduction.amount
                )
              }}
            </p>
          </div>

          <label
            class="mb-1.5 block text-sm font-medium text-slate-700"
          >
            Alasan Penolakan
          </label>

          <textarea
            v-model="rejectForm.reason"
            rows="4"
            placeholder="Contoh: Bukti potongan belum lengkap..."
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
            @click="rejectDeduction"
          >
            Tolak Potongan
          </BaseButton>
        </div>
      </div>
    </div>

    <!-- DELETE MODAL -->
    <BaseDeleteModal
      :show="deleteModal.show"
      title="Hapus Potongan Payroll"
      description="Apakah Anda yakin ingin menghapus potongan payroll berikut?"
      :item-name="deleteModal.item?.name || ''"
      :item-code="
        deleteModal.item?.code ||
        getEmployeeName(deleteModal.item || ({} as PayrollDeduction))
      "
      :loading="deletingId !== null"
      confirm-text="Hapus"
      @close="closeDeleteModal"
      @confirm="deleteDeduction"
    />
  </div>
</template>