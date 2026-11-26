
<script setup lang="ts">
import { ref, computed, onMounted } from "vue";
import { RouterLink } from "vue-router";
import api from "@/services/api";

import {
  Users,
  Building2,
  MapPin,
  Wallet,
  ShoppingBag,
  Package,
  Receipt,
  RefreshCw,
  ArrowUpRight,
  Activity,
  BriefcaseBusiness,
  ChevronRight,
  LayoutDashboard,
  TrendingUp,
  Clock3,
  CircleCheck,
  AlertCircle,
} from "lucide-vue-next";

interface ActivityItem {
  id: number;
  title: string;
  description: string;
  time: string;
}

interface DashboardResponse {
  statistics?: {
    total_employees?: number;
    total_branches?: number;
    total_areas?: number;
    total_expense?: number;
  };
  activities?: ActivityItem[];
}

const loading = ref(true);
const error = ref("");

const summary = ref({
  totalEmployees: 0,
  totalBranches: 0,
  totalAreas: 0,
  totalExpense: 0,
});

const activities = ref<ActivityItem[]>([]);

const today = computed(() =>
  new Intl.DateTimeFormat("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date())
);

const currentMonth = new Intl.DateTimeFormat("id-ID", {
  month: "long",
  year: "numeric",
}).format(new Date());

function currency(value: number) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(value);
}

function formatDate(value: string) {
  if (!value) return "-";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return value;

  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(date);
}

const statistics = computed(() => [
  {
    title: "Total Karyawan",
    value: summary.value.totalEmployees.toLocaleString("id-ID"),
    description: "Karyawan terdaftar",
    icon: Users,
    iconStyle: "bg-blue-50 text-blue-600",
  },
  {
    title: "Total Cabang",
    value: summary.value.totalBranches.toLocaleString("id-ID"),
    description: "Cabang operasional",
    icon: Building2,
    iconStyle: "bg-violet-50 text-violet-600",
  },
  {
    title: "Total Area",
    value: summary.value.totalAreas.toLocaleString("id-ID"),
    description: "Wilayah perusahaan",
    icon: MapPin,
    iconStyle: "bg-emerald-50 text-emerald-600",
  },
  {
    title: "Pengeluaran",
    value: currency(summary.value.totalExpense),
    description: `Periode ${currentMonth}`,
    icon: Wallet,
    iconStyle: "bg-orange-50 text-orange-600",
  },
]);

const modules = [
  {
    title: "Human Resource",
    description: "Manajemen karyawan dan SDM",
    icon: Users,
    color: "bg-blue-50 text-blue-600",
    links: [
      { label: "Data Karyawan", path: "/hr/employees" },
      { label: "Master Jabatan", path: "/hr/positions" },
    ],
  },
  {
    title: "Finance",
    description: "Keuangan dan administrasi gaji",
    icon: Wallet,
    color: "bg-emerald-50 text-emerald-600",
    links: [
      { label: "Kas & Pengeluaran", path: "/finance/cashflow" },
      { label: "Payroll", path: "/finance/payroll" },
      { label: "Laporan", path: "/finance/reports" },
    ],
  },
  {
    title: "Admin Area",
    description: "Pengelolaan area dan cabang",
    icon: Building2,
    color: "bg-violet-50 text-violet-600",
    links: [
      { label: "Master Area", path: "/admin-area/master-area" },
      { label: "Master Cabang", path: "/admin-area/master-cabang" },
    ],
  },
  {
    title: "Inventory",
    description: "Persediaan dan pergerakan stok",
    icon: Package,
    color: "bg-orange-50 text-orange-600",
    links: [
      { label: "Master Barang", path: "/inventory/products" },
      { label: "Stok Barang", path: "/inventory/stocks" },
      { label: "Transaksi", path: "/inventory/transactions" },
    ],
  },
  {
    title: "E-Commerce",
    description: "Toko dan penjualan marketplace",
    icon: ShoppingBag,
    color: "bg-pink-50 text-pink-600",
    links: [
      { label: "Dashboard", path: "/ecommerce/dashboard" },
      { label: "Master Toko", path: "/ecommerce/stores" },
      { label: "Laporan Harian", path: "/ecommerce/reports" },
    ],
  },
];

