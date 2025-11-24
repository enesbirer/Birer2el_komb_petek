// Beyaz eşya sayfası için özel script

let allProducts = [];
let isAdmin = false;

// Sayfa yüklendiğinde
document.addEventListener('DOMContentLoaded', async () => {
    await checkSession();
    await loadProducts();
    initFilters();
    // Admin kontrollerini göster
    if (isAdmin) {
        showAdminControls();
    }
});

// Oturum kontrolü
async function checkSession() {
    try {
        const response = await fetch('/api/session');
        const data = await response.json();
        isAdmin = data.isAdmin;
    } catch (error) {
        console.error('Session check error:', error);
    }
}

// Admin kontrollerini göster
function showAdminControls() {
    const adminControls = document.getElementById('adminControls');
    if (adminControls) {
        adminControls.style.display = 'block';
    }
}

// Ürünleri yükle
async function loadProducts() {
    try {
        const response = await fetch('/api/products?category=beyaz-esya');
        allProducts = await response.json();
        
        displayProducts(allProducts);
    } catch (error) {
        console.error('Products load error:', error);
        showEmptyState();
    }
}

// Ürünleri göster
function displayProducts(products) {
    const grid = document.getElementById('productsGrid');
    const emptyState = document.getElementById('emptyState');
    
    if (!grid) return;
    
    grid.innerHTML = '';
    
    if (products.length === 0) {
        showEmptyState();
        return;
    }
    
    if (emptyState) {
        emptyState.style.display = 'none';
    }
    
    // Ürünleri grupla (aynı ürünler)
    const groupedProducts = groupProducts(products);
    
    groupedProducts.forEach(group => {
        const card = createProductCard(group);
        grid.appendChild(card);
    });
    
    // Düzenle butonlarına olay dinleyicileri ekle
    if (isAdmin) {
        // Düzenle butonları
        grid.querySelectorAll('button[data-edit]').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                const id = btn.getAttribute('data-edit');
                editProduct(id);
            });
        });
        
        // Sil butonları
        grid.querySelectorAll('button[data-delete]').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                const id = btn.getAttribute('data-delete');
                deleteProduct(id);
            });
        });
    }
}

// Aynı ürünleri grupla
function groupProducts(products) {
    const groups = {};
    
    products.forEach(product => {
        const key = `${product.title}_${product.marka || ''}_${product.model || ''}`;
        
        if (!groups[key]) {
            groups[key] = {
                ...product,
                totalStock: product.stock || 1,
                items: [product]
            };
        } else {
            groups[key].totalStock += (product.stock || 1);
            groups[key].items.push(product);
        }
    });
    
    return Object.values(groups);
}

// Ürün kartı oluştur
function createProductCard(productGroup) {
    const product = productGroup.items[0]; // İlk ürünü temsili olarak kullan
    const card = document.createElement('div');
    card.className = 'product-card';
    
    const priceText = product.price ? `${product.price.toLocaleString('tr-TR')} ₺` : 'Fiyat Belirtilmemiş';
    const brandText = product.marka || '';
    const modelText = product.model ? ` ${product.model}` : '';
    const stockText = productGroup.totalStock > 1 ? `Stok: ${productGroup.totalStock}` : '';
    
    card.innerHTML = `
        <div class="product-image">
            <img src="${product.image_url || '/uploads/placeholder.png'}" 
                 alt="${product.title}" 
                 onerror="this.src='/uploads/placeholder.png'">
            ${stockText ? `<div class="stock-badge">${stockText}</div>` : ''}
            <div class="social-links">
                <a href="https://wa.me/905353418567?text=${encodeURIComponent(product.title || 'Ürün')} hakkında bilgi almak istiyorum" class="whatsapp-link" target="_blank" rel="noopener noreferrer">💬</a>
            </div>
        </div>
        <div class="product-content">
            <h3>${product.title || ''}</h3>
            <p>${product.description ? product.description.substring(0, 100) + '...' : ''}</p>
            <div class="product-tags">
                ${product.price ? `<span class="tag">${product.price} ₺</span>` : ''}
                ${product.marka ? `<span class="tag">${product.marka}</span>` : ''}
                ${product.model ? `<span class="tag">${product.model}</span>` : ''}
                ${product.enerji_sinifi ? `<span class="tag">⚡ ${product.enerji_sinifi}</span>` : ''}
            </div>
            ${isAdmin ? `
            <div class="product-actions">
                <button class="btn btn-edit" data-edit="${product.id}">Düzenle</button>
                <button class="btn btn-delete" data-delete="${product.id}">Sil</button>
            </div>` : ''}
        </div>
    `;
    
    return card;
}

