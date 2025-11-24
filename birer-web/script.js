// Ana sayfa öne çıkan ürünleri yükle - Son eklenen 6 ürün
async function loadFeaturedProducts() {
    try {
        const response = await fetch('/api/products');
        const products = await response.json();
        
        // Aktif ürünleri filtrele ve ID'ye göre sırala (en yeni önce)
        const activeProducts = products.filter(p => p.is_active === 1);
        const featuredProducts = activeProducts
            .sort((a, b) => b.id - a.id) // En yeni ürünler önce
            .slice(0, 6); // İlk 6 ürün
        
        const grid = document.getElementById('featuredProductsGrid');
        if (grid) {
            grid.innerHTML = '';
            
            // Eğer ürün yoksa grid'i gizle
            if (featuredProducts.length === 0) {
                grid.style.display = 'none';
                return;
            }
            
            grid.style.display = 'grid';
            
            featuredProducts.forEach(product => {
                const card = createFeaturedProductCard(product);
                grid.appendChild(card);
            });
        }
    } catch (error) {
        console.error('Öne çıkan ürünler yüklenemedi:', error);
    }
}

// Öne çıkan ürün kartı oluştur
function createFeaturedProductCard(product) {
    const card = document.createElement('div');
    card.className = 'featured-product-card';
    
    const priceText = product.price ? `${product.price.toLocaleString('tr-TR')} ₺` : 'Fiyat Belirtilmemiş';
    const brandText = product.marka ? product.marka : '';
    const modelText = product.model ? ` ${product.model}` : '';
    
    card.innerHTML = `
        <div class="featured-product-image">
            <img src="${product.image_url || '/uploads/placeholder.png'}" alt="${product.title}" onerror="this.src='/uploads/placeholder.png'">
        </div>
        <div class="featured-product-content">
            <div class="featured-product-brand">${brandText}</div>
            <h3 class="featured-product-title">${product.title}${modelText}</h3>
            <div class="featured-product-price">${priceText}</div>
            <div class="featured-product-actions">
                <button class="btn btn-outline" onclick="viewProduct('${product.id}')">Detay</button>
                <button class="btn btn-primary" onclick="goToCategory('${product.category}')">Kategoriye Git</button>
            </div>
        </div>
    `;
    
    return card;
}

// Ürün detayını görüntüle
function viewProduct(productId) {
    // Ürün detay modalını aç veya yeni sayfaya yönlendir
    window.location.href = `urunler.html?product=${productId}`;
}

// Kategoriye git
function goToCategory(category) {
    const categoryMap = {
        'kombi': 'kombiler.html',
        'petek': 'petekler.html',
        'beyaz-esya': 'beyaz-esya.html'
    };
    
    const page = categoryMap[category] || 'urunler.html';
    window.location.href = page;
}

// Ürün filtreleri başlat
function initProductFilters() {
    const searchInput = document.getElementById('searchInput');
    const categorySelect = document.getElementById('categorySelect');
    const brandSelect = document.getElementById('brandSelect');
    const sortSelect = document.getElementById('sortSelect');
    
    // Arama işlevselliği
    if (searchInput) {
        searchInput.addEventListener('input', debounce(() => {
            loadAllProducts();
        }, 300));
    }
    
    // Filtre değişikliklerini dinle
    [categorySelect, brandSelect, sortSelect].forEach(select => {
        if (select) {
            select.addEventListener('change', () => {
                loadAllProducts();
            });
        }
    });
}

// Filtreleri temizle
function clearFilters() {
    const searchInput = document.getElementById('searchInput');
    const categorySelect = document.getElementById('categorySelect');
    const brandSelect = document.getElementById('brandSelect');
    const sortSelect = document.getElementById('sortSelect');
    
    if (searchInput) searchInput.value = '';
    if (categorySelect) categorySelect.value = '';
    if (brandSelect) brandSelect.value = '';
    if (sortSelect) sortSelect.value = '';
    
    loadAllProducts();
}

// E-ticaret tarzı ürün kartı oluştur
function createEcommerceProductCard(product) {
    const card = document.createElement('div');
    card.className = 'ecommerce-product-card';
    
    const priceText = product.price ? `${product.price.toLocaleString('tr-TR')} ₺` : 'Fiyat Belirtilmemiş';
    const brandText = product.marka ? product.marka : '';
    const modelText = product.model ? ` ${product.model}` : '';
    
    // Ürün özelliklerini topla
    const specs = [];
    if (product.tip) specs.push(product.tip);
    if (product.metre) specs.push(product.metre);
    if (product.malzeme) specs.push(product.malzeme);
    if (product.enerji_sinifi) specs.push(product.enerji_sinifi);
    
    // Badge belirleme
    const badge = getProductBadge(product);
    
    card.innerHTML = `
        <div class="ecommerce-product-image">
            <img src="${product.image_url || '/uploads/placeholder.png'}" alt="${product.title}" onerror="this.src='/uploads/placeholder.png'">
            ${badge ? `<div class="product-badge ${badge.class}">${badge.text}</div>` : ''}
        </div>
        <div class="ecommerce-product-content">
            <div class="product-brand">${brandText}</div>
            <h3 class="product-title">${product.title}${modelText}</h3>
            <div class="product-price">${priceText}</div>
            ${specs.length > 0 ? `
                <div class="product-specs">
                    ${specs.map(spec => `<span class="product-spec">${spec}</span>`).join('')}
                </div>
            ` : ''}
            <div class="product-actions">
                <button class="btn btn-outline" onclick="viewProductDetails('${product.id}')">Detay</button>
                <button class="btn btn-primary" onclick="contactAboutProduct('${product.id}')">İletişim</button>
            </div>
        </div>
    `;
    
    return card;
}

