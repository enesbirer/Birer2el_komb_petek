const { db, all } = require('./src/server/db');

async function checkProducts() {
    try {
        const products = await all('SELECT * FROM products');
        console.log(`\nToplam ürün sayısı: ${products.length}\n`);
        
        if (products.length > 0) {
            console.log('Ürünler:');
            products.forEach((p, index) => {
                console.log(`\n${index + 1}. Ürün:`);
                console.log(`   ID: ${p.id}`);
                console.log(`   Başlık: ${p.title}`);
                console.log(`   Kategori: ${p.category}`);
                console.log(`   Fiyat: ${p.price}`);
                console.log(`   Aktif: ${p.is_active}`);
                console.log(`   Resim URL: ${p.image_url}`);
                console.log(`   Resim Path: ${p.image_path}`);
                console.log(`   Oluşturulma: ${p.created_at}`);
            });
        } else {
            console.log('Veritabanında hiç ürün yok!');
        }
        
        db.close();
    } catch (error) {
        console.error('Hata:', error);
        db.close();
    }
}

checkProducts();
