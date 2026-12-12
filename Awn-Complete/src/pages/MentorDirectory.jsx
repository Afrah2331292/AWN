import { useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { ErrorBox, Loading, Tags, useAsync } from '../components/Shared';
import AvailabilityBadge from '../components/AvailabilityBadge';
import { useAuth } from '../context/AuthContext';
import { recommendMentors } from '../matching';
import { isMentorAvailable } from '../mentorAvailability';
import { listUsers } from '../services/db';

// Directory: scan names and tags, then open a profile. Requests are sent from the profile page.
export default function MentorDirectory() {
  const { profile } = useAuth();
  const [search, setSearch] = useState('');
  const { data: mentors, error, loading } = useAsync(() => listUsers('mentor'), []);
  if (!profile.profileComplete) return <Navigate to="/student" replace />;
  if (loading) return <Loading text="Loading mentors…" />;
  if (error) return <ErrorBox error={error} />;

  const recs = recommendMentors(profile, mentors);
  const recById = new Map(recs.map((r) => [r.person.id, r]));
  const terms = search.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const rest = mentors.filter((m) => !recById.has(m.id)).sort((a, b) => Number(isMentorAvailable(b)) - Number(isMentorAvailable(a)));
  const visible = [...recs.map((r) => r.person), ...rest].filter((m) => {
    const text = [m.name, m.headline, ...(m.expertise || []), ...(m.support || [])].join(' ').toLowerCase();
    return terms.every((t) => text.includes(t));
  });

  return (
      <div className="stack">
        <div className="between"><h1>Mentors</h1><Link to="/student">Back to dashboard</Link></div>
        <label>Search mentors
          <input type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Name, expertise, or support area" />
        </label>
        {!visible.length && <p className="notice" role="status">{mentors.length ? 'No mentors match your search.' : 'No mentors have registered yet.'}</p>}
        <div className="grid">
          {visible.map((m) => {
            const rec = recById.get(m.id); const available = isMentorAvailable(m);
            return (
                <article className={`card inner ${rec ? 'mentor-recommended' : ''} ${available ? '' : 'dim'}`} key={m.id}>
                  <div className="between">
                    {rec ? <strong className="pill recommendation-label"><span aria-hidden="true">★</span> Recommended</strong> : <span />}
                    <AvailabilityBadge available={available} />
                  </div>
                  <h2 className="mentor-name">{m.name}</h2>
                  {m.headline && <p className="small">{m.headline}</p>}
                  <div><Tags list={m.expertise} /></div>
                  {rec && <p className="small why">{m.name} {rec.reason}.</p>}
                  <Link className={rec && available ? 'btn' : 'ghost'} to={`/student/mentors/${m.id}`}>View profile</Link>
                </article>
            );
          })}
        </div>
      </div>
  );
}