const path = require('path');
const fs = require('fs');
const express = require('express');
const session = require('express-session');
const bcrypt = require('bcrypt');
const cors = require('cors');
const multer = require('multer');
require('dotenv').config();

const { db, run, get, all } = require('./src/server/db');

// Slug oluşturma fonksiyonu
function createSlug(title) {
    if (!title) return null;
    return title
        .toLowerCase()
        .replace(/ğ/g, 'g')
        .replace(/ü/g, 'u')
        .replace(/ş/g, 's')
        .replace(/ı/g, 'i')
        .replace(/ö/g, 'o')
        .replace(/ç/g, 'c')
        .replace(/[^a-z0-9\s-]/g, '')
        .replace(/\s+/g, '-')
        .replace(/-+/g, '-')
        .trim('-');
}

const app = express();
const PORT = process.env.PORT || 8000;

// Upload klasörünü oluştur
const uploadsDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadsDir)) {
    fs.mkdirSync(uploadsDir, { recursive: true });
}

// Multer konfigürasyonu
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, uploadsDir);
    },
    filename: (req, file, cb) => {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
    }
});

const upload = multer({
    storage: storage,
    limits: { fileSize: 5 * 1024 * 1024 }, // 5MB limit
    fileFilter: (req, file, cb) => {
        const allowedTypes = /jpeg|jpg|png|gif|webp/;
        const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
        const mimetype = allowedTypes.test(file.mimetype);
        
        if (mimetype && extname) {
            return cb(null, true);
        } else {
            cb(new Error('Sadece resim dosyaları kabul edilir'));
        }
    }
});

// Çoklu resim yükleme için ayrı multer konfigürasyonu
const uploadMultiple = multer({
    storage: storage,
    limits: { fileSize: 5 * 1024 * 1024, files: 4 }, // 5MB limit, max 4 dosya
    fileFilter: (req, file, cb) => {
        const allowedTypes = /jpeg|jpg|png|gif|webp/;
        const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
        const mimetype = allowedTypes.test(file.mimetype);
        
        if (mimetype && extname) {
            return cb(null, true);
        } else {
            cb(new Error('Sadece resim dosyaları kabul edilir'));
        }
    }
});

app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(cors({ origin: true, credentials: true }));
app.use('/uploads', express.static(uploadsDir));
app.use(session({
    secret: process.env.SESSION_SECRET || 'dev_secret_change_me',
    resave: false,
    saveUninitialized: false,
    cookie: {
        httpOnly: true,
        secure: false,
        sameSite: 'lax',
        maxAge: 1000 * 60 * 60 * 6
    }
}));

function requireAdmin(req, res, next) {
    if (req.session && req.session.user && req.session.user.username === 'Ramazan') {
        return next();
    }
    return res.status(401).json({ error: 'Yetkisiz' });
}

app.get('/api/health', (req, res) => {
    res.json({ ok: true });
});

// Brute force koruması
async function checkLoginAttempts(ip) {
    const attempt = await get('SELECT * FROM login_attempts WHERE ip_address = ?', [ip]);
    if (!attempt) return { allowed: true };
    
    const now = new Date();
    const lastAttempt = new Date(attempt.last_attempt);
    
    // Eğer kilitli ise
    if (attempt.locked_until) {
        const lockedUntil = new Date(attempt.locked_until);
        if (now < lockedUntil) {
            return { 
                allowed: false, 
                message: `Çok fazla hatalı giriş denemesi. ${Math.ceil((lockedUntil - now) / 1000 / 60)} dakika sonra tekrar deneyin.` 
            };
        } else {
            // Kilit süresi dolmuş, sıfırla
            await run('UPDATE login_attempts SET attempts = 0, locked_until = NULL WHERE ip_address = ?', [ip]);
            return { allowed: true };
        }
    }
    
    return { allowed: true, attempts: attempt.attempts };
}

async function recordFailedAttempt(ip) {
    const attempt = await get('SELECT * FROM login_attempts WHERE ip_address = ?', [ip]);
    const now = new Date();
    
    if (!attempt) {
        await run('INSERT INTO login_attempts (ip_address, attempts, last_attempt) VALUES (?, 1, ?)', [ip, now.toISOString()]);
        return { attempts: 1 };
    }
    
    const newAttempts = attempt.attempts + 1;
    let lockedUntil = null;
    
    if (newAttempts >= 3 && newAttempts < 5) {
        lockedUntil = new Date(now.getTime() + 60 * 1000).toISOString(); // 1 dakika
    } else if (newAttempts >= 5) {
        lockedUntil = new Date(now.getTime() + 30 * 60 * 1000).toISOString(); // 30 dakika
    }
    
    await run('UPDATE login_attempts SET attempts = ?, last_attempt = ?, locked_until = ? WHERE ip_address = ?', 
        [newAttempts, now.toISOString(), lockedUntil, ip]);
    
    return { attempts: newAttempts, lockedUntil };
}

