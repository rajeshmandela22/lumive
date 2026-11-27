
import { auth } from "./firebase-config.js";

import {
    signOut,
    onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/13.3.0/firebase-auth.js";

// Add logout button to homepage
function setupLogoutButton() {
    const headerIcons = document.querySelector(".header-icons");

    if (!headerIcons) return;

    // Avoid creating duplicate buttons
    if (document.getElementById("logoutBtn")) return;

    const logoutBtn = document.createElement("button");

    logoutBtn.id = "logoutBtn";
    logoutBtn.type = "button";
    logoutBtn.textContent = "Logout";

    logoutBtn.style.cssText = `
        padding: 9px 17px;
        margin-left: 12px;
        background: #222;
        color: white;
        border: 1px solid #222;
        border-radius: 3px;
        cursor: pointer;
        font-family: 'DM Sans', sans-serif;
        font-size: 13px;
        letter-spacing: 1px;
        display: none;
    `;

    headerIcons.appendChild(logoutBtn);

    // Logout action
    logoutBtn.addEventListener("click", async () => {

        const confirmLogout = confirm(
            "Are you sure you want to logout?"
        );

        if (!confirmLogout) return;

        logoutBtn.disabled = true;
        logoutBtn.textContent = "Logging out...";

        try {
            await signOut(auth);

            alert("You have successfully logged out.");

            window.location.replace("register/login.html");

        } catch (error) {
            console.error("Logout error:", error);

            alert("Logout failed. Please try again.");

            logoutBtn.disabled = false;
            logoutBtn.textContent = "Logout";
        }
    });

    // Show or hide button according to login status
    onAuthStateChanged(auth, (user) => {

        logoutBtn.style.display = user
            ? "inline-block"
            : "none";

    });
}

// Initialize
setupLogoutButton();
