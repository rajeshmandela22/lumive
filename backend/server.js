
import "dotenv/config";

import express from "express";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
    createHash,
    randomBytes,
    randomUUID
} from "node:crypto";

import { db, testConnection } from "./config/database.js";

import productRoutes from "./routes/productRoutes.js";
import cartRoutes from "./routes/cartRoutes.js";
import wishlistRoutes from "./routes/wishlistRoutes.js";
import adminRoutes from "./routes/adminRoutes.js";
import orderRoutes from "./routes/orderRoutes.js";
import customerRoutes from "./routes/customerRoutes.js";
import feedbackRoutes from "./routes/feedbackRoutes.js";
import contactRoutes from "./routes/contactRoutes.js";

const app = express();

const backendDir = path.dirname(fileURLToPath(import.meta.url));
const frontendDir = path.resolve(backendDir, "../Frontend");

const PORT = Number(process.env.PORT || 5000);
const HOST = process.env.HOST || "0.0.0.0";

const secureCookies = process.env.SECURE_COOKIES === "true";

const guestCookie = secureCookies
    ? "__Host-lumive_guest"
    : "lumive_guest";

const guestMaxAge = 365 * 24 * 60 * 60;

const paymentMethods = new Set([
    "UPI",
    "Credit / Debit Card",
    "Cash on Delivery"
]);

const hash = (value) =>
    createHash("sha256").update(value).digest("hex");


// --------------------------------------------------
// SECURITY HEADERS
// --------------------------------------------------

app.use((req, res, next) => {
    res.setHeader("X-Content-Type-Options", "nosniff");

    res.setHeader(
        "Referrer-Policy",
        "strict-origin-when-cross-origin"
    );

    res.setHeader(
        "Content-Security-Policy",
        [
            "default-src 'self'",
            "img-src 'self' https://images.unsplash.com data: https:",
            "style-src 'self' https://fonts.googleapis.com 'unsafe-inline'",
            "font-src 'self' https://fonts.gstatic.com",
            "script-src 'self' 'unsafe-inline' https://www.gstatic.com",
            "connect-src 'self' https://identitytoolkit.googleapis.com https://securetoken.googleapis.com https://www.googleapis.com",
            "frame-src 'self' https://*.firebaseapp.com https://accounts.google.com",
            "base-uri 'self'",
            "frame-ancestors 'none'",
            "form-action 'self'"
        ].join("; ")
    );

    next();
});


// --------------------------------------------------
// MIDDLEWARE
// --------------------------------------------------

app.use(express.json({ limit: "16kb" }));
app.use((req, res, next) => {
    if (req.originalUrl.includes("/wishlist")) {
        console.log("WISHLIST REQUEST:", req.method, req.originalUrl);
    }
    next();
});


// --------------------------------------------------
// API ROUTES
// --------------------------------------------------

// Authentication and customer profile
app.use("/api/customers", customerRoutes);

// Admin
app.use("/api/admin", adminRoutes);

// Products
app.use("/api/products", productRoutes);

// Cart
app.use("/api/cart", cartRoutes);

// Wishlist
app.use("/api/wishlist", wishlistRoutes);

// Existing order routes
app.use("/api/orders", orderRoutes);
app.use("/api/feedback", feedbackRoutes);
app.use("/api/contact", contactRoutes);


// --------------------------------------------------
// GUEST SESSION FUNCTIONS
// --------------------------------------------------

function getGuest(req) {
    const cookie = req.headers.cookie
        ?.split(/;\s*/)
        .find(value => value.startsWith(guestCookie + "="));

    const token = cookie?.slice(guestCookie.length + 1);

    return /^[A-Za-z0-9_-]{43}$/.test(token ?? "")
        ? token
        : null;
}

function setGuest(res, token) {
    res.cookie(guestCookie, token, {
        httpOnly: true,
        secure: secureCookies,
        sameSite: "lax",
        path: "/",
        maxAge: guestMaxAge * 1000
    });
}


// --------------------------------------------------
// DATABASE INITIALIZATION
// --------------------------------------------------

async function initializeDatabase() {
    await db.execute(`
        CREATE TABLE IF NOT EXISTS guest_orders (
            id VARCHAR(64) PRIMARY KEY,
            guest_hash CHAR(64) NOT NULL,
            request_id CHAR(32) NOT NULL,
            request_hash CHAR(64) NOT NULL,
            order_date VARCHAR(40) NOT NULL,
            payload LONGTEXT NOT NULL,

            UNIQUE KEY unique_guest_request (
                guest_hash,
                request_id
            ),

            INDEX guest_orders_by_guest (
                guest_hash,
                order_date
            )
        ) ENGINE=InnoDB
    `);

    console.log("Guest orders table is ready.");
}


// --------------------------------------------------
// VALIDATE SHOPPING BAG
// --------------------------------------------------

