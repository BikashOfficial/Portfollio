import express from 'express';
import { verifyAccessCode, requireSession, logout } from '../controllers/authController.js';

const router = express.Router();

// POST /api/auth/verify - Verify access code
router.post('/verify', verifyAccessCode);

router.post('/logout', requireSession, logout);
export default router;
