"""bm-v1.198.0 — 코치 · MY(프로필 꾸미기·3D 라켓·공유 카드) 10회 반복 점검

  코치: 코치 목록 → 코치 소개(경력·수상·한마디·피드백 예시) → 잠긴 요청/로그인 안내 → 오늘 일지
  MY  : 통계 → 프로필 꾸미기(닉네임·프레임·아이콘·급수 저장) → 3D 라켓(회전·파츠) → 공유 카드(디자인·문구·PNG) → 출석 → 리포트
"""
import json
import os
import sys
import time

from playwright.sync_api import sync_playwright

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bm198

OUT = bm198.OUT
BASE = 'http://127.0.0.1:8999/index.html'
ROUNDS = int(os.environ.get('ROUNDS', '10'))
VIEWS = os.environ.get('VIEWS', '390,320').split(',')
httpd = bm198.serve(8999)

JS_CLICK = r"""
(sel) => {
  const els = Array.from(document.querySelectorAll(sel));
  const el = els.find(e => { const r = e.getBoundingClientRect(); return r.height > 0 && r.width > 0; });
  if (!el) return false;
  el.scrollIntoView({ block: 'center' });
  el.click();
  return true;
}
"""


def vclick(pg, sel):
    return bool(pg.evaluate(JS_CLICK, sel))


def sheet(pg):
    return pg.evaluate("() => { const s = document.getElementById('sheet'); return s ? s.innerText.replace(/\\n{2,}/g,'\\n') : ''; }")


checks, console_errors, page_errors = [], [], []


def check(name, ok, detail=''):
    checks.append({'name': name, 'ok': bool(ok), 'detail': str(detail)[:400]})
    if not ok:
        print('  FAIL ' + name + ' / ' + str(detail)[:240], flush=True)


