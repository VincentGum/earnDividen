<script setup lang="ts">
import { ref, onMounted, computed } from 'vue'
import { onShow } from '@dcloudio/uni-app'
import * as holdingService from '@/services/holding-service'
import * as transactionService from '@/services/transaction-service'
import * as marketService from '@/services/market-service'
import { formatMoney } from '@/utils/format-util'
import { useUserStore } from '@/stores/user'
import { useTabsStore } from '@/stores/tabs'
import TabBar from '@/components/TabBar.vue'

const userStore = useUserStore()
const holdings = ref<any[]>([])
const marketData = ref<any>({})

const totalMarketValue = computed(() => {
  return holdings.value.reduce((sum, h) => {
    const price = marketData.value[h.code]?.price || h.costPrice
    return sum + price * h.quantity
  }, 0)
})

const totalCost = computed(() => {
  return holdings.value.reduce((sum, h) => sum + h.costPrice * h.quantity, 0)
})

const totalPnL = computed(() => {
  return totalMarketValue.value - totalCost.value
})

const totalDividend = computed(() => {
  return holdings.value.reduce((sum, h) => {
    if (h.totalDividend) return sum + h.totalDividend
    return sum
  }, 0)
})

const todayDividend = computed(() => {
  return holdings.value.reduce((sum, h) => {
    if (h.todayDividend) return sum + h.todayDividend
    return sum
  }, 0)
})

async function loadData() {
  try {
    holdings.value = await holdingService.getAllHoldings()
    marketData.value = await marketService.getMarketPrices()
  } catch (e) {
    console.error('Load data failed:', e)
    holdings.value = []
    marketData.value = {}
  }
}

function goToDetail(id: number) {
  uni.navigateTo({ url: `/pages/holding-detail/holding-detail?id=${id}` })
}

function goToAddHolding() {
  uni.navigateTo({ url: '/pages/holding-edit/holding-edit' })
}

onMounted(() => {
  loadData()
})

onShow(() => {
  const tabsStore = useTabsStore()
  tabsStore.setCurrentIndex(0)
})
</script>

<template>
  <scroll-view class="index-page" scroll-y>
    <view v-if="true" class="debug-marker">✅ Index Page Loaded</view>
    <view class="hero-section">
      <view class="header-area">
        <text class="greeting">👋 你好</text>
        <text class="date">{{ new Date().toLocaleDateString('zh-CN', { month: 'long', day: 'numeric', weekday: 'short' }) }}</text>
      </view>
      <view class="balance-section">
        <text class="balance-label">总市值</text>
        <text class="balance-value">¥{{ formatMoney(totalMarketValue) }}</text>
      </view>
      <view class="stats-row">
        <view class="stat-item">
          <text class="stat-value" :class="totalPnL >= 0 ? 'text-green' : 'text-red'">
            {{ totalPnL >= 0 ? '+' : '' }}¥{{ formatMoney(totalPnL) }}
          </text>
          <text class="stat-label">总盈亏</text>
        </view>
        <view class="stat-divider"></view>
        <view class="stat-item">
          <text class="stat-value text-green">¥{{ formatMoney(totalDividend) }}</text>
          <text class="stat-label">累计分红</text>
        </view>
        <view class="stat-divider"></view>
        <view class="stat-item">
          <text class="stat-value text-orange">¥{{ formatMoney(todayDividend) }}</text>
          <text class="stat-label">今日分红</text>
        </view>
      </view>
    </view>

    <view class="main-content">
      <view class="section-header">
        <text class="section-title">📊 持仓列表</text>
        <text class="add-btn" @click="goToAddHolding()">➕ 添加</text>
      </view>

      <view v-if="holdings.length > 0" class="holdings-list">
        <view v-for="h in holdings" :key="h.id" class="holding-card" @click="goToDetail(h.id)">
          <view class="card-left">
            <view class="stock-info">
              <text class="stock-name">{{ h.name }}</text>
              <text class="stock-code">{{ h.code }}</text>
            </view>
            <view class="stock-meta">
              <text class="meta-item">📦 {{ h.quantity }}股</text>
              <text class="meta-item">💰 成本 ¥{{ h.costPrice.toFixed(2) }}</text>
            </view>
          </view>
          <view class="card-right">
            <text class="current-price">¥{{ (marketData[h.code]?.price || h.costPrice).toFixed(2) }}</text>
            <text class="pnl" :class="(marketData[h.code]?.price || h.costPrice) >= h.costPrice ? 'text-green' : 'text-red'">
              {{ ((marketData[h.code]?.price || h.costPrice) >= h.costPrice ? '+' : '') + (((marketData[h.code]?.price || h.costPrice) - h.costPrice) * h.quantity).toFixed(2) }}
            </text>
          </view>
        </view>
      </view>

      <view v-else class="empty-state">
        <text class="empty-icon">📭</text>
        <text class="empty-text">暂无持仓</text>
        <button class="empty-btn" @click="goToAddHolding()">➕ 添加第一支持仓</button>
      </view>

      <view class="bottom-space"></view>
    </view>

    <TabBar />
  </scroll-view>
