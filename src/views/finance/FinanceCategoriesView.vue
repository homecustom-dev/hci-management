
<script setup lang="ts">
import { computed, onMounted, onBeforeUnmount, ref, watch } from "vue";
import api from "@/services/api";
import {
  Plus,
  Search,
  Pencil,
  Trash2,
  Power,
  RefreshCw,
  Tags,
  X,
  TrendingUp,
  TrendingDown,
  LoaderCircle,
} from "lucide-vue-next";

type CategoryType = "income" | "expense";

interface FinanceCategory {
  id: number;
  code: string;
  name: string;
  type: CategoryType;
  description: string | null;
  is_active: boolean;
}

interface CategoryForm {
  code: string;
  name: string;
  type: CategoryType;
  description: string;
}

interface Pagination {
  current_page: number;
  last_page: number;
  total: number;
  per_page: number;
}

const API_URL = "/finance/categories";

// DATA
const categories = ref<FinanceCategory[]>([]);
const loading = ref(false);
const saving = ref(false);
const actionLoadingId = ref<number | null>(null);

const search = ref("");
const filterType = ref("");
const filterStatus = ref("");

const currentPage = ref(1);

const pagination = ref<Pagination>({
  current_page: 1,
  last_page: 1,
  total: 0,
  per_page: 20,
});

const showModal = ref(false);
const editingId = ref<number | null>(null);

const errorMessage = ref("");
const pageError = ref("");
const successMessage = ref("");

const form = ref<CategoryForm>({
  code: "",
  name: "",
  type: "expense",
  description: "",
});

let searchTimeout: ReturnType<typeof setTimeout> | undefined;
let messageTimeout: ReturnType<typeof setTimeout> | undefined;

// COMPUTED
const incomeCount = computed(
  () => categories.value.filter((item) => item.type === "income").length
);

const expenseCount = computed(
  () => categories.value.filter((item) => item.type === "expense").length
);

const activeCount = computed(
  () => categories.value.filter((item) => item.is_active).length
);

const modalTitle = computed(() =>
  editingId.value !== null ? "Edit Kategori" : "Tambah Kategori"
);

// ERROR HANDLING
function getErrorMessage(error: any): string {
  const status = error?.response?.status;
  const data = error?.response?.data;

  if (data?.errors) {
    return Object.values(data.errors)
      .flat()
      .map((message) => String(message))
      .join(" ");
  }

  if (status === 401) {
    return "Sesi login tidak ditemukan atau sudah berakhir. Silakan login kembali.";
  }

  if (status === 403) {
    return data?.message || "Kamu tidak memiliki izin melakukan tindakan ini.";
  }

  if (status === 404) {
    return "Endpoint tidak ditemukan. Periksa URL API dan route Laravel.";
  }

  if (status === 422) {
    return data?.message || "Data yang dikirim tidak valid.";
  }

  if (status === 500) {
    return data?.message || "Terjadi kesalahan pada server Laravel.";
  }

  if (!error?.response) {
    return "Tidak dapat terhubung ke server. Pastikan Laravel sedang berjalan.";
  }

  return data?.message || error?.message || "Terjadi kesalahan.";
}

function showSuccess(message: string) {
  successMessage.value = message;

  if (messageTimeout) clearTimeout(messageTimeout);

  messageTimeout = setTimeout(() => {
    successMessage.value = "";
  }, 3500);
}

// FORM
function resetForm() {
  editingId.value = null;
  errorMessage.value = "";

  form.value = {
    code: "",
    name: "",
    type: "expense",
    description: "",
  };
}

function openCreateModal() {
  resetForm();
  showModal.value = true;
}

function openEditModal(category: FinanceCategory) {
  editingId.value = category.id;
  errorMessage.value = "";

  form.value = {
    code: category.code,
    name: category.name,
    type: category.type,
    description: category.description ?? "",
  };

  showModal.value = true;
}

function closeModal() {
  if (saving.value) return;

  showModal.value = false;
  resetForm();
}

