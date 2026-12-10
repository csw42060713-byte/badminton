#!/usr/bin/env python3
"""bm-v1.167.1 캡처 — 3D 아래 '저장·공유' 한 줄 · 펼친 모습 · 9:16 그림 원본(1080×1920)."""
import base64
import os

from playwright.sync_api import sync_playwright

OUT = os.environ.get('OUT') or '/workspace/downloads'
BASE = os.environ.get('BASE') or 'http://127.0.0.1:8765/index.html'


def main():
    with sync_playwright() as p:
        browser = p.chromium.launch(args=['--enable-unsafe-swiftshader'])
        for (w, h) in [(390, 844), (320, 568)]:
            ctx = browser.new_context(viewport={'width': w, 'height': h}, device_scale_factor=2,
                                      is_mobile=True, has_touch=True, locale='ko-KR',
                                      service_workers='block')
            pg = ctx.new_page()
            pg.add_init_script("""
              try {
                localStorage.setItem('bm_backend_v1', JSON.stringify('local'));
                localStorage.setItem('bm_auth_v1', JSON.stringify({kind:'guest', guest:true, name:'나래'}));
                localStorage.setItem('bm_seen_v1', 'true');
              } catch (e) {}
            """)
            pg.goto(BASE + '?nocache=1167-shot', wait_until='load')
            pg.wait_for_function('() => window.BM && BM.app && BM.app.ctx', timeout=20000)
            pg.wait_for_timeout(1200)
            for _ in range(4):
                c = pg.locator('#sheet .sheet__head [data-close]')
                if not c.count():
                    break
                try:
                    c.first.click(timeout=1500)
                except Exception:
                    break
                pg.wait_for_timeout(150)
            pg.evaluate("""() => {
              const S = BM.racketcustom, st = BM.app.ctx.store.state;
              const c = S.normalizeCustom({ body: 'power77', frame: 'matte', string: 'lime', grip: 'black' });
              st.me.theme = st.me.theme || {};
              st.me.theme.gear = Object.assign({}, st.me.theme.gear || {}, {
                custom: c, strungAt: BM.util.ymd(), cycleDays: 30
              });
              st.me.gear = Object.assign({}, st.me.gear || {}, st.me.theme.gear);
              S.openSheet(BM.app.ctx);
            }""")
            pg.wait_for_timeout(2000)
            # 3D 아래 접힘 줄이 보이게 시트 본문을 내립니다(3D 는 붙박이 미니로).
            pg.evaluate("""() => {
              const fold = document.querySelector('[data-rk-fold="share"]');
              if (fold) fold.scrollIntoView({ block: 'center' });
            }""")
            pg.wait_for_timeout(600)
            pg.screenshot(path=os.path.join(OUT, 'live-1167-fold-%d.png' % w))
            pg.evaluate("""() => { const d = document.querySelector('[data-rk-fold="share"]'); if (d) d.open = true; }""")
            pg.wait_for_timeout(600)
            pg.screenshot(path=os.path.join(OUT, 'live-1167-fold-open-%d.png' % w))
            # 9:16 원본 저장
            pg.evaluate("""() => { const b = document.querySelector('[data-rk-poster-save]'); if (b) b.click(); }""")
            pg.wait_for_timeout(2600)
            src = pg.evaluate("""() => { const i = document.querySelector('[data-rk-prev-img]'); return i ? i.src : ''; }""")
            if src.startswith('data:image/png;base64,'):
                raw = base64.b64decode(src.split(',', 1)[1])
                path = os.path.join(OUT, 'live-1167-wallpaper-1080.png')
                open(path, 'wb').write(raw)
                print('saved', path, len(raw), 'bytes')
            # 미리보기 시트 모습
            pg.screenshot(path=os.path.join(OUT, 'live-1167-poster-%d.png' % w))
            ctx.close()
        browser.close()


if __name__ == '__main__':
    main()
