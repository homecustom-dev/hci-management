<script setup lang="ts">
import { ref, computed, watch } from "vue";
import { useRoute } from "vue-router";

import {
  LayoutDashboard,
  Users,
  Wallet,
  WalletCards,
  Map,
  Package,
  Settings,
  ChevronDown,
  ChevronRight,
  UserPlus,
  X,
  BriefcaseBusiness,
  Warehouse,
  Boxes,
  ClipboardList,
  Store,
  ChartNoAxesCombined,
  FileText,
  MapPin,
  Building2,
  Network,
  Tags,
  CalendarCheck,
  Receipt,
  HandCoins,
  Banknote,
  FileSpreadsheet,
  Truck,
  ClipboardCheck,
  SlidersHorizontal,
  PackageOpen,
  UserCog,
  ShieldCheck,
  CalendarDays,
  UserRoundCheck,
  Clock,
  CircleDollarSign,
  Landmark,
  ArrowLeftRight,
  PackageCheck,
  Activity,
  ShoppingBag,
  BoxesIcon,
  BadgeDollarSign,
  Route,
} from "lucide-vue-next";

defineProps<{
  mobileOpen: boolean;
}>();

const emit = defineEmits<{
  (e: "close"): void;
}>();

const route = useRoute();

/*
|--------------------------------------------------------------------------
| MENU STATE
|--------------------------------------------------------------------------
*/

const organizationOpen = ref(false);
const ecommerceOpen = ref(false);
const hrOpen = ref(false);
const attendanceOpen = ref(false);
const payrollOpen = ref(false);
const financeOpen = ref(false);
const inventoryOpen = ref(false);
const reportsOpen = ref(false);

/*
|--------------------------------------------------------------------------
| ACTIVE MENU
|--------------------------------------------------------------------------
*/

const isOrganizationActive = computed(() =>
  route.path.startsWith("/admin-area")
);

const isEcommerceActive = computed(() =>
  route.path.startsWith("/ecommerce")
);

const isHrActive = computed(() =>
  route.path.startsWith("/hr")
);

const isAttendanceActive = computed(() =>
  route.path.startsWith("/attendance") ||
  route.path === "/hr/attendance" ||
  route.path.startsWith("/hr/attendance/") ||
  route.path === "/hr/lokasi-absensi" ||
  route.path.startsWith("/hr/lokasi-absensi/")
);

const isPayrollActive = computed(() =>
  route.path.startsWith("/payroll") ||
  route.path === "/hr/payroll" ||
  route.path.startsWith("/finance/payroll")
);

const isFinanceActive = computed(() =>
  route.path.startsWith("/finance")
);

const isInventoryActive = computed(() =>
  route.path.startsWith("/inventory")
);

const isReportsActive = computed(() =>
  route.path.startsWith("/reports") ||
  route.path.startsWith("/admin-area/reports") ||
  route.path.startsWith("/finance/reports") ||
  route.path.startsWith("/inventory/reports") ||
  route.path.startsWith("/ecommerce/reports")
);

/*
|--------------------------------------------------------------------------
| AUTO OPEN MENU SESUAI ROUTE
|--------------------------------------------------------------------------
*/

watch(
  () => route.path,
  () => {
    if (isOrganizationActive.value) {
      organizationOpen.value = true;
    }

    if (isEcommerceActive.value) {
      ecommerceOpen.value = true;
    }

    if (isHrActive.value) {
      hrOpen.value = true;
    }

    if (isAttendanceActive.value) {
      attendanceOpen.value = true;
    }

    if (isPayrollActive.value) {
      payrollOpen.value = true;
    }

    if (isFinanceActive.value) {
      financeOpen.value = true;
    }

    if (isInventoryActive.value) {
      inventoryOpen.value = true;
    }

    if (isReportsActive.value) {
      reportsOpen.value = true;
    }

    emit("close");
  },
  { immediate: true }
);

/*
|--------------------------------------------------------------------------
| FUNCTIONS
|--------------------------------------------------------------------------
*/

function closeSidebar() {
  emit("close");
}

