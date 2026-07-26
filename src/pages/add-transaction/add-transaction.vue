<script setup lang="ts">
import { ref, onMounted, computed } from 'vue'
import { onLoad } from '@dcloudio/uni-app'
import { useToastStore } from '@/stores/toast'
import * as transactionService from '@/services/transaction-service'
import * as holdingService from '@/services/holding-service'
import { getTodayStr } from '@/utils/date-util'
import type { Holding, Transaction } from '@/models/holding'

const toastStore = useToastStore()

const holdingId = ref(0)
const txId = ref(0)
const holding = ref<Holding | null>(null)
const editingTx = ref<Transaction | null>(null)

type TransactionInput = Omit<Transaction, 'id' | 'createdAt'>

const txTypes = [
  { key: 'buy', label: '买入', icon: '🛒' },
  { key: 'sell', label: '卖出', icon: '📤' },
  { key: 'dividend', label: '分红', icon: '💰' },
  { key: 'dividend_reinvest', label: '复投', icon: '🔄' },
] as const

const currentType = ref<'buy' | 'sell' | 'dividend' | 'dividend_reinvest'>('buy')
const date = ref(getTodayStr())
const quantity = ref('')
const price = ref('')
const fee = ref('')
const perShare = ref('')
const note = ref('')

async function loadHolding() {
  if (!holdingId.value) return
  holding.value = await holdingService.getHoldingById(holdingId.value) || null
}

async function loadTransaction() {
  if (!txId.value) return
  const txs = await transactionService.getTransactionsByHolding(holdingId.value)
  editingTx.value = txs.find(t => t.id === txId.value) || null
  if (editingTx.value) {
    currentType.value = editingTx.value.type as any
    date.value = editingTx.value.date
    quantity.value = editingTx.value.quantity ? editingTx.value.quantity.toString() : ''
    price.value = editingTx.value.price ? editingTx.value.price.toString() : ''
    fee.value = editingTx.value.fee ? editingTx.value.fee.toString() : ''
    perShare.value = editingTx.value.perShare ? editingTx.value.perShare.toString() : ''
    note.value = editingTx.value.note || ''
  }
}

function onDateChange(e: any) {
  date.value = e.detail.value
}

async function save() {
  if (!holdingId.value) {
    toastStore.show('参数错误')
    return
  }

  try {
    const data: TransactionInput = {
      userId: 1,
      holdingId: holdingId.value,
      type: currentType.value,
      date: date.value,
      note: note.value || undefined,
    }

    if (currentType.value === 'buy' || currentType.value === 'sell') {
      if (!quantity.value || !price.value) {
        toastStore.show('请填写数量和价格')
        return
      }
      data.quantity = Number(quantity.value)
      data.price = Number(price.value)
      data.fee = fee.value ? Number(fee.value) : 0
    } else if (currentType.value === 'dividend') {
      if (!perShare.value) {
        toastStore.show('请填写每股分红')
        return
      }
      data.perShare = Number(perShare.value)
      data.quantity = holding.value?.quantity || 0
      data.total = data.perShare * data.quantity
    } else if (currentType.value === 'dividend_reinvest') {
      if (!price.value) {
        toastStore.show('请填写价格')
        return
      }
      data.price = Number(price.value)
    }

    if (txId.value) {
      await transactionService.deleteTransaction(txId.value)
    }
    await transactionService.addTransaction(data)
    toastStore.show('保存成功')
    setTimeout(() => uni.navigateBack(), 500)
  } catch (e) {
    toastStore.show('保存失败')
  }
}

onLoad((options) => {
  if (options?.holdingId) {
    holdingId.value = Number(options.holdingId)
    loadHolding()
  }
  if (options?.txId) {
    txId.value = Number(options.txId)
    loadTransaction()
  }
})
</script>

