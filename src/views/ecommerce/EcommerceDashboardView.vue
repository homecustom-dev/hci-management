<script setup lang="ts">
import { ref, computed, onMounted, watch, onBeforeUnmount } from "vue";
import {
  Store,
  Wallet,
  Megaphone,
  ShoppingCart,
  RefreshCw,
  TrendingUp,
  CalendarDays,
  Building2,
  BarChart3,
} from "lucide-vue-next";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Tooltip,
  Legend,
  Filler,
} from "chart.js";
import { Line, Bar } from "vue-chartjs";
import api from "@/services/api";
import BaseSelect from "@/components/common/BaseSelect.vue";

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Tooltip,
  Legend,
  Filler
);

interface Branch {
  id: number;
  code: string;
  name: string;
}

interface Summary {
  total_revenue: number;
  ads_revenue: number;
  ad_spend: number;
  orders_count: number;
  items_sold: number;
  report_count: number;
  roas: number;
}

interface PlatformData {
  platform: string;
  total_revenue: number;
  ads_revenue: number;
  ad_spend: number;
  orders_count: number;
  roas: number;
}

interface BranchData {
  branch_id: number;
  branch_code: string;
  branch_name: string;
  total_revenue: number;
  ads_revenue: number;
  ad_spend: number;
  orders_count: number;
  roas: number;
}

interface TrendData {
  report_date: string;
  total_revenue: number;
  ads_revenue: number;
  ad_spend: number;
}

const loading = ref(false);
const errorMessage = ref("");

const branches = ref<Branch[]>([]);

const dateFrom = ref("");
const dateTo = ref("");
const branchFilter = ref("");
const platformFilter = ref("");

const summary = ref<Summary>({
  total_revenue: 0,
  ads_revenue: 0,
  ad_spend: 0,
  orders_count: 0,
  items_sold: 0,
  report_count: 0,
  roas: 0,
});

const platforms = ref<PlatformData[]>([]);
const branchPerformance = ref<BranchData[]>([]);
const dailyTrend = ref<TrendData[]>([]);

let debounceTimer: ReturnType<typeof setTimeout> | null = null;

const platformOptions = [
  { label: "Semua Platform", value: "" },
  { label: "Shopee", value: "shopee" },
  { label: "TikTok Shop", value: "tiktok_shop" },
  { label: "Tokopedia", value: "tokopedia" },
  { label: "Lazada", value: "lazada" },
];

const branchOptions = computed(() => [
  { label: "Semua Cabang", value: "" },
  ...branches.value.map((branch) => ({
    label: `${branch.code} - ${branch.name}`,
    value: String(branch.id),
  })),
]);

const platformColors: Record<string, string> = {
  shopee: "#f97316",
  tiktok_shop: "#334155",
  tokopedia: "#16a34a",
  lazada: "#2563eb",
};

function platformLabel(platform: string) {
  const labels: Record<string, string> = {
    shopee: "Shopee",
    tiktok_shop: "TikTok Shop",
    tokopedia: "Tokopedia",
    lazada: "Lazada",
  };

  return labels[platform] || platform;
}

function formatCurrency(value: number | string) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(Number(value || 0));
}

function formatNumber(value: number | string) {
  return new Intl.NumberFormat("id-ID").format(Number(value || 0));
}

function formatShortCurrency(value: number) {
  const number = Number(value || 0);

  if (number >= 1_000_000_000) {
    return `Rp${(number / 1_000_000_000).toFixed(1)} M`;
  }

  if (number >= 1_000_000) {
    return `Rp${(number / 1_000_000).toFixed(1)} jt`;
  }

  if (number >= 1_000) {
    return `Rp${(number / 1_000).toFixed(0)} rb`;
  }

  return `Rp${number}`;
}

function formatDate(value: string) {
  const parts = value.substring(0, 10).split("-");
  return `${parts[2]}/${parts[1]}`;
}

async function loadBranches() {
  try {
    const response = await api.get("/organization/branches", {
      params: {
        status: "active",
        per_page: 100,
      },
    });

    const result = response.data.data;
    branches.value = result.data ?? [];
  } catch (error) {
    console.error("Gagal memuat cabang:", error);
  }
}

