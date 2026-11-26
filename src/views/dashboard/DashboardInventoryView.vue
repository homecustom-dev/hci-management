
<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import {
  Package,
  Warehouse,
  Store,
  AlertTriangle,
  ArrowDownToLine,
  ArrowUpFromLine,
  ArrowLeftRight,
  RefreshCw,
  ClipboardList,
  FileChartColumn,
  Boxes,
  MapPin,
} from "lucide-vue-next";
import api from "@/services/api";

interface InventoryDashboard {
  total_products: number;
  central_stock: number;
  branch_stock: number;
  low_stock_count: number;
  incoming_today: number;
  outgoing_today: number;
  low_stock_items: Array<{
    id: number;
    code: string;
    name: string;
    unit: string;
    quantity: number;
    minimum_stock: number;
    location_name: string;
  }>;
  recent_transactions: Array<{
    id: number;
    transaction_number: string;
    transaction_type: string;
    location_name: string;
    transaction_date: string;
    total_items: number;
  }>;
}

const loading = ref(false);
const errorMessage = ref("");

const dashboard = ref<InventoryDashboard>({
  total_products: 0,
  central_stock: 0,
  branch_stock: 0,
  low_stock_count: 0,
  incoming_today: 0,
  outgoing_today: 0,
  low_stock_items: [],
  recent_transactions: [],
});

const stats = computed(() => [
  {
    label: "Total Jenis Barang",
    value: dashboard.value.total_products,
    description: "Barang terdaftar",
    icon: Package,
    iconClass: "bg-blue-50 text-blue-600",
  },
  {
    label: "Stok Gudang Pusat",
    value: dashboard.value.central_stock,
    description: "Total kuantitas stok",
    icon: Warehouse,
    iconClass: "bg-indigo-50 text-indigo-600",
  },
  {
    label: "Stok Seluruh Cabang",
    value: dashboard.value.branch_stock,
    description: "Total kuantitas stok",
    icon: Store,
    iconClass: "bg-emerald-50 text-emerald-600",
  },
  {
    label: "Stok Menipis",
    value: dashboard.value.low_stock_count,
    description: "Di bawah stok minimum",
    icon: AlertTriangle,
    iconClass: "bg-amber-50 text-amber-600",
  },
]);

const quickActions = [
  {
    label: "Master Barang",
    description: "Kelola data barang",
    icon: Package,
    to: "/inventory/products",
  },
  {
    label: "Lokasi Gudang",
    description: "Kelola lokasi stok",
    icon: MapPin,
    to: "/inventory/locations",
  },
  {
    label: "Stok Barang",
    description: "Lihat stok per lokasi",
    icon: Boxes,
    to: "/inventory/stocks",
  },
  {
    label: "Barang Masuk",
    description: "Catat penerimaan barang",
    icon: ArrowDownToLine,
    to: "/inventory/transactions?type=incoming",
  },
  {
    label: "Barang Keluar",
    description: "Catat pengeluaran barang",
    icon: ArrowUpFromLine,
    to: "/inventory/transactions?type=outgoing",
  },
{
  label: "Mutasi Stok",
  description: "Pindah antar lokasi",
  icon: ArrowLeftRight,
  to: "/inventory/transactions?type=transfer",
},
  {
    label: "Stock Opname",
    description: "Periksa stok fisik",
    icon: ClipboardList,
    to: "/inventory/stock-opnames",
  },
  {
    label: "Laporan",
    description: "Rekap inventory",
    icon: FileChartColumn,
    to: "/inventory/reports",
  },
];

function formatNumber(value: number) {
  return new Intl.NumberFormat("id-ID").format(value || 0);
}

