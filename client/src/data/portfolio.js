import { SKILL_GROUPS } from './skills';
import { createContext, useContext } from 'react';
import { PROJECTS } from './projects';
import api from '../services/api';

export const defaults = {
  revision: 0,
  skills: SKILL_GROUPS,
  projects: PROJECTS,
  profile: {
  "name": "Bikash Meher",
  "intro": "Building responsive, scalable web applications with the MERN stack. Passionate about clean code, great UX, and solving real problems through software.",
  "about": "I'm a recent Computer Science Engineering graduate from Einstein Academy of Technology and Management, Odisha. My journey in web development began with a curiosity for building digital solutions that actually make a difference.\n\nI specialise in the MERN stack and have hands-on experience building full-stack applications featuring real-time communication, payment integration, AI-powered features, and responsive interfaces. I care deeply about writing clean, efficient code.",
  "roles": "Full Stack Developer, MERN Stack Dev, UI Enthusiast, Problem Solver",
  "location": "Odisha, India",
  "education": "B.Tech CSE · 2025",
  "specialization": "MERN stack",
  "photo": "",
  "email": "bm244368@gmail.com",
  "phone": "+91 9937290695",
  "github": "https://github.com/BikashOfficial",
  "linkedin": "https://linkedin.com/in/bikash-meher-725b64275",
  "resume": "https://drive.google.com/file/d/18UGUHSrI_aI1QMqh6qPIPdy19V8Cf5VI/view?usp=drive_link"
}
};

export const PortfolioContext = createContext(defaults);
export const usePortfolio = () => useContext(PortfolioContext);

export async function loadPortfolio() {
  const { data } = await api.get('/portfolio');
  if (!Number.isInteger(data.revision)) throw new Error('Portfolio API unavailable');
  return {
    revision: data.revision,
    skills: data.skills ?? defaults.skills,
    projects: data.projects ?? defaults.projects,
    profile: { ...defaults.profile, ...data.profile }
  };
}
