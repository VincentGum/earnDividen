<script setup lang="ts">
import { ref, onMounted, computed } from 'vue'
import { onLoad } from '@dcloudio/uni-app'
import * as holdingService from '@/services/holding-service'
import * as transactionService from '@/services/transaction-service'
import * as marketService from '@/services/market-service'
import { formatMoney } from '@/utils/format-util'
import { getTodayStr } from '@/utils/date-util'
import { useToastStore } from '@/stores/toast'
import type { Holding, Transaction, Quote } from '@/models/holding'

const toastStore = useToastStore()
const holdingId = ref(0)
const holding = ref<Holding | null>(null)
const marketData = ref<Record<string, Quote>>({})
const transactions = ref<Transaction[]>([])
const showActionSheet = ref(false)
const selectedTxId = ref(0)

const currentPrice = computed(() => {
  if (!holding.value) return 0
  return marketData.value[holding.value.code]?.price || holding.value.costPrice
})

const currentValue = computed(() => {
  if (!holding.value) return 0
  return currentPrice.value * holding.value.quantity
})

const totalCost = computed(() => {
  if (!holding.value) return 0
  return holding.value.costPrice * holding.value.quantity
})

const totalPnL = computed(() => {
  return currentValue.value - totalCost.value
})

const totalDividend = computed(() => {
  return transactions.value
    .filter(t => t.type === 'dividend')
    .reduce((sum, t) => sum + (t.total ?? (t.perShare ?? 0) * (t.quantity ?? 0)), 0)
})

async function loadData() {
  if (!holdingId.value) return
  holding.value = await holdingService.getHoldingById(holdingId.value) || null
  marketData.value = await marketService.getMarketPrices()
  transactions.value = await transactionService.getTransactionsByHolding(holdingId.value)
}

function goToEdit() {
  uni.navigateTo({ url: `/pages/holding-edit/holding-edit?id=${holdingId.value}` })
}

function goToAddTransaction() {
  uni.navigateTo({ url: `/pages/add-transaction/add-transaction?holdingId=${holdingId.value}` })
}

function onTxLongPress(txId: number) {
  selectedTxId.value = txId
  showActionSheet.value = true
}

function closeActionSheet() {
  showActionSheet.value = false
}

async function editTransaction(txId: number) {
  closeActionSheet()
  uni.navigateTo({ url: `/pages/add-transaction/add-transaction?holdingId=${holdingId.value}&txId=${txId}` })
}

async function deleteTransaction(txId: number) {
  closeActionSheet()
  try {
    await transactionService.deleteTransaction(txId)
    toastStore.show('删除成功')
    transactions.value = await transactionService.getTransactionsByHolding(holdingId.value)
    marketData.value = await marketService.getMarketPrices()
  } catch (e) {
    toastStore.show('删除失败')
  }
}

onLoad((options) => {
  if (options?.id) {
    holdingId.value = Number(options.id)
    loadData()
  }
})
</script>