async function loadDashboard() {
  loading.value = true;
  error.value = "";

  try {
    const response = await api.get("/dashboard");

    const data: DashboardResponse =
      response.data.data ?? response.data;

    const stats = data.statistics ?? {};

    summary.value = {
      totalEmployees: Number(stats.total_employees ?? 0),
      totalBranches: Number(stats.total_branches ?? 0),
      totalAreas: Number(stats.total_areas ?? 0),
      totalExpense: Number(stats.total_expense ?? 0),
    };

    activities.value = (data.activities ?? []).map((item) => ({
      ...item,
      time: formatDate(item.time),
    }));
  } catch (err: unknown) {
    console.error("Dashboard error:", err);

    const apiError = err as {
      response?: {
        data?: {
          message?: string;
        };
      };
    };

    error.value =
      apiError.response?.data?.message ??
      "Tidak dapat mengambil data dashboard.";
  } finally {
    loading.value = false;
  }
}

onMounted(loadDashboard);
</script>

<template>
  <main class="min-h-screen space-y-7 bg-slate-50/80 pb-10">

    <!-- TOP HEADER -->
    <section class="flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
      <div>
        <div class="flex items-center gap-2 text-xs font-medium text-slate-400">
          <LayoutDashboard :size="14" />
          <span>WORKSPACE</span>
          <ChevronRight :size="13" />
          <span class="text-blue-600">DASHBOARD</span>
        </div>

        <h1 class="mt-3 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
          Dashboard Overview
        </h1>

        <p class="mt-2 text-sm text-slate-500">
          Selamat datang di sistem manajemen Home Custom Indonesia.
        </p>
      </div>

      <div class="flex flex-wrap items-center gap-3">
        <div class="rounded-xl border border-slate-200 bg-white px-4 py-2.5">
          <div class="flex items-center gap-2 text-xs text-slate-400">
            <Clock3 :size="14" />
            Hari ini
          </div>
          <p class="mt-1 text-sm font-semibold text-slate-700">
            {{ today }}
          </p>
        </div>

        <button
          type="button"
          @click="loadDashboard"
          :disabled="loading"
          class="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-3 text-sm font-medium text-white transition hover:bg-slate-700 disabled:opacity-50"
        >
          <RefreshCw
            :size="16"
            :class="{ 'animate-spin': loading }"
          />
          Refresh Data
        </button>
      </div>
    </section>

    <!-- ERROR -->
    <div
      v-if="error"
      class="flex items-center gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
    >
      <AlertCircle :size="19" />
      {{ error }}
    </div>

    <!-- STATISTICS -->
    <section>

      <div class="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div
          v-for="item in statistics"
          :key="item.title"
          class="rounded-2xl border border-slate-200/80 bg-white p-5 transition hover:-translate-y-0.5"
        >
          <div class="flex items-center justify-between">
            <div
              class="flex h-11 w-11 items-center justify-center rounded-xl"
              :class="item.iconStyle"
            >
              <component :is="item.icon" :size="21" />
            </div>

            <span class="text-xs text-slate-400">
              Overview
            </span>
          </div>

          <p class="mt-5 text-sm font-medium text-slate-500">
            {{ item.title }}
          </p>

          <p class="mt-2 break-words text-2xl font-bold tracking-tight text-slate-900">
            {{ loading ? "..." : item.value }}
          </p>

          <p class="mt-2 text-xs text-slate-400">
            {{ item.description }}
          </p>
        </div>
      </div>
    </section>

    <!-- MAIN CONTENT -->
    <section class="grid grid-cols-1 gap-5 xl:grid-cols-3">

      <!-- FINANCE -->
      <div class="rounded-2xl border border-slate-200 bg-white p-5 xl:col-span-2 sm:p-6">
        <div class="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div class="flex items-center gap-2">
              <div class="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
                <Wallet :size="18" />
              </div>
              <h2 class="text-base font-bold text-slate-900">
                Financial Overview
              </h2>
            </div>

            <p class="mt-3 text-sm text-slate-500">
              Ringkasan pengeluaran perusahaan.
            </p>
          </div>

          <RouterLink
            to="/finance/reports"
            class="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:text-blue-800"
          >
            Lihat laporan
            <ArrowUpRight :size="15" />
          </RouterLink>
        </div>

        <div class="mt-6 rounded-xl bg-slate-50 p-5 sm:p-6">
          <p class="text-sm text-slate-500">
            Total Pengeluaran
          </p>

          <div class="mt-3 flex flex-wrap items-end justify-between gap-3">
            <div>
              <p class="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                {{ loading ? "Memuat..." : currency(summary.totalExpense) }}
              </p>

              <p class="mt-2 text-xs text-slate-400">
                Periode {{ currentMonth }}
              </p>
            </div>

            <div class="flex h-11 w-11 items-center justify-center rounded-xl bg-white text-emerald-600 ">
              <TrendingUp :size="22" />
            </div>
          </div>
        </div>

        <div class="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
          <RouterLink
            to="/finance/cashflow"
            class="group flex items-center justify-between rounded-xl border border-slate-200 p-4 transition hover:border-blue-200 hover:bg-blue-50/50"
          >
            <div class="flex items-center gap-3">
              <div class="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
                <Receipt :size="19" />
              </div>

              <div>
                <p class="text-sm font-semibold text-slate-800">
                  Kas & Pengeluaran
                </p>
                <p class="mt-1 text-xs text-slate-400">
                  Kelola transaksi
                </p>
              </div>
            </div>

            <ChevronRight :size="17" class="text-slate-400 transition group-hover:translate-x-1" />
          </RouterLink>

          <RouterLink
            to="/finance/payroll"
            class="group flex items-center justify-between rounded-xl border border-slate-200 p-4 transition hover:border-blue-200 hover:bg-blue-50/50"
          >
            <div class="flex items-center gap-3">
              <div class="flex h-10 w-10 items-center justify-center rounded-lg bg-violet-50 text-violet-600">
                <Wallet :size="19" />
              </div>

              <div>
                <p class="text-sm font-semibold text-slate-800">
                  Payroll
                </p>
                <p class="mt-1 text-xs text-slate-400">
                  Administrasi gaji
                </p>
              </div>
            </div>

            <ChevronRight :size="17" class="text-slate-400 transition group-hover:translate-x-1" />
          </RouterLink>
        </div>
      </div>

      <!-- OPERATIONAL HEALTH -->
      <div class="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
        <div class="flex items-center gap-2">
          <div class="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
            <Activity :size="18" />
          </div>

          <h2 class="text-base font-bold text-slate-900">
            Operational Overview
          </h2>
        </div>

        <p class="mt-2 text-sm text-slate-500">
          Ringkasan struktur operasional.
        </p>

        <div class="mt-6 space-y-5">
          <div>
            <div class="mb-2 flex items-center justify-between">
              <span class="text-sm text-slate-600">Karyawan</span>
              <span class="text-sm font-bold text-slate-900">
                {{ loading ? "..." : summary.totalEmployees }}
              </span>
            </div>
            <div class="h-2 overflow-hidden rounded-full bg-slate-100">
              <div class="h-full w-full rounded-full bg-blue-500"></div>
            </div>
          </div>

          <div>
            <div class="mb-2 flex items-center justify-between">
              <span class="text-sm text-slate-600">Cabang</span>
              <span class="text-sm font-bold text-slate-900">
                {{ loading ? "..." : summary.totalBranches }}
              </span>
            </div>
            <div class="h-2 overflow-hidden rounded-full bg-slate-100">
              <div class="h-full w-full rounded-full bg-violet-500"></div>
            </div>
          </div>

          <div>
            <div class="mb-2 flex items-center justify-between">
              <span class="text-sm text-slate-600">Area</span>
              <span class="text-sm font-bold text-slate-900">
                {{ loading ? "..." : summary.totalAreas }}
              </span>
            </div>
            <div class="h-2 overflow-hidden rounded-full bg-slate-100">
              <div class="h-full w-full rounded-full bg-emerald-500"></div>
            </div>
          </div>
        </div>

        <div class="mt-6 flex items-center gap-2 rounded-lg bg-emerald-50 p-3 text-xs text-emerald-700">
          <CircleCheck :size="16" />
          Ringkasan data operasional
        </div>
      </div>
    </section>

    <!-- MODULES -->
    <section>
      <div class="mb-4">
        <h2 class="text-base font-bold text-slate-900">
          Management Modules
        </h2>
        <p class="mt-1 text-sm text-slate-500">
          Akses seluruh bagian manajemen perusahaan.
        </p>
      </div>

      <div class="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        <div
          v-for="module in modules"
          :key="module.title"
          class="rounded-2xl border border-slate-200 bg-white p-5 transition hover:-translate-y-0.5"
        >
          <div class="flex items-start justify-between">
            <div
              class="flex h-12 w-12 items-center justify-center rounded-xl"
              :class="module.color"
            >
              <component :is="module.icon" :size="23" />
            </div>

            <span class="rounded-full bg-slate-100 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wide text-slate-500">
              Module
            </span>
          </div>

          <h3 class="mt-5 text-base font-bold text-slate-900">
            {{ module.title }}
          </h3>

          <p class="mt-1 text-sm text-slate-500">
            {{ module.description }}
          </p>

          <div class="mt-5 border-t border-slate-100 pt-4">
            <RouterLink
              v-for="link in module.links"
              :key="link.path"
              :to="link.path"
              class="group flex items-center justify-between rounded-lg px-2 py-2.5 text-sm text-slate-600 transition hover:bg-slate-50 hover:text-blue-700"
            >
              {{ link.label }}
              <ChevronRight
                :size="15"
                class="text-slate-400 transition group-hover:translate-x-1 group-hover:text-blue-600"
              />
            </RouterLink>
          </div>
        </div>
      </div>
    </section>

    <!-- RECENT ACTIVITIES -->
    <section class="overflow-hidden rounded-2xl border border-slate-200 bg-white">
      <div class="flex items-center justify-between border-b border-slate-100 px-5 py-5 sm:px-6">
        <div>
          <h2 class="text-base font-bold text-slate-900">
            Recent Activities
          </h2>
          <p class="mt-1 text-xs text-slate-400">
            Aktivitas transaksi Finance terbaru.
          </p>
        </div>

        <div class="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-50 text-slate-500">
          <Activity :size="19" />
        </div>
      </div>

      <div
        v-if="loading"
        class="px-5 py-12 text-center text-sm text-slate-400"
      >
        Memuat aktivitas...
      </div>

      <div
        v-else-if="activities.length === 0"
        class="px-5 py-12 text-center"
      >
        <div class="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-slate-50 text-slate-400">
          <Activity :size="22" />
        </div>
        <p class="mt-3 text-sm font-semibold text-slate-700">
          Belum ada aktivitas
        </p>
        <p class="mt-1 text-xs text-slate-400">
          Aktivitas transaksi akan ditampilkan di sini.
        </p>
      </div>

      <div v-else class="divide-y divide-slate-100">
        <div
          v-for="activity in activities"
          :key="activity.id"
          class="flex items-center gap-4 px-5 py-4 transition hover:bg-slate-50 sm:px-6"
        >
          <div class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
            <Receipt :size="18" />
          </div>

          <div class="min-w-0 flex-1">
            <p class="truncate text-sm font-semibold text-slate-800">
              {{ activity.title }}
            </p>
            <p class="mt-1 truncate text-xs text-slate-500">
              {{ activity.description }}
            </p>
          </div>

          <span class="shrink-0 text-xs text-slate-400">
            {{ activity.time }}
          </span>
        </div>
      </div>

      <div class="border-t border-slate-100 px-5 py-3 sm:px-6">
        <RouterLink
          to="/finance/reports"
          class="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:text-blue-800"
        >
          Lihat laporan Finance
          <ArrowUpRight :size="14" />
        </RouterLink>
      </div>
    </section>

    <!-- FOOTER -->
    <footer class="flex flex-col justify-between gap-2 border-t border-slate-200 pt-5 text-xs text-slate-400 sm:flex-row">
      <p>
        © {{ new Date().getFullYear() }} Home Custom Indonesia.
        All rights reserved.
      </p>
      <p>
        HCI Management System
      </p>
    </footer>

  </main>
</template>
