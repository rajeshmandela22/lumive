
import { db } from "../config/database.js";
import { requireAuth } from "./authMiddleware.js";

async function requireAdmin(req, res, next) {
    try {
        // First verify the user's identity.
        // requireAuth must set req.user.user_id.
        if (!req.user?.user_id) {
            return res.status(401).json({
                success: false,
                message: "Authentication required."
            });
        }

        // Verify admin role from the database, not from a client-supplied value.
        const [rows] = await db.execute(
            "SELECT user_id, role FROM users WHERE user_id = ? LIMIT 1",
            [req.user.user_id]
        );

        if (!rows.length) {
            return res.status(401).json({
                success: false,
                message: "User account not found."
            });
        }

        if (String(rows[0].role).toLowerCase() !== "admin") {
            return res.status(403).json({
                success: false,
                message: "Access denied. Admin privileges required."
            });
        }

        req.user.role = rows[0].role;
        next();
    } catch (error) {
        console.error("Admin authentication error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to verify admin access."
        });
    }
}

// Authentication runs before the admin-role check.
export default [requireAuth, requireAdmin];
