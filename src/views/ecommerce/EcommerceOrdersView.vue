<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import {
  Search,
  RefreshCw,
  Eye,
  Trash2,
  ShoppingBag,
  Clock3,
  CheckCircle2,
  Factory,
  X,
} from 'lucide-vue-next'
import api from '@/services/api'

interface Order {
  id: number
  order_number: string
  marketplace: string
  store_name?: string | null
  customer_name?: string | null
  customer_phone?: string | null
  customer_address?: string | null
  product_name?: string | null
  product_sku?: string | null
  qty: number
  price: string | number
  total_price: string | number
  courier?: string | null
  resi?: string | null
  order_status: string
  production_status: string
  notes?: string | null
  ordered_at?: string | null
  imported_at?: string | null
  created_at?: string
}

interface Pagination {
  current_page: number
  last_page: number
  per_page: number
  total: number
}

const orders = ref<Order[]>([])
const loading = ref(false)
const errorMessage = ref('')

const search = ref('')
const marketplace = ref('')
const status = ref('')

const currentPage = ref(1)

const pagination = ref<Pagination>({
  current_page: 1,
  last_page: 1,
  per_page: 20,
  total: 0,
})

const selectedOrder = ref<Order | null>(null)
const showDetail = ref(false)

const marketplaceOptions = [
  {
    value: '',
    label: 'Semua Marketplace',
  },
  {
    value: 'shopee',
    label: 'Shopee',
  },
  {
    value: 'tiktok_shop',
    label: 'TikTok Shop',
  },
  {
    value: 'tokopedia',
    label: 'Tokopedia',
  },
  {
    value: 'lazada',
    label: 'Lazada',
  },
]

const statusOptions = [
  {
    value: '',
    label: 'Semua Status',
  },
  {
    value: 'menunggu_desain',
    label: 'Menunggu Desain',
  },
  {
    value: 'proses_desain',
    label: 'Proses Desain',
  },
  {
    value: 'menunggu_produksi',
    label: 'Menunggu Produksi',
  },
  {
    value: 'proses_produksi',
    label: 'Proses Produksi',
  },
  {
    value: 'selesai',
    label: 'Selesai',
  },
]

const summary = computed(() => {
  const total = pagination.value.total

  const menungguDesain = orders.value.filter(
    (order) =>
      order.order_status === 'menunggu_desain'
  ).length

  const prosesProduksi = orders.value.filter(
    (order) =>
      order.order_status === 'proses_produksi'
  ).length

  const selesai = orders.value.filter(
    (order) =>
      order.order_status === 'selesai'
  ).length

  return {
    total,
    menungguDesain,
    prosesProduksi,
    selesai,
  }
})

function marketplaceLabel(value: string) {
  const item = marketplaceOptions.find(
    (option) => option.value === value
  )

  return item?.label || value
}

function statusLabel(value: string) {
  const item = statusOptions.find(
    (option) => option.value === value
  )

  return item?.label || value
}

function statusClass(value: string) {
  switch (value) {
    case 'menunggu_desain':
      return 'bg-amber-100 text-amber-700'

    case 'proses_desain':
      return 'bg-blue-100 text-blue-700'

    case 'menunggu_produksi':
      return 'bg-purple-100 text-purple-700'

    case 'proses_produksi':
      return 'bg-orange-100 text-orange-700'

    case 'selesai':
      return 'bg-emerald-100 text-emerald-700'

    default:
      return 'bg-slate-100 text-slate-700'
  }
}

/**
 * Format harga IDR
 *
 * Contoh:
 * 53.50  -> Rp53.500
 * 100    -> Rp100.000
 * 750    -> Rp750.000
 * 1500   -> Rp1.500.000
 *
 * Digunakan karena data marketplace yang masuk
 * menggunakan satuan ribuan.
 */
