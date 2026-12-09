import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { listUsers, listRequests, saveProfile, respond, finishMentorship, isOpen } from '../services/db';
import { recommendStudents, suggestFormat, score } from '../matching';
import { Tags, Loading, ErrorBox, useAsync, toTags, RequestMessage } from '../components/Shared';
import ConfirmDialog from '../components/ConfirmDialog';
import { StatCard, Progress } from '../components/Dash';
import { cvLink, MAX_CV_LINK_LENGTH } from '../profileLinks';

const MAX_CERTS = 15; const MAX_CERT_LEN = 120;
const lines = (t) => t.split('\n').map((x) => x.trim()).filter(Boolean);

function ProfileForm({ profile, onSaved }) {
  const { user, refresh } = useAuth();
  const [f, setF] = useState({
    headline: profile.headline || '', bio: profile.bio || '', education: profile.education || '',
    yearsExperience: profile.yearsExperience ?? '', experience: profile.experience || '',
    certificates: (profile.certificates || []).join('\n'),
    expertise: (profile.expertise || []).join(', '), support: (profile.support || []).join(', '),
    capacity: profile.capacity ?? '', availability: profile.availability || '', cvUrl: profile.cvUrl || '',
  });
  const [error, setError] = useState(null); const [busy, setBusy] = useState(false);
  const set = (k) => (e) => { const v = e.target.value; setF((s) => ({ ...s, [k]: v })); };
  const submit = async (e) => {
    e.preventDefault();
    const cap = Number(f.capacity); const exp = toTags(f.expertise); const sup = toTags(f.support);
    const certs = lines(f.certificates); const years = f.yearsExperience === '' ? 0 : Number(f.yearsExperience);
    if (!f.headline.trim()) return setError(new Error('Add a short headline, for example "Faculty researcher in AI".'));
    if (!f.bio.trim()) return setError(new Error('Write a short bio so students know who you are.'));
    if (!exp.length || !sup.length || !f.experience.trim()) return setError(new Error('Add expertise tags, support areas, and a short experience summary.'));
    if (!Number.isInteger(years) || years < 0 || years > 60) return setError(new Error('Years of experience must be a whole number from 0 to 60.'));
    if (certs.length > MAX_CERTS) return setError(new Error(`List up to ${MAX_CERTS} certificates, one per line.`));
    if (certs.some((c) => c.length > MAX_CERT_LEN)) return setError(new Error(`Keep each certificate under ${MAX_CERT_LEN} characters.`));
    if (!Number.isInteger(cap) || cap < 1 || cap > 20) return setError(new Error('Capacity must be a whole number from 1 to 20.'));
    const url = f.cvUrl.trim();
    if (url && !cvLink(url)) return setError(new Error('Enter a complete HTTPS link to your CV.'));
    setBusy(true); setError(null);
    try {
      const old = profile.capacity || 0; const remaining = Math.max(0, (profile.remaining ?? 0) + cap - old);
      await saveProfile(user.uid, {
        headline: f.headline.trim(), bio: f.bio.trim(), education: f.education.trim(), yearsExperience: years,
        experience: f.experience.trim(), certificates: certs, expertise: exp, support: sup,
        availability: f.availability.trim(), capacity: cap, remaining, cvUrl: url, profileComplete: true,
      });
      await refresh(); onSaved?.();
    } catch (err) { setError(err); } finally { setBusy(false); }
  };
  return (<form className="card" onSubmit={submit}><h2>Your mentor profile</h2>
    <p className="muted small">Students read this page before they send you a request, so the more complete it is, the better.</p>

    <h3 className="form-group">About you</h3>
    <label>Headline<input maxLength={100} value={f.headline} onChange={set('headline')} placeholder="Faculty researcher in AI" /></label>
    <label>Bio<textarea rows={5} maxLength={1500} value={f.bio} onChange={set('bio')} placeholder="Tell students about your background and how you like to mentor." /></label>
    <label>Education<input maxLength={200} value={f.education} onChange={set('education')} placeholder="PhD in Computer Science, KAU" /></label>

    <h3 className="form-group">Experience and credentials</h3>
    <label>Years of experience<input type="number" min="0" max="60" value={f.yearsExperience} onChange={set('yearsExperience')} /></label>
    <label>Experience summary<input maxLength={300} value={f.experience} onChange={set('experience')} placeholder="Senior student, ICPC finalist" /></label>
    <label>Certificates (one per line)<textarea rows={4} value={f.certificates} onChange={set('certificates')} placeholder={'AWS Certified Cloud Practitioner\nGoogle Data Analytics Certificate'} /></label>
    <label>CV link (optional)
      <input type="url" maxLength={MAX_CV_LINK_LENGTH} value={f.cvUrl} onChange={set('cvUrl')} placeholder="https://example.com/my-cv.pdf" />
    </label>

    <h3 className="form-group">Mentoring</h3>
    <label>Expertise tags<input value={f.expertise} onChange={set('expertise')} placeholder="ai, machine learning" /></label>
    <label>Support areas<input value={f.support} onChange={set('support')} placeholder="research guidance, writing" /></label>
    <label>Capacity (students)<input type="number" min="1" max="20" value={f.capacity} onChange={set('capacity')} /></label>
    <label>Availability (optional)<input maxLength={200} value={f.availability} onChange={set('availability')} placeholder="Sun–Thu evenings" /></label>
    <p className="muted small">Separate tags with commas. The CV link must start with https://</p><ErrorBox error={error} />
    <button className="btn" disabled={busy}>{busy ? 'Saving…' : 'Save profile'}</button></form>);
}

