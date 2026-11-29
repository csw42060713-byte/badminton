#!/usr/bin/env python3
"""bm-v1.111.0 — 스매시 구도 실측(라켓 화면 밖 비율) + 프레임 캡처.

  실행: python3 test/frame-v1111.py [tag] [kind]
  · kind: air | slam | both (기본 both)
  결과: /workspace/downloads/frame_v1111_<tag>_<kind>_<d>.png + 화면 좌표 표
"""
import http.server
import os
import socketserver
import sys
import threading

from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = '/workspace/downloads'
PORT = 8814

PROBE = """(a) => {
  const r = BM.racketcustom._last3d;
  r.smash(a.fx, a.kind);
  r.hold(a.ms, a.kind);
  const d = r.dbg();
  const cam = d.camera, model = d.model, spec = d.spec;
  const V = cam.position.constructor;
  const w = cam.userData && cam.aspect ? cam.aspect : 1;
  function ndc(p) {
    const v = p.clone().project(cam);
    return [Math.round(v.x * 1000) / 1000, Math.round(v.y * 1000) / 1000];
  }
  model.updateMatrixWorld(true);
  const head = new V(0, spec.headCY, 0).applyMatrix4(model.matrixWorld);
  const grip = new V(0, 0, 0).applyMatrix4(model.matrixWorld);
  /* 머리 링(타원) 네 끝점 + 앞뒤 — '머리가 다 보이는가'를 셉니다 */
  const hx = [], hy = [];
  [[-spec.rx, 0], [spec.rx, 0], [0, -spec.ry], [0, spec.ry]].forEach(function (o) {
    const n = ndc(new V(o[0], spec.headCY + o[1], 0).applyMatrix4(model.matrixWorld));
    hx.push(n[0]); hy.push(n[1]);
  });
  // 화면 안에 있는지: NDC x,y 가 -1..1
  const hN = ndc(head), gN = ndc(grip);
  // 라켓 전체 바운딩 박스의 8꼭짓점 NDC (model 의 조상 그룹까지 포함)
  let root = model;
  while (root.parent && root.parent.type !== 'Scene') root = root.parent;
  let minX = 9, maxX = -9, minY = 9, maxY = -9;
  const corners = [];
  root.traverse(function (o) {
    if (!o.isMesh || !o.geometry) return;
    if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
    const bb = o.geometry.boundingBox;
    for (let i = 0; i < 8; i++) {
      const p = new V(i & 1 ? bb.max.x : bb.min.x, i & 2 ? bb.max.y : bb.min.y, i & 4 ? bb.max.z : bb.min.z);
      p.applyMatrix4(o.matrixWorld);
      const n = ndc(p);
      if (n[0] < minX) minX = n[0];
      if (n[0] > maxX) maxX = n[0];
      if (n[1] < minY) minY = n[1];
      if (n[1] > maxY) maxY = n[1];
    }
  });
  return {
    head: hN, grip: gN, bbox: [minX, maxX, minY, maxY],
    headBox: [Math.min.apply(null, hx), Math.max.apply(null, hx), Math.min.apply(null, hy), Math.max.apply(null, hy)],
    cam: [Math.round(cam.position.x), Math.round(cam.position.y), Math.round(cam.position.z)],
    air: [Math.round(r.dbg().camZ * 0)], impact: d.impact()
  };
}"""


class Handler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *a, **kw):
        super().__init__(*a, directory=ROOT, **kw)

    def log_message(self, *a):
        pass


def main():
    tag = sys.argv[1] if len(sys.argv) > 1 else 'run'
    kind = sys.argv[2] if len(sys.argv) > 2 else 'both'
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
        pg.wait_for_timeout(1000)
        pg.click('.start__guest')
        pg.wait_for_timeout(1400)
        for _ in range(4):
            c = pg.locator('#sheet [data-close]')
            if c.count():
                c.first.click()
                pg.wait_for_timeout(300)
            else:
                break
        pg.evaluate("""() => {
            const st = BM.app.ctx.store.state;
            st.me.admin = true;
            const c = BM.racketcustom.customOf(st.me);
            ['frame:gold','string:gold','grip:gold','effect:fire'].forEach(function (k) {
              if (c.unlocked.indexOf(k) < 0) c.unlocked.push(k);
            });
            st.me.theme = st.me.theme || {};
            st.me.theme.gear = st.me.theme.gear || {};
            st.me.theme.gear.custom = c;
        }""")
        pg.click('[data-tab="my"]')
        pg.wait_for_timeout(600)
        pg.click('[data-act="racket-sheet"]')
        pg.wait_for_timeout(1600)
        full = pg.locator('[data-rk-full]')
        if full.count():
            full.click()
            pg.wait_for_timeout(1100)
        print('full:', pg.evaluate("() => document.querySelector('.rk3d').className"))
        headCY = pg.evaluate("() => BM.racketcustom._last3d.dbg().spec.headCY")
        print('spec.headCY:', headCY)

        def frame(ms, k):
            r = pg.evaluate(PROBE, {'ms': ms, 'kind': k, 'fx': 'fire'})
            pg.wait_for_timeout(360)
            name = 'frame_v1111_%s_%s_%03d' % (tag, k, ms)
            pg.screenshot(path=os.path.join(OUT, name + '.png'), timeout=20000)
            print('%-6s ms=%3d head=%s headBox x[%s..%s] y[%s..%s] racket x[%s..%s] y[%s..%s]' % (
                k, ms, r['head'], r['headBox'][0], r['headBox'][1], r['headBox'][2], r['headBox'][3],
                r['bbox'][0], r['bbox'][1], r['bbox'][2], r['bbox'][3]))
            return r

        for k in (['air', 'slam'] if kind == 'both' else [kind]):
            for ms in [286, 346, 376, 406, 466, 556]:
                frame(ms, k)
        print('errors:', [e for e in errors if 'GSI_LOGGER' not in e and '403' not in e])
        b.close()


if __name__ == '__main__':
    main()
