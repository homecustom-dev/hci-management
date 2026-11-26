
<script setup lang="ts">
import { computed, onMounted, ref, watch } from "vue";
import {
  Package,
  Warehouse,
  ClipboardList,
  ArrowLeftRight,
  RefreshCw,
  Search,
  FileText,
  Download,
  ChevronLeft,
  ChevronRight,
  TrendingUp,
  TrendingDown,
  AlertTriangle,
  CheckCircle,
  Clock,
} from "lucide-vue-next";
import api from "@/services/api";
import BaseSelect from "@/components/common/BaseSelect.vue";

type TabType = "stock" | "card" | "transactions" | "opnames";

type Location = {
  id: number;
  name: string;
  location_type: "central" | "area" | "branch";
  is_active: boolean;
};

type Product = {
  id: number;
  code: string;
  name: string;
  category?: string | null;
  unit: string;
  minimum_stock?: number;
};

type Pagination = {
  current_page: number;
  last_page: number;
  total: number;
};

const activeTab = ref<TabType>("stock");

const locations = ref<Location[]>([]);
const products = ref<Product[]>([]);

const loading = ref(false);
const masterLoading = ref(false);
const error = ref("");
const success = ref("");

const stockRows = ref<any[]>([]);
const stockTotalRecords = ref(0);
const stockTotalQuantity = ref(0);

const cardData = ref<any>(null);

const transactionRows = ref<any[]>([]);
const opnameRows = ref<any[]>([]);

const pagination = ref<Pagination>({
  current_page: 1,
  last_page: 1,
  total: 0,
});

const filters = ref({
  location_id: "",
  product_id: "",
  type: "",
  status: "",
  date_from: "",
  date_to: "",
});

const tabs = [
  {
    key: "stock",
    label: "Laporan Stok",
    description: "Saldo stok seluruh lokasi gudang.",
    icon: Warehouse,
  },
  {
    key: "card",
    label: "Kartu Stok",
    description: "Riwayat pergerakan stok produk.",
    icon: ClipboardList,
  },
  {
    key: "transactions",
    label: "Laporan Transaksi",
    description: "Rekap barang masuk, keluar, dan mutasi.",
    icon: ArrowLeftRight,
  },
  {
    key: "opnames",
    label: "Laporan Stock Opname",
    description: "Hasil pemeriksaan dan selisih stok.",
    icon: FileText,
  },
] as const;

const locationOptions = computed(() => [
  { value: "", label: "Semua Lokasi" },
  ...locations.value
    .filter((location) => location.is_active)
    .map((location) => ({
      value: String(location.id),
      label: `${location.name} (${locationTypeLabel(location.location_type)})`,
    })),
]);

const productOptions = computed(() => [
  { value: "", label: "Pilih Produk" },
  ...products.value.map((product) => ({
    value: String(product.id),
    label: `${product.code} - ${product.name}`,
  })),
]);

const statusOptions = [
  { value: "", label: "Semua Status" },
  { value: "draft", label: "Draft" },
  { value: "posted", label: "Diposting" },
  { value: "cancelled", label: "Dibatalkan" },
];

const opnameStatusOptions = [
  { value: "", label: "Semua Status" },
  { value: "draft", label: "Draft" },
  { value: "submitted", label: "Menunggu Persetujuan" },
  { value: "approved", label: "Disetujui" },
  { value: "rejected", label: "Ditolak" },
];

const typeOptions = [
  { value: "", label: "Semua Jenis Transaksi" },
  { value: "incoming", label: "Barang Masuk" },
  { value: "outgoing", label: "Barang Keluar" },
  { value: "transfer", label: "Mutasi Stok" },
];

const stockNormalCount = computed(
  () => stockRows.value.filter((item) => item.stock_status === "normal").length
);

const stockLowCount = computed(
  () => stockRows.value.filter((item) => item.stock_status === "low_stock").length
);

const stockEmptyCount = computed(
  () => stockRows.value.filter((item) => item.stock_status === "out_of_stock").length
);

const selectedTab = computed(
  () => tabs.find((tab) => tab.key === activeTab.value)
);

function resetMessages() {
  error.value = "";
  success.value = "";
}

function locationTypeLabel(type?: string) {
  const labels: Record<string, string> = {
    central: "Pusat",
    area: "Area",
    branch: "Cabang",
  };

  return labels[type ?? ""] ?? type ?? "-";
}

function transactionTypeLabel(type?: string) {
  const labels: Record<string, string> = {
    incoming: "Barang Masuk",
    outgoing: "Barang Keluar",
    transfer: "Mutasi Stok",
    adjustment: "Penyesuaian",
  };

  return labels[type ?? ""] ?? type ?? "-";
}

function statusLabel(status?: string) {
  const labels: Record<string, string> = {
    draft: "Draft",
    posted: "Diposting",
    cancelled: "Dibatalkan",
    submitted: "Menunggu Persetujuan",
    approved: "Disetujui",
    rejected: "Ditolak",
  };

  return labels[status ?? ""] ?? status ?? "-";
}

