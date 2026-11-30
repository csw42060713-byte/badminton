#!/usr/bin/env python3
"""bm-v1.114.0 — 셀레스티얼 크라운 세트 정타 캡처 (390×844, 로컬)"""
import http.server
import os
import socketserver
import threading

from playwright.sync_api import sync_playwright

ROOT = '/workspace/work/bm-check'
OUT = '/workspace/downloads'


class H(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *a, **kw):
        super().__init__(*a, directory=ROOT, **kw)

    def log_message(self, *a):
        pass


socketserver.TCPServer.allow_reuse_address = True
httpd = socketserver.TCPServer(('127.0.0.1', 8868), H)
threading.Thread(target=httpd.serve_forever, daemon=True).start()

msgs = []
with sync_playwright() as p:
    b = p.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
    ctx = b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2,
                        is_mobile=True, has_touch=True, locale='ko-KR', service_workers='block')
    ctx.route('**/*', lambda r: r.abort() if ('supabase.co' in r.request.url or 'google' in r.request.url) else r.continue_())
    pg = ctx.new_page()
    pg.on('console', lambda m: msgs.append((m.type, m.text[:200])))
    pg.on('pageerror', lambda e: msgs.append(('pageerror', str(e)[:200])))
    pg.goto('http://127.0.0.1:8868/index.html', wait_until='networkidle')
    pg.evaluate("""() => { localStorage.setItem('bm_backend_v1', JSON.stringify('local'));
      localStorage.setItem('bm_auth_v1', JSON.stringify({kind:'guest',guest:true,name:'승우',at:new Date().toISOString(),
        onboardedAt:'2026-11-30 08:40:00',profile:{nick:'승우',level:'B조',discipline:'복식',region:'경기',club:'매원고'}}));
      localStorage.setItem('bm_seen_v1','true'); }""")
    pg.reload(wait_until='networkidle')
    pg.wait_for_timeout(1600)
    pg.evaluate("""() => { const st=BM.app.ctx.store.state; st.me.theme=st.me.theme||{}; st.me.theme.gear=st.me.theme.gear||{};
      st.me.theme.gear.custom=BM.racketcustom.normalizeCustom({body:'smash',frame:'celestia',string:'starlight',
        grip:'royalaurora',stencil:'starcrown',charm:'comet',effect:'celestial',initial:'SW',
        unlocked:['frame:celestia','string:starlight','grip:royalaurora','stencil:starcrown','charm:comet','effect:celestial']});
      BM.racketcustom.openSheet(BM.app.ctx); }""")
    pg.wait_for_timeout(2800)
    pg.locator('.rk3d__cv').screenshot(path=os.path.join(OUT, 'v114_fx_celestial_idle.png'))
    print('idle saved', flush=True)
    for ms in [420, 520, 700]:
        pg.evaluate("(ms) => { const s=BM.racketcustom._last3d; s.smash('celestial'); s.hold(ms); }", ms)
        pg.wait_for_timeout(120)
        pg.locator('.rk3d__cv').screenshot(path=os.path.join(OUT, 'v114_fx_celestial_%03d.png' % ms))
        print('saved', ms, flush=True)
        pg.evaluate("() => { const s=BM.racketcustom._last3d; s.resume(); }")
        pg.wait_for_timeout(800)
    for ms in [400, 520, 700]:
        pg.evaluate("(ms) => { const s=BM.racketcustom._last3d; s.slam('celestial'); s.hold(ms, 'slam'); }", ms)
        pg.wait_for_timeout(120)
        pg.locator('.rk3d__cv').screenshot(path=os.path.join(OUT, 'v114_fx_slam_%03d.png' % ms))
        print('saved slam', ms, flush=True)
        pg.evaluate("() => { const s=BM.racketcustom._last3d; s.resume(); }")
        pg.wait_for_timeout(900)
    print('errors', [m for m in msgs if m[0] in ('error', 'pageerror') and 'ERR_FAILED' not in m[1]][:4], flush=True)
    b.close()
httpd.shutdown()
