<script setup lang="ts">
import { onMounted } from 'vue'
import { useTabsStore } from '@/stores/tabs'

const tabsStore = useTabsStore()

function switchTab(index: number) {
  tabsStore.setCurrentIndex(index)
  uni.switchTab({ url: tabsStore.tabs[index].pagePath })
}

onMounted(() => {
  tabsStore.setCurrentIndex(tabsStore.getCurrentTabIndex())
})
</script>

<template>
  <view class="tab-bar">
    <view
      v-for="(tab, index) in tabsStore.tabs"
      :key="tab.pagePath"
      class="tab-item"
      :class="{ active: tabsStore.currentIndex === index }"
      @click="switchTab(index)"
    >
      <text class="tab-icon">{{ tab.icon }}</text>
      <text class="tab-text">{{ tab.text }}</text>
    </view>
  </view>
</template>

<style scoped>
.tab-bar {
  position: fixed;
  bottom: 0;
  left: 0;
  right: 0;
  height: calc(56px + env(safe-area-inset-bottom));
  background: #fff;
  display: flex;
  justify-content: space-around;
  align-items: center;
  padding-bottom: env(safe-area-inset-bottom);
  box-shadow: 0 -1px 3px rgba(0, 0, 0, 0.04);
  z-index: 999;
}

.tab-item {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 6px 0;
}

.tab-icon {
  font-size: 22px;
  margin-bottom: 4px;
  opacity: 0.5;
}

.tab-text {
  font-size: 11px;
  color: #94A3B8;
}

.tab-item.active .tab-icon {
  opacity: 1;
}

.tab-item.active .tab-text {
  color: #FBBF24;
  font-weight: 600;
}
</style>