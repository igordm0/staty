// Wszystkie obliczenia. Bez dostępu do strony, dzięki czemu da się je testować osobno.
export const suma = (t, f) => t.reduce((s, x) => s + (f(x) || 0), 0);
export const dziel = (a, b) => (b ? a / b : null);

export function bilans(ms) {
  const n = ms.length, w = suma(ms, (m) => m.w);
  return { n, w, l: n - w, wr: dziel(w, n) };
}

export function grupuj(ms, klucz) {
  const g = new Map();
  for (const m of ms) { const k = klucz(m); if (k == null || k === '') continue; if (!g.has(k)) g.set(k, []); g.get(k).push(m); }
  return g;
}

// Mecze muszą być od najstarszego.
export function serie(ms) {
  let naj = 0, najP = 0, ile = 0, znak = null;
  for (const m of ms) {
    if (m.w === znak) ile++; else { znak = m.w; ile = 1; }
    if (znak) naj = Math.max(naj, ile); else najP = Math.max(najP, ile);
  }
  return { teraz: znak == null ? 0 : znak ? ile : -ile, wygranych: naj, porazek: najP };
}

export function kroczaca(ms, okno = 20) {
  const out = []; let w = 0;
  ms.forEach((m, i) => { w += m.w; if (i >= okno) w -= ms[i - okno].w; if (i >= okno - 1) out.push({ m, wr: w / okno }); });
  return out;
}

// Dni grania: rekordowy, najlepszy, najgorszy i najdłuższa przerwa. klucz(t) daje datę RRRR-MM-DD, mecze od najstarszego.
export function dni(ms, klucz) {
  const g = [...grupuj(ms, (m) => klucz(m.t))].map(([d, x]) => ({ d, ms: x, ...bilans(x) })); if (!g.length) return null;
  const naj = (f) => g.reduce((a, b) => (f(b) > f(a) ? b : a)); let przerwa = null;
  g.forEach((x, i) => { if (!i) return; const n = Math.round((Date.parse(x.d) - Date.parse(g[i - 1].d)) / 864e5) - 1; if (n > 0 && (!przerwa || n > przerwa.n)) przerwa = { n, od: g[i - 1].d, doo: x.d }; });
  return { ile: g.length, najwiecej: naj((x) => x.n), najlepszy: naj((x) => x.w - x.l), najgorszy: naj((x) => x.l - x.w), przerwa };
}

// strona: 'A' = moja drużyna, 'B' = przeciwnicy. Winrate zawsze liczony z mojej perspektywy.
export function gracze(ms, strona) {
  const g = new Map();
  for (const m of ms) for (const p of m[strona]) { if (!g.has(p[0])) g.set(p[0], { id: p[0], ms: [], on: [] }); const x = g.get(p[0]); x.ms.push(m); x.on.push(p); }
  return [...g.values()].map((x) => ({ ...x, ...bilans(x.ms), ost: x.ms.at(-1).t }));
}

export const PROG_STALY = 5;

// Sesja = mecze grane bez przerwy dłuższej niż 3 godziny. Zwraca numer meczu w sesji i wynik poprzedniego.
export function sesje(ms) {
  let nr = 0, poprz = null;
  return ms.map((m) => {
    const swieza = !poprz || m.t - poprz.t > 3 * 3600e3 + (m.c ? m.c * 1000 : 0);
    nr = swieza ? 1 : nr + 1;
    const x = { m, nr, po: swieza ? null : poprz.w }; poprz = m; return x;
  });
}

export function statyCs(wszystkie) {
  const ms = wszystkie.filter((m) => m.ja), n = ms.length, S = (k) => suma(ms, (m) => m.ja[k]), ro = suma(ms, (m) => m.ro);
  const zAdr = ms.filter((m) => m.ja.adr > 0);
  return {
    n, kd: dziel(S('k'), S('d')), kr: dziel(S('k'), ro), adr: dziel(suma(zAdr, (m) => m.ja.adr * m.ro), suma(zAdr, (m) => m.ro)), hs: dziel(S('hs'), S('k')),
    k: dziel(S('k'), n), d: dziel(S('d'), n), a: dziel(S('a'), n), mvp: dziel(S('mvp'), n), fk: dziel(S('fk'), n),
    wejscia: dziel(S('ew'), S('en')), c1: dziel(S('w1'), S('c1')), c2: dziel(S('w2'), S('c2')), ud: dziel(S('ud'), n), ef: dziel(S('ef'), n), sn: dziel(S('sn'), n),
    k3: S('k3'), k4: S('k4'), k5: S('k5'), w1: S('w1'), ile1: S('c1'), w2: S('w2'), ile2: S('c2'), runda: dziel(suma(ms, (m) => m.s?.[0]), ro),
  };
}

