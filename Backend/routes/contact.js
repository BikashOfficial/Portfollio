import express from "express";
import { handleContactForm, listContactMessages } from "../controllers/contactController.js";
import { requireSession } from "../controllers/authController.js";

const router = express.Router();

// POST /api/contact - Handle contact form submissions
router.post("/", handleContactForm);
router.get("/", requireSession, listContactMessages);

export default router;
