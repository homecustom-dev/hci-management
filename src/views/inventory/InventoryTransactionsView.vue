<script setup lang="ts">
import { computed, onMounted, onBeforeUnmount, ref, watch } from "vue";
import { useRoute, useRouter } from "vue-router";
import {
  Search,
  Plus,
  RefreshCw,
  ArrowDownToLine,
  ArrowUpFromLine,
  ArrowLeftRight,
  Eye,
  Send,
  CheckCircle,
  X,
  Package,
  MapPin,
  ChevronLeft,
  ChevronRight,
  FileText,
} from "lucide-vue-next";
import api from "@/services/api";
import BaseSelect from "@/components/common/BaseSelect.vue";

type TabType = "incoming" | "outgoing" | "transfer";

type InventoryLocation = {
  id: number;
  name: string;
  location_type: "central" | "area" | "branch";
  is_active: boolean;
};

type InventoryProduct = {
  id: number;
  code: string;
  name: string;
  unit: string;
  category?: string | null;
};

type TransactionItem = {
  id?: number;
  product_id: number;
  quantity: number;
  unit_cost?: number | string | null;
  notes?: string | null;
  product?: InventoryProduct;
};

type Transaction = {
  id: number;
  transaction_number: string;
  type: TabType;
  status: string;
  transaction_date: string;
  reference_number?: string | null;
  notes?: string | null;
  source_location?: InventoryLocation | null;
  destination_location?: InventoryLocation | null;
  created_by?: { name: string } | null;
  posted_by?: { name: string } | null;
  received_by?: { name: string } | null;
  posted_at?: string | null;
  received_at?: string | null;
  is_received?: boolean;
  items: TransactionItem[];
};

type Pagination = {
  current_page: number;
  last_page: number;
  total: number;
};

type FormItem = {
  product_id: string;
  quantity: number;
  unit_cost: string;
  notes: string;
};

const activeTab = ref<TabType>("incoming");

const route = useRoute();
const router = useRouter();

function getTabFromQuery(): TabType {
  const type = route.query.type;

  if (type === "outgoing" || type === "transfer") {
    return type;
  }

  return "incoming";
}

const transactions = ref<Transaction[]>([]);
const locations = ref<InventoryLocation[]>([]);
const products = ref<InventoryProduct[]>([]);

const search = ref("");
const status = ref<string | number | null>("");
const locationId = ref<string | number | null>("");
const dateFrom = ref("");
const dateTo = ref("");

const loading = ref(false);
const saving = ref(false);
const actionLoading = ref(false);

const error = ref("");
const success = ref("");

const modalOpen = ref(false);
const detailOpen = ref(false);
const selectedTransaction = ref<Transaction | null>(null);

const pagination = ref<Pagination>({
  current_page: 1,
  last_page: 1,
  total: 0,
});

const statusOptions = [
  { value: "", label: "Semua Status" },
  { value: "draft", label: "Draft" },
  { value: "posted", label: "Diposting" },
];

const form = ref({
  transaction_date: new Date().toISOString().slice(0, 10),
  source_location_id: "",
  destination_location_id: "",
  reference_number: "",
  notes: "",
  items: [
    {
      product_id: "",
      quantity: 1,
      unit_cost: "",
      notes: "",
    } as FormItem,
  ],
});

const validationErrors = ref<Record<string, string[]>>({});

const tabs = [
  {
    key: "incoming",
    label: "Barang Masuk",
    icon: ArrowDownToLine,
  },
  {
    key: "outgoing",
    label: "Barang Keluar",
    icon: ArrowUpFromLine,
  },
  {
    key: "transfer",
    label: "Mutasi Stok",
    icon: ArrowLeftRight,
  },
] as const;

const activeTabLabel = computed(() => {
  return tabs.find((tab) => tab.key === activeTab.value)?.label ?? "Transaksi";
});

const activeLocations = computed(() => {
  return locations.value.filter((location) => location.is_active);
});

const locationOptions = computed(() => [
  { value: "", label: "Semua Lokasi" },
  ...activeLocations.value.map((location) => ({
    value: String(location.id),
    label: location.name,
  })),
]);

const sourceLocationOptions = computed(() => {
  return activeLocations.value.map((location) => ({
    value: String(location.id),
    label: `${location.name} (${locationTypeLabel(location.location_type)})`,
  }));
});

const destinationLocationOptions = computed(() => {
  const source = activeLocations.value.find(
    (location) => String(location.id) === form.value.source_location_id
  );

  if (activeTab.value !== "transfer" || !source) {
    return sourceLocationOptions.value;
  }

  return activeLocations.value
    .filter((destination) => {
      if (destination.id === source.id) return false;

      return (
        (source.location_type === "central" &&
          ["area", "branch"].includes(destination.location_type)) ||
        (source.location_type === "area" &&
          destination.location_type === "branch")
      );
    })
    .map((location) => ({
      value: String(location.id),
      label: `${location.name} (${locationTypeLabel(location.location_type)})`,
    }));
});

