<script setup lang="ts">
import { computed, ref, onMounted } from "vue";
import { useRoute, useRouter, RouterLink } from "vue-router";
import {
  Menu,
  Bell,
  ChevronDown,
  UserRound,
  Settings,
  LogOut,
} from "lucide-vue-next";

import api from "@/services/api";
import { getCurrentUser, type AuthUser } from "@/services/auth";

const emit = defineEmits<{
  toggleSidebar: [];
}>();

const route = useRoute();
const router = useRouter();

const profileOpen = ref(false);
const logoutLoading = ref(false);
const logoutError = ref("");

const user = ref<AuthUser | null>(null);
const userLoading = ref(false);

/**
 * Ambil user yang sedang login
 */
async function loadCurrentUser() {
  userLoading.value = true;

  try {
    user.value = await getCurrentUser();

    console.log("[HEADER] User berhasil diambil:", user.value);
    console.log("[HEADER] Roles:", user.value.roles);
    console.log("[HEADER] Permissions:", user.value.permissions);
  } catch (error: any) {
    console.error("[HEADER] Gagal mengambil user:", error);

    // Kalau session sudah tidak valid
    if (error.response?.status === 401) {
      await router.replace({ name: "login" });
    }
  } finally {
    userLoading.value = false;
  }
}

onMounted(() => {
  loadCurrentUser();
});

/**
 * Page title
 */
const pageTitle = computed(() => {
  const titles: Record<string, string> = {
    "/": "Dashboard",

    // Human Resource
    "/hr/employees": "Data Karyawan",
    "/hr/employees/new": "Tambah Karyawan",
    "/hr/positions": "Jabatan",
    "/hr/attendance": "Absensi",
    "/hr/leaves": "Pengajuan Cuti",

    // Finance
    "/finance": "Dashboard Finance",
    "/finance/transactions": "Kas & Transaksi",
    "/finance/cash-advances": "Kasbon",
    "/finance/expenses": "Pengeluaran",

    // Admin Area
    "/admin-area/areas": "Data Area",
    "/admin-area/branches": "Data Cabang",
    "/admin-area/master-area": "Master Area",
    "/admin-area/master-cabang": "Master Cabang",
    "/admin-area/mapping": "Mapping Cabang",
    "/admin-area/reports": "Laporan Cabang",
    "/admin-area/stocks": "Stok Produksi",
    "/admin-area/shipments": "Laporan Resi",

    // Inventory
    "/inventory": "Dashboard Inventory",
    "/inventory/products": "Produk",
    "/inventory/stocks": "Stok Barang",
    "/inventory/transactions": "Transaksi Stok",

    // E-Commerce
    "/ecommerce/dashboard": "Dashboard E-Commerce",
    "/ecommerce/stores": "Master Toko",
    "/ecommerce/reports": "Laporan Harian E-Commerce",

    // Settings
    "/settings/users": "User Management",
    "/settings/profile": "Profil Saya",
    "/settings": "Pengaturan",
  };

  return titles[route.path] ?? "HCI Management";
});

/**
 * Nama user
 */
const userName = computed(() => {
  return user.value?.name ?? "Loading...";
});

/**
 * Email user
 */
const userEmail = computed(() => {
  return user.value?.email ?? "";
});

/**
 * Role user
 */
const userRole = computed(() => {
  if (!user.value?.roles?.length) {
    return "User";
  }

  return user.value.roles[0];
});

/**
 * Initial nama user
 */
const userInitial = computed(() => {
  const name = user.value?.name;

  if (!name) {
    return "U";
  }

  return name.charAt(0).toUpperCase();
});

function toggleProfile() {
  profileOpen.value = !profileOpen.value;
  logoutError.value = "";
}

function closeProfile() {
  profileOpen.value = false;
  logoutError.value = "";
}

async function handleLogout() {
  if (logoutLoading.value) return;

  logoutLoading.value = true;
  logoutError.value = "";

  try {
    await api.post("/logout");

    profileOpen.value = false;

    await router.replace({ name: "login" });
  } catch (error: any) {
    console.error("Logout gagal:", error);

    const status = error.response?.status;

    if (status === 401) {
      profileOpen.value = false;
      await router.replace({ name: "login" });
      return;
    }

    logoutError.value =
      error.response?.data?.message ||
      "Logout gagal. Silakan coba kembali.";
  } finally {
    logoutLoading.value = false;
  }
}
</script>

