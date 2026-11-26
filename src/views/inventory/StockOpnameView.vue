<script setup lang="ts">
import { computed, onMounted, onBeforeUnmount, ref, watch } from "vue";
import {
  Search,
  Plus,
  RefreshCw,
  ClipboardList,
  Eye,
  Send,
  CheckCircle,
  X,
  Package,
  MapPin,
  ChevronLeft,
  ChevronRight,
  FileText,
  XCircle,
  Save,
} from "lucide-vue-next";
import api from "@/services/api";
import BaseSelect from "@/components/common/BaseSelect.vue";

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
  unit: string;
  category?: string | null;
};

type OpnameItem = {
  id: number;
  stock_opname_id: number;
  product_id: number;
  system_quantity: number;
  physical_quantity: number;
  difference: number;
  notes?: string | null;
  product?: Product | null;
};

type StockOpname = {
  id: number;
  opname_number: string;
  inventory_location_id: number;
  opname_date: string;
  status: "draft" | "submitted" | "approved" | "rejected";
  notes?: string | null;
  approval_notes?: string | null;
  location?: Location | null;
  items?: OpnameItem[];
  items_count?: number;
  created_by?: { name: string } | null;
  submitted_by?: { name: string } | null;
  approved_by?: { name: string } | null;
  approved_at?: string | null;
};

type Pagination = {
  current_page: number;
  last_page: number;
  total: number;
};

const opnames = ref<StockOpname[]>([]);
const locations = ref<Location[]>([]);

const search = ref("");
const status = ref<string | number | null>("");
const locationId = ref<string | number | null>("");

const loading = ref(false);
const saving = ref(false);
const actionLoading = ref(false);

const error = ref("");
const success = ref("");

const modalOpen = ref(false);
const detailOpen = ref(false);
const rejectModalOpen = ref(false);

const selectedOpname = ref<StockOpname | null>(null);
const approvalNotes = ref("");
const rejectionNotes = ref("");

const pagination = ref<Pagination>({
  current_page: 1,
  last_page: 1,
  total: 0,
});

const form = ref({
  inventory_location_id: "",
  opname_date: new Date().toISOString().slice(0, 10),
  notes: "",
});

const validationErrors = ref<Record<string, string[]>>({});

const statusOptions = [
  { value: "", label: "Semua Status" },
  { value: "draft", label: "Draft" },
  { value: "submitted", label: "Menunggu Persetujuan" },
  { value: "approved", label: "Disetujui" },
  { value: "rejected", label: "Ditolak" },
];

const activeLocations = computed(() =>
  locations.value.filter((location) => location.is_active)
);

const locationOptions = computed(() => [
  { value: "", label: "Semua Lokasi" },
  ...activeLocations.value.map((location) => ({
    value: String(location.id),
    label: location.name,
  })),
]);

const createLocationOptions = computed(() =>
  activeLocations.value.map((location) => ({
    value: String(location.id),
    label: `${location.name} (${locationTypeLabel(location.location_type)})`,
  }))
);

const draftCount = computed(() =>
  opnames.value.filter((item) => item.status === "draft").length
);

const submittedCount = computed(() =>
  opnames.value.filter((item) => item.status === "submitted").length
);

const approvedCount = computed(() =>
  opnames.value.filter((item) => item.status === "approved").length
);

const totalItems = computed(() =>
  selectedOpname.value?.items?.length ?? 0
);

const shortageCount = computed(() =>
  (selectedOpname.value?.items ?? []).filter(
    (item) => Number(item.difference) < 0
  ).length
);

const excessCount = computed(() =>
  (selectedOpname.value?.items ?? []).filter(
    (item) => Number(item.difference) > 0
  ).length
);

const totalDifference = computed(() =>
  (selectedOpname.value?.items ?? []).reduce(
    (total, item) => total + Number(item.difference || 0),
    0
  )
);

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

function statusLabel(value: string) {
  const labels: Record<string, string> = {
    draft: "Draft",
    submitted: "Menunggu Persetujuan",
    approved: "Disetujui",
    rejected: "Ditolak",
  };

  return labels[value] ?? value;
}

