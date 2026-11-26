
<script setup lang="ts">
import { ref, computed, onMounted } from "vue";
import {
  RefreshCw,
  Search,
  MapPin,
  Building2,
  Users,
  UserRound,
  ChevronDown,
  ChevronRight,
  BriefcaseBusiness,
  AlertCircle,
} from "lucide-vue-next";
import api from "@/services/api";

interface Employee {
  id: number;
  name?: string;
  full_name?: string;
  employee_name?: string;
  employee_code?: string;
  area_id?: number | null;
  branch_id?: number | null;
  position_id?: number | null;
  position?: {
    id?: number;
    name?: string;
  };
  position_name?: string;
  job_title?: string;
  employment_status?: string;
  is_active?: boolean;
}

interface Branch {
  id: number;
  area_id: number;
  code?: string;
  name: string;
  address?: string;
  is_active?: boolean;
  area?: {
    id: number;
    name: string;
  };
}

interface Area {
  id: number;
  code?: string;
  name: string;
  address?: string;
  phone?: string;
  is_active?: boolean;
  branches_count?: number;
}

const areas = ref<Area[]>([]);
const branches = ref<Branch[]>([]);
const employees = ref<Employee[]>([]);

const loading = ref(false);
const errorMessage = ref("");
const search = ref("");
const selectedArea = ref<number | "all">("all");

const expandedAreas = ref<number[]>([]);
const expandedBranches = ref<number[]>([]);

function extractList(response: any): any[] {
  const data = response?.data;

  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.data)) return data.data;
  if (Array.isArray(response)) return response;

  return [];
}

function employeeName(employee: Employee): string {
  return (
    employee.name ||
    employee.full_name ||
    employee.employee_name ||
    "Nama belum tersedia"
  );
}

function employeePosition(employee: Employee): string {
  return (
    employee.position?.name ||
    employee.position_name ||
    employee.job_title ||
    "Jabatan belum tersedia"
  );
}

function isActive(employee: Employee): boolean {
  if (employee.is_active !== undefined) {
    return employee.is_active;
  }

  return !["resigned", "terminated", "nonaktif"].includes(
    String(employee.employment_status || "").toLowerCase()
  );
}

function getAreaEmployees(areaId: number): Employee[] {
  return employees.value.filter(
    (employee) => Number(employee.area_id) === Number(areaId)
  );
}

function getAreaAdmin(areaId: number): Employee[] {
  return getAreaEmployees(areaId).filter((employee) => {
    const position = employeePosition(employee).toLowerCase();

    return (
      position.includes("admin area") ||
      position.includes("assistant area") ||
      position.includes("hdr support area")
    );
  });
}

function getBranchEmployees(branchId: number): Employee[] {
  return employees.value.filter(
    (employee) => Number(employee.branch_id) === Number(branchId)
  );
}

function getBranchAdmin(branchId: number): Employee[] {
  return getBranchEmployees(branchId).filter((employee) => {
    const position = employeePosition(employee).toLowerCase();

    return (
      position.includes("admin cabang") ||
      position.includes("admin edit") ||
      position.includes("editing") ||
      position.includes("support")
    );
  });
}

function getBranches(areaId: number): Branch[] {
  return branches.value.filter(
    (branch) => Number(branch.area_id) === Number(areaId)
  );
}

function toggleArea(areaId: number) {
  expandedAreas.value = expandedAreas.value.includes(areaId)
    ? expandedAreas.value.filter((id) => id !== areaId)
    : [...expandedAreas.value, areaId];
}

function toggleBranch(branchId: number) {
  expandedBranches.value = expandedBranches.value.includes(branchId)
    ? expandedBranches.value.filter((id) => id !== branchId)
    : [...expandedBranches.value, branchId];
}

const totalEmployees = computed(() => employees.value.length);
const totalActiveEmployees = computed(
  () => employees.value.filter(isActive).length
);

