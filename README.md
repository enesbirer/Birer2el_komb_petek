# Birer2.el - Gelişmiş Admin & Ürün Sistemi

Bu proje statik ürün sayfalarını veritabanına bağlar ve sadece admin (Ramazan) için gelişmiş giriş sistemi sağlar. Dosya yükleme, filtreleme, popup detaylar ve toast bildirimleri içerir.

## Kurulum

```bash
npm install
npm run migrate
npm run seed
npm start
```

- Uygulama `http://localhost:8000` adresinde çalışır.
- Frontend `birer-web/` klasöründen servis edilir.
- API aynı domain altında `/api` ile başlar.

## Veritabanı
- SQLite (dosya: `data/app.db`)
- Tablolar: `users`, `products`

### Products Şeması
- id (PK, auto increment)
- title (text, required)
- slug (text, unique)
- description (text)
- price (real)
- category (text: kombi|petek|beyaz-esya)
- image_path (text) - yüklenen resim yolu
- is_active (integer 0/1)
- **Kombi özel alanları:**
  - marka (text)
  - tip (text: yoğuşmalı|yarı yoğuşmalı|konvansiyonel)
- **Petek özel alanları:**
  - metre (text)
  - malzeme (text: alüminyum|döküm|çelik)
- **Beyaz eşya özel alanları:**
  - marka (text)
  - model (text)
  - enerji_sinifi (text: A+++|A++|A+|A)
- created_at, updated_at (text)

### Login Attempts Şeması
- id (PK, auto increment)
- ip_address (text)
- attempts (integer)
- last_attempt (text)
- locked_until (text)

## Admin Giriş
- Kullanıcı adı: Ramazan
- Şifre: Birer51
- Parola veritabanında bcrypt ile hashlenmiş olarak tutulur (seed sırasında oluşturulur).
- Kayıt ol özelliği yoktur.
- **Brute-force koruması:**
  - 3 hatalı giriş → 1 dakika bekleme
  - 5 hatalı giriş → 30 dakika bekleme
- Şık giriş sayfası: `login.html`

### Oturum Endpointleri
- POST `/api/login` { username, password }
- POST `/api/logout`
- GET `/api/session` → { isAdmin }

## Products API
- GET `/api/products?category=kombi|petek|beyaz-esya` (public)
  - Filtreleme: `?marka=Bosch&tip=yoğuşmalı&min_price=1000&max_price=5000`
- GET `/api/products/:id` (public)
- POST `/api/products` (admin) - FormData ile dosya yükleme destekler
- PUT `/api/products/:id` (admin) - FormData ile dosya yükleme destekler
- DELETE `/api/products/:id` (admin)

Admin olmayanlar POST/PUT/DELETE için 401 alır.

### Dosya Yükleme
- Resimler `/uploads/` klasörüne kaydedilir
- Desteklenen formatlar: jpeg, jpg, png, gif, webp
- Maksimum boyut: 5MB

## Frontend Davranışı
- **Giriş sistemi:**
  - Ana sayfada "Giriş" butonu → `login.html` sayfasına yönlendirir
  - Şık tasarım, logo, "Sadece Personel Girişi" yazısı
  - Toast bildirimler: başarılı/hatalı giriş mesajları

- **Ürün sayfaları** (`kombiler.html`, `petekler.html`, `beyaz-esya.html`):
  - Statik kartlar kaldırıldı
  - Ürünler otomatik `/api/products?category=...` ile gelir
  - Ürün yoksa: "Henüz ürün bulunmuyor."
  - Admin giriş yaptıysa: "+ Ürün Ekle" butonu, kartlarda "Düzenle/Sil" görünür
  
- **Filtreleme sistemi:**
  - Kategoriye göre dinamik filtreler (marka, tip, metre, malzeme, enerji sınıfı)
  - Fiyat aralığı filtreleme
  - "Filtrele" ve "Temizle" butonları

- **Ürün kartları:**
  - Hover efektleri ve animasyonlar
  - Kart tıklama → popup detay modalı
  - WhatsApp iletişim butonu
  - Kategoriye özel etiketler (marka, tip, metre vb.)

- **Ürün ekleme/düzenleme:**
  - Kategoriye göre dinamik form alanları
  - Dosya yükleme ile resim ekleme
  - Resim önizleme
  - Toast bildirimler

## Test Örnekleri
```bash
# Listeleme
curl http://localhost:8000/api/products?category=kombi

# Filtreli listeleme
curl "http://localhost:8000/api/products?category=kombi&marka=Bosch&tip=yoğuşmalı&min_price=1000&max_price=5000"

# Yetkisiz ekleme (401 döner)
curl -X POST http://localhost:8000/api/products -H "Content-Type: application/json" -d '{"title":"Test","category":"kombi"}'

# Giriş yap
curl -i -c cookies.txt -X POST http://localhost:8000/api/login -H "Content-Type: application/json" -d '{"username":"Ramazan","password":"Birer51"}'

# Admin ile ürün ekleme (FormData)
curl -b cookies.txt -X POST http://localhost:8000/api/products \
  -F "title=Vaillant Kombi" \
  -F "category=kombi" \
  -F "marka=Vaillant" \
  -F "tip=yoğuşmalı" \
  -F "price=3500" \
  -F "description=Yüksek verimli kombi" \
  -F "is_active=true" \
  -F "image=@/path/to/image.jpg"

# Brute-force testi (3. denemede 429 döner)
curl -X POST http://localhost:8000/api/login -H "Content-Type: application/json" -d '{"username":"Ramazan","password":"wrong"}'
```

## Güvenlik Notları
- Parola hashlenmiş tutulur (bcrypt)
- Signup yoktur
- Brute-force koruması aktif
- Üretim için: `SESSION_SECRET`, HTTPS ve güvenli cookie (`secure: true`) önerilir
- Dosya yükleme: tip/boyut kontrolü mevcut (max 5MB, sadece resim)
- Resim dosyaları `/uploads/` klasöründe güvenli şekilde saklanır

## Branch ve Commitler
- Branch: `feature/admin-panel-redesign`
- Örnek commit mesajları:
  - feat: new styled admin login screen
  - feat: product form with image upload
  - feat: add product filtering by attributes
  - feat: brute-force protection for login
  - feat: toast notification system
  - feat: product detail popup modals
  - fix: better notification UI
  - docs: update README with advanced features

npm install
npm run migrate
npm run seed
npm start