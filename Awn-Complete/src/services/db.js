import { db } from '../firebase';
import {
  collection, doc, getDoc, getDocs, setDoc, addDoc, updateDoc, deleteDoc, query, where,
  onSnapshot, runTransaction, serverTimestamp,
} from 'firebase/firestore';
import { requestMessage, isOpen, MAX_REQUEST_MESSAGE, MAX_ACTIONS } from './requestPolicy';
import { isMentorAvailable } from '../mentorAvailability';
import { cleanGroup, unassignMembers } from '../groupPolicy';

export { MAX_REQUEST_MESSAGE, MAX_ACTIONS };
const withId = (d) => ({ id: d.id, ...d.data() });

/* ---------- users ---------- */
export const getProfile = async (uid) => { const s = await getDoc(doc(db, 'users', uid)); return s.exists() ? withId(s) : null; };
export const saveProfile = (uid, data) => setDoc(doc(db, 'users', uid), data, { merge: true });
export const listUsers = async (role) => (await getDocs(query(collection(db, 'users'), where('role', '==', role)))).docs.map(withId);
export const subscribeMentors = (onData, onError) =>
    onSnapshot(query(collection(db, 'users'), where('role', '==', 'mentor')), (s) => onData(s.docs.map(withId)), onError);
// Only the manual switch controls new requests (capacity counters are retired)
export const setAvailability = (uid, isAvailable) => saveProfile(uid, { isAvailable: Boolean(isAvailable) });

/* ---------- requests ---------- */
export const listRequests = async (field, id) => {
  const ref = collection(db, 'requests');
  return (await getDocs(field ? query(ref, where(field, '==', id)) : ref)).docs.map(withId);
};

export async function sendRequest(student, mentor, reason, message = '') {
  const note = requestMessage(message);
  if (!isMentorAvailable(mentor)) throw new Error('This mentor is unavailable for new requests.');
  const open = (await listRequests('studentId', student.id)).filter(isOpen);
  if (open.length) throw new Error('You already have an open request. Wait for a reply or cancel it before sending another.');
  return addDoc(collection(db, 'requests'), {
    studentId: student.id, studentName: student.name, mentorId: mentor.id, mentorName: mentor.name,
    reason, message: note, status: 'pending', goal: '', actions: [], createdAt: serverTimestamp(),
  });
}
const setStatus = (id, patch) => updateDoc(doc(db, 'requests', id), patch);
export const respond = (id, accept) => setStatus(id, { status: accept ? 'accepted' : 'declined' });
export const cancelRequest = (id) => setStatus(id, { status: 'cancelled' });
export const completeRequest = (id) => setStatus(id, { status: 'completed', completedAt: serverTimestamp() });
export const saveTracking = (id, goal, actions) => updateDoc(doc(db, 'requests', id), { goal, actions: actions.slice(0, MAX_ACTIONS) });

/* ---------- project groups ---------- */
const watchGroups = (field, op, value) => (onData, onError) =>
    onSnapshot(query(collection(db, 'groups'), where(field, op, value)), (s) => onData(s.docs.map(withId)), onError);
export const subscribeMentorGroups = (uid, onData, onError) => watchGroups('mentorId', '==', uid)(onData, onError);
export const subscribeStudentGroups = (uid, onData, onError) => watchGroups('memberIds', 'array-contains', uid)(onData, onError);
export const subscribeGroup = (id, onData, onError) =>
    onSnapshot(doc(db, 'groups', id), (s) => onData(s.exists() ? withId(s) : null), onError);

export const createGroup = (mentor, input) => addDoc(collection(db, 'groups'), {
  mentorId: mentor.id, mentorName: mentor.name, ...cleanGroup(input), tasks: [],
  createdAt: serverTimestamp(), updatedAt: serverTimestamp(),
});

// Mentor edits info/members; tasks of removed students become unassigned
export const updateGroupInfo = (id, input) => runTransaction(db, async (tx) => {
  const ref = doc(db, 'groups', id); const snap = await tx.get(ref);
  if (!snap.exists()) throw new Error('This group no longer exists.');
  const old = snap.data(); const next = cleanGroup(input);
  const removed = (old.memberIds || []).filter((m) => !next.memberIds.includes(m));
  tx.update(ref, { ...next, tasks: unassignMembers(old.tasks || [], removed), updatedAt: serverTimestamp() });
});

// Applies change(tasks, group) to the latest saved tasks so two people never overwrite each other
export const changeGroupTasks = (id, change) => runTransaction(db, async (tx) => {
  const ref = doc(db, 'groups', id); const snap = await tx.get(ref);
  if (!snap.exists()) throw new Error('This group no longer exists.');
  const group = snap.data();
  tx.update(ref, { tasks: change(group.tasks || [], group), updatedAt: serverTimestamp() });
});
export const deleteGroup = (id) => deleteDoc(doc(db, 'groups', id));