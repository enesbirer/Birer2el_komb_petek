# 📦 Birer İkinci El - Ürün Yönetim Sistemi Kullanım Kılavuzu

## 🎯 Genel Bakış

Bu sistem, Excel tarzı toplu ürün ekleme, stok yönetimi ve otomatik ürün güncelleme özellikleri sunar.

## ✨ Özellikler

### 1. ✅ Veritabanı ve Ürün Yapısı
- ✓ Her ürün için **stok miktarı** tutulur
- ✓ Aynı ürün yeniden eklendiğinde **yeni kayıt oluşturulmaz**, mevcut ürünün stoğu artar
- ✓ Ürün silindiğinde **stok 1 azalır**
- ✓ Stok **0 olunca** ürün otomatik olarak listeden kaldırılır
- ✓ Tüm ürünler varsayılan olarak **is_active = 1** ile kaydedilir

### 2. 🧭 Ürün Ekleme Arayüzü
- ✓ **Excel tarzı tablo** görünümü
- ✓ **Toplu ürün ekleme** desteği
- ✓ Şirket logosu üst kısımda
- ✓ Resim yükleme **isteğe bağlı**
- ✓ Mobil ve masaüstü uyumlu responsive tasarım

### 3. 🔁 Ürünlerin Gösterimi
- ✓ Ürünler **real-time** olarak gösterilir
- ✓ Aynı ürünler **tek satırda** gösterilir, yanında **stok sayısı** yazar
- ✓ Görsel varsa ürün kartında **küçük resim** görünür
- ✓ Stok bilgisi **badge** olarak gösterilir

### 4. ⚙️ Aktiflik Durumu
- ✓ Tüm ürünler otomatik olarak **is_active = 1** ile kaydedilir
- ✓ Eski pasif ürünler migration ile **aktif hale getirildi**

## 🚀 Kurulum ve Başlatma

### 1. Veritabanı Güncelleme (İlk Kurulum)
```bash
node add_stock_column.js
```

Bu komut:
- Veritabanına `stock` kolonunu ekler
- Mevcut ürünlerin stok değerini 1 yapar
- Pasif ürünleri aktif hale getirir

### 2. Sunucuyu Başlatma
```bash
node server.js
```

Sunucu `http://localhost:8000` adresinde çalışacaktır.

## 📋 Kullanım Talimatları

### Admin Girişi
1. `http://localhost:8000/login.html` adresine gidin
2. Kullanıcı adı: **Ramazan**
3. Şifrenizi girin

### Toplu Ürün Ekleme
1. `http://localhost:8000/admin-urun-ekle.html` adresine gidin
2. **Excel tarzı tabloda** ürün bilgilerini doldurun:
   - **Ürün Adı** (zorunlu)
   - **Kategori** (zorunlu)
   - Marka, Model, Fiyat, Stok, Enerji Sınıfı
   - Açıklama ve Resim URL (isteğe bağlı)
3. **➕ Satır Ekle** butonu ile yeni satırlar ekleyin
4. **💾 Tümünü Kaydet** butonu ile toplu kayıt yapın

### Stok Yönetimi

#### Otomatik Stok Artırma
- Aynı ürün (aynı ad, kategori, marka, model) tekrar eklendiğinde:
  - Yeni kayıt oluşturulmaz
  - Mevcut ürünün stoğu otomatik artar

#### Manuel Stok Artırma
1. **📋 Mevcut Ürünler** butonuna tıklayın
2. Ürünün yanındaki **➕** butonuna tıklayın
3. Stok 1 artar

#### Stok Azaltma / Ürün Silme
1. **📋 Mevcut Ürünler** butonuna tıklayın
2. Ürünün yanındaki **➖** veya **🗑️ Sil** butonuna tıklayın
3. Stok 1 azalır
4. Stok 0 olursa ürün otomatik silinir

### Ürün Görüntüleme
1. `http://localhost:8000/beyaz-esya.html` adresine gidin
2. Ürünler stok bilgisiyle birlikte gösterilir
3. Aynı ürünler tek kartda, toplam stok gösterilir
4. **Detay** butonu ile ürün detaylarını görüntüleyin

## 📊 API Endpoint'leri

### Toplu Ürün Ekleme
```javascript
POST /api/products/bulk
Content-Type: application/json

{
  "products": [
    {
      "title": "Buzdolabı",
      "category": "beyaz-esya",
      "marka": "Bosch",
      "model": "KGN56XI40",
      "price": 15000,
      "stock": 3,
      "enerji_sinifi": "A++",
      "description": "Açıklama",
      "image_url": "https://..."
    }
  ]
}
```

**Yanıt:**
```json
{
  "success": true,
  "results": [...],
  "summary": {
    "total": 5,
    "created": 3,
    "updated": 2,
    "failed": 0
  }
}
```

### Stok Artırma
```javascript
POST /api/products/:id/increase-stock
Content-Type: application/json

{
  "amount": 1
}
```

### Ürün Silme / Stok Azaltma
```javascript
DELETE /api/products/:id
```

**Davranış:**
- Stok > 1 ise: Stok 1 azalır
- Stok = 1 ise: Ürün tamamen silinir

## 🎨 Özelleştirme

### Stok Badge Rengi
`style.css` dosyasında `.stock-badge` sınıfını düzenleyin:
```css
.stock-badge {
    background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
}
```

### Tablo Sütunları
`admin-urun-ekle.html` dosyasında tablo başlıklarını düzenleyin.

## 🔒 Güvenlik

- Tüm admin işlemleri **oturum kontrolü** ile korunur
- Sadece **Ramazan** kullanıcısı admin işlemlerini yapabilir
- Brute force koruması aktif

## 📱 Responsive Tasarım

- Mobil cihazlarda tablo yatay kaydırma ile kullanılabilir
- Tüm butonlar dokunmatik ekranlar için optimize edilmiştir
- Modal'lar ekran boyutuna göre otomatik ayarlanır

## 🐛 Sorun Giderme

### Ürünler Görünmüyor
1. Veritabanı migration'ını çalıştırın: `node add_stock_column.js`
2. Tarayıcı önbelleğini temizleyin
3. Sunucuyu yeniden başlatın

### Stok Güncellenmiyor
- Tarayıcı konsolunu kontrol edin
- Network sekmesinde API yanıtlarını inceleyin
- Oturum açık olduğundan emin olun

### Toplu Ekleme Çalışmıyor
- Zorunlu alanların (Ürün Adı, Kategori) dolu olduğundan emin olun
- Sonuç özetinde hata detaylarını kontrol edin

## 📞 Destek

Herhangi bir sorun için sistem loglarını kontrol edin:
```bash
# Sunucu logları
node server.js
```

## 🎉 Başarılı Kurulum!

Sistem artık kullanıma hazır. İyi çalışmalar! 🚀
