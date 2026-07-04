<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { onShow } from '@dcloudio/uni-app'
import { useUserStore } from '@/stores/user'
import { useToastStore } from '@/stores/toast'
import { useTabsStore } from '@/stores/tabs'
import TabBar from '@/components/TabBar.vue'

const userStore = useUserStore()
const toastStore = useToastStore()

const user = ref({
  nickName: '用户',
  avatar: '',
  level: 'Lv.1',
  totalDividend: 12580.50,
  totalTrades: 42,
  holdings: 8
})

function goToSettings() {
  uni.navigateTo({ url: '/pages/settings/settings' })
}

function goToFeedback() {
  toastStore.show('反馈功能开发中')
}

function goToAbout() {
  toastStore.show('关于页面开发中')
}

onMounted(() => {})

onShow(() => {
  const tabsStore = useTabsStore()
  tabsStore.setCurrentIndex(2)
})
</script>

<template>
  <scroll-view class="mine-page" scroll-y>
    <view class="page-header">
      <view class="user-info">
        <view class="avatar-wrapper">
          <text class="avatar-icon">👤</text>
          <text class="level-tag">{{ user.level }}</text>
        </view>
        <view class="user-detail">
          <text class="user-name">{{ user.nickName }}</text>
          <text class="user-desc">坚持记录第 128 天</text>
        </view>
        <text class="settings-btn" @click="goToSettings()">⚙️</text>
      </view>

      <view class="stats-row">
        <view class="stat-item">
          <text class="stat-value">¥{{ user.totalDividend.toLocaleString() }}</text>
          <text class="stat-label">累计分红</text>
        </view>
        <view class="stat-divider"></view>
        <view class="stat-item">
          <text class="stat-value">{{ user.totalTrades }}</text>
          <text class="stat-label">交易次数</text>
        </view>
        <view class="stat-divider"></view>
        <view class="stat-item">
          <text class="stat-value">{{ user.holdings }}</text>
          <text class="stat-label">持仓数量</text>
        </view>
      </view>
    </view>

    <view class="main-content">
      <view class="vip-card">
        <view class="vip-header">
          <text class="vip-icon">👑</text>
          <text class="vip-title">会员特权</text>
          <text class="vip-badge">免费</text>
        </view>
        <view class="vip-benefits">
          <text class="benefit-item">✓ 无限持仓记录</text>
          <text class="benefit-item">✓ 完整交易历史</text>
          <text class="benefit-item">✓ 分红日历提醒</text>
        </view>
      </view>

      <view class="menu-card">
        <view class="menu-item" @click="goToFeedback()">
          <text class="menu-icon">💬</text>
          <text class="menu-text">意见反馈</text>
          <text class="menu-arrow">›</text>
        </view>
        <view class="menu-item" @click="goToAbout()">
          <text class="menu-icon">ℹ️</text>
          <text class="menu-text">关于我们</text>
          <text class="menu-arrow">›</text>
        </view>
      </view>

      <view class="tips-card">
        <text class="tips-icon">💡</text>
        <text class="tips-text">坚持记录，复利增长！定期查看分红日历，不错过每一笔收益。</text>
      </view>

      <view class="bottom-space"></view>
    </view>

    <TabBar />
  </scroll-view>
</template>

<style scoped>
.mine-page {
  min-height: 100vh;
  background: #FEFCE8;
}

.page-header {
  background: linear-gradient(135deg, #FBBF24 0%, #F59E0B 100%);
  padding: 24px 16px;
  padding-top: calc(24px + env(safe-area-inset-top));
  border-radius: 0 0 28px 28px;
}

.user-info {
  display: flex;
  align-items: center;
  margin-bottom: 20px;
}

.avatar-wrapper {
  position: relative;
  margin-right: 12px;
}

.avatar-icon {
  width: 52px;
  height: 52px;
  background: rgba(255, 255, 255, 0.2);
  border-radius: 14px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 24px;
}

.level-tag {
  position: absolute;
  bottom: -4px;
  left: 50%;
  transform: translateX(-50%);
  background: #FDE047;
  color: #1E293B;
  font-size: 10px;
  font-weight: 700;
  padding: 1px 6px;
  border-radius: 6px;
}

.user-detail {
  flex: 1;
}

.user-name {
  font-size: 18px;
  font-weight: 700;
  color: #fff;
  display: block;
}

.user-desc {
  font-size: 12px;
  color: rgba(255, 255, 255, 0.7);
}

.settings-btn {
  font-size: 20px;
  color: rgba(255, 255, 255, 0.9);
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

.main-content {
  padding: 0 16px;
}

.vip-card {
  background: #fff;
  border-radius: 16px;
  padding: 16px;
  margin-top: -16px;
  margin-bottom: 12px;
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.08);
}

.vip-header {
  display: flex;
  align-items: center;
  margin-bottom: 12px;
}

.vip-icon {
  font-size: 18px;
  margin-right: 8px;
}

.vip-title {
  font-size: 15px;
  font-weight: 700;
  color: #1E293B;
  flex: 1;
}

.vip-badge {
  background: linear-gradient(135deg, #FBBF24 0%, #F59E0B 100%);
  color: #fff;
  font-size: 11px;
  font-weight: 600;
  padding: 2px 8px;
  border-radius: 6px;
}

.vip-benefits {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.benefit-item {
  font-size: 13px;
  color: #64748B;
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

.menu-arrow {
  font-size: 14px;
  color: #CBD5E1;
}

.tips-card {
  background: #FEFCE8;
  border-radius: 12px;
  padding: 14px 16px;
  display: flex;
  gap: 10px;
}

.tips-icon {
  font-size: 16px;
}

.tips-text {
  flex: 1;
  font-size: 13px;
  color: #92400E;
  line-height: 1.5;
}

.bottom-space {
  height: 80px;
}
</style>