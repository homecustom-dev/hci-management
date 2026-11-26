<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import {
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  WalletCards,
} from "lucide-vue-next";

import api from "@/services/api";
import BaseSelect from "@/components/common/BaseSelect.vue";
import BaseActionButton from "@/components/common/BaseActionButton.vue";
import BaseDeleteModal from "@/components/common/BaseDeleteModal.vue";
import AllowanceForm from "@/components/hr/AllowanceForm.vue";

interface Allowance {
  id: number;
  code: string;
  name: string;
  is_active: boolean;
  created_at?: string;
  updated_at?: string;
}

const allowances = ref<Allowance[]>([]);

const loading = ref(false);
const errorMessage = ref("");

const search = ref("");
const statusFilter = ref("");

const showForm = ref(false);
const editingAllowance = ref<Allowance | null>(null);

const showDeleteModal = ref(false);
const deletingAllowance = ref<Allowance | null>(null);
const deleting = ref(false);

const statusOptions = [
  {
    value: "",
    label: "Semua Status",
  },
  {
    value: "active",
    label: "Aktif",
  },
  {
    value: "inactive",
    label: "Nonaktif",
  },
];

const filteredAllowances = computed(() => {
  const keyword = search.value.trim().toLowerCase();

  return allowances.value.filter((item) => {
    const matchesSearch =
      !keyword ||
      item.code.toLowerCase().includes(keyword) ||
      item.name.toLowerCase().includes(keyword);

    const matchesStatus =
      !statusFilter.value ||
      (statusFilter.value === "active" && item.is_active) ||
      (statusFilter.value === "inactive" && !item.is_active);

    return matchesSearch && matchesStatus;
  });
});

const activeCount = computed(() => {
  return allowances.value.filter((item) => item.is_active).length;
});

const inactiveCount = computed(() => {
  return allowances.value.filter((item) => !item.is_active).length;
});

async function loadAllowances() {
  loading.value = true;
  errorMessage.value = "";

  try {
    const response = await api.get("/allowances");

    allowances.value = Array.isArray(response.data?.data)
      ? response.data.data
      : [];
  } catch (error: any) {
    console.error("Gagal mengambil data tunjangan:", error);

    errorMessage.value =
      error?.response?.data?.message ??
      "Data tunjangan gagal dimuat.";

    allowances.value = [];
  } finally {
    loading.value = false;
  }
}

function openCreateModal() {
  editingAllowance.value = null;
  showForm.value = true;
}

function openEditModal(item: Allowance) {
  editingAllowance.value = item;
  showForm.value = true;
}

function closeForm() {
  if (!loading.value) {
    showForm.value = false;
    editingAllowance.value = null;
  }
}

async function handleSave(payload: {
  name: string;
  is_active: boolean;
}) {
  loading.value = true;
  errorMessage.value = "";

  try {
    if (editingAllowance.value) {
      await api.put(
        `/allowances/${editingAllowance.value.id}`,
        payload
      );
    } else {
      await api.post("/allowances", payload);
    }

    showForm.value = false;
    editingAllowance.value = null;

    await loadAllowances();
  } catch (error: any) {
    console.error("Gagal menyimpan tunjangan:", error);
    console.error("Response:", error?.response?.data);

    const responseData = error?.response?.data;

    if (responseData?.errors) {
      errorMessage.value = Object.values(responseData.errors)
        .flat()
        .join(" ");
    } else {
      errorMessage.value =
        responseData?.message ||
        "Tunjangan gagal disimpan.";
    }
  } finally {
    loading.value = false;
  }
}

function openDeleteModal(item: Allowance) {
  deletingAllowance.value = item;
  showDeleteModal.value = true;
}

function closeDeleteModal() {
  if (!deleting.value) {
    showDeleteModal.value = false;
    deletingAllowance.value = null;
  }
}

async function confirmDelete() {
  if (!deletingAllowance.value) {
    return;
  }

  deleting.value = true;
  errorMessage.value = "";

  try {
    await api.delete(
      `/allowances/${deletingAllowance.value.id}`
    );

    showDeleteModal.value = false;
    deletingAllowance.value = null;

    await loadAllowances();
  } catch (error: any) {
    console.error("Gagal menghapus tunjangan:", error);

    errorMessage.value =
      error?.response?.data?.message ??
      "Tunjangan gagal dihapus.";
  } finally {
    deleting.value = false;
  }
}

