
<script setup lang="ts">
import { onMounted, onBeforeUnmount, ref, watch, computed } from "vue";
import {
  Plus,
  RefreshCw,
  Pencil,
  Trash2,
  Search,
  ChevronLeft,
  ChevronRight,
  X,
  FileText,
  Wallet,
  Megaphone,
  ShoppingCart,
} from "lucide-vue-next";
import api from "@/services/api";
import BaseSelect from "@/components/common/BaseSelect.vue";

interface Branch {
  id: number;
  code: string;
  name: string;
}

interface EcommerceStore {
  id: number;
  branch_id: number;
  platform: string;
  store_name: string;
  branch?: Branch;
}

interface Report {
  id: number;
  ecommerce_store_id: number;
  report_date: string;
  total_revenue: string | number;
  ads_revenue: string | number;
  ad_spend: string | number;
  orders_count: number;
  items_sold: number;
  completed_orders: number;
  cancelled_orders: number;
  ad_impressions: number;
  ad_clicks: number;
  notes: string | null;
  roas?: number;
  ctr?: number;
  store?: EcommerceStore;
}

interface Pagination {
  current_page: number;
  last_page: number;
  total: number;
}

const reports = ref<Report[]>([]);
const branches = ref<Branch[]>([]);
const stores = ref<EcommerceStore[]>([]);

const loading = ref(false);
const saving = ref(false);
const showModal = ref(false);
const editingId = ref<number | null>(null);
const notification = ref("");
const errorMessage = ref("");

const branchFilter = ref("");
const storeFilter = ref("");
const platformFilter = ref("");
const dateFrom = ref("");
const dateTo = ref("");

const pagination = ref<Pagination>({
  current_page: 1,
  last_page: 1,
  total: 0,
});

const form = ref({
  ecommerce_store_id: "",
  report_date: new Date().toLocaleDateString("en-CA"),
  total_revenue: 0,
  ads_revenue: 0,
  ad_spend: 0,
  orders_count: 0,
  items_sold: 0,
  completed_orders: 0,
  cancelled_orders: 0,
  ad_impressions: 0,
  ad_clicks: 0,
  notes: "",
});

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

const storeOptions = computed(() => [
  { label: "Pilih Toko", value: "" },
  ...stores.value
    .filter((store) => {
      return !form.value.ecommerce_store_id ||
        true;
    })
    .map((store) => ({
      label: `${store.store_name} (${platformLabel(store.platform)})`,
      value: String(store.id),
    })),
]);

const filterStoreOptions = computed(() => [
  { label: "Semua Toko", value: "" },
  ...stores.value.map((store) => ({
    label: `${store.store_name} (${platformLabel(store.platform)})`,
    value: String(store.id),
  })),
]);

const totalRevenue = computed(() =>
  reports.value.reduce((sum, item) => sum + Number(item.total_revenue || 0), 0)
);

const totalAdsRevenue = computed(() =>
  reports.value.reduce((sum, item) => sum + Number(item.ads_revenue || 0), 0)
);

const totalAdSpend = computed(() =>
  reports.value.reduce((sum, item) => sum + Number(item.ad_spend || 0), 0)
);

const totalOrders = computed(() =>
  reports.value.reduce((sum, item) => sum + Number(item.orders_count || 0), 0)
);

const totalRoas = computed(() =>
  totalAdSpend.value > 0
    ? totalAdsRevenue.value / totalAdSpend.value
    : 0
);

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

function formatDate(value: string) {
  if (!value) return "-";

  const date = value.substring(0, 10).split("-");
  return `${date[2]}/${date[1]}/${date[0]}`;
}

