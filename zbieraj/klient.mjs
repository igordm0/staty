// Zapytania do API z pilnowaniem limitów i ponawianiem.
export class ZlyKlucz extends Error {}
export class KoniecCzasu extends Error {}

// Pojedynczy zepsuty mecz nie może zatrzymać reszty. Zwraca, ile się nie udało.
export async function poKolei(lista, co, log) {
  let bledy = 0, podRzad = 0;
  for (const x of lista) {
    try { await co(x); podRzad = 0; } catch (e) {
      if (e instanceof ZlyKlucz || e instanceof KoniecCzasu || ++podRzad >= 5) throw e;
      bledy++; log(`  pomijam na razie: ${e.message}`);
    }
  }
  return bledy;
}

const spij = (ms) => new Promise((r) => setTimeout(r, ms));

// Okno przesuwne: reguły [ile, w ilu ms].
export class Limit {
  constructor(reguly) { this.reguly = reguly; this.kiedy = []; }
  // Riot podaje limity klucza w nagłówku, np. "20:1,100:120".
  zNaglowka(h) {
    if (!h) return;
    const r = h.split(',').map((x) => x.split(':').map(Number)).filter(([n, s]) => n > 0 && s > 0);
    if (r.length) this.reguly = r.map(([n, s]) => [Math.max(1, Math.floor(n * 0.95)), s * 1000 + 250]);
  }
  async czekaj() {
    for (;;) {
      const teraz = Date.now();
      const najdluzej = Math.max(...this.reguly.map((r) => r[1]));
      this.kiedy = this.kiedy.filter((t) => teraz - t < najdluzej);
      let ile = 0;
      for (const [n, ms] of this.reguly) {
        const w = this.kiedy.filter((t) => teraz - t < ms);
        if (w.length >= n) ile = Math.max(ile, w[w.length - n] + ms - teraz);
      }
      if (ile <= 0) { this.kiedy.push(teraz); return; }
      await spij(ile);
    }
  }
}

export function klient({ naglowki, limit, doKiedy = Infinity, przerwa = 1000 }) {
  // Zwraca JSON, null przy 404. Rzuca ZlyKlucz przy 401/403.
  return async function pobierz(url) {
    let ostatni;
    for (let proba = 0; proba < 5; proba++) {
      if (Date.now() > doKiedy) throw new KoniecCzasu('koniec czasu na to uruchomienie');
      await limit.czekaj();
      let o;
      try {
        o = await fetch(url, { headers: naglowki, signal: AbortSignal.timeout(20000) });
      } catch (e) { ostatni = e.message; await spij(przerwa * 2 ** proba); continue; }
      limit.zNaglowka(o.headers.get('x-app-rate-limit'));
      if (o.ok) return o.json();
      await o.body?.cancel();
      if (o.status === 404) return null;
      if (o.status === 401 || o.status === 403) throw new ZlyKlucz(`odmowa (${o.status})`);
      ostatni = `błąd ${o.status}`;
      if (o.status === 429) { await spij((Number(o.headers.get('retry-after')) || 5) * przerwa); continue; }
      if (o.status >= 500) { await spij(przerwa * 2 ** proba); continue; }
      break;
    }
    throw new Error(`${ostatni} dla ${new URL(url).pathname}`);
  };
}
