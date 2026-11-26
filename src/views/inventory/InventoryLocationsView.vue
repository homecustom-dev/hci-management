
<script setup lang="ts">
import { computed, onMounted, onBeforeUnmount, ref, watch } from "vue";
import {
  Search,
  Plus,
  RefreshCw,
  Pencil,
  Power,
  Warehouse,
  MapPin,
  Store,
  X,
  ChevronLeft,
  ChevronRight,
} from "lucide-vue-next";

import api from "@/services/api";
import BaseSelect from "@/components/common/BaseSelect.vue";

type LocationType = "central" | "area" | "branch";

type Area = {
  id: number;
  name: string;
};

type Branch = {
  id: number;
  name: string;
  area_id: number;
};

type InventoryLocation = {
  id: number;
  location_type: LocationType;
  area_id: number | null;
  branch_id: number | null;
  code: string;
  name: string;
  is_active: boolean;
  area?: Area;
  branch?: Branch;
};

type Pagination = {
  current_page: number;
  last_page: number;
  total: number;
};

const locations = ref<InventoryLocation[]>([]);
const areas = ref<Area[]>([]);
const branches = ref<Branch[]>([]);

const search = ref("");
const filterType = ref<string | number | null>("");
const filterStatus = ref<string | number | null>("");

const loading = ref(false);
const error = ref("");
const success = ref("");

const modalOpen = ref(false);
const editMode = ref(false);
const saving = ref(false);
const selectedLocation = ref<InventoryLocation | null>(null);

const pagination = ref<Pagination>({
  current_page: 1,
  last_page: 1,
  total: 0,
});

const form = ref({
  location_type: "central" as LocationType,
  code: "",
  name: "",
  area_id: "",
  branch_id: "",
  is_active: "true",
});

const validationErrors = ref<Record<string, string[]>>({});

const locationTypeOptions = [
  { value: "", label: "Semua Jenis Lokasi" },
  { value: "central", label: "Gudang Pusat" },
  { value: "area", label: "Gudang Area" },
  { value: "branch", label: "Gudang Cabang" },
];

const statusOptions = [
  { value: "", label: "Semua Status" },
  { value: "active", label: "Aktif" },
  { value: "inactive", label: "Nonaktif" },
];

const formLocationTypeOptions = [
  { value: "central", label: "Gudang Pusat" },
  { value: "area", label: "Gudang Area" },
  { value: "branch", label: "Gudang Cabang" },
];

const formStatusOptions = [
  { value: "true", label: "Aktif" },
  { value: "false", label: "Nonaktif" },
];

const activeCount = computed(() =>
  locations.value.filter((item) => item.is_active).length
);

const inactiveCount = computed(() =>
  locations.value.filter((item) => !item.is_active).length
);

const filteredBranches = computed(() => {
  if (!form.value.area_id) return [];

  return branches.value.filter(
    (branch) => String(branch.area_id) === form.value.area_id
  );
});

let searchTimeout: ReturnType<typeof setTimeout> | undefined;

function resetForm() {
  form.value = {
    location_type: "central",
    code: "",
    name: "",
    area_id: "",
    branch_id: "",
    is_active: "true",
  };

  validationErrors.value = {};
}

function openCreateModal() {
  editMode.value = false;
  selectedLocation.value = null;
  resetForm();
  modalOpen.value = true;
}

function openEditModal(location: InventoryLocation) {
  editMode.value = true;
  selectedLocation.value = location;

  form.value = {
    location_type: location.location_type,
    code: location.code,
    name: location.name,
    area_id: location.area_id ? String(location.area_id) : "",
    branch_id: location.branch_id ? String(location.branch_id) : "",
    is_active: String(location.is_active),
  };

  validationErrors.value = {};
  modalOpen.value = true;
}

function closeModal() {
  if (saving.value) return;

  modalOpen.value = false;
  selectedLocation.value = null;
  resetForm();
}

function fieldError(field: string) {
  return validationErrors.value[field]?.[0] ?? "";
}

function statusLabel(value: boolean) {
  return value ? "Aktif" : "Nonaktif";
}