const initial = (name = '?') => name.trim().charAt(0).toUpperCase();
// Mentor-side wording of the same shared tags the score is built from
const why = (sc) => [sc.field.length && `Shares your expertise: ${sc.field.join(', ')}`, sc.need.length && `Needs help with: ${sc.need.join(', ')}`].filter(Boolean).join(' · ') || 'Matches on availability only';
const Empty = ({ icon, children }) => <div className="empty"><span aria-hidden="true">{icon}</span><p>{children}</p></div>;
export default function Mentor() {
  const { profile, user, refresh } = useAuth();
  const [editing, setEditing] = useState(false); const [error, setError] = useState(null); const [busy, setBusy] = useState(null);
  const [confirm, setConfirm] = useState(null); // { kind: 'accept' | 'decline' | 'finish', req }
  const data = useAsync(async () => ({ students: await listUsers('student'), reqs: await listRequests('mentorId', user.uid) }), [user.uid]);
  if (!profile.profileComplete || editing) return <ProfileForm profile={profile} onSaved={() => setEditing(false)} />;
  if (data.loading && !data.data) return <Loading />;
  if (data.error) return <ErrorBox error={data.error} />;
  const { students, reqs } = data.data;
  const run = async () => {
    const { kind, req } = confirm; setBusy(req.id); setError(null);
    try { if (kind === 'finish') await finishMentorship(req.id); else await respond(req.id, kind === 'accept'); await refresh(); data.reload(); }
    catch (e) { setError(e); data.reload(); } finally { setBusy(null); setConfirm(null); }
  };
  const pending = reqs.filter((r) => r.status === 'pending'); const accepted = reqs.filter((r) => r.status === 'accepted');
  const byId = Object.fromEntries(students.map((s) => [s.id, s]));
  const recs = recommendStudents(profile, students.filter((s) => !reqs.some((r) => r.studentId === s.id && isOpen(r))));

  return (<div className="stack">
    <div className="between"><h1>Hello, {profile.name}</h1><button className="ghost" onClick={() => setEditing(true)}>Edit profile</button></div>
    <div className="grid stats">
      <StatCard icon="🎯" value={`${profile.remaining}/${profile.capacity}`} label="Spots left" hint={profile.remaining === 0 ? 'Unavailable for new requests' : undefined}>
        <Progress value={profile.capacity - profile.remaining} max={profile.capacity} label="Capacity used" />
      </StatCard>
      <StatCard icon="📥" value={pending.length} label="Pending requests" />
      <StatCard icon="🎓" value={accepted.length} label="Accepted students" />
      <StatCard icon="🔎" value={recs.length} label="Recommended students" />
    </div>
    {!profile.bio && <p className="notice">Students read your profile before they request you. Add your bio, certificates and CV from <strong>Edit profile</strong>.</p>}
    {profile.remaining < 1 && <p className="notice">You have no spots left. Increase your capacity from <strong>Edit profile</strong> to accept more students.</p>}
    <ErrorBox error={error} />

    <section className="card"><h2>Incoming requests</h2>
      {!pending.length && <Empty icon="📭">No pending requests right now. New requests from students will appear here.</Empty>}
      {pending.map((r) => { const st = byId[r.studentId]; const sc = st && score(st, profile); return (
          <div className="rq" key={r.id}>
            <span className="avatar" aria-hidden="true">{initial(r.studentName)}</span>
            <div className="rq-body">
              <div className="rq-title"><strong>{r.studentName}</strong>{sc && <span className="score" title="Match score">Score {sc.total}</span>}</div>
              <p className="small"><span className="muted">Goal:</span> {st?.goal || '—'}</p>
              <p className="small"><span className="muted">Needs:</span> <Tags list={st?.needs} /></p>
              {sc && <p className="small why">{why(sc)}</p>}
              <RequestMessage message={r.message} />
            </div>
            <div className="actions">
              <button className="btn" disabled={busy === r.id || profile.remaining < 1} onClick={() => setConfirm({ kind: 'accept', req: r })}>✓ Accept</button>
              <button className="ghost danger" disabled={busy === r.id} onClick={() => setConfirm({ kind: 'decline', req: r })}>Decline</button>
            </div>
          </div>); })}
    </section>

    <section className="card"><h2>Your students</h2>
      {!accepted.length && <Empty icon="🎓">No accepted students yet. Once you accept a request, you can follow their goal and progress here, and finish the mentorship when you are done.</Empty>}
      <div className="grid two">{accepted.map((r) => { const acts = r.actions || []; const done = acts.filter((a) => a.done).length; return (
          <article className="card inner" key={r.id}>
            <div className="person"><span className="avatar" aria-hidden="true">{initial(r.studentName)}</span>
              <div><h3>{r.studentName}</h3><span className="pill accepted">accepted</span></div></div>
            <p className="small"><span className="muted">Goal:</span> {r.goal || 'Not set yet'}</p>
            <RequestMessage message={r.message} />
            {acts.length ? (<>
              <div className="tasks-head"><span className="small"><strong>Progress</strong></span><span className="muted small">{done} of {acts.length} done</span></div>
              <Progress value={done} max={acts.length} label={`${r.studentName} progress`} />
              <ul className="mini-tasks">{acts.map((a, i) => <li key={i} className={a.done ? 'done' : ''}><span aria-hidden="true">{a.done ? '✓' : '○'}</span>{a.text}</li>)}</ul>
            </>) : <p className="muted small">No action items yet.</p>}
            <p className="small fmt">🎥 Suggested format: <strong>{suggestFormat(byId[r.studentId]?.needs)}</strong></p>
            <button className="ghost" disabled={busy === r.id} onClick={() => setConfirm({ kind: 'finish', req: r })}>🏁 Finish mentorship</button>
          </article>); })}</div>
    </section>

    <section className="card"><h2>Recommended students</h2>
      {!recs.length && <Empty icon="🔎">No matching students right now.</Empty>}
      <div className="grid">{recs.map(({ person: st, s: sc }) => (
          <article className="card inner" key={st.id}>
            <div className="person"><span className="avatar" aria-hidden="true">{initial(st.name)}</span>
              <div><h3>{st.name}</h3><span className="score">Score {sc.total}</span></div></div>
            <p className="small">{st.goal}</p>
            <div><Tags list={st.fields} /></div>
            {!!st.skills?.length && <p className="small"><span className="muted">Skills:</span> {st.skills.join(', ')}</p>}
            <p className="small why">{why(sc)}</p>
          </article>))}</div>
    </section>
    <ConfirmDialog open={Boolean(confirm)} busy={Boolean(busy)} danger={confirm?.kind !== 'accept'}
      title={confirm?.kind === 'accept' ? `Accept ${confirm?.req.studentName}?` : confirm?.kind === 'decline' ? `Decline ${confirm?.req.studentName}'s request?` : `Finish mentorship with ${confirm?.req.studentName}?`}
      confirmText={confirm?.kind === 'accept' ? 'Yes, accept' : confirm?.kind === 'decline' ? 'Yes, decline' : 'Yes, finish mentorship'}
      cancelText={confirm?.kind === 'finish' ? 'Keep mentoring' : 'Go back'} onConfirm={run} onCancel={() => setConfirm(null)}>
      {confirm?.kind === 'accept' && <><p>This takes one of your spots ({profile.remaining} left now, {Math.max(0, profile.remaining - 1)} after).</p><p>You will be matched with {confirm.req.studentName}, who can then set a goal and action items. You can finish the mentorship when you are done.</p></>}
      {confirm?.kind === 'decline' && <p>{confirm.req.studentName} will see that the request was declined and can ask another mentor. This can't be undone.</p>}
      {confirm?.kind === 'finish' && <><p>Use this when your work with {confirm.req.studentName} is complete. The mentorship will be marked as completed and one spot returns to you.</p><p>{confirm.req.studentName} will be able to send a new request to a mentor. This can't be undone.</p></>}
    </ConfirmDialog>
  </div>);
}
