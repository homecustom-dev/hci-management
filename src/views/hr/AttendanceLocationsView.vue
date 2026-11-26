<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from "vue";
import {
  Search,
  Plus,
  RefreshCw,
  Pencil,
  MapPin,
  X,
  ChevronLeft,
  ChevronRight,
  LocateFixed,
  Power,
} from "lucide-vue-next";
import api from "@/services/api";
import BaseSelect from "@/components/common/BaseSelect.vue";

type Area = {
  id: number;
  code?: string | null;
  name: string;
};

type Branch = {
  id: number;
  area_id?: number | null;
  code?: string | null;
  name: string;
  area?: Area | null;
};

type LocationType = "area" | "branch";

type LocationRecord = {
  id: number;
  location_type: LocationType;
  area_id?: number | null;
  branch_id?: number | null;
  label: string;
  latitude: number | string;
  longitude: number | string;
  radius_meters: number;
  is_active: boolean | number;
  area_name?: string | null;
  area_code?: string | null;
  branch_name?: string | null;
  branch_code?: string | null;
  branch?: Branch | null;
  created_at?: string;
};

type Paginator<T> = {
  data: T[];
  current_page?: number;
  last_page?: number;
  total?: number;
};

const areas = ref<Area[]>([]);
const branches = ref<Branch[]>([]);
const locations = ref<LocationRecord[]>([]);
const loading = ref(false);
const saving = ref(false);
const locating = ref(false);
const updatingStatusKey = ref("");
const error = ref("");
const success = ref("");
const search = ref("");
const typeFilter = ref<string | number | null>("");
const statusFilter = ref<string | number | null>("");
const modalOpen = ref(false);
const editMode = ref(false);
const selected = ref<LocationRecord | null>(null);
const page = ref(1);
const perPage = 10;

const form = ref({
  location_type: "branch" as LocationType,
  area_id: "",
  branch_id: "",
  label: "",
  latitude: "",
  longitude: "",
  radius_meters: "100",
});

const typeOptions = [
  { value: "", label: "Semua Jenis" },
  { value: "area", label: "Kantor Area" },
  { value: "branch", label: "Kantor Cabang" },
];

const statusOptions = [
  { value: "", label: "Semua Status" },
  { value: "active", label: "Aktif" },
  { value: "inactive", label: "Nonaktif" },
];

const areaOptions = computed(() =>
  areas.value.map((area) => ({
    value: String(area.id),
    label: `${area.code ? `${area.code} - ` : ""}${area.name}`,
  })),
);

const branchOptions = computed(() =>
  branches.value
    .filter((branch) =>
      form.value.area_id
        ? Number(branch.area_id ?? branch.area?.id) === Number(form.value.area_id)
        : true,
    )
    .map((branch) => ({
      value: String(branch.id),
      label: `${branch.code ? `${branch.code} - ` : ""}${branch.name}`,
    })),
);

const filteredLocations = computed(() => {
  const keyword = search.value.trim().toLowerCase();

  return locations.value.filter((item) => {
    const typeMatch =
      !typeFilter.value || item.location_type === typeFilter.value;
    const statusMatch =
      !statusFilter.value ||
      (statusFilter.value === "active"
        ? isActive(item.is_active)
        : !isActive(item.is_active));

    const locationName = getLocationName(item).toLowerCase();
    const searchMatch =
      !keyword ||
      item.label.toLowerCase().includes(keyword) ||
      locationName.includes(keyword) ||
      item.location_type.toLowerCase().includes(keyword);

    return typeMatch && statusMatch && searchMatch;
  });
});

const totalCount = computed(() => locations.value.length);
const activeCount = computed(
  () => locations.value.filter((item) => isActive(item.is_active)).length,
);
const areaCount = computed(
  () => locations.value.filter((item) => item.location_type === "area").length,
);
const branchCount = computed(
  () =>
    locations.value.filter((item) => item.location_type === "branch").length,
);

function isActive(value: boolean | number) {
  return value === true || value === 1;
}

