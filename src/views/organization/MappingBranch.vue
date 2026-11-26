<script setup lang="ts">
import { onMounted, ref, watch } from "vue";
import {
  Search,
  RefreshCw,
  Pencil,
  X,
  MapPin,
  Building2,
  CheckCircle2,
  XCircle,
} from "lucide-vue-next";

import api from "@/services/api";
import BaseSelect from "@/components/common/BaseSelect.vue";

type Area = {
  id: number;
  code: string;
  name: string;
  is_active: boolean;
};

type Branch = {
  id: number;
  code: string;
  name: string;
  area_id: number | null;
  area?: Area | null;
  is_active: boolean;
};

type Pagination = {
  current_page: number;
  last_page: number;
  total: number;
};

const branches = ref<Branch[]>([]);
const areas = ref<Area[]>([]);

const search = ref("");
const areaFilter = ref<string | number>("");
const statusFilter = ref<string | number>("");

const loading = ref(false);
const loadingAreas = ref(false);
const saving = ref(false);

const error = ref("");
const success = ref("");

const modalOpen = ref(false);
const selectedBranch = ref<Branch | null>(null);

const form = ref({
  area_id: null as number | null,
});

const validationErrors = ref<Record<string, string[]>>({});

const pagination = ref<Pagination>({
  current_page: 1,
  last_page: 1,
  total: 0,
});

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

const areaOptions = ref<
  {
    value: number;
    label: string;
  }[]
>([]);

function fieldError(field: string) {
  return validationErrors.value[field]?.[0] ?? "";
}

function resetForm() {
  form.value = {
    area_id: null,
  };

  validationErrors.value = {};
}

function clearMessage() {
  error.value = "";
  success.value = "";
}

async function loadAreas() {
  loadingAreas.value = true;

  try {
    const response = await api.get(
      "/organization/areas",
      {
        params: {
          per_page: 1000,
        },
      }
    );

    const result = response.data.data;

    areas.value = result.data ?? [];

    areaOptions.value = areas.value
      .filter((area) => area.is_active)
      .map((area) => ({
        value: area.id,
        label: `${area.code} - ${area.name}`,
      }));
  } catch (err: any) {
    console.error(
      "Gagal mengambil data area:",
      err
    );

    error.value =
      err.response?.data?.message ??
      "Gagal mengambil data area.";
  } finally {
    loadingAreas.value = false;
  }
}

async function loadBranches(page = 1) {
  loading.value = true;
  error.value = "";

  try {
    const response = await api.get(
      "/organization/branches",
      {
        params: {
          search: search.value || undefined,
          area_id:
            areaFilter.value || undefined,
          status:
            statusFilter.value || undefined,
          page,
          per_page: 10,
        },
      }
    );

    const result = response.data.data;

    branches.value = result.data ?? [];

    pagination.value = {
      current_page:
        result.current_page ?? 1,

      last_page:
        result.last_page ?? 1,

      total:
        result.total ?? 0,
    };
  } catch (err: any) {
    console.error(
      "Gagal mengambil data cabang:",
      err
    );

    branches.value = [];

    error.value =
      err.response?.data?.message ??
      "Gagal mengambil data cabang.";
  } finally {
    loading.value = false;
  }
}

function openMappingModal(branch: Branch) {
  clearMessage();

  selectedBranch.value = branch;

  form.value = {
    area_id: branch.area_id,
  };

  validationErrors.value = {};

  modalOpen.value = true;
}

function closeModal() {
  if (saving.value) {
    return;
  }

  modalOpen.value = false;

  selectedBranch.value = null;

  resetForm();
}

