import { Router } from 'express'
import db from '../db'

const router = Router()

router.post('/login', (req, res) => {
  const { code } = req.body as { code: string }

  if (!code) {
    res.status(400).json({ error: 'code is required' })
    return
  }

  const existing = db.prepare('SELECT * FROM users WHERE wx_openid = ?').get('mock_openid_1') as any

  if (existing) {
    res.json({
      id: existing.id,
      nickname: existing.nickname,
      avatarUrl: existing.avatar_url,
      wxOpenid: existing.wx_openid
    })
    return
  }

  const result = db.prepare(
    'INSERT INTO users (wx_openid, nickname, avatar_url, settings) VALUES (?, ?, ?, ?)'
  ).run('mock_openid_' + Date.now(), '投资者', '', '{}')

  res.json({
    id: result.lastInsertRowid,
    nickname: '投资者',
    avatarUrl: '',
    wxOpenid: 'mock_openid_' + Date.now()
  })
})

export default router
