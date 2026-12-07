import { useId, useMemo, useRef, useState } from 'react';
import { Braces, Copy, Upload } from 'lucide-react';
import { uploadProjectImage } from '../../services/projectService';

const isObject = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const isText = (value, limit) => typeof value === 'string' && Boolean(value.trim()) && value.length <= limit;
const isUrl = value => typeof value === 'string' && /^https?:\/\//i.test(value) && URL.canParse(value);
const isOptionalUrl = value => value === undefined || value === '' || value === '#' || isUrl(value);
const isOptionalColor = value => value === undefined ||
  (typeof value === 'string' && /^#(?:[\da-f]{3}|[\da-f]{6})$/i.test(value));

function highlightJson(text) {
  const tokens = /("(?:\\.|[^"\\\n])*")(?:(\s*:))?|(-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?)|\b(true|false|null)\b|([{}\[\],:])/g;
  const content = [];
  let offset = 0;
  for (const match of text.matchAll(tokens)) {
    const [token, string, property, number, literal] = match;
    const kind = property ? 'key' : string ? 'string' : number ? 'number' : literal ? 'literal' : 'punctuation';
    content.push(text.slice(offset, match.index));
    content.push(<span key={match.index} className={'json-' + kind}>{property ? string : token}</span>);
    if (property) content.push(property);
    offset = match.index + token.length;
  }
  content.push(text.slice(offset));
  return content;
}

function readSection(text, section) {
  const input = JSON.parse(text.replace(/^\uFEFF/, ''));
  const entries = Array.isArray(input) ? input : input?.[section];
  if (!Array.isArray(entries)) throw new Error('Use a JSON array or an object with a "' + section + '" array.');
  entries.forEach((entry, index) => {
    const check = (valid, message) => {
      if (!valid) throw new Error('Item ' + (index + 1) + ': ' + message);
    };
    check(isObject(entry), 'each item must be an object.');
    if (section === 'projects') {
      check(isText(entry.title, 100), 'enter a title up to 100 characters.');
      check(isText(entry.desc, 500), 'enter a description up to 500 characters.');
      check(Array.isArray(entry.tech) && entry.tech.length > 0 && entry.tech.every(tag => isText(tag, Infinity)),
        'tech must contain at least one non-empty technology name.');
      check(isUrl(entry.img), 'img must be an HTTP or HTTPS URL.');
      check(isOptionalUrl(entry.demo) && isOptionalUrl(entry.github), 'demo and github must be valid HTTP or HTTPS links, blank, or #.');
      check(isOptionalColor(entry.accent), 'accent must be a hex color.');
      check(entry.emoji === undefined || (typeof entry.emoji === 'string' && entry.emoji.length <= 32),
        'emoji must be text up to 32 characters.');
    } else {
      check(isText(entry.label, 50), 'enter a group label up to 50 characters.');
      check(isOptionalColor(entry.color), 'color must be a hex color.');
      check(Array.isArray(entry.skills) && entry.skills.length > 0, 'add at least one skill.');
      entry.skills.forEach((skill, skillIndex) => {
        check(isObject(skill) && isText(skill.name, 50), 'skill ' + (skillIndex + 1) + ' needs a name up to 50 characters.');
        check(skill.icon === undefined || (typeof skill.icon === 'string' && skill.icon.length <= 512),
          'skill ' + (skillIndex + 1) + ' needs an icon value up to 512 characters.');
      });
    }
  });
  return entries;
}

