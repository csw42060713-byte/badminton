#!/usr/bin/env python3
"""bm-v1.110.0 실사용 딥 점검 — 일지 작성·구장 후기·매칭·커뮤니티·자랑카드·설정."""
import http.server
import json
import os
import socketserver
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
    socketserver.TCPServer.allow_reuse_address = True
    httpd = socketserver.TCPServer(('127.0.0.1', PORT), Handler)
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    errs, pageerrs, csp, warn = [], [], [], []
    with sync_playwright() as p:
        b = p.chromium.launch(args=['--enable-unsafe-swiftshader', '--use-gl=angle', '--use-angle=swiftshader'])
        pg = b.new_page(viewport={'width': 390, 'height': 844}, device_scale_factor=2,
                        is_mobile=True, has_touch=True)
        pg.set_default_timeout(12000)
        pg.on('console', lambda m: (errs.append(m.text) if m.type == 'error' else (warn.append(m.text) if m.type == 'warning' else None)))
        pg.on('pageerror', lambda e: pageerrs.append(str(e)))
        pg.goto('http://127.0.0.1:%d/index.html' % PORT, wait_until='networkidle')
        pg.wait_for_timeout(800)
        pg.click('.start__guest')
        pg.wait_for_timeout(1500)
        for _ in range(4):
            c = pg.locator('#sheet [data-close]')
            if c.count():
                c.first.click(); pg.wait_for_timeout(350)
            else:
                break

        def shot(name, full=False):
            pg.screenshot(path=os.path.join(OUT, 'deep_%s.png' % name), full_page=full, timeout=20000)
            print('shot', name)

        def click(sel, label='', wait=700, nth=0):
            loc = pg.locator(sel).nth(nth)
            if not loc.count():
                print('  (missing)', sel, label)
                return False
            try:
                loc.click(timeout=6000)
            except Exception as e:
                print('  (click fail)', sel, label, type(e).__name__, str(e)[:120])
                return False
            pg.wait_for_timeout(wait)
            return True

        def dump(tag):
            v = pg.evaluate("""() => {
              const de=document.documentElement, m=document.getElementById('main');
              const over=[];
              document.querySelectorAll('*').forEach(function(el){
                const s=getComputedStyle(el); if (s.position!=='fixed') return;
                const r=el.getBoundingClientRect();
                if (r.width>0 && r.height>0 && getComputedStyle(el).display!=='none') over.push((el.id||el.className||el.tagName)+' z='+s.zIndex+' '+Math.round(r.top)+'..'+Math.round(r.bottom));
              });
              return {doc: de.scrollWidth-de.clientWidth, main: m.scrollWidth-m.clientWidth, fixed: over.slice(0,16)};
            }""")
            print('[dump]', tag, json.dumps(v, ensure_ascii=False))

        # ---------- 일지 ----------
        pg.evaluate("() => { const m=document.getElementById('main'); m.scrollTop=m.scrollHeight; }")
        pg.wait_for_timeout(400)
        dump('log-bottom')
        # find form fields
        print('inputs log:', pg.evaluate("() => Array.from(document.querySelectorAll('#main input,#main select,#main textarea,#main button')).slice(0,40).map(e=>e.tagName+'|'+(e.getAttribute('data-act')||e.getAttribute('data-f')||e.id||'')+'|'+e.textContent.trim().slice(0,18))"))
        shot('log_bottom')

        # ---------- 구장 후기 ----------
        click('[data-tab="my"]', wait=800)
        # 구장 후기 card? find
        print('my buttons:', pg.evaluate("() => Array.from(document.querySelectorAll('#main button')).map(e=>e.getAttribute('data-act')+'|'+e.textContent.replace(/\\s+/g,' ').trim().slice(0,26))"))
        print('errors so far:', json.dumps(errs[-6:], ensure_ascii=False))
        print('warnings:', json.dumps(warn[-8:], ensure_ascii=False))
        b.close()


if __name__ == '__main__':
    main()