async function loadDashboard() {
  loading.value = true;
  errorMessage.value = "";

  try {
    const response = await api.get("/ecommerce-dashboard", {
      params: {
        date_from: dateFrom.value || undefined,
        date_to: dateTo.value || undefined,
        branch_id: branchFilter.value || undefined,
        platform: platformFilter.value || undefined,
      },
    });

    const result = response.data.data;

    summary.value = {
      total_revenue: Number(result.summary?.total_revenue || 0),
      ads_revenue: Number(result.summary?.ads_revenue || 0),
      ad_spend: Number(result.summary?.ad_spend || 0),
      orders_count: Number(result.summary?.orders_count || 0),
      items_sold: Number(result.summary?.items_sold || 0),
      report_count: Number(result.summary?.report_count || 0),
      roas: Number(result.summary?.roas || 0),
    };

    platforms.value = (result.by_platform ?? []).map((item: PlatformData) => ({
      ...item,
      total_revenue: Number(item.total_revenue || 0),
      ads_revenue: Number(item.ads_revenue || 0),
      ad_spend: Number(item.ad_spend || 0),
      orders_count: Number(item.orders_count || 0),
      roas: Number(item.roas || 0),
    }));

    branchPerformance.value = (result.by_branch ?? []).map(
      (item: BranchData) => ({
        ...item,
        total_revenue: Number(item.total_revenue || 0),
        ads_revenue: Number(item.ads_revenue || 0),
        ad_spend: Number(item.ad_spend || 0),
        orders_count: Number(item.orders_count || 0),
        roas: Number(item.roas || 0),
      })
    );

    dailyTrend.value = (result.daily_trend ?? []).map((item: TrendData) => ({
      ...item,
      total_revenue: Number(item.total_revenue || 0),
      ads_revenue: Number(item.ads_revenue || 0),
      ad_spend: Number(item.ad_spend || 0),
    }));
  } catch (error: any) {
    errorMessage.value =
      error.response?.data?.message ||
      "Gagal memuat dashboard e-commerce.";
  } finally {
    loading.value = false;
  }
}

function resetFilters() {
  dateFrom.value = "";
  dateTo.value = "";
  branchFilter.value = "";
  platformFilter.value = "";
}

const revenueChartData = computed(() => ({
  labels: dailyTrend.value.map((item) => formatDate(item.report_date)),
  datasets: [
    {
      label: "Omzet Toko",
      data: dailyTrend.value.map((item) => item.total_revenue),
      borderColor: "#334155",
      backgroundColor: "rgba(51, 65, 85, 0.08)",
      fill: true,
      tension: 0.35,
      pointRadius: 3,
    },
    {
      label: "Omzet Iklan",
      data: dailyTrend.value.map((item) => item.ads_revenue),
      borderColor: "#16a34a",
      backgroundColor: "rgba(22, 163, 74, 0.08)",
      fill: false,
      tension: 0.35,
      pointRadius: 3,
    },
  ],
}));

const revenueChartOptions = {
  responsive: true,
  maintainAspectRatio: false,
  interaction: {
    intersect: false,
    mode: "index" as const,
  },
  plugins: {
    legend: {
      position: "bottom" as const,
      labels: {
        usePointStyle: true,
        boxWidth: 8,
        padding: 18,
      },
    },
    tooltip: {
      callbacks: {
        label: (context: any) =>
          `${context.dataset.label}: ${formatCurrency(context.parsed.y)}`,
      },
    },
  },
  scales: {
    y: {
      beginAtZero: true,
      ticks: {
        callback: (value: string | number) =>
          formatShortCurrency(Number(value)),
      },
      grid: {
        color: "#f1f5f9",
      },
    },
    x: {
      grid: {
        display: false,
      },
    },
  },
};

const platformChartData = computed(() => ({
  labels: platforms.value.map((item) => platformLabel(item.platform)),
  datasets: [
    {
      label: "Omzet Toko",
      data: platforms.value.map((item) => item.total_revenue),
      backgroundColor: platforms.value.map(
        (item) => platformColors[item.platform] || "#64748b"
      ),
      borderRadius: 6,
      maxBarThickness: 48,
    },
  ],
}));

const platformChartOptions = {
  responsive: true,
  maintainAspectRatio: false,
  plugins: {
    legend: {
      display: false,
    },
    tooltip: {
      callbacks: {
        label: (context: any) => formatCurrency(context.parsed.y),
      },
    },
  },
  scales: {
    y: {
      beginAtZero: true,
      ticks: {
        callback: (value: string | number) =>
          formatShortCurrency(Number(value)),
      },
      grid: {
        color: "#f1f5f9",
      },
    },
    x: {
      grid: {
        display: false,
      },
    },
  },
};

