import { apiRequest, money, escapeHtml, requireLogin } from "./js/api.js";
import { auth } from "./register/js/firebase-config.js";
import { onAuthStateChanged } from "https://www.gstatic.com/firebasejs/13.3.0/firebase-auth.js";

const grid = document.getElementById("wishlistGrid");
const message = document.getElementById("wishlistMessage");
async function loadWishlist() {
    try {
        const response = await apiRequest("/wishlist");
        const items = response.items || [];
        if (!items.length) { grid.innerHTML = '<p>Your wishlist is empty. <a href="products.html">Explore the collection.</a></p>'; return; }
        grid.innerHTML = items.map(item => `<article class="product-card"><div class="product-image"><img src="${escapeHtml(item.image || "")}" alt="${escapeHtml(item.name)}"><button class="wishlist-btn liked" type="button" onclick="removeWishlistItem(${item.id})">♥</button></div><div class="product-info"><span class="product-category">${escapeHtml(item.category || "")}</span><h3>${escapeHtml(item.name)}</h3><div class="product-price">${money(item.price)}</div><button class="card-add-btn" type="button" onclick="addWishlistToCart(${item.id})">ADD TO BAG</button></div></article>`).join("");
    } catch (error) { message.textContent = error.message; }
}
window.removeWishlistItem = async id => { try { await apiRequest(`/wishlist/items/${id}`, { method: "DELETE" }); await loadWishlist(); } catch (error) { message.textContent = error.message; } };
window.addWishlistToCart = async id => { try { await apiRequest("/cart/items", { method: "POST", body: { product_id: id, quantity: 1, selected_size: "One Size" } }); message.textContent = "Added to your shopping bag."; } catch (error) { message.textContent = error.message; } };
onAuthStateChanged(auth, user => { if (user) loadWishlist(); else requireLogin(); });
