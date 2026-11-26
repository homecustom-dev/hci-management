<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import {
  Plus,
  Search,
  Pencil,
  Power,
  WalletCards,
  Landmark,
  Smartphone,
  Wallet,
  RefreshCw,
  X,
} from "lucide-vue-next";

import api from "@/services/api";
import BaseButton from "@/components/common/BaseButton.vue";
import BaseSelect from "@/components/common/BaseSelect.vue";
import BaseActionButton from "@/components/common/BaseActionButton.vue";
import BaseDeleteModal from "@/components/common/BaseDeleteModal.vue";

interface FinanceAccount {
  id: number;
  area_id?: number | null;
  code: string;
  name: string;
  account_type: "cash" | "bank" | "ewallet";
  bank_name?: string | null;
  account_number?: string | null;
  account_holder?: string | null;
  opening_balance: number | string;
  is_active: boolean;
  notes?: string | null;
  created_by?: number | null;
  area?: {
    id: number;
    name: string;
  } | null;
}

interface Area {
  id: number;
  name: string;
}

interface Pagination {
  current_page: number;
  last_page: number;
  per_page: number;
  total: number;
}

interface FormData {
  area_id: string;
  code: string;
  name: string;
  account_type: string;
  bank_name: string;
  account_number: string;
  account_holder: string;
  opening_balance: string;
  notes: string;
}

const accounts = ref<FinanceAccount[]>([]);
const areas = ref<Area[]>([]);

const loading = ref(false);
const saving = ref(false);
const loadingAreas = ref(false);

const showModal = ref(false);
const editingId = ref<number | null>(null);

const showStatusModal = ref(false);
const selectedAccount = ref<FinanceAccount | null>(null);
const statusLoading = ref(false);

const search = ref("");
const accountTypeFilter = ref("");
const activeOnly = ref(false);

const pagination = ref<Pagination>({
  current_page: 1,
  last_page: 1,
  per_page: 15,
  total: 0,
});

const form = ref<FormData>({
  area_id: "",
  code: "",
  name: "",
  account_type: "cash",
  bank_name: "",
  account_number: "",
  account_holder: "",
  opening_balance: "0",
  notes: "",
});

const accountTypeOptions = [
  { value: "cash", label: "Kas" },
  { value: "bank", label: "Bank" },
  { value: "ewallet", label: "E-Wallet" },
];

const filterTypeOptions = [
  { value: "", label: "Semua Jenis" },
  { value: "cash", label: "Kas" },
  { value: "bank", label: "Bank" },
  { value: "ewallet", label: "E-Wallet" },
];

const areaOptions = computed(() => [
  { value: "", label: "Semua Area" },
  ...areas.value.map((area) => ({
    value: String(area.id),
    label: area.name,
  })),
]);

const formAreaOptions = computed(() => [
  { value: "", label: "Pilih Area" },
  ...areas.value.map((area) => ({
    value: String(area.id),
    label: area.name,
  })),
]);

const isEditing = computed(() => editingId.value !== null);

const modalTitle = computed(() =>
  isEditing.value ? "Edit Kas & Rekening" : "Tambah Kas & Rekening"
);

const providerLabel = computed(() => {
  if (form.value.account_type === "ewallet") {
    return "Provider E-Wallet";
  }

  return "Nama Bank";
});

const accountNumberLabel = computed(() => {
  if (form.value.account_type === "ewallet") {
    return "Nomor Akun / Nomor HP";
  }

  return "Nomor Rekening";
});

const accountTypeLabel = (type: string) => {
  switch (type) {
    case "cash":
      return "Kas";
    case "bank":
      return "Bank";
    case "ewallet":
      return "E-Wallet";
    default:
      return "-";
  }
};

const formatCurrency = (value: number | string) => {
  const number = Number(value || 0);

  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(number);
};

const getPayloadData = (payload: any): FinanceAccount[] => {
  if (Array.isArray(payload)) {
    return payload;
  }

  if (Array.isArray(payload?.data)) {
    return payload.data;
  }

  if (Array.isArray(payload?.data?.data)) {
    return payload.data.data;
  }

  return [];
};

