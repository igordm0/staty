# Otwiera każdy widok w prawdziwej przeglądarce: brak błędów JS, brak przewijania w bok, działające lobby, filtry i klikanie.
# Użycie: node testy/podglad.mjs && python3 testy/widoki.py   (wymaga: pip install playwright)
import subprocess, sys, time, os, base64
from playwright.sync_api import sync_playwright
KAT = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'strona'); URL = 'http://localhost:8198/'
PX = base64.b64decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==')
S = ['ogolnie', 'mecze', 'gracze', 'gracze?str=B', 'gracze?q=kasz', 'kiedy', 'wszystko', 'wszystko?q=ping', 'rekordy', 'ogolnie?okres=7', 'gracz/nie-ma', 'mecz/zly', 'nieznany']
W = ['', 'cs', 'lol0', 'lol1', 'lol2', 'lol', 'lol2/ogolnie', 'lol2/ogolnie?tryb=flex&okres=30', 'lol1?tryb=aram&rola=TOP', 'cs/mapy', 'cs/mapa/de_nuke', 'cs/gracz/Kasztan', 'cs/ogolnie?ekipa=Kasztan,mgielka', 'cs?ekipa=Kasztan', 'cs/mecz/1-mecz-00100', 'cs/mecz/1-mecz-00003', 'lol1/championi', 'lol1/champion/Kaisa', 'lol1/champion/Nikt', 'lol1/kontry', 'lol1/kontry?min=1', 'lol1/buildy', 'lol1/mistrzostwo', 'lol/mistrzostwo', 'lol1/gracz/Kasztan%23EUNE', 'lol1/mecz/EUN1_1300', 'lol1/ogolnie?tryb=aram', 'lol/ogolnie?ekipa=Kasztan%23EUNE', 'rok', 'rok/2025', 'rok/1999'] + [f'{k}/{s}' for k in ('cs', 'lol1', 'lol') for s in S]
srv = subprocess.Popen([sys.executable, '-m', 'http.server', '8198', '-d', KAT], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(.6)
zle = []
def strona(b, szer, **k):
    g = b.new_page(viewport={'width': szer, 'height': 855}, **k)
    for wz in ('**/*leagueoflegends.com/**', '**/*faceit-cdn.net/**', '**/dane/mapy/**'): g.route(wz, lambda r: r.fulfill(body=PX, content_type='image/png'))
    return g
try:
    with sync_playwright() as p:
        b = p.chromium.launch()
        for szer in (1905, 1440, 390):
            g = strona(b, szer); bl = []
            g.on('pageerror', lambda x: bl.append(str(x))); g.on('console', lambda m: bl.append(m.text) if m.type == 'error' else None)
            for w in W:
                bl.clear(); g.goto('about:blank'); g.goto(f'{URL}#/{w}'); g.wait_for_selector('.slot[aria-current]', state='attached'); g.wait_for_load_state('networkidle')
                t = g.inner_text('body'); x = [s for s in ('NaN', 'undefined', 'Infinity', 'Nie udało się', '[object') if s in t]
                if bl or x: zle.append((szer, w, bl[:2], x))
                if g.evaluate('document.documentElement.scrollWidth>innerWidth'): zle.append((szer, w, 'przewija w bok'))
                if szer > 1000:
                    uc = g.evaluate("[...document.querySelectorAll('.przew')].filter(x=>x.scrollWidth>x.clientWidth+1).map(x=>(x.closest('.panel')?.querySelector('h2')?.textContent||'')+' '+(x.scrollWidth-x.clientWidth))")
                    if uc: zle.append((szer, w, 'tabela ucięta', uc))
            g.close()
        print('\n'.join(map(str, zle)))
        g = strona(b, 1905, bypass_csp=True); czekaj = g.wait_for_function
        niz = "scrollY>=document.querySelector('#lobby').offsetHeight-2"; akt = lambda: g.get_attribute('.slot[aria-current]', 'data-konto')
        g.goto(URL + '#/lol1'); g.wait_for_selector('.slot[aria-current]'); assert g.locator('.slot').count() == 5 and akt() == 'lol1' and g.locator('.slot:has-text("mecz")').count() == 5, 'pięć kont, każde z wynikiem'
        assert g.evaluate("document.querySelector('#gora').getBoundingClientRect().top") <= 855 - 57 and g.evaluate('scrollY') == 0, 'lobby mieści się na ekranie, a pod nim widać zakładki'
        g.click('.slot[data-konto=lol2]'); czekaj("location.hash==='#/lol2'"); assert akt() == 'lol2' and g.evaluate('scrollY') == 0 and 'slodkakotka09' in g.inner_text('.tyt h1'); g.click('.slot[data-konto=lol1]')
        ile = lambda: g.inner_text('.sklad b >> nth=0'); przed = ile()
        g.click('.dolny [data-dodaj]'); g.wait_for_selector('#okno[open]'); g.fill('[data-szuk]', 'kaszt'); g.wait_for_timeout(100); g.click('.wg >> nth=0'); czekaj("document.querySelectorAll('.opcja.wybrany').length===1"); assert 'W tym składzie' in ile() and 'ekipa=Kasztan' in g.url
        g.click('.opcja:has-text("Solo/Duo")'); assert 'tryb=solo' in g.url; razem = ile(); assert razem != przed
        g.click('.graj'); czekaj(niz); czekaj("location.hash.includes('/ogolnie')"); assert razem.split(': ')[1].split(',')[0] in g.inner_text('.bilans'), 'lobby i statystyki pokazują te same liczby'
        g.wait_for_timeout(400)  # po końcu płynnego przewijania, bo inaczej Playwright sam przestawia ekran przed kliknięciem
        g.click('.zeton:has-text("Kasztan")'); czekaj("!location.hash.includes('ekipa')"); assert g.evaluate(niz), 'filtr nie przewija strony'; g.click('.wroc'); czekaj('scrollY===0'); assert 'tryb=solo' in g.url and '/ogolnie' not in g.url
        g.mouse.move(900, 400); g.mouse.wheel(0, 1500); czekaj("location.hash.includes('/ogolnie')"); czekaj("document.body.classList.contains('nizej')"); g.click('.zakl a:has-text("Championi")'); czekaj("location.hash.includes('/championi')"); czekaj(niz); y = g.evaluate('scrollY')
        g.mouse.wheel(0, 500); g.wait_for_timeout(200); y = g.evaluate('scrollY'); g.click('#tresc a.nz >> nth=3'); czekaj("location.hash.includes('/champion/')"); g.go_back(); czekaj(f"Math.abs(scrollY-{y})<3"); g.click('.wroc'); czekaj('scrollY===0')
        g.keyboard.press('ArrowLeft'); czekaj("document.querySelector('.slot[aria-current]').dataset.konto==='lol0'"); g.keyboard.press('ArrowRight'); g.keyboard.press('ArrowRight'); czekaj("document.querySelector('.slot[aria-current]').dataset.konto==='lol'"); g.click('.slot.cs'); czekaj("document.body.dataset.m==='cs'")
        g.goto(URL + '#/cs/gracze'); g.wait_for_selector('table'); kol = lambda n: [int(x.replace('%', '')) for x in g.locator(f'#tresc tbody tr td:nth-child({n})').all_inner_texts()]
        n = kol(5); assert n == sorted(n, reverse=True); g.click('th button:has-text("Winrate")'); v = kol(3); assert v == sorted(v, reverse=True), v; g.click('th button:has-text("Winrate")'); v = kol(3); assert v == sorted(v), v
        g.fill('[data-q]', 'tost'); g.wait_for_timeout(300); assert g.evaluate("document.activeElement.matches('[data-q]')"); g.click('a.nz:has-text("tosterek")'); czekaj("document.querySelector('h1')?.textContent==='tosterek'"); g.click('.rzad >> nth=0'); czekaj("location.hash.includes('/mecz/')")
        g.goto(URL + '#/lol1/ogolnie'); g.wait_for_selector('.pasmo rect'); g.wait_for_timeout(300); r = g.locator('#tresc .pasmo').bounding_box(); g.mouse.move(r['x'] + 400, r['y'] + 20); assert g.is_visible('#dymek'); g.mouse.click(r['x'] + 400, r['y'] + 20); czekaj("location.hash.includes('/mecz/')"); g.wait_for_selector('.tytsek')
        g.goto(URL); g.wait_for_selector('.slot[aria-current]'); assert g.locator('.slot[aria-current]').count() == 1
        g.keyboard.press('Control+k'); g.wait_for_selector('#szukaj[open]'); g.keyboard.type('nuke'); g.keyboard.press('Enter'); czekaj("location.hash==='#/cs/mapa/de_nuke'"); assert not g.is_visible('#szukaj'); czekaj(niz)
        g.click('#gora [data-szukaj]'); g.evaluate("() => { const d = new DataTransfer(); d.setData('text', 'Kasztan #EUNE dołącza do pokoju\\nNiktTaki #XX dołącza do pokoju\\ntosterek #EUNE joined the lobby'); document.querySelector('#szukaj input').dispatchEvent(new ClipboardEvent('paste', { clipboardData: d, bubbles: true, cancelable: true })); }")
        t = g.inner_text('.szl'); assert 'Znam 2 z 3' in t and 'NiktTaki#XX' in t, t; g.keyboard.press('Escape'); czekaj("!document.querySelector('#szukaj').open")
        g.click('.wroc'); czekaj('scrollY===0'); g.click('.rokl'); g.wait_for_selector('.rk-tyt'); h = g.evaluate('location.hash'); g.keyboard.press('ArrowRight'); assert g.evaluate('location.hash') == h
        with g.expect_download() as d: g.click('[data-obraz=pobierz]')
        assert d.value.suggested_filename.startswith('moj-20') and os.path.getsize(d.value.path()) > 50000; g.click('.rk-bar .wroc'); g.wait_for_selector('.slot[aria-current]')
        b.close()
finally: srv.kill()
print('\n'.join(map(str, zle)) or f'OK: {len(W)} widoków w 3 szerokościach, lobby, skład, sortowanie, szukajka, obrazek roku'); sys.exit(bool(zle))
