import api from '@/services/api'

export interface EcommerceProductCategory {
  id: number
  name: string
  code: string
  description?: string | null
  status: boolean
  products_count?: number
  created_at?: string
  updated_at?: string
}

export interface CategoryPayload {
  name: string
  code: string
  description?: string
  status: boolean
}

export async function getProductCategories(params?: {
  search?: string
  status?: string
}) {
  const response = await api.get(
    '/ecommerce/product-categories',
    {
      params,
    }
  )

  return response.data
}

export async function createProductCategory(
  payload: CategoryPayload
) {
  const response = await api.post(
    '/ecommerce/product-categories',
    payload
  )

  return response.data
}

export async function updateProductCategory(
  id: number,
  payload: CategoryPayload
) {
  const response = await api.put(
    `/ecommerce/product-categories/${id}`,
    payload
  )

  return response.data
}

export async function deleteProductCategory(id: number) {
  const response = await api.delete(
    `/ecommerce/product-categories/${id}`
  )

  return response.data
}