// Boş durum göster
function showEmptyState() {
    const grid = document.getElementById('productsGrid');
    const emptyState = document.getElementById('emptyState');
    
    if (grid) {
        grid.innerHTML = '';
    }
    
    if (emptyState) {
        emptyState.style.display = 'block';
    }
}

// Ürün detayını göster
async function viewProductDetail(productId) {
    try {
        const response = await fetch(`/api/products/${productId}`);
        const product = await response.json();
        
        const modal = document.getElementById('productDetailModal');
        const content = document.getElementById('detailContent');
        const title = document.getElementById('detailTitle');
        
        if (!modal || !content || !title) return;
        
        title.textContent = product.title;
        
        content.innerHTML = `
            <div class="detail-image">
                <img src="${product.image_url || '/uploads/placeholder.png'}" 
                     alt="${product.title}"
                     onerror="this.src='/uploads/placeholder.png'">
            </div>
            <div class="detail-info">
                ${product.marka ? `<p><strong>Marka:</strong> ${product.marka}</p>` : ''}
                ${product.model ? `<p><strong>Model:</strong> ${product.model}</p>` : ''}
                ${product.enerji_sinifi ? `<p><strong>Enerji Sınıfı:</strong> ${product.enerji_sinifi}</p>` : ''}
                ${product.price ? `<p><strong>Fiyat:</strong> ${product.price.toLocaleString('tr-TR')} ₺</p>` : ''}
                ${product.stock ? `<p><strong>Stok:</strong> ${product.stock} adet</p>` : ''}
                ${product.description ? `<p><strong>Açıklama:</strong> ${product.description}</p>` : ''}
                <div class="detail-actions">
                    <button class="btn btn-primary" onclick="contactWhatsApp('${product.title}')">
                        💬 WhatsApp ile İletişim
                    </button>
                    <button class="btn btn-secondary" onclick="closeDetailModal()">
                        Kapat
                    </button>
                </div>
            </div>
        `;
        
        modal.style.display = 'flex';
    } catch (error) {
        console.error('Product detail error:', error);
        showToast('Ürün detayı yüklenemedi!', 'error');
    }
}

// Detay modalını kapat
function closeDetailModal() {
    const modal = document.getElementById('productDetailModal');
    if (modal) {
        modal.style.display = 'none';
    }
}

// WhatsApp iletişim
function contactWhatsApp(productName) {
    const message = `Merhaba, "${productName}" ürünü hakkında bilgi almak istiyorum.`;
    const whatsappUrl = `https://wa.me/905353418567?text=${encodeURIComponent(message)}`;
    window.open(whatsappUrl, '_blank');
}

// Ürün düzenle (Admin)
async function editProduct(productId) {
    try {
        // Özel düzenleme modalını aç
        showToast('Ürün düzenleniyor', 'info');
        
        // Eğer özel düzenleme modalı varsa onu kullan
        if (typeof openEditModal === 'function') {
            openEditModal(productId);
        } else {
            // Eski yöntem (geriye uyumluluk için)
            const response = await fetch(`/api/products/${productId}`);
            if (!response.ok) {
                showToast('Ürün bulunamadı', 'error');
                return;
            }
            
            const product = await response.json();
            viewProductDetail(productId);
            showToast('Ürün detayları görüntüleniyor', 'info');
        }
    } catch (error) {
        console.error('Edit product error:', error);
        showToast('Ürün düzenlenemedi', 'error');
    }
}

