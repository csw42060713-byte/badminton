#!/usr/bin/env python3
"""bm-v1.106.0 임팩트 눈으로 보기 — 390×844 로컬.

  효과마다 3D 쇼룸(가만히) → 톡 쳐서 정타 직후(≈380ms) 를 캡처합니다.
  /workspace/downloads/v1106_fx_{id}_{idle|hit}.png

  실행: LD_LIBRARY_PATH=/workspace/tmp/debs/root/usr/lib/x86_64-linux-gnu python3 test/fx-v1106.py
"""
import http.server
import os
import socketserver
import sys
import threading

from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = '/workspace/downloads'
PORT = 8790

IDS = sys.argv[1].split(',') if len(sys.argv) > 1 else [
    'riptide', 'ember', 'fire', 'ice', 'thunder', 'goldbolt', 'void', 'wind',
    'blossom', 'snow', 'aurora', 'spark', 'blaze', 'prism'
]


class Handler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *a, **kw):
        super().__init__(*a, directory=ROOT, **kw)

    def log_message(self, *a):
        pass


def main():
    socketserver.TCPServer.allow_reuse_address = True
    httpd = socketserver.TCPServer(('127.0.0.1', PORT), Handler)
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    errs = []
    with sync_playwright() as p:
        b = p.chromium.launch(args=['--enable-unsafe-swiftshader', '--use-gl=angle', '--use-angle=swiftshader'])
        ctx = b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2,
                            is_mobile=True, has_touch=True, service_workers='block')
        pg = ctx.new_page()
        pg.set_default_timeout(25000)
        pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
        pg.goto('http://127.0.0.1:%d/index.html' % PORT, wait_until='networkidle')
        pg.wait_for_timeout(1000)
        pg.click('.start__guest')
        pg.wait_for_timeout(1400)
        pg.evaluate("() => BM.ui.closeSheet()")
        pg.wait_for_timeout(300)
        pg.evaluate("""() => { const st = BM.app.ctx.store.state; st.me.admin = true; }""")
        pg.click('[data-tab="my"]')
        pg.wait_for_timeout(600)

        for i, fid in enumerate(IDS):
            pg.evaluate("""(fid) => {
                const st = BM.app.ctx.store.state;
                const c = BM.racketcustom.customOf(st.me);
                c.effect = fid;
                if (c.unlocked.indexOf('effect:' + fid) < 0) c.unlocked.push('effect:' + fid);
                c.frame = 'matte'; c.string = 'lime'; c.grip = 'black';
                st.me.theme = st.me.theme || {};
                st.me.theme.gear = st.me.theme.gear || {};
                st.me.theme.gear.custom = c;
            }""", fid)
            pg.evaluate("() => BM.ui.closeSheet()")
            pg.wait_for_timeout(250)
            pg.click('[data-act="racket-sheet"]')
            pg.wait_for_timeout(1500)
            card = pg.locator('.rk3d')
            card.scroll_into_view_if_needed()
            pg.wait_for_timeout(500)
            card.screenshot(path=os.path.join(OUT, 'v1106_fx_%s_idle.png' % fid))
            print('   diag', pg.evaluate("""() => {
              const d = BM.racketcustom._last3d.dbg();
              let n = 0, sp = [];
              d.scene.traverse((o) => { if (o.type === 'Sprite' && o.material && o.material.depthTest === false) { n++; sp.push(Math.round(o.scale.x)); } });
              return { kind: BM.racket3d.impactKindOf('riptide'), noDepthSprites: n, scales: sp.slice(0,5) };
            }"""))
            box = pg.evaluate("() => { const r = document.querySelector('.rk3d__cv').getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height * 0.44 }; }")
            pg.mouse.click(box['x'], box['y'])
            pg.wait_for_timeout(400)
            card.screenshot(path=os.path.join(OUT, 'v1106_fx_%s_hit.png' % fid))
            pg.wait_for_timeout(900)
            print('  captured', fid)
        print('errors:', [e for e in errs if 'GSI_LOGGER' not in e and 'Failed to load resource' not in e][:5])
        b.close()


if __name__ == '__main__':
    main()
