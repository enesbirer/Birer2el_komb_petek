const { run } = require('./src/server/db');

async function createTable() {
  try {
    await run(`CREATE TABLE IF NOT EXISTS product_images (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      product_id INTEGER NOT NULL,
      image_path TEXT NOT NULL,
      sort_order INTEGER DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (product_id) REFERENCES products (id) ON DELETE CASCADE
    )`);
    console.log('product_images tablosu oluşturuldu');
  } catch (err) {
    console.error('Hata:', err);
  }
}

createTable();
