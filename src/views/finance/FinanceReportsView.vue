
<script setup lang="ts">
import { ref, computed, onMounted } from "vue";
import api from "@/services/api";
import {
  RefreshCw,
  Download,
  FileBarChart,
  TrendingUp,
  TrendingDown,
  Wallet,
} from "lucide-vue-next";

interface Transaction {
  id: number;
  transaction_number: string;
  transaction_date: string;
  type: "income" | "expense";
  amount: number;
  description: string;
  reference_number?: string | null;
  status: string;
  account?: { name: string } | string | null;
  category?: { name: string } | string | null;
}

const transactions = ref<Transaction[]>([]);
const loading = ref(false);
const error = ref("");

const dateFrom = ref(
  `${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, "0")}-01`
);

const dateTo = ref(new Date().toISOString().slice(0, 10));

function unwrap(response: any): Transaction[] {
  let value = response?.data;

  if (value?.data !== undefined) value = value.data;
  if (Array.isArray(value)) return value;
  if (Array.isArray(value?.data)) return value.data;

  return [];
}

function categoryName(item: Transaction) {
  if (typeof item.category === "string") return item.category;
  return item.category?.name ?? "Tanpa kategori";
}

function accountName(item: Transaction) {
  if (typeof item.account === "string") return item.account;
  return item.account?.name ?? "-";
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

  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(date);
}

async function loadData() {
  loading.value = true;
  error.value = "";

  try {
    const response = await api.get("/finance/transactions");
    transactions.value = unwrap(response);
  } catch (err: any) {
    console.error(err);

    error.value =
      err.response?.data?.message ??
      "Gagal mengambil data laporan keuangan.";
  } finally {
    loading.value = false;
  }
}

const reportTransactions = computed(() => {
  return transactions.value.filter((item) => {
    const date = item.transaction_date?.slice(0, 10);

    return (
      item.status === "posted" &&
      date >= dateFrom.value &&
      date <= dateTo.value
    );
  });
});

const totalIncome = computed(() =>
  reportTransactions.value
    .filter((item) => item.type === "income")
    .reduce((sum, item) => sum + Number(item.amount), 0)
);

const totalExpense = computed(() =>
  reportTransactions.value
    .filter((item) => item.type === "expense")
    .reduce((sum, item) => sum + Number(item.amount), 0)
);

const netBalance = computed(
  () => totalIncome.value - totalExpense.value
);

const incomeCategories = computed(() => {
  const grouped: Record<string, number> = {};

  reportTransactions.value
    .filter((item) => item.type === "income")
    .forEach((item) => {
      const category = categoryName(item);

      grouped[category] =
        (grouped[category] || 0) + Number(item.amount);
    });

  return Object.entries(grouped)
    .map(([name, amount]) => ({ name, amount }))
    .sort((a, b) => b.amount - a.amount);
});

const expenseCategories = computed(() => {
  const grouped: Record<string, number> = {};

  reportTransactions.value
    .filter((item) => item.type === "expense")
    .forEach((item) => {
      const category = categoryName(item);

      grouped[category] =
        (grouped[category] || 0) + Number(item.amount);
    });

  return Object.entries(grouped)
    .map(([name, amount]) => ({ name, amount }))
    .sort((a, b) => b.amount - a.amount);
});

const maximumCategoryAmount = computed(() =>
  Math.max(
    1,
    ...incomeCategories.value.map((item) => item.amount),
    ...expenseCategories.value.map((item) => item.amount)
  )
);

function exportCSV() {
  const rows = [
    [
      "Tanggal",
      "Nomor Transaksi",
      "Jenis",
      "Keterangan",
      "Akun",
      "Kategori",
      "Nominal",
      "Status",
    ],
    ...reportTransactions.value.map((item) => [
      item.transaction_date,
      item.transaction_number,
      item.type === "income" ? "Pemasukan" : "Pengeluaran",
      item.description,
      accountName(item),
      categoryName(item),
      item.amount,
      item.status,
    ]),
  ];

  const csv = rows
    .map((row) =>
      row
        .map((value) => `"${String(value ?? "").replace(/"/g, '""')}"`)
        .join(",")
    )
    .join("\r\n");

  const blob = new Blob(["\uFEFF" + csv], {
    type: "text/csv;charset=utf-8;",
  });

  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");

  link.href = url;
  link.download = `laporan-finance-${dateFrom.value}-${dateTo.value}.csv`;
  link.click();

  URL.revokeObjectURL(url);
}

