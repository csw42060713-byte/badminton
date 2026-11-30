#!/usr/bin/env python3
"""bm-v1.114.0 라이브 점검 — 390×844 · 흰색 기본 테마 · 콘솔/CSP/가로 넘침 0 · 캡처
   https://csw42060713-byte.github.io/badminton/
실행: LD_LIBRARY_PATH=/workspace/tmp/syslibs/usr/lib/x86_64-linux-gnu python3 test/v114-live.py
"""
import os

from playwright.sync_api import sync_playwright

BASE = os.environ.get('V114_BASE') or 'https://csw42060713-byte.github.io/badminton/'
OUT = '/workspace/downloads'

errors, page_errors, bad_http = [], [], []
with sync_playwright() as p:
    b = p.chromium.launch(args=['--enable-unsafe-swiftshader', '--use-gl=angle', '--use-angle=swiftshader'])
    ctx = b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2,
                        is_mobile=True, has_touch=True, locale='ko-KR', service_workers='block')
    pg = ctx.new_page()
    pg.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)
    pg.on('pageerror', lambda e: page_errors.append(str(e)))
    pg.on('response', lambda r: bad_http.append(r.url + ' ' + str(r.status)) if r.status >= 400 else None)
    pg.add_init_script("""
      window.__csp = [];
      document.addEventListener('securitypolicyviolation', function (e) {
        window.__csp.push(e.violatedDirective + ' ' + e.blockedURI);
      });
    """)

    pg.goto(BASE, wait_until='load')
    pg.wait_for_timeout(3200)
    print('version', pg.evaluate("""() => fetch('sw.js', {cache:'no-store'}).then(r => r.text()).then(t => {
      const m = t.match(/var VERSION = '(bm-v[0-9.]+)'/);
      return { sw: m ? m[1] : '?', app: BM.app.version };
    })"""), flush=True)
    print('theme fresh', pg.evaluate("() => document.documentElement.getAttribute('data-theme')"), flush=True)

    # 새 기기 = 저장된 테마 없음 → 흰색이어야 합니다
    pg.screenshot(path=os.path.join(OUT, 'v114_live_00_start.png'))

    pg.evaluate("""() => { localStorage.setItem('bm_backend_v1', JSON.stringify('local'));
      localStorage.setItem('bm_auth_v1', JSON.stringify({kind:'guest', guest:true, name:'승우',
        at:new Date().toISOString(), onboardedAt:'2026-11-30 14:00:00',
        profile:{nick:'승우', level:'B조', discipline:'복식', region:'경기', club:'나래울', onboardedAt:'2026-11-30 14:00:00'}}));
      localStorage.setItem('bm_seen_v1', 'true'); }""")
    pg.reload(wait_until='load')
    pg.wait_for_timeout(3200)
    print('theme guest', pg.evaluate("() => document.documentElement.getAttribute('data-theme')"), flush=True)

    # 오늘 일지 하나 + 라켓 세트
    pg.evaluate("""() => {
      const st = BM.app.ctx.store.state;
      st.me.theme = st.me.theme || {};
      st.me.theme.gear = st.me.theme.gear || {};
      st.me.theme.gear.custom = BM.racketcustom.normalizeCustom({
        body: 'power77', frame: 'gold', string: 'gold', grip: 'gold', stencil: 'star', charm: 'medal',
        effect: 'fire', unlocked: ['frame:gold','string:gold','grip:gold','stencil:star','charm:medal','effect:fire']});
      BM.app.ctx.store.actions.setDraft({ date: BM.util.ymd(), minutes: 90, cond: 4, intensity: 7,
        done: ['풋워크','스트록'], weakness: ['스매시'], note: '라이브 점검 일지' });
      BM.app.ctx.store.actions.saveLog({});
    }""")
    pg.wait_for_timeout(1200)

    for tab, name in [('log', 'log'), ('matching', 'matching'), ('community', 'community'),
                      ('coach', 'coach'), ('my', 'my')]:
        pg.tap('[data-tab="%s"]' % tab)
        pg.wait_for_timeout(850)
        over = pg.evaluate("() => document.documentElement.scrollWidth - document.documentElement.clientWidth")
        print('tab', name, 'overflow', over, flush=True)
        pg.screenshot(path=os.path.join(OUT, 'v114_live_tab_%s.png' % name))
        pg.evaluate("() => window.scrollTo(0, document.body.scrollHeight)")
        pg.wait_for_timeout(300)
        pg.screenshot(path=os.path.join(OUT, 'v114_live_tab_%s_bottom.png' % name))
        pg.evaluate("() => window.scrollTo(0, 0)")
        pg.wait_for_timeout(200)

    # 3D 라켓 + 정타 (임팩트가 라이브에서도 그려지는지)
    pg.tap('[data-tab="my"]')
    pg.wait_for_timeout(700)
    pg.evaluate("() => BM.racketcustom.openSheet(BM.app.ctx)")
    pg.wait_for_timeout(2400)
    pg.screenshot(path=os.path.join(OUT, 'v114_live_racket.png'))
    pg.evaluate("() => { const s = BM.racketcustom._last3d; s.smash('fire'); s.hold(430); }")
    pg.wait_for_timeout(150)
    pg.locator('.rk3d__cv').screenshot(path=os.path.join(OUT, 'v114_live_fx_430.png'))
    pg.evaluate("() => { const s = BM.racketcustom._last3d; s.hold(600); }")
    pg.wait_for_timeout(150)
    pg.locator('.rk3d__cv').screenshot(path=os.path.join(OUT, 'v114_live_fx_600.png'))
    pg.evaluate("() => { const s = BM.racketcustom._last3d; s.resume(); BM.ui.closeSheet(); }")
    pg.wait_for_timeout(600)

    # 공유 시트
    pg.tap('[data-tab="log"]')
    pg.wait_for_timeout(800)
    pg.evaluate("""() => { if (BM.sharecard && BM.sharecard.open) {
      const recs = BM.app.ctx.store.state.data.records || [];
      BM.sharecard.open(BM.app.ctx, recs[0] || null); } }""")
    pg.wait_for_timeout(1400)
    pg.screenshot(path=os.path.join(OUT, 'v114_live_share.png'))
    pg.evaluate("() => BM.ui.closeSheet()")
    pg.wait_for_timeout(400)

    over = pg.evaluate("() => document.documentElement.scrollWidth - document.documentElement.clientWidth")
    print('overflow_final', over, flush=True)
    print('csp', pg.evaluate("() => window.__csp || []"), flush=True)
    print('console_errors', [e for e in errors if 'ERR_FAILED' not in e][:6], flush=True)
    print('page_errors', page_errors[:3], flush=True)
    print('http_4xx', [x for x in bad_http if 'favicon' not in x][:5], flush=True)
    b.close()
