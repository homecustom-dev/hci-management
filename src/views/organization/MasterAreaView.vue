<script setup lang="ts">
import { onMounted, onBeforeUnmount, ref, watch } from "vue";
import {
  Search,
  Plus,
  RefreshCw,
  Pencil,
  Trash2,
  MapPin,
  Building2,
  X,
  ChevronLeft,
  ChevronRight,
} from "lucide-vue-next";

import api from "@/services/api";
import BaseSelect from "@/components/common/BaseSelect.vue";

type Area = {
  id: number;
  code: string;
  name: string;
  address: string | null;
  phone: string | null;
  is_active: boolean;
  branches_count?: number;
};

type Pagination = {
  current_page: number;
  last_page: number;
  total: number;
};

const areas = ref<Area[]>([]);
const search = ref("");
const status = ref<string | number | null>("");
const loading = ref(false);
const saving = ref(false);
const deletingId = ref<number | null>(null);
const error = ref("");
const success = ref("");

const modalOpen = ref(false);
const editMode = ref(false);
const selectedArea = ref<Area | null>(null);

const pagination = ref<Pagination>({
  current_page: 1,
  last_page: 1,
  total: 0,
});

const statusOptions = [
  { value: "", label: "Semua Status" },
  { value: "active", label: "Aktif" },
  { value: "inactive", label: "Nonaktif" },
];

/**
 * PENTING:
 * is_active harus boolean, bukan "true"/"false".
 */
const form = ref({
  code: "",
  name: "",
  address: "",
  phone: "",
  is_active: true,
});

const validationErrors = ref<Record<string, string[]>>({});

function resetForm() {
  form.value = {
    code: "",
    name: "",
    address: "",
    phone: "",
    is_active: true,
  };

  validationErrors.value = {};
}

function openCreateModal() {
  editMode.value = false;
  selectedArea.value = null;
  error.value = "";
  success.value = "";

  resetForm();

  modalOpen.value = true;
}

function openEditModal(area: Area) {
  editMode.value = true;
  selectedArea.value = area;
  error.value = "";
  success.value = "";

  form.value = {
    code: area.code,
    name: area.name,
    address: area.address ?? "",
    phone: area.phone ?? "",
    is_active: Boolean(area.is_active),
  };

  validationErrors.value = {};
  modalOpen.value = true;
}

function closeModal() {
  if (saving.value) return;

  modalOpen.value = false;
  selectedArea.value = null;

  resetForm();
}

function fieldError(field: string) {
  return validationErrors.value[field]?.[0] ?? "";
}

function statusLabel(value: boolean) {
  return value ? "Aktif" : "Nonaktif";
}

async function loadAreas(page = 1) {
  loading.value = true;
  error.value = "";

  try {
    const response = await api.get("/organization/areas", {
      params: {
        search: search.value || undefined,
        status: status.value || undefined,
        page,
        per_page: 10,
      },
    });

    const result = response.data.data;

    areas.value = result.data ?? [];

    pagination.value = {
      current_page: result.current_page ?? 1,
      last_page: result.last_page ?? 1,
      total: result.total ?? 0,
    };
  } catch (err: any) {
    console.error("Gagal mengambil data area:", err);

    areas.value = [];

    error.value =
      err.response?.data?.message ??
      "Gagal mengambil data area.";
  } finally {
    loading.value = false;
  }
}

