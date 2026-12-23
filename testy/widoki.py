# Otwiera każdy widok w prawdziwej przeglądarce i sprawdza: brak błędów JS, brak przewijania w bok, działające filtry i klikanie.
# Użycie: node testy/podglad.mjs && python3 testy/widoki.py   (wymaga: pip install playwright)
import subprocess, sys, time, os
from playwright.sync_api import sync_playwright
KAT = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'strona')
W = ['', 'cs', 'cs/gracze', 'cs/gracze?str=B', 'cs/gracze?q=kasz', 'cs/gracz/Kasztan', 'cs/gracz/nie-ma', 'cs/mapy', 'cs/mapa/de_nuke', 'cs/mecze', 'cs/mecz/1-mecz-00100', 'cs/mecz/1-mecz-00003', 'cs/mecz/zly', 'cs/rekordy', 'cs?okres=7', 'lol', 'lol?konto=1&tryb=aram', 'lol/gracze', 'lol/gracz/Kasztan%23EUNE', 'lol/championi', 'lol/champion/Katarina', 'lol/kontry', 'lol/kontry?min=1', 'lol/mecze', 'lol/mecz/EUN1_1300', 'lol/rekordy', 'lol/rekordy?tryb=aram', 'lol/nieznany']
srv = subprocess.Popen([sys.executable, '-m', 'http.server', '8198', '-d', KAT], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(.6)
zle = []
try:
    with sync_playwright() as p:
        b = p.chromium.launch()
        for szer in (1905, 1440, 1100, 390):
            g = b.new_page(viewport={'width': szer, 'height': 855}); bl = []
            g.on('pageerror', lambda x: bl.append(str(x))); g.on('console', lambda m: bl.append(m.text) if m.type == 'error' and 'ERR_' not in m.text and 'ddragon' not in m.text else None)
            for w in W:
                bl.clear(); g.goto('about:blank'); g.goto(f'http://localhost:8198/#/{w}'); g.wait_for_selector('#dol p')
                t = g.inner_text('#tresc')
                if bl or 'Nie udało się' in t or 'NaN' in t or 'undefined' in t or 'Infinity' in t: zle.append((szer, w, bl[:2], [x for x in ('NaN', 'undefined', 'Infinity', 'Nie udało się') if x in t]))
                if g.evaluate('document.documentElement.scrollWidth>innerWidth'): zle.append((szer, w, 'przewija w bok'))
                if szer > 1000:
                    uc = g.evaluate("[...document.querySelectorAll('.przew')].filter(x=>x.scrollWidth>x.clientWidth+1).map(x=>x.scrollWidth-x.clientWidth)")
                    if uc: zle.append((szer, w, 'tabela ucięta o', uc))
            g.close()
        g = b.new_page(viewport={'width': 1905, 'height': 855}, bypass_csp=True); g.goto('http://localhost:8198/#/cs/gracze'); g.wait_for_selector('table')
        kol = lambda n: [x.replace('%', '') for x in g.locator(f'#tresc tbody tr td:nth-child({n})').all_inner_texts()]
        n0 = [int(x) for x in kol(5)]; assert n0 == sorted(n0, reverse=True), 'domyślnie po liczbie meczów'
        g.click('th button:has-text("Winrate")'); v = [int(x) for x in kol(3)]; assert v == sorted(v, reverse=True), v
        g.click('th button:has-text("Winrate")'); v = [int(x) for x in kol(3)]; assert v == sorted(v), v
        g.fill('[data-q]', 'tost'); g.wait_for_timeout(300); assert kol(1)[0].startswith('tosterek') and g.evaluate("document.activeElement.matches('[data-q]')")
        g.click('a.nz:has-text("tosterek")'); g.wait_for_selector('h1'); assert g.inner_text('h1') == 'tosterek'
        g.click('.lista tbody tr[data-href] >> nth=0'); g.wait_for_function("location.hash.includes('/mecz/')")
        g.go_back(); g.wait_for_function("document.querySelector('h1').textContent==='tosterek'")
        g.click('button:has-text("30 dni")'); assert 'okres=30' in g.url; g.click('.boczny a:has-text("Mapy")'); g.wait_for_function("document.querySelector('.boczny [aria-current]').textContent==='Mapy' && location.hash.includes('okres=30')")
        g.goto('http://localhost:8198/#/cs'); g.wait_for_selector('.pasmo rect'); r = g.locator('.pasmo').bounding_box(); g.mouse.move(r['x'] + 400, r['y'] + 20); assert g.is_visible('#dymek'); g.mouse.click(r['x'] + 400, r['y'] + 20); g.wait_for_function("location.hash.includes('/mecz/')")
        b.close()
finally: srv.kill()
print('\n'.join(map(str, zle)) or f'OK: {len(W)} widoków w 4 szerokościach, sortowanie, szukanie i klikanie'); sys.exit(bool(zle))