// Ürün sil (Admin)
async function deleteProduct(productId) {
    // Özel toast mesajı ile onay al
    const confirmDelete = confirm('Bu ürünün stoğu 1 azaltılacak. Stok 0 olursa ürün silinecek. Devam edilsin mi?');
    if (!confirmDelete) {
        return;
    }
    
    // İşlem başladı bildirimi
    showToast('Ürün siliniyor...', 'warning');
    
    try {
        const response = await fetch(`/api/products/${productId}`, {
            method: 'DELETE'
        });
        
        const result = await response.json();
        
        if (result.success) {
            if (result.deleted) {
                showToast('Ürün silindi', 'success');
            } else if (result.stockDecreased) {
                showToast('Stok azaltıldı', 'success');
            }
            
            // Ürünleri yeniden yükle
            await loadProducts();
        }
    } catch (error) {
        console.error('Delete error:', error);
        showToast('Ürün silinemedi!', 'error');
    }
}

// Filtreleri başlat
function initFilters() {
    const filterBtn = document.getElementById('filterBtn');
    const sortBtn = document.getElementById('sortBtn');
    const applyBtn = document.getElementById('applyFilters');
    const filterPanel = document.getElementById('filterPanel');
    const sortPanel = document.getElementById('sortPanel');
    
    if (filterBtn) {
        filterBtn.addEventListener('click', () => {
            filterPanel.classList.toggle('active');
            sortPanel.classList.remove('active');
        });
    }
    
    if (sortBtn) {
        sortBtn.addEventListener('click', () => {
            sortPanel.classList.toggle('active');
            filterPanel.classList.remove('active');
        });
    }
    
    if (applyBtn) {
        applyBtn.addEventListener('click', applyFilters);
    }
}

// Filtreleri uygula
function applyFilters() {
    let filtered = [...allProducts];
    
    // Marka filtresi
    const marka = document.getElementById('filterMarka')?.value;
    if (marka) {
        filtered = filtered.filter(p => p.marka === marka);
    }
    
    // Model filtresi
    const model = document.getElementById('filterModel')?.value;
    if (model) {
        filtered = filtered.filter(p => p.model && p.model.toLowerCase().includes(model.toLowerCase()));
    }
    
    // Enerji sınıfı filtresi
    const enerji = document.getElementById('filterEnerji')?.value;
    if (enerji) {
        filtered = filtered.filter(p => p.enerji_sinifi === enerji);
    }
    
    // Fiyat filtresi
    const minPrice = parseFloat(document.getElementById('filterMinPrice')?.value);
    const maxPrice = parseFloat(document.getElementById('filterMaxPrice')?.value);
    
    if (!isNaN(minPrice)) {
        filtered = filtered.filter(p => p.price >= minPrice);
    }
    
    if (!isNaN(maxPrice)) {
        filtered = filtered.filter(p => p.price <= maxPrice);
    }
    
    // Sıralama
    const sortBy = document.querySelector('input[name="sortBy"]:checked')?.value;
    
    if (sortBy === 'price_asc') {
        filtered.sort((a, b) => (a.price || 0) - (b.price || 0));
    } else if (sortBy === 'price_desc') {
        filtered.sort((a, b) => (b.price || 0) - (a.price || 0));
    } else if (sortBy === 'name_asc') {
        filtered.sort((a, b) => a.title.localeCompare(b.title, 'tr'));
    } else if (sortBy === 'name_desc') {
        filtered.sort((a, b) => b.title.localeCompare(a.title, 'tr'));
    }
    
    displayProducts(filtered);
    
    // Panelleri kapat
    document.getElementById('filterPanel')?.classList.remove('active');
    document.getElementById('sortPanel')?.classList.remove('active');
}

// Toast bildirimi
function showToast(message, type = 'info') {
    const toast = document.getElementById('toast');
    if (!toast) return;
    
    toast.textContent = message;
    toast.className = `toast toast-${type} show`;
    
    setTimeout(() => {
        toast.classList.remove('show');
    }, 3000);
}

// Modal kapatma
document.getElementById('closeDetail')?.addEventListener('click', closeDetailModal);

// Modal dışına tıklanınca kapat
window.addEventListener('click', (event) => {
    const modal = document.getElementById('productDetailModal');
    if (event.target === modal) {
        closeDetailModal();
    }
});
