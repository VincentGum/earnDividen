<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { onLoad } from '@dcloudio/uni-app'
import { useToastStore } from '@/stores/toast'
import * as holdingService from '@/services/holding-service'
import type { Holding } from '@/models/holding'

const toastStore = useToastStore()

const isEdit = ref(false)
const holdingId = ref(0)
const searchKeyword = ref('')
const searchResults = ref<{code: string; name: string; market: string}[]>([])
const selectedStock = ref<{code: string; name: string} | null>(null)

const quantity = ref('')
const costPrice = ref('')
const costMethod = ref<'avg' | 'fifo'>('avg')

const originalHolding = ref<Holding | null>(null)

async function loadHolding() {
  if (!holdingId.value) return
  const h = await holdingService.getHoldingById(holdingId.value)
  if (h) {
    originalHolding.value = h
    selectedStock.value = { code: h.code, name: h.name }
    quantity.value = String(h.quantity)
    costPrice.value = String(h.costPrice)
    costMethod.value = h.costMethod
    isEdit.value = true
  }
}

function onSearch() {
  holdingService.searchStocks(searchKeyword.value).then(res => {
    searchResults.value = res
  })
}

function selectStock(stock: {code: string; name: string}) {
  selectedStock.value = stock
  searchResults.value = []
}

async function save() {
  if (!selectedStock.value) {
    toastStore.show('请选择标的')
    return
  }
  if (!quantity.value || !costPrice.value) {
    toastStore.show('请填写完整信息')
    return
  }

  try {
    const data = {
      userId: 1,
      code: selectedStock.value.code,
      name: selectedStock.value.name,
      type: selectedStock.value.code.startsWith('51') ? 'qdii_etf' as const : 'stock' as const,
      quantity: Number(quantity.value),
      costPrice: Number(costPrice.value),
      costMethod: costMethod.value,
      sortOrder: 0
    }

    if (isEdit.value) {
      await holdingService.updateHolding(holdingId.value, data)
      toastStore.show('保存成功')
    } else {
      await holdingService.addHolding(data)
      toastStore.show('添加成功')
    }
    setTimeout(() => uni.navigateBack(), 500)
  } catch (e) {
    toastStore.show('保存失败')
  }
}

async function doDelete() {
  if (!holdingId.value) return
  try {
    await holdingService.deleteHolding(holdingId.value)
    toastStore.show('已删除')
    setTimeout(() => uni.navigateBack(), 500)
  } catch (e) {
    toastStore.show('删除失败')
  }
}

onLoad((options) => {
  if (options?.id) {
    holdingId.value = Number(options.id)
    loadHolding()
  }
})
</script>

<template>
  <scroll-view class="edit-page" scroll-y>
    <view class="page-header">
      <text class="back-btn" @click="uni.navigateBack()">←</text>
      <text class="page-title">{{ isEdit ? '✏️ 编辑持仓' : '➕ 添加持仓' }}</text>
      <text class="placeholder"></text>
    </view>

    <view class="page-content">
      <view v-if="!isEdit">
        <view class="search-box">
          <text class="search-icon">🔍</text>
          <input
            class="search-input"
            v-model="searchKeyword"
            placeholder="搜索代码或名称"
            @confirm="onSearch"
          />
        </view>
        <view v-if="searchResults.length > 0" class="search-results">
          <view v-for="s in searchResults" :key="s.code" class="search-item" @click="selectStock(s)">
            <view class="stock-info">
              <text class="stock-name">{{ s.name }}</text>
              <text class="stock-code">{{ s.code }} · {{ s.market }}</text>
            </view>
            <text class="select-btn">选择</text>
          </view>
        </view>
      </view>

      <view v-if="selectedStock" class="info-card">
        <text class="info-label">🎯 标的</text>
        <text class="info-value">{{ selectedStock.name }} · {{ selectedStock.code }}</text>
      </view>

      <view class="form-section">
        <view class="form-item">
          <text class="form-label">📊 持有数量</text>
          <input class="form-input" v-model="quantity" type="number" placeholder="请输入股数" />
        </view>

        <view class="form-item">
          <text class="form-label">💰 成本价</text>
          <input class="form-input" v-model="costPrice" type="digit" placeholder="每股成本" />
        </view>

        <view class="form-item">
          <text class="form-label">📐 成本口径</text>
          <picker mode="selector" :range="['平均成本', '先进先出']" :value="costMethod === 'avg' ? 0 : 1" @change="costMethod = ($event.detail.value === 0 ? 'avg' : 'fifo')">
            <view class="form-input picker">
              <text>{{ costMethod === 'avg' ? '平均成本' : '先进先出' }}</text>
              <text class="picker-arrow">›</text>
            </view>
          </picker>
        </view>
      </view>

      <view class="bottom-space"></view>
    </view>

    <view class="bottom-actions">
      <button class="action-btn primary" @click="save">{{ isEdit ? '💾 保存修改' : '✅ 保存' }}</button>
      <button v-if="isEdit" class="action-btn delete" @click="doDelete()">🗑️ 删除持仓</button>
    </view>
  </scroll-view>
</template>

<style scoped>
.edit-page {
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

.search-box {
  display: flex;
  align-items: center;
  background: #FEFCE8;
  border-radius: 12px;
  padding: 0 14px;
  height: 48px;
  margin-bottom: 12px;
}

.search-icon {
  font-size: 16px;
  margin-right: 8px;
}

.search-input {
  flex: 1;
  height: 100%;
  font-size: 14px;
  background: transparent;
  border: none;
}

.search-results {
  background: #fff;
  border-radius: 12px;
  overflow: hidden;
}

.search-item {
  display: flex;
  align-items: center;
  padding: 14px 16px;
  border-bottom: 1px solid #F1F5F9;
}

.search-item:last-child {
  border-bottom: none;
}

.stock-info {
  flex: 1;
}

.stock-name {
  font-size: 14px;
  font-weight: 600;
  color: #1E293B;
  display: block;
}

.stock-code {
  font-size: 12px;
  color: #94A3B8;
}

.select-btn {
  font-size: 13px;
  color: #FBBF24;
  font-weight: 600;
}

.info-card {
  background: #fff;
  border-radius: 12px;
  padding: 16px;
  margin-bottom: 20px;
}

.info-label {
  font-size: 12px;
  color: #94A3B8;
  display: block;
  margin-bottom: 4px;
}

.info-value {
  font-size: 16px;
  font-weight: 600;
  color: #1E293B;
}

.form-section {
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
  margin-bottom: 10px;
}

.action-btn:last-child {
  margin-bottom: 0;
}

.action-btn.primary {
  background: linear-gradient(135deg, #FBBF24 0%, #F59E0B 100%);
  color: #fff;
}

.action-btn.delete {
  background: #FEF2F2;
  color: #EF4444;
}
</style>