import { memo, useState, useEffect } from 'react';
import { defaults, loadPortfolio, PortfolioContext } from '../data/portfolio';
import '../portfolio.css';
import Navbar from '../components/Navbar';
import Hero from '../components/Hero';
import About from '../components/About';
import Projects from '../components/Projects';
import Skills from '../components/Skills';
import Contact from '../components/Contact';
import Footer from '../components/Footer';

const PortfolioBody = memo(function PortfolioBody({ heroRef, aboutRef, projectsRef, skillsRef, contactRef }) {
  return <>
    <main>
      <Hero heroRef={heroRef} />
      <About aboutRef={aboutRef} />
      <Projects projectsRef={projectsRef} />
      <Skills skillsRef={skillsRef} />
      <Contact contactRef={contactRef} />
    </main>
    <Footer />
  </>;
});

const HomePage = ({ activeSection, mobileMenuOpen, setMobileMenuOpen, ...sectionRefs }) => {
  const [content, setContent] = useState(defaults);
  useEffect(() => {
    let active = true;
    loadPortfolio().then(data => {
      if (active) {
        setContent(data);
        document.title = data.profile.name;
      }
    }).catch(() => {});
    return () => { active = false; };
  }, []);
  return (
  <PortfolioContext.Provider value={content}>
    <div className="folio">
    <Navbar activeSection={activeSection} mobileMenuOpen={mobileMenuOpen} setMobileMenuOpen={setMobileMenuOpen} />
    <PortfolioBody {...sectionRefs} />
    </div>
  </PortfolioContext.Provider>
);
};
export default HomePage;
