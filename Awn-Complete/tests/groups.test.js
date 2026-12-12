import assert from 'node:assert/strict';
import {
    acceptedStudents, addTask, cleanGroup, editTask, groupProgress, memberProgress, removeTask, toggleTask, unassignMembers,
    MAX_GROUP_MEMBERS, MAX_GROUP_TASKS,
} from '../src/groupPolicy.js';

let n = 0; const t = (name, fn) => { fn(); n++; console.log('PASS', name); };
const a = { id: 'a', name: 'Lama' }; const b = { id: 'b', name: 'Khalid' };
const ids = ['a', 'b'];

t('accepted students are unique and only from accepted requests', () => {
    const reqs = [
        { status: 'accepted', studentId: 'a', studentName: 'Lama' }, { status: 'accepted', studentId: 'a', studentName: 'Lama' },
        { status: 'pending', studentId: 'b', studentName: 'Khalid' }, { status: 'completed', studentId: 'c', studentName: 'Hana' },
    ];
    assert.deepEqual(acceptedStudents(reqs), [a]);
});
t('group needs a name and at least one student', () => {
    assert.throws(() => cleanGroup({ name: ' ', members: [a] }), /name/);
    assert.throws(() => cleanGroup({ name: 'Team', members: [] }), /at least one student/);
});
t('group is trimmed and duplicate members are removed', () => {
    const g = cleanGroup({ name: '  Team  ', description: ' d ', members: [a, a, b] });
    assert.deepEqual(g, { name: 'Team', description: 'd', memberIds: ids, members: [a, b] });
});
t('group member limit', () => {
    const many = Array.from({ length: MAX_GROUP_MEMBERS + 1 }, (_, i) => ({ id: `s${i}`, name: `S${i}` }));
    assert.throws(() => cleanGroup({ name: 'Team', members: many }), /up to/);
});
t('add task validates text and assignee', () => {
    assert.throws(() => addTask([], '  ', '', ids), /Write the task/);
    assert.throws(() => addTask([], 'x', 'zzz', ids), /group members/);
    const tasks = addTask([], ' Draft ', 'a', ids);
    assert.equal(tasks.length, 1); assert.equal(tasks[0].text, 'Draft'); assert.equal(tasks[0].done, false); assert.equal(tasks[0].assigneeId, 'a');
});
t('task limit', () => {
    let tasks = [];
    for (let i = 0; i < MAX_GROUP_TASKS; i++) tasks = addTask(tasks, `t${i}`, '', ids);
    assert.throws(() => addTask(tasks, 'one more', '', ids), /up to/);
});
t('toggle, edit and remove change only the chosen task', () => {
    let tasks = addTask(addTask([], 'one', 'a', ids), 'two', 'b', ids);
    const [first, second] = tasks;
    tasks = toggleTask(tasks, first.id); assert.equal(tasks[0].done, true); assert.equal(tasks[1].done, false);
    tasks = editTask(tasks, second.id, { text: 'second', assigneeId: 'a' }, ids); assert.equal(tasks[1].text, 'second'); assert.equal(tasks[1].assigneeId, 'a');
    tasks = editTask(tasks, second.id, { assigneeId: '' }, ids); assert.equal(tasks[1].assigneeId, '');
    tasks = removeTask(tasks, first.id); assert.deepEqual(tasks.map((x) => x.id), [second.id]);
});
t('changing a task that was removed meanwhile gives a clear error', () => {
    assert.throws(() => toggleTask([], 'gone'), /no longer exists/);
});
t('removed students become unassigned but tasks are kept', () => {
    const tasks = unassignMembers(addTask(addTask([], 'one', 'a', ids), 'two', 'b', ids), ['a']);
    assert.deepEqual(tasks.map((x) => x.assigneeId), ['', 'b']); assert.equal(tasks.length, 2);
});
t('progress for the group and for each member', () => {
    let tasks = [];
    ['a', 'a', 'b', ''].forEach((who, i) => { tasks = addTask(tasks, `t${i}`, who, ids); });
    tasks = toggleTask(tasks, tasks[0].id); tasks = toggleTask(tasks, tasks[2].id);
    assert.deepEqual(groupProgress(tasks), { total: 4, done: 2, pct: 50 });
    assert.deepEqual(memberProgress(tasks, 'a'), { total: 2, done: 1, pct: 50 });
    assert.deepEqual(memberProgress(tasks, 'b'), { total: 1, done: 1, pct: 100 });
    assert.deepEqual(groupProgress([]), { total: 0, done: 0, pct: 0 });
});
console.log(`\n${n} group tests passed`);