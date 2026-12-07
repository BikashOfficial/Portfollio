import { useEffect, useState } from 'react';
import { ArrowDownRight, ArrowUpRight, Github, Linkedin, Mail, Smile, Sparkle } from 'lucide-react';
import { usePortfolio } from '../data/portfolio';
import SkillIcon from './SkillIcon';
import ProfileSkeleton from './ProfileSkeleton';

function RotatingRole() {
  const { profile } = usePortfolio();
  const roles = profile.roles.split(',').map(role => role.trim()).filter(Boolean);
  const [roleIndex, setRoleIndex] = useState(0);
  useEffect(() => {
    if (roles.length < 2 || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const timer = setInterval(() => setRoleIndex(index => (index + 1) % roles.length), 3500);
    return () => clearInterval(timer);
  }, [roles.length]);
  return <h2>{roles[roleIndex] || roles[0]}</h2>;
}

export default function Hero({ heroRef }) {
  const { profile, skills } = usePortfolio();
  const [first, ...rest] = profile.name.trim().split(/\s+/);
  useEffect(() => {
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        entry.target.classList.toggle('offscreen', !entry.isIntersecting);
      }
    }, { rootMargin: '100px' });
    heroRef.current.querySelectorAll('.ticker, .sticker').forEach(element => observer.observe(element));
    return () => observer.disconnect();
  }, [heroRef]);
  const stack = skills.flatMap(group => group.skills);
  const pdf = profile.resumePdf;
  const usePdf = pdf && (profile.resumeSource === 'pdf' || !profile.resume);
  const resume = usePdf ? '/resume' : profile.resume;
  return <section id="home" ref={heroRef}>
    <div className="wrap opening">
      <div className="intro ">
        <div className="available"><i /> Available for hire</div>
        <h1>{first}<br />{rest.join(' ')}<span>.</span></h1>
        <RotatingRole />
        <p>{profile.intro}</p>
        <div className="links">
          <a className="pill red" href="#projects">View projects <ArrowDownRight /></a>
          {resume && <a className="pill outline" href={resume} target="_blank" rel="noreferrer">Resume <ArrowUpRight /></a>}
          {pdf && !usePdf && <a className="pill outline" href="/resume" target="_blank" rel="noreferrer">View PDF <ArrowUpRight /></a>}
        </div>
      </div>
      <div className="portrait">
        <div className="print">
          {profile.photo ?
            <img src={profile.photo} alt={profile.name} fetchPriority="high" /> : <ProfileSkeleton />
          }

          <div className="caption"><span>Hey, I’m {first}!</span>
            <div className="social">
              <a aria-label="GitHub" href={profile.github}><Github /></a>
              <a aria-label="LinkedIn" href={profile.linkedin}><Linkedin /></a>
              <a aria-label="Email" href={'mailto:' + profile.email}><Mail /></a>
            </div>
          </div>
        </div>
        <Smile className="sticker" strokeWidth={1.4} aria-hidden="true" />
        <Sparkle className="shine" fill="currentColor" aria-hidden="true" />
        <Sparkle className="shine small" fill="currentColor" aria-hidden="true" />
      </div>
    </div>
    <div className="ticker" aria-hidden="true">
      <div>{[0, 1].map(copy => <div key={copy}>{stack.map(({ name, icon }, i) =>
        <span key={i}><SkillIcon name={name} icon={icon} />{name}</span>)}</div>)}</div>
    </div>
  </section>;
}
