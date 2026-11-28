import { apiRequest, escapeHtml, money, requireLogin } from "./js/api.js";
import { auth } from "./register/js/firebase-config.js";
import {
    onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/13.3.0/firebase-auth.js";

let products = [];
let selectedProduct = null;
let wishlistIds = new Set();
let productsLoaded = false;

const grid = document.getElementById("productGrid");
const featured = document.getElementById("featuredProducts");
const search = document.getElementById("productSearch");
const count = document.getElementById("productCount");
const noProducts = document.getElementById("noProducts");

function normaliseText(value) {
    return String(value ?? "").trim();
}

function normaliseProduct(row) {
    return {
        id: Number(row.product_id ?? row.id),
        name: normaliseText(row.product_name ?? row.name),
        category: normaliseText(row.category_name ?? row.category),
        price: Number(row.price ?? 0),
        oldPrice: row.old_price == null ? null : Number(row.old_price),
        image: normaliseText(row.image_url ?? row.image),
        description: normaliseText(row.description),
        stock: Number(row.stock_quantity ?? row.stock ?? 0),
        inStock: Number(row.stock_quantity ?? row.stock ?? 0) > 0
    };
}

function getSelectedCategory() {
    return normaliseText(
        document.querySelector('input[name="category"]:checked')?.value || "All"
    );
}

function productCard(product) {
    const image = product.image || "https://placehold.co/600x750?text=Product";
    return `
        <article class="product-card">
            <div class="product-image">
                <img src="${escapeHtml(image)}"
                     alt="${escapeHtml(product.name)}"
                     loading="lazy"
                     onclick="openProduct(${product.id})">
                <span class="product-tag">${escapeHtml(product.category)}</span>
                <button class="wishlist-btn ${wishlistIds.has(product.id) ? "liked" : ""}"
                        type="button"
                        aria-label="Toggle wishlist"
                        onclick="toggleWishlist(${product.id})">
                    ${wishlistIds.has(product.id) ? "♥" : "♡"}
                </button>
                <button class="quick-view" type="button" onclick="openProduct(${product.id})">
                    QUICK VIEW
                </button>
            </div>
            <div class="product-info">
                <span class="product-category">${escapeHtml(product.category)}</span>
                <h3>${escapeHtml(product.name)}</h3>
                <div class="product-price">
                    ${money(product.price)}
                    ${product.oldPrice ? `<span class="product-old-price">${money(product.oldPrice)}</span>` : ""}
                </div>
                <button type="button"
                        class="card-add-btn"
                        ${product.stock < 1 ? "disabled" : ""}
                        onclick="addToBag(${product.id})">
                    ${product.stock < 1 ? "OUT OF STOCK" : "ADD TO BAG"}
                </button>
            </div>
        </article>
    `;
}

function renderProducts() {
    if (!grid) return;

    const selectedCategory = getSelectedCategory();
    const selectedPrice = document.querySelector('input[name="price"]:checked')?.value || "all";
    const inStockOnly = document.getElementById("inStock")?.checked || false;
    const query = (search?.value || "").trim().toLowerCase();
    const sort = document.getElementById("sortProducts")?.value || "featured";

    let visible = products.filter(product => {
        const categoryOK =
            selectedCategory === "All" ||
            product.category.toLocaleLowerCase() === selectedCategory.toLocaleLowerCase();

        const searchOK =
            `${product.name} ${product.category} ${product.description}`.toLowerCase().includes(query);

        const stockOK = !inStockOnly || product.inStock;

        let priceOK = true;
        if (selectedPrice === "under2000") priceOK = product.price < 2000;
        if (selectedPrice === "2000to5000") priceOK = product.price >= 2000 && product.price <= 5000;
        if (selectedPrice === "5000to10000") priceOK = product.price > 5000 && product.price <= 10000;
        if (selectedPrice === "above10000") priceOK = product.price > 10000;

        return categoryOK && searchOK && stockOK && priceOK;
    });

    if (sort === "low") visible.sort((a, b) => a.price - b.price);
    if (sort === "high") visible.sort((a, b) => b.price - a.price);
    if (sort === "name") visible.sort((a, b) => a.name.localeCompare(b.name));

    grid.innerHTML = visible.map(productCard).join("");

    if (count) count.textContent = `${visible.length} products`;
    if (noProducts) {
        noProducts.hidden = visible.length > 0;
        noProducts.textContent = products.length === 0
            ? "Products could not be loaded. Check that the backend is running and the database contains active products."
            : "No products match these filters. Try another category or clear your filters.";
    }

    const activeFilter = document.getElementById("activeFilter");
    if (activeFilter) {
        activeFilter.textContent = selectedCategory === "All"
            ? "All categories"
            : `Category: ${selectedCategory}`;
    }
}

async function loadProducts() {
    if (grid) {
        grid.innerHTML = '<p class="no-products">Loading products...</p>';
    }

    try {
        const data = await apiRequest("/products");

        // The backend currently returns { success, count, products }.
        // These fallbacks also support a direct array response.
        const rows = Array.isArray(data)
            ? data
            : Array.isArray(data?.products)
                ? data.products
                : Array.isArray(data?.data?.products)
                    ? data.data.products
                    : [];

        products = rows.map(normaliseProduct).filter(product =>
            Number.isFinite(product.id) && product.id > 0 && product.name
        );

        productsLoaded = true;

        if (featured) {
            featured.innerHTML = products.slice(0, 4).map(productCard).join("");
        }

        renderProducts();

        if (products.length === 0 && grid) {
            grid.innerHTML = `
                <div class="no-products">
                    <h3>No active products were returned by the database.</h3>
                    <p>Check the products table and make sure the products have is_active = 1.</p>
                </div>`;
        }
    } catch (error) {
        console.error("Product loading error:", error);
        if (grid) {
            grid.innerHTML = `
                <div class="no-products">
                    <h3>Unable to load products</h3>
                    <p>${escapeHtml(error.message)}</p>
                    <button type="button" class="dark-button" onclick="reloadProducts()">TRY AGAIN</button>
                </div>`;
        }
        if (count) count.textContent = "Products unavailable";
        if (featured) featured.innerHTML = "<p>Products are temporarily unavailable.</p>";
    }
}

window.reloadProducts = loadProducts;

async function loadWishlist() {
    if (!auth.currentUser) {
        wishlistIds.clear();
        return;
    }

    try {
        const data = await apiRequest("/wishlist");
        wishlistIds = new Set(
            (data.items || []).map(item => Number(item.product_id ?? item.id))
        );
    } catch (error) {
        console.warn("Wishlist could not be loaded:", error.message);
    }
}

window.addToBag = async function(productId) {
    if (!requireLogin()) return;

    try {
        await apiRequest("/cart/items", {
            method: "POST",
            body: {
                product_id: Number(productId),
                quantity: 1,
                selected_size: "One Size"
            }
        });
        alert("Added to your shopping bag.");
        await updateCartBadge();
    } catch (error) {
        alert(error.message);
    }
};

window.toggleWishlist = async function(productId) {
    if (!requireLogin()) return;

    try {
        if (wishlistIds.has(Number(productId))) {
            await apiRequest(`/wishlist/items/${productId}`, { method: "DELETE" });
            wishlistIds.delete(Number(productId));
        } else {
            await apiRequest("/wishlist/items", {
                method: "POST",
                body: { product_id: Number(productId) }
            });
            wishlistIds.add(Number(productId));
        }

        renderProducts();
        if (featured) featured.innerHTML = products.slice(0, 4).map(productCard).join("");
    } catch (error) {
        alert(error.message);
    }
};

window.openProduct = function(productId) {
    selectedProduct = products.find(product => product.id === Number(productId));
    if (!selectedProduct) return;

    const modal = document.getElementById("productModal");
    if (!modal) return;

    const modalImage = document.getElementById("modalImage");
    if (modalImage) modalImage.src = selectedProduct.image;

    document.getElementById("modalName").textContent = selectedProduct.name;
    document.getElementById("modalCategory").textContent = selectedProduct.category;
    document.getElementById("modalPrice").textContent = money(selectedProduct.price);
    document.getElementById("modalDescription").textContent = selectedProduct.description;
    modal.classList.add("show");
};

window.closeProduct = () =>
    document.getElementById("productModal")?.classList.remove("show");

window.addSelectedProduct = () =>
    selectedProduct && window.addToBag(selectedProduct.id);

window.clearFilters = function() {
    document.querySelector('input[name="category"][value="All"]')?.click();
    document.querySelector('input[name="price"][value="all"]')?.click();

    const stock = document.getElementById("inStock");
    if (stock) stock.checked = false;

    if (search) search.value = "";

    const sort = document.getElementById("sortProducts");
    if (sort) sort.value = "featured";

    renderProducts();
};

window.updateCartBadge = async function() {
    const badge = document.getElementById("cartCountBadge");
    if (!badge) return;

    if (!auth.currentUser) {
        badge.textContent = "0";
        return;
    }

    try {
        const data = await apiRequest("/cart");
        badge.textContent = data.itemCount ?? data.items?.reduce((n, item) => n + Number(item.quantity || 0), 0) ?? 0;
    } catch {
        badge.textContent = "0";
    }
};

// Existing Products page search
search?.addEventListener("input", renderProducts);

// Homepage search icon: show the search field
const homeSearchToggle = document.getElementById("homeSearchToggle");
const homeSearchForm = document.getElementById("homeSearchForm");
const homeSearchInput = document.getElementById("homeSearchInput");

homeSearchToggle?.addEventListener("click", event => {
    event.preventDefault();

    if (homeSearchForm) {
        homeSearchForm.style.display = "flex";
        homeSearchInput?.focus();
    }
});

// Homepage search form: navigate to Products page with search term
homeSearchForm?.addEventListener("submit", event => {
    event.preventDefault();

    const query = homeSearchInput?.value.trim() || "";

    if (query) {
        window.location.href = `products.html?search=${encodeURIComponent(query)}`;
    } else {
        homeSearchInput?.focus();
    }
});

document.querySelectorAll(
    'input[name="category"], input[name="price"], #inStock, #sortProducts'
).forEach(element => element.addEventListener("change", renderProducts));

onAuthStateChanged(auth, async user => {
    if (user) {
        await loadWishlist();
        await updateCartBadge();
    } else {
        wishlistIds.clear();
        const badge = document.getElementById("cartCountBadge");
        if (badge) badge.textContent = "0";
    }

    if (productsLoaded) {
        renderProducts();
        if (featured) featured.innerHTML = products.slice(0, 4).map(productCard).join("");
    }
});

// Read category from URL
const urlCategory = new URLSearchParams(window.location.search).get("category");

if (urlCategory) {
    const categoryInput = [...document.querySelectorAll('input[name="category"]')]
        .find(input => input.value.toLowerCase() === urlCategory.toLowerCase());

    if (categoryInput) categoryInput.checked = true;
}

// Read search term from URL and put it in Products page search box
const urlSearch = new URLSearchParams(window.location.search).get("search");

if (search && urlSearch) {
    search.value = urlSearch;
}

loadProducts();

window.closeCart = function() {
    document.getElementById("cartPanel")?.classList.remove("show");
};

window.openCart = function() {
    document.getElementById("cartPanel")?.classList.add("show");
};