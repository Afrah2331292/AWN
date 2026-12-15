import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { ErrorBox, Loading } from '../components/Shared';
import { Progress } from '../components/Dash';
import ConfirmDialog from '../components/ConfirmDialog';
import GroupForm from '../components/GroupForm';
import {
    acceptedStudents, addTask, editTask, groupProgress, memberProgress, removeTask, toggleTask, MAX_GROUP_TASKS, MAX_TASK_LENGTH,
} from '../groupPolicy';

// Shared task board. Only the mentor can add, edit, assign and remove tasks; a student can tick their own tasks.
function TaskBoard({ group, isMentor }) {
    const { user, data: { changeGroupTasks } } = useAuth();
    const tasks = group.tasks || []; const members = group.members || [];
    const [text, setText] = useState(''); const [assignee, setAssignee] = useState('');
    const [editing, setEditing] = useState(null); // { id, text }
    const [busy, setBusy] = useState(false); const [error, setError] = useState(null);
    const nameOf = (id) => members.find((m) => m.id === id)?.name;

    const run = async (change) => {
        setBusy(true); setError(null);
        try { await changeGroupTasks(group.id, change); return true; }
        catch (err) { setError(err); return false; }
        finally { setBusy(false); }
    };
    const add = async (e) => {
        e.preventDefault();
        if (await run((t, g) => addTask(t, text, assignee, g.memberIds))) setText('');
    };
    const saveEdit = async () => {
        if (await run((t) => editTask(t, editing.id, { text: editing.text }))) setEditing(null);
    };
    const overall = groupProgress(tasks);

    return (<>
        <section className="card">
            <h2>Progress</h2>
            <Progress value={overall.done} max={overall.total} label="Group progress" />
            <p className="small">{overall.total ? `${overall.done} of ${overall.total} tasks done (${overall.pct}%)` : 'No tasks yet. Add the first one below.'}</p>
            <div className="member-progress">
                {members.map((m) => { const p = memberProgress(tasks, m.id); return (
                    <div className="member-row" key={m.id}>
                        <span>{m.name}</span>
                        <span className="muted small">{p.total ? `${p.done}/${p.total} done` : 'No tasks assigned'}</span>
                        <Progress value={p.done} max={p.total} label={`${m.name} progress`} />
                    </div>); })}
            </div>
        </section>

        <section className="card">
            <h2>Tasks</h2>
            <ErrorBox error={error} />
            {isMentor && <form className="task-add" onSubmit={add} noValidate>
                <input value={text} maxLength={MAX_TASK_LENGTH} disabled={busy} onChange={(e) => setText(e.target.value)} placeholder="New task, for example: write the literature review" aria-label="New task" />
                <select value={assignee} disabled={busy} onChange={(e) => setAssignee(e.target.value)} aria-label="Assign to">
                    <option value="">Unassigned</option>
                    {members.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
                </select>
                <button className="btn" disabled={busy || tasks.length >= MAX_GROUP_TASKS}>Add</button>
            </form>}
            {!tasks.length && <p className="muted">Nothing here yet.</p>}
            <ul className="group-tasks">
                {tasks.map((t) => (
                    <li key={t.id} className={t.done ? 'group-task done' : 'group-task'}>
                        <input type="checkbox" checked={Boolean(t.done)} disabled={busy || (!isMentor && t.assigneeId !== user.uid)} aria-label={`Mark "${t.text}" as done`} onChange={() => run((ts) => toggleTask(ts, t.id))} />
                        {isMentor && editing?.id === t.id ? (
                            <input className="gt-edit" value={editing.text} maxLength={MAX_TASK_LENGTH} disabled={busy} autoFocus aria-label="Edit task"
                                   onChange={(e) => setEditing({ id: t.id, text: e.target.value })}
                                   onKeyDown={(e) => { if (e.key === 'Enter') saveEdit(); if (e.key === 'Escape') setEditing(null); }} />
                        ) : <span className="gt-text">{t.text}</span>}
                        {isMentor ? (<select value={nameOf(t.assigneeId) ? t.assigneeId : ''} disabled={busy} aria-label={`Assignee of "${t.text}"`}
                                             onChange={(e) => run((ts, g) => editTask(ts, t.id, { assigneeId: e.target.value }, g.memberIds))}>
                            <option value="">Unassigned</option>
                            {members.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
                        </select>) : <span className="muted small">{nameOf(t.assigneeId) || 'Unassigned'}</span>}
                        {isMentor && <span className="gt-actions">
              {editing?.id === t.id
                  ? <><button className="ghost" disabled={busy} onClick={saveEdit}>Save</button><button className="ghost" disabled={busy} onClick={() => setEditing(null)}>Cancel</button></>
                  : <><button className="ghost" disabled={busy} onClick={() => setEditing({ id: t.id, text: t.text })}>Edit</button>
                      <button className="ghost danger" disabled={busy} onClick={() => run((ts) => removeTask(ts, t.id))}>Remove</button></>}
            </span>}
                    </li>))}
            </ul>
        </section>
    </>);
}

export default function Group() {
    const { groupId } = useParams(); const nav = useNavigate();
    const { user, dashboardPath, data } = useAuth();
    const [group, setGroup] = useState(undefined); const [loadError, setLoadError] = useState(null);
    const [students, setStudents] = useState([]);
    const [editing, setEditing] = useState(false); const [deleting, setDeleting] = useState(false);
    const [busy, setBusy] = useState(false); const [error, setError] = useState(null);

    useEffect(() => {
        setGroup(undefined); setLoadError(null);
        return data.subscribeGroup(groupId, setGroup, setLoadError);
    }, [groupId, data]);

    const isMentor = group?.mentorId === user.uid;
    useEffect(() => {
        if (!isMentor) return undefined;
        let live = true;
        data.listRequests('mentorId', user.uid).then((reqs) => { if (live) setStudents(acceptedStudents(reqs)); }).catch(() => {});
        return () => { live = false; };
    }, [isMentor, user.uid, data]);

    const back = <Link to={dashboardPath}>← Back to dashboard</Link>;
    if (loadError) return <div className="stack">{back}<p className="notice" role="status">You do not have access to this group, or it no longer exists.</p></div>;
    if (group === undefined) return <Loading text="Loading group…" />;
    if (group === null) return <div className="stack">{back}<p className="notice" role="status">This group no longer exists.</p></div>;

    const remove = async () => {
        setBusy(true); setError(null);
        try { await data.deleteGroup(group.id); nav(dashboardPath, { replace: true }); }
        catch (err) { setError(err); setDeleting(false); setBusy(false); }
    };

    return (
        <div className="stack">
            {back}
            <section className="card">
                <div className="between">
                    <h1>{group.name}</h1>
                    {isMentor && !editing && <div className="between"><button className="ghost" onClick={() => setEditing(true)}>Edit group</button><button className="ghost danger" onClick={() => setDeleting(true)}>Delete group</button></div>}
                </div>
                <p className="small muted">Mentor: {group.mentorName} · {(group.members || []).length} student(s): {(group.members || []).map((m) => m.name).join(', ')}</p>
                {group.description && <p className="pre">{group.description}</p>}
                <ErrorBox error={error} />
                {editing && <GroupForm students={students} initial={group} submitText="Save changes" onCancel={() => setEditing(false)}
                                       onSubmit={async (input) => { await data.updateGroupInfo(group.id, input); setEditing(false); }} />}
            </section>
            <TaskBoard group={group} isMentor={isMentor} />
            <ConfirmDialog open={deleting} busy={busy} danger title={`Delete "${group.name}"?`} confirmText="Yes, delete group" cancelText="Keep group"
                           onConfirm={remove} onCancel={() => setDeleting(false)}>
                <p>The group page and all of its tasks will be removed for every student. This can't be undone.</p>
            </ConfirmDialog>
        </div>
    );
}