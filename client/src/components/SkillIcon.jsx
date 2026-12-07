import { useState } from 'react';
import { Boxes, CodeXml, Network } from 'lucide-react';
import catalog from 'virtual:skill-icons';

function normalize(name) {
  return name.toLowerCase().replaceAll('+', 'plus').replaceAll('#', 'sharp')
    .replace(/[^a-z0-9]/g, '');
}

const brands = new Map(catalog.map(([title, slug]) => [normalize(title), slug]));
for (const [, slug] of catalog) brands.set(slug, slug);

const aliases = new Map(Object.entries({
  reactjs: 'react', reactnative: 'react', node: 'nodedotjs', expressjs: 'express',
  sqlmysql: 'mysql', js: 'javascript', ts: 'typescript', html: 'html5', css3: 'css',
  tailwind: 'tailwindcss', gemini: 'googlegemini', geminiapi: 'googlegemini',
  jwt: 'jsonwebtokens', jwtauth: 'jsonwebtokens', mongo: 'mongodb',
  vue: 'vuedotjs', next: 'nextdotjs', postgres: 'postgresql', aws: 'amazonwebservices'
}));

export function skillImage(value) {
  return /^https?:\/\//i.test(value) ? value : '';
}

const size = { width: 24, height: 24, objectFit: 'contain', flexShrink: 0 };

export default function SkillIcon({ name, icon }) {
  const [failed, setFailed] = useState('');
  const key = normalize(name);
  const slug = brands.get(aliases.get(key) || key) || brands.get(key.replace(/(js|api)$/, ''));
  const url = skillImage(icon);
  if (url && failed !== url) {
    return <img src={url} alt="" referrerPolicy="no-referrer" onError={() => setFailed(url)} style={size} />;
  }
  if (slug) return <img src={'/skill-icons/' + slug + '.svg'} alt="" style={size} />;
  if (key === 'oop') return <Boxes aria-hidden="true" color="#ffab60" style={size} />;
  if (/^restapis?$/.test(key)) return <Network aria-hidden="true" color="#38d9f5" style={size} />;
  return <CodeXml aria-hidden="true" color="#aeb8ac" style={size} />;
}