async function saveArea() {
  saving.value = true;
  error.value = "";
  success.value = "";
  validationErrors.value = {};

  try {
    /**
     * Pastikan is_active dikirim sebagai BOOLEAN.
     *
     * true  -> true
     * false -> false
     */
    const payload = {
      code: form.value.code,
      name: form.value.name,
      address: form.value.address || null,
      phone: form.value.phone || null,
      is_active: Boolean(form.value.is_active),
    };

    console.log("AREA PAYLOAD:", payload);

    if (editMode.value && selectedArea.value) {
      await api.put(
        `/organization/areas/${selectedArea.value.id}`,
        payload
      );

      success.value = "Area berhasil diperbarui.";
    } else {
      await api.post(
        "/organization/areas",
        payload
      );

      success.value = "Area berhasil ditambahkan.";
    }

    const currentPage = editMode.value
      ? pagination.value.current_page
      : 1;

    modalOpen.value = false;
    selectedArea.value = null;
    resetForm();

    await loadAreas(currentPage);
  } catch (err: any) {
    console.error("Gagal menyimpan area:", err);

    if (err.response?.status === 422) {
      validationErrors.value =
        err.response.data?.errors ?? {};

      error.value =
        err.response.data?.message ??
        "Periksa kembali data yang dimasukkan.";
    } else {
      error.value =
        err.response?.data?.message ??
        "Gagal menyimpan data area.";
    }
  } finally {
    saving.value = false;
  }
}