function stockStatusLabel(status?: string) {
  const labels: Record<string, string> = {
    normal: "Normal",
    low_stock: "Stok Menipis",
    out_of_stock: "Stok Habis",
  };

  return labels[status ?? ""] ?? "-";
}

function stockStatusClass(status?: string) {
  if (status === "normal") {
    return "bg-slate-100 text-slate-700";
  }

  if (status === "low_stock") {
    return "bg-amber-50 text-amber-700";
  }

  return "bg-red-50 text-red-700";
}

function transactionStatusClass(status?: string) {
  if (status === "posted" || status === "approved") {
    return "bg-slate-100 text-slate-700";
  }

  if (status === "submitted") {
    return "bg-amber-50 text-amber-700";
  }

  if (status === "rejected" || status === "cancelled") {
    return "bg-red-50 text-red-700";
  }

  return "bg-slate-100 text-slate-600";
}

function formatNumber(value?: number | string | null) {
  return new Intl.NumberFormat("id-ID").format(Number(value ?? 0));
}

function formatDate(value?: string | null) {
  if (!value) return "-";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return value;

  return date.toLocaleDateString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function formatDateTime(value?: string | null) {
  if (!value) return "-";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return value;

  return date.toLocaleString("id-ID", {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

function locationName(location?: any) {
  if (!location) return "-";

  if (typeof location === "string") return location;

  return location.name ?? "-";
}

function productName(product?: any) {
  if (!product) return "-";

  return product.name ?? "-";
}

function resetFilters() {
  filters.value = {
    location_id: "",
    product_id: "",
    type: "",
    status: "",
    date_from: "",
    date_to: "",
  };

  pagination.value.current_page = 1;
  resetMessages();
  loadReport(1);
}

async function loadMasterData() {
  masterLoading.value = true;

  try {
    const [locationResponse, productResponse] = await Promise.all([
      api.get("/inventory/locations"),
      api.get("/inventory/products", {
        params: {
          per_page: 1000,
          status: "active",
        },
      }),
    ]);

    const locationData = locationResponse.data.data;
    locations.value = Array.isArray(locationData)
      ? locationData
      : locationData?.data ?? [];

    const productData = productResponse.data.data;
    products.value = Array.isArray(productData)
      ? productData
      : productData?.data ?? [];
  } catch (err: any) {
    error.value =
      err.response?.data?.message ??
      "Gagal mengambil data master inventory.";
  } finally {
    masterLoading.value = false;
  }
}

function setTab(tab: TabType) {
  activeTab.value = tab;
  filters.value = {
    location_id: "",
    product_id: "",
    type: "",
    status: "",
    date_from: "",
    date_to: "",
  };

  pagination.value.current_page = 1;
  resetMessages();
  loadReport(1);
}

async function loadStockSummary() {
  const response = await api.get(
    "/inventory/reports/stock-summary",
    {
      params: {
        location_id: filters.value.location_id || undefined,
        product_id: filters.value.product_id || undefined,
      },
    }
  );

  const result = response.data.data ?? {};

  stockRows.value = result.items ?? [];
  stockTotalRecords.value = Number(result.total_records ?? 0);
  stockTotalQuantity.value = Number(result.total_quantity ?? 0);
}

async function loadStockCard() {
  if (!filters.value.product_id || !filters.value.location_id) {
    cardData.value = null;
    return;
  }

  try {
    const response = await api.get(
      "/inventory/reports/stock-card",
      {
        params: {
          product_id: filters.value.product_id,
          location_id: filters.value.location_id,
          date_from: filters.value.date_from || undefined,
          date_to: filters.value.date_to || undefined,
        },
      }
    );

    console.log(
      "DETAIL KARTU STOK:",
      JSON.stringify(response.data.data, null, 2)
    );

    cardData.value = response.data.data ?? null;
  } catch (err: any) {
    error.value =
      err.response?.data?.message ?? "Gagal mengambil kartu stok.";
  }
}

async function loadTransactionReport(page = 1) {
  const response = await api.get(
    "/inventory/reports/transactions",
    {
      params: {
        location_id: filters.value.location_id || undefined,
        type: filters.value.type || undefined,
        status: filters.value.status || undefined,
        date_from: filters.value.date_from || undefined,
        date_to: filters.value.date_to || undefined,
        page,
        per_page: 15,
      },
    }
  );

  const result = response.data.data ?? {};

  transactionRows.value = result.data ?? [];

  pagination.value = {
    current_page: result.current_page ?? 1,
    last_page: result.last_page ?? 1,
    total: result.total ?? 0,
  };
}

async function loadOpnameReport(page = 1) {
  const response = await api.get(
    "/inventory/reports/stock-opnames",
    {
      params: {
        location_id: filters.value.location_id || undefined,
        status: filters.value.status || undefined,
        date_from: filters.value.date_from || undefined,
        date_to: filters.value.date_to || undefined,
        page,
        per_page: 15,
      },
    }
  );

  const result = response.data.data ?? {};

  opnameRows.value = result.data ?? [];

  pagination.value = {
    current_page: result.current_page ?? 1,
    last_page: result.last_page ?? 1,
    total: result.total ?? 0,
  };
}

async function loadReport(page = 1) {
  loading.value = true;
  resetMessages();

  try {
    if (activeTab.value === "stock") {
      await loadStockSummary();
    }

    if (activeTab.value === "card") {
      await loadStockCard();
    }

    if (activeTab.value === "transactions") {
      await loadTransactionReport(page);
    }

    if (activeTab.value === "opnames") {
      await loadOpnameReport(page);
    }
  } catch (err: any) {
    error.value =
      err.response?.data?.message ??
      "Gagal mengambil data laporan.";

    if (activeTab.value === "stock") stockRows.value = [];
    if (activeTab.value === "card") cardData.value = null;
    if (activeTab.value === "transactions") transactionRows.value = [];
    if (activeTab.value === "opnames") opnameRows.value = [];
  } finally {
    loading.value = false;
  }
}

function changePage(page: number) {
  if (
    page < 1 ||
    page > pagination.value.last_page ||
    loading.value
  ) {
    return;
  }

  loadReport(page);
}

function exportCSV() {
  let headers: string[] = [];
  let rows: any[][] = [];
  let filename = "laporan-inventory";

  if (activeTab.value === "stock") {
    headers = [
      "Kode Produk",
      "Nama Produk",
      "Kategori",
      "Lokasi",
      "Jenis Lokasi",
      "Area",
      "Jumlah Stok",
      "Satuan",
      "Minimum Stok",
      "Status Stok",
    ];

    rows = stockRows.value.map((item) => [
      item.product_code,
      item.product_name,
      item.category,
      item.location_name,
      locationTypeLabel(item.location_type),
      item.area_name,
      item.quantity,
      item.unit,
      item.minimum_stock,
      stockStatusLabel(item.stock_status),
    ]);

    filename = "laporan-stok";
  }

  if (activeTab.value === "card") {
    if (!cardData.value) {
      error.value = "Pilih produk dan lokasi terlebih dahulu.";
      return;
    }

    headers = [
      "Tanggal",
      "Nomor Transaksi",
      "Jenis",
      "Keterangan",
      "Barang Masuk",
      "Barang Keluar",
      "Saldo",
    ];

    rows = [
      [
        "",
        "",
        "",
        "Saldo Awal",
        "",
        "",
        cardData.value.opening_balance,
      ],
      ...(cardData.value.rows ?? []).map((item: any) => [
        item.date,
        item.number,
        transactionTypeLabel(item.type),
        item.description,
        item.incoming,
        item.outgoing,
        item.balance,
      ]),
    ];

    filename = "kartu-stok";
  }

  if (activeTab.value === "transactions") {
    headers = [
      "Nomor Transaksi",
      "Tanggal",
      "Jenis",
      "Lokasi Asal",
      "Lokasi Tujuan",
      "Status",
      "Jumlah Item",
    ];

    rows = transactionRows.value.map((item) => [
      item.transaction_number,
      item.transaction_date,
      transactionTypeLabel(item.type),
      locationName(item.source_location),
      locationName(item.destination_location),
      statusLabel(item.status),
      item.items?.length ?? 0,
    ]);

    filename = "laporan-transaksi";
  }

  if (activeTab.value === "opnames") {
    headers = [
      "Nomor Opname",
      "Tanggal",
      "Lokasi",
      "Status",
      "Jumlah Item",
      "Dibuat Oleh",
      "Disetujui Oleh",
    ];

    rows = opnameRows.value.map((item) => [
      item.opname_number,
      item.opname_date,
      locationName(item.location),
      statusLabel(item.status),
      item.items?.length ?? 0,
      item.created_by?.name ?? item.createdBy?.name ?? "-",
      item.approved_by?.name ?? item.approvedBy?.name ?? "-",
    ]);

    filename = "laporan-stock-opname";
  }

  const escapeCSV = (value: any) => {
    const text = String(value ?? "");
    return `"${text.replace(/"/g, '""')}"`;
  };

  const csv = [
    headers.map(escapeCSV).join(","),
    ...rows.map((row) => row.map(escapeCSV).join(",")),
  ].join("\r\n");

  const blob = new Blob(["\uFEFF" + csv], {
    type: "text/csv;charset=utf-8;",
  });

  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");

  link.href = url;
  link.download = `${filename}-${new Date().toISOString().slice(0, 10)}.csv`;
  link.click();

  URL.revokeObjectURL(url);
}

watch(
  () => [
    filters.value.location_id,
    filters.value.product_id,
    filters.value.type,
    filters.value.status,
    filters.value.date_from,
    filters.value.date_to,
  ],
  () => {
    pagination.value.current_page = 1;

    if (
      activeTab.value === "card" &&
      (!filters.value.product_id || !filters.value.location_id)
    ) {
      cardData.value = null;
      return;
    }

    loadReport(1);
  }
);

onMounted(async () => {
  await loadMasterData();
  await loadReport(1);
});
</script>

<template>
  <div class="space-y-6">
    <!-- HEADER -->
    <div class="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
      <div>
        <div class="flex items-center gap-2">
          <Package :size="24" class="text-slate-600" />
          <h1 class="text-2xl font-bold text-slate-800">
            Laporan Inventory
          </h1>
        </div>

        <p class="mt-1 text-sm text-slate-500">
          Pantau saldo stok, pergerakan barang, transaksi, dan hasil stock opname.
        </p>
      </div>

      <button
        type="button"
        @click="exportCSV"
        :disabled="loading"
        class="flex h-10 items-center justify-center gap-2 rounded-lg bg-slate-800 px-4 text-sm font-semibold text-white transition hover:bg-slate-700 disabled:opacity-50"
      >
        <Download :size="17" />
        Export CSV
      </button>
    </div>

    <!-- TAB MENU -->
    <div class="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
      <button
        v-for="tab in tabs"
        :key="tab.key"
        type="button"
        @click="setTab(tab.key)"
        :class="[
          'flex items-start gap-3 rounded-xl border bg-white p-4 text-left transition',
          activeTab === tab.key
            ? 'border-slate-500 ring-1 ring-slate-300'
            : 'border-slate-200 hover:bg-slate-50',
        ]"
      >
        <div class="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-600">
          <component :is="tab.icon" :size="20" />
        </div>

        <div>
          <p class="text-sm font-semibold text-slate-800">
            {{ tab.label }}
          </p>
          <p class="mt-1 text-xs text-slate-500">
            {{ tab.description }}
          </p>
        </div>
      </button>
    </div>

    <!-- NOTIFICATION -->
    <div
      v-if="error"
      class="rounded-lg border border-slate-200 bg-slate-50 p-3 text-sm text-slate-700"
    >
      {{ error }}
      <button type="button" @click="error = ''" class="ml-2 underline">
        Tutup
      </button>
    </div>

    <div
      v-if="success"
      class="rounded-lg border border-slate-200 bg-slate-50 p-3 text-sm text-slate-700"
    >
      {{ success }}
      <button type="button" @click="success = ''" class="ml-2 underline">
        Tutup
      </button>
    </div>

    <!-- FILTER -->
    <div class="rounded-xl border border-slate-200 bg-white p-4">
      <div class="mb-3">
        <h2 class="text-sm font-semibold text-slate-800">
          Filter Laporan
        </h2>
        <p class="mt-1 text-xs text-slate-500">
          {{ selectedTab?.description }}
        </p>
      </div>

      <div
        class="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-4"
      >
        <BaseSelect
          v-if="activeTab !== 'card'"
          v-model="filters.location_id"
          :options="locationOptions"
          placeholder="Semua Lokasi"
        />

        <BaseSelect
          v-if="activeTab === 'card'"
          v-model="filters.location_id"
          :options="locationOptions"
          placeholder="Pilih Lokasi"
        />

        <BaseSelect
          v-if="activeTab === 'stock' || activeTab === 'card'"
          v-model="filters.product_id"
          :options="productOptions"
          placeholder="Pilih Produk"
        />

        <BaseSelect
          v-if="activeTab === 'transactions'"
          v-model="filters.type"
          :options="typeOptions"
          placeholder="Semua Jenis Transaksi"
        />

        <BaseSelect
          v-if="activeTab === 'transactions'"
          v-model="filters.status"
          :options="statusOptions"
          placeholder="Semua Status"
        />

        <BaseSelect
          v-if="activeTab === 'opnames'"
          v-model="filters.status"
          :options="opnameStatusOptions"
          placeholder="Semua Status Opname"
        />

        <input
          v-if="activeTab !== 'stock'"
          v-model="filters.date_from"
          type="date"
          title="Dari tanggal"
          class="h-10 w-full rounded-lg border border-slate-200 px-3 text-sm outline-none focus:border-slate-400"
        />

        <input
          v-if="activeTab !== 'stock'"
          v-model="filters.date_to"
          type="date"
          title="Sampai tanggal"
          class="h-10 w-full rounded-lg border border-slate-200 px-3 text-sm outline-none focus:border-slate-400"
        />

        <div class="flex gap-2">
          <button
            type="button"
            @click="loadReport(1)"
            :disabled="loading || masterLoading"
            class="flex h-10 flex-1 items-center justify-center gap-2 rounded-lg border border-slate-200 px-3 text-sm text-slate-600 transition hover:bg-slate-50 disabled:opacity-50"
          >
            <RefreshCw
              :size="16"
              :class="loading ? 'animate-spin' : ''"
            />
            Refresh
          </button>

          <button
            type="button"
            @click="resetFilters"
            class="h-10 rounded-lg border border-slate-200 px-3 text-sm text-slate-600 transition hover:bg-slate-50"
          >
            Reset
          </button>
        </div>
      </div>

      <p
        v-if="activeTab === 'card' && (!filters.product_id || !filters.location_id)"
        class="mt-3 text-xs text-slate-500"
      >
        Pilih produk dan lokasi terlebih dahulu untuk menampilkan kartu stok.
      </p>
    </div>

    <!-- STOCK SUMMARY -->
    <template v-if="activeTab === 'stock'">
      <div class="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div class="rounded-xl border border-slate-200 bg-white p-5">
          <p class="text-sm text-slate-500">Total Data Stok</p>
          <p class="mt-2 text-2xl font-bold text-slate-800">
            {{ formatNumber(stockTotalRecords) }}
          </p>
          <p class="mt-1 text-xs text-slate-400">Produk per lokasi</p>
        </div>

        <div class="rounded-xl border border-slate-200 bg-white p-5">
          <p class="text-sm text-slate-500">Total Kuantitas</p>
          <p class="mt-2 text-2xl font-bold text-slate-800">
            {{ formatNumber(stockTotalQuantity) }}
          </p>
          <p class="mt-1 text-xs text-slate-400">Akumulasi seluruh stok</p>
        </div>

        <div class="rounded-xl border border-slate-200 bg-white p-5">
          <div class="flex items-center gap-2 text-slate-500">
            <CheckCircle :size="16" />
            <p class="text-sm">Stok Normal</p>
          </div>
          <p class="mt-2 text-2xl font-bold text-slate-800">
            {{ formatNumber(stockNormalCount) }}
          </p>
          <p class="mt-1 text-xs text-slate-400">Pada hasil filter</p>
        </div>

        <div class="rounded-xl border border-slate-200 bg-white p-5">
          <div class="flex items-center gap-2 text-slate-500">
            <AlertTriangle :size="16" />
            <p class="text-sm">Perlu Perhatian</p>
          </div>
          <p class="mt-2 text-2xl font-bold text-slate-800">
            {{ formatNumber(stockLowCount + stockEmptyCount) }}
          </p>
          <p class="mt-1 text-xs text-slate-400">
            {{ stockLowCount }} menipis · {{ stockEmptyCount }} habis
          </p>
        </div>
      </div>

      <div class="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <div class="flex flex-col gap-2 border-b border-slate-200 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 class="font-semibold text-slate-900">
              Saldo Stok Inventory
            </h2>
            <p class="mt-1 text-xs text-slate-500">
              Daftar jumlah barang pada setiap lokasi gudang.
            </p>
          </div>
          <span class="text-xs text-slate-500">
            {{ formatNumber(stockTotalRecords) }} data
          </span>
        </div>

        <div class="overflow-x-auto">
          <table class="w-full min-w-[1050px] text-left text-sm">
            <thead class="bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th class="px-5 py-4">No.</th>
                <th class="px-5 py-4">Produk</th>
                <th class="px-5 py-4">Kategori</th>
                <th class="px-5 py-4">Lokasi</th>
                <th class="px-5 py-4">Jenis Lokasi</th>
                <th class="px-5 py-4 text-right">Stok</th>
                <th class="px-5 py-4 text-right">Minimum</th>
                <th class="px-5 py-4">Status</th>
              </tr>
            </thead>

            <tbody class="divide-y divide-slate-100">
              <tr v-if="loading">
                <td colspan="8" class="px-5 py-12 text-center text-slate-500">
                  <RefreshCw :size="22" class="mx-auto mb-2 animate-spin" />
                  Memuat laporan stok...
                </td>
              </tr>

              <tr v-else-if="stockRows.length === 0">
                <td colspan="8" class="px-5 py-12 text-center text-slate-400">
                  <Warehouse :size="25" class="mx-auto mb-2" />
                  Belum ada data stok.
                </td>
              </tr>

              <tr
                v-for="(item, index) in stockRows"
                v-else
                :key="`${item.product_id}-${item.location_id}`"
                class="hover:bg-slate-50"
              >
                <td class="px-5 py-4 text-slate-500">
{{ Number(index) + 1 }}
                </td>

                <td class="px-5 py-4">
                  <p class="font-semibold text-slate-800">
                    {{ item.product_name }}
                  </p>
                  <p class="mt-1 text-xs text-slate-400">
                    {{ item.product_code }}
                  </p>
                </td>

                <td class="px-5 py-4 text-slate-600">
                  {{ item.category || "-" }}
                </td>

                <td class="px-5 py-4">
                  <p class="font-medium text-slate-700">
                    {{ item.location_name }}
                  </p>
                  <p class="mt-1 text-xs text-slate-400">
                    {{ item.area_name || "-" }}
                  </p>
                </td>

                <td class="px-5 py-4 text-slate-600">
                  {{ locationTypeLabel(item.location_type) }}
                </td>

                <td class="px-5 py-4 text-right font-semibold text-slate-800">
                  {{ formatNumber(item.quantity) }}
                  <span class="text-xs font-normal text-slate-400">
                    {{ item.unit }}
                  </span>
                </td>

                <td class="px-5 py-4 text-right text-slate-600">
                  {{ formatNumber(item.minimum_stock) }}
                </td>

                <td class="px-5 py-4">
                  <span
                    :class="[
                      'inline-flex rounded-full px-2.5 py-1 text-xs font-medium',
                      stockStatusClass(item.stock_status),
                    ]"
                  >
                    {{ stockStatusLabel(item.stock_status) }}
                  </span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </template>

    <!-- STOCK CARD -->
    <template v-if="activeTab === 'card'">
      <template v-if="cardData">
        <div class="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <div class="rounded-xl border border-slate-200 bg-white p-5">
            <p class="text-sm text-slate-500">Saldo Awal</p>
            <p class="mt-2 text-2xl font-bold text-slate-800">
              {{ formatNumber(cardData.opening_balance) }}
            </p>
          </div>

          <div class="rounded-xl border border-slate-200 bg-white p-5">
            <div class="flex items-center gap-2 text-slate-500">
              <TrendingUp :size="16" />
              <p class="text-sm">Total Barang Masuk</p>
            </div>
            <p class="mt-2 text-2xl font-bold text-slate-800">
              {{ formatNumber(cardData.total_incoming) }}
            </p>
          </div>

          <div class="rounded-xl border border-slate-200 bg-white p-5">
            <div class="flex items-center gap-2 text-slate-500">
              <TrendingDown :size="16" />
              <p class="text-sm">Total Barang Keluar</p>
            </div>
            <p class="mt-2 text-2xl font-bold text-slate-800">
              {{ formatNumber(cardData.total_outgoing) }}
            </p>
          </div>

          <div class="rounded-xl border border-slate-200 bg-white p-5">
            <p class="text-sm text-slate-500">Saldo Akhir</p>
            <p class="mt-2 text-2xl font-bold text-slate-800">
              {{ formatNumber(cardData.ending_balance) }}
            </p>
          </div>
        </div>

        <div class="overflow-hidden rounded-xl border border-slate-200 bg-white">
          <div class="border-b border-slate-200 p-5">
            <h2 class="font-semibold text-slate-900">
              Kartu Stok Produk
            </h2>
            <p class="mt-1 text-xs text-slate-500">
              Riwayat pergerakan stok berdasarkan produk dan lokasi yang dipilih.
            </p>
          </div>

          <div class="overflow-x-auto">
            <table class="w-full min-w-[850px] text-left text-sm">
              <thead class="bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th class="px-5 py-4">No.</th>
                  <th class="px-5 py-4">Tanggal</th>
                  <th class="px-5 py-4">Nomor Transaksi</th>
                  <th class="px-5 py-4">Keterangan</th>
                  <th class="px-5 py-4 text-right">Masuk</th>
                  <th class="px-5 py-4 text-right">Keluar</th>
                  <th class="px-5 py-4 text-right">Saldo</th>
                </tr>
              </thead>

<tbody class="divide-y divide-slate-100">
  <!-- SALDO AWAL -->
  <tr class="bg-slate-50">
    <td class="px-5 py-4 text-slate-500">-</td>
    <td class="px-5 py-4 text-slate-600">-</td>
    <td class="px-5 py-4 text-slate-600">-</td>
    <td class="px-5 py-4 font-semibold text-slate-800">
      Saldo Awal
    </td>
    <td class="px-5 py-4 text-right">-</td>
    <td class="px-5 py-4 text-right">-</td>
    <td class="px-5 py-4 text-right font-semibold text-slate-800">
      {{ formatNumber(cardData.opening_balance) }}
    </td>
  </tr>

  <!-- LOADING -->
  <tr v-if="loading">
    <td colspan="7" class="px-5 py-10 text-center text-slate-500">
      Memuat kartu stok...
    </td>
  </tr>

  <!-- DATA KOSONG -->
  <tr v-else-if="!cardData.rows || cardData.rows.length === 0">
    <td colspan="7" class="px-5 py-10 text-center text-slate-400">
      Belum ada pergerakan stok pada periode ini.
    </td>
  </tr>

  <!-- DATA TRANSAKSI -->
  <template v-else>
    <tr
      v-for="(item, index) in cardData.rows"
      :key="`${item.number}-${index}`"
      class="hover:bg-slate-50"
    >
      <td class="px-5 py-4 text-slate-500">
{{ Number(index) + 1 }}
      </td>

      <td class="px-5 py-4 text-slate-600">
        {{ formatDate(item.date) }}
      </td>

      <td class="px-5 py-4 font-medium text-slate-700">
        {{ item.number }}
      </td>

      <td class="px-5 py-4 text-slate-600">
        {{ item.description }}
      </td>

      <td class="px-5 py-4 text-right font-medium text-slate-700">
        {{ Number(item.incoming) > 0 ? formatNumber(item.incoming) : "-" }}
      </td>

      <td class="px-5 py-4 text-right font-medium text-slate-700">
        {{ Number(item.outgoing) > 0 ? formatNumber(item.outgoing) : "-" }}
      </td>

      <td class="px-5 py-4 text-right font-semibold text-slate-800">
        {{ formatNumber(item.balance) }}
      </td>
    </tr>
  </template>
</tbody>
            </table>
          </div>
        </div>
      </template>

      <div
        v-else
        class="rounded-xl border border-slate-200 bg-white px-5 py-16 text-center"
      >
        <ClipboardList :size="32" class="mx-auto mb-3 text-slate-400" />
        <h3 class="font-semibold text-slate-800">
          Pilih Produk dan Lokasi
        </h3>
        <p class="mt-1 text-sm text-slate-500">
          Tentukan produk, lokasi gudang, dan periode untuk melihat kartu stok.
        </p>
      </div>
    </template>

    <!-- TRANSACTION REPORT -->
    <template v-if="activeTab === 'transactions'">
      <div class="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div class="rounded-xl border border-slate-200 bg-white p-5">
          <p class="text-sm text-slate-500">Total Transaksi</p>
          <p class="mt-2 text-2xl font-bold text-slate-800">
            {{ formatNumber(pagination.total) }}
          </p>
        </div>

        <div class="rounded-xl border border-slate-200 bg-white p-5">
          <p class="text-sm text-slate-500">Data Halaman Ini</p>
          <p class="mt-2 text-2xl font-bold text-slate-800">
            {{ formatNumber(transactionRows.length) }}
          </p>
        </div>

        <div class="rounded-xl border border-slate-200 bg-white p-5">
          <p class="text-sm text-slate-500">Halaman</p>
          <p class="mt-2 text-2xl font-bold text-slate-800">
            {{ pagination.current_page }} / {{ pagination.last_page }}
          </p>
        </div>
      </div>

      <div class="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <div class="flex flex-col gap-2 border-b border-slate-200 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 class="font-semibold text-slate-900">
              Rekap Transaksi Inventory
            </h2>
            <p class="mt-1 text-xs text-slate-500">
              Data transaksi barang masuk, keluar, dan mutasi stok.
            </p>
          </div>
          <span class="text-xs text-slate-500">
            {{ formatNumber(pagination.total) }} transaksi
          </span>
        </div>

        <div class="overflow-x-auto">
          <table class="w-full min-w-[1050px] text-left text-sm">
            <thead class="bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th class="px-5 py-4">No.</th>
                <th class="px-5 py-4">Nomor Transaksi</th>
                <th class="px-5 py-4">Tanggal</th>
                <th class="px-5 py-4">Jenis</th>
                <th class="px-5 py-4">Lokasi Asal</th>
                <th class="px-5 py-4">Lokasi Tujuan</th>
                <th class="px-5 py-4">Jumlah Item</th>
                <th class="px-5 py-4">Status</th>
              </tr>
            </thead>

            <tbody class="divide-y divide-slate-100">
              <tr v-if="loading">
                <td colspan="8" class="px-5 py-12 text-center text-slate-500">
                  <RefreshCw :size="22" class="mx-auto mb-2 animate-spin" />
                  Memuat laporan transaksi...
                </td>
              </tr>

              <tr v-else-if="transactionRows.length === 0">
                <td colspan="8" class="px-5 py-12 text-center text-slate-400">
                  <FileText :size="25" class="mx-auto mb-2" />
                  Belum ada data transaksi.
                </td>
              </tr>

              <tr
                v-for="(item, index) in transactionRows"
                v-else
                :key="item.id"
                class="hover:bg-slate-50"
              >
                <td class="px-5 py-4 text-slate-500">
                  {{ (pagination.current_page - 1) * 15 + index + 1 }}
                </td>

                <td class="px-5 py-4">
                  <p class="font-semibold text-slate-800">
                    {{ item.transaction_number }}
                  </p>
                  <p class="mt-1 text-xs text-slate-400">
                    {{ item.reference_number || "Tanpa referensi" }}
                  </p>
                </td>

                <td class="px-5 py-4 text-slate-600">
                  {{ formatDate(item.transaction_date) }}
                </td>

                <td class="px-5 py-4 text-slate-600">
                  {{ transactionTypeLabel(item.type) }}
                </td>

                <td class="px-5 py-4 text-slate-600">
                  {{ locationName(item.source_location) }}
                </td>

                <td class="px-5 py-4 text-slate-600">
                  {{ locationName(item.destination_location) }}
                </td>

                <td class="px-5 py-4 text-slate-600">
                  {{ formatNumber(item.items?.length ?? 0) }} item
                </td>

                <td class="px-5 py-4">
                  <span
                    :class="[
                      'inline-flex rounded-full px-2.5 py-1 text-xs font-medium',
                      transactionStatusClass(item.status),
                    ]"
                  >
                    {{ statusLabel(item.status) }}
                  </span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <!-- PAGINATION -->
        <div class="flex flex-col gap-3 border-t border-slate-200 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
          <p class="text-xs text-slate-500">
            Total {{ formatNumber(pagination.total) }} transaksi
          </p>

          <div class="flex items-center gap-2">
            <button
              type="button"
              @click="changePage(pagination.current_page - 1)"
              :disabled="pagination.current_page <= 1 || loading"
              class="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ChevronLeft :size="17" />
            </button>

            <span class="text-sm text-slate-600">
              {{ pagination.current_page }} / {{ pagination.last_page }}
            </span>

            <button
              type="button"
              @click="changePage(pagination.current_page + 1)"
              :disabled="pagination.current_page >= pagination.last_page || loading"
              class="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ChevronRight :size="17" />
            </button>
          </div>
        </div>
      </div>
    </template>

    <!-- STOCK OPNAME REPORT -->
    <template v-if="activeTab === 'opnames'">
      <div class="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div class="rounded-xl border border-slate-200 bg-white p-5">
          <p class="text-sm text-slate-500">Total Stock Opname</p>
          <p class="mt-2 text-2xl font-bold text-slate-800">
            {{ formatNumber(pagination.total) }}
          </p>
        </div>

        <div class="rounded-xl border border-slate-200 bg-white p-5">
          <div class="flex items-center gap-2 text-slate-500">
            <Clock :size="16" />
            <p class="text-sm">Menunggu Persetujuan</p>
          </div>
          <p class="mt-2 text-2xl font-bold text-slate-800">
            {{ opnameRows.filter((item) => item.status === 'submitted').length }}
          </p>
          <p class="mt-1 text-xs text-slate-400">Pada halaman ini</p>
        </div>

        <div class="rounded-xl border border-slate-200 bg-white p-5">
          <div class="flex items-center gap-2 text-slate-500">
            <CheckCircle :size="16" />
            <p class="text-sm">Disetujui</p>
          </div>
          <p class="mt-2 text-2xl font-bold text-slate-800">
            {{ opnameRows.filter((item) => item.status === 'approved').length }}
          </p>
          <p class="mt-1 text-xs text-slate-400">Pada halaman ini</p>
        </div>
      </div>

      <div class="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <div class="flex flex-col gap-2 border-b border-slate-200 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 class="font-semibold text-slate-900">
              Riwayat Stock Opname
            </h2>
            <p class="mt-1 text-xs text-slate-500">
              Rekap pemeriksaan stok berdasarkan lokasi dan tanggal.
            </p>
          </div>
          <span class="text-xs text-slate-500">
            {{ formatNumber(pagination.total) }} data
          </span>
        </div>

        <div class="overflow-x-auto">
          <table class="w-full min-w-[1050px] text-left text-sm">
            <thead class="bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th class="px-5 py-4">No.</th>
                <th class="px-5 py-4">Nomor Opname</th>
                <th class="px-5 py-4">Tanggal</th>
                <th class="px-5 py-4">Lokasi</th>
                <th class="px-5 py-4">Jumlah Item</th>
                <th class="px-5 py-4">Dibuat Oleh</th>
                <th class="px-5 py-4">Disetujui Oleh</th>
                <th class="px-5 py-4">Status</th>
              </tr>
            </thead>

            <tbody class="divide-y divide-slate-100">
              <tr v-if="loading">
                <td colspan="8" class="px-5 py-12 text-center text-slate-500">
                  <RefreshCw :size="22" class="mx-auto mb-2 animate-spin" />
                  Memuat laporan stock opname...
                </td>
              </tr>

              <tr v-else-if="opnameRows.length === 0">
                <td colspan="8" class="px-5 py-12 text-center text-slate-400">
                  <ClipboardList :size="25" class="mx-auto mb-2" />
                  Belum ada data stock opname.
                </td>
              </tr>

              <tr
                v-for="(item, index) in opnameRows"
                v-else
                :key="item.id"
                class="hover:bg-slate-50"
              >
                <td class="px-5 py-4 text-slate-500">
                  {{ (pagination.current_page - 1) * 15 + index + 1 }}
                </td>

                <td class="px-5 py-4 font-semibold text-slate-800">
                  {{ item.opname_number }}
                </td>

                <td class="px-5 py-4 text-slate-600">
                  {{ formatDate(item.opname_date) }}
                </td>

                <td class="px-5 py-4 text-slate-600">
                  {{ locationName(item.location) }}
                </td>

                <td class="px-5 py-4 text-slate-600">
                  {{ formatNumber(item.items?.length ?? 0) }} item
                </td>

                <td class="px-5 py-4 text-slate-600">
                  {{ item.created_by?.name ?? item.createdBy?.name ?? "-" }}
                </td>

                <td class="px-5 py-4 text-slate-600">
                  {{ item.approved_by?.name ?? item.approvedBy?.name ?? "-" }}
                </td>

                <td class="px-5 py-4">
                  <span
                    :class="[
                      'inline-flex rounded-full px-2.5 py-1 text-xs font-medium',
                      transactionStatusClass(item.status),
                    ]"
                  >
                    {{ statusLabel(item.status) }}
                  </span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <!-- PAGINATION -->
        <div class="flex flex-col gap-3 border-t border-slate-200 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
          <p class="text-xs text-slate-500">
            Total {{ formatNumber(pagination.total) }} stock opname
          </p>

          <div class="flex items-center gap-2">
            <button
              type="button"
              @click="changePage(pagination.current_page - 1)"
              :disabled="pagination.current_page <= 1 || loading"
              class="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ChevronLeft :size="17" />
            </button>

            <span class="text-sm text-slate-600">
              {{ pagination.current_page }} / {{ pagination.last_page }}
            </span>

            <button
              type="button"
              @click="changePage(pagination.current_page + 1)"
              :disabled="pagination.current_page >= pagination.last_page || loading"
              class="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ChevronRight :size="17" />
            </button>
          </div>
        </div>
      </div>
    </template>
  </div>
</template>
