#!/usr/bin/env python3
"""bm-v1.109.0 — 빠른 아이들/정타/발동 캡처 (390×844) 반복 폴리싱용"""
import base64
import http.server
import os
import socketserver
import threading

from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = '/workspace/downloads'
PORT = 8821
errors, page_errors = [], []


class Handler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *a, **kw):
        super().__init__(*a, directory=ROOT, **kw)

    def log_message(self, *a):
        pass


socketserver.TCPServer.allow_reuse_address = True
httpd = socketserver.TCPServer(('127.0.0.1', PORT), Handler)
threading.Thread(target=httpd.serve_forever, daemon=True).start()

with sync_playwright() as p:
    b = p.chromium.launch(args=['--enable-unsafe-swiftshader', '--use-gl=angle', '--use-angle=swiftshader'])
    ctx = b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2,
                        is_mobile=True, has_touch=True, locale='ko-KR', service_workers='block')
    ctx.route('**/*', lambda r: r.abort()
              if ('supabase.co' in r.request.url or 'google' in r.request.url or 'jsdelivr' in r.request.url)
              else r.continue_())
    pg = ctx.new_page()
    cdp = ctx.new_cdp_session(pg)
    pg.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)
    pg.on('pageerror', lambda e: page_errors.append(str(e)))

    def grab(path, clip=None):
        args = {'format': 'png', 'captureBeyondViewport': False}
        if clip:
            args['clip'] = {'x': clip['x'], 'y': clip['y'], 'width': clip['width'],
                            'height': clip['height'], 'scale': 2}
        r = cdp.send('Page.captureScreenshot', args)
        with open(path, 'wb') as fh:
            fh.write(base64.b64decode(r['data']))
        print('saved', os.path.basename(path), flush=True)

    def canvas_box():
        return pg.evaluate("() => { const r = document.querySelector('.rk3d__cv').getBoundingClientRect(); "
                           "return {x:r.x,y:r.y,width:r.width,height:r.height}; }")

    def shot(name):
        grab(os.path.join(OUT, name + '.png'), canvas_box())

    pg.goto('http://127.0.0.1:%d/index.html' % PORT, wait_until='networkidle')
    pg.evaluate("""() => {
      localStorage.setItem('bm_backend_v1', JSON.stringify('local'));
      localStorage.setItem('bm_auth_v1', JSON.stringify({kind:'guest', guest:true, name:'승우',
        at:new Date().toISOString(), onboardedAt:'2026-11-29 16:00:00',
        profile:{nick:'승우', level:'B조', discipline:'복식', region:'경기', club:'매원고', onboardedAt:'2026-11-29 16:00:00'}}));
      localStorage.setItem('bm_seen_v1', 'true');
    }""")
    pg.reload(wait_until='networkidle')
    pg.wait_for_timeout(1600)
    for _ in range(4):
        c = pg.locator('#sheet [data-close]')
        if c.count():
            c.first.click()
            pg.wait_for_timeout(250)
        else:
            break
    pg.evaluate("""() => {
      const st = BM.app.ctx.store.state;
      st.me.admin = true; st.me.email = 'csw42060713@gmail.com'; st.me.nick = '승우';
      const c = BM.racketcustom.normalizeCustom({
        body: 'smash', frame: 'celestia', string: 'starlight', grip: 'royalaurora',
        stencil: 'starcrown', charm: 'comet', effect: 'celestial', initial: '',
        unlocked: ['body:smash', 'frame:celestia', 'string:starlight', 'grip:royalaurora',
          'stencil:starcrown', 'charm:comet', 'effect:celestial', 'motion:prismspin']
      });
      st.me.theme = st.me.theme || {}; st.me.theme.gear = st.me.theme.gear || {};
      st.me.theme.gear.custom = c;
      BM.app.ctx.store.actions.setGear({ custom: c });
    }""")
    pg.tap('[data-tab="my"]')
    pg.wait_for_timeout(500)
    pg.tap('[data-act="racket-sheet"]')
    pg.wait_for_timeout(2000)
    pg.evaluate("() => { const a = BM.racketcustom._last3d; if (a && a.fit) a.fit(); }")
    pg.wait_for_timeout(600)

    # 전체화면(390×844)으로 키워서 본다 — 이 화면이 '한눈에 압도적'인지의 기준
    pg.evaluate("() => { const el = document.querySelector('.sheet__body'); if (el) el.scrollTo({top:0}); }")
    pg.wait_for_timeout(400)
    if pg.locator('[data-rk-full]').count():
        pg.evaluate("() => { const b = document.querySelector('[data-rk-full]'); if (b) b.click(); }")
        pg.wait_for_timeout(1600)
        print('stage', pg.evaluate("() => { const c=document.querySelector('.rk3d__cv'); return [document.querySelector('.rk3d') && document.querySelector('.rk3d').className, c && c.clientWidth, c && c.clientHeight]; }"), flush=True)
    shot('q_idle_a')
    pg.wait_for_timeout(1400)
    shot('q_idle_b')
    pg.evaluate("() => { const a = BM.racketcustom._last3d; a.setburst('celestialCrown', 2200); }")
    pg.wait_for_timeout(600)
    shot('q_burst')
    pg.wait_for_timeout(2400)
    for ms in (150, 260, 380, 520):
        pg.evaluate("(ms) => { const a = BM.racketcustom._last3d; a.hold(ms, 'air'); }", ms)
        pg.wait_for_timeout(300)
        shot('q_smash_%d' % ms)
    pg.evaluate("() => { const a = BM.racketcustom._last3d; a.resume(); }")
    pg.wait_for_timeout(1400)
    shot('q_after')
    print('errors', [e for e in errors if 'Failed to load resource' not in e][:3], page_errors[:2], flush=True)
    b.close()
httpd.shutdown()
