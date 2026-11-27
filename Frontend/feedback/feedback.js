import { apiRequest, escapeHtml } from "../js/api.js";
import { auth } from "../register/js/firebase-config.js";
import { onAuthStateChanged } from "https://www.gstatic.com/firebasejs/13.3.0/firebase-auth.js";

let selectedRating = 0;
const ratingInput = document.getElementById("rating");
const form = document.getElementById("feedbackForm");
const list = document.getElementById("reviewsList");
const productId = new URLSearchParams(location.search).get("product_id");
const productName = document.getElementById("productName");
if (productName) productName.textContent = new URLSearchParams(location.search).get("product") || "Your experience with LUMIVÉ";

document.querySelectorAll("#starRating button").forEach(button => button.addEventListener("click", () => {
    selectedRating = Number(button.dataset.value);
    ratingInput.value = selectedRating;
    document.querySelectorAll("#starRating button").forEach(star => star.classList.toggle("active", Number(star.dataset.value) <= selectedRating));
}));

async function loadReviews() {
    if (!list) return;
    try {
        const query = productId ? `?product_id=${encodeURIComponent(productId)}` : "";
        const response = await apiRequest(`/feedback${query}`);
        const reviews = response.data || response.feedback || [];
        list.innerHTML = reviews.length ? reviews.map(item => `<article class="review-card"><b>${escapeHtml(item.name || "Customer")}</b><p>${"★".repeat(Number(item.rating || 0))}${"☆".repeat(5-Number(item.rating || 0))}</p><p>${escapeHtml(item.message || "")}</p></article>`).join("") : "<p>No reviews yet. Be the first to share your experience.</p>";
    } catch (error) { list.innerHTML = `<p>${escapeHtml(error.message)}</p>`; }
}

form.addEventListener("submit", async event => {
    event.preventDefault();
    if (!auth.currentUser) { window.location.href = "../register/login.html"; return; }
    if (!selectedRating) { alert("Please select a star rating."); return; }
    const message = document.getElementById("review").value.trim();
    try {
        await apiRequest("/feedback", { method: "POST", body: { rating: selectedRating, message, product_id: productId ? Number(productId) : null } });
        form.reset(); selectedRating = 0; ratingInput.value = "";
        document.querySelectorAll("#starRating button").forEach(star => star.classList.remove("active"));
        alert("Thank you. Your feedback has been submitted.");
        await loadReviews();
    } catch (error) { alert(error.message); }
});

onAuthStateChanged(auth, () => loadReviews());
