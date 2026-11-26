<script setup lang="ts">
import { onMounted, ref } from 'vue'
import {
  getProductCategories,
  createProductCategory,
  updateProductCategory,
  deleteProductCategory,
  type EcommerceProductCategory,
} from '@/services/ecommerceProductCategoryService'

const categories = ref<EcommerceProductCategory[]>([])
const loading = ref(false)
const saving = ref(false)

const search = ref('')

const showModal = ref(false)
const editingId = ref<number | null>(null)

const form = ref({
  name: '',
  code: '',
  description: '',
  status: true,
})

async function loadCategories() {
  loading.value = true

  try {
    const response = await getProductCategories({
      search: search.value,
    })

    categories.value = response.data
  } catch (error) {
    console.error(error)
    alert('Gagal memuat kategori.')
  } finally {
    loading.value = false
  }
}

function openCreate() {
  editingId.value = null

  form.value = {
    name: '',
    code: '',
    description: '',
    status: true,
  }

  showModal.value = true
}

function openEdit(category: EcommerceProductCategory) {
  editingId.value = category.id

  form.value = {
    name: category.name,
    code: category.code,
    description: category.description ?? '',
    status: category.status,
  }

  showModal.value = true
}

async function saveCategory() {
  if (!form.value.name.trim()) {
    alert('Nama kategori wajib diisi.')
    return
  }

  if (!form.value.code.trim()) {
    alert('Kode kategori wajib diisi.')
    return
  }

  saving.value = true

  try {
    if (editingId.value) {
      await updateProductCategory(
        editingId.value,
        form.value
      )
    } else {
      await createProductCategory(form.value)
    }

    showModal.value = false

    await loadCategories()
  } catch (error: any) {
    console.error(error)

    const message =
      error?.response?.data?.message ??
      'Gagal menyimpan kategori.'

    alert(message)
  } finally {
    saving.value = false
  }
}

async function removeCategory(category: EcommerceProductCategory) {
  const confirmed = confirm(
    `Hapus kategori "${category.name}"?`
  )

  if (!confirmed) {
    return
  }

  try {
    await deleteProductCategory(category.id)

    await loadCategories()
  } catch (error: any) {
    console.error(error)

    alert(
      error?.response?.data?.message ??
      'Kategori tidak dapat dihapus.'
    )
  }
}

function generateCode() {
  form.value.code = form.value.name
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, '_')
    .replace(/^_|_$/g, '')
}

onMounted(loadCategories)
</script>

<template>
  <div class="min-h-screen bg-slate-50 p-6">

    <!-- HEADER -->
    <div class="mb-6 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">

      <div>
        <h1 class="text-2xl font-bold text-slate-900">
          Master Kategori Produk
        </h1>

        <p class="mt-1 text-sm text-slate-500">
          Kelola jenis produk yang digunakan oleh E-Commerce dan Production.
        </p>
      </div>

      <button
        type="button"
        @click="openCreate"
        class="rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
      >
        + Tambah Kategori
      </button>

    </div>

    <!-- SEARCH -->
    <div class="mb-5 rounded-xl border border-slate-200 bg-white p-4">

      <div class="flex gap-3">

        <input
          v-model="search"
          @keyup.enter="loadCategories"
          type="text"
          placeholder="Cari kategori..."
          class="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-blue-500"
        />

        <button
          type="button"
          @click="loadCategories"
          class="rounded-lg border border-slate-300 bg-white px-5 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          Cari
        </button>

      </div>

    </div>

    <!-- TABLE -->
    <div class="overflow-hidden rounded-xl border border-slate-200 bg-white">

      <div class="overflow-x-auto">

        <table class="w-full text-left text-sm">

          <thead class="border-b border-slate-200 bg-slate-50">
            <tr>
              <th class="px-5 py-4 font-semibold text-slate-600">
                #
              </th>

              <th class="px-5 py-4 font-semibold text-slate-600">
                Nama Kategori
              </th>

              <th class="px-5 py-4 font-semibold text-slate-600">
                Kode
              </th>

              <th class="px-5 py-4 font-semibold text-slate-600">
                Produk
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
                colspan="6"
                class="px-5 py-8 text-center text-slate-500"
              >
                Memuat data...
              </td>
            </tr>

            <tr
              v-else-if="categories.length === 0"
              class="border-b border-slate-100"
            >
              <td
                colspan="6"
                class="px-5 py-8 text-center text-slate-500"
              >
                Belum ada kategori.
              </td>
            </tr>

            <tr
              v-for="(category, index) in categories"
              :key="category.id"
              class="border-b border-slate-100 hover:bg-slate-50"
            >

              <td class="px-5 py-4 text-slate-500">
                {{ index + 1 }}
              </td>

              <td class="px-5 py-4">
                <div class="font-semibold text-slate-900">
                  {{ category.name }}
                </div>

                <div
                  v-if="category.description"
                  class="mt-1 text-xs text-slate-500"
                >
                  {{ category.description }}
                </div>
              </td>

              <td class="px-5 py-4">
                <span class="rounded-md bg-slate-100 px-2 py-1 text-xs font-semibold text-slate-700">
                  {{ category.code }}
                </span>
              </td>

              <td class="px-5 py-4 text-slate-600">
                {{ category.products_count ?? 0 }}
              </td>

              <td class="px-5 py-4">

                <span
                  v-if="category.status"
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
                    @click="openEdit(category)"
                    class="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                  >
                    Edit
                  </button>

                  <button
                    type="button"
                    @click="removeCategory(category)"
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

      <div class="w-full max-w-lg rounded-xl bg-white shadow-xl">

        <div class="border-b border-slate-200 px-6 py-4">

          <h2 class="text-lg font-bold text-slate-900">
            {{ editingId ? 'Edit Kategori' : 'Tambah Kategori' }}
          </h2>

        </div>

        <div class="space-y-4 p-6">

          <div>
            <label class="mb-1.5 block text-sm font-medium text-slate-700">
              Nama Kategori
            </label>

            <input
              v-model="form.name"
              @blur="!editingId && generateCode()"
              type="text"
              placeholder="Contoh: PIN"
              class="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-blue-500"
            />
          </div>

          <div>
            <label class="mb-1.5 block text-sm font-medium text-slate-700">
              Kode
            </label>

            <input
              v-model="form.code"
              type="text"
              placeholder="Contoh: PIN"
              class="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm uppercase outline-none focus:border-blue-500"
            />
          </div>

          <div>
            <label class="mb-1.5 block text-sm font-medium text-slate-700">
              Deskripsi
            </label>

            <textarea
              v-model="form.description"
              rows="3"
              placeholder="Deskripsi kategori..."
              class="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-blue-500"
            ></textarea>
          </div>

          <label class="flex items-center gap-2 text-sm text-slate-700">

            <input
              v-model="form.status"
              type="checkbox"
              class="h-4 w-4 rounded border-slate-300"
            />

            Kategori aktif

          </label>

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
            @click="saveCategory"
            :disabled="saving"
            class="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
          >
            {{ saving ? 'Menyimpan...' : 'Simpan' }}
          </button>

        </div>

      </div>

    </div>

  </div>
</template>