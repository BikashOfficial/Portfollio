import { usePortfolio } from '../data/portfolio';
import { MapPin, GraduationCap, Code2 } from 'lucide-react';

export default function About({ aboutRef }) {
  const { profile } = usePortfolio();
  const highlights = [
    ['location', MapPin],
    ['education', GraduationCap],
    ['specialization', Code2]
  ].filter(([key]) => profile[key]?.trim());
  return <section className="wrap block split" id="about" ref={aboutRef}>
    <div><div className="kicker">About me</div><h2>Behind<br />the code<span>.</span></h2></div>
    <div><p className="bio">{profile.about}</p>
      {highlights.length > 0 && <div className="facts">
        {highlights.map(([key, Icon]) => <span key={key}><Icon aria-hidden="true" />{profile[key]}</span>)}
      </div>}
    </div>
  </section>;
}
