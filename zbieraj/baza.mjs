// Baza to zwykłe pliki w repo: jeden mecz = jedna linia JSON, osobny plik na każdy miesiąc.
import fs from 'node:fs';
import path from 'node:path';

export const czytajJson = (p, brak = null) => (fs.existsSync(p) ? JSON.parse(fs.readFileSync(p, 'utf8')) : brak);
export function zapiszJson(p, o) {
  fs.mkdirSync(path.dirname(p), { recursive: true });
  zapisz(p, JSON.stringify(o, null, 1) + '\n');
}
function zapisz(p, tekst) { fs.writeFileSync(p + '.tmp', tekst); fs.renameSync(p + '.tmp', p); }
export const czytajLinie = (p) => (fs.existsSync(p) ? fs.readFileSync(p, 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l)) : []);
const miesiac = (t) => new Date(t).toISOString().slice(0, 7);

export class Mecze {
  // wersja: mecze zapisane starszym formatem pobierzemy jeszcze raz (stary wpis zostaje, dopóki nie ma nowego)
  constructor(folder, wersja = 0) {
    this.wersja = wersja;
    this.folder = path.join(folder, 'mecze');
    this.wszystkie = new Map();
    this.zmienione = new Set();
    this.plikPominiete = path.join(folder, 'pominiete.json'); // mecze, których API nigdy nie odda (np. anulowane)
    this.pominiete = new Set(czytajJson(this.plikPominiete, []));
    if (fs.existsSync(this.folder)) {
      for (const f of fs.readdirSync(this.folder).filter((f) => f.endsWith('.jsonl')).sort()) {
        for (const m of czytajLinie(path.join(this.folder, f))) this.wszystkie.set(m.id, m);
      }
    }
  }
  ma(id) { return this.pominiete.has(id) || (this.wszystkie.has(id) && (this.wszystkie.get(id).v || 1) >= this.wersja); }
  pomin(id) { this.pominiete.add(id); zapiszJson(this.plikPominiete, [...this.pominiete].sort()); }
  dodaj(m) {
    if (!Number.isFinite(m.t)) throw new Error(`mecz ${m.id} bez daty`);
    const stary = this.wszystkie.get(m.id);
    if (stary) this.zmienione.add(miesiac(stary.t));
    this.wszystkie.set(m.id, m); this.zmienione.add(miesiac(m.t));
  }
  lista() { return [...this.wszystkie.values()].sort((a, b) => a.t - b.t || (a.id < b.id ? -1 : 1)); }
  zapisz() {
    if (!this.zmienione.size) return;
    fs.mkdirSync(this.folder, { recursive: true });
    const lista = this.lista();
    for (const mies of this.zmienione) {
      zapisz(path.join(this.folder, mies + '.jsonl'), lista.filter((m) => miesiac(m.t) === mies).map((m) => JSON.stringify(m)).join('\n') + '\n');
    }
    this.zmienione.clear();
  }
}

// Migawki (elo, rangi): dopisuje tylko wtedy, gdy coś się zmieniło od ostatniego wpisu tego samego rodzaju.
export function migawka(plik, wpis, klucz) {
  const stare = czytajLinie(plik);
  const { t, ...tresc } = wpis;
  const ost = stare.filter((x) => x[klucz] === wpis[klucz]).at(-1);
  if (ost) { const { t: _, ...o } = ost; if (JSON.stringify(o) === JSON.stringify(tresc)) return false; }
  fs.mkdirSync(path.dirname(plik), { recursive: true });
  fs.appendFileSync(plik, JSON.stringify({ t, ...tresc }) + '\n');
  return true;
}
