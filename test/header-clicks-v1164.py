#!/usr/bin/env python3
"""bm-v1.164.0 — 320×568 · 390×844 에서 상단 헤더 네 버튼이 그대로 눌리는지 (Day 21 회귀).

  미니 라켓 → 꾸미기 시트 열림/× 닫힘 · 하트 칩 → MY · 채팅 → 채팅 열림 ·
  상태 배지 → 체육관 지도(내 상태). 콘솔 에러 0 · 페이지 예외 0.

  실행: LD_LIBRARY_PATH=<playwright libs> python3 test/header-clicks-v1164.py
"""
import os, json
from playwright.sync_api import sync_playwright

BASE = os.environ.get('BASE') or 'https://csw42060713-byte.github.io/badminton/'
OUT = '/workspace/downloads'
res = []


def step(name, ok, detail=''):
    res.append({'step': name, 'ok': bool(ok), 'detail': str(detail)[:200]})
    print(('  OK   ' if ok else '  FAIL ') + name + (' — ' + str(detail)[:180] if detail else ''), flush=True)


with sync_playwright() as p:
    b = p.chromium.launch(args=['--enable-unsafe-swiftshader'])
    for w, h in [(320, 568), (390, 844)]:
        ctx = b.new_context(viewport={'width': w, 'height': h}, device_scale_factor=2,
                            is_mobile=True, has_touch=True, locale='ko-KR', service_workers='block')
        pg = ctx.new_page()
        errs, cerr = [], []
        pg.add_init_script("""
          try {
            localStorage.setItem('bm_backend_v1', JSON.stringify('local'));
            localStorage.setItem('bm_auth_v1', JSON.stringify({kind:'guest', guest:true, name:'나래'}));
            localStorage.setItem('bm_seen_v1','true');
          } catch (e) {}
        """)
        pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.on('console', lambda m: cerr.append(m.text) if m.type == 'error' else None)
        pg.goto(BASE + '?nocache=v1164-click', wait_until='load')
        pg.wait_for_function('() => window.BM && BM.app && BM.app.ctx', timeout=30000)
        pg.wait_for_timeout(1500)

        # 미니 라켓 → 꾸미기 시트가 열리고 × 로 닫힌다
        pg.click('#hdrRacket')
        pg.wait_for_timeout(900)
        opened = pg.evaluate("() => document.querySelectorAll('.sheet').length")
        pg.screenshot(path='%s/live-v164-racket-open-%d.png' % (OUT, w) if w == 390 else '%s/tmp-click.png' % OUT)
        close = pg.locator('.sheet__head [data-close]')
        if close.count():
            close.first.click()
            pg.wait_for_timeout(500)
        closed = pg.evaluate("() => document.querySelectorAll('.sheet').length")
        step('%d 미니 라켓 클릭 → 시트 열림/닫힘' % w, opened >= 1 and closed == 0, '%s → %s' % (opened, closed))

        # 하트 칩 → MY 이동
        pg.click('#hdrHearts')
        pg.wait_for_timeout(700)
        tab = pg.evaluate("() => BM.app.ctx.store.state.ui.tab")
        step('%d 하트 칩 클릭 → MY' % w, tab == 'my', tab)

        # 채팅 버튼 → 채팅 시트
        pg.click('#hdrChat')
        pg.wait_for_timeout(800)
        chat = pg.evaluate("() => ({open: !!(BM.app.ctx.store.state.ui||{}).chatOpen, sheets: document.querySelectorAll('.sheet').length})")
        step('%d 채팅 버튼 클릭 → 채팅 열림' % w, chat['open'] or chat['sheets'] > 0, chat)
        pg.keyboard.press('Escape')
        pg.wait_for_timeout(400)

        # 상태 배지 → 지도(내 상태) 화면
        pg.click('#matchPill')
        pg.wait_for_timeout(1400)
        pill = pg.evaluate("() => ({gym: !!document.getElementById('gympage'), on: !!(document.getElementById('gympage')||{}).className, sheets: document.querySelectorAll('.sheet').length})")
        step('%d 상태 배지 클릭 → 체육관 지도(내 상태)' % w, pill['gym'], pill)
        if pill['gym']:
            pg.screenshot(path='%s/live-v164-gym-%d.png' % (OUT, w))
            pg.evaluate("() => BM.views.gyms.close && BM.views.gyms.close()")
            pg.wait_for_timeout(400)

        step('%d 콘솔 에러 0' % w, len(cerr) == 0, cerr[:3])
        step('%d 페이지 예외 0' % w, len(errs) == 0, errs[:3])
        ctx.close()
    b.close()

failed = [x for x in res if not x['ok']]
print('\n%d/%d 통과%s' % (len(res) - len(failed), len(res), '' if not failed else ' · 실패 %d' % len(failed)))
open(OUT + '/v1164_clicks.json', 'w').write(json.dumps(res, ensure_ascii=False, indent=1))
raise SystemExit(1 if failed else 0)