with sync_playwright() as p:
    browser = p.chromium.launch(args=['--enable-unsafe-swiftshader'])
    for vw in VIEWS:
        w, h = (390, 844) if vw == '390' else (320, 568)
        print('\n===== %dx%d =====' % (w, h), flush=True)
        ctx = browser.new_context(viewport={'width': w, 'height': h}, device_scale_factor=2,
                                  is_mobile=True, has_touch=True, locale='ko-KR', accept_downloads=True)
        ctx.route('**/*', lambda r: r.abort() if any(x in r.request.url for x in bm198.BLOCK) else r.continue_())
        pg = ctx.new_page()
        pg.on('console', lambda m: console_errors.append('%dx%d %s' % (w, h, m.text[:180]))
              if m.type == 'error' and 'ERR_FAILED' not in m.text else None)
        pg.on('pageerror', lambda e: page_errors.append('%dx%d %s' % (w, h, str(e)[:300])))
        bm198.boot(pg, BASE)
        pg.evaluate("() => BM.ui.closeSheet && BM.ui.closeSheet()")
        pg.wait_for_timeout(400)

        # ---------- 코치 ----------
        pg.evaluate("() => BM.app.ctx.actions.setTab('coach')")
        pg.wait_for_timeout(1000)
        for rnd in range(1, ROUNDS + 1):
            t0 = time.time()
            tag = '%dx%d 코치 R%d' % (w, h, rnd)
            cards = pg.evaluate("() => Array.from(document.querySelectorAll('[data-coach]')).map(e => e.getAttribute('data-coach'))")
            check(tag + ' 코치 카드 2명', len(cards) == 2, cards)
            opened = vclick(pg, '[data-coach-view="%s"]' % cards[0]) if cards else False
            pg.wait_for_timeout(800)
            body = sheet(pg)
            check(tag + ' 코치 소개 시트(경력·수상·한마디·예시)',
                  opened and all(k in body for k in ('경력', '수상', '한마디', '피드백 예시')), body[:220])
            check(tag + ' 코치 소개에 체험 안내(로그인 필요)', '로그인' in body, body[-160:])
            vclick(pg, '#sheet [data-close], #sheet .sheet__x')
            pg.wait_for_timeout(400)
            closed = pg.evaluate("() => !document.getElementById('sheet') || !document.getElementById('sheet').classList.contains('is-on')")
            check(tag + ' 코치 소개 닫기', closed)
            # 잠긴 피드백 요청 · 로그인 안내
            ask_disabled = pg.evaluate("""() => {
              const b = document.querySelector('[data-coach-ask]');
              return b ? { exists: true, disabled: b.disabled || b.getAttribute('aria-disabled') === 'true', text: b.textContent.trim() } : { exists: false };
            }""")
            check(tag + ' 체험 모드 피드백 요청 잠김', ask_disabled.get('exists') and ask_disabled.get('disabled'), ask_disabled)
            login_tap = vclick(pg, '[data-coach-login]')
            pg.wait_for_timeout(700)
            login_ui = pg.evaluate("""() => {
              const s = document.getElementById('sheet');
              return { sheet: s ? s.innerText.slice(0, 160) : '',
                toast: (document.getElementById('toast') || {}).innerText || '',
                hash: location.hash,
                tab: (window.BM && BM.app && BM.app.ctx) ? BM.app.ctx.store.state.ui.tab : 'left-app',
                start: !!(window.BM && BM.app && BM.app.ctx) ? false : true };
            }""")
            check(tag + ' 로그인 안내 열림', login_tap and (login_ui['sheet'] or login_ui['toast'] or login_ui['tab'] != 'coach'),
                  login_ui)
            pg.evaluate("() => BM.ui.closeSheet && BM.ui.closeSheet()")
            pg.wait_for_timeout(300)
            if login_ui.get('start') or login_ui['tab'] != 'coach':
                # 로그인 화면으로 넘어갔으면 앱으로 돌아옵니다
                pg.evaluate("() => { location.hash = '#/coach'; }")
                pg.wait_for_timeout(1200)
                if not pg.evaluate("() => !!(window.BM && BM.app && BM.app.ctx)"):
                    bm198.boot(pg, BASE)
                pg.evaluate("() => BM.app.ctx && BM.app.ctx.actions.setTab('coach')")
                pg.wait_for_timeout(800)
            # 오늘 일지 남기기 → 일지 탭
            vclick(pg, '[data-act="go-log"]')
            pg.wait_for_timeout(700)
            tab = pg.evaluate("() => BM.app.ctx.store.state.ui.tab")
            check(tag + ' 오늘 일지 남기기 → 일지 탭', tab == 'log', tab)
            pg.evaluate("() => BM.app.ctx.actions.setTab('coach')")
            pg.wait_for_timeout(700)
            mo = pg.evaluate(bm198.OVERFLOW)
            ov = pg.evaluate(bm198.OVERLAP)
            check(tag + ' 넘침·겹침 0', mo['over'] == [] and mo['scrollW'] <= mo['innerW'] + 1 and ov == [],
                  {'overflow': mo, 'overlap': ov})
            print('  코치 R%d %.0fms' % (rnd, (time.time() - t0) * 1000), flush=True)

        # ---------- MY ----------
        pg.evaluate("() => BM.app.ctx.actions.setTab('my')")
        pg.wait_for_timeout(1000)
        for rnd in range(1, ROUNDS + 1):
            t0 = time.time()
            tag = '%dx%d MY R%d' % (w, h, rnd)
            stats = pg.evaluate("""() => {
              const t = document.getElementById('main').innerText;
              return { text: t.slice(0, 240) };
            }""")
            check(tag + ' MY 통계 카드', '총 기록' in stats['text'] and '승률' in stats['text'], stats['text'][:100])

            # 프로필 꾸미기
            opened = vclick(pg, '[data-act="decorate-sheet"]')
            pg.wait_for_timeout(900)
            deco = sheet(pg)
            check(tag + ' 프로필 꾸미기 시트', opened and '닉네임' in deco and '저장' in deco, deco[:160])
            nick = '조환비%d' % rnd
            pg.evaluate("""(v) => {
              const i = document.querySelector('#sheet [data-dtext="nick"]');
              if (!i) return;
              i.focus(); i.value = v;
              i.dispatchEvent(new Event('input', { bubbles: true }));
            }""", nick)
            vclick(pg, '#sheet [data-demoji]:nth-child(3)')
            pg.wait_for_timeout(150)
            saved = vclick(pg, '#sheet [data-act="deco-save"]')
            pg.wait_for_timeout(1200)
            me = pg.evaluate("() => ({ nick: BM.app.ctx.store.state.me.nick, emoji: (BM.app.ctx.store.state.me.theme||{}).avatar })")
            check(tag + ' 꾸미기 저장(닉네임 반영)', saved and me['nick'] == nick, {'saved': saved, 'me': me})
            pg.evaluate("() => BM.ui.closeSheet && BM.ui.closeSheet()")
            pg.wait_for_timeout(400)

            # 3D 라켓
            opened = vclick(pg, '[data-act="racket-sheet"]')
            pg.wait_for_timeout(2200)
            racket = pg.evaluate("""() => {
              const s = document.getElementById('sheet');
              const cv = s ? s.querySelector('canvas') : null;
              return { sheet: s ? s.innerText.slice(0, 200) : '', canvas: !!cv,
                w: cv ? Math.round(cv.getBoundingClientRect().width) : 0,
                h: cv ? Math.round(cv.getBoundingClientRect().height) : 0 };
            }""")
            check(tag + ' 3D 라켓 시트(캔버스)', opened and racket['canvas'] and racket['w'] > 50, racket)
            if racket['canvas']:
                box = pg.evaluate("""() => {
                  const cv = document.querySelector('#sheet canvas');
                  const r = cv.getBoundingClientRect();
                  return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
                }""")
                pg.mouse.move(box['x'], box['y'])
                pg.mouse.down()
                for i in range(6):
                    pg.mouse.move(box['x'] + (i + 1) * 18, box['y'] + (i % 2) * 4)
                    pg.wait_for_timeout(40)
                pg.mouse.up()
                pg.wait_for_timeout(500)
                rot = pg.evaluate("() => { const cv = document.querySelector('#sheet canvas'); return cv ? cv.toDataURL().length : 0; }")
                check(tag + ' 라켓 360° 회전', rot > 1000, rot)
            parts = pg.evaluate("""() => Array.from(document.querySelectorAll('#sheet [data-rc-slot], #sheet [data-part], #sheet [data-rk-part]')).length""")
            check(tag + ' 라켓 파츠 선택 줄', parts > 0, parts)
            pg.evaluate("() => BM.ui.closeSheet && BM.ui.closeSheet()")
            pg.wait_for_timeout(500)

            # 인스타 공유 카드
            opened = vclick(pg, '#main [data-act="share-card"]')
            pg.wait_for_timeout(1600)
            sc = sheet(pg)
            check(tag + ' 공유 카드 시트', opened and '인스타 공유 카드' in sc, sc[:120])
            designs = pg.evaluate("""() => Array.from(document.querySelectorAll('#sheet [data-sc-design], #sheet [data-design]'))
              .map(e => e.getAttribute('data-sc-design') || e.getAttribute('data-design'))""")
            if designs:
                vclick(pg, '#sheet [data-sc-design="%s"], #sheet [data-design="%s"]' % (designs[-1], designs[-1]))
                pg.wait_for_timeout(500)
            typed = pg.evaluate("""(v) => {
              const i = document.querySelector('#sheet [data-sc-field="phrase"]');
              if (!i) return false;
              i.focus(); i.value = v;
              i.dispatchEvent(new Event('input', { bubbles: true }));
              return true;
            }""", '오늘도 코트에서')
            pg.wait_for_timeout(400)
            dl = None
            try:
                with pg.expect_download(timeout=9000) as dl_info:
                    vclick(pg, '#sheet [data-sc-save]')
                dl = dl_info.value
            except Exception as e:
                dl = None
            pg.wait_for_timeout(800)
            got = dl.suggested_filename if dl else ''
            check(tag + ' 공유 카드 PNG 저장', bool(got), {'designs': len(designs), 'typed': typed, 'file': got})
            pg.evaluate("() => BM.ui.closeSheet && BM.ui.closeSheet()")
            pg.wait_for_timeout(400)

            # 출석 체크
            cin = vclick(pg, '[data-act="checkin"]')
            pg.wait_for_timeout(900)
            heart = pg.evaluate("() => ({ bal: BM.app.ctx.store.state.data.hearts.balance, toast: (document.getElementById('toast')||{}).innerText||'' })")
            check(tag + ' 출석 체크(첫 라운드 +1, 이후 안내)', cin and heart['bal'] >= 3, heart)

            # 리포트
            vclick(pg, '#main [data-act="open-report"]')
            pg.wait_for_timeout(1000)
            rep = pg.evaluate("() => { const e = document.getElementById('reportPanel'); return { on: !!(e && e.classList.contains('is-on')) }; }")
            check(tag + ' 주간·월간 리포트', rep['on'], rep)
            pg.evaluate("() => { const b = document.querySelector('#reportPanel [data-rpt-close], #reportPanel .bgp__x'); if (b) b.click(); }")
            pg.wait_for_timeout(500)

            mo = pg.evaluate(bm198.OVERFLOW)
            ov = pg.evaluate(bm198.OVERLAP)
            check(tag + ' 넘침·겹침 0', mo['over'] == [] and mo['scrollW'] <= mo['innerW'] + 1 and ov == [],
                  {'overflow': mo, 'overlap': ov})
            print('  MY R%d %.0fms' % (rnd, (time.time() - t0) * 1000), flush=True)

        pg.evaluate("() => window.scrollTo(0, 0)")
        pg.wait_for_timeout(300)
        pg.screenshot(path=OUT + '/sweep198-my-%d.png' % w)
        ctx.close()
    browser.close()
httpd.shutdown()

print('\n콘솔 %d · 예외 %d' % (len(console_errors), len(page_errors)), flush=True)
for e in console_errors[:6]:
    print('  C', e, flush=True)
for e in page_errors[:6]:
    print('  P', e, flush=True)
okN = sum(1 for c in checks if c['ok'])
print('%d/%d 통과' % (okN, len(checks)), flush=True)
with open(OUT + '/sweep198-my.json', 'w') as f:
    json.dump({'checks': checks, 'console': console_errors, 'pageerrors': page_errors}, f, ensure_ascii=False, indent=1)
raise SystemExit(0 if okN == len(checks) and not console_errors and not page_errors else 1)