async function resetLoginAttempts(ip) {
    await run('DELETE FROM login_attempts WHERE ip_address = ?', [ip]);
}

// Auth endpoints
app.post('/api/login', async (req, res) => {
    const { username, password } = req.body || {};
    const clientIp = req.ip || req.connection.remoteAddress || 'unknown';
    
    try {
        // Brute force kontrolü
        const attemptCheck = await checkLoginAttempts(clientIp);
        if (!attemptCheck.allowed) {
            return res.status(429).json({ error: attemptCheck.message });
        }
        
        if (username !== 'Ramazan') {
            await recordFailedAttempt(clientIp);
            return res.status(401).json({ error: 'Geçersiz bilgiler' });
        }
        
        const user = await get('SELECT id, username, password_hash FROM users WHERE username = ?', [username]);
        if (!user) {
            await recordFailedAttempt(clientIp);
            return res.status(401).json({ error: 'Geçersiz bilgiler' });
        }
        
        const ok = await bcrypt.compare(password, user.password_hash);
        if (!ok) {
            const result = await recordFailedAttempt(clientIp);
            let message = 'Geçersiz bilgiler';
            if (result.lockedUntil) {
                message += `. ${result.attempts >= 5 ? '30 dakika' : '1 dakika'} bekleme süresi aktif.`;
            }
            return res.status(401).json({ error: message });
        }
        
        // Başarılı giriş - denemeleri sıfırla
        await resetLoginAttempts(clientIp);
        req.session.user = { id: user.id, username: user.username };
        res.json({ message: 'Giriş başarılı', user: { username: user.username } });
    } catch (err) {
        res.status(500).json({ error: 'Sunucu hatası' });
    }
});

app.post('/api/logout', (req, res) => {
    req.session.destroy(() => {
        res.json({ message: 'Çıkış yapıldı' });
    });
});

app.get('/api/session', (req, res) => {
    const isAdmin = !!(req.session && req.session.user && req.session.user.username === 'Ramazan');
    res.json({ isAdmin });
});

// Products CRUD
app.get('/api/products', async (req, res) => {
    try {
        const { category, marka, tip, metre, malzeme, model, enerji_sinifi, min_price, max_price } = req.query;
        
        let query = 'SELECT * FROM products WHERE is_active = 1 AND (stock IS NULL OR stock > 0)';
        const params = [];
        
        if (category) {
            query += ' AND category = ?';
            params.push(category);
        }
        
        // Kategoriye özel filtreler
        if (marka) {
            query += ' AND marka = ?';
            params.push(marka);
        }
        
        if (tip) {
            query += ' AND tip = ?';
            params.push(tip);
        }
        
        if (metre) {
            query += ' AND metre = ?';
            params.push(metre);
        }
        
        if (malzeme) {
            query += ' AND malzeme = ?';
            params.push(malzeme);
        }
        
        if (model) {
            query += ' AND model = ?';
            params.push(model);
        }
        
        if (enerji_sinifi) {
            query += ' AND enerji_sinifi = ?';
            params.push(enerji_sinifi);
        }
        
        // Fiyat aralığı
        if (min_price) {
            query += ' AND price >= ?';
            params.push(parseFloat(min_price));
        }
        
        if (max_price) {
            query += ' AND price <= ?';
            params.push(parseFloat(max_price));
        }
        
        query += ' ORDER BY created_at DESC';
        
        const rows = await all(query, params);
        res.json(rows);
    } catch (err) {
        console.error('Products fetch error:', err);
        res.status(500).json({ error: 'Sunucu hatası' });
    }
});

app.get('/api/products/:id', async (req, res) => {
    try {
        const product = await get('SELECT * FROM products WHERE id = ?', [req.params.id]);
        if (!product) return res.status(404).json({ error: 'Bulunamadı' });
        res.json(product);
    } catch (err) {
        res.status(500).json({ error: 'Sunucu hatası' });
    }
});

