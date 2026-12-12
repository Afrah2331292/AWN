import { useState } from 'react';
import { ErrorBox } from './Shared';
import { MAX_GROUP_DESCRIPTION, MAX_GROUP_MEMBERS, MAX_GROUP_NAME } from '../groupPolicy';

// Create or edit a project group. `students` are the people the mentor can choose from.
export default function GroupForm({ students, initial, submitText, onSubmit, onCancel }) {
    const [name, setName] = useState(initial?.name || '');
    const [description, setDescription] = useState(initial?.description || '');
    const [picked, setPicked] = useState(() => new Set((initial?.members || []).map((m) => m.id)));
    const [busy, setBusy] = useState(false); const [error, setError] = useState(null);

    // Current members stay in the list even if their mentorship has finished
    const options = [...new Map([...(initial?.members || []), ...students].map((s) => [s.id, s])).values()];
    const toggle = (id) => setPicked((set) => { const next = new Set(set); next.has(id) ? next.delete(id) : next.add(id); return next; });

    const submit = async (e) => {
        e.preventDefault(); setBusy(true); setError(null);
        try { await onSubmit({ name, description, members: options.filter((s) => picked.has(s.id)) }); }
        catch (err) { setError(err); } finally { setBusy(false); }
    };

    return (
        <form className="group-form" onSubmit={submit} noValidate>
            <label>Group name<input maxLength={MAX_GROUP_NAME} value={name} disabled={busy} onChange={(e) => setName(e.target.value)} placeholder="Graduation project team" /></label>
            <label>Project description (optional)
                <textarea rows={3} maxLength={MAX_GROUP_DESCRIPTION} value={description} disabled={busy} onChange={(e) => setDescription(e.target.value)} placeholder="What is the project and what should the team deliver?" />
            </label>
            <fieldset className="group-members">
                <legend>Students ({picked.size}/{MAX_GROUP_MEMBERS})</legend>
                {!options.length && <p className="muted small">You have no accepted students yet. Accept a request first, then you can add the student to a group.</p>}
                {options.map((s) => (
                    <label className="check" key={s.id}>
                        <input type="checkbox" checked={picked.has(s.id)} disabled={busy} onChange={() => toggle(s.id)} /> {s.name}
                    </label>))}
            </fieldset>
            <ErrorBox error={error} />
            <div className="between">
                <button className="btn" disabled={busy}>{busy ? 'Saving…' : submitText}</button>
                <button type="button" className="ghost" disabled={busy} onClick={onCancel}>Cancel</button>
            </div>
        </form>
    );
}