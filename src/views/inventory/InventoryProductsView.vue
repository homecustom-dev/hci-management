
<script setup lang="ts">
import { computed, onMounted, onBeforeUnmount, ref, watch } from "vue";
import {
  Search,
  Plus,
  RefreshCw,
  Pencil,
  Power,
  Package,
  X,
  ChevronLeft,
  ChevronRight,
  Boxes,
} from "lucide-vue-next";

import api from "@/services/api";
import BaseSelect from "@/components/common/BaseSelect.vue";

type InventoryProduct = {
  id: number;
  code: string;
  name: string;
  category: string | null;
  description: string | null;
  unit: string;
  minimum_stock: number;
  is_active: boolean;
};

type Pagination = {
  current_page: number;
  last_page: number;
  total: number;
};

const products = ref<InventoryProduct[]>([]);

const search = ref("");
const category = ref<string | number | null>("");
const status = ref<string | number | null>("");

const loading = ref(false);
const error = ref("");
const success = ref("");

const modalOpen = ref(false);
const editMode = ref(false);
const saving = ref(false);

const selectedProduct = ref<InventoryProduct | null>(null);

const pagination = ref<Pagination>({
  current_page: 1,
  last_page: 1,
  total: 0,
});

const form = ref({
  code: "",
  name: "",
  category: "",
  description: "",
  unit: "Pcs",
  minimum_stock: "0",
  is_active: "true",
});

const validationErrors = ref<Record<string, string[]>>({});

const categoryOptions = [
  { value: "", label: "Semua Kategori" },
  { value: "Bahan Baku", label: "Bahan Baku" },
  { value: "Bahan Pendukung", label: "Bahan Pendukung" },
  { value: "Packaging", label: "Packaging" },
  { value: "Perlengkapan", label: "Perlengkapan" },
  { value: "Operasional", label: "Operasional" },
  { value: "Lainnya", label: "Lainnya" },
];

const formCategoryOptions = [
  { value: "Bahan Baku", label: "Bahan Baku" },
  { value: "Bahan Pendukung", label: "Bahan Pendukung" },
  { value: "Packaging", label: "Packaging" },
  { value: "Perlengkapan", label: "Perlengkapan" },
  { value: "Operasional", label: "Operasional" },
  { value: "Lainnya", label: "Lainnya" },
];

const statusOptions = [
  { value: "", label: "Semua Status" },
  { value: "active", label: "Aktif" },
  { value: "inactive", label: "Nonaktif" },
];

const formStatusOptions = [
  { value: "true", label: "Aktif" },
  { value: "false", label: "Nonaktif" },
];

const unitOptions = [
  { value: "Pcs", label: "Pcs" },
  { value: "Lembar", label: "Lembar" },
  { value: "Pack", label: "Pack" },
  { value: "Rim", label: "Rim" },
  { value: "Roll", label: "Roll" },
  { value: "Meter", label: "Meter" },
  { value: "Kg", label: "Kg" },
  { value: "Gram", label: "Gram" },
  { value: "Liter", label: "Liter" },
  { value: "Botol", label: "Botol" },
  { value: "Box", label: "Box" },
  { value: "Set", label: "Set" },
];

const activeCount = computed(() =>
  products.value.filter((product) => product.is_active).length
);

const inactiveCount = computed(() =>
  products.value.filter((product) => !product.is_active).length
);

const categoryCount = computed(() =>
  new Set(
    products.value
      .map((product) => product.category)
      .filter(Boolean)
  ).size
);

let searchTimeout: ReturnType<typeof setTimeout> | undefined;

function resetForm() {
  form.value = {
    code: "",
    name: "",
    category: "",
    description: "",
    unit: "Pcs",
    minimum_stock: "0",
    is_active: "true",
  };

  validationErrors.value = {};
}

function openCreateModal() {
  editMode.value = false;
  selectedProduct.value = null;
  resetForm();
  modalOpen.value = true;
}

function openEditModal(product: InventoryProduct) {
  editMode.value = true;
  selectedProduct.value = product;

  form.value = {
    code: product.code,
    name: product.name,
    category: product.category ?? "",
    description: product.description ?? "",
    unit: product.unit,
    minimum_stock: String(product.minimum_stock),
    is_active: String(product.is_active),
  };

  validationErrors.value = {};
  modalOpen.value = true;
}

function closeModal() {
  if (saving.value) return;

  modalOpen.value = false;
  selectedProduct.value = null;
  resetForm();
}

function fieldError(field: string) {
  return validationErrors.value[field]?.[0] ?? "";
}

function statusLabel(value: boolean) {
  return value ? "Aktif" : "Nonaktif";
}

async function loadProducts(page = 1) {
  loading.value = true;
  error.value = "";

  try {
    const response = await api.get("/inventory/products", {
      params: {
        search: search.value || undefined,
        category: category.value || undefined,
        status: status.value || undefined,
        page,
        per_page: 10,
      },
    });

    const result = response.data.data;

    products.value = result.data ?? [];

    pagination.value = {
      current_page: result.current_page ?? 1,
      last_page: result.last_page ?? 1,
      total: result.total ?? 0,
    };
  } catch (err: any) {
    products.value = [];

    error.value =
      err.response?.data?.message ??
      "Gagal mengambil data barang inventory.";
  } finally {
    loading.value = false;
  }
}

