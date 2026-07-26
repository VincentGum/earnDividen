import { CONFIG } from './config'
import * as mock from './mock/mock-transaction'
import { api } from '@/utils/api'
import type { Transaction } from '@/models/holding'

export async function getTransactionsByHolding(holdingId: number): Promise<Transaction[]> {
  if (CONFIG.USE_MOCK) return mock.getTransactionsByHolding(holdingId)
  return api.get<Transaction[]>(`/transactions/holding/${holdingId}`)
}

export async function addTransaction(data: Omit<Transaction, 'id' | 'createdAt'>): Promise<Transaction> {
  if (CONFIG.USE_MOCK) return mock.addTransaction(data)
  const payload = { ...data, userId: CONFIG.USER_ID }
  return api.post<Transaction>('/transactions', payload)
}

export async function deleteTransaction(id: number): Promise<void> {
  if (CONFIG.USE_MOCK) return mock.deleteTransaction(id)
  await api.delete(`/transactions/${id}`)
}

export async function getDividendTransactions(startDate: string, endDate: string): Promise<Transaction[]> {
  if (CONFIG.USE_MOCK) return mock.getDividendTransactions(startDate, endDate)
  return api.get<Transaction[]>(`/transactions/dividends?startDate=${startDate}&endDate=${endDate}`)
}
