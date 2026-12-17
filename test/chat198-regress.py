"""대화(DM)·탭 이동 회귀 확인 — 열기/닫기/뒤로/탭 이동(이번 수정) 390·320"""
import os
import sys

from playwright.sync_api import sync_playwright

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bm198

BASE = 'http://127.0.0.1:8999/index.html'
httpd = bm198.serve(8999)
checks, console_errors, page_errors = [], [], []


def check(name, ok, detail=''):
    checks.append({'name': name, 'ok': bool(ok), 'detail': str(detail)[:300]})
    print(('  OK   ' if ok else '  FAIL ') + name + ((' / ' + str(detail)[:200]) if not ok else ''), flush=True)


with sync_playwright() as p:
    b = p.chromium.launch(args=['--enable-unsafe-swiftshader'])
    for (w, h) in [(390, 844), (320, 568)]:
        c = b.new_context(viewport={'width': w, 'height': h}, device_scale_factor=2,
                          is_mobile=True, has_touch=True, locale='ko-KR')
        c.route('**/*', lambda r: r.abort() if any(x in r.request.url for x in bm198.BLOCK) else r.continue_())
        pg = c.new_page()
        pg.on('pageerror', lambda e: page_errors.append('%d %s' % (w, str(e)[:250])))
        pg.on('console', lambda m: console_errors.append(m.text[:150]) if m.type == 'error' and 'ERR_FAILED' not in m.text else None)
        bm198.boot(pg, BASE)
        pg.wait_for_timeout(2600)
        if pg.evaluate("() => BM.letterFly.isOpen()"):
            pg.evaluate("() => BM.letterFly.close()")
            pg.wait_for_timeout(400)

        def state():
            return pg.evaluate("""() => {
              const s = BM.app.ctx.store.state;
              const dm = document.getElementById('dm');
              return { tab: s.ui.tab, open: !!s.ui.chatOpen, room: s.ui.chatRoom || '',
                dmHidden: dm ? dm.hidden : null, hash: location.hash,
                hdr: (document.querySelector('.hdr h1') || {}).textContent };
            }""")

        # 1) 상단 채팅 아이콘으로 대화 목록 열기
        pg.evaluate("() => document.getElementById('hdrChat').click()")
        pg.wait_for_timeout(900)
        s1 = state()
        check('%d 상단 채팅 버튼 → 대화 목록' % w, s1['open'] and s1['dmHidden'] is False, s1)
        # 2) 방 열기
        pg.evaluate("""() => { const b = document.querySelector('#dm [data-thread]'); if (b) b.click(); }""")
        pg.wait_for_timeout(900)
        s2 = state()
        check('%d 방 열기' % w, s2['open'] and s2['room'] != '', s2)
        # 3) 뒤로 가기 → 대화만 닫힘
        pg.go_back()
        pg.wait_for_timeout(900)
        s3 = state()
        check('%d 뒤로 가기 → 대화 닫힘(앱 유지)' % w, not s3['open'] and s3['dmHidden'] is True, s3)
        # 4) 다시 열고 탭 이동 → 그 탭으로 가고 대화는 닫힘 (이번 수정)
        pg.evaluate("() => document.getElementById('hdrChat').click()")
        pg.wait_for_timeout(800)
        pg.evaluate("() => { const b = document.querySelector('[data-tab=\"community\"]'); b.click(); }")
        pg.wait_for_timeout(1200)
        s4 = state()
        main = pg.evaluate("() => document.getElementById('main').innerText.slice(0, 60)")
        check('%d 대화 열린 채 커뮤니티 탭 → 커뮤니티 화면 · 대화 닫힘' % w,
              s4['tab'] == 'community' and not s4['open'] and s4['dmHidden'] is True and '분류' in main,
              {'state': s4, 'main': main})
        # 5) 같은 방식으로 MY 탭
        pg.evaluate("() => document.getElementById('hdrChat').click()")
        pg.wait_for_timeout(800)
        pg.evaluate("() => document.querySelector('[data-tab=\"my\"]').click()")
        pg.wait_for_timeout(1200)
        s5 = state()
        check('%d 대화 열린 채 MY 탭 → MY 화면' % w, s5['tab'] == 'my' and not s5['open'], s5)
        # 6) 대화가 없을 때 탭 이동은 즉시(지연 없음)
        t0 = pg.evaluate("() => performance.now()")
        pg.evaluate("() => document.querySelector('[data-tab=\"log\"]').click()")
        pg.wait_for_timeout(400)
        s6 = state()
        check('%d 대화 없을 때 탭 이동 정상' % w, s6['tab'] == 'log', s6)
        c.close()
    b.close()
httpd.shutdown()
print('\n콘솔 %d · 예외 %d' % (len(console_errors), len(page_errors)), flush=True)
okN = sum(1 for x in checks if x['ok'])
print('%d/%d 통과' % (okN, len(checks)), flush=True)
raise SystemExit(0 if okN == len(checks) and not console_errors and not page_errors else 1)
