const { run, all } = require('./src/server/db');

async function migrateDatabase() {
  try {
    // Add missing columns to products table
    console.log('Adding missing columns to products table...');
    
    // Add marka column if it doesn't exist
    try {
      await run('ALTER TABLE products ADD COLUMN marka TEXT');
      console.log('Added marka column');
    } catch (err) {
      if (!err.message.includes('duplicate column name')) {
        throw err;
      }
      console.log('marka column already exists');
    }
    
    // Add tip column if it doesn't exist
    try {
      await run('ALTER TABLE products ADD COLUMN tip TEXT');
      console.log('Added tip column');
    } catch (err) {
      if (!err.message.includes('duplicate column name')) {
        throw err;
      }
      console.log('tip column already exists');
    }
    
    // Add metre column if it doesn't exist
    try {
      await run('ALTER TABLE products ADD COLUMN metre TEXT');
      console.log('Added metre column');
    } catch (err) {
      if (!err.message.includes('duplicate column name')) {
        throw err;
      }
      console.log('metre column already exists');
    }
    
    // Add malzeme column if it doesn't exist
    try {
      await run('ALTER TABLE products ADD COLUMN malzeme TEXT');
      console.log('Added malzeme column');
    } catch (err) {
      if (!err.message.includes('duplicate column name')) {
        throw err;
      }
      console.log('malzeme column already exists');
    }
    
    // Add model column if it doesn't exist
    try {
      await run('ALTER TABLE products ADD COLUMN model TEXT');
      console.log('Added model column');
    } catch (err) {
      if (!err.message.includes('duplicate column name')) {
        throw err;
      }
      console.log('model column already exists');
    }
    
    // Add enerji_sinifi column if it doesn't exist
    try {
      await run('ALTER TABLE products ADD COLUMN enerji_sinifi TEXT');
      console.log('Added enerji_sinifi column');
    } catch (err) {
      if (!err.message.includes('duplicate column name')) {
        throw err;
      }
      console.log('enerji_sinifi column already exists');
    }
    
    // Rename image_url to image_path if needed
    // First check if image_path exists
    const columns = await all("PRAGMA table_info(products)");
    const hasImagePath = columns.some(col => col.name === 'image_path');
    const hasImageUrl = columns.some(col => col.name === 'image_url');
    
    if (hasImageUrl && !hasImagePath) {
      // We need to rename image_url to image_path
      console.log('Renaming image_url column to image_path...');
      // This is complex in SQLite, so we'll add image_path and copy data
      try {
        await run('ALTER TABLE products ADD COLUMN image_path TEXT');
        await run('UPDATE products SET image_path = image_url');
        console.log('Copied image_url data to image_path');
        // Note: We can't easily drop the image_url column in SQLite
      } catch (err) {
        if (!err.message.includes('duplicate column name')) {
          throw err;
        }
        console.log('image_path column already exists');
      }
    } else if (!hasImageUrl && hasImagePath) {
      // We have image_path, which is what we want
      console.log('image_path column already exists');
    } else if (hasImageUrl && hasImagePath) {
      // Both exist, copy data from image_url to image_path if needed
      console.log('Both image_url and image_path exist, ensuring data consistency...');
      await run('UPDATE products SET image_path = image_url WHERE image_path IS NULL AND image_url IS NOT NULL');
    } else {
      // Neither exists, add image_path
      console.log('Adding image_path column...');
      await run('ALTER TABLE products ADD COLUMN image_path TEXT');
    }
    
    console.log('Database migration completed successfully!');
  } catch (err) {
    console.error('Database migration failed:', err);
  }
}

migrateDatabase();