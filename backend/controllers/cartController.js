// Person 5 – Cart endpoints
import {
    getCart, addItem, updateItem, removeItem,
    currentUserId, toPositiveInt, cleanSize, respondWithError, MAX_QTY_PER_ITEM
} from "../services/cartService.js";

// GET /api/cart
export const getMyCart = async (req, res) => {
    try {
        const cart = await getCart(currentUserId(req));
        return res.status(200).json({ success: true, ...cart });
    } catch (error) {
        return respondWithError(res, error, "Get Cart Error");
    }
};

// POST /api/cart/items   body: { product_id, quantity?, selected_size? }
export const addToCart = async (req, res) => {
    try {
        const userId = currentUserId(req);
        const body = req.body ?? {};
        await addItem(userId, {
            productId: toPositiveInt(body.product_id, "product_id"),
            quantity: toPositiveInt(body.quantity ?? 1, "quantity", MAX_QTY_PER_ITEM),
            size: cleanSize(body.selected_size)
        });
        const cart = await getCart(userId);
        return res.status(201).json({ success: true, message: "Added to cart.", ...cart });
    } catch (error) {
        return respondWithError(res, error, "Add To Cart Error");
    }
};

// PUT /api/cart/items/:id   (id = cart_item_id)   body: { quantity }
export const updateCartItem = async (req, res) => {
    try {
        const userId = currentUserId(req);
        await updateItem(
            userId,
            toPositiveInt(req.params.id, "cart item id"),
            toPositiveInt((req.body ?? {}).quantity, "quantity", MAX_QTY_PER_ITEM)
        );
        const cart = await getCart(userId);
        return res.status(200).json({ success: true, message: "Cart updated.", ...cart });
    } catch (error) {
        return respondWithError(res, error, "Update Cart Error");
    }
};

// DELETE /api/cart/items/:id   (id = cart_item_id)
export const removeCartItem = async (req, res) => {
    try {
        const userId = currentUserId(req);
        await removeItem(userId, toPositiveInt(req.params.id, "cart item id"));
        const cart = await getCart(userId);
        return res.status(200).json({ success: true, message: "Item removed.", ...cart });
    } catch (error) {
        return respondWithError(res, error, "Remove Cart Item Error");
    }
};
