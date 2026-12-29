import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { swiat, serwer } from './atrapa.mjs';

const s = swiat(), opcje = { r429: 97, r500: 151, brak: ['EUW1_1020'] }, api = await serwer(s, opcje);
process.env.FACEIT_API = process.env.RIOT_API = api.url;
const { zbierz } = await import('../zbieraj/zbierz.mjs');
const { buduj, osoby } = await import('../zbieraj/buduj.mjs');
const { czytajLinie } = await import('../zbieraj/baza.mjs');
const { Limit } = await import('../zbieraj/klient.mjs');
const { historia } = await import('../zbieraj/faceit.mjs');
const konta = JSON.parse(fs.readFileSync(new URL('../konta.json', import.meta.url)));
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'staty-')), baza = path.join(dir, 'baza'), wyjscie = path.join(dir, 'dane');
const start = (o = {}) => zbierz({ konta, baza, klucze: { faceit: 'faceit-ok', riot: 'riot-ok' }, przerwa: 5, limity: { faceit: [[5000, 1000]], riot: [[5000, 1000]] }, log: () => {}, ...o });
const dane = (n) => JSON.parse(fs.readFileSync(path.join(wyjscie, n)));
test.after(() => { api.srv.close(); fs.rmSync(dir, { recursive: true, force: true }); });

test('pobiera wszystko mimo limitów i błędów serwera', { timeout: 120000 }, async () => {
  const w = await start();
  assert.equal(w.stan['faceit/vvvelio'].razem, s.F.length - 1); // bez anulowanego
  assert.equal(w.stan['lol/vvv-velio-euw'].razem, s.L[0].length - 1); // jeden mecz API zwraca jako 404
  assert.equal(w.stan['lol/vvv-elio-eune'].razem, s.L[1].length);
  assert.ok(api.licznik.r429 > 3);
});

test('drugie uruchomienie nic nie dubluje i dociąga tylko nowe', async () => {
  const przed = api.licznik.razem, w = await start();
  assert.equal(w.nowe, 0);
  assert.ok(api.licznik.razem - przed < 30, `za dużo zapytań: ${api.licznik.razem - przed}`);
  const nowy = structuredClone(s.L[0].at(-1)); nowy.id = nowy.m.metadata.matchId = 'EUW1_9999'; nowy.m.info.gameEndTimestamp += 1000; s.L[0].push(nowy);
  opcje.elo = 1373;
  assert.equal((await start()).nowe, 1);
  assert.deepEqual(czytajLinie(path.join(baza, 'faceit/vvvelio/elo.jsonl')).map((x) => x.elo), [1348, 1373]);
});

test('zły albo brakujący klucz nie psuje reszty ani bazy', async () => {
  const w = await start({ klucze: { faceit: 'faceit-ok', riot: 'wygasl' } });
  assert.equal(w.stan['lol/vvv-velio-euw'].blad, 'zły klucz');
  assert.ok(w.stan['lol/vvv-velio-euw'].ok, 'zostaje data ostatniego dobrego pobrania');
  assert.equal(w.stan['faceit/vvvelio'].blad, undefined);
  assert.equal((await start({ klucze: { faceit: 'faceit-ok' } })).stan['lol/vvv-elio-eune'].blad, 'brak klucza');
  await start();
});

test('przerwane pobieranie zapisuje postęp i daje się dokończyć', { timeout: 60000 }, async () => {
  const b2 = path.join(dir, 'b2'); let razem = 0, proby = 0, w; opcje.opoznienie = 2;
  do { w = await start({ baza: b2, minuty: 0.01 }); razem += w.nowe; proby++; for (const s of Object.values(w.stan)) assert.equal(s.blad, undefined, 'brak czasu to nie awaria'); } while (w.jeszcze && proby < 60);
  opcje.opoznienie = 0; while ((w = await start({ baza: b2 })).nowe) razem += w.nowe;
  assert.ok(proby > 1, 'test miał przerwać co najmniej raz');
  assert.equal(razem, s.F.length - 1 + s.L.flat().length - 1);
});