const filteredAreas = computed(() => {
  let result = areas.value;

  if (selectedArea.value !== "all") {
    result = result.filter(
      (area) => area.id === Number(selectedArea.value)
    );
  }

  const keyword = search.value.trim().toLowerCase();

  if (keyword) {
    result = result.filter((area) => {
      const areaName = area.name.toLowerCase();
      const areaCode = (area.code || "").toLowerCase();

      const adminMatches = getAreaAdmin(area.id).some((employee) =>
        employeeName(employee).toLowerCase().includes(keyword)
      );

      const branchMatches = getBranches(area.id).some((branch) => {
        const branchName = branch.name.toLowerCase();

        const employeeMatches = getBranchEmployees(branch.id).some(
          (employee) =>
            employeeName(employee).toLowerCase().includes(keyword) ||
            employeePosition(employee).toLowerCase().includes(keyword)
        );

        return branchName.includes(keyword) || employeeMatches;
      });

      return (
        areaName.includes(keyword) ||
        areaCode.includes(keyword) ||
        adminMatches ||
        branchMatches
      );
    });
  }

  return result;
});

async function loadData() {
  loading.value = true;
  errorMessage.value = "";

  try {
    const [areaResponse, branchResponse, employeeResponse] =
      await Promise.all([
        api.get("/organization/areas", {
          params: { per_page: 1000 },
        }),
        api.get("/organization/branches", {
          params: { per_page: 1000 },
        }),
        api.get("/employees", {
          params: { per_page: 1000 },
        }),
      ]);

    areas.value = extractList(areaResponse.data);
    branches.value = extractList(branchResponse.data);
    employees.value = extractList(employeeResponse.data);
  } catch (error: any) {
    console.error("Gagal memuat overview organisasi:", error);

    errorMessage.value =
      error.response?.data?.message ||
      "Gagal mengambil data organisasi. Silakan coba kembali.";
  } finally {
    loading.value = false;
  }
}

onMounted(loadData);
</script>

