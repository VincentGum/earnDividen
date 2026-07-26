import { CONFIG } from './config'
import * as mock from './mock/mock-holding'
import { api } from '@/utils/api'
import type { Holding } from '@/models/holding'

export async function getHoldings(): Promise<Holding[]> {
  if (CONFIG.USE_MOCK) return mock.getHoldings()
  return api.get<Holding[]>(`/holdings?userId=${CONFIG.USER_ID}`)
}

export async function getAllHoldings(): Promise<Holding[]> {
  if (CONFIG.USE_MOCK) return mock.getHoldings()
  return api.get<Holding[]>(`/holdings?userId=${CONFIG.USER_ID}`)
}

export async function getHoldingById(id: number): Promise<Holding | undefined> {
  if (CONFIG.USE_MOCK) return mock.getHoldingById(id)
  return api.get<Holding>(`/holdings/${id}`)
}

export async function addHolding(data: Omit<Holding, 'id' | 'createdAt'>): Promise<Holding> {
  if (CONFIG.USE_MOCK) return mock.addHolding(data)
  const payload = { ...data, userId: CONFIG.USER_ID }
  return api.post<Holding>('/holdings', payload)
}

export async function updateHolding(id: number, data: Partial<Holding>): Promise<Holding> {
  if (CONFIG.USE_MOCK) return mock.updateHolding(id, data)
  return api.put<Holding>(`/holdings/${id}`, data)
}

export async function deleteHolding(id: number): Promise<void> {
  if (CONFIG.USE_MOCK) return mock.deleteHolding(id)
  await api.delete(`/holdings/${id}`)
}

export async function searchStocks(keyword: string) {
  if (CONFIG.USE_MOCK) return mock.searchStocks(keyword)
  return []
}
