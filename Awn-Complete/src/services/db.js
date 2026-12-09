import { db } from '../firebase';
import { collection, doc, getDoc, getDocs, setDoc, addDoc, updateDoc, query, where, runTransaction, writeBatch, serverTimestamp } from 'firebase/firestore';
import { ALL_SEED } from '../data/seed';

const withId = (d) => ({ id: d.id, ...d.data() });
export const getProfile = async (uid) => { const s = await getDoc(doc(db, 'users', uid)); return s.exists() ? withId(s) : null; };
export const saveProfile = (uid, data) => setDoc(doc(db, 'users', uid), data, { merge: true });
export const listUsers = async (role) => (await getDocs(query(collection(db, 'users'), where('role', '==', role)))).docs.map(withId);
export const listRequests = async (field, id) => {
  const ref = collection(db, 'requests');
  return (await getDocs(field ? query(ref, where(field, '==', id)) : ref)).docs.map(withId);
};

// Req 3: exactly one request at a time (blocked while one is pending or accepted)
export const MAX_REQUEST_MESSAGE = 500;
export const MIN_REQUEST_MESSAGE = 20;
// Request lifecycle: pending -> accepted -> completed, or pending -> declined / cancelled
export const isOpen = (r) => r.status === 'pending' || r.status === 'accepted';

export async function sendRequest(student, mentor, reason, message = '') {
  const note = message.trim();
  if (note.length < MIN_REQUEST_MESSAGE) {
    throw new Error(`Write at least ${MIN_REQUEST_MESSAGE} characters explaining why you are asking this mentor.`);
  }
  if (note.length > MAX_REQUEST_MESSAGE) {
    throw new Error(`Keep your message to ${MAX_REQUEST_MESSAGE} characters or fewer.`);
  }
  const open = (await listRequests('studentId', student.id)).filter(isOpen);
  if (open.length) throw new Error('You already have an open request. Cancel it or wait for a reply before sending another.');
  return addDoc(collection(db, 'requests'), { studentId: student.id, studentName: student.name, mentorId: mentor.id, mentorName: mentor.name,
    reason, message: note, status: 'pending', goal: '', actions: [], createdAt: serverTimestamp() });
}

// Student withdraws a request, only while the mentor has not answered it yet
export const cancelRequest = (reqId) => runTransaction(db, async (tx) => {
  const rRef = doc(db, 'requests', reqId); const r = await tx.get(rRef);
  if (!r.exists()) throw new Error('Request not found.');
  const status = r.data().status;
  if (status === 'cancelled') throw new Error('This request was already cancelled.');
  if (status !== 'pending') throw new Error('The mentor already replied, so this request can no longer be cancelled. Refresh to see the latest status.');
  tx.update(rRef, { status: 'cancelled' });
});

// Req 7 + 9: accept/decline; accept lowers remaining capacity by 1 atomically
export const respond = (reqId, accept) => runTransaction(db, async (tx) => {
  const rRef = doc(db, 'requests', reqId); const r = await tx.get(rRef);
  if (!r.exists() || r.data().status !== 'pending') throw new Error('This request was already answered or cancelled by the student.');
  if (!accept) return tx.update(rRef, { status: 'declined' });
  const mRef = doc(db, 'users', r.data().mentorId); const m = await tx.get(mRef);
  if (!(m.data().remaining > 0)) throw new Error('No remaining capacity.');
  tx.update(mRef, { remaining: m.data().remaining - 1 });
  tx.update(rRef, { status: 'accepted' });
});

// Mentor closes the mentorship when the work is done: the spot is given back and the student is free to ask again
export const finishMentorship = (reqId) => runTransaction(db, async (tx) => {
  const rRef = doc(db, 'requests', reqId); const r = await tx.get(rRef);
  if (!r.exists() || r.data().status !== 'accepted') throw new Error('This mentorship is not active anymore.');
  const mRef = doc(db, 'users', r.data().mentorId); const m = await tx.get(mRef);
  const { capacity = 0, remaining = 0 } = m.data();
  tx.update(mRef, { remaining: Math.min(capacity, remaining + 1) });
  tx.update(rRef, { status: 'completed', completedAt: serverTimestamp() });
});
// Req 5: one goal + action items. The original PDF limit is 2; set this to 2 to go back to it.
export const MAX_ACTIONS = 10;
export const saveTracking = (reqId, goal, actions) => updateDoc(doc(db, 'requests', reqId), { goal, actions: actions.slice(0, MAX_ACTIONS) });

export async function seedMockData() { // Req 16: 10 students + 5 mentors
  const b = writeBatch(db);
  ALL_SEED.forEach(({ id, ...d }) => b.set(doc(db, 'users', id), d));
  await b.commit();
}