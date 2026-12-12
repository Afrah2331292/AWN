import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { listUsers, listRequests, saveProfile, respond, completeRequest, setAvailability } from '../services/db';
import { recommendStudents, suggestFormat, score } from '../matching';
import { isMentorAvailable } from '../mentorAvailability';
import { acceptedStudents } from '../groupPolicy';
import { Tags, Loading, ErrorBox, RequestMessage, useAsync, toTags } from '../components/Shared';
import { StatCard, Progress, Fold } from '../components/Dash';
import AvailabilityBadge from '../components/AvailabilityBadge';
import ConfirmDialog from '../components/ConfirmDialog';
import MentorGroups from '../components/MentorGroups';
import { readCv } from '../services/cv';
import { cvLink, MAX_CV_LINK_LENGTH } from '../profileLinks';

const LIMITS = { headline: 100, bio: 1500, education: 200, experience: 300, availability: 200, certificates: 15 };

function ProfileForm({ profile, onSaved }) {
  const { user, refresh } = useAuth();
  const [f, setF] = useState({
    headline: profile.headline || '', bio: profile.bio || '', education: profile.education || '', years: profile.yearsExperience ?? '',
    experience: profile.experience || '', certificates: (profile.certificates || []).join('\n'), expertise: (profile.expertise || []).join(', '),
    support: (profile.support || []).join(', '), availability: profile.availability || '', cvUrl: profile.cvUrl || '',
  });
  const [error, setError] = useState(null); const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const [reading, setReading] = useState(false); const [filled, setFilled] = useState(false);
  const importCv = async (e) => {
    const file = e.target.files[0]; e.target.value = '';
    if (!file) return;
    setReading(true); setFilled(false); setError(null);
    try {
      const data = await readCv(file);
      setF((old) => ({ ...old, ...data })); setFilled(true);
    } catch (err) { setError(err); } finally { setReading(false); }
  };
  const submit = async (e) => {
    e.preventDefault();
    const exp = toTags(f.expertise); const sup = toTags(f.support); const certs = f.certificates.split('\n').map((c) => c.trim()).filter(Boolean);
    const years = f.years === '' ? 0 : Number(f.years); const url = f.cvUrl.trim();
    if (!exp.length || !sup.length || !f.experience.trim()) return setError(new Error('Add expertise tags, support areas, and a short experience summary.'));
    if (!Number.isInteger(years) || years < 0 || years > 60) return setError(new Error('Years of experience must be a whole number from 0 to 60.'));
    for (const [k, label] of [['headline', 'Headline'], ['bio', 'About'], ['education', 'Education'], ['experience', 'Experience'], ['availability', 'Schedule']]) {
      if (f[k].trim().length > LIMITS[k]) return setError(new Error(`${label} must be ${LIMITS[k]} characters or fewer.`));
    }
    if (certs.length > LIMITS.certificates) return setError(new Error(`Add up to ${LIMITS.certificates} certificates.`));
    if (url && !cvLink(url)) return setError(new Error('Enter a complete HTTPS link to your CV.'));
    setBusy(true); setError(null);
    try {
      await saveProfile(user.uid, {
        headline: f.headline.trim(), bio: f.bio.trim(), education: f.education.trim(), yearsExperience: years, experience: f.experience.trim(),
        certificates: certs, expertise: exp, support: sup, availability: f.availability.trim(), cvUrl: url,
        isAvailable: profile.isAvailable ?? true, profileComplete: true,
      });
      await refresh(); onSaved?.();
    } catch (err) { setError(err); } finally { setBusy(false); }
  };
  return (<form className="card" onSubmit={submit}><h2>Your mentor profile</h2>
    <label>Fill from your CV (PDF)<input type="file" accept="application/pdf" disabled={reading || busy} onChange={importCv} /></label>
    <p className="muted small" aria-live="polite">{reading ? 'Reading your CV…' : filled ? 'Filled from your CV. Review every field (open “More details”), then save.' : 'Your CV is sent to Google Gemini to fill the form. The file is not saved.'}</p>
    <label>Headline<input value={f.headline} maxLength={LIMITS.headline} onChange={set('headline')} placeholder="AI researcher and university lecturer" /></label>
    <label>Expertise tags<input value={f.expertise} onChange={set('expertise')} placeholder="ai, machine learning" /></label>
    <label>Support areas<input value={f.support} onChange={set('support')} placeholder="research guidance, writing" /></label>
    <label>Experience summary<textarea rows={3} value={f.experience} maxLength={LIMITS.experience} onChange={set('experience')} /></label>
    <Fold title="More details (optional)">
      <label>About you<textarea rows={4} value={f.bio} maxLength={LIMITS.bio} onChange={set('bio')} /></label>
      <label>Education<input value={f.education} maxLength={LIMITS.education} onChange={set('education')} /></label>
      <label>Years of experience<input type="number" min="0" max="60" value={f.years} onChange={set('years')} /></label>
      <label>Certificates (one per line)<textarea rows={3} value={f.certificates} onChange={set('certificates')} /></label>
      <label>Schedule<input value={f.availability} maxLength={LIMITS.availability} onChange={set('availability')} placeholder="Sun and Tue evenings" /></label>
      <label>CV link<input type="url" maxLength={MAX_CV_LINK_LENGTH} value={f.cvUrl} onChange={set('cvUrl')} placeholder="https://example.com/my-cv.pdf" /></label>
    </Fold>
    <p className="muted small">Separate tags with commas.</p><ErrorBox error={error} />
    <button className="btn" disabled={busy || reading}>{busy ? 'Saving…' : 'Save profile'}</button></form>);
}

