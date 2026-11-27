import express from "express";
import { requireAuth } from "../middleware/authMiddleware.js"; // Person 3
import { getMyCart, addToCart, updateCartItem, removeCartItem } from "../controllers/cartController.js";

const router = express.Router();
router.use(requireAuth);

router.get("/", getMyCart);
router.post("/items", addToCart);
router.put("/items/:id", updateCartItem);
router.delete("/items/:id", removeCartItem);

export default router;
