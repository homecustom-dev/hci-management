<script setup lang="ts">
import { ref, computed, onMounted, watch } from "vue";
import api from "@/services/api";
import BaseSelect from "@/components/common/BaseSelect.vue";
import {
  Package,
  Search,
  RefreshCw,
  Boxes,
  AlertTriangle,
  XCircle,
  Warehouse,
  Eye,
  ChevronLeft,
  ChevronRight,
  MapPin,
} from "lucide-vue-next";

interface InventoryProduct {
  id: number;
  code: string;
  name: string;
  category: string | null;
  unit: string;
  minimum_stock: number;
}

interface InventoryLocation {
  id: number;
  code: string;
  name: string;
  location_type: "central" | "area" | "branch";
  area?: {
    id: number;
    name: string;
  } | null;
  branch?: {
    id: number;
    name: string;
  } | null;
}

interface InventoryStock {
  id: number;
  product_id: number;
  inventory_location_id: number;
  quantity: number;
  product: InventoryProduct;
  location: InventoryLocation;
}

interface Pagination {
  current_page: number;
  last_page: number;
  per_page: number;
  total: number;
}

const loading = ref(false);
const errorMessage = ref("");
const stocks = ref<InventoryStock[]>([]);
const locations = ref<InventoryLocation[]>([]);

const summary = ref({
  total_products_with_stock: 0,
  total_quantity: 0,
  low_stock_count: 0,
  out_of_stock_count: 0,
  low_stock_items: [] as any[],
});

const search = ref("");
const category = ref("");
const locationType = ref("");
const locationId = ref("");
const stockStatus = ref("");

const currentPage = ref(1);
const perPage = ref(20);

const pagination = ref<Pagination>({
  current_page: 1,
  last_page: 1,
  per_page: 20,
  total: 0,
});

const selectedStock = ref<InventoryStock | null>(null);
const showDetailModal = ref(false);

const categoryOptions = [
  { label: "Semua Kategori", value: "" },
  { label: "Bahan Baku", value: "Bahan Baku" },
  { label: "Bahan Pendukung", value: "Bahan Pendukung" },
  { label: "Packaging", value: "Packaging" },
  { label: "Perlengkapan", value: "Perlengkapan" },
  { label: "Operasional", value: "Operasional" },
  { label: "Lainnya", value: "Lainnya" },
];

const locationTypeOptions = [
  { label: "Semua Gudang", value: "" },
  { label: "Gudang Pusat", value: "central" },
  { label: "Gudang Area", value: "area" },
  { label: "Gudang Cabang", value: "branch" },
];

const locationOptions = computed(() => [
  { label: "Semua Lokasi", value: "" },
  ...locations.value
    .filter((location) => {
      return !locationType.value ||
        location.location_type === locationType.value;
    })
    .map((location) => ({
      label: getLocationName(location),
      value: String(location.id),
    })),
]);

const statusOptions = [
  { label: "Semua Status", value: "" },
  { label: "Stok Aman", value: "safe" },
  { label: "Stok Menipis", value: "low" },
  { label: "Stok Habis", value: "empty" },
];

const perPageOptions = [
  { label: "10 Data", value: "10" },
  { label: "20 Data", value: "20" },
  { label: "50 Data", value: "50" },
  { label: "100 Data", value: "100" },
];

const visiblePages = computed(() => {
  const last = pagination.value.last_page;
  const current = pagination.value.current_page;
  const start = Math.max(1, current - 2);
  const end = Math.min(last, current + 2);

  const pages: number[] = [];

  for (let page = start; page <= end; page++) {
    pages.push(page);
  }

  return pages;
});

function getLocationName(location: InventoryLocation) {
  if (location.location_type === "central") {
    return `Gudang Pusat - ${location.name}`;
  }

  if (location.location_type === "area") {
    return `Gudang Area - ${location.name}`;
  }

  return `Gudang Cabang - ${location.name}`;
}

function getStockStatus(stock: InventoryStock) {
  const quantity = Number(stock.quantity);
  const minimum = Number(stock.product?.minimum_stock ?? 0);

  if (quantity <= 0) {
    return {
      label: "Stok Habis",
      class: "bg-red-50 text-red-700",
    };
  }

  if (quantity <= minimum) {
    return {
      label: "Stok Menipis",
      class: "bg-amber-50 text-amber-700",
    };
  }

  return {
    label: "Stok Aman",
    class: "bg-emerald-50 text-emerald-700",
  };
}

