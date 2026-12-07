import express from "express";
import { uploadImage, updateSkills, getSkills } from "../controllers/mySpaceController.js";
import upload from "../middleware/upload.js";
import { uploadResume, resumeFile } from '../controllers/resume.js';

import { requireSession } from '../controllers/authController.js';
import { getProjects, updateProjects, getPortfolio, savePortfolio } from '../controllers/portfolio.js';

const router = express.Router();

router.get("/portfolio", getPortfolio);
router.put("/portfolio", requireSession, savePortfolio);
router.get("/projects", getProjects);
router.get("/skills", getSkills);

// Protected routes - Update data
router.post("/upload-image", requireSession, upload.single('image'), uploadImage);
router.post('/upload-resume', requireSession, resumeFile, uploadResume);
router.post("/projects/update", requireSession, updateProjects);
router.post("/skills/update", requireSession, updateSkills);

export default router;
