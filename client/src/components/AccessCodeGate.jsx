import ThemeToggle from '../components/ThemeToggle';
import { useState, useEffect } from 'react';
import { ArrowLeft, ArrowRight, Eye, EyeOff, LockKeyhole } from 'lucide-react';
import { verifyAccessCode } from '../services/authService';
import api from '../services/api';
import MySpace from '../pages/MySpace';
import '../space.css';

export default function AccessCodeGate() {
  const [until, setUntil] = useState(0);
  const [error, setError] = useState('');
  const [visible, setVisible] = useState(false);
  const [busy, setBusy] = useState(false);

  function lock() {
    delete api.defaults.headers.common.Authorization;
    setUntil(0);
    setVisible(false);
  }

  useEffect(() => {
    if (!until) return;
    const timer = setTimeout(lock, until - Date.now());
    const interceptor = api.interceptors.response.use(undefined, error => {
      if (error.response?.status === 401) lock();
      return Promise.reject(error);
    });
    return () => {
      clearTimeout(timer);
      api.interceptors.response.eject(interceptor);
    };
  }, [until]);

  async function unlock(event) {
    event.preventDefault();
    const code = event.currentTarget.elements.code.value;
    setBusy(true);
    setError('');
    try {
      const session = await verifyAccessCode(code);
      if (!session.token || !(session.until > Date.now())) throw new Error('Check the portfolio API connection.');
      api.defaults.headers.common.Authorization = 'Bearer ' + session.token;
      setUntil(session.until);
    } catch (err) {
      setError(err.message || 'Unable to connect.');
    } finally {
      setBusy(false);
    }
  }

  function logout() {
    api.post('/auth/logout').catch(() => {});
    lock();
  }

  return <main className="space">
    {until ? <MySpace logout={logout} /> :
      <div className="gate">
        <form className="unlock" onSubmit={unlock}>
      <ThemeToggle />
          <div className="lockmark"><LockKeyhole size={26} /></div>
          <h1>MySpace<span>.</span></h1>
          <p>Enter your security code to manage your portfolio.</p>
          <label htmlFor="code">Security code</label>
          <div className="secret">
            <input id="code" name="code" type={visible ? 'text' : 'password'} required autoComplete="current-password" autoFocus />
            <button type="button" aria-label={visible ? 'Hide code' : 'Show code'} onClick={() => setVisible(!visible)}>
              {visible ? <EyeOff /> : <Eye />}
            </button>
          </div>
          {error && <p role="alert">{error}</p>}
          <button className="primary" disabled={busy}>{busy ? 'Checking...' : 'Unlock MySpace'} <ArrowRight /></button>
          <a href="/"><ArrowLeft /> Back to portfolio</a>
        </form>
      </div>}
  </main>;
}
