<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import {
  Plus,
  Search,
  Pencil,
  Trash2,
  Power,
  RefreshCw,
  Settings2,
  X,
} from "lucide-vue-next";

import api from "@/services/api";
import BaseButton from "@/components/common/BaseButton.vue";
import BaseActionButton from "@/components/common/BaseActionButton.vue";
import BaseDeleteModal from "@/components/common/BaseDeleteModal.vue";

interface PayrollSetting {
  id: number;
  code: string;
  name: string;
  category: string;
  value: number | string;
  value_type: string;
  description: string | null;
  is_active: boolean;
  created_at?: string;
  updated_at?: string;
}

interface Pagination {
  current_page: number;
  last_page: number;
  total: number;
  per_page: number;
}

const settings = ref<PayrollSetting[]>([]);
const loading = ref(false);
const saving = ref(false);
const deleting = ref(false);
const togglingId = ref<number | null>(null);

const search = ref("");
const categoryFilter = ref("");
const statusFilter = ref("");

const showModal = ref(false);
const showDeleteModal = ref(false);

const editingId = ref<number | null>(null);
const selectedSetting = ref<PayrollSetting | null>(null);

const pagination = ref<Pagination>({
  current_page: 1,
  last_page: 1,
  total: 0,
  per_page: 20,
});

const form = ref({
  code: "",
  name: "",
  category: "attendance",
  value: 0,
  value_type: "number",
  description: "",
  is_active: true,
});

const categories = [
  { value: "attendance", label: "Absensi" },
  { value: "salary", label: "Gaji" },
  { value: "allowance", label: "Tunjangan" },
  { value: "deduction", label: "Potongan" },
  { value: "overtime", label: "Lembur" },
  { value: "bonus", label: "Bonus" },
  { value: "tax", label: "Pajak" },
  { value: "other", label: "Lainnya" },
];

const valueTypes = [
  { value: "number", label: "Angka" },
  { value: "currency", label: "Rupiah" },
  { value: "percentage", label: "Persentase" },
  { value: "days", label: "Hari" },
  { value: "hours", label: "Jam" },
  { value: "boolean", label: "Boolean" },
];

const isEditing = computed(() => editingId.value !== null);

const modalTitle = computed(() =>
  isEditing.value
    ? "Edit Pengaturan Payroll"
    : "Tambah Pengaturan Payroll"
);

function resetForm() {
  form.value = {
    code: "",
    name: "",
    category: "attendance",
    value: 0,
    value_type: "number",
    description: "",
    is_active: true,
  };

  editingId.value = null;
}

function openCreateModal() {
  resetForm();
  showModal.value = true;
}

function openEditModal(setting: PayrollSetting) {
  editingId.value = setting.id;

  form.value = {
    code: setting.code,
    name: setting.name,
    category: setting.category,
    value: Number(setting.value),
    value_type: setting.value_type,
    description: setting.description ?? "",
    is_active: setting.is_active,
  };

  showModal.value = true;
}

function closeModal() {
  if (saving.value) return;

  showModal.value = false;
  resetForm();
}

async function loadSettings(page = 1) {
  loading.value = true;

  try {
    const response = await api.get("/payroll/settings", {
      params: {
        page,
        per_page: pagination.value.per_page,
        search: search.value || undefined,
        category: categoryFilter.value || undefined,
        is_active:
          statusFilter.value === ""
            ? undefined
            : statusFilter.value,
      },
    });

    settings.value = response.data.data ?? [];

    pagination.value = {
      current_page: response.data.current_page ?? 1,
      last_page: response.data.last_page ?? 1,
      total: response.data.total ?? 0,
      per_page: response.data.per_page ?? 20,
    };
  } catch (error) {
    console.error("Gagal memuat pengaturan payroll:", error);
    alert("Gagal memuat pengaturan payroll.");
  } finally {
    loading.value = false;
  }
}

async function saveSetting() {
  if (!form.value.code.trim()) {
    alert("Kode pengaturan wajib diisi.");
    return;
  }

  if (!form.value.name.trim()) {
    alert("Nama pengaturan wajib diisi.");
    return;
  }

  const wasEditing = editingId.value !== null;

  saving.value = true;

  try {
    const payload = {
      code: form.value.code.trim().toUpperCase(),
      name: form.value.name.trim(),
      category: form.value.category,
      value: Number(form.value.value),
      value_type: form.value.value_type,
      description: form.value.description.trim() || null,
      is_active: form.value.is_active,
    };

    if (wasEditing) {
      await api.put(
        `/payroll/settings/${editingId.value}`,
        payload
      );
    } else {
      await api.post("/payroll/settings", payload);
    }

    showModal.value = false;
    resetForm();

    await loadSettings(pagination.value.current_page);

    alert(
      wasEditing
        ? "Pengaturan payroll berhasil diperbarui."
        : "Pengaturan payroll berhasil ditambahkan."
    );
  } catch (error: any) {
    console.error(error);

    const message =
      error?.response?.data?.message ||
      "Gagal menyimpan pengaturan payroll.";

    alert(message);
  } finally {
    saving.value = false;
  }
}