function locationTypeLabel(type: LocationType) {
  const labels: Record<LocationType, string> = {
    central: "Gudang Pusat",
    area: "Gudang Area",
    branch: "Gudang Cabang",
  };

  return labels[type];
}

function locationDescription(location: InventoryLocation) {
  if (location.location_type === "area") {
    return location.area?.name ?? "-";
  }

  if (location.location_type === "branch") {
    return location.branch?.name ?? "-";
  }

  return "Lokasi pusat";
}

function getLocationIcon(type: LocationType) {
  if (type === "central") return Warehouse;
  if (type === "area") return MapPin;
  return Store;
}

async function loadMasterData() {
  try {
    const [areaResponse, branchResponse] = await Promise.all([
      api.get("/organization/areas"),
      api.get("/organization/branches"),
    ]);

    const areaResult = areaResponse.data.data;
    const branchResult = branchResponse.data.data;

    areas.value = Array.isArray(areaResult)
      ? areaResult
      : areaResult?.data ?? [];

    branches.value = Array.isArray(branchResult)
      ? branchResult
      : branchResult?.data ?? [];
  } catch (err: any) {
    console.error("Gagal mengambil master area dan cabang:", err);
  }
}

async function loadLocations(page = 1) {
  loading.value = true;
  error.value = "";

  try {
    const response = await api.get("/inventory/locations/manage", {
      params: {
        search: search.value || undefined,
        location_type: filterType.value || undefined,
        status: filterStatus.value || undefined,
        page,
        per_page: 10,
      },
    });

    const result = response.data.data;

    locations.value = result.data ?? [];

    pagination.value = {
      current_page: result.current_page ?? 1,
      last_page: result.last_page ?? 1,
      total: result.total ?? 0,
    };
  } catch (err: any) {
    locations.value = [];

    error.value =
      err.response?.data?.message ??
      "Gagal mengambil data lokasi gudang.";
  } finally {
    loading.value = false;
  }
}

async function saveLocation() {
  saving.value = true;
  error.value = "";
  success.value = "";
  validationErrors.value = {};

  try {
    const payload = {
      location_type: form.value.location_type,
      code: form.value.code,
      name: form.value.name,
      area_id:
        form.value.location_type === "area" ||
        form.value.location_type === "branch"
          ? Number(form.value.area_id)
          : null,
      branch_id:
        form.value.location_type === "branch"
          ? Number(form.value.branch_id)
          : null,
      is_active: form.value.is_active === "true",
    };

    if (editMode.value && selectedLocation.value) {
      await api.put(
        `/inventory/locations/manage/${selectedLocation.value.id}`,
        payload
      );

      success.value = "Lokasi gudang berhasil diperbarui.";
    } else {
      await api.post("/inventory/locations/manage", payload);

      success.value = "Lokasi gudang berhasil ditambahkan.";
    }

    modalOpen.value = false;
    resetForm();

    await loadLocations(
      editMode.value ? pagination.value.current_page : 1
    );
  } catch (err: any) {
    if (err.response?.status === 422) {
      validationErrors.value = err.response.data.errors ?? {};

      error.value =
        err.response.data.message ??
        "Periksa kembali data yang dimasukkan.";
    } else {
      error.value =
        err.response?.data?.message ??
        "Gagal menyimpan data lokasi gudang.";
    }
  } finally {
    saving.value = false;
  }
}