// FETCH CATEGORIES
async function fetchCategories() {
  loading.value = true;
  pageError.value = "";

  try {
    const response = await api.get(API_URL, {
      params: {
        search: search.value.trim() || undefined,
        type: filterType.value || undefined,
        active_only: filterStatus.value === "active" ? 1 : undefined,
        page: currentPage.value,
      },
    });

    const result = response.data?.data;

    categories.value = Array.isArray(result?.data)
      ? result.data
      : [];

    pagination.value = {
      current_page: Number(result?.current_page ?? 1),
      last_page: Number(result?.last_page ?? 1),
      total: Number(result?.total ?? 0),
      per_page: Number(result?.per_page ?? 20),
    };
  } catch (error: any) {
    console.error("FETCH CATEGORY ERROR:", error);
    console.error("SERVER RESPONSE:", error?.response?.data);

    categories.value = [];
    pageError.value = getErrorMessage(error);
  } finally {
    loading.value = false;
  }
}

// SEARCH & FILTER
watch(
  [search, filterType, filterStatus],
  () => {
    if (searchTimeout) clearTimeout(searchTimeout);

    searchTimeout = setTimeout(() => {
      currentPage.value = 1;
      fetchCategories();
    }, 350);
  }
);

watch(currentPage, () => {
  fetchCategories();
});

// SAVE CATEGORY
async function saveCategory() {
  errorMessage.value = "";

  const code = form.value.code.trim().toUpperCase();
  const name = form.value.name.trim();

  if (!code || !name) {
    errorMessage.value = "Kode dan nama kategori wajib diisi.";
    return;
  }

  if (!["income", "expense"].includes(form.value.type)) {
    errorMessage.value = "Jenis kategori tidak valid.";
    return;
  }

  saving.value = true;

  const payload = {
    code,
    name,
    type: form.value.type,
    description: form.value.description.trim() || null,
  };

  try {
    if (editingId.value !== null) {
      await api.put(`${API_URL}/${editingId.value}`, payload);
      showSuccess("Kategori berhasil diperbarui.");
    } else {
      await api.post(API_URL, payload);
      showSuccess("Kategori berhasil ditambahkan.");
    }

    showModal.value = false;
    resetForm();

    currentPage.value = 1;
    await fetchCategories();
  } catch (error: any) {
    console.error("SAVE CATEGORY ERROR:", error);
    console.error("SERVER RESPONSE:", error?.response?.data);

    errorMessage.value = getErrorMessage(error);
  } finally {
    saving.value = false;
  }
}

// TOGGLE STATUS
async function toggleStatus(category: FinanceCategory) {
  const action = category.is_active ? "menonaktifkan" : "mengaktifkan";

  if (
    !window.confirm(
      `Yakin ingin ${action} kategori "${category.name}"?`
    )
  ) {
    return;
  }

  actionLoadingId.value = category.id;

  try {
    await api.patch(`${API_URL}/${category.id}/toggle-status`);

    showSuccess(
      category.is_active
        ? "Kategori berhasil dinonaktifkan."
        : "Kategori berhasil diaktifkan."
    );

    await fetchCategories();
  } catch (error: any) {
    console.error("TOGGLE CATEGORY ERROR:", error);
    window.alert(getErrorMessage(error));
  } finally {
    actionLoadingId.value = null;
  }
}

// DELETE CATEGORY
async function deleteCategory(category: FinanceCategory) {
  const confirmed = window.confirm(
    `Yakin ingin menghapus kategori "${category.name}"?\n\nKategori yang sudah digunakan dalam transaksi tidak dapat dihapus.`
  );

  if (!confirmed) return;

  actionLoadingId.value = category.id;

  try {
    await api.delete(`${API_URL}/${category.id}`);

    showSuccess("Kategori berhasil dihapus.");

    if (categories.value.length === 1 && currentPage.value > 1) {
      currentPage.value--;
    } else {
      await fetchCategories();
    }
  } catch (error: any) {
    console.error("DELETE CATEGORY ERROR:", error);
    window.alert(getErrorMessage(error));
  } finally {
    actionLoadingId.value = null;
  }
}

// HELPERS
function formatType(type: CategoryType) {
  return type === "income" ? "Pemasukan" : "Pengeluaran";
}

function changePage(page: number) {
  if (page < 1 || page > pagination.value.last_page) return;

  currentPage.value = page;
}

function formatNumber(value: number) {
  return new Intl.NumberFormat("id-ID").format(value);
}

// LIFECYCLE
onMounted(() => {
  fetchCategories();
});

