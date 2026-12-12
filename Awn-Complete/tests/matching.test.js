import assert from 'node:assert/strict';
import { score, recommendMentors, recommendStudents, suggestFormat } from '../src/matching.js';
import { SEED_USERS, SEED_MENTORS } from './fixtures/matchingProfiles.js';
const lama = SEED_USERS[0], noura = SEED_MENTORS[1];
let n = 0; const t = (name, fn) => { fn(); n++; console.log('PASS', name); };

t('fixtures contain 10 students and 5 mentors', () => { assert.equal(SEED_USERS.length, 10); assert.equal(SEED_MENTORS.length, 5); });
t('PDF scenario: Lama vs Dr. Noura = 4', () => assert.equal(score(lama, noura).total, 4));
t('Dr. Noura is Lama\'s #1 recommendation', () => assert.equal(recommendMentors(lama, SEED_MENTORS)[0].person.name, 'Dr. Noura S.'));
t('only the three highest-ranked mentors are returned', () => {
  const mentors = [
    ...SEED_MENTORS,
    ...['a', 'b', 'c'].map((id) => ({ ...noura, id })),
  ];
  assert.deepEqual(recommendMentors(lama, mentors).map(({ person }) => person.id), [noura.id, 'a', 'b']);
});
t('unavailable mentors are excluded despite matching tags', () => {
  const mentors = SEED_MENTORS.map((m) => (m.id === noura.id ? { ...m, isAvailable: false } : m));
  assert.ok(!recommendMentors(lama, mentors).some((r) => r.person.id === noura.id));
});
t('no match when nothing overlaps (Req 17)', () => assert.deepEqual(recommendMentors({ fields: ['zzz'], needs: ['zzz'] }, SEED_MENTORS), []));
t('no match when all mentors are unavailable (Req 17)', () => assert.deepEqual(recommendMentors(lama, SEED_MENTORS.map((m) => ({ ...m, isAvailable: false }))), []));
t('tag matching ignores case and spaces', () => assert.equal(score({ fields: [' AI '], needs: [] }, { expertise: ['ai'], support: [] }).total, 2));
t('formula weights: 2 per interest and 2 per need', () => assert.equal(score({ fields: ['a', 'b'], needs: ['c'] }, { expertise: ['a', 'b'], support: ['c'] }).total, 6));
t('reverse list: Khalid (6) outranks Lama (4) for Noura', () => { const r = recommendStudents(noura, SEED_USERS); assert.equal(r[0].person.name, 'Khalid S.'); assert.equal(r[0].s.total, 6); assert.ok(r.some((x) => x.person.name === 'Lama A.' && x.s.total === 4)); });
t('legacy completed mentors are eligible and incomplete mentors are excluded', () => {
  const legacy = { ...noura };
  delete legacy.isAvailable;
  assert.equal(recommendMentors(lama, [legacy]).length, 1);
  assert.deepEqual(recommendMentors(lama, [{ ...noura, profileComplete: false }]), []);
});
t('duplicate interest and need tags score once per comparison', () => {
  const student = { fields: ['AI', ' ai ', ''], needs: ['research', 'Research'] };
  const mentor = { expertise: ['ai', 'research'], support: ['Research'] };
  assert.equal(score(student, mentor).total, 4);
});
t('meeting format mapping (Req 13)', () => { assert.equal(suggestFormat(['pitch']), 'Video call'); assert.equal(suggestFormat(['document review']), 'Async review'); });
console.log(`\n${n} tests passed`);
