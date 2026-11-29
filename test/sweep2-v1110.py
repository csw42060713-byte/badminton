"""bm-v1.110.0 전수 실사용 점검 — 모든 탭·시트를 눌러 보고 오류·겹침·죽은 버튼을 찾습니다."""
import http.server
import os
import socketserver
import threading
import time

from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


class Handler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *a, **kw):
        super().__init__(*a, directory=ROOT, **kw)

    def log_message(self, *a):
        pass


socketserver.TCPServer.allow_reuse_address = True
httpd = socketserver.TCPServer(('127.0.0.1', 8814), Handler)
threading.Thread(target=httpd.serve_forever, daemon=True).start()

BASE = 'http://127.0.0.1:8814/'
OUT = '/workspace/downloads'
errs, csp, results = [], [], []
DPS = 2


def check(label, cond, extra=''):
    results.append((label, bool(cond)))
    print(('OK   ' if cond else 'FAIL ') + label + ((' :: ' + str(extra)[:200]) if extra else ''))


def snap(page, name):
    page.screenshot(path=OUT + '/sw1110_' + name + '.png')


with sync_playwright() as p:
    b = p.chromium.launch(args=['--enable-unsafe-swiftshader', '--use-gl=angle', '--use-angle=swiftshader'])
    ctx = b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=DPS,
                        is_mobile=True, has_touch=True, locale='ko-KR')
    ctx.route('**/*', lambda r: r.abort() if ('supabase.co' in r.request.url or 'accounts.google' in r.request.url) else r.continue_())
    page = ctx.new_page()
    page.on('console', lambda m: (csp.append(m.text[:200]) if 'Content Security Policy' in m.text else
                                  (errs.append('console: ' + m.text[:200]) if m.type == 'error' else None)))
    page.on('pageerror', lambda e: errs.append('pageerror: ' + str(e)[:300]))
    page.on('dialog', lambda d: (errs.append('DIALOG: ' + d.message), d.dismiss()))
    page.set_default_timeout(10000)

    page.goto(BASE + 'index.html?sw=' + str(int(time.time())), wait_until='load')
    page.wait_for_timeout(700)
    page.evaluate("() => { localStorage.clear(); sessionStorage.clear(); }")
    page.reload(wait_until='load'); page.wait_for_timeout(1600)
    snap(page, '00_start')
    page.click('[data-act="guest"]'); page.wait_for_timeout(1200)

    def close_sheets(n=8):
        for _ in range(n):
            hit = page.evaluate("""() => {
              const sels = ['[data-sb-close]', '.bgp.is-on .bgp__panel [data-pose-close]',
                            '.bgp.is-on .bgp__panel [data-close]', '.bgp.is-on .bgp__panel button[aria-label="닫기"]',
                            '#sheet [data-close]', '.rk3d.is-full [data-rk-full]', '.hp__x'];
              for (const s of sels) {
                const list = document.querySelectorAll(s);
                for (const el of list) {
                  const r = el.getBoundingClientRect();
                  if (r.width > 0 && r.height > 0 && getComputedStyle(el).visibility !== 'hidden') { el.click(); return true; }
                }
              }
              return false;
            }""")
            page.wait_for_timeout(320)
            if not hit:
                if page.evaluate("() => !!document.querySelector('#sheet:not([hidden]), .bgp.is-on, .sbfull.is-on')"):
                    page.keyboard.press('Escape'); page.wait_for_timeout(260)
                else:
                    break

    close_sheets()

    def overflow(tag):
        v = page.evaluate("""() => {
          const de=document.documentElement, m=document.getElementById('main');
          return {doc: de.scrollWidth-de.clientWidth, main: m.scrollWidth-m.clientWidth,
                  body: document.body.scrollWidth-window.innerWidth};
        }""")
        bad = v['doc'] > 0 or v['main'] > 0 or v['body'] > 0
        check('가로 넘침 0 — ' + tag, not bad, v)

    def dead_btn(tag, sel, expect=None, wait=700):
        el = page.query_selector(sel)
        if not el or not el.is_visible():
            check(tag + ' — 버튼 있음', False, sel)
            return False
        before = len(errs)
        try:
            el.click(timeout=4000)
        except Exception as e:
            check(tag + ' — 클릭 가능', False, type(e).__name__)
            return False
        page.wait_for_timeout(wait)
        ok = len(errs) == before
        if expect is not None:
            ok = ok and page.evaluate(expect)
        check(tag, ok, errs[before:][:2])
        return ok

    def is_any(sel):
        return "() => !!document.querySelector('%s')" % sel

    # ════════ 일지 & AI ════════
    page.click('[data-tab="log"]'); page.wait_for_timeout(900)
    overflow('일지')
    snap(page, '01_log')
    page.evaluate("() => { const m=document.getElementById('main'); m.scrollTop = m.scrollHeight; }")
    page.wait_for_timeout(500)
    snap(page, '02_log_bottom')
    overflow('일지 바닥')

    # 점수판
    dead_btn('점수판 열림', '[data-act="open-scoreboard"]', is_any('[data-sb], .sb, .sbsheet, #sheet .sbwrap'), 900)
    snap(page, '03_scoreboard')
    # 점수 조작
    if page.query_selector('[data-sb-plus]'):
        page.click('[data-sb-plus]'); page.wait_for_timeout(300)
    close_sheets()
    # 영상 자세 비교
    dead_btn('영상 자세 비교 열림', '[data-act="open-pose"]', is_any('.bgp.is-on, #sheet .pose, .posewrap'), 900)
    close_sheets()
    # 초보자 가이드
    dead_btn('초보자 가이드 열림', '[data-act="beginner-open"]', is_any('.bgp.is-on'), 900)
    snap(page, '04_beginner')
    if page.query_selector('[data-beg-tab]'):
        page.locator('[data-beg-tab]').nth(1).click(); page.wait_for_timeout(500)
        snap(page, '05_beginner_tab2')
    close_sheets()
    # 공유 카드
    dead_btn('공유 카드 열림', '[data-act="share-card"]', is_any('#sheet .share, .sharewrap, #sheet'), 1300)
    snap(page, '06_sharecard')
    close_sheets()
    # 일지 저장 빈 값
    page.evaluate("() => { const m=document.getElementById('main'); m.scrollTop = m.scrollHeight; }")
    page.wait_for_timeout(400)
    dead_btn('빈 일지 저장 → 안내', '[data-act="save-log"], [data-act="save"]', None, 800)
    # 일지 채우고 저장
    page.evaluate("""() => {
      const set = (sel, v) => { const el=document.querySelector(sel); if (!el) return false;
        el.value = v; el.dispatchEvent(new Event('input', {bubbles:true})); el.dispatchEvent(new Event('change', {bubbles:true})); return true; };
      document.querySelectorAll('#main input[type="number"]').forEach(function(el,i){ if(i===0){el.value='90';el.dispatchEvent(new Event('input',{bubbles:true}));} });
      set('[data-log-note], #logNote, [data-f="note"]', '점검용 메모');
    }""")
    page.wait_for_timeout(300)
    if page.query_selector('[data-stroke]'):
        page.locator('[data-stroke]').first.click(); page.wait_for_timeout(300)
    dead_btn('일지 저장', '[data-act="save-log"], [data-act="save"]', None, 1400)
    snap(page, '07_log_saved')
    check('일지 저장 후 기록 1건', page.evaluate("() => ((BM.app.ctx.store.state.data||{}).records||[]).filter(r=>r.type==='기록').length >= 1"),
          page.evaluate("() => ((BM.app.ctx.store.state.data||{}).records||[]).filter(r=>r.type==='기록').length"))
    close_sheets()

    # ════════ 매칭 ════════
    page.click('[data-tab="matching"]'); page.wait_for_timeout(900)
    overflow('매칭')
    snap(page, '10_matching')
    for i, nm in enumerate(['찾기', '받은 요청', '보낸 요청', '대화']):
        btn = page.locator('[data-match-tab]').nth(i)
        if btn:
            btn.click(); page.wait_for_timeout(500)
            snap(page, '11_matching_%d' % i)
    # 만들기
    dead_btn('매칭 카드 만들기', '[data-act="card-create"], [data-match-create], [data-act="make-card"]', is_any('#sheet, .bgp.is-on'), 900)
    snap(page, '12_matching_create')
    close_sheets()
    # 지도
    dead_btn('체육관 지도 열림', '[data-gym-open], [data-gym-home], [data-act="open-gyms"]', is_any('.gymview, #sheet .gym, .bgp.is-on'), 1200)
    snap(page, '13_gym_map')
    close_sheets()

    # ════════ 커뮤니티 ════════
    page.click('[data-tab="community"]'); page.wait_for_timeout(900)
    overflow('커뮤니티')
    snap(page, '20_community')
    if page.query_selector('[data-topic]'):
        page.locator('[data-topic]').nth(1).click(); page.wait_for_timeout(400)
    comp = page.query_selector('[data-composer]')
    if comp:
        page.fill('[data-composer]', 'v1.110 점검 글')
        page.wait_for_timeout(200)
        page.click('[data-act="post"]'); page.wait_for_timeout(900)
        check('커뮤니티 글 등록', 'v1.110 점검 글' in page.evaluate("() => document.body.innerText"))
        snap(page, '21_community_post')
    # 좋아요·답글
    if page.query_selector('[data-like]'):
        before = page.evaluate("() => document.querySelector('[data-like]').textContent")
        page.click('[data-like]'); page.wait_for_timeout(500)
        check('좋아요 반응', before != page.evaluate("() => document.querySelector('[data-like]').textContent"),
              (before, page.evaluate("() => document.querySelector('[data-like]').textContent")))
    if page.query_selector('[data-toggle-reply]'):
        page.click('[data-toggle-reply]'); page.wait_for_timeout(400)
        if page.query_selector('[data-reply-input]'):
            page.fill('[data-reply-input]', '점검 답글')
            page.press('[data-reply-input]', 'Enter'); page.wait_for_timeout(700)
            check('답글 등록', '점검 답글' in page.evaluate("() => document.body.innerText"))
            snap(page, '22_community_reply')
    # 구장 후기 글
    if page.query_selector('[data-topic]'):
        for t in page.query_selector_all('[data-topic]'):
            if '체육관' in (t.inner_text() or ''):
                t.click(); page.wait_for_timeout(500); snap(page, '23_gymreview_topic'); break
    # 게스트 모집 글쓰기
    for t in page.query_selector_all('[data-topic]'):
        if '게스트' in (t.inner_text() or ''):
            t.click(); page.wait_for_timeout(400); break
    if page.query_selector('[data-act="guest-post"], [data-guest-post]'):
        page.click('[data-act="guest-post"], [data-guest-post]'); page.wait_for_timeout(800)
        snap(page, '24_guest_post_sheet')
        close_sheets()

    # ════════ 코치 ════════
    page.click('[data-tab="coach"]'); page.wait_for_timeout(800)
    overflow('코치')
    snap(page, '30_coach')
    for sel in ['[data-act="mentor-apply"]', '[data-act="coach-apply"]', '[data-act="request-feedback"]', '[data-act="ask-feedback"]']:
        if page.query_selector(sel):
            dead_btn('코치 시트 ' + sel, sel, is_any('#sheet, .bgp.is-on'), 800)
            snap(page, '31_coach_sheet')
            close_sheets()
            break

    # ════════ MY ════════
    page.click('[data-tab="my"]'); page.wait_for_timeout(900)
    overflow('MY')
    snap(page, '40_my')
    page.evaluate("() => { const m=document.getElementById('main'); m.scrollTop = m.scrollHeight; }")
    page.wait_for_timeout(600)
    snap(page, '41_my_bottom')
    overflow('MY 바닥')

    for sel, nm in [('[data-act="decorate-sheet"]', '프로필 꾸미기'),
                    ('[data-act="open-report"]', '리포트'),
                    ('[data-act="gear-add"]', '내 라켓 기록'),
                    ('[data-act="checkin"]', '출석 체크'),
                    ('[data-act="help"]', '이용안내')]:
        if page.query_selector(sel):
            page.evaluate("() => { const m=document.getElementById('main'); m.scrollTop = m.scrollHeight; }")
            page.wait_for_timeout(300)
            dead_btn(nm + ' 열림', sel, is_any('#sheet, .bgp.is-on'), 900)
            snap(page, '42_my_' + nm)
            close_sheets()

    # 3D 라켓 시트
    page.evaluate("() => { const m=document.getElementById('main'); m.scrollTop = 0; }")
    page.wait_for_timeout(400)
    dead_btn('3D 라켓 시트 열림', '[data-act="racket-sheet"]', is_any('.rk3d'), 1800)
    page.wait_for_timeout(1200)
    snap(page, '50_racket3d')
    print('3d ready:', page.evaluate("() => { const a=BM.racketcustom._last3d; return a ? a.ready() : null; }"))
    # 탭 전환
    for tid in ['frame', 'string', 'grip', 'effect', 'charm']:
        t = page.query_selector('.rk3d__tab[data-rk-slot="%s"]' % tid)
        if t:
            t.click(); page.wait_for_timeout(400)
            snap(page, '51_rk_tab_' + tid)
            overflow('라켓 탭 ' + tid)
    # 전체화면
    if page.query_selector('[data-rk-full]'):
        page.click('[data-rk-full]'); page.wait_for_timeout(1000)
        check('전체화면 진입', page.evaluate("() => document.querySelector('.rk3d').classList.contains('is-full')"))
        snap(page, '52_rk_full')
        page.click('[data-rk-full]'); page.wait_for_timeout(800)
        check('전체화면 해제', page.evaluate("() => !document.querySelector('.rk3d').classList.contains('is-full')"))
    # 바닥 강타
    for sel in ['[data-rk-slam]', '[data-act="rk-slam"]', '[data-rk-smash="slam"]']:
        if page.query_selector(sel):
            page.click(sel); page.wait_for_timeout(1200)
            snap(page, '53_rk_slam')
            break
    # 모션 버튼
    for i, sel in enumerate(page.query_selector_all('[data-rk-motion]')):
        sel.click(); page.wait_for_timeout(900)
        snap(page, '54_rk_motion_%d' % i)
        if i >= 2:
            break
    # 도감·자랑
    for sel, nm in [('[data-rk-dex]', '도감'), ('[data-rk-brag]', '자랑하기')]:
        el = page.query_selector(sel)
        if el:
            page.evaluate("() => { const b=document.querySelector('.sheet__body'); if(b) b.scrollTop=0; }")
            page.wait_for_timeout(300)
            try:
                el.click(timeout=4000); page.wait_for_timeout(1200)
                check(nm + ' 열림', True)
                snap(page, '55_rk_' + nm)
            except Exception as e:
                check(nm + ' 클릭', False, type(e).__name__)
            close_sheets()
    close_sheets()
    page.keyboard.press('Escape'); page.wait_for_timeout(500)

    # 헤더 위젯
    page.click('#hdrChat'); page.wait_for_timeout(800)
    check('DM 패널 열림', page.evaluate("() => !document.getElementById('dm').hidden"))
    snap(page, '60_dm')
    page.click('[data-dm-close]'); page.wait_for_timeout(500)
    page.click('#hdrHearts'); page.wait_for_timeout(800)
    snap(page, '61_hearts')
    close_sheets()
    page.click('#hdrRacket'); page.wait_for_timeout(1500)
    check('헤더 라켓 위젯', page.evaluate("() => !!document.querySelector('.rk3d')"))
    close_sheets()

    print('\n콘솔/페이지 오류 (%d):' % len(errs))
    for e in errs[:40]:
        print('  ', e)
    print('CSP (%d):' % len(csp), csp[:5])
    fails = [r for r in results if not r[1]]
    print('\n실패 %d / 확인 %d' % (len(fails), len(results)))
    b.close()