function unwrapRows(data: any): any[] {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.data)) return data.data;
  if (Array.isArray(data?.data?.data)) return data.data.data;
  return [];
}

function unwrapPaginator(data: any): Paginator<LocationRecord> {
  const result = data?.data;
  if (Array.isArray(result)) {
    return { data: result, current_page: 1, last_page: 1, total: result.length };
  }
  if (Array.isArray(result?.data)) return result;
  return { data: [], current_page: 1, last_page: 1, total: 0 };
}

function getLocationName(item: LocationRecord) {
  if (item.location_type === "area") {
    return item.area_name ?? areas.value.find((a) => a.id === item.area_id)?.name ?? "-";
  }

  return (
    item.branch_name ??
    item.branch?.name ??
    branches.value.find((b) => b.id === item.branch_id)?.name ??
    "-"
  );
}

function getTypeLabel(type: LocationType) {
  return type === "area" ? "Kantor Area" : "Kantor Cabang";
}

function getRecordKey(item: LocationRecord) {
  return `${item.location_type}-${item.id}`;
}

function resetForm() {
  form.value = {
    location_type: "branch",
    area_id: "",
    branch_id: "",
    label: "",
    latitude: "",
    longitude: "",
    radius_meters: "100",
  };
}

function openCreate() {
  editMode.value = false;
  selected.value = null;
  error.value = "";
  success.value = "";
  resetForm();
  modalOpen.value = true;
}

function openEdit(item: LocationRecord) {
  editMode.value = true;
  selected.value = item;
  error.value = "";
  success.value = "";

  form.value = {
    location_type: item.location_type,
    area_id: item.area_id ? String(item.area_id) : "",
    branch_id: item.branch_id ? String(item.branch_id) : "",
    label: item.label ?? "",
    latitude: String(item.latitude),
    longitude: String(item.longitude),
    radius_meters: String(item.radius_meters ?? 100),
  };

  modalOpen.value = true;
}

function closeModal() {
  if (saving.value) return;
  modalOpen.value = false;
  selected.value = null;
  resetForm();
}

function onLocationTypeChange() {
  form.value.area_id = "";
  form.value.branch_id = "";
}

watch(
  () => form.value.area_id,
  (next, previous) => {
    if (next !== previous) form.value.branch_id = "";
  },
);

async function loadMasterData() {
  const [areaResponse, branchResponse] = await Promise.all([
    api.get("/organization/areas", { params: { per_page: 500 } }),
    api.get("/organization/branches", { params: { per_page: 500 } }),
  ]);

  areas.value = unwrapRows(areaResponse.data);
  branches.value = unwrapRows(branchResponse.data);
}

async function loadLocations() {
  loading.value = true;
  error.value = "";

  try {
    // Kedua endpoint dipanggil karena controller Area dan Cabang terpisah.
    const [areaResponse, branchResponse] = await Promise.all([
      api.get("/attendance/area-locations", {
        params: { per_page: 500 },
      }),
      api.get("/attendance/locations", {
        params: { per_page: 500 },
      }),
    ]);

    const areaRows = unwrapPaginator(areaResponse.data).data.map((item: any) => ({
      ...item,
      location_type: "area" as const,
    }));

    const branchRows = unwrapPaginator(branchResponse.data).data.map((item: any) => ({
      ...item,
      location_type: "branch" as const,
    }));

    locations.value = [...areaRows, ...branchRows].sort((a, b) =>
      String(a.label).localeCompare(String(b.label), "id"),
    );
  } catch (e: any) {
    locations.value = [];
    error.value =
      e.response?.data?.message ??
      "Gagal memuat lokasi absensi Area dan Cabang. Pastikan kedua route dan controller sudah tersedia.";
  } finally {
    loading.value = false;
  }
}