const productOptions = computed(() => {
  return products.value.map((product) => ({
    value: String(product.id),
    label: `${product.code} - ${product.name}`,
  }));
});

const activeCount = computed(() => {
  return transactions.value.filter((item) => item.status === "posted").length;
});

const draftCount = computed(() => {
  return transactions.value.filter((item) => item.status === "draft").length;
});

const itemCount = computed(() => {
  return transactions.value.reduce(
    (total, item) => total + (item.items?.length ?? 0),
    0
  );
});

function resetMessages() {
  error.value = "";
  success.value = "";
}

function locationTypeLabel(type: string) {
  const labels: Record<string, string> = {
    central: "Pusat",
    area: "Area",
    branch: "Cabang",
  };

  return labels[type] ?? type;
}

function typeLabel(type: string) {
  const labels: Record<string, string> = {
    incoming: "Barang Masuk",
    outgoing: "Barang Keluar",
    transfer: "Mutasi Stok",
  };

  return labels[type] ?? type;
}

function statusLabel(value: string) {
  const labels: Record<string, string> = {
    draft: "Draft",
    posted: "Diposting",
  };

  return labels[value] ?? value;
}

function statusClass(value: string) {
  return value === "posted"
    ? "bg-slate-100 text-slate-700"
    : "bg-amber-50 text-amber-700";
}

