<script setup lang="ts">
import { useToastStore } from '@/stores/toast'
const toastStore = useToastStore()
</script>

<template>
  <view class="app">
    <slot />
    <view v-if="toastStore.visible" class="global-toast">
      <text>{{ toastStore.message }}</text>
    </view>
  </view>
</template>

<style>
page {
  font-family: -apple-system, BlinkMacSystemFont, 'PingFang SC', 'Hiragino Sans GB', 'Microsoft YaHei', sans-serif;
  background-color: #FFFBEB;
  color: #1E293B;
  font-size: 14px;
  line-height: 1.6;
  -webkit-font-smoothing: antialiased;
}

.app {
  min-height: 100vh;
}

.global-toast {
  position: fixed;
  top: 45%;
  left: 50%;
  transform: translate(-50%, -50%);
  background: rgba(30, 41, 59, 0.88);
  color: #fff;
  padding: 12px 24px;
  border-radius: 12px;
  font-size: 14px;
  z-index: 9999;
  text-align: center;
  white-space: nowrap;
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.15);
}

:root {
  --primary: #FBBF24;
  --primary-dark: #F59E0B;
  --primary-light: #FEFCE8;
  --positive: #10B981;
  --positive-light: #ECFDF5;
  --alert: #EF4444;
  --alert-light: #FEF2F2;
  --ink: #1E293B;
  --muted: #64748B;
  --border: #E2E8F0;
  --bg: #FFFBEB;
  --surface: #FFFFFF;
  --text-primary: #1E293B;
  --text-secondary: #64748B;
  --text-muted: #94A3B8;
}

.container {
  padding: 0 16px;
}

.card {
  background: var(--surface);
  border-radius: 12px;
  padding: 16px;
  margin-bottom: 12px;
  border: 1px solid var(--border);
}

.card-flat {
  background: var(--surface);
  border-radius: 12px;
  padding: 16px;
  margin-bottom: 12px;
}

.btn {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 48px;
  border-radius: 10px;
  font-size: 15px;
  font-weight: 600;
  border: none;
}

.btn-primary {
  background: var(--primary);
  color: #fff;
}

.btn-secondary {
  background: var(--surface);
  color: var(--ink);
  border: 1px solid var(--border);
}

.btn-danger {
  background: var(--alert-light);
  color: var(--alert);
}

.btn-wechat {
  background: #07C160;
  color: #fff;
}

.input {
  height: 48px;
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: 10px;
  padding: 0 14px;
  font-size: 15px;
}

.input:focus {
  border-color: var(--primary);
}

.label {
  font-size: 13px;
  color: var(--muted);
  margin-bottom: 6px;
}

.tag {
  display: inline-flex;
  align-items: center;
  padding: 2px 8px;
  border-radius: 6px;
  font-size: 11px;
  font-weight: 600;
}

.tag-positive {
  background: var(--positive-light);
  color: var(--positive);
}

.tag-alert {
  background: var(--alert-light);
  color: var(--alert);
}

.tag-info {
  background: var(--primary-light);
  color: var(--primary);
}

.tag-neutral {
  background: #F1F5F9;
  color: var(--muted);
}

.divider {
  height: 12px;
  background: var(--bg);
  margin: 0 -16px;
}

.section-title {
  font-size: 14px;
  font-weight: 600;
  color: var(--text-primary);
  margin: 16px 0 12px;
}

.text-primary { color: var(--primary); }
.text-positive { color: var(--positive); }
.text-alert { color: var(--alert); }
.text-muted { color: var(--text-muted); }
.text-ink { color: var(--ink); }

.fw-600 { font-weight: 600; }
.fw-700 { font-weight: 700; }

.fs-12 { font-size: 12px; }
.fs-13 { font-size: 13px; }
.fs-14 { font-size: 14px; }
.fs-16 { font-size: 16px; }
.fs-18 { font-size: 18px; }
.fs-20 { font-size: 20px; }
.fs-24 { font-size: 24px; }

.flex { display: flex; }
.flex-1 { flex: 1; }
.flex-between { display: flex; justify-content: space-between; align-items: center; }
.flex-center { display: flex; align-items: center; justify-content: center; }
.items-center { align-items: center; }
.gap-4 { gap: 4px; }
.gap-8 { gap: 8px; }
.gap-12 { gap: 12px; }
.gap-16 { gap: 16px; }

.mt-4 { margin-top: 4px; }
.mt-8 { margin-top: 8px; }
.mt-12 { margin-top: 12px; }
.mt-16 { margin-top: 16px; }
.mt-24 { margin-top: 24px; }

.mb-4 { margin-bottom: 4px; }
.mb-8 { margin-bottom: 8px; }
.mb-12 { margin-bottom: 12px; }
.mb-16 { margin-bottom: 16px; }

.text-center { text-align: center; }
.text-right { text-align: right; }

.w-full { width: 100%; }

scroll-view {
  -webkit-overflow-scrolling: touch;
}
</style>