// Ürün badge'i belirle
function getProductBadge(product) {
    // Yeni ürün kontrolü (son 30 gün içinde eklenen)
    const createdDate = new Date(product.created_at);
    const now = new Date();
    const daysDiff = (now - createdDate) / (1000 * 60 * 60 * 24);
    
    if (daysDiff <= 30) {
        return { class: 'new', text: 'Yeni' };
    }
    
    // İndirimli ürün kontrolü (gelecekte eklenebilir)
    if (product.discount_price && product.discount_price < product.price) {
        return { class: 'sale', text: 'İndirim' };
    }
    
    return null;
}

// Ürün detaylarını görüntüle
function viewProductDetails(productId) {
    // Ürün detay modalını aç veya yeni sayfaya yönlendir
    window.location.href = `urunler.html?product=${productId}`;
}

// Ürün hakkında iletişime geç
function contactAboutProduct(productId) {
    const message = `Merhaba, ${productId} numaralı ürün hakkında bilgi almak istiyorum.`;
    const whatsappUrl = `https://wa.me/905353418567?text=${encodeURIComponent(message)}`;
    window.open(whatsappUrl, '_blank');
}

// Resim önizlemesini kaldır
function removePreviewImage(button) {
    const previewImage = button.parentElement;
    previewImage.remove();
    
    // Eğer hiç resim kalmadıysa preview container'ı gizle
    const previewImages = document.getElementById('previewImages');
    const imagePreview = document.getElementById('imagePreview');
    if (previewImages && previewImages.children.length === 0) {
        imagePreview.style.display = 'none';
    }
}

// Debounce fonksiyonu
function debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
        const later = () => {
            clearTimeout(timeout);
            func(...args);
        };
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
    };
}

// Mobil menü toggle
function toggleMenu() {
    const nav = document.querySelector('.nav');
    nav.classList.toggle('active');
}

// Sayfa yüklendiğinde aktif menü linkini ayarla
document.addEventListener('DOMContentLoaded', function() {
    const currentPage = window.location.pathname.split('/').pop() || 'index.html';
    const navLinks = document.querySelectorAll('.nav-link');
    
    navLinks.forEach(link => {
        link.classList.remove('active');
        const linkPage = link.getAttribute('href');
        
        if (linkPage === currentPage || 
            (currentPage === '' && linkPage === 'index.html') ||
            (currentPage === 'index.html' && linkPage === 'index.html')) {
            link.classList.add('active');
        }
    });
    
    // Giriş butonunu sadece ürünler sayfasında göster
    const loginBtn = document.querySelector('.auth-controls a[href="login.html"]');
    if (loginBtn) {
        if (currentPage === 'urunler.html') {
            loginBtn.style.display = 'block';
        } else {
            loginBtn.style.display = 'none';
        }
    }
    
    // Kullanıcı profili işlevselliğini başlat
    initUserProfile();
    
    // Ürünler sayfası için tüm ürünleri yükle
    if (currentPage === 'urunler.html') {
        loadAllProducts();
        initProductFilters();
    }
    
    // Ana sayfa için öne çıkan ürünleri yükle
    if (currentPage === 'index.html' || currentPage === '') {
        loadFeaturedProducts();
    }
});

// Kullanıcı profili işlevselliği
function initUserProfile() {
    const userProfile = document.getElementById('userProfile');
    const userDropdown = document.getElementById('userDropdown');
    const loginButton = document.getElementById('loginButton');
    const usernameDisplay = document.getElementById('usernameDisplay');
    const logoutLink = document.getElementById('logoutLink');
    const logoutBtn = document.getElementById('logoutBtn');
    
    if (!userProfile || !loginButton) return;
    
    // Profil simgesine tıklayınca dropdown'u aç/kapat
    const userInfo = userProfile.querySelector('.user-info');
    if (userInfo) {
        userInfo.addEventListener('click', function(e) {
            e.stopPropagation();
            userDropdown.classList.toggle('show');
        });
    }
    
    // Dışarı tıklayınca dropdown'u kapat
    document.addEventListener('click', function(e) {
        if (userDropdown && userDropdown.classList.contains('show') && 
            !userProfile.contains(e.target)) {
            userDropdown.classList.remove('show');
        }
    });
    
    // Profil modal işlevleri
    const profileSettings = document.getElementById('profileSettings');
    const changePassword = document.getElementById('changePassword');
    const businessSettings = document.getElementById('businessSettings');
    
    const profileModal = document.getElementById('profileModal');
    const passwordModal = document.getElementById('passwordModal');
    const businessModal = document.getElementById('businessModal');
    
    const closeProfile = document.getElementById('closeProfile');
    const closePassword = document.getElementById('closePassword');
    const closeBusiness = document.getElementById('closeBusiness');
    
    // Modal açma fonksiyonları
    if (profileSettings && profileModal) {
        profileSettings.addEventListener('click', function(e) {
            e.preventDefault();
            profileModal.classList.add('show');
            userDropdown.classList.remove('show');
        });
    }
    
    if (changePassword && passwordModal) {
        changePassword.addEventListener('click', function(e) {
            e.preventDefault();
            passwordModal.classList.add('show');
            userDropdown.classList.remove('show');
        });
    }
    
    if (businessSettings && businessModal) {
        businessSettings.addEventListener('click', function(e) {
            e.preventDefault();
            businessModal.classList.add('show');
            userDropdown.classList.remove('show');
        });
    }
    
    // Modal kapama fonksiyonları
    if (closeProfile) {
        closeProfile.addEventListener('click', () => profileModal.classList.remove('show'));
    }
    
    if (closePassword) {
        closePassword.addEventListener('click', () => passwordModal.classList.remove('show'));
    }
    
    if (closeBusiness) {
        closeBusiness.addEventListener('click', () => businessModal.classList.remove('show'));
    }
    
    // Modal dışına tıklayınca kapat
    [profileModal, passwordModal, businessModal].forEach(modal => {
        if (modal) {
            modal.addEventListener('click', function(e) {
                if (e.target === modal) {
                    modal.classList.remove('show');
                }
            });
        }
    });
    
    // Oturum durumunu kontrol et
    fetch('/api/session', { credentials: 'include' })
        .then(res => res.json())
        .then(data => {
            if (data.isAdmin) {
                // Kullanıcı giriş yapmışsa profil menüsünü göster, çıkış butonunu gizle
                loginButton.style.display = 'none';
                userProfile.style.display = 'flex';
                if (logoutBtn) logoutBtn.style.display = 'none';
                if (usernameDisplay) usernameDisplay.textContent = 'Ramazan Birer';
            } else {
                // Kullanıcı giriş yapmamışsa giriş butonunu göster
                loginButton.style.display = 'block';
                userProfile.style.display = 'none';
                if (logoutBtn) logoutBtn.style.display = 'none';
            }
        })
        .catch(() => {
            // Hata durumunda giriş butonunu göster
            loginButton.style.display = 'block';
            userProfile.style.display = 'none';
            if (logoutBtn) logoutBtn.style.display = 'none';
        });
    
    // Çıkış bağlantısı için olay dinleyicisi
    if (logoutLink) {
        logoutLink.addEventListener('click', function(e) {
            e.preventDefault();
            logout();
        });
    }
}

