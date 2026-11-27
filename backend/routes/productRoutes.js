import express from "express";
import { getAllProducts, getProductById, searchProducts, filterProducts } from "../controllers/productController.js";
const router = express.Router();
router.get("/", getAllProducts);
router.get("/search", searchProducts);
router.get("/filter", filterProducts);
router.get("/:id", getProductById);
// Product mutations are intentionally available only through /api/admin.
export default router;
