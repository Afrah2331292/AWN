import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { ErrorBox, Loading } from './Shared';
import GroupForm from './GroupForm';
import GroupCards from './GroupCards';

// Mentor dashboard section: create project groups from accepted students
export default function MentorGroups({ students }) {
    const { user, profile, data: { subscribeMentorGroups, createGroup } } = useAuth();
    const [groups, setGroups] = useState(null); const [error, setError] = useState(null);
    const [creating, setCreating] = useState(false);
    useEffect(() => subscribeMentorGroups(user.uid, setGroups, setError), [user.uid, subscribeMentorGroups]);

    return (
        <section className="card" aria-labelledby="mentor-groups">
            <div className="between">
                <h2 id="mentor-groups">Project groups</h2>
                {!creating && <button className="ghost" onClick={() => setCreating(true)}>+ New group</button>}
            </div>
            {creating && (
                <GroupForm students={students} submitText="Create group" onCancel={() => setCreating(false)}
                           onSubmit={async (input) => { await createGroup({ id: user.uid, name: profile.name }, input); setCreating(false); }} />
            )}
            <ErrorBox error={error} />
            {!error && !groups && <Loading />}
            {groups && !groups.length && !creating && <p className="muted">No groups yet. Create one so your students can work on a project together and you can follow their progress.</p>}
            {groups?.length > 0 && <GroupCards groups={groups} />}
        </section>
    );
}