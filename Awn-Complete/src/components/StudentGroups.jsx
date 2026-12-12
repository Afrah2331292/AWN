import { Link } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { listRequests, subscribeMentors, saveProfile, saveTracking, cancelRequest, MAX_ACTIONS } from '../services/db';
import { recommendMentors, suggestFormat } from '../matching';
import { isOpen } from '../services/requestPolicy';
import { Loading, ErrorBox, useAsync, toTags } from '../components/Shared';
import { Progress, Steps, Fold } from '../components/Dash';
import ConfirmDialog from '../components/ConfirmDialog';
import StudentGroups from '../components/StudentGroups';

function ProfileForm({ profile, onSaved }) {
    const { user, refresh } = useAuth();
    const [f, setF] = useState({ fields: (profile.fields || []).join(', '), goal: profile.goal || '', needs: (profile.needs || []).join(', '), skills: (profile.skills || []).join(', ') });
    const [error, setError] = useState(null); const [busy, setBusy] = useState(false);
    const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
    const submit = async (e) => {
        e.preventDefault();
        const d = { fields: toTags(f.fields), needs: toTags(f.needs), skills: toTags(f.skills), goal: f.goal.trim() };
        if (!d.fields.length || !d.needs.length || !d.goal) return setError(new Error('Add at least one field tag, one need tag, and a goal.'));
        setBusy(true); setError(null);
        try { await saveProfile(user.uid, { ...d, profileComplete: true }); await refresh(); onSaved?.(); } catch (err) { setError(err); } finally { setBusy(false); }
    };
    return (<form className="card" onSubmit={submit}><h2>Your profile</h2>
        <label>Field / interest tags<input value={f.fields} onChange={set('fields')} placeholder="computer science, ai" /></label>
        <label>Goal<input value={f.goal} onChange={set('goal')} placeholder="Get into an AI research internship" /></label>
        <label>Need tags<input value={f.needs} onChange={set('needs')} placeholder="research, validation" /></label>
        <label>Skills<input value={f.skills} onChange={set('skills')} placeholder="python, statistics" /></label>
        <p className="muted small">Separate tags with commas.</p><ErrorBox error={error} />
        <button className="btn" disabled={busy}>{busy ? 'Saving…' : 'Save profile'}</button></form>);
}

function Tracking({ req, reload, needs }) {
    const [goal, setGoal] = useState(req.goal || '');
    const [acts, setActs] = useState(req.actions || []);
    const [draft, setDraft] = useState('');
    const [error, setError] = useState(null); const [saved, setSaved] = useState(true); const [busy, setBusy] = useState(false);
    const total = acts.length; const done = acts.filter((a) => a.done).length;
    const change = (fn) => { fn(); setSaved(false); setError(null); };
    const add = () => {
        const text = draft.trim(); if (!text) return;
        if (total >= MAX_ACTIONS) return setError(new Error(`You can add up to ${MAX_ACTIONS} action items.`));
        change(() => { setActs([...acts, { text, done: false }]); setDraft(''); });
    };
    const toggle = (i) => change(() => setActs(acts.map((a, j) => (j === i ? { ...a, done: !a.done } : a))));
    const remove = (i) => change(() => setActs(acts.filter((_, j) => j !== i)));
    const save = async () => {
        const list = draft.trim() && total < MAX_ACTIONS ? [...acts, { text: draft.trim(), done: false }] : acts; // don't lose text typed but not added
        setBusy(true); setError(null);
        try { await saveTracking(req.id, goal.trim(), list.filter((a) => a.text.trim())); setActs(list); setDraft(''); setSaved(true); reload(); }
        catch (e) { setError(e); } finally { setBusy(false); }
    };
    return (<section className="card"><h2>Your match with {req.mentorName}</h2>
        <p className="notice">Suggested meeting format: <strong>{suggestFormat(needs)}</strong>. Arrange the time with your mentor directly.</p>
        <label className="goal">🎯 Main goal<input value={goal} placeholder="What do you want to achieve with this mentor?" onChange={(e) => change(() => setGoal(e.target.value))} /></label>

        <div className="tasks-head"><h3>Action items</h3><span className="muted small">{done} of {total} done · {total}/{MAX_ACTIONS} used</span></div>
        <Progress value={done} max={total} label="Action items completed" />
        {!total && <p className="muted small tasks-empty">No action items yet. Break your goal into small steps and add the first one below.</p>}
        <ul className="tasks">{acts.map((a, i) => (
            <li className={`task ${a.done ? 'done' : ''}`} key={i}>
                <label className="task-check"><input type="checkbox" checked={a.done} onChange={() => toggle(i)} /><span>{a.text}</span></label>
                <button type="button" className="icon-btn" aria-label={`Remove: ${a.text}`} onClick={() => remove(i)}>✕</button>
            </li>))}</ul>
        <div className="task-add">
            <input aria-label="New action item" value={draft} placeholder="Add an action item, then press Enter…" disabled={total >= MAX_ACTIONS}
                   onChange={(e) => setDraft(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); add(); } }} />
            <button type="button" className="ghost" onClick={add} disabled={!draft.trim() || total >= MAX_ACTIONS}>＋ Add</button>
        </div>
        <ErrorBox error={error} />
        <div className="between tasks-foot"><span className={saved ? 'ok' : 'muted small'}>{saved ? '✓ All changes saved' : 'You have unsaved changes'}</span>
            <button className="btn" onClick={save} disabled={busy || saved && !draft.trim()}>{busy ? 'Saving…' : 'Save progress'}</button></div>
    </section>);
}

