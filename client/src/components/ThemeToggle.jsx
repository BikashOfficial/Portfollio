import { useEffect, useState } from 'react';
import { Moon, Sun } from 'lucide-react';
import '../theme.css';

export default function ThemeToggle() {
  const [night, setNight] = useState(() => document.documentElement.dataset.theme === 'night');
  useEffect(() => {
    function sync(event) {
      if (event.key === 'portfolio-theme') {
        document.documentElement.dataset.theme = event.newValue || 'day';
        setNight(event.newValue === 'night');
      }
    }
    window.addEventListener('storage', sync);
    return () => window.removeEventListener('storage', sync);
  }, []);

  function toggle() {
    const theme = night ? 'day' : 'night';
    document.documentElement.dataset.theme = theme;
    setNight(!night);
    try { localStorage.setItem('portfolio-theme', theme); } catch { /* Storage may be disabled. */ }
  }

  const label = night ? 'Switch to day theme' : 'Switch to night theme';
  return <button type="button" className="theme-switch" onClick={toggle} title={label} aria-label={label}>
    {night ? <Sun /> : <Moon />}
    <span>{night ? 'Day' : 'Night'}</span>
  </button>;
}
