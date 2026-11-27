import { auth } from "./firebase-config.js";

import {
    createUserWithEmailAndPassword,
    signInWithEmailAndPassword,
    updateProfile,
    sendPasswordResetEmail
} from "https://www.gstatic.com/firebasejs/13.3.0/firebase-auth.js";


// Firebase error messages
const messageFor = (code) => ({
    "auth/email-already-in-use":
        "This email is already registered.",

    "auth/invalid-email":
        "Please enter a valid email address.",

    "auth/weak-password":
        "Password must contain at least 6 characters.",

    "auth/invalid-credential":
        "Incorrect email or password.",

    "auth/user-not-found":
        "No account found with this email.",

    "auth/wrong-password":
        "Incorrect password.",

    "auth/too-many-requests":
        "Too many attempts. Please try again later.",

    "auth/network-request-failed":
        "Network error. Check your internet connection.",

    "auth/operation-not-allowed":
        "Enable Email/Password sign-in in Firebase Authentication."

}[code] || "Something went wrong. Please try again.");


// Homepage redirect
function redirectToHomepage() {
    window.location.replace(
        new URL("../index.html", window.location.href).href
    );
}


// Login page redirect
function redirectToLogin() {
    window.location.replace(
        new URL("login.html", window.location.href).href
    );
}


// ======================================
// LOGIN
// ======================================

const loginForm = document.getElementById("loginForm");

if (loginForm) {

    loginForm.addEventListener("submit", async (event) => {

        event.preventDefault();

        const email = document
            .getElementById("loginEmail")
            .value.trim();

        const password = document
            .getElementById("loginPassword")
            .value;

        const message = document.getElementById("loginMessage");

        const button = loginForm.querySelector('[type="submit"]');

        message.textContent = "";

        button.disabled = true;
        button.textContent = "Signing in...";

        try {

            const credential = await signInWithEmailAndPassword(
                auth,
                email,
                password
            );

            console.log(
                "Login successful:",
                credential.user.email
            );

            message.textContent = "Login successful! Redirecting...";

            // Login success: redirect to homepage
            redirectToHomepage();

        } catch (error) {

            console.error("Login error:", error);

            message.textContent = messageFor(error.code);

            button.disabled = false;
            button.textContent = "Login";

        }

    });

}


// ======================================
// REGISTER
// ======================================

const registerForm = document.getElementById("registerForm");

if (registerForm) {

    registerForm.addEventListener("submit", async (event) => {

        event.preventDefault();

        const name = document
            .getElementById("registerName")
            .value.trim();

        const email = document
            .getElementById("registerEmail")
            .value.trim();

        const password = document
            .getElementById("registerPassword")
            .value;

        const confirm = document
            .getElementById("confirmPassword")
            .value;

        const message = document.getElementById("registerMessage");

        const button = registerForm.querySelector('[type="submit"]');

        message.textContent = "";

        if (password !== confirm) {

            message.textContent = "Passwords do not match.";
            return;

        }

        if (password.length < 6) {

            message.textContent =
                "Password must contain at least 6 characters.";

            return;

        }

        button.disabled = true;
        button.textContent = "Creating account...";

        try {

            // Create Firebase account
            const credential = await createUserWithEmailAndPassword(
                auth,
                email,
                password
            );

            // Save customer's name in Firebase profile
            await updateProfile(credential.user, {
                displayName: name
            });

            console.log(
                "Registration successful:",
                credential.user.email
            );

            message.textContent =
                "Account created successfully! Redirecting to login...";

            // Registration success: redirect to login page
            redirectToLogin();

        } catch (error) {

            console.error("Registration error:", error);

            message.textContent = messageFor(error.code);

            button.disabled = false;
            button.textContent = "Create Account";

        }

    });

}


// ======================================
// FORGOT PASSWORD
// ======================================

const forgot = document.getElementById("forgotPassword");

if (forgot) {

    forgot.addEventListener("click", async (event) => {

        event.preventDefault();

        const email = document
            .getElementById("loginEmail")
            .value.trim();

        const message = document.getElementById("loginMessage");

        if (!email) {

            message.textContent =
                "Enter your email address first.";

            return;

        }

        try {

            await sendPasswordResetEmail(auth, email);

            message.textContent =
                "Password reset email sent. Check your inbox.";

        } catch (error) {

            console.error("Password reset error:", error);

            message.textContent = messageFor(error.code);

        }

    });

}