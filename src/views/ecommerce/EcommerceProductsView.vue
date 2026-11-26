<script setup lang="ts">
import { onMounted, ref } from 'vue'
import {
  getEcommerceProducts,
  createEcommerceProduct,
  updateEcommerceProduct,
  deleteEcommerceProduct,
  type EcommerceProduct,
} from '@/services/ecommerceProductService'

import {
  getProductCategories,
  type EcommerceProductCategory,
} from '@/services/ecommerceProductCategoryService'

const products = ref<EcommerceProduct[]>([])
const categories = ref<EcommerceProductCategory[]>([])

const loading = ref(false)
const saving = ref(false)

const search = ref('')
const marketplaceFilter = ref('')
const categoryFilter = ref('')

const showModal = ref(false)
const editingId = ref<number | null>(null)

const form = ref({
  category_id: null as number | null,
  store_id: null as number | null,
  marketplace: '',
  name: '',
  sku: '',
  description: '',
  status: true,
})

async function loadCategories() {
  try {
    const response = await getProductCategories({
      status: 'true',
    })

    categories.value = response.data
  } catch (error) {
    console.error(error)
  }
}

async function loadProducts() {
  loading.value = true

  try {
    const response = await getEcommerceProducts({
      search: search.value,
      marketplace: marketplaceFilter.value || undefined,
      category_id: categoryFilter.value || undefined,
    })

    products.value = response.data
  } catch (error) {
    console.error(error)

    alert('Gagal memuat produk.')
  } finally {
    loading.value = false
  }
}

function openCreate() {
  editingId.value = null

  form.value = {
    category_id: null,
    store_id: null,
    marketplace: '',
    name: '',
    sku: '',
    description: '',
    status: true,
  }

  showModal.value = true
}

function openEdit(product: EcommerceProduct) {
  editingId.value = product.id

  form.value = {
    category_id: product.category_id,
    store_id: product.store_id,
    marketplace: product.marketplace ?? '',
    name: product.name,
    sku: product.sku ?? '',
    description: product.description ?? '',
    status: product.status,
  }

  showModal.value = true
}

async function saveProduct() {
  if (!form.value.name.trim()) {
    alert('Nama produk wajib diisi.')
    return
  }

  if (!form.value.category_id) {
    alert('Jenis produk wajib dipilih.')
    return
  }

  saving.value = true

  try {
    const payload = {
      ...form.value,
      marketplace:
        form.value.marketplace || null,
      sku:
        form.value.sku.trim() || null,
      description:
        form.value.description.trim() || null,
    }

    if (editingId.value) {
      await updateEcommerceProduct(
        editingId.value,
        payload
      )
    } else {
      await createEcommerceProduct(payload)
    }

    showModal.value = false

    await loadProducts()
  } catch (error: any) {
    console.error(error)

    alert(
      error?.response?.data?.message ??
      'Gagal menyimpan produk.'
    )
  } finally {
    saving.value = false
  }
}

async function removeProduct(product: EcommerceProduct) {
  const confirmed = confirm(
    `Hapus produk "${product.name}"?`
  )

  if (!confirmed) {
    return
  }

  try {
    await deleteEcommerceProduct(product.id)

    await loadProducts()
  } catch (error: any) {
    console.error(error)

    alert(
      error?.response?.data?.message ??
      'Produk tidak dapat dihapus.'
    )
  }
}

onMounted(async () => {
  await loadCategories()
  await loadProducts()
})
</script>