const STATUS = { pending: 'pending', accepted: 'accepted', declined: 'declined', cancelled: 'cancelled', completed: 'completed' };

export default function Student() {
    const { profile, user } = useAuth();
    const [editing, setEditing] = useState(false);
    const [mentors, setMentors] = useState(null); const [mentorsError, setMentorsError] = useState(null);
    const [cancelling, setCancelling] = useState(false); const [busy, setBusy] = useState(false); const [error, setError] = useState(null);
    useEffect(() => subscribeMentors(setMentors, setMentorsError), []);
    const reqs = useAsync(() => listRequests('studentId', user.uid), [user.uid]);
    if (!profile.profileComplete || editing) return <ProfileForm profile={profile} onSaved={() => setEditing(false)} />;
    if (reqs.loading && !reqs.data) return <Loading />;
    if (reqs.error) return <ErrorBox error={reqs.error} />;

    const sorted = [...reqs.data].sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0));
    const open = sorted.find(isOpen); const accepted = sorted.find((r) => r.status === 'accepted');
    const recs = mentors ? recommendMentors({ ...profile, id: user.uid }, mentors) : [];
    const stage = accepted ? 2 : open ? 1 : 0;
    const cancel = async () => {
        setBusy(true); setError(null);
        try { await cancelRequest(open.id); setCancelling(false); reqs.reload(); } catch (e) { setError(e); setCancelling(false); } finally { setBusy(false); }
    };

    return (<div className="stack">
        <div className="between"><h1>Hello, {profile.name}</h1><button className="ghost" onClick={() => setEditing(true)}>Edit profile</button></div>

        <section className="card hero">
            <Steps steps={['Choose a mentor', 'Mentor replies', 'Reach your goal']} current={stage} />
            {stage === 0 && <>
                <h2>Next step: choose your mentor</h2>
                <ErrorBox error={mentorsError || error} />
                {!mentors && !mentorsError && <Loading text="Finding your best match…" />}
                {mentors && recs[0] && <p className="muted">Best match for you: <strong>{recs[0].person.name}</strong>, {recs[0].reason}.</p>}
                {mentors && !recs[0] && <p className="muted">No match yet. Browse all mentors to find one.</p>}
                <div className="between">
                    {recs[0] && <Link className="btn" to={`/student/mentors/${recs[0].person.id}`}>View {recs[0].person.name}</Link>}
                    <Link className={recs[0] ? 'ghost' : 'btn'} to="/student/mentors">Browse all mentors</Link>
                </div></>}
            {stage === 1 && <>
                <h2>Waiting for {open.mentorName}</h2>
                <p className="muted">{open.status === 'pending' ? 'You will see the answer here as soon as the mentor replies.' : ''}</p>
                <ErrorBox error={error} />
                {open.status === 'pending' && <div><button className="ghost" onClick={() => setCancelling(true)}>Cancel request</button></div>}</>}
            {stage === 2 && <h2>You are matched with {accepted.mentorName}</h2>}
        </section>

        {stage === 0 && recs.length > 1 && <Fold title="Other recommended mentors" badge={recs.length - 1}>
            {recs.slice(1).map((r) => <p key={r.person.id} className="between"><span><strong>{r.person.name}</strong> <span className="muted small">{r.reason}</span></span><Link to={`/student/mentors/${r.person.id}`}>View profile</Link></p>)}
        </Fold>}

        {accepted && <Tracking req={accepted} reload={reqs.reload} needs={profile.needs} />}
        <StudentGroups />

        {!!sorted.length && <Fold title="Request history" badge={sorted.length}>
            {sorted.map((r) => <p key={r.id} className="between">{r.mentorName} <span className={`pill ${STATUS[r.status] || ''}`}>{r.status}</span></p>)}
        </Fold>}

        <ConfirmDialog open={cancelling} busy={busy} danger title={`Cancel your request to ${open?.mentorName}?`} confirmText="Yes, cancel request" cancelText="Keep request"
                       onConfirm={cancel} onCancel={() => setCancelling(false)}>
            <p>After cancelling you can send a new request to any available mentor.</p>
        </ConfirmDialog>
    </div>);
}