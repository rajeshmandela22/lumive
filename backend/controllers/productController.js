
import { db } from "../config/database.js";

// --------------------------------------------------
// GET ALL ACTIVE PRODUCTS
// --------------------------------------------------

export const getAllProducts = async (req, res) => {
    try {
        const [products] = await db.execute(`
            SELECT
                p.product_id,
                p.product_name,
                p.category_id,
                c.category_name,
                p.price,
                p.old_price,
                p.image_url,
                p.description,
                p.stock_quantity,
                p.is_active,
                p.created_at,
                p.updated_at
            FROM products p
            INNER JOIN categories c
                ON p.category_id = c.category_id
            WHERE p.is_active = TRUE
            ORDER BY p.product_id DESC
        `);

        return res.status(200).json({
            success: true,
            count: products.length,
            products
        });

    } catch (error) {
        console.error("Get Products Error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to fetch products."
        });
    }
};


// --------------------------------------------------
// GET PRODUCT BY ID
// --------------------------------------------------

export const getProductById = async (req, res) => {
    try {
        const productId = Number(req.params.id);

        if (!Number.isInteger(productId) || productId <= 0) {
            return res.status(400).json({
                success: false,
                message: "Invalid product ID."
            });
        }

        const [products] = await db.execute(`
            SELECT
                p.*,
                c.category_name
            FROM products p
            INNER JOIN categories c
                ON p.category_id = c.category_id
            WHERE p.product_id = ?
            AND p.is_active = TRUE
        `, [productId]);

        if (products.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Product not found."
            });
        }

        return res.status(200).json({
            success: true,
            product: products[0]
        });

    } catch (error) {
        console.error("Get Product Error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to fetch product."
        });
    }
};


// --------------------------------------------------
// CREATE PRODUCT
// --------------------------------------------------

export const createProduct = async (req, res) => {
    try {
        const {
            product_id,
            product_name,
            category_id,
            price,
            old_price,
            image_url,
            description,
            stock_quantity,
            is_active
        } = req.body;

        const numericId = Number(product_id);
        const numericCategoryId = Number(category_id);
        const numericPrice = Number(price);
        const numericStock = Number(stock_quantity);

        if (
            !Number.isInteger(numericId) ||
            numericId <= 0 ||
            typeof product_name !== "string" ||
            !product_name.trim() ||
            !Number.isInteger(numericCategoryId) ||
            numericCategoryId <= 0 ||
            price === undefined ||
            price === null ||
            price === "" ||
            !Number.isFinite(numericPrice) ||
            numericPrice < 0 ||
            stock_quantity === undefined ||
            stock_quantity === null ||
            stock_quantity === "" ||
            !Number.isInteger(numericStock) ||
            numericStock < 0
        ) {
            return res.status(400).json({
                success: false,
                message: "Valid product ID, product name, category ID, price and stock quantity are required."
            });
        }

        const numericOldPrice =
            old_price === undefined ||
            old_price === null ||
            old_price === ""
                ? null
                : Number(old_price);

        if (
            numericOldPrice !== null &&
            (!Number.isFinite(numericOldPrice) || numericOldPrice < 0)
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid old price."
            });
        }

        const [result] = await db.execute(`
            INSERT INTO products (
                product_id,
                product_name,
                category_id,
                price,
                old_price,
                image_url,
                description,
                stock_quantity,
                is_active
            )
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        `, [
            numericId,
            product_name.trim(),
            numericCategoryId,
            numericPrice,
            numericOldPrice,
            image_url || null,
            description || null,
            numericStock,
            is_active === undefined ? true : Boolean(is_active)
        ]);

        return res.status(201).json({
            success: true,
            message: "Product created successfully.",
            productId: numericId
        });

    } catch (error) {
        console.error("Create Product Error:", error);

        if (error.code === "ER_DUP_ENTRY") {
            return res.status(409).json({
                success: false,
                message: "A product with this ID already exists."
            });
        }

        if (error.code === "ER_NO_REFERENCED_ROW_2") {
            return res.status(400).json({
                success: false,
                message: "The selected category does not exist."
            });
        }

        return res.status(500).json({
            success: false,
            message: "Unable to create product."
        });
    }
};


// --------------------------------------------------
// UPDATE PRODUCT
// --------------------------------------------------

