#!/usr/bin/env python3
import http.server, os, socketserver, sys, threading
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PORT = 8799; OUT = '/workspace/downloads'; FX = sys.argv[1] if len(sys.argv) > 1 else 'riptide'
class H(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *a, **kw): super().__init__(*a, directory=ROOT, **kw)
    def log_message(self, *a): pass
socketserver.TCPServer.allow_reuse_address = True
httpd = socketserver.TCPServer(('127.0.0.1', PORT), H)
threading.Thread(target=httpd.serve_forever, daemon=True).start()
with sync_playwright() as p:
    b = p.chromium.launch(args=['--enable-unsafe-swiftshader', '--use-gl=angle', '--use-angle=swiftshader'])
    ctx = b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, is_mobile=True, has_touch=True, service_workers='block')
    pg = ctx.new_page(); pg.goto('http://127.0.0.1:%d/index.html' % PORT, wait_until='networkidle'); pg.wait_for_timeout(900)
    pg.click('.start__guest'); pg.wait_for_timeout(1300)
    pg.evaluate("() => BM.ui.closeSheet()"); pg.wait_for_timeout(200)
    pg.evaluate("""(fx) => { const st = BM.app.ctx.store.state; const c = BM.racketcustom.customOf(st.me);
        c.effect = fx; c.unlocked.push('effect:' + fx);
        st.me.theme = st.me.theme || {}; st.me.theme.gear = st.me.theme.gear || {}; st.me.theme.gear.custom = c; }""", FX)
    pg.click('[data-tab="my"]'); pg.wait_for_timeout(400); pg.click('[data-act="racket-sheet"]'); pg.wait_for_timeout(1600)
    card = pg.locator('.rk3d'); card.scroll_into_view_if_needed(); pg.wait_for_timeout(500)
    card.screenshot(path=os.path.join(OUT, 'v1106_%s_idle.png' % FX))
    # 화면 캡처 자체가 오래 걸려 시간이 밀립니다 — 페이지 안에서 정확히 기다린 뒤 한 장씩
    for ms in (200, 380, 520):
        pg.evaluate("(ms) => { BM.racketcustom._last3d.smash(); return new Promise((r) => setTimeout(r, ms)); }", ms)
        pg.screenshot(path=os.path.join(OUT, 'v1106_%s_t%d.png' % (FX, ms)))
        pg.wait_for_timeout(1400)
    b.close()
