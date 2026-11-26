
<script setup lang="ts">
import { ref, computed, onMounted } from "vue";
import api from "@/services/api";
import {
  Plus,
  Search,
  RefreshCw,
  ArrowDownCircle,
  ArrowUpCircle,
  Wallet,
  X,
  FileText,
  CheckCircle2,
  Ban,
  CalendarDays,
} from "lucide-vue-next";

type TransactionType = "income" | "expense";
type TransactionStatus = "draft" | "posted" | "cancelled";

interface Account {
  id: number;
  code: string;
  name: string;
  account_type: string;
  is_active: boolean;
}

interface Category {
  id: number;
  code: string;
  name: string;
  type: TransactionType;
  is_active: boolean;
}

interface Transaction {
  id: number;
  transaction_number: string;
  transaction_date: string;
  type: TransactionType;
  amount: number;
  description: string;
  reference_number: string | null;
  status: TransactionStatus;
  account?: { id?: number; name: string } | string | null;
  category?: { id?: number; name: string } | string | null;
}

const loading = ref(false);
const saving = ref(false);
const actionLoading = ref<number | null>(null);
const error = ref("");
const success = ref("");

const transactions = ref<Transaction[]>([]);
const accounts = ref<Account[]>([]);
const categories = ref<Category[]>([]);

const search = ref("");
const typeFilter = ref("all");
const statusFilter = ref("all");
const dateFrom = ref("");
const dateTo = ref("");

const showForm = ref(false);
const formType = ref<TransactionType>("expense");

const form = ref({
  transaction_date: new Date().toISOString().slice(0, 10),
  amount: "",
  finance_account_id: "",
  finance_category_id: "",
  description: "",
  reference_number: "",
});

const filteredCategories = computed(() =>
  categories.value.filter(
    (item) => item.type === formType.value && item.is_active
  )
);

const filteredTransactions = computed(() => {
  const keyword = search.value.toLowerCase().trim();

  return transactions.value.filter((item) => {
    const matchesSearch =
      !keyword ||
      item.transaction_number?.toLowerCase().includes(keyword) ||
      item.description?.toLowerCase().includes(keyword) ||
      item.reference_number?.toLowerCase().includes(keyword);

    const matchesType =
      typeFilter.value === "all" || item.type === typeFilter.value;

    const matchesStatus =
      statusFilter.value === "all" || item.status === statusFilter.value;

    const matchesFrom =
      !dateFrom.value || item.transaction_date >= dateFrom.value;

    const matchesTo =
      !dateTo.value || item.transaction_date <= dateTo.value;

    return (
      matchesSearch &&
      matchesType &&
      matchesStatus &&
      matchesFrom &&
      matchesTo
    );
  });
});

const summary = computed(() => {
  const posted = transactions.value.filter(
    (item) => item.status === "posted"
  );

  return {
    income: posted
      .filter((item) => item.type === "income")
      .reduce((sum, item) => sum + Number(item.amount), 0),

    expense: posted
      .filter((item) => item.type === "expense")
      .reduce((sum, item) => sum + Number(item.amount), 0),

    draft: transactions.value.filter(
      (item) => item.status === "draft"
    ).length,
  };
});

function unwrapRows(response: any): any[] {
  let value = response?.data;

  if (value?.data !== undefined) {
    value = value.data;
  }

  if (Array.isArray(value)) return value;

  if (Array.isArray(value?.data)) return value.data;

  return [];
}

function currency(value: number) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(value);
}

function formatDate(value: string) {
  if (!value) return "-";

  const date = new Date(`${value.slice(0, 10)}T00:00:00`);

  if (Number.isNaN(date.getTime())) return value;

  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(date);
}

function accountName(item: Transaction) {
  if (typeof item.account === "string") return item.account;
  return item.account?.name ?? "-";
}

function categoryName(item: Transaction) {
  if (typeof item.category === "string") return item.category;
  return item.category?.name ?? "-";
}

function statusLabel(status: string) {
  const labels: Record<string, string> = {
    draft: "Draft",
    posted: "Posted",
    cancelled: "Dibatalkan",
  };

  return labels[status] ?? status;
}

function clearMessages() {
  error.value = "";
  success.value = "";
}

async function loadData() {
  loading.value = true;
  clearMessages();

  try {
    const [transactionResponse, accountResponse, categoryResponse] =
      await Promise.all([
        api.get("/finance/transactions"),
        api.get("/finance/accounts"),
        api.get("/finance/categories"),
      ]);

    transactions.value = unwrapRows(transactionResponse);
    accounts.value = unwrapRows(accountResponse);
    categories.value = unwrapRows(categoryResponse);
  } catch (err: any) {
    console.error("Finance cashflow error:", err);

    error.value =
      err.response?.data?.message ??
      "Gagal mengambil data Finance. Periksa koneksi API dan hak akses.";
  } finally {
    loading.value = false;
  }
}