test('dane strony zgadzają się z tym, co było w API', async () => {
  await buduj({ konta, baza, wyjscie });
  const f = dane('faceit.json'), l = dane('lol.json');
  const F = s.F.filter((m) => m.h.status === 'finished');
  assert.equal(f.mecze.length, F.length);
  assert.equal(f.mecze.filter((m) => m.w).length, F.filter((m) => m.win).length);
  for (const n of [0, 1, 2]) {
    const id = `f-staly-${n}`, zNim = F.filter((m) => m.my.some((p) => p.id === id)), nr = f.gracze.indexOf(zNim[0].my.find((p) => p.id === id).nick);
    const moje = f.mecze.filter((m) => m.A.some((p) => p[0] === nr));
    assert.deepEqual([moje.length, moje.filter((m) => m.w).length], [zNim.length, zNim.filter((m) => m.win).length]);
  }
  assert.deepEqual([f.mapy.de_mirage.d, f.mapy.de_mirage.m], ['https://assets.faceit-cdn.net/de_mirage_lg.jpg', 'https://assets.faceit-cdn.net/de_mirage_sm.jpg']); assert.equal(f.mapy.de_inferno.d, undefined);
  const zn = (n) => f.znajomi[f.gracze.indexOf(F.find((m) => m.my.some((p) => p.id === `f-staly-${n}`)).my.find((p) => p.id === `f-staly-${n}`).nick)];
  assert.deepEqual([zn(0), zn(1)], [['https://distribution.faceit-cdn.net/images/f-staly-0.jpg', 8, 1600], ['', 8, 1600]], 'avatar tylko z serwera FACEIT');
  const bez = f.mecze.find((m) => m.i === '1-mecz-00003'); // mecz bez statystyk nadal liczy się do winrate
  assert.equal(bez.ja, undefined); assert.equal(bez.A.length, 4);
  for (const ki of [0, 1, 2]) {
    const L = s.L[ki].filter((m) => m.liczy && m.id !== 'EUW1_1020'), moje = l.mecze.filter((m) => m.k === ki);
    assert.deepEqual([moje.length, moje.filter((m) => m.w).length], [L.length, L.filter((m) => m.win).length]);
    for (const x of L.slice(0, 40)) {
      const m = moje.find((y) => y.i === x.id);
      assert.equal(m.ja.ch, x.mch); assert.equal(m.B.length, 5);
      if (!x.aram) assert.equal(m.B[m.o][2], x.poz); else assert.equal(m.o, undefined);
    }
  }
  assert.ok(l.pominiete.remake >= 1 && l.pominiete.wlasne >= 1);
});

test('mecze w starym formacie pobierają się ponownie, bez dubli i bez utraty', async () => {
  const f = path.join(baza, 'lol/vvv-velio-euw/mecze'), ile = () => fs.readdirSync(f).flatMap((x) => czytajLinie(path.join(f, x)));
  const przed = ile().length;
  for (const x of fs.readdirSync(f)) fs.writeFileSync(path.join(f, x), czytajLinie(path.join(f, x)).map(({ v, ...m }) => JSON.stringify(m)).join('\n') + '\n');
  opcje.brak.push('EUW1_1001');
  const w = await start(); assert.equal(w.nowe, przed - 1); assert.equal(ile().length, przed); assert.ok(ile().some((m) => m.id === 'EUW1_1001'));
  assert.equal((await start()).nowe, 0);
});

test('ta sama osoba po zmianie nicku albo klucza to nadal jedna osoba', () => {
  const o = osoby();
  const a = o.dodaj('id1', 'Stary#1'), b = o.dodaj('id1', 'Nowy#1'), c = o.dodaj('inneId', 'nowy#1'), d = o.dodaj('id2', 'Ktoś#1');
  assert.equal(o.korzen(a), o.korzen(b)); assert.equal(o.korzen(b), o.korzen(c)); assert.notEqual(o.korzen(d), o.korzen(a));
  assert.equal(o.lista()[o.korzen(a)], 'nowy#1');
});

test('długa historia FACEIT (ponad 1100 meczów) jest pobierana w całości', async () => {
  const w = Array.from({ length: 3456 }, (_, i) => ({ match_id: 'm' + i, status: 'finished', finished_at: 1.7e9 + i * 500, started_at: 1.7e9 + i * 500 - 100 }));
  const pob = async (u) => { const q = new URL(u).searchParams, l = w.filter((m) => m.finished_at <= +q.get('to')).reverse(); assert.ok(+q.get('offset') <= 1000); return { items: l.slice(+q.get('offset'), +q.get('offset') + 100) }; };
  assert.equal((await historia(pob, 'x', 'cs2', 1.8e9)).length, 3456);
});

test('limit zapytań trzyma tempo', async () => {
  const l = new Limit([[5, 200]]), t = Date.now(); for (let i = 0; i < 16; i++) await l.czekaj();
  assert.ok(Date.now() - t >= 590);
});