function openDeleteModal(setting: PayrollSetting) {
  selectedSetting.value = setting;
  showDeleteModal.value = true;
}

function closeDeleteModal() {
  if (deleting.value) return;

  showDeleteModal.value = false;
  selectedSetting.value = null;
}

async function deleteSetting() {
  if (!selectedSetting.value) return;

  deleting.value = true;

  try {
    await api.delete(
      `/payroll/settings/${selectedSetting.value.id}`
    );

    showDeleteModal.value = false;
    selectedSetting.value = null;

    await loadSettings(pagination.value.current_page);
  } catch (error: any) {
    console.error(error);

    alert(
      error?.response?.data?.message ||
        "Gagal menghapus pengaturan payroll."
    );
  } finally {
    deleting.value = false;
  }
}

async function toggleSetting(setting: PayrollSetting) {
  togglingId.value = setting.id;

  try {
    await api.patch(
      `/payroll/settings/${setting.id}/toggle`
    );

    await loadSettings(pagination.value.current_page);
  } catch (error: any) {
    console.error(error);

    alert(
      error?.response?.data?.message ||
        "Gagal mengubah status pengaturan."
    );
  } finally {
    togglingId.value = null;
  }
}

function formatValue(setting: PayrollSetting) {
  const value = Number(setting.value);

  if (setting.value_type === "currency") {
    return new Intl.NumberFormat("id-ID", {
      style: "currency",
      currency: "IDR",
      maximumFractionDigits: 0,
    }).format(value);
  }

  if (setting.value_type === "percentage") {
    return `${value}%`;
  }

  if (setting.value_type === "days") {
    return `${value} hari`;
  }

  if (setting.value_type === "hours") {
    return `${value} jam`;
  }

  return value.toLocaleString("id-ID");
}

function categoryLabel(category: string) {
  return (
    categories.find((item) => item.value === category)?.label ??
    category
  );
}

function valueTypeLabel(type: string) {
  return (
    valueTypes.find((item) => item.value === type)?.label ??
    type
  );
}

function goToPage(page: number) {
  if (page < 1 || page > pagination.value.last_page) return;

  loadSettings(page);
}

onMounted(() => {
  loadSettings();
});
</script>

