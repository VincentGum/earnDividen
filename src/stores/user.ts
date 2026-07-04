import { defineStore } from 'pinia'
import { ref } from 'vue'
import type { User } from '@/models/holding'
import * as userService from '@/services/user-service'

export const useUserStore = defineStore('user', () => {
  const user = ref<User | null>(null)
  const isLoggedIn = ref(false)

  async function loadUser() {
    const u = await userService.getCurrentUser()
    if (u) {
      user.value = u
      isLoggedIn.value = true
    }
  }

  async function login() {
    // Mock 登录，实际应调用 wx.login
    const u = await userService.loginWechat('mock_code')
    user.value = u
    isLoggedIn.value = true
  }

  function logout() {
    user.value = null
    isLoggedIn.value = false
    uni.removeStorageSync('dividend_compound_mock_db')
  }

  return { user, isLoggedIn, loadUser, login, logout }
})
