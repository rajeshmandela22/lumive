import { apiRequest, money, escapeHtml } from "../js/api.js";
import { auth } from "../register/js/firebase-config.js";
import { onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/13.3.0/firebase-auth.js";

const $ = id => document.getElementById(id);
let products = [];
let orders = [];
const message = text => { $("adminMessage").textContent = text; };

function setSection(section, button) {
    document.querySelectorAll(".content-section").forEach(el => el.classList.remove("active"));
    document.querySelectorAll(".nav-link").forEach(el => el.classList.remove("active"));
    document.getElementById(section)?.classList.add("active");
    button?.classList.add("active");
    $("pageTitle").textContent = button?.textContent.trim() || "Dashboard";
}
document.querySelectorAll(".nav-link").forEach(button => button.addEventListener("click", () => setSection(button.dataset.section, button)));

async function loadDashboard() {
    const response = await apiRequest("/admin/stats");
    const stats = response.data || {};
    $("statProducts").textContent = stats.totalProducts ?? 0;
    $("statOrders").textContent = stats.totalOrders ?? 0;
    $("statCustomers").textContent = stats.totalUsers ?? 0;
    $("statLowStock").textContent = stats.lowStockProducts ?? 0;
}
async function loadProducts() {
    const response = await apiRequest("/admin/products");
    products = response.data || [];
    renderProducts();
}
function renderProducts() {
    const q = ($("productSearch").value || "").toLowerCase();
    const rows = products.filter(p => `${p.product_name} ${p.category_name || ""}`.toLowerCase().includes(q));
    $("productTable").innerHTML = rows.map(p => `<tr><td>${p.product_id}</td><td>${escapeHtml(p.product_name)}</td><td>${escapeHtml(p.category_name || p.category_id || "—")}</td><td>${money(p.price)}</td><td>${p.stock_quantity}</td><td><button type="button" data-edit="${p.product_id}">Edit</button> <button type="button" data-delete="${p.product_id}">Delete</button></td></tr>`).join("") || '<tr><td colspan="6">No products found.</td></tr>';
}
$("productSearch")?.addEventListener("input", renderProducts);
$("productTable")?.addEventListener("click", async event => {
    const del = event.target.closest("[data-delete]");
    const edit = event.target.closest("[data-edit]");
    if (del) {
        if (!confirm("Deactivate this product?")) return;
        try { await apiRequest(`/admin/products/${del.dataset.delete}`, { method: "DELETE" }); await loadProducts(); message("Product deactivated."); }
        catch (error) { message(error.message); }
    }
    if (edit) {
        const product = products.find(p => Number(p.product_id) === Number(edit.dataset.edit));
        if (!product) return;
        const price = prompt("Enter new price", product.price);
        if (price === null) return;
        const stock = prompt("Enter new stock quantity", product.stock_quantity);
        if (stock === null) return;
        try { await apiRequest(`/admin/products/${product.product_id}`, { method: "PUT", body: { price: Number(price), stock_quantity: Number(stock) } }); await loadProducts(); message("Product updated."); }
        catch (error) { message(error.message); }
    }
});

$("addProductForm")?.addEventListener("submit", async event => {
    event.preventDefault();
    const payload = { product_name: $("newProductName").value.trim(), category_id: Number($("newCategoryId").value), price: Number($("newProductPrice").value), stock_quantity: Number($("newProductStock").value), image_url: $("newProductImage").value.trim() || null };
    try { await apiRequest("/admin/products", { method: "POST", body: payload }); event.target.reset(); await loadProducts(); message("Product added successfully."); }
    catch (error) { message(error.message); }
});

async function loadCustomers() {
    const response = await apiRequest("/admin/customers");
    const customers = response.data || [];
    $("customersTable").innerHTML = customers.map(customer => `<tr><td>${customer.user_id}</td><td>${escapeHtml(customer.full_name)}</td><td>${escapeHtml(customer.email)}</td><td>${escapeHtml(customer.phone || "—")}</td><td>${customer.created_at ? new Date(customer.created_at).toLocaleDateString("en-IN") : "—"}</td></tr>`).join("") || '<tr><td colspan="5">No customers found.</td></tr>';
}

async function loadReviews() {
    const response = await apiRequest("/admin/feedback");
    const reviews = response.data || [];
    $("adminReviews").innerHTML = reviews.map(review => `<tr><td>${escapeHtml(review.name || "Customer")}</td><td>${Number(review.rating || 0)}/5</td><td>${escapeHtml(review.message || "")}</td><td>${review.created_at ? new Date(review.created_at).toLocaleDateString("en-IN") : "—"}</td></tr>`).join("") || '<tr><td colspan="4">No feedback found.</td></tr>';
}

async function loadOrders() {
    const response = await apiRequest("/admin/orders");
    orders = response.data || response.orders || [];
    const html = orders.map(order => `<tr><td>${order.order_id || order.id}</td><td>${escapeHtml(order.customer_name || order.name || "Customer")}</td><td>${money(order.total_amount || order.total || 0)}</td><td>${escapeHtml(order.order_status || order.status || "placed")}</td><td><select data-order-status="${order.order_id || order.id}"><option value="placed">Placed</option><option value="processing">Processing</option><option value="shipped">Shipped</option><option value="delivered">Delivered</option><option value="cancelled">Cancelled</option></select></td></tr>`).join("") || '<tr><td colspan="5">No orders found.</td></tr>';
    $("ordersTable").innerHTML = html;
    $("recentOrders").innerHTML = orders.slice(0,5).map(order => `<tr><td>#${order.order_id || order.id}</td><td>${escapeHtml(order.customer_name || order.name || "Customer")}</td><td>${money(order.total_amount || order.total || 0)}</td><td>${escapeHtml(order.order_status || order.status || "placed")}</td></tr>`).join("") || '<tr><td colspan="4">No orders yet.</td></tr>';
}
$("ordersTable")?.addEventListener("change", async event => {
    const select = event.target.closest("[data-order-status]"); if (!select) return;
    try { await apiRequest(`/admin/orders/${select.dataset.orderStatus}/status`, { method: "PATCH", body: { status: select.value } }); message("Order status updated."); }
    catch (error) { message(error.message); }
});

$("adminLogout")?.addEventListener("click", async () => { await signOut(auth); window.location.href = "../register/login.html"; });

onAuthStateChanged(auth, async user => {
    if (!user) { window.location.href = "../register/login.html"; return; }
    try { await apiRequest("/admin/stats"); await Promise.all([loadDashboard(), loadProducts(), loadOrders(), loadCustomers(), loadReviews()]); }
    catch (error) { message(error.message); if (error.status === 403 || error.status === 401) alert("This account does not have admin access. Please sign in with an admin account."); }
});