const getPagination = (
  payload: any,
  fallbackLength = 0
): Pagination => {
  const paginationData = payload?.data ?? payload;

  return {
    current_page: Number(paginationData?.current_page ?? 1),
    last_page: Number(paginationData?.last_page ?? 1),
    per_page: Number(
      paginationData?.per_page ?? pagination.value.per_page
    ),
    total: Number(paginationData?.total ?? fallbackLength),
  };
};

async function loadAccounts(page = 1) {
  loading.value = true;

  try {
    const response = await api.get("/finance/accounts", {
      params: {
        page,
        per_page: pagination.value.per_page,
        search: search.value || undefined,
        account_type: accountTypeFilter.value || undefined,
        active_only: activeOnly.value ? 1 : undefined,
      },
    });

    accounts.value = getPayloadData(response.data);
    pagination.value = getPagination(
      response.data,
      accounts.value.length
    );
  } catch (error: any) {
    console.error("Gagal memuat kas & rekening:", error);

    alert(
      error?.response?.data?.message ||
        "Gagal memuat data kas & rekening."
    );
  } finally {
    loading.value = false;
  }
}

async function loadAreas() {
  try {
    const response = await api.get("/organization/areas");

    const payload = response.data;

    if (Array.isArray(payload)) {
      areas.value = payload;
    } else if (Array.isArray(payload?.data)) {
      areas.value = payload.data;
    } else if (Array.isArray(payload?.data?.data)) {
      areas.value = payload.data.data;
    } else {
      areas.value = [];
    }
  } catch (error: any) {
    console.error("Gagal memuat area:", error);

    showError(
      error?.response?.data?.message ||
        "Gagal memuat data area."
    );

    areas.value = [];
  }
}

function resetForm() {
  form.value = {
    area_id: "",
    code: "",
    name: "",
    account_type: "cash",
    bank_name: "",
    account_number: "",
    account_holder: "",
    opening_balance: "0",
    notes: "",
  };

  editingId.value = null;
}

function openCreateModal() {
  resetForm();
  showModal.value = true;
}

function openEditModal(account: FinanceAccount) {
  editingId.value = account.id;

  form.value = {
    area_id:
      account.area_id !== null &&
      account.area_id !== undefined
        ? String(account.area_id)
        : "",
    code: account.code || "",
    name: account.name || "",
    account_type: account.account_type || "cash",
    bank_name: account.bank_name || "",
    account_number: account.account_number || "",
    account_holder: account.account_holder || "",
    opening_balance: String(account.opening_balance || 0),
    notes: account.notes || "",
  };

  showModal.value = true;
}

function closeModal() {
  if (saving.value) return;

  showModal.value = false;
  resetForm();
}

function handleAccountTypeChange(value: string | number) {
  form.value.account_type = String(value);

  if (form.value.account_type === "cash") {
    form.value.bank_name = "";
    form.value.account_number = "";
    form.value.account_holder = "";
  }
}

function parseCurrencyInput(value: string) {
  return value.replace(/[^\d]/g, "");
}

function formatInputCurrency(value: string) {
  const numeric = parseCurrencyInput(value);

  if (!numeric) {
    return "";
  }

  return new Intl.NumberFormat("id-ID").format(
    Number(numeric)
  );
}

function handleOpeningBalanceInput(event: Event) {
  const target = event.target as HTMLInputElement;

  form.value.opening_balance = formatInputCurrency(
    target.value
  );
}

function getOpeningBalanceNumber() {
  return Number(
    parseCurrencyInput(form.value.opening_balance) || 0
  );
}