onBeforeUnmount(() => {
  if (searchTimeout) clearTimeout(searchTimeout);
  if (messageTimeout) clearTimeout(messageTimeout);
});
</script>

<template>
  <div class="space-y-6">

    <!-- HEADER -->
    <div class="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
      <div class="flex items-center gap-3">
        <div class="rounded-xl bg-blue-50 p-3 text-blue-700">
          <Tags :size="23" />
        </div>

        <div>
          <h1 class="text-2xl font-bold text-gray-900">
            Master Kategori Keuangan
          </h1>
          <p class="mt-1 text-sm text-gray-500">
            Kelola kategori pemasukan dan pengeluaran perusahaan.
          </p>
        </div>
      </div>

      <button
        type="button"
        @click="openCreateModal"
        class="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-800"
      >
        <Plus :size="18" />
        Tambah Kategori
      </button>
    </div>

    <!-- SUCCESS MESSAGE -->
    <div
      v-if="successMessage"
      class="flex items-center gap-2 rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700"
    >
      {{ successMessage }}

      <button
        type="button"
        @click="successMessage = ''"
        class="ml-auto"
      >
        <X :size="16" />
      </button>
    </div>

    <!-- ERROR MESSAGE -->
    <div
      v-if="pageError"
      class="flex items-center justify-between gap-3 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
    >
      <span>{{ pageError }}</span>

      <button
        type="button"
        @click="fetchCategories"
        class="shrink-0 font-semibold underline"
      >
        Coba lagi
      </button>
    </div>

    <!-- SUMMARY -->
    <div class="grid grid-cols-1 gap-4 sm:grid-cols-3">

      <div class="rounded-xl border border-gray-200 bg-white p-5">
        <div class="flex items-center justify-between">
          <div>
            <p class="text-sm text-gray-500">Kategori Pemasukan</p>
            <p class="mt-2 text-2xl font-bold text-gray-900">
              {{ incomeCount }}
            </p>
          </div>

          <div class="rounded-lg bg-green-50 p-3 text-green-700">
            <TrendingUp :size="21" />
          </div>
        </div>
      </div>

      <div class="rounded-xl border border-gray-200 bg-white p-5">
        <div class="flex items-center justify-between">
          <div>
            <p class="text-sm text-gray-500">Kategori Pengeluaran</p>
            <p class="mt-2 text-2xl font-bold text-gray-900">
              {{ expenseCount }}
            </p>
          </div>

          <div class="rounded-lg bg-orange-50 p-3 text-orange-700">
            <TrendingDown :size="21" />
          </div>
        </div>
      </div>

      <div class="rounded-xl border border-gray-200 bg-white p-5">
        <div class="flex items-center justify-between">
          <div>
            <p class="text-sm text-gray-500">Kategori Aktif</p>
            <p class="mt-2 text-2xl font-bold text-gray-900">
              {{ activeCount }}
            </p>
          </div>

          <div class="rounded-lg bg-blue-50 p-3 text-blue-700">
            <Power :size="21" />
          </div>
        </div>
      </div>

    </div>

    <!-- FILTER -->
    <div class="rounded-xl border border-gray-200 bg-white p-4">
      <div class="flex flex-col gap-3 lg:flex-row">

        <div class="relative flex-1">
          <Search
            :size="18"
            class="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
          />

          <input
            v-model="search"
            type="text"
            placeholder="Cari kode atau nama kategori..."
            class="w-full rounded-lg border border-gray-300 py-2.5 pl-10 pr-4 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
          />
        </div>

        <select
          v-model="filterType"
          class="rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm outline-none focus:border-blue-500"
        >
          <option value="">Semua Jenis</option>
          <option value="income">Pemasukan</option>
          <option value="expense">Pengeluaran</option>
        </select>

        <select
          v-model="filterStatus"
          class="rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm outline-none focus:border-blue-500"
        >
          <option value="">Semua Status</option>
          <option value="active">Aktif</option>
        </select>

        <button
          type="button"
          @click="fetchCategories"
          :disabled="loading"
          class="inline-flex items-center justify-center gap-2 rounded-lg border border-gray-300 px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-50 disabled:opacity-50"
        >
          <RefreshCw
            :size="16"
            :class="{ 'animate-spin': loading }"
          />
          Refresh
        </button>

      </div>
    </div>

    <!-- TABLE -->
    <div class="overflow-hidden rounded-xl border border-gray-200 bg-white">

      <div class="flex flex-col justify-between gap-2 border-b border-gray-200 px-5 py-4 sm:flex-row sm:items-center">
        <div>
          <h2 class="font-semibold text-gray-900">
            Daftar Kategori
          </h2>
          <p class="mt-1 text-xs text-gray-500">
            Menampilkan {{ categories.length }} dari
            {{ formatNumber(pagination.total) }} kategori.
          </p>
        </div>
      </div>

      <div class="overflow-x-auto">
        <table class="w-full min-w-[850px] text-left text-sm">

          <thead class="bg-gray-50 text-xs uppercase text-gray-500">
            <tr>
              <th class="px-5 py-4 font-semibold">Kode</th>
              <th class="px-5 py-4 font-semibold">Nama Kategori</th>
              <th class="px-5 py-4 font-semibold">Jenis</th>
              <th class="px-5 py-4 font-semibold">Keterangan</th>
              <th class="px-5 py-4 font-semibold">Status</th>
              <th class="px-5 py-4 text-right font-semibold">Aksi</th>
            </tr>
          </thead>

          <tbody class="divide-y divide-gray-100">

            <tr v-if="loading">
              <td colspan="6" class="px-5 py-14 text-center">
                <LoaderCircle
                  :size="25"
                  class="mx-auto animate-spin text-blue-600"
                />

                <p class="mt-3 text-sm text-gray-500">
                  Memuat data kategori...
                </p>
              </td>
            </tr>

            <tr v-else-if="categories.length === 0">
              <td colspan="6" class="px-5 py-14 text-center">
                <Tags
                  :size="34"
                  class="mx-auto text-gray-300"
                />

                <p class="mt-3 font-medium text-gray-700">
                  Belum ada kategori
                </p>

                <p class="mt-1 text-xs text-gray-500">
                  Tambahkan kategori pemasukan atau pengeluaran.
                </p>
              </td>
            </tr>

            <tr
              v-for="category in categories"
              :key="category.id"
              class="transition hover:bg-gray-50"
            >
              <td class="px-5 py-4">
                <span class="rounded bg-gray-100 px-2 py-1 font-mono text-xs font-semibold text-gray-700">
                  {{ category.code }}
                </span>
              </td>

              <td class="px-5 py-4">
                <p class="font-medium text-gray-900">
                  {{ category.name }}
                </p>
              </td>

              <td class="px-5 py-4">
                <span
                  :class="
                    category.type === 'income'
                      ? 'bg-green-50 text-green-700'
                      : 'bg-orange-50 text-orange-700'
                  "
                  class="inline-flex rounded-full px-2.5 py-1 text-xs font-medium"
                >
                  {{ formatType(category.type) }}
                </span>
              </td>

              <td class="max-w-xs px-5 py-4 text-gray-500">
                {{ category.description || "-" }}
              </td>

              <td class="px-5 py-4">
                <span
                  :class="
                    category.is_active
                      ? 'bg-green-50 text-green-700'
                      : 'bg-gray-100 text-gray-500'
                  "
                  class="inline-flex rounded-full px-2.5 py-1 text-xs font-medium"
                >
                  {{ category.is_active ? "Aktif" : "Nonaktif" }}
                </span>
              </td>

              <td class="px-5 py-4">
                <div class="flex justify-end gap-2">

                  <button
                    type="button"
                    @click="openEditModal(category)"
                    title="Edit kategori"
                    class="rounded-lg border border-gray-200 p-2 text-gray-600 hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700"
                  >
                    <Pencil :size="16" />
                  </button>

                  <button
                    type="button"
                    @click="toggleStatus(category)"
                    :disabled="actionLoadingId === category.id"
                    :title="category.is_active ? 'Nonaktifkan kategori' : 'Aktifkan kategori'"
                    class="rounded-lg border border-gray-200 p-2 text-gray-600 hover:bg-gray-100 disabled:opacity-40"
                  >
                    <Power :size="16" />
                  </button>

                  <button
                    type="button"
                    @click="deleteCategory(category)"
                    :disabled="actionLoadingId === category.id"
                    title="Hapus kategori"
                    class="rounded-lg border border-gray-200 p-2 text-red-600 hover:border-red-200 hover:bg-red-50 disabled:opacity-40"
                  >
                    <Trash2 :size="16" />
                  </button>

                </div>
              </td>
            </tr>

          </tbody>
        </table>
      </div>

      <!-- PAGINATION -->
      <div class="flex flex-col justify-between gap-3 border-t border-gray-200 px-5 py-4 sm:flex-row sm:items-center">

        <p class="text-xs text-gray-500">
          Halaman {{ pagination.current_page }} dari
          {{ pagination.last_page }} ·
          Total {{ formatNumber(pagination.total) }} kategori
        </p>

        <div class="flex items-center gap-2">
          <button
            type="button"
            @click="changePage(currentPage - 1)"
            :disabled="currentPage <= 1 || loading"
            class="rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-700 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40"
          >
            Sebelumnya
          </button>

          <span class="min-w-8 text-center text-sm font-medium text-gray-700">
            {{ currentPage }}
          </span>

          <button
            type="button"
            @click="changePage(currentPage + 1)"
            :disabled="currentPage >= pagination.last_page || loading"
            class="rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-700 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40"
          >
            Selanjutnya
          </button>
        </div>

      </div>
    </div>

    <!-- MODAL -->
    <div
      v-if="showModal"
      class="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/40 p-4"
      @click.self="closeModal"
    >
      <div class="my-8 w-full max-w-lg overflow-hidden rounded-2xl bg-white shadow-xl">

        <!-- MODAL HEADER -->
        <div class="flex items-center justify-between border-b border-gray-200 px-6 py-4">
          <div>
            <h3 class="font-semibold text-gray-900">
              {{ modalTitle }}
            </h3>

            <p class="mt-1 text-xs text-gray-500">
              Lengkapi informasi kategori keuangan.
            </p>
          </div>

          <button
            type="button"
            @click="closeModal"
            :disabled="saving"
            class="rounded-lg p-2 text-gray-400 hover:bg-gray-100"
          >
            <X :size="19" />
          </button>
        </div>

        <!-- FORM -->
        <form
          @submit.prevent="saveCategory"
          class="space-y-5 p-6"
        >

          <div
            v-if="errorMessage"
            class="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
          >
            {{ errorMessage }}
          </div>

          <div>
            <label class="mb-1.5 block text-sm font-medium text-gray-700">
              Kode Kategori <span class="text-red-500">*</span>
            </label>

            <input
              v-model="form.code"
              type="text"
              maxlength="30"
              placeholder="Contoh: EXP-GAJI"
              autocomplete="off"
              required
              class="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm uppercase outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            />
          </div>

          <div>
            <label class="mb-1.5 block text-sm font-medium text-gray-700">
              Nama Kategori <span class="text-red-500">*</span>
            </label>

            <input
              v-model="form.name"
              type="text"
              maxlength="150"
              placeholder="Contoh: Gaji Karyawan"
              required
              class="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            />
          </div>

          <div>
            <label class="mb-1.5 block text-sm font-medium text-gray-700">
              Jenis Kategori <span class="text-red-500">*</span>
            </label>

            <select
              v-model="form.type"
              required
              class="w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            >
              <option value="income">Pemasukan</option>
              <option value="expense">Pengeluaran</option>
            </select>
          </div>

          <div>
            <label class="mb-1.5 block text-sm font-medium text-gray-700">
              Keterangan
            </label>

            <textarea
              v-model="form.description"
              rows="3"
              placeholder="Keterangan kategori (opsional)"
              class="w-full resize-none rounded-lg border border-gray-300 px-3 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            />
          </div>

          <!-- MODAL FOOTER -->
          <div class="flex justify-end gap-2 border-t border-gray-100 pt-4">

            <button
              type="button"
              @click="closeModal"
              :disabled="saving"
              class="rounded-lg border border-gray-300 px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
            >
              Batal
            </button>

            <button
              type="submit"
              :disabled="saving"
              class="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <LoaderCircle
                v-if="saving"
                :size="16"
                class="animate-spin"
              />

              {{ saving ? "Menyimpan..." : "Simpan Kategori" }}
            </button>

          </div>
        </form>
      </div>
    </div>

  </div>
</template>
