<script setup lang="ts">
import { onMounted } from 'vue'
import { useUserStore } from '@/stores/user'
import { useToastStore } from '@/stores/toast'
import { initMockData } from '@/services/mock/mock-init'

const userStore = useUserStore()
const toastStore = useToastStore()

onMounted(() => {
  initMockData()
})

async function handleLogin() {
  try {
    initMockData()
    await userStore.login()
    toastStore.show('登录成功')
    setTimeout(() => {
      uni.reLaunch({ url: '/pages/index/index' })
    }, 300)
  } catch (e) {
    console.error('Login failed:', e)
    toastStore.show('登录失败')
  }
}

function goProtocol() {
  toastStore.show('协议页面开发中')
}
</script>

<template>
  <view class="login-page">
    <view class="login-content">
      <view class="logo-section">
        <view class="logo-box">
          <text class="logo-icon">🌱</text>
        </view>
        <text class="app-name">股息复利</text>
        <text class="app-slogan">记录收益，跟时间做朋友</text>
      </view>

      <view class="features">
        <view class="feature-item">
          <view class="feature-circle">
            <text class="feature-icon">📊</text>
          </view>
          <text class="feature-text">看清收益</text>
        </view>
        <view class="feature-item">
          <view class="feature-circle">
            <text class="feature-icon">📅</text>
          </view>
          <text class="feature-text">分红日历</text>
        </view>
        <view class="feature-item">
          <view class="feature-circle">
            <text class="feature-icon">🔮</text>
          </view>
          <text class="feature-text">复利预估</text>
        </view>
      </view>

      <button class="login-btn" @click="handleLogin">
        <text class="btn-icon">💬</text>
        <text class="btn-text">微信一键登录</text>
      </button>

      <text class="version">v1.0.0-BETA</text>

      <view class="protocol">
        <text>登录即表示同意</text>
        <text class="protocol-link" @click="goProtocol">《用户协议》</text>
        <text>和</text>
        <text class="protocol-link" @click="goProtocol">《隐私政策》</text>
      </view>
    </view>
  </view>
</template>

<style scoped>
.login-page {
  height: 100vh;
  background: linear-gradient(180deg, #FEFCE8 0%, #fff 100%);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  overflow: hidden;
}

.login-content {
  width: 100%;
  padding: 0 40px;
  display: flex;
  flex-direction: column;
  align-items: center;
}

.logo-section {
  text-align: center;
  margin-bottom: 60px;
}

.logo-box {
  width: 80px;
  height: 80px;
  background: linear-gradient(135deg, #FBBF24 0%, #F59E0B 100%);
  border-radius: 20px;
  margin: 0 auto 24px;
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 8px 24px rgba(245, 158, 11, 0.3);
}

.logo-icon {
  font-size: 36px;
}

.app-name {
  font-size: 24px;
  font-weight: 800;
  color: #1E293B;
  display: block;
  margin-bottom: 8px;
  letter-spacing: -0.5px;
}

.app-slogan {
  font-size: 14px;
  color: #94A3B8;
}

.features {
  display: flex;
  justify-content: center;
  gap: 40px;
  margin-bottom: 60px;
}

.feature-item {
  text-align: center;
}

.feature-circle {
  width: 48px;
  height: 48px;
  background: #FEF3C7;
  border-radius: 14px;
  display: flex;
  align-items: center;
  justify-content: center;
  margin: 0 auto 10px;
}

.feature-icon {
  font-size: 20px;
}

.feature-text {
  font-size: 13px;
  color: #64748B;
  font-weight: 500;
}

.login-btn {
  width: 80%;
  height: 52px;
  background: linear-gradient(135deg, #FBBF24 0%, #F59E0B 100%);
  border-radius: 14px;
  border: none;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  margin-bottom: 16px;
  box-shadow: 0 4px 16px rgba(251, 191, 36, 0.25);
}

.btn-icon {
  font-size: 18px;
}

.btn-text {
  font-size: 16px;
  font-weight: 600;
  color: #fff;
}

.version {
  font-size: 11px;
  color: #CBD5E1;
  margin-bottom: 16px;
}

.protocol {
  font-size: 12px;
  color: #94A3B8;
  line-height: 1.8;
}

.protocol-link {
  color: #FBBF24;
}

.bottom-decoration {
  width: 100%;
  height: 200px;
  background: linear-gradient(180deg, transparent 0%, rgba(251, 191, 36, 0.05) 100%);
}
</style>