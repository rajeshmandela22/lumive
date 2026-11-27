
import { db } from "../config/database.js";

const FREE_SHIPPING_LIMIT = 2999;
const SHIPPING_FEE = 99;

export class OrderError extends Error {
    constructor(message, status = 400) {
        super(message);
        this.status = status;
    }
}

function getUserId(userId) {
    const id = Number(userId);

    if (!Number.isInteger(id) || id <= 0) {
        throw new OrderError("Please login to continue.", 401);
    }

    return id;
}

function calculateTotals(items) {
    const subtotal = items.reduce(
        (sum, item) => sum + Number(item.unit_price) * Number(item.quantity),
        0
    );

    const shippingFee =
        subtotal >= FREE_SHIPPING_LIMIT ? 0 : SHIPPING_FEE;

    return {
        subtotal: Number(subtotal.toFixed(2)),
        shipping_fee: shippingFee,
        total_amount: Number((subtotal + shippingFee).toFixed(2))
    };
}

// Load the logged-in user's cart and current product information.
async function loadCart(conn, userId, lock = false) {
    const lockClause = lock ? "FOR UPDATE" : "";

    const [cartItems] = await conn.execute(
        `SELECT
            ci.cart_item_id,
            ci.product_id,
            ci.quantity,
            ci.selected_size
         FROM carts c
         INNER JOIN cart_items ci ON ci.cart_id = c.cart_id
         WHERE c.user_id = ?
         ORDER BY ci.cart_item_id
         ${lockClause}`,
        [userId]
    );

    if (cartItems.length === 0) {
        throw new OrderError("Your cart is empty.", 400);
    }

    const productIds = [...new Set(
        cartItems.map(item => Number(item.product_id))
    )];

    const placeholders = productIds.map(() => "?").join(",");

    const [products] = await conn.execute(
        `SELECT
            product_id,
            product_name,
            price,
            image_url,
            stock_quantity,
            is_active
         FROM products
         WHERE product_id IN (${placeholders})
         ${lockClause}`,
        productIds
    );

    const productMap = new Map(
        products.map(product => [
            Number(product.product_id),
            product
        ])
    );

    const items = cartItems.map(cartItem => {
        const product = productMap.get(Number(cartItem.product_id));

        if (!product || !product.is_active) {
            throw new OrderError(
                `Product ${cartItem.product_id} is no longer available.`,
                409
            );
        }

        if (Number(product.stock_quantity) < Number(cartItem.quantity)) {
            throw new OrderError(
                `Insufficient stock for ${product.product_name}.`,
                409
            );
        }

        return {
            product_id: Number(product.product_id),
            product_name: product.product_name,
            product_image: product.image_url,
            unit_price: Number(product.price),
            quantity: Number(cartItem.quantity),
            selected_size: cartItem.selected_size || null,
            line_total: Number(
                (Number(product.price) * Number(cartItem.quantity)).toFixed(2)
            )
        };
    });

    return items;
}

// Get checkout summary.
export async function getCheckoutQuote(userId) {
    const id = getUserId(userId);

    const items = await loadCart(db, id);
    const totals = calculateTotals(items);

    return {
        items,
        ...totals
    };
}

