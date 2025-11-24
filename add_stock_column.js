const { run, all } = require('./src/server/db');

async function addStockColumn() {
  try {
    console.log('Veritabanına stok kolonu ekleniyor...');
    
    // Stok kolonu ekle
    try {
      await run('ALTER TABLE products ADD COLUMN stock INTEGER DEFAULT 1');
      console.log('✓ Stock kolonu eklendi');
    } catch (err) {
      if (!err.message.includes('duplicate column name')) {
        throw err;
      }
      console.log('✓ Stock kolonu zaten mevcut');
    }
    
    // Mevcut ürünlerin stok değerini 1 yap
    await run('UPDATE products SET stock = 1 WHERE stock IS NULL OR stock = 0');
    console.log('✓ Mevcut ürünlerin stok değerleri güncellendi');
    
    // is_active değeri 0 olan ürünleri 1 yap (eski hata düzeltmesi)
    const result = await run('UPDATE products SET is_active = 1 WHERE is_active = 0');
    console.log(`✓ ${result.changes} adet pasif ürün aktif hale getirildi`);
    
    console.log('\n✅ Veritabanı güncelleme başarıyla tamamlandı!');
    process.exit(0);
  } catch (err) {
    console.error('❌ Veritabanı güncelleme hatası:', err);
    process.exit(1);
  }
}

addStockColumn();
