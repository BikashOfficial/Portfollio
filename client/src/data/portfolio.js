import { SKILL_GROUPS } from './skills';
import { createContext, useContext } from 'react';
import { PROJECTS } from './projects';
import api from '../services/api';

export const defaults = {
  revision: 14,
  skills: SKILL_GROUPS,
  projects: PROJECTS,
  profile: {
    "name": "Bikash Meher",
    "intro": "Full-Stack Developer specializing in the MERN stack, Generative AI, and cloud technologies. Passionate about building scalable applications, intelligent AI-powered solutions, and solving real-world problems through clean, efficient code.",
    "about": "I'm a Computer Science Engineering graduate from Einstein Academy of Technology and Management, Odisha, with hands-on experience in full-stack development, Generative AI, and cloud deployment.\n\nI specialize in the MERN stack, microservices architecture, REST APIs, Redis, and modern AI technologies, including LangChain, LangGraph, RAG pipelines, and vector databases.\n\nI've built and deployed projects such as OrimaAI, a multi-agent AI platform, an AI Resume Builder, and an AI Ebook Creator. I also have practical experience with AWS, Docker, and automated CI/CD pipelines using GitHub Actions.\n\nI'm passionate about building scalable, secure, and user-friendly applications while continuously exploring new technologies and improving my software engineering skills.",
    "roles": "Full Stack Developer, MERN Stack Dev, UI Enthusiast, Problem Solver",
    "location": "Odisha, India",
    "education": "B.Tech CSE · 2025",
    "specialization": "MERN stack",
    "photo": "https://res.cloudinary.com/rfirigql/image/upload/v1796632443/portfolio/profile/ym0hfopuf5myge5zg3xx.jpg",
    "email": "bm244368@gmail.com",
    "phone": "+91 9937290695",
    "github": "https://github.com/BikashOfficial",
    "linkedin": "https://linkedin.com/in/bikash-meher-725b64275",
    "resume": "https://drive.google.com/file/d/18UGUHSrI_aI1QMqh6qPIPdy19V8Cf5VI/view?usp=drive_link",
    "resumePdf": "https://res.cloudinary.com/rfirigql/image/upload/v1796635608/portfolio/resumes/oktiih2zywbm37luglii.pdf",
    "resumeSource": "pdf"
  }
};

export const PortfolioContext = createContext(defaults);
export const usePortfolio = () => useContext(PortfolioContext);

export const portfolioCacheKey = 'portfolio:last-published:v1';

export function getCachedPortfolio() {
  try {
    const cached = JSON.parse(localStorage.getItem(portfolioCacheKey));
    if (Number.isInteger(cached?.revision) && cached.revision >= defaults.revision &&
        Array.isArray(cached.projects) && Array.isArray(cached.skills) && cached.profile?.name) {
      return cached;
    }
  } catch {
    // Storage may be unavailable or its contents may be invalid.
  }
  return defaults;
}

export function cachePortfolio(portfolio) {
  try {
    localStorage.setItem(portfolioCacheKey, JSON.stringify(portfolio));
  } catch {
    // A storage failure does not affect the server save.
  }
}

export async function loadPortfolio() {
  const { data } = await api.get('/portfolio');
  if (!Number.isInteger(data.revision)) throw new Error('Portfolio API unavailable');
  const portfolio = {
    revision: data.revision,
    skills: data.skills ?? defaults.skills,
    projects: data.projects ?? defaults.projects,
    profile: { ...defaults.profile, ...data.profile }
  };
  cachePortfolio(portfolio);
  return portfolio;
}
