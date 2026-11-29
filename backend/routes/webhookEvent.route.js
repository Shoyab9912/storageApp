import express from "express";
import { handleRazorpayWebhook } from "../controllers/webhookEvent.controller.js";

const router = express.Router();

router.post("/razorpay", handleRazorpayWebhook);

export default router;