function statusClass(value: string) {
  const classes: Record<string, string> = {
    draft: "bg-amber-50 text-amber-700",
    submitted: "bg-blue-50 text-blue-700",
    approved: "bg-emerald-50 text-emerald-700",
    rejected: "bg-rose-50 text-rose-700",
  };

  return classes[value] ?? "bg-slate-100 text-slate-700";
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

function formatNumber(value: number | string | null | undefined) {
  return new Intl.NumberFormat("id-ID").format(Number(value ?? 0));
}

function differenceClass(value: number) {
  if (value < 0) return "text-rose-600";
  if (value > 0) return "text-emerald-600";
  return "text-slate-500";
}

function differenceLabel(value: number) {
  if (value < 0) return "Kurang";
  if (value > 0) return "Lebih";
  return "Sesuai";
}

function resetForm() {
  form.value = {
    inventory_location_id: "",
    opname_date: new Date().toISOString().slice(0, 10),
    notes: "",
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

async function loadMasterData() {
  try {
    const response = await api.get("/inventory/locations");
    const data = response.data.data;

    locations.value = Array.isArray(data)
      ? data
      : data?.data ?? [];
  } catch (err: any) {
    error.value =
      err.response?.data?.message ??
      "Gagal mengambil data lokasi gudang.";
  }
}

async function loadOpnames(page = 1) {
  loading.value = true;
  error.value = "";

  try {
    const response = await api.get("/inventory/stock-opnames", {
      params: {
        search: search.value || undefined,
        status: status.value || undefined,
        location_id: locationId.value || undefined,
        page,
        per_page: 10,
      },
    });

    const result = response.data.data;

    opnames.value = result.data ?? [];

    pagination.value = {
      current_page: result.current_page ?? 1,
      last_page: result.last_page ?? 1,
      total: result.total ?? 0,
    };
  } catch (err: any) {
    opnames.value = [];
    error.value =
      err.response?.data?.message ??
      "Gagal mengambil data stock opname.";
  } finally {
    loading.value = false;
  }
}

async function createOpname() {
  resetMessages();

  if (!form.value.inventory_location_id) {
    error.value = "Lokasi gudang wajib dipilih.";
    return;
  }

  if (!form.value.opname_date) {
    error.value = "Tanggal stock opname wajib diisi.";
    return;
  }

  saving.value = true;

  try {
    const response = await api.post(
      "/inventory/stock-opnames",
      {
        inventory_location_id: Number(form.value.inventory_location_id),
        opname_date: form.value.opname_date,
        notes: form.value.notes || null,
      }
    );

    const created = response.data.data;

    modalOpen.value = false;
    resetForm();

    success.value =
      response.data.message ?? "Stock opname berhasil dibuat.";

    await loadOpnames(1);

    if (created?.id) {
      await openDetailById(created.id);
    }
  } catch (err: any) {
    if (err.response?.status === 422) {
      validationErrors.value = err.response.data.errors ?? {};
    }

    error.value =
      err.response?.data?.message ?? "Gagal membuat stock opname.";
  } finally {
    saving.value = false;
  }
}

async function openDetail(opname: StockOpname) {
  await openDetailById(opname.id);
}

async function openDetailById(id: number) {
  resetMessages();

  try {
    const response = await api.get(
      `/inventory/stock-opnames/${id}`
    );

    selectedOpname.value = response.data.data;
    detailOpen.value = true;
  } catch (err: any) {
    error.value =
      err.response?.data?.message ??
      "Gagal mengambil detail stock opname.";
  }
}

function updatePhysicalQuantity(item: OpnameItem, value: string) {
  const physical = Math.max(0, Number(value) || 0);

  item.physical_quantity = physical;
  item.difference = physical - Number(item.system_quantity);
}

async function saveItem(item: OpnameItem) {
  if (!selectedOpname.value) return;

  actionLoading.value = true;
  resetMessages();

  try {
    const response = await api.put(
      `/inventory/stock-opnames/${selectedOpname.value.id}/items/${item.id}`,
      {
        physical_quantity: Number(item.physical_quantity),
        notes: item.notes || null,
      }
    );

    if (response.data.data) {
      Object.assign(item, response.data.data);
    }

    success.value = "Data barang berhasil disimpan.";
  } catch (err: any) {
    error.value =
      err.response?.data?.message ?? "Gagal menyimpan data barang.";
  } finally {
    actionLoading.value = false;
  }
}

async function saveAllItems() {
  if (!selectedOpname.value) return;

  actionLoading.value = true;
  resetMessages();

  try {
    const id = selectedOpname.value.id;

    for (const item of selectedOpname.value.items ?? []) {
      await api.put(
        `/inventory/stock-opnames/${id}/items/${item.id}`,
        {
          physical_quantity: Number(item.physical_quantity),
          notes: item.notes || null,
        }
      );
    }

    success.value = "Semua hasil pemeriksaan berhasil disimpan.";

    await openDetailById(id);
    await loadOpnames(pagination.value.current_page);
  } catch (err: any) {
    error.value =
      err.response?.data?.message ?? "Gagal menyimpan hasil pemeriksaan.";
  } finally {
    actionLoading.value = false;
  }
}

async function submitOpname() {
  if (!selectedOpname.value) return;

  if (
    !window.confirm(
      "Yakin ingin mengajukan stock opname ini untuk persetujuan?"
    )
  ) {
    return;
  }

  actionLoading.value = true;
  resetMessages();

  try {
    const id = selectedOpname.value.id;

    await api.post(
      `/inventory/stock-opnames/${id}/submit`
    );

    success.value = "Stock opname berhasil diajukan.";

    await openDetailById(id);
    await loadOpnames(pagination.value.current_page);
  } catch (err: any) {
    error.value =
      err.response?.data?.message ?? "Gagal mengajukan stock opname.";
  } finally {
    actionLoading.value = false;
  }
}

async function approveOpname() {
  if (!selectedOpname.value) return;

  if (
    !window.confirm(
      "Setujui stock opname ini? Stok sistem akan disesuaikan."
    )
  ) {
    return;
  }

  actionLoading.value = true;
  resetMessages();

  try {
    const id = selectedOpname.value.id;

    const response = await api.post(
      `/inventory/stock-opnames/${id}/approve`,
      {
        approval_notes: approvalNotes.value || null,
      }
    );

    success.value =
      response.data.message ?? "Stock opname berhasil disetujui.";

    approvalNotes.value = "";

    await openDetailById(id);
    await loadOpnames(pagination.value.current_page);
  } catch (err: any) {
    error.value =
      err.response?.data?.message ?? "Gagal menyetujui stock opname.";
  } finally {
    actionLoading.value = false;
  }
}

function openRejectModal() {
  rejectionNotes.value = "";
  rejectModalOpen.value = true;
}

async function rejectOpname() {
  if (!selectedOpname.value) return;

  if (!rejectionNotes.value.trim()) {
    error.value = "Alasan penolakan wajib diisi.";
    return;
  }

  actionLoading.value = true;
  resetMessages();

  try {
    const id = selectedOpname.value.id;

    await api.post(
      `/inventory/stock-opnames/${id}/reject`,
      {
        approval_notes: rejectionNotes.value,
      }
    );

    rejectModalOpen.value = false;
    rejectionNotes.value = "";

    success.value = "Stock opname berhasil ditolak.";

    await openDetailById(id);
    await loadOpnames(pagination.value.current_page);
  } catch (err: any) {
    error.value =
      err.response?.data?.message ?? "Gagal menolak stock opname.";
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

  loadOpnames(page);
}

let searchTimeout: ReturnType<typeof setTimeout> | undefined;

watch([search, status, locationId], () => {
  if (searchTimeout) clearTimeout(searchTimeout);

  searchTimeout = setTimeout(() => {
    loadOpnames(1);
  }, 400);
});

onMounted(async () => {
  await loadMasterData();
  await loadOpnames(1);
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
          <ClipboardList :size="24" class="text-slate-600" />

          <h1 class="text-2xl font-bold text-slate-800">
            Stock Opname
          </h1>
        </div>

        <p class="mt-1 text-sm text-slate-500">
          Kelola pemeriksaan dan penyesuaian stok fisik barang gudang.
        </p>
      </div>

      <button
        type="button"
        @click="openCreateModal"
        class="flex h-10 items-center justify-center gap-2 rounded-lg bg-slate-800 px-4 text-sm font-semibold text-white transition hover:bg-slate-700"
      >
        <Plus :size="17" />
        Buat Stock Opname
      </button>
    </div>

    <!-- SUMMARY -->
    <div class="grid grid-cols-1 gap-4 sm:grid-cols-3">
      <div class="rounded-xl border border-slate-200 bg-white p-5">
        <p class="text-sm text-slate-500">Total Stock Opname</p>
        <p class="mt-2 text-2xl font-bold text-slate-800">
          {{ pagination.total }}
        </p>
      </div>

      <div class="rounded-xl border border-slate-200 bg-white p-5">
        <p class="text-sm text-slate-500">Menunggu Persetujuan</p>
        <p class="mt-2 text-2xl font-bold text-slate-800">
          {{ submittedCount }}
        </p>
        <p class="mt-1 text-xs text-slate-400">
          {{ draftCount }} masih draft
        </p>
      </div>

      <div class="rounded-xl border border-slate-200 bg-white p-5">
        <p class="text-sm text-slate-500">Stock Opname Disetujui</p>
        <p class="mt-2 text-2xl font-bold text-slate-800">
          {{ approvedCount }}
        </p>
        <p class="mt-1 text-xs text-slate-400">
          Pada halaman ini
        </p>
      </div>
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
      <div class="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-[1fr_200px_200px_auto]">
        <div class="relative">
          <Search
            :size="17"
            class="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
          />

          <input
            v-model="search"
            type="text"
            placeholder="Cari nomor stock opname..."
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

        <button
          type="button"
          @click="loadOpnames(1)"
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
            Daftar Stock Opname
          </h2>
          <p class="mt-1 text-xs text-slate-500">
            Riwayat pemeriksaan stok seluruh lokasi gudang.
          </p>
        </div>

        <span class="text-xs text-slate-500">
          {{ pagination.total }} data
        </span>
      </div>

      <div class="overflow-x-auto">
        <table class="w-full min-w-[850px] text-left text-sm">
          <thead class="bg-slate-50 text-xs uppercase text-slate-500">
            <tr>
              <th class="px-5 py-4">No.</th>
              <th class="px-5 py-4">Nomor Opname</th>
              <th class="px-5 py-4">Tanggal</th>
              <th class="px-5 py-4">Lokasi Gudang</th>
              <th class="px-5 py-4">Jumlah Barang</th>
              <th class="px-5 py-4">Status</th>
              <th class="px-5 py-4 text-center">Aksi</th>
            </tr>
          </thead>

          <tbody class="divide-y divide-slate-100">
            <tr v-if="loading">
              <td colspan="7" class="px-5 py-12 text-center text-slate-500">
                <RefreshCw :size="22" class="mx-auto mb-2 animate-spin" />
                Memuat data stock opname...
              </td>
            </tr>

            <tr v-else-if="opnames.length === 0">
              <td colspan="7" class="px-5 py-12 text-center text-slate-400">
                <FileText :size="25" class="mx-auto mb-2" />
                Belum ada data stock opname.
              </td>
            </tr>

            <tr
              v-for="(opname, index) in opnames"
              v-else
              :key="opname.id"
              class="hover:bg-slate-50"
            >
              <td class="px-5 py-4 text-slate-500">
                {{ (pagination.current_page - 1) * 10 + index + 1 }}
              </td>

              <td class="px-5 py-4">
                <p class="font-semibold text-slate-800">
                  {{ opname.opname_number }}
                </p>
                <p class="mt-1 text-xs text-slate-400">
                  ID #{{ opname.id }}
                </p>
              </td>

              <td class="px-5 py-4 text-slate-600">
                {{ formatDate(opname.opname_date) }}
              </td>

              <td class="px-5 py-4 text-slate-600">
                <div class="flex items-center gap-2">
                  <MapPin :size="14" class="text-slate-400" />
                  {{ opname.location?.name ?? "-" }}
                </div>
                <p class="mt-1 text-xs text-slate-400">
                  {{ locationTypeLabel(opname.location?.location_type ?? "") }}
                </p>
              </td>

              <!-- JUMLAH BARANG: MENGGUNAKAN items_count -->
              <td class="px-5 py-4 text-slate-600">
                {{ formatNumber(opname.items_count ?? 0) }} barang
              </td>

              <td class="px-5 py-4">
                <span
                  class="inline-flex rounded-md px-2.5 py-1 text-xs font-semibold"
                  :class="statusClass(opname.status)"
                >
                  {{ statusLabel(opname.status) }}
                </span>
              </td>

              <td class="px-5 py-4 text-center">
                <button
                  type="button"
                  @click="openDetail(opname)"
                  class="inline-flex h-9 items-center gap-2 rounded-lg border border-slate-200 px-3 text-xs font-semibold text-slate-600 hover:bg-slate-50"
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
      <div class="flex flex-col justify-between gap-3 border-t border-slate-200 px-5 py-4 sm:flex-row sm:items-center">
        <p class="text-xs text-slate-500">
          Halaman {{ pagination.current_page }} dari {{ pagination.last_page }}
          · Total {{ pagination.total }} data
        </p>

        <div class="flex items-center gap-2">
          <button
            type="button"
            @click="changePage(pagination.current_page - 1)"
            :disabled="pagination.current_page <= 1 || loading"
            class="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-50 disabled:opacity-40"
          >
            <ChevronLeft :size="16" />
          </button>

          <span class="text-sm text-slate-600">
            {{ pagination.current_page }} / {{ pagination.last_page }}
          </span>

          <button
            type="button"
            @click="changePage(pagination.current_page + 1)"
            :disabled="pagination.current_page >= pagination.last_page || loading"
            class="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-50 disabled:opacity-40"
          >
            <ChevronRight :size="16" />
          </button>
        </div>
      </div>
    </div>

    <!-- CREATE MODAL -->
    <div v-if="modalOpen" class="fixed inset-0 z-50">
      <div
        class="absolute inset-0 bg-slate-900/50"
        @click="closeModal"
      ></div>

      <div class="relative flex min-h-full items-center justify-center overflow-y-auto p-4">
        <div class="w-full max-w-lg overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl">
          <div class="flex items-center justify-between border-b border-slate-200 px-5 py-4">
            <div>
              <h3 class="font-bold text-slate-800">
                Buat Stock Opname
              </h3>
              <p class="mt-1 text-xs text-slate-500">
                Tentukan lokasi dan tanggal pemeriksaan.
              </p>
            </div>

            <button
              type="button"
              @click="closeModal"
              class="rounded-lg p-2 text-slate-400 hover:bg-slate-100"
            >
              <X :size="18" />
            </button>
          </div>

          <form @submit.prevent="createOpname" class="space-y-4 p-5">
            <div>
              <label class="mb-2 block text-sm font-medium text-slate-700">
                Lokasi Gudang <span class="text-rose-500">*</span>
              </label>

              <BaseSelect
                v-model="form.inventory_location_id"
                :options="createLocationOptions"
                placeholder="Pilih lokasi gudang"
              />

              <p
                v-if="validationErrors.inventory_location_id?.[0]"
                class="mt-1 text-xs text-rose-600"
              >
                {{ validationErrors.inventory_location_id[0] }}
              </p>
            </div>

            <div>
              <label class="mb-2 block text-sm font-medium text-slate-700">
                Tanggal Stock Opname <span class="text-rose-500">*</span>
              </label>

              <input
                v-model="form.opname_date"
                type="date"
                required
                class="h-10 w-full rounded-lg border border-slate-200 px-3 text-sm outline-none focus:border-slate-400"
              />
            </div>

            <div>
              <label class="mb-2 block text-sm font-medium text-slate-700">
                Catatan
              </label>

              <textarea
                v-model="form.notes"
                rows="3"
                placeholder="Tambahkan catatan jika diperlukan..."
                class="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-slate-400"
              ></textarea>
            </div>

            <div class="rounded-lg border border-slate-200 bg-slate-50 p-3">
              <p class="text-xs leading-relaxed text-slate-600">
                Sistem akan mengambil daftar barang aktif dan mencatat stok
                sistem pada lokasi yang dipilih sebagai dasar pemeriksaan.
              </p>
            </div>

            <div class="flex justify-end gap-2 border-t border-slate-200 pt-4">
              <button
                type="button"
                @click="closeModal"
                class="h-10 rounded-lg border border-slate-200 px-4 text-sm font-medium text-slate-600 hover:bg-slate-50"
              >
                Batal
              </button>

              <button
                type="submit"
                :disabled="saving"
                class="flex h-10 items-center gap-2 rounded-lg bg-slate-800 px-4 text-sm font-semibold text-white hover:bg-slate-700 disabled:opacity-50"
              >
                <RefreshCw
                  v-if="saving"
                  :size="15"
                  class="animate-spin"
                />
                <Plus v-else :size="16" />
                {{ saving ? "Menyimpan..." : "Buat Opname" }}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
        <!-- DETAIL MODAL -->
    <div v-if="detailOpen && selectedOpname" class="fixed inset-0 z-50">
      <div
        class="absolute inset-0 bg-slate-900/50"
        @click="detailOpen = false"
      ></div>

      <div class="relative flex min-h-full items-center justify-center overflow-y-auto p-3 sm:p-4">
        <div class="flex max-h-[94vh] w-full max-w-6xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl">

          <div class="flex items-center justify-between border-b border-slate-200 px-5 py-4">
            <div>
              <div class="flex flex-wrap items-center gap-2">
                <h3 class="font-bold text-slate-800">
                  Detail Stock Opname
                </h3>

                <span
                  class="rounded-md px-2.5 py-1 text-xs font-semibold"
                  :class="statusClass(selectedOpname.status)"
                >
                  {{ statusLabel(selectedOpname.status) }}
                </span>
              </div>

              <p class="mt-1 text-xs text-slate-500">
                {{ selectedOpname.opname_number }}
              </p>
            </div>

            <button
              type="button"
              @click="detailOpen = false"
              class="rounded-lg p-2 text-slate-400 hover:bg-slate-100"
            >
              <X :size="18" />
            </button>
          </div>

          <div class="flex-1 space-y-5 overflow-y-auto p-5">

            <!-- INFORMATION -->
            <div class="grid grid-cols-1 gap-3 md:grid-cols-3">
              <div class="rounded-xl border border-slate-200 p-4">
                <p class="text-xs text-slate-500">Nomor Opname</p>
                <p class="mt-2 font-semibold text-slate-800">
                  {{ selectedOpname.opname_number }}
                </p>
              </div>

              <div class="rounded-xl border border-slate-200 p-4">
                <p class="text-xs text-slate-500">Lokasi Gudang</p>
                <p class="mt-2 font-semibold text-slate-800">
                  {{ selectedOpname.location?.name ?? "-" }}
                </p>
              </div>

              <div class="rounded-xl border border-slate-200 p-4">
                <p class="text-xs text-slate-500">Tanggal Opname</p>
                <p class="mt-2 font-semibold text-slate-800">
                  {{ formatDate(selectedOpname.opname_date) }}
                </p>
              </div>
            </div>

            <!-- SUMMARY -->
            <div class="grid grid-cols-2 gap-3 md:grid-cols-4">
              <div class="rounded-xl border border-slate-200 p-4">
                <p class="text-xs text-slate-500">Total Barang</p>
                <p class="mt-2 text-xl font-bold text-slate-800">
                  {{ totalItems }}
                </p>
              </div>

              <div class="rounded-xl border border-slate-200 p-4">
                <p class="text-xs text-slate-500">Barang Kurang</p>
                <p class="mt-2 text-xl font-bold text-rose-600">
                  {{ shortageCount }}
                </p>
              </div>

              <div class="rounded-xl border border-slate-200 p-4">
                <p class="text-xs text-slate-500">Barang Lebih</p>
                <p class="mt-2 text-xl font-bold text-emerald-600">
                  {{ excessCount }}
                </p>
              </div>

              <div class="rounded-xl border border-slate-200 p-4">
                <p class="text-xs text-slate-500">Total Selisih Unit</p>
                <p class="mt-2 text-xl font-bold text-slate-800">
                  {{ totalDifference > 0 ? "+" : "" }}{{ formatNumber(totalDifference) }}
                </p>
              </div>
            </div>

            <div
              v-if="selectedOpname.notes"
              class="rounded-xl border border-slate-200 bg-slate-50 p-4"
            >
              <p class="text-xs font-semibold text-slate-500">Catatan</p>
              <p class="mt-1 text-sm text-slate-700">
                {{ selectedOpname.notes }}
              </p>
            </div>

            <!-- ITEM TABLE -->
            <div class="overflow-hidden rounded-xl border border-slate-200">
              <div class="border-b border-slate-200 p-5">
                <h4 class="font-semibold text-slate-900">
                  Daftar Pemeriksaan Barang
                </h4>
                <p class="mt-1 text-xs text-slate-500">
                  Masukkan jumlah barang berdasarkan hasil hitung fisik.
                </p>
              </div>

              <div class="overflow-x-auto">
                <table class="w-full min-w-[850px] text-left text-sm">
                  <thead class="bg-slate-50 text-xs uppercase text-slate-500">
                    <tr>
                      <th class="px-5 py-4">No.</th>
                      <th class="px-5 py-4">Nama Barang</th>
                      <th class="px-5 py-4 text-center">Stok Sistem</th>
                      <th class="px-5 py-4 text-center">Stok Fisik</th>
                      <th class="px-5 py-4 text-center">Selisih</th>
                      <th class="px-5 py-4">Catatan</th>
                      <th
                        v-if="selectedOpname.status === 'draft'"
                        class="px-5 py-4 text-center"
                      >
                        Aksi
                      </th>
                    </tr>
                  </thead>

                  <tbody class="divide-y divide-slate-100">
                    <tr
                      v-for="(item, index) in selectedOpname.items ?? []"
                      :key="item.id"
                      class="hover:bg-slate-50"
                    >
                      <td class="px-5 py-4 text-slate-500">
                        {{ index + 1 }}
                      </td>

                      <td class="px-5 py-4">
                        <p class="font-semibold text-slate-800">
                          {{ item.product?.name ?? `Produk #${item.product_id}` }}
                        </p>
                        <p class="mt-1 text-xs text-slate-400">
                          {{ item.product?.code ?? "-" }}
                          · {{ item.product?.unit ?? "Unit" }}
                        </p>
                      </td>

                      <td class="px-5 py-4 text-center text-slate-600">
                        {{ formatNumber(item.system_quantity) }}
                      </td>

                      <td class="px-5 py-4 text-center">
                        <input
                          v-if="selectedOpname.status === 'draft'"
                          type="number"
                          min="0"
                          :value="item.physical_quantity"
                          @input="updatePhysicalQuantity(item, ($event.target as HTMLInputElement).value)"
                          class="h-9 w-24 rounded-lg border border-slate-200 px-2 text-center text-sm outline-none focus:border-slate-400"
                        />

                        <span v-else class="font-semibold text-slate-700">
                          {{ formatNumber(item.physical_quantity) }}
                        </span>
                      </td>

                      <td class="px-5 py-4 text-center">
                        <p
                          class="font-semibold"
                          :class="differenceClass(Number(item.difference))"
                        >
                          {{ Number(item.difference) > 0 ? "+" : "" }}{{ formatNumber(item.difference) }}
                        </p>
                        <p class="mt-1 text-xs text-slate-400">
                          {{ differenceLabel(Number(item.difference)) }}
                        </p>
                      </td>

                      <td class="px-5 py-4">
                        <input
                          v-if="selectedOpname.status === 'draft'"
                          v-model="item.notes"
                          type="text"
                          placeholder="Catatan..."
                          class="h-9 w-36 rounded-lg border border-slate-200 px-2 text-xs outline-none focus:border-slate-400"
                        />

                        <span v-else class="text-xs text-slate-500">
                          {{ item.notes || "-" }}
                        </span>
                      </td>

                      <td
                        v-if="selectedOpname.status === 'draft'"
                        class="px-5 py-4 text-center"
                      >
                        <button
                          type="button"
                          @click="saveItem(item)"
                          :disabled="actionLoading"
                          class="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 px-3 text-xs font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-50"
                        >
                          <Save :size="14" />
                          Simpan
                        </button>
                      </td>
                    </tr>

                    <tr v-if="!selectedOpname.items?.length">
                      <td
                        :colspan="selectedOpname.status === 'draft' ? 7 : 6"
                        class="px-5 py-12 text-center text-slate-400"
                      >
                        Belum ada barang dalam stock opname.
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>

            <!-- APPROVAL NOTES -->
            <div
              v-if="selectedOpname.status === 'submitted'"
              class="rounded-xl border border-slate-200 p-4"
            >
              <h4 class="font-semibold text-slate-800">
                Persetujuan Stock Opname
              </h4>
              <p class="mt-1 text-xs text-slate-500">
                Periksa hasil hitung fisik sebelum menyetujui.
              </p>

              <textarea
                v-model="approvalNotes"
                rows="2"
                placeholder="Catatan persetujuan (opsional)..."
                class="mt-3 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-slate-400"
              ></textarea>
            </div>

            <div
              v-if="selectedOpname.status === 'approved' || selectedOpname.status === 'rejected'"
              class="rounded-xl border border-slate-200 bg-slate-50 p-4"
            >
              <p class="text-sm font-semibold text-slate-700">
                Catatan Persetujuan
              </p>
              <p class="mt-1 text-sm text-slate-600">
                {{ selectedOpname.approval_notes || "-" }}
              </p>
              <p class="mt-2 text-xs text-slate-400">
                Diproses oleh: {{ selectedOpname.approved_by?.name ?? "-" }}
                · {{ formatDateTime(selectedOpname.approved_at) }}
              </p>
            </div>
          </div>

          <!-- FOOTER -->
          <div class="flex flex-col justify-between gap-3 border-t border-slate-200 p-5 sm:flex-row sm:items-center">
            <p class="text-xs text-slate-500">
              Dibuat oleh: {{ selectedOpname.created_by?.name ?? "-" }}
            </p>

            <div class="flex flex-wrap justify-end gap-2">
              <button
                type="button"
                @click="detailOpen = false"
                class="h-10 rounded-lg border border-slate-200 px-4 text-sm font-medium text-slate-600 hover:bg-slate-50"
              >
                Tutup
              </button>

              <template v-if="selectedOpname.status === 'draft'">
                <button
                  type="button"
                  @click="saveAllItems"
                  :disabled="actionLoading"
                  class="flex h-10 items-center gap-2 rounded-lg border border-slate-200 px-4 text-sm font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-50"
                >
                  <Save :size="15" />
                  Simpan Semua
                </button>

                <button
                  type="button"
                  @click="submitOpname"
                  :disabled="actionLoading || !selectedOpname.items?.length"
                  class="flex h-10 items-center gap-2 rounded-lg bg-slate-800 px-4 text-sm font-semibold text-white hover:bg-slate-700 disabled:opacity-50"
                >
                  <Send :size="15" />
                  Ajukan Opname
                </button>
              </template>

              <template v-if="selectedOpname.status === 'submitted'">
                <button
                  type="button"
                  @click="openRejectModal"
                  :disabled="actionLoading"
                  class="flex h-10 items-center gap-2 rounded-lg border border-slate-200 px-4 text-sm font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-50"
                >
                  <XCircle :size="15" />
                  Tolak
                </button>

                <button
                  type="button"
                  @click="approveOpname"
                  :disabled="actionLoading"
                  class="flex h-10 items-center gap-2 rounded-lg bg-slate-800 px-4 text-sm font-semibold text-white hover:bg-slate-700 disabled:opacity-50"
                >
                  <CheckCircle :size="15" />
                  Setujui Opname
                </button>
              </template>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- REJECT MODAL -->
    <div v-if="rejectModalOpen" class="fixed inset-0 z-[60]">
      <div
        class="absolute inset-0 bg-slate-900/50"
        @click="rejectModalOpen = false"
      ></div>

      <div class="relative flex min-h-full items-center justify-center p-4">
        <div class="w-full max-w-md overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl">
          <div class="flex items-center justify-between border-b border-slate-200 px-5 py-4">
            <h3 class="font-bold text-slate-800">
              Tolak Stock Opname
            </h3>

            <button
              type="button"
              @click="rejectModalOpen = false"
              class="rounded-lg p-2 text-slate-400 hover:bg-slate-100"
            >
              <X :size="18" />
            </button>
          </div>

          <div class="space-y-4 p-5">
            <p class="text-sm text-slate-500">
              Masukkan alasan penolakan stock opname.
            </p>

            <textarea
              v-model="rejectionNotes"
              rows="4"
              placeholder="Tuliskan alasan penolakan..."
              class="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-slate-400"
            ></textarea>

            <div class="flex justify-end gap-2 border-t border-slate-200 pt-4">
              <button
                type="button"
                @click="rejectModalOpen = false"
                class="h-10 rounded-lg border border-slate-200 px-4 text-sm font-medium text-slate-600 hover:bg-slate-50"
              >
                Batal
              </button>

              <button
                type="button"
                @click="rejectOpname"
                :disabled="actionLoading"
                class="h-10 rounded-lg bg-slate-800 px-4 text-sm font-semibold text-white hover:bg-slate-700 disabled:opacity-50"
              >
                {{ actionLoading ? "Memproses..." : "Konfirmasi Penolakan" }}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>