// Person 5 – Cart & Wishlist: shared cart logic (also reusable by orderService)
import { db } from "../config/database.js";

export class CartError extends Error {
    constructor(status, message) {
        super(message);
        this.status = status;
    }
}

export const MAX_QTY_PER_ITEM = 10;
export const DEFAULT_SIZE = "One Size"; // never NULL: MySQL treats NULLs as distinct in the UNIQUE key

// ---------- validation helpers ----------
export function currentUserId(req) {
    const id = req.user?.user_id;
    if (!id) throw new CartError(401, "Please log in to continue.");
    return id;
}

export function toPositiveInt(value, field, max = 4294967295) {
    const n = Number(value);
    if (!Number.isInteger(n) || n < 1 || n > max) {
        throw new CartError(400, `${field} must be a whole number between 1 and ${max}.`);
    }
    return n;
}

export function cleanSize(size) {
    if (size === undefined || size === null || size === "") return DEFAULT_SIZE;
    if (typeof size !== "string" || size.trim().length > 30) {
        throw new CartError(400, "selected_size must be text of up to 30 characters.");
    }
    return size.trim();
}

export function respondWithError(res, error, label) {
    if (error instanceof CartError) {
        return res.status(error.status).json({ success: false, message: error.message });
    }
    console.error(`${label}:`, error);
    return res.status(500).json({ success: false, message: "Something went wrong. Please try again." });
}

// ---------- money (integer paise, so totals never drift) ----------
const toPaise = (value) => Math.round(Number(value) * 100);

export function calculateSubtotal(items) {
    return items.reduce((sum, i) => sum + toPaise(i.price) * i.quantity, 0) / 100;
}

// Shape matches what the existing frontend already uses (id, name, price, oldPrice, image, size, quantity)
function formatItem(r) {
    return {
        cartItemId: r.cart_item_id,
        id: r.product_id,
        name: r.product_name,
        category: r.category_name,
        price: Number(r.price),
        oldPrice: r.old_price === null ? null : Number(r.old_price),
        image: r.image_url,
        size: r.selected_size,
        quantity: r.quantity,
        stock: r.stock_quantity,
        available: Boolean(r.is_active) && r.stock_quantity >= r.quantity,
        lineTotal: (toPaise(r.price) * r.quantity) / 100
    };
}

// ---------- cart ----------
async function getCartId(userId, conn = db) {
    await conn.execute("INSERT IGNORE INTO carts (user_id) VALUES (?)", [userId]);
    const [rows] = await conn.execute("SELECT cart_id FROM carts WHERE user_id = ?", [userId]);
    return rows[0].cart_id;
}

export async function getCart(userId, conn = db) {
    const [rows] = await conn.execute(
        `SELECT ci.cart_item_id, ci.product_id, ci.quantity, ci.selected_size,
                p.product_name, p.price, p.old_price, p.image_url, p.stock_quantity, p.is_active,
                c.category_name
           FROM carts ct
           JOIN cart_items ci ON ci.cart_id = ct.cart_id
           JOIN products p    ON p.product_id = ci.product_id
           JOIN categories c  ON c.category_id = p.category_id
          WHERE ct.user_id = ?
          ORDER BY ci.added_at DESC, ci.cart_item_id DESC`,
        [userId]
    );
    const items = rows.map(formatItem);
    return {
        items,
        itemCount: items.reduce((n, i) => n + i.quantity, 0),
        subtotal: calculateSubtotal(items),
        hasUnavailableItems: items.some((i) => !i.available)
    };
}

async function getSellableProduct(productId) {
    const [rows] = await db.execute(
        "SELECT product_id, stock_quantity, is_active FROM products WHERE product_id = ?",
        [productId]
    );
    const product = rows[0];
    if (!product || !product.is_active) throw new CartError(404, "Product not found.");
    return product;
}

function assertWithinLimit(quantity, stock) {
    if (quantity > stock) {
        throw new CartError(409, stock < 1 ? "This product is out of stock." : `Only ${stock} left in stock.`);
    }
    if (quantity > MAX_QTY_PER_ITEM) {
        throw new CartError(409, `You can buy at most ${MAX_QTY_PER_ITEM} of one item.`);
    }
}

export async function addItem(userId, { productId, quantity, size }) {
    const product = await getSellableProduct(productId);
    const cartId = await getCartId(userId);

    const [rows] = await db.execute(
        "SELECT quantity FROM cart_items WHERE cart_id = ? AND product_id = ? AND selected_size = ?",
        [cartId, productId, size]
    );
    const newQuantity = (rows[0]?.quantity ?? 0) + quantity;
    assertWithinLimit(newQuantity, product.stock_quantity);

    await db.execute(
        `INSERT INTO cart_items (cart_id, product_id, quantity, selected_size)
         VALUES (?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE quantity = ?`,
        [cartId, productId, newQuantity, size, newQuantity]
    );
}

export async function updateItem(userId, cartItemId, quantity) {
    const [rows] = await db.execute(
        `SELECT p.stock_quantity, p.is_active
           FROM cart_items ci
           JOIN carts ct ON ct.cart_id = ci.cart_id
           JOIN products p ON p.product_id = ci.product_id
          WHERE ci.cart_item_id = ? AND ct.user_id = ?`,
        [cartItemId, userId]
    );
    if (!rows[0]) throw new CartError(404, "Cart item not found.");
    if (!rows[0].is_active) throw new CartError(409, "This product is no longer available.");
    assertWithinLimit(quantity, rows[0].stock_quantity);

    await db.execute("UPDATE cart_items SET quantity = ? WHERE cart_item_id = ?", [quantity, cartItemId]);
}

export async function removeItem(userId, cartItemId) {
    const [result] = await db.execute(
        `DELETE ci FROM cart_items ci
           JOIN carts ct ON ct.cart_id = ci.cart_id
          WHERE ci.cart_item_id = ? AND ct.user_id = ?`,
        [cartItemId, userId]
    );
    if (result.affectedRows === 0) throw new CartError(404, "Cart item not found.");
}

// For Person 6: call inside the order transaction, passing the transaction connection
export async function clearCart(userId, conn = db) {
    await conn.execute(
        "DELETE ci FROM cart_items ci JOIN carts ct ON ct.cart_id = ci.cart_id WHERE ct.user_id = ?",
        [userId]
    );
}
