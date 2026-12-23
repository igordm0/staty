// Buduje strona/dane/ z wymyślonych meczów, żeby obejrzeć wygląd bez kluczy: node testy/podglad.mjs
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import { swiat, serwer } from './atrapa.mjs';
const s = swiat({ ileL: [220, 640, 90] }), api = await serwer(s); process.env.FACEIT_API = process.env.RIOT_API = api.url;
const { zbierz } = await import('../zbieraj/zbierz.mjs'), { buduj } = await import('../zbieraj/buduj.mjs');
const konta = JSON.parse(fs.readFileSync(new URL('../konta.json', import.meta.url))), baza = fs.mkdtempSync(path.join(os.tmpdir(), 'podglad-'));
await zbierz({ konta, baza, klucze: { faceit: 'faceit-ok', riot: 'riot-ok' }, limity: { faceit: [[5000, 1000]], riot: [[5000, 1000]] }, log: () => {} });
const dz = Date.now(), linie = (n, f) => Array.from({ length: n }, (_, i) => JSON.stringify(f(i))).join('\n') + '\n';
let x = 1290, y = 1720; const r = (() => { let a = 3; return () => (a = (a * 16807) % 2147483647) / 2147483647; })();
fs.writeFileSync(path.join(baza, 'faceit/vvvelio/elo.jsonl'), linie(60, (i) => ({ t: dz - (60 - i) * 8e7, gra: 'cs2', elo: (x += r() < 0.55 ? 25 : -25), lvl: 6 })));
fs.writeFileSync(path.join(baza, 'lol/vvv-velio-euw/rangi.jsonl'), linie(40, (i) => { y += r() < 0.55 ? 21 : -19; const T = ['IRON', 'BRONZE', 'SILVER', 'GOLD', 'PLATINUM', 'EMERALD', 'DIAMOND']; return { t: dz - (40 - i) * 9e7, kolejka: 'RANKED_SOLO_5x5', tier: T[Math.floor(y / 400)], div: ['IV', 'III', 'II', 'I'][Math.floor((y % 400) / 100)], lp: y % 100, w: 1, l: 1 }; }));
const dd = { w: '16.24.1', ch: { Kaisa: ["Kai'Sa", 145, 'córka Pustki'], Katarina: ['Katarina', 55, 'złowieszcze ostrze'] }, it: { 3006: ['Buty berserkera', 1100, 1, 1], 6672: ['Pogromca krakenów', 3100, 1, 0], 3031: ['Ostrze nieskończoności', 3450, 1, 0] }, cz: {}, ru: {} };
console.log(await buduj({ dd, konta, baza, wyjscie: process.argv[2] || new URL('../strona/dane', import.meta.url).pathname })); api.srv.close(); fs.rmSync(baza, { recursive: true });
