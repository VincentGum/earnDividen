import { DatabaseSync } from 'node:sqlite'
import path from 'path'
import fs from 'fs'

const DATA_DIR = path.join(__dirname, '..', 'data')

if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true })
}

const db = new DatabaseSync(path.join(DATA_DIR, 'dividend.db'))

db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    wx_openid TEXT UNIQUE NOT NULL,
    nickname TEXT DEFAULT '',
    avatar_url TEXT DEFAULT '',
    settings TEXT DEFAULT '{}',
    created_at TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS holdings (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    code TEXT NOT NULL,
    name TEXT NOT NULL,
    type TEXT NOT NULL CHECK(type IN ('stock', 'etf', 'qdii_etf', 'fund')),
    quantity INTEGER NOT NULL,
    cost_price REAL NOT NULL,
    cost_nav REAL,
    cost_method TEXT NOT NULL DEFAULT 'avg' CHECK(cost_method IN ('avg', 'fifo')),
    sort_order INTEGER DEFAULT 0,
    baseline_quantity INTEGER NOT NULL DEFAULT 0,
    baseline_cost_price REAL NOT NULL DEFAULT 0,
    created_at TEXT DEFAULT (datetime('now')),
    FOREIGN KEY (user_id) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS transactions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    holding_id INTEGER NOT NULL,
    type TEXT NOT NULL CHECK(type IN ('buy', 'sell', 'dividend', 'dividend_reinvest')),
    date TEXT NOT NULL,
    quantity INTEGER,
    price REAL,
    fee REAL DEFAULT 0,
    per_share REAL,
    total REAL,
    note TEXT,
    nav REAL,
    created_at TEXT DEFAULT (datetime('now')),
    FOREIGN KEY (user_id) REFERENCES users(id),
    FOREIGN KEY (holding_id) REFERENCES holdings(id)
  );

  CREATE TABLE IF NOT EXISTS quotes (
    code TEXT PRIMARY KEY,
    price REAL NOT NULL,
    change_percent REAL DEFAULT 0,
    nav REAL,
    premium_rate REAL,
    updated_at TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS stock_info (
    code TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    type TEXT NOT NULL,
    exchange TEXT,
    industry TEXT,
    updated_at TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS dividend_history (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    code TEXT NOT NULL,
    ex_date TEXT,
    pay_date TEXT,
    per_share REAL,
    total_amount REAL,
    source TEXT,
    created_at TEXT DEFAULT (datetime('now'))
  );
`)

export default db