function readItems(value) {
    if (!Array.isArray(value) || value.length > 100) {
        const error = new Error(
            "The shopping bag must contain at most 100 lines."
        );

        error.status = 400;
        throw error;
    }

    const variants = new Set();

    return value.map(line => {
        const { id, size, quantity } = line ?? {};

        if (
            !Number.isSafeInteger(id) ||
            id <= 0 ||
            typeof size !== "string" ||
            size.trim().length === 0 ||
            size.length > 24 ||
            !Number.isInteger(quantity) ||
            quantity < 1 ||
            quantity > 99
        ) {
            const error = new Error(
                "Each shopping bag line needs a valid product, size and quantity from 1 to 99."
            );

            error.status = 400;
            throw error;
        }

        const normalizedSize = size.trim();
        const variant = JSON.stringify([id, normalizedSize]);

        if (variants.has(variant)) {
            const error = new Error(
                "Each product and size must appear once in the bag."
            );

            error.status = 400;
            throw error;
        }

        variants.add(variant);

        return {
            id,
            size: normalizedSize,
            quantity
        };
    });
}


// --------------------------------------------------
// GET PRODUCTS FROM MYSQL AND CALCULATE ORDER QUOTE
// --------------------------------------------------

async function quoteOrder(lines) {
    const items = [];

    for (const line of lines) {
        const [rows] = await db.execute(
            `SELECT
                p.product_id,
                p.product_name,
                p.category_id,
                c.category_name,
                p.price,
                p.image_url,
                p.stock_quantity,
                p.is_active
             FROM products p
             LEFT JOIN categories c
                ON p.category_id = c.category_id
             WHERE p.product_id = ?
             LIMIT 1`,
            [line.id]
        );

        if (rows.length === 0 || !rows[0].is_active) {
            const error = new Error(
                "A product in your shopping bag is unavailable."
            );

            error.status = 400;
            throw error;
        }

        const product = rows[0];

        if (Number(product.stock_quantity) < line.quantity) {
            const error = new Error(
                "There is not enough stock available for this product."
            );

            error.status = 400;
            throw error;
        }

        items.push({
            id: Number(product.product_id),
            name: product.product_name,
            category: product.category_name || "Uncategorized",
            price: Number(product.price),
            image: product.image_url,
            size: line.size,
            quantity: line.quantity
        });
    }

    const subtotal = items.reduce(
        (sum, item) => sum + item.price * item.quantity,
        0
    );

    const shipping =
        subtotal === 0 || subtotal >= 2999 ? 0 : 99;

    return {
        items,
        subtotal,
        shipping,
        total: subtotal + shipping
    };
}


// --------------------------------------------------
// ORDER HELPER FUNCTIONS
// --------------------------------------------------

async function findOrder(guestHash, requestId) {
    const [rows] = await db.execute(
        `SELECT request_hash, payload
         FROM guest_orders
         WHERE guest_hash = ?
         AND request_id = ?`,
        [guestHash, requestId]
    );

    return rows[0] || null;
}

function sendSavedOrder(res, saved, requestHash) {
    if (saved.request_hash !== requestHash) {
        return res.status(409).json({
            success: false,
            error: "This checkout request has already been used for another order."
        });
    }

    return res.status(200).json({
        order: JSON.parse(saved.payload)
    });
}


// --------------------------------------------------
// HOME ROUTE
// --------------------------------------------------

app.get("/", (req, res) => {
    res.sendFile(path.join(frontendDir, "index.html"));
});


// --------------------------------------------------
// HEALTH CHECK
// --------------------------------------------------

app.get("/api/health", async (req, res) => {
    try {
        await db.execute("SELECT 1");

        return res.status(200).json({
            status: "ok",
            database: "connected"
        });

    } catch (error) {
        console.error("Health Check Error:", error.message);

        return res.status(503).json({
            status: "error",
            database: "disconnected"
        });
    }
});


// --------------------------------------------------
// GUEST ORDER HISTORY
// --------------------------------------------------

app.get("/api/guest/orders", async (req, res) => {
    try {
        const guest = getGuest(req);

        if (!guest) {
            return res.status(200).json({
                orders: []
            });
        }

        const guestHash = hash(guest);

        const [rows] = await db.execute(
            `SELECT payload
             FROM guest_orders
             WHERE guest_hash = ?
             ORDER BY order_date DESC`,
            [guestHash]
        );

        const orders = rows.map(row =>
            JSON.parse(row.payload)
        );

        setGuest(res, guest);

        return res.status(200).json({
            orders
        });

    } catch (error) {
        console.error("Get Guest Orders Error:", error);

        return res.status(500).json({
            error: "Unable to fetch guest orders."
        });
    }
});


// --------------------------------------------------
// CHECKOUT QUOTE AND GUEST ORDER PLACEMENT
// --------------------------------------------------