function showNotification(message: string) {
  notification.value = message;

  setTimeout(() => {
    notification.value = "";
  }, 3500);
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

async function loadStores() {
  try {
    const response = await api.get("/ecommerce-stores", {
      params: {
        per_page: 100,
        branch_id: branchFilter.value || undefined,
      },
    });

    const result = response.data.data;
    stores.value = result.data ?? [];
  } catch (error) {
    console.error("Gagal memuat toko:", error);
  }
}

async function loadReports(page = 1) {
  loading.value = true;
  errorMessage.value = "";

  try {
    const response = await api.get("/ecommerce-daily-reports", {
      params: {
        page,
        per_page: 10,
        branch_id: branchFilter.value || undefined,
        store_id: storeFilter.value || undefined,
        platform: platformFilter.value || undefined,
        date_from: dateFrom.value || undefined,
        date_to: dateTo.value || undefined,
      },
    });

    const result = response.data.data;

    reports.value = result.data ?? [];

    pagination.value = {
      current_page: result.current_page ?? 1,
      last_page: result.last_page ?? 1,
      total: result.total ?? 0,
    };
  } catch (error: any) {
    errorMessage.value =
      error.response?.data?.message || "Gagal memuat laporan e-commerce.";
  } finally {
    loading.value = false;
  }
}

function resetFilters() {
  branchFilter.value = "";
  storeFilter.value = "";
  platformFilter.value = "";
  dateFrom.value = "";
  dateTo.value = "";
}

function resetForm() {
  form.value = {
    ecommerce_store_id: "",
    report_date: new Date().toLocaleDateString("en-CA"),
    total_revenue: 0,
    ads_revenue: 0,
    ad_spend: 0,
    orders_count: 0,
    items_sold: 0,
    completed_orders: 0,
    cancelled_orders: 0,
    ad_impressions: 0,
    ad_clicks: 0,
    notes: "",
  };
}

function openCreateModal() {
  editingId.value = null;
  resetForm();
  errorMessage.value = "";
  showModal.value = true;
}

function openEditModal(report: Report) {
  editingId.value = report.id;

  form.value = {
    ecommerce_store_id: String(report.ecommerce_store_id),
    report_date: report.report_date.substring(0, 10),
    total_revenue: Number(report.total_revenue || 0),
    ads_revenue: Number(report.ads_revenue || 0),
    ad_spend: Number(report.ad_spend || 0),
    orders_count: Number(report.orders_count || 0),
    items_sold: Number(report.items_sold || 0),
    completed_orders: Number(report.completed_orders || 0),
    cancelled_orders: Number(report.cancelled_orders || 0),
    ad_impressions: Number(report.ad_impressions || 0),
    ad_clicks: Number(report.ad_clicks || 0),
    notes: report.notes || "",
  };

  errorMessage.value = "";
  showModal.value = true;
}

async function saveReport() {
  if (!form.value.ecommerce_store_id) {
    errorMessage.value = "Silakan pilih toko terlebih dahulu.";
    return;
  }

  if (!form.value.report_date) {
    errorMessage.value = "Tanggal laporan wajib diisi.";
    return;
  }

  saving.value = true;
  errorMessage.value = "";

  const payload = {
    ...form.value,
    ecommerce_store_id: Number(form.value.ecommerce_store_id),
  };

  try {
    if (editingId.value) {
      await api.put(
        `/ecommerce-daily-reports/${editingId.value}`,
        payload
      );

      showNotification("Laporan berhasil diperbarui.");
    } else {
      await api.post("/ecommerce-daily-reports", payload);
      showNotification("Laporan berhasil ditambahkan.");
    }

    showModal.value = false;
    await loadReports(pagination.value.current_page);
  } catch (error: any) {
    const errors = error.response?.data?.errors;

    errorMessage.value = errors
      ? Object.values(errors).flat().join(" ")
      : error.response?.data?.message || "Gagal menyimpan laporan.";
  } finally {
    saving.value = false;
  }
}

async function deleteReport(report: Report) {
  const confirmed = window.confirm(
    `Hapus laporan tanggal ${formatDate(report.report_date)} untuk toko ${report.store?.store_name || ""}?`
  );

  if (!confirmed) return;

  try {
    await api.delete(`/ecommerce-daily-reports/${report.id}`);
    showNotification("Laporan berhasil dihapus.");

    const page =
      reports.value.length === 1 && pagination.value.current_page > 1
        ? pagination.value.current_page - 1
        : pagination.value.current_page;

    await loadReports(page);
  } catch (error: any) {
    showNotification(
      error.response?.data?.message || "Gagal menghapus laporan."
    );
  }
}

function changePage(page: number) {
  if (page < 1 || page > pagination.value.last_page) return;
  loadReports(page);
}

watch(
  [branchFilter, storeFilter, platformFilter, dateFrom, dateTo],
  () => {
    if (debounceTimer) clearTimeout(debounceTimer);

    debounceTimer = setTimeout(() => {
      loadReports(1);
    }, 400);
  }
);

watch(branchFilter, async () => {
  storeFilter.value = "";
  await loadStores();
});

onMounted(async () => {
  await Promise.all([loadBranches(), loadStores()]);
  await loadReports();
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
          <FileText :size="24" class="text-slate-600" />
        </div>
        <div>
          <h1 class="text-2xl font-bold text-slate-800">
            Laporan Harian E-Commerce
          </h1>
          <p class="mt-1 text-sm text-slate-500">
            Rekap omzet toko, pesanan, dan performa iklan setiap hari.
          </p>
        </div>
      </div>

      <button
        @click="openCreateModal"
        class="flex h-10 items-center justify-center gap-2 rounded-lg bg-slate-800 px-4 text-sm font-semibold text-white transition hover:bg-slate-700"
      >
        <Plus :size="17" />
        Tambah Laporan
      </button>
    </div>

    <!-- NOTIFICATION -->
    <div
      v-if="notification"
      class="rounded-lg border border-slate-200 bg-slate-50 p-3 text-sm text-slate-700"
    >
      {{ notification }}
    </div>

    <div
      v-if="errorMessage && !showModal"
      class="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700"
    >
      {{ errorMessage }}
    </div>

    <!-- SUMMARY -->
    <div class="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <div class="rounded-xl border border-slate-200 bg-white p-5">
        <div class="flex items-center justify-between">
          <p class="text-sm text-slate-500">Total Omzet Toko</p>
          <Wallet :size="20" class="text-slate-400" />
        </div>
        <p class="mt-2 text-xl font-bold text-slate-800">
          {{ formatCurrency(totalRevenue) }}
        </p>
      </div>

      <div class="rounded-xl border border-slate-200 bg-white p-5">
        <div class="flex items-center justify-between">
          <p class="text-sm text-slate-500">Omzet dari Iklan</p>
          <Megaphone :size="20" class="text-slate-400" />
        </div>
        <p class="mt-2 text-xl font-bold text-slate-800">
          {{ formatCurrency(totalAdsRevenue) }}
        </p>
      </div>

      <div class="rounded-xl border border-slate-200 bg-white p-5">
        <div class="flex items-center justify-between">
          <p class="text-sm text-slate-500">Biaya Iklan</p>
          <Wallet :size="20" class="text-slate-400" />
        </div>
        <p class="mt-2 text-xl font-bold text-slate-800">
          {{ formatCurrency(totalAdSpend) }}
        </p>
      </div>

      <div class="rounded-xl border border-slate-200 bg-white p-5">
        <div class="flex items-center justify-between">
          <p class="text-sm text-slate-500">Pesanan / ROAS</p>
          <ShoppingCart :size="20" class="text-slate-400" />
        </div>
        <p class="mt-2 text-xl font-bold text-slate-800">
          {{ formatNumber(totalOrders) }}
          <span class="text-sm font-medium text-slate-500">
            / {{ totalRoas.toFixed(2) }}x
          </span>
        </p>
      </div>
    </div>

    <!-- FILTER -->
    <div class="rounded-xl border border-slate-200 bg-white p-4">
      <div class="mb-4 flex items-center justify-between">
        <h2 class="text-sm font-semibold text-slate-700">
          Filter Laporan
        </h2>

        <button
          @click="loadReports(1)"
          class="flex items-center gap-2 text-sm text-slate-600 hover:text-slate-900"
        >
          <RefreshCw :size="15" />
          Refresh
        </button>
      </div>

      <div class="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-5">
        <BaseSelect
          v-model="branchFilter"
          :options="branchOptions"
          placeholder="Semua Cabang"
        />

        <BaseSelect
          v-model="storeFilter"
          :options="filterStoreOptions"
          placeholder="Semua Toko"
        />

        <BaseSelect
          v-model="platformFilter"
          :options="platformOptions"
          placeholder="Semua Platform"
        />

        <input
          v-model="dateFrom"
          type="date"
          class="h-10 rounded-lg border border-slate-200 px-3 text-sm text-slate-700 outline-none focus:border-slate-400"
        />

        <input
          v-model="dateTo"
          type="date"
          class="h-10 rounded-lg border border-slate-200 px-3 text-sm text-slate-700 outline-none focus:border-slate-400"
        />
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

    <!-- TABLE -->
    <div class="overflow-hidden rounded-xl border border-slate-200 bg-white">
      <div class="flex items-center justify-between border-b border-slate-100 px-5 py-4">
        <div>
          <h2 class="font-semibold text-slate-800">Data Laporan</h2>
          <p class="mt-1 text-xs text-slate-500">
            {{ formatNumber(pagination.total) }} laporan ditemukan
          </p>
        </div>
      </div>

      <div class="overflow-x-auto">
        <table class="w-full min-w-[1150px] text-left text-sm">
          <thead class="bg-slate-50 text-xs uppercase text-slate-500">
            <tr>
              <th class="px-5 py-4">Tanggal</th>
              <th class="px-5 py-4">Cabang / Toko</th>
              <th class="px-5 py-4">Omzet Toko</th>
              <th class="px-5 py-4">Omzet Iklan</th>
              <th class="px-5 py-4">Biaya Iklan</th>
              <th class="px-5 py-4">ROAS</th>
              <th class="px-5 py-4">Pesanan</th>
              <th class="px-5 py-4 text-right">Aksi</th>
            </tr>
          </thead>

          <tbody class="divide-y divide-slate-100">
            <tr v-if="loading">
              <td colspan="8" class="px-5 py-10 text-center text-slate-500">
                Memuat data laporan...
              </td>
            </tr>

            <tr v-else-if="reports.length === 0">
              <td colspan="8" class="px-5 py-10 text-center text-slate-500">
                Belum ada laporan e-commerce.
              </td>
            </tr>

            <template v-else>
              <tr
                v-for="report in reports"
                :key="report.id"
                class="transition hover:bg-slate-50"
              >
                <td class="whitespace-nowrap px-5 py-4 font-medium text-slate-700">
                  {{ formatDate(report.report_date) }}
                </td>

                <td class="px-5 py-4">
                  <p class="font-semibold text-slate-800">
                    {{ report.store?.store_name || "-" }}
                  </p>
                  <p class="mt-1 text-xs text-slate-500">
                    {{ report.store?.branch?.name || "-" }}
                    ·
                    {{ platformLabel(report.store?.platform || "") }}
                  </p>
                </td>

                <td class="whitespace-nowrap px-5 py-4 font-medium text-slate-700">
                  {{ formatCurrency(report.total_revenue) }}
                </td>

                <td class="whitespace-nowrap px-5 py-4 text-slate-700">
                  {{ formatCurrency(report.ads_revenue) }}
                </td>

                <td class="whitespace-nowrap px-5 py-4 text-slate-700">
                  {{ formatCurrency(report.ad_spend) }}
                </td>

                <td class="px-5 py-4">
                  <span class="rounded-md bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700">
                    {{
                      Number(report.ad_spend) > 0
                        ? `${(Number(report.ads_revenue) / Number(report.ad_spend)).toFixed(2)}x`
                        : "-"
                    }}
                  </span>
                </td>

                <td class="px-5 py-4 text-slate-700">
                  {{ formatNumber(report.orders_count) }}
                </td>

                <td class="px-5 py-4">
                  <div class="flex justify-end gap-2">
                    <button
                      @click="openEditModal(report)"
                      class="rounded-lg border border-slate-200 p-2 text-slate-600 transition hover:bg-slate-100"
                      title="Edit laporan"
                    >
                      <Pencil :size="15" />
                    </button>

                    <button
                      @click="deleteReport(report)"
                      class="rounded-lg border border-slate-200 p-2 text-red-600 transition hover:bg-red-50"
                      title="Hapus laporan"
                    >
                      <Trash2 :size="15" />
                    </button>
                  </div>
                </td>
              </tr>
            </template>
          </tbody>
        </table>
      </div>

      <!-- PAGINATION -->
      <div class="flex flex-col items-center justify-between gap-3 border-t border-slate-100 px-5 py-4 sm:flex-row">
        <p class="text-sm text-slate-500">
          Halaman {{ pagination.current_page }} dari {{ pagination.last_page }}
        </p>

        <div class="flex items-center gap-2">
          <button
            @click="changePage(pagination.current_page - 1)"
            :disabled="pagination.current_page <= 1"
            class="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <ChevronLeft :size="17" />
          </button>

          <span class="px-2 text-sm text-slate-600">
            {{ pagination.current_page }} / {{ pagination.last_page }}
          </span>

          <button
            @click="changePage(pagination.current_page + 1)"
            :disabled="pagination.current_page >= pagination.last_page"
            class="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <ChevronRight :size="17" />
          </button>
        </div>
      </div>
    </div>

    <!-- MODAL -->
    <div
      v-if="showModal"
      class="fixed inset-0 z-[80] flex items-center justify-center overflow-y-auto bg-slate-900/40 p-4"
      @click.self="showModal = false"
    >
      <div class="my-6 w-full max-w-3xl rounded-xl border border-slate-200 bg-white shadow-xl">
        <div class="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <div>
            <h2 class="font-semibold text-slate-800">
              {{ editingId ? "Edit Laporan Harian" : "Tambah Laporan Harian" }}
            </h2>
            <p class="mt-1 text-xs text-slate-500">
              Isi data penjualan dan performa iklan toko.
            </p>
          </div>

          <button
            @click="showModal = false"
            class="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
          >
            <X :size="18" />
          </button>
        </div>

        <form @submit.prevent="saveReport">
          <div class="max-h-[70vh] space-y-5 overflow-y-auto p-5">
            <div
              v-if="errorMessage"
              class="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700"
            >
              {{ errorMessage }}
            </div>

            <!-- IDENTITAS LAPORAN -->
            <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div class="form-group">
                <label class="form-label">Toko E-Commerce</label>
                <BaseSelect
                  v-model="form.ecommerce_store_id"
                  :options="storeOptions"
                  placeholder="Pilih toko"
                />
              </div>

              <div class="form-group">
                <label class="form-label">Tanggal Laporan</label>
                <input
                  v-model="form.report_date"
                  type="date"
                  required
                  class="form-control"
                />
              </div>
            </div>

            <!-- PENJUALAN -->
            <div>
              <h3 class="mb-3 text-sm font-semibold text-slate-800">
                Data Penjualan
              </h3>

              <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div class="form-group">
                  <label class="form-label">Total Omzet Toko (Rp)</label>
                  <input
                    v-model.number="form.total_revenue"
                    type="number"
                    min="0"
                    required
                    class="form-control"
                  />
                </div>

                <div class="form-group">
                  <label class="form-label">Jumlah Pesanan</label>
                  <input
                    v-model.number="form.orders_count"
                    type="number"
                    min="0"
                    required
                    class="form-control"
                  />
                </div>

                <div class="form-group">
                  <label class="form-label">Produk Terjual</label>
                  <input
                    v-model.number="form.items_sold"
                    type="number"
                    min="0"
                    class="form-control"
                  />
                </div>

                <div class="form-group">
                  <label class="form-label">Pesanan Selesai</label>
                  <input
                    v-model.number="form.completed_orders"
                    type="number"
                    min="0"
                    class="form-control"
                  />
                </div>

                <div class="form-group">
                  <label class="form-label">Pesanan Dibatalkan</label>
                  <input
                    v-model.number="form.cancelled_orders"
                    type="number"
                    min="0"
                    class="form-control"
                  />
                </div>
              </div>
            </div>

            <div class="border-t border-slate-100"></div>

            <!-- IKLAN -->
            <div>
              <h3 class="mb-3 text-sm font-semibold text-slate-800">
                Performa Iklan
              </h3>

              <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div class="form-group">
                  <label class="form-label">Omzet dari Iklan (Rp)</label>
                  <input
                    v-model.number="form.ads_revenue"
                    type="number"
                    min="0"
                    required
                    class="form-control"
                  />
                </div>

                <div class="form-group">
                  <label class="form-label">Biaya Iklan (Rp)</label>
                  <input
                    v-model.number="form.ad_spend"
                    type="number"
                    min="0"
                    required
                    class="form-control"
                  />
                </div>

                <div class="form-group">
                  <label class="form-label">Impresi Iklan</label>
                  <input
                    v-model.number="form.ad_impressions"
                    type="number"
                    min="0"
                    class="form-control"
                  />
                </div>

                <div class="form-group">
                  <label class="form-label">Klik Iklan</label>
                  <input
                    v-model.number="form.ad_clicks"
                    type="number"
                    min="0"
                    class="form-control"
                  />
                </div>
              </div>

              <div class="mt-3 rounded-lg bg-slate-50 p-3">
                <div class="flex items-center justify-between text-sm">
                  <span class="text-slate-500">Perkiraan ROAS</span>
                  <span class="font-bold text-slate-800">
                    {{
                      Number(form.ad_spend) > 0
                        ? `${(Number(form.ads_revenue) / Number(form.ad_spend)).toFixed(2)}x`
                        : "-"
                    }}
                  </span>
                </div>
                <p class="mt-1 text-xs text-slate-500">
                  ROAS dihitung dari omzet iklan dibagi biaya iklan.
                </p>
              </div>
            </div>

            <!-- CATATAN -->
            <div class="form-group">
              <label class="form-label">Catatan</label>
              <textarea
                v-model="form.notes"
                rows="3"
                class="form-control"
                placeholder="Tambahkan keterangan jika diperlukan..."
              ></textarea>
            </div>
          </div>

          <div class="flex justify-end gap-2 border-t border-slate-100 px-5 py-4">
            <button
              type="button"
              @click="showModal = false"
              class="h-10 rounded-lg border border-slate-200 px-4 text-sm font-medium text-slate-600 hover:bg-slate-50"
            >
              Batal
            </button>

            <button
              type="submit"
              :disabled="saving"
              class="flex h-10 items-center gap-2 rounded-lg bg-slate-800 px-4 text-sm font-semibold text-white hover:bg-slate-700 disabled:opacity-50"
            >
              {{ saving ? "Menyimpan..." : "Simpan Laporan" }}
            </button>
          </div>
        </form>
      </div>
    </div>
  </div>
</template>
