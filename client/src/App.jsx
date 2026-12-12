import { lazy, Suspense, useState, useEffect, useRef } from 'react';
import { BrowserRouter as Router, Routes, Route, useLocation } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';

import HomePage from './pages/HomePage';
import api from './services/api';
import './index.css';

const AccessCodeGate = lazy(() => import('./components/AccessCodeGate'));
const ResumePage = lazy(() => import('./pages/ResumePage'));
const visitActivityKey = 'portfolio:last-visit-activity';
const visitTimeout = 30 * 60 * 1000;

function TrackVisit() {
  const { pathname } = useLocation();
  const path = pathname.toLowerCase().replace(/\/+$/, '') || '/';
  const previousPath = useRef(null);
  const lastActivity = useRef(0);

  useEffect(() => {
    const firstRoute = previousPath.current === null;
    const pathChanged = previousPath.current !== path;
    previousPath.current = path;
    if (path !== '/' && path !== '/resume') return;

    function track(reloaded = false) {
      const now = Date.now();
      let previousActivity = lastActivity.current;
      lastActivity.current = now;
      try {
        previousActivity = Math.max(previousActivity, Number(localStorage.getItem(visitActivityKey)) || 0);
        localStorage.setItem(visitActivityKey, String(now));
      } catch {
        // In restricted browsers, keep activity for this page's lifetime.
      }
      if (!reloaded && now - previousActivity >= visitTimeout) {
        api.post('/analytics/visits', { path }).catch(() => {});
      }
    }

    if (pathChanged) {
      const navigation = performance.getEntriesByType('navigation')[0];
      track(firstRoute && navigation?.type === 'reload');
    }
    function onPageShow(event) {
      if (event.persisted) track();
    }
    window.addEventListener('pageshow', onPageShow);
    return () => window.removeEventListener('pageshow', onPageShow);
  }, [path]);

  return null;
}

const App = () => {
  const [activeSection, setActiveSection] = useState('home');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const heroRef = useRef(null);
  const aboutRef = useRef(null);
  const projectsRef = useRef(null);
  const skillsRef = useRef(null);
  const contactRef = useRef(null);

  // Scroll spy
  useEffect(() => {
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) setActiveSection(entry.target.id);
      });
    }, { rootMargin: '-15% 0px -70% 0px' });

    [heroRef, aboutRef, projectsRef, skillsRef, contactRef].forEach(r => {
      if (r.current) observer.observe(r.current);
    });
    return () => observer.disconnect();
  }, []);

  return (
    <Router>
      <TrackVisit />
      <Toaster
        position="top-right"
        toastOptions={{
          style: {
            background: '#1a1a1a',
            color: '#f0f0f0',
            border: '1px solid #2a2a2a',
            borderRadius: '10px',
            fontFamily: 'Syne, sans-serif',
            fontSize: '0.9rem'
          },
          success: { iconTheme: { primary: '#c8ff00', secondary: '#0e0e0e' } },
          error:   { iconTheme: { primary: '#ff4444', secondary: '#fff' } }
        }}
      />

      <Routes>
        <Route
          path="/"
          element={
            <HomePage
              activeSection={activeSection}
              mobileMenuOpen={mobileMenuOpen}
              setMobileMenuOpen={setMobileMenuOpen}

              heroRef={heroRef}
              aboutRef={aboutRef}
              projectsRef={projectsRef}
              skillsRef={skillsRef}
              contactRef={contactRef}
            />
          }
        />
        <Route path="/myspace" element={<Suspense fallback={null}><AccessCodeGate /></Suspense>} />
        <Route path="/resume" element={<Suspense fallback={<p>Loading resume…</p>}><ResumePage /></Suspense>} />
      </Routes>
    </Router>
  );
};

export default App;
