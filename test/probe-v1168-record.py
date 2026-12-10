#!/usr/bin/env python3
"""bm-v1.168.0 — 버스트 영상 실제 녹화 점검(로컬). 3D 프레임이 영상에 담기는지 확인합니다."""
import http.server
import os
import socketserver
import threading

from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = '/workspace/downloads'
PORT = 8822


class Handler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *a, **kw):
        super().__init__(*a, directory=ROOT, **kw)

    def log_message(self, *a):
        pass


def main():
    socketserver.TCPServer.allow_reuse_address = True
    httpd = socketserver.TCPServer(('127.0.0.1', PORT), Handler)
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    errors = []
    with sync_playwright() as p:
        b = p.chromium.launch(args=['--enable-unsafe-swiftshader', '--use-gl=angle', '--use-angle=swiftshader'])
        ctx = b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2,
                            is_mobile=True, has_touch=True, accept_downloads=True)
        pg = ctx.new_page()
        pg.set_default_timeout(40000)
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
        pg.wait_for_timeout(500)
        pg.click('.share-entry')
        pg.wait_for_timeout(800)
        pg.locator('[data-sc-video]').first.click()
        pg.wait_for_timeout(1600)
        print('stage:', pg.evaluate("() => { const s = BM.sharevideo._stage(); return s ? [s.cv.width, s.cv.height] : null; }"))
        got = {}
        with pg.expect_download(timeout=45000) as dl:
            pg.locator('[data-sc-vsave]').first.click()
            pg.wait_for_timeout(300)
            # 진행 문구가 끝까지 가는지
            for _ in range(40):
                txt = pg.evaluate("() => { const b=document.querySelector('[data-sc-vsave] span'); return b ? b.textContent : ''; }")
                if txt and '만드는' not in txt:
                    break
                pg.wait_for_timeout(500)
            got['label'] = pg.evaluate("() => { const b=document.querySelector('[data-sc-vsave] span'); return b ? b.textContent : ''; }")
        d = dl.value
        path = os.path.join(OUT, 'v1168-burst-recording.' + (d.suggested_filename.rsplit('.', 1)[-1] if '.' in d.suggested_filename else 'webm'))
        d.save_as(path)
        print('download:', d.suggested_filename, os.path.getsize(path), path)
        print('label after:', got.get('label'))
        print('frames drawn:', pg.evaluate("() => { const v = BM.sharevideo._view(); return v ? [v.frames, v.draws] : null; }"))
        print('errors:', errors[:6])
        b.close()


if __name__ == '__main__':
    main()
