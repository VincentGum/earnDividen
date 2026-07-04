<script setup lang="ts">
import { ref, onMounted, computed } from 'vue'
import { onShow } from '@dcloudio/uni-app'
import { useToastStore } from '@/stores/toast'
import * as holdingService from '@/services/holding-service'
import * as quoteService from '@/services/quote-service'
import * as transactionService from '@/services/transaction-service'
import { formatMoney, formatMoneyDecimal } from '@/utils/calculator'
import type { Holding, Quote, Transaction } from '@/models/holding'

const toastStore = useToastStore()
const holdings = ref<Holding[]>([])
const quotes = ref<Record<string, Quote>>({})
const transactionsMap = ref<Record<number, Transaction[]>>({})
const loading = ref(false)

const totalPnL = computed(() => {
  return holdings.value.reduce((s, h) => {
    const q = quotes.value[h.code]
    const price = q?.price || h.costPrice
    return s + (price - h.costPrice) * h.quantity
  }, 0)
})

const holdingCards = computed(() => {
  return holdings.value.map(h => {
    const q = quotes.value[h.code]
    const price = q?.price || h.costPrice
    const priceReturn = (price - h.costPrice) * h.quantity
    const pct = h.costPrice * h.quantity > 0 ? (priceReturn / (h.costPrice * h.quantity)) * 100 : 0
    return {
      ...h,
      currentPrice: price,
      priceReturn,
      percent: pct,
      premiumRate: q?.premiumRate
    }
  })
})

async function loadData() {
  loading.value = true
  try {
    holdings.value = await holdingService.getHoldings()
    const codes = holdings.value.map(h => h.code)
    const qs = await quoteService.getQuotes(codes)
    quotes.value = Object.fromEntries(qs.map(q => [q.code, q]))
    for (const h of holdings.value) {
      transactionsMap.value[h.id] = await transactionService.getTransactionsByHolding(h.id)
    }
  } catch (e) {
    toastStore.show('加载失败')
  }
  loading.value = false
}

function goDetail(id: number) {
  uni.navigateTo({ url: `/pages/holding-detail/holding-detail?id=${id}` })
}

function goAdd() {
  uni.navigateTo({ url: '/pages/holding-edit/holding-edit' })
}

onShow(() => {
  loadData()
})
</script>

<template>
  <view class="holdings-page">
    <view class="container">
      <!-- Summary -->
      <view class="card text-center">
        <text class="fs-12 text-muted">当前总盈亏</text>
        <text class="fs-24 fw-700" :class="totalPnL >= 0 ? 'text-positive' : 'text-alert'" style="display:block;margin:4px 0">
          {{ totalPnL >= 0 ? '+' : '' }}{{ formatMoney(totalPnL) }}
        </text>
        <text class="fs-12 text-muted">{{ holdings.length }} 只持仓</text>
      </view>

      <!-- Empty -->
      <view v-if="holdings.length === 0" class="empty-box">
        <text class="empty-icon">+</text>
        <text class="empty-title">暂无持仓</text>
        <text class="empty-desc">添加第一笔持仓，开始记录</text>
        <button class="btn btn-primary" style="width:auto;padding:0 24px" @click="goAdd">添加持仓</button>
      </view>

      <!-- Cards -->
      <view v-else>
        <view v-for="h in holdingCards" :key="h.id" class="card" @click="goDetail(h.id)">
          <view class="flex-between" style="margin-bottom:4px">
            <view>
              <text class="fw-600">{{ h.name }}</text>
              <text class="fs-12 text-muted" style="margin-left:4px">{{ h.code }}</text>
            </view>
            <text class="fw-600" :class="h.priceReturn >= 0 ? 'text-positive' : 'text-alert'">
              {{ h.priceReturn >= 0 ? '+' : '' }}{{ h.percent.toFixed(1) }}%
            </text>
          </view>
          <view class="flex items-center gap-4">
            <text class="fs-12 text-muted">{{ h.quantity }}股 · 成本 {{ formatMoneyDecimal(h.costPrice) }}</text>
            <text v-if="h.premiumRate" class="tag tag-alert" style="font-size:10px;padding:1px 4px">溢价 {{ h.premiumRate.toFixed(2) }}%</text>
          </view>
        </view>
      </view>
    </view>

    <!-- Float Button -->
    <view class="float-btn" @click="goAdd">
      <text style="font-size:24px;color:#fff">+</text>
    </view>
  </view>
</template>

<style scoped>
.holdings-page {
  min-height: 100vh;
  background: var(--bg);
  padding-bottom: 24px;
}
.empty-box {
  text-align: center;
  padding: 80px 24px;
}
.empty-icon {
  font-size: 48px;
  color: #CBD5E1;
  display: block;
  margin-bottom: 12px;
}
.empty-title {
  font-size: 16px;
  font-weight: 600;
  color: var(--ink);
  display: block;
  margin-bottom: 4px;
}
.empty-desc {
  font-size: 13px;
  color: var(--muted);
  display: block;
  margin-bottom: 16px;
}
.float-btn {
  position: fixed;
  bottom: 100px;
  right: 16px;
  width: 48px;
  height: 48px;
  border-radius: 50%;
  background: var(--primary);
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 4px 12px rgba(37, 99, 235, 0.3);
  z-index: 100;
}
</style>
