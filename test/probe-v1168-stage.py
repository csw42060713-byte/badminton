#!/usr/bin/env python3
"""bm-v1.168.0 — 인스타 버스트 영상의 3D 라켓 무대 점검(로컬).

  · 버스트 영상 패널을 열고(3D 무대가 열리는지 확인), 4초 영상의 여러 시각을 직접 그려 PNG 로 저장합니다.
  · 타점(hitScreen)이 잡히는지, 콘솔 오류가 없는지 함께 봅니다.

  실행: python3 test/probe-v1168-stage.py
"""
import base64
import http.server
import os
import socketserver
import sys
import threading

from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = '/workspace/downloads'
PORT = 8821


class Handler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *a, **kw):
        super().__init__(*a, directory=ROOT, **kw)

    def log_message(self, *a):
        pass


PAINT = """(t) => {
    const cv = document.querySelector('.sc__vcanvas');
    const g = cv.getContext('2d');
    const V = BM.sharevideo;
    const view = V._view();
    V.paintFrame(g, V.W, V.H, t, view ? view.model : V.buildModel({}), { recording: true });
    const s = V._stage();
    return { stage: !!s, hit: s && s.api.hitScreen ? s.api.hitScreen() : null,
             url: cv.toDataURL('image/png') };
}"""


def save(url, name):
    path = os.path.join(OUT, name)
    with open(path, 'wb') as f:
        f.write(base64.b64decode(url.split(',', 1)[1]))
    return path


def main():
    socketserver.TCPServer.allow_reuse_address = True
    httpd = socketserver.TCPServer(('127.0.0.1', PORT), Handler)
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    errors = []
    with sync_playwright() as p:
        b = p.chromium.launch(args=['--enable-unsafe-swiftshader', '--use-gl=angle', '--use-angle=swiftshader'])
        pg = b.new_page(viewport={'width': 390, 'height': 844}, device_scale_factor=2,
                        is_mobile=True, has_touch=True)
        pg.set_default_timeout(30000)
        pg.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)
        pg.on('pageerror', lambda e: errors.append('PAGEERR ' + str(e)))
        pg.goto('http://127.0.0.1:%d/index.html' % PORT, wait_until='networkidle')
        pg.wait_for_timeout(900)
        pg.click('.start__guest')
        pg.wait_for_timeout(1500)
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
        pg.click('.share-entry')
        pg.wait_for_timeout(900)
        btn = pg.locator('[data-sc-video]')
        print('video button:', btn.count())
        btn.first.click()
        pg.wait_for_timeout(1800)
        print('stage:', pg.evaluate("() => { const s = BM.sharevideo._stage(); return s ? [s.cv.width, s.cv.height, typeof s.api.frame] : null; }"))
        # 미리보기 루프만 멈추고 무대는 살립니다(시각을 직접 지정해 그리기)
        pg.evaluate("() => { const v = BM.sharevideo._view(); if (v && v.raf) { cancelAnimationFrame(v.raf); v.raf = 0; } }")
        pg.wait_for_timeout(150)
        for tt in [0.35, 0.62, 0.80, 0.90, 0.98, 1.10, 1.30, 1.55, 2.20]:
            info = pg.evaluate(PAINT, tt)
            path = save(info['url'], 'v1168-frame-%s.png' % str(tt).replace('.', '-'))
            print('t=%.2f stage=%s hit=%s -> %s' % (tt, info['stage'], info['hit'], path))
        pg.screenshot(path='%s/v1168-panel.png' % OUT)
        print('errors:', errors[:8])
        b.close()


if __name__ == '__main__':
    main()