<template>
  <scroll-view class="tx-page" scroll-y>
    <view class="page-header">
      <text class="back-btn" @click="uni.navigateBack()">←</text>
      <text class="page-title">{{ txId ? '✏️ 编辑交易' : '📝 记录交易' }}</text>
      <text class="placeholder"></text>
    </view>

    <view class="page-content">
      <view class="stock-card">
        <text class="stock-name">{{ holding?.name }}</text>
        <text class="stock-code">{{ holding?.code }}</text>
      </view>

      <view class="type-tabs">
        <view
          v-for="t in txTypes"
          :key="t.key"
          class="type-tab"
          :class="{ active: currentType === t.key }"
          @click="currentType = t.key"
        >
          <text class="tab-icon">{{ t.icon }}</text>
          <text class="tab-text">{{ t.label }}</text>
        </view>
      </view>

      <view class="form-card">
        <view class="form-item">
          <text class="form-label">📅 日期</text>
          <picker mode="date" :value="date" @change="onDateChange">
            <view class="form-input picker">
              <text>{{ date }}</text>
              <text class="picker-arrow">›</text>
            </view>
          </picker>
        </view>

        <view v-if="currentType === 'buy' || currentType === 'sell'">
          <view class="form-item">
            <text class="form-label">📊 数量</text>
            <input class="form-input" v-model="quantity" type="number" placeholder="请输入" />
          </view>

          <view class="form-item">
            <text class="form-label">💰 价格</text>
            <input class="form-input" v-model="price" type="digit" placeholder="请输入" />
          </view>

          <view class="form-item">
            <text class="form-label">💸 费用（可选）</text>
            <input class="form-input" v-model="fee" type="digit" placeholder="交易费用" />
          </view>
        </view>

        <view v-if="currentType === 'dividend'">
          <view class="form-item">
            <text class="form-label">💵 每股分红</text>
            <input class="form-input" v-model="perShare" type="digit" placeholder="请输入" />
          </view>
          <view class="form-hint">
            <text class="hint-icon">ℹ️</text>
            <text class="hint-text">数量：{{ holding?.quantity || 0 }} 股</text>
          </view>
        </view>

        <view v-if="currentType === 'dividend_reinvest'">
          <view class="form-item">
            <text class="form-label">💰 价格</text>
            <input class="form-input" v-model="price" type="digit" placeholder="请输入" />
          </view>
        </view>

        <view class="form-item">
          <text class="form-label">📝 备注（可选）</text>
          <input class="form-input" v-model="note" placeholder="添加备注" />
        </view>
      </view>

      <view class="bottom-space"></view>
    </view>

    <view class="bottom-actions">
      <button class="action-btn primary" @click="save">✅ 保存</button>
    </view>
  </scroll-view>
</template>

<style scoped>
.tx-page {
  min-height: 100vh;
  background: #FEFCE8;
}

.page-header {
  background: #fff;
  padding: 16px;
  padding-top: calc(16px + env(safe-area-inset-top));
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.back-btn {
  font-size: 18px;
  color: #1E293B;
  padding: 8px;
}

.page-title {
  font-size: 17px;
  font-weight: 600;
  color: #1E293B;
}

.placeholder {
  width: 32px;
}

.page-content {
  padding: 16px;
  padding-bottom: 120px;
}

.stock-card {
  background: linear-gradient(135deg, #FBBF24 0%, #F59E0B 100%);
  border-radius: 12px;
  padding: 16px;
  margin-bottom: 16px;
}

.stock-name {
  font-size: 16px;
  font-weight: 700;
  color: #fff;
  display: block;
}

.stock-code {
  font-size: 12px;
  color: rgba(255, 255, 255, 0.7);
}

.type-tabs {
  display: flex;
  gap: 8px;
  margin-bottom: 16px;
}

.type-tab {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 12px 8px;
  border-radius: 10px;
  background: #fff;
  border: 2px solid transparent;
}

.type-tab.active {
  background: #FEF3C7;
  border-color: #F59E0B;
}

.tab-icon {
  font-size: 18px;
  margin-bottom: 4px;
}

.tab-text {
  font-size: 12px;
  font-weight: 600;
  color: #64748B;
}

.type-tab.active .tab-text {
  color: #F59E0B;
}

.form-card {
  background: #fff;
  border-radius: 12px;
  padding: 16px;
}

.form-item {
  margin-bottom: 16px;
}

.form-item:last-child {
  margin-bottom: 0;
}

.form-label {
  font-size: 13px;
  color: #64748B;
  display: block;
  margin-bottom: 8px;
}

.form-input {
  height: 48px;
  background: #FEFCE8;
  border-radius: 10px;
  padding: 0 14px;
  font-size: 15px;
  color: #1E293B;
  display: flex;
  align-items: center;
}

.form-input.picker {
  justify-content: space-between;
}

.picker-arrow {
  color: #CBD5E1;
}

.form-hint {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 10px;
  background: #FEFCE8;
  border-radius: 8px;
  margin-top: 4px;
}

.hint-icon {
  font-size: 12px;
}

.hint-text {
  font-size: 12px;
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
  box-shadow: 0 -1px 3px rgba(0, 0, 0, 0.04);
}

.action-btn {
  width: 100%;
  height: 50px;
  border-radius: 12px;
  font-size: 15px;
  font-weight: 600;
  border: none;
}

.action-btn.primary {
  background: linear-gradient(135deg, #FBBF24 0%, #F59E0B 100%);
  color: #fff;
}
</style>