function toggleMenu(
  menu:
    | "organization"
    | "ecommerce"
    | "hr"
    | "attendance"
    | "payroll"
    | "finance"
    | "inventory"
    | "reports"
) {
  if (menu === "organization") {
    organizationOpen.value = !organizationOpen.value;
  }

  if (menu === "ecommerce") {
    ecommerceOpen.value = !ecommerceOpen.value;
  }

  if (menu === "hr") {
    hrOpen.value = !hrOpen.value;
  }

  if (menu === "attendance") {
    attendanceOpen.value = !attendanceOpen.value;
  }

  if (menu === "payroll") {
    payrollOpen.value = !payrollOpen.value;
  }

  if (menu === "finance") {
    financeOpen.value = !financeOpen.value;
  }

  if (menu === "inventory") {
    inventoryOpen.value = !inventoryOpen.value;
  }

  if (menu === "reports") {
    reportsOpen.value = !reportsOpen.value;
  }
}

function linkClass(path: string, exact = true) {
  const active = exact
    ? route.path === path
    : route.path.startsWith(path);

  return active
    ? "bg-blue-50 font-medium text-blue-700"
    : "text-slate-500 hover:bg-slate-100 hover:text-slate-800";
}
</script>

<template>
  <!-- ========================================================= -->
  <!-- MOBILE OVERLAY -->
  <!-- ========================================================= -->

  <Transition name="fade">
    <div
      v-if="mobileOpen"
      class="fixed inset-0 z-40 bg-black/50 lg:hidden"
      @click="closeSidebar"
    ></div>
  </Transition>

  <!-- ========================================================= -->
  <!-- SIDEBAR -->
  <!-- ========================================================= -->

  <Transition name="sidebar">
    <aside
      v-show="mobileOpen || true"
      class="fixed inset-y-0 left-0 z-50 flex w-72 flex-col border-r border-slate-200 bg-white transition-transform duration-300 lg:translate-x-0"
      :class="
        mobileOpen
          ? 'translate-x-0'
          : '-translate-x-full lg:translate-x-0'
      "
    >

      <!-- ===================================================== -->
      <!-- LOGO -->
      <!-- ===================================================== -->

      <div
        class="flex h-20 shrink-0 items-center justify-between border-b border-slate-100 px-6"
      >
        <div class="flex items-center gap-3">

          <div
            class="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-600 text-white"
          >
            <BriefcaseBusiness :size="23" />
          </div>

          <div>
            <h1 class="text-lg font-bold tracking-tight text-slate-800">
              HCI
            </h1>

            <p class="text-xs text-slate-500">
              Home Custom Indonesia
            </p>
          </div>

        </div>

        <button
          class="rounded-lg p-2 text-slate-500 hover:bg-slate-100 lg:hidden"
          @click="closeSidebar"
        >
          <X :size="21" />
        </button>
      </div>

      <!-- ===================================================== -->
      <!-- MENU -->
      <!-- ===================================================== -->

      <div class="flex-1 overflow-y-auto px-4 py-5">

        <!-- =================================================== -->
        <!-- MENU UTAMA -->
        <!-- =================================================== -->

        <p
          class="mb-3 px-3 text-xs font-semibold uppercase tracking-wider text-slate-400"
        >
          Menu Utama
        </p>

        <nav class="space-y-1">

          <!-- ================================================= -->
          <!-- DASHBOARD -->
          <!-- ================================================= -->

          <RouterLink
            to="/"
            class="flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium transition"
            :class="linkClass('/')"
            @click="closeSidebar"
          >
            <LayoutDashboard :size="19" />
            Dashboard
          </RouterLink>

          <!-- ================================================= -->
          <!-- ORGANISASI -->
          <!-- ================================================= -->

          <button
            @click="toggleMenu('organization')"
            class="flex w-full items-center justify-between rounded-xl px-3 py-3 text-sm font-medium transition"
            :class="
              isOrganizationActive
                ? 'bg-blue-50 text-blue-700'
                : 'text-slate-600 hover:bg-slate-100'
            "
          >
            <span class="flex items-center gap-3">
              <Map :size="19" />
              Organisasi
            </span>

            <ChevronDown
              v-if="organizationOpen"
              :size="16"
            />

            <ChevronRight
              v-else
              :size="16"
            />
          </button>

          <div
            v-if="organizationOpen"
            class="ml-5 space-y-1 border-l border-slate-200 pl-4"
          >

            <RouterLink
              to="/admin-area/overview-organisasi"
              class="flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition"
              :class="linkClass('/admin-area/overview-organisasi')"
              @click="closeSidebar"
            >
              <LayoutDashboard :size="16" />
              Overview Organisasi
            </RouterLink>

            <RouterLink
              to="/admin-area/master-area"
              class="flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition"
              :class="linkClass('/admin-area/master-area')"
              @click="closeSidebar"
            >
              <MapPin :size="16" />
              Master Area
            </RouterLink>

            <RouterLink
              to="/admin-area/master-cabang"
              class="flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition"
              :class="linkClass('/admin-area/master-cabang')"
              @click="closeSidebar"
            >
              <Building2 :size="16" />
              Master Cabang
            </RouterLink>

            <RouterLink
              to="/admin-area/mapping"
              class="flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition"
              :class="linkClass('/admin-area/mapping')"
              @click="closeSidebar"
            >
              <Network :size="16" />
              Mapping Cabang
            </RouterLink>

          </div>

          <!-- ================================================= -->
          <!-- MASTER E-COMMERCE -->
          <!-- ================================================= -->

          <button
            @click="toggleMenu('ecommerce')"
            class="flex w-full items-center justify-between rounded-xl px-3 py-3 text-sm font-medium transition"
            :class="
              isEcommerceActive
                ? 'bg-blue-50 text-blue-700'
                : 'text-slate-600 hover:bg-slate-100'
            "
          >
            <span class="flex items-center gap-3">
              <ShoppingBag :size="19" />
              Master E-Commerce
            </span>

            <ChevronDown
              v-if="ecommerceOpen"
              :size="16"
            />

            <ChevronRight
              v-else
              :size="16"
            />
          </button>

          <div
            v-if="ecommerceOpen"
            class="ml-5 space-y-1 border-l border-slate-200 pl-4"
          >

            <!-- MASTER TOKO -->

            <RouterLink
              to="/ecommerce/stores"
              class="flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition"
              :class="linkClass('/ecommerce/stores')"
              @click="closeSidebar"
            >
              <Store :size="16" />
              Master Toko
            </RouterLink>

            <!-- MASTER PRODUK -->

            <RouterLink
              to="/ecommerce/products"
              class="flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition"
              :class="linkClass('/ecommerce/products')"
              @click="closeSidebar"
            >
              <Boxes :size="16" />
              Master Produk
            </RouterLink>

            <!-- KATEGORI PRODUK -->

            <RouterLink
              to="/ecommerce/product-categories"
              class="flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition"
              :class="linkClass('/ecommerce/product-categories')"
              @click="closeSidebar"
            >
              <Tags :size="16" />
              Kategori Produk
            </RouterLink>

            <!-- MARKETPLACE -->

            <RouterLink
              to="/ecommerce/marketplaces"
              class="flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition"
              :class="linkClass('/ecommerce/marketplaces')"
              @click="closeSidebar"
            >
              <ShoppingBag :size="16" />
              Marketplace
            </RouterLink>

            <!-- KURIR -->

            <RouterLink
              to="/ecommerce/couriers"
              class="flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition"
              :class="linkClass('/ecommerce/couriers')"
              @click="closeSidebar"
            >
              <Truck :size="16" />
              Kurir
            </RouterLink>

            <!-- MAPPING PRODUK -->

            <RouterLink
              to="/ecommerce/product-mapping"
              class="flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition"
              :class="linkClass('/ecommerce/product-mapping')"
              @click="closeSidebar"
            >
              <Network :size="16" />
              Mapping Produk
            </RouterLink>

          </div>

          <!-- ================================================= -->
          <!-- HR / KARYAWAN -->
          <!-- ================================================= -->

          <button
            @click="toggleMenu('hr')"
            class="flex w-full items-center justify-between rounded-xl px-3 py-3 text-sm font-medium transition"
            :class="
              isHrActive
                ? 'bg-blue-50 text-blue-700'
                : 'text-slate-600 hover:bg-slate-100'
            "
          >
            <span class="flex items-center gap-3">
              <Users :size="19" />
              HR / Karyawan
            </span>

            <ChevronDown
              v-if="hrOpen"
              :size="16"
            />

            <ChevronRight
              v-else
              :size="16"
            />
          </button>

          <div
            v-if="hrOpen"
            class="ml-5 space-y-1 border-l border-slate-200 pl-4"
          >

            <RouterLink
              to="/hr/employees"
              class="flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition"
              :class="linkClass('/hr/employees')"
              @click="closeSidebar"
            >
              <Users :size="16" />
              Data Karyawan
            </RouterLink>

            <RouterLink
              to="/hr/employees/new"
              class="flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition"
              :class="linkClass('/hr/employees/new')"
              @click="closeSidebar"
            >
              <UserPlus :size="16" />
              Tambah Karyawan
            </RouterLink>

            <RouterLink
              to="/hr/placements"
              class="flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition"
              :class="linkClass('/hr/placements')"
              @click="closeSidebar"
            >
              <UserRoundCheck :size="16" />
              Penempatan Karyawan
            </RouterLink>

            <RouterLink
              to="/hr/positions"
              class="flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition"
              :class="linkClass('/hr/positions')"
              @click="closeSidebar"
            >
              <BriefcaseBusiness :size="16" />
              Master Jabatan
            </RouterLink>

            <RouterLink
              to="/hr/salary-schemes"
              class="flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition"
              :class="linkClass('/hr/salary-schemes')"
              @click="closeSidebar"
            >
              <Wallet :size="16" />
              Skema Gaji
            </RouterLink>

            <RouterLink
              to="/hr/allowances"
              class="flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition"
              :class="linkClass('/hr/allowances')"
              @click="closeSidebar"
            >
              <WalletCards :size="16" />
              Tunjangan
            </RouterLink>

            <RouterLink
              to="/hr/shifts"
              class="flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition"
              :class="linkClass('/hr/shifts')"
              @click="closeSidebar"
            >
              <Clock :size="16" />
              Shift
            </RouterLink>

            <RouterLink
              to="/hr/schedules"
              class="flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition"
              :class="linkClass('/hr/schedules')"
              @click="closeSidebar"
            >
              <CalendarDays :size="16" />
              Jadwal Kerja
            </RouterLink>

          </div>

          <!-- ================================================= -->
          <!-- ABSENSI -->
          <!-- ================================================= -->

          <button
            @click="toggleMenu('attendance')"
            class="flex w-full items-center justify-between rounded-xl px-3 py-3 text-sm font-medium transition"
            :class="
              isAttendanceActive
                ? 'bg-blue-50 text-blue-700'
                : 'text-slate-600 hover:bg-slate-100'
            "
          >
            <span class="flex items-center gap-3">
              <CalendarCheck :size="19" />
              Absensi
            </span>

            <ChevronDown
              v-if="attendanceOpen"
              :size="16"
            />

            <ChevronRight
              v-else
              :size="16"
            />
          </button>

          <div
            v-if="attendanceOpen"
            class="ml-5 space-y-1 border-l border-slate-200 pl-4"
          >

            <RouterLink
              to="/hr/attendance"
              class="flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition"
              :class="linkClass('/hr/attendance')"
              @click="closeSidebar"
            >
              <CalendarCheck :size="16" />
              Data Absensi
            </RouterLink>

            <RouterLink
              to="/hr/attendance/monitoring"
              class="flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition"
              :class="linkClass('/hr/attendance/monitoring')"
              @click="closeSidebar"
            >
              <Activity :size="16" />
              Monitoring Absensi
            </RouterLink>

            <RouterLink
              to="/hr/attendance/requests"
              class="flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition"
              :class="linkClass('/hr/attendance/requests')"
              @click="closeSidebar"
            >
              <ClipboardList :size="16" />
              Pengajuan Absensi
            </RouterLink>

            <RouterLink
              to="/attendance/corrections"
              class="flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition"
              :class="linkClass('/attendance/corrections')"
              @click="closeSidebar"
            >
              <ClipboardList :size="16" />
              Koreksi Absensi
            </RouterLink>

            <RouterLink
              to="/hr/lokasi-absensi"
              class="flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition"
              :class="linkClass('/hr/lokasi-absensi')"
              @click="closeSidebar"
            >
              <MapPin :size="16" />
              Lokasi Absensi
            </RouterLink>

            <RouterLink
              to="/attendance/recap"
              class="flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition"
              :class="linkClass('/attendance/recap')"
              @click="closeSidebar"
            >
              <FileSpreadsheet :size="16" />
              Rekap Absensi
            </RouterLink>

          </div>

          <!-- ================================================= -->
          <!-- PAYROLL -->
          <!-- ================================================= -->

          <button
            @click="toggleMenu('payroll')"
            class="flex w-full items-center justify-between rounded-xl px-3 py-3 text-sm font-medium transition"
            :class="
              isPayrollActive
                ? 'bg-blue-50 text-blue-700'
                : 'text-slate-600 hover:bg-slate-100'
            "
          >
            <span class="flex items-center gap-3">
              <CircleDollarSign :size="19" />
              Payroll
            </span>

            <ChevronDown
              v-if="payrollOpen"
              :size="16"
            />

            <ChevronRight
              v-else
              :size="16"
            />
          </button>

          <div
            v-if="payrollOpen"
            class="ml-5 space-y-1 border-l border-slate-200 pl-4"
          >

            <RouterLink
              to="/payroll/periods"
              class="flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition"
              :class="linkClass('/payroll/periods')"
              @click="closeSidebar"
            >
              <CalendarDays :size="16" />
              Periode Payroll
            </RouterLink>

            <RouterLink
              to="/payroll/items"
              class="flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition"
              :class="linkClass('/payroll/items')"
              @click="closeSidebar"
            >
              <Banknote :size="16" />
              Data Payroll
            </RouterLink>

            <RouterLink
              to="/payroll/recap"
              class="flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition"
              :class="linkClass('/payroll/recap')"
              @click="closeSidebar"
            >
              <FileSpreadsheet :size="16" />
              Rekap Payroll
            </RouterLink>

            <RouterLink
              to="/payroll/payments"
              class="flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition"
              :class="linkClass('/payroll/payments')"
              @click="closeSidebar"
            >
              <Landmark :size="16" />
              Pembayaran Gaji
            </RouterLink>

            <RouterLink
              to="/payroll/settings"
              class="flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition"
              :class="linkClass('/payroll/settings')"
              @click="closeSidebar"
            >
              <SlidersHorizontal :size="16" />
              Pengaturan Payroll
            </RouterLink>

          </div>

          <!-- ================================================= -->
          <!-- FINANCE -->
          <!-- ================================================= -->

          <button
            @click="toggleMenu('finance')"
            class="flex w-full items-center justify-between rounded-xl px-3 py-3 text-sm font-medium transition"
            :class="
              isFinanceActive
                ? 'bg-blue-50 text-blue-700'
                : 'text-slate-600 hover:bg-slate-100'
            "
          >
            <span class="flex items-center gap-3">
              <Wallet :size="19" />
              Finance
            </span>

            <ChevronDown
              v-if="financeOpen"
              :size="16"
            />

            <ChevronRight
              v-else
              :size="16"
            />
          </button>

          <div
            v-if="financeOpen"
            class="ml-5 space-y-1 border-l border-slate-200 pl-4"
          >

            <RouterLink
              to="/finance/dashboard"
              class="flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition"
              :class="linkClass('/finance/dashboard')"
              @click="closeSidebar"
            >
              <LayoutDashboard :size="16" />
              Dashboard Finance
            </RouterLink>

            <RouterLink
              to="/finance/accounts"
              class="flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition"
              :class="linkClass('/finance/accounts')"
              @click="closeSidebar"
            >
              <WalletCards :size="16" />
              Kas & Rekening
            </RouterLink>

            <RouterLink
              to="/finance/categories"
              class="flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition"
              :class="linkClass('/finance/categories')"
              @click="closeSidebar"
            >
              <Tags :size="16" />
              Master Kategori
            </RouterLink>

            <RouterLink
              to="/finance/cashflow"
              class="flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition"
              :class="linkClass('/finance/cashflow')"
              @click="closeSidebar"
            >
              <Wallet :size="16" />
              Kas & Pengeluaran
            </RouterLink>

            <RouterLink
              to="/finance/invoices"
              class="flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition"
              :class="linkClass('/finance/invoices')"
              @click="closeSidebar"
            >
              <Receipt :size="16" />
              Invoice
            </RouterLink>

            <RouterLink
              to="/finance/reimbursements"
              class="flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition"
              :class="linkClass('/finance/reimbursements')"
              @click="closeSidebar"
            >
              <HandCoins :size="16" />
              Reimbursement
            </RouterLink>

            <RouterLink
              to="/finance/cash-advances"
              class="flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition"
              :class="linkClass('/finance/cash-advances')"
              @click="closeSidebar"
            >
              <Banknote :size="16" />
              Kasbon
            </RouterLink>

            <RouterLink
              to="/finance/payroll-deductions"
              class="flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition"
              :class="linkClass('/finance/payroll-deductions')"
              @click="closeSidebar"
            >
              <CircleDollarSign :size="16" />
              Potongan Payroll
            </RouterLink>

            <RouterLink
              to="/finance/transport"
              class="flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition"
              :class="linkClass('/finance/transport')"
              @click="closeSidebar"
            >
              <Truck :size="16" />
              Uang Transport / Bensin
            </RouterLink>

            <RouterLink
              to="/finance/reports"
              class="flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition"
              :class="linkClass('/finance/reports')"
              @click="closeSidebar"
            >
              <FileText :size="16" />
              Laporan Finance
            </RouterLink>

          </div>

          <!-- ================================================= -->
          <!-- INVENTORY -->
          <!-- ================================================= -->

          <button
            @click="toggleMenu('inventory')"
            class="flex w-full items-center justify-between rounded-xl px-3 py-3 text-sm font-medium transition"
            :class="
              isInventoryActive
                ? 'bg-blue-50 text-blue-700'
                : 'text-slate-600 hover:bg-slate-100'
            "
          >
            <span class="flex items-center gap-3">
              <Package :size="19" />
              Inventory
            </span>

            <ChevronDown
              v-if="inventoryOpen"
              :size="16"
            />

            <ChevronRight
              v-else
              :size="16"
            />
          </button>

          <div
            v-if="inventoryOpen"
            class="ml-5 space-y-1 border-l border-slate-200 pl-4"
          >

            <RouterLink
              to="/inventory"
              class="flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition"
              :class="linkClass('/inventory')"
              @click="closeSidebar"
            >
              <LayoutDashboard :size="16" />
              Dashboard Inventory
            </RouterLink>

            <RouterLink
              to="/inventory/products"
              class="flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition"
              :class="linkClass('/inventory/products')"
              @click="closeSidebar"
            >
              <Boxes :size="16" />
              Master Barang
            </RouterLink>

            <RouterLink
              to="/inventory/categories"
              class="flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition"
              :class="linkClass('/inventory/categories')"
              @click="closeSidebar"
            >
              <Tags :size="16" />
              Kategori Barang
            </RouterLink>

            <RouterLink
              to="/inventory/locations"
              class="flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition"
              :class="linkClass('/inventory/locations')"
              @click="closeSidebar"
            >
              <Warehouse :size="16" />
              Lokasi Inventory
            </RouterLink>

            <RouterLink
              to="/inventory/stocks"
              class="flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition"
              :class="linkClass('/inventory/stocks')"
              @click="closeSidebar"
            >
              <Package :size="16" />
              Stok Barang
            </RouterLink>

            <RouterLink
              to="/inventory/transactions"
              class="flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition"
              :class="linkClass('/inventory/transactions')"
              @click="closeSidebar"
            >
              <ArrowLeftRight :size="16" />
              Mutasi Stok
            </RouterLink>

            <RouterLink
              to="/inventory/delivery-notes"
              class="flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition"
              :class="linkClass('/inventory/delivery-notes')"
              @click="closeSidebar"
            >
              <Truck :size="16" />
              Surat Jalan
            </RouterLink>

            <RouterLink
              to="/inventory/stock-opname"
              class="flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition"
              :class="linkClass('/inventory/stock-opname')"
              @click="closeSidebar"
            >
              <ClipboardCheck :size="16" />
              Stock Opname
            </RouterLink>

            <RouterLink
              to="/inventory/adjustments"
              class="flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition"
              :class="linkClass('/inventory/adjustments')"
              @click="closeSidebar"
            >
              <SlidersHorizontal :size="16" />
              Penyesuaian Stok
            </RouterLink>

            <RouterLink
              to="/inventory/opening-stock"
              class="flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition"
              :class="linkClass('/inventory/opening-stock')"
              @click="closeSidebar"
            >
              <PackageOpen :size="16" />
              Stok Awal
            </RouterLink>

          </div>

          <!-- ================================================= -->
          <!-- LAPORAN -->
          <!-- ================================================= -->

          <button
            @click="toggleMenu('reports')"
            class="flex w-full items-center justify-between rounded-xl px-3 py-3 text-sm font-medium transition"
            :class="
              isReportsActive
                ? 'bg-blue-50 text-blue-700'
                : 'text-slate-600 hover:bg-slate-100'
            "
          >
            <span class="flex items-center gap-3">
              <ChartNoAxesCombined :size="19" />
              Laporan
            </span>

            <ChevronDown
              v-if="reportsOpen"
              :size="16"
            />

            <ChevronRight
              v-else
              :size="16"
            />
          </button>

          <div
            v-if="reportsOpen"
            class="ml-5 space-y-1 border-l border-slate-200 pl-4"
          >

            <RouterLink
              to="/admin-area/reports"
              class="flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition"
              :class="linkClass('/admin-area/reports')"
              @click="closeSidebar"
            >
              <Map :size="16" />
              Laporan Area
            </RouterLink>

            <RouterLink
              to="/reports/branch"
              class="flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition"
              :class="linkClass('/reports/branch')"
              @click="closeSidebar"
            >
              <Building2 :size="16" />
              Laporan Cabang
            </RouterLink>

            <RouterLink
              to="/reports/employee"
              class="flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition"
              :class="linkClass('/reports/employee')"
              @click="closeSidebar"
            >
              <Users :size="16" />
              Laporan Karyawan
            </RouterLink>

            <RouterLink
              to="/reports/attendance"
              class="flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition"
              :class="linkClass('/reports/attendance')"
              @click="closeSidebar"
            >
              <CalendarCheck :size="16" />
              Laporan Absensi
            </RouterLink>

            <RouterLink
              to="/reports/payroll"
              class="flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition"
              :class="linkClass('/reports/payroll')"
              @click="closeSidebar"
            >
              <Banknote :size="16" />
              Laporan Payroll
            </RouterLink>

            <RouterLink
              to="/finance/reports"
              class="flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition"
              :class="linkClass('/finance/reports')"
              @click="closeSidebar"
            >
              <Wallet :size="16" />
              Laporan Finance
            </RouterLink>

            <RouterLink
              to="/inventory/reports"
              class="flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition"
              :class="linkClass('/inventory/reports')"
              @click="closeSidebar"
            >
              <Package :size="16" />
              Laporan Inventory
            </RouterLink>

            <RouterLink
              to="/ecommerce/reports"
              class="flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition"
              :class="linkClass('/ecommerce/reports')"
              @click="closeSidebar"
            >
              <ShoppingBag :size="16" />
              Laporan E-Commerce
            </RouterLink>

          </div>

        </nav>

        <!-- =================================================== -->
        <!-- PENGATURAN -->
        <!-- =================================================== -->

        <p
          class="mb-3 mt-8 px-3 text-xs font-semibold uppercase tracking-wider text-slate-400"
        >
          Pengaturan
        </p>

        <nav class="space-y-1">

          <RouterLink
            to="/users"
            class="flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium transition"
            :class="linkClass('/users')"
            @click="closeSidebar"
          >
            <UserCog :size="19" />
            User Management
          </RouterLink>

          <RouterLink
            to="/roles"
            class="flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium transition"
            :class="linkClass('/roles')"
            @click="closeSidebar"
          >
            <ShieldCheck :size="19" />
            Role & Permission
          </RouterLink>

          <RouterLink
            to="/settings/company"
            class="flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium transition"
            :class="linkClass('/settings/company')"
            @click="closeSidebar"
          >
            <Building2 :size="19" />
            Pengaturan Perusahaan
          </RouterLink>

          <RouterLink
            to="/settings"
            class="flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium transition"
            :class="linkClass('/settings')"
            @click="closeSidebar"
          >
            <Settings :size="19" />
            Pengaturan
          </RouterLink>

          <RouterLink
            to="/settings/audit-log"
            class="flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium transition"
            :class="linkClass('/settings/audit-log')"
            @click="closeSidebar"
          >
            <ClipboardList :size="19" />
            Audit Log
          </RouterLink>

        </nav>

      </div>

      <!-- ===================================================== -->
      <!-- FOOTER -->
      <!-- ===================================================== -->

      <div class="shrink-0 border-t border-slate-100 p-4">
        <p class="text-center text-xs text-slate-400">
          © 2026 Home Custom Indonesia
        </p>
      </div>

    </aside>
  </Transition>
</template>

<style scoped>
.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.25s ease;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}

.sidebar-enter-active,
.sidebar-leave-active {
  transition: transform 0.3s ease;
}
</style>