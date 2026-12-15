import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { ErrorBox, Loading } from './Shared';
import GroupCards from './GroupCards';

// Student dashboard section: project groups the mentor added this student to
export default function StudentGroups() {
    const { user, data: { subscribeStudentGroups } } = useAuth();
    const [groups, setGroups] = useState(null); const [error, setError] = useState(null);
    useEffect(() => subscribeStudentGroups(user.uid, setGroups, setError), [user.uid, subscribeStudentGroups]);

    return (
        <section className="card" aria-labelledby="student-groups">
            <h2 id="student-groups">Project groups</h2>
            <ErrorBox error={error} />
            {!error && !groups && <Loading />}
            {groups && !groups.length && <p className="muted">No groups yet. Your mentor can add you to a project group.</p>}
            {groups?.length > 0 && <GroupCards groups={groups} />}
        </section>
    );
}