export const updateProduct = async (req, res) => {
    try {
        const productId = Number(req.params.id);

        if (!Number.isInteger(productId) || productId <= 0) {
            return res.status(400).json({
                success: false,
                message: "Invalid product ID."
            });
        }

        const {
            product_name,
            category_id,
            price,
            old_price,
            image_url,
            description,
            stock_quantity,
            is_active
        } = req.body;

        const numericCategoryId = Number(category_id);
        const numericPrice = Number(price);
        const numericStock = Number(stock_quantity);

        if (
            typeof product_name !== "string" ||
            !product_name.trim() ||
            !Number.isInteger(numericCategoryId) ||
            numericCategoryId <= 0 ||
            price === undefined ||
            price === null ||
            price === "" ||
            !Number.isFinite(numericPrice) ||
            numericPrice < 0 ||
            stock_quantity === undefined ||
            stock_quantity === null ||
            stock_quantity === "" ||
            !Number.isInteger(numericStock) ||
            numericStock < 0
        ) {
            return res.status(400).json({
                success: false,
                message: "Valid product name, category ID, price and stock quantity are required."
            });
        }

        const numericOldPrice =
            old_price === undefined ||
            old_price === null ||
            old_price === ""
                ? null
                : Number(old_price);

        if (
            numericOldPrice !== null &&
            (!Number.isFinite(numericOldPrice) || numericOldPrice < 0)
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid old price."
            });
        }

        const [result] = await db.execute(`
            UPDATE products
            SET
                product_name = ?,
                category_id = ?,
                price = ?,
                old_price = ?,
                image_url = ?,
                description = ?,
                stock_quantity = ?,
                is_active = ?
            WHERE product_id = ?
        `, [
            product_name.trim(),
            numericCategoryId,
            numericPrice,
            numericOldPrice,
            image_url || null,
            description || null,
            numericStock,
            is_active === undefined ? true : Boolean(is_active),
            productId
        ]);

        if (result.affectedRows === 0) {
            const [existing] = await db.execute(
                "SELECT product_id FROM products WHERE product_id = ?",
                [productId]
            );

            if (existing.length === 0) {
                return res.status(404).json({
                    success: false,
                    message: "Product not found."
                });
            }
        }

        return res.status(200).json({
            success: true,
            message: "Product updated successfully."
        });

    } catch (error) {
        console.error("Update Product Error:", error);

        if (error.code === "ER_NO_REFERENCED_ROW_2") {
            return res.status(400).json({
                success: false,
                message: "The selected category does not exist."
            });
        }

        return res.status(500).json({
            success: false,
            message: "Unable to update product."
        });
    }
};


// --------------------------------------------------
// DELETE PRODUCT (SOFT DELETE)
// --------------------------------------------------

export const deleteProduct = async (req, res) => {
    try {
        const productId = Number(req.params.id);

        if (!Number.isInteger(productId) || productId <= 0) {
            return res.status(400).json({
                success: false,
                message: "Invalid product ID."
            });
        }

        // Soft delete: preserve products referenced by orders,
        // carts and wishlists.
        const [result] = await db.execute(`
            UPDATE products
            SET is_active = FALSE
            WHERE product_id = ?
            AND is_active = TRUE
        `, [productId]);

        if (result.affectedRows === 0) {
            return res.status(404).json({
                success: false,
                message: "Active product not found."
            });
        }

        return res.status(200).json({
            success: true,
            message: "Product deactivated successfully."
        });

    } catch (error) {
        console.error("Delete Product Error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to delete product."
        });
    }
};


// --------------------------------------------------
// SEARCH PRODUCTS
// --------------------------------------------------

export const searchProducts = async (req, res) => {
    try {
        const keyword = req.query.keyword;

        if (typeof keyword !== "string" || !keyword.trim()) {
            return res.status(400).json({
                success: false,
                message: "Please provide a search keyword."
            });
        }

        const searchTerm = `%${keyword.trim()}%`;

        const [products] = await db.execute(`
            SELECT
                p.*,
                c.category_name
            FROM products p
            INNER JOIN categories c
                ON p.category_id = c.category_id
            WHERE p.is_active = TRUE
            AND (
                p.product_name LIKE ?
                OR p.description LIKE ?
                OR c.category_name LIKE ?
            )
            ORDER BY p.product_id DESC
        `, [searchTerm, searchTerm, searchTerm]);

        return res.status(200).json({
            success: true,
            count: products.length,
            products
        });

    } catch (error) {
        console.error("Search Products Error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to search products."
        });
    }
};


// --------------------------------------------------
// FILTER PRODUCTS
// --------------------------------------------------

export const filterProducts = async (req, res) => {
    try {
        const {
            category_id,
            category,
            minPrice,
            maxPrice,
            inStock
        } = req.query;

        const conditions = ["p.is_active = TRUE"];
        const values = [];

        // Filter by category ID
        if (category_id !== undefined) {
            const categoryId = Number(category_id);

            if (!Number.isInteger(categoryId) || categoryId <= 0) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid category ID."
                });
            }

            conditions.push("p.category_id = ?");
            values.push(categoryId);
        }

        // Alternatively filter by category name
        if (category !== undefined) {
            if (typeof category !== "string" || !category.trim()) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid category."
                });
            }

            conditions.push("c.category_name = ?");
            values.push(category.trim());
        }

        if (minPrice !== undefined) {
            const min = Number(minPrice);

            if (!Number.isFinite(min) || min < 0) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid minimum price."
                });
            }

            conditions.push("p.price >= ?");
            values.push(min);
        }

        if (maxPrice !== undefined) {
            const max = Number(maxPrice);

            if (!Number.isFinite(max) || max < 0) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid maximum price."
                });
            }

            conditions.push("p.price <= ?");
            values.push(max);
        }

        if (
            minPrice !== undefined &&
            maxPrice !== undefined &&
            Number(minPrice) > Number(maxPrice)
        ) {
            return res.status(400).json({
                success: false,
                message: "Minimum price cannot exceed maximum price."
            });
        }

        if (inStock === "true") {
            conditions.push("p.stock_quantity > 0");
        } else if (inStock === "false") {
            conditions.push("p.stock_quantity = 0");
        } else if (inStock !== undefined) {
            return res.status(400).json({
                success: false,
                message: "inStock must be true or false."
            });
        }

        const sql = `
            SELECT
                p.*,
                c.category_name
            FROM products p
            INNER JOIN categories c
                ON p.category_id = c.category_id
            WHERE ${conditions.join(" AND ")}
            ORDER BY p.product_id DESC
        `;

        const [products] = await db.execute(sql, values);

        return res.status(200).json({
            success: true,
            count: products.length,
            products
        });

    } catch (error) {
        console.error("Filter Products Error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to filter products."
        });
    }
};
