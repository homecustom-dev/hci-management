import api from '@/services/api'

export interface EcommerceProductCategory {
  id: number
  name: string
  code: string
}

export interface EcommerceProduct {
  id: number
  category_id: number | null
  store_id: number | null
  marketplace: string | null
  name: string
  sku: string | null
  description: string | null
  status: boolean
  category?: EcommerceProductCategory | null
  created_at?: string
  updated_at?: string
}

export interface EcommerceProductPayload {
  category_id: number | null
  store_id: number | null
  marketplace: string | null
  name: string
  sku: string | null
  description: string | null
  status: boolean
}

export async function getEcommerceProducts(params?: {
  search?: string
  marketplace?: string
  category_id?: number | string
  status?: string
}) {
  const response = await api.get('/ecommerce/products', {
    params,
  })

  return response.data
}

export async function getEcommerceProduct(id: number) {
  const response = await api.get(
    `/ecommerce/products/${id}`
  )

  return response.data
}

export async function createEcommerceProduct(
  payload: EcommerceProductPayload
) {
  const response = await api.post(
    '/ecommerce/products',
    payload
  )

  return response.data
}

export async function updateEcommerceProduct(
  id: number,
  payload: EcommerceProductPayload
) {
  const response = await api.put(
    `/ecommerce/products/${id}`,
    payload
  )

  return response.data
}

export async function deleteEcommerceProduct(id: number) {
  const response = await api.delete(
    `/ecommerce/products/${id}`
  )

  return response.data
}