function formatDate(value: string) {
  if (!value) return "-";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "-";

  return date.toLocaleDateString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function transactionLabel(type: string) {
  const labels: Record<string, string> = {
    incoming: "Barang Masuk",
    outgoing: "Barang Keluar",
    transfer: "Mutasi Stok",
    adjustment: "Penyesuaian",
  };

  return labels[type] || type;
}

function transactionBadge(type: string) {
  const classes: Record<string, string> = {
    incoming: "badge-success",
    outgoing: "badge-warning",
    transfer: "badge-info",
    adjustment: "badge-neutral",
  };

  return classes[type] || "badge-neutral";
}

async function loadDashboard() {
  loading.value = true;
  errorMessage.value = "";

  try {
    const response = await api.get("/inventory/dashboard");

    dashboard.value = {
      ...dashboard.value,
      ...(response.data?.data || {}),
    };
  } catch (error: any) {
    errorMessage.value =
      error.response?.data?.message ||
      "Data dashboard belum dapat dimuat. Periksa koneksi atau endpoint API.";
  } finally {
    loading.value = false;
  }
}

onMounted(loadDashboard);
</script>

<template>
  <div class="page-container space-y-6">
    <!-- PAGE HEADER -->
    <div class="page-heading mb-0">
      <div>
        <h1>Dashboard Inventory</h1>
        <p class="page-description">
          Ringkasan pengelolaan barang dan persediaan Home Custom Indonesia.
        </p>
      </div>

      <button
        type="button"
        class="btn btn-secondary"
        :disabled="loading"
        @click="loadDashboard"
      >
        <RefreshCw
          :size="16"
          :class="{ 'animate-spin': loading }"
        />
        Refresh Data
      </button>
    </div>

    <!-- ERROR MESSAGE -->
    <div
      v-if="errorMessage"
      class="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
    >
      {{ errorMessage }}
    </div>

    <!-- STATISTICS -->
    <section class="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <div
        v-for="item in stats"
        :key="item.label"
        class="card p-5"
      >
        <div class="flex items-start justify-between gap-3">
          <div>
            <p class="text-sm font-medium text-slate-500">
              {{ item.label }}
            </p>

            <p class="mt-3 text-2xl font-bold tracking-tight text-slate-900">
              {{ loading ? "..." : formatNumber(item.value) }}
            </p>

            <p class="mt-1 text-xs text-slate-400">
              {{ item.description }}
            </p>
          </div>

          <div
            class="rounded-xl p-3"
            :class="item.iconClass"
          >
            <component :is="item.icon" :size="21" />
          </div>
        </div>
      </div>
    </section>

    <!-- QUICK ACTIONS -->
    <section class="space-y-3">
      <div>
        <h2 class="text-base font-semibold text-slate-800">
          Menu Inventory
        </h2>
        <p class="mt-1 text-sm text-muted">
          Pilih menu untuk mengelola aktivitas persediaan barang.
        </p>
      </div>

      <div class="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <RouterLink
          v-for="item in quickActions"
          :key="item.to"
          :to="item.to"
          class="card group flex items-center gap-3 p-4 transition hover:-translate-y-0.5 hover:border-blue-200 hover:shadow-md"
        >
          <div class="rounded-lg bg-blue-50 p-3 text-blue-600 transition group-hover:bg-blue-100">
            <component :is="item.icon" :size="21" />
          </div>

          <div class="min-w-0">
            <p class="text-sm font-semibold text-slate-800">
              {{ item.label }}
            </p>
            <p class="mt-1 text-xs text-muted">
              {{ item.description }}
            </p>
          </div>
        </RouterLink>
      </div>
    </section>

    <!-- DAILY TRANSACTIONS -->
    <section>
      <div class="mb-3">
        <h2 class="text-base font-semibold text-slate-800">
          Aktivitas Hari Ini
        </h2>
        <p class="mt-1 text-sm text-muted">
          Ringkasan pergerakan barang masuk dan keluar.
        </p>
      </div>

      <div class="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div class="card p-5">
          <div class="flex items-center gap-4">
            <div class="rounded-xl bg-emerald-50 p-3 text-emerald-600">
              <ArrowDownToLine :size="23" />
            </div>

            <div>
              <p class="text-sm text-muted">Barang Masuk Hari Ini</p>
              <p class="mt-1 text-2xl font-bold text-slate-900">
                {{ loading ? "..." : formatNumber(dashboard.incoming_today) }}
              </p>
            </div>
          </div>
        </div>

        <div class="card p-5">
          <div class="flex items-center gap-4">
            <div class="rounded-xl bg-amber-50 p-3 text-amber-600">
              <ArrowUpFromLine :size="23" />
            </div>

            <div>
              <p class="text-sm text-muted">Barang Keluar Hari Ini</p>
              <p class="mt-1 text-2xl font-bold text-slate-900">
                {{ loading ? "..." : formatNumber(dashboard.outgoing_today) }}
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- LOW STOCK -->
    <section class="card overflow-hidden">
      <div class="card-header">
        <div>
          <h3>Stok Menipis</h3>
          <p class="mt-1 text-xs text-muted">
            Barang yang memiliki stok di bawah batas minimum.
          </p>
        </div>

        <span class="badge badge-warning">
          {{ formatNumber(dashboard.low_stock_count) }} Barang
        </span>
      </div>

      <div class="table-wrapper border-0 rounded-none">
        <table class="min-w-[650px]">
          <thead>
            <tr>
              <th>Kode Barang</th>
              <th>Nama Barang</th>
              <th>Lokasi</th>
              <th class="text-right">Stok Saat Ini</th>
              <th class="text-right">Stok Minimum</th>
              <th>Status</th>
            </tr>
          </thead>

          <tbody>
            <tr
              v-for="item in dashboard.low_stock_items"
              :key="item.id"
            >
              <td class="font-medium text-slate-500">
                {{ item.code }}
              </td>

              <td class="font-semibold text-slate-800">
                {{ item.name }}
              </td>

              <td>{{ item.location_name }}</td>

              <td class="text-right font-semibold text-slate-700">
                {{ formatNumber(item.quantity) }} {{ item.unit }}
              </td>

              <td class="text-right">
                {{ formatNumber(item.minimum_stock) }} {{ item.unit }}
              </td>

              <td>
                <span class="badge badge-warning">
                  Stok Menipis
                </span>
              </td>
            </tr>

            <tr v-if="loading">
              <td colspan="6" class="py-10 text-center text-muted">
                Memuat data stok...
              </td>
            </tr>

            <tr
              v-else-if="dashboard.low_stock_items.length === 0"
            >
              <td colspan="6">
                <div class="empty-state">
                  <Package :size="30" />
                  <h3>Belum Ada Stok Menipis</h3>
                  <p class="text-xs">
                    Semua stok barang masih berada dalam batas minimum.
                  </p>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <!-- RECENT TRANSACTIONS -->
    <section class="card overflow-hidden">
      <div class="card-header">
        <div>
          <h3>Transaksi Terbaru</h3>
          <p class="mt-1 text-xs text-muted">
            Riwayat aktivitas inventory.
          </p>
        </div>
      </div>

      <div class="table-wrapper border-0 rounded-none">
        <table class="min-w-[650px]">
          <thead>
            <tr>
              <th>Nomor Transaksi</th>
              <th>Jenis Transaksi</th>
              <th>Lokasi</th>
              <th>Tanggal</th>
              <th class="text-right">Jumlah Barang</th>
            </tr>
          </thead>

          <tbody>
            <tr
              v-for="item in dashboard.recent_transactions"
              :key="item.id"
            >
              <td class="font-semibold text-slate-800">
                {{ item.transaction_number }}
              </td>

              <td>
                <span
                  class="badge"
                  :class="transactionBadge(item.transaction_type)"
                >
                  {{ transactionLabel(item.transaction_type) }}
                </span>
              </td>

              <td>{{ item.location_name }}</td>

              <td>{{ formatDate(item.transaction_date) }}</td>

              <td class="text-right font-medium">
                {{ formatNumber(item.total_items) }}
              </td>
            </tr>

            <tr v-if="loading">
              <td colspan="5" class="py-10 text-center text-muted">
                Memuat transaksi...
              </td>
            </tr>

            <tr
              v-else-if="dashboard.recent_transactions.length === 0"
            >
              <td colspan="5">
                <div class="empty-state">
                  <ClipboardList :size="30" />
                  <h3>Belum Ada Transaksi</h3>
                  <p class="text-xs">
                    Transaksi inventory akan ditampilkan di sini.
                  </p>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>
  </div>
</template>
