import { CONFIG } from './config'
import * as mock from './mock/mock-holding'
import type { Holding } from '@/models/holding'

export async function getHoldings(): Promise<Holding[]> {
  if (CONFIG.USE_MOCK) return mock.getHoldings()
  throw new Error('Real API not implemented')
}

export async function getAllHoldings(): Promise<Holding[]> {
  if (CONFIG.USE_MOCK) return mock.getHoldings()
  // TODO: 真实 API
  throw new Error('Real API not implemented')
}

export async function getHoldingById(id: number): Promise<Holding | undefined> {
  if (CONFIG.USE_MOCK) return mock.getHoldingById(id)
  throw new Error('Real API not implemented')
}

export async function addHolding(data: Omit<Holding, 'id' | 'createdAt'>): Promise<Holding> {
  if (CONFIG.USE_MOCK) return mock.addHolding(data)
  throw new Error('Real API not implemented')
}

export async function updateHolding(id: number, data: Partial<Holding>): Promise<Holding> {
  if (CONFIG.USE_MOCK) return mock.updateHolding(id, data)
  throw new Error('Real API not implemented')
}

export async function deleteHolding(id: number): Promise<void> {
  if (CONFIG.USE_MOCK) return mock.deleteHolding(id)
  throw new Error('Real API not implemented')
}

export async function searchStocks(keyword: string) {
  if (CONFIG.USE_MOCK) return mock.searchStocks(keyword)
  throw new Error('Real API not implemented')
}