async function saveMapping() {
  if (!selectedBranch.value) {
    return;
  }

  saving.value = true;

  clearMessage();

  validationErrors.value = {};

  try {
    const payload = {
      area_id: form.value.area_id,
    };

    await api.put(
      `/organization/branches/${selectedBranch.value.id}/mapping`,
      payload
    );

    success.value =
      "Mapping cabang berhasil diperbarui.";

    modalOpen.value = false;

    selectedBranch.value = null;

    resetForm();

    await loadBranches(
      pagination.value.current_page
    );
  } catch (err: any) {
    console.error(
      "Gagal menyimpan mapping:",
      err
    );

    if (err.response?.status === 422) {
      validationErrors.value =
        err.response.data?.errors ?? {};

      error.value =
        err.response.data?.message ??
        "Data mapping tidak valid.";
    } else {
      error.value =
        err.response?.data?.message ??
        "Gagal menyimpan mapping cabang.";
    }
  } finally {
    saving.value = false;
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

  loadBranches(page);
}

let searchTimeout:
  ReturnType<typeof setTimeout> | undefined;

watch(
  [search, areaFilter, statusFilter],
  () => {
    if (searchTimeout) {
      clearTimeout(searchTimeout);
    }

    searchTimeout = setTimeout(() => {
      loadBranches(1);
    }, 400);
  }
);

onMounted(async () => {
  await loadAreas();
  await loadBranches();
});
</script>

<template>
  <div class="space-y-6">

    <!-- HEADER -->
    <div
      class="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between"
    >

      <div>
        <div class="flex items-center gap-2">

          <MapPin
            :size="24"
            class="text-slate-600"
          />

          <h1
            class="text-2xl font-bold text-slate-800"
          >
            Mapping Cabang
          </h1>

        </div>

        <p
          class="mt-1 text-sm text-slate-500"
        >
          Atur cabang berada di bawah area operasional mana.
        </p>
      </div>

      <button
        type="button"
        @click="
          Promise.all([
            loadAreas(),
            loadBranches(
              pagination.current_page
            ),
          ])
        "
        :disabled="loading"
        class="flex h-10 items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-4 text-sm font-medium text-slate-600 hover:bg-slate-50 disabled:opacity-50"
      >

        <RefreshCw
          :size="16"
          :class="
            loading
              ? 'animate-spin'
              : ''
          "
        />

        Refresh

      </button>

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

    <!-- SUMMARY -->
    <div
      class="grid grid-cols-1 gap-4 sm:grid-cols-3"
    >

      <!-- TOTAL -->
      <div
        class="rounded-xl border border-slate-200 bg-white p-5"
      >

        <div
          class="flex items-center justify-between"
        >

          <div>
            <p
              class="text-sm text-slate-500"
            >
              Total Cabang
            </p>

            <p
              class="mt-2 text-2xl font-bold text-slate-800"
            >
              {{ pagination.total }}
            </p>
          </div>

          <div
            class="rounded-lg bg-slate-100 p-3"
          >
            <Building2
              :size="21"
              class="text-slate-600"
            />
          </div>

        </div>

      </div>

      <!-- SUDAH MAPPING -->
      <div
        class="rounded-xl border border-slate-200 bg-white p-5"
      >

        <div
          class="flex items-center justify-between"
        >

          <div>
            <p
              class="text-sm text-slate-500"
            >
              Sudah Mapping
            </p>

            <p
              class="mt-2 text-2xl font-bold text-slate-800"
            >
              {{
                branches.filter(
                  (branch) =>
                    branch.area_id !== null
                ).length
              }}
            </p>
          </div>

          <div
            class="rounded-lg bg-slate-100 p-3"
          >
            <CheckCircle2
              :size="21"
              class="text-slate-600"
            />
          </div>

        </div>

      </div>

      <!-- BELUM MAPPING -->
      <div
        class="rounded-xl border border-slate-200 bg-white p-5"
      >

        <div
          class="flex items-center justify-between"
        >

          <div>
            <p
              class="text-sm text-slate-500"
            >
              Belum Mapping
            </p>

            <p
              class="mt-2 text-2xl font-bold text-slate-800"
            >
              {{
                branches.filter(
                  (branch) =>
                    branch.area_id === null
                ).length
              }}
            </p>
          </div>

          <div
            class="rounded-lg bg-slate-100 p-3"
          >
            <XCircle
              :size="21"
              class="text-slate-600"
            />
          </div>

        </div>

      </div>

    </div>

    <!-- FILTER -->
    <div
      class="rounded-xl border border-slate-200 bg-white p-4"
    >

      <div
        class="grid grid-cols-1 gap-3 md:grid-cols-[1fr_240px_200px]"
      >

        <!-- SEARCH -->
        <div class="relative">

          <Search
            :size="17"
            class="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
          />

          <input
            v-model="search"
            type="text"
            placeholder="Cari kode atau nama cabang..."
            class="h-10 w-full rounded-lg border border-slate-200 pl-10 pr-3 text-sm outline-none focus:border-slate-400"
          />

        </div>

        <!-- AREA FILTER -->
        <BaseSelect
          v-model="areaFilter"
          :options="[
            {
              value: '',
              label: 'Semua Area'
            },
            ...areaOptions
          ]"
          placeholder="Pilih Area"
        />

        <!-- STATUS -->
        <BaseSelect
          v-model="statusFilter"
          :options="statusOptions"
          placeholder="Semua Status"
        />

      </div>

    </div>

    <!-- TABLE -->
    <div
      class="overflow-hidden rounded-xl border border-slate-200 bg-white"
    >

      <div class="overflow-x-auto">

        <table
          class="w-full min-w-[950px] text-left text-sm"
        >

          <thead
            class="bg-slate-50 text-xs uppercase text-slate-500"
          >

            <tr>

              <th class="px-5 py-4">
                No.
              </th>

              <th class="px-5 py-4">
                Kode Cabang
              </th>

              <th class="px-5 py-4">
                Nama Cabang
              </th>

              <th class="px-5 py-4">
                Area
              </th>

              <th class="px-5 py-4">
                Status
              </th>

              <th
                class="px-5 py-4 text-center"
              >
                Aksi
              </th>

            </tr>

          </thead>

          <tbody
            class="divide-y divide-slate-100"
          >

            <!-- LOADING -->
            <tr v-if="loading">

              <td
                colspan="6"
                class="px-5 py-12 text-center text-slate-500"
              >

                <RefreshCw
                  :size="22"
                  class="mx-auto mb-2 animate-spin"
                />

                Memuat data cabang...

              </td>

            </tr>

            <!-- EMPTY -->
            <tr
              v-else-if="
                branches.length === 0
              "
            >

              <td
                colspan="6"
                class="px-5 py-12 text-center text-slate-400"
              >

                Tidak ada data cabang.

              </td>

            </tr>

            <!-- DATA -->
            <tr
              v-for="(
                branch, index
              ) in branches"
              v-else
              :key="branch.id"
              class="hover:bg-slate-50"
            >

              <!-- NO -->
              <td
                class="px-5 py-4 text-slate-500"
              >
                {{
                  (pagination.current_page -
                    1) *
                    10 +
                  index +
                  1
                }}
              </td>

              <!-- CODE -->
              <td
                class="px-5 py-4 font-medium text-slate-600"
              >
                {{ branch.code }}
              </td>

              <!-- NAME -->
              <td
                class="px-5 py-4 font-semibold text-slate-800"
              >
                {{ branch.name }}
              </td>

              <!-- AREA -->
              <td class="px-5 py-4">

                <div
                  v-if="branch.area"
                  class="flex items-center gap-2"
                >

                  <MapPin
                    :size="15"
                    class="text-slate-400"
                  />

                  <div>

                    <p
                      class="font-medium text-slate-700"
                    >
                      {{ branch.area.name }}
                    </p>

                    <p
                      class="text-xs text-slate-400"
                    >
                      {{ branch.area.code }}
                    </p>

                  </div>

                </div>

                <span
                  v-else
                  class="text-xs text-slate-400"
                >
                  Belum di-mapping
                </span>

              </td>

              <!-- STATUS -->
              <td class="px-5 py-4">

                <span
                  class="inline-flex items-center rounded-full px-3 py-1 text-xs font-medium"
                  :class="
                    branch.is_active
                      ? 'bg-slate-100 text-slate-700'
                      : 'bg-slate-50 text-slate-400'
                  "
                >

                  {{
                    branch.is_active
                      ? "Aktif"
                      : "Nonaktif"
                  }}

                </span>

              </td>

              <!-- ACTION -->
              <td class="px-5 py-4">

                <div
                  class="flex justify-center"
                >

                  <button
                    type="button"
                    @click="
                      openMappingModal(
                        branch
                      )
                    "
                    class="flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-slate-600 hover:bg-slate-100"
                  >

                    <Pencil :size="14" />

                    {{
                      branch.area_id
                        ? "Ubah Area"
                        : "Mapping Area"
                    }}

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

        <p
          class="text-xs text-slate-500"
        >
          Total
          {{ pagination.total }}
          cabang
        </p>

        <div
          class="flex items-center gap-3"
        >

          <button
            type="button"
            @click="
              changePage(
                pagination.current_page -
                  1
              )
            "
            :disabled="
              pagination.current_page <=
                1 ||
              loading
            "
            class="rounded-lg border border-slate-200 px-3 py-2 text-xs text-slate-600 hover:bg-slate-50 disabled:opacity-40"
          >
            Sebelumnya
          </button>

          <span
            class="text-xs text-slate-600"
          >
            {{ pagination.current_page }}
            /
            {{ pagination.last_page }}
          </span>

          <button
            type="button"
            @click="
              changePage(
                pagination.current_page +
                  1
              )
            "
            :disabled="
              pagination.current_page >=
                pagination.last_page ||
              loading
            "
            class="rounded-lg border border-slate-200 px-3 py-2 text-xs text-slate-600 hover:bg-slate-50 disabled:opacity-40"
          >
            Berikutnya
          </button>

        </div>

      </div>

    </div>

    <!-- MAPPING MODAL -->
    <div
      v-if="modalOpen"
      class="fixed inset-0 z-[80] flex items-center justify-center bg-slate-900/40 p-4"
      @click.self="closeModal"
    >

      <div
        class="w-full max-w-md rounded-xl border border-slate-200 bg-white shadow-xl"
      >

        <!-- HEADER -->
        <div
          class="flex items-center justify-between border-b border-slate-100 px-5 py-4"
        >

          <div>

            <h2
              class="text-lg font-bold text-slate-800"
            >
              Mapping Cabang
            </h2>

            <p
              class="mt-1 text-xs text-slate-500"
            >
              Tentukan area untuk cabang ini.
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

        <!-- BODY -->
        <div class="space-y-5 p-5">

          <!-- BRANCH INFO -->
          <div
            class="rounded-lg bg-slate-50 p-4"
          >

            <p
              class="text-xs text-slate-400"
            >
              Cabang
            </p>

            <p
              class="mt-1 font-semibold text-slate-800"
            >
              {{ selectedBranch?.name }}
            </p>

            <p
              class="mt-1 text-xs text-slate-500"
            >
              {{ selectedBranch?.code }}
            </p>

          </div>

          <!-- AREA -->
          <div>

            <label
              class="mb-2 block text-sm font-medium text-slate-700"
            >
              Area
            </label>

            <BaseSelect
              v-model="form.area_id"
              :options="areaOptions"
              placeholder="Pilih Area"
            />

            <p
              v-if="fieldError('area_id')"
              class="mt-1 text-xs text-red-500"
            >
              {{ fieldError("area_id") }}
            </p>

            <p
              class="mt-2 text-xs text-slate-400"
            >
              Pilih area yang menjadi induk cabang ini.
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
            class="rounded-lg border border-slate-200 px-4 py-2 text-sm text-slate-600 hover:bg-slate-50 disabled:opacity-50"
          >
            Batal
          </button>

          <button
            type="button"
            @click="saveMapping"
            :disabled="
              saving ||
              loadingAreas
            "
            class="rounded-lg bg-slate-800 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-700 disabled:opacity-50"
          >

            {{
              saving
                ? "Menyimpan..."
                : "Simpan Mapping"
            }}

          </button>

        </div>

      </div>

    </div>

  </div>
</template>