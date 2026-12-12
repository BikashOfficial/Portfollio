import express from "express";
import { uploadImage, updateSkills, getSkills } from "../controllers/mySpaceController.js";
import upload from "../middleware/upload.js";
import { uploadResume, resumeFile } from '../controllers/resume.js';

import { requireSession } from '../controllers/authController.js';
import { getProjects, updateProjects, getPortfolio, savePortfolio } from '../controllers/portfolio.js';
import { getVisits, recordVisit } from '../controllers/analytics.js';

const router = express.Router();

router.get("/portfolio", getPortfolio);
router.put("/portfolio", requireSession, savePortfolio);
router.get("/projects", getProjects);
router.get("/skills", getSkills);
router.post('/analytics/visits', recordVisit);
router.get('/analytics/visits', requireSession, (req, res, next) => {
  res.set('Cache-Control', 'no-store');
  next();
}, getVisits);

// Protected routes - Update data
router.post("/upload-image", requireSession, upload.single('image'), uploadImage);
router.post('/upload-resume', requireSession, resumeFile, uploadResume);
router.post("/projects/update", requireSession, updateProjects);
router.post("/skills/update", requireSession, updateSkills);

export default router;