async function saveAccount() {
  if (!form.value.code.trim()) {
    alert("Kode rekening wajib diisi.");
    return;
  }

  if (!form.value.name.trim()) {
    alert("Nama kas/rekening wajib diisi.");
    return;
  }

  if (!form.value.account_type) {
    alert("Jenis kas/rekening wajib dipilih.");
    return;
  }

  saving.value = true;

  try {
    const payload = {
      area_id: form.value.area_id
        ? Number(form.value.area_id)
        : null,

      code: form.value.code.trim().toUpperCase(),

      name: form.value.name.trim(),

      account_type: form.value.account_type,

      bank_name:
        form.value.account_type === "cash"
          ? null
          : form.value.bank_name.trim() || null,

      account_number:
        form.value.account_type === "cash"
          ? null
          : form.value.account_number.trim() || null,

      account_holder:
        form.value.account_type === "cash"
          ? null
          : form.value.account_holder.trim() || null,

      opening_balance: getOpeningBalanceNumber(),

      notes: form.value.notes.trim() || null,
    };

    if (editingId.value) {
      await api.put(
        `/finance/accounts/${editingId.value}`,
        payload
      );

      alert("Kas/rekening berhasil diperbarui.");
    } else {
      await api.post("/finance/accounts", payload);

      alert("Kas/rekening berhasil ditambahkan.");
    }

    showModal.value = false;
    resetForm();

    await loadAccounts(pagination.value.current_page);
  } catch (error: any) {
    console.error("Gagal menyimpan kas/rekening:", error);

    const errors = error?.response?.data?.errors;

    if (errors) {
      const firstError = Object.values(errors)[0];

      if (Array.isArray(firstError)) {
        alert(String(firstError[0]));
        return;
      }
    }

    alert(
      error?.response?.data?.message ||
        "Gagal menyimpan kas/rekening."
    );
  } finally {
    saving.value = false;
  }
}

function openStatusModal(account: FinanceAccount) {
  selectedAccount.value = account;
  showStatusModal.value = true;
}

function closeStatusModal() {
  if (statusLoading.value) return;

  showStatusModal.value = false;
  selectedAccount.value = null;
}

async function toggleStatus() {
  if (!selectedAccount.value) return;

  statusLoading.value = true;

  try {
    await api.patch(
      `/finance/accounts/${selectedAccount.value.id}/toggle`
    );

    alert(
      selectedAccount.value.is_active
        ? "Kas/rekening berhasil dinonaktifkan."
        : "Kas/rekening berhasil diaktifkan."
    );

    closeStatusModal();

    await loadAccounts(pagination.value.current_page);
  } catch (error: any) {
    console.error("Gagal mengubah status:", error);

    alert(
      error?.response?.data?.message ||
        "Gagal mengubah status kas/rekening."
    );
  } finally {
    statusLoading.value = false;
  }
}

function goToPage(page: number) {
  if (
    page < 1 ||
    page > pagination.value.last_page ||
    loading.value
  ) {
    return;
  }

  loadAccounts(page);
}

function clearSearch() {
  search.value = "";
  loadAccounts(1);
}

function handleSearch() {
  loadAccounts(1);
}

function getAccountIcon(type: string) {
  if (type === "cash") {
    return Wallet;
  }

  if (type === "bank") {
    return Landmark;
  }

  return Smartphone;
}

function getAccountIconClass(type: string) {
  if (type === "cash") {
    return "bg-emerald-50 text-emerald-600";
  }

  if (type === "bank") {
    return "bg-blue-50 text-blue-600";
  }

  return "bg-violet-50 text-violet-600";
}

onMounted(async () => {
  await Promise.all([
    loadAccounts(),
    loadAreas(),
  ]);
});
</script>

