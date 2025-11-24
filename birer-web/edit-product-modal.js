// Ürün Düzenleme Modal İşlevleri
document.addEventListener('DOMContentLoaded', () => {
    // Modal elementlerini seç
    const editModal = document.getElementById('editProductModal');
    const closeBtn = document.getElementById('closeEditModal');
    const editForm = document.getElementById('editProductForm');
    const imagePreview = document.getElementById('imagePreview');
    const fileInput = document.getElementById('productImage');
    
    // Global değişkenler
    let currentProductId = null;
    
    // Düzenleme modalını aç
    window.openEditModal = function(productId) {
        currentProductId = productId;
        
        // Ürün verilerini getir
        fetchProductData(productId)
            .then(product => {
                if (product) {
                    fillEditForm(product);
                    editModal.style.display = 'flex';
                    document.body.style.overflow = 'hidden'; // Sayfayı kaydırmayı engelle
                }
            });
    };
    
    // Manuel form submit fonksiyonu
    window.submitProductForm = function() {
        if (editForm) {
            // Submit olayını tetikle
            const submitEvent = new Event('submit', {
                'bubbles': true,
                'cancelable': true
            });
            editForm.dispatchEvent(submitEvent);
        }
    };
    
    // Düzenleme modalını kapat
    window.closeEditModal = function() {
        editModal.style.display = 'none';
        document.body.style.overflow = ''; // Sayfayı kaydırmayı tekrar etkinleştir
        resetForm();
    };
    
    // Kapatma butonuna tıklama
    if (closeBtn) {
        closeBtn.addEventListener('click', closeEditModal);
    }
    
    // Modal dışına tıklama ile kapatma
    window.addEventListener('click', (e) => {
        if (e.target === editModal) {
            closeEditModal();
        }
    });
    
    // Escape tuşu ile kapatma
    window.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && editModal.style.display === 'flex') {
            closeEditModal();
        }
    });
    
    // Ürün verilerini getir
    async function fetchProductData(productId) {
        try {
            const response = await fetch(`/api/products/${productId}`);
            if (!response.ok) {
                showToast('Ürün bilgileri alınamadı', 'error');
                return null;
            }
            return await response.json();
        } catch (error) {
            showToast('Bağlantı hatası', 'error');
            console.error('Fetch error:', error);
            return null;
        }
    }
    
    // Form alanlarını doldur
    function fillEditForm(product) {
        // Temel bilgiler
        document.getElementById('productTitle').value = product.title || '';
        document.getElementById('productCategory').value = product.category || '';
        document.getElementById('productPrice').value = product.price || '';
        document.getElementById('productStock').value = product.stock || 1;
        document.getElementById('productDescription').value = product.description || '';
        
        // Kategori özel alanları
        document.getElementById('productBrand').value = product.marka || '';
        document.getElementById('productModel').value = product.model || '';
        
        // Ek özellikler (varsa)
        if (document.getElementById('productType')) {
            document.getElementById('productType').value = product.tip || '';
        }
        if (document.getElementById('productMeter')) {
            document.getElementById('productMeter').value = product.metre || '';
        }
        if (document.getElementById('productMaterial')) {
            document.getElementById('productMaterial').value = product.malzeme || '';
        }
        if (document.getElementById('productEnergyClass')) {
            document.getElementById('productEnergyClass').value = product.enerji_sinifi || '';
        }
        
        // Resim önizleme
        if (product.image_url || product.image_path) {
            const img = document.createElement('img');
            img.src = product.image_url || product.image_path;
            img.alt = product.title;
            imagePreview.innerHTML = '';
            imagePreview.appendChild(img);
            imagePreview.classList.remove('empty');
        } else {
            imagePreview.innerHTML = '';
            imagePreview.classList.add('empty');
        }
        
        // Form başlığını güncelle
        document.getElementById('editModalTitle').textContent = `${product.title} Düzenle`;
    }
    
    // Formu sıfırla
    function resetForm() {
        if (editForm) {
            editForm.reset();
            imagePreview.innerHTML = '';
            imagePreview.classList.add('empty');
            currentProductId = null;
        }
    }
    
    // Resim önizleme
    if (fileInput) {
        fileInput.addEventListener('change', function() {
            if (this.files && this.files[0]) {
                const reader = new FileReader();
                
                reader.onload = function(e) {
                    const img = document.createElement('img');
                    img.src = e.target.result;
                    img.alt = 'Ürün Resmi';
                    
                    imagePreview.innerHTML = '';
                    imagePreview.appendChild(img);
                    imagePreview.classList.remove('empty');
                };
                
                reader.readAsDataURL(this.files[0]);
            }
        });
    }
    
    // Form gönderimi
    if (editForm) {
        editForm.addEventListener('submit', async function(e) {
            e.preventDefault();
            
            if (!currentProductId) {
                showToast('Ürün ID bulunamadı', 'error');
                return;
            }
            
            // Form verilerini topla
            const formData = new FormData(this);
            formData.append('id', currentProductId);
            
            try {
                showToast('Ürün güncelleniyor...', 'info');
                
                const response = await fetch(`/api/products/${currentProductId}`, {
                    method: 'PUT',
                    body: formData
                });
                
                if (response.ok) {
                    showToast('Ürün başarıyla güncellendi', 'success');
                    closeEditModal();
                    
                    // Sayfayı yenile veya ürün listesini güncelle
                    if (typeof renderProducts === 'function') {
                        renderProducts();
                    }
                } else {
                    const error = await response.json();
                    showToast(`Güncelleme başarısız: ${error.message || 'Bilinmeyen hata'}`, 'error');
                }
            } catch (error) {
                showToast('Bağlantı hatası', 'error');
                console.error('Submit error:', error);
            }
        });
    }
});
