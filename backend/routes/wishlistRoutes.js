import express from "express";
import { requireAuth } from "../middleware/authMiddleware.js"; // Person 3
import { getWishlist, addToWishlist, removeFromWishlist } from "../controllers/wishlistController.js";

const router = express.Router();
router.use(requireAuth);

router.get("/", getWishlist);
router.post("/items", addToWishlist);
router.delete("/items/:id", removeFromWishlist);

export default router;