async function toggleStatus(location: InventoryLocation) {
  const nextStatus = !location.is_active;

  const confirmed = window.confirm(
    `Yakin ingin ${nextStatus ? "mengaktifkan" : "menonaktifkan"} lokasi "${location.name}"?`
  );

  if (!confirmed) return;

  error.value = "";
  success.value = "";

  try {
    await api.put(
      `/inventory/locations/manage/${location.id}`,
      {
        is_active: nextStatus,
      }
    );

    success.value = "Status lokasi berhasil diperbarui.";
    await loadLocations(pagination.value.current_page);
  } catch (err: any) {
    error.value =
      err.response?.data?.message ??
      "Gagal mengubah status lokasi.";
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

  loadLocations(page);
}

watch(
  () => form.value.location_type,
  (newType, oldType) => {
    if (newType !== oldType) {
      form.value.area_id = "";
      form.value.branch_id = "";
    }
  }
);

watch(
  () => form.value.area_id,
  (newArea, oldArea) => {
    if (newArea !== oldArea) {
      form.value.branch_id = "";
    }
  }
);

watch([search, filterType, filterStatus], () => {
  if (searchTimeout) clearTimeout(searchTimeout);

  searchTimeout = setTimeout(() => {
    loadLocations(1);
  }, 400);
});

onMounted(async () => {
  await loadMasterData();
  await loadLocations();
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
          <Warehouse :size="24" class="text-slate-600" />

          <h1 class="text-2xl font-bold text-slate-800">
            Master Lokasi Gudang
          </h1>
        </div>

        <p class="mt-1 text-sm text-slate-500">
          Kelola lokasi gudang pusat, area, dan cabang Home Custom Indonesia.
        </p>
      </div>

      <button
        type="button"
        @click="openCreateModal"
        class="flex h-10 items-center justify-center gap-2 rounded-lg bg-slate-800 px-4 text-sm font-semibold text-white transition hover:bg-slate-700"
      >
        <Plus :size="17" />
        Tambah Lokasi
      </button>
    </div>

    <!-- SUMMARY -->
    <div class="grid grid-cols-1 gap-4 sm:grid-cols-3">
      <div class="rounded-xl border border-slate-200 bg-white p-5">
        <p class="text-sm text-slate-500">Total Lokasi</p>
        <p class="mt-2 text-2xl font-bold text-slate-800">
          {{ pagination.total }}
        </p>
      </div>

      <div class="rounded-xl border border-slate-200 bg-white p-5">
        <p class="text-sm text-slate-500">Lokasi Aktif di Halaman Ini</p>
        <p class="mt-2 text-2xl font-bold text-slate-800">
          {{ activeCount }}
        </p>
      </div>

      <div class="rounded-xl border border-slate-200 bg-white p-5">
        <p class="text-sm text-slate-500">Lokasi Nonaktif di Halaman Ini</p>
        <p class="mt-2 text-2xl font-bold text-slate-800">
          {{ inactiveCount }}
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
            placeholder="Cari kode atau nama lokasi..."
            class="h-10 w-full rounded-lg border border-slate-200 pl-10 pr-3 text-sm outline-none focus:border-slate-400"
          />
        </div>

        <BaseSelect
          v-model="filterType"
          :options="locationTypeOptions"
          placeholder="Semua Jenis Lokasi"
        />

        <BaseSelect
          v-model="filterStatus"
          :options="statusOptions"
          placeholder="Semua Status"
        />

        <button
          type="button"
          @click="loadLocations(1)"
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
        <table class="w-full min-w-[950px] text-left text-sm">
          <thead class="bg-slate-50 text-xs uppercase text-slate-500">
            <tr>
              <th class="px-5 py-4">No.</th>
              <th class="px-5 py-4">Kode</th>
              <th class="px-5 py-4">Nama Lokasi</th>
              <th class="px-5 py-4">Jenis Lokasi</th>
              <th class="px-5 py-4">Area / Cabang</th>
              <th class="px-5 py-4">Status</th>
              <th class="px-5 py-4 text-center">Aksi</th>
            </tr>
          </thead>

          <tbody class="divide-y divide-slate-100">
            <tr v-if="loading">
              <td colspan="7" class="px-5 py-12 text-center text-slate-500">
                <RefreshCw
                  :size="22"
                  class="mx-auto mb-2 animate-spin"
                />
                Memuat data lokasi gudang...
              </td>
            </tr>

            <tr v-else-if="locations.length === 0">
              <td colspan="7" class="px-5 py-12 text-center text-slate-400">
                Belum ada data lokasi gudang.
              </td>
            </tr>

            <tr
              v-for="(location, index) in locations"
              v-else
              :key="location.id"
              class="hover:bg-slate-50"
            >
              <td class="px-5 py-4 text-slate-500">
                {{ (pagination.current_page - 1) * 10 + index + 1 }}
              </td>

              <td class="px-5 py-4 font-medium text-slate-600">
                {{ location.code }}
              </td>

              <td class="px-5 py-4 font-semibold text-slate-800">
                {{ location.name }}
              </td>

              <td class="px-5 py-4 text-slate-600">
                <span class="inline-flex items-center gap-2">
                  <component
                    :is="getLocationIcon(location.location_type)"
                    :size="15"
                  />
                  {{ locationTypeLabel(location.location_type) }}
                </span>
              </td>

              <td class="px-5 py-4 text-slate-600">
                {{ locationDescription(location) }}
              </td>

              <td class="px-5 py-4">
                <span class="status-badge">
                  {{ statusLabel(location.is_active) }}
                </span>
              </td>

              <td class="px-5 py-4">
                <div class="flex items-center justify-center gap-2">
                  <button
                    type="button"
                    @click="openEditModal(location)"
                    class="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-100"
                    title="Edit"
                  >
                    <Pencil :size="15" />
                  </button>

                  <button
                    type="button"
                    @click="toggleStatus(location)"
                    class="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-100"
                    :title="location.is_active ? 'Nonaktifkan' : 'Aktifkan'"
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
          Total {{ pagination.total }} lokasi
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
              {{ editMode ? "Edit Lokasi Gudang" : "Tambah Lokasi Gudang" }}
            </h2>

            <p class="mt-1 text-xs text-slate-500">
              Lengkapi informasi lokasi gudang.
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

        <form @submit.prevent="saveLocation">
          <div class="space-y-4 p-5">
            <div class="form-group">
              <label class="form-label">Jenis Lokasi *</label>

              <BaseSelect
                v-model="form.location_type"
                :options="formLocationTypeOptions"
                placeholder="Pilih jenis lokasi"
                :disabled="editMode"
              />

              <p v-if="fieldError('location_type')" class="form-error">
                {{ fieldError("location_type") }}
              </p>
            </div>

            <div class="form-group">
              <label class="form-label">Kode Lokasi *</label>

              <input
                v-model="form.code"
                type="text"
                maxlength="30"
                placeholder="Contoh: GDG-PST"
                class="form-control"
                required
              />

              <p v-if="fieldError('code')" class="form-error">
                {{ fieldError("code") }}
              </p>
            </div>

            <div class="form-group">
              <label class="form-label">Nama Lokasi *</label>

              <input
                v-model="form.name"
                type="text"
                maxlength="100"
                placeholder="Masukkan nama lokasi gudang"
                class="form-control"
                required
              />

              <p v-if="fieldError('name')" class="form-error">
                {{ fieldError("name") }}
              </p>
            </div>

            <div
              v-if="form.location_type === 'area' || form.location_type === 'branch'"
              class="form-group"
            >
              <label class="form-label">Area *</label>

              <BaseSelect
                v-model="form.area_id"
                :options="
                  areas.map((area) => ({
                    value: String(area.id),
                    label: area.name,
                  }))
                "
                placeholder="Pilih area"
                searchable
              />

              <p v-if="fieldError('area_id')" class="form-error">
                {{ fieldError("area_id") }}
              </p>
            </div>

            <div
              v-if="form.location_type === 'branch'"
              class="form-group"
            >
              <label class="form-label">Cabang *</label>

              <BaseSelect
                v-model="form.branch_id"
                :options="
                  filteredBranches.map((branch) => ({
                    value: String(branch.id),
                    label: branch.name,
                  }))
                "
                placeholder="Pilih cabang"
                searchable
                :disabled="!form.area_id"
              />

              <p v-if="fieldError('branch_id')" class="form-error">
                {{ fieldError("branch_id") }}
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
              {{ saving ? "Menyimpan..." : "Simpan Lokasi" }}
            </button>
          </div>
        </form>
      </div>
    </div>
  </div>
</template>