<template>
  <div class="space-y-6">
    <!-- HEADER -->
    <div class="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
      <div>
        <div class="flex items-center gap-3">
          <div
            class="flex h-11 w-11 items-center justify-center rounded-xl bg-slate-100 text-slate-700"
          >
            <WalletCards :size="22" />
          </div>

          <div>
            <h1 class="text-xl font-semibold text-slate-800">
              Kas & Rekening
            </h1>

            <p class="mt-1 text-sm text-slate-500">
              Kelola kas, rekening bank, dan e-wallet perusahaan.
            </p>
          </div>
        </div>
      </div>

      <BaseButton
        variant="primary"
        @click="openCreateModal"
      >
        <Plus :size="17" />
        Tambah Kas / Rekening
      </BaseButton>
    </div>

    <!-- FILTER -->
    <div class="rounded-xl border border-slate-200 bg-white p-4">
      <div class="grid grid-cols-1 gap-3 lg:grid-cols-4">
        <div class="lg:col-span-2">
          <label class="mb-1.5 block text-sm font-medium text-slate-700">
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
              placeholder="Cari kode, nama, bank, atau nomor rekening..."
              class="h-10 w-full rounded-lg border border-slate-200 bg-white pl-10 pr-10 text-sm text-slate-700 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              @keyup.enter="handleSearch"
            />

            <button
              v-if="search"
              type="button"
              class="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
              @click="clearSearch"
            >
              <X :size="16" />
            </button>
          </div>
        </div>

        <BaseSelect
          v-model="accountTypeFilter"
          label="Jenis"
          :options="filterTypeOptions"
          placeholder=""
          @update:model-value="loadAccounts(1)"
        />

        <div class="flex items-end">
          <label
            class="flex h-10 w-full cursor-pointer items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-600"
          >
            <input
              v-model="activeOnly"
              type="checkbox"
              class="h-4 w-4 rounded border-slate-300 text-slate-800 focus:ring-slate-300"
              @change="loadAccounts(1)"
            />

            Hanya yang aktif
          </label>
        </div>
      </div>
    </div>

    <!-- SUMMARY -->
    <div class="grid grid-cols-1 gap-4 sm:grid-cols-3">
      <div class="rounded-xl border border-slate-200 bg-white p-4">
        <div class="flex items-center justify-between">
          <div>
            <p class="text-xs font-medium uppercase tracking-wide text-slate-400">
              Total Akun
            </p>

            <p class="mt-2 text-2xl font-semibold text-slate-800">
              {{ pagination.total }}
            </p>
          </div>

          <div class="flex h-10 w-10 items-center justify-center rounded-lg bg-slate-100 text-slate-600">
            <WalletCards :size="19" />
          </div>
        </div>
      </div>

      <div class="rounded-xl border border-slate-200 bg-white p-4">
        <div class="flex items-center justify-between">
          <div>
            <p class="text-xs font-medium uppercase tracking-wide text-slate-400">
              Aktif
            </p>

            <p class="mt-2 text-2xl font-semibold text-emerald-600">
              {{
                accounts.filter((account) => account.is_active).length
              }}
            </p>
          </div>

          <div class="flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
            <Power :size="19" />
          </div>
        </div>
      </div>

      <div class="rounded-xl border border-slate-200 bg-white p-4">
        <div class="flex items-center justify-between">
          <div>
            <p class="text-xs font-medium uppercase tracking-wide text-slate-400">
              Saldo Awal
            </p>

            <p class="mt-2 text-xl font-semibold text-slate-800">
              {{
                formatCurrency(
                  accounts.reduce(
                    (total, account) =>
                      total + Number(account.opening_balance || 0),
                    0
                  )
                )
              }}
            </p>
          </div>

          <div class="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
            <Wallet :size="19" />
          </div>
        </div>
      </div>
    </div>

    <!-- TABLE -->
    <div class="overflow-hidden rounded-xl border border-slate-200 bg-white">
      <div class="flex items-center justify-between border-b border-slate-100 px-5 py-4">
        <div>
          <h2 class="text-sm font-semibold text-slate-800">
            Daftar Kas & Rekening
          </h2>

          <p class="mt-1 text-xs text-slate-500">
            Data sumber dana perusahaan.
          </p>
        </div>

        <button
          type="button"
          :disabled="loading"
          class="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-500 transition hover:bg-slate-50 disabled:opacity-50"
          title="Refresh"
          @click="loadAccounts(pagination.current_page)"
        >
          <RefreshCw
            :size="16"
            :class="{ 'animate-spin': loading }"
          />
        </button>
      </div>

      <div class="overflow-x-auto">
        <table class="min-w-full">
          <thead>
            <tr class="border-b border-slate-100 bg-slate-50">
              <th class="px-5 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                Akun
              </th>

              <th class="px-5 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                Jenis
              </th>

              <th class="px-5 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                Bank / Provider
              </th>

              <th class="px-5 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                Nomor
              </th>

              <th class="px-5 py-3 text-right text-xs font-semibold uppercase tracking-wide text-slate-500">
                Saldo Awal
              </th>

              <th class="px-5 py-3 text-center text-xs font-semibold uppercase tracking-wide text-slate-500">
                Status
              </th>

              <th class="px-5 py-3 text-center text-xs font-semibold uppercase tracking-wide text-slate-500">
                Aksi
              </th>
            </tr>
          </thead>

          <tbody>
            <!-- LOADING -->
            <tr v-if="loading">
              <td
                colspan="7"
                class="px-5 py-12 text-center"
              >
                <div class="flex flex-col items-center justify-center gap-3">
                  <div
                    class="h-7 w-7 animate-spin rounded-full border-2 border-slate-300 border-t-slate-700"
                  />

                  <p class="text-sm text-slate-500">
                    Memuat data...
                  </p>
                </div>
              </td>
            </tr>

            <!-- EMPTY -->
            <tr v-else-if="accounts.length === 0">
              <td
                colspan="7"
                class="px-5 py-12 text-center"
              >
                <div class="flex flex-col items-center justify-center">
                  <div
                    class="flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-400"
                  >
                    <WalletCards :size="21" />
                  </div>

                  <p class="mt-3 text-sm font-medium text-slate-700">
                    Belum ada kas atau rekening
                  </p>

                  <p class="mt-1 text-xs text-slate-500">
                    Tambahkan kas, rekening bank, atau e-wallet.
                  </p>
                </div>
              </td>
            </tr>

            <!-- DATA -->
            <tr
              v-for="account in accounts"
              :key="account.id"
              class="border-b border-slate-100 transition last:border-0 hover:bg-slate-50/70"
            >
              <!-- AKUN -->
              <td class="px-5 py-4">
                <div class="flex items-center gap-3">
                  <div
                    class="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg"
                    :class="getAccountIconClass(account.account_type)"
                  >
                    <component
                      :is="getAccountIcon(account.account_type)"
                      :size="18"
                    />
                  </div>

                  <div>
                    <p class="text-sm font-semibold text-slate-800">
                      {{ account.name }}
                    </p>

                    <p class="mt-0.5 text-xs text-slate-500">
                      {{ account.code }}
                    </p>

                    <p
                      v-if="account.area?.name"
                      class="mt-0.5 text-xs text-slate-400"
                    >
                      {{ account.area.name }}
                    </p>
                  </div>
                </div>
              </td>

              <!-- JENIS -->
              <td class="px-5 py-4">
                <span
                  class="inline-flex rounded-full px-2.5 py-1 text-xs font-medium"
                  :class="{
                    'bg-emerald-50 text-emerald-700':
                      account.account_type === 'cash',

                    'bg-blue-50 text-blue-700':
                      account.account_type === 'bank',

                    'bg-violet-50 text-violet-700':
                      account.account_type === 'ewallet',
                  }"
                >
                  {{ accountTypeLabel(account.account_type) }}
                </span>
              </td>

              <!-- BANK / PROVIDER -->
              <td class="px-5 py-4">
                <p class="text-sm text-slate-700">
                  {{ account.bank_name || "-" }}
                </p>

                <p
                  v-if="account.account_holder"
                  class="mt-0.5 text-xs text-slate-400"
                >
                  {{ account.account_holder }}
                </p>
              </td>

              <!-- NOMOR -->
              <td class="px-5 py-4">
                <p class="font-mono text-sm text-slate-700">
                  {{ account.account_number || "-" }}
                </p>
              </td>

              <!-- SALDO -->
              <td class="px-5 py-4 text-right">
                <p class="text-sm font-semibold text-slate-800">
                  {{ formatCurrency(account.opening_balance) }}
                </p>
              </td>

              <!-- STATUS -->
              <td class="px-5 py-4 text-center">
                <span
                  class="inline-flex rounded-full px-2.5 py-1 text-xs font-medium"
                  :class="
                    account.is_active
                      ? 'bg-emerald-50 text-emerald-700'
                      : 'bg-slate-100 text-slate-500'
                  "
                >
                  {{ account.is_active ? "Aktif" : "Nonaktif" }}
                </span>
              </td>

              <!-- AKSI -->
              <td class="px-5 py-4">
                <div class="flex items-center justify-center gap-2">
                  <BaseActionButton
                    variant="primary"
                    title="Edit"
                    @click="openEditModal(account)"
                  >
                    <Pencil :size="15" />
                  </BaseActionButton>

                  <BaseActionButton
                    :variant="
                      account.is_active
                        ? 'danger'
                        : 'success'
                    "
                    :title="
                      account.is_active
                        ? 'Nonaktifkan'
                        : 'Aktifkan'
                    "
                    @click="openStatusModal(account)"
                  >
                    <Power :size="15" />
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
        class="flex flex-col gap-3 border-t border-slate-100 px-5 py-4 sm:flex-row sm:items-center sm:justify-between"
      >
        <p class="text-xs text-slate-500">
          Menampilkan
          <span class="font-medium text-slate-700">
            {{ accounts.length }}
          </span>
          data dari
          <span class="font-medium text-slate-700">
            {{ pagination.total }}
          </span>
        </p>

        <div class="flex items-center gap-1">
          <button
            type="button"
            :disabled="
              pagination.current_page <= 1 || loading
            "
            class="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
            @click="goToPage(pagination.current_page - 1)"
          >
            Sebelumnya
          </button>

          <span class="px-3 text-xs text-slate-500">
            {{ pagination.current_page }}
            /
            {{ pagination.last_page }}
          </span>

          <button
            type="button"
            :disabled="
              pagination.current_page >= pagination.last_page ||
              loading
            "
            class="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
            @click="goToPage(pagination.current_page + 1)"
          >
            Berikutnya
          </button>
        </div>
      </div>
    </div>

    <!-- FORM MODAL -->
    <div
      v-if="showModal"
      class="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4 py-6"
      @click.self="closeModal"
    >
      <div
        class="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-xl bg-white shadow-xl"
      >
        <!-- MODAL HEADER -->
        <div class="flex items-center justify-between border-b border-slate-100 px-6 py-5">
          <div>
            <h2 class="text-lg font-semibold text-slate-800">
              {{ modalTitle }}
            </h2>

            <p class="mt-1 text-xs text-slate-500">
              Masukkan informasi kas atau rekening perusahaan.
            </p>
          </div>

          <button
            type="button"
            :disabled="saving"
            class="flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700 disabled:opacity-40"
            @click="closeModal"
          >
            <X :size="18" />
          </button>
        </div>

        <!-- FORM -->
        <div class="space-y-5 px-6 py-6">
          <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <!-- KODE -->
            <div>
              <label class="mb-1.5 block text-sm font-medium text-slate-700">
                Kode
                <span class="text-red-500">*</span>
              </label>

              <input
                v-model="form.code"
                type="text"
                placeholder="Contoh: BCA-001"
                maxlength="30"
                class="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm uppercase text-slate-700 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              />
            </div>

            <!-- NAMA -->
            <div>
              <label class="mb-1.5 block text-sm font-medium text-slate-700">
                Nama
                <span class="text-red-500">*</span>
              </label>

              <input
                v-model="form.name"
                type="text"
                placeholder="Contoh: BCA Operasional"
                maxlength="150"
                class="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-700 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              />
            </div>
          </div>

          <!-- JENIS -->
          <BaseSelect
            :model-value="form.account_type"
            label="Jenis"
            :options="accountTypeOptions"
            placeholder=""
            @update:model-value="handleAccountTypeChange"
          />

          <!-- AREA -->
          <BaseSelect
            v-model="form.area_id"
            label="Area"
            :options="formAreaOptions"
            placeholder=""
            :disabled="loadingAreas"
          />

          <!-- BANK / PROVIDER -->
          <div
            v-if="form.account_type !== 'cash'"
            class="grid grid-cols-1 gap-4 sm:grid-cols-2"
          >
            <div>
              <label class="mb-1.5 block text-sm font-medium text-slate-700">
                {{ providerLabel }}
              </label>

              <input
                v-model="form.bank_name"
                type="text"
                :placeholder="
                  form.account_type === 'ewallet'
                    ? 'Contoh: DANA'
                    : 'Contoh: BCA'
                "
                maxlength="100"
                class="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-700 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              />
            </div>

            <div>
              <label class="mb-1.5 block text-sm font-medium text-slate-700">
                {{ accountNumberLabel }}
              </label>

              <input
                v-model="form.account_number"
                type="text"
                :placeholder="
                  form.account_type === 'ewallet'
                    ? 'Contoh: 081234567890'
                    : 'Contoh: 1234567890'
                "
                maxlength="100"
                class="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-700 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              />
            </div>
          </div>

          <!-- PEMILIK -->
          <div v-if="form.account_type !== 'cash'">
            <label class="mb-1.5 block text-sm font-medium text-slate-700">
              Nama Pemilik
            </label>

            <input
              v-model="form.account_holder"
              type="text"
              placeholder="Contoh: Home Custom Indonesia"
              maxlength="150"
              class="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-700 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            />
          </div>

          <!-- SALDO AWAL -->
          <div>
            <label class="mb-1.5 block text-sm font-medium text-slate-700">
              Saldo Awal
            </label>

            <div class="relative">
              <span
                class="absolute left-3 top-1/2 -translate-y-1/2 text-sm font-medium text-slate-400"
              >
                Rp
              </span>

              <input
                :value="form.opening_balance"
                type="text"
                inputmode="numeric"
                placeholder="0"
                class="h-10 w-full rounded-lg border border-slate-200 bg-white pl-10 pr-3 text-sm text-slate-700 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                @input="handleOpeningBalanceInput"
              />
            </div>

            <p class="mt-1 text-xs text-slate-400">
              Saldo awal saat akun pertama kali dibuat.
            </p>
          </div>

          <!-- CATATAN -->
          <div>
            <label class="mb-1.5 block text-sm font-medium text-slate-700">
              Catatan
            </label>

            <textarea
              v-model="form.notes"
              rows="3"
              placeholder="Catatan tambahan..."
              class="w-full resize-none rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            />
          </div>
        </div>

        <!-- MODAL FOOTER -->
        <div class="flex items-center justify-end gap-2 border-t border-slate-100 px-6 py-4">
          <BaseButton
            variant="outline"
            :disabled="saving"
            @click="closeModal"
          >
            Batal
          </BaseButton>

          <BaseButton
            variant="primary"
            :loading="saving"
            @click="saveAccount"
          >
            {{ isEditing ? "Simpan Perubahan" : "Simpan" }}
          </BaseButton>
        </div>
      </div>
    </div>

    <!-- STATUS MODAL -->
    <BaseDeleteModal
      :show="showStatusModal"
      :loading="statusLoading"
      :title="
        selectedAccount?.is_active
          ? 'Nonaktifkan Kas / Rekening'
          : 'Aktifkan Kas / Rekening'
      "
      :description="
        selectedAccount?.is_active
          ? 'Apakah Anda yakin ingin menonaktifkan kas/rekening berikut?'
          : 'Apakah Anda yakin ingin mengaktifkan kembali kas/rekening berikut?'
      "
      :item-name="selectedAccount?.name || ''"
      :item-code="selectedAccount?.code || ''"
      :confirm-text="
        selectedAccount?.is_active
          ? 'Nonaktifkan'
          : 'Aktifkan'
      "
      @close="closeStatusModal"
      @confirm="toggleStatus"
    />
  </div>
</template>