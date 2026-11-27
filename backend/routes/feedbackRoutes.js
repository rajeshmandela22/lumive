import express from "express";
import { requireAuth } from "../middleware/authMiddleware.js";
import { listFeedback, createFeedback } from "../controllers/feedbackController.js";
const router=express.Router();
router.get("/",listFeedback);
router.post("/",requireAuth,createFeedback);
export default router;
