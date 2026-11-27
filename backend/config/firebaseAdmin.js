import { getApps, initializeApp, cert } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

let firebaseAuth = null;

export function getFirebaseAuth() {
    if (firebaseAuth) {
        return firebaseAuth;
    }

    let firebaseApp = getApps()[0];

    if (!firebaseApp) {
        const serviceAccountPath = fileURLToPath(
            new URL("./serviceAccountKey.json", import.meta.url)
        );

        const serviceAccount = JSON.parse(
            readFileSync(serviceAccountPath, "utf8")
        );

        firebaseApp = initializeApp({
            credential: cert(serviceAccount)
        });

        console.log("Firebase Admin initialized successfully.");
    }

    firebaseAuth = getAuth(firebaseApp);

    return firebaseAuth;
}