function openForm(type: TransactionType) {
  clearMessages();

  formType.value = type;

  form.value = {
    transaction_date: new Date().toISOString().slice(0, 10),
    amount: "",
    finance_account_id: "",
    finance_category_id: "",
    description: "",
    reference_number: "",
  };

  showForm.value = true;
}

async function saveTransaction() {
  clearMessages();

  if (
    !form.value.transaction_date ||
    !form.value.amount ||
    !form.value.finance_account_id ||
    !form.value.finance_category_id ||
    !form.value.description.trim()
  ) {
    error.value = "Lengkapi seluruh kolom wajib sebelum menyimpan.";
    return;
  }

  const amount = Number(form.value.amount);

  if (!Number.isFinite(amount) || amount <= 0) {
    error.value = "Nominal transaksi harus lebih besar dari nol.";
    return;
  }

  saving.value = true;

  try {
    await api.post("/finance/transactions", {
      type: formType.value,
      transaction_date: form.value.transaction_date,
      amount,
      finance_account_id: Number(form.value.finance_account_id),
      finance_category_id: Number(form.value.finance_category_id),
      description: form.value.description.trim(),
      reference_number: form.value.reference_number.trim() || null,
    });

    showForm.value = false;
    success.value = "Transaksi berhasil disimpan sebagai pengajuan.";
    await loadData();
  } catch (err: any) {
    error.value =
      err.response?.data?.message ??
      "Transaksi gagal disimpan. Periksa kembali data yang dimasukkan.";

    const validationErrors = err.response?.data?.errors;

    if (validationErrors) {
      error.value = Object.values(validationErrors)
        .flat()
        .join(" ");
    }
  } finally {
    saving.value = false;
  }
}

async function postTransaction(item: Transaction) {
  if (!window.confirm(
    `Posting transaksi ${item.transaction_number}? Transaksi akan masuk ke pembukuan.`
  )) return;

  clearMessages();
  actionLoading.value = item.id;

  try {
    await api.post(
      `/finance/transactions/${item.id}/post`
    );

    success.value = "Transaksi berhasil diposting.";
    await loadData();
  } catch (err: any) {
    error.value =
      err.response?.data?.message ??
      "Transaksi gagal diposting.";
  } finally {
    actionLoading.value = null;
  }
}

async function cancelTransaction(item: Transaction) {
  if (!window.confirm(
    `Batalkan transaksi ${item.transaction_number}?`
  )) return;

  clearMessages();
  actionLoading.value = item.id;

  try {
    await api.post(
      `/finance/transactions/${item.id}/cancel`
    );

    success.value = "Transaksi berhasil dibatalkan.";
    await loadData();
  } catch (err: any) {
    error.value =
      err.response?.data?.message ??
      "Transaksi gagal dibatalkan.";
  } finally {
    actionLoading.value = null;
  }
}

onMounted(loadData);
</script>