app.post('/api/products', requireAdmin, uploadMultiple.array('images', 4), async (req, res) => {
    try {
        const { title, slug, description, price, category, image_url, is_active, marka, tip, metre, malzeme, model, enerji_sinifi } = req.body || {};
        
        if (!title || !category) {
            return res.status(400).json({ error: 'title ve category zorunlu' });
        }
        const now = new Date().toISOString();
        
        // Slug otomatik oluştur (eğer verilmemişse)
        const finalSlug = slug || createSlug(title);
        
        // Çoklu resim işleme
        let imagePaths = [];
        if (req.files && req.files.length > 0) {
            imagePaths = req.files.map(file => `/uploads/${file.filename}`);
        } else if (image_url) {
            imagePaths = [image_url];
        }
        
        // Ana resim olarak ilk resmi kullan
        const primaryImage = imagePaths.length > 0 ? imagePaths[0] : null;
        
        const stmt = `INSERT INTO products (title, slug, description, price, category, image_url, image_path, is_active, 
                      marka, tip, metre, malzeme, model, enerji_sinifi, stock, created_at, updated_at)
                      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`;
        
        const params = [
            title, 
            finalSlug, 
            description || null, 
            price ? parseFloat(price) : null, 
            category, 
            primaryImage,
            primaryImage,
            (is_active === undefined || is_active === null) ? 1 : (is_active === 'true' ? 1 : 0),
            marka || null,
            tip || null,
            metre || null,
            malzeme || null,
            model || null,
            enerji_sinifi || null,
            req.body.stock ? parseInt(req.body.stock) : 1,
            now, 
            now
        ];
        
        const result = await run(stmt, params);
        const created = await get('SELECT * FROM products WHERE id = ?', [result.lastID]);
        
        // Çoklu resimleri ayrı tabloya kaydet (gelecekte kullanım için)
        if (imagePaths.length > 1) {
            for (let i = 1; i < imagePaths.length; i++) {
                await run('INSERT INTO product_images (product_id, image_path, sort_order) VALUES (?, ?, ?)', 
                    [result.lastID, imagePaths[i], i]);
            }
        }
        
        res.status(201).json(created);
    } catch (err) {
        console.error('Product creation error:', err);
        if (String(err.message || '').includes('UNIQUE constraint failed')) {
            return res.status(400).json({ error: 'slug benzersiz olmalıdır' });
        }
        res.status(500).json({ error: 'Sunucu hatası' });
    }
});

app.put('/api/products/:id', requireAdmin, upload.single('image'), async (req, res) => {
    try {
        const id = req.params.id;
        const existing = await get('SELECT * FROM products WHERE id = ?', [id]);
        if (!existing) return res.status(404).json({ error: 'Bulunamadı' });
        
        const { title, slug, description, price, category, image_url, is_active, marka, tip, metre, malzeme, model, enerji_sinifi } = req.body || {};
        const now = new Date().toISOString();
        
        let imagePath = existing.image_url || existing.image_path;
        if (req.file) {
            imagePath = `/uploads/${req.file.filename}`;
            // Eski resmi sil
            const oldImage = existing.image_url || existing.image_path;
            if (oldImage && oldImage.startsWith('/uploads/')) {
                const oldPath = path.join(__dirname, oldImage);
                try {
                    fs.unlinkSync(oldPath);
                } catch (e) {
                    console.log('Eski resim silinemedi:', e.message);
                }
            }
        } else if (image_url !== undefined) {
            // If a new URL is provided, use it
            imagePath = image_url || null;
            // If the old image was an uploaded file, delete it
            const oldImage = existing.image_url || existing.image_path;
            if (oldImage && oldImage.startsWith('/uploads/')) {
                const oldPath = path.join(__dirname, oldImage);
                try {
                    fs.unlinkSync(oldPath);
                } catch (e) {
                    console.log('Eski resim silinemedi:', e.message);
                }
            }
        }
        
        const stmt = `UPDATE products SET 
            title = COALESCE(?, title),
            slug = COALESCE(?, slug),
            description = COALESCE(?, description),
            price = COALESCE(?, price),
            category = COALESCE(?, category),
            image_url = COALESCE(?, image_url),
            image_path = COALESCE(?, image_path),
            is_active = COALESCE(?, is_active),
            marka = COALESCE(?, marka),
            tip = COALESCE(?, tip),
            metre = COALESCE(?, metre),
            malzeme = COALESCE(?, malzeme),
            model = COALESCE(?, model),
            enerji_sinifi = COALESCE(?, enerji_sinifi),
            updated_at = ?
            WHERE id = ?`;
        
        const params = [
            title, slug, description, 
            price ? parseFloat(price) : null, 
            category, imagePath, imagePath,
            is_active === 'true' ? 1 : (is_active === 'false' ? 0 : null),
            marka, tip, metre, malzeme, model, enerji_sinifi,
            now, id
        ];
        
        await run(stmt, params);
        const updated = await get('SELECT * FROM products WHERE id = ?', [id]);
        res.json(updated);
    } catch (err) {
        console.error('Product update error:', err);
        if (String(err.message || '').includes('UNIQUE constraint failed')) {
            return res.status(400).json({ error: 'slug benzersiz olmalıdır' });
        }
        res.status(500).json({ error: 'Sunucu hatası' });
    }
});

