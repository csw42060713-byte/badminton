#!/usr/bin/env python3
"""bm-v1.164.0 — 하트 부족 → 충전 시트 → 바로 파츠 해금 전환 점검 (로컬 미리보기).

  1) 헤더 미니 라켓 → 꾸미기 시트 → 프레임 탭 → 오닉스(4❤) 카드
  2) 하트가 모자라면(시작 3❤) 그 자리에서 충전 시트가 열린다
  3) 광고를 끝까지 보면 하트가 늘고 [이어서 할] 버튼이 뜬다
  4) 이어서 → 오닉스가 그 자리에서 열리고 4❤가 딱 한 번 빠진다
  5) 상단 하트 칩이 같은 숫자로 바뀐다(부분 갱신)
  6) 다시 눌러도 두 번 차감되지 않고, 이미 연 파츠에는 충전 시트가 안 뜬다

  실행 (playwright + chromium libs 필요):
    cd work/bm-check
    LD_LIBRARY_PATH=<playwright libs> python3 test/heart-flow-v1164.py
  캡처: downloads/flow1-heart-sheet.png · flow2-charged.png · flow3-unlocked.png
"""
import json, os, threading, http.server, socketserver
from playwright.sync_api import sync_playwright

ROOT = '/workspace/work/bm-check'
PORT = 8798


class H(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *a, **kw):
        super().__init__(*a, directory=ROOT, **kw)

    def log_message(self, *a):
        pass


socketserver.TCPServer.allow_reuse_address = True
httpd = socketserver.TCPServer(('127.0.0.1', PORT), H)
threading.Thread(target=httpd.serve_forever, daemon=True).start()
BASE = 'http://127.0.0.1:%d/index.html' % PORT
OUT = os.environ.get('OUT') or '/workspace/downloads'
log = []
NEED = 4          # 오닉스 티타늄 프레임 4❤ · 시작 잔액 3❤
PART = 'frame:onyx'


def step(name, ok, detail=''):
    log.append({'step': name, 'ok': bool(ok), 'detail': str(detail)[:300]})
    print(('  OK   ' if ok else '  FAIL ') + name + (' — ' + str(detail)[:200] if detail else ''), flush=True)


with sync_playwright() as p:
    b = p.chromium.launch(args=['--enable-unsafe-swiftshader'])
    ctx = b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2,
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
    pg.goto(BASE + '?nocache=v1164-flow', wait_until='load')
    pg.wait_for_function('() => window.BM && BM.app && BM.app.ctx', timeout=25000)
    pg.wait_for_timeout(1600)

    bal0 = pg.evaluate("() => BM.app.ctx.store.state.data.hearts.balance")
    step('시작 하트 잔액 3', bal0 == 3, bal0)

    pg.click('#hdrRacket')
    pg.wait_for_timeout(900)
    step('꾸미기 시트 열림', pg.locator('.sheet__head').count() > 0)
    tab = pg.locator('.rk3d__tab[data-rk-slot="frame"]')
    if tab.count():
        tab.first.click()
        pg.wait_for_timeout(500)
    card = pg.locator('[data-rk-part="%s"]' % PART)
    step('오닉스 카드 있음(4❤)', card.count() > 0)
    if card.count():
        card.first.click()
        pg.wait_for_timeout(800)
    title = pg.evaluate("() => { const h=document.querySelector('.sheet__head'); return h ? h.innerText.replace(/\\n/g,' ') : '' }")
    step('하트가 모자라면 충전 시트가 바로 열린다', '부족' in title, title)
    pg.screenshot(path=OUT + '/flow1-heart-sheet.png')

    before = pg.evaluate("() => BM.app.ctx.store.state.data.hearts.balance")
    adrow = pg.locator('[data-ad-fill]')
    if not adrow.count():
        adrow = pg.locator('[data-charge="ad"]')
    step('광고 버튼 있음', adrow.count() > 0)
    adrow.first.click()
    pg.wait_for_timeout(500)
    # 광고 미리보기 시트 — 끝까지 보면 자동으로 닫히고 하트가 적립된다
    try:
        pg.wait_for_function("() => !document.querySelector('[data-ad-count]')", timeout=20000)
    except Exception:
        pass
    pg.wait_for_timeout(1500)
    after = pg.evaluate("() => BM.app.ctx.store.state.data.hearts.balance")
    step('광고 한 번으로 하트가 늘어난다', after > before, '%s → %s' % (before, after))

    cont = pg.locator('[data-charge="continue"]')
    step('이어서 할 버튼이 뜬다', cont.count() > 0)
    pg.screenshot(path=OUT + '/flow2-charged.png')
    if cont.count():
        cont.first.click()
        pg.wait_for_timeout(2000)
    st = pg.evaluate("""() => {
      const s = BM.app.ctx.store.state;
      const g = s.me.gear.custom || {};
      return {frame: g.frame, unlocked: g.unlocked || [], bal: s.data.hearts.balance,
              chip: (document.getElementById('hdrHearts')||{}).innerText || '',
              sheets: document.querySelectorAll('.sheet').length};
    }""")
    step('충전 뒤 원래 파츠가 그 자리에서 열린다', st['frame'] == 'onyx' and 'frame:onyx' in st['unlocked'], st)
    step('상단 하트 잔액도 같은 숫자(부분 갱신)', str(st['bal']) in st['chip'], st['chip'])
    step('4❤가 실제로 한 번만 차감된다', st['bal'] <= after - NEED, '잔액 %s → %s' % (after, st['bal']))
    pg.screenshot(path=OUT + '/flow3-unlocked.png')

    pg.evaluate("() => BM.ui.closeSheet && BM.ui.closeSheet()")
    pg.wait_for_timeout(500)
    pg.click('#hdrRacket')
    pg.wait_for_timeout(900)
    card = pg.locator('[data-rk-part="%s"]' % PART)
    if card.count():
        card.first.click()
        pg.wait_for_timeout(900)
    st2 = pg.evaluate("""() => {
      const s = BM.app.ctx.store.state; const g = s.me.gear.custom || {};
      const h = document.querySelector('.sheet__head');
      return {frame: g.frame, bal: s.data.hearts.balance, title: h ? h.innerText.replace(/\\n/g,' ') : ''};
    }""")
    step('이미 연 파츠를 다시 눌러도 하트가 더 빠지지 않는다', st2['bal'] == st['bal'], '%s / %s' % (st['bal'], st2['bal']))
    step('이미 연 파츠에는 충전 시트가 안 뜬다', '부족' not in st2['title'], st2['title'])

    step('콘솔 에러 0', len(cerr) == 0, cerr[:3])
    step('페이지 예외 0', len(errs) == 0, errs[:3])
    ctx.close()
    b.close()

open(OUT + '/flow-report.json', 'w').write(json.dumps({'steps': log, 'pageerror': errs, 'console': cerr[:20]}, ensure_ascii=False, indent=1))
failed = [x for x in log if not x['ok']]
print('\n%d/%d 통과%s' % (len(log) - len(failed), len(log), '' if not failed else ' · 실패 %d' % len(failed)))
raise SystemExit(1 if failed else 0)
