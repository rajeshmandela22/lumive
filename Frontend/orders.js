import { apiRequest, money, escapeHtml, requireLogin } from "./js/api.js";
import { auth } from "./register/js/firebase-config.js";
import { onAuthStateChanged } from "https://www.gstatic.com/firebasejs/13.3.0/firebase-auth.js";

const list = document.getElementById("ordersList");
const notice = document.getElementById("orderNotice");
const count = document.getElementById("orderCount");

function render(orders) {
    if (count) count.textContent = `${orders.length} ${orders.length === 1 ? "order" : "orders"}`;
    if (!orders.length) {
        list.innerHTML = `<div class="empty-orders"><div class="empty-orders-icon">♡</div><span class="eyebrow">NOTHING HERE JUST YET</span><h2>Your story starts with a first order.</h2><p>Your placed orders will appear here.</p><a class="dark-button" href="products.html">EXPLORE COLLECTION →</a></div>`;
        return;
    }
    const placed = new URLSearchParams(location.search).get("placed");
    if (notice && placed) notice.hidden = false;
    list.innerHTML = orders.map(order => {
        const items = (order.items || []).map(item => `<div class="order-product" style="display:flex;gap:14px;padding:12px 0;"><img src="${escapeHtml(item.product_image || "")}" alt="" style="width:70px;height:80px;object-fit:cover;"><div><b>${escapeHtml(item.product_name)}</b><small style="display:block">Qty ${item.quantity} · ${escapeHtml(item.selected_size || "One Size")}</small><strong>${money(item.line_total)}</strong></div></div>`).join("");
        return `<article class="order-card" style="padding:22px;margin:20px 0;border:1px solid #ddd;"><div style="display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap;"><div><span class="order-label">ORDER #</span><b>${order.order_id}</b></div><div><span class="order-label">PLACED</span><b>${new Date(order.created_at).toLocaleDateString("en-IN")}</b></div><div><span class="order-label">STATUS</span><b>${escapeHtml(order.order_status)}</b></div></div><div>${items}</div><div style="display:flex;justify-content:space-between;border-top:1px solid #ddd;padding-top:15px;"><span>${escapeHtml(order.payment_method)} · ${escapeHtml(order.payment_status)}</span><strong>Total: ${money(order.total_amount)}</strong></div></article>`;
    }).join("");
}

async function loadOrders() {
    try { const response = await apiRequest("/orders"); render(response.data || []); }
    catch (error) { list.innerHTML = `<p>${escapeHtml(error.message)}</p>`; }
}

onAuthStateChanged(auth, user => {
    if (user) loadOrders();
    else { if (list) list.innerHTML = "<p>Please log in to view your orders.</p>"; requireLogin(); }
});