const maxBranchRevenue = computed(() =>
  Math.max(
    ...branchPerformance.value.map((item) => item.total_revenue),
    1
  )
);

watch(
  [dateFrom, dateTo, branchFilter, platformFilter],
  () => {
    if (debounceTimer) clearTimeout(debounceTimer);

    debounceTimer = setTimeout(() => {
      loadDashboard();
    }, 400);
  }
);

onMounted(async () => {
  await Promise.all([loadBranches(), loadDashboard()]);
});

onBeforeUnmount(() => {
  if (debounceTimer) clearTimeout(debounceTimer);
});
</script>

<template>
  <div class="space-y-6">
    <!-- HEADER -->
    <div class="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
      <div class="flex items-start gap-3">
        <div class="rounded-lg bg-slate-100 p-2.5">
          <BarChart3 :size="24" class="text-slate-600" />
        </div>

        <div>
          <h1 class="text-2xl font-bold text-slate-800">
            Dashboard E-Commerce
          </h1>
          <p class="mt-1 text-sm text-slate-500">
            Ringkasan performa penjualan dan iklan seluruh toko HCI.
          </p>
        </div>
      </div>

      <button
        @click="loadDashboard"
        :disabled="loading"
        class="flex h-10 items-center justify-center gap-2 rounded-lg bg-slate-800 px-4 text-sm font-semibold text-white transition hover:bg-slate-700 disabled:opacity-50"
      >
        <RefreshCw :size="16" :class="{ 'animate-spin': loading }" />
        Refresh Data
      </button>
    </div>

    <!-- ERROR -->
    <div
      v-if="errorMessage"
      class="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700"
    >
      {{ errorMessage }}
    </div>

    <!-- FILTER -->
    <div class="rounded-xl border border-slate-200 bg-white p-4">
      <div class="mb-4 flex items-center gap-2">
        <CalendarDays :size="17" class="text-slate-500" />
        <h2 class="text-sm font-semibold text-slate-700">
          Filter Dashboard
        </h2>
      </div>

      <div class="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <div>
          <label class="mb-1.5 block text-xs font-medium text-slate-500">
            Dari Tanggal
          </label>
          <input
            v-model="dateFrom"
            type="date"
            class="h-10 w-full rounded-lg border border-slate-200 px-3 text-sm text-slate-700 outline-none focus:border-slate-400"
          />
        </div>

        <div>
          <label class="mb-1.5 block text-xs font-medium text-slate-500">
            Sampai Tanggal
          </label>
          <input
            v-model="dateTo"
            type="date"
            :min="dateFrom || undefined"
            class="h-10 w-full rounded-lg border border-slate-200 px-3 text-sm text-slate-700 outline-none focus:border-slate-400"
          />
        </div>

        <div>
          <label class="mb-1.5 block text-xs font-medium text-slate-500">
            Cabang
          </label>
          <BaseSelect
            v-model="branchFilter"
            :options="branchOptions"
            placeholder="Semua Cabang"
          />
        </div>

        <div>
          <label class="mb-1.5 block text-xs font-medium text-slate-500">
            Platform
          </label>
          <BaseSelect
            v-model="platformFilter"
            :options="platformOptions"
            placeholder="Semua Platform"
          />
        </div>
      </div>

      <div class="mt-3 flex justify-end">
        <button
          @click="resetFilters"
          class="text-sm font-medium text-slate-500 hover:text-slate-800"
        >
          Reset Filter
        </button>
      </div>
    </div>

    <!-- SUMMARY CARDS -->
    <div class="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <div class="rounded-xl border border-slate-200 bg-white p-5">
        <div class="flex items-center justify-between">
          <p class="text-sm text-slate-500">Total Omzet Toko</p>
          <Store :size="20" class="text-slate-400" />
        </div>

        <p class="mt-2 text-xl font-bold text-slate-800">
          {{ formatCurrency(summary.total_revenue) }}
        </p>

        <p class="mt-2 text-xs text-slate-500">
          Total penjualan seluruh toko
        </p>
      </div>

      <div class="rounded-xl border border-slate-200 bg-white p-5">
        <div class="flex items-center justify-between">
          <p class="text-sm text-slate-500">Omzet dari Iklan</p>
          <Megaphone :size="20" class="text-slate-400" />
        </div>

        <p class="mt-2 text-xl font-bold text-slate-800">
          {{ formatCurrency(summary.ads_revenue) }}
        </p>

        <p class="mt-2 text-xs text-slate-500">
          Penjualan yang diatribusikan ke iklan
        </p>
      </div>

      <div class="rounded-xl border border-slate-200 bg-white p-5">
        <div class="flex items-center justify-between">
          <p class="text-sm text-slate-500">Total Biaya Iklan</p>
          <Wallet :size="20" class="text-slate-400" />
        </div>

        <p class="mt-2 text-xl font-bold text-slate-800">
          {{ formatCurrency(summary.ad_spend) }}
        </p>

        <p class="mt-2 text-xs text-slate-500">
          Total pengeluaran iklan
        </p>
      </div>

      <div class="rounded-xl border border-slate-200 bg-white p-5">
        <div class="flex items-center justify-between">
          <p class="text-sm text-slate-500">ROAS Keseluruhan</p>
          <TrendingUp :size="20" class="text-slate-400" />
        </div>

        <p class="mt-2 text-xl font-bold text-slate-800">
          {{ summary.roas.toFixed(2) }}x
        </p>

        <p class="mt-2 text-xs text-slate-500">
          Omzet iklan dibanding biaya iklan
        </p>
      </div>
    </div>

    <!-- ADDITIONAL SUMMARY -->
    <div class="grid grid-cols-1 gap-4 sm:grid-cols-3">
      <div class="rounded-xl border border-slate-200 bg-white p-5">
        <div class="flex items-center gap-2 text-slate-500">
          <ShoppingCart :size="18" />
          <span class="text-sm">Total Pesanan</span>
        </div>
        <p class="mt-2 text-2xl font-bold text-slate-800">
          {{ formatNumber(summary.orders_count) }}
        </p>
      </div>

      <div class="rounded-xl border border-slate-200 bg-white p-5">
        <div class="flex items-center gap-2 text-slate-500">
          <Store :size="18" />
          <span class="text-sm">Produk Terjual</span>
        </div>
        <p class="mt-2 text-2xl font-bold text-slate-800">
          {{ formatNumber(summary.items_sold) }}
        </p>
      </div>

      <div class="rounded-xl border border-slate-200 bg-white p-5">
        <div class="flex items-center gap-2 text-slate-500">
          <FileText :size="18" />
          <span class="text-sm">Jumlah Laporan</span>
        </div>
        <p class="mt-2 text-2xl font-bold text-slate-800">
          {{ formatNumber(summary.report_count) }}
        </p>
      </div>
    </div>

    <!-- TREND CHART -->
    <div class="rounded-xl border border-slate-200 bg-white p-5">
      <div class="mb-5">
        <h2 class="font-semibold text-slate-800">
          Tren Omzet Harian
        </h2>
        <p class="mt-1 text-xs text-slate-500">
          Perbandingan total omzet toko dan omzet dari iklan.
        </p>
      </div>

      <div
        v-if="dailyTrend.length === 0"
        class="flex h-64 items-center justify-center text-sm text-slate-400"
      >
        Belum ada data tren pada periode ini.
      </div>

      <div v-else class="h-72">
        <Line
          :data="revenueChartData"
          :options="revenueChartOptions"
        />
      </div>
    </div>

    <!-- PLATFORM CHART -->
    <div class="grid grid-cols-1 gap-4 xl:grid-cols-2">
      <div class="rounded-xl border border-slate-200 bg-white p-5">
        <div class="mb-5">
          <h2 class="font-semibold text-slate-800">
            Perbandingan Platform
          </h2>
          <p class="mt-1 text-xs text-slate-500">
            Total omzet berdasarkan marketplace.
          </p>
        </div>

        <div
          v-if="platforms.length === 0"
          class="flex h-64 items-center justify-center text-sm text-slate-400"
        >
          Belum ada data platform.
        </div>

        <div v-else class="h-64">
          <Bar
            :data="platformChartData"
            :options="platformChartOptions"
          />
        </div>
      </div>

      <!-- PLATFORM DETAIL -->
      <div class="rounded-xl border border-slate-200 bg-white p-5">
        <div class="mb-4">
          <h2 class="font-semibold text-slate-800">
            Rincian Performa Platform
          </h2>
          <p class="mt-1 text-xs text-slate-500">
            Omzet, biaya iklan, dan ROAS setiap platform.
          </p>
        </div>

        <div
          v-if="platforms.length === 0"
          class="py-12 text-center text-sm text-slate-400"
        >
          Belum ada data platform.
        </div>

        <div v-else class="space-y-4">
          <div
            v-for="item in platforms"
            :key="item.platform"
            class="border-b border-slate-100 pb-4 last:border-0 last:pb-0"
          >
            <div class="mb-2 flex items-center justify-between">
              <span class="font-semibold text-slate-800">
                {{ platformLabel(item.platform) }}
              </span>

              <span class="text-sm font-semibold text-slate-800">
                {{ formatCurrency(item.total_revenue) }}
              </span>
            </div>

            <div class="grid grid-cols-2 gap-3 text-xs">
              <div>
                <p class="text-slate-400">Biaya Iklan</p>
                <p class="mt-1 font-medium text-slate-700">
                  {{ formatCurrency(item.ad_spend) }}
                </p>
              </div>

              <div>
                <p class="text-slate-400">ROAS</p>
                <p class="mt-1 font-semibold text-slate-700">
                  {{ item.roas.toFixed(2) }}x
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- BRANCH RANKING -->
    <div class="overflow-hidden rounded-xl border border-slate-200 bg-white">
      <div class="border-b border-slate-100 px-5 py-4">
        <div class="flex items-center gap-2">
          <Building2 :size="19" class="text-slate-500" />
          <h2 class="font-semibold text-slate-800">
            Performa E-Commerce per Cabang
          </h2>
        </div>

        <p class="mt-1 text-xs text-slate-500">
          Peringkat cabang berdasarkan total omzet toko.
        </p>
      </div>

      <div class="overflow-x-auto">
        <table class="w-full min-w-[900px] text-left text-sm">
          <thead class="bg-slate-50 text-xs uppercase text-slate-500">
            <tr>
              <th class="px-5 py-4">Peringkat</th>
              <th class="px-5 py-4">Cabang</th>
              <th class="px-5 py-4">Total Omzet</th>
              <th class="px-5 py-4">Omzet Iklan</th>
              <th class="px-5 py-4">Biaya Iklan</th>
              <th class="px-5 py-4">ROAS</th>
              <th class="px-5 py-4">Pesanan</th>
            </tr>
          </thead>

          <tbody class="divide-y divide-slate-100">
            <tr v-if="branchPerformance.length === 0">
              <td colspan="7" class="px-5 py-10 text-center text-slate-500">
                Belum ada data performa cabang.
              </td>
            </tr>

            <tr
              v-for="(item, index) in branchPerformance"
              :key="item.branch_id"
              class="transition hover:bg-slate-50"
            >
              <td class="px-5 py-4">
                <span
                  class="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-100 text-sm font-bold text-slate-700"
                >
                  {{ index + 1 }}
                </span>
              </td>

              <td class="px-5 py-4">
                <p class="font-semibold text-slate-800">
                  {{ item.branch_name }}
                </p>
                <p class="mt-1 text-xs text-slate-500">
                  {{ item.branch_code }}
                </p>
              </td>

              <td class="min-w-[190px] px-5 py-4">
                <p class="font-semibold text-slate-800">
                  {{ formatCurrency(item.total_revenue) }}
                </p>

                <div class="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-100">
                  <div
                    class="h-full rounded-full bg-slate-700"
                    :style="{
                      width: `${(item.total_revenue / maxBranchRevenue) * 100}%`,
                    }"
                  ></div>
                </div>
              </td>

              <td class="whitespace-nowrap px-5 py-4 text-slate-700">
                {{ formatCurrency(item.ads_revenue) }}
              </td>

              <td class="whitespace-nowrap px-5 py-4 text-slate-700">
                {{ formatCurrency(item.ad_spend) }}
              </td>

              <td class="px-5 py-4">
                <span class="rounded-md bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700">
                  {{ item.roas.toFixed(2) }}x
                </span>
              </td>

              <td class="px-5 py-4 text-slate-700">
                {{ formatNumber(item.orders_count) }}
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <div
        v-if="branchPerformance.length > 0"
        class="border-t border-slate-100 px-5 py-3 text-xs text-slate-500"
      >
        Menampilkan {{ branchPerformance.length }} cabang berdasarkan omzet tertinggi.
      </div>
    </div>

    <!-- LOADING -->
    <div
      v-if="loading"
      class="text-center text-xs text-slate-400"
    >
      Memperbarui data dashboard...
    </div>
  </div>
</template>