function validateForm() {
  if (form.value.location_type === "area" && !form.value.area_id) {
    error.value = "Pilih Area terlebih dahulu.";
    return false;
  }

  if (form.value.location_type === "branch" && !form.value.branch_id) {
    error.value = "Pilih Cabang terlebih dahulu.";
    return false;
  }

  if (!form.value.label.trim()) {
    error.value = "Nama titik lokasi wajib diisi.";
    return false;
  }

  if (
    form.value.latitude === "" ||
    form.value.longitude === "" ||
    !Number.isFinite(Number(form.value.latitude)) ||
    !Number.isFinite(Number(form.value.longitude))
  ) {
    error.value = "Latitude dan longitude wajib diisi dengan angka yang valid.";
    return false;
  }

  if (
    !Number.isInteger(Number(form.value.radius_meters)) ||
    Number(form.value.radius_meters) < 10 ||
    Number(form.value.radius_meters) > 1000
  ) {
    error.value = "Radius harus berupa bilangan bulat antara 10 sampai 1000 meter.";
    return false;
  }

  return true;
}

async function saveLocation() {
  error.value = "";
  success.value = "";
  if (!validateForm()) return;

  saving.value = true;

  const type = form.value.location_type;
  const payload =
    type === "area"
      ? {
          area_id: Number(form.value.area_id),
          label: form.value.label.trim(),
          latitude: Number(form.value.latitude),
          longitude: Number(form.value.longitude),
          radius_meters: Number(form.value.radius_meters),
        }
      : {
          branch_id: Number(form.value.branch_id),
          label: form.value.label.trim(),
          latitude: Number(form.value.latitude),
          longitude: Number(form.value.longitude),
          radius_meters: Number(form.value.radius_meters),
        };

  const baseEndpoint =
    type === "area"
      ? "/attendance/area-locations"
      : "/attendance/locations";

  try {
    if (editMode.value && selected.value) {
      // Jenis lokasi tidak dapat diubah saat edit; endpoint mengikuti jenis record.
      await api.put(`${baseEndpoint}/${selected.value.id}`, payload);
      success.value = "Lokasi absensi berhasil diperbarui.";
    } else {
      await api.post(baseEndpoint, payload);
      success.value = "Lokasi absensi berhasil ditambahkan.";
    }

    modalOpen.value = false;
    selected.value = null;
    resetForm();
    await loadLocations();
  } catch (e: any) {
    const errors = e.response?.data?.errors;
    if (errors) {
      error.value = Object.values(errors).flat().join(" ");
    } else {
      error.value =
        e.response?.data?.message ?? "Gagal menyimpan lokasi absensi.";
    }
  } finally {
    saving.value = false;
  }
}

async function toggleStatus(item: LocationRecord) {
  const key = getRecordKey(item);
  updatingStatusKey.value = key;
  error.value = "";
  success.value = "";

  const endpoint =
    item.location_type === "area"
      ? `/attendance/area-locations/${item.id}/toggle-status`
      : `/attendance/locations/${item.id}/toggle-status`;

  try {
    await api.patch(endpoint);
    success.value = `Status ${getTypeLabel(item.location_type).toLowerCase()} "${item.label}" berhasil diperbarui.`;
    await loadLocations();
  } catch (e: any) {
    error.value =
      e.response?.data?.message ?? "Gagal mengubah status lokasi absensi.";
  } finally {
    updatingStatusKey.value = "";
  }
}

function getCurrentCoordinates() {
  if (!navigator.geolocation) {
    error.value = "Browser tidak mendukung fitur GPS.";
    return;
  }

  locating.value = true;
  error.value = "";

  navigator.geolocation.getCurrentPosition(
    (position) => {
      form.value.latitude = position.coords.latitude.toFixed(7);
      form.value.longitude = position.coords.longitude.toFixed(7);
      locating.value = false;
    },
    (geoError) => {
      locating.value = false;
      error.value =
        geoError.code === geoError.PERMISSION_DENIED
          ? "Izin lokasi ditolak. Aktifkan izin lokasi pada browser."
          : "Gagal mengambil GPS. Pastikan GPS aktif dan halaman menggunakan HTTPS atau localhost.";
    },
    {
      enableHighAccuracy: true,
      timeout: 15000,
      maximumAge: 0,
    },
  );
}

