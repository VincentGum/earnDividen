import { CONFIG } from './config'
import * as mock from './mock/mock-user'
import type { User } from '@/models/holding'

export async function getCurrentUser(): Promise<User | null> {
  if (CONFIG.USE_MOCK) return mock.getCurrentUser()
  throw new Error('Real API not implemented')
}

export async function loginWechat(code: string): Promise<User> {
  if (CONFIG.USE_MOCK) return mock.loginWechat(code)
  throw new Error('Real API not implemented')
}

export async function updateUserProfile(data: Partial<User>): Promise<User> {
  if (CONFIG.USE_MOCK) return mock.updateUserProfile(data)
  throw new Error('Real API not implemented')
}

export async function checkVipStatus(): Promise<{ isVip: boolean; expireAt?: string }> {
  if (CONFIG.USE_MOCK) return mock.checkVipStatus()
  throw new Error('Real API not implemented')
}
