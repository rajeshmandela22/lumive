
import { db } from "../config/database.js";

const MAX_STOCK = 1000000;

function positiveId(value) {
    const id = Number(value);
    return Number.isSafeInteger(id) && id > 0 ? id : null;
}

function validStock(value) {
    const stock = Number(value);
    return Number.isInteger(stock) && stock >= 0 && stock <= MAX_STOCK
        ? stock
        : null;
}

function validPrice(value) {
    const price = Number(value);
    return Number.isFinite(price) && price >= 0
        ? price
        : null;
}

function sendError(res, error, label) {
    console.error(`${label}:`, error);
    return res.status(500).json({
        success: false,
        message: "Something went wrong. Please try again."
    });
}

// 1. Dashboard statistics
export async function getDashboardStats(req, res) {
    try {
        const [
            [userRows],
            [productRows],
            [orderRows],
            [lowStockRows],
            [revenueRows]
        ] = await Promise.all([
            db.execute("SELECT COUNT(*) AS totalUsers FROM users"),
            db.execute("SELECT COUNT(*) AS totalProducts FROM products"),
            db.execute("SELECT COUNT(*) AS totalOrders FROM orders"),
            db.execute(
                "SELECT COUNT(*) AS lowStockProducts FROM products WHERE is_active = 1 AND stock_quantity <= 5"
            ),
            db.execute("SELECT COALESCE(SUM(total_amount),0) AS totalRevenue FROM orders WHERE order_status <> 'cancelled'")
        ]);

        return res.json({
            success: true,
            data: {
                totalUsers: Number(userRows[0].totalUsers),
                totalProducts: Number(productRows[0].totalProducts),
                totalOrders: Number(orderRows[0].totalOrders),
                lowStockProducts: Number(lowStockRows[0].lowStockProducts),
                totalRevenue: Number(revenueRows[0].totalRevenue || 0)
            },
            message: "Dashboard statistics loaded successfully."
        });
    } catch (error) {
        return sendError(res, error, "Dashboard statistics error");
    }
}

// 2. Get all products
export async function getAllProducts(req, res) {
    try {
        const [products] = await db.execute(`
            SELECT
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
                ON c.category_id = p.category_id
            ORDER BY p.product_id DESC
        `);

        return res.json({
            success: true,
            count: products.length,
            data: products
        });
    } catch (error) {
        return sendError(res, error, "Get products error");
    }
}

// 3. Add product
export async function addProduct(req, res) {
    try {
        const {
            product_name,
            category_id,
            price,
            image_url,
            stock_quantity
        } = req.body;

        const name = typeof product_name === "string"
            ? product_name.trim()
            : "";

        const parsedPrice = validPrice(price);
        const parsedStock = validStock(stock_quantity);
        const parsedCategoryId = category_id == null || category_id === ""
            ? null
            : positiveId(category_id);

        if (!name || name.length > 255 || parsedPrice === null ||
            parsedStock === null ||
            (category_id != null && category_id !== "" && !parsedCategoryId)) {
            return res.status(400).json({
                success: false,
                message: "Provide a valid product_name, price, stock_quantity and category_id."
            });
        }

        if (image_url != null && typeof image_url !== "string") {
            return res.status(400).json({
                success: false,
                message: "image_url must be text."
            });
        }

        if (parsedCategoryId !== null) {
            const [categories] = await db.execute(
                "SELECT category_id FROM categories WHERE category_id = ?",
                [parsedCategoryId]
            );

            if (!categories.length) {
                return res.status(400).json({
                    success: false,
                    message: "The selected category does not exist."
                });
            }
        }

        const [result] = await db.execute(
            `INSERT INTO products
                (product_name, category_id, price, image_url, stock_quantity, is_active)
             VALUES (?, ?, ?, ?, ?, 1)`,
            [
                name,
                parsedCategoryId,
                parsedPrice,
                image_url?.trim() || null,
                parsedStock
            ]
        );

        return res.status(201).json({
            success: true,
            message: "Product added successfully.",
            data: {
                product_id: result.insertId,
                product_name: name,
                category_id: parsedCategoryId,
                price: parsedPrice,
                image_url: image_url?.trim() || null,
                stock_quantity: parsedStock,
                is_active: 1
            }
        });
    } catch (error) {
        return sendError(res, error, "Add product error");
    }
}

