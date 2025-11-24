// Sayfa yüklendiğinde
document.addEventListener('DOMContentLoaded', () => {
    checkAdminAuth();
    initializeTable();
});

// Admin yetkisi kontrolü
async function checkAdminAuth() {
    try {
        const response = await fetch('/api/session');
        const data = await response.json();
        
        if (!data.isAdmin) {
            showToast('Bu sayfaya erişim yetkiniz yok!', 'error');
            setTimeout(() => {
                window.location.href = 'login.html';
            }, 2000);
            return;
        }
        
        // Kullanıcı bilgilerini göster
        const userProfile = document.getElementById('userProfile');
        const loginButton = document.getElementById('loginButton');
        if (userProfile && loginButton) {
            userProfile.style.display = 'flex';
            loginButton.style.display = 'none';
        }
    } catch (error) {
        console.error('Auth check error:', error);
        window.location.href = 'login.html';
    }
}

// Tabloyu başlat - 5 boş satır ekle
function initializeTable() {
    const urlParams = new URLSearchParams(window.location.search);
    const defaultCategory = urlParams.get('category');
    for (let i = 0; i < 5; i++) {
        addRow(defaultCategory);
    }
}

// Yeni satır ekle (tek satır ekler, butondan çağrılırken defaultCategory undefined olur)
function addRow(defaultCategory) {
    const tbody = document.getElementById('productTableBody');
    const rowCount = tbody.children.length + 1;
    const row = document.createElement('tr');
    row.innerHTML = `
        <td class="row-number">${rowCount}</td>
        <td><input type="text" class="table-input" placeholder="Ürün adı" data-field="title"></td>
        <td>
            <select class="table-select" data-field="category" ${defaultCategory ? 'disabled' : ''}>
                <option value="kombi" ${defaultCategory==='kombi'?'selected':''}>Kombi</option>
                <option value="petek" ${defaultCategory==='petek'?'selected':''}>Petek</option>
                <option value="beyaz-esya" ${defaultCategory==='beyaz-esya'?'selected':''}>Beyaz Eşya</option>
            </select>
        </td>
        <td><input type="text" class="table-input" placeholder="Marka" data-field="marka"></td>
        <td><input type="text" class="table-input" placeholder="Model" data-field="model"></td>
        <td><input type="number" class="table-input" placeholder="0.00" step="0.01" data-field="price"></td>
        <td><input type="number" class="table-input" placeholder="1" value="1" min="1" data-field="stock"></td>
        <td><input type="text" class="table-input" placeholder="Açıklama" data-field="description"></td>
        <td><input type="file" class="table-input" data-field="image_file" accept="image/*"></td>
        <td>
            <button class="btn-icon btn-danger" onclick="deleteRow(this)" title="Satırı Sil">🗑️</button>
        </td>
    `;
    tbody.appendChild(row);
    updateRowNumbers();
}

// Satır sil
function deleteRow(button) {
    const row = button.closest('tr');
    row.remove();
    updateRowNumbers();
}

// Satır numaralarını güncelle
function updateRowNumbers() {
    const rows = document.querySelectorAll('#productTableBody tr');
    rows.forEach((row, index) => {
        const rowNumber = row.querySelector('.row-number');
        if (rowNumber) {
            rowNumber.textContent = index + 1;
        }
    });
}

// Tabloyu temizle
function clearTable() {
    if (!confirm('Tablodaki tüm veriler silinecek. Emin misiniz?')) {
        return;
    }
    
    const tbody = document.getElementById('productTableBody');
    tbody.innerHTML = '';
    initializeTable();
    
    // Sonuç özetini gizle
    document.getElementById('resultSummary').style.display = 'none';
    
    showToast('Tablo temizlendi', 'success');
}

