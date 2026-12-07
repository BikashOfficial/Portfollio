import ThemeToggle from '../components/ThemeToggle';
import { ArrowUpRight, Menu, X } from 'lucide-react';
import { usePortfolio } from '../data/portfolio';

export default function Navbar({ activeSection, mobileMenuOpen, setMobileMenuOpen }) {
  const { profile } = usePortfolio();
  const close = () => setMobileMenuOpen(false);
  return <header className="mast" onKeyDown={event => { if (event.key === 'Escape') close(); }}>
    <div className="wrap mast-inner">
      <a className="wordmark" href="#home" onClick={close}><span aria-hidden="true">✳</span>{profile.name.split(' ')[0]}.</a>
      <nav className={mobileMenuOpen ? 'open' : ''} id="site-links">
        {['Home', 'About', 'Projects', 'Skills'].map(label =>
          <a key={label} href={'#' + label.toLowerCase()} onClick={close}
            aria-current={activeSection === label.toLowerCase() ? 'location' : undefined}>{label}</a>)}
      </nav>
      <a className="pill ink" href="#contact" onClick={close}>Let’s talk <ArrowUpRight /></a>
      <ThemeToggle />
      <button className="toggle" aria-controls="site-links" aria-expanded={mobileMenuOpen}
        aria-label="Toggle navigation" onClick={() => setMobileMenuOpen(!mobileMenuOpen)}>{mobileMenuOpen ? <X /> : <Menu />}</button>
    </div>
  </header>;
}