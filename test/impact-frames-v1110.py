#!/usr/bin/env python3
"""bm-v1.110.0 임팩트 연출 프레임 캡처 — 바닥 강타 파편화 + 기존 이펙트.

  실행: python3 test/impact-frames-v1110.py [slam|fx|all]
"""
import http.server
import os
import socketserver
import sys
import threading

from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = '/workspace/downloads'
PORT = 8812


class Handler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *a, **kw):
        super().__init__(*a, directory=ROOT, **kw)

    def log_message(self, *a):
        pass


def main():
    what = sys.argv[1] if len(sys.argv) > 1 else 'all'
    socketserver.TCPServer.allow_reuse_address = True
    httpd = socketserver.TCPServer(('127.0.0.1', PORT), Handler)
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    errors = []
    with sync_playwright() as p:
        b = p.chromium.launch(args=['--enable-unsafe-swiftshader', '--use-gl=angle', '--use-angle=swiftshader'])
        pg = b.new_page(viewport={'width': 390, 'height': 844}, device_scale_factor=2,
                        is_mobile=True, has_touch=True)
        pg.set_default_timeout(20000)
        pg.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)
        pg.on('pageerror', lambda e: errors.append('PAGEERR ' + str(e)))
        pg.goto('http://127.0.0.1:%d/index.html' % PORT, wait_until='networkidle')
        pg.wait_for_timeout(900)
        pg.click('.start__guest')
        pg.wait_for_timeout(1500)
        for _ in range(4):
            c = pg.locator('#sheet [data-close]')
            if c.count():
                c.first.click()
                pg.wait_for_timeout(350)
            else:
                break
        pg.evaluate("""() => {
            const st = BM.app.ctx.store.state;
            st.me.admin = true;
            const c = BM.racketcustom.customOf(st.me);
            ['frame:gold','string:gold','grip:gold','effect:slam','effect:fire',
             'frame:red','string:crimson','grip:crimson','effect:fire',
             'frame:ice','string:white','grip:white','effect:snow'].forEach(function (k) {
              if (c.unlocked.indexOf(k) < 0) c.unlocked.push(k);
            });
            st.me.theme = st.me.theme || {};
            st.me.theme.gear = st.me.theme.gear || {};
            st.me.theme.gear.custom = c;
        }""")
        pg.click('[data-tab="my"]')
        pg.wait_for_timeout(700)
        pg.click('[data-act="racket-sheet"]')
        pg.wait_for_timeout(1800)
        print('3d ready:', pg.evaluate("() => { const a=BM.racketcustom._last3d; return [a ? a.ready() : null, a && a.rev]; }"))
        hit = pg.evaluate("() => BM.racketcustom._last3d.dbg().hit || null")
        print('dbg keys:', pg.evaluate("() => Object.keys(BM.racketcustom._last3d.dbg())"))
        full = pg.locator('[data-rk-full]')
        if full.count():
            full.click()
            pg.wait_for_timeout(1200)
            print('full:', pg.evaluate("() => document.querySelector('.rk3d').className"))

        def frame(ms, name, kind='slam', fx=None):
            pg.evaluate("(a) => { const r=BM.racketcustom._last3d; if(a.fx) r.smash(a.fx, a.kind); r.hold(a.ms, a.kind); }",
                        {'ms': ms, 'kind': kind, 'fx': fx})
            pg.wait_for_timeout(420)
            pg.screenshot(path=os.path.join(OUT, 'fx_%s.png' % name), timeout=20000)
            print('shot', name, 'state', pg.evaluate("() => { const d=BM.racketcustom._last3d.dbg(); return { impact: d.impact && d.impact(), shat: BM.racketcustom._last3d.shatterState() }; }"))

        # 스매시 박자: WIND_MS+SWING_MS = HIT_AT
        hitAt = pg.evaluate("() => { const d=BM.racketcustom._last3d.dbg(); return d.hitAt ? d.hitAt() : null; }")
        print('hitAt api:', hitAt)
        # 안전한 기본값으로 여러 시각을 훑습니다
        if what in ('all', 'slam'):
            for i, d in enumerate([0, 60, 150, 260, 380, 470, 560, 650, 720, 820]):
                frame(346 + d, 'slamv5_%02d' % i, 'slam')
        if what in ('all', 'fx'):
            for fx in ['fire', 'snow', 'thunder', 'lava', 'aqua']:
                frame(346 + 60, 'airv2_%s_hit' % fx, 'air', fx)
                frame(346 + 240, 'airv2_%s_late' % fx, 'air', fx)
        print('errors:', errors)
        b.close()


if __name__ == '__main__':
    main()