app.delete('/api/products/:id', requireAdmin, async (req, res) => {
    try {
        const id = req.params.id;
        const existing = await get('SELECT * FROM products WHERE id = ?', [id]);
        if (!existing) return res.status(404).json({ error: 'Bulunamadı' });
        
        // Stok kontrolü - stok 1'den fazlaysa sadece azalt
        const currentStock = existing.stock || 1;
        if (currentStock > 1) {
            await run('UPDATE products SET stock = stock - 1 WHERE id = ?', [id]);
            const updated = await get('SELECT * FROM products WHERE id = ?', [id]);
            return res.json({ success: true, stockDecreased: true, product: updated });
        }
        
        // Stok 1 veya daha azsa ürünü sil
        const imageToDelete = existing.image_url || existing.image_path;
        if (imageToDelete && imageToDelete.startsWith('/uploads/')) {
            const imagePath = path.join(__dirname, imageToDelete);
            try {
                fs.unlinkSync(imagePath);
            } catch (e) {
                console.log('Resim silinemedi:', e.message);
            }
        }
        
        await run('DELETE FROM products WHERE id = ?', [id]);
        res.json({ success: true, deleted: true });
    } catch (err) {
        console.error('Product delete error:', err);
        res.status(500).json({ error: 'Sunucu hatası' });
    }
});

// Toplu ürün ekleme endpoint'i
app.post('/api/products/bulk', requireAdmin, async (req, res) => {
    try {
        const { products } = req.body;
        
        if (!products || !Array.isArray(products) || products.length === 0) {
            return res.status(400).json({ error: 'Ürün listesi gerekli' });
        }
        
        const results = [];
        const errors = [];
        
        for (let i = 0; i < products.length; i++) {
            const product = products[i];
            
            try {
                const { title, category, price, stock, description, marka, model, enerji_sinifi, image_url } = product;
                
                if (!title || !category) {
                    errors.push({ index: i, error: 'Ürün adı ve kategori zorunlu', product });
                    continue;
                }
                
                // Aynı isim ve kategoride ürün var mı kontrol et
                const existing = await get(
                    'SELECT * FROM products WHERE title = ? AND category = ? AND marka = ? AND model = ?',
                    [title, category, marka || null, model || null]
                );
                
                if (existing) {
                    // Mevcut ürünün stokunu artır
                    const stockToAdd = stock ? parseInt(stock) : 1;
                    await run('UPDATE products SET stock = stock + ? WHERE id = ?', [stockToAdd, existing.id]);
                    const updated = await get('SELECT * FROM products WHERE id = ?', [existing.id]);
                    results.push({ action: 'updated', product: updated });
                } else {
                    // Yeni ürün ekle
                    const now = new Date().toISOString();
                    const finalSlug = createSlug(title);
                    const stockValue = stock ? parseInt(stock) : 1;
                    
                    const stmt = `INSERT INTO products (title, slug, description, price, category, image_url, image_path, 
                                  is_active, marka, model, enerji_sinifi, stock, created_at, updated_at)
                                  VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?, ?, ?, ?, ?, ?)`;
                    
                    const params = [
                        title,
                        finalSlug,
                        description || null,
                        price ? parseFloat(price) : null,
                        category,
                        image_url || null,
                        image_url || null,
                        marka || null,
                        model || null,
                        enerji_sinifi || null,
                        stockValue,
                        now,
                        now
                    ];
                    
                    const result = await run(stmt, params);
                    const created = await get('SELECT * FROM products WHERE id = ?', [result.lastID]);
                    results.push({ action: 'created', product: created });
                }
            } catch (err) {
                errors.push({ index: i, error: err.message, product });
            }
        }
        
        res.json({
            success: true,
            results,
            errors,
            summary: {
                total: products.length,
                created: results.filter(r => r.action === 'created').length,
                updated: results.filter(r => r.action === 'updated').length,
                failed: errors.length
            }
        });
    } catch (err) {
        console.error('Bulk product creation error:', err);
        res.status(500).json({ error: 'Sunucu hatası' });
    }
});