const initial = (name = '?') => name.trim().charAt(0).toUpperCase();
const why = (sc) => [sc.field.length && `Shares your expertise: ${sc.field.join(', ')}`, sc.need.length && `Needs help with: ${sc.need.join(', ')}`].filter(Boolean).join(' · ') || 'Matches on shared tags';
const Empty = ({ icon, children }) => <div className="empty"><span aria-hidden="true">{icon}</span><p>{children}</p></div>;

export default function Mentor() {
  const { profile, user, refresh } = useAuth();
  const [editing, setEditing] = useState(false); const [error, setError] = useState(null); const [busy, setBusy] = useState(null);
  const [completing, setCompleting] = useState(null);
  const data = useAsync(async () => ({ students: await listUsers('student'), reqs: await listRequests('mentorId', user.uid) }), [user.uid]);
  if (!profile.profileComplete || editing) return <ProfileForm profile={profile} onSaved={() => setEditing(false)} />;
  if (data.loading && !data.data) return <Loading />;
  if (data.error) return <ErrorBox error={data.error} />;
  const { students, reqs } = data.data;
  const available = isMentorAvailable(profile);
  const run = async (key, fn) => { setBusy(key); setError(null); try { await fn(); } catch (e) { setError(e); } finally { setBusy(null); data.reload(); } };
  const act = (id, ok) => run(id, () => respond(id, ok));
  const toggle = () => run('avail', async () => { await setAvailability(user.uid, !available); await refresh(); });
  const finish = () => run(completing.id, async () => { await completeRequest(completing.id); setCompleting(null); });
  const pending = reqs.filter((r) => r.status === 'pending'); const accepted = reqs.filter((r) => r.status === 'accepted');
  const byId = Object.fromEntries(students.map((s) => [s.id, s]));
  const recs = recommendStudents(profile, students.filter((s) => !reqs.some((r) => r.studentId === s.id && (r.status === 'pending' || r.status === 'accepted'))));

  return (<div className="stack">
    <div className="between"><h1>Hello, {profile.name}</h1><button className="ghost" onClick={() => setEditing(true)}>Edit profile</button></div>
    <ErrorBox error={error} />

    <section className={`card ${pending.length ? 'attn' : ''}`}><h2>Incoming requests <span className="badge">{pending.length}</span></h2>
      {!pending.length && <Empty icon="📭">No pending requests. New requests from students will appear here.</Empty>}
      {pending.map((r) => { const st = byId[r.studentId]; const sc = st && score(st, profile); return (
          <div className="rq" key={r.id}>
            <span className="avatar" aria-hidden="true">{initial(r.studentName)}</span>
            <div className="rq-body">
              <div className="rq-title"><strong>{r.studentName}</strong>{sc && <span className="score" title="Match score">Score {sc.total}</span>}</div>
              <p className="small"><span className="muted">Goal:</span> {st?.goal || '—'}</p>
              <RequestMessage message={r.message} />
              <details className="more"><summary>Why this match</summary>
                <p className="small"><span className="muted">Needs:</span> <Tags list={st?.needs} /></p>
                {sc && <p className="small why">{why(sc)}</p>}</details>
            </div>
            <div className="actions">
              <button className="btn" disabled={busy === r.id} onClick={() => act(r.id, true)}>✓ Accept</button>
              <button className="ghost" disabled={busy === r.id} onClick={() => act(r.id, false)}>Decline</button>
            </div>
          </div>); })}
    </section>

    <section className="card avail">
      <label className="switch"><input type="checkbox" role="switch" checked={available} disabled={busy === 'avail'} onChange={toggle} />
        <span>Accept new mentorship requests</span></label>
      <AvailabilityBadge available={available} />
      <p className="muted small">{available ? 'Students can send you new requests.' : 'Students cannot send new requests. You can still answer the pending ones.'}</p>
    </section>

    <div className="grid stats slim">
      <StatCard value={pending.length} label="Pending requests" />
      <StatCard value={accepted.length} label="Accepted students" />
    </div>

    <Fold title="Your students" badge={accepted.length} open={!!accepted.length}>
      {!accepted.length && <Empty icon="🎓">No accepted students yet. Accepted students and their progress will show here.</Empty>}
      <div className="grid two">{accepted.map((r) => { const acts = r.actions || []; const done = acts.filter((a) => a.done).length; return (
          <article className="card inner" key={r.id}>
            <div className="person"><span className="avatar" aria-hidden="true">{initial(r.studentName)}</span>
              <div><h3>{r.studentName}</h3><span className="pill accepted">accepted</span></div></div>
            <p className="small"><span className="muted">Goal:</span> {r.goal || 'Not set yet'}</p>
            {acts.length ? (<>
              <div className="tasks-head"><span className="small"><strong>Progress</strong></span><span className="muted small">{done} of {acts.length} done</span></div>
              <Progress value={done} max={acts.length} label={`${r.studentName} progress`} />
              <details className="more"><summary>Action items and message</summary>
                <RequestMessage message={r.message} />
                <ul className="mini-tasks">{acts.map((a, i) => <li key={i} className={a.done ? 'done' : ''}><span aria-hidden="true">{a.done ? '✓' : '○'}</span>{a.text}</li>)}</ul>
                <p className="small fmt">🎥 Suggested format: <strong>{suggestFormat(byId[r.studentId]?.needs)}</strong></p></details>
            </>) : <p className="muted small">No action items yet.</p>}
            <div><button className="ghost" disabled={busy === r.id} onClick={() => setCompleting(r)}>Mark as complete</button></div>
          </article>); })}</div>
    </Fold>

    <MentorGroups students={acceptedStudents(reqs)} />

    <Fold title="Recommended students" badge={recs.length}>
      {!recs.length && <Empty icon="🔎">No matching students right now.</Empty>}
      <div className="grid">{recs.map(({ person: st, s: sc }) => (
          <article className="card inner" key={st.id}>
            <div className="person"><span className="avatar" aria-hidden="true">{initial(st.name)}</span>
              <div><h3>{st.name}</h3><span className="score">Score {sc.total}</span></div></div>
            <p className="small">{st.goal}</p>
            <details className="more"><summary>Details</summary>
              <div><Tags list={st.fields} /></div>
              {!!st.skills?.length && <p className="small"><span className="muted">Skills:</span> {st.skills.join(', ')}</p>}
              <p className="small why">{why(sc)}</p></details>
          </article>))}</div>
    </Fold>

    <ConfirmDialog open={!!completing} busy={busy === completing?.id} title={`Mark ${completing?.studentName}'s mentorship as complete?`} confirmText="Yes, mark complete" cancelText="Not yet"
                   onConfirm={finish} onCancel={() => setCompleting(null)}>
      <p>This ends the active mentorship. The student will be able to send a new request to another mentor.</p>
    </ConfirmDialog>
  </div>);
}