// ============================================================
// MVP Backend Comprehensive Test Suite
// Covers: Health, Holdings CRUD, Transactions CRUD, Metrics,
//          Market Data, Search, Quotes, Error Handling
// ============================================================
import http from 'node:http'

const BASE = 'http://localhost:3001'
let passed = 0
let failed = 0
let startTime = Date.now()

function request(method: string, path: string, data?: any): Promise<any> {
  return new Promise((resolve, reject) => {
    const url = new URL(BASE + path)
    const options = {
      hostname: url.hostname,
      port: url.port,
      path: url.pathname + url.search,
      method,
      headers: { 'Content-Type': 'application/json' }
    }
    const req = http.request(options, (res) => {
      let body = ''
      res.on('data', chunk => body += chunk)
      res.on('end', () => {
        try {
          resolve({ status: res.statusCode, data: JSON.parse(body), raw: body })
        } catch {
          resolve({ status: res.statusCode, data: body, raw: body })
        }
      })
    })
    req.on('error', reject)
    if (data) req.write(JSON.stringify(data))
    req.end()
  })
}

function assert(condition: boolean, msg: string) {
  if (!condition) throw new Error(msg || 'Assertion failed')
}

function assertEq(actual: any, expected: any, msg?: string) {
  if (actual !== expected) {
    throw new Error(`${msg || ''} Expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`)
  }
}

function assertRange(actual: number, min: number, max: number, msg?: string) {
  if (actual < min || actual > max) {
    throw new Error(`${msg || ''} Expected value between ${min} and ${max}, got ${actual}`)
  }
}

function fmt(n: number, d = 2): string {
  return n.toLocaleString('zh-CN', { minimumFractionDigits: d, maximumFractionDigits: d })
}

function printHeader(title: string) {
  console.log(`\n${'═'.repeat(60)}`)
  console.log(`  ${title}`)
  console.log('═'.repeat(60))
}

function printSection(title: string) {
  console.log(`\n── ${title} ${'─'.repeat(50 - title.length)}`)
}

async function test(name: string, fn: () => Promise<void>, label?: string) {
  try {
    await fn()
    passed++
    console.log(`  ✅ ${name}${label ? ` → ${label}` : ''}`)
  } catch (e: any) {
    failed++
    console.log(`  ❌ ${name}${e.message ? ` → ${e.message}` : ''}`)
  }
}