<template>
  <header
    class="sticky top-0 z-30 flex h-20 items-center justify-between border-b border-slate-200 bg-white px-4 sm:px-6 lg:px-8"
  >
    <!-- LEFT -->
    <div class="flex min-w-0 items-center gap-3 sm:gap-4">
      <button
        type="button"
        @click="emit('toggleSidebar')"
        class="shrink-0 rounded-lg p-2 text-slate-600 transition hover:bg-slate-100 hover:text-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-500 lg:hidden"
        aria-label="Buka menu navigasi"
      >
        <Menu :size="23" />
      </button>

      <div class="min-w-0">
        <h1 class="truncate text-lg font-bold text-slate-800 sm:text-xl">
          {{ pageTitle }}
        </h1>

        <p class="hidden text-xs text-slate-400 sm:block">
          Home Custom Indonesia Management System
        </p>
      </div>
    </div>

    <!-- RIGHT -->
    <div class="flex shrink-0 items-center gap-2 sm:gap-4">
      <!-- Notification -->
      <button
        type="button"
        class="relative rounded-xl p-2.5 text-slate-500 transition hover:bg-slate-100 hover:text-blue-600"
        title="Notifikasi"
        aria-label="Notifikasi"
      >
        <Bell :size="21" />

        <span
          class="absolute right-2 top-2 h-2 w-2 rounded-full border-2 border-white bg-red-500"
        ></span>
      </button>

      <div class="h-9 w-px bg-slate-200"></div>

      <!-- Profile -->
      <div class="relative">
        <button
          type="button"
          @click="toggleProfile"
          class="flex items-center gap-2 rounded-xl p-1.5 transition hover:bg-slate-50 sm:gap-3"
          aria-label="Menu profil"
        >
          <!-- Avatar -->
          <div
            class="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-blue-100 text-sm font-bold text-blue-700"
          >
            {{ userInitial }}
          </div>

          <!-- User Info -->
          <div class="hidden text-left sm:block">
            <p class="text-sm font-semibold text-slate-800">
              {{ userName }}
            </p>

            <p class="text-xs text-slate-400">
              {{ userRole }}
            </p>
          </div>

          <ChevronDown
            :size="16"
            class="hidden text-slate-400 transition sm:block"
            :class="{ 'rotate-180': profileOpen }"
          />
        </button>

        <!-- Dropdown Profile -->
        <div
          v-if="profileOpen"
          class="absolute right-0 top-14 z-50 w-64 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl"
        >
          <!-- Profile Header -->
          <div class="border-b border-slate-100 px-4 py-3">
            <p class="text-sm font-semibold text-slate-800">
              {{ userName }}
            </p>

            <p class="text-xs text-slate-400">
              {{ userEmail }}
            </p>

            <div
              v-if="user.value?.roles?.length"
              class="mt-2 flex flex-wrap gap-1"
            >
              <span
                v-for="role in user.value.roles"
                :key="role"
                class="rounded-md bg-blue-50 px-2 py-1 text-[11px] font-medium text-blue-600"
              >
                {{ role }}
              </span>
            </div>
          </div>

          <div class="p-2">
            <RouterLink
              to="/settings/profile"
              @click="closeProfile"
              class="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-slate-600 transition hover:bg-slate-50"
            >
              <UserRound :size="17" />
              Profil Saya
            </RouterLink>

            <RouterLink
              to="/settings"
              @click="closeProfile"
              class="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-slate-600 transition hover:bg-slate-50"
            >
              <Settings :size="17" />
              Pengaturan
            </RouterLink>

            <div class="my-2 border-t border-slate-100"></div>

            <!-- Error Logout -->
            <p
              v-if="logoutError"
              class="mb-2 rounded-lg bg-red-50 px-3 py-2 text-xs text-red-600"
            >
              {{ logoutError }}
            </p>

            <!-- Logout -->
            <button
              type="button"
              @click="handleLogout"
              :disabled="logoutLoading"
              class="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-red-600 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <LogOut :size="17" />

              {{ logoutLoading ? "Sedang keluar..." : "Keluar" }}
            </button>
          </div>
        </div>
      </div>
    </div>
  </header>
</template>