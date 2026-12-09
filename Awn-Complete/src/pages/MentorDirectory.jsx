import { useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { ErrorBox, Loading, Tags, useAsync } from '../components/Shared';
import RequestForm from '../components/RequestForm';
import { useAuth } from '../context/AuthContext';
import { recommendMentors } from '../matching';
import { isOpen, listRequests, listUsers } from '../services/db';

export default function MentorDirectory() {
  const { profile, user } = useAuth();
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState(null);
  const [sentTo, setSentTo] = useState(null);
  const { data, error: loadError, loading } = useAsync(async () => {
    const [mentors, requests] = await Promise.all([
      listUsers('mentor'),
      listRequests('studentId', user.uid),
    ]);
    return { mentors, requests };
  }, [user.uid]);

  if (!profile.profileComplete) return <Navigate to="/student" replace />;
  if (loading) return <Loading text="Loading mentors…" />;
  if (loadError) return <ErrorBox error={loadError} />;

  const { mentors, requests } = data;
  const openRequest = sentTo || requests.some(isOpen);
  const recommendations = recommendMentors(profile, mentors);
  const recommendedById = new Map(recommendations.map((match) => [match.person.id, match]));
  const searchTerms = search.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const visibleMentors = [
    ...recommendations.map(({ person }) => person),
    ...mentors.filter((mentor) => !recommendedById.has(mentor.id)),
  ].filter((mentor) => {
    const searchable = [mentor.name, mentor.headline, ...(mentor.expertise || []), ...(mentor.support || [])].join(' ').toLowerCase();
    return searchTerms.every((term) => searchable.includes(term));
  });

  return (
    <div className="stack">
      <div className="between">
        <h1>Mentors</h1>
        <Link to="/student">Back to dashboard</Link>
      </div>
      <label>
        Search mentors
        <input type="search" value={search} onChange={(event) => setSearch(event.target.value)}
          placeholder="Search by name, expertise, or support area" />
      </label>
      <p className="muted small">Open <strong>View more</strong> to read a mentor's full profile, certificates and CV before you send a request.</p>
      {sentTo && <p className="notice" role="status">Request sent to {sentTo}. You can cancel it from <Link to="/student">your dashboard</Link> until the mentor accepts.</p>}
      {!visibleMentors.length && (
        <p className="notice" role="status">
          {mentors.length ? 'No mentors match your search.' : 'No mentors have registered yet.'}
        </p>
      )}
      <div className="grid">
        {visibleMentors.map((mentor) => {
          const recommendation = recommendedById.get(mentor.id);
          const remaining = Number(mentor.remaining) || 0;

          return (
            <article className={recommendation ? 'card inner mentor-recommended' : 'card inner'} key={mentor.id}>
              {recommendation && (
                <strong className="pill recommendation-label"><span aria-hidden="true">★</span> Recommended</strong>
              )}
              <h2 className="mentor-name">{mentor.name}</h2>
              {mentor.headline && <p className="small muted">{mentor.headline}</p>}
              <div><Tags list={mentor.expertise} /></div>
              <p className="small">
                {recommendation && <>Score {recommendation.s.total} · </>}
                {remaining > 0 ? `${remaining} spot(s) left` : 'No spots available'}
              </p>
              <Link className="ghost" to={`/student/mentors/${mentor.id}`}>View more<span className="sr-only"> about {mentor.name}</span></Link>

              {selected === mentor.id ? (
                <RequestForm student={{ id: user.uid, name: profile.name }} mentor={mentor}
                  reason={recommendation?.reason ?? 'Selected from the mentor directory.'}
                  onSent={(name) => { setSentTo(name); setSelected(null); }} onCancel={() => setSelected(null)} />
              ) : (
                <button type="button" className={recommendation ? 'btn' : 'ghost'}
                  disabled={remaining <= 0 || Boolean(openRequest)} onClick={() => setSelected(mentor.id)}>
                  {remaining <= 0 ? 'No spots available' : openRequest ? 'Request in progress' : 'Send request'}
                </button>
              )}
            </article>
          );
        })}
      </div>
    </div>
  );
}
