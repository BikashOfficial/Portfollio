import { usePortfolio } from '../data/portfolio';
import { MapPin, GraduationCap, Code2 } from 'lucide-react';

export default function About({ aboutRef }) {
  const { profile } = usePortfolio();
  return <section className="wrap block split" id="about" ref={aboutRef}>
    <div><div className="kicker">About me</div><h2>Behind<br />the code<span>.</span></h2></div>
    <div><p className="bio">{profile.about}</p>
      <div className="facts">
        <span><MapPin />Odisha, India</span><span><GraduationCap />B.Tech CSE · 2025</span><span><Code2 />MERN stack</span>
      </div>
    </div>
  </section>;
}