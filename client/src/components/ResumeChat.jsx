import { useEffect, useId, useRef, useState } from 'react';
import { MessageCircle, Send, X } from 'lucide-react';
import api from '../services/api';
import './resume-chat.css';

const noAnswer = 'My résumé doesn’t cover that. Try asking about a specific project, skill, or my education.';

function ChatAnswer({ excerpts, sources, fallback }) {
  const expandedSources = sources?.filter(line => !excerpts.includes(line));
  return <div>
    <p className="resume-chat-source-label">{fallback ? 'Related résumé excerpts · Gemini unavailable' : 'From my résumé'}</p>
    <blockquote>
      {excerpts.length === 1 ? <p>{excerpts[0]}</p> : <ul>
        {excerpts.map((excerpt, index) => <li key={index}>{excerpt}</li>)}
      </ul>}
    </blockquote>
    {expandedSources?.length > 0 && <details className="resume-chat-sources">
      <summary>View full résumé lines</summary>
      {expandedSources.map(line => <p key={line}>{line}</p>)}
    </details>}
  </div>;
}

export default function ResumeChat() {
  const [availability, setAvailability] = useState('checking');
  const [open, setOpen] = useState(false);
  const [question, setQuestion] = useState('');
  const [turns, setTurns] = useState([]);
  const [pending, setPending] = useState(false);
  const panelId = useId();
  const launcher = useRef(null);
  const log = useRef(null);
  const request = useRef(null);
  const enabled = availability === 'ready';

  useEffect(() => {
    if (!open) return;
    const controller = new AbortController();
    api.get('/resume-chat/status', { signal: controller.signal }).then(({ data }) => {
      if (!controller.signal.aborted) setAvailability(data?.enabled === true ? 'ready' : 'unavailable');
    }).catch(() => {
      if (!controller.signal.aborted) setAvailability('unavailable');
    });
    return () => controller.abort();
  }, [open]);

  useEffect(() => () => request.current?.abort(), []);

  useEffect(() => {
    if (log.current) log.current.scrollTop = log.current.scrollHeight;
  }, [turns, open, pending]);

  function close() {
    setOpen(false);
    launcher.current?.focus();
  }

  async function ask(event) {
    event.preventDefault();
    const prompt = question.trim();
    if (!enabled || !prompt || request.current) return;
    const controller = new AbortController();
    request.current = controller;
    setQuestion('');
    setPending(true);
    setTurns(previous => [...previous, { question: prompt }]);
    const complete = answer => setTurns(previous => [
      ...previous.slice(0, -1), { question: prompt, ...answer }
    ]);
    try {
      const { data } = await api.post('/resume-chat', { question: prompt }, { signal: controller.signal });
      if (!Array.isArray(data.excerpts) || !data.excerpts.every(excerpt => typeof excerpt === 'string')) {
        throw new Error('Invalid résumé chat response');
      }
      const sources = Array.isArray(data.sources) ? data.sources.filter(line => typeof line === 'string') : undefined;
      if (!controller.signal.aborted) complete({
        message: typeof data.message === 'string' ? data.message : undefined,
        excerpts: data.excerpts, sources, fallback: data.fallback === true
      });
    } catch (error) {
      if (!controller.signal.aborted) complete({
        error: error.response?.data?.message || 'Résumé chat is unavailable. Try again shortly.'
      });
    } finally {
      if (request.current === controller) request.current = null;
      if (!controller.signal.aborted) setPending(false);
    }
  }

  return <div className="resume-chat" onKeyDown={event => {
    if (open && event.key === 'Escape') close();
  }}>
    <button type="button" className="resume-chat-launcher" ref={launcher} aria-expanded={open}
      aria-controls={open ? panelId : undefined} onClick={() => {
        if (open) return close();
        setAvailability('checking');
        setOpen(true);
      }}>
      <MessageCircle aria-hidden="true" /> Ask my résumé
    </button>
    {open && <section id={panelId} className="resume-chat-panel" aria-label="Résumé chat">
      <div className="resume-chat-heading">
        <h2>Résumé chat</h2>
        <button type="button" aria-label="Close résumé chat" onClick={close} autoFocus><X aria-hidden="true" /></button>
      </div>
      {!enabled && <p className="resume-chat-log" role="status">
        {availability === 'checking' ? 'Opening résumé chat…' : 'Résumé chat is unavailable right now.'}
      </p>}
      {enabled && <><div className="resume-chat-log" ref={log} role="log" aria-label="Conversation">
        {turns.length === 0 && <p>Ask about my experience, projects, skills, or education. Answers quote my résumé.</p>}
        {turns.map((turn, index) => <div className="resume-chat-turn" key={index}>
          <p className="resume-chat-question">{turn.question}</p>
          {turn.error && <p>{turn.error}</p>}
          {turn.message && <p>{turn.message}</p>}
          {turn.excerpts?.length > 0 && <ChatAnswer excerpts={turn.excerpts} sources={turn.sources} fallback={turn.fallback} />}
          {turn.excerpts?.length === 0 && !turn.message && <p>{noAnswer}</p>}
        </div>)}
        {pending && <p>Checking the résumé…</p>}
      </div>
      <form onSubmit={ask}>
        <input aria-label="Your résumé question" placeholder="Ask a question" maxLength={500}
          value={question} onChange={event => setQuestion(event.target.value)} />
        <button type="submit" aria-label="Send question" disabled={pending || !question.trim()}><Send aria-hidden="true" /></button>
      </form></>}
    </section>}
  </div>;
}
