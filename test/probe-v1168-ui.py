#!/usr/bin/env python3
"""bm-v1.168.0 — 390×844 · 320×568 화면 점검(로컬).
  · MY 라켓 카드 아래 '🎮 3D 배드민턴 치기' 한 줄
  · 라켓 시트: 3D 바로 아래 '내 라켓으로 3D 랠리 치기' + 접힌 '자랑 카드 · 공유'
  · 가로 넘침 · 콘솔 오류 0 확인
"""
import http.server
import json
import os
import socketserver
import threading

from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = '/workspace/downloads'
PORT = 8826


class Handler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *a, **kw):
        super().__init__(*a, directory=ROOT, **kw)

    def log_message(self, *a):
        pass


SETUP = """() => {
    const st = BM.app.ctx.store.state;
    st.me.admin = true;
    const c = BM.racketcustom.customOf(st.me);
    ['frame:gold','string:gold','grip:gold','effect:fire'].forEach(function (k) {
      if (c.unlocked.indexOf(k) < 0) c.unlocked.push(k);
    });
    st.me.theme = st.me.theme || {};
    st.me.theme.gear = st.me.theme.gear || {};
    st.me.theme.gear.custom = c;
}"""


def run(vw, vh, tag):
    with sync_playwright() as p:
        b = p.chromium.launch(args=['--enable-unsafe-swiftshader', '--use-gl=angle', '--use-angle=swiftshader'])
        pg = b.new_page(viewport={'width': vw, 'height': vh}, device_scale_factor=2, is_mobile=True, has_touch=True)
        errs = []
        pg.set_default_timeout(30000)
        pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
        pg.on('pageerror', lambda e: errs.append('PAGEERR ' + str(e)))
        pg.goto('http://127.0.0.1:%d/index.html' % PORT, wait_until='networkidle')
        pg.wait_for_timeout(800)
        pg.click('.start__guest')
        pg.wait_for_timeout(1400)
        for _ in range(4):
            c = pg.locator('#sheet [data-close]')
            if c.count():
                c.first.click()
                pg.wait_for_timeout(250)
            else:
                break
        pg.evaluate(SETUP)
        pg.click('[data-tab="my"]')
        pg.wait_for_timeout(700)
        info = {}
        info['entry'] = pg.evaluate("""() => {
            const el = document.querySelector('[data-act="play3d"]');
            if (!el) return null;
            const r = el.getBoundingClientRect();
            return { w: Math.round(r.width), h: Math.round(r.height), top: Math.round(r.top),
                     text: el.innerText.replace(/\\n/g, ' | '), visible: r.height > 0 && r.bottom > 0 };
        }""")
        info['overflow'] = pg.evaluate("() => document.documentElement.scrollWidth - document.documentElement.clientWidth")
        el = pg.locator('[data-act="play3d"]')
        if el.count():
            el.first.scroll_into_view_if_needed()
            pg.wait_for_timeout(300)
            pg.screenshot(path='%s/v1168-my-%s.png' % (OUT, tag))
        # 라켓 시트
        pg.click('[data-act="racket-sheet"]')
        pg.wait_for_timeout(2000)
        info['sheet'] = pg.evaluate("""() => {
            const play = document.querySelector('.rkplay');
            const fold = document.querySelector('[data-rk-fold="share"]');
            const pick = document.querySelector('[data-rk-pick]');
            const r = play ? play.getBoundingClientRect() : null;
            return {
              playTop: r ? Math.round(r.top) : null, playH: r ? Math.round(r.height) : null,
              playInFold: !!(fold && fold.contains(play)),
              foldBeforePick: !!(fold && pick && (fold.compareDocumentPosition(pick) & 4)),
              foldLabel: fold ? fold.querySelector('.rkfold__t').textContent : '',
              foldSum: fold ? (fold.querySelector('.rkfold__now') || {}).textContent : ''
            };
        }""")
        info['sheetOverflow'] = pg.evaluate("() => { const s = document.querySelector('.sheet__body'); return s ? s.scrollWidth - s.clientWidth : -1; }")
        pg.locator('.rkplay').first.scroll_into_view_if_needed()
        pg.wait_for_timeout(400)
        pg.screenshot(path='%s/v1168-sheet-%s.png' % (OUT, tag))
        # 접힌 '자랑 카드 · 공유' 펼처 보기
        pg.locator('[data-rk-fold-sum="share"]').first.click()
        pg.wait_for_timeout(600)
        pg.locator('[data-rk-fold-now="share"]').first.scroll_into_view_if_needed()
        pg.wait_for_timeout(300)
        pg.screenshot(path='%s/v1168-fold-%s.png' % (OUT, tag))
        info['foldItems'] = pg.evaluate("""() => {
            const f = document.querySelector('[data-rk-fold="share"]');
            if (!f) return null;
            return Array.from(f.querySelectorAll('.rkbrag__lbl, .rkdl__lbl, .rkwp__t')).map(e => e.textContent.trim());
        }""")
        info['errors'] = errs[:6]
        print(tag, json.dumps(info, ensure_ascii=False))
        b.close()


def main():
    socketserver.TCPServer.allow_reuse_address = True
    httpd = socketserver.TCPServer(('127.0.0.1', PORT), Handler)
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    run(390, 844, '390')
    run(320, 568, '320')


if __name__ == '__main__':
    main()
