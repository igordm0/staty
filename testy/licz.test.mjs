import test from 'node:test';
import assert from 'node:assert/strict';
import * as L from '../strona/licz.js';
import { rozbierz } from '../strona/szukaj.js';

const m = (w, x = {}) => ({ w, t: 0, A: [], B: [], ...x });
test('bilans i serie', () => {
  const ms = [1, 1, 0, 1, 1, 1, 0, 0].map((w) => m(w));
  assert.deepEqual(L.bilans(ms), { n: 8, w: 5, l: 3, wr: 0.625 });
  assert.deepEqual(L.serie(ms), { teraz: -2, wygranych: 3, porazek: 2 });
  assert.deepEqual(L.bilans([]), { n: 0, w: 0, l: 0, wr: null });
  assert.equal(L.serie([]).teraz, 0);
});
test('forma z okna', () => {
  const k = L.kroczaca([1, 0, 1, 1, 0].map((w) => m(w)), 2);
  assert.deepEqual(k.map((x) => x.wr), [0.5, 0.5, 1, 0.5]);
});
test('winrate z graczem i przeciwko niemu', () => {
  const ms = [m(1, { A: [[1], [2]], B: [[3]] }), m(0, { A: [[1]], B: [[2]] }), m(1, { A: [[1]], B: [[2]] })];
  const g = Object.fromEntries(L.gracze(ms, 'A').map((x) => [x.id, [x.w, x.l]]));
  assert.deepEqual(g, { 1: [2, 1], 2: [1, 0] });
  assert.deepEqual(L.gracze(ms, 'B').find((x) => x.id === 2).n, 2);
});
test('statystyki CS liczone z sum, ADR ważony rundami', () => {
  const s = L.statyCs([m(1, { ro: 20, s: [13, 7], ja: { k: 20, d: 10, hs: 10, adr: 100, en: 2, ew: 1 } }), m(0, { ro: 30, s: [14, 16], ja: { k: 10, d: 20, hs: 2, adr: 50 } }), m(1)]);
  assert.equal(s.n, 2); assert.equal(s.kd, 1); assert.equal(s.kr, 0.6); assert.equal(s.adr, 70); assert.equal(s.hs, 0.4); assert.equal(s.wejscia, 0.5); assert.equal(s.runda, 27 / 50);
});
test('statystyki LoL', () => {
  const s = L.statyLol([m(1, { c: 1800, tr: 'solo', ja: { k: 5, d: 5, a: 10, cs: 240, g: 12000, dmg: 30000, v: 30, kt: 30 } }), m(0, { c: 1200, tr: 'aram', ja: { k: 5, d: 5, a: 10, cs: 40, g: 8000, dmg: 20000, v: 0, kt: 30 } })]);
  assert.equal(s.kda, 3); assert.equal(s.cs, 8); assert.equal(s.g, 400); assert.equal(s.kp, 0.5); assert.equal(s.c, 1500);
  assert.equal(L.statyLol([]).kda, null);
});
test('sesje i mecz po porażce', () => {
  const h = 3600e3, s = L.sesje([m(1, { t: 0 }), m(0, { t: h }), m(1, { t: 2 * h }), m(1, { t: 20 * h })]);
  assert.deepEqual(s.map((x) => [x.nr, x.po]), [[1, null], [2, 1], [3, 0], [1, null]]);
});
test('rangi na jednej osi', () => {
  assert.equal(L.rangaTekst({ tier: 'PLATINUM', div: 'I' }), 'Platyna I');
  assert.equal(L.rangaLp({ tier: 'EMERALD', div: 'IV', lp: 0 }), 2000);
  assert.equal(L.lpTekst(1913), 'Platyna I, 13 LP');
  assert.equal(L.lpTekst(L.rangaLp({ tier: 'MASTER', div: 'I', lp: 40 })), 'Mistrz+ 40 LP');
});
test('pełne pola: zero, które znaczy „nie dotyczy”, nie psuje średniej', () => {
  const ms = [m(1), m(0), m(1)], w = [[10], [0], [20]];
  assert.equal(L.pelne(0, w, [0, 1, 2], ms, 's').sr, 10);
  assert.equal(L.pelne(0, w, [0, 1, 2], ms, 's', true).sr, 15);
  assert.equal(L.pelne(0, w, [0, 1, 2], ms, 's').rek, 20); assert.equal(L.pelne(0, w, [0, 1, 2], ms, 'm').rek, 10);
});
test('czas na szaro liczony bez Areny', () => {
  const s = L.statyLol([m(1, { c: 1800, tr: 'solo', ja: { zy: 100 } }), m(1, { c: 1800, tr: 'arena', ja: { zy: 0 } })]);
  assert.equal(s.zy, 100);
});

test('dni grania: rekord, najlepszy, najgorszy i przerwa', () => {
  const D = (d, ...w) => w.map((x) => ({ t: Date.parse(d + 'T12:00:00Z'), w: x })), k = (t) => new Date(t).toISOString().slice(0, 10);
  const x = L.dni([...D('2026-01-01', 1, 1), ...D('2026-01-02', 0, 0, 0, 1), ...D('2026-01-10', 1), ...D('2026-01-12', 1, 0)], k);
  assert.deepEqual([x.ile, x.najwiecej.d, x.najlepszy.d, x.najgorszy.d, x.przerwa], [4, '2026-01-02', '2026-01-01', '2026-01-02', { n: 7, od: '2026-01-02', doo: '2026-01-10' }]);
  assert.equal(L.dni([], k), null);
});

test('wklejone nicki z czatu, listy i po przecinku', () => {
  assert.deepEqual(rozbierz('Ala Ma #EUNE dołącza do pokoju\nBob#1 joined the lobby\nBob#1'), ['Ala Ma#EUNE', 'Bob#1']);
  assert.deepEqual(rozbierz('ala, bob ;  celina'), ['ala', 'bob', 'celina']);
  assert.deepEqual(rozbierz('Zwykły nick#EUW'), ['Zwykły nick#EUW']);
});