<template>
  <div class="space-y-6">
    <!-- Header -->
    <div class="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
      <div>
        <div class="flex items-center gap-3">
          <div
            class="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-blue-600"
          >
            <Settings2 :size="22" />
          </div>

          <div>
            <h1 class="text-xl font-bold text-slate-800">
              Pengaturan Payroll
            </h1>

            <p class="mt-1 text-sm text-slate-500">
              Kelola aturan dan parameter perhitungan payroll.
            </p>
          </div>
        </div>
      </div>

      <BaseButton
        variant="primary"
        @click="openCreateModal"
      >
        <Plus :size="17" />
        Tambah Pengaturan
      </BaseButton>
    </div>

    <!-- Info -->
    <div
      class="rounded-xl border border-blue-100 bg-blue-50 px-4 py-4 text-sm text-blue-700"
    >
      <p class="font-semibold">
        Pengaturan bersifat fleksibel
      </p>

      <p class="mt-1 leading-6">
        Nilai pengaturan digunakan oleh sistem payroll berdasarkan
        kode pengaturan. Anda dapat menambah, mengubah, mengaktifkan,
        menonaktifkan, atau menghapus pengaturan dari halaman ini.
      </p>
    </div>

    <!-- Filter -->
    <div class="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <div class="grid grid-cols-1 gap-3 md:grid-cols-4">
        <div class="relative md:col-span-2">
          <Search
            :size="17"
            class="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
          />

          <input
            v-model="search"
            type="text"
            placeholder="Cari nama atau kode..."
            class="w-full rounded-lg border border-slate-200 bg-white py-2.5 pl-10 pr-3 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            @keyup.enter="loadSettings(1)"
          />
        </div>

        <select
          v-model="categoryFilter"
          class="rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
          @change="loadSettings(1)"
        >
          <option value="">Semua Kategori</option>

          <option
            v-for="category in categories"
            :key="category.value"
            :value="category.value"
          >
            {{ category.label }}
          </option>
        </select>

        <select
          v-model="statusFilter"
          class="rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
          @change="loadSettings(1)"
        >
          <option value="">Semua Status</option>
          <option value="true">Aktif</option>
          <option value="false">Nonaktif</option>
        </select>
      </div>

      <div class="mt-3 flex justify-end">
        <button
          type="button"
          class="inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-slate-500 hover:bg-slate-100 hover:text-slate-800"
          @click="loadSettings(1)"
        >
          <RefreshCw :size="15" />
          Refresh
        </button>
      </div>
    </div>

    <!-- Table -->
    <div class="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
      <div class="overflow-x-auto">
        <table class="min-w-full">
          <thead>
            <tr class="border-b border-slate-200 bg-slate-50">
              <th class="px-5 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                Pengaturan
              </th>

              <th class="px-5 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                Kategori
              </th>

              <th class="px-5 py-3 text-right text-xs font-semibold uppercase tracking-wide text-slate-500">
                Nilai
              </th>

              <th class="px-5 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                Tipe
              </th>

              <th class="px-5 py-3 text-center text-xs font-semibold uppercase tracking-wide text-slate-500">
                Status
              </th>

              <th class="px-5 py-3 text-center text-xs font-semibold uppercase tracking-wide text-slate-500">
                Aksi
              </th>
            </tr>
          </thead>

          <tbody>
            <tr
              v-if="loading"
              class="border-b border-slate-100"
            >
              <td
                colspan="6"
                class="px-5 py-12 text-center text-sm text-slate-400"
              >
                <div class="flex items-center justify-center gap-2">
                  <span
                    class="h-4 w-4 animate-spin rounded-full border-2 border-blue-600 border-t-transparent"
                  />
                  Memuat pengaturan...
                </div>
              </td>
            </tr>

            <tr
              v-else-if="settings.length === 0"
              class="border-b border-slate-100"
            >
              <td
                colspan="6"
                class="px-5 py-12 text-center"
              >
                <Settings2
                  :size="34"
                  class="mx-auto text-slate-300"
                />

                <p class="mt-3 text-sm font-medium text-slate-600">
                  Belum ada pengaturan payroll.
                </p>

                <p class="mt-1 text-xs text-slate-400">
                  Tambahkan pengaturan baru untuk mulai mengatur payroll.
                </p>
              </td>
            </tr>

            <tr
              v-for="setting in settings"
              :key="setting.id"
              class="border-b border-slate-100 last:border-b-0 hover:bg-slate-50/70"
            >
              <td class="px-5 py-4">
                <div>
                  <p class="font-semibold text-slate-800">
                    {{ setting.name }}
                  </p>

                  <p class="mt-1 font-mono text-xs text-slate-400">
                    {{ setting.code }}
                  </p>

                  <p
                    v-if="setting.description"
                    class="mt-1 max-w-md text-xs text-slate-500"
                  >
                    {{ setting.description }}
                  </p>
                </div>
              </td>

              <td class="px-5 py-4">
                <span
                  class="inline-flex rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600"
                >
                  {{ categoryLabel(setting.category) }}
                </span>
              </td>

              <td class="px-5 py-4 text-right">
                <span class="font-semibold text-slate-800">
                  {{ formatValue(setting) }}
                </span>
              </td>

              <td class="px-5 py-4">
                <span class="text-xs text-slate-500">
                  {{ valueTypeLabel(setting.value_type) }}
                </span>
              </td>

              <td class="px-5 py-4 text-center">
                <button
                  type="button"
                  :disabled="togglingId === setting.id"
                  class="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold transition disabled:opacity-50"
                  :class="
                    setting.is_active
                      ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                      : 'bg-slate-100 text-slate-500 hover:bg-slate-200'
                  "
                  @click="toggleSetting(setting)"
                >
                  <span
                    class="h-1.5 w-1.5 rounded-full"
                    :class="
                      setting.is_active
                        ? 'bg-emerald-500'
                        : 'bg-slate-400'
                    "
                  />

                  {{
                    togglingId === setting.id
                      ? "..."
                      : setting.is_active
                        ? "Aktif"
                        : "Nonaktif"
                  }}
                </button>
              </td>

              <td class="px-5 py-4">
                <div class="flex items-center justify-center gap-2">
                  <BaseActionButton
                    variant="primary"
                    title="Edit"
                    @click="openEditModal(setting)"
                  >
                    <Pencil :size="15" />
                  </BaseActionButton>

                  <BaseActionButton
                    variant="danger"
                    title="Hapus"
                    @click="openDeleteModal(setting)"
                  >
                    <Trash2 :size="15" />
                  </BaseActionButton>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <!-- Pagination -->
      <div
        v-if="pagination.total > 0"
        class="flex flex-col gap-3 border-t border-slate-100 px-5 py-4 sm:flex-row sm:items-center sm:justify-between"
      >
        <p class="text-xs text-slate-500">
          Total {{ pagination.total }} pengaturan
        </p>

        <div class="flex items-center gap-1">
          <button
            type="button"
            :disabled="pagination.current_page <= 1"
            class="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
            @click="goToPage(pagination.current_page - 1)"
          >
            Sebelumnya
          </button>

          <span
            class="px-3 text-xs font-medium text-slate-500"
          >
            {{ pagination.current_page }}
            /
            {{ pagination.last_page }}
          </span>

          <button
            type="button"
            :disabled="
              pagination.current_page >= pagination.last_page
            "
            class="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
            @click="goToPage(pagination.current_page + 1)"
          >
            Berikutnya
          </button>
        </div>
      </div>
    </div>

    <!-- Create/Edit Modal -->
    <div
      v-if="showModal"
      class="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4"
      @click.self="closeModal"
    >
      <div
        class="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-xl bg-white shadow-2xl"
      >
        <div class="flex items-center justify-between border-b border-slate-100 px-6 py-5">
          <div>
            <h2 class="text-lg font-semibold text-slate-800">
              {{ modalTitle }}
            </h2>

            <p class="mt-1 text-xs text-slate-500">
              Atur parameter yang digunakan dalam sistem payroll.
            </p>
          </div>

          <button
            type="button"
            class="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
            @click="closeModal"
          >
            <X :size="20" />
          </button>
        </div>

        <div class="space-y-5 px-6 py-6">
          <div class="grid grid-cols-1 gap-4 md:grid-cols-2">
            <!-- Code -->
            <div>
              <label class="mb-1.5 block text-sm font-medium text-slate-700">
                Kode Pengaturan
              </label>

              <input
                v-model="form.code"
                type="text"
                placeholder="CONTOH_SETTING"
                :disabled="isEditing"
                class="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm font-mono uppercase outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 disabled:bg-slate-100 disabled:text-slate-500"
              />

              <p class="mt-1 text-xs text-slate-400">
                Gunakan huruf kapital, angka, dan underscore.
              </p>
            </div>

            <!-- Name -->
            <div>
              <label class="mb-1.5 block text-sm font-medium text-slate-700">
                Nama Pengaturan
              </label>

              <input
                v-model="form.name"
                type="text"
                placeholder="Nama pengaturan"
                class="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              />
            </div>

            <!-- Category -->
            <div>
              <label class="mb-1.5 block text-sm font-medium text-slate-700">
                Kategori
              </label>

              <select
                v-model="form.category"
                class="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              >
                <option
                  v-for="item in categories"
                  :key="item.value"
                  :value="item.value"
                >
                  {{ item.label }}
                </option>
              </select>
            </div>

            <!-- Value Type -->
            <div>
              <label class="mb-1.5 block text-sm font-medium text-slate-700">
                Tipe Nilai
              </label>

              <select
                v-model="form.value_type"
                class="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              >
                <option
                  v-for="item in valueTypes"
                  :key="item.value"
                  :value="item.value"
                >
                  {{ item.label }}
                </option>
              </select>
            </div>

            <!-- Value -->
            <div>
              <label class="mb-1.5 block text-sm font-medium text-slate-700">
                Nilai
              </label>

              <input
                v-model.number="form.value"
                type="number"
                min="0"
                step="0.01"
                class="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              />
            </div>

            <!-- Status -->
            <div>
              <label class="mb-1.5 block text-sm font-medium text-slate-700">
                Status
              </label>

              <label
                class="flex h-[42px] cursor-pointer items-center gap-3 rounded-lg border border-slate-200 px-3"
              >
                <input
                  v-model="form.is_active"
                  type="checkbox"
                  class="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                />

                <span class="text-sm text-slate-700">
                  Pengaturan aktif
                </span>
              </label>
            </div>
          </div>

          <!-- Description -->
          <div>
            <label class="mb-1.5 block text-sm font-medium text-slate-700">
              Keterangan
            </label>

            <textarea
              v-model="form.description"
              rows="3"
              placeholder="Keterangan pengaturan..."
              class="w-full resize-none rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            />
          </div>
        </div>

        <div class="flex justify-end gap-2 border-t border-slate-100 px-6 py-4">
          <BaseButton
            variant="outline"
            :disabled="saving"
            @click="closeModal"
          >
            Batal
          </BaseButton>

          <BaseButton
            variant="primary"
            :loading="saving"
            @click="saveSetting"
          >
            {{ isEditing ? "Simpan Perubahan" : "Simpan Pengaturan" }}
          </BaseButton>
        </div>
      </div>
    </div>

    <!-- Delete Modal -->
    <BaseDeleteModal
      :show="showDeleteModal"
      title="Hapus Pengaturan Payroll"
      description="Apakah Anda yakin ingin menghapus pengaturan payroll berikut?"
      :item-name="selectedSetting?.name ?? ''"
      :item-code="selectedSetting?.code ?? ''"
      :loading="deleting"
      confirm-text="Hapus"
      @close="closeDeleteModal"
      @confirm="deleteSetting"
    />
  </div>
</template>