app.post(
    ["/api/checkout/quote", "/api/guest/orders"],
    async (req, res) => {
        try {
            const requestPath = req.path;
            const guest = getGuest(req);

            // Validate request origin
            const origin = req.headers.origin;

            if (
                req.headers["sec-fetch-site"] === "cross-site" ||
                (
                    origin &&
                    ![
                        `https://${req.headers.host}`,
                        `http://${req.headers.host}`
                    ].includes(origin)
                )
            ) {
                return res.status(403).json({
                    error: "Use the ShopEase storefront to submit an order."
                });
            }

            const body = req.body;
            const lines = readItems(body?.items);

            // Calculate checkout quote
            if (requestPath === "/api/checkout/quote") {
                const quote = await quoteOrder(lines);

                setGuest(
                    res,
                    guest || randomBytes(32).toString("base64url")
                );

                return res.status(200).json(quote);
            }

            // Place guest order
            if (!guest) {
                return res.status(409).json({
                    error: "Reload checkout to start a shopping session."
                });
            }

            if (!lines.length) {
                return res.status(400).json({
                    error: "Add a product to your bag before placing an order."
                });
            }

            const {
                paymentMethod,
                expectedTotal,
                requestId
            } = body;

            if (!paymentMethods.has(paymentMethod)) {
                return res.status(400).json({
                    error: "Select an available payment method."
                });
            }

            if (
                !Number.isSafeInteger(expectedTotal) ||
                typeof requestId !== "string" ||
                !/^[a-f0-9]{32}$/.test(requestId)
            ) {
                return res.status(400).json({
                    error: "Refresh checkout and try placing your order again."
                });
            }

            const guestHash = hash(guest);

            const requestHash = hash(
                JSON.stringify({
                    lines,
                    paymentMethod,
                    expectedTotal
                })
            );

            // Check for an existing checkout request
            const saved = await findOrder(
                guestHash,
                requestId
            );

            if (saved) {
                return sendSavedOrder(
                    res,
                    saved,
                    requestHash
                );
            }

            // Recalculate prices from the database
            const quote = await quoteOrder(lines);

            if (quote.total !== expectedTotal) {
                return res.status(409).json({
                    error: "The order total has changed. Refresh checkout and review the new total."
                });
            }

            const order = {
                id: "LM-" + randomUUID(),
                date: new Date().toISOString(),
                ...quote,
                paymentMethod,
                status:
                    paymentMethod === "Cash on Delivery"
                        ? "Demo order · Cash on delivery"
                        : "Demo order · Simulated payment"
            };

            // Save guest order with duplicate-request protection
            await db.execute(
                `INSERT INTO guest_orders (
                    id,
                    guest_hash,
                    request_id,
                    request_hash,
                    order_date,
                    payload
                )
                VALUES (?, ?, ?, ?, ?, ?)
                ON DUPLICATE KEY UPDATE id = id`,
                [
                    order.id,
                    guestHash,
                    requestId,
                    requestHash,
                    order.date,
                    JSON.stringify(order)
                ]
            );

            // Fetch saved order
            const savedOrder = await findOrder(
                guestHash,
                requestId
            );

            setGuest(res, guest);

            return sendSavedOrder(
                res,
                savedOrder,
                requestHash
            );

        } catch (error) {
            console.error("Checkout Error:", error);

            return res.status(error.status || 500).json({
                error: error.status
                    ? error.message
                    : "The server could not complete this request. Try again."
            });
        }
    }
);


// --------------------------------------------------
// SERVE EXISTING FRONTEND FILES
// --------------------------------------------------

app.use(express.static(frontendDir, {
    index: "index.html",
    extensions: ["html"]
}));


// --------------------------------------------------
// 404 HANDLER
// --------------------------------------------------

app.use((req, res) => {
    return res.status(404).json({
        success: false,
        error: "Page or endpoint not found."
    });
});


// --------------------------------------------------
// START SERVER
// --------------------------------------------------

async function startServer() {
    try {
        if (
            !Number.isInteger(PORT) ||
            PORT < 1 ||
            PORT > 65535
        ) {
            throw new Error("Invalid PORT configuration.");
        }

        const connected = await testConnection();

        if (!connected) {
            throw new Error(
                "Cannot start server because MySQL connection failed."
            );
        }

        await initializeDatabase();

        app.listen(PORT, HOST, () => {
            console.log(
                `ShopEase server running at http://localhost:${PORT}`
            );
        });

    } catch (error) {
        console.error("Server Startup Failed:", error.message);
        process.exit(1);
    }
}

startServer();


// --------------------------------------------------
// GRACEFUL SHUTDOWN
// --------------------------------------------------

for (const signal of ["SIGINT", "SIGTERM"]) {
    process.once(signal, async () => {
        console.log(`Received ${signal}. Closing server...`);

        await db.end();

        process.exit(0);
    });
}
