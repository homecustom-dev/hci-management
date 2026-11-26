
<script setup lang="ts">
import { ref, computed, onMounted } from "vue";
import api from "@/services/api";
import {
  Wallet,
  TrendingUp,
  TrendingDown,
  Clock,
  Receipt,
  RefreshCw,
  ArrowUpRight,
  ArrowDownRight,
  Activity,
  FileText,
  HandCoins,
} from "lucide-vue-next";

interface MonthlyData {
  month: number;
  income: number;
  expense: number;
}

interface Transaction {
  id: number;
  transaction_number: string;
  transaction_date: string;
  type: "income" | "expense";
  amount: number;
  description: string | null;
  reference_number: string | null;
  status: string;
  account: string | null;
  category: string | null;
}

interface DashboardData {
  total_income: number;
  total_expense: number;
  balance: number;
  pending_cash_advances: number;
  pending_reimbursements: number;
  unpaid_invoices: number;
  monthly_data: MonthlyData[];
  recent_transactions: Transaction[];
}

const loading = ref(false);
const error = ref("");

const dashboard = ref<DashboardData>({
  total_income: 0,
  total_expense: 0,
  balance: 0,
  pending_cash_advances: 0,
  pending_reimbursements: 0,
  unpaid_invoices: 0,
  monthly_data: [],
  recent_transactions: [],
});

const monthNames = [
  "Jan", "Feb", "Mar", "Apr", "Mei", "Jun",
  "Jul", "Agu", "Sep", "Okt", "Nov", "Des",
];

const currentMonth = new Intl.DateTimeFormat("id-ID", {
  month: "long",
  year: "numeric",
}).format(new Date());

const chartData = computed(() =>
  monthNames.map((name, index) => {
    const item = dashboard.value.monthly_data.find(
      (data) => Number(data.month) === index + 1
    );

    return {
      month: name,
      income: Number(item?.income ?? 0),
      expense: Number(item?.expense ?? 0),
    };
  })
);

const chartMax = computed(() => {
  const values = chartData.value.flatMap((item) => [
    item.income,
    item.expense,
  ]);

  return Math.max(...values, 1);
});

const totalPending = computed(
  () =>
    dashboard.value.pending_cash_advances +
    dashboard.value.pending_reimbursements +
    dashboard.value.unpaid_invoices
);

function currency(value: number) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(value);
}

function shortCurrency(value: number) {
  if (value >= 1_000_000_000) {
    return `Rp${(value / 1_000_000_000).toFixed(1)} M`;
  }

  if (value >= 1_000_000) {
    return `Rp${(value / 1_000_000).toFixed(1)} jt`;
  }

  if (value >= 1_000) {
    return `Rp${(value / 1_000).toFixed(0)} rb`;
  }

  return currency(value);
}

function formatDate(value: string) {
  if (!value) return "-";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(date);
}

function barHeight(value: number) {
  if (value <= 0) return "2px";

  return `${Math.max((value / chartMax.value) * 100, 3)}%`;
}

async function loadDashboard() {
  loading.value = true;
  error.value = "";

  try {
    const response = await api.get("/finance/dashboard");

    if (!response.data?.success) {
      throw new Error(
        response.data?.message ?? "Data dashboard tidak valid."
      );
    }

    const data = response.data.data;

    dashboard.value = {
      total_income: Number(data.total_income ?? 0),
      total_expense: Number(data.total_expense ?? 0),
      balance: Number(data.balance ?? 0),
      pending_cash_advances: Number(
        data.pending_cash_advances ?? 0
      ),
      pending_reimbursements: Number(
        data.pending_reimbursements ?? 0
      ),
      unpaid_invoices: Number(data.unpaid_invoices ?? 0),
      monthly_data: data.monthly_data ?? [],
      recent_transactions: data.recent_transactions ?? [],
    };
  } catch (err: any) {
    console.error("Finance dashboard error:", err);

    error.value =
      err.response?.data?.message ??
      err.message ??
      "Gagal mengambil data dashboard Finance.";
  } finally {
    loading.value = false;
  }
}

onMounted(loadDashboard);
</script>

