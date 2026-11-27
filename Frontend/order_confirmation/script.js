import { apiRequest, money, escapeHtml } from "../js/api.js";
import { auth } from "../register/js/firebase-config.js";
import { onAuthStateChanged } from "https://www.gstatic.com/firebasejs/13.3.0/firebase-auth.js";

const orderId = new URLSearchParams(location.search).get("order");
const $ = id => document.getElementById(id);
$("printOrder")?.addEventListener("click", event => { event.preventDefault(); window.print(); });

async function loadOrder() {
    if (!orderId) { $("confirmationMessage").textContent = "No order number was provided."; return; }
    try {
        const response = await apiRequest(`/orders/${encodeURIComponent(orderId)}`);
        const order = response.data;
        $("orderNumber").textContent = `#${order.order_id}`;
        $("confirmationMessage").textContent = "Your order has been successfully saved to your account.";
        $("deliveryAddress").textContent = [order.customer_name, order.shipping_address, order.city, order.state, order.postal_code].filter(Boolean).join(", ");
        $("paymentMethod").textContent = order.payment_method;
        $("orderStatus").textContent = order.order_status;
        $("confirmationItems").innerHTML = (order.items || []).map(item => `<div class="product" style="display:flex;align-items:center;gap:15px;padding:14px 0;border-bottom:1px solid #ddd;"><img src="${escapeHtml(item.product_image || "")}" alt="" style="width:75px;height:85px;object-fit:cover;"><div class="product-info"><h3>${escapeHtml(item.product_name)}</h3><p>Qty: ${item.quantity} · ${escapeHtml(item.selected_size || "One Size")}</p></div><div class="price">${money(item.line_total)}</div></div>`).join("");
        $("subtotal").textContent = money(order.subtotal);
        $("shipping").textContent = Number(order.shipping_fee) ? money(order.shipping_fee) : "FREE";
        $("grandTotal").textContent = money(order.total_amount);
    } catch (error) { $("confirmationMessage").textContent = error.message; }
}

onAuthStateChanged(auth, user => { if (user) loadOrder(); else window.location.href = "../register/login.html"; });