// Çıkış fonksiyonu
function logout() {
    fetch('/api/logout', { 
        method: 'POST', 
        credentials: 'include' 
    })
    .then(() => {
        // Sayfayı yenile
        window.location.reload();
    })
    .catch(() => {
        // Hata durumunda sayfayı yenile
        window.location.reload();
    });
}

// Smooth scroll for anchor links
document.addEventListener('DOMContentLoaded', function() {
    const anchorLinks = document.querySelectorAll('a[href^="#"]');
    
    anchorLinks.forEach(link => {
        link.addEventListener('click', function(e) {
            e.preventDefault();
            const targetId = this.getAttribute('href').substring(1);
            const targetElement = document.getElementById(targetId);
            
            if (targetElement) {
                targetElement.scrollIntoView({
                    behavior: 'smooth',
                    block: 'start'
                });
            }
        });
    });
});

// Kartların animasyonlu görünümü
const observerOptions = {
    threshold: 0.1,
    rootMargin: '0px 0px -50px 0px'
};

const observer = new IntersectionObserver(function(entries) {
    entries.forEach(entry => {
        if (entry.isIntersecting) {
            entry.target.style.opacity = '1';
            entry.target.style.transform = 'translateY(0)';
        }
    });
}, observerOptions);

// Sayfa yüklenince kartları gözlemle
document.addEventListener('DOMContentLoaded', function() {
    const cards = document.querySelectorAll('.category-card, .product-card');
    cards.forEach(card => {
        card.style.opacity = '0';
        card.style.transform = 'translateY(20px)';
        card.style.transition = 'opacity 0.6s ease, transform 0.6s ease';
        observer.observe(card);
    });
});

// WhatsApp linkleri için önceden yazılmış mesaj
function updateWhatsAppLinks() {
    const whatsappLinks = document.querySelectorAll('a[href*="wa.me"]');
    const defaultMessage = 'Merhaba, ürünleriniz hakkında bilgi almak istiyorum.';
    
    whatsappLinks.forEach(link => {
        const href = link.getAttribute('href');
        if (!href.includes('?text=')) {
            link.setAttribute('href', href + '?text=' + encodeURIComponent(defaultMessage));
        }
    });
}

// Sayfa yüklenince WhatsApp linklerini güncelle
document.addEventListener('DOMContentLoaded', updateWhatsAppLinks);

// Banner'da senkron resim gösterimi
function startSyncBanner() {
    const images = [
        'image/senkron1.png',
        'image/senkron2.jpg',
        'image/senkron3.png',
        'image/senkron4.jpg'
    ];
    let idx = 0;
    const bannerImg = document.getElementById('syncBannerImg');
    if (!bannerImg) return;
    setInterval(() => {
        idx = (idx + 1) % images.length;
        bannerImg.src = images[idx];
    }, 2000);
}

document.addEventListener('DOMContentLoaded', startSyncBanner);

