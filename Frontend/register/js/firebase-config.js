// Replace these placeholder values with your Firebase Web App configuration.
// Firebase Console -> Project settings -> General -> Your apps -> Web app.
import { initializeApp, getApps } from "https://www.gstatic.com/firebasejs/13.3.0/firebase-app.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/13.3.0/firebase-auth.js";

// For Firebase JS SDK v7.20.0 and later, measurementId is optional
const firebaseConfig = {
  apiKey: "AIzaSyDvF9D-hN01a7RX7cD4r2d8xe1DEJKWzqw",
  authDomain: "shopease-5d873.firebaseapp.com",
  projectId: "shopease-5d873",
  storageBucket: "shopease-5d873.firebasestorage.app",
  messagingSenderId: "321710806898",
  appId: "1:321710806898:web:3a9dde445c4b6d9006efeb",
  measurementId: "G-1YYTKKD00X"
};

const missingConfig = Object.values(firebaseConfig).some(value =>
    !value || value.startsWith("PASTE_") || value.startsWith("YOUR_")
);

if (missingConfig) {
    console.warn("Firebase is not configured yet. Update Frontend/register/js/firebase-config.js with your Firebase Web App values.");
}

const app = getApps().length ? getApps()[0] : initializeApp(firebaseConfig);
const auth = getAuth(app);

export { app, auth, firebaseConfig, missingConfig };