function formatPrice(value: string | number) {
  if (
    value === null ||
    value === undefined ||
    value === ''
  ) {
    return 'Rp0'
  }

  const number = Number(value)

  if (Number.isNaN(number)) {
    return 'Rp0'
  }

  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(number)
}
function formatDate(value?: string | null) {
  if (!value) {
    return '-'
  }

  const date = new Date(value)

  if (Number.isNaN(date.getTime())) {
    return value
  }

  return date.toLocaleDateString('id-ID', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  })
}

async function loadOrders(page = 1) {
  loading.value = true
  errorMessage.value = ''

  try {
    const response = await api.get(
      '/ecommerce/orders',
      {
        params: {
          page,
          per_page: 20,
          search:
            search.value || undefined,
          marketplace:
            marketplace.value || undefined,
          status:
            status.value || undefined,
        },
      }
    )

    console.log(
      '[ORDERS RESPONSE]',
      response.data
    )

    const data = response.data?.data

    orders.value = data?.data || []

    pagination.value = {
      current_page:
        data?.current_page || 1,

      last_page:
        data?.last_page || 1,

      per_page:
        data?.per_page || 20,

      total:
        data?.total || 0,
    }

    currentPage.value =
      pagination.value.current_page
  } catch (error: any) {
    console.error(
      '[ORDERS ERROR]',
      error
    )

    errorMessage.value =
      error?.response?.data?.message ||
      'Gagal memuat data pesanan.'
  } finally {
    loading.value = false
  }
}

function searchOrders() {
  currentPage.value = 1

  loadOrders(1)
}

function resetFilter() {
  search.value = ''
  marketplace.value = ''
  status.value = ''

  currentPage.value = 1

  loadOrders(1)
}

function goToPage(page: number) {
  if (
    page < 1 ||
    page > pagination.value.last_page ||
    page === currentPage.value
  ) {
    return
  }

  loadOrders(page)
}

function openDetail(order: Order) {
  selectedOrder.value = order
  showDetail.value = true
}

function closeDetail() {
  selectedOrder.value = null
  showDetail.value = false
}

async function deleteOrder(order: Order) {
  const confirmed = window.confirm(
    `Hapus pesanan ${order.order_number}?`
  )

  if (!confirmed) {
    return
  }

  try {
    await api.delete(
      `/ecommerce/orders/${order.id}`
    )

    await loadOrders(currentPage.value)

    if (
      selectedOrder.value?.id ===
      order.id
    ) {
      closeDetail()
    }
  } catch (error: any) {
    console.error(
      '[DELETE ORDER ERROR]',
      error
    )

    window.alert(
      error?.response?.data?.message ||
        'Pesanan gagal dihapus.'
    )
  }
}

onMounted(() => {
  loadOrders()
})
</script>

