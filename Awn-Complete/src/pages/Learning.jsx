import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { searchPapers, searchRepos } from '../services/apis';
import { Loading, ErrorBox } from '../components/Shared';

export default function Learning() {
  const { profile } = useAuth();
  const start = (profile.fields || profile.expertise || [])[0] || '';
  const [topic, setTopic] = useState(start); const [res, setRes] = useState(null); const [busy, setBusy] = useState(false); const [error, setError] = useState(null);
  const search = async (e) => {
    e?.preventDefault(); if (topic.trim().length < 2) return setError(new Error('Enter a topic with at least 2 characters.'));
    setBusy(true); setError(null);
    const [p, r] = await Promise.allSettled([searchPapers(topic.trim()), searchRepos(topic.trim())]);
    setRes({ papers: p.value, repos: r.value, pErr: p.reason, rErr: r.reason }); setBusy(false);
  };
  return (<div className="stack"><h1>Learning Hub</h1>
    <form className="card row" onSubmit={search}><input aria-label="Topic" value={topic} onChange={(e) => setTopic(e.target.value)} placeholder="e.g. machine learning" /><button className="btn" disabled={busy}>Search</button></form>
    <ErrorBox error={error} />{busy && <Loading text="Searching papers and repositories…" />}
    {res && !busy && (<div className="grid two">
      <section className="card"><h2>Research papers (OpenAlex)</h2><ErrorBox error={res.pErr} />
        {res.papers?.length === 0 && <p className="muted">No papers found.</p>}
        {res.papers?.map((p) => <p key={p.id}><a href={p.url} target="_blank" rel="noreferrer">{p.title}</a><br /><span className="small muted">{p.year} · {p.cites} citations</span></p>)}</section>
      <section className="card"><h2>Code projects (GitHub)</h2><ErrorBox error={res.rErr} />
        {res.repos?.length === 0 && <p className="muted">No repositories found.</p>}
        {res.repos?.map((r) => <p key={r.id}><a href={r.url} target="_blank" rel="noreferrer">{r.name}</a><br /><span className="small muted">★ {r.stars} · {r.desc}</span></p>)}</section></div>)}</div>);
}