</template>

<style scoped>
.index-page {
  min-height: 100vh;
  background: #FEFCE8;
}

.debug-marker {
  position: fixed;
  top: calc(20px + env(safe-area-inset-top));
  left: 50%;
  transform: translateX(-50%);
  background: rgba(16, 185, 129, 0.95);
  color: #fff;
  padding: 6px 12px;
  border-radius: 20px;
  font-size: 11px;
  z-index: 1000;
  font-weight: 600;
}

.hero-section {
  background: linear-gradient(135deg, #FBBF24 0%, #F59E0B 100%);
  padding: 48px 16px 28px;
  padding-top: calc(60px + env(safe-area-inset-top));
  border-radius: 0 0 28px 28px;
}

.header-area {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 20px;
}

.greeting {
  font-size: 16px;
  color: rgba(255, 255, 255, 0.9);
}

.date {
  font-size: 13px;
  color: rgba(255, 255, 255, 0.7);
}

.balance-section {
  margin-bottom: 16px;
}

.balance-label {
  font-size: 14px;
  color: rgba(255, 255, 255, 0.8);
  display: block;
  margin-bottom: 4px;
}

.balance-value {
  font-size: 32px;
  font-weight: 800;
  color: #fff;
}

.stats-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  background: rgba(255, 255, 255, 0.15);
  border-radius: 16px;
  padding: 16px 0;
}

.stat-item {
  flex: 1;
  text-align: center;
}

.stat-value {
  font-size: 16px;
  font-weight: 700;
  color: #fff;
  display: block;
}

.stat-label {
  font-size: 12px;
  color: rgba(255, 255, 255, 0.7);
  margin-top: 4px;
  display: block;
}

.stat-divider {
  width: 1px;
  height: 32px;
  background: rgba(255, 255, 255, 0.2);
}

.text-green { color: #4ADE80; }
.text-red { color: #F87171; }
.text-orange { color: #FDE047; }

.main-content {
  padding: 0 16px;
}

.section-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 16px 0;
}

.section-title {
  font-size: 16px;
  font-weight: 700;
  color: #1E293B;
}

.add-btn {
  font-size: 13px;
  font-weight: 600;
  color: #FBBF24;
}

.holdings-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.holding-card {
  background: #fff;
  border-radius: 14px;
  padding: 16px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.04);
}

.card-left {
  flex: 1;
}

.stock-info {
  margin-bottom: 8px;
}

.stock-name {
  font-size: 16px;
  font-weight: 700;
  color: #1E293B;
  display: block;
}

.stock-code {
  font-size: 12px;
  color: #94A3B8;
}

.stock-meta {
  display: flex;
  gap: 12px;
}

.meta-item {
  font-size: 12px;
  color: #64748B;
}

.card-right {
  text-align: right;
}

.current-price {
  font-size: 16px;
  font-weight: 700;
  color: #1E293B;
  display: block;
}

.pnl {
  font-size: 13px;
  font-weight: 600;
  margin-top: 4px;
  display: block;
}

.empty-state {
  text-align: center;
  padding: 40px 20px;
}

.empty-icon {
  font-size: 48px;
  display: block;
  margin-bottom: 16px;
}

.empty-text {
  font-size: 14px;
  color: #94A3B8;
  display: block;
  margin-bottom: 20px;
}

.empty-btn {
  background: linear-gradient(135deg, #FBBF24 0%, #F59E0B 100%);
  color: #fff;
  border: none;
  border-radius: 12px;
  padding: 12px 24px;
  font-size: 14px;
  font-weight: 600;
}

.bottom-space {
  height: 80px;
}
</style>