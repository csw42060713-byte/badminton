#!/usr/bin/env python3
"""wp-v2.1 — 앱 3D 쇼룸(racket3d.js) 기준 스크린샷 (바탕화면 v2.1 비교용)

  로컬 bm-check 앱을 띄우고 커스텀 라켓 시트의 3D 쇼룸 캔버스(.rk3d__cv)를
  같은 룩 3가지로 캡처합니다 — downloads/wp-v21/app3d-*.png
  실행: LD_LIBRARY_PATH=/workspace/tmp/syslibs/usr/lib/x86_64-linux-gnu python3 test/capture-wp21-app3d.py
"""
import base64
import os
import sys

from playwright.sync_api import sync_playwright

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bm198

OUT = '/workspace/downloads/wp-v21'
os.makedirs(OUT, exist_ok=True)
PORT = 8995

LOOKS = [
    ('default', {'body': 'power77', 'frame': 'matte', 'string': 'lime', 'grip': 'black',
                 'stencil': 'none', 'charm': 'none', 'effect': 'none', 'initial': ''},
     ['frame:matte', 'string:lime', 'grip:black']),
    ('crimson', {'body': 'power77', 'frame': 'crimson_carbon', 'string': 'lime', 'grip': 'black',
                 'stencil': 'crimson_crest', 'charm': 'none', 'effect': 'none', 'initial': ''},
     ['frame:crimson_carbon', 'string:lime', 'grip:black', 'stencil:crimson_crest']),
    ('celestia', {'body': 'power77', 'frame': 'celestia', 'string': 'starlight', 'grip': 'royalaurora',
                  'stencil': 'starcrown', 'charm': 'comet', 'effect': 'celestial', 'initial': 'SW'},
     ['frame:celestia', 'string:starlight', 'grip:royalaurora', 'stencil:starcrown', 'charm:comet', 'effect:celestial']),
    ('cobalt', {'body': 'aero', 'frame': 'cobalt_carbon', 'string': 'cobalt', 'grip': 'cobalt_towel',
                'stencil': 'cobalt_crest', 'charm': 'cobalt_wing', 'effect': 'thunder', 'initial': 'SW'},
     ['frame:cobalt_carbon', 'string:cobalt', 'grip:cobalt_towel', 'stencil:cobalt_crest', 'charm:cobalt_wing', 'effect:thunder']),
]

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

    def grab(path, clip):
        args = {'format': 'png', 'captureBeyondViewport': False,
                'clip': {'x': clip['x'], 'y': clip['y'], 'width': clip['width'], 'height': clip['height'], 'scale': 2}}
        r = cdp.send('Page.captureScreenshot', args)
        open(path, 'wb').write(base64.b64decode(r['data']))
        print('saved', os.path.basename(path), clip, flush=True)

    bm198.boot(pg, 'http://127.0.0.1:%d/index.html' % PORT, tag='wp21')
    pg.wait_for_timeout(2600)
    for _ in range(4):
        pg.evaluate("() => { try { BM.letterFly.close(); } catch (e) {} }")
        pg.evaluate("() => { const c = document.querySelectorAll('#sheet [data-close]'); c.forEach(x => x.click()); }")
        pg.wait_for_timeout(400)
        if not pg.evaluate("() => document.querySelectorAll('#sheet').length + (document.querySelector('.lfly') ? 1 : 0)"):
            break

    for name, parts, unlock in LOOKS:
        pg.evaluate("""(arg) => {
          const st = BM.app.ctx.store.state;
          const c = BM.racketcustom.customOf(st.me);
          Object.keys(arg.parts).forEach(k => { c[k] = arg.parts[k]; });
          arg.unlock.forEach(k => { if (c.unlocked.indexOf(k) < 0) c.unlocked.push(k); });
          st.me.theme = st.me.theme || {}; st.me.theme.gear = st.me.theme.gear || {};
          st.me.theme.gear.custom = c;
          BM.app.ctx.store.actions.setGear({ custom: c });
          BM.racketcustom.openSheet(BM.app.ctx);
        }""", {'parts': parts, 'unlock': unlock})
        pg.wait_for_timeout(2200)
        pg.evaluate("() => { try { BM.letterFly.close(); } catch (e) {} }")
        pg.wait_for_timeout(300)
        bb = pg.evaluate("() => { const e = document.querySelector('.rk3d__cv'); if (!e) return null; const r = e.getBoundingClientRect(); return {x:r.x,y:r.y,width:r.width,height:r.height}; }")
        if bb:
            grab(os.path.join(OUT, 'app3d-%s.png' % name), bb)
        else:
            print('no canvas for', name)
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