export default function SectionJsonEditor({ section, entries, revision, busy, onSave }) {
  const [draft, setDraft] = useState(null);
  const [preview, setPreview] = useState(null);
  const [error, setError] = useState('');
  const [reading, setReading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [projectIndex, setProjectIndex] = useState('');
  const [copyStatus, setCopyStatus] = useState('');
  const editor = useRef(null);
  const backdrop = useRef(null);
  const editorId = useId();
  const savedText = useMemo(() => JSON.stringify(entries, null, 2), [entries]);
  const text = draft?.text ?? savedText;
  const highlighted = useMemo(() => highlightJson(text), [text]);
  const stale = draft && draft.revision !== revision;
  const imageProjects = useMemo(() => {
    if (section !== 'projects') return null;
    try {
      const parsed = JSON.parse(text.replace(/^\uFEFF/, ''));
      const projects = Array.isArray(parsed) ? parsed : parsed?.projects;
      if (Array.isArray(projects) && projects.every(isObject)) return { parsed, projects };
    } catch {
      // An incomplete draft can still be edited before adding an image.
    }
    return null;
  }, [section, text]);
  const disabled = busy || reading || uploading;
  const itemLabel = section === 'projects' ? 'projects' : 'skill groups';

  function edit(value) {
    setDraft({ text: value, revision: draft?.revision ?? revision });
    setPreview(null);
    setError('');
    setCopyStatus('');
  }

  async function copyJson() {
    try {
      await navigator.clipboard.writeText(text);
      setCopyStatus('JSON copied.');
    } catch {
      editor.current?.focus();
      editor.current?.select();
      setCopyStatus('Clipboard unavailable. Copy the selected JSON manually.');
    }
  }

  async function loadFile(event) {
    const file = event.target.files[0];
    event.target.value = '';
    if (!file) return;
    setReading(true);
    try {
      edit(await file.text());
    } catch {
      setError('Could not read that JSON file.');
    } finally {
      setReading(false);
    }
  }

  async function uploadImage(event) {
    const file = event.target.files[0];
    event.target.value = '';
    if (!file || projectIndex === '' || !imageProjects?.projects[projectIndex]) return;
    if (file.size > 5242880) return setError('Choose an image up to 5 MB.');
    setUploading(true);
    setError('');
    setPreview(null);
    try {
      const result = await uploadProjectImage(file);
      const { parsed, projects } = imageProjects;
      const updated = projects.map((project, index) =>
        index === Number(projectIndex) ? { ...project, img: result.data.url } : project);
      edit(JSON.stringify(Array.isArray(parsed) ? updated : { ...parsed, projects: updated }, null, 2));
    } catch (err) {
      setError(err.message || 'Could not upload the project image.');
    } finally {
      setUploading(false);
    }
  }

  function review() {
    setPreview(null);
    try {
      setPreview(readSection(text, section));
      setError('');
    } catch (err) {
      setError(err.message);
    }
  }

  return <details className="section-json">
    <summary><Braces size={19} /> JSON editor <small>{entries.length} {itemLabel}</small></summary>
    <div className="json-content">
      <div className="json-toolbar">
        <label className="upload"><Upload /><span role="status">{reading ? 'Loading JSON…' : 'Upload JSON'}</span>
          <input type="file" accept=".json,application/json" disabled={disabled} onChange={loadFile} />
        </label>
        <button type="button" className="json-copy" disabled={disabled} onClick={copyJson}><Copy /> Copy JSON</button>
        {copyStatus && <p role="status">{copyStatus}</p>}
      </div>
      {imageProjects?.projects.length > 0 && <div className="json-toolbar json-image-upload">
        <label>Project image
          <select value={projectIndex} disabled={disabled || stale} onChange={event => setProjectIndex(event.target.value)}>
            <option value="">Choose a project</option>
            {imageProjects.projects.map((project, index) =>
              <option key={index} value={index}>{project.title || 'Project ' + (index + 1)}</option>)}
          </select>
        </label>
        <label className="upload"><Upload /><span role="status">{uploading ? 'Uploading…' : 'Upload project image'}</span>
          <input type="file" accept="image/jpeg,image/png,image/webp,image/gif"
            disabled={disabled || stale || !imageProjects.projects[projectIndex]} onChange={uploadImage} />
        </label>
      </div>}
      <div className="json-input">
        <label htmlFor={editorId}>JSON for {itemLabel}</label>
        <div className="json-code-frame">
          <pre ref={backdrop} aria-hidden="true">{highlighted}{'\n'}</pre>
          <textarea className="json-editor-input" ref={editor} id={editorId} rows={12} wrap="off" spellCheck={false} autoCapitalize="off"
            disabled={disabled} value={text} onChange={event => edit(event.target.value)}
            onScroll={event => {
              backdrop.current.scrollTop = event.currentTarget.scrollTop;
              backdrop.current.scrollLeft = event.currentTarget.scrollLeft;
            }} />
        </div>
      </div>
      {error && <p role="alert">{error}</p>}
      {stale && <p role="alert">This section was edited after you opened the draft. Reset to the saved data before trying again.</p>}
      <div className="json-actions">
        <button type="button" disabled={disabled || !draft} onClick={() => {
          setDraft(null);
          setPreview(null);
          setError('');
          setCopyStatus('');
        }}>Reset to saved</button>
        <button type="button" className="primary" disabled={disabled || stale || !draft} onClick={review}>Review changes</button>
      </div>
      {preview && !stale && <div className="json-preview">
        <p>Replace {entries.length} saved {itemLabel} with {preview.length} {itemLabel} in the order below.</p>
        {preview.length > 0 ? <ol>{preview.map((item, index) =>
          <li key={index}>{section === 'projects' ? item.title : item.label + ' (' + item.skills.length + ' skills)'}</li>
        )}</ol> : <p>This will remove every item from the public section.</p>}
        {preview.length > 0 && <details>
          <summary>View validated JSON</summary>
          <pre tabIndex={0}>{highlightJson(JSON.stringify(preview, null, 2))}</pre>
        </details>}
        <div className="json-actions">
          <button type="button" disabled={disabled} onClick={() => setPreview(null)}>Back to editor</button>
          <button type="button" className="primary" disabled={disabled} onClick={async () => {
            if (await onSave({ [section]: preview })) {
              setDraft(null);
              setPreview(null);
            }
          }}>Replace {itemLabel}</button>
        </div>
      </div>}
    </div>
  </details>;
}
