const { run } = require('./src/server/db');

async function ensureDataConsistency() {
  try {
    console.log('Ensuring data consistency between image_url and image_path columns...');
    
    // Copy data from image_url to image_path where image_path is null
    await run('UPDATE products SET image_path = image_url WHERE image_path IS NULL AND image_url IS NOT NULL');
    console.log('Data consistency ensured!');
    
    // Count products with images
    const result = await new Promise((resolve, reject) => {
      require('./src/server/db').db.get('SELECT COUNT(*) as count FROM products WHERE image_path IS NOT NULL OR image_url IS NOT NULL', (err, row) => {
        if (err) reject(err);
        else resolve(row);
      });
    });
    
    console.log(`Found ${result.count} products with images`);
  } catch (err) {
    console.error('Data consistency check failed:', err);
  }
}

ensureDataConsistency();