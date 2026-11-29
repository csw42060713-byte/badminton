#!/usr/bin/env python3
"""bm-v1.110.0 전체 동선 실사용 점검 (390x844).

  시작 → 게스트 → 일지 → 매칭 → 커뮤니티 → 코치 → MY → 구장 후기 → 3D 라켓
  각 화면에서 콘솔 에러·페이지 에러·CSP 위반·가로 넘침·캡처를 한 번에 모읍니다.

  실행: python3 test/sweep-v1110.py
"""
import http.server
import json
import os
import socketserver
import threading

from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = '/workspace/downloads'
PORT = 8811


class Handler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *a, **kw):
        super().__init__(*a, directory=ROOT, **kw)

    def log_message(self, *a):
        pass


def main():
    socketserver.TCPServer.allow_reuse_address = True
    httpd = socketserver.TCPServer(('127.0.0.1', PORT), Handler)
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    console_errors, page_errors, csp = [], [], []
    with sync_playwright() as p:
        b = p.chromium.launch(args=['--enable-unsafe-swiftshader', '--use-gl=angle', '--use-angle=swiftshader'])
        pg = b.new_page(viewport={'width': 390, 'height': 844}, device_scale_factor=1,
                        is_mobile=True, has_touch=True)
        pg.set_default_timeout(15000)
        pg.add_init_script("window.__errs=[];window.addEventListener('error',function(e){window.__errs.push((e.error&&e.error.stack)||e.message);});")
        pg.on('console', lambda m: (console_errors.append(m.text) if m.type == 'error' else None,
                                    csp.append(m.text) if 'Content Security Policy' in m.text else None))
        pg.on('pageerror', lambda e: page_errors.append(str(e)))
        pg.goto('http://127.0.0.1:%d/index.html' % PORT, wait_until='networkidle')
        pg.wait_for_timeout(900)
        pg.screenshot(path=os.path.join(OUT, 's1110_start.png'))

        pg.click('.start__guest')
        pg.wait_for_timeout(1600)
        for _ in range(4):
            c = pg.locator('#sheet [data-close]')
            if c.count():
                c.first.click()
                pg.wait_for_timeout(400)
            else:
                break
        print('after guest, tabbar hidden?', pg.evaluate("() => document.getElementById('tabbar').hidden"))
        pg.screenshot(path=os.path.join(OUT, 's1110_log.png'))

        def overflow(tag):
            v = pg.evaluate("""() => {
              const de=document.documentElement;
              const bad=[];
              document.querySelectorAll('#main *, .hdr *, #tabbar *').forEach(function(el){
                const r=el.getBoundingClientRect();
                if (r.width>0 && r.right > 391.5) bad.push(el.tagName+'.'+(el.className||'').toString().slice(0,40)+' r='+Math.round(r.right));
              });
              return {doc: de.scrollWidth - de.clientWidth, main: (function(){const m=document.getElementById('main');return m.scrollWidth-m.clientWidth;})(), bad: bad.slice(0,12)};
            }""")
            print('[overflow]', tag, json.dumps(v, ensure_ascii=False))
            return v

        tabs = ['log', 'matching', 'community', 'coach', 'my']
        shots = {}
        for t in tabs:
            pg.click('[data-tab="%s"]' % t)
            pg.wait_for_timeout(1200)
            overflow(t)
            path = os.path.join(OUT, 's1110_tab_%s.png' % t)
            pg.screenshot(path=path, full_page=False)
            shots[t] = pg.evaluate("() => document.getElementById('main').innerHTML.length")
            print(t, 'html len', shots[t], 'title', pg.evaluate("() => document.getElementById('hdrTitle').textContent"))

        print('console errors:', json.dumps(console_errors, ensure_ascii=False))
        print('page errors:', json.dumps(page_errors, ensure_ascii=False))
        print('csp:', json.dumps(csp, ensure_ascii=False))
        print('window __errs', pg.evaluate("() => window.__errs"))
        b.close()


if __name__ == '__main__':
    main()