async function loadLocations() {
  try {
    const response = await api.get("/inventory/locations");

    locations.value = response.data.data ?? [];
  } catch (error) {
    console.error("Gagal mengambil lokasi:", error);
  }
}

async function loadStocks() {
  loading.value = true;
  errorMessage.value = "";

  try {
    const params: Record<string, any> = {
      page: currentPage.value,
      per_page: perPage.value,
    };

    if (search.value.trim()) {
      params.search = search.value.trim();
    }

    if (category.value) {
      params.category = category.value;
    }

    if (locationType.value) {
      params.location_type = locationType.value;
    }

    if (locationId.value) {
      params.location_id = locationId.value;
    }

    if (stockStatus.value === "low") {
      params.low_stock = 1;
    }

    if (stockStatus.value === "empty") {
      params.out_of_stock = 1;
    }

    const response = await api.get("/inventory/stocks", {
      params,
    });

    const result = response.data.data;

    stocks.value = result.data ?? [];

    pagination.value = {
      current_page: result.current_page ?? 1,
      last_page: result.last_page ?? 1,
      per_page: result.per_page ?? perPage.value,
      total: result.total ?? 0,
    };
  } catch (error: any) {
    errorMessage.value =
      error.response?.data?.message ??
      "Gagal mengambil data stok barang.";

    stocks.value = [];
  } finally {
    loading.value = false;
  }
}

async function loadSummary() {
  try {
    const params: Record<string, any> = {};

    if (locationType.value) {
      params.location_type = locationType.value;
    }

    if (locationId.value) {
      params.location_id = locationId.value;
    }

    const response = await api.get(
      "/inventory/stocks/summary",
      { params }
    );

    summary.value = {
      ...summary.value,
      ...response.data.data,
    };
  } catch (error) {
    console.error("Gagal mengambil ringkasan stok:", error);
  }
}

async function refreshData() {
  await Promise.all([
    loadStocks(),
    loadSummary(),
  ]);
}

function applyFilter() {
  currentPage.value = 1;
  refreshData();
}

function changePage(page: number) {
  if (
    page < 1 ||
    page > pagination.value.last_page ||
    page === currentPage.value
  ) {
    return;
  }

  currentPage.value = page;
  loadStocks();
}

function changePerPage(value: string | number | null) {
  if (!value) return;

  perPage.value = Number(value);
  currentPage.value = 1;
  loadStocks();
}

function openDetail(stock: InventoryStock) {
  selectedStock.value = stock;
  showDetailModal.value = true;
}

function closeDetail() {
  showDetailModal.value = false;
  selectedStock.value = null;
}

function formatNumber(value: number) {
  return new Intl.NumberFormat("id-ID").format(Number(value || 0));
}

function getTypeLabel(type: string) {
  const labels: Record<string, string> = {
    central: "Gudang Pusat",
    area: "Gudang Area",
    branch: "Gudang Cabang",
  };

  return labels[type] ?? type;
}

watch(locationType, () => {
  locationId.value = "";
  applyFilter();
});

onMounted(async () => {
  await loadLocations();
  await refreshData();
});
</script>

