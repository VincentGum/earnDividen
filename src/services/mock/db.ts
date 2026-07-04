// ============================================================
// Mock 数据库：基于 localStorage 的持久化存储
// 模拟 PostgreSQL 的数据结构和关系
// ============================================================

import type { Holding, Transaction, DividendRecord, User, Quote } from '@/models/holding'

const DB_KEY = 'dividend_compound_mock_db'

interface MockDB {
  users: User[]
  holdings: Holding[]
  transactions: Transaction[]
  dividends: DividendRecord[]
  quotes: Quote[]
  nextId: {
    user: number
    holding: number
    transaction: number
    dividend: number
  }
}

function getDefaultDB(): MockDB {
  return {
    users: [],
    holdings: [],
    transactions: [],
    dividends: [],
    quotes: [],
    nextId: { user: 1, holding: 1, transaction: 1, dividend: 1 }
  }
}

function loadDB(): MockDB {
  try {
    const raw = uni.getStorageSync(DB_KEY)
    if (raw) return JSON.parse(raw) as MockDB
  } catch (e) {}
  return getDefaultDB()
}

function saveDB(db: MockDB) {
  uni.setStorageSync(DB_KEY, JSON.stringify(db))
}

// 单例数据库实例
let _db: MockDB | null = null

export function getDB(): MockDB {
  if (!_db) _db = loadDB()
  return _db
}

export function persistDB() {
  if (_db) saveDB(_db)
}

export function resetDB() {
  _db = getDefaultDB()
  persistDB()
}

// ID 生成器
export function nextId(table: 'user' | 'holding' | 'transaction' | 'dividend'): number {
  const db = getDB()
  const id = db.nextId[table]++
  persistDB()
  return id
}