// Create a new order.
export async function createOrder(userId, orderData) {
    const id = getUserId(userId);

    const {
        address_id,
        shipping,
        payment_method
    } = orderData || {};

    const allowedPaymentMethods = [
        "UPI",
        "Credit / Debit Card",
        "Cash on Delivery"
    ];

    if (!allowedPaymentMethods.includes(payment_method)) {
        throw new OrderError("Please select a valid payment method.");
    }

    const conn = await db.getConnection();

    try {
        await conn.beginTransaction();

        // Lock cart and product records to prevent overselling.
        const items = await loadCart(conn, id, true);
        const totals = calculateTotals(items);

        const [users] = await conn.execute(
            `SELECT user_id, full_name, email, phone
             FROM users
             WHERE user_id = ?
             LIMIT 1`,
            [id]
        );

        if (users.length === 0) {
            throw new OrderError("Customer account not found.", 404);
        }

        const user = users[0];

        let address;

        // Use a previously saved address if address_id is provided.
        if (address_id !== undefined && address_id !== null) {
            const [addresses] = await conn.execute(
                `SELECT
                    address_id,
                    full_name,
                    phone,
                    address_line,
                    city,
                    state,
                    postal_code,
                    country
                 FROM user_addresses
                 WHERE address_id = ? AND user_id = ?
                 LIMIT 1`,
                [address_id, id]
            );

            if (addresses.length === 0) {
                throw new OrderError(
                    "Selected shipping address was not found.",
                    404
                );
            }

            address = addresses[0];
        } else {
            // Or accept a new address from checkout.
            if (!shipping || typeof shipping !== "object") {
                throw new OrderError("Shipping address is required.");
            }

            const requiredFields = [
                "address_line",
                "city",
                "state",
                "postal_code",
                "phone"
            ];

            for (const field of requiredFields) {
                if (!String(shipping[field] || "").trim()) {
                    throw new OrderError(
                        `Please provide ${field.replace("_", " ")}.`
                    );
                }
            }

            address = {
                address_id: null,
                full_name: String(
                    shipping.full_name || user.full_name
                ).trim(),
                phone: String(shipping.phone).trim(),
                address_line: String(shipping.address_line).trim(),
                city: String(shipping.city).trim(),
                state: String(shipping.state).trim(),
                postal_code: String(shipping.postal_code).trim(),
                country: String(shipping.country || "India").trim()
            };
        }

        const customerName = address.full_name || user.full_name;
        const customerPhone = address.phone || user.phone;

        if (!customerPhone) {
            throw new OrderError("Customer phone number is required.");
        }

        const shippingAddress = [
            address.address_line,
            address.country
        ].filter(Boolean).join(", ");

        // Create order. Online payment is pending until gateway verification.
        const [orderResult] = await conn.execute(
            `INSERT INTO orders (
                user_id,
                address_id,
                customer_name,
                customer_email,
                customer_phone,
                shipping_address,
                city,
                state,
                postal_code,
                subtotal,
                shipping_fee,
                total_amount,
                payment_method,
                payment_status,
                order_status
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', 'placed')`,
            [
                id,
                address.address_id,
                customerName,
                user.email,
                customerPhone,
                shippingAddress,
                address.city,
                address.state,
                address.postal_code,
                totals.subtotal,
                totals.shipping_fee,
                totals.total_amount,
                payment_method
            ]
        );

        const orderId = orderResult.insertId;

        // Save each product in order_items.
        for (const item of items) {
            const [stockResult] = await conn.execute(
                `UPDATE products
                 SET stock_quantity = stock_quantity - ?
                 WHERE product_id = ?
                   AND stock_quantity >= ?
                   AND is_active = TRUE`,
                [
                    item.quantity,
                    item.product_id,
                    item.quantity
                ]
            );

            if (stockResult.affectedRows !== 1) {
                throw new OrderError(
                    `Stock changed for ${item.product_name}. Please try again.`,
                    409
                );
            }

            await conn.execute(
                `INSERT INTO order_items (
                    order_id,
                    product_id,
                    product_name,
                    product_image,
                    unit_price,
                    quantity,
                    selected_size,
                    line_total
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
                [
                    orderId,
                    item.product_id,
                    item.product_name,
                    item.product_image,
                    item.unit_price,
                    item.quantity,
                    item.selected_size,
                    item.line_total
                ]
            );
        }

        // Clear the cart only after the order and its items are saved.
        await conn.execute(
            `DELETE ci
             FROM cart_items ci
             INNER JOIN carts c ON c.cart_id = ci.cart_id
             WHERE c.user_id = ?`,
            [id]
        );

        await conn.commit();

        return {
            order_id: orderId,
            items,
            ...totals,
            payment_method,
            payment_status: "pending",
            order_status: "placed"
        };

    } catch (error) {
        await conn.rollback();
        throw error;
    } finally {
        conn.release();
    }
}

// Get all orders belonging to the logged-in customer.
export async function getMyOrders(userId) {
    const id = getUserId(userId);

    const [orders] = await db.execute(
        `SELECT *
         FROM orders
         WHERE user_id = ?
         ORDER BY created_at DESC`,
        [id]
    );

    if (orders.length === 0) {
        return [];
    }

    const orderIds = orders.map(order => order.order_id);
    const placeholders = orderIds.map(() => "?").join(",");

    const [items] = await db.execute(
        `SELECT *
         FROM order_items
         WHERE order_id IN (${placeholders})
         ORDER BY order_item_id`,
        orderIds
    );

    const itemsByOrder = new Map();

    for (const item of items) {
        const orderId = Number(item.order_id);

        if (!itemsByOrder.has(orderId)) {
            itemsByOrder.set(orderId, []);
        }

        itemsByOrder.get(orderId).push(item);
    }

    return orders.map(order => ({
        ...order,
        items: itemsByOrder.get(Number(order.order_id)) || []
    }));
}

// Get one order, only if it belongs to the logged-in customer.
export async function getOrderById(userId, orderId) {
    const id = getUserId(userId);
    const requestedOrderId = Number(orderId);

    if (!Number.isInteger(requestedOrderId) || requestedOrderId <= 0) {
        throw new OrderError("Invalid order ID.");
    }

    const [orders] = await db.execute(
        `SELECT *
         FROM orders
         WHERE order_id = ? AND user_id = ?
         LIMIT 1`,
        [requestedOrderId, id]
    );

    if (orders.length === 0) {
        throw new OrderError("Order not found.", 404);
    }

    const [items] = await db.execute(
        `SELECT *
         FROM order_items
         WHERE order_id = ?
         ORDER BY order_item_id`,
        [requestedOrderId]
    );

    return {
        ...orders[0],
        items
    };
}