<template>
  <main class="min-h-full space-y-6 bg-slate-50 pb-8">

    <!-- HEADER -->
    <header class="flex flex-wrap items-center justify-between gap-4">
      <div>
        <p class="text-xs font-medium tracking-wide text-slate-400">
          FINANCE / DASHBOARD
        </p>

        <h1 class="mt-2 text-2xl font-semibold text-slate-900">
          Dashboard Finance
        </h1>

        <p class="mt-1 text-sm text-slate-500">
          Ringkasan kondisi keuangan Home Custom Indonesia.
        </p>
      </div>

      <button
        type="button"
        @click="loadDashboard"
        :disabled="loading"
        class="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 disabled:opacity-50"
      >
        <RefreshCw
          :size="15"
          :class="{ 'animate-spin': loading }"
        />
        Refresh Data
      </button>
    </header>

    <!-- ERROR -->
    <div
      v-if="error"
      class="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
    >
      {{ error }}
    </div>

    <!-- KPI -->
    <section>
      <div class="mb-3 flex items-center justify-between">
        <h2 class="text-sm font-semibold text-slate-800">
          Posisi Keuangan
        </h2>

        <span class="text-xs text-slate-400">
          {{ currentMonth }}
        </span>
      </div>

      <div class="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">

        <div class="rounded-xl border border-slate-200 bg-white p-5">
          <div class="flex items-center justify-between">
            <span class="text-sm text-slate-500">Total Saldo</span>
            <Wallet :size="19" class="text-slate-400" />
          </div>

          <p class="mt-4 text-2xl font-semibold text-slate-900">
            {{ loading ? "..." : currency(dashboard.balance) }}
          </p>

          <p class="mt-1 text-xs text-slate-400">
            Saldo awal + seluruh transaksi posted
          </p>
        </div>

        <div class="rounded-xl border border-slate-200 bg-white p-5">
          <div class="flex items-center justify-between">
            <span class="text-sm text-slate-500">Pemasukan</span>
            <TrendingUp :size="19" class="text-emerald-600" />
          </div>

          <p class="mt-4 text-2xl font-semibold text-emerald-700">
            {{ loading ? "..." : currency(dashboard.total_income) }}
          </p>

          <p class="mt-1 text-xs text-slate-400">
            Pemasukan bulan ini
          </p>
        </div>

        <div class="rounded-xl border border-slate-200 bg-white p-5">
          <div class="flex items-center justify-between">
            <span class="text-sm text-slate-500">Pengeluaran</span>
            <TrendingDown :size="19" class="text-red-500" />
          </div>

          <p class="mt-4 text-2xl font-semibold text-red-600">
            {{ loading ? "..." : currency(dashboard.total_expense) }}
          </p>

          <p class="mt-1 text-xs text-slate-400">
            Pengeluaran bulan ini
          </p>
        </div>

        <div class="rounded-xl border border-slate-200 bg-white p-5">
          <div class="flex items-center justify-between">
            <span class="text-sm text-slate-500">Perlu Tindak Lanjut</span>
            <Clock :size="19" class="text-amber-600" />
          </div>

          <p class="mt-4 text-2xl font-semibold text-slate-900">
            {{ loading ? "..." : totalPending }}
          </p>

          <p class="mt-1 text-xs text-slate-400">
            Pengajuan dan invoice
          </p>
        </div>

      </div>
    </section>

    <!-- CHART -->
    <section class="grid grid-cols-1 gap-4 xl:grid-cols-3">

      <div class="rounded-xl border border-slate-200 bg-white p-5 xl:col-span-2">

        <div class="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 class="text-sm font-semibold text-slate-800">
              Pemasukan & Pengeluaran
            </h2>

            <p class="mt-1 text-xs text-slate-400">
              Perbandingan transaksi selama tahun {{ new Date().getFullYear() }}.
            </p>
          </div>

          <div class="flex items-center gap-4">
            <div class="flex items-center gap-1.5">
              <span class="h-2.5 w-2.5 rounded-sm bg-blue-600"></span>
              <span class="text-xs text-slate-500">Pemasukan</span>
            </div>

            <div class="flex items-center gap-1.5">
              <span class="h-2.5 w-2.5 rounded-sm bg-slate-300"></span>
              <span class="text-xs text-slate-500">Pengeluaran</span>
            </div>
          </div>
        </div>

        <div
          v-if="loading"
          class="flex h-64 items-center justify-center text-sm text-slate-400"
        >
          Memuat grafik...
        </div>

        <div
          v-else
          class="mt-7 flex h-64 gap-3"
        >
          <!-- Y AXIS -->
          <div class="flex w-16 shrink-0 flex-col justify-between pb-7 text-right">
            <span class="text-[10px] text-slate-400">
              {{ shortCurrency(chartMax) }}
            </span>
            <span class="text-[10px] text-slate-400">
              {{ shortCurrency(chartMax * 0.66) }}
            </span>
            <span class="text-[10px] text-slate-400">
              {{ shortCurrency(chartMax * 0.33) }}
            </span>
            <span class="text-[10px] text-slate-400">Rp0</span>
          </div>

          <!-- CHART AREA -->
          <div class="relative flex min-w-0 flex-1 flex-col">
            <div class="pointer-events-none absolute inset-0 bottom-7 flex flex-col justify-between">
              <div class="border-t border-dashed border-slate-200"></div>
              <div class="border-t border-dashed border-slate-200"></div>
              <div class="border-t border-dashed border-slate-200"></div>
              <div class="border-t border-slate-200"></div>
            </div>

            <div class="relative flex min-h-0 flex-1 items-end justify-around gap-1">
              <div
                v-for="item in chartData"
                :key="item.month"
                class="flex h-full min-w-0 flex-1 items-end justify-center gap-1"
              >
                <div
                  class="w-2.5 rounded-t-sm bg-blue-600 transition-all"
                  :style="{ height: barHeight(item.income) }"
                  :title="`Pemasukan ${item.month}: ${currency(item.income)}`"
                ></div>

                <div
                  class="w-2.5 rounded-t-sm bg-slate-300 transition-all"
                  :style="{ height: barHeight(item.expense) }"
                  :title="`Pengeluaran ${item.month}: ${currency(item.expense)}`"
                ></div>
              </div>
            </div>

            <div class="mt-2 flex justify-around">
              <span
                v-for="item in chartData"
                :key="item.month"
                class="min-w-0 flex-1 text-center text-[10px] text-slate-400"
              >
                {{ item.month }}
              </span>
            </div>
          </div>
        </div>

      </div>

      <!-- PENDING -->
      <div class="rounded-xl border border-slate-200 bg-white p-5">
        <div>
          <h2 class="text-sm font-semibold text-slate-800">
            Perlu Tindak Lanjut
          </h2>

          <p class="mt-1 text-xs text-slate-400">
            Daftar pengajuan dan tagihan.
          </p>
        </div>

        <div class="mt-5 space-y-4">

          <div class="flex items-center justify-between gap-3">
            <div class="flex items-center gap-3">
              <div class="flex h-10 w-10 items-center justify-center rounded-lg bg-amber-50 text-amber-700">
                <HandCoins :size="19" />
              </div>

              <div>
                <p class="text-sm font-medium text-slate-700">
                  Pengajuan Kasbon
                </p>
                <p class="text-xs text-slate-400">
                  Menunggu persetujuan
                </p>
              </div>
            </div>

            <span class="text-lg font-semibold text-slate-800">
              {{ loading ? "..." : dashboard.pending_cash_advances }}
            </span>
          </div>

          <div class="border-t border-slate-100"></div>

          <div class="flex items-center justify-between gap-3">
            <div class="flex items-center gap-3">
              <div class="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-50 text-blue-700">
                <Receipt :size="19" />
              </div>

              <div>
                <p class="text-sm font-medium text-slate-700">
                  Reimbursement
                </p>
                <p class="text-xs text-slate-400">
                  Menunggu persetujuan
                </p>
              </div>
            </div>

            <span class="text-lg font-semibold text-slate-800">
              {{ loading ? "..." : dashboard.pending_reimbursements }}
            </span>
          </div>

          <div class="border-t border-slate-100"></div>

          <div class="flex items-center justify-between gap-3">
            <div class="flex items-center gap-3">
              <div class="flex h-10 w-10 items-center justify-center rounded-lg bg-red-50 text-red-600">
                <FileText :size="19" />
              </div>

              <div>
                <p class="text-sm font-medium text-slate-700">
                  Invoice Belum Lunas
                </p>
                <p class="text-xs text-slate-400">
                  Menunggu pembayaran
                </p>
              </div>
            </div>

            <span class="text-lg font-semibold text-slate-800">
              {{ loading ? "..." : dashboard.unpaid_invoices }}
            </span>
          </div>

        </div>

        <div class="mt-6 rounded-lg bg-slate-50 p-3">
          <p class="text-xs text-slate-500">
            Total item yang memerlukan tindak lanjut
          </p>
          <p class="mt-1 text-xl font-semibold text-slate-900">
            {{ loading ? "..." : totalPending }} item
          </p>
        </div>
      </div>

    </section>

    <!-- RECENT TRANSACTIONS -->
    <section class="overflow-hidden rounded-xl border border-slate-200 bg-white">

      <div class="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-4">
        <div>
          <h2 class="text-sm font-semibold text-slate-800">
            Transaksi Terbaru
          </h2>

          <p class="mt-1 text-xs text-slate-400">
            Maksimal 10 transaksi terakhir yang sudah posted.
          </p>
        </div>

        <RouterLink
          to="/finance/cashflow"
          class="inline-flex items-center gap-1 text-xs font-medium text-blue-700 hover:underline"
        >
          Lihat Kas & Transaksi
          <ArrowUpRight :size="14" />
        </RouterLink>
      </div>

      <div v-if="loading" class="p-8 text-center text-sm text-slate-400">
        Memuat transaksi...
      </div>

      <div
        v-else-if="dashboard.recent_transactions.length === 0"
        class="p-10 text-center"
      >
        <Activity :size="28" class="mx-auto text-slate-300" />

        <p class="mt-3 text-sm font-medium text-slate-600">
          Belum ada transaksi
        </p>

        <p class="mt-1 text-xs text-slate-400">
          Transaksi yang sudah diposting akan muncul di sini.
        </p>
      </div>

      <div v-else class="overflow-x-auto">
        <table class="w-full min-w-[850px] text-left">
          <thead class="bg-slate-50">
            <tr class="text-xs text-slate-500">
              <th class="px-5 py-3 font-medium">Tanggal</th>
              <th class="px-5 py-3 font-medium">No. Transaksi</th>
              <th class="px-5 py-3 font-medium">Keterangan</th>
              <th class="px-5 py-3 font-medium">Akun</th>
              <th class="px-5 py-3 font-medium">Kategori</th>
              <th class="px-5 py-3 text-right font-medium">Nominal</th>
              <th class="px-5 py-3 text-center font-medium">Jenis</th>
            </tr>
          </thead>

          <tbody class="divide-y divide-slate-100">
            <tr
              v-for="item in dashboard.recent_transactions"
              :key="item.id"
              class="hover:bg-slate-50"
            >
              <td class="whitespace-nowrap px-5 py-4 text-xs text-slate-500">
                {{ formatDate(item.transaction_date) }}
              </td>

              <td class="whitespace-nowrap px-5 py-4 text-xs font-medium text-slate-700">
                {{ item.transaction_number }}
              </td>

              <td class="max-w-[220px] px-5 py-4">
                <p class="truncate text-sm text-slate-700">
                  {{ item.description || "-" }}
                </p>

                <p
                  v-if="item.reference_number"
                  class="mt-1 text-xs text-slate-400"
                >
                  Ref: {{ item.reference_number }}
                </p>
              </td>

              <td class="px-5 py-4 text-xs text-slate-600">
                {{ item.account || "-" }}
              </td>

              <td class="px-5 py-4 text-xs text-slate-600">
                {{ item.category || "-" }}
              </td>

              <td
                class="whitespace-nowrap px-5 py-4 text-right text-sm font-semibold"
                :class="item.type === 'income' ? 'text-emerald-700' : 'text-red-600'"
              >
                {{ item.type === "income" ? "+" : "-" }}
                {{ currency(item.amount) }}
              </td>

              <td class="px-5 py-4 text-center">
                <span
                  class="inline-flex rounded-md px-2.5 py-1 text-xs font-medium"
                  :class="
                    item.type === 'income'
                      ? 'bg-emerald-50 text-emerald-700'
                      : 'bg-red-50 text-red-700'
                  "
                >
                  {{ item.type === "income" ? "Pemasukan" : "Pengeluaran" }}
                </span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

    </section>

  </main>
</template>
