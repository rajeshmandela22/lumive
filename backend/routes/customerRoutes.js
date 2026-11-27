
import { Router } from "express";
import { requireAuth } from "../middleware/authMiddleware.js";
import {
    getMyProfile,
    updateMyProfile
} from "../controllers/customerController.js";

const router = Router();

router.use(requireAuth);

router.get("/me", getMyProfile);
router.put("/me", updateMyProfile);

export default router;
