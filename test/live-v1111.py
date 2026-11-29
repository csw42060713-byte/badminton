#!/usr/bin/env python3
"""bm-v1.111.0 라이브 점검 — 390×844에서 탭·DM·3D 스매시를 눌러 보고 캡처.

  실행: python3 test/live-v1111.py
  결과: /workspace/downloads/live_v1111_*.png, 콘솔·CSP 오류, 가로 넘침
"""
import os
import sys

from playwright.sync_api import sync_playwright

URL = 'https://csw42060713-byte.github.io/badminton/'
OUT = '/workspace/downloads'
errs, csp = [], []


def main():
    tag = sys.argv[1] if len(sys.argv) > 1 else ''
    with sync_playwright() as p:
        b = p.chromium.launch(args=['--enable-unsafe-swiftshader', '--use-gl=angle', '--use-angle=swiftshader'])
        pg = b.new_page(viewport={'width': 390, 'height': 844}, device_scale_factor=2,
                        is_mobile=True, has_touch=True)
        pg.set_default_timeout(25000)
        pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
        pg.on('pageerror', lambda e: errs.append('PAGEERR ' + str(e)))
        pg.add_init_script("""
          window.__csp = [];
          document.addEventListener('securitypolicyviolation', function (e) {
            window.__csp.push(e.violatedDirective + ' ' + (e.blockedURI || ''));
          });
        """)
        pg.goto(URL, wait_until='networkidle')
        pg.wait_for_timeout(1500)
        ver = pg.evaluate("() => [BM.app.version, document.getElementById('hdrTitle').textContent]")
        print('version:', ver)
        print('sw:', pg.evaluate("() => navigator.serviceWorker.getRegistration().then(r=>r? 'reg' : 'none')"))
        pg.screenshot(path=OUT + '/live_v1111_start.png')
        pg.click('.start__guest')
        pg.wait_for_timeout(1600)
        for _ in range(5):
            c = pg.locator('#sheet [data-close]')
            if c.count():
                c.first.click()
                pg.wait_for_timeout(300)
            else:
                break

        def ov(label):
            r = pg.evaluate("""() => ({ doc: Math.max(0, document.documentElement.scrollWidth - document.documentElement.clientWidth),
                 main: Math.max(0, (document.getElementById('main')||{}).scrollWidth - (document.getElementById('main')||{}).clientWidth) })""")
            print(('OK   ' if r['doc'] == 0 and r['main'] == 0 else 'FAIL ') + '가로 넘침 ' + label + ' ' + str(r))
            return r

        for tab, name in [('log', 'log'), ('matching', 'matching'), ('community', 'community'),
                          ('coach', 'coach'), ('my', 'my')]:
            pg.click('[data-tab="%s"]' % tab)
            pg.wait_for_timeout(900)
            ov(name)
            pg.screenshot(path=OUT + '/live_v1111_%s.png' % name)

        # DM — 헤더 토글이 가려지지 않는지
        pg.click('#hdrChat')
        pg.wait_for_timeout(700)
        dm = pg.evaluate("""() => {
          const t = document.getElementById('hdrChat').getBoundingClientRect();
          const top = document.elementFromPoint(t.left + t.width / 2, t.top + t.height / 2);
          const d = document.getElementById('dm').getBoundingClientRect();
          return { topEl: top ? (top.id || top.className) : null, dmTop: Math.round(d.top), dmH: Math.round(d.height),
                   expanded: document.getElementById('hdrChat').getAttribute('aria-expanded') };
        }""")
        print('DM:', dm)
        pg.screenshot(path=OUT + '/live_v1111_dm.png')
        pg.click('#hdrChat')
        pg.wait_for_timeout(500)
        print('DM closed by header toggle:', pg.evaluate("() => document.getElementById('dm').hidden"))

        # 3D 라켓 — 공중 스매시·바닥 강타 프레임
        pg.click('[data-tab="my"]')
        pg.wait_for_timeout(600)
        pg.click('[data-act="racket-sheet"]')
        pg.wait_for_timeout(1800)
        f = pg.locator('[data-rk-full]')
        if f.count():
            f.click()
            pg.wait_for_timeout(1300)
        print('3d:', pg.evaluate("() => { const a = BM.racketcustom._last3d; return a ? [a.ready(), a.rev] : null; }"))
        for ms, name, kind in [(346 + 60, 'air_hit', 'air'), (346 + 240, 'air_late', 'air'),
                               (346 + 60, 'slam_hit', 'slam'), (346 + 150, 'slam_fly', 'slam')]:
            pg.evaluate("(a) => { const r = BM.racketcustom._last3d; r.smash('fire', a.kind); r.hold(a.ms, a.kind); }",
                        {'ms': ms, 'kind': kind})
            pg.wait_for_timeout(420)
            pg.screenshot(path=OUT + '/live_v1111_%s.png' % name)
            print('shot', name)
        print('shat:', pg.evaluate("() => BM.racketcustom._last3d.shatterState()"))
        print('CSP:', pg.evaluate("() => window.__csp || []"))
        print('errors:', [e for e in errs if 'GSI_LOGGER' not in e and '403' not in e])
        b.close()


main()
