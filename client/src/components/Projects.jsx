import { ArrowUpRight, Github } from 'lucide-react';
import { usePortfolio } from '../data/portfolio';

export default function Projects({ projectsRef }) {
  const { projects, profile } = usePortfolio();
  return <section id="projects" ref={projectsRef}>
    <div className="wrap block">
      <div className="section-top"><h2>Selected work<span>.</span></h2>
        <a href={profile.github} className="text-link">All on GitHub <ArrowUpRight /></a>
      </div>
      <div className="works">
        {projects.map(project => <article key={project._id || project.title} style={{ '--accent': project.accent }}>
          <div className="cover">
            <img src={project.img} alt={project.title} loading="lazy" decoding="async" />
          </div>
          <div className="work-title"><h3>{project.title}</h3>
            {project.github && project.github !== '#' && <a href={project.github} target="_blank" rel="noreferrer" aria-label={'Source for ' + project.title}><Github /></a>}
            {project.demo && project.demo !== '#' && <a className="live" href={project.demo} target="_blank" rel="noreferrer" aria-label={'Open ' + project.title}><ArrowUpRight /></a>}
          </div>
          <p>{project.desc}</p>
          <div className="tags">{project.tech.map(t => <span key={t}>{t}</span>)}</div>
        </article>)}
      </div>
    </div>
  </section>;
}