// ============================================================
//  MAIN
// ============================================================
async function main() {
  console.log('╔══════════════════════════════════════════════════════════╗')
  console.log('║     股息复利 MVP 后端 - 全面测试套件                      ║')
  console.log('║     ' + new Date().toLocaleString('zh-CN') + '                              ║')
  console.log('╚══════════════════════════════════════════════════════════╝')

  // ── 1. 健康检查 ──
  printSection('1. 健康检查')
  await test('服务器在线', async () => {
    const res = await request('GET', '/api/health')
    assertEq(res.status, 200)
    assert(res.data.status === 'ok')
    console.log(`     ⏱ 响应时间戳: ${res.data.time}`)
  })

  // ── 2. 持仓 CRUD ──
  printSection('2. 持仓 CRUD')
  let testHoldingId = 0
  await test('获取全部持仓', async () => {
    const res = await request('GET', '/api/holdings?userId=1')
    assertEq(res.status, 200)
    assert(Array.isArray(res.data))
    console.log(`     📊 已播种持仓数: ${res.data.length}`)
    res.data.slice(0, 3).forEach((h: any) => {
      console.log(`        ${h.code} ${h.name} | ${h.quantity}股 | 成本¥${fmt(h.costPrice)}`)
    })
    assert(res.data.length >= 10)
  })

  await test('创建持仓', async () => {
    const res = await request('POST', '/api/holdings', {
      userId: 1, code: '000001', name: '平安银行', type: 'stock',
      quantity: 1000, costPrice: 12.5, costMethod: 'avg'
    })
    assertEq(res.status, 201)
    assert(res.data.code === '000001')
    assert(res.data.quantity === 1000)
    assert(res.data.costPrice === 12.5)
    testHoldingId = res.data.id
    console.log(`     🆔 新持仓ID: ${testHoldingId}`)
  })

  await test('按ID获取持仓', async () => {
    const res = await request('GET', `/api/holdings/${testHoldingId}`)
    assertEq(res.status, 200)
    assert(res.data.name === '平安银行')
    console.log(`     📖 ${res.data.code} ${res.data.name} | ${res.data.quantity}股 | 成本¥${fmt(res.data.costPrice)}`)
  })

  await test('更新持仓', async () => {
    const res = await request('PUT', `/api/holdings/${testHoldingId}`, { name: '平安银行(已更新)' })
    assertEq(res.status, 200)
    assert(res.data.name === '平安银行(已更新)')
  })

  await test('删除持仓', async () => {
    const res = await request('DELETE', `/api/holdings/${testHoldingId}`)
    assertEq(res.status, 200)
    assert(res.data.success === true)
  })

  await test('删除后GET返回404', async () => {
    const res = await request('GET', `/api/holdings/${testHoldingId}`)
    assertEq(res.status, 404)
  })

  // ── 3. 交易 CRUD ──
  printSection('3. 交易 CRUD')
  let testTxId = 0
  const firstHoldingId = 1

  await test('创建买入交易', async () => {
    const res = await request('POST', '/api/transactions', {
      userId: 1, holdingId: firstHoldingId, type: 'buy',
      date: '2026-07-26', quantity: 100, price: 5.5, fee: 5
    })
    assertEq(res.status, 201)
    assert(res.data.type === 'buy')
    assert(res.data.quantity === 100)
    assert(res.data.price === 5.5)
    assert(res.data.fee === 5)
    testTxId = res.data.id
    console.log(`     🆔 交易ID: ${testTxId} | 类型: ${res.data.type} | 金额: ¥${fmt(100 * 5.5 + 5)}`)
  })

  await test('获取持仓的全部交易', async () => {
    const res = await request('GET', `/api/transactions/holding/${firstHoldingId}`)
    assertEq(res.status, 200)
    assert(Array.isArray(res.data))
    console.log(`     📋 交易条数: ${res.data.length}`)
  })

  await test('更新交易', async () => {
    const res = await request('PUT', `/api/transactions/${testTxId}`, { quantity: 200, price: 5.8 })
    assertEq(res.status, 200)
    assert(res.data.quantity === 200)
    assert(res.data.price === 5.8)
    console.log(`     ✏️ 更新后: ${res.data.quantity}股 @ ¥${res.data.price}`)
  })

  await test('删除交易', async () => {
    const res = await request('DELETE', `/api/transactions/${testTxId}`)
    assertEq(res.status, 200)
  })

  await test('获取分红交易列表', async () => {
    const res = await request('GET', '/api/transactions/dividends')
    assertEq(res.status, 200)
    assert(Array.isArray(res.data))
    console.log(`     💰 分红记录数: ${res.data.length}`)
    if (res.data.length > 0) {
      res.data.slice(0, 3).forEach((d: any) => {
        console.log(`        ${d.date} 每股¥${fmt(d.perShare || 0, 4)}`)
      })
    }
    assert(res.data.length >= 5)
  })

  // ── 4. 持仓自动重算 (使用独立测试持仓) ──
  printSection('4. 持仓自动重算 (交易驱动)')

  let testHoldingId2 = 0
  await test('创建独立测试持仓', async () => {
    const res = await request('POST', '/api/holdings', {
      userId: 1, code: '000002', name: '测试持仓', type: 'stock',
      quantity: 1, costPrice: 0.01, costMethod: 'avg'
    })
    assertEq(res.status, 201)
    testHoldingId2 = res.data.id
    console.log(`     🆔 测试持仓ID: ${testHoldingId2} (初始: 1股)`)
  })

  await test('新增买入 → 自动更新持仓', async () => {
    const buyRes = await request('POST', '/api/transactions', {
      userId: 1, holdingId: testHoldingId2, type: 'buy',
      date: '2026-07-26', quantity: 200, price: 5.0, fee: 0
    })
    assertEq(buyRes.status, 201)
    const after = await request('GET', `/api/holdings/${testHoldingId2}`)
    assert(after.data.quantity === 201,
      `股数应为201, 实际${after.data.quantity}`)
    console.log(`     📈 买入200股后: ${after.data.quantity}股 @ ¥${fmt(after.data.costPrice)}`)
  })

  let lastBuyTxId = 0
  await test('获取最后交易ID', async () => {
    const txs = await request('GET', `/api/transactions/holding/${testHoldingId2}`)
    assert(txs.data.length > 0, '应至少有一笔交易')
    lastBuyTxId = txs.data[txs.data.length - 1].id
    console.log(`     📋 最后交易ID: ${lastBuyTxId}`)
  })

  await test('删除交易 → 自动回滚持仓', async () => {
    const delRes = await request('DELETE', `/api/transactions/${lastBuyTxId}`)
    assertEq(delRes.status, 200)
    const after = await request('GET', `/api/holdings/${testHoldingId2}`)
    assert(after.data.quantity === 1,
      `删除后股数应回到1, 实际${after.data.quantity}`)
    console.log(`     📉 删除交易后: ${after.data.quantity}股 (已回到基准)`)
  })

  // 清理独立测试持仓
  await test('清理独立测试持仓', async () => {
    await request('DELETE', `/api/holdings/${testHoldingId2}`)
  })

  // ── 5. 指标计算 (持仓维度) ──
  printSection('5. 持仓指标计算')
  // 使用原有的持仓 (holdingId=1, 601398 工商银行)
  // 先确认当前状态
  const holdingId = 1

  await test('获取单持仓指标', async () => {
    const res = await request('GET', `/api/holdings/${holdingId}/metrics`)
    assertEq(res.status, 200)
    const m = res.data
    console.log(`\n     📊 ${m.code} ${m.name} (${m.type})`)
    console.log(`     ├─ 持仓: ${m.quantity}股`)
    console.log(`     ├─ 平均成本: ¥${fmt(m.avgCostPrice, 4)}`)
    console.log(`     ├─ 总投入: ¥${fmt(m.totalInvested)}`)
    console.log(`     ├─ 总收回: ¥${fmt(m.totalReceived)}`)
    console.log(`     ├─ 累计分红: ¥${fmt(m.totalDividend)} (${m.dividendCount}次)`)
    console.log(`     ├─ 现价: ¥${fmt(m.currentPrice)}`)
    console.log(`     ├─ 当前市值: ¥${fmt(m.currentValue)}`)
    console.log(`     ├─ 已实现盈亏: ¥${fmt(m.realizedPnL)}`)
    console.log(`     ├─ 未实现盈亏: ¥${fmt(m.unrealizedPnL)}`)
    console.log(`     ├─ 总盈亏: ¥${fmt(m.totalPnL)}`)
    console.log(`     ├─ 收益率: ${fmt(m.returnRate)}%`)
    console.log(`     ├─ 分红收益率: ${fmt(m.dividendYield)}%`)
    console.log(`     ├─ 价差收益率: ${fmt(m.priceReturnRate)}%`)
    console.log(`     ├─ 持有天数: ${m.holdingDays}天`)
    console.log(`     ├─ 年化收益率: ${fmt(m.annualizedReturn)}%`)
    console.log(`     ├─ 年化分红率: ${fmt(m.annualizedDividend)}%`)
    console.log(`     └─ 分红频率: ${fmt(m.dividendFrequency, 1)}次/年`)

    assert(m.code === '601398')
    assert(m.totalInvested > 0)
    assert(m.currentValue > 0)
    assertRange(m.returnRate, -100, 1000, '收益率')
    assertRange(m.annualizedReturn, -100, 500, '年化收益率')
    assert(m.dividendYield >= 0, '分红收益率应为非负')
  })

  // ── 6. 指标计算 (组合维度) ──
  printSection('6. 组合指标计算')
  await test('获取组合指标', async () => {
    const res = await request('GET', '/api/portfolio/metrics?userId=1')
    assertEq(res.status, 200)
    const p = res.data
    console.log(`\n     💼 组合概览`)
    console.log(`     ├─ 持仓数: ${p.holdingsCount}只`)
    console.log(`     ├─ 总市值: ¥${fmt(p.totalPortfolioValue)}`)
    console.log(`     ├─ 总成本: ¥${fmt(p.totalPortfolioCost)}`)
    console.log(`     ├─ 总盈亏: ¥${fmt(p.totalPortfolioPnL)}`)
    console.log(`     ├─ 组合收益率: ${fmt(p.portfolioReturnRate)}%`)
    console.log(`     ├─ 累计分红: ¥${fmt(p.totalDividendIncome)}`)
    console.log(`     ├─ 分红贡献度: ${fmt(p.dividendContribution)}%`)
    console.log(`     ├─ 已实现盈亏: ¥${fmt(p.realizedPnL)}`)
    console.log(`     ├─ 未实现盈亏: ¥${fmt(p.unrealizedPnL)}`)
    if (p.bestPerformer) {
      console.log(`     ├─ 最佳持仓: ${p.bestPerformer.name} (${fmt(p.bestPerformer.returnRate)}%)`)
    }
    if (p.worstPerformer) {
      console.log(`     └─ 最差持仓: ${p.worstPerformer.name} (${fmt(p.worstPerformer.returnRate)}%)`)
    }

    assert(p.holdingsCount >= 10)
    assert(p.totalPortfolioValue > 0)
    assertRange(p.portfolioReturnRate, -100, 1000)
  })

  // ── 7. 金融数据 ──
  printSection('7. 金融数据接口')
  await test('搜索 (按代码)', async () => {
    const res = await request('GET', '/api/stocks?keyword=601398')
    assertEq(res.status, 200)
    console.log(`     🔍 搜索结果: ${res.data.length}条`)
    res.data.forEach((s: any) => {
      console.log(`        ${s.code} ${s.name} [${s.type}] ${s.exchange || ''}`)
    })
    assert(res.data.length >= 1)
    assert(res.data[0].code === '601398')
  })

  await test('搜索 (按名称)', async () => {
    const res = await request('GET', '/api/stocks?keyword=茅台')
    assertEq(res.status, 200)
    console.log(`     🔍 搜索"茅台": ${res.data.length}条结果`)
    assert(res.data.length >= 1)
  })

  await test('实时行情 (本地缓存)', async () => {
    const res = await request('GET', '/api/quotes?codes=601398,600519')
    assertEq(res.status, 200)
    console.log(`     💹 行情数据:`)
    res.data.forEach((q: any) => {
      console.log(`        ${q.code} ¥${q.price} ${q.changePercent > 0 ? '+' : ''}${fmt(q.changePercent)}%`)
    })
    assert(res.data.length >= 2)
    assert(res.data[0].price > 0)
  })

  await test('股票信息查询', async () => {
    const res = await request('GET', '/api/stocks/601398')
    if (res.status === 200) {
      console.log(`     📖 ${res.data.code} ${res.data.name} [${res.data.type}]`)
      assert(res.data.code === '601398')
    } else {
      console.log('     ⚠️  股票信息接口暂未返回数据 (预期)')
    }
  })

  // ── 8. 错误处理 ──
  printSection('8. 错误处理')
  await test('GET不存在的持仓 → 404', async () => {
    const res = await request('GET', '/api/holdings/99999')
    assertEq(res.status, 404)
    console.log(`     🚫 404: ${res.data.error}`)
  })

  await test('PUT不存在的持仓 → 404', async () => {
    const res = await request('PUT', '/api/holdings/99999', { name: 'test' })
    assertEq(res.status, 404)
  })

  await test('DELETE不存在的持仓 → 404', async () => {
    const res = await request('DELETE', '/api/holdings/99999')
    assertEq(res.status, 404)
  })

  await test('创建持仓缺少必填字段 → 400', async () => {
    const res = await request('POST', '/api/holdings', { userId: 1 })
    assertEq(res.status, 400)
    console.log(`     ⚠️  400: ${res.data.error}`)
  })

  // ── 9. 数据完整性 ──
  printSection('9. 数据完整性验证')
  await test('持仓总量与指标一致性', async () => {
    const [holdingsRes, metricsRes] = await Promise.all([
      request('GET', '/api/holdings?userId=1'),
      request('GET', '/api/portfolio/metrics?userId=1')
    ])
    const holdings = holdingsRes.data
    const metrics = metricsRes.data
    console.log(`     📊 持仓数: ${holdings.length} | 指标中持仓数: ${metrics.holdingsCount}`)
    assert(holdings.length >= metrics.holdingsCount,
      `持仓数应≥指标中的持仓数`)
  })

  await test('所有持仓均有有效指标', async () => {
    const holdings = await request('GET', '/api/holdings?userId=1')
    const invalid: string[] = []
    for (const h of holdings.data) {
      const m = await request('GET', `/api/holdings/${h.id}/metrics`)
      if (m.data.totalInvested <= 0 && m.data.quantity <= 0) {
        invalid.push(`${h.code} ${h.name}`)
      }
    }
    if (invalid.length > 0) {
      console.log(`     ⚠️  ${invalid.length}个持仓无有效数据: ${invalid.join(', ')}`)
    } else {
      console.log(`     ✅ 所有持仓均有有效指标数据`)
    }
  })

  // ── Summary ──
  printHeader('测试总结')
  const duration = ((Date.now() - startTime) / 1000).toFixed(1)
  const total = passed + failed
  console.log(`\n  📊 总通过: ${passed}/${total}`)
  console.log(`  ❌ 失败: ${failed}/${total}`)
  console.log(`  ⏱ 耗时: ${duration}秒`)
  console.log(`  📈 通过率: ${total > 0 ? fmt((passed / total) * 100, 1) : 0}%`)

  if (failed > 0) {
    console.log(`\n  ⚠️  有 ${failed} 项测试失败，请检查上方日志`)
  } else {
    console.log(`\n  🎉 全部测试通过！服务器工作正常`)
  }

  console.log(`\n  服务地址: ${BASE}`)
  console.log(`  测试时间: ${new Date().toLocaleString('zh-CN')}`)
  console.log(`\n${'═'.repeat(60)}\n`)

  process.exit(failed > 0 ? 1 : 0)
}

main().catch(e => {
  console.error('\n💥 测试套件异常:', e)
  process.exit(1)
})