import SkillGroup from '../modules/skills.js';
import mongoose from 'mongoose';
import Project, { projectSchema, isWebUrl } from '../modules/projects.js';

const link = { type: String, required: true, validate: isWebUrl };
const field = { type: String, required: true, trim: true, maxlength: 2000 };
const highlight = { type: String, trim: true, maxlength: 100 };
const profileSchema = new mongoose.Schema({
  name: { ...field, maxlength: 80 },
  intro: field,
  about: field,
  location: highlight,
  education: highlight,
  specialization: highlight,
  roles: { ...field, match: /[^,\s]/ },
  photo: { ...link, validate: value => value === '/h.jpg' || isWebUrl(value) },
  email: { ...field, match: /^[^\s@]+@[^\s@]+\.[^\s@]+$/ },
  phone: field,
  github: link,
  linkedin: link,
  resume: { type: String, trim: true, validate: value => !value || isWebUrl(value) },
  resumePdf: { type: String, trim: true, validate: value => !value || isWebUrl(value) },
  resumeSource: { type: String, enum: ['link', 'pdf'], default: 'link' }
}, { _id: false });

const Portfolio = mongoose.model('Portfolio', new mongoose.Schema({
  _id: String,
  revision: Number,
  profile: profileSchema,
  skills: { type: [SkillGroup.schema], default: undefined },
  projects: { type: [projectSchema], default: undefined }
}));

async function current() {
  const saved = await Portfolio.findById('main').lean();
  if (saved?.skills) return saved;
  const groups = await SkillGroup.find().lean();
  const skills = groups.length ? groups : null;
  if (saved) return { ...saved, skills };
  const projects = await Project.find().sort({ createdAt: -1 }).lean();
  return { revision: 0, skills, projects: projects.length ? projects : null };
}

export async function getPortfolio(req, res) {
  res.set('Cache-Control', 'no-store').json(await current());
}

export async function getProjects(req, res) {
  const data = (await current()).projects ?? [];
  res.json({ success: true, data, count: data.length });
}

export async function updateProjects(req, res) {
  const { revision, profile } = await current();
  req.body = { revision, profile, projects: req.body?.projects };
  return savePortfolio(req, res);
}

export async function savePortfolio(req, res) {
  const { revision, projects, profile } = req.body ?? {};
  if (!Number.isSafeInteger(revision) || revision < 0 || !Array.isArray(projects)) {
    return res.status(400).json({ message: 'Invalid project list or revision.' });
  }
  try {
    const changes = { projects };
    if (Array.isArray(req.body.skills)) changes.skills = req.body.skills;
    if (profile) changes.profile = profile;
    const saved = await Portfolio.findOneAndUpdate(
      { _id: 'main', revision },
      { $set: changes, $inc: { revision: 1 } },
      { upsert: revision === 0, returnDocument: 'after', runValidators: true }
    );
    if (saved) return res.json({ success: true, data: saved.projects, portfolio: saved });
  } catch (error) {
    if (error.name === 'ValidationError' || error.name === 'CastError') {
      return res.status(400).json({ message: 'Check the profile fields, project details and image links.' });
    }
    if (error.code !== 11000) throw error;
  }
  res.status(409).json({ message: 'The portfolio changed elsewhere. Reload before editing again.' });
}
