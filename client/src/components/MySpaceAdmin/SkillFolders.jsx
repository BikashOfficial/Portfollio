import { useState } from 'react';
import { ArrowLeft, Folder, Pencil, Plus, Trash2 } from 'lucide-react';
import SkillIcon, { skillImage } from '../SkillIcon';
import SectionJsonEditor from './SectionJsonEditor';

const defaultColor = '#fa502d';

export default function SkillFolders({ groups, revision, busy, onSave, onError }) {
  const [folder, setFolder] = useState(null);
  const [editor, setEditor] = useState(null);
  const group = groups[folder];

  function showEditor(next) {
    onError('');
    setEditor(next);
  }

  function openFolder(index) {
    onError('');
    setFolder(index);
  }

  function saveGroup(index, updated) {
    const nextGroups = [...groups];
    nextGroups[index] = updated;
    return onSave({ skills: nextGroups });
  }

  async function submitGroup(event) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    const label = fields.get('label').trim();
    if (!label) return onError('Enter a section name.');

    const index = editor.index ?? groups.length;
    if (groups.some((item, position) => position !== index && item.label.toLowerCase() === label.toLowerCase())) {
      return onError('A section with that name already exists.');
    }
    const saved = await saveGroup(index, {
      skills: [], ...groups[index], label, color: fields.get('color')
    });
    if (saved) {
      if (editor.index === null) openFolder(index);
      setEditor(null);
    }
  }

  async function submitSkill(event) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    const name = fields.get('name').trim();
    if (!name) return onError('Enter a skill name.');

    const skills = [...group.skills];
    const index = editor.index ?? skills.length;
    const existing = skills[index];
    const url = fields.get('icon').trim();
    const icon = url || (skillImage(existing?.icon) ? '' : existing?.icon ?? '');
    skills[index] = { ...existing, name, icon };
    if (await saveGroup(folder, { ...group, skills })) setEditor(null);
  }

  function deleteGroup(index) {
    if (window.confirm('Delete “' + groups[index].label + '” and all its skills?')) {
      onSave({ skills: groups.filter((_, position) => position !== index) });
    }
  }

  function deleteSkill(index) {
    if (window.confirm('Delete “' + group.skills[index].name + '” from this section?')) {
      saveGroup(folder, { ...group, skills: group.skills.filter((_, position) => position !== index) });
    }
  }

  if (editor?.type === 'group') {
    const existing = groups[editor.index];
    const color = existing?.color ?? defaultColor;
    const fullColor = color.length === 4 ? color.replace(/[\da-f]/gi, digit => digit + digit) : color;
    return <form onSubmit={submitGroup}>
      <fieldset disabled={busy}>
        <h2 className="wide">{existing ? 'Edit section' : 'New skill section'}</h2>
        <label>Section name<input name="label" maxLength={50} defaultValue={existing?.label} required autoFocus /></label>
        <label>Accent color<input name="color" type="color" defaultValue={fullColor} /></label>
        <div className="actions wide">
          <button type="button" onClick={() => showEditor(null)}>Cancel</button>
          <button className="primary">{existing ? 'Save section' : 'Create section'}</button>
        </div>
      </fieldset>
    </form>;
  }

  if (group) {
    const skill = editor ? group.skills[editor.index] : null;
    return <>
      <div className="skill-folder-toolbar">
        <button type="button" disabled={busy} onClick={() => { showEditor(null); openFolder(null); }}>
          <ArrowLeft aria-hidden="true" /> Back to skill folders
        </button>
        {!editor && <button type="button" className="primary" disabled={busy}
          onClick={() => showEditor({ type: 'skill', index: null })}><Plus aria-hidden="true" /> Add skill</button>}
      </div>
      <h2 className="skill-folder-title">{group.label}</h2>
      {editor ? <form onSubmit={submitSkill}>
        <fieldset disabled={busy}>
          <h3 className="wide">{skill ? 'Edit skill' : 'New skill'}</h3>
          <label>Skill name<input name="name" maxLength={50} defaultValue={skill?.name} required autoFocus /></label>
          <label>Icon image URL (optional)
            <input name="icon" type="url" pattern="[Hh][Tt][Tt][Pp][Ss]?://.+" maxLength={512}
              defaultValue={skillImage(skill?.icon)} placeholder="https://…" />
          </label>
          <div className="actions wide">
            <button type="button" onClick={() => showEditor(null)}>Cancel</button>
            <button className="primary">{skill ? 'Save skill' : 'Add skill'}</button>
          </div>
        </fieldset>
      </form> : group.skills.length > 0 ? <ul className="collection skill-folder-list">
        {group.skills.map((item, index) => <li key={item._id ?? index}>
          <div className="skill"><SkillIcon {...item} /><span>{item.name}</span></div>
          <button type="button" disabled={busy} aria-label={'Edit ' + item.name}
            onClick={() => showEditor({ type: 'skill', index })}><Pencil aria-hidden="true" /></button>
          <button type="button" className="danger" disabled={busy} aria-label={'Delete ' + item.name}
            onClick={() => deleteSkill(index)}><Trash2 aria-hidden="true" /></button>
        </li>)}
      </ul> : <p>This section has no skills yet.</p>}
    </>;
  }

  return <>
    <div className="skill-folder-toolbar">
      <button type="button" className="primary" disabled={busy}
        onClick={() => showEditor({ type: 'group', index: null })}><Plus aria-hidden="true" /> Add section</button>
    </div>
    {groups.length === 0 && <p>No skill sections yet.</p>}
    <ul className="skill-folder-grid" aria-label="Skill sections">
      {groups.map((item, index) => <li key={item._id ?? index} className="collection">
        <button type="button" className="skill-folder-open" disabled={busy} onClick={() => openFolder(index)}>
          <span className="skill-folder-icon" style={{ backgroundColor: item.color ?? defaultColor }}><Folder aria-hidden="true" /></span>
          <span><b>{item.label}</b><small>{item.skills.length} {item.skills.length === 1 ? 'skill' : 'skills'}</small></span>
        </button>
        <div className="skill-folder-actions">
          <button type="button" disabled={busy} aria-label={'Edit section ' + item.label}
            onClick={() => showEditor({ type: 'group', index })}><Pencil aria-hidden="true" /></button>
          <button type="button" className="danger" disabled={busy} aria-label={'Delete section ' + item.label}
            onClick={() => deleteGroup(index)}><Trash2 aria-hidden="true" /></button>
        </div>
      </li>)}
    </ul>
    <SectionJsonEditor section="skills" entries={groups} revision={revision} busy={busy} onSave={onSave} />
  </>;
}
