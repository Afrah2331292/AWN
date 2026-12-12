import { useState } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { ErrorBox, Loading, Tags, useAsync } from '../components/Shared';
import RequestForm from '../components/RequestForm';
import { useAuth } from '../context/AuthContext';
import { recommendMentors } from '../matching';
import { cvLink } from '../profileLinks';
import { isOpen } from '../services/requestPolicy';
import { isMentorAvailable } from '../mentorAvailability';
import AvailabilityBadge from '../components/AvailabilityBadge';

const Section = ({ title, children }) => <section className="card profile-section"><h2>{title}</h2>{children}</section>;
const Missing = () => <p className="muted small">Not added yet.</p>;

// Full mentor profile that a student reads before sending a request
export default function MentorProfile() {
  const { mentorId } = useParams();
  const { profile, user, data: { listUsers, listRequests } } = useAuth();
  const [sentTo, setSentTo] = useState(null);
  const { data, error, loading } = useAsync(async () => {
    const [mentors, requests] = await Promise.all([listUsers('mentor'), listRequests('studentId', user.uid)]);
    return { mentors, requests };
  }, [user.uid, mentorId]);

  if (!profile.profileComplete) return <Navigate to="/student" replace />;
  if (loading) return <Loading text="Loading mentor profile…" />;
  if (error) return <ErrorBox error={error} />;

  const { mentors, requests } = data;
  const mentor = mentors.find((m) => m.id === mentorId);
  if (!mentor) return (
    <div className="stack">
      <p className="notice" role="status">This mentor could not be found.</p>
      <Link to="/student/mentors">Back to mentors</Link>
    </div>
  );

  const recommendation = recommendMentors(profile, mentors).find((r) => r.person.id === mentor.id);
  const available = isMentorAvailable(mentor);
  const open = requests.find(isOpen);
  const url = cvLink(mentor.cvUrl);
  const certificates = mentor.certificates || [];
  const years = Number(mentor.yearsExperience) || 0;

  return (
    <div className="stack">
      <div className="between">
        <Link to="/student/mentors">← Back to mentors</Link>
      </div>

      <section className="card profile-head">
        <span className="avatar lg" aria-hidden="true">{(mentor.name || '?').trim().charAt(0).toUpperCase()}</span>
        <div className="profile-title">
          <h1>{mentor.name}</h1>
          {mentor.headline && <p className="profile-headline">{mentor.headline}</p>}
          <div className="profile-meta">
            {recommendation && <strong className="pill recommendation-label"><span aria-hidden="true">★</span> Recommended · Score {recommendation.s.total}</strong>}
            <AvailabilityBadge available={available} />
          </div>
        </div>
      </section>

      {recommendation && <p className="why">{mentor.name} {recommendation.reason}.</p>}

      <Section title="About">
        {mentor.bio ? <p className="pre">{mentor.bio}</p> : <Missing />}
      </Section>

      <Section title="Experience">
        <div className="profile-facts">
          <div className="fact"><span className="muted small">Years of experience</span><strong>{years > 0 ? `${years} year${years === 1 ? '' : 's'}` : '—'}</strong></div>
          <div className="fact"><span className="muted small">Education</span><strong>{mentor.education || '—'}</strong></div>
          <div className="fact"><span className="muted small">Schedule</span><strong>{mentor.availability || '—'}</strong></div>
        </div>
        {mentor.experience ? <p className="pre">{mentor.experience}</p> : <Missing />}
      </Section>

      <Section title="Certificates">
        {certificates.length
          ? <ul className="cert-list">{certificates.map((c, i) => <li key={`${c}-${i}`}>{c}</li>)}</ul>
          : <Missing />}
      </Section>

      <Section title="Expertise and support">
        <p><strong>Expertise</strong><br />{mentor.expertise?.length ? <Tags list={mentor.expertise} /> : <Missing />}</p>
        <p><strong>Can help with</strong><br />{mentor.support?.length ? <Tags list={mentor.support} /> : <Missing />}</p>
      </Section>

      <Section title="CV">
        {url
          ? <a className="btn" href={url} target="_blank" rel="noopener noreferrer">Open CV (new tab)</a>
          : <p className="muted small">This mentor has not shared a CV link.</p>}
      </Section>

      <section className="card profile-section" id="request">
        <h2>Request {mentor.name} as your mentor</h2>
        {sentTo ? (
          <p className="notice" role="status">Request sent to {sentTo}. You can cancel it from <Link to="/student">your dashboard</Link> until the mentor accepts.</p>
        ) : open ? (
          <p className="notice" role="status">You already have an open request{open.mentorName ? ` with ${open.mentorName}` : ''}. Cancel it from <Link to="/student">your dashboard</Link> if you want to ask a different mentor.</p>
        ) : !available ? (
          <p className="notice" role="status">This mentor is unavailable for new requests.</p>
        ) : (
          <RequestForm student={{ id: user.uid, name: profile.name }} mentor={mentor}
            reason={recommendation?.reason ?? 'Selected from the mentor directory.'} onSent={setSentTo} />
        )}
      </section>
    </div>
  );
}
