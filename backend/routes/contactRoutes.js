import express from "express";
import { createContactMessage } from "../controllers/feedbackController.js";
const router=express.Router();
router.post("/",createContactMessage);
export default router;