// Tüm ürünleri kaydet
async function saveAllProducts() {
    const rows = document.querySelectorAll('#productTableBody tr');
    const products = [];
    
    // Satırlardan ürün verilerini topla
    rows.forEach(row => {
        const product = {};
        let hasData = false;
        
        row.querySelectorAll('[data-field]').forEach(input => {
            const field = input.dataset.field;
            const value = input.value.trim();
            
            if (value) {
                hasData = true;
                product[field] = value;
            }
        });
        
        // En azından ürün adı ve kategori varsa ekle
        if (hasData && product.title && product.category) {
            products.push(product);
        }
    });
    
    if (products.length === 0) {
        showToast('Kaydedilecek ürün bulunamadı!', 'warning');
        return;
    }
    
    // Onay iste
    if (!confirm(`${products.length} adet ürün kaydedilecek. Devam edilsin mi?`)) {
        return;
    }
    
    try {
        // Loading göster
        showToast('Ürünler kaydediliyor...', 'info');
        
        const response = await fetch('/api/products/bulk', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ products })
        });
        
        const result = await response.json();
        
        if (result.success) {
            // Sonuç özetini göster
            displayResultSummary(result);
            
            // Başarı mesajı
            const message = `✅ ${result.summary.created} yeni ürün eklendi, ${result.summary.updated} ürünün stoğu güncellendi`;
            showToast(message, 'success');
            
            // Tabloyu temizle
            setTimeout(() => {
                clearTable();
            }, 2000);
        } else {
            showToast('Ürünler kaydedilemedi!', 'error');
        }
    } catch (error) {
        console.error('Save error:', error);
        showToast('Bir hata oluştu: ' + error.message, 'error');
    }
}

// Sonuç özetini göster
function displayResultSummary(result) {
    const summary = document.getElementById('resultSummary');
    const createdCount = document.getElementById('createdCount');
    const updatedCount = document.getElementById('updatedCount');
    const errorCount = document.getElementById('errorCount');
    const errorDetails = document.getElementById('errorDetails');
    
    createdCount.textContent = result.summary.created;
    updatedCount.textContent = result.summary.updated;
    errorCount.textContent = result.summary.failed;
    
    // Hata detaylarını göster
    if (result.errors && result.errors.length > 0) {
        errorDetails.innerHTML = '<h4>Hatalar:</h4>';
        result.errors.forEach(error => {
            const errorItem = document.createElement('div');
            errorItem.className = 'error-item';
            errorItem.innerHTML = `
                <strong>Satır ${error.index + 1}:</strong> ${error.error}
                <br><small>${JSON.stringify(error.product)}</small>
            `;
            errorDetails.appendChild(errorItem);
        });
    } else {
        errorDetails.innerHTML = '';
    }
    
    summary.style.display = 'block';
    
    // Özeti yumuşak kaydır
    summary.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

// Mevcut ürünleri göster
async function showExistingProducts() {
    try {
        const response = await fetch('/api/products');
        const products = await response.json();
        
        const tbody = document.getElementById('existingProductsBody');
        tbody.innerHTML = '';
        
        if (products.length === 0) {
            tbody.innerHTML = '<tr><td colspan="7" style="text-align: center;">Henüz ürün bulunmuyor</td></tr>';
        } else {
            products.forEach(product => {
                const row = document.createElement('tr');
                row.dataset.productId = product.id;
                row.innerHTML = `
                    <td>${product.title}</td>
                    <td><span class="category-badge">${getCategoryName(product.category)}</span></td>
                    <td>${product.marka || '-'}</td>
                    <td>${product.model || '-'}</td>
                    <td>${product.price ? product.price.toLocaleString('tr-TR') + ' ₺' : '-'}</td>
                    <td>
                        <div class="stock-control">
                            <button class="btn-icon btn-sm" onclick="decreaseStock(${product.id})" title="Stok Azalt">➖</button>
                            <span class="stock-value">${product.stock || 1}</span>
                            <button class="btn-icon btn-sm" onclick="increaseStock(${product.id})" title="Stok Artır">➕</button>
                        </div>
                    </td>
                    <td>
                        <button class="btn btn-sm btn-primary" onclick="editProduct(${product.id})" title="Ürünü Düzenle" style="margin-right: 5px;">
                            ✏️ Düzenle
                        </button>
                        <button class="btn btn-sm btn-danger" onclick="deleteProduct(${product.id})" title="Ürünü Sil">
                            🗑️ Sil
                        </button>
                    </td>
                `;
                tbody.appendChild(row);
            });
        }
        
        // Modalı aç
        document.getElementById('existingProductsModal').style.display = 'flex';
    } catch (error) {
        console.error('Load products error:', error);
        showToast('Ürünler yüklenemedi!', 'error');
    }
}

// Mevcut ürünler modalını kapat
function closeExistingProductsModal() {
    document.getElementById('existingProductsModal').style.display = 'none';
}

// Mevcut ürünleri filtrele
function filterExistingProducts() {
    const searchValue = document.getElementById('searchExisting').value.toLowerCase();
    const rows = document.querySelectorAll('#existingProductsBody tr');
    
    rows.forEach(row => {
        const text = row.textContent.toLowerCase();
        row.style.display = text.includes(searchValue) ? '' : 'none';
    });
}

// Stok artır
async function increaseStock(productId) {
    try {
        const response = await fetch(`/api/products/${productId}/increase-stock`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ amount: 1 })
        });
        
        const result = await response.json();
        
        if (result.success) {
            // Stok değerini güncelle
            const row = document.querySelector(`tr[data-product-id="${productId}"]`);
            if (row) {
                const stockValue = row.querySelector('.stock-value');
                stockValue.textContent = result.product.stock;
            }
            showToast('Stok artırıldı', 'success');
        }
    } catch (error) {
        console.error('Increase stock error:', error);
        showToast('Stok artırılamadı!', 'error');
    }
}

