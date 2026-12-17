"""bm-v1.198.0 — 라이브(?nocache=198)에서 10회 새로 켜기 반복 점검 (390×844)

  회차마다 라이브 앱을 새로 열고(서비스워커 bm-v1.198.0 캐시) 다섯 탭을 돌며
  콘솔 오류·페이지 예외·가로 넘침·겹침이 없는지, 새 요청 편지지가 한 번만 뜨는지 봅니다.
"""
import json
import os
import sys
import time

from playwright.sync_api import sync_playwright

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bm198

OUT = bm198.OUT
BASE = 'https://csw42060713-byte.github.io/badminton/'
ROUNDS = int(os.environ.get('ROUNDS', '10'))
checks, console_errors, page_errors = [], [], []


def check(name, ok, detail=''):
    checks.append({'name': name, 'ok': bool(ok), 'detail': str(detail)[:400]})
    print(('  OK   ' if ok else '  FAIL ') + name + ((' / ' + str(detail)[:200]) if not ok else ''), flush=True)


with sync_playwright() as p:
    browser = p.chromium.launch(args=['--enable-unsafe-swiftshader'])
    ctx = browser.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2,
                              is_mobile=True, has_touch=True, locale='ko-KR',
                              service_workers='allow', accept_downloads=True)
    ctx.route('**/*', lambda r: r.abort() if any(x in r.request.url for x in bm198.BLOCK) else r.continue_())
    pg = ctx.new_page()
    pg.on('console', lambda m: console_errors.append(m.text[:180]) if m.type == 'error' and 'ERR_FAILED' not in m.text else None)
    pg.on('pageerror', lambda e: page_errors.append(str(e)[:300]))

    for rnd in range(1, ROUNDS + 1):
        t0 = time.time()
        bm198.boot(pg, BASE, tag='198')
        pg.wait_for_timeout(2600)
        fly = pg.evaluate("() => !!(window.BM && BM.letterFly && BM.letterFly.isOpen())")
        check('R%d 새 요청 편지지 한 번' % rnd, fly, fly)
        if fly:
            pg.evaluate("() => BM.letterFly.close()")
            pg.wait_for_timeout(400)
        for tab in ['log', 'matching', 'community', 'coach', 'my']:
            pg.evaluate("(t) => BM.app.ctx.actions.setTab(t)", tab)
            pg.wait_for_timeout(700)
            mo = pg.evaluate(bm198.OVERFLOW)
            ov = pg.evaluate(bm198.OVERLAP)
            check('R%d %s 넘침·겹침 0' % (rnd, tab),
                  mo['over'] == [] and mo['scrollW'] <= mo['innerW'] + 1 and ov == [],
                  {'overflow': mo, 'overlap': ov})
        # 일지 저장 → AI 카드
        pg.evaluate("() => BM.app.ctx.actions.setTab('log')")
        pg.wait_for_timeout(600)
        n0 = pg.evaluate("() => BM.app.ctx.store.state.data.records.length")
        pg.evaluate("""() => {
          const st = BM.app.ctx.store.state;
          st.drafts.log.cond = 6; st.drafts.log.minutes = 50; st.drafts.log.done = ['풋워크'];
          BM.app.ctx.actions.analyze(); BM.app.ctx.refresh();
        }""")
        pg.wait_for_timeout(700)
        pg.evaluate("() => { const b = document.querySelector('[data-act=\"save-log\"]'); if (b) b.click(); }")
        pg.wait_for_timeout(1200)
        n1 = pg.evaluate("() => BM.app.ctx.store.state.data.records.length")
        ai = pg.evaluate("() => !!document.querySelector('[data-fold=\"ai-detail\"]')")
        check('R%d 일지 저장 · AI 카드' % rnd, n1 == n0 + 1 and ai, {'n0': n0, 'n1': n1, 'ai': ai})
        sw = pg.evaluate("""async () => {
          const reg = await navigator.serviceWorker.getRegistration();
          const keys = await caches.keys();
          return { keys: keys, active: !!(reg && reg.active && reg.active.state === 'activated'),
            controlled: !!navigator.serviceWorker.controller };
        }""")
        check('R%d 서비스워커 bm-v1.198.0 activated/controlled' % rnd,
              sw.get('keys') == ['bm-v1.198.0'] and sw.get('active') and sw.get('controlled'), sw)
        print('  R%d %.1fs' % (rnd, time.time() - t0), flush=True)

    ctx.close()
    browser.close()

print('\n콘솔 %d · 예외 %d' % (len(console_errors), len(page_errors)), flush=True)
for e in console_errors[:5]:
    print('  C', e, flush=True)
for e in page_errors[:5]:
    print('  P', e, flush=True)
okN = sum(1 for c in checks if c['ok'])
print('%d/%d 통과' % (okN, len(checks)), flush=True)
with open(OUT + '/verify-1217-198-live-repeat.json', 'w') as f:
    json.dump({'checks': checks, 'console': console_errors, 'pageerrors': page_errors}, f, ensure_ascii=False, indent=1)
raise SystemExit(0 if okN == len(checks) and not console_errors and not page_errors else 1)
