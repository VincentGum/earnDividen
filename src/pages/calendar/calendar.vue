<script setup lang="ts">import { ref, onMounted, computed } from 'vue';
import { onShow } from '@dcloudio/uni-app';
import * as transactionService from '@/services/transaction-service';
import * as holdingService from '@/services/holding-service';
import { getTodayStr, getMonthRange } from '@/utils/date-util';
import { formatMoney } from '@/utils/format-util';
import { useTabsStore } from '@/stores/tabs';
import TabBar from '@/components/TabBar.vue';
const currentDate = ref(new Date());
const monthDividend = ref(0);
const dayMap = ref<Map<string, number>>(new Map());
const weekDays = ['日', '一', '二', '三', '四', '五', '六'];
interface DayCell {
  empty: boolean
  date?: number
  fullDate?: string
  amount?: number
  isToday?: boolean
  hasDividend?: boolean
}

const currentMonthDays = computed(() => {
 const { start, end } = getMonthRange(currentDate.value);
 const days: DayCell[] = [];
 const firstDay = start.getDay();
 for (let i = 0; i < firstDay; i++) {
 days.push({ empty: true });
 }
 let current = new Date(start);
 while (current <= end) {
 const dateStr = current.toISOString().split('T')[0];
 const amount = dayMap.value.get(dateStr) || 0;
 days.push({
 empty: false,
 date: current.getDate(),
 fullDate: dateStr,
 amount,
 isToday: dateStr === getTodayStr(),
 hasDividend: amount > 0
 });
 current = new Date(current.getTime() + 24 * 60 * 60 * 1000);
 }
 return days;
});
const monthYear = computed(() => {
 return `${currentDate.value.getFullYear()}年${currentDate.value.getMonth() + 1}月`;
});
function prevMonth() {
 currentDate.value = new Date(currentDate.value.getFullYear(), currentDate.value.getMonth() - 1, 1);
}
function nextMonth() {
 currentDate.value = new Date(currentDate.value.getFullYear(), currentDate.value.getMonth() + 1, 1);
}
async function loadDividends() {
 const { start, end } = getMonthRange(currentDate.value);
 const transactions = await transactionService.getDividendTransactions(start.toISOString().split('T')[0], end.toISOString().split('T')[0]);
 dayMap.value = new Map();
 monthDividend.value = 0;
 transactions.forEach(tx => {
 const key = tx.date;
 const txTotal = tx.total ?? (tx.perShare ?? 0) * (tx.quantity ?? 0);
 const current = dayMap.value.get(key) || 0;
 dayMap.value.set(key, current + txTotal);
 monthDividend.value += txTotal;
 });
}
onShow(() => {
 loadDividends();
 const tabsStore = useTabsStore();
 tabsStore.setCurrentIndex(1);
});
onMounted(() => {
 loadDividends();
});
</script>

<template>
  <scroll-view class="calendar-page" scroll-y>
    <view class="page-header">
      <view class="header-content">
        <text class="page-title">📅 收益日历</text>
      </view>
    </view>

    <view class="dividend-summary">
      <view class="summary-card">
        <view class="summary-header">
          <text class="summary-icon">💵</text>
          <text class="summary-title">本月分红</text>
        </view>
        <text class="summary-value">¥{{ formatMoney(monthDividend) }}</text>
      </view>
    </view>

    <view class="calendar-section">
      <view class="calendar-header">
        <text class="nav-btn" @click="prevMonth()">‹</text>
        <text class="month-title">{{ monthYear }}</text>
        <text class="nav-btn" @click="nextMonth()">›</text>
      </view>

      <view class="weekdays">
        <text v-for="d in weekDays" :key="d" class="weekday">{{ d }}</text>
      </view>

      <view class="days-grid">
        <view v-for="(day, idx) in currentMonthDays" :key="idx" class="day-cell" :class="{ empty: day.empty, today: day.isToday, hasDividend: day.hasDividend }">
          <text v-if="!day.empty" class="day-number">{{ day.date }}</text>
          <view v-if="day.hasDividend" class="dividend-dot"></view>
        </view>
      </view>
    </view>

    <view class="bottom-space"></view>

    <TabBar />
  </scroll-view>
</template>

<style scoped>
.calendar-page {
  min-height: 100vh;
  background: #FEFCE8;
}

.page-header {
  background: linear-gradient(135deg, #FBBF24 0%, #F59E0B 100%);
  padding: 20px 16px;
  padding-top: calc(20px + env(safe-area-inset-top));
}

.header-content {
  text-align: center;
}

.page-title {
  font-size: 18px;
  font-weight: 700;
  color: #fff;
}

.dividend-summary {
  padding: 0 16px;
  margin-top: -16px;
}

.summary-card {
  background: #fff;
  border-radius: 16px;
  padding: 20px;
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.08);
}

.summary-header {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 8px;
}

.summary-icon {
  font-size: 18px;
}

.summary-title {
  font-size: 14px;
  color: #64748B;
  font-weight: 500;
}

.summary-value {
  font-size: 28px;
  font-weight: 800;
  color: #FBBF24;
}

.calendar-section {
  padding: 16px;
}

.calendar-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16px;
}

.nav-btn {
  font-size: 20px;
  color: #64748B;
  padding: 4px;
}

.month-title {
  font-size: 16px;
  font-weight: 700;
  color: #1E293B;
}

.weekdays {
  display: flex;
  margin-bottom: 8px;
}

.weekday {
  flex: 1;
  text-align: center;
  font-size: 12px;
  color: #94A3B8;
  padding: 8px 0;
}

.days-grid {
  display: flex;
  flex-wrap: wrap;
  background: #fff;
  border-radius: 16px;
  padding: 12px;
}

.day-cell {
  width: calc(100% / 7);
  aspect-ratio: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  position: relative;
}

.day-cell.empty {
  background: transparent;
}

.day-number {
  font-size: 14px;
  color: #1E293B;
}

.day-cell.today .day-number {
  background: linear-gradient(135deg, #FBBF24 0%, #F59E0B 100%);
  color: #fff;
  width: 28px;
  height: 28px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-weight: 600;
}

.dividend-dot {
  width: 4px;
  height: 4px;
  background: #FBBF24;
  border-radius: 50%;
  margin-top: 4px;
}

.bottom-space {
  height: 80px;
}
</style>