<template>
  <div class="min-h-screen bg-slate-50 p-6">

    <!-- HEADER -->
    <div class="mb-6 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">

      <div>
        <h1 class="text-2xl font-bold text-slate-900">
          Master Produk Ecommerce
        </h1>

        <p class="mt-1 text-sm text-slate-500">
          Mapping produk marketplace ke jenis produk HCI.
        </p>
      </div>

      <button
        type="button"
        @click="openCreate"
        class="rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
      >
        + Tambah Produk
      </button>

    </div>

    <!-- FILTER -->
    <div class="mb-5 rounded-xl border border-slate-200 bg-white p-4">

      <div class="grid gap-3 md:grid-cols-4">

        <input
          v-model="search"
          @keyup.enter="loadProducts"
          type="text"
          placeholder="Cari nama produk / SKU..."
          class="rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-blue-500"
        />

        <select
          v-model="marketplaceFilter"
          @change="loadProducts"
          class="rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-blue-500"
        >
          <option value="">
            Semua Marketplace
          </option>

          <option value="shopee">
            Shopee
          </option>

          <option value="tiktok_shop">
            TikTok Shop
          </option>

          <option value="tokopedia">
            Tokopedia
          </option>

          <option value="lazada">
            Lazada
          </option>
        </select>

        <select
          v-model="categoryFilter"
          @change="loadProducts"
          class="rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-blue-500"
        >
          <option value="">
            Semua Jenis Produk
          </option>

          <option
            v-for="category in categories"
            :key="category.id"
            :value="category.id"
          >
            {{ category.name }}
          </option>
        </select>

        <button
          type="button"
          @click="loadProducts"
          class="rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          Cari
        </button>

      </div>

    </div>

    <!-- TABLE -->
    <div class="overflow-hidden rounded-xl border border-slate-200 bg-white">

      <div class="overflow-x-auto">

        <table class="w-full min-w-[900px] text-left text-sm">

          <thead class="border-b border-slate-200 bg-slate-50">

            <tr>

              <th class="px-5 py-4 font-semibold text-slate-600">
                #
              </th>

              <th class="px-5 py-4 font-semibold text-slate-600">
                Produk
              </th>

              <th class="px-5 py-4 font-semibold text-slate-600">
                SKU
              </th>

              <th class="px-5 py-4 font-semibold text-slate-600">
                Marketplace
              </th>

              <th class="px-5 py-4 font-semibold text-slate-600">
                Jenis Produk
              </th>

              <th class="px-5 py-4 font-semibold text-slate-600">
                Status
              </th>

              <th class="px-5 py-4 text-right font-semibold text-slate-600">
                Aksi
              </th>

            </tr>

          </thead>

          <tbody>

            <tr
              v-if="loading"
              class="border-b border-slate-100"
            >
              <td
                colspan="7"
                class="px-5 py-8 text-center text-slate-500"
              >
                Memuat data...
              </td>
            </tr>

            <tr
              v-else-if="products.length === 0"
              class="border-b border-slate-100"
            >
              <td
                colspan="7"
                class="px-5 py-8 text-center text-slate-500"
              >
                Belum ada produk.
              </td>
            </tr>

            <tr
              v-for="(product, index) in products"
              :key="product.id"
              class="border-b border-slate-100 hover:bg-slate-50"
            >

              <td class="px-5 py-4 text-slate-500">
                {{ index + 1 }}
              </td>

              <td class="px-5 py-4">

                <div class="font-semibold text-slate-900">
                  {{ product.name }}
                </div>

                <div
                  v-if="product.description"
                  class="mt-1 max-w-sm text-xs text-slate-500"
                >
                  {{ product.description }}
                </div>

              </td>

              <td class="px-5 py-4 text-slate-600">
                {{ product.sku || '-' }}
              </td>

              <td class="px-5 py-4">

                <span
                  v-if="product.marketplace"
                  class="rounded-md bg-slate-100 px-2 py-1 text-xs font-semibold uppercase text-slate-700"
                >
                  {{ product.marketplace }}
                </span>

                <span
                  v-else
                  class="text-slate-400"
                >
                  -
                </span>

              </td>

              <td class="px-5 py-4">

                <span
                  v-if="product.category"
                  class="rounded-full bg-blue-100 px-2.5 py-1 text-xs font-semibold text-blue-700"
                >
                  {{ product.category.name }}
                </span>

                <span
                  v-else
                  class="text-slate-400"
                >
                  Belum ditentukan
                </span>

              </td>

              <td class="px-5 py-4">

                <span
                  v-if="product.status"
                  class="rounded-full bg-green-100 px-2.5 py-1 text-xs font-semibold text-green-700"
                >
                  Aktif
                </span>

                <span
                  v-else
                  class="rounded-full bg-red-100 px-2.5 py-1 text-xs font-semibold text-red-700"
                >
                  Nonaktif
                </span>

              </td>

              <td class="px-5 py-4">

                <div class="flex justify-end gap-2">

                  <button
                    type="button"
                    @click="openEdit(product)"
                    class="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                  >
                    Edit
                  </button>

                  <button
                    type="button"
                    @click="removeProduct(product)"
                    class="rounded-lg border border-red-200 px-3 py-1.5 text-xs font-medium text-red-600 hover:bg-red-50"
                  >
                    Hapus
                  </button>

                </div>

              </td>

            </tr>

          </tbody>

        </table>

      </div>

    </div>

    <!-- MODAL -->
    <div
      v-if="showModal"
      class="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4"
    >

      <div class="w-full max-w-2xl rounded-xl bg-white shadow-xl">

        <div class="border-b border-slate-200 px-6 py-4">

          <h2 class="text-lg font-bold text-slate-900">
            {{ editingId ? 'Edit Produk' : 'Tambah Produk Ecommerce' }}
          </h2>

        </div>

        <div class="space-y-4 p-6">

          <div class="grid gap-4 md:grid-cols-2">

            <div class="md:col-span-2">

              <label class="mb-1.5 block text-sm font-medium text-slate-700">
                Nama Produk Marketplace
              </label>

              <input
                v-model="form.name"
                type="text"
                placeholder="Contoh: Pin Custom 44mm Full Color"
                class="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-blue-500"
              />

            </div>

            <div>

              <label class="mb-1.5 block text-sm font-medium text-slate-700">
                SKU
              </label>

              <input
                v-model="form.sku"
                type="text"
                placeholder="Contoh: PIN44-001"
                class="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-blue-500"
              />

            </div>

            <div>

              <label class="mb-1.5 block text-sm font-medium text-slate-700">
                Marketplace
              </label>

              <select
                v-model="form.marketplace"
                class="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-blue-500"
              >

                <option value="">
                  Pilih Marketplace
                </option>

                <option value="shopee">
                  Shopee
                </option>

                <option value="tiktok_shop">
                  TikTok Shop
                </option>

                <option value="tokopedia">
                  Tokopedia
                </option>

                <option value="lazada">
                  Lazada
                </option>

              </select>

            </div>

            <div class="md:col-span-2">

              <label class="mb-1.5 block text-sm font-medium text-slate-700">
                Jenis Produk HCI
              </label>

              <select
                v-model="form.category_id"
                class="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-blue-500"
              >

                <option :value="null">
                  Pilih Jenis Produk
                </option>

                <option
                  v-for="category in categories"
                  :key="category.id"
                  :value="category.id"
                >
                  {{ category.name }}
                </option>

              </select>

              <p class="mt-1.5 text-xs text-slate-500">
                Contoh: semua variasi produk pin marketplace diarahkan ke kategori PIN.
              </p>

            </div>

            <div class="md:col-span-2">

              <label class="mb-1.5 block text-sm font-medium text-slate-700">
                Deskripsi
              </label>

              <textarea
                v-model="form.description"
                rows="3"
                placeholder="Deskripsi produk..."
                class="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-blue-500"
              ></textarea>

            </div>

            <label class="flex items-center gap-2 text-sm text-slate-700">

              <input
                v-model="form.status"
                type="checkbox"
                class="h-4 w-4 rounded border-slate-300"
              />

              Produk aktif

            </label>

          </div>

        </div>

        <div class="flex justify-end gap-3 border-t border-slate-200 px-6 py-4">

          <button
            type="button"
            @click="showModal = false"
            class="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700"
          >
            Batal
          </button>

          <button
            type="button"
            @click="saveProduct"
            :disabled="saving"
            class="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
          >
            {{ saving ? 'Menyimpan...' : 'Simpan Produk' }}
          </button>

        </div>

      </div>

    </div>

  </div>
</template>