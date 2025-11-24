const fs = require('fs');
const path = require('path');
const { run, DB_PATH } = require('../src/server/db');

async function migrate() {
  try {
    const dir = path.dirname(DB_PATH);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });

    await run(`CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now'))
    )`);

    await run(`CREATE TABLE IF NOT EXISTS products (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      slug TEXT UNIQUE,
      description TEXT,
      price REAL,
      category TEXT CHECK(category IN ('kombi','petek','beyaz-esya')) NOT NULL,
      image_path TEXT,
      is_active INTEGER DEFAULT 1,
      -- Kombi specific fields
      marka TEXT,
      tip TEXT CHECK(tip IN ('yoğuşmalı','yarı yoğuşmalı','konvansiyonel')),
      -- Petek specific fields
      metre TEXT,
      malzeme TEXT,
      -- Beyaz eşya specific fields
      model TEXT,
      enerji_sinifi TEXT,
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now'))
    )`);

    await run(`CREATE TABLE IF NOT EXISTS login_attempts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      ip_address TEXT NOT NULL,
      attempts INTEGER DEFAULT 1,
      last_attempt TEXT DEFAULT (datetime('now')),
      locked_until TEXT
    )`);

    console.log('Migration tamamlandı');
    process.exit(0);
  } catch (e) {
    console.error('Migration hatası:', e);
    process.exit(1);
  }
}

migrate();