// Modern ürün kartı oluşturma fonksiyonu (görseldeki gibi)
function createModernProductCard(product) {
    const card = document.createElement('div');
    card.className = 'modern-product-card';
    
    // Ürün resmi
    const imageSrc = product.image_path || product.image_url || 'image/urunler.png';
    
    // Fiyat formatla
    const price = product.price ? parseFloat(product.price).toLocaleString('tr-TR') : '0';
    
    // Taksit hesapla (örnek: 9 taksit)
    const installment = product.price ? (parseFloat(product.price) / 9).toLocaleString('tr-TR', {maximumFractionDigits: 2}) : '0';
    
    // Rastgele yıldız puanı (4.0 - 4.9 arası)
    const rating = (4 + Math.random() * 0.9).toFixed(1);
    const reviewCount = Math.floor(Math.random() * 1000) + 100;
    
    card.innerHTML = `
        <div class="modern-product-badge">PEŞİN FİYATINA 9 TAKSİT</div>
        <div class="modern-product-image">
            <img src="${imageSrc}" alt="${product.title || ''}" onerror="this.src='image/urunler.png'">
            <button class="modern-product-favorite" onclick="event.stopPropagation()" aria-label="Favorilere ekle">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"></path>
                </svg>
            </button>
        </div>
        <div class="modern-product-content">
            <div class="modern-product-brand">${product.marka || product.category || ''}</div>
            <h3 class="modern-product-title">${product.title || ''}</h3>
            <div class="modern-product-rating">
                <span class="stars">⭐ ${rating}</span>
                <span class="review-count">(${reviewCount})</span>
            </div>
            <div class="modern-product-price">
                <span class="price-label">Peşin fiyatına</span>
                <span class="price-value">${price} TL</span>
            </div>
            <div class="modern-product-installment">
                Peşin fiyatına 9 x ${installment} TL
            </div>
        </div>
    `;
    
    // Kart tıklama olayı - detay göster
    card.addEventListener('click', () => {
        showProductDetailPopup(product);
    });
    
    return card;
}

// Ürün detay popup'ı göster
function showProductDetailPopup(product) {
    const modal = document.createElement('div');
    modal.className = 'product-detail-popup';
    modal.innerHTML = `
        <div class="product-detail-content">
            <button class="close-popup" onclick="this.closest('.product-detail-popup').remove()">&times;</button>
            <div class="product-detail-grid">
                <div class="product-detail-image">
                    <img src="${product.image_path || product.image_url || 'image/urunler.png'}" alt="${product.title || ''}">
                </div>
                <div class="product-detail-info">
                    <h2>${product.title || ''}</h2>
                    <p class="product-detail-description">${product.description || 'Açıklama bulunmuyor.'}</p>
                    <div class="product-detail-specs">
                        <div class="spec-item"><strong>Kategori:</strong> ${product.category || '-'}</div>
                        ${product.marka ? `<div class="spec-item"><strong>Marka:</strong> ${product.marka}</div>` : ''}
                        ${product.tip ? `<div class="spec-item"><strong>Tip:</strong> ${product.tip}</div>` : ''}
                        ${product.metre ? `<div class="spec-item"><strong>Metre:</strong> ${product.metre}</div>` : ''}
                        ${product.malzeme ? `<div class="spec-item"><strong>Malzeme:</strong> ${product.malzeme}</div>` : ''}
                        ${product.model ? `<div class="spec-item"><strong>Model:</strong> ${product.model}</div>` : ''}
                        ${product.enerji_sinifi ? `<div class="spec-item"><strong>Enerji Sınıfı:</strong> ${product.enerji_sinifi}</div>` : ''}
                        ${product.price ? `<div class="spec-item price-spec"><strong>Fiyat:</strong> ${parseFloat(product.price).toLocaleString('tr-TR')} TL</div>` : ''}
                    </div>
                    <div class="product-detail-actions">
                        <a href="tel:+905353418567" class="btn btn-primary">📞 Ara</a>
                        <a href="https://wa.me/905353418567?text=${encodeURIComponent(product.title || 'Ürün')} hakkında bilgi almak istiyorum" 
                           class="btn btn-whatsapp" target="_blank" rel="noopener noreferrer">💬 WhatsApp</a>
                    </div>
                </div>
            </div>
        </div>
    `;
    
    document.body.appendChild(modal);
    
    // Dışarı tıklayınca kapat
    modal.addEventListener('click', (e) => {
        if (e.target === modal) {
            modal.remove();
        }
    });
}

// Tüm ürünleri yükle (urunler.html sayfası için)
async function loadAllProducts() {
    const grid = document.getElementById('allProductsGrid');
    const emptyState = document.getElementById('allProductsEmpty');
    
    if (!grid) return;
    
    try {
        // Cache'i atlamak için timestamp ekle
        const timestamp = new Date().getTime();
        const response = await fetch(`/api/products?_t=${timestamp}`, { 
            credentials: 'include',
            cache: 'no-cache',
            headers: {
                'Cache-Control': 'no-cache',
                'Pragma': 'no-cache'
            }
        });
        
        if (!response.ok) {
            throw new Error('Ürünler yüklenemedi');
        }
        
        const products = await response.json();
        
        grid.innerHTML = '';
        
        if (!products || products.length === 0) {
            if (emptyState) emptyState.style.display = 'block';
            return;
        }
        
        if (emptyState) emptyState.style.display = 'none';
        
        // Filtreleme uygula
        products = applyFilters(products);
        
        // Ürün sayısını güncelle
        const productsCount = document.getElementById('productsCount');
        if (productsCount) {
            productsCount.textContent = `${products.length} ürün bulundu`;
        }
        
        // Her ürün için e-ticaret kartı oluştur
        products.forEach(product => {
            const card = createEcommerceProductCard(product);
            grid.appendChild(card);
        });
        
        // Kartları animasyonlu göster
        setTimeout(() => {
            const cards = grid.querySelectorAll('.ecommerce-product-card');
            cards.forEach((card, index) => {
                setTimeout(() => {
                    card.style.opacity = '1';
                    card.style.transform = 'translateY(0)';
                }, index * 50);
            });
        }, 100);
        
    } catch (error) {
        console.error('Ürünler yüklenirken hata:', error);
        if (emptyState) {
            emptyState.textContent = 'Ürünler yüklenirken bir hata oluştu.';
            emptyState.style.display = 'block';
        }
    }
}