async function deleteArea(area: Area) {
  if ((area.branches_count ?? 0) > 0) {
    error.value =
      "Area masih memiliki cabang dan tidak dapat dihapus.";

    return;
  }

  const confirmed = window.confirm(
    `Yakin ingin menghapus area "${area.name}"?`
  );

  if (!confirmed) return;

  deletingId.value = area.id;
  error.value = "";
  success.value = "";

  try {
    await api.delete(
      `/organization/areas/${area.id}`
    );

    success.value = "Area berhasil dihapus.";

    await loadAreas(
      pagination.value.current_page
    );
  } catch (err: any) {
    console.error("Gagal menghapus area:", err);

    error.value =
      err.response?.data?.message ??
      "Gagal menghapus data area.";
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

  loadAreas(page);
}

let searchTimeout:
  ReturnType<typeof setTimeout> | undefined;

watch([search, status], () => {
  if (searchTimeout) {
    clearTimeout(searchTimeout);
  }

  searchTimeout = setTimeout(() => {
    loadAreas(1);
  }, 400);
});

onMounted(() => {
  loadAreas();
});

onBeforeUnmount(() => {
  if (searchTimeout) {
    clearTimeout(searchTimeout);
  }
});
</script>

<template>
  <div class="space-y-6">

    <!-- HEADER -->
    <div
      class="flex flex-col justify-between gap-4 sm:flex-row sm:items-center"
    >
      <div>
        <div class="flex items-center gap-2">
          <MapPin
            :size="24"
            class="text-slate-600"
          />

          <h1 class="text-2xl font-bold text-slate-800">
            Master Area
          </h1>
        </div>

        <p class="mt-1 text-sm text-slate-500">
          Kelola wilayah operasional Home Custom Indonesia.
        </p>
      </div>

      <button
        type="button"
        @click="openCreateModal"
        class="flex h-10 items-center justify-center gap-2 rounded-lg bg-slate-800 px-4 text-sm font-semibold text-white transition hover:bg-slate-700"
      >
        <Plus :size="17" />
        Tambah Area
      </button>
    </div>

    <!-- SUMMARY -->
    <div class="grid grid-cols-1 gap-4 sm:grid-cols-3">

      <div
        class="rounded-xl border border-slate-200 bg-white p-5"
      >
        <p class="text-sm text-slate-500">
          Total Area
        </p>

        <p class="mt-2 text-2xl font-bold text-slate-800">
          {{ pagination.total }}
        </p>
      </div>

      <div
        class="rounded-xl border border-slate-200 bg-white p-5"
      >
        <p class="text-sm text-slate-500">
          Area Aktif
        </p>

        <p class="mt-2 text-2xl font-bold text-slate-800">
          {{
            areas.filter(
              (area) => area.is_active
            ).length
          }}
        </p>
      </div>

      <div
        class="rounded-xl border border-slate-200 bg-white p-5"
      >
        <p class="text-sm text-slate-500">
          Jumlah Cabang
        </p>

        <p class="mt-2 text-2xl font-bold text-slate-800">
          {{
            areas.reduce(
              (total, area) =>
                total +
                (area.branches_count || 0),
              0
            )
          }}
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
    <div
      class="rounded-xl border border-slate-200 bg-white p-4"
    >
      <div
        class="grid grid-cols-1 gap-3 md:grid-cols-[1fr_220px_auto]"
      >

        <div class="relative">
          <Search
            :size="17"
            class="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
          />

          <input
            v-model="search"
            type="text"
            placeholder="Cari kode atau nama area..."
            class="h-10 w-full rounded-lg border border-slate-200 pl-10 pr-3 text-sm outline-none focus:border-slate-400"
          />
        </div>

        <BaseSelect
          v-model="status"
          :options="statusOptions"
          placeholder="Semua Status"
        />

        <button
          type="button"
          @click="loadAreas(1)"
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
    <div
      class="overflow-hidden rounded-xl border border-slate-200 bg-white"
    >
      <div class="overflow-x-auto">

        <table
          class="w-full min-w-[900px] text-left text-sm"
        >
          <thead
            class="bg-slate-50 text-xs uppercase text-slate-500"
          >
            <tr>
              <th class="px-5 py-4">
                No.
              </th>

              <th class="px-5 py-4">
                Kode Area
              </th>

              <th class="px-5 py-4">
                Nama Area
              </th>

              <th class="px-5 py-4">
                Telepon
              </th>

              <th class="px-5 py-4">
                Jumlah Cabang
              </th>

              <th class="px-5 py-4">
                Status
              </th>

              <th class="px-5 py-4 text-center">
                Aksi
              </th>
            </tr>
          </thead>

          <tbody
            class="divide-y divide-slate-100"
          >

            <tr v-if="loading">
              <td
                colspan="7"
                class="px-5 py-12 text-center text-slate-500"
              >
                <RefreshCw
                  :size="22"
                  class="mx-auto mb-2 animate-spin"
                />

                Memuat data area...
              </td>
            </tr>

            <tr
              v-else-if="areas.length === 0"
            >
              <td
                colspan="7"
                class="px-5 py-12 text-center text-slate-400"
              >
                Belum ada data area.
              </td>
            </tr>

            <tr
              v-for="(area, index) in areas"
              v-else
              :key="area.id"
              class="hover:bg-slate-50"
            >

              <td
                class="px-5 py-4 text-slate-500"
              >
                {{
                  (pagination.current_page - 1) *
                    10 +
                  index +
                  1
                }}
              </td>

              <td
                class="px-5 py-4 font-medium text-slate-600"
              >
                {{ area.code }}
              </td>

              <td
                class="px-5 py-4 font-semibold text-slate-800"
              >
                {{ area.name }}
              </td>

              <td
                class="px-5 py-4 text-slate-600"
              >
                {{ area.phone || "-" }}
              </td>

              <td class="px-5 py-4">
                <span
                  class="inline-flex items-center gap-2 text-slate-600"
                >
                  <Building2 :size="15" />

                  {{ area.branches_count ?? 0 }}
                </span>
              </td>

              <td class="px-5 py-4">
                <span class="status-badge">
                  {{ statusLabel(area.is_active) }}
                </span>
              </td>

              <td class="px-5 py-4">
                <div
                  class="flex items-center justify-center gap-2"
                >

                  <button
                    type="button"
                    @click="openEditModal(area)"
                    class="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-100"
                    title="Edit"
                  >
                    <Pencil :size="15" />
                  </button>

                  <button
                    type="button"
                    @click="deleteArea(area)"
                    :disabled="
                      deletingId === area.id
                    "
                    class="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-100 disabled:opacity-40"
                    title="Hapus"
                  >
                    <Trash2 :size="15" />
                  </button>

                </div>
              </td>

            </tr>

          </tbody>
        </table>

      </div>

      <!-- PAGINATION -->
      <div
        class="flex flex-col gap-3 border-t border-slate-100 px-5 py-4 sm:flex-row sm:items-center sm:justify-between"
      >

        <p class="text-xs text-slate-500">
          Total {{ pagination.total }} area
        </p>

        <div
          class="flex items-center gap-3"
        >

          <button
            type="button"
            @click="
              changePage(
                pagination.current_page - 1
              )
            "
            :disabled="
              pagination.current_page <= 1 ||
              loading
            "
            class="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-50 disabled:opacity-40"
          >
            <ChevronLeft :size="17" />
          </button>

          <span class="text-xs text-slate-600">
            Halaman
            {{ pagination.current_page }}
            dari
            {{ pagination.last_page }}
          </span>

          <button
            type="button"
            @click="
              changePage(
                pagination.current_page + 1
              )
            "
            :disabled="
              pagination.current_page >=
                pagination.last_page ||
              loading
            "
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

      <div
        class="w-full max-w-lg rounded-xl border border-slate-200 bg-white shadow-xl"
      >

        <!-- MODAL HEADER -->
        <div
          class="flex items-center justify-between border-b border-slate-100 px-5 py-4"
        >

          <div>
            <h2
              class="text-lg font-bold text-slate-800"
            >
              {{
                editMode
                  ? "Edit Area"
                  : "Tambah Area"
              }}
            </h2>

            <p
              class="mt-1 text-xs text-slate-500"
            >
              Lengkapi informasi wilayah operasional.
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

        <!-- FORM -->
        <form
          @submit.prevent="saveArea"
        >

          <div class="space-y-4 p-5">

            <!-- CODE -->
            <div class="form-group">
              <label class="form-label">
                Kode Area *
              </label>

              <input
                v-model="form.code"
                type="text"
                maxlength="20"
                placeholder="Contoh: AREA-TBN"
                class="form-control"
                required
              />

              <p
                v-if="fieldError('code')"
                class="form-error"
              >
                {{ fieldError("code") }}
              </p>
            </div>

            <!-- NAME -->
            <div class="form-group">
              <label class="form-label">
                Nama Area *
              </label>

              <input
                v-model="form.name"
                type="text"
                maxlength="100"
                placeholder="Masukkan nama area"
                class="form-control"
                required
              />

              <p
                v-if="fieldError('name')"
                class="form-error"
              >
                {{ fieldError("name") }}
              </p>
            </div>

            <!-- ADDRESS -->
            <div class="form-group">
              <label class="form-label">
                Alamat
              </label>

              <textarea
                v-model="form.address"
                rows="3"
                placeholder="Alamat kantor area"
                class="form-control"
              ></textarea>

              <p
                v-if="fieldError('address')"
                class="form-error"
              >
                {{ fieldError("address") }}
              </p>
            </div>

            <!-- PHONE -->
            <div class="form-group">
              <label class="form-label">
                Nomor Telepon
              </label>

              <input
                v-model="form.phone"
                type="text"
                maxlength="30"
                placeholder="Nomor telepon"
                class="form-control"
              />

              <p
                v-if="fieldError('phone')"
                class="form-error"
              >
                {{ fieldError("phone") }}
              </p>
            </div>

            <!-- STATUS -->
            <div class="form-group">
              <label class="form-label">
                Status
              </label>

              <BaseSelect
                v-model="form.is_active"
                :options="[
                  {
                    value: true,
                    label: 'Aktif'
                  },
                  {
                    value: false,
                    label: 'Nonaktif'
                  }
                ]"
                placeholder="Pilih status"
              />

              <p
                v-if="fieldError('is_active')"
                class="form-error"
              >
                {{ fieldError("is_active") }}
              </p>
            </div>

          </div>

          <!-- FOOTER -->
          <div
            class="flex justify-end gap-2 border-t border-slate-100 px-5 py-4"
          >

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
              {{
                saving
                  ? "Menyimpan..."
                  : "Simpan Area"
              }}
            </button>

          </div>

        </form>

      </div>
    </div>

  </div>
</template>