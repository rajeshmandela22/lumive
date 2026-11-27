import { apiRequest, escapeHtml, money, requireLogin } from "../js/api.js";
import { auth } from "../register/js/firebase-config.js";
import { onAuthStateChanged, updatePassword, reauthenticateWithCredential, EmailAuthProvider, signOut } from "https://www.gstatic.com/firebasejs/13.3.0/firebase-auth.js";

const $ = id => document.getElementById(id);
let currentProfile = null;
let orders = [];

function toast(text, isError = false) {
    const node = $("profileToast");
    if (!node) { alert(text); return; }
    node.textContent = text;
    node.style.background = isError ? "#8b2d2d" : "#2f6848";
    node.classList.add("show");
    setTimeout(() => node.classList.remove("show"), 3000);
}

window.switchProfileTab = function(tabId, button) {
    document.querySelectorAll(".profile-tab-content").forEach(el => el.classList.remove("active"));
    document.querySelectorAll(".profile-nav-btn").forEach(el => el.classList.remove("active"));
    $(tabId)?.classList.add("active");
    button?.classList.add("active");
};

function fillProfile(profile) {
    currentProfile = profile || {};
    $("bannerUserName").textContent = profile.fullName || `${profile.firstName || ""} ${profile.lastName || ""}`.trim() || "Customer";
    $("bannerUserEmail").textContent = profile.email || auth.currentUser?.email || "";
    $("profileAvatar").textContent = (profile.fullName || "Customer").split(/\s+/).slice(0,2).map(s => s[0]).join("").toUpperCase();
    $("profFirstName").value = profile.firstName || "";
    $("profLastName").value = profile.lastName || "";
    $("profEmail").value = profile.email || auth.currentUser?.email || "";
    $("profPhone").value = profile.phone || "";
    $("profDob").value = profile.dob || "";
    $("profGender").value = profile.gender || "";
    $("addrShipping").value = profile.shippingAddress || "";
    $("addrCity").value = profile.city || "";
    $("addrState").value = profile.state || "";
    $("addrPostal").value = profile.postalCode || "";
    $("addrBilling").value = profile.billingAddress || "";
    $("addrBillingCity").value = profile.billingCity || "";
    $("addrBillingState").value = profile.billingState || "";
    $("addrBillingPostal").value = profile.billingPostalCode || "";
}

async function loadProfile() {
    const response = await apiRequest("/customers/me");
    fillProfile(response.profile || response.data?.profile || {});
}

function renderOrders() {
    $("statOrderCount").textContent = orders.length;
    const target = $("ordersContainer");
    if (!orders.length) { target.innerHTML = "<p>You have not placed any orders yet.</p><a class='dark-button' href='../products.html'>Explore collection</a>"; return; }
    target.innerHTML = orders.map(order => `<article class="profile-order-card" style="padding:18px;border:1px solid #ddd;margin:14px 0;"><div style="display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap;"><b>Order #${order.order_id}</b><span>${escapeHtml(order.order_status)}</span></div><p>${new Date(order.created_at).toLocaleDateString("en-IN")}</p><div>${(order.items || []).map(item => `<p>${escapeHtml(item.product_name)} × ${item.quantity} — ${money(item.line_total)}</p>`).join("")}</div><strong>Total: ${money(order.total_amount)}</strong></article>`).join("");
}

async function loadOrders() {
    const response = await apiRequest("/orders");
    orders = response.data || [];
    renderOrders();
}

window.handleSaveProfile = async function(event) {
    event.preventDefault();
    const payload = {
        firstName: $("profFirstName").value.trim(),
        lastName: $("profLastName").value.trim(),
        phone: $("profPhone").value.trim(),
        dob: $("profDob").value || null,
        gender: $("profGender").value || null
    };
    try { const response = await apiRequest("/customers/me", { method: "PUT", body: payload }); fillProfile(response.profile || {}); toast("Your profile has been updated."); }
    catch (error) { toast(error.message, true); }
};

window.handleSaveAddresses = async function(event) {
    event.preventDefault();
    const payload = {
        ...currentProfile,
        firstName: $("profFirstName").value.trim(),
        lastName: $("profLastName").value.trim(),
        phone: $("profPhone").value.trim(),
        shippingAddress: $("addrShipping").value.trim(),
        city: $("addrCity").value.trim(),
        state: $("addrState").value.trim(),
        postalCode: $("addrPostal").value.trim(),
        billingAddress: $("addrBilling").value.trim(),
        billingCity: $("addrBillingCity").value.trim(),
        billingState: $("addrBillingState").value.trim(),
        billingPostalCode: $("addrBillingPostal").value.trim()
    };
    try { const response = await apiRequest("/customers/me", { method: "PUT", body: payload }); fillProfile(response.profile || {}); toast("Your addresses have been updated."); }
    catch (error) { toast(error.message, true); }
};

window.handlePasswordUpdate = async function(event) {
    event.preventDefault();
    const oldPassword = $("currPassword").value;
    const newPassword = $("newPassword").value;
    const confirm = $("confirmPassword").value;
    if (newPassword.length < 6) return toast("New password must contain at least 6 characters.", true);
    if (newPassword !== confirm) return toast("New passwords do not match.", true);
    try {
        const user = auth.currentUser;
        const credential = EmailAuthProvider.credential(user.email, oldPassword);
        await reauthenticateWithCredential(user, credential);
        await updatePassword(user, newPassword);
        event.target.reset();
        toast("Password updated successfully.");
    } catch (error) { toast(error.message, true); }
};

window.handleResetDemoData = async function() {
    if (!confirm("Sign out of your account?")) return;
    await signOut(auth);
    window.location.href = "../register/login.html";
};
window.closeTrackingModal = () => $("trackingModal")?.classList.remove("active");
window.closeReceiptModal = () => $("receiptModal")?.classList.remove("active");

onAuthStateChanged(auth, async user => {
    if (!user) { requireLogin(); return; }
    try {
        await Promise.all([loadProfile(), loadOrders()]);
        const cart = await apiRequest("/cart");
        $("statBagCount").textContent = cart.itemCount || 0;
        const badge = $("cartCountBadge"); if (badge) badge.textContent = cart.itemCount || 0;
    } catch (error) { toast(error.message, true); }
});
