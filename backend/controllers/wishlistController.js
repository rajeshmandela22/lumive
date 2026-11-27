// Person 5 – Wishlist endpoints
import { db } from "../config/database.js";
import { CartError, currentUserId, toPositiveInt, respondWithError } from "../services/cartService.js";

async function fetchWishlist(userId) {
    const [rows] = await db.execute(
        `SELECT w.product_id, w.created_at, p.product_name, p.price, p.old_price, p.image_url,
                p.stock_quantity, p.is_active, c.category_name
           FROM wishlists w
           JOIN products p   ON p.product_id = w.product_id
           JOIN categories c ON c.category_id = p.category_id
          WHERE w.user_id = ?
          ORDER BY w.created_at DESC, w.wishlist_id DESC`,
        [userId]
    );
    const items = rows.map((r) => ({
        id: r.product_id,
        name: r.product_name,
        category: r.category_name,
        price: Number(r.price),
        oldPrice: r.old_price === null ? null : Number(r.old_price),
        image: r.image_url,
        inStock: Boolean(r.is_active) && r.stock_quantity > 0,
        addedAt: r.created_at
    }));
    return { items, count: items.length };
}

// GET /api/wishlist
export const getWishlist = async (req, res) => {
    try {
        const data = await fetchWishlist(currentUserId(req));
        return res.status(200).json({ success: true, ...data });
    } catch (error) {
        return respondWithError(res, error, "Get Wishlist Error");
    }
};

// POST /api/wishlist/items   body: { product_id }
export const addToWishlist = async (req, res) => {
    try {
        const userId = currentUserId(req);
        const productId = toPositiveInt((req.body ?? {}).product_id, "product_id");

        const [products] = await db.execute(
            "SELECT product_id FROM products WHERE product_id = ? AND is_active = TRUE",
            [productId]
        );
        if (!products[0]) throw new CartError(404, "Product not found.");

        const [result] = await db.execute(
            "INSERT IGNORE INTO wishlists (user_id, product_id) VALUES (?, ?)",
            [userId, productId]
        );
        const data = await fetchWishlist(userId);
        return res.status(result.affectedRows ? 201 : 200).json({
            success: true,
            message: result.affectedRows ? "Added to wishlist." : "Already in your wishlist.",
            ...data
        });
    } catch (error) {
        return respondWithError(res, error, "Add To Wishlist Error");
    }
};

// DELETE /api/wishlist/items/:id   (id = PRODUCT id, so the heart icon can toggle without extra lookups)
export const removeFromWishlist = async (req, res) => {
    try {
        const userId = currentUserId(req);
        const productId = toPositiveInt(req.params.id, "product id");
        const [result] = await db.execute(
            "DELETE FROM wishlists WHERE user_id = ? AND product_id = ?",
            [userId, productId]
        );
        if (result.affectedRows === 0) throw new CartError(404, "Product is not in your wishlist.");
        const data = await fetchWishlist(userId);
        return res.status(200).json({ success: true, message: "Removed from wishlist.", ...data });
    } catch (error) {
        return respondWithError(res, error, "Remove From Wishlist Error");
    }
};
