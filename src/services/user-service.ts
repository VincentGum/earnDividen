import { CONFIG } from './config'
import * as mock from './mock/mock-user'
import { api } from '@/utils/api'
import type { User } from '@/models/holding'

export async function getCurrentUser(): Promise<User | null> {
  if (CONFIG.USE_MOCK) return mock.getCurrentUser()
  try {
    return await api.get<User>('/auth/login?code=mock')
  } catch {
    return null
  }
}

export async function loginWechat(code: string): Promise<User> {
  if (CONFIG.USE_MOCK) return mock.loginWechat(code)
  return api.post<User>('/auth/login', { code })
}

export async function updateUserProfile(data: Partial<User>): Promise<User> {
  if (CONFIG.USE_MOCK) return mock.updateUserProfile(data)
  return api.put<User>('/auth/profile', data)
}

export async function checkVipStatus(): Promise<{ isVip: boolean; expireAt?: string }> {
  if (CONFIG.USE_MOCK) return mock.checkVipStatus()
  return { isVip: false }
}
