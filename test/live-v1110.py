"""bm-v1.110.0 라이브(gh-pages) 실사용 검증 — 390x844."""
import os

from playwright.sync_api import sync_playwright

OUT = '/workspace/downloads'
LIVE = 'https://csw42060713-byte.github.io/badminton/'

with sync_playwright() as p:
    b = p.chromium.launch(args=['--enable-unsafe-swiftshader', '--use-gl=angle', '--use-angle=swiftshader'])
    page = b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2,
                         is_mobile=True, has_touch=True, service_workers='block').new_page()
    errs, csp, perr = [], [], []
    page.on('console', lambda m: (errs.append(m.text[:160]) if m.type == 'error' else
                                  (csp.append(m.text[:160]) if 'Content Security Policy' in m.text else None)))
    page.on('pageerror', lambda e: perr.append(str(e)[:200]))
    page.set_default_timeout(20000)
    page.goto(LIVE + '?v=1110b', wait_until='networkidle')
    page.wait_for_timeout(1500)
    print('version:', page.evaluate("() => BM.app && BM.app.version"))
    print('sw:', page.evaluate("() => navigator.serviceWorker && navigator.serviceWorker.controller ? 'controlled' : 'none'"))
    page.screenshot(path=os.path.join(OUT, 'live_v1110_start.png'))
    page.click('.start__guest'); page.wait_for_timeout(1600)
    page.evaluate("() => { const c=document.querySelector('#sheet [data-close]'); if (c) c.click(); }")
    page.wait_for_timeout(600)

    def of(tag):
        v = page.evaluate("() => { const de=document.documentElement; return de.scrollWidth - de.clientWidth; }")
        print('overflow', tag, v)

    for tab in ['log', 'matching', 'community', 'coach', 'my']:
        page.click('[data-tab="%s"]' % tab); page.wait_for_timeout(1000)
        of(tab)
        page.screenshot(path=os.path.join(OUT, 'live_v1110_%s.png' % tab))

    # 3D 라켓 + 바닥 강타
    page.evaluate("() => { const m=document.getElementById('main'); m.scrollTop=0; }")
    page.wait_for_timeout(300)
    page.click('[data-act="racket-sheet"]'); page.wait_for_timeout(2600)
    print('3d:', page.evaluate("() => { const a=BM.racketcustom._last3d; return a ? [a.ready(), a.rev] : null; }"))
    page.screenshot(path=os.path.join(OUT, 'live_v1110_rk3d.png'))
    page.evaluate("() => { const a=BM.racketcustom._last3d; a.smash('fire'); a.hold(346+60,'slam'); }")
    page.wait_for_timeout(700)
    page.screenshot(path=os.path.join(OUT, 'live_v1110_slam.png'))
    print('shat:', page.evaluate("() => BM.racketcustom._last3d.shatterState()"))
    page.evaluate("() => BM.racketcustom._last3d.resume()")
    print('errors:', errs)
    print('pageerrors:', perr)
    print('csp:', csp)
    b.close()