// Filtreleri uygula
function applyFilters(products) {
    const searchInput = document.getElementById('searchInput');
    const categorySelect = document.getElementById('categorySelect');
    const brandSelect = document.getElementById('brandSelect');
    const sortSelect = document.getElementById('sortSelect');
    
    let filteredProducts = products.filter(product => product.is_active === 1);
    
    // Arama filtresi
    if (searchInput && searchInput.value.trim()) {
        const searchTerm = searchInput.value.toLowerCase();
        filteredProducts = filteredProducts.filter(product => 
            product.title.toLowerCase().includes(searchTerm) ||
            (product.marka && product.marka.toLowerCase().includes(searchTerm)) ||
            (product.model && product.model.toLowerCase().includes(searchTerm)) ||
            (product.description && product.description.toLowerCase().includes(searchTerm))
        );
    }
    
    // Kategori filtresi
    if (categorySelect && categorySelect.value) {
        filteredProducts = filteredProducts.filter(product => 
            product.category === categorySelect.value
        );
    }
    
    // Marka filtresi
    if (brandSelect && brandSelect.value) {
        filteredProducts = filteredProducts.filter(product => 
            product.marka === brandSelect.value
        );
    }
    
    // Sıralama
    if (sortSelect && sortSelect.value) {
        switch (sortSelect.value) {
            case 'price-asc':
                filteredProducts.sort((a, b) => (a.price || 0) - (b.price || 0));
                break;
            case 'price-desc':
                filteredProducts.sort((a, b) => (b.price || 0) - (a.price || 0));
                break;
            case 'name-asc':
                filteredProducts.sort((a, b) => a.title.localeCompare(b.title));
                break;
            case 'name-desc':
                filteredProducts.sort((a, b) => b.title.localeCompare(a.title));
                break;
            case 'newest':
                filteredProducts.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
                break;
        }
    }
    
    return filteredProducts;
}

// Sosyal medya linkleri için fonksiyonlar
function openFacebook() {
    // Placeholder for Facebook link - you can update this later
    console.log('Facebook link clicked - redirecting to Facebook page');
    // Example: window.open('https://facebook.com/yourpage', '_blank');
    alert('Facebook sayfası yakında eklenecek!');
}

function openLetgo() {
    // Placeholder for Letgo link - you can update this later
    console.log('Letgo link clicked - redirecting to Letgo profile');
    // Example: window.open('https://letgo.com/yourprofile', '_blank');
    alert('Letgo profili yakında eklenecek!');
}

