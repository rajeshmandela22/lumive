import { apiRequest, money, escapeHtml, requireLogin } from "../js/api.js";
import { auth } from "../register/js/firebase-config.js";
import { onAuthStateChanged } from "https://www.gstatic.com/firebasejs/13.3.0/firebase-auth.js";

const body = document.getElementById("cartTableBody");
const message = document.getElementById("cartMessage");
let cart = { items: [], itemCount: 0, subtotal: 0 };
const shippingFee = subtotal => subtotal >= 2999 ? 0 : 99;

function render() {
    const empty = !cart.items?.length;
    document.getElementById("emptyCartView").hidden = !empty;
    document.getElementById("activeCartView").style.display = empty ? "none" : "grid";
    if (empty) { body.innerHTML = ""; }
    else {
        body.innerHTML = cart.items.map(item => `<article class="cart-item" style="display:grid;grid-template-columns:100px minmax(0,1fr) auto;gap:18px;padding:18px 0;border-bottom:1px solid var(--line,#ddd);align-items:center;">
          <img src="${escapeHtml(item.image || "")}" alt="${escapeHtml(item.name)}" style="width:100px;height:120px;object-fit:cover;">
          <div><span class="eyebrow">${escapeHtml(item.category || "LUMIVÉ EDIT")}</span><h3>${escapeHtml(item.name)}</h3><p>Size: ${escapeHtml(item.size || "One Size")}</p><p>${money(item.price)} each</p><p>${item.available ? `In stock (${item.stock} available)` : "Currently unavailable"}</p>
            <div style="display:flex;align-items:center;gap:10px;"><button type="button" onclick="changeQuantity(${item.cartItemId},${item.quantity-1})" aria-label="Decrease quantity">−</button><b>${item.quantity}</b><button type="button" onclick="changeQuantity(${item.cartItemId},${item.quantity+1})" aria-label="Increase quantity" ${item.quantity>=10?"disabled":""}>+</button><button type="button" onclick="removeItem(${item.cartItemId})">Remove</button></div>
          </div><strong>${money(item.lineTotal)}</strong>
        </article>`).join("");
    }
    const subtotal = Number(cart.subtotal || 0);
    document.getElementById("summarySubtotal").textContent = money(subtotal);
    document.getElementById("summaryShipping").textContent = shippingFee(subtotal) ? money(shippingFee(subtotal)) : "Free";
    document.getElementById("summaryTotal").textContent = money(subtotal + shippingFee(subtotal));
    const badge = document.getElementById("cartCountBadge"); if (badge) badge.textContent = cart.itemCount || 0;
}

async function loadCart() {
    if (!requireLogin()) return;
    try { cart = await apiRequest("/cart"); render(); }
    catch (error) { message.textContent = error.message; }
}

window.changeQuantity = async (id, quantity) => {
    if (quantity < 1) return window.removeItem(id);
    try { cart = await apiRequest(`/cart/items/${id}`, { method: "PUT", body: { quantity } }); render(); }
    catch (error) { message.textContent = error.message; }
};
window.removeItem = async id => {
    try { cart = await apiRequest(`/cart/items/${id}`, { method: "DELETE" }); render(); }
    catch (error) { message.textContent = error.message; }
};
window.clearBag = async () => {
    if (!cart.items.length || !confirm("Remove all items from your shopping bag?")) return;
    try {
        for (const item of [...cart.items]) await apiRequest(`/cart/items/${item.cartItemId}`, { method: "DELETE" });
        await loadCart();
    } catch (error) { message.textContent = error.message; }
};

onAuthStateChanged(auth, user => {
    if (user) loadCart();
    else { message.textContent = "Please log in to view your saved shopping bag."; requireLogin(); }
});