<template>
  <div class="space-y-6">
    <!-- HEADER -->
    <div
      class="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"
    >
      <div>
        <h1 class="text-2xl font-bold text-gray-900">
          Overview Organisasi
        </h1>
        <p class="mt-1 text-sm text-gray-500">
          Ringkasan struktur area, cabang, dan penempatan karyawan HCI.
        </p>
      </div>

      <button
        @click="loadData"
        :disabled="loading"
        class="inline-flex items-center justify-center gap-2 rounded-lg border border-gray-200 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
      >
        <RefreshCw :size="16" :class="{ 'animate-spin': loading }" />
        Refresh Data
      </button>
    </div>

    <!-- SUMMARY -->
    <div class="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <div class="rounded-xl border border-gray-200 bg-white p-5">
        <div class="flex items-center justify-between">
          <div>
            <p class="text-sm text-gray-500">Total Area</p>
            <h2 class="mt-2 text-2xl font-bold text-gray-900">
              {{ areas.length }}
            </h2>
          </div>
          <div class="rounded-lg bg-blue-50 p-3 text-blue-600">
            <MapPin :size="22" />
          </div>
        </div>
      </div>

      <div class="rounded-xl border border-gray-200 bg-white p-5">
        <div class="flex items-center justify-between">
          <div>
            <p class="text-sm text-gray-500">Total Cabang</p>
            <h2 class="mt-2 text-2xl font-bold text-gray-900">
              {{ branches.length }}
            </h2>
          </div>
          <div class="rounded-lg bg-purple-50 p-3 text-purple-600">
            <Building2 :size="22" />
          </div>
        </div>
      </div>

      <div class="rounded-xl border border-gray-200 bg-white p-5">
        <div class="flex items-center justify-between">
          <div>
            <p class="text-sm text-gray-500">Total Karyawan</p>
            <h2 class="mt-2 text-2xl font-bold text-gray-900">
              {{ totalEmployees }}
            </h2>
          </div>
          <div class="rounded-lg bg-orange-50 p-3 text-orange-600">
            <Users :size="22" />
          </div>
        </div>
      </div>

      <div class="rounded-xl border border-gray-200 bg-white p-5">
        <div class="flex items-center justify-between">
          <div>
            <p class="text-sm text-gray-500">Karyawan Aktif</p>
            <h2 class="mt-2 text-2xl font-bold text-gray-900">
              {{ totalActiveEmployees }}
            </h2>
          </div>
          <div class="rounded-lg bg-green-50 p-3 text-green-600">
            <UserRound :size="22" />
          </div>
        </div>
      </div>
    </div>

    <!-- FILTER -->
    <div
      class="flex flex-col gap-3 rounded-xl border border-gray-200 bg-white p-4 md:flex-row"
    >
      <div class="relative flex-1">
        <Search
          :size="17"
          class="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
        />
        <input
          v-model="search"
          type="text"
          placeholder="Cari area, cabang, atau nama karyawan..."
          class="w-full rounded-lg border border-gray-200 py-2.5 pl-10 pr-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
        />
      </div>

      <select
        v-model="selectedArea"
        class="rounded-lg border border-gray-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-blue-500"
      >
        <option value="all">Semua Area</option>
        <option
          v-for="area in areas"
          :key="area.id"
          :value="area.id"
        >
          {{ area.name }}
        </option>
      </select>
    </div>

    <!-- ERROR -->
    <div
      v-if="errorMessage"
      class="flex items-start gap-3 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700"
    >
      <AlertCircle :size="18" class="mt-0.5 shrink-0" />
      {{ errorMessage }}
    </div>

    <!-- LOADING -->
    <div
      v-if="loading && areas.length === 0"
      class="rounded-xl border border-gray-200 bg-white p-10 text-center"
    >
      <RefreshCw
        :size="25"
        class="mx-auto animate-spin text-blue-600"
      />
      <p class="mt-3 text-sm text-gray-500">
        Memuat data organisasi...
      </p>
    </div>

    <!-- AREA LIST -->
    <div v-else class="space-y-4">
      <div
        v-for="area in filteredAreas"
        :key="area.id"
        class="overflow-hidden rounded-xl border border-gray-200 bg-white"
      >
        <!-- AREA HEADER -->
        <button
          @click="toggleArea(area.id)"
          class="flex w-full items-center justify-between gap-3 p-5 text-left hover:bg-gray-50"
        >
          <div class="flex min-w-0 items-center gap-3">
            <div class="rounded-lg bg-blue-50 p-3 text-blue-600">
              <MapPin :size="21" />
            </div>

            <div class="min-w-0">
              <h3 class="font-bold text-gray-900">
                {{ area.name }}
              </h3>
              <p class="mt-1 text-xs text-gray-500">
                {{ area.code || "Kode area belum tersedia" }}
                · {{ getBranches(area.id).length }} cabang
                · {{ getAreaEmployees(area.id).length }} karyawan area
              </p>
            </div>
          </div>

          <component
            :is="expandedAreas.includes(area.id) ? ChevronDown : ChevronRight"
            :size="20"
            class="shrink-0 text-gray-400"
          />
        </button>

        <div
          v-if="expandedAreas.includes(area.id)"
          class="space-y-4 border-t border-gray-100 bg-gray-50/70 p-4 sm:p-5"
        >
          <!-- ADMIN AREA -->
          <div class="rounded-lg border border-blue-100 bg-white p-4">
            <div class="mb-3 flex items-center gap-2">
              <BriefcaseBusiness :size="17" class="text-blue-600" />
              <h4 class="text-sm font-semibold text-gray-800">
                Admin Area
              </h4>
            </div>

            <div
              v-if="getAreaAdmin(area.id).length"
              class="grid gap-2 sm:grid-cols-2"
            >
              <div
                v-for="employee in getAreaAdmin(area.id)"
                :key="employee.id"
                class="flex items-center justify-between gap-3 rounded-lg bg-blue-50/70 p-3"
              >
                <div class="flex min-w-0 items-center gap-2">
                  <div class="rounded-full bg-white p-2 text-blue-600">
                    <UserRound :size="16" />
                  </div>
                  <div class="min-w-0">
                    <p class="truncate text-sm font-medium text-gray-900">
                      {{ employeeName(employee) }}
                    </p>
                    <p class="text-xs text-gray-500">
                      {{ employeePosition(employee) }}
                    </p>
                  </div>
                </div>

                <span
                  class="shrink-0 rounded-full px-2 py-1 text-xs"
                  :class="
                    isActive(employee)
                      ? 'bg-green-100 text-green-700'
                      : 'bg-gray-100 text-gray-500'
                  "
                >
                  {{ isActive(employee) ? "Aktif" : "Nonaktif" }}
                </span>
              </div>
            </div>

            <p v-else class="text-sm text-gray-400">
              Belum ada Admin Area yang terhubung.
            </p>
          </div>

          <!-- BRANCH LIST -->
          <div>
            <div class="mb-3 flex items-center justify-between">
              <h4 class="text-sm font-semibold text-gray-800">
                Daftar Cabang
              </h4>
              <span class="text-xs text-gray-500">
                {{ getBranches(area.id).length }} cabang
              </span>
            </div>

            <div
              v-if="getBranches(area.id).length"
              class="space-y-3"
            >
              <div
                v-for="branch in getBranches(area.id)"
                :key="branch.id"
                class="overflow-hidden rounded-lg border border-gray-200 bg-white"
              >
                <!-- BRANCH HEADER -->
                <button
                  @click="toggleBranch(branch.id)"
                  class="flex w-full items-center justify-between gap-3 p-4 text-left hover:bg-gray-50"
                >
                  <div class="flex min-w-0 items-center gap-3">
                    <div class="rounded-lg bg-purple-50 p-2.5 text-purple-600">
                      <Building2 :size="18" />
                    </div>

                    <div class="min-w-0">
                      <p class="font-semibold text-gray-900">
                        {{ branch.name }}
                      </p>
                      <p class="mt-1 text-xs text-gray-500">
                        {{ branch.code || "Kode cabang belum tersedia" }}
                        · {{ getBranchEmployees(branch.id).length }} karyawan
                      </p>
                    </div>
                  </div>

                  <component
                    :is="
                      expandedBranches.includes(branch.id)
                        ? ChevronDown
                        : ChevronRight
                    "
                    :size="19"
                    class="shrink-0 text-gray-400"
                  />
                </button>

                <!-- BRANCH EMPLOYEES -->
                <div
                  v-if="expandedBranches.includes(branch.id)"
                  class="border-t border-gray-100 p-4"
                >
                  <div
                    v-if="getBranchAdmin(branch.id).length"
                    class="grid gap-2 sm:grid-cols-2"
                  >
                    <div
                      v-for="employee in getBranchAdmin(branch.id)"
                      :key="employee.id"
                      class="flex items-center justify-between gap-3 rounded-lg border border-gray-100 p-3"
                    >
                      <div class="flex min-w-0 items-center gap-2">
                        <div class="rounded-full bg-gray-100 p-2 text-gray-600">
                          <UserRound :size="16" />
                        </div>
                        <div class="min-w-0">
                          <p class="truncate text-sm font-medium text-gray-900">
                            {{ employeeName(employee) }}
                          </p>
                          <p class="text-xs text-gray-500">
                            {{ employeePosition(employee) }}
                          </p>
                        </div>
                      </div>

                      <span
                        class="shrink-0 rounded-full px-2 py-1 text-xs"
                        :class="
                          isActive(employee)
                            ? 'bg-green-100 text-green-700'
                            : 'bg-gray-100 text-gray-500'
                        "
                      >
                        {{ isActive(employee) ? "Aktif" : "Nonaktif" }}
                      </span>
                    </div>
                  </div>

                  <div
                    v-else
                    class="rounded-lg bg-gray-50 p-4 text-center"
                  >
                    <Users
                      :size="22"
                      class="mx-auto text-gray-300"
                    />
                    <p class="mt-2 text-sm text-gray-500">
                      Belum ada karyawan yang terhubung ke cabang ini.
                    </p>
                  </div>

                  <p
                    v-if="
                      getBranchEmployees(branch.id).length >
                      getBranchAdmin(branch.id).length
                    "
                    class="mt-3 text-xs text-gray-500"
                  >
                    Ada
                    {{
                      getBranchEmployees(branch.id).length -
                      getBranchAdmin(branch.id).length
                    }}
                    karyawan lain dengan jabatan berbeda yang belum ditampilkan
                    pada daftar jabatan utama.
                  </p>
                </div>
              </div>
            </div>

            <div
              v-else
              class="rounded-lg border border-dashed border-gray-300 bg-white p-6 text-center"
            >
              <Building2
                :size="25"
                class="mx-auto text-gray-300"
              />
              <p class="mt-2 text-sm text-gray-500">
                Belum ada cabang di area ini.
              </p>
            </div>
          </div>
        </div>
      </div>

      <!-- EMPTY -->
      <div
        v-if="filteredAreas.length === 0 && !loading"
        class="rounded-xl border border-dashed border-gray-300 bg-white p-10 text-center"
      >
        <MapPin :size="30" class="mx-auto text-gray-300" />
        <p class="mt-3 font-medium text-gray-700">
          Data area tidak ditemukan
        </p>
        <p class="mt-1 text-sm text-gray-500">
          Coba ubah kata kunci pencarian atau filter area.
        </p>
      </div>
    </div>
  </div>
</template>
