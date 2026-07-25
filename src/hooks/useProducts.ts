import { useQuery } from '@tanstack/react-query'
import { apiGet } from '@/lib/api'
import type { Product } from '@/types'

export function useProducts() {
  return useQuery({
    queryKey: ['products'],
    queryFn: async () => {
      const data = await apiGet<Product[]>('/products')
      return data
    },
  })
}
