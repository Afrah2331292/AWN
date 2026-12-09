// Score = 2 x (shared field/interest tags) + 2 x (shared need <-> expertise tags) + 1 x (mentor has capacity > 0)
const norm = (a) => [...new Set((a || []).map((s) => String(s).trim().toLowerCase()).filter(Boolean))];
const shared = (a, b) => { const s = new Set(norm(b)); return norm(a).filter((x) => s.has(x)); };

// "expertise" for the need match = mentor expertise tags + support areas (both describe what the mentor can help with)
export function score(student, mentor) {
  const field = shared(student.fields, mentor.expertise);
  const need = shared(student.needs, [...(mentor.expertise || []), ...(mentor.support || [])]);
  const cap = Number(mentor.remaining) > 0 ? 1 : 0;
  return { total: 2 * field.length + 2 * need.length + cap, field, need, cap };
}
export function reason(s) {
  const p = [];
  if (s.field.length) p.push(`shares your field (${s.field.join(', ')})`);
  if (s.need.length) p.push(`can help with ${s.need.join(', ')}`);
  return p.length ? p.join(' and ') : 'has capacity';
}
const rank = (items, mk, limit) => items.map(mk).filter((r) => r.s.field.length + r.s.need.length > 0)
  .sort((a, b) => b.s.total - a.s.total).slice(0, limit).map((r) => ({ ...r, reason: reason(r.s) }));

// Req 11: only mentors with capacity > 0 are scored. Req 12: top 3, ties arbitrary. Req 17: [] => "no match yet".
export const recommendMentors = (student, mentors) =>
  rank(mentors.filter((m) => Number(m.remaining) > 0), (m) => ({ person: m, s: score(student, m) }), 3);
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
