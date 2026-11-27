
import express from "express";

import { requireAuth } from "../middleware/authMiddleware.js";

import {
    checkoutQuote,
    placeOrder,
    orderHistory,
    orderDetails
} from "../controllers/orderController.js";

const router = express.Router();

// All order and checkout endpoints require customer authentication.
router.use(requireAuth);

router.get("/quote", checkoutQuote);

router.post("/", placeOrder);

router.get("/", orderHistory);

router.get("/:id", orderDetails);

export default router;

