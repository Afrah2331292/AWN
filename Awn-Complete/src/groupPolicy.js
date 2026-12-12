// Rules for project groups. Pure functions only, so they can be unit tested.
export const MAX_GROUP_MEMBERS = 10;
export const MAX_GROUP_TASKS = 30;
export const MAX_TASK_LENGTH = 140;
export const MAX_GROUP_NAME = 80;
export const MAX_GROUP_DESCRIPTION = 500;

export const newTaskId = () => globalThis.crypto?.randomUUID?.()
    ?? `t${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;

// Unique students the mentor currently works with (accepted requests)
export function acceptedStudents(requests = []) {
    const byId = new Map();
    requests.filter((r) => r.status === 'accepted')
        .forEach((r) => byId.set(r.studentId, { id: r.studentId, name: r.studentName }));
    return [...byId.values()];
}

export function cleanGroup({ name = '', description = '', members = [] } = {}) {
    const n = String(name).trim(); const d = String(description).trim();
    if (n.length < 2) throw new Error('Give the group a name (at least 2 characters).');
    if (n.length > MAX_GROUP_NAME) throw new Error(`Keep the group name to ${MAX_GROUP_NAME} characters or fewer.`);
    if (d.length > MAX_GROUP_DESCRIPTION) throw new Error(`Keep the description to ${MAX_GROUP_DESCRIPTION} characters or fewer.`);
    const unique = [...new Map(members.map((m) => [m.id, { id: m.id, name: m.name }])).values()];
    if (!unique.length) throw new Error('Choose at least one student for the group.');
    if (unique.length > MAX_GROUP_MEMBERS) throw new Error(`A group can have up to ${MAX_GROUP_MEMBERS} students.`);
    return { name: n, description: d, memberIds: unique.map((m) => m.id), members: unique };
}

export function cleanTaskText(text) {
    const t = String(text ?? '').trim();
    if (!t) throw new Error('Write the task first.');
    if (t.length > MAX_TASK_LENGTH) throw new Error(`Keep a task to ${MAX_TASK_LENGTH} characters or fewer.`);
    return t;
}

const checkAssignee = (assigneeId, memberIds = []) => {
    if (assigneeId && !memberIds.includes(assigneeId)) throw new Error('Tasks can only be assigned to group members.');
    return assigneeId || '';
};

export function addTask(tasks, text, assigneeId, memberIds) {
    if (tasks.length >= MAX_GROUP_TASKS) throw new Error(`A group can have up to ${MAX_GROUP_TASKS} tasks.`);
    return [...tasks, { id: newTaskId(), text: cleanTaskText(text), assigneeId: checkAssignee(assigneeId, memberIds), done: false }];
}

const mustFind = (tasks, id) => {
    if (!tasks.some((t) => t.id === id)) throw new Error('This task no longer exists. It may have been removed.');
};

export function toggleTask(tasks, id) {
    mustFind(tasks, id);
    return tasks.map((t) => (t.id === id ? { ...t, done: !t.done } : t));
}

export function editTask(tasks, id, patch, memberIds) {
    mustFind(tasks, id);
    return tasks.map((t) => {
        if (t.id !== id) return t;
        const next = { ...t };
        if ('text' in patch) next.text = cleanTaskText(patch.text);
        if ('assigneeId' in patch) next.assigneeId = checkAssignee(patch.assigneeId, memberIds);
        return next;
    });
}

export function removeTask(tasks, id) {
    mustFind(tasks, id);
    return tasks.filter((t) => t.id !== id);
}

// When a student leaves the group, their tasks stay but become unassigned
export const unassignMembers = (tasks, removedIds) =>
    tasks.map((t) => (removedIds.includes(t.assigneeId) ? { ...t, assigneeId: '' } : t));

export function groupProgress(tasks = []) {
    const total = tasks.length; const done = tasks.filter((t) => t.done).length;
    return { total, done, pct: total ? Math.round((done / total) * 100) : 0 };
}
export const memberProgress = (tasks = [], memberId) => groupProgress(tasks.filter((t) => t.assigneeId === memberId));