<template>
  <div class="space-y-6">

    <!-- HEADER -->
    <div class="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
      <div>
        <div class="flex items-center gap-3">
          <div class="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
            <Package :size="23" />
          </div>

          <div>
            <h1 class="text-2xl font-bold text-slate-800">
              Stok Barang
            </h1>
            <p class="mt-1 text-sm text-slate-500">
              Monitoring persediaan barang seluruh gudang HCI.
            </p>
          </div>
        </div>
      </div>

      <button
        @click="refreshData"
        :disabled="loading"
        class="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-slate-800 px-4 text-sm font-medium text-white transition hover:bg-slate-700 disabled:opacity-50"
      >
        <RefreshCw :size="16" :class="loading ? 'animate-spin' : ''" />
        Refresh Data
      </button>
    </div>

    <!-- SUMMARY -->
    <div class="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">

      <div class="rounded-xl border border-slate-200 bg-white p-5">
        <div class="flex items-center justify-between">
          <div>
            <p class="text-sm text-slate-500">
              Jenis Barang Tersedia
            </p>
            <h3 class="mt-2 text-2xl font-bold text-slate-800">
              {{ formatNumber(summary.total_products_with_stock) }}
            </h3>
          </div>

          <div class="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
            <Boxes :size="22" />
          </div>
        </div>
      </div>

      <div class="rounded-xl border border-slate-200 bg-white p-5">
        <div class="flex items-center justify-between">
          <div>
            <p class="text-sm text-slate-500">
              Total Kuantitas
            </p>
            <h3 class="mt-2 text-2xl font-bold text-slate-800">
              {{ formatNumber(summary.total_quantity) }}
            </h3>
          </div>

          <div class="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
            <Package :size="22" />
          </div>
        </div>
      </div>

      <div class="rounded-xl border border-slate-200 bg-white p-5">
        <div class="flex items-center justify-between">
          <div>
            <p class="text-sm text-slate-500">
              Stok Menipis
            </p>
            <h3 class="mt-2 text-2xl font-bold text-amber-600">
              {{ formatNumber(summary.low_stock_count) }}
            </h3>
          </div>

          <div class="flex h-11 w-11 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
            <AlertTriangle :size="22" />
          </div>
        </div>
      </div>

      <div class="rounded-xl border border-slate-200 bg-white p-5">
        <div class="flex items-center justify-between">
          <div>
            <p class="text-sm text-slate-500">
              Stok Habis
            </p>
            <h3 class="mt-2 text-2xl font-bold text-red-600">
              {{ formatNumber(summary.out_of_stock_count) }}
            </h3>
          </div>

          <div class="flex h-11 w-11 items-center justify-center rounded-xl bg-red-50 text-red-600">
            <XCircle :size="22" />
          </div>
        </div>
      </div>

    </div>

    <!-- FILTER -->
    <div class="rounded-xl border border-slate-200 bg-white p-4">
      <div class="mb-4 flex items-center justify-between">
        <h2 class="text-sm font-semibold text-slate-800">
          Filter Stok Barang
        </h2>

        <button
          @click="() => {
            search = '';
            category = '';
            locationType = '';
            locationId = '';
            stockStatus = '';
            currentPage = 1;
            refreshData();
          }"
          class="text-sm font-medium text-slate-500 hover:text-slate-800"
        >
          Reset Filter
        </button>
      </div>

      <div class="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-5">

        <div class="relative">
          <Search
            :size="17"
            class="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
          />

          <input
            v-model="search"
            @keyup.enter="applyFilter"
            type="text"
            placeholder="Cari kode / nama barang..."
            class="h-10 w-full rounded-lg border border-slate-200 bg-white pl-9 pr-3 text-sm outline-none transition focus:border-slate-400"
          />
        </div>

        <BaseSelect
          v-model="category"
          :options="categoryOptions"
          placeholder="Kategori"
        />

        <BaseSelect
          v-model="locationType"
          :options="locationTypeOptions"
          placeholder="Jenis Gudang"
        />

        <BaseSelect
          v-model="locationId"
          :options="locationOptions"
          placeholder="Lokasi Gudang"
        />

        <BaseSelect
          v-model="stockStatus"
          :options="statusOptions"
          placeholder="Status Stok"
        />

      </div>

      <div class="mt-3 flex justify-end">
        <button
          @click="applyFilter"
          class="inline-flex h-10 items-center gap-2 rounded-lg bg-slate-800 px-5 text-sm font-medium text-white hover:bg-slate-700"
        >
          <Search :size="16" />
          Terapkan Filter
        </button>
      </div>
    </div>

    <!-- ERROR -->
    <div
      v-if="errorMessage"
      class="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
    >
      {{ errorMessage }}
    </div>

    <!-- TABLE -->
    <div class="overflow-hidden rounded-xl border border-slate-200 bg-white">

      <div class="flex flex-col justify-between gap-3 border-b border-slate-100 px-5 py-4 sm:flex-row sm:items-center">
        <div>
          <h2 class="font-semibold text-slate-800">
            Daftar Persediaan
          </h2>
          <p class="mt-1 text-xs text-slate-500">
            Menampilkan {{ stocks.length }} dari
            {{ formatNumber(pagination.total) }} data stok.
          </p>
        </div>

        <div class="w-32">
          <BaseSelect
            :model-value="String(perPage)"
            :options="perPageOptions"
            @update:model-value="changePerPage"
          />
        </div>
      </div>

      <div class="overflow-x-auto">
        <table class="w-full min-w-[1050px] text-left text-sm">

          <thead class="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
            <tr>
              <th class="px-5 py-4">No</th>
              <th class="px-5 py-4">Barang</th>
              <th class="px-5 py-4">Kategori</th>
              <th class="px-5 py-4">Lokasi Gudang</th>
              <th class="px-5 py-4 text-right">Jumlah Stok</th>
              <th class="px-5 py-4 text-right">Minimum Stok</th>
              <th class="px-5 py-4 text-center">Status</th>
              <th class="px-5 py-4 text-center">Aksi</th>
            </tr>
          </thead>

          <tbody class="divide-y divide-slate-100">

            <tr v-if="loading">
              <td colspan="8" class="px-5 py-12 text-center text-slate-400">
                <RefreshCw :size="22" class="mx-auto mb-2 animate-spin" />
                Memuat data stok...
              </td>
            </tr>

            <tr v-else-if="stocks.length === 0">
              <td colspan="8" class="px-5 py-12 text-center">
                <Package :size="32" class="mx-auto mb-2 text-slate-300" />
                <p class="font-medium text-slate-600">
                  Belum ada data stok
                </p>
                <p class="mt-1 text-xs text-slate-400">
                  Data stok akan muncul setelah ada stok awal atau transaksi barang masuk.
                </p>
              </td>
            </tr>

            <tr
              v-for="(stock, index) in stocks"
              :key="stock.id"
              class="transition hover:bg-slate-50"
            >
              <td class="px-5 py-4 text-slate-500">
                {{
                  (pagination.current_page - 1) *
                  pagination.per_page + index + 1
                }}
              </td>

              <td class="px-5 py-4">
                <p class="font-semibold text-slate-800">
                  {{ stock.product?.name ?? "-" }}
                </p>
                <p class="mt-1 text-xs text-slate-400">
                  {{ stock.product?.code ?? "-" }}
                </p>
              </td>

              <td class="px-5 py-4 text-slate-600">
                {{ stock.product?.category ?? "-" }}
              </td>

              <td class="px-5 py-4">
                <div class="flex items-start gap-2">
                  <MapPin :size="16" class="mt-0.5 shrink-0 text-slate-400" />
                  <div>
                    <p class="font-medium text-slate-700">
                      {{ stock.location?.name ?? "-" }}
                    </p>
                    <p class="mt-1 text-xs text-slate-400">
                      {{ getTypeLabel(stock.location?.location_type ?? "") }}
                    </p>
                  </div>
                </div>
              </td>

              <td class="px-5 py-4 text-right">
                <span class="font-semibold text-slate-800">
                  {{ formatNumber(stock.quantity) }}
                </span>
                <span class="ml-1 text-xs text-slate-400">
                  {{ stock.product?.unit }}
                </span>
              </td>

              <td class="px-5 py-4 text-right text-slate-600">
                {{ formatNumber(stock.product?.minimum_stock ?? 0) }}
                {{ stock.product?.unit }}
              </td>

              <td class="px-5 py-4 text-center">
                <span
                  class="inline-flex rounded-full px-3 py-1 text-xs font-medium"
                  :class="getStockStatus(stock).class"
                >
                  {{ getStockStatus(stock).label }}
                </span>
              </td>

              <td class="px-5 py-4 text-center">
                <button
                  @click="openDetail(stock)"
                  class="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-slate-600 transition hover:bg-slate-100"
                >
                  <Eye :size="15" />
                  Detail
                </button>
              </td>
            </tr>

          </tbody>
        </table>
      </div>

      <!-- PAGINATION -->
      <div class="flex flex-col justify-between gap-3 border-t border-slate-100 px-5 py-4 sm:flex-row sm:items-center">
        <p class="text-xs text-slate-500">
          Total {{ formatNumber(pagination.total) }} data stok
        </p>

        <div class="flex items-center gap-1">
          <button
            @click="changePage(currentPage - 1)"
            :disabled="currentPage <= 1"
            class="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <ChevronLeft :size="17" />
          </button>

          <button
            v-for="page in visiblePages"
            :key="page"
            @click="changePage(page)"
            class="h-9 min-w-9 rounded-lg border px-3 text-sm transition"
            :class="page === currentPage
              ? 'border-slate-800 bg-slate-800 text-white'
              : 'border-slate-200 text-slate-600 hover:bg-slate-50'"
          >
            {{ page }}
          </button>

          <button
            @click="changePage(currentPage + 1)"
            :disabled="currentPage >= pagination.last_page"
            class="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <ChevronRight :size="17" />
          </button>
        </div>
      </div>

    </div>

    <!-- DETAIL MODAL -->
    <div
      v-if="showDetailModal && selectedStock"
      class="fixed inset-0 z-[80] flex items-center justify-center bg-slate-900/40 p-4"
      @click.self="closeDetail"
    >
      <div class="w-full max-w-lg overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl">

        <div class="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <div>
            <h3 class="font-semibold text-slate-800">
              Detail Stok Barang
            </h3>
            <p class="mt-1 text-xs text-slate-500">
              Informasi persediaan barang berdasarkan lokasi.
            </p>
          </div>

          <button
            @click="closeDetail"
            class="rounded-lg p-2 text-slate-400 hover:bg-slate-100"
          >
            <X :size="19" />
          </button>
        </div>

        <div class="space-y-4 p-5">

          <div>
            <p class="text-xs text-slate-400">Nama Barang</p>
            <p class="mt-1 font-semibold text-slate-800">
              {{ selectedStock.product?.name }}
            </p>
          </div>

          <div class="grid grid-cols-2 gap-4">
            <div>
              <p class="text-xs text-slate-400">Kode Barang</p>
              <p class="mt-1 text-sm font-medium text-slate-700">
                {{ selectedStock.product?.code }}
              </p>
            </div>

            <div>
              <p class="text-xs text-slate-400">Kategori</p>
              <p class="mt-1 text-sm font-medium text-slate-700">
                {{ selectedStock.product?.category ?? "-" }}
              </p>
            </div>

            <div>
              <p class="text-xs text-slate-400">Jenis Gudang</p>
              <p class="mt-1 text-sm font-medium text-slate-700">
                {{ getTypeLabel(selectedStock.location?.location_type ?? "") }}
              </p>
            </div>

            <div>
              <p class="text-xs text-slate-400">Lokasi</p>
              <p class="mt-1 text-sm font-medium text-slate-700">
                {{ selectedStock.location?.name }}
              </p>
            </div>
          </div>

          <div class="rounded-xl bg-slate-50 p-4">
            <p class="text-xs text-slate-500">
              Jumlah Persediaan
            </p>

            <div class="mt-2 flex items-end justify-between">
              <h2 class="text-3xl font-bold text-slate-800">
                {{ formatNumber(selectedStock.quantity) }}
              </h2>

              <span class="text-sm text-slate-500">
                {{ selectedStock.product?.unit }}
              </span>
            </div>
          </div>

          <div class="flex items-center justify-between">
            <span class="text-sm text-slate-500">
              Minimum Stok
            </span>
            <span class="text-sm font-semibold text-slate-800">
              {{ formatNumber(selectedStock.product?.minimum_stock ?? 0) }}
              {{ selectedStock.product?.unit }}
            </span>
          </div>

          <div class="flex items-center justify-between">
            <span class="text-sm text-slate-500">
              Status Persediaan
            </span>
            <span
              class="rounded-full px-3 py-1 text-xs font-medium"
              :class="getStockStatus(selectedStock).class"
            >
              {{ getStockStatus(selectedStock).label }}
            </span>
          </div>

        </div>

        <div class="flex justify-end border-t border-slate-100 px-5 py-4">
          <button
            @click="closeDetail"
            class="rounded-lg bg-slate-800 px-5 py-2.5 text-sm font-medium text-white hover:bg-slate-700"
          >
            Tutup
          </button>
        </div>

      </div>
    </div>

  </div>
</template>
