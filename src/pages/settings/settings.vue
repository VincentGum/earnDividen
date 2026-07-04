<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useToastStore } from '@/stores/toast'
import { useUserStore } from '@/stores/user'

const toastStore = useToastStore()
const userStore = useUserStore()

const cacheSize = ref('0 KB')

function calcCacheSize() {
  try {
    const keys = uni.getStorageInfoSync().keys
    let total = 0
    keys.forEach((k: string) => {
      const v = uni.getStorageSync(k)
      total += JSON.stringify(v).length
    })
    cacheSize.value = total > 1024 ? (total / 1024).toFixed(1) + ' KB' : total + ' B'
  } catch (e) {
    cacheSize.value = '未知'
  }
}

function clearCache() {
  try {
    const info = uni.getStorageInfoSync()
    info.keys.forEach((k: string) => {
      if (k !== 'dividend_compound_mock_db') {
        uni.removeStorageSync(k)
      }
    })
    calcCacheSize()
    toastStore.show('缓存已清除')
  } catch (e) {
    toastStore.show('清除失败')
  }
}

function exportData() {
  toastStore.show('导出功能开发中')
}

function logout() {
  uni.showModal({
    title: '确认退出',
    content: '退出后将清除本地数据',
    success: (res) => {
      if (res.confirm) {
        userStore.logout()
        toastStore.show('已退出')
        uni.reLaunch({ url: '/pages/login/login' })
      }
    }
  })
}

onMounted(() => {
  calcCacheSize()
})
</script>

<template>
  <scroll-view class="settings-page" scroll-y>
    <view class="page-header">
      <text class="back-btn" @click="uni.navigateBack()">←</text>
      <text class="page-title">⚙️ 设置</text>
      <text class="placeholder"></text>
    </view>

    <view class="page-content">
      <view class="menu-card">
        <view class="menu-item" @click="clearCache">
          <text class="menu-icon">🗑️</text>
          <text class="menu-text">清除缓存</text>
          <text class="menu-right">
            <text class="menu-value">{{ cacheSize }}</text>
            <text class="menu-arrow">›</text>
          </text>
        </view>
        <view class="menu-item" @click="exportData">
          <text class="menu-icon">📤</text>
          <text class="menu-text">导出数据</text>
          <text class="menu-arrow">›</text>
        </view>
      </view>

      <view class="menu-card">
        <view class="menu-item">
          <text class="menu-icon">📄</text>
          <text class="menu-text">用户协议</text>
          <text class="menu-arrow">›</text>
        </view>
        <view class="menu-item">
          <text class="menu-icon">🔒</text>
          <text class="menu-text">隐私政策</text>
          <text class="menu-arrow">›</text>
        </view>
        <view class="menu-item">
          <text class="menu-icon">ℹ️</text>
          <text class="menu-text">版本</text>
          <text class="menu-value">v1.0.0</text>
        </view>
      </view>

      <button class="logout-btn" @click="logout">🚪 退出登录</button>

      <view class="bottom-space"></view>
    </view>
  </scroll-view>
</template>

<style scoped>
.settings-page {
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
}

.menu-card {
  background: #fff;
  border-radius: 12px;
  overflow: hidden;
  margin-bottom: 12px;
}

.menu-item {
  display: flex;
  align-items: center;
  padding: 14px 16px;
  border-bottom: 1px solid #F1F5F9;
}

.menu-item:last-child {
  border-bottom: none;
}

.menu-icon {
  font-size: 18px;
  margin-right: 12px;
}

.menu-text {
  flex: 1;
  font-size: 14px;
  color: #1E293B;
}

.menu-right {
  display: flex;
  align-items: center;
  gap: 4px;
}

.menu-value {
  font-size: 12px;
  color: #94A3B8;
}

.menu-arrow {
  font-size: 14px;
  color: #CBD5E1;
}

.logout-btn {
  width: 100%;
  height: 50px;
  border-radius: 12px;
  background: #FEF2F2;
  color: #EF4444;
  font-size: 15px;
  font-weight: 600;
  border: none;
  margin-top: 20px;
}

.bottom-space {
  height: 100px;
}
</style>