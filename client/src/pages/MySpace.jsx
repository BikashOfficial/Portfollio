import ThemeToggle from '../components/ThemeToggle';
import { useEffect, useRef, useState } from 'react';
import { ArrowUpRight, GripVertical, Layers, LogOut, Pencil, Plus, Trash2, Upload, UserRound, Folders } from 'lucide-react';
import toast from 'react-hot-toast';
import { cachePortfolio, loadPortfolio } from '../data/portfolio';
import { uploadProjectImage } from '../services/projectService';
import api from '../services/api';
import SkillIcon, { skillImage } from '../components/SkillIcon';
import SectionJsonEditor from '../components/MySpaceAdmin/SectionJsonEditor';

function SkillRow({ skill, index }) {
  const [name, setName] = useState(skill.name);
  const [icon, setIcon] = useState(skillImage(skill.icon));
  return <div className="skill">
    <SkillIcon name={name} icon={icon} />
    <div>
      <input name="skill" aria-label="Skill name" value={name} onChange={e => setName(e.target.value)}
        placeholder="Add skill" maxLength={50} />
      <input name={'icon' + index} type="url" pattern="[Hh][Tt][Tt][Pp][Ss]?://.+" maxLength={512}
        aria-label={'Icon image URL for ' + (name || 'new skill')} value={icon} onChange={e => setIcon(e.target.value)}
        placeholder="Icon image URL (optional)" />
    </div>
  </div>;
}

const blank = { title: '', desc: '', tech: [], img: '', demo: '', github: '', accent: '#c8ff00', emoji: '' };
const blankSkill = { name: '', icon: '' };

function readSkills(form) {
  const fields = new FormData(form);
  return fields.getAll('skill').map((name, index) => ({
    name: name.trim(), icon: fields.get('icon' + index).trim()
  })).filter(skill => skill.name);
}