export function statyLol(ms) {
  const n = ms.length, S = (k) => suma(ms, (m) => m.ja[k]), min = suma(ms, (m) => m.c) / 60, lin = ms.filter((m) => m.tr !== 'aram' && m.tr !== 'arena') /* na innych mapach CS i wizja nic nie mówią */;
  const minL = suma(lin, (m) => m.c) / 60;
  return {
    n, kda: S('d') ? (S('k') + S('a')) / S('d') : n ? S('k') + S('a') : null, k: dziel(S('k'), n), d: dziel(S('d'), n), a: dziel(S('a'), n),
    cs: dziel(suma(lin, (m) => m.ja.cs), minL), g: dziel(S('g'), min), dmg: dziel(S('dmg'), min), v: dziel(suma(lin, (m) => m.ja.v), minL), kp: dziel(S('k') + S('a'), S('kt')),
    c: dziel(suma(ms, (m) => m.c), n), sk: dziel(S('sk'), n), k3: S('k3'), k4: S('k4'), k5: S('k5'), fb: dziel(S('fb'), n),
    dp: dziel(S('dmg'), S('dt')), tw: dziel(S('tw'), n), zy: dziel(S('zy'), ms.filter((m) => m.tr !== 'arena').length), cs10: dziel(suma(lin, (m) => m.ja.cs10), lin.length),
  };
}

const TIERY = ['IRON', 'BRONZE', 'SILVER', 'GOLD', 'PLATINUM', 'EMERALD', 'DIAMOND', 'MASTER', 'GRANDMASTER', 'CHALLENGER'];
const NAZWY = ['Żelazo', 'Brąz', 'Srebro', 'Złoto', 'Platyna', 'Szmaragd', 'Diament', 'Mistrz', 'Arcymistrz', 'Pretendent'];
const DYW = { IV: 0, III: 1, II: 2, I: 3 };
export const rangaTekst = (r) => { const i = TIERY.indexOf(r.tier); return `${NAZWY[i] || r.tier}${i < 7 ? ' ' + r.div : ''}`; };
export const rangaLp = (r) => { const i = TIERY.indexOf(r.tier); return i >= 7 ? 2800 + r.lp : i * 400 + (DYW[r.div] || 0) * 100 + r.lp; };
export const lpTekst = (v) => { if (v >= 2800) return `Mistrz+ ${Math.round(v - 2800)} LP`; const i = Math.floor(v / 400), d = Math.floor((v % 400) / 100); return `${NAZWY[i]} ${['IV', 'III', 'II', 'I'][d]}, ${Math.round(v % 100)} LP`; };

// Pełne pola z meczu: średnie, suma i rekord dla wybranych meczów. idx = numery wierszy odpowiadające meczom ms.
// bezZer: zero znaczy „nie dotyczy tego meczu” i nie wchodzi do średniej.
export function pelne(kol, wiersze, idx, ms, typ, bezZer = typ === 'm') {
  let n = 0, s = 0, rek = null, ktory = null, sw = 0, nw = 0, sp = 0, np = 0;
  idx.forEach((i, j) => {
    const w = wiersze[i]; if (!w || !w.length) return; const v = w[kol] || 0;
    if (bezZer && !v) return;
    n++; s += v; if (ms[j].w) { sw += v; nw++; } else { sp += v; np++; }
    if (v && (rek === null || (typ === 'm' ? v < rek : v > rek))) { rek = v; ktory = ms[j]; }
  });
  return { n, suma: s, sr: dziel(s, n), w: dziel(sw, nw), p: dziel(sp, np), rek, ktory };
}
export const FACEIT_PROGI = [100, 501, 751, 901, 1051, 1201, 1351, 1531, 1751, 2001];
export const lvlZElo = (elo) => Math.max(1, FACEIT_PROGI.filter((p) => elo >= p).length);
