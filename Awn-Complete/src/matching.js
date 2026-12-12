import { isMentorAvailable } from './mentorAvailability.js';

const norm = (a) => [...new Set((a || []).map((s) => String(s).trim().toLowerCase()).filter(Boolean))];
const shared = (a, b) => { const s = new Set(norm(b)); return norm(a).filter((x) => s.has(x)); };

// "expertise" for the need match = mentor expertise tags + support areas (both describe what the mentor can help with)
export function score(student, mentor) {
  const field = shared(student.fields, mentor.expertise);
  const need = shared(student.needs, [...(mentor.expertise || []), ...(mentor.support || [])]);
  return { total: 2 * field.length + 2 * need.length, field, need };
}
export function reason(s) {
  const p = [];
  if (s.field.length) p.push(`shares your field (${s.field.join(', ')})`);
  if (s.need.length) p.push(`can help with ${s.need.join(', ')}`);
  return p.join(' and ');
}
const rank = (items, mk, limit) => items.map(mk).filter((r) => r.s.field.length + r.s.need.length > 0)
  .sort((a, b) => b.s.total - a.s.total).slice(0, limit).map((r) => ({ ...r, reason: reason(r.s) }));

// Only available mentors with shared tags are eligible for the top three.
export const recommendMentors = (student, mentors) =>
  rank(mentors.filter(isMentorAvailable), (m) => ({ person: m, s: score(student, m) }), 3);
// Req 8: same formula in reverse for a mentor
export const recommendStudents = (mentor, students, limit = 5) =>
  rank(students, (st) => ({ person: st, s: score(st, mentor) }), limit);

// Req 13: fixed need -> format mapping
const FORMATS = [['pitch', 'Video call'], ['research', 'Video call'], ['interview', 'Video call'], ['validation', 'Video call'],
  ['document', 'Async review'], ['writing', 'Async review'], ['code', 'Async review'], ['feedback', 'Video call']];
export function suggestFormat(needs) {
  const n = norm(needs).join(' ');
  const hit = FORMATS.find(([k]) => n.includes(k));
  return hit ? hit[1] : 'Video call';
}
