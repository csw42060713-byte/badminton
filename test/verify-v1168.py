#!/usr/bin/env python3
"""bm-v1.168.0 검증 — 인스타 버스트 영상 3D 라켓 + 🎮 게임 입구 노출 (로컬 · 라이브 공용).

  실행:
    python3 test/verify-v1168.py            # 로컬 http://127.0.0.1:8830
    python3 test/verify-v1168.py --live     # https://csw42060713-byte.github.io/badminton/?nocache=1168
"""
import http.server
import json
import os
import socketserver
import sys
import threading

from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = '/workspace/downloads'
PORT = 8830
LIVE = 'https://csw42060713-byte.github.io/badminton/?nocache=1168'

SIZES = [(390, 844), (320, 568)]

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
    window.__opened = [];
    window.open = function (u) { window.__opened.push(u); return null; };
}"""


def one(browser, url, vw, vh, tag):
    pg = browser.new_page(viewport={'width': vw, 'height': vh}, device_scale_factor=2, is_mobile=True, has_touch=True)
    errs = []
    pg.set_default_timeout(40000)
    pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
    pg.on('pageerror', lambda e: errs.append('PAGEERR ' + str(e)))
    pg.goto(url, wait_until='networkidle')
    pg.wait_for_timeout(1000)
    pg.click('.start__guest')
    pg.wait_for_timeout(1500)
    for _ in range(4):
        if pg.evaluate("() => !!document.querySelector('#sheet .sheet__panel')"):
            pg.evaluate("() => { if (BM.ui && BM.ui.closeSheet) BM.ui.closeSheet(); }")
            pg.wait_for_timeout(280)
        else:
            break
    pg.evaluate(SETUP)
    out = {'tag': tag}

    # ① MY 첫 화면 — 게임 입구가 첫 화면 안에 있는가
    pg.click('[data-tab="my"]')
    pg.wait_for_timeout(700)
    out['my'] = pg.evaluate("""() => {
        const el = document.querySelector('[data-act="play3d"]');
        if (!el) return null;
        const r = el.getBoundingClientRect();
        return { h: Math.round(r.height), top: Math.round(r.top), bottom: Math.round(r.bottom),
                 inFirstScreen: r.bottom <= innerHeight, text: el.innerText.replace(/\\n/g, ' | ') };
    }""")
    before = pg.evaluate("() => window.__opened.length")
    if pg.evaluate("() => !!document.querySelector('[data-act=\"play3d\"]')"):
        pg.evaluate("() => document.querySelector('[data-act=\"play3d\"]').click()")
        pg.wait_for_timeout(400)
    out['myOpen'] = pg.evaluate("(n) => window.__opened.slice(n)", before)
    out['overflow'] = pg.evaluate("() => document.documentElement.scrollWidth - document.documentElement.clientWidth")

    # ② 라켓 시트 — 3D 바로 아래 · 접힘 밖
    pg.click('[data-act="racket-sheet"]')
    pg.wait_for_timeout(1900)
    out['sheet'] = pg.evaluate("""() => {
        const play = document.querySelector('.rkplay');
        const fold = document.querySelector('[data-rk-fold="share"]');
        const pick = document.querySelector('[data-rk-pick]');
        const view = document.querySelector('.rk3d__view');
        if (!play || !fold) return null;
        const inside = (a, b) => !!(a && b && a.contains(b));
        return {
          playInFold: inside(fold, play),
          playAfterView: view ? (view.compareDocumentPosition(play) & 4) > 0 : null,
          playBeforePicker: pick ? (play.compareDocumentPosition(pick) & 4) > 0 : null,
          h: Math.round(play.getBoundingClientRect().height),
          w: Math.round(play.getBoundingClientRect().width),
          label: play.innerText.replace(/\\n/g, ' | '),
          foldTitle: fold.querySelector('.rkfold__t').textContent,
          foldSum: fold.querySelector('.rkfold__now').textContent,
          foldItems: Array.from(fold.querySelectorAll('.rkbrag__lbl, .rkdl__lbl, .rkwp__t')).map(e => e.textContent.trim())
        };
    }""")
    before = pg.evaluate("() => window.__opened.length")
    pg.evaluate("() => document.querySelector('[data-rk-play3d]').click()")
    pg.wait_for_timeout(400)
    out['sheetOpen'] = pg.evaluate("(n) => window.__opened.slice(n)", before)
    out['sheetOverflow'] = pg.evaluate("() => { const s = document.querySelector('.sheet__body'); return s ? s.scrollWidth - s.clientWidth : -1; }")
    pg.locator('.rkplay').first.scroll_into_view_if_needed()
    pg.wait_for_timeout(300)
    pg.screenshot(path='%s/v1168-%s-sheet.png' % (OUT, tag))

    # ③ 인스타 버스트 영상 — 3D 무대 · 미리보기 · 프레임
    pg.evaluate("() => { if (BM.ui && BM.ui.closeSheet) BM.ui.closeSheet(); }")
    pg.wait_for_timeout(600)
    pg.click('.share-entry')
    pg.wait_for_timeout(900)
    if pg.locator('[data-sc-video]').count():
        pg.locator('[data-sc-video]').first.click()
        pg.wait_for_timeout(2200)
    out['stage'] = pg.evaluate("() => { const s = BM.sharevideo._stage(); return s ? { w: s.cv.width, h: s.cv.height, frame: typeof s.api.frame } : null; }")
    out['drawn'] = pg.evaluate("() => [BM.sharevideo.STAGE.drawn, BM.sharevideo.STAGE.hits]")
    # 한 장씩 직접 그려 확인 (임팩트 자리)
    frames = {}
    for tt in [0.35, 0.62, 0.80, 0.90, 1.10, 1.55]:
        info = pg.evaluate("""(t) => {
            const cv = document.querySelector('.sc__vcanvas');
            const g = cv.getContext('2d');
            const V = BM.sharevideo, view = V._view();
            V.paintFrame(g, V.W, V.H, t, view ? view.model : V.buildModel({}), { recording: true });
            const s = V._stage();
            return { hit: s && s.api.hitScreen ? s.api.hitScreen() : null, url: cv.toDataURL('image/png') };
        }""", tt)
        frames[str(tt)] = {'hit': info['hit']}
        if tt in (0.80, 0.90):
            import base64
            with open('%s/v1168-%s-frame-%s.png' % (OUT, tag, str(tt).replace('.', '-')), 'wb') as f:
                f.write(base64.b64decode(info['url'].split(',', 1)[1]))
    out['frames'] = frames
    pg.screenshot(path='%s/v1168-%s-video.png' % (OUT, tag))
    out['errors'] = errs[:6]
    pg.close()
    return out


def main():
    url = LIVE if '--live' in sys.argv else None
    httpd = None
    if not url:
        socketserver.TCPServer.allow_reuse_address = True
        httpd = socketserver.TCPServer(('127.0.0.1', PORT), type('H', (http.server.SimpleHTTPRequestHandler,), {
            '__init__': lambda self, *a, **k: http.server.SimpleHTTPRequestHandler.__init__(self, *a, directory=ROOT, **k),
            'log_message': lambda self, *a: None
        }))
        threading.Thread(target=httpd.serve_forever, daemon=True).start()
        url = 'http://127.0.0.1:%d/index.html' % PORT
    results = []
    with sync_playwright() as p:
        b = p.chromium.launch(args=['--enable-unsafe-swiftshader', '--use-gl=angle', '--use-angle=swiftshader'])
        for vw, vh in SIZES:
            results.append(one(b, url, vw, vh, '%dx%d' % (vw, vh)))
        b.close()
    print(json.dumps(results, ensure_ascii=False, indent=1))
    tag = 'live' if '--live' in sys.argv else 'local'
    with open('%s/v1168_%s.json' % (OUT, tag), 'w', encoding='utf-8') as f:
        json.dump({'url': url, 'results': results}, f, ensure_ascii=False, indent=1)


if __name__ == '__main__':
    main()
