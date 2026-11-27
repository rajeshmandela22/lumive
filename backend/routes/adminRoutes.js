
import express from "express";

import adminMiddleware from "../middleware/adminMiddleware.js";

import {
    getDashboardStats,
    getAllProducts,
    addProduct,
    updateProduct,
    updateInventory,
    deleteProduct,
    getAllOrders,
    updateOrderStatus,
    getAllCustomers,
    getAdminFeedback
} from "../controllers/adminController.js";

const router = express.Router();

// Protect every admin endpoint.
router.use(...adminMiddleware);

// Dashboard
router.get("/stats", getDashboardStats);
router.get("/customers", getAllCustomers);
router.get("/feedback", getAdminFeedback);

// Product management
router.get("/products", getAllProducts);
router.post("/products", addProduct);
router.put("/products/:id", updateProduct);
router.patch("/products/:id/inventory", updateInventory);
router.delete("/products/:id", deleteProduct);

// Order management
router.get("/orders", getAllOrders);
router.patch("/orders/:id/status", updateOrderStatus);

export default router;