export default function MySpace({ logout }) {
  const [data, setData] = useState(null);
  const [tab, setTab] = useState('Projects');
  const [editing, setEditing] = useState(null);
  const [draft, setDraft] = useState({});
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(null);
  const [error, setError] = useState('');
  const [addingSection, setAddingSection] = useState(false);
  const [drag, setDrag] = useState(null);
  const pointer = useRef(null);

  useEffect(() => {
    loadPortfolio().then(setData).catch(() => setError('Could not load the portfolio. Check your API connection.'));
  }, []);

  function changeTab(name) {
    setTab(name);
    setEditing(null);
    setAddingSection(false);
    setDraft(name === 'Profile' ? data.profile : {});
    setError('');
  }

  function edit(index) {
    const project = data.projects[index] || blank;
    setDraft({ ...project, tech: project.tech.join(', '), demo: project.demo === '#' ? '' : project.demo });
    setEditing(index);
    setError('');
    window.scrollTo(0, 0);
  }

  async function save(changes) {
    setBusy(true);
    setError('');
    try {
      const response = await api.put('/portfolio', { ...data, ...changes });
      const saved = response.data.portfolio;
      cachePortfolio(saved);
      setData(saved);
      setEditing(null);
      setDraft(saved.profile);
      toast.success('Portfolio updated');
      return true;
    } catch (err) {
      setError(err.response?.data?.message || 'Could not save. Check your connection and retry.');
    } finally {
      setBusy(false);
    }
  }

  function moveProject(from, to) {
    if (from === to || to < 0 || to >= data.projects.length) return;
    const projects = [...data.projects];
    const [project] = projects.splice(from, 1);
    projects.splice(to, 0, project);
    save({ projects });
  }

  function projectAt(x, y) {
    const row = document.elementFromPoint(x, y)?.closest('[data-project-index]');
    return row ? Number(row.dataset.projectIndex) : null;
  }

  function startDrag(event, from) {
    if (event.button !== 0 || pointer.current) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    pointer.current = event.pointerId;
    setDrag({ from, to: from });
  }

  function trackDrag(event) {
    if (pointer.current !== event.pointerId) return;
    const { clientX, clientY } = event;
    if (clientY < 64) window.scrollBy({ top: -22, behavior: 'instant' });
    if (clientY > window.innerHeight - 64) window.scrollBy({ top: 22, behavior: 'instant' });
    const to = projectAt(clientX, clientY);
    setDrag(current => current && { ...current, to });
  }

  function finishDrag(event, from) {
    if (pointer.current !== event.pointerId) return;
    const to = projectAt(event.clientX, event.clientY);
    cancelDrag();
    if (to !== null) moveProject(from, to);
  }

  function cancelDrag() {
    pointer.current = null;
    setDrag(null);
  }

  async function addSection(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const { label, color } = Object.fromEntries(new FormData(form));
    const name = label.trim();
    if (!name) return setError('Enter a section name.');
    if (data.skills.some(group => group.label.toLowerCase() === name.toLowerCase())) {
      return setError('A section with that name already exists.');
    }
    const skills = readSkills(form);
    if (!skills.length) return setError('Add at least one skill to the new section.');
    if (await save({ skills: [...data.skills, { label: name, color, skills }] })) setAddingSection(false);
  }

  function submit(event) {
    event.preventDefault();
    if (tab === 'Profile') return save({ profile: draft });
    const tech = draft.tech.split(',').map(item => item.trim()).filter(Boolean);
    if (!tech.length) return setError('Enter at least one technology.');
    const projects = [...data.projects];
    projects[editing] = { ...draft, tech };
    save({ projects });
  }

  async function upload(event, key) {
    const file = event.target.files[0];
    if (!file) return;
    event.target.value = '';
    const isResume = key === 'resumePdf';
    if (file.size > (isResume ? 4194304 : 5242880)) {
      return setError(isResume ? 'Choose a PDF up to 4 MB.' : 'Choose an image up to 5 MB.');
    }
    setUploading(key);
    setBusy(true);
    setError('');
    try {
      if (isResume) {
        const body = new FormData();
        body.append('resume', file);
        const { data: uploaded } = await api.post('/upload-resume', body, { timeout: 90000 });
        setDraft(current => ({ ...current, resumePdf: uploaded.url }));
      } else {
        const result = await uploadProjectImage(file, key === 'photo' ? 'profile' : 'projects');
        setDraft(current => ({ ...current, [key]: result.data.url }));
      }
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Upload failed. Check Cloudinary and try again.');
    } finally {
      setUploading(null);
      setBusy(false);
    }
  }

  function field(key, label, type = 'text', optional = false) {
    const props = {
      value: draft[key] || '', required: !optional,
      onChange: event => setDraft({ ...draft, [key]: event.target.value }),
      maxLength: ({ name: 80, title: 100, desc: 500, emoji: 32, location: 100, education: 100, specialization: 100 })[key] || 2000
    };
    return <label className={type === 'area' ? 'wide' : ''}>{label}
      {type === 'area' ? <textarea {...props} rows={key === 'about' ? 6 : 3} /> : <input {...props} type={type} />}
    </label>;
  }

  function imageField(key) {
    return <div className="media wide">
      {draft[key] && <img src={draft[key]} alt="Preview" />}
      {field(key, 'Image URL', draft[key] === '/h.jpg' ? 'text' : 'url')}
      <label className="upload"><Upload /><span role="status">
        {uploading === key ? 'Uploading…' : key === 'img' ? 'Upload project image' : 'Upload profile image'}
      </span>
        <input type="file" accept="image/jpeg,image/png,image/webp,image/gif" onChange={event => upload(event, key)} />
      </label>
    </div>;
  }

  if (!data) return <div className="gate"><div>{error || 'Loading portfolio…'}
    {error && <button onClick={() => location.reload()}>Retry</button>}</div></div>;

  const profile = tab === 'Profile';
  const creating = editing === data.projects.length;
  return <div className="studio">
    <header><strong>MySpace<span>.</span></strong>
      <ThemeToggle />
      <a href="/" target="_blank" rel="noreferrer">View portfolio <ArrowUpRight /></a>
      <button disabled={busy} onClick={logout}><LogOut /> Sign out</button>
    </header>
    <div className="layout">
      <aside>
        <div className="identity"><img src={data.profile.photo} alt="" /><b>{data.profile.name}</b></div>
        <nav>{[['Projects', Folders], ['Profile', UserRound], ['Skills', Layers]].map(([name, Icon]) =>
          <button key={name} disabled={busy} aria-pressed={tab === name} onClick={() => changeTab(name)}><Icon />{name}</button>)}</nav>
      </aside>
      <section>
        <div className="heading">
          <h1>{editing === null ? tab : creating ? 'New project' : 'Edit project'}</h1>
          {tab === 'Projects' && editing === null && <button className="primary" disabled={busy} onClick={() => edit(data.projects.length)}><Plus />Add project</button>}
          {tab === 'Skills' && !addingSection && <button className="primary" disabled={busy} onClick={() => { setError(''); setAddingSection(true); }}><Plus />Add section</button>}
        </div>
        {error && <p role="alert">{error}</p>}
        {((tab === 'Projects' && editing === null) || tab === 'Skills') && <SectionJsonEditor
          key={tab} section={tab.toLowerCase()} entries={data[tab.toLowerCase()]}
          revision={data.revision} busy={busy} onSave={save} />}
        {tab === 'Projects' && editing === null && <div className="collection">
          {!data.projects.length && <p>Add your first project to the portfolio.</p>}
          {data.projects.length > 1 && <p className="sort-hint">Drag a handle to reorder. With a keyboard, focus a handle and use the arrow keys.</p>}
          {data.projects.map((project, index) => <article key={project._id || index}
            data-project-index={index} data-dragging={drag?.from === index}
            data-drop={drag?.to === index && drag.from !== index ? (drag.from < index ? 'after' : 'before') : undefined}>
            <button type="button" className="drag-handle" disabled={busy || data.projects.length < 2}
              aria-label={'Reorder ' + project.title} onPointerDown={event => startDrag(event, index)}
              onPointerMove={trackDrag} onPointerUp={event => finishDrag(event, index)}
              onPointerCancel={cancelDrag} onLostPointerCapture={cancelDrag}
              onKeyDown={event => {
                if (!['ArrowUp', 'ArrowDown'].includes(event.key)) return;
                event.preventDefault();
                if (!drag) moveProject(index, index + (event.key === 'ArrowUp' ? -1 : 1));
              }}><GripVertical /></button>
            <img src={project.img} alt="" />
            <div><h2>{project.title}</h2><p>{project.tech.join(' · ')}</p></div>
            <button disabled={busy} aria-label={'Edit ' + project.title} onClick={() => edit(index)}><Pencil /></button>
            <button className="danger" disabled={busy} aria-label={'Delete ' + project.title} onClick={() => {
              if (window.confirm('Delete “' + project.title + '” from the public portfolio?')) {
                save({ projects: data.projects.filter((_, i) => i !== index) });
              }
            }}><Trash2 /></button>
          </article>)}
        </div>}
        {(profile || editing !== null) && <form onSubmit={submit}>
          <fieldset disabled={busy}>
            {profile ? <>
              {imageField('photo')}
              {field('name', 'Full name')}
              {field('roles', 'Roles, separated by commas')}
              {field('intro', 'Introduction', 'area')}
              {field('about', 'About me', 'area')}
              <div className="wide">
                <h2>About highlights</h2>
                <p>Leave a field blank to hide it from your public About section.</p>
              </div>
              {field('location', 'Location', 'text', true)}
              {field('education', 'Education', 'text', true)}
              {field('specialization', 'Specialization', 'text', true)}
              {field('email', 'Email', 'email')}
              {field('phone', 'Phone', 'tel')}
              {field('github', 'GitHub URL', 'url')}
              {field('linkedin', 'LinkedIn URL', 'url')}
              {field('resume', 'Resume link (optional)', 'url', true)}
              <div className="wide resume-settings">
                <label className="upload"><Upload /><span role="status">
                  {uploading === 'resumePdf' ? 'Uploading…' : draft.resumePdf ? 'Replace resume PDF' : 'Upload resume PDF'}
                </span>
                  <input type="file" accept="application/pdf,.pdf" onChange={event => upload(event, 'resumePdf')} />
                </label>
                <p>PDF up to 4 MB. Save changes to publish it.</p>
                {draft.resumePdf && <div className="resume-actions">
                  <a href={draft.resumePdf} target="_blank" rel="noreferrer">Preview PDF <ArrowUpRight /></a>
                  <button type="button" onClick={() => setDraft({ ...draft, resumePdf: '' })}>Remove PDF</button>
                </div>}
                {draft.resume && draft.resumePdf && <label>Resume button opens
                  <select value={draft.resumeSource || 'link'} onChange={event => setDraft({ ...draft, resumeSource: event.target.value })}>
                    <option value="link">Resume link</option>
                    <option value="pdf">Uploaded PDF</option>
                  </select>
                </label>}
              </div>
            </> : <>
              {imageField('img')}
              {field('title', 'Project name')}
              {field('tech', 'Technologies, separated by commas')}
              {field('desc', 'Description', 'area')}
              {field('demo', 'Live URL (optional)', 'url', true)}
              {field('github', 'Repository URL (optional)', 'url', true)}
              {field('accent', 'Accent color', 'color')}
              {field('emoji', 'Emoji (optional)', 'text', true)}
            </>}
            <div className="actions wide">
              <button type="button" onClick={() => changeTab('Projects')}>Cancel</button>
              <button className="primary">{busy ? 'Working…' : creating ? 'Publish project' : 'Save changes'}</button>
            </div>
          </fieldset>
        </form>}
        {tab === 'Skills' && addingSection && <form onSubmit={addSection}>
          <fieldset disabled={busy}>
            <h2 className="wide">New skill section</h2>
            <label>Section name<input name="label" maxLength={50} required autoFocus /></label>
            <label>Accent color<input name="color" type="color" defaultValue="#fa502d" /></label>
            <div className="wide"><SkillRow skill={blankSkill} index={0} /></div>
            <div className="actions wide">
              <button type="button" onClick={() => { setAddingSection(false); setError(''); }}>Cancel</button>
              <button className="primary">Create section</button>
            </div>
          </fieldset>
        </form>}
        {tab === 'Skills' && data.skills.map((group, index) =>
          <form key={group._id || group.label} onSubmit={event => {
            event.preventDefault();
            const skills = readSkills(event.currentTarget);
            if (!skills.length) return setError('Keep at least one skill per group.');
            save({ skills: data.skills.map((item, i) => i === index ? { ...item, skills } : item) });
          }}>
            <fieldset disabled={busy}>
              <div className="wide">
                <h2>{group.label}</h2>
                <p>Paste a direct image URL or leave it blank for the automatic icon.</p>
              </div>
              {[...group.skills, blankSkill].map((skill, i) =>
                <SkillRow key={i + skill.name} skill={skill} index={i} />)}
              <div className="actions wide"><p>Clear a name to remove it.</p><button className="primary">Save {group.label}</button></div>
            </fieldset>
          </form>)}
      </section>
    </div>
  </div>;
}