async function saveProduct() {
  saving.value = true;
  error.value = "";
  success.value = "";
  validationErrors.value = {};

  try {
    const payload = {
      code: form.value.code.trim(),
      name: form.value.name.trim(),
      category: form.value.category || null,
      description: form.value.description || null,
      unit: form.value.unit,
      minimum_stock: Number(form.value.minimum_stock),
      is_active: form.value.is_active === "true",
    };

    if (editMode.value && selectedProduct.value) {
      await api.put(
        `/inventory/products/${selectedProduct.value.id}`,
        payload
      );

      success.value = "Barang berhasil diperbarui.";
    } else {
      await api.post("/inventory/products", payload);

      success.value = "Barang berhasil ditambahkan.";
    }

    const pageToLoad = editMode.value
      ? pagination.value.current_page
      : 1;

    modalOpen.value = false;
    selectedProduct.value = null;
    resetForm();

    await loadProducts(pageToLoad);
  } catch (err: any) {
    if (err.response?.status === 422) {
      validationErrors.value = err.response.data.errors ?? {};

      error.value =
        err.response.data.message ??
        "Periksa kembali data yang dimasukkan.";
    } else {
      error.value =
        err.response?.data?.message ??
        "Gagal menyimpan data barang.";
    }
  } finally {
    saving.value = false;
  }
}

