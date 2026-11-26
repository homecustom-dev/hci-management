
<script setup lang="ts">
import { computed, onMounted, onBeforeUnmount, ref, watch } from "vue";
import {
  Search,
  Plus,
  RefreshCw,
  Pencil,
  Trash2,
  Store,
  X,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
} from "lucide-vue-next";
import api from "@/services/api";
import BaseSelect from "@/components/common/BaseSelect.vue";

type Branch = {
  id: number;
  area_id: number;
  code: string;
  name: string;
  is_active: boolean;
  area?: {
    id: number;
    code: string;
    name: string;
  };
};

type EcommerceStore = {
  id: number;
  branch_id: number;
  platform: string;
  store_name: string;
  store_url: string | null;
  store_external_id: string | null;
  is_active: boolean;
  notes: string | null;
  branch?: Branch;
};

type Pagination = {
  current_page: number;
  last_page: number;
  total: number;
};

const stores = ref<EcommerceStore[]>([]);
const branches = ref<Branch[]>([]);

const search = ref("");
const platformFilter = ref<string | number | null>("");
const branchFilter = ref<string | number | null>("");
const status = ref<string | number | null>("");

const loading = ref(false);
const saving = ref(false);
const deletingId = ref<number | null>(null);

const error = ref("");
const success = ref("");

const modalOpen = ref(false);
const editMode = ref(false);
const selectedStore = ref<EcommerceStore | null>(null);

const pagination = ref<Pagination>({
  current_page: 1,
  last_page: 1,
  total: 0,
});

const platforms = [
  { value: "shopee", label: "Shopee" },
  { value: "tiktok_shop", label: "TikTok Shop" },
  { value: "tokopedia", label: "Tokopedia" },
  { value: "lazada", label: "Lazada" },
];

const platformOptions = computed(() => [
  { value: "", label: "Semua Platform" },
  ...platforms,
]);

const branchOptions = computed(() => [
  { value: "", label: "Semua Cabang" },
  ...branches.value.map((branch) => ({
    value: String(branch.id),
    label: `${branch.code} - ${branch.name}`,
  })),
]);

const formBranchOptions = computed(() =>
  branches.value.map((branch) => ({
    value: String(branch.id),
    label: `${branch.code} - ${branch.name}`,
  }))
);

const statusOptions = [
  { value: "", label: "Semua Status" },
  { value: "active", label: "Aktif" },
  { value: "inactive", label: "Nonaktif" },
];

const form = ref({
  branch_id: "",
  platform: "shopee",
  store_name: "",
  store_url: "",
  store_external_id: "",
  notes: "",
  is_active: "true",
});

const validationErrors = ref<Record<string, string[]>>({});

const activeCount = computed(() =>
  stores.value.filter((store) => store.is_active).length
);

const inactiveCount = computed(() =>
  stores.value.filter((store) => !store.is_active).length
);

function resetMessages() {
  error.value = "";
  success.value = "";
}

function resetForm() {
  form.value = {
    branch_id: "",
    platform: "shopee",
    store_name: "",
    store_url: "",
    store_external_id: "",
    notes: "",
    is_active: "true",
  };

  validationErrors.value = {};
}

function fieldError(field: string) {
  return validationErrors.value[field]?.[0] ?? "";
}

function platformLabel(value: string) {
  return platforms.find((item) => item.value === value)?.label ?? value;
}

function statusLabel(value: boolean) {
  return value ? "Aktif" : "Nonaktif";
}

function openCreateModal() {
  resetMessages();
  resetForm();

  editMode.value = false;
  selectedStore.value = null;
  modalOpen.value = true;
}

function openEditModal(store: EcommerceStore) {
  resetMessages();

  editMode.value = true;
  selectedStore.value = store;

  form.value = {
    branch_id: String(store.branch_id),
    platform: store.platform,
    store_name: store.store_name,
    store_url: store.store_url ?? "",
    store_external_id: store.store_external_id ?? "",
    notes: store.notes ?? "",
    is_active: String(store.is_active),
  };

  validationErrors.value = {};
  modalOpen.value = true;
}

function closeModal() {
  if (saving.value) return;

  modalOpen.value = false;
  selectedStore.value = null;
  resetForm();
}

async function loadBranches() {
  const response = await api.get("/organization/branches", {
    params: {
      status: "active",
      per_page: 100,
    },
  });

  const result = response.data.data;
  branches.value = result.data ?? [];
}

