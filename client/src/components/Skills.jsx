import { usePortfolio } from '../data/portfolio';
import SkillIcon from './SkillIcon';

export default function Skills({ skillsRef }) {
  const { skills } = usePortfolio();
  return <section id="skills" className="wrap block" ref={skillsRef}>
    <h2>My toolkit<span>.</span></h2>
    {skills.filter(group => group.skills.length > 0).map(group => <div className="tool-row" key={group.label}>
      <h3>{group.label}</h3>
      <div>{group.skills.map(skill => <span key={skill.name}><SkillIcon {...skill} />{skill.name}</span>)}</div>
    </div>)}
  </section>;
}