// 4. Update product
export async function updateProduct(req, res) {
    try {
        const id = positiveId(req.params.id);

        if (!id) {
            return res.status(400).json({
                success: false,
                message: "Invalid product ID."
            });
        }

        const allowedFields = [
            "product_name",
            "category_id",
            "price",
            "image_url",
            "stock_quantity",
            "is_active"
        ];

        const updates = [];
        const values = [];

        for (const field of allowedFields) {
            if (!Object.prototype.hasOwnProperty.call(req.body, field)) {
                continue;
            }

            let value = req.body[field];

            if (field === "product_name") {
                if (typeof value !== "string" || !value.trim() || value.trim().length > 255) {
                    return res.status(400).json({
                        success: false,
                        message: "Invalid product_name."
                    });
                }
                value = value.trim();
            }

            if (field === "price") {
                value = validPrice(value);
                if (value === null) {
                    return res.status(400).json({
                        success: false,
                        message: "Invalid price."
                    });
                }
            }

            if (field === "stock_quantity") {
                value = validStock(value);
                if (value === null) {
                    return res.status(400).json({
                        success: false,
                        message: "Invalid stock_quantity."
                    });
                }
            }

            if (field === "category_id") {
                value = value === null || value === "" ? null : positiveId(value);
                if (req.body.category_id !== null && req.body.category_id !== "" && !value) {
                    return res.status(400).json({
                        success: false,
                        message: "Invalid category_id."
                    });
                }

                if (value !== null) {
                    const [categories] = await db.execute(
                        "SELECT category_id FROM categories WHERE category_id = ?",
                        [value]
                    );
                    if (!categories.length) {
                        return res.status(400).json({
                            success: false,
                            message: "The selected category does not exist."
                        });
                    }
                }
            }

            if (field === "image_url") {
                if (value !== null && typeof value !== "string") {
                    return res.status(400).json({
                        success: false,
                        message: "Invalid image_url."
                    });
                }
                value = value?.trim() || null;
            }

            if (field === "is_active") {
                if (![0, 1, true, false].includes(value)) {
                    return res.status(400).json({
                        success: false,
                        message: "is_active must be true or false."
                    });
                }
                value = value ? 1 : 0;
            }

            updates.push(`${field} = ?`);
            values.push(value);
        }

        if (!updates.length) {
            return res.status(400).json({
                success: false,
                message: "No valid product fields were provided."
            });
        }

        values.push(id);

        const [result] = await db.execute(
            `UPDATE products SET ${updates.join(", ")} WHERE product_id = ?`,
            values
        );

        if (!result.affectedRows) {
            return res.status(404).json({
                success: false,
                message: "Product not found or no changes made."
            });
        }

        const [rows] = await db.execute(
            "SELECT * FROM products WHERE product_id = ?",
            [id]
        );

        return res.json({
            success: true,
            message: "Product updated successfully.",
            data: rows[0] || null
        });
    } catch (error) {
        return sendError(res, error, "Update product error");
    }
}

// 5. Update inventory
export async function updateInventory(req, res) {
    try {
        const id = positiveId(req.params.id);
        const stock = validStock(req.body.stock_quantity);

        if (!id || stock === null) {
            return res.status(400).json({
                success: false,
                message: "Provide a valid product ID and non-negative stock_quantity."
            });
        }

        const [result] = await db.execute(
            "UPDATE products SET stock_quantity = ? WHERE product_id = ?",
            [stock, id]
        );

        if (!result.affectedRows) {
            const [rows] = await db.execute(
                "SELECT product_id FROM products WHERE product_id = ?",
                [id]
            );

            if (!rows.length) {
                return res.status(404).json({
                    success: false,
                    message: "Product not found."
                });
            }
        }

        const [rows] = await db.execute(
            "SELECT product_id, product_name, stock_quantity FROM products WHERE product_id = ?",
            [id]
        );

        return res.json({
            success: true,
            message: "Inventory updated successfully.",
            data: rows[0]
        });
    } catch (error) {
        return sendError(res, error, "Inventory update error");
    }
}

// 6. Soft-delete product to preserve existing order references
export async function deleteProduct(req, res) {
    try {
        const id = positiveId(req.params.id);

        if (!id) {
            return res.status(400).json({
                success: false,
                message: "Invalid product ID."
            });
        }

        const [result] = await db.execute(
            "UPDATE products SET is_active = 0 WHERE product_id = ?",
            [id]
        );

        if (!result.affectedRows) {
            return res.status(404).json({
                success: false,
                message: "Product not found or already inactive."
            });
        }

        return res.json({
            success: true,
            message: "Product deactivated successfully."
        });
    } catch (error) {
        return sendError(res, error, "Delete product error");
    }
}

// 7. View authenticated customer orders from the canonical relational tables.
export async function getAllOrders(req, res) {
    try {
        const [orders] = await db.execute(`
            SELECT o.order_id, o.user_id, o.customer_name, o.customer_email,
                   o.total_amount, o.payment_method, o.payment_status, o.order_status, o.created_at
            FROM orders o ORDER BY o.created_at DESC LIMIT 500
        `);
        return res.json({ success: true, count: orders.length, data: orders });
    } catch (error) { return sendError(res, error, "Get orders error"); }
}

export async function updateOrderStatus(req, res) {
    try {
        const id = positiveId(req.params.id);
        const allowed = new Set(["placed", "processing", "shipped", "delivered", "cancelled"]);
        const status = String(req.body?.status || "").toLowerCase();
        if (!id || !allowed.has(status)) return res.status(400).json({ success:false, message:"Invalid order ID or status." });
        const [result] = await db.execute("UPDATE orders SET order_status=? WHERE order_id=?", [status,id]);
        if (!result.affectedRows) return res.status(404).json({ success:false, message:"Order not found." });
        return res.json({ success:true, message:"Order status updated." });
    } catch (error) { return sendError(res,error,"Update order status error"); }
}

export async function getAllCustomers(req,res) {
    try {
        const [rows]=await db.execute("SELECT user_id,full_name,email,phone,role,created_at FROM users ORDER BY created_at DESC LIMIT 1000");
        return res.json({success:true,count:rows.length,data:rows});
    } catch(error) { return sendError(res,error,"Get customers error"); }
}

export async function getAdminFeedback(req,res) {
    try {
        const [rows]=await db.execute("SELECT feedback_id,name,email,rating,message,product_id,created_at FROM feedback ORDER BY created_at DESC LIMIT 500");
        return res.json({success:true,count:rows.length,data:rows});
    } catch(error) { return sendError(res,error,"Get feedback error"); }
}