<template>
  <main class="min-h-full space-y-6 bg-slate-50 pb-8">

    <!-- HEADER -->
    <header class="flex flex-wrap items-center justify-between gap-4">
      <div>
        <p class="text-xs font-medium tracking-wide text-slate-400">
          FINANCE / KAS & PENGELUARAN
        </p>

        <h1 class="mt-2 text-2xl font-semibold text-slate-900">
          Kas & Pengeluaran
        </h1>

        <p class="mt-1 text-sm text-slate-500">
          Pencatatan dan pengendalian transaksi keuangan perusahaan.
        </p>
      </div>

      <div class="flex flex-wrap gap-2">
        <button
          @click="loadData"
          :disabled="loading"
          class="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-600 hover:bg-slate-100 disabled:opacity-50"
        >
          <RefreshCw :size="15" :class="{ 'animate-spin': loading }" />
          Refresh
        </button>

        <button
          @click="openForm('income')"
          class="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-3 py-2 text-sm font-medium text-white hover:bg-emerald-700"
        >
          <ArrowDownCircle :size="16" />
          Pemasukan
        </button>

        <button
          @click="openForm('expense')"
          class="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-3 py-2 text-sm font-medium text-white hover:bg-blue-700"
        >
          <Plus :size="16" />
          Pengeluaran
        </button>
      </div>
    </header>

    <!-- ALERT -->
    <div
      v-if="error"
      class="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
    >
      {{ error }}
    </div>

    <div
      v-if="success"
      class="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700"
    >
      {{ success }}
    </div>

    <!-- SUMMARY -->
    <section class="grid grid-cols-1 gap-3 sm:grid-cols-3">
      <div class="rounded-xl border border-slate-200 bg-white p-5">
        <div class="flex items-center justify-between">
          <span class="text-sm text-slate-500">Total Pemasukan</span>
          <ArrowDownCircle :size="19" class="text-emerald-600" />
        </div>

        <p class="mt-4 text-xl font-semibold text-emerald-700">
          {{ loading ? "..." : currency(summary.income) }}
        </p>

        <p class="mt-1 text-xs text-slate-400">
          Transaksi berstatus posted
        </p>
      </div>

      <div class="rounded-xl border border-slate-200 bg-white p-5">
        <div class="flex items-center justify-between">
          <span class="text-sm text-slate-500">Total Pengeluaran</span>
          <ArrowUpCircle :size="19" class="text-red-500" />
        </div>

        <p class="mt-4 text-xl font-semibold text-red-600">
          {{ loading ? "..." : currency(summary.expense) }}
        </p>

        <p class="mt-1 text-xs text-slate-400">
          Transaksi berstatus posted
        </p>
      </div>

      <div class="rounded-xl border border-slate-200 bg-white p-5">
        <div class="flex items-center justify-between">
          <span class="text-sm text-slate-500">Draft Menunggu Posting</span>
          <FileText :size="19" class="text-amber-600" />
        </div>

        <p class="mt-4 text-xl font-semibold text-slate-900">
          {{ loading ? "..." : summary.draft }}
        </p>

        <p class="mt-1 text-xs text-slate-400">
          Belum masuk pembukuan final
        </p>
      </div>
    </section>

    <!-- FILTER -->
    <section class="rounded-xl border border-slate-200 bg-white p-4">
      <div class="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-5">

        <div class="relative xl:col-span-2">
          <Search
            :size="17"
            class="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
          />
          <input
            v-model="search"
            type="text"
            placeholder="Cari nomor transaksi atau keterangan..."
            class="w-full rounded-lg border border-slate-200 py-2.5 pl-10 pr-3 text-sm outline-none focus:border-blue-400"
          />
        </div>

        <select
          v-model="typeFilter"
          class="rounded-lg border border-slate-200 px-3 py-2.5 text-sm text-slate-600 outline-none focus:border-blue-400"
        >
          <option value="all">Semua Jenis</option>
          <option value="income">Pemasukan</option>
          <option value="expense">Pengeluaran</option>
        </select>

        <select
          v-model="statusFilter"
          class="rounded-lg border border-slate-200 px-3 py-2.5 text-sm text-slate-600 outline-none focus:border-blue-400"
        >
          <option value="all">Semua Status</option>
          <option value="draft">Draft</option>
          <option value="posted">Posted</option>
          <option value="cancelled">Dibatalkan</option>
        </select>

        <button
          @click="search = ''; typeFilter = 'all'; statusFilter = 'all'; dateFrom = ''; dateTo = ''"
          class="rounded-lg border border-slate-200 px-3 py-2.5 text-sm text-slate-600 hover:bg-slate-50"
        >
          Reset Filter
        </button>
      </div>

      <div class="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
        <label class="flex items-center gap-2 text-xs text-slate-500">
          <CalendarDays :size="15" />
          Dari tanggal
          <input
            v-model="dateFrom"
            type="date"
            class="ml-auto rounded-md border border-slate-200 px-2 py-1.5 text-xs"
          />
        </label>

        <label class="flex items-center gap-2 text-xs text-slate-500">
          <CalendarDays :size="15" />
          Sampai tanggal
          <input
            v-model="dateTo"
            type="date"
            class="ml-auto rounded-md border border-slate-200 px-2 py-1.5 text-xs"
          />
        </label>
      </div>
    </section>

    <!-- TRANSACTION TABLE -->
    <section class="overflow-hidden rounded-xl border border-slate-200 bg-white">
      <div class="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-5 py-4">
        <div>
          <h2 class="text-sm font-semibold text-slate-800">
            Daftar Transaksi
          </h2>
          <p class="mt-1 text-xs text-slate-400">
            {{ filteredTransactions.length }} transaksi ditemukan
          </p>
        </div>
      </div>

      <div
        v-if="loading"
        class="p-10 text-center text-sm text-slate-400"
      >
        Memuat data transaksi...
      </div>

      <div
        v-else-if="filteredTransactions.length === 0"
        class="p-12 text-center"
      >
        <Wallet :size="30" class="mx-auto text-slate-300" />
        <p class="mt-3 text-sm font-medium text-slate-600">
          Belum ada transaksi
        </p>
        <p class="mt-1 text-xs text-slate-400">
          Tambahkan pemasukan atau pengeluaran untuk mulai mencatat.
        </p>
      </div>

      <div v-else class="overflow-x-auto">
        <table class="w-full min-w-[1000px] text-left">
          <thead class="bg-slate-50">
            <tr class="text-xs text-slate-500">
              <th class="px-5 py-3 font-medium">Tanggal</th>
              <th class="px-5 py-3 font-medium">Nomor Transaksi</th>
              <th class="px-5 py-3 font-medium">Keterangan</th>
              <th class="px-5 py-3 font-medium">Akun</th>
              <th class="px-5 py-3 font-medium">Kategori</th>
              <th class="px-5 py-3 text-right font-medium">Nominal</th>
              <th class="px-5 py-3 text-center font-medium">Status</th>
              <th class="px-5 py-3 text-center font-medium">Aksi</th>
            </tr>
          </thead>

          <tbody class="divide-y divide-slate-100">
            <tr
              v-for="item in filteredTransactions"
              :key="item.id"
              class="hover:bg-slate-50"
            >
              <td class="whitespace-nowrap px-5 py-4 text-xs text-slate-500">
                {{ formatDate(item.transaction_date) }}
              </td>

              <td class="whitespace-nowrap px-5 py-4 text-xs font-medium text-slate-700">
                {{ item.transaction_number }}
              </td>

              <td class="max-w-[230px] px-5 py-4">
                <p class="truncate text-sm text-slate-700">
                  {{ item.description }}
                </p>
                <p
                  v-if="item.reference_number"
                  class="mt-1 text-xs text-slate-400"
                >
                  Ref: {{ item.reference_number }}
                </p>
              </td>

              <td class="px-5 py-4 text-xs text-slate-600">
                {{ accountName(item) }}
              </td>

              <td class="px-5 py-4 text-xs text-slate-600">
                {{ categoryName(item) }}
              </td>

              <td
                class="whitespace-nowrap px-5 py-4 text-right text-sm font-semibold"
                :class="item.type === 'income' ? 'text-emerald-700' : 'text-red-600'"
              >
                {{ item.type === "income" ? "+" : "-" }}
                {{ currency(Number(item.amount)) }}
              </td>

              <td class="px-5 py-4 text-center">
                <span
                  class="inline-flex rounded-md px-2.5 py-1 text-xs font-medium"
                  :class="{
                    'bg-amber-50 text-amber-700': item.status === 'draft',
                    'bg-emerald-50 text-emerald-700': item.status === 'posted',
                    'bg-red-50 text-red-700': item.status === 'cancelled',
                  }"
                >
                  {{ statusLabel(item.status) }}
                </span>
              </td>

              <td class="px-5 py-4">
                <div class="flex items-center justify-center gap-2">
                  <button
                    v-if="item.status === 'draft'"
                    @click="postTransaction(item)"
                    :disabled="actionLoading === item.id"
                    title="Posting transaksi"
                    class="rounded-md p-2 text-emerald-700 hover:bg-emerald-50 disabled:opacity-50"
                  >
                    <CheckCircle2 :size="17" />
                  </button>

                  <button
                    v-if="item.status === 'draft'"
                    @click="cancelTransaction(item)"
                    :disabled="actionLoading === item.id"
                    title="Batalkan transaksi"
                    class="rounded-md p-2 text-red-600 hover:bg-red-50 disabled:opacity-50"
                  >
                    <Ban :size="17" />
                  </button>

                  <span
                    v-if="item.status !== 'draft'"
                    class="text-xs text-slate-400"
                  >
                    Tidak ada aksi
                  </span>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <!-- FORM MODAL -->
    <div
      v-if="showForm"
      class="fixed inset-0 z-[70] flex items-center justify-center overflow-y-auto bg-slate-900/40 p-4"
      @click.self="showForm = false"
    >
      <div class="my-auto w-full max-w-xl rounded-xl bg-white shadow-xl">

        <div class="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <div>
            <h2 class="text-lg font-semibold text-slate-900">
              {{ formType === "income" ? "Tambah Pemasukan" : "Tambah Pengeluaran" }}
            </h2>
            <p class="mt-1 text-xs text-slate-400">
              Isi data transaksi dengan benar.
            </p>
          </div>

          <button
            @click="showForm = false"
            class="rounded-lg p-2 text-slate-400 hover:bg-slate-100"
          >
            <X :size="19" />
          </button>
        </div>

        <form @submit.prevent="saveTransaction" class="space-y-4 p-6">

          <div>
            <label class="mb-2 block text-sm font-medium text-slate-700">
              Jenis Transaksi
            </label>

            <div class="grid grid-cols-2 gap-2">
              <button
                type="button"
                @click="formType = 'income'; form.finance_category_id = ''"
                class="rounded-lg border px-3 py-3 text-sm font-medium"
                :class="formType === 'income'
                  ? 'border-emerald-500 bg-emerald-50 text-emerald-700'
                  : 'border-slate-200 text-slate-500'"
              >
                <ArrowDownCircle :size="17" class="mr-2 inline" />
                Pemasukan
              </button>

              <button
                type="button"
                @click="formType = 'expense'; form.finance_category_id = ''"
                class="rounded-lg border px-3 py-3 text-sm font-medium"
                :class="formType === 'expense'
                  ? 'border-blue-500 bg-blue-50 text-blue-700'
                  : 'border-slate-200 text-slate-500'"
              >
                <ArrowUpCircle :size="17" class="mr-2 inline" />
                Pengeluaran
              </button>
            </div>
          </div>

          <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label class="mb-1.5 block text-sm font-medium text-slate-700">
                Tanggal Transaksi *
              </label>
              <input
                v-model="form.transaction_date"
                type="date"
                required
                class="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-blue-400"
              />
            </div>

            <div>
              <label class="mb-1.5 block text-sm font-medium text-slate-700">
                Nominal *
              </label>
              <input
                v-model="form.amount"
                type="number"
                min="1"
                step="0.01"
                required
                placeholder="Contoh: 500000"
                class="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-blue-400"
              />
            </div>
          </div>

          <div>
            <label class="mb-1.5 block text-sm font-medium text-slate-700">
              Akun Kas / Bank *
            </label>

            <select
              v-model="form.finance_account_id"
              required
              class="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-blue-400"
            >
              <option value="">Pilih akun</option>
              <option
                v-for="account in accounts.filter(item => item.is_active)"
                :key="account.id"
                :value="String(account.id)"
              >
                {{ account.name }} ({{ account.account_type === "bank" ? "Bank" : "Kas" }})
              </option>
            </select>

            <p
              v-if="accounts.length === 0"
              class="mt-1 text-xs text-amber-600"
            >
              Belum ada akun aktif. Tambahkan akun Finance terlebih dahulu.
            </p>
          </div>

          <div>
            <label class="mb-1.5 block text-sm font-medium text-slate-700">
              Kategori *
            </label>

            <select
              v-model="form.finance_category_id"
              required
              class="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-blue-400"
            >
              <option value="">Pilih kategori</option>
              <option
                v-for="category in filteredCategories"
                :key="category.id"
                :value="String(category.id)"
              >
                {{ category.name }}
              </option>
            </select>

            <p
              v-if="filteredCategories.length === 0"
              class="mt-1 text-xs text-amber-600"
            >
              Belum ada kategori aktif untuk jenis transaksi ini.
            </p>
          </div>

          <div>
            <label class="mb-1.5 block text-sm font-medium text-slate-700">
              Keterangan *
            </label>
            <textarea
              v-model="form.description"
              rows="3"
              maxlength="255"
              required
              placeholder="Tuliskan tujuan atau keterangan transaksi..."
              class="w-full resize-none rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-blue-400"
            ></textarea>
          </div>

          <div>
            <label class="mb-1.5 block text-sm font-medium text-slate-700">
              Nomor Referensi
            </label>
            <input
              v-model="form.reference_number"
              type="text"
              maxlength="100"
              placeholder="Opsional"
              class="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-blue-400"
            />
          </div>

          <div class="rounded-lg bg-amber-50 p-3 text-xs leading-5 text-amber-800">
            Transaksi baru akan mengikuti status awal dari backend. Pastikan data benar sebelum melakukan posting.
          </div>

          <div class="flex justify-end gap-2 border-t border-slate-100 pt-4">
            <button
              type="button"
              @click="showForm = false"
              class="rounded-lg border border-slate-200 px-4 py-2.5 text-sm text-slate-600 hover:bg-slate-50"
            >
              Batal
            </button>

            <button
              type="submit"
              :disabled="saving || accounts.length === 0 || filteredCategories.length === 0"
              class="rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {{ saving ? "Menyimpan..." : "Simpan Transaksi" }}
            </button>
          </div>

        </form>
      </div>
    </div>

  </main>
</template>