<template>
  <div class="space-y-6">

    <!-- HEADER -->
    <div
      class="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between"
    >
      <div>
        <h1
          class="text-2xl font-bold text-slate-900"
        >
          Pesanan
        </h1>

        <p
          class="mt-1 text-sm text-slate-500"
        >
          Kelola seluruh pesanan marketplace
          yang masuk ke Home Custom Indonesia.
        </p>
      </div>

      <button
        type="button"
        class="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 shadow-sm transition hover:bg-slate-50"
        :disabled="loading"
        @click="loadOrders(currentPage)"
      >
        <RefreshCw
          :size="16"
          :class="{
            'animate-spin': loading,
          }"
        />

        Refresh
      </button>
    </div>

    <!-- ERROR -->
    <div
      v-if="errorMessage"
      class="flex items-center gap-3 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
    >
      <span>
        {{ errorMessage }}
      </span>
    </div>

    <!-- SUMMARY -->
    <div
      class="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
    >

      <!-- TOTAL -->
      <div
        class="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
      >
        <div
          class="flex items-center justify-between"
        >
          <div>
            <p
              class="text-sm text-slate-500"
            >
              Total Pesanan
            </p>

            <p
              class="mt-2 text-2xl font-bold text-slate-900"
            >
              {{ summary.total }}
            </p>
          </div>

          <div
            class="flex h-11 w-11 items-center justify-center rounded-lg bg-blue-50 text-blue-600"
          >
            <ShoppingBag :size="21" />
          </div>
        </div>
      </div>

      <!-- MENUNGGU DESAIN -->
      <div
        class="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
      >
        <div
          class="flex items-center justify-between"
        >
          <div>
            <p
              class="text-sm text-slate-500"
            >
              Menunggu Desain
            </p>

            <p
              class="mt-2 text-2xl font-bold text-slate-900"
            >
              {{ summary.menungguDesain }}
            </p>
          </div>

          <div
            class="flex h-11 w-11 items-center justify-center rounded-lg bg-amber-50 text-amber-600"
          >
            <Clock3 :size="21" />
          </div>
        </div>
      </div>

      <!-- PRODUKSI -->
      <div
        class="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
      >
        <div
          class="flex items-center justify-between"
        >
          <div>
            <p
              class="text-sm text-slate-500"
            >
              Proses Produksi
            </p>

            <p
              class="mt-2 text-2xl font-bold text-slate-900"
            >
              {{ summary.prosesProduksi }}
            </p>
          </div>

          <div
            class="flex h-11 w-11 items-center justify-center rounded-lg bg-orange-50 text-orange-600"
          >
            <Factory :size="21" />
          </div>
        </div>
      </div>

      <!-- SELESAI -->
      <div
        class="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
      >
        <div
          class="flex items-center justify-between"
        >
          <div>
            <p
              class="text-sm text-slate-500"
            >
              Selesai
            </p>

            <p
              class="mt-2 text-2xl font-bold text-slate-900"
            >
              {{ summary.selesai }}
            </p>
          </div>

          <div
            class="flex h-11 w-11 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600"
          >
            <CheckCircle2 :size="21" />
          </div>
        </div>
      </div>

    </div>

    <!-- FILTER -->
    <div
      class="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
    >
      <div
        class="grid grid-cols-1 gap-3 lg:grid-cols-[1fr_220px_220px_auto_auto]"
      >

        <!-- SEARCH -->
        <div class="relative">
          <Search
            :size="18"
            class="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
          />

          <input
            v-model="search"
            type="text"
            placeholder="Cari nomor pesanan, customer, produk..."
            class="w-full rounded-lg border border-slate-200 py-2.5 pl-10 pr-3 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            @keyup.enter="searchOrders"
          />
        </div>

        <!-- MARKETPLACE -->
        <select
          v-model="marketplace"
          class="rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
        >
          <option
            v-for="item in marketplaceOptions"
            :key="item.value"
            :value="item.value"
          >
            {{ item.label }}
          </option>
        </select>

        <!-- STATUS -->
        <select
          v-model="status"
          class="rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
        >
          <option
            v-for="item in statusOptions"
            :key="item.value"
            :value="item.value"
          >
            {{ item.label }}
          </option>
        </select>

        <!-- CARI -->
        <button
          type="button"
          class="rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-blue-700"
          @click="searchOrders"
        >
          Cari
        </button>

        <!-- RESET -->
        <button
          type="button"
          class="rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
          @click="resetFilter"
        >
          Reset
        </button>

      </div>
    </div>

    <!-- TABLE -->
    <div
      class="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm"
    >

      <!-- TABLE HEADER -->
      <div
        class="flex items-center justify-between border-b border-slate-200 px-5 py-4"
      >
        <div>
          <h2
            class="font-semibold text-slate-900"
          >
            Daftar Pesanan
          </h2>

          <p
            class="mt-1 text-xs text-slate-500"
          >
            Menampilkan
            {{ orders.length }}
            dari
            {{ pagination.total }}
            pesanan.
          </p>
        </div>
      </div>

      <!-- LOADING -->
      <div
        v-if="loading"
        class="flex min-h-[250px] items-center justify-center"
      >
        <div class="text-center">

          <RefreshCw
            :size="28"
            class="mx-auto animate-spin text-blue-600"
          />

          <p
            class="mt-3 text-sm text-slate-500"
          >
            Memuat data pesanan...
          </p>

        </div>
      </div>

      <!-- EMPTY -->
      <div
        v-else-if="orders.length === 0"
        class="flex min-h-[250px] items-center justify-center"
      >
        <div class="text-center">

          <ShoppingBag
            :size="40"
            class="mx-auto text-slate-300"
          />

          <p
            class="mt-3 font-medium text-slate-700"
          >
            Belum ada pesanan
          </p>

          <p
            class="mt-1 text-sm text-slate-500"
          >
            Pesanan yang berhasil diimport
            akan muncul di sini.
          </p>

        </div>
      </div>

      <!-- DATA -->
      <div
        v-else
        class="overflow-x-auto"
      >
        <table
          class="min-w-full text-sm"
        >

          <thead>
            <tr
              class="border-b border-slate-200 bg-slate-50 text-left text-xs font-semibold uppercase tracking-wide text-slate-500"
            >
              <th class="px-5 py-3">
                Pesanan
              </th>

              <th class="px-5 py-3">
                Marketplace
              </th>

              <th class="px-5 py-3">
                Customer
              </th>

              <th class="px-5 py-3">
                Produk
              </th>

              <th class="px-5 py-3 text-center">
                Qty
              </th>

              <th class="px-5 py-3">
                Total
              </th>

              <th class="px-5 py-3">
                Status
              </th>

              <th class="px-5 py-3 text-right">
                Aksi
              </th>
            </tr>
          </thead>

          <tbody
            class="divide-y divide-slate-100"
          >

            <tr
              v-for="order in orders"
              :key="order.id"
              class="transition hover:bg-slate-50"
            >

              <!-- ORDER -->
              <td class="px-5 py-4">
                <p
                  class="font-semibold text-slate-900"
                >
                  {{ order.order_number }}
                </p>

                <p
                  class="mt-1 text-xs text-slate-400"
                >
                  {{ formatDate(order.ordered_at) }}
                </p>
              </td>

              <!-- MARKETPLACE -->
              <td class="px-5 py-4">
                <span
                  class="inline-flex rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700"
                >
                  {{
                    marketplaceLabel(
                      order.marketplace
                    )
                  }}
                </span>
              </td>

              <!-- CUSTOMER -->
              <td class="px-5 py-4">
                <p
                  class="font-medium text-slate-800"
                >
                  {{
                    order.customer_name ||
                    '-'
                  }}
                </p>

                <p
                  v-if="order.customer_phone"
                  class="mt-1 text-xs text-slate-400"
                >
                  {{ order.customer_phone }}
                </p>
              </td>

              <!-- PRODUCT -->
              <td
                class="max-w-[260px] px-5 py-4"
              >
                <p
                  class="truncate font-medium text-slate-800"
                  :title="
                    order.product_name || ''
                  "
                >
                  {{
                    order.product_name ||
                    '-'
                  }}
                </p>

                <p
                  v-if="order.product_sku"
                  class="mt-1 text-xs text-slate-400"
                >
                  SKU:
                  {{ order.product_sku }}
                </p>
              </td>

              <!-- QTY -->
              <td
                class="px-5 py-4 text-center font-semibold text-slate-700"
              >
                {{ order.qty }}
              </td>

              <!-- TOTAL -->
              <td class="px-5 py-4">
                <p
                  class="font-semibold text-slate-800"
                >
                  {{
                    formatPrice(
                      order.total_price
                    )
                  }}
                </p>
              </td>

              <!-- STATUS -->
              <td class="px-5 py-4">
                <span
                  class="inline-flex whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold"
                  :class="
                    statusClass(
                      order.order_status
                    )
                  "
                >
                  {{
                    statusLabel(
                      order.order_status
                    )
                  }}
                </span>
              </td>

              <!-- ACTION -->
              <td class="px-5 py-4">
                <div
                  class="flex justify-end gap-2"
                >

                  <button
                    type="button"
                    class="rounded-lg border border-slate-200 p-2 text-slate-600 transition hover:border-blue-200 hover:bg-blue-50 hover:text-blue-600"
                    title="Lihat detail"
                    @click="
                      openDetail(order)
                    "
                  >
                    <Eye :size="16" />
                  </button>

                  <button
                    type="button"
                    class="rounded-lg border border-red-200 p-2 text-red-500 transition hover:bg-red-50"
                    title="Hapus"
                    @click="
                      deleteOrder(order)
                    "
                  >
                    <Trash2 :size="16" />
                  </button>

                </div>
              </td>

            </tr>

          </tbody>
        </table>
      </div>

      <!-- PAGINATION -->
      <div
        v-if="
          pagination.last_page > 1
        "
        class="flex flex-col gap-3 border-t border-slate-200 px-5 py-4 sm:flex-row sm:items-center sm:justify-between"
      >

        <p
          class="text-xs text-slate-500"
        >
          Halaman
          {{ pagination.current_page }}
          dari
          {{ pagination.last_page }}
        </p>

        <div
          class="flex items-center gap-2"
        >

          <button
            type="button"
            class="rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-slate-700 disabled:cursor-not-allowed disabled:opacity-40"
            :disabled="
              currentPage === 1
            "
            @click="
              goToPage(
                currentPage - 1
              )
            "
          >
            Sebelumnya
          </button>

          <button
            v-for="page in pagination.last_page"
            :key="page"
            type="button"
            class="min-w-9 rounded-lg border px-3 py-2 text-xs font-medium transition"
            :class="
              page === currentPage
                ? 'border-blue-600 bg-blue-600 text-white'
                : 'border-slate-200 text-slate-700 hover:bg-slate-50'
            "
            @click="
              goToPage(page)
            "
          >
            {{ page }}
          </button>

          <button
            type="button"
            class="rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-slate-700 disabled:cursor-not-allowed disabled:opacity-40"
            :disabled="
              currentPage ===
              pagination.last_page
            "
            @click="
              goToPage(
                currentPage + 1
              )
            "
          >
            Berikutnya
          </button>

        </div>
      </div>

    </div>

    <!-- DETAIL MODAL -->
    <div
      v-if="
        showDetail &&
        selectedOrder
      "
      class="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
      @click.self="closeDetail"
    >

      <div
        class="max-h-[90vh] w-full max-w-3xl overflow-hidden rounded-2xl bg-white shadow-2xl"
      >

        <!-- MODAL HEADER -->
        <div
          class="flex items-center justify-between border-b border-slate-200 px-6 py-4"
        >
          <div>

            <h3
              class="text-lg font-bold text-slate-900"
            >
              Detail Pesanan
            </h3>

            <p
              class="mt-1 text-sm text-slate-500"
            >
              {{
                selectedOrder.order_number
              }}
            </p>

          </div>

          <button
            type="button"
            class="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            @click="closeDetail"
          >
            <X :size="20" />
          </button>

        </div>

        <!-- MODAL BODY -->
        <div
          class="max-h-[calc(90vh-80px)] overflow-y-auto p-6"
        >

          <div
            class="grid grid-cols-1 gap-6 md:grid-cols-2"
          >

            <!-- CUSTOMER -->
            <div>

              <p
                class="text-xs font-semibold uppercase text-slate-400"
              >
                Customer
              </p>

              <p
                class="mt-2 font-semibold text-slate-900"
              >
                {{
                  selectedOrder.customer_name ||
                  '-'
                }}
              </p>

              <p
                class="mt-1 text-sm text-slate-500"
              >
                {{
                  selectedOrder.customer_phone ||
                  '-'
                }}
              </p>

              <p
                class="mt-2 text-sm text-slate-500"
              >
                {{
                  selectedOrder.customer_address ||
                  '-'
                }}
              </p>

            </div>

            <!-- MARKETPLACE -->
            <div>

              <p
                class="text-xs font-semibold uppercase text-slate-400"
              >
                Marketplace
              </p>

              <p
                class="mt-2 font-semibold text-slate-900"
              >
                {{
                  marketplaceLabel(
                    selectedOrder.marketplace
                  )
                }}
              </p>

              <p
                class="mt-1 text-sm text-slate-500"
              >
                Toko:
                {{
                  selectedOrder.store_name ||
                  '-'
                }}
              </p>

            </div>

            <!-- PRODUCT -->
            <div
              class="rounded-xl bg-slate-50 p-4 md:col-span-2"
            >

              <p
                class="text-xs font-semibold uppercase text-slate-400"
              >
                Produk
              </p>

              <p
                class="mt-2 font-semibold text-slate-900"
              >
                {{
                  selectedOrder.product_name ||
                  '-'
                }}
              </p>

              <div
                class="mt-3 grid grid-cols-2 gap-4 md:grid-cols-4"
              >

                <!-- SKU -->
                <div>

                  <p
                    class="text-xs text-slate-400"
                  >
                    SKU
                  </p>

                  <p
                    class="mt-1 text-sm font-medium"
                  >
                    {{
                      selectedOrder.product_sku ||
                      '-'
                    }}
                  </p>

                </div>

                <!-- QTY -->
                <div>

                  <p
                    class="text-xs text-slate-400"
                  >
                    Qty
                  </p>

                  <p
                    class="mt-1 text-sm font-medium"
                  >
                    {{
                      selectedOrder.qty
                    }}
                  </p>

                </div>

                <!-- PRICE -->
                <div>

                  <p
                    class="text-xs text-slate-400"
                  >
                    Harga
                  </p>

                  <p
                    class="mt-1 text-sm font-medium"
                  >
                    {{
                      formatPrice(
                        selectedOrder.price
                      )
                    }}
                  </p>

                </div>

                <!-- TOTAL -->
                <div>

                  <p
                    class="text-xs text-slate-400"
                  >
                    Total
                  </p>

                  <p
                    class="mt-1 text-sm font-semibold text-blue-600"
                  >
                    {{
                      formatPrice(
                        selectedOrder.total_price
                      )
                    }}
                  </p>

                </div>

              </div>

            </div>

            <!-- STATUS -->
            <div>

              <p
                class="text-xs font-semibold uppercase text-slate-400"
              >
                Status Pesanan
              </p>

              <span
                class="mt-2 inline-flex rounded-full px-3 py-1 text-xs font-semibold"
                :class="
                  statusClass(
                    selectedOrder.order_status
                  )
                "
              >
                {{
                  statusLabel(
                    selectedOrder.order_status
                  )
                }}
              </span>

            </div>

            <!-- SHIPPING -->
            <div>

              <p
                class="text-xs font-semibold uppercase text-slate-400"
              >
                Pengiriman
              </p>

              <p
                class="mt-2 text-sm text-slate-700"
              >
                Kurir:

                <span
                  class="font-medium"
                >
                  {{
                    selectedOrder.courier ||
                    '-'
                  }}
                </span>
              </p>

              <p
                class="mt-1 text-sm text-slate-700"
              >
                Resi:

                <span
                  class="font-medium"
                >
                  {{
                    selectedOrder.resi ||
                    '-'
                  }}
                </span>
              </p>

            </div>

            <!-- NOTES -->
            <div
              v-if="
                selectedOrder.notes
              "
              class="md:col-span-2"
            >

              <p
                class="text-xs font-semibold uppercase text-slate-400"
              >
                Catatan
              </p>

              <div
                class="mt-2 rounded-lg bg-amber-50 p-3 text-sm text-amber-800"
              >
                {{
                  selectedOrder.notes
                }}
              </div>

            </div>

          </div>

        </div>

      </div>

    </div>

  </div>
</template>