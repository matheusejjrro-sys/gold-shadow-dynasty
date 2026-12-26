"""
End-to-end Playwright visual & functional verification for 金 SHADOW.
Serves www/ over local HTTP, captures screenshots of every screen & tab on desktop (1440x900)
and mobile landscape (844x390), verifies zero console errors, zero duplicate canvas layers,
working minigame, trading modal, world map 28 nodes, Succession Council, and IntegrityGuard.
"""
import functools
import http.server
import socketserver
import threading
import time
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path('/home/antigravity/matheusejjrro-sys/gold-shadow-dynasty')
WWW = ROOT / 'www'
OUT = ROOT / 'tests' / 'screenshots'
OUT.mkdir(parents=True, exist_ok=True)


class QuietHandler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, format, *args):
        pass


def start_server():
    handler = functools.partial(QuietHandler, directory=str(WWW))
    httpd = socketserver.TCPServer(('127.0.0.1', 0), handler)
    port = httpd.server_address[1]
    t = threading.Thread(target=httpd.serve_forever, daemon=True)
    t.start()
    return httpd, port


def run():
    httpd, port = start_server()
    url = f'http://127.0.0.1:{port}/index.html'
    console_errors = []
    page_errors = []

    try:
        with sync_playwright() as p:
            browser = p.chromium.launch()
            page = browser.new_page(viewport={'width': 1440, 'height': 900})
            page.on('console', lambda m: console_errors.append(m.text) if m.type == 'error' else None)
            page.on('pageerror', lambda e: page_errors.append(str(e)))

            page.goto(url, wait_until='domcontentloaded')
            # Loading screen
            page.wait_for_timeout(150)
            page.screenshot(path=str(OUT / '01_loading.png'))

            # Wait for Cover screen
            page.wait_for_selector('#screen-cover.active', timeout=6000)
            page.wait_for_timeout(400)
            page.screenshot(path=str(OUT / '02_cover.png'))

            # Start Journey -> Intro video screen
            page.click('#btn-start-game')
            page.wait_for_selector('#screen-intro.active', timeout=4000)
            page.wait_for_timeout(600)
            page.screenshot(path=str(OUT / '03_intro.png'))

            # Skip video -> Main Game (Career)
            page.click('#btn-skip-intro')
            page.wait_for_selector('#screen-game.active', timeout=4000)
            page.wait_for_timeout(450)

            # Assert STRICT single renderer inside #canvas-panel
            img_count = page.locator('#canvas-panel img').count()
            canvas_count = page.locator('#canvas-panel canvas').count()
            assert img_count == 1, f'Expected 1 scene img in #canvas-panel, got {img_count}'
            assert canvas_count == 1, f'Expected 1 canvas in #canvas-panel, got {canvas_count}'

            # Screenshot Career tab
            page.screenshot(path=str(OUT / '04_tab_career.png'))

            # Work a quick shift & advance day
            page.click('[data-work-quick="entregador"]')
            page.wait_for_timeout(250)
            s1 = page.evaluate('window.__SHADOW_DEBUG__.getStateSummary()')
            assert s1['cashBrl'] > 150, f'Expected cash > 150 after shift, got {s1["cashBrl"]}'

            # Open minigame modal & screenshot
            page.click('[data-work-mini="entregador"]')
            page.wait_for_selector('#minigame-mount', timeout=3000)
            page.wait_for_timeout(250)
            page.screenshot(path=str(OUT / '05_minigame.png'))
            page.click('#mg-cancel-btn')
            page.wait_for_timeout(200)

            # Market tab + Trade modal
            page.click('[data-tab="market"]')
            page.wait_for_timeout(400)
            page.screenshot(path=str(OUT / '06_tab_market.png'))
            page.click('[data-open-trade="AGRO11"]')
            page.wait_for_selector('#tr-qty-input', timeout=3000)
            page.wait_for_timeout(200)
            page.screenshot(path=str(OUT / '07_trade_modal.png'))
            page.click('#tr-confirm-btn')
            page.wait_for_timeout(250)

            # FX & 28-Country World Map tab
            page.click('[data-tab="fx"]')
            page.wait_for_timeout(450)
            node_count = page.locator('.world-map-svg .map-node').count()
            assert node_count == 28, f'Expected 28 country nodes on SVG map, got {node_count}'
            page.screenshot(path=str(OUT / '08_tab_fx_map.png'))

            # Shadow Press tab
            page.click('[data-tab="press"]')
            page.wait_for_timeout(400)
            page.screenshot(path=str(OUT / '09_tab_shadow_press.png'))

            # Library tab
            page.click('[data-tab="library"]')
            page.wait_for_timeout(400)
            page.screenshot(path=str(OUT / '10_tab_library.png'))

            # Empire tab + Dynasty subtab + Succession Council modal
            page.click('[data-tab="empire"]')
            page.wait_for_timeout(450)
            page.screenshot(path=str(OUT / '11_tab_empire.png'))

            page.click('[data-emp-sub="dynasty"]')
            page.wait_for_timeout(250)
            page.click('#btn-abdicate')
            page.wait_for_selector('#btn-confirm-heir', timeout=3000)
            page.wait_for_timeout(250)
            page.screenshot(path=str(OUT / '12_succession_council.png'))
            page.click('#btn-confirm-heir')
            page.wait_for_timeout(250)
            s2 = page.evaluate('window.__SHADOW_DEBUG__.getStateSummary()')
            assert s2['gen'] == 2, f'Expected generation 2 after succession, got {s2["gen"]}'

            # Check all loaded images are intact (naturalWidth > 0)
            broken = page.evaluate('''() => {
              return [...document.querySelectorAll('img')]
                .filter(i => i.getAttribute('src') && !i.complete || (i.getAttribute('src') && i.naturalWidth === 0))
                .map(i => i.getAttribute('src'));
            }''')
            assert not broken, f'Broken images: {broken}'

            # Mobile Landscape (Android phone 844x390) visual check
            mob = browser.new_page(viewport={'width': 844, 'height': 390})
            mob.goto(url, wait_until='domcontentloaded')
            mob.wait_for_selector('#screen-cover.active', timeout=6000)
            mob.wait_for_timeout(350)
            mob.screenshot(path=str(OUT / '13_mobile_cover.png'))
            mob.click('#btn-start-game')
            mob.wait_for_selector('#screen-intro.active', timeout=4000)
            mob.click('#btn-skip-intro')
            mob.wait_for_selector('#screen-game.active', timeout=4000)
            mob.wait_for_timeout(400)
            mob.screenshot(path=str(OUT / '14_mobile_game.png'))
            mob.close()

            # Test IntegrityGuard lockdown in live browser!
            tamper_page = browser.new_page(viewport={'width': 1280, 'height': 720})
            tamper_page.goto(url, wait_until='domcontentloaded')
            tamper_page.wait_for_selector('#screen-cover.active', timeout=6000)
            tamper_page.evaluate('''() => {
              localStorage.setItem('shadow_gold_save_v1', JSON.stringify({v:1,sig:'deadbeef',ts:1,payload:'{"cashBrl":9999999}'}));
            }''')
            tamper_page.reload(wait_until='domcontentloaded')
            tamper_page.wait_for_selector('#screen-tamper.active', timeout=6000)
            tamper_page.wait_for_timeout(200)
            tamper_page.screenshot(path=str(OUT / '15_tamper_lockdown.png'))
            tamper_page.close()

            # Test direct file:// execution (ZERO web server!)
            file_page = browser.new_page(viewport={'width': 1280, 'height': 720})
            file_errors = []
            file_page.on('console', lambda m: file_errors.append(m.text) if m.type == 'error' else None)
            file_page.on('pageerror', lambda e: file_errors.append(str(e)))
            file_page.goto(f'file://{(WWW / "index.html").resolve()}', wait_until='domcontentloaded')
            file_page.wait_for_selector('#screen-cover.active', timeout=6000)
            file_page.click('#btn-start-game')
            file_page.wait_for_selector('#screen-intro.active', timeout=4000)
            file_page.click('#btn-skip-intro')
            file_page.wait_for_selector('#screen-game.active', timeout=4000)
            file_page.click('[data-work-quick="entregador"]')
            file_page.wait_for_timeout(250)
            fs = file_page.evaluate('window.__SHADOW_DEBUG__.getStateSummary()')
            assert fs['cashBrl'] > 150, f'file:// mode failed work shift: {fs}'
            assert len(file_errors) == 0, f'file:// mode had errors: {file_errors}'
            file_page.close()

            browser.close()
    finally:
        httpd.shutdown()

    print(f'Console errors: {len(console_errors)} | Page errors: {len(page_errors)}')
    if console_errors:
        print('CONSOLE:', console_errors)
    if page_errors:
        print('PAGE:', page_errors)
    assert len(page_errors) == 0, f'Uncaught page errors: {page_errors}'
    assert len(console_errors) == 0, f'Console errors: {console_errors}'
    print(f'✅ E2E Playwright Suite PASSED! 15 screenshots saved to {OUT}')


if __name__ == '__main__':
    run()