// ---- Admin Session & Products CRUD ----
(function() {
    const page = (window.location.pathname.split('/').pop() || 'index.html').toLowerCase();
    const categoryByPage = {
        'kombiler.html': 'kombi',
        'petekler.html': 'petek',
        'beyaz-esya.html': 'beyaz-esya'
    };
    const category = categoryByPage[page];

    const logoutBtn = document.getElementById('logoutBtn');
    const addProductBtn = document.getElementById('addProductBtn');
    const productModal = document.getElementById('productModal');
    const productForm = document.getElementById('productForm');
    const closeProduct = document.getElementById('closeProduct');
    const productsGrid = document.getElementById('productsGrid');
    const emptyState = document.getElementById('emptyState');
    
    // Filtreleme ve sıralama elementleri
    const filterBtn = document.getElementById('filterBtn');
    const sortBtn = document.getElementById('sortBtn');
    const applyFiltersBtn = document.getElementById('applyFilters');
    const filterPanel = document.getElementById('filterPanel');
    const sortPanel = document.getElementById('sortPanel');
    
    // Filtre elementleri
    const filterMarka = document.getElementById('filterMarka');
    const filterTip = document.getElementById('filterTip');
    const filterMetre = document.getElementById('filterMetre');
    const filterMalzeme = document.getElementById('filterMalzeme');
    const filterModel = document.getElementById('filterModel');
    const filterEnerji = document.getElementById('filterEnerji');
    const filterMinPrice = document.getElementById('filterMinPrice');
    const filterMaxPrice = document.getElementById('filterMaxPrice');
    
    // Modal elementleri
    const productDetailModal = document.getElementById('productDetailModal');
    const closeDetail = document.getElementById('closeDetail');
    const detailTitle = document.getElementById('detailTitle');
    const detailContent = document.getElementById('detailContent');
    
    // Form elementleri
    const categorySelect = productForm?.querySelector('select[name="category"]');
    const imageInput = document.getElementById('imageInput');
    const imagePreview = document.getElementById('imagePreview');
    const previewImg = document.getElementById('previewImg');
    
    // Toast
    const toast = document.getElementById('toast');

    let isAdmin = false;
    let editId = null;
    let currentFilters = {};
    let currentSort = '';

    // Filtreleme ve sıralama butonları için event listener'lar
    if (filterBtn) {
        filterBtn.addEventListener('click', function() {
            filterPanel.classList.toggle('active');
            filterBtn.classList.toggle('active');
            
            // Sıralama panelini kapat
            if (sortPanel.classList.contains('active')) {
                sortPanel.classList.remove('active');
                sortBtn.classList.remove('active');
            }
        });
    }
    
    if (sortBtn) {
        sortBtn.addEventListener('click', function() {
            sortPanel.classList.toggle('active');
            sortBtn.classList.toggle('active');
            
            // Filtre panelini kapat
            if (filterPanel.classList.contains('active')) {
                filterPanel.classList.remove('active');
                filterBtn.classList.remove('active');
            }
        });
    }

    async function fetchSession() {
        try {
            const res = await fetch('/api/session', { credentials: 'include' });
            const data = await res.json();
            isAdmin = !!data.isAdmin;
            updateAuthUI();
        } catch (e) {
            isAdmin = false;
            updateAuthUI();
        }
    }

    function showToast(message, type = 'success') {
        if (!toast) return;
        toast.textContent = message;
        toast.className = `toast ${type}`;
        toast.classList.add('show');
        
        setTimeout(() => {
            toast.classList.remove('show');
        }, 4000);
    }

    function updateAuthUI() {
        if (isAdmin) {
            logoutBtn && (logoutBtn.style.display = 'inline-block');
            addProductBtn && (addProductBtn.style.display = 'inline-block');
        } else {
            logoutBtn && (logoutBtn.style.display = 'none');
            addProductBtn && (addProductBtn.style.display = 'none');
        }
    }

    function open(el) { if (el) { el.style.display = 'flex'; } }
    function close(el) { if (el) { el.style.display = 'none'; } }

    logoutBtn && (logoutBtn.onclick = async () => {
        try {
            await fetch('/api/logout', { method: 'POST', credentials: 'include' });
            isAdmin = false;
            updateAuthUI();
            renderProducts();
            showToast('Çıkış yapıldı', 'success');
        } catch (error) {
            showToast('Çıkış yapılamadı', 'error');
        }
    });

    // Kategori değişikliğinde alanları göster/gizle
    categorySelect && categorySelect.addEventListener('change', (e) => {
        const selectedCategory = e.target.value;
        
        // Tüm kategori alanlarını gizle
        document.querySelectorAll('.category-fields').forEach(field => {
            field.style.display = 'none';
        });
        
        // Seçili kategori alanlarını göster
        if (selectedCategory === 'kombi') {
            document.getElementById('kombiFields').style.display = 'block';
        } else if (selectedCategory === 'petek') {
            document.getElementById('petekFields').style.display = 'block';
        } else if (selectedCategory === 'beyaz-esya') {
            document.getElementById('beyazEsyaFields').style.display = 'block';
        }
    });
    
    // Çoklu resim önizleme
    imageInput && imageInput.addEventListener('change', (e) => {
        const files = e.target.files;
        const previewImages = document.getElementById('previewImages');
        const imagePreview = document.getElementById('imagePreview');
        
        if (files && files.length > 0) {
            previewImages.innerHTML = '';
            
            Array.from(files).slice(0, 4).forEach((file, index) => {
                const reader = new FileReader();
                reader.onload = (e) => {
                    const previewImage = document.createElement('div');
                    previewImage.className = 'preview-image';
                    previewImage.innerHTML = `
                        <img src="${e.target.result}" alt="Preview ${index + 1}">
                        <button type="button" class="remove-image" onclick="removePreviewImage(this)">×</button>
                    `;
                    previewImages.appendChild(previewImage);
                };
                reader.readAsDataURL(file);
            });
            
            imagePreview.style.display = 'block';
        } else {
            imagePreview.style.display = 'none';
        }
    });
    
    // URL ile resim önizleme
    const imageUrlInput = productForm?.querySelector('input[name="image_url"]');
    imageUrlInput && imageUrlInput.addEventListener('input', (e) => {
        const url = e.target.value;
        const previewImages = document.getElementById('previewImages');
        const imagePreview = document.getElementById('imagePreview');
        
        if (url) {
            previewImages.innerHTML = '';
            const img = document.createElement('img');
            img.src = url;
            img.style.maxWidth = '200px';
            img.style.maxHeight = '200px';
            img.style.borderRadius = '8px';
            img.style.objectFit = 'cover';
            img.style.border = '2px solid #e9ecef';
            previewImages.appendChild(img);
            imagePreview.style.display = 'block';
            // Dosya inputunu temizle
            if (imageInput) imageInput.value = '';
        } else if (!imageInput || !imageInput.files || imageInput.files.length === 0) {
            imagePreview.style.display = 'none';
        }
    });

    addProductBtn && (addProductBtn.onclick = () => {
        editId = null;
        if (productForm) {
            productForm.reset();
            const cat = productForm.querySelector('select[name="category"]');
            if (cat && category) {
                cat.value = category;
                cat.dispatchEvent(new Event('change')); // Kategori alanlarını göster
            }
            const chk = productForm.querySelector('input[name="is_active"]');
            if (chk) chk.checked = true;
            
            // Resim önizlemeyi gizle
            if (imagePreview) imagePreview.style.display = 'none';
        }
        const titleEl = document.getElementById('productModalTitle');
        if (titleEl) titleEl.textContent = 'Ürün Ekle';
        open(productModal);
    });

    closeProduct && (closeProduct.onclick = () => close(productModal));
    closeDetail && (closeDetail.onclick = () => close(productDetailModal));

    productForm && productForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        
        // FormData'yı oluştur
        const form = new FormData(productForm);
        
        // Eğer dosya seçilmediyse ve URL girildiyse, URL'yi form data'ya ekle
        const imageInput = productForm.querySelector('input[type="file"][name="image"]');
        const imageUrlInput = productForm.querySelector('input[type="url"][name="image_url"]');
        
        if ((!imageInput || !imageInput.files || imageInput.files.length === 0) && 
            imageUrlInput && imageUrlInput.value) {
            form.set('image_url', imageUrlInput.value);
        }
        
        // API'ye gönder
        const url = editId ? `/api/products/${editId}` : '/api/products';
        const method = editId ? 'PUT' : 'POST';
        
        try {
            const res = await fetch(url, {
                method,
                credentials: 'include',
                body: form
            });
            
            if (res.ok) {
                close(productModal);
                renderProducts();
                showToast(editId ? 'Ürün güncellendi' : 'Ürün eklendi', 'success');
            } else {
                const err = await res.json().catch(() => ({}));
                showToast('Kayıt başarısız: ' + (err.error || res.status), 'error');
            }
        } catch (error) {
            showToast('Bağlantı hatası', 'error');
        }
    });

    function showProductDetail(p) {
        if (!productDetailModal || !detailTitle || !detailContent) return;
        
        detailTitle.textContent = p.title || 'Ürün Detayı';
        
        const imageSrc = p.image_path || p.image_url || 'image/urunler.png';
        const price = p.price ? `${p.price.toLocaleString('tr-TR')} ₺` : 'Fiyat belirtilmemiş';
        const brandText = p.marka ? p.marka : '';
        const modelText = p.model ? ` ${p.model}` : '';
        
        // Badge belirleme
        const badge = getProductBadge(p);
        
        // Ürün özelliklerini topla
        const specs = [];
        if (p.marka) specs.push({ label: 'Marka', value: p.marka });
        if (p.tip) specs.push({ label: 'Tip', value: p.tip });
        if (p.metre) specs.push({ label: 'Metre', value: p.metre });
        if (p.malzeme) specs.push({ label: 'Malzeme', value: p.malzeme });
        if (p.model) specs.push({ label: 'Model', value: p.model });
        if (p.enerji_sinifi) specs.push({ label: 'Enerji Sınıfı', value: p.enerji_sinifi });
        if (p.category) specs.push({ label: 'Kategori', value: p.category });
        
        let detailsHtml = `
            <div class="detail-grid">
                <div class="detail-image-section">
                    <img src="${imageSrc}" alt="${p.title}" class="detail-main-image" onerror="this.src='image/urunler.png'">
                    ${badge ? `<div class="detail-image-badge ${badge.class}">${badge.text}</div>` : ''}
                </div>
                
                <div class="detail-info-section">
                    <div class="detail-brand">${brandText}</div>
                    <h4 class="detail-product-title">${p.title}${modelText}</h4>
                    <div class="detail-price">${price}</div>
                    
                    ${specs.length > 0 ? `
                        <div class="detail-specs">
                            <h4>Ürün Özellikleri</h4>
                            <div class="spec-grid">
                                ${specs.map(spec => `
                                    <div class="spec-item">
                                        <div class="spec-label">${spec.label}</div>
                                        <div class="spec-value">${spec.value}</div>
                                    </div>
                                `).join('')}
                            </div>
                        </div>
                    ` : ''}
                    
                    <div class="detail-actions">
                        <a href="tel:+905353418567" class="btn btn-call-detail">
                            <span>📞</span> Ara
                        </a>
                        <a href="https://wa.me/905353418567?text=${encodeURIComponent(`${p.title || 'Ürün'} hakkında bilgi almak istiyorum`)}" class="btn btn-whatsapp-detail" target="_blank" rel="noopener noreferrer">
                            <span>💬</span> WhatsApp
                        </a>
                    </div>
                </div>
            </div>
            
            ${p.description ? `
                <div class="detail-description">
                    <h4>Açıklama</h4>
                    <p>${p.description}</p>
                </div>
            ` : ''}
        `;
        
        detailContent.innerHTML = detailsHtml;
        open(productDetailModal);
    }

    function productCard(p) {
        const div = document.createElement('div');
        div.className = 'product-card';
        div.innerHTML = `
            <div class="product-image">
                <img src="${p.image_path || p.image_url || 'image/urunler.png'}" alt="${p.title || ''}">
                <div class="social-links">
                    <a href="https://wa.me/905353418567?text=${encodeURIComponent(p.title || 'Ürün')} hakkında bilgi almak istiyorum" class="whatsapp-link" target="_blank" rel="noopener noreferrer">💬</a>
                </div>
            </div>
            <div class="product-content">
                <h3>${p.title || ''}</h3>
                <p>${p.description || ''}</p>
                <div class="product-tags">
                    ${p.price ? `<span class="tag">${p.price} ₺</span>` : ''}
                    ${p.marka ? `<span class="tag">${p.marka}</span>` : ''}
                    ${p.tip ? `<span class="tag">${p.tip}</span>` : ''}
                    ${p.metre ? `<span class="tag">${p.metre}</span>` : ''}
                    ${p.malzeme ? `<span class="tag">${p.malzeme}</span>` : ''}
                    ${p.model ? `<span class="tag">${p.model}</span>` : ''}
                    ${p.enerji_sinifi ? `<span class="tag">${p.enerji_sinifi}</span>` : ''}
                </div>
                ${isAdmin ? `
                <div class="product-actions">
                    <button class="btn btn-edit" data-edit="${p.id}">Düzenle</button>
                    <button class="btn btn-delete" data-delete="${p.id}">Sil</button>
                </div>` : ''}
            </div>
        `;
        
        // Kart tıklama olayı
        div.addEventListener('click', (e) => {
            if (!e.target.closest('button') && !e.target.closest('a')) {
                showProductDetail(p);
            }
        });
        
        return div;
    }

    // Filtreleme fonksiyonları
    function getFilters() {
        const filters = { category };
        
        if (filterMarka?.value) filters.marka = filterMarka.value;
        if (filterTip?.value) filters.tip = filterTip.value;
        if (filterMetre?.value) filters.metre = filterMetre.value;
        if (filterMalzeme?.value) filters.malzeme = filterMalzeme.value;
        if (filterModel?.value) filters.model = filterModel.value;
        if (filterEnerji?.value) filters.enerji_sinifi = filterEnerji.value;
        if (filterMinPrice?.value) filters.min_price = filterMinPrice.value;
        if (filterMaxPrice?.value) filters.max_price = filterMaxPrice.value;
        if (currentSort) filters.sort = currentSort;
        
        return filters;
    }

    function buildQueryString(filters) {
        const params = new URLSearchParams();
        Object.entries(filters).forEach(([key, value]) => {
            if (value) params.append(key, value);
        });
        return params.toString();
    }

    async function renderProducts() {
        if (!productsGrid || !category) return;
        
        productsGrid.innerHTML = '';
        const filters = getFilters();
        const queryString = buildQueryString(filters);
        
        try {
            const res = await fetch(`/api/products?${queryString}`, { credentials: 'include' });
            const items = await res.json().catch(() => []);
            
            if (!items || items.length === 0) {
                emptyState && (emptyState.style.display = 'block');
                return;
            }
            
            emptyState && (emptyState.style.display = 'none');
            items.forEach(p => productsGrid.appendChild(productCard(p)));

            if (isAdmin) {
                // Düzenle butonları
                productsGrid.querySelectorAll('button[data-edit]').forEach(btn => {
                    btn.addEventListener('click', async (e) => {
                        e.stopPropagation();
                        const id = btn.getAttribute('data-edit');
                        try {
                            const res = await fetch(`/api/products/${id}`);
                            if (!res.ok) return showToast('Ürün bulunamadı', 'error');
                            const p = await res.json();
                            editId = id;
                            
                            // Özel düzenleme modalını aç
                            showToast('Ürün düzenleniyor', 'info');
                            
                            // Eğer özel düzenleme modalı varsa onu kullan
                            if (typeof openEditModal === 'function') {
                                openEditModal(id);
                            } else {
                                // Eski modalı kullan (geriye uyumluluk için)
                                const titleEl = document.getElementById('productModalTitle');
                                if (titleEl) titleEl.textContent = 'Ürün Düzenle';
                                
                                if (productForm) {
                                    productForm.querySelector('input[name="title"]').value = p.title || '';
                                    productForm.querySelector('select[name="category"]').value = p.category || '';
                                    productForm.querySelector('input[name="price"]').value = p.price || '';
                                    productForm.querySelector('textarea[name="description"]').value = p.description || '';
                                    productForm.querySelector('input[name="is_active"]').checked = !!p.is_active;
                                    
                                    // Kategoriye özel alanlar
                                    if (p.marka) productForm.querySelector('input[name="marka"], select[name="marka"]').value = p.marka;
                                    if (p.tip) productForm.querySelector('select[name="tip"]').value = p.tip;
                                    if (p.metre) productForm.querySelector('input[name="metre"]').value = p.metre;
                                    if (p.malzeme) productForm.querySelector('select[name="malzeme"]').value = p.malzeme;
                                    if (p.model) productForm.querySelector('input[name="model"]').value = p.model;
                                    if (p.enerji_sinifi) productForm.querySelector('select[name="enerji_sinifi"]').value = p.enerji_sinifi;
                                    
                                    // Kategori alanlarını göster
                                    categorySelect.dispatchEvent(new Event('change'));
                                    
                                    // Mevcut resmi göster
                                    if (p.image_path || p.image_url) {
                                        previewImg.src = p.image_path || p.image_url;
                                        imagePreview.style.display = 'block';
                                    }
                                }
                                open(productModal);
                            }
                        } catch (error) {
                            showToast('Ürün bilgileri alınamadı', 'error');
                        }
                    });
                });
                
                // Sil butonları
                productsGrid.querySelectorAll('button[data-delete]').forEach(btn => {
                    btn.addEventListener('click', async (e) => {
                        e.stopPropagation();
                        const id = btn.getAttribute('data-delete');
                        // Özel toast mesajı ile onay al
                        const confirmDelete = confirm('Bu ürünü silmek istediğinize emin misiniz?');
                        if (!confirmDelete) return;
                        
                        // İşlem başladı bildirimi
                        showToast('Ürün siliniyor...', 'warning');
                        
                        try {
                            const res = await fetch(`/api/products/${id}`, { method:'DELETE', credentials: 'include' });
                            if (res.ok) {
                                renderProducts();
                                showToast('Ürün silindi', 'error');
                            } else {
                                showToast('Silme başarısız', 'error');
                            }
                        } catch (error) {
                            showToast('Bağlantı hatası', 'error');
                        }
                    });
                });
            }
        } catch (error) {
            showToast('Ürünler yüklenemedi', 'error');
        }
    }

    // Filtreleme ve sıralama uygula
    applyFiltersBtn && (applyFiltersBtn.onclick = () => {
        // Seçili sıralama seçeneğini al
        const selectedSort = document.querySelector('input[name="sortBy"]:checked');
        if (selectedSort) {
            currentSort = selectedSort.value;
        }
        renderProducts();
    });

    // Filtre temizleme
    function clearFilters() {
        [filterMarka, filterTip, filterMetre, filterMalzeme, filterModel, filterEnerji, filterMinPrice, filterMaxPrice].forEach(el => {
            if (el) el.value = '';
        });
        
        // Sıralama seçimlerini temizle
        const sortOptions = document.querySelectorAll('input[name="sortBy"]');
        sortOptions.forEach(option => {
            option.checked = false;
        });
        
        currentSort = '';
        renderProducts();
    }

    // Init on product pages
    if (category) {
        fetchSession().then(renderProducts);
        
        // Temizle butonu için event listener
        const clearFiltersBtn = document.createElement('button');
        clearFiltersBtn.className = 'btn';
        clearFiltersBtn.textContent = 'Temizle';
        clearFiltersBtn.style.marginLeft = '10px';
        clearFiltersBtn.addEventListener('click', clearFilters);
        
        if (applyFiltersBtn) {
            applyFiltersBtn.parentNode.appendChild(clearFiltersBtn);
        }
    } else {
        fetchSession();
    }
})();