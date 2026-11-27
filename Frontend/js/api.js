import { auth } from "../register/js/firebase-config.js";

// The Express backend serves the storefront on port 5000.
// Always send API requests to the backend, even if the frontend is opened
// from a different local development server.
export const API_BASE_URL = "http://localhost:5000/api";

export async function apiRequest(path, options = {}) {
    const cleanPath = path.startsWith("/") ? path : `/${path}`;
    const headers = new Headers(options.headers || {});
    const user = auth.currentUser;

    if (user) {
        const token = await user.getIdToken();
        headers.set("Authorization", `Bearer ${token}`);
    }

    let body = options.body;
    if (body !== undefined && !(body instanceof FormData) && typeof body !== "string") {
        headers.set("Content-Type", "application/json");
        body = JSON.stringify(body);
    }

    let response;
    try {
        response = await fetch(`${API_BASE_URL}${cleanPath}`, {
            ...options,
            headers,
            body
        });
    } catch (error) {
        throw new Error(
            "Cannot reach the ShopEase backend. Start the backend and open http://localhost:5000/products.html."
        );
    }

    const contentType = response.headers.get("content-type") || "";
    const data = contentType.includes("application/json") ? await response.json() : null;

    if (!response.ok || data?.success === false) {
        const error = new Error(
            data?.message || data?.error || `API request failed (${response.status}).`
        );
        error.status = response.status;
        error.data = data;
        throw error;
    }

    return data;
}

export function requireLogin(returnTo = window.location.href) {
    if (!auth.currentUser) {
        const url = new URL("register/login.html", "http://localhost:5000/");
        url.searchParams.set("return", returnTo);
        window.location.href = url.pathname + url.search;
        return false;
    }
    return true;
}

export function money(value) {
    return new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        maximumFractionDigits: 2
    }).format(Number(value || 0));
}

export function escapeHtml(value = "") {
    return String(value).replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[char]);
}