async function toggleStatus(product: InventoryProduct) {
  const nextStatus = !product.is_active;

  const confirmed = window.confirm(
    `Yakin ingin ${nextStatus ? "mengaktifkan" : "menonaktifkan"} barang "${product.name}"?`
  );

  if (!confirmed) return;

  error.value = "";
  success.value = "";

  try {
    await api.put(
      `/inventory/products/${product.id}`,
      {
        is_active: nextStatus,
      }
    );

    success.value = "Status barang berhasil diperbarui.";

    await loadProducts(pagination.value.current_page);
  } catch (err: any) {
    error.value =
      err.response?.data?.message ??
      "Gagal mengubah status barang.";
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

  loadProducts(page);
}

watch([search, category, status], () => {
  if (searchTimeout) clearTimeout(searchTimeout);

  searchTimeout = setTimeout(() => {
    loadProducts(1);
  }, 400);
});

onMounted(() => {
  loadProducts();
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
            Master Barang Inventory
          </h1>
        </div>

        <p class="mt-1 text-sm text-slate-500">
          Kelola data bahan baku dan perlengkapan produksi Home Custom Indonesia.
        </p>
      </div>

      <button
        type="button"
        @click="openCreateModal"
        class="flex h-10 items-center justify-center gap-2 rounded-lg bg-slate-800 px-4 text-sm font-semibold text-white transition hover:bg-slate-700"
      >
        <Plus :size="17" />
        Tambah Barang
      </button>
    </div>

    <!-- SUMMARY -->
    <div class="grid grid-cols-1 gap-4 sm:grid-cols-3">
      <div class="rounded-xl border border-slate-200 bg-white p-5">
        <p class="text-sm text-slate-500">Total Barang</p>
        <p class="mt-2 text-2xl font-bold text-slate-800">
          {{ pagination.total }}
        </p>
      </div>

      <div class="rounded-xl border border-slate-200 bg-white p-5">
        <p class="text-sm text-slate-500">Barang Aktif di Halaman Ini</p>
        <p class="mt-2 text-2xl font-bold text-slate-800">
          {{ activeCount }}
        </p>
      </div>

      <div class="rounded-xl border border-slate-200 bg-white p-5">
        <p class="text-sm text-slate-500">Kategori di Halaman Ini</p>
        <p class="mt-2 text-2xl font-bold text-slate-800">
          {{ categoryCount }}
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
      <div class="grid grid-cols-1 gap-3 md:grid-cols-[1fr_220px_220px_auto]">
        <div class="relative">
          <Search
            :size="17"
            class="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
          />

          <input
            v-model="search"
            type="text"
            placeholder="Cari kode atau nama barang..."
            class="h-10 w-full rounded-lg border border-slate-200 pl-10 pr-3 text-sm outline-none focus:border-slate-400"
          />
        </div>

        <BaseSelect
          v-model="category"
          :options="categoryOptions"
          placeholder="Semua Kategori"
        />

        <BaseSelect
          v-model="status"
          :options="statusOptions"
          placeholder="Semua Status"
        />

        <button
          type="button"
          @click="loadProducts(1)"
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
      <div class="overflow-x-auto">
        <table class="w-full min-w-[1050px] text-left text-sm">
          <thead class="bg-slate-50 text-xs uppercase text-slate-500">
            <tr>
              <th class="px-5 py-4">No.</th>
              <th class="px-5 py-4">Kode Barang</th>
              <th class="px-5 py-4">Nama Barang</th>
              <th class="px-5 py-4">Kategori</th>
              <th class="px-5 py-4">Satuan</th>
              <th class="px-5 py-4">Stok Minimum</th>
              <th class="px-5 py-4">Status</th>
              <th class="px-5 py-4 text-center">Aksi</th>
            </tr>
          </thead>

          <tbody class="divide-y divide-slate-100">
            <tr v-if="loading">
              <td colspan="8" class="px-5 py-12 text-center text-slate-500">
                <RefreshCw
                  :size="22"
                  class="mx-auto mb-2 animate-spin"
                />
                Memuat data barang...
              </td>
            </tr>

            <tr v-else-if="products.length === 0">
              <td colspan="8" class="px-5 py-12 text-center text-slate-400">
                <Boxes :size="30" class="mx-auto mb-2 text-slate-300" />
                Belum ada data barang inventory.
              </td>
            </tr>

            <tr
              v-for="(product, index) in products"
              v-else
              :key="product.id"
              class="hover:bg-slate-50"
            >
              <td class="px-5 py-4 text-slate-500">
                {{ (pagination.current_page - 1) * 10 + index + 1 }}
              </td>

              <td class="px-5 py-4 font-medium text-slate-600">
                {{ product.code }}
              </td>

              <td class="px-5 py-4 font-semibold text-slate-800">
                {{ product.name }}
              </td>

              <td class="px-5 py-4 text-slate-600">
                {{ product.category || "-" }}
              </td>

              <td class="px-5 py-4 text-slate-600">
                {{ product.unit }}
              </td>

              <td class="px-5 py-4 text-slate-600">
                {{ product.minimum_stock }}
              </td>

              <td class="px-5 py-4">
                <span class="status-badge">
                  {{ statusLabel(product.is_active) }}
                </span>
              </td>

              <td class="px-5 py-4">
                <div class="flex items-center justify-center gap-2">
                  <button
                    type="button"
                    @click="openEditModal(product)"
                    class="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-100"
                    title="Edit"
                  >
                    <Pencil :size="15" />
                  </button>

                  <button
                    type="button"
                    @click="toggleStatus(product)"
                    class="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-100"
                    :title="product.is_active ? 'Nonaktifkan' : 'Aktifkan'"
                  >
                    <Power :size="15" />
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
          Total {{ pagination.total }} barang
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
              {{ editMode ? "Edit Barang" : "Tambah Barang" }}
            </h2>

            <p class="mt-1 text-xs text-slate-500">
              Lengkapi informasi bahan atau perlengkapan inventory.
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

        <form @submit.prevent="saveProduct">
          <div class="max-h-[70vh] space-y-4 overflow-y-auto p-5">

            <div class="form-group">
              <label class="form-label">Kode Barang / SKU *</label>

              <input
                v-model="form.code"
                type="text"
                maxlength="50"
                placeholder="Contoh: BHN-001"
                class="form-control"
                required
              />

              <p v-if="fieldError('code')" class="form-error">
                {{ fieldError("code") }}
              </p>
            </div>

            <div class="form-group">
              <label class="form-label">Nama Barang *</label>

              <input
                v-model="form.name"
                type="text"
                maxlength="150"
                placeholder="Contoh: Kertas Foto Glossy"
                class="form-control"
                required
              />

              <p v-if="fieldError('name')" class="form-error">
                {{ fieldError("name") }}
              </p>
            </div>

            <div class="form-group">
              <label class="form-label">Kategori</label>

              <BaseSelect
                v-model="form.category"
                :options="formCategoryOptions"
                placeholder="Pilih kategori"
              />

              <p v-if="fieldError('category')" class="form-error">
                {{ fieldError("category") }}
              </p>
            </div>

            <div class="form-group">
              <label class="form-label">Satuan *</label>

              <BaseSelect
                v-model="form.unit"
                :options="unitOptions"
                placeholder="Pilih satuan"
              />

              <p v-if="fieldError('unit')" class="form-error">
                {{ fieldError("unit") }}
              </p>
            </div>

            <div class="form-group">
              <label class="form-label">Stok Minimum *</label>

              <input
                v-model="form.minimum_stock"
                type="number"
                min="0"
                step="1"
                placeholder="Contoh: 100"
                class="form-control"
                required
              />

              <p v-if="fieldError('minimum_stock')" class="form-error">
                {{ fieldError("minimum_stock") }}
              </p>
            </div>

            <div class="form-group">
              <label class="form-label">Deskripsi</label>

              <textarea
                v-model="form.description"
                rows="3"
                placeholder="Keterangan tambahan barang (opsional)"
                class="form-control"
              ></textarea>

              <p v-if="fieldError('description')" class="form-error">
                {{ fieldError("description") }}
              </p>
            </div>

            <div class="form-group">
              <label class="form-label">Status *</label>

              <BaseSelect
                v-model="form.is_active"
                :options="formStatusOptions"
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
              :disabled="saving"
              class="rounded-lg bg-slate-800 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-700 disabled:opacity-50"
            >
              {{ saving ? "Menyimpan..." : "Simpan Barang" }}
            </button>
          </div>
        </form>
      </div>
    </div>

  </div>
</template>