async function loadStores(page = 1) {
  loading.value = true;
  error.value = "";

  try {
    const response = await api.get("/ecommerce-stores", {
      params: {
        search: search.value || undefined,
        branch_id: branchFilter.value || undefined,
        platform: platformFilter.value || undefined,
        status: status.value || undefined,
        page,
        per_page: 10,
      },
    });

    const result = response.data.data;

    stores.value = result.data ?? [];

    pagination.value = {
      current_page: result.current_page ?? 1,
      last_page: result.last_page ?? 1,
      total: result.total ?? 0,
    };
  } catch (err: any) {
    stores.value = [];
    error.value =
      err.response?.data?.message ?? "Gagal mengambil data toko e-commerce.";
  } finally {
    loading.value = false;
  }
}

async function saveStore() {
  saving.value = true;
  error.value = "";
  success.value = "";
  validationErrors.value = {};

  try {
    const payload = {
      branch_id: Number(form.value.branch_id),
      platform: form.value.platform,
      store_name: form.value.store_name.trim(),
      store_url: form.value.store_url.trim() || null,
      store_external_id: form.value.store_external_id.trim() || null,
      notes: form.value.notes.trim() || null,
      is_active: form.value.is_active === "true",
    };

    if (editMode.value && selectedStore.value) {
      await api.put(
        `/ecommerce-stores/${selectedStore.value.id}`,
        payload
      );

      success.value = "Toko e-commerce berhasil diperbarui.";
    } else {
      await api.post("/ecommerce-stores", payload);

      success.value = "Toko e-commerce berhasil ditambahkan.";
    }

    modalOpen.value = false;
    resetForm();

    await loadStores(
      editMode.value ? pagination.value.current_page : 1
    );
  } catch (err: any) {
    if (err.response?.status === 422) {
      validationErrors.value = err.response.data.errors ?? {};
      error.value =
        err.response.data.message ?? "Periksa kembali data yang dimasukkan.";
    } else {
      error.value =
        err.response?.data?.message ?? "Gagal menyimpan data toko.";
    }
  } finally {
    saving.value = false;
  }
}

