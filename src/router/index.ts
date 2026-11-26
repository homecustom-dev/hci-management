import { createRouter, createWebHistory } from "vue-router";
import api from "@/services/api";

const router = createRouter({
  history: createWebHistory(),
  routes: [
    // LOGIN
    {
      path: "/login",
      name: "login",
      component: () => import("@/views/LoginView.vue"),
      meta: { guest: true },
    },

    // DASHBOARD UTAMA
    {
      path: "/",
      name: "dashboard",
      component: () => import("@/views/dashboard/DashboardView.vue"),
      meta: { requiresAuth: true },
    },


    // HUMAN RESOURCE
// HUMAN RESOURCE
{
  path: "/hr/employees",
  name: "employees",
  component: () => import("@/views/hr/EmployeeView.vue"),
  meta: { requiresAuth: true },
},

{
  path: "/hr/employees/new",
  name: "employee-create",
  component: () => import("@/components/hr/EmployeeForm.vue"),
  meta: { requiresAuth: true },
},

{
  path: "/hr/employees/:id/edit",
  name: "employee-edit",
  component: () => import("@/components/hr/EmployeeForm.vue"),
  meta: { requiresAuth: true },
},

{
  path: "/hr/employees/:id",
  name: "employee-detail",
  component: () => import("@/views/hr/EmployeeDetailView.vue"),
  meta: { requiresAuth: true },
},

// PENEMPATAN KARYAWAN
{
  path: "/hr/placements",
  name: "employee-placements",
  component: () =>
    import("@/views/hr/EmployeePlacementView.vue"),
  meta: { requiresAuth: true },
},

{
  path: "/hr/placements/new",
  name: "employee-placement-create",
  component: () =>
    import("@/components/hr/EmployeePlacementForm.vue"),
  meta: { requiresAuth: true },
},

{
  path: "/hr/placements/:id/edit",
  name: "employee-placement-edit",
  component: () =>
    import("@/components/hr/EmployeePlacementForm.vue"),
  meta: { requiresAuth: true },
},

{
  path: "/hr/positions",
  name: "hr-positions",
  component: () => import("@/views/hr/PositionView.vue"),
  meta: { requiresAuth: true },
},
{
  path: "/hr/salary-schemes",
  name: "salary-schemes",
  component: () =>
    import("@/views/hr/SalarySchemesView.vue"),
  meta: { requiresAuth: true },
},

{
  path: "/hr/allowances",
  name: "allowances",
  component: () =>
    import("@/views/hr/AllowanceView.vue"),
  meta: { requiresAuth: true },
},







{
  path: "/hr/shifts",
  name: "shifts",
  component: () =>
    import("@/views/hr/ShiftView.vue"),
  meta: { requiresAuth: true },
},

{
  path: "/hr/schedules",
  name: "work-schedules",
  component: () =>
    import("@/views/hr/WorkScheduleView.vue"),
  meta: {
    requiresAuth: true,
  },
},

{
  path: "/hr/schedules/new",
  name: "work-schedule-create",
  component: () =>
    import(
      "@/components/hr/WorkScheduleForm.vue"
    ),
  meta: {
    requiresAuth: true,
  },
},

{
  path: "/hr/schedules/bulk",
  name: "work-schedule-bulk",
  component: () =>
    import(
      "@/components/hr/WorkScheduleBulkForm.vue"
    ),
  meta: {
    requiresAuth: true,
  },
},

{
  path: "/hr/schedules/:id/edit",
  name: "work-schedule-edit",
  component: () =>
    import(
      "@/components/hr/WorkScheduleForm.vue"
    ),
  meta: {
    requiresAuth: true,
  },
},

{
  path: "/hr/attendance",
  name: "attendance",
  component: () =>
    import("@/views/hr/AttendanceView.vue"),
  meta: { requiresAuth: true },
},
{
  path: "/hr/attendance/new",
  name: "attendance-create",
  component: () =>
    import("@/components/hr/AttendanceForm.vue"),
  meta: { requiresAuth: true },
},
{
  path: "/hr/attendance/monitoring",
  name: "attendance-monitoring",
  component: () =>
    import("@/views/hr/AttendanceMonitoringView.vue"),
  meta: { requiresAuth: true },
},
{
  path: "/hr/attendance/requests",
  name: "attendance-requests",
  component: () =>
    import("@/views/hr/AttendanceRequestView.vue"),
  meta: { requiresAuth: true },
},
{
  path: "/hr/attendance/:id/edit",
  name: "attendance-edit",
  component: () =>
    import("@/components/hr/AttendanceForm.vue"),
  meta: { requiresAuth: true },
},
{
  path: "/hr/attendance/:id",
  name: "attendance-detail",
  component: () =>
    import("@/components/hr/AttendanceDetail.vue"),
  meta: { requiresAuth: true },
},
{
  path: "/attendance/corrections",
  name: "attendance-corrections",
  component: () =>
    import("@/views/hr/AttendanceCorrectionView.vue"),
  meta: {
    requiresAuth: true,
  },
},

{
  path: "/attendance/corrections/new",
  name: "attendance-correction-create",
  component: () =>
    import("@/components/hr/AttendanceCorrectionForm.vue"),
  meta: {
    requiresAuth: true,
  },
},

{
  path: "/attendance/corrections/:id/edit",
  name: "attendance-correction-edit",
  component: () =>
    import("@/components/hr/AttendanceCorrectionForm.vue"),
  meta: {
    requiresAuth: true,
  },
},

{
  path: "/attendance/recap",
  name: "attendance-recap",
  component: () =>
    import("@/views/hr/AttendanceRecapView.vue"),
  meta: {
    requiresAuth: true,
  },
},


{
  path: "/payroll/periods",
  name: "payroll-periods",
  component: () =>
    import("@/views/payroll/PayrollPeriodView.vue"),
  meta: {
    requiresAuth: true,
  },
},
{
  path: "/payroll",
  name: "payroll",
  component: () => import("@/views/payroll/PayrollView.vue"),
  meta: { requiresAuth: true },
},
{
  path: "/finance/payroll-deductions",
  name: "finance-payroll-deductions",
  component: () =>
    import("@/views/finance/PayrollDeductionView.vue"),
  meta: { requiresAuth: true },
},
{
  path: "/finance/cash-advances",
  name: "finance.cash-advances",
  component: () =>
    import("@/views/finance/CashAdvanceView.vue"),
},
{
  path: "/payroll/items",
  name: "payroll-items",
  component: () => import("@/views/payroll/PayrollItemView.vue"),
  meta: { requiresAuth: true },
},
{
  path: "/payroll/settings",
  name: "payroll-settings",
  component: () => import("@/views/payroll/PayrollSettingView.vue"),
  meta: { requiresAuth: true },
},
    // FINANCE
    {
      path: "/finance/dashboard",
      name: "finance-dashboard",
      component: () => import("@/views/dashboard/FinanceDashboardView.vue"),
      meta: { requiresAuth: true },
    },
    {
  path: "/finance/accounts",
  name: "finance-accounts",
  component: () =>
    import("@/views/finance/FinanceAccountView.vue"),
},
    {
      path: "/finance/cashflow",
      name: "finance-cashflow",
      component: () =>
        import("@/views/finance/FinanceCashflowView.vue"),
      meta: { requiresAuth: true },
    },
    {
      path: "/finance/payroll",
      name: "finance-payroll",
      component: () =>
        import("@/views/finance/FinancePayrollView.vue"),
      meta: { requiresAuth: true },
    },
    {
      path: "/finance/reports",
      name: "finance-reports",
      component: () =>
        import("@/views/finance/FinanceReportsView.vue"),
      meta: { requiresAuth: true },
    },
    {
      path: "/finance/categories",
      name: "finance-categories",
      component: () =>
        import("@/views/finance/FinanceCategoriesView.vue"),
      meta: { requiresAuth: true },
    },

    // ADMIN AREA
    {
      path: "/admin-area/master-area",
      name: "master-area",
      component: () => import("@/views/organization/MasterAreaView.vue"),
      meta: { requiresAuth: true },
    },
    {
      path: "/admin-area/master-cabang",
      name: "master-branch",
      component: () => import("@/views/organization/MasterBranchView.vue"),
      meta: { requiresAuth: true },
    },
{
  path: "/admin-area/overview-organisasi",
  name: "overview-organisasi",
  component: () =>
    import("@/views/organization/OverviewOrganisasiView.vue"),
  meta: { requiresAuth: true },
},


{
  path: "/admin-area/mapping",
  name: "mapping",
  component: () =>
    import("@/views/organization/MappingBranch.vue"),
  meta: { requiresAuth: true },
},
{
  path: "/admin-area/reports",
  name: "reports",
  component: () =>
    import("@/views/organization/Reports.vue"),
  meta: { requiresAuth: true },
},

{
  path: "/hr/lokasi-absensi",
  name: "attendance-locations",
  component: () =>
    import("@/views/hr/AttendanceLocationsView.vue"),
  meta: { requiresAuth: true },
},


    // E-COMMERCE MANAGEMENT
    {
      path: "/ecommerce/dashboard",
      name: "ecommerce-dashboard",
      component: () =>
        import("@/views/ecommerce/EcommerceDashboardView.vue"),
      meta: { requiresAuth: true },
    },
    {
  path: "/ecommerce/categories",
  name: "ecommerce-product-categories",
  component: () =>
    import("@/views/ecommerce/EcommerceProductCategoriesView.vue"),
  meta: { requiresAuth: true },
},

{
  path: "/ecommerce/products",
  name: "ecommerce-products",
  component: () =>
    import("@/views/ecommerce/EcommerceProductsView.vue"),
  meta: { requiresAuth: true },
},
    {
      path: "/ecommerce/stores",
      name: "ecommerce-stores",
      component: () =>
        import("@/views/ecommerce/EcommerceStoresView.vue"),
      meta: { requiresAuth: true },
    },
    {
      path: "/ecommerce/reports",
      name: "ecommerce-reports",
      component: () =>
        import("@/views/ecommerce/EcommerceDailyReportsView.vue"),
      meta: { requiresAuth: true },
    },
    {
  path: "/ecommerce/import-orders",
  name: "ecommerce-import-orders",
  component: () =>
    import("@/views/ecommerce/ImportOrdersView.vue"),
  meta: { requiresAuth: true },
},
{
  path: '/ecommerce/import-resi',
  name: 'ecommerce-import-resi',
  component: () =>
    import('@/views/ecommerce/ImportResiView.vue'),
  meta: {
    requiresAuth: true,
  },
},
{
  path: "/ecommerce/orders",
  name: "ecommerce-orders",
  component: () =>
    import("@/views/ecommerce/EcommerceOrdersView.vue"),
  meta: { requiresAuth: true },
},
    // INVENTORY
    {
      path: "/inventory",
      name: "inventory-dashboard",
      component: () =>
        import("@/views/dashboard/DashboardInventoryView.vue"),
      meta: { requiresAuth: true },
    },
    {
      path: "/inventory/locations",
      name: "inventory-locations",
      component: () =>
        import("@/views/inventory/InventoryLocationsView.vue"),
      meta: { requiresAuth: true },
    },
    {
      path: "/inventory/products",
      name: "inventory-products",
      component: () =>
        import("@/views/inventory/InventoryProductsView.vue"),
      meta: { requiresAuth: true },
    },
    {
      path: "/inventory/stocks",
      name: "inventory-stocks",
      component: () =>
        import("@/views/inventory/InventoryStocksView.vue"),
      meta: { requiresAuth: true },
    },
    {
      path: "/inventory/transactions",
      name: "inventory-transactions",
      component: () =>
        import("@/views/inventory/InventoryTransactionsView.vue"),
      meta: { requiresAuth: true },
    },
    {
      path: "/inventory/stock-opnames",
      name: "inventory-stock-opnames",
      component: () =>
        import("@/views/inventory/StockOpnameView.vue"),
      meta: { requiresAuth: true },
    },
    {
      path: "/inventory/reports",
      name: "inventory-reports",
      component: () =>
        import("@/views/inventory/InventoryReportsView.vue"),
      meta: { requiresAuth: true },
    },

    // USER MANAGEMENT
    {
      path: "/users",
      name: "user-management",
      component: () =>
        import("@/views/users/UserManagementView.vue"),
      meta: { requiresAuth: true },
    },

    // HALAMAN TIDAK DITEMUKAN
    {
      path: "/:pathMatch(.*)*",
      redirect: "/",
    },
  ],
});

// AUTHENTICATION GUARD
router.beforeEach(async (to) => {
  // Halaman login
  if (to.meta.guest) {
    return true;
  }

  // Halaman publik
  if (!to.meta.requiresAuth) {
    return true;
  }

  try {
    // Base URL sudah berisi /api
    // Jadi cukup panggil /me
    await api.get("/me");

    return true;
  } catch (error) {
    console.error("Authentication check failed:", error);

    return {
      name: "login",
      query: { redirect: to.fullPath },
    };
  }
});

export default router;
