import { Link } from 'react-router-dom';
import { Progress } from './Dash';
import { groupProgress } from '../groupPolicy';

const created = (g) => g.createdAt?.seconds || 0;

// Cards that link to the shared group page, with the group's overall progress
export default function GroupCards({ groups }) {
    const sorted = [...groups].sort((a, b) => created(b) - created(a));
    return (
        <div className="grid two">
            {sorted.map((g) => {
                const { done, total } = groupProgress(g.tasks);
                return (
                    <Link className="card inner group-card" to={`/groups/${g.id}`} key={g.id}>
                        <h3>{g.name}</h3>
                        <p className="small muted">{(g.members || []).length} student(s) · Mentor: {g.mentorName}</p>
                        <Progress value={done} max={total} label={`${g.name} progress`} />
                        <p className="small">{total ? `${done} of ${total} tasks done` : 'No tasks yet'}</p>
                    </Link>);
            })}
        </div>
    );
}