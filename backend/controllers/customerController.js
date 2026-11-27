
import { db } from "../config/database.js";

function toProfile(row) {
    if (!row) return null;

    const [firstName = "", ...rest] =
        (row.full_name || "").trim().split(/\s+/);

    return {
        userId: row.user_id,
        uid: row.firebase_uid,
        firstName,
        lastName: rest.join(" "),
        fullName: row.full_name || "",
        email: row.email || "",
        phone: row.phone || "",
        dob: row.date_of_birth
            ? new Date(row.date_of_birth).toISOString().slice(0, 10)
            : "",
        gender: row.gender || "",
        shippingAddress: row.shipping_address || "",
        city: row.city || "",
        state: row.state || "",
        postalCode: row.postal_code || "",
        billingAddress: row.billing_address || "",
        billingCity: row.billing_city || "",
        billingState: row.billing_state || "",
        billingPostalCode: row.billing_postal_code || "",
        createdAt: row.created_at,
        updatedAt: row.updated_at
    };
}

async function getProfileRow(userId) {
    const [rows] = await db.execute(
        `SELECT
            u.user_id,
            u.firebase_uid,
            u.full_name,
            u.email,
            u.phone,
            p.date_of_birth,
            p.gender,
            p.shipping_address,
            p.city,
            p.state,
            p.postal_code,
            p.billing_address,
            p.billing_city,
            p.billing_state,
            p.billing_postal_code,
            p.created_at,
            p.updated_at
         FROM users u
         LEFT JOIN customer_profiles p ON p.user_id = u.user_id
         WHERE u.user_id = ?
         LIMIT 1`,
        [userId]
    );

    return rows[0] || null;
}

export async function getMyProfile(req, res) {
    try {
        const userId = req.user.user_id;

        await db.execute(
            `INSERT IGNORE INTO customer_profiles (user_id)
             VALUES (?)`,
            [userId]
        );

        const row = await getProfileRow(userId);

        return res.json({
            success: true,
            profile: toProfile(row)
        });

    } catch (error) {
        console.error("Get customer profile error:", error);

        return res.status(500).json({
            success: false,
            error: "Unable to fetch customer profile."
        });
    }
}

export async function updateMyProfile(req, res) {
    try {
        const userId = req.user.user_id;
        const body = req.body || {};

        const firstName = String(body.firstName || "").trim();
        const lastName = String(body.lastName || "").trim();

        const fullName = String(
            body.fullName ||
            [firstName, lastName].filter(Boolean).join(" ")
        ).trim();

        if (!fullName || fullName.length > 150) {
            return res.status(400).json({
                success: false,
                error: "Name is required and must be at most 150 characters."
            });
        }

        const phone = body.phone == null
            ? null
            : String(body.phone).trim().slice(0, 30);

        const dob = body.dob
            ? String(body.dob).trim()
            : null;

        if (dob && !/^\d{4}-\d{2}-\d{2}$/.test(dob)) {
            return res.status(400).json({
                success: false,
                error: "Date of birth must use YYYY-MM-DD format."
            });
        }

        const fields = {
            gender: body.gender,
            shipping_address: body.shippingAddress,
            city: body.city,
            state: body.state,
            postal_code: body.postalCode,
            billing_address: body.billingAddress,
            billing_city: body.billingCity,
            billing_state: body.billingState,
            billing_postal_code: body.billingPostalCode
        };

        const clean = (value, max = 5000) => {
            if (value == null || value === "") return null;
            return String(value).trim().slice(0, max);
        };

        await db.execute(
            `UPDATE users
             SET full_name = ?, phone = ?
             WHERE user_id = ?`,
            [fullName, phone, userId]
        );

        await db.execute(
            `INSERT INTO customer_profiles (
                user_id,
                date_of_birth,
                gender,
                shipping_address,
                city,
                state,
                postal_code,
                billing_address,
                billing_city,
                billing_state,
                billing_postal_code
            )
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            ON DUPLICATE KEY UPDATE
                date_of_birth = VALUES(date_of_birth),
                gender = VALUES(gender),
                shipping_address = VALUES(shipping_address),
                city = VALUES(city),
                state = VALUES(state),
                postal_code = VALUES(postal_code),
                billing_address = VALUES(billing_address),
                billing_city = VALUES(billing_city),
                billing_state = VALUES(billing_state),
                billing_postal_code = VALUES(billing_postal_code)`,
            [
                userId,
                dob,
                clean(fields.gender, 30),
                clean(fields.shipping_address),
                clean(fields.city, 100),
                clean(fields.state, 100),
                clean(fields.postal_code, 20),
                clean(fields.billing_address),
                clean(fields.billing_city, 100),
                clean(fields.billing_state, 100),
                clean(fields.billing_postal_code, 20)
            ]
        );

        const row = await getProfileRow(userId);

        return res.json({
            success: true,
            message: "Customer profile updated successfully.",
            profile: toProfile(row)
        });

    } catch (error) {
        console.error("Update customer profile error:", error);

        return res.status(500).json({
            success: false,
            error: "Unable to update customer profile."
        });
    }
}
