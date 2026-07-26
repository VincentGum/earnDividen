import http from 'node:http'
import https from 'node:https'
import db from '../db'

const SINNA_QUOTE_API = 'https://hq.sinajs.cn/list='
const SINNA_SEARCH_API = 'https://suggest3.sinajs.cn/suggest/'
const FUND_NAV_API = 'https://fundgz.1234567.com.cn/js/'

const HEADERS = {
  Referer: 'https://finance.sina.com.cn',
  'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
}

export interface SearchResult {
  code: string
  name: string
  type: string
  exchange: string
}

export interface RealtimeQuote {
  code: string
  name: string
  price: number
  open: number
  prevClose: number
  high: number
  low: number
  volume: number
  amount: number
  changePercent: number
  changeAmount: number
  updateTime: string
}

export interface FundNav {
  code: string
  name: string
  nav: number
  accNav: number
  navDate: string
  estimateNav: number
  estimateChange: number
  updateTime: string
}

function httpGet(url: string, headers: Record<string, string> = {}): Promise<string> {
  return new Promise((resolve, reject) => {
    const client = url.startsWith('https') ? https : http
    const req = client.get(url, { headers }, (res) => {
      let data = ''
      res.on('data', chunk => data += chunk)
      res.on('end', () => resolve(data))
    })
    req.on('error', reject)
    req.setTimeout(10000, () => {
      req.destroy()
      reject(new Error('Request timeout'))
    })
  })
}

function getSinaPrefix(code: string): string {
  if (code.startsWith('6') || code.startsWith('5') || code.startsWith('9')) return 'sh'
  if (code.startsWith('0') || code.startsWith('1') || code.startsWith('2') || code.startsWith('3')) return 'sz'
  if (code.startsWith('4') || code.startsWith('8')) return 'bj'
  return 'sh'
}

export async function searchStocks(keyword: string): Promise<SearchResult[]> {
  if (!keyword || keyword.length < 1) return []

  const results: SearchResult[] = []

  try {
    const url = `${SINNA_SEARCH_API}key=${encodeURIComponent(keyword)}&name=suggest&type=11`
    const data = await httpGet(url, HEADERS)

    const match = data.match(/var\s+suggestion\s*=\s*(\{[\s\S]*?\});/)
    if (!match) return getFallbackSearch(keyword)

    const jsonStr = match[1]
    const parsed = JSON.parse(jsonStr)

    const dataList = parsed.data || parsed.result || []
    if (Array.isArray(dataList)) {
      for (const item of dataList) {
        const code = item.code || item.symbol || ''
        const name = item.name || item.zwjc || item.title || ''
        const type = item.type || inferType(code)
        const exchange = item.exchange || inferExchange(code)

        if (code && name) {
          results.push({ code, name, type, exchange })
        }
      }
    }
  } catch {
    return getFallbackSearch(keyword)
  }

  return results.slice(0, 20)
}

function getFallbackSearch(keyword: string): SearchResult[] {
  const codePattern = /^\d{6}$/
  if (codePattern.test(keyword)) {
    const holding = db.prepare('SELECT * FROM holdings WHERE code = ?').get(keyword) as any
    if (holding) {
      return [{
        code: holding.code,
        name: holding.name,
        type: holding.type,
        exchange: getSinaPrefix(holding.code) === 'sh' ? 'SH' : 'SZ'
      }]
    }
  }

  const holdings = db.prepare('SELECT * FROM holdings WHERE name LIKE ?').all(`%${keyword}%`) as any[]
  return holdings.map(h => ({
    code: h.code,
    name: h.name,
    type: h.type,
    exchange: getSinaPrefix(h.code) === 'sh' ? 'SH' : 'SZ'
  }))
}

export async function getRealtimeQuotes(codes: string[]): Promise<RealtimeQuote[]> {
  if (codes.length === 0) return []

  const sinaCodes = codes.map(c => `${getSinaPrefix(c)}${c}`)
  const url = SINNA_QUOTE_API + sinaCodes.join(',')

  try {
    const data = await httpGet(url, HEADERS)
    return parseSinaQuotes(data, codes)
  } catch {
    return codes.map(code => ({
      code,
      name: '未知',
      price: 0,
      open: 0,
      prevClose: 0,
      high: 0,
      low: 0,
      volume: 0,
      amount: 0,
      changePercent: 0,
      changeAmount: 0,
      updateTime: ''
    }))
  }
}

