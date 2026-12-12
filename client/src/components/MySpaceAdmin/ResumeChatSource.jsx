import { useEffect, useState } from 'react';
import { Upload } from 'lucide-react';
import api from '../../services/api';

const sourcePath = '/resume-chat/source';

function sourceError(error, fallback) {
  if (error.response?.status === 404) {
    return 'The backend does not have the résumé chatbot route yet. Deploy or restart the updated backend.';
  }
  if (error.code === 'ECONNABORTED' || error.code === 'ETIMEDOUT') {
    return 'The backend took too long to respond. Try again in a moment.';
  }
  return error.response?.data?.message || fallback;
}

export default function ResumeChatSource() {
  const [text, setText] = useState('');
  const [saved, setSaved] = useState(null);
  const [configured, setConfigured] = useState(false);
  const [operation, setOperation] = useState(null);
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);
  const saving = operation === 'save' || operation === 'confirm';
  const hasChanges = text.trim() !== saved;
  const saveLabel = saving ? 'Saving…' : hasChanges ? 'Save chatbot source' : saved ? 'Source saved' : 'No changes to save';

  useEffect(() => {
    const request = new AbortController();
    api.get(sourcePath, { signal: request.signal, timeout: 10000 }).then(({ data }) => {
      if (request.signal.aborted) return;
      if (typeof data?.text !== 'string') throw new Error('Unexpected chatbot source response');
      setSaved(data.text);
      setText(data.text);
      setConfigured(data.configured);
    }).catch(error => {
      if (!request.signal.aborted) setError(sourceError(error, 'Could not load the chatbot source.'));
    });
    return () => request.abort();
  }, [attempt]);

  async function importPdf(event) {
    const file = event.target.files[0];
    event.target.value = '';
    if (!file) return;
    setOperation('import');
    setError('');
    setStatus('');
    try {
      const { readResumeText } = await import('../../data/readResumeText');
      setText(await readResumeText(file, AbortSignal.timeout(12000)));
      setStatus('PDF imported. Review the text before saving.');
    } catch (err) {
      setError(err.message || 'Could not read the PDF. Paste the résumé text instead.');
    } finally {
      setOperation(null);
    }
  }

  async function save(event) {
    event.preventDefault();
    const draft = text.trim();
    if (operation || saved === null || draft === saved) return;
    setOperation('save');
    setStatus('');
    setError('');

    function confirmSave() {
      setSaved(draft);
      setText(draft);
      setStatus(draft ? 'Chatbot source saved.' : 'Chatbot turned off.');
    }

    try {
      const { data } = await api.put(sourcePath, { text: draft }, {
        timeout: 10000,
        signal: AbortSignal.timeout(10000)
      });
      if (data?.text !== draft) throw new Error('Unexpected chatbot save response');
      confirmSave();
    } catch (err) {
      if (!err.response || err.response.status >= 500) {
        setOperation('confirm');
        const check = await api.get(sourcePath, {
          timeout: 4000,
          signal: AbortSignal.timeout(4000)
        }).catch(() => null);
        if (check?.data?.text === draft) {
          confirmSave();
          return;
        }
        setError('Could not confirm the save. Your draft is still here. Try saving again.');
      } else {
        setError(sourceError(err, 'Could not save the chatbot source. Your draft is still here.'));
      }
    } finally {
      setOperation(null);
    }
  }

  return <form onSubmit={save}>
    <fieldset disabled={operation !== null}>
      <div className="wide">
        <h2>Résumé chatbot</h2>
        <p>Import a PDF or paste résumé text you want visitors to see. Leave it blank and save to turn off the chatbot.</p>
        {saved !== null && !configured && <p>Add <code>GEMINI_API_KEY</code> to the backend environment to enable chat.</p>}
        {error && <p role="alert">{error}</p>}
        {status && <p role="status">{status}</p>}
        {operation && <p role="status">{{
          import: 'Reading résumé PDF…',
          save: 'Saving chatbot source…',
          confirm: 'Checking whether the save went through…'
        }[operation]}</p>}
      </div>
      {saved === null ? (error ? <button type="button" onClick={() => {
        setError('');
        setAttempt(previous => previous + 1);
      }}>Retry</button> : <p role="status">Loading chatbot source…</p>) : <>
        <label className="upload"><Upload aria-hidden="true" /> Import résumé PDF
          <input type="file" accept=".pdf,application/pdf" onChange={importPdf} />
        </label>
        <label className="wide">Résumé text
          <textarea rows={9} maxLength={18000} value={text} onChange={event => setText(event.target.value)} />
        </label>
        <div className="actions wide">
          <button type="submit" className="primary chatbot-source-save" disabled={!hasChanges} aria-busy={saving}>
            {saveLabel}
          </button>
        </div>
      </>}
    </fieldset>
  </form>;
}