onMounted(loadData);
</script>

<template>
  <main class="min-h-full space-y-6 bg-slate-50 pb-8">

    <!-- HEADER -->
    <header class="flex flex-wrap items-center justify-between gap-4">
      <div>
        <p class="text-xs font-medium tracking-wide text-slate-400">
          FINANCE / LAPORAN
        </p>

        <h1 class="mt-2 text-2xl font-semibold text-slate-900">
          Laporan Keuangan
        </h1>

        <p class="mt-1 text-sm text-slate-500">
          Rekap pemasukan, pengeluaran, dan transaksi perusahaan.
        </p>
      </div>

      <div class="flex gap-2">
        <button
          @click="loadData"
          :disabled="loading"
          class="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-600 hover:bg-slate-50"
        >
          <RefreshCw
            :size="16"
            :class="{ 'animate-spin': loading }"
          />
          Refresh
        </button>

        <button
          @click="exportCSV"
          :disabled="reportTransactions.length === 0"
          class="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
        >
          <Download :size="16" />
          Ekspor CSV
        </button>
      </div>
    </header>

    <!-- ERROR -->
    <div
      v-if="error"
      class="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
    >
      {{ error }}
    </div>

    <!-- PERIOD FILTER -->
    <section class="flex flex-wrap items-end gap-4 rounded-xl border border-slate-200 bg-white p-4">
      <div>
        <label class="mb-1.5 block text-xs font-medium text-slate-500">
          Dari Tanggal
        </label>
        <input
          v-model="dateFrom"
          type="date"
          class="rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-blue-400"
        />
      </div>

      <div>
        <label class="mb-1.5 block text-xs font-medium text-slate-500">
          Sampai Tanggal
        </label>
        <input
          v-model="dateTo"
          type="date"
          :min="dateFrom"
          class="rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-blue-400"
        />
      </div>

      <div class="pb-2 text-xs text-slate-400">
        {{ reportTransactions.length }} transaksi posted dalam periode ini
      </div>
    </section>

    <!-- SUMMARY -->
    <section class="grid grid-cols-1 gap-3 md:grid-cols-3">
      <div class="rounded-xl border border-slate-200 bg-white p-5">
        <div class="flex items-center justify-between">
          <p class="text-sm text-slate-500">Total Pemasukan</p>
          <TrendingUp :size="19" class="text-emerald-600" />
        </div>

        <p class="mt-4 text-2xl font-semibold text-emerald-700">
          {{ loading ? "..." : currency(totalIncome) }}
        </p>
      </div>

      <div class="rounded-xl border border-slate-200 bg-white p-5">
        <div class="flex items-center justify-between">
          <p class="text-sm text-slate-500">Total Pengeluaran</p>
          <TrendingDown :size="19" class="text-red-500" />
        </div>

        <p class="mt-4 text-2xl font-semibold text-red-600">
          {{ loading ? "..." : currency(totalExpense) }}
        </p>
      </div>

      <div class="rounded-xl border border-slate-200 bg-white p-5">
        <div class="flex items-center justify-between">
          <p class="text-sm text-slate-500">Selisih Pemasukan - Pengeluaran</p>
          <Wallet :size="19" class="text-blue-600" />
        </div>

        <p
          class="mt-4 text-2xl font-semibold"
          :class="netBalance >= 0 ? 'text-blue-700' : 'text-red-600'"
        >
          {{ loading ? "..." : currency(netBalance) }}
        </p>
      </div>
    </section>

    <!-- CATEGORY SUMMARY -->
    <section class="grid grid-cols-1 gap-4 xl:grid-cols-2">

      <!-- INCOME -->
      <div class="rounded-xl border border-slate-200 bg-white p-5">
        <div class="flex items-center gap-2 border-b border-slate-100 pb-4">
          <TrendingUp :size="18" class="text-emerald-600" />
          <h2 class="text-sm font-semibold text-slate-800">
            Rincian Pemasukan per Kategori
          </h2>
        </div>

        <div
          v-if="incomeCategories.length === 0"
          class="py-8 text-center text-sm text-slate-400"
        >
          Tidak ada pemasukan pada periode ini.
        </div>

        <div v-else class="mt-4 space-y-5">
          <div
            v-for="item in incomeCategories"
            :key="item.name"
          >
            <div class="mb-2 flex items-center justify-between gap-3">
              <span class="text-sm text-slate-600">
                {{ item.name }}
              </span>

              <span class="text-sm font-semibold text-slate-800">
                {{ currency(item.amount) }}
              </span>
            </div>

            <div class="h-2 overflow-hidden rounded-full bg-slate-100">
              <div
                class="h-full rounded-full bg-emerald-500"
                :style="{
                  width: `${(item.amount / maximumCategoryAmount) * 100}%`
                }"
              ></div>
            </div>
          </div>
        </div>
      </div>

      <!-- EXPENSE -->
      <div class="rounded-xl border border-slate-200 bg-white p-5">
        <div class="flex items-center gap-2 border-b border-slate-100 pb-4">
          <TrendingDown :size="18" class="text-red-500" />
          <h2 class="text-sm font-semibold text-slate-800">
            Rincian Pengeluaran per Kategori
          </h2>
        </div>

        <div
          v-if="expenseCategories.length === 0"
          class="py-8 text-center text-sm text-slate-400"
        >
          Tidak ada pengeluaran pada periode ini.
        </div>

        <div v-else class="mt-4 space-y-5">
          <div
            v-for="item in expenseCategories"
            :key="item.name"
          >
            <div class="mb-2 flex items-center justify-between gap-3">
              <span class="text-sm text-slate-600">
                {{ item.name }}
              </span>

              <span class="text-sm font-semibold text-slate-800">
                {{ currency(item.amount) }}
              </span>
            </div>

            <div class="h-2 overflow-hidden rounded-full bg-slate-100">
              <div
                class="h-full rounded-full bg-red-500"
                :style="{
                  width: `${(item.amount / maximumCategoryAmount) * 100}%`
                }"
              ></div>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- TRANSACTION DETAIL -->
    <section class="overflow-hidden rounded-xl border border-slate-200 bg-white">
      <div class="flex items-center gap-2 border-b border-slate-100 px-5 py-4">
        <FileBarChart :size="18" class="text-slate-500" />

        <div>
          <h2 class="text-sm font-semibold text-slate-800">
            Rincian Transaksi
          </h2>
          <p class="mt-1 text-xs text-slate-400">
            Hanya transaksi yang sudah diposting.
          </p>
        </div>
      </div>

      <div v-if="loading" class="p-10 text-center text-sm text-slate-400">
        Memuat laporan...
      </div>

      <div
        v-else-if="reportTransactions.length === 0"
        class="p-10 text-center text-sm text-slate-400"
      >
        Tidak ada transaksi untuk periode yang dipilih.
      </div>

      <div v-else class="overflow-x-auto">
        <table class="w-full min-w-[850px] text-left">
          <thead class="bg-slate-50">
            <tr class="text-xs text-slate-500">
              <th class="px-5 py-3 font-medium">Tanggal</th>
              <th class="px-5 py-3 font-medium">Nomor Transaksi</th>
              <th class="px-5 py-3 font-medium">Keterangan</th>
              <th class="px-5 py-3 font-medium">Akun</th>
              <th class="px-5 py-3 font-medium">Kategori</th>
              <th class="px-5 py-3 text-right font-medium">Nominal</th>
            </tr>
          </thead>

          <tbody class="divide-y divide-slate-100">
            <tr
              v-for="item in reportTransactions"
              :key="item.id"
              class="hover:bg-slate-50"
            >
              <td class="whitespace-nowrap px-5 py-4 text-xs text-slate-500">
                {{ formatDate(item.transaction_date) }}
              </td>

              <td class="whitespace-nowrap px-5 py-4 text-xs font-medium text-slate-700">
                {{ item.transaction_number }}
              </td>

              <td class="px-5 py-4 text-sm text-slate-700">
                {{ item.description }}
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
            </tr>
          </tbody>

          <tfoot class="border-t-2 border-slate-200 bg-slate-50">
            <tr>
              <td colspan="5" class="px-5 py-4 text-sm font-semibold text-slate-700">
                Selisih Pemasukan dan Pengeluaran
              </td>
              <td
                class="whitespace-nowrap px-5 py-4 text-right text-sm font-bold"
                :class="netBalance >= 0 ? 'text-blue-700' : 'text-red-600'"
              >
                {{ currency(netBalance) }}
              </td>
            </tr>
          </tfoot>
        </table>
      </div>
    </section>

  </main>
</template>
