#!/usr/bin/env python3
"""bm-v1.111.0 — 강타 파편 재질/지오메트리 실측(조각 종류·색·발광)."""
import http.server, os, socketserver, threading, sys
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PORT = 8816
class H(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *a, **kw): super().__init__(*a, directory=ROOT, **kw)
    def log_message(self, *a): pass
OUT = '/workspace/downloads'

def main():
    socketserver.TCPServer.allow_reuse_address = True
    httpd = socketserver.TCPServer(('127.0.0.1', PORT), H)
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    with sync_playwright() as p:
        b = p.chromium.launch(args=['--enable-unsafe-swiftshader', '--use-gl=angle', '--use-angle=swiftshader'])
        pg = b.new_page(viewport={'width': 390, 'height': 844}, device_scale_factor=2, is_mobile=True, has_touch=True)
        errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
        pg.goto('http://127.0.0.1:%d/index.html' % PORT, wait_until='networkidle')
        pg.wait_for_timeout(1000)
        pg.click('.start__guest'); pg.wait_for_timeout(1400)
        for _ in range(4):
            c = pg.locator('#sheet [data-close]')
            if c.count(): c.first.click(); pg.wait_for_timeout(300)
            else: break
        pg.click('[data-tab="my"]'); pg.wait_for_timeout(500)
        pg.click('[data-act="racket-sheet"]'); pg.wait_for_timeout(1600)
        f = pg.locator('[data-rk-full]')
        if f.count(): f.click(); pg.wait_for_timeout(1000)
        info = pg.evaluate("""() => {
          const r = BM.racketcustom._last3d;
          r.smash('fire', 'slam'); r.hold(346 + 150, 'slam');
          const d = r.dbg();
          // 파편 그룹 찾기 — scene 에서 이름 없이 보이는 38 메시 그룹
          let g = null;
          d.scene.traverse(function (o) { if (!g && o.isGroup && o.children.length === 38) g = o; });
          if (!g) return { found: false };
          const kinds = {}, cols = [];
          g.children.forEach(function (m) {
            const t = m.geometry.type;
            kinds[t] = (kinds[t] || 0) + 1;
          });
          const c0 = g.children[0].material;
          return { found: true, n: g.children.length, kinds: kinds,
                   color: c0.color ? c0.color.getHexString() : null,
                   emissive: c0.emissive ? c0.emissive.getHexString() : null,
                   emInt: c0.emissiveIntensity, side: c0.side,
                   visible: g.visible, pos0: g.children[0].position.toArray().map(Math.round) };
        }""")
        print('shatter:', info)
        pg.wait_for_timeout(300)
        pg.screenshot(path=os.path.join(OUT, 'shat_v1111_150.png'))
        print('errors:', [e for e in errs if 'GSI' not in e and '403' not in e])
        b.close()

main()