<template>
  <scroll-view class="detail-page" scroll-y>
    <view class="page-header">
      <text class="back-btn" @click="uni.navigateBack()">←</text>
      <text class="page-title">持仓详情</text>
      <text class="placeholder"></text>
    </view>

    <view class="page-content" v-if="holding">
      <view class="stats-card">
        <view class="card-header">
          <text class="card-icon">📊</text>
          <text class="card-title">{{ holding.name }}</text>
          <text class="card-code">{{ holding.code }}</text>
        </view>
        <view class="stat-row">
          <view class="stat-item">
            <text class="stat-icon">💰</text>
            <text class="stat-label">总市值</text>
            <text class="stat-value">¥{{ formatMoney(currentValue) }}</text>
          </view>
          <view class="stat-divider"></view>
          <view class="stat-item">
            <text class="stat-icon">{{ totalPnL >= 0 ? '📈' : '📉' }}</text>
            <text class="stat-label">总盈亏</text>
            <text class="stat-value" :class="totalPnL >= 0 ? 'text-green' : 'text-red'">
              {{ totalPnL >= 0 ? '+' : '' }}¥{{ formatMoney(totalPnL) }}
            </text>
          </view>
          <view class="stat-divider"></view>
          <view class="stat-item">
            <text class="stat-icon">💵</text>
            <text class="stat-label">股利收益</text>
            <text class="stat-value text-green">¥{{ formatMoney(totalDividend) }}</text>
          </view>
        </view>
      </view>

      <view class="info-card">
        <view class="info-row">
          <text class="info-label">📦 持仓数量</text>
          <text class="info-value">{{ holding.quantity }}股</text>
        </view>
        <view class="info-row">
          <text class="info-label">💰 成本价</text>
          <text class="info-value">¥{{ holding.costPrice.toFixed(2) }}</text>
        </view>
        <view class="info-row">
          <text class="info-label">📊 当前价</text>
          <text class="info-value">¥{{ currentPrice.toFixed(2) }}</text>
        </view>
        <view class="info-row">
          <text class="info-label">📐 成本口径</text>
          <text class="info-value">{{ holding.costMethod === 'avg' ? '平均成本' : '先进先出' }}</text>
        </view>
      </view>

      <view class="section-header">
        <text class="section-title">📝 交易记录</text>
        <text class="add-btn" @click="goToAddTransaction()">➕ 添加</text>
      </view>

      <view v-if="transactions.length > 0" class="tx-list">
        <view v-for="tx in transactions" :key="tx.id" class="tx-item" @longpress="onTxLongPress(tx.id)">
          <view class="tx-left">
            <text class="tx-icon">{{ tx.type === 'buy' ? '🛒' : tx.type === 'sell' ? '📤' : tx.type === 'dividend' ? '💰' : '🔄' }}</text>
            <view class="tx-info">
              <text class="tx-type">{{ tx.type === 'buy' ? '买入' : tx.type === 'sell' ? '卖出' : tx.type === 'dividend' ? '分红' : '复投' }}</text>
              <text class="tx-date">{{ tx.date }}</text>
            </view>
          </view>
          <view class="tx-right">
            <text class="tx-value" :class="tx.type === 'buy' ? 'text-red' : tx.type === 'sell' || tx.type === 'dividend' || tx.type === 'dividend_reinvest' ? 'text-green' : ''">
              {{ tx.type === 'buy' ? '-' : '+' }}¥{{ formatMoney(tx.total || 0) }}
            </text>
          </view>
        </view>
      </view>

      <view v-else class="empty-state">
        <text class="empty-icon">📭</text>
        <text class="empty-text">暂无交易记录</text>
      </view>

      <view class="bottom-space"></view>
    </view>

    <view class="bottom-actions">
      <button class="action-btn edit" @click="goToEdit()">✏️ 编辑</button>
      <button class="action-btn primary" @click="goToAddTransaction()">📝 记录交易</button>
    </view>

    <view v-if="showActionSheet" class="action-mask" @click="closeActionSheet()">
      <view class="action-sheet">
        <view class="sheet-btn edit" @click="editTransaction(selectedTxId)">✏️ 编辑</view>
        <view class="sheet-btn delete" @click="deleteTransaction(selectedTxId)">🗑️ 删除</view>
        <view class="sheet-btn cancel" @click="closeActionSheet()">取消</view>
      </view>
    </view>
  </scroll-view>
</template>

<style scoped>
.detail-page {
  min-height: 100vh;
  background: #FEFCE8;
}

