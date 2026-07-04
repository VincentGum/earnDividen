import { CONFIG } from './config'
import * as mock from './mock/mock-transaction'
import type { Transaction } from '@/models/holding'

export async function getTransactionsByHolding(holdingId: number): Promise<Transaction[]> {
  if (CONFIG.USE_MOCK) return mock.getTransactionsByHolding(holdingId)
  throw new Error('Real API not implemented')
}

export async function addTransaction(data: Omit<Transaction, 'id' | 'createdAt'>): Promise<Transaction> {
  if (CONFIG.USE_MOCK) return mock.addTransaction(data)
  throw new Error('Real API not implemented')
}

export async function deleteTransaction(id: number): Promise<void> {
  if (CONFIG.USE_MOCK) return mock.deleteTransaction(id)
  throw new Error('Real API not implemented')
}

export async function getDividendTransactions(startDate: string, endDate: string): Promise<Transaction[]> {
  if (CONFIG.USE_MOCK) return mock.getDividendTransactions(startDate, endDate)
  throw new Error('Real API not implemented')
}
