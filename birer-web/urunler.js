// Ürünler sayfası için script

document.addEventListener('DOMContentLoaded', async () => {
    await checkAdminSession();
});

// Admin oturum kontrolü
async function checkAdminSession() {
    try {
        const response = await fetch('/api/session');
        const data = await response.json();
        
        if (data.isAdmin) {
            // Admin ise toplu ürün ekleme butonunu göster
            const addProductBtn = document.getElementById('addProductBtn');
            if (addProductBtn) {
                addProductBtn.style.display = 'block';
                addProductBtn.onclick = () => {
                    window.location.href = 'admin-urun-ekle.html';
                };
            }
        }
    } catch (error) {
        console.error('Session check error:', error);
    }
}