function formatDate(value?: string | null) {
  if (!value) return "-";

  return new Date(value).toLocaleDateString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function formatDateTime(value?: string | null) {
  if (!value) return "-";

  return new Date(value).toLocaleString("id-ID", {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

function formatCurrency(value?: number | string | null) {
  if (value === null || value === undefined || value === "") return "-";

  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(Number(value));
}

function locationName(location?: InventoryLocation | null) {
  return location?.name ?? "-";
}

function getEndpoint() {
  const endpoints: Record<TabType, string> = {
    incoming: "/inventory/transactions/incoming",
    outgoing: "/inventory/transactions/outgoing",
    transfer: "/inventory/transactions/transfer",
  };

  return endpoints[activeTab.value];
}

function resetForm() {
  form.value = {
    transaction_date: new Date().toISOString().slice(0, 10),
    source_location_id: "",
    destination_location_id: "",
    reference_number: "",
    notes: "",
    items: [
      {
        product_id: "",
        quantity: 1,
        unit_cost: "",
        notes: "",
      },
    ],
  };

  validationErrors.value = {};
}

function openCreateModal() {
  resetMessages();
  resetForm();
  modalOpen.value = true;
}

function closeModal() {
  if (saving.value) return;

  modalOpen.value = false;
  resetForm();
}

function addItem() {
  form.value.items.push({
    product_id: "",
    quantity: 1,
    unit_cost: "",
    notes: "",
  });
}

function removeItem(index: number) {
  if (form.value.items.length <= 1) return;

  form.value.items.splice(index, 1);
}

function changeTab(tab: TabType) {
  activeTab.value = tab;

  status.value = "";
  locationId.value = "";
  dateFrom.value = "";
  dateTo.value = "";
  search.value = "";

  pagination.value.current_page = 1;
  resetMessages();

  router.replace({
    query: {
      ...route.query,
      type: tab,
    },
  });

  loadTransactions(1);
}

watch(
  () => route.query.type,
  () => {
    const tab = getTabFromQuery();

    if (activeTab.value === tab) return;

    activeTab.value = tab;

    status.value = "";
    locationId.value = "";
    dateFrom.value = "";
    dateTo.value = "";
    search.value = "";

    pagination.value.current_page = 1;

    resetMessages();
    loadTransactions(1);
  }
);

async function loadMasterData() {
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
      "Gagal mengambil data master lokasi dan barang.";
  }
}

async function loadTransactions(page = 1) {
  loading.value = true;
  error.value = "";

  try {
    const response = await api.get(getEndpoint(), {
      params: {
        search: search.value || undefined,
        status: status.value || undefined,
        location_id: locationId.value || undefined,
        date_from: dateFrom.value || undefined,
        date_to: dateTo.value || undefined,
        page,
        per_page: 10,
      },
    });

    const result = response.data.data;

    transactions.value = result.data ?? [];

    pagination.value = {
      current_page: result.current_page ?? 1,
      last_page: result.last_page ?? 1,
      total: result.total ?? 0,
    };
  } catch (err: any) {
    transactions.value = [];

    error.value =
      err.response?.data?.message ??
      "Gagal mengambil data transaksi.";
  } finally {
    loading.value = false;
  }
}

function validateForm() {
  validationErrors.value = {};

  if (!form.value.transaction_date) {
    error.value = "Tanggal transaksi wajib diisi.";
    return false;
  }

  if (
    activeTab.value !== "incoming" &&
    !form.value.source_location_id
  ) {
    error.value = "Gudang asal wajib dipilih.";
    return false;
  }

  if (
    activeTab.value !== "outgoing" &&
    !form.value.destination_location_id
  ) {
    error.value = "Gudang tujuan wajib dipilih.";
    return false;
  }

  if (
    form.value.items.some(
      (item) => !item.product_id || Number(item.quantity) < 1
    )
  ) {
    error.value = "Produk dan jumlah barang wajib diisi dengan benar.";
    return false;
  }

  const productIds = form.value.items.map((item) => item.product_id);

  if (new Set(productIds).size !== productIds.length) {
    error.value = "Produk yang sama tidak boleh dimasukkan dua kali.";
    return false;
  }

  return true;
}

async function saveTransaction() {
  resetMessages();

  if (!validateForm()) return;

  saving.value = true;

  try {
    const payload: Record<string, any> = {
      transaction_date: form.value.transaction_date,
      reference_number: form.value.reference_number || null,
      notes: form.value.notes || null,
      items: form.value.items.map((item) => ({
        product_id: Number(item.product_id),
        quantity: Number(item.quantity),
        notes: item.notes || null,
        ...(activeTab.value === "incoming"
          ? { unit_cost: item.unit_cost || null }
          : {}),
      })),
    };

    if (activeTab.value === "incoming") {
      payload.destination_location_id = Number(
        form.value.destination_location_id
      );
    }

    if (activeTab.value === "outgoing") {
      payload.source_location_id = Number(
        form.value.source_location_id
      );
    }

    if (activeTab.value === "transfer") {
      payload.source_location_id = Number(
        form.value.source_location_id
      );
      payload.destination_location_id = Number(
        form.value.destination_location_id
      );
    }

    await api.post(getEndpoint(), payload);

    modalOpen.value = false;
    success.value = "Draft transaksi berhasil dibuat.";
    resetForm();

    await loadTransactions(1);
  } catch (err: any) {
    if (err.response?.status === 422) {
      validationErrors.value = err.response.data.errors ?? {};
      error.value =
        err.response.data.message ?? "Periksa kembali data transaksi.";
    } else {
      error.value =
        err.response?.data?.message ?? "Gagal menyimpan transaksi.";
    }
  } finally {
    saving.value = false;
  }
}
async function openDetail(transaction: Transaction) {
  resetMessages();

  try {
    const response = await api.get(
      `/inventory/transactions/${transaction.id}`
    );

    selectedTransaction.value = response.data.data;
    detailOpen.value = true;
  } catch (err: any) {
    error.value =
      err.response?.data?.message ?? "Gagal mengambil detail transaksi.";
  }
}

function canPost(transaction: Transaction) {
  return transaction.status === "draft" &&
    transaction.type === "incoming";
}

function canPostOutgoing(transaction: Transaction) {
  return transaction.status === "draft" &&
    transaction.type === "outgoing";
}

function canDispatch(transaction: Transaction) {
  return transaction.status === "draft" &&
    transaction.type === "transfer";
}

function canReceive(transaction: Transaction) {
  return transaction.status === "posted" &&
    transaction.type === "transfer" &&
    !transaction.is_received;
}

async function performAction(
  transaction: Transaction,
  action: "post" | "dispatch" | "receive"
) {
  const messages: Record<string, string> = {
    post: "posting transaksi ini",
    dispatch: "mengirim mutasi ini",
    receive: "mengonfirmasi penerimaan mutasi ini",
  };

  if (!window.confirm(`Yakin ingin ${messages[action]}?`)) return;

  actionLoading.value = true;
  resetMessages();

  try {
    let endpoint = "";

    if (action === "post") {
      endpoint =
        transaction.type === "outgoing"
          ? `/inventory/transactions/${transaction.id}/post-outgoing`
          : `/inventory/transactions/${transaction.id}/post`;
    }

    if (action === "dispatch") {
      endpoint = `/inventory/transactions/${transaction.id}/dispatch`;
    }

    if (action === "receive") {
      endpoint = `/inventory/transactions/${transaction.id}/receive`;
    }

    const response = await api.post(endpoint);

    success.value =
      response.data.message ?? "Transaksi berhasil diproses.";

    if (detailOpen.value) {
      const detailResponse = await api.get(
        `/inventory/transactions/${transaction.id}`
      );

      selectedTransaction.value = detailResponse.data.data;
    }

    await loadTransactions(pagination.value.current_page);
  } catch (err: any) {
    error.value =
      err.response?.data?.message ?? "Gagal memproses transaksi.";
  } finally {
    actionLoading.value = false;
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

  loadTransactions(page);
}

function fieldError(field: string) {
  return validationErrors.value[field]?.[0] ?? "";
}

let searchTimeout: ReturnType<typeof setTimeout> | undefined;

watch(
  [search, status, locationId, dateFrom, dateTo],
  () => {
    if (searchTimeout) clearTimeout(searchTimeout);

    searchTimeout = setTimeout(() => {
      loadTransactions(1);
    }, 400);
  }
);

onMounted(async () => {
  activeTab.value = getTabFromQuery();

  await loadMasterData();
  await loadTransactions(1);
});

onBeforeUnmount(() => {
  if (searchTimeout) clearTimeout(searchTimeout);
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
            Transaksi Inventory
          </h1>
        </div>

        <p class="mt-1 text-sm text-slate-500">
          Kelola barang masuk, barang keluar, dan mutasi stok antar gudang.
        </p>
      </div>

      <button
        type="button"
        @click="openCreateModal"
        class="flex h-10 items-center justify-center gap-2 rounded-lg bg-slate-800 px-4 text-sm font-semibold text-white transition hover:bg-slate-700"
      >
        <Plus :size="17" />
        Tambah Transaksi
      </button>
    </div>

    <!-- SUMMARY -->
    <div class="grid grid-cols-1 gap-4 sm:grid-cols-3">
      <div class="rounded-xl border border-slate-200 bg-white p-5">
        <p class="text-sm text-slate-500">Total Transaksi</p>
        <p class="mt-2 text-2xl font-bold text-slate-800">
          {{ pagination.total }}
        </p>
      </div>

      <div class="rounded-xl border border-slate-200 bg-white p-5">
        <p class="text-sm text-slate-500">Transaksi Diposting</p>
        <p class="mt-2 text-2xl font-bold text-slate-800">
          {{ activeCount }}
        </p>
        <p class="mt-1 text-xs text-slate-400">
          Pada halaman ini
        </p>
      </div>

      <div class="rounded-xl border border-slate-200 bg-white p-5">
        <p class="text-sm text-slate-500">Total Item Transaksi</p>
        <p class="mt-2 text-2xl font-bold text-slate-800">
          {{ itemCount }}
        </p>
        <p class="mt-1 text-xs text-slate-400">
          {{ draftCount }} transaksi masih draft
        </p>
      </div>
    </div>

    <!-- NOTIFICATION -->
    <div
      v-if="error"
      class="rounded-lg border border-slate-200 bg-slate-50 p-3 text-sm text-slate-700"
    >
      {{ error }}
      <button
        type="button"
        @click="error = ''"
        class="ml-2 underline"
      >
        Tutup
      </button>
    </div>

    <div
      v-if="success"
      class="rounded-lg border border-slate-200 bg-slate-50 p-3 text-sm text-slate-700"
    >
      {{ success }}
      <button
        type="button"
        @click="success = ''"
        class="ml-2 underline"
      >
        Tutup
      </button>
    </div>

    <!-- TRANSACTION TYPE -->
    <div class="grid grid-cols-1 gap-3 sm:grid-cols-3">
      <button
        v-for="tab in tabs"
        :key="tab.key"
        type="button"
        @click="changeTab(tab.key)"
        :class="[
          'flex items-center gap-3 rounded-xl border bg-white p-4 text-left transition',
          activeTab === tab.key
            ? 'border-slate-500 ring-1 ring-slate-300'
            : 'border-slate-200 hover:bg-slate-50',
        ]"
      >
        <div class="flex h-10 w-10 items-center justify-center rounded-lg bg-slate-100 text-slate-600">
          <component :is="tab.icon" :size="20" />
        </div>

        <div>
          <p class="text-sm font-semibold text-slate-800">
            {{ tab.label }}
          </p>
          <p class="mt-1 text-xs text-slate-500">
            {{ activeTab === tab.key ? "Sedang ditampilkan" : "Lihat transaksi" }}
          </p>
        </div>
      </button>
    </div>

    <!-- FILTER -->
    <div class="rounded-xl border border-slate-200 bg-white p-4">
      <div class="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-[1fr_180px_200px_150px_150px_auto]">

        <div class="relative">
          <Search
            :size="17"
            class="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
          />

          <input
            v-model="search"
            type="text"
            placeholder="Cari nomor transaksi..."
            class="h-10 w-full rounded-lg border border-slate-200 pl-10 pr-3 text-sm outline-none focus:border-slate-400"
          />
        </div>

        <BaseSelect
          v-model="status"
          :options="statusOptions"
          placeholder="Semua Status"
        />

        <BaseSelect
          v-model="locationId"
          :options="locationOptions"
          placeholder="Semua Lokasi"
        />

        <input
          v-model="dateFrom"
          type="date"
          title="Dari tanggal"
          class="h-10 w-full rounded-lg border border-slate-200 px-3 text-sm outline-none focus:border-slate-400"
        />

        <input
          v-model="dateTo"
          type="date"
          title="Sampai tanggal"
          class="h-10 w-full rounded-lg border border-slate-200 px-3 text-sm outline-none focus:border-slate-400"
        />

        <button
          type="button"
          @click="loadTransactions(1)"
          :disabled="loading"
          class="flex h-10 items-center justify-center gap-2 rounded-lg border border-slate-200 px-4 text-sm text-slate-600 hover:bg-slate-50 disabled:opacity-50"
        >
          <RefreshCw
            :size="16"
            :class="loading ? 'animate-spin' : ''"
          />
          Refresh
        </button>
      </div>
    </div>

    <!-- TABLE -->
    <div class="overflow-hidden rounded-xl border border-slate-200 bg-white">

      <div class="flex flex-col gap-2 border-b border-slate-200 p-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 class="font-semibold text-slate-900">
            Daftar {{ activeTabLabel }}
          </h2>
          <p class="mt-1 text-xs text-slate-500">
            Data transaksi inventory Home Custom Indonesia.
          </p>
        </div>

        <span class="text-xs text-slate-500">
          {{ pagination.total }} transaksi
        </span>
      </div>

      <div class="overflow-x-auto">
        <table class="w-full min-w-[950px] text-left text-sm">
          <thead class="bg-slate-50 text-xs uppercase text-slate-500">
            <tr>
              <th class="px-5 py-4">No.</th>
              <th class="px-5 py-4">Nomor Transaksi</th>
              <th class="px-5 py-4">Tanggal</th>
              <th class="px-5 py-4">Lokasi</th>
              <th class="px-5 py-4">Jumlah Item</th>
              <th class="px-5 py-4">Status</th>
              <th
                v-if="activeTab === 'transfer'"
                class="px-5 py-4"
              >
                Penerimaan
              </th>
              <th class="px-5 py-4 text-center">Aksi</th>
            </tr>
          </thead>

          <tbody class="divide-y divide-slate-100">

            <tr v-if="loading">
              <td
                :colspan="activeTab === 'transfer' ? 8 : 7"
                class="px-5 py-12 text-center text-slate-500"
              >
                <RefreshCw
                  :size="22"
                  class="mx-auto mb-2 animate-spin"
                />
                Memuat data transaksi...
              </td>
            </tr>

            <tr v-else-if="transactions.length === 0">
              <td
                :colspan="activeTab === 'transfer' ? 8 : 7"
                class="px-5 py-12 text-center text-slate-400"
              >
                <FileText :size="25" class="mx-auto mb-2" />
                Belum ada data transaksi.
              </td>
            </tr>

            <tr
              v-for="(transaction, index) in transactions"
              v-else
              :key="transaction.id"
              class="hover:bg-slate-50"
            >
              <td class="px-5 py-4 text-slate-500">
                {{ (pagination.current_page - 1) * 10 + index + 1 }}
              </td>

              <td class="px-5 py-4">
                <p class="font-semibold text-slate-800">
                  {{ transaction.transaction_number }}
                </p>
                <p class="mt-1 text-xs text-slate-400">
                  {{ transaction.reference_number || "Tanpa referensi" }}
                </p>
              </td>

              <td class="px-5 py-4 text-slate-600">
                {{ formatDate(transaction.transaction_date) }}
              </td>

              <td class="px-5 py-4 text-slate-600">
                <template v-if="activeTab === 'incoming'">
                  <div class="flex items-center gap-2">
                    <MapPin :size="14" class="text-slate-400" />
                    {{ locationName(transaction.destination_location) }}
                  </div>
                  <p class="mt-1 text-xs text-slate-400">Lokasi tujuan</p>
                </template>

                <template v-else-if="activeTab === 'outgoing'">
                  <div class="flex items-center gap-2">
                    <MapPin :size="14" class="text-slate-400" />
                    {{ locationName(transaction.source_location) }}
                  </div>
                  <p class="mt-1 text-xs text-slate-400">Lokasi asal</p>
                </template>

                <template v-else>
                  <p class="font-medium text-slate-700">
                    {{ locationName(transaction.source_location) }}
                  </p>
                  <p class="my-1 text-xs text-slate-400">Ke</p>
                  <p class="font-medium text-slate-700">
                    {{ locationName(transaction.destination_location) }}
                  </p>
                </template>
              </td>

              <td class="px-5 py-4 text-slate-600">
                {{ transaction.items?.length ?? 0 }} item
              </td>

              <td class="px-5 py-4">
                <span
                  :class="[
                    'inline-flex rounded-full px-2.5 py-1 text-xs font-medium',
                    statusClass(transaction.status),
                  ]"
                >
                  {{ statusLabel(transaction.status) }}
                </span>
              </td>

              <td
                v-if="activeTab === 'transfer'"
                class="px-5 py-4"
              >
                <span
                  v-if="transaction.is_received"
                  class="text-xs font-medium text-slate-700"
                >
                  <CheckCircle :size="14" class="mr-1 inline" />
                  Diterima
                </span>

                <span
                  v-else-if="transaction.status === 'posted'"
                  class="text-xs text-slate-500"
                >
                  Menunggu
                </span>

                <span v-else class="text-xs text-slate-400">
                  Belum dikirim
                </span>
              </td>

              <td class="px-5 py-4">
                <div class="flex items-center justify-center gap-2">

                  <button
                    type="button"
                    @click="openDetail(transaction)"
                    title="Detail"
                    class="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-100"
                  >
                    <Eye :size="15" />
                  </button>

                  <button
                    v-if="canPost(transaction) || canPostOutgoing(transaction)"
                    type="button"
                    @click="performAction(transaction, 'post')"
                    :disabled="actionLoading"
                    title="Posting transaksi"
                    class="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-100 disabled:opacity-40"
                  >
                    <CheckCircle :size="15" />
                  </button>

                  <button
                    v-if="canDispatch(transaction)"
                    type="button"
                    @click="performAction(transaction, 'dispatch')"
                    :disabled="actionLoading"
                    title="Kirim mutasi"
                    class="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-100 disabled:opacity-40"
                  >
                    <Send :size="15" />
                  </button>

                  <button
                    v-if="canReceive(transaction)"
                    type="button"
                    @click="performAction(transaction, 'receive')"
                    :disabled="actionLoading"
                    title="Konfirmasi penerimaan"
                    class="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-100 disabled:opacity-40"
                  >
                    <CheckCircle :size="15" />
                  </button>

                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <!-- PAGINATION -->
      <div class="flex flex-col gap-3 border-t border-slate-100 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
        <p class="text-xs text-slate-500">
          Total {{ pagination.total }} transaksi
        </p>

        <div class="flex items-center gap-3">
          <button
            type="button"
            @click="changePage(pagination.current_page - 1)"
            :disabled="pagination.current_page <= 1 || loading"
            class="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-50 disabled:opacity-40"
          >
            <ChevronLeft :size="17" />
          </button>

          <span class="text-xs text-slate-600">
            Halaman {{ pagination.current_page }} dari {{ pagination.last_page }}
          </span>

          <button
            type="button"
            @click="changePage(pagination.current_page + 1)"
            :disabled="pagination.current_page >= pagination.last_page || loading"
            class="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-50 disabled:opacity-40"
          >
            <ChevronRight :size="17" />
          </button>
        </div>
      </div>
    </div>
        <!-- MODAL TAMBAH TRANSAKSI -->
    <div
      v-if="modalOpen"
      class="fixed inset-0 z-[80] flex items-center justify-center overflow-y-auto bg-slate-900/40 p-4"
      @click.self="closeModal"
    >
      <div class="w-full max-w-2xl rounded-xl border border-slate-200 bg-white shadow-xl">

        <div class="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <div>
            <h2 class="text-lg font-bold text-slate-800">
              Tambah {{ activeTabLabel }}
            </h2>
            <p class="mt-1 text-xs text-slate-500">
              Lengkapi informasi transaksi inventory.
            </p>
          </div>

          <button
            type="button"
            @click="closeModal"
            class="rounded-lg p-2 text-slate-400 hover:bg-slate-100"
          >
            <X :size="19" />
          </button>
        </div>

        <form @submit.prevent="saveTransaction">
          <div class="max-h-[70vh] space-y-4 overflow-y-auto p-5">

            <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div class="form-group">
                <label class="form-label">Tanggal Transaksi *</label>
                <input
                  v-model="form.transaction_date"
                  type="date"
                  required
                  class="form-control"
                />
              </div>

              <div class="form-group">
                <label class="form-label">Nomor Referensi</label>
                <input
                  v-model="form.reference_number"
                  type="text"
                  placeholder="Nomor referensi (opsional)"
                  class="form-control"
                />
              </div>

              <div
                v-if="activeTab !== 'incoming'"
                class="form-group"
              >
                <label class="form-label">Gudang Asal *</label>
                <BaseSelect
                  v-model="form.source_location_id"
                  :options="sourceLocationOptions"
                  placeholder="Pilih gudang asal"
                />
              </div>

              <div
                v-if="activeTab !== 'outgoing'"
                class="form-group"
              >
                <label class="form-label">Gudang Tujuan *</label>
                <BaseSelect
                  v-model="form.destination_location_id"
                  :options="destinationLocationOptions"
                  placeholder="Pilih gudang tujuan"
                />
              </div>
            </div>

            <!-- ITEM -->
            <div class="overflow-hidden rounded-lg border border-slate-200">
              <div class="flex items-center justify-between border-b border-slate-100 px-4 py-3">
                <div>
                  <h3 class="text-sm font-semibold text-slate-800">
                    Rincian Barang
                  </h3>
                  <p class="mt-1 text-xs text-slate-500">
                    Pilih produk dari Master Barang Inventory.
                  </p>
                </div>

                <button
                  type="button"
                  @click="addItem"
                  class="flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                >
                  <Plus :size="14" />
                  Tambah Item
                </button>
              </div>

              <div class="space-y-3 p-4">
                <div
                  v-for="(item, index) in form.items"
                  :key="index"
                  class="rounded-lg border border-slate-200 p-4"
                >
                  <div class="mb-3 flex items-center justify-between">
                    <p class="text-xs font-semibold text-slate-600">
                      ITEM {{ index + 1 }}
                    </p>

                    <button
                      v-if="form.items.length > 1"
                      type="button"
                      @click="removeItem(index)"
                      class="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"
                    >
                      <X :size="15" />
                    </button>
                  </div>

                  <div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div class="form-group sm:col-span-2">
                      <label class="form-label">Produk *</label>
                      <BaseSelect
                        v-model="item.product_id"
                        :options="productOptions"
                        placeholder="Pilih produk"
                      />
                    </div>

                    <div class="form-group">
                      <label class="form-label">Jumlah *</label>
                      <input
                        v-model.number="item.quantity"
                        type="number"
                        min="1"
                        required
                        class="form-control"
                      />
                    </div>

                    <div
                      v-if="activeTab === 'incoming'"
                      class="form-group"
                    >
                      <label class="form-label">Harga Satuan</label>
                      <input
                        v-model="item.unit_cost"
                        type="number"
                        min="0"
                        placeholder="0"
                        class="form-control"
                      />
                    </div>

                    <div class="form-group sm:col-span-2">
                      <label class="form-label">Catatan Item</label>
                      <input
                        v-model="item.notes"
                        type="text"
                        placeholder="Catatan barang (opsional)"
                        class="form-control"
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div class="form-group">
              <label class="form-label">Catatan Transaksi</label>
              <textarea
                v-model="form.notes"
                rows="3"
                placeholder="Catatan tambahan (opsional)"
                class="form-control"
              ></textarea>
            </div>

          </div>

          <div class="flex justify-end gap-2 border-t border-slate-100 px-5 py-4">
            <button
              type="button"
              @click="closeModal"
              :disabled="saving"
              class="rounded-lg border border-slate-200 px-4 py-2 text-sm text-slate-600 hover:bg-slate-50"
            >
              Batal
            </button>

            <button
              type="submit"
              :disabled="saving"
              class="rounded-lg bg-slate-800 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-700 disabled:opacity-50"
            >
              {{ saving ? "Menyimpan..." : "Simpan Draft" }}
            </button>
          </div>
        </form>
      </div>
    </div>

    <!-- MODAL DETAIL -->
    <div
      v-if="detailOpen && selectedTransaction"
      class="fixed inset-0 z-[80] flex items-center justify-center overflow-y-auto bg-slate-900/40 p-4"
      @click.self="detailOpen = false"
    >
      <div class="w-full max-w-2xl rounded-xl border border-slate-200 bg-white shadow-xl">

        <div class="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <div>
            <h2 class="text-lg font-bold text-slate-800">
              Detail Transaksi
            </h2>
            <p class="mt-1 text-xs text-slate-500">
              {{ selectedTransaction.transaction_number }}
            </p>
          </div>

          <button
            type="button"
            @click="detailOpen = false"
            class="rounded-lg p-2 text-slate-400 hover:bg-slate-100"
          >
            <X :size="19" />
          </button>
        </div>

        <div class="max-h-[70vh] space-y-4 overflow-y-auto p-5">

          <div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div class="rounded-lg border border-slate-200 p-4">
              <p class="text-xs text-slate-500">Jenis Transaksi</p>
              <p class="mt-1 text-sm font-semibold text-slate-800">
                {{ typeLabel(selectedTransaction.type) }}
              </p>
            </div>

            <div class="rounded-lg border border-slate-200 p-4">
              <p class="text-xs text-slate-500">Status</p>
              <span
                :class="[
                  'mt-1 inline-flex rounded-full px-2.5 py-1 text-xs font-medium',
                  statusClass(selectedTransaction.status),
                ]"
              >
                {{ statusLabel(selectedTransaction.status) }}
              </span>
            </div>

            <div class="rounded-lg border border-slate-200 p-4">
              <p class="text-xs text-slate-500">Tanggal Transaksi</p>
              <p class="mt-1 text-sm font-semibold text-slate-800">
                {{ formatDate(selectedTransaction.transaction_date) }}
              </p>
            </div>

            <div class="rounded-lg border border-slate-200 p-4">
              <p class="text-xs text-slate-500">Nomor Referensi</p>
              <p class="mt-1 text-sm font-semibold text-slate-800">
                {{ selectedTransaction.reference_number || "-" }}
              </p>
            </div>
          </div>

          <!-- LOKASI -->
          <div class="rounded-lg border border-slate-200 p-4">
            <h3 class="mb-3 text-sm font-semibold text-slate-800">
              Informasi Lokasi
            </h3>

            <div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <p class="text-xs text-slate-500">Gudang Asal</p>
                <p class="mt-1 text-sm font-medium text-slate-800">
                  {{ locationName(selectedTransaction.source_location) }}
                </p>
              </div>

              <div>
                <p class="text-xs text-slate-500">Gudang Tujuan</p>
                <p class="mt-1 text-sm font-medium text-slate-800">
                  {{ locationName(selectedTransaction.destination_location) }}
                </p>
              </div>
            </div>
          </div>

          <!-- DAFTAR ITEM -->
          <div class="overflow-hidden rounded-lg border border-slate-200">
            <div class="border-b border-slate-100 px-4 py-3">
              <h3 class="text-sm font-semibold text-slate-800">
                Rincian Barang
              </h3>
            </div>

            <div class="overflow-x-auto">
              <table class="w-full min-w-[450px] text-left text-sm">
                <thead class="bg-slate-50 text-xs uppercase text-slate-500">
                  <tr>
                    <th class="px-4 py-3">Produk</th>
                    <th class="px-4 py-3 text-center">Jumlah</th>
                    <th
                      v-if="selectedTransaction.type === 'incoming'"
                      class="px-4 py-3 text-right"
                    >
                      Harga Satuan
                    </th>
                  </tr>
                </thead>

                <tbody class="divide-y divide-slate-100">
                  <tr
                    v-for="item in selectedTransaction.items"
                    :key="item.id ?? item.product_id"
                  >
                    <td class="px-4 py-3">
                      <p class="font-medium text-slate-800">
                        {{ item.product?.name ?? "Produk tidak ditemukan" }}
                      </p>
                      <p class="mt-1 text-xs text-slate-400">
                        {{ item.product?.code ?? "-" }}
                      </p>
                    </td>

                    <td class="px-4 py-3 text-center text-slate-700">
                      {{ item.quantity }} {{ item.product?.unit ?? "" }}
                    </td>

                    <td
                      v-if="selectedTransaction.type === 'incoming'"
                      class="px-4 py-3 text-right text-slate-700"
                    >
                      {{ formatCurrency(item.unit_cost) }}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          <div
            v-if="selectedTransaction.notes"
            class="rounded-lg border border-slate-200 p-4"
          >
            <p class="text-xs font-semibold text-slate-500">Catatan</p>
            <p class="mt-1 whitespace-pre-line text-sm text-slate-700">
              {{ selectedTransaction.notes }}
            </p>
          </div>

          <div
            v-if="selectedTransaction.type === 'transfer'"
            class="rounded-lg border border-slate-200 p-4"
          >
            <h3 class="text-sm font-semibold text-slate-800">
              Status Penerimaan
            </h3>

            <p class="mt-2 text-sm text-slate-600">
              {{
                selectedTransaction.is_received
                  ? "Barang sudah diterima."
                  : selectedTransaction.status === "posted"
                    ? "Menunggu konfirmasi penerimaan."
                    : "Mutasi belum dikirim."
              }}
            </p>

            <p
              v-if="selectedTransaction.received_at"
              class="mt-1 text-xs text-slate-500"
            >
              Diterima {{ formatDateTime(selectedTransaction.received_at) }}
              oleh {{ selectedTransaction.received_by?.name ?? "-" }}
            </p>
          </div>

        </div>

        <div class="flex flex-wrap justify-end gap-2 border-t border-slate-100 px-5 py-4">

          <button
            type="button"
            @click="detailOpen = false"
            class="rounded-lg border border-slate-200 px-4 py-2 text-sm text-slate-600 hover:bg-slate-50"
          >
            Tutup
          </button>

          <button
            v-if="canPost(selectedTransaction) || canPostOutgoing(selectedTransaction)"
            type="button"
            @click="performAction(selectedTransaction, 'post')"
            :disabled="actionLoading"
            class="rounded-lg bg-slate-800 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-700 disabled:opacity-50"
          >
            Posting Transaksi
          </button>

          <button
            v-if="canDispatch(selectedTransaction)"
            type="button"
            @click="performAction(selectedTransaction, 'dispatch')"
            :disabled="actionLoading"
            class="rounded-lg bg-slate-800 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-700 disabled:opacity-50"
          >
            Kirim Mutasi
          </button>

          <button
            v-if="canReceive(selectedTransaction)"
            type="button"
            @click="performAction(selectedTransaction, 'receive')"
            :disabled="actionLoading"
            class="rounded-lg bg-slate-800 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-700 disabled:opacity-50"
          >
            Konfirmasi Penerimaan
          </button>

        </div>
      </div>
    </div>

  </div>
</template>

<style scoped>
.form-group {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.form-label {
  font-size: 12px;
  font-weight: 600;
  color: #475569;
}

.form-control {
  width: 100%;
  min-height: 40px;
  border: 1px solid #e2e8f0;
  border-radius: 8px;
  padding: 9px 12px;
  font-size: 13px;
  color: #334155;
  outline: none;
  background: white;
}

.form-control:focus {
  border-color: #94a3b8;
}

.form-control:disabled {
  background: #f8fafc;
  cursor: not-allowed;
}

.form-control::placeholder {
  color: #94a3b8;
}
</style>