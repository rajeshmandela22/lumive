
import {
    OrderError,
    getCheckoutQuote,
    createOrder,
    getMyOrders,
    getOrderById
} from "../services/orderService.js";

function handleError(res, error) {
    console.error("Order API error:", error);

    if (error instanceof OrderError) {
        return res.status(error.status).json({
            success: false,
            message: error.message
        });
    }

    return res.status(500).json({
        success: false,
        message: "Something went wrong while processing your order."
    });
}

// GET /api/orders/quote
export async function checkoutQuote(req, res) {
    try {
        const result = await getCheckoutQuote(req.user.user_id);

        return res.status(200).json({
            success: true,
            message: "Checkout summary retrieved successfully.",
            data: result
        });
    } catch (error) {
        return handleError(res, error);
    }
}

// POST /api/orders
export async function placeOrder(req, res) {
    try {
        const result = await createOrder(
            req.user.user_id,
            req.body
        );

        return res.status(201).json({
            success: true,
            message: "Order placed successfully.",
            data: result
        });
    } catch (error) {
        return handleError(res, error);
    }
}

// GET /api/orders
export async function orderHistory(req, res) {
    try {
        const result = await getMyOrders(req.user.user_id);

        return res.status(200).json({
            success: true,
            message: "Order history retrieved successfully.",
            data: result
        });
    } catch (error) {
        return handleError(res, error);
    }
}

// GET /api/orders/:id
export async function orderDetails(req, res) {
    try {
        const result = await getOrderById(
            req.user.user_id,
            req.params.id
        );

        return res.status(200).json({
            success: true,
            message: "Order details retrieved successfully.",
            data: result
        });
    } catch (error) {
        return handleError(res, error);
    }
}