async function deleteStore(store: EcommerceStore) {
  const confirmed = window.confirm(
    `Yakin ingin menghapus toko "${store.store_name}"?`
  );

  if (!confirmed) return;

  deletingId.value = store.id;
  error.value = "";
  success.value = "";

  try {
    await api.delete(`/ecommerce-stores/${store.id}`);

    success.value = "Toko e-commerce berhasil dihapus.";

    const nextPage =
      stores.value.length === 1 && pagination.value.current_page > 1
        ? pagination.value.current_page - 1
        : pagination.value.current_page;

    await loadStores(nextPage);
  } catch (err: any) {
    error.value =
      err.response?.data?.message ?? "Gagal menghapus data toko.";
  } finally {
    deletingId.value = null;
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

  loadStores(page);
}

function branchName(store: EcommerceStore) {
  return store.branch?.name ?? "-";
}

let searchTimeout: ReturnType<typeof setTimeout> | undefined;

watch(
  [search, platformFilter, branchFilter, status],
  () => {
    if (searchTimeout) clearTimeout(searchTimeout);

    searchTimeout = setTimeout(() => {
      loadStores(1);
    }, 400);
  }
);

onMounted(async () => {
  try {
    await loadBranches();
    await loadStores();
  } catch (err: any) {
    error.value =
      err.response?.data?.message ??
      "Gagal memuat data cabang dan toko e-commerce.";
  }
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
          <Store :size="24" class="text-slate-600" />
          <h1 class="text-2xl font-bold text-slate-800">
            Master Toko E-Commerce
          </h1>
        </div>

        <p class="mt-1 text-sm text-slate-500">
          Kelola toko marketplace dan hubungan dengan masing-masing cabang.
        </p>
      </div>

      <button
        type="button"
        @click="openCreateModal"
        class="flex h-10 items-center justify-center gap-2 rounded-lg bg-slate-800 px-4 text-sm font-semibold text-white transition hover:bg-slate-700"
      >
        <Plus :size="17" />
        Tambah Toko
      </button>
    </div>

    <!-- SUMMARY -->
    <div class="grid grid-cols-1 gap-4 sm:grid-cols-3">
      <div class="rounded-xl border border-slate-200 bg-white p-5">
        <p class="text-sm text-slate-500">Total Toko</p>
        <p class="mt-2 text-2xl font-bold text-slate-800">
          {{ pagination.total }}
        </p>
      </div>

      <div class="rounded-xl border border-slate-200 bg-white p-5">
        <p class="text-sm text-slate-500">Toko Aktif</p>
        <p class="mt-2 text-2xl font-bold text-slate-800">
          {{ activeCount }}
        </p>
        <p class="mt-1 text-xs text-slate-400">
          Pada halaman ini
        </p>
      </div>

      <div class="rounded-xl border border-slate-200 bg-white p-5">
        <p class="text-sm text-slate-500">Toko Nonaktif</p>
        <p class="mt-2 text-2xl font-bold text-slate-800">
          {{ inactiveCount }}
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

    <!-- FILTER -->
    <div class="rounded-xl border border-slate-200 bg-white p-4">
      <div class="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-[1fr_220px_200px_180px_auto]">

        <div class="relative">
          <Search
            :size="17"
            class="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
          />

          <input
            v-model="search"
            type="text"
            placeholder="Cari nama atau ID toko..."
            class="h-10 w-full rounded-lg border border-slate-200 pl-10 pr-3 text-sm outline-none focus:border-slate-400"
          />
        </div>

        <BaseSelect
          v-model="branchFilter"
          :options="branchOptions"
          placeholder="Semua Cabang"
        />

        <BaseSelect
          v-model="platformFilter"
          :options="platformOptions"
          placeholder="Semua Platform"
        />

        <BaseSelect
          v-model="status"
          :options="statusOptions"
          placeholder="Semua Status"
        />

        <button
          type="button"
          @click="loadStores(1)"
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
            Daftar Toko E-Commerce
          </h2>
          <p class="mt-1 text-xs text-slate-500">
            Data akun marketplace yang terdaftar pada setiap cabang.
          </p>
        </div>

        <span class="text-xs text-slate-500">
          {{ pagination.total }} toko
        </span>
      </div>

      <div class="overflow-x-auto">
        <table class="w-full min-w-[950px] text-left text-sm">
          <thead class="bg-slate-50 text-xs uppercase text-slate-500">
            <tr>
              <th class="px-5 py-4">No.</th>
              <th class="px-5 py-4">Nama Toko</th>
              <th class="px-5 py-4">Platform</th>
              <th class="px-5 py-4">Cabang</th>
              <th class="px-5 py-4">ID Toko</th>
              <th class="px-5 py-4">Status</th>
              <th class="px-5 py-4 text-center">Aksi</th>
            </tr>
          </thead>

          <tbody class="divide-y divide-slate-100">

            <tr v-if="loading">
              <td colspan="7" class="px-5 py-12 text-center text-slate-500">
                <RefreshCw :size="22" class="mx-auto mb-2 animate-spin" />
                Memuat data toko...
              </td>
            </tr>

            <tr v-else-if="stores.length === 0">
              <td colspan="7" class="px-5 py-12 text-center text-slate-400">
                <Store :size="25" class="mx-auto mb-2" />
                Belum ada data toko e-commerce.
              </td>
            </tr>

            <template v-else>
              <tr
                v-for="(store, index) in stores"
                :key="store.id"
                class="hover:bg-slate-50"
              >
                <td class="px-5 py-4 text-slate-500">
                  {{ (pagination.current_page - 1) * 10 + index + 1 }}
                </td>

                <td class="px-5 py-4">
                  <p class="font-semibold text-slate-800">
                    {{ store.store_name }}
                  </p>

                  <a
                    v-if="store.store_url"
                    :href="store.store_url"
                    target="_blank"
                    rel="noopener noreferrer"
                    class="mt-1 inline-flex items-center gap-1 text-xs text-slate-400 hover:text-slate-700"
                  >
                    Buka toko
                    <ExternalLink :size="12" />
                  </a>

                  <p v-else class="mt-1 text-xs text-slate-400">
                    Tidak ada link toko
                  </p>
                </td>

                <td class="px-5 py-4 text-slate-600">
                  {{ platformLabel(store.platform) }}
                </td>

                <td class="px-5 py-4">
                  <p class="font-medium text-slate-700">
                    {{ branchName(store) }}
                  </p>
                  <p class="mt-1 text-xs text-slate-400">
                    {{ store.branch?.code ?? "" }}
                  </p>
                </td>

                <td class="px-5 py-4 text-slate-600">
                  {{ store.store_external_id || "-" }}
                </td>

                <td class="px-5 py-4">
                  <span
                    :class="[
                      'inline-flex rounded-full px-2.5 py-1 text-xs font-medium',
                      store.is_active
                        ? 'bg-slate-100 text-slate-700'
                        : 'bg-amber-50 text-amber-700',
                    ]"
                  >
                    {{ statusLabel(store.is_active) }}
                  </span>
                </td>

                <td class="px-5 py-4">
                  <div class="flex items-center justify-center gap-2">
                    <button
                      type="button"
                      @click="openEditModal(store)"
                      title="Edit"
                      class="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-100"
                    >
                      <Pencil :size="15" />
                    </button>

                    <button
                      type="button"
                      @click="deleteStore(store)"
                      :disabled="deletingId === store.id"
                      title="Hapus"
                      class="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-100 disabled:opacity-40"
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
      <div class="flex flex-col gap-3 border-t border-slate-100 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
        <p class="text-xs text-slate-500">
          Total {{ pagination.total }} toko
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

    <!-- MODAL FORM -->
    <div
      v-if="modalOpen"
      class="fixed inset-0 z-[80] flex items-center justify-center overflow-y-auto bg-slate-900/40 p-4"
      @click.self="closeModal"
    >
      <div class="w-full max-w-lg rounded-xl border border-slate-200 bg-white shadow-xl">

        <div class="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <div>
            <h2 class="text-lg font-bold text-slate-800">
              {{ editMode ? "Edit Toko E-Commerce" : "Tambah Toko E-Commerce" }}
            </h2>
            <p class="mt-1 text-xs text-slate-500">
              Lengkapi informasi toko dan cabang pemilik.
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

        <form @submit.prevent="saveStore">
          <div class="max-h-[70vh] space-y-4 overflow-y-auto p-5">

            <div class="form-group">
              <label class="form-label">Cabang *</label>
              <BaseSelect
                v-model="form.branch_id"
                :options="formBranchOptions"
                placeholder="Pilih cabang"
              />
              <p v-if="fieldError('branch_id')" class="form-error">
                {{ fieldError("branch_id") }}
              </p>
            </div>

            <div class="form-group">
              <label class="form-label">Platform Marketplace *</label>
              <BaseSelect
                v-model="form.platform"
                :options="platforms"
                placeholder="Pilih platform"
              />
              <p v-if="fieldError('platform')" class="form-error">
                {{ fieldError("platform") }}
              </p>
            </div>

            <div class="form-group">
              <label class="form-label">Nama Toko *</label>
              <input
                v-model="form.store_name"
                type="text"
                maxlength="150"
                placeholder="Contoh: Home Custom Tambun Utara"
                class="form-control"
                required
              />
              <p v-if="fieldError('store_name')" class="form-error">
                {{ fieldError("store_name") }}
              </p>
            </div>

            <div class="form-group">
              <label class="form-label">Link Toko</label>
              <input
                v-model="form.store_url"
                type="url"
                placeholder="https://..."
                class="form-control"
              />
              <p v-if="fieldError('store_url')" class="form-error">
                {{ fieldError("store_url") }}
              </p>
            </div>

            <div class="form-group">
              <label class="form-label">ID Toko Marketplace</label>
              <input
                v-model="form.store_external_id"
                type="text"
                maxlength="100"
                placeholder="Masukkan ID toko jika tersedia"
                class="form-control"
              />
              <p v-if="fieldError('store_external_id')" class="form-error">
                {{ fieldError("store_external_id") }}
              </p>
            </div>

            <div class="form-group">
              <label class="form-label">Catatan</label>
              <textarea
                v-model="form.notes"
                rows="3"
                placeholder="Catatan tambahan toko..."
                class="form-control"
              ></textarea>
              <p v-if="fieldError('notes')" class="form-error">
                {{ fieldError("notes") }}
              </p>
            </div>

            <div class="form-group">
              <label class="form-label">Status</label>
              <BaseSelect
                v-model="form.is_active"
                :options="[
                  { value: 'true', label: 'Aktif' },
                  { value: 'false', label: 'Nonaktif' },
                ]"
                placeholder="Pilih status"
              />
              <p v-if="fieldError('is_active')" class="form-error">
                {{ fieldError("is_active") }}
              </p>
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
              :disabled="saving || branches.length === 0"
              class="rounded-lg bg-slate-800 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-700 disabled:opacity-50"
            >
              {{ saving ? "Menyimpan..." : "Simpan Toko" }}
            </button>
          </div>
        </form>
      </div>
    </div>

  </div>
</template>
