import { apiRequest, money, escapeHtml, requireLogin } from "./js/api.js";
import { auth } from "./register/js/firebase-config.js";
import { onAuthStateChanged } from "https://www.gstatic.com/firebasejs/13.3.0/firebase-auth.js";

const form = document.getElementById("paymentForm");
const message = document.getElementById("checkoutMessage");
let quote = null;

async function loadQuote() {
    if (!requireLogin()) return;
    try {
        const response = await apiRequest("/orders/quote");
        quote = response.data;
        document.getElementById("checkoutItems").innerHTML = (quote.items || []).map(item => `<div class="checkout-item" style="display:flex;gap:12px;margin:12px 0;"><img src="${escapeHtml(item.product_image || "")}" alt="" style="width:65px;height:75px;object-fit:cover;"><div><b>${escapeHtml(item.product_name)}</b><p>Qty ${item.quantity}</p><strong>${money(item.line_total)}</strong></div></div>`).join("");
        document.getElementById("subtotal").textContent = money(quote.subtotal);
        document.getElementById("shipping").textContent = Number(quote.shipping_fee) ? money(quote.shipping_fee) : "Free";
        document.getElementById("grandTotal").textContent = money(quote.total_amount);
    } catch (error) {
        message.textContent = error.message;
        document.getElementById("placeOrderButton").disabled = true;
    }
}

form.addEventListener("submit", async event => {
    event.preventDefault();
    if (!quote || !requireLogin()) return;
    const button = document.getElementById("placeOrderButton");
    const paymentMethod = form.querySelector('input[name="paymentMethod"]:checked')?.value;
    if (paymentMethod !== "Cash on Delivery") {
        message.textContent = "Online payment gateway is not connected yet. Please select Cash on Delivery.";
        return;
    }
    button.disabled = true;
    button.textContent = "PLACING ORDER...";
    message.textContent = "";
    try {
        const result = await apiRequest("/orders", {
            method: "POST",
            body: {
                payment_method: paymentMethod,
                shipping: {
                    full_name: document.getElementById("fullName").value.trim(),
                    phone: document.getElementById("phone").value.trim(),
                    address_line: document.getElementById("addressLine").value.trim(),
                    city: document.getElementById("city").value.trim(),
                    state: document.getElementById("state").value.trim(),
                    postal_code: document.getElementById("postalCode").value.trim(),
                    country: document.getElementById("country").value.trim()
                }
            }
        });
        window.location.href = `order_confirmation/ordercnf.html?order=${encodeURIComponent(result.data.order_id)}`;
    } catch (error) {
        message.textContent = error.message;
        button.disabled = false;
        button.textContent = "PLACE ORDER →";
    }
});

onAuthStateChanged(auth, user => {
    if (user) loadQuote();
    else requireLogin();
});