// Stok azalt (ürünü sil)
async function decreaseStock(productId) {
    if (!confirm('Bu ürünün stoğu 1 azaltılacak. Stok 0 olursa ürün silinecek. Devam edilsin mi?')) {
        return;
    }
    
    await deleteProduct(productId);
}

// Ürün sil
async function deleteProduct(productId) {
    try {
        const response = await fetch(`/api/products/${productId}`, {
            method: 'DELETE'
        });
        
        const result = await response.json();
        
        if (result.success) {
            if (result.deleted) {
                // Ürün tamamen silindi
                const row = document.querySelector(`tr[data-product-id="${productId}"]`);
                if (row) {
                    row.remove();
                }
                showToast('Ürün silindi', 'success');
            } else if (result.stockDecreased) {
                // Sadece stok azaldı
                const row = document.querySelector(`tr[data-product-id="${productId}"]`);
                if (row) {
                    const stockValue = row.querySelector('.stock-value');
                    stockValue.textContent = result.product.stock;
                }
                showToast('Stok azaltıldı', 'success');
            }
        }
    } catch (error) {
        console.error('Delete product error:', error);
        showToast('İşlem başarısız!', 'error');
    }
}

// Ürün düzenle
async function editProduct(productId) {
    try {
        const response = await fetch(`/api/products/${productId}`);
        const product = await response.json();
        
        // Mevcut ürünler modalını kapat
        closeExistingProductsModal();
        
        // Tabloya yeni satır ekle ve ürün bilgilerini doldur
        addRow(product.category);
        
        // Son eklenen satırı bul
        const rows = document.querySelectorAll('#productTableBody tr');
        const lastRow = rows[rows.length - 1];
        
        // Ürün bilgilerini doldur
        lastRow.querySelector('[data-field="title"]').value = product.title || '';
        lastRow.querySelector('[data-field="category"]').value = product.category || '';
        lastRow.querySelector('[data-field="marka"]').value = product.marka || '';
        lastRow.querySelector('[data-field="model"]').value = product.model || '';
        lastRow.querySelector('[data-field="price"]').value = product.price || '';
        lastRow.querySelector('[data-field="stock"]').value = product.stock || 1;
        lastRow.querySelector('[data-field="description"]').value = product.description || '';
        
        // Ürün ID'sini sakla (güncelleme için)
        lastRow.dataset.editingProductId = product.id;
        
        showToast('Ürün düzenleme için yüklendi', 'info');
        
        // Satıra kaydır
        lastRow.scrollIntoView({ behavior: 'smooth', block: 'center' });
    } catch (error) {
        console.error('Edit product error:', error);
        showToast('Ürün yüklenemedi!', 'error');
    }
}

// Kategori adını getir
function getCategoryName(category) {
    const categories = {
        'kombi': 'Kombi',
        'petek': 'Petek',
        'beyaz-esya': 'Beyaz Eşya'
    };
    return categories[category] || category;
}

// Toast bildirimi göster
function showToast(message, type = 'info') {
    const toast = document.getElementById('toast');
    toast.textContent = message;
    toast.className = `toast toast-${type} show`;
    
    setTimeout(() => {
        toast.classList.remove('show');
    }, 3000);
}

// Çıkış yap
document.getElementById('logoutLink')?.addEventListener('click', async (e) => {
    e.preventDefault();
    
    try {
        await fetch('/api/logout', { method: 'POST' });
        window.location.href = 'index.html';
    } catch (error) {
        console.error('Logout error:', error);
    }
});

// Modal dışına tıklanınca kapat
window.onclick = function(event) {
    const modal = document.getElementById('existingProductsModal');
    if (event.target === modal) {
        closeExistingProductsModal();
    }
}