onMounted(async () => {
  try {
    await loadMasterData();
    await loadLocations();
  } catch (e: any) {
    error.value =
      e.response?.data?.message ??
      "Gagal memuat master Area/Cabang. Periksa endpoint organization.";
  }
});

onBeforeUnmount(() => {
  // Tidak ada timer atau listener global yang perlu dibersihkan.
});
</script>

<template>
  <div class="space-y-6">
    <div class="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
      <div>
        <div class="flex items-center gap-2">
          <MapPin :size="24" class="text-slate-600" />
          <h1 class="text-2xl font-bold text-slate-800">Lokasi Absensi</h1>
        </div>
        <p class="mt-1 text-sm text-slate-500">
          Kelola titik GPS dan radius absensi untuk kantor Area dan Cabang.
        </p>
      </div>

      <button
        type="button"
        @click="openCreate"
        class="flex h-10 items-center justify-center gap-2 rounded-lg bg-slate-800 px-4 text-sm font-semibold text-white hover:bg-slate-700"
      >
        <Plus :size="17" />
        Tambah Lokasi
      </button>
    </div>

    <div class="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <div class="rounded-xl border border-slate-200 bg-white p-5">
        <p class="text-sm text-slate-500">Total Lokasi</p>
        <p class="mt-2 text-2xl font-bold text-slate-800">{{ totalCount }}</p>
      </div>
      <div class="rounded-xl border border-slate-200 bg-white p-5">
        <p class="text-sm text-slate-500">Lokasi Area</p>
        <p class="mt-2 text-2xl font-bold text-slate-800">{{ areaCount }}</p>
      </div>
      <div class="rounded-xl border border-slate-200 bg-white p-5">
        <p class="text-sm text-slate-500">Lokasi Cabang</p>
        <p class="mt-2 text-2xl font-bold text-slate-800">{{ branchCount }}</p>
      </div>
      <div class="rounded-xl border border-slate-200 bg-white p-5">
        <p class="text-sm text-slate-500">Lokasi Aktif</p>
        <p class="mt-2 text-2xl font-bold text-slate-800">{{ activeCount }}</p>
      </div>
    </div>

    <div
      v-if="error"
      class="rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700"
    >
      {{ error }}
      <button @click="error = ''" class="ml-2 underline">Tutup</button>
    </div>

    <div
      v-if="success"
      class="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-700"
    >
      {{ success }}
      <button @click="success = ''" class="ml-2 underline">Tutup</button>
    </div>

    <div class="rounded-xl border border-slate-200 bg-white p-4">
      <div class="grid grid-cols-1 gap-3 lg:grid-cols-[1fr_190px_190px_auto]">
        <div class="relative">
          <Search
            :size="17"
            class="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
          />
          <input
            v-model="search"
            placeholder="Cari nama lokasi, Area, atau Cabang..."
            class="h-10 w-full rounded-lg border border-slate-200 pl-10 pr-3 text-sm outline-none focus:border-slate-400"
          />
        </div>

        <BaseSelect
          v-model="typeFilter"
          :options="typeOptions"
          placeholder="Semua Jenis"
        />

        <BaseSelect
          v-model="statusFilter"
          :options="statusOptions"
          placeholder="Semua Status"
        />

        <button
          @click="loadLocations"
          :disabled="loading"
          class="flex h-10 items-center justify-center gap-2 rounded-lg border border-slate-200 px-4 text-sm text-slate-600 hover:bg-slate-50 disabled:opacity-50"
        >
          <RefreshCw :size="16" :class="loading ? 'animate-spin' : ''" />
          Refresh
        </button>
      </div>
    </div>

    <div class="overflow-hidden rounded-xl border border-slate-200 bg-white">
      <div class="overflow-x-auto">
        <table class="w-full min-w-[1000px] text-left text-sm">
          <thead class="bg-slate-50 text-xs uppercase text-slate-500">
            <tr>
              <th class="px-5 py-4">No.</th>
              <th class="px-5 py-4">Jenis</th>
              <th class="px-5 py-4">Nama Titik Lokasi</th>
              <th class="px-5 py-4">Area / Cabang</th>
              <th class="px-5 py-4">Koordinat</th>
              <th class="px-5 py-4">Radius</th>
              <th class="px-5 py-4">Status</th>
              <th class="px-5 py-4 text-center">Aksi</th>
            </tr>
          </thead>

          <tbody class="divide-y divide-slate-100">
            <tr v-if="loading">
              <td colspan="8" class="px-5 py-12 text-center text-slate-500">
                <RefreshCw :size="22" class="mx-auto mb-2 animate-spin" />
                Memuat lokasi...
              </td>
            </tr>

            <tr v-else-if="filteredLocations.length === 0">
              <td colspan="8" class="px-5 py-12 text-center text-slate-400">
                Tidak ada data lokasi absensi.
              </td>
            </tr>

            <tr
              v-for="(item, index) in filteredLocations"
              v-else
              :key="getRecordKey(item)"
              class="hover:bg-slate-50"
            >
              <td class="px-5 py-4 text-slate-500">{{ index + 1 }}</td>

              <td class="px-5 py-4">
                <span
                  class="rounded-full px-2.5 py-1 text-xs font-semibold"
                  :class="
                    item.location_type === 'area'
                      ? 'bg-violet-50 text-violet-700'
                      : 'bg-blue-50 text-blue-700'
                  "
                >
                  {{ getTypeLabel(item.location_type) }}
                </span>
              </td>

              <td class="px-5 py-4 font-semibold text-slate-800">
                {{ item.label }}
              </td>

              <td class="px-5 py-4 text-slate-700">
                {{ getLocationName(item) }}
              </td>

              <td class="px-5 py-4 font-mono text-xs text-slate-600">
                {{ item.latitude }}, {{ item.longitude }}
              </td>

              <td class="px-5 py-4 text-slate-600">
                {{ item.radius_meters }} m
              </td>

              <td class="px-5 py-4">
                <span
                  class="rounded-full px-2.5 py-1 text-xs font-semibold"
                  :class="
                    isActive(item.is_active)
                      ? 'bg-emerald-50 text-emerald-700'
                      : 'bg-slate-100 text-slate-600'
                  "
                >
                  {{ isActive(item.is_active) ? "Aktif" : "Nonaktif" }}
                </span>
              </td>

              <td class="px-5 py-4">
                <div class="flex items-center justify-center gap-2">
                  <button
                    @click="openEdit(item)"
                    class="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-100"
                    title="Edit"
                  >
                    <Pencil :size="15" />
                  </button>

                  <button
                    @click="toggleStatus(item)"
                    :disabled="updatingStatusKey === getRecordKey(item)"
                    class="rounded-lg border border-slate-200 p-2 text-amber-600 hover:bg-amber-50 disabled:opacity-40"
                    :title="isActive(item.is_active) ? 'Nonaktifkan' : 'Aktifkan'"
                  >
                    <Power :size="15" />
                  </button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <div class="border-t border-slate-100 px-5 py-4 text-xs text-slate-500">
        Menampilkan {{ filteredLocations.length }} lokasi dari {{ totalCount }} data.
        Filter dan pencarian diterapkan pada data yang sudah dimuat.
      </div>
    </div>

    <!-- Modal tambah/edit lokasi -->
    <div
      v-if="modalOpen"
      class="fixed inset-0 z-[80] flex items-center justify-center overflow-y-auto bg-slate-900/40 p-4"
      @click.self="closeModal"
    >
      <div class="my-6 w-full max-w-2xl rounded-xl border border-slate-200 bg-white shadow-xl">
        <div class="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <div>
            <h2 class="text-lg font-bold text-slate-800">
              {{ editMode ? "Edit Lokasi Absensi" : "Tambah Lokasi Absensi" }}
            </h2>
            <p class="mt-1 text-xs text-slate-500">
              Tentukan kantor, koordinat GPS, dan radius absensi.
            </p>
          </div>

          <button
            @click="closeModal"
            class="rounded-lg p-2 text-slate-400 hover:bg-slate-100"
          >
            <X :size="19" />
          </button>
        </div>

        <form @submit.prevent="saveLocation">
          <div class="max-h-[70vh] space-y-4 overflow-y-auto p-5">
            <div>
              <label class="mb-1.5 block text-sm font-medium text-slate-700">
                Jenis Lokasi *
              </label>
              <BaseSelect
                v-model="form.location_type"
                :options="[
                  { value: 'area', label: 'Kantor Area' },
                  { value: 'branch', label: 'Kantor Cabang' }
                ]"
                :disabled="editMode"
                placeholder="Pilih jenis lokasi"
                @update:model-value="onLocationTypeChange"
              />
              <p v-if="editMode" class="mt-1 text-xs text-slate-500">
                Jenis lokasi tidak dapat diubah saat edit.
              </p>
            </div>

            <div v-if="form.location_type === 'area'">
              <label class="mb-1.5 block text-sm font-medium text-slate-700">
                Area *
              </label>
              <BaseSelect
                v-model="form.area_id"
                :options="areaOptions"
                placeholder="Pilih Area"
              />
            </div>

            <div v-else>
              <label class="mb-1.5 block text-sm font-medium text-slate-700">
                Cabang *
              </label>
              <BaseSelect
                v-model="form.branch_id"
                :options="branchOptions"
                placeholder="Pilih Cabang"
              />
              <p v-if="branches.length === 0" class="mt-1 text-xs text-amber-600">
                Data cabang belum tersedia.
              </p>
            </div>

            <div>
              <label class="mb-1.5 block text-sm font-medium text-slate-700">
                Nama Titik Lokasi *
              </label>
              <input
                v-model="form.label"
                maxlength="150"
                placeholder="Contoh: Kantor Area / Kantor Cabang"
                class="h-10 w-full rounded-lg border border-slate-200 px-3 text-sm outline-none focus:border-slate-400"
                required
              />
            </div>

            <div class="rounded-lg border border-slate-200 bg-slate-50 p-4">
              <div class="mb-3 flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
                <div>
                  <p class="text-sm font-semibold text-slate-800">Koordinat GPS</p>
                  <p class="mt-1 text-xs text-slate-500">
                    Ambil koordinat saat berada di kantor yang akan didaftarkan.
                  </p>
                </div>

                <button
                  type="button"
                  @click="getCurrentCoordinates"
                  :disabled="locating"
                  class="inline-flex h-9 items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-50"
                >
                  <LocateFixed :size="15" />
                  {{ locating ? "Mengambil..." : "Ambil Lokasi Saat Ini" }}
                </button>
              </div>

              <div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label class="mb-1.5 block text-sm font-medium text-slate-700">
                    Latitude *
                  </label>
                  <input
                    v-model="form.latitude"
                    type="number"
                    step="any"
                    min="-90"
                    max="90"
                    placeholder="-6.2000000"
                    class="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm outline-none focus:border-slate-400"
                    required
                  />
                </div>

                <div>
                  <label class="mb-1.5 block text-sm font-medium text-slate-700">
                    Longitude *
                  </label>
                  <input
                    v-model="form.longitude"
                    type="number"
                    step="any"
                    min="-180"
                    max="180"
                    placeholder="106.8000000"
                    class="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm outline-none focus:border-slate-400"
                    required
                  />
                </div>
              </div>

              <p class="mt-2 text-xs text-slate-500">
                Browser membutuhkan izin lokasi dan halaman HTTPS atau localhost.
              </p>
            </div>

            <div>
              <label class="mb-1.5 block text-sm font-medium text-slate-700">
                Radius Absensi (meter) *
              </label>
              <input
                v-model="form.radius_meters"
                type="number"
                min="10"
                max="1000"
                step="1"
                class="h-10 w-full rounded-lg border border-slate-200 px-3 text-sm outline-none focus:border-slate-400"
                required
              />
              <p class="mt-1 text-xs text-slate-500">
                Rekomendasi awal 100 meter. Bisa disesuaikan dengan kondisi kantor.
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
