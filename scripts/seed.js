const bcrypt = require('bcrypt');
const { run, get } = require('../src/server/db');

async function seed() {
  try {
    const existing = await get('SELECT id FROM users WHERE username = ?', ['Ramazan']);
    if (!existing) {
      const hash = await bcrypt.hash('Birer51', 10);
      await run('INSERT INTO users (username, password_hash) VALUES (?, ?)', ['Ramazan', hash]);
      console.log('Admin kullanıcı eklendi: Ramazan');
    } else {
      console.log('Admin zaten mevcut');
    }
    console.log('Seed tamamlandı');
    process.exit(0);
  } catch (e) {
    console.error('Seed hatası:', e);
    process.exit(1);
  }
}

seed();