function clearFilters() {
  search.value = "";
  statusFilter.value = "";
}

function getStatusLabel(isActive: boolean): string {
  return isActive ? "Aktif" : "Nonaktif";
}

function getStatusClass(isActive: boolean): string {
  return isActive
    ? "border border-emerald-200 bg-emerald-50 text-emerald-700"
    : "border border-slate-200 bg-slate-100 text-slate-600";
}

defineExpose({
  openCreateModal,
  refresh: loadAllowances,
});

onMounted(() => {
  loadAllowances();
});
</script>

<template>
  <div class="space-y-4">
    <!-- FILTER -->
    <div
      class="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"
    >
      <div class="flex flex-col gap-3 xl:flex-row xl:items-end">
        <!-- SEARCH -->
        <div class="flex-1">
          <label
            class="mb-1.5 block text-xs font-medium text-slate-600"
          >
            Cari Tunjangan
          </label>

          <div class="relative">
            <Search
              :size="16"
              class="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            />

            <input
              v-model="search"
              type="text"
              placeholder="Cari kode atau nama tunjangan..."
              class="h-10 w-full rounded-lg border border-slate-200 bg-white pl-9 pr-3 text-sm text-slate-700 outline-none transition focus:border-slate-400 focus:ring-2 focus:ring-slate-100"
            />
          </div>
        </div>

        <!-- STATUS -->
        <div class="w-full xl:w-48">
          <label
            class="mb-1.5 block text-xs font-medium text-slate-600"
          >
            Status
          </label>

          <BaseSelect
            v-model="statusFilter"
            :options="statusOptions"
            placeholder="Semua Status"
          />
        </div>

        <!-- ACTION -->
        <div class="flex gap-2">
          <button
            type="button"
            @click="loadAllowances"
            class="inline-flex h-10 items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 text-sm font-medium text-slate-600 transition hover:bg-slate-50"
          >
            <RefreshCw :size="15" />
            Refresh
          </button>

          <button
            type="button"
            @click="clearFilters"
            class="inline-flex h-10 items-center rounded-lg border border-slate-200 bg-white px-4 text-sm font-medium text-slate-600 transition hover:bg-slate-50"
          >
            Reset
          </button>
        </div>
      </div>
    </div>

    <!-- ERROR -->
    <div
      v-if="errorMessage"
      class="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
    >
      {{ errorMessage }}
    </div>

    <!-- SUMMARY -->
    <div class="grid grid-cols-1 gap-3 sm:grid-cols-3">
      <div
        class="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"
      >
        <p class="text-xs font-medium text-slate-500">
          Total Tunjangan
        </p>

        <p class="mt-1 text-2xl font-bold text-slate-800">
          {{ allowances.length }}
        </p>
      </div>

      <div
        class="rounded-xl border border-emerald-100 bg-white p-4 shadow-sm"
      >
        <p class="text-xs font-medium text-slate-500">
          Tunjangan Aktif
        </p>

        <p class="mt-1 text-2xl font-bold text-emerald-600">
          {{ activeCount }}
        </p>
      </div>

      <div
        class="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"
      >
        <p class="text-xs font-medium text-slate-500">
          Tunjangan Nonaktif
        </p>

        <p class="mt-1 text-2xl font-bold text-slate-600">
          {{ inactiveCount }}
        </p>
      </div>
    </div>

    <!-- TABLE -->
    <div
      class="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm"
    >
      <!-- HEADER -->
      <div
        class="flex flex-col gap-3 border-b border-slate-200 px-5 py-4 sm:flex-row sm:items-center sm:justify-between"
      >
        <div>
          <div class="flex items-center gap-2">
            <WalletCards
              :size="18"
              class="text-slate-600"
            />

            <h2 class="text-base font-semibold text-slate-800">
              Master Tunjangan
            </h2>
          </div>

          <p class="mt-1 text-xs text-slate-500">
            Kelola jenis tunjangan yang dapat digunakan dalam skema gaji.
          </p>
        </div>

        <button
          type="button"
          @click="openCreateModal"
          class="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-slate-800 px-4 text-sm font-semibold text-white transition hover:bg-slate-700"
        >
          <Plus :size="17" />
          Tambah Tunjangan
        </button>
      </div>

      <!-- LOADING -->
      <div
        v-if="loading && allowances.length === 0"
        class="flex min-h-[240px] items-center justify-center"
      >
        <div class="flex items-center gap-2 text-sm text-slate-500">
          <span
            class="h-5 w-5 animate-spin rounded-full border-2 border-slate-300 border-t-slate-700"
          />

          Memuat data...
        </div>
      </div>

      <!-- EMPTY -->
      <div
        v-else-if="filteredAllowances.length === 0"
        class="flex min-h-[240px] flex-col items-center justify-center px-6 text-center"
      >
        <div
          class="flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-400"
        >
          <WalletCards :size="22" />
        </div>

        <h3 class="mt-3 text-sm font-semibold text-slate-700">
          Belum ada tunjangan
        </h3>

        <p class="mt-1 max-w-md text-xs leading-5 text-slate-500">
          Belum ada data tunjangan yang sesuai dengan filter.
        </p>

        <button
          v-if="!search && !statusFilter"
          type="button"
          @click="openCreateModal"
          class="mt-4 inline-flex items-center gap-2 rounded-lg bg-slate-800 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-700"
        >
          <Plus :size="15" />
          Tambah Tunjangan
        </button>
      </div>

      <!-- DATA -->
      <div v-else class="overflow-x-auto">
        <table class="w-full min-w-[700px] text-sm">
          <thead>
            <tr class="border-b border-slate-200 bg-slate-50">
              <th
                class="px-5 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-500"
              >
                No
              </th>

              <th
                class="px-5 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-500"
              >
                Kode
              </th>

              <th
                class="px-5 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-500"
              >
                Nama Tunjangan
              </th>

              <th
                class="px-5 py-3 text-center text-xs font-semibold uppercase tracking-wide text-slate-500"
              >
                Status
              </th>

              <th
                class="px-5 py-3 text-center text-xs font-semibold uppercase tracking-wide text-slate-500"
              >
                Aksi
              </th>
            </tr>
          </thead>

          <tbody class="divide-y divide-slate-100">
            <tr
              v-for="(item, index) in filteredAllowances"
              :key="item.id"
              class="transition hover:bg-slate-50/70"
            >
              <!-- NO -->
              <td class="px-5 py-4 text-xs text-slate-500">
                {{ index + 1 }}
              </td>

              <!-- CODE -->
              <td class="px-5 py-4">
                <span
                  class="inline-flex rounded-md bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700"
                >
                  {{ item.code }}
                </span>
              </td>

              <!-- NAME -->
              <td class="px-5 py-4">
                <p class="font-semibold text-slate-800">
                  {{ item.name }}
                </p>

                <p class="mt-0.5 text-xs text-slate-400">
                  ID #{{ item.id }}
                </p>
              </td>

              <!-- STATUS -->
              <td class="px-5 py-4 text-center">
                <span
                  class="inline-flex rounded-full px-2.5 py-1 text-xs font-semibold"
                  :class="getStatusClass(item.is_active)"
                >
                  {{ getStatusLabel(item.is_active) }}
                </span>
              </td>

              <!-- ACTION -->
              <td class="px-5 py-4">
                <div class="flex items-center justify-center gap-2">
                  <BaseActionButton
                    variant="primary"
                    title="Edit tunjangan"
                    @click="openEditModal(item)"
                  >
                    <Pencil :size="15" />
                  </BaseActionButton>

                  <BaseActionButton
                    variant="danger"
                    title="Hapus tunjangan"
                    @click="openDeleteModal(item)"
                  >
                    <Trash2 :size="15" />
                  </BaseActionButton>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- FORM -->
    <AllowanceForm
      :show="showForm"
      :allowance="editingAllowance"
      :loading="loading"
      @close="closeForm"
      @save="handleSave"
    />

    <!-- DELETE MODAL -->
    <BaseDeleteModal
      :show="showDeleteModal"
      title="Hapus Tunjangan"
      description="Apakah Anda yakin ingin menghapus tunjangan berikut?"
      :item-name="deletingAllowance?.name ?? 'Tunjangan'"
      :item-code="
        deletingAllowance
          ? `Kode: ${deletingAllowance.code}`
          : ''
      "
      :loading="deleting"
      confirm-text="Hapus"
      @close="closeDeleteModal"
      @confirm="confirmDelete"
    />
  </div>
</template>