function parseSinaQuotes(data: string, originalCodes: string[]): RealtimeQuote[] {
  const results: RealtimeQuote[] = []
  const lines = data.trim().split('\n')

  for (let i = 0; i < lines.length && i < originalCodes.length; i++) {
    const line = lines[i].trim()
    if (!line) continue

    const parts = line.split(',')
    if (parts.length < 32) continue

    const code = originalCodes[i]
    const name = parts[0] || ''
    const open = parseFloat(parts[1]) || 0
    const prevClose = parseFloat(parts[2]) || 0
    const price = parseFloat(parts[3]) || 0
    const high = parseFloat(parts[4]) || 0
    const low = parseFloat(parts[5]) || 0
    const volume = parseInt(parts[8]) || 0
    const amount = parseFloat(parts[9]) || 0
    const date = parts[30] || ''
    const time = parts[31] || ''
    const updateTime = `${date} ${time}`

    const changeAmount = price - prevClose
    const changePercent = prevClose > 0 ? (changeAmount / prevClose) * 100 : 0

    results.push({
      code,
      name,
      price: round3(price),
      open: round3(open),
      prevClose: round3(prevClose),
      high: round3(high),
      low: round3(low),
      volume,
      amount: round2(amount),
      changePercent: round2(changePercent),
      changeAmount: round3(changeAmount),
      updateTime
    })

    const existing = db.prepare('SELECT * FROM quotes WHERE code = ?').get(code) as any
    if (existing) {
      db.prepare(
        "UPDATE quotes SET price = ?, change_percent = ?, updated_at = datetime('now') WHERE code = ?"
      ).run(price, changePercent, code)
    } else {
      db.prepare(
        "INSERT INTO quotes (code, price, change_percent, updated_at) VALUES (?, ?, ?, datetime('now'))"
      ).run(code, price, changePercent)
    }
  }

  return results
}

export async function getFundNav(code: string): Promise<FundNav | null> {
  try {
    const url = `${FUND_NAV_API}${code}.js?rt=${Date.now()}`
    const data = await httpGet(url, {
      Referer: 'https://fund.eastmoney.com',
      'User-Agent': HEADERS['User-Agent']
    })

    const match = data.match(/jsonpgz\((\{[\s\S]*?\})\)/)
    if (!match) return null

    const parsed = JSON.parse(match[1])

    return {
      code: parsed.fundcode || code,
      name: parsed.name || '',
      nav: parseFloat(parsed.dwjz) || 0,
      accNav: parseFloat(parsed.gsz) || 0,
      navDate: parsed.jzrq || '',
      estimateNav: parseFloat(parsed.gsz) || 0,
      estimateChange: parseFloat(parsed.gszzzl) || 0,
      updateTime: parsed.gztime || ''
    }
  } catch {
    return null
  }
}

export function getLocalQuotes(codes: string[]): RealtimeQuote[] {
  if (codes.length === 0) return []
  const results: RealtimeQuote[] = []
  for (const code of codes) {
    const q = db.prepare('SELECT * FROM quotes WHERE code = ?').get(code) as any
    if (q) {
      results.push({
        code: q.code,
        name: '',
        price: q.price,
        open: 0,
        prevClose: 0,
        high: 0,
        low: 0,
        volume: 0,
        amount: 0,
        changePercent: q.change_percent || 0,
        changeAmount: 0,
        updateTime: q.updated_at || ''
      })
    }
  }
  return results
}

export function saveStockInfo(code: string, name: string, type: string) {
  const exchange = inferExchange(code)
  const existing = db.prepare('SELECT * FROM stock_info WHERE code = ?').get(code)
  if (existing) {
    db.prepare(
      "UPDATE stock_info SET name = ?, type = ?, exchange = ?, updated_at = datetime('now') WHERE code = ?"
    ).run(name, type, exchange, code)
  } else {
    db.prepare(
      "INSERT INTO stock_info (code, name, type, exchange, updated_at) VALUES (?, ?, ?, ?, datetime('now'))"
    ).run(code, name, type, exchange)
  }
}

function inferType(code: string): string {
  if (code.startsWith('51') || code.startsWith('52') || code.startsWith('15') || code.startsWith('16')) return 'etf'
  if (code.startsWith('50') || code.startsWith('11')) return 'fund'
  if (code.startsWith('6') || code.startsWith('0') || code.startsWith('3')) return 'stock'
  return 'stock'
}

function inferExchange(code: string): string {
  const prefix = getSinaPrefix(code)
  if (prefix === 'sh') return 'SH'
  if (prefix === 'sz') return 'SZ'
  if (prefix === 'bj') return 'BJ'
  return 'SH'
}

function round2(n: number): number {
  return Math.round(n * 100) / 100
}

function round3(n: number): number {
  return Math.round(n * 1000) / 1000
}
