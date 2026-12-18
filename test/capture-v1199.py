#!/usr/bin/env python3
"""bm-v1.199.0 — 코발트 세트 캡처 (390×844)

  · MY › 3D 커스텀 라켓에서 프레임 코발트 카본 + 그립 코발트 타월 + 스텐실 코발트 크레스트를 입고
    3D 쇼룸 · 상단 미니 라켓 · 공유 카드(캔버스)에 같은 코발트가 그려지는지 눈으로 확인합니다.
  실행: LD_LIBRARY_PATH=/workspace/tmp/syslibs/usr/lib/x86_64-linux-gnu python3 test/capture-v1199.py
"""
import base64
import json
import os
import sys

from playwright.sync_api import sync_playwright

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bm198

OUT = '/workspace/work/bm-check/downloads'
os.makedirs(OUT, exist_ok=True)
PREFIX = 'local-1218-199'
PORT = 8992

httpd = bm198.serve(PORT)
errors, page_errors = [], []
with sync_playwright() as p:
    b = p.chromium.launch(args=['--enable-unsafe-swiftshader', '--use-gl=angle', '--use-angle=swiftshader'])
    ctx = b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2,
                        is_mobile=True, has_touch=True, locale='ko-KR', service_workers='block')
    ctx.route('**/*', lambda r: r.abort() if any(x in r.request.url for x in bm198.BLOCK) else r.continue_())
    pg = ctx.new_page()
    cdp = ctx.new_cdp_session(pg)
    pg.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)
    pg.on('pageerror', lambda e: page_errors.append(str(e)))

    def grab(path, clip=None):
        args = {'format': 'png', 'captureBeyondViewport': False}
        if clip:
            args['clip'] = {'x': clip['x'], 'y': clip['y'], 'width': clip['width'], 'height': clip['height'], 'scale': 2}
        r = cdp.send('Page.captureScreenshot', args)
        open(path, 'wb').write(base64.b64decode(r['data']))
        print('saved', os.path.basename(path), flush=True)

    bm198.boot(pg, 'http://127.0.0.1:%d/index.html' % PORT, tag='cap199')
    # 새 요청 편지지가 한 번 뜬 뒤에 닫고, 겹침 화면이 없어진 다음에 3D 를 엽니다
    pg.wait_for_timeout(2800)
    for _ in range(4):
        pg.evaluate("() => { try { BM.letterFly.close(); } catch (e) {} }")
        pg.evaluate("() => { const c = document.querySelectorAll('#sheet [data-close]'); c.forEach(x => x.click()); }")
        pg.wait_for_timeout(500)
        if not pg.evaluate("() => document.querySelectorAll('#sheet').length + (document.querySelector('.lfly') ? 1 : 0)"):
            break

    print('custom', pg.evaluate("""() => {
      const st = BM.app.ctx.store.state;
      const c = BM.racketcustom.customOf(st.me);
      c.frame = 'cobalt_carbon'; c.grip = 'cobalt_towel'; c.stencil = 'cobalt_crest'; c.string = 'cobalt';
      ['frame:cobalt_carbon','grip:cobalt_towel','stencil:cobalt_crest','string:cobalt'].forEach(k => {
        if (c.unlocked.indexOf(k) < 0) c.unlocked.push(k);
      });
      st.me.theme = st.me.theme || {}; st.me.theme.gear = st.me.theme.gear || {};
      st.me.theme.gear.custom = c;
      const r = BM.app.ctx.store.actions.setGear({ custom: c });
      BM.racketcustom.openSheet(BM.app.ctx);
      return { ok: !!(r && r.ok), parts: c };
    }"""), flush=True)
    pg.wait_for_timeout(2600)
    pg.evaluate("() => { try { BM.letterFly.close(); } catch (e) {} }")
    pg.wait_for_timeout(400)
    grab(os.path.join(OUT, PREFIX + '-racket-cobalt.png'))

    bb = pg.evaluate("() => { const e = document.querySelector('.rk3d__cv'); if (!e) return null; const r = e.getBoundingClientRect(); return {x:r.x,y:r.y,width:r.width,height:r.height}; }")
    if bb:
        grab(os.path.join(OUT, PREFIX + '-racket-cobalt-3d.png'), bb)

    # 상단 미니 라켓(SVG) — 스텐실이 같은 코발트로 그려지는지
    svg = pg.evaluate("() => { const s = document.querySelector('.hdr [data-racket-mini] svg') || document.querySelector('.hdr svg'); return s ? s.outerHTML.length : 0; }")
    print('mini svg bytes', svg, flush=True)
    grab(os.path.join(OUT, PREFIX + '-racket-cobalt-mini.png'),
         pg.evaluate("() => { const e = document.querySelector('.hdr'); const r = e.getBoundingClientRect(); return {x:r.x,y:r.y,width:r.width,height:r.height}; }"))

    # 공유 카드(2D 캔버스 페인터) — stencilSvg 가 아니라 drawRacket 경로
    pg.evaluate("() => BM.ui.closeSheet()")
    pg.wait_for_timeout(400)
    pg.evaluate("() => BM.app.ctx.actions.setTab('my')")
    pg.wait_for_timeout(900)
    pg.evaluate("() => { const el = document.querySelector('#main [data-act=\"share-card\"]'); if (el) el.click(); }")
    pg.wait_for_timeout(1800)
    grab(os.path.join(OUT, PREFIX + '-sharecard-cobalt.png'))
    pg.evaluate("() => BM.ui.closeSheet()")
    pg.wait_for_timeout(300)
    ctx.close()
    b.close()
httpd.shutdown()
print('console', len(errors), 'pageerror', len(page_errors))
for e in errors[:5]:
    print('  ', e)
for e in page_errors[:5]:
    print('  ', e)