.page-header {
  background: linear-gradient(135deg, #FBBF24 0%, #F59E0B 100%);
  padding: 16px;
  padding-top: calc(16px + env(safe-area-inset-top));
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.back-btn {
  font-size: 18px;
  color: #fff;
  padding: 8px;
}

.page-title {
  font-size: 17px;
  font-weight: 600;
  color: #fff;
}

.placeholder {
  width: 32px;
}

.page-content {
  padding: 16px;
  padding-bottom: 120px;
}

.stats-card {
  background: #fff;
  border-radius: 16px;
  padding: 20px;
  margin-bottom: 12px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.04);
}

.card-header {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 16px;
}

.card-icon {
  font-size: 22px;
}

.card-title {
  font-size: 20px;
  font-weight: 800;
  color: #1E293B;
}

.card-code {
  font-size: 13px;
  color: #94A3B8;
  margin-left: auto;
}

.stat-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.stat-item {
  flex: 1;
  text-align: center;
}

.stat-icon {
  font-size: 18px;
  display: block;
  margin-bottom: 6px;
}

.stat-label {
  font-size: 12px;
  color: #94A3B8;
  display: block;
  margin-bottom: 4px;
}

.stat-value {
  font-size: 16px;
  font-weight: 700;
  color: #1E293B;
}

.stat-divider {
  width: 1px;
  height: 48px;
  background: #E2E8F0;
}

.text-green { color: #10B981; }
.text-red { color: #EF4444; }

.info-card {
  background: #fff;
  border-radius: 12px;
  padding: 16px;
  margin-bottom: 16px;
}

.info-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 10px 0;
  border-bottom: 1px solid #F1F5F9;
}

.info-row:last-child {
  border-bottom: none;
}

.info-label {
  font-size: 14px;
  color: #64748B;
}

.info-value {
  font-size: 14px;
  font-weight: 600;
  color: #1E293B;
}

.section-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 12px;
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

.tx-list {
  background: #fff;
  border-radius: 12px;
  overflow: hidden;
}

.tx-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 14px 16px;
  border-bottom: 1px solid #F1F5F9;
}

.tx-item:last-child {
  border-bottom: none;
}

.tx-left {
  display: flex;
  align-items: center;
  gap: 12px;
}

.tx-icon {
  font-size: 18px;
}

.tx-info {
  display: flex;
  flex-direction: column;
}

.tx-type {
  font-size: 14px;
  font-weight: 600;
  color: #1E293B;
}

.tx-date {
  font-size: 12px;
  color: #94A3B8;
}

.tx-right {
  text-align: right;
}

.tx-value {
  font-size: 14px;
  font-weight: 700;
}

.empty-state {
  text-align: center;
  padding: 40px 20px;
}

.empty-icon {
  font-size: 40px;
  display: block;
  margin-bottom: 12px;
}

.empty-text {
  font-size: 14px;
  color: #94A3B8;
}

.bottom-space {
  height: 24px;
}

.bottom-actions {
  position: fixed;
  bottom: 0;
  left: 0;
  right: 0;
  padding: 12px 16px;
  padding-bottom: calc(12px + env(safe-area-inset-bottom));
  background: #fff;
  display: flex;
  gap: 12px;
}

.action-btn {
  flex: 1;
  height: 50px;
  border-radius: 12px;
  font-size: 15px;
  font-weight: 600;
  border: none;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
}

.action-btn.edit {
  background: #FEFCE8;
  color: #FBBF24;
}

.action-btn.primary {
  background: linear-gradient(135deg, #FBBF24 0%, #F59E0B 100%);
  color: #fff;
}

.action-mask {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.5);
  display: flex;
  align-items: flex-end;
  z-index: 1000;
}

.action-sheet {
  width: 100%;
  background: #fff;
  border-radius: 16px 16px 0 0;
  padding-bottom: env(safe-area-inset-bottom);
}

.sheet-btn {
  height: 52px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 16px;
  font-weight: 600;
  border-bottom: 1px solid #F1F5F9;
}

.sheet-btn:last-child {
  border-bottom: none;
}

.sheet-btn.edit {
  color: #FBBF24;
}

.sheet-btn.delete {
  color: #EF4444;
}

.sheet-btn.cancel {
  color: #64748B;
  margin-top: 8px;
  background: #F8FAFC;
}
</style>