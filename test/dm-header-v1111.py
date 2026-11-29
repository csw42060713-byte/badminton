#!/usr/bin/env python3
"""bm-v1.111.0 — DM 패널 상단 헤더 가림(닫기 동선) 실측 점검 + 캡처.

  실행: python3 test/dm-header-v1111.py [tag]
  결과: /workspace/downloads/dm_v1111_<tag>_*.png, 콘솔 오류 목록
"""
import http.server
import os
import socketserver
import sys
import threading

from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = '/workspace/downloads'
PORT = 8813


class Handler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *a, **kw):
        super().__init__(*a, directory=ROOT, **kw)

    def log_message(self, *a):
        pass


def main():
    tag = sys.argv[1] if len(sys.argv) > 1 else 'run'
    socketserver.TCPServer.allow_reuse_address = True
    httpd = socketserver.TCPServer(('127.0.0.1', PORT), Handler)
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    errors = []
    with sync_playwright() as p:
        b = p.chromium.launch()
        pg = b.new_page(viewport={'width': 390, 'height': 844}, device_scale_factor=2,
                        is_mobile=True, has_touch=True)
        pg.set_default_timeout(20000)
        pg.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)
        pg.on('pageerror', lambda e: errors.append('PAGEERR ' + str(e)))
        pg.goto('http://127.0.0.1:%d/index.html' % PORT, wait_until='networkidle')
        pg.wait_for_timeout(1200)
        pg.click('.start__guest')
        pg.wait_for_timeout(1500)
        for _ in range(5):
            c = pg.locator('#sheet [data-close]')
            if c.count():
                c.first.click()
                pg.wait_for_timeout(300)
            else:
                break
        pg.wait_for_timeout(400)
        before = pg.evaluate("""() => {
          const h = document.querySelector('.hdr').getBoundingClientRect();
          const t = document.getElementById('hdrChat').getBoundingClientRect();
          const top = document.elementFromPoint(t.left + t.width/2, t.top + t.height/2);
          return { hdr: [h.top, h.height], chat: [t.left, t.top, t.width, t.height],
                   topEl: top ? (top.id || top.className || top.tagName) : null };
        }""")
        print('before open:', before)
        pg.click('#hdrChat')
        pg.wait_for_timeout(700)
        after = pg.evaluate("""() => {
          const h = document.querySelector('.hdr').getBoundingClientRect();
          const t = document.getElementById('hdrChat').getBoundingClientRect();
          const top = document.elementFromPoint(t.left + t.width/2, t.top + t.height/2);
          const dm = document.getElementById('dm');
          const d = dm.getBoundingClientRect();
          const head = dm.querySelector('.dmhead');
          const hb = head ? head.getBoundingClientRect() : null;
          const x = dm.querySelector('[data-dm-close]');
          const xb = x ? x.getBoundingClientRect() : null;
          const xtop = xb ? document.elementFromPoint(xb.left + xb.width/2, xb.top + xb.height/2) : null;
          return { hdr: [h.top, h.height], chat: [t.left, t.top, t.width, t.height],
                   chatTopEl: top ? (top.id || top.className) : null,
                   chatOpen: document.getElementById('hdrChat').getAttribute('aria-expanded'),
                   dm: [d.top, d.left, d.width, d.height], dmhead: hb ? [hb.top, hb.height] : null,
                   closeBtn: xb ? [xb.left, xb.top, xb.width, xb.height] : null,
                   closeTopEl: xtop ? (xtop.getAttribute && (xtop.getAttribute('data-dm-close') !== null ? 'dm-close' : (xtop.className || xtop.tagName))) : null,
                   dmZ: getComputedStyle(dm).zIndex, dmMaxH: getComputedStyle(document.querySelector('.dm__panel')).height };
        }""")
        print('after open:', after)
        pg.screenshot(path=os.path.join(OUT, 'dm_v1111_%s_open.png' % tag))

        # 스크롤 + 닫기 동선
        sc = pg.evaluate("() => { const s=document.querySelector('.dm__scroll'); if(!s) return null; s.scrollTop=280; return [s.scrollTop, s.scrollHeight, s.clientHeight]; }")
        print('scroll:', sc)
        pg.wait_for_timeout(300)
        pg.screenshot(path=os.path.join(OUT, 'dm_v1111_%s_scroll.png' % tag))
        # 헤더 토글로 닫기 시도(가려져 있으면 elementFromPoint가 dm)
        pg.mouse.click(after['chat'][0] + after['chat'][2] / 2, after['chat'][1] + after['chat'][3] / 2)
        pg.wait_for_timeout(500)
        state1 = pg.evaluate("() => ({ open: document.getElementById('hdrChat').getAttribute('aria-expanded'), dmHidden: document.getElementById('dm').hidden })")
        print('after header-toggle click:', state1)
        if state1['dmHidden'] is False:
            # 여전히 열려 있으면 DM 자체 닫기 버튼으로
            pg.click('[data-dm-close]')
            pg.wait_for_timeout(400)
            print('after dm X click:', pg.evaluate("() => ({ open: document.getElementById('hdrChat').getAttribute('aria-expanded'), dmHidden: document.getElementById('dm').hidden })"))
        # 다시 열어 스크롤 위치 유지 확인
        pg.click('#hdrChat')
        pg.wait_for_timeout(500)
        pg.screenshot(path=os.path.join(OUT, 'dm_v1111_%s_reopen.png' % tag))
        pg.click('#hdrChat')
        pg.wait_for_timeout(400)
        print('final closed:', pg.evaluate("() => ({ open: document.getElementById('hdrChat').getAttribute('aria-expanded'), dmHidden: document.getElementById('dm').hidden, noScroll: document.body.classList.contains('no-scroll') })"))
        print('errors:', errors)
        b.close()


if __name__ == '__main__':
    main()
