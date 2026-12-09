import assert from 'node:assert/strict';
import { score, recommendMentors, recommendStudents, suggestFormat } from '../src/matching.js';
import { SEED_USERS, SEED_MENTORS } from '../src/data/seed.js';
const lama = SEED_USERS[0], noura = SEED_MENTORS[1];
let n = 0; const t = (name, fn) => { fn(); n++; console.log('PASS', name); };

t('seed has 10 students and 5 mentors', () => { assert.equal(SEED_USERS.length, 10); assert.equal(SEED_MENTORS.length, 5); });
t('PDF scenario: Lama vs Dr. Noura = 5', () => assert.equal(score(lama, noura).total, 5));
t('Dr. Noura is Lama\'s #1 recommendation', () => assert.equal(recommendMentors(lama, SEED_MENTORS)[0].person.name, 'Dr. Noura S.'));
t('at most 3 mentors returned', () => assert.ok(recommendMentors(lama, SEED_MENTORS).length <= 3));
t('mentor at capacity 0 is excluded (Req 9/11)', () => {
  const full = SEED_MENTORS.map((m) => (m.id === noura.id ? { ...m, remaining: 0 } : m));
  assert.ok(!recommendMentors(lama, full).some((r) => r.person.id === noura.id));
});
t('no match when nothing overlaps (Req 17)', () => assert.deepEqual(recommendMentors({ fields: ['zzz'], needs: ['zzz'] }, SEED_MENTORS), []));
t('no match when all mentors are full (Req 17)', () => assert.deepEqual(recommendMentors(lama, SEED_MENTORS.map((m) => ({ ...m, remaining: 0 }))), []));
t('tag matching ignores case and spaces', () => assert.equal(score({ fields: [' AI '], needs: [] }, { expertise: ['ai'], support: [], remaining: 1 }).total, 3));
t('formula weights: 2 field + 2 need + 1 capacity', () => assert.equal(score({ fields: ['a', 'b'], needs: ['c'] }, { expertise: ['a', 'b'], support: ['c'], remaining: 2 }).total, 7));
t('reverse list: Khalid (7) outranks Lama (5) for Noura', () => { const r = recommendStudents(noura, SEED_USERS); assert.equal(r[0].person.name, 'Khalid S.'); assert.equal(r[0].s.total, 7); assert.ok(r.some((x) => x.person.name === 'Lama A.' && x.s.total === 5)); });
t('meeting format mapping (Req 13)', () => { assert.equal(suggestFormat(['pitch']), 'Video call'); assert.equal(suggestFormat(['document review']), 'Async review'); });
console.log(`\n${n} tests passed`);
