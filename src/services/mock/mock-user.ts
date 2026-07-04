import { getDB, persistDB, nextId } from './db'
import type { User } from '@/models/holding'

export async function getCurrentUser(): Promise<User | null> {
  const db = getDB()
  return db.users[0] || null
}

export async function loginWechat(code: string): Promise<User> {
  const db = getDB()
  let user = db.users[0]
  if (!user) {
    user = {
      id: nextId('user'),
      wxOpenid: 'mock_' + code,
      nickname: '微信用户',
      settings: {},
      createdAt: new Date().toISOString()
    }
    db.users.push(user)
    persistDB()
  }
  return user
}

export async function updateUserProfile(data: Partial<User>): Promise<User> {
  const db = getDB()
  const user = db.users[0]
  if (!user) throw new Error('User not found')
  Object.assign(user, data)
  persistDB()
  return user
}

export async function checkVipStatus(): Promise<{ isVip: boolean; expireAt?: string }> {
  const user = await getCurrentUser()
  if (!user) return { isVip: false }
  const isVip = user.vipExpireAt ? new Date(user.vipExpireAt) > new Date() : false
  return { isVip, expireAt: user.vipExpireAt }
}