// Toplu ürün ekleme endpoint'i (dosya ile)
app.post('/api/products/bulk-with-files', requireAdmin, upload.any(), async (req, res) => {
    try {
        // FormData'dan gelen ürünleri parse et
        const productsData = req.body.products ? JSON.parse(req.body.products) : [];
        const products = Array.isArray(productsData) ? productsData : [];
        
        if (!products || products.length === 0) {
            return res.status(400).json({ error: 'Ürün listesi gerekli' });
        }
        
        const results = [];
        const errors = [];
        
        for (let i = 0; i < products.length; i++) {
            const product = products[i];
            
            try {
                const { title, category, price, stock, description, marka, model } = product;
                
                if (!title || !category) {
                    errors.push({ index: i, error: 'Ürün adı ve kategori zorunlu', product });
                    continue;
                }
                
                // Dosya varsa onu işle
                let imagePath = null;
                if (req.files) {
                    const file = req.files.find(f => f.fieldname === `image_${i}`);
                    if (file) {
                        imagePath = `/uploads/${file.filename}`;
                    }
                }
                
                // Aynı isim ve kategoride ürün var mı kontrol et
                const existing = await get(
                    'SELECT * FROM products WHERE title = ? AND category = ? AND marka = ? AND model = ?',
                    [title, category, marka || null, model || null]
                );
                
                if (existing) {
                    // Mevcut ürünün stokunu artır
                    const stockToAdd = stock ? parseInt(stock) : 1;
                    await run('UPDATE products SET stock = stock + ?, image_url = COALESCE(?, image_url), image_path = COALESCE(?, image_path) WHERE id = ?', 
                        [stockToAdd, imagePath, imagePath, existing.id]);
                    const updated = await get('SELECT * FROM products WHERE id = ?', [existing.id]);
                    results.push({ action: 'updated', product: updated });
                } else {
                    // Yeni ürün ekle
                    const now = new Date().toISOString();
                    const finalSlug = createSlug(title);
                    const stockValue = stock ? parseInt(stock) : 1;
                    
                    const stmt = `INSERT INTO products (title, slug, description, price, category, image_url, image_path, 
                                  is_active, marka, model, stock, created_at, updated_at)
                                  VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?, ?, ?, ?, ?)`;
                    
                    const params = [
                        title,
                        finalSlug,
                        description || null,
                        price ? parseFloat(price) : null,
                        category,
                        imagePath,
                        imagePath,
                        marka || null,
                        model || null,
                        stockValue,
                        now,
                        now
                    ];
                    
                    const result = await run(stmt, params);
                    const created = await get('SELECT * FROM products WHERE id = ?', [result.lastID]);
                    results.push({ action: 'created', product: created });
                }
            } catch (err) {
                errors.push({ index: i, error: err.message, product });
            }
        }
        
        res.json({
            success: true,
            results,
            errors,
            summary: {
                total: products.length,
                created: results.filter(r => r.action === 'created').length,
                updated: results.filter(r => r.action === 'updated').length,
                failed: errors.length
            }
        });
    } catch (err) {
        console.error('Bulk product creation with files error:', err);
        res.status(500).json({ error: 'Sunucu hatası' });
    }
});

// Stok artırma endpoint'i
app.post('/api/products/:id/increase-stock', requireAdmin, async (req, res) => {
    try {
        const id = req.params.id;
        const { amount } = req.body;
        
        const existing = await get('SELECT * FROM products WHERE id = ?', [id]);
        if (!existing) return res.status(404).json({ error: 'Ürün bulunamadı' });
        
        const increaseAmount = amount ? parseInt(amount) : 1;
        await run('UPDATE products SET stock = stock + ? WHERE id = ?', [increaseAmount, id]);
        
        const updated = await get('SELECT * FROM products WHERE id = ?', [id]);
        res.json({ success: true, product: updated });
    } catch (err) {
        console.error('Stock increase error:', err);
        res.status(500).json({ error: 'Sunucu hatası' });
    }
});

// Serve static frontend under /
const staticDir = path.join(__dirname, 'birer-web');
app.use(express.static(staticDir));

app.get('*', (req, res) => {
    res.sendFile(path.join(staticDir, 'index.html'));
});

app.listen(PORT, () => {
    console.log(`Server listening on http://localhost:${PORT}`);
});
