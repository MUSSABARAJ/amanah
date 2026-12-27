// node --test tests/core.test.js   The money arithmetic and the privacy of the donor report.
const test = require('node:test'), assert = require('node:assert/strict'), C = require('../core.js');
const ledger = (entries, people = []) => ({ app: 'amanah', v: 1, org: { name: 'x', cur: 'JOD' }, funds: [{ id: 'gen', name: '', pub: true }, { id: 'p', name: 'Secret fund', pub: false }], people, entries, counts: [], seq: {} });
const e = (k, amt, o) => ({ id: String(Math.random()), no: '', k, amt, date: '2026-05-01', m: 'cash', f: 'gen', cat: k === 'out' ? 'food' : '', ...o });

test('amounts as people write them', () => {
  for (const [s, d, want] of [['1,250.5', 3, 1250.5], ['1.250,50', 3, 1250.5], ['١٬٢٥٠٫٥', 3, 1250.5], ['50.000', 3, 50], ['50.000', 0, 50000], ['1,5', 2, 1.5], ['-5', 2, 0], ['abc', 2, 0]]) assert.equal(C.num(s, d), want, s);
  assert.equal(C.toMinor('12.345', 'JOD'), 12345); assert.equal(C.toMinor('0.1', 'USD') + C.toMinor('0.2', 'USD'), 30);
});
test('balances: moves change accounts, not the total; cancelled entries do not count', () => {
  const S = ledger([e('open', 1000), e('in', 500, { m: 'bank' }), e('out', 200), e('move', 300, { m: 'bank', to: 'cash' }), e('in', 9999, { void: '2026' })]);
  assert.equal(C.total(S), 1300); assert.equal(C.account(S, 'cash'), 1100); assert.equal(C.account(S, 'bank'), 200);
});
test('the donor report names nobody and hides small numbers of families', () => {
  const people = Array.from({ length: 5 }, (_, i) => ({ id: 'b' + i, code: 'B-' + i, name: 'Family' + i, ph: '0790000' + i, size: 4, area: 'Hidden street', need: '', note: 'private note' }));
  const S = n => ledger([e('in', 5000, { who: 'Donor name', f: 'p' }), ...people.slice(0, n).map(p => e('out', 100, { bs: [p.id], note: 'private note', item: '' }))], people);
  const few = C.report(S(4), '2026-01-01', '2026-12-31'), more = C.report(S(5), '2026-01-01', '2026-12-31');
  assert.equal(few.families, null); assert.equal(few.people, null); assert.equal(more.families, 5); assert.equal(more.closing, 4500);
  assert(!/Family|079|Hidden|private|Donor|Secret|B-/.test(JSON.stringify([few, more])));
});
test('a restored file is checked', () => {
  assert.equal(C.clean({ app: 'other' }), null); assert.equal(C.clean(ledger([e('in', 5, { date: 'x' })])), null);
  assert.equal(C.clean(ledger([e('in', 5.5)])).entries[0].amt, 0);
});
