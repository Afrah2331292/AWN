import { useState } from 'react';
import { listUsers, listRequests, seedMockData } from '../services/db';
import { Loading, ErrorBox, useAsync } from '../components/Shared';
import { StatCard, Progress } from '../components/Dash';

export default function Admin() {
  const [busy, setBusy] = useState(false); const [error, setError] = useState(null);
  const data = useAsync(async () => ({ students: await listUsers('student'), mentors: await listUsers('mentor'), reqs: await listRequests() }));
  if (data.loading && !data.data) return <Loading />;
  if (data.error) return <ErrorBox error={data.error} />;
  const { students, mentors, reqs } = data.data;
  const matchedIds = new Set(reqs.filter((r) => r.status === 'accepted').map((r) => r.studentId));
  const unmatched = students.filter((s) => !matchedIds.has(s.id));
  const matched = students.length - unmatched.length;
  const count = (st) => reqs.filter((r) => r.status === st).length;
  const totalCap = mentors.reduce((n, m) => n + (m.capacity || 0), 0);
  const left = mentors.reduce((n, m) => n + (m.remaining || 0), 0);
  const seed = async () => { setBusy(true); setError(null); try { await seedMockData(); data.reload(); } catch (e) { setError(e); } finally { setBusy(false); } };
  return (<div className="stack">
    <div className="between"><h1>Program overview</h1><button className="ghost" disabled={busy} onClick={seed}>{busy ? 'Loading…' : 'Load mock data (10 students, 5 mentors)'}</button></div>
    <ErrorBox error={error} />
    <div className="grid stats">
      <StatCard icon="🎓" value={students.length} label="Total students" />
      <StatCard icon="🧑‍🏫" value={mentors.length} label="Total mentors" />
      <StatCard icon="🤝" value={matched} label="Matched" hint={`${students.length ? Math.round((matched / students.length) * 100) : 0}% of students`}>
        <Progress value={matched} max={students.length} label="Match rate" />
      </StatCard>
      <StatCard icon="⏳" value={unmatched.length} label="Unmatched" />
      <StatCard icon="🎯" value={`${left}/${totalCap}`} label="Open mentor spots" hint="Remaining / total capacity">
        <Progress value={totalCap - left} max={totalCap} label="Capacity used" />
      </StatCard>
    </div>
    <section className="card"><h2>Requests overview</h2>
      <div className="statuses"><span className="pill">pending {count('pending')}</span><span className="pill accepted">accepted {count('accepted')}</span><span className="pill declined">declined {count('declined')}</span><span className="pill cancelled">cancelled {count('cancelled')}</span><span className="pill completed">completed {count('completed')}</span></div></section>
    <section className="card"><h2>Remaining mentor capacity</h2>{!mentors.length && <p className="muted">No mentors yet.</p>}
      {mentors.map((m) => (<div className="cap" key={m.id}>
        <div className="between"><span>{m.name}</span><span className="muted small">{m.remaining ?? 0} of {m.capacity ?? 0} spots left</span></div>
        <Progress value={(m.capacity || 0) - (m.remaining || 0)} max={m.capacity || 0} label={`${m.name} capacity used`} /></div>))}</section>
    <section className="card"><h2>Unmatched students</h2>{!unmatched.length && <p className="muted">Every student is matched.</p>}
      {unmatched.map((s) => <p className="between" key={s.id}><span>{s.name}</span><span className="muted">{(s.needs || []).join(', ') || 'No need stated'}</span></p>)}</section></div>);
}