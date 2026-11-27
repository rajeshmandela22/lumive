
import { getFirebaseAuth } from "../config/firebaseAdmin.js";
import { db } from "../config/database.js";

export async function requireAuth(req, res, next) {
    console.log("WISHLIST AUTH MIDDLEWARE REACHED:", req.method, req.originalUrl);

    // 1. Read Firebase ID token
    const header = req.headers.authorization || "";
    const match = header.match(/^Bearer\s+(.+)$/i);

    if (!match) {
        return res.status(401).json({
            success: false,
            message: "Authentication required. Please log in."
        });
    }

    try {

        // 2. Verify Firebase ID token
        const firebaseAuth = getFirebaseAuth();

        const decoded = await firebaseAuth.verifyIdToken(
            match[1],
            true
        );

        // 3. Validate Firebase identity
        if (
            !decoded ||
            typeof decoded.uid !== "string" ||
            !decoded.uid ||
            typeof decoded.email !== "string" ||
            !decoded.email.trim()
        ) {
            return res.status(401).json({
                success: false,
                message: "Your Firebase account must have a valid email."
            });
        }

        const firebaseUid = decoded.uid;
        const email = decoded.email.trim().toLowerCase();

        const fullName = (
            typeof decoded.name === "string" && decoded.name.trim()
                ? decoded.name.trim()
                : email.split("@")[0]
        );

        let mysqlUser;

        // 4. Find existing MySQL user using Firebase UID
        const [users] = await db.execute(
            `SELECT user_id, full_name, email, phone, role, firebase_uid
             FROM users
             WHERE firebase_uid = ?
             LIMIT 1`,
            [firebaseUid]
        );

        if (users.length > 0) {

            mysqlUser = users[0];

        } else {

            // 5. Check whether email already exists
            const [existingUsers] = await db.execute(
                `SELECT user_id, full_name, email, phone, role, firebase_uid
                 FROM users
                 WHERE email = ?
                 LIMIT 1`,
                [email]
            );

            if (existingUsers.length > 0) {

                const existingUser = existingUsers[0];

                // Existing accounts require verified email
                if (!decoded.email_verified) {
                    return res.status(403).json({
                        success: false,
                        message: "Please verify your email before linking your existing account."
                    });
                }

                // Prevent linking an account already connected elsewhere
                if (existingUser.firebase_uid) {
                    return res.status(409).json({
                        success: false,
                        message: "This email is already linked to another account."
                    });
                }

                // Link existing MySQL account
                const [updateResult] = await db.execute(
                    `UPDATE users
                     SET firebase_uid = ?
                     WHERE user_id = ?
                     AND firebase_uid IS NULL`,
                    [firebaseUid, existingUser.user_id]
                );

                if (updateResult.affectedRows !== 1) {
                    return res.status(409).json({
                        success: false,
                        message: "Unable to link your account. Please try again."
                    });
                }

                const [linkedUsers] = await db.execute(
                    `SELECT user_id, full_name, email, phone, role, firebase_uid
                     FROM users
                     WHERE firebase_uid = ?
                     LIMIT 1`,
                    [firebaseUid]
                );

                mysqlUser = linkedUsers[0];

            } else {

                // 6. Create new MySQL customer
                const [insertResult] = await db.execute(
                    `INSERT INTO users (
                        full_name,
                        email,
                        password_hash,
                        role,
                        firebase_uid
                    )
                    VALUES (?, ?, NULL, 'customer', ?)`,
                    [fullName, email, firebaseUid]
                );

                const [newUsers] = await db.execute(
                    `SELECT user_id, full_name, email, phone, role, firebase_uid
                     FROM users
                     WHERE user_id = ?
                     LIMIT 1`,
                    [insertResult.insertId]
                );

                mysqlUser = newUsers[0];

            }
        }

        // 7. Ensure MySQL user exists
        if (!mysqlUser) {
            return res.status(500).json({
                success: false,
                message: "Unable to retrieve your ShopEase account."
            });
        }

        // 8. Attach Firebase identity
        req.firebaseUser = {
            uid: firebaseUid,
            email,
            name: decoded.name || null,
            emailVerified: Boolean(decoded.email_verified)
        };

        // 9. Attach MySQL identity
        req.user = {
            user_id: mysqlUser.user_id,
            full_name: mysqlUser.full_name,
            email: mysqlUser.email,
            phone: mysqlUser.phone,
            role: mysqlUser.role
        };

        // 10. Continue to controller
        return next();

    } catch (error) {

        console.error(
            "Authentication middleware error:",
            error
        );

        // Invalid or expired Firebase tokens
        if (
            error.code === "auth/id-token-expired" ||
            error.code === "auth/id-token-revoked" ||
            error.code === "auth/invalid-id-token" ||
            error.code === "auth/user-disabled"
        ) {
            return res.status(401).json({
                success: false,
                message: "Your login session is invalid or expired. Please log in again."
            });
        }

        // Firebase credentials or configuration errors
        if (
            error.code === "app/invalid-credential" ||
            error.code === "auth/invalid-credential" ||
            error.message?.includes("default credentials")
        ) {
            return res.status(500).json({
                success: false,
                message: "Firebase Admin credentials are not configured correctly."
            });
        }

        // MySQL duplicate entry
        if (error.code === "ER_DUP_ENTRY") {
            return res.status(409).json({
                success: false,
                message: "An account with these details already exists."
            });
        }

        return res.status(500).json({
            success: false,
            message: "Authentication failed due to a server error."
        });
    }
}
