import { defineStore } from 'pinia'
import { ref } from 'vue'

export const useTabsStore = defineStore('tabs', () => {
  const currentIndex = ref(0)

  const tabs = [
    { pagePath: '/pages/index/index', text: '持仓总览', icon: '📊' },
    { pagePath: '/pages/calendar/calendar', text: '收益日历', icon: '📅' },
    { pagePath: '/pages/mine/mine', text: '我的', icon: '👤' }
  ]

  function setCurrentIndex(index: number) {
    currentIndex.value = index
  }

  function getCurrentTabIndex() {
    const pages = (uni as any).getCurrentPages()
    if (pages.length === 0) return 0
    const currentPage = pages[pages.length - 1]
    const route = '/' + currentPage.route
    return tabs.findIndex(t => t.pagePath === route)
  }

  return { currentIndex, tabs, setCurrentIndex, getCurrentTabIndex }
})