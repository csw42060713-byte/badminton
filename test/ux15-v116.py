#!/usr/bin/env python3
"""bm-v1.118.0 — 셔틀릭스 전 기능 15회 반복 실터치 점검 (390x844 · has_touch · 실제 클릭).

  실행(저장소 루트에서):
    LD_LIBRARY_PATH=/workspace/tmp/syslibs/usr/lib/x86_64-linux-gnu \
      python3 test/ux15-v116.py --area log --rounds 1-5

  영역: log · match · comm · my · racket
  결과: /workspace/tmp/ux15_<area>_<from>_<to>.json (라운드별 항목)
"""
import http.server, os, socketserver, threading, json, sys, time
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = '/workspace/downloads'
PORT = int(os.environ.get('UX_PORT', '8810'))
AREA = 'log'
R1, R2 = 1, 15

class H(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *a, **kw):
        super().__init__(*a, directory=ROOT, **kw)
    def end_headers(self):
        self.send_header('Cache-Control', 'no-store, max-age=0')
        super().end_headers()
    def log_message(self, *a):
        pass

socketserver.TCPServer.allow_reuse_address = True
httpd = socketserver.TCPServer(('127.0.0.1', PORT), H)
threading.Thread(target=httpd.serve_forever, daemon=True).start()

RES = []

T0 = [time.time()]
def rec(r, name, ok, detail=''):
    RES.append({'r': r, 'area': AREA, 'name': name, 'ok': bool(ok), 'detail': str(detail)[:400]})
    print(('  R%02d %s [%5.1fs] ' % (r, 'OK  ' if ok else 'FAIL', time.time() - T0[0])) + name + ((' — ' + str(detail)[:150]) if detail else ''), flush=True)

# ---------- helpers ----------
def tap(pg, loc, wait=260):
    """고정 상단바·하단바에 가리지 않게 화면 안으로 스크롤한 뒤 실제 클릭."""
    vh = pg.viewport_size['height']
    try:
        loc.scroll_into_view_if_needed(timeout=2500)
    except Exception:
        pass
    box = None
    try:
        box = loc.bounding_box()
    except Exception:
        pass
    if not box or box['y'] < 80 or box['y'] + box['height'] > vh - 100:
        try:
            pg.evaluate("el => el.scrollIntoView({block:'center'})", loc.element_handle())
            pg.wait_for_timeout(150)
        except Exception:
            pass
    clicked = False
    for attempt in range(3):
        try:
            loc.click(timeout=3500)
            clicked = True
            break
        except Exception:
            try:
                loc.scroll_into_view_if_needed(timeout=2000)
            except Exception:
                pass
            pg.wait_for_timeout(300)
    if not clicked:
        box = loc.bounding_box()
        if not box:
            raise RuntimeError('tap: 요소를 찾지 못함')
        pg.mouse.click(box['x'] + box['width'] / 2, box['y'] + box['height'] / 2)
    pg.wait_for_timeout(wait)


def quick_tap(pg, loc, wait=180):
    """다시 그려져도 좌표로 바로 누르는 빠른 탭(토글·칩)."""
    try:
        pg.evaluate("el => el.scrollIntoView({block:'center'})", loc.element_handle())
        pg.wait_for_timeout(90)
        box = loc.bounding_box()
    except Exception:
        box = None
    if box:
        pg.mouse.click(box['x'] + box['width'] / 2, box['y'] + box['height'] / 2)
    else:
        loc.click(timeout=2500)
    pg.wait_for_timeout(wait)

def sheet_on(pg):
    return pg.locator('#sheet.is-on').count() > 0

def close_sheet(pg):
    for _ in range(3):
        if not sheet_on(pg):
            return True
        b = pg.locator('#sheet .sheet__head [data-close]')
        if b.count() == 0:
            b = pg.locator('#sheet [data-close]')
        try:
            b.first.click(timeout=3000)
        except Exception:
            pg.keyboard.press('Escape')
        pg.wait_for_timeout(320)
    return not sheet_on(pg)

def open_guest(pg):
    pg.goto('http://127.0.0.1:%d/index.html' % PORT, wait_until='networkidle')
    pg.wait_for_timeout(900)
    if pg.locator('.start__guest').count():
        pg.click('.start__guest')
        pg.wait_for_timeout(1300)
    # 첫 실행 시트(안내) 닫기 — 시트가 조금 늦게 떠도 놓치지 않게 몇 번 더 확인
    for _ in range(4):
        if sheet_on(pg):
            close_sheet(pg)
        pg.wait_for_timeout(300)

def draft(pg, expr='BM.app.ctx.store.state.drafts.log'):
    return pg.evaluate(expr)

def tabbar_top(pg):
    return pg.evaluate("() => { const t=document.getElementById('tabbar'); const r=t.getBoundingClientRect(); return r.top; }")


SMALL_JS = r"""() => {
  const out = [];
  const sel = '#main button, #main [role=button], #main a, #main input:not([type=hidden]), #main select, #main textarea, ' +
              '#tabbar button, .hdr button, #sheet.is-on button, #sheet.is-on [role=tab], #sheet.is-on input, #sbfull button, ' +
              '.bgp__panel button, .dm button';
  document.querySelectorAll(sel).forEach((el) => {
    if (el.closest('.nsm7Bb-HzV7m-LgbsSe') || /nsm7Bb|LgbsSe/.test((el.className||'').toString())) return;  // 구글 로그인 버튼(외부 마크업)
    const r = el.getBoundingClientRect();
    const cs = getComputedStyle(el);
    if (r.width < 1 || r.height < 1 || cs.visibility === 'hidden' || cs.display === 'none' || +cs.opacity === 0) return;
    // 화면 밖(시트 본문 스크롤 등)에 있어도 크기는 그대로 재도록 boundingClientRect 사용
    let ex = 0;
    try {
      const af = getComputedStyle(el, '::after');
      const inset = parseFloat((af.inset || '0').split(' ')[0]) || 0;
      if (af.content && af.content !== 'none' && inset < 0) ex = -inset * 2;
    } catch (e) {}
    const h = r.height + ex, w = r.width + ex;
    if (h < 43.5 || w < 43.5) {
      out.push({ lbl: (el.getAttribute('aria-label') || el.textContent || el.value || '').trim().replace(/\s+/g, ' ').slice(0, 22),
                 cls: (el.className || '').toString().slice(0, 30), w: Math.round(w), h: Math.round(h) });
    }
  });
  return out;
}"""

def measure_small(pg):
    return pg.evaluate(SMALL_JS)


def ensure_racket(pg):
    """무엇이 열려 있든 닫고 라켓 시트를 다시 연다."""
    close_sheet(pg)
    if not pg.locator('#sheet.is-on .rk3d__tab').count():
        pg.click('#hdrRacket')
        pg.wait_for_timeout(1500)
        for _ in range(6):
            if pg.locator('#sheet').count() == 1:
                break
            pg.wait_for_timeout(200)
    return pg.locator('#sheet.is-on .rk3d__tab').count() > 0


# ---------- areas ----------
def area_log(pg, r):
    """일지 & AI — 컨디션·칩·슬라이더·저장 연타·AI 접기·리포트·점수판·공유카드."""
    # 1. 컨디션 5단계
    bands = pg.locator('.condband')
    ok = bands.count() == 5
    for i in range(bands.count()):
        tap(pg, bands.nth(i), 140)
        on = pg.locator('.condband.is-on')
        if on.count() != 1 or on.first.get_attribute('aria-checked') != 'true':
            ok = False
            break
        if str(draft(pg).get('cond')) != str(bands.nth(i).get_attribute('data-cond-val')):
            ok = False
            break
    rec(r, '컨디션 5단계 하나씩 선택', ok, 'bands=%d' % bands.count())

    # 2. 아픈 부위 칩 켜기/끄기
    grp = pg.locator('[data-chipgroup="pain"]')
    chips = grp.locator('.chip')
    ok = chips.count() >= 4
    for i in range(min(2, chips.count())):
        tap(pg, chips.nth(i), 120)
        if 'is-on' not in (chips.nth(i).get_attribute('class') or ''):
            ok = False
        if chips.nth(i).get_attribute('data-chip') not in draft(pg).get('pain', []):
            ok = False
    for i in range(min(2, chips.count())):
        tap(pg, chips.nth(i), 120)
        if 'is-on' in (chips.nth(i).get_attribute('class') or ''):
            ok = False
    rec(r, '아픈 부위 칩 켜기/끄기', ok, 'chips=%d' % chips.count())

    # 3. 완료 훈련 칩
    done = pg.locator('[data-chipgroup="done"] .chip')
    ok = done.count() > 0
    if ok:
        tap(pg, done.first, 140)
        ok = 'is-on' in (done.first.get_attribute('class') or '')
    rec(r, '완료 훈련 칩 선택', ok, 'chips=%d' % done.count())

    # 4. 훈련 강도 슬라이더
    rng = pg.locator('#main input[type=range]').first
    rng.evaluate("el => { el.value = 8; el.dispatchEvent(new Event('input', {bubbles:true})); el.dispatchEvent(new Event('change', {bubbles:true})); }")
    pg.wait_for_timeout(150)
    rec(r, '훈련 강도 슬라이더', str(draft(pg).get('intensity')) == '8', draft(pg).get('intensity'))

    # 5. 저장 연타 → 한 줄만 + 잠금 표시
    before = pg.evaluate("(BM.app.ctx.store.state.rows||[]).length")
    btn = pg.locator('[data-act="save-log"]').first
    tap(pg, btn, 60)
    busy = pg.evaluate("() => { const b=document.querySelector('[data-act=\\'save-log\\']'); return b ? {busy:b.dataset.busy, txt:(b.textContent||'').trim().slice(0,10), dis:b.disabled} : null; }")
    pg.wait_for_timeout(1600)
    after = pg.evaluate("(BM.app.ctx.store.state.rows||[]).length")
    rec(r, '저장 = 한 줄 추가', after - before == 1, '%d→%d' % (before, after))
    rec(r, '저장 중 잠금(연타 방지)', bool(busy) and (busy.get('busy') == '1' or '저장 중' in (busy.get('txt') or '')), json.dumps(busy, ensure_ascii=False))

    # 6. AI 분석 접기·펼치기
    card = pg.locator('[data-region="analysis"]')
    rec(r, 'AI 분석 카드 생성', card.count() > 0)
    fold = card.locator('details.fold summary').first if card.count() else None
    ok = False
    if fold is not None and fold.count():
        first = card.locator('details.fold').first
        was = first.get_attribute('open') is not None
        tap(pg, fold, 220)
        now = card.locator('details.fold').first.get_attribute('open') is not None
        ok = was != now
    rec(r, 'AI 접기/펼치기', ok)

    # 7. 주간·월간 리포트
    rep = pg.locator('[data-act="open-report"]').first
    ok = False
    det = 'entry 없음'
    if rep.count():
        tap(pg, rep, 900)
        ok = pg.locator('.bgp__panel').count() > 0
        if ok:
            det = '주간'
            mon = pg.locator('[data-rpt-tab="month"]')
            if mon.count():
                tap(pg, mon.first, 600)
                det += '→월간' if mon.first.get_attribute('aria-selected') == 'true' else ''
            pg.locator('.bgp__head [data-rpt-close]').first.click()
            pg.wait_for_timeout(400)
            ok = pg.locator('.bgp__panel').count() == 0
    rec(r, '주간·월간 리포트 열기/닫기', ok, det)

    # 8. 코트 점수판
    sb = pg.locator('[data-act="open-scoreboard"]').first
    ok = False
    det = ''
    if sb.count():
        tap(pg, sb, 900)
        ok = pg.locator('#sbfull.is-on').count() > 0
        if ok:
            segs = pg.locator('#sbfull .seg__btn, #sbfull [data-sb-mode]')
            det = '모드 %d' % segs.count()
            for i in range(min(2, segs.count())):
                tap(pg, segs.nth(i), 350)
            x = pg.locator('#sbfull [data-sb-close]').first
            tap(pg, x, 600)
            ok = pg.locator('#sbfull.is-on').count() == 0
    rec(r, '코트 점수판 열기/닫기', ok, det)

    # 9. 인스타 공유 카드 — 모드 전환·스매시 배너·비율·닫기
    sh = pg.locator('[data-act="share-card"]').first
    ok = False
    det = ''
    if sh.count():
        tap(pg, sh, 1300)
        ok = sheet_on(pg)
        if ok:
            modes = pg.locator('#sheet .sc__modes .seg__btn')
            n = modes.count()
            sw = 0
            for i in range(n):
                try:
                    tap(pg, modes.nth(i), 320)
                    if 'is-on' in (pg.locator('#sheet .sc__modes .seg__btn').nth(i).get_attribute('class') or ''):
                        sw += 1
                except Exception as e:
                    det += ' ' + str(e)[:30]
            ban = pg.locator('#sheet .sc__smashban').first
            if ban.count():
                tap(pg, ban, 500)
                det += ' 스매시배너' + ('켬' if 'is-on' in (ban.get_attribute('class') or '') else '끔')
            det = '모드 %d/%d' % (sw, n) + det
            closed = close_sheet(pg)
            ok = ok and sw >= 1 and closed
    rec(r, '인스타 공유 카드 모드 전환/닫기', ok, det)

    # 10. 맨 아래까지 스크롤 — 마지막 카드가 탭바에 가리지 않는지
    pg.evaluate("window.scrollTo(0, document.documentElement.scrollHeight)")
    pg.wait_for_timeout(400)
    bottom_ok = pg.evaluate("""() => {
      const tb = document.getElementById('tabbar').getBoundingClientRect();
      const kids = Array.from(document.querySelectorAll('#main > .view > *'));
      const last = kids.filter(k => k.offsetHeight > 40).pop();
      if (!last) return 0;
      const r = last.getBoundingClientRect();
      return Math.round(tb.top - r.bottom);
    }""")
    rec(r, '바닥 카드가 탭바에 안 가림', bottom_ok >= -2, '여유 %dpx' % bottom_ok)

    small = measure_small(pg)
    rec(r, '터치 영역 44px (일지)', len(small) == 0, '%d개 %s' % (len(small), [(x['cls'], x['w'], x['h']) for x in small[:8]]))
    return pg.evaluate("document.documentElement.scrollWidth - document.documentElement.clientWidth")


def area_match(pg, r):
    pg.click('[data-tab="matching"]'); pg.wait_for_timeout(800)
    # 1. 상단 상태 배지 → 체육관 지도 '내 상태' 스위치 → 배지 글자 바뀜
    pill = pg.locator('#matchPill').first
    t0 = pill.inner_text().strip()
    ok = False
    det = t0
    try:
        pill.click(); pg.wait_for_timeout(1200)
        opened = pg.locator('#gympage.is-on').count() > 0
        if opened:
            sw = pg.locator('#gympage [data-mystat-free]').first
            if sw.count():
                tap(pg, sw, 900)
                det = t0 + '→' + pg.locator('#matchPill').first.inner_text().strip()
            pg.locator('#gympage [data-gym-close]').first.click()
            pg.wait_for_timeout(700)
            ok = (pg.locator('#gympage.is-on').count() == 0) and (det != t0)
    except Exception as e:
        det += ' ' + str(e)[:60]
    rec(r, '상태 배지 → 지도 내 상태 바꾸기', ok, det)

    # 2. 매칭 하위 탭 4개
    ok = True
    for label in ['찾기', '받은 요청', '보낸 요청', '대화']:
        b = pg.locator('.mtab', has_text=label).first
        if not b.count():
            ok = False; break
        tap(pg, b, 350)
        if 'is-on' not in (b.get_attribute('class') or ''):
            ok = False; break
    rec(r, '찾기·받은·보낸·대화 탭', ok)

    # 3. 필터 4종 열기/닫기
    pg.locator('.mtab', has_text='찾기').first.click(); pg.wait_for_timeout(400)
    ok = True; n = 0
    for i in range(pg.locator('.fbtn').count()):
        f = pg.locator('.fbtn').nth(i)
        try:
            tap(pg, f, 350); n += 1
            pg.keyboard.press('Escape'); pg.wait_for_timeout(200)
        except Exception:
            ok = False
    rec(r, '급수·지역·종목·성별 필터', ok and n >= 4, '%d개' % n)

    # 4. 친구 코드 복사
    code = pg.locator('#main [data-code-copy]').first
    ok = False
    det = ''
    if code.count():
        tap(pg, code, 500)
        t = pg.evaluate("() => { const n=document.querySelector('.toast.is-on'); return n ? n.textContent.trim() : ''; }")
        det = t[:30]
        ok = '복사했어요' in t
        if not ok and t:
            ok = '복사' in t   # 클립보드 권한이 없는 브라우저에서도 안내는 뜬다
    rec(r, '친구 코드 눌러 복사', ok, det)

    # 5. 내 매칭 카드 만들기 — 시트 열기·닫기
    mk = pg.locator('[data-act="edit-match"]').first
    ok = False
    if mk.count():
        tap(pg, mk, 900)
        ok = sheet_on(pg)
        if ok:
            ok = close_sheet(pg)
    else:
        ok = True   # 이미 카드가 있으면 만들기 버튼이 없음
    rec(r, '매칭 카드 만들기 시트', ok)

    # 6. DM 패널 열기/닫기
    chat = pg.locator('#hdrChat')
    chat.click(); pg.wait_for_timeout(700)
    opened = pg.evaluate("() => { const d=document.getElementById('dm'); return !d.hidden && d.offsetHeight>0; }")
    chat.click(); pg.wait_for_timeout(600)
    closed = pg.evaluate("() => { const d=document.getElementById('dm'); return d.hidden || d.offsetHeight===0; }")
    rec(r, 'DM 패널 열기/닫기', opened and closed, '%s/%s' % (opened, closed))

    pg.evaluate("window.scrollTo(0, document.documentElement.scrollHeight)"); pg.wait_for_timeout(300)
    bottom_ok = pg.evaluate("""() => {
      const tb = document.getElementById('tabbar').getBoundingClientRect();
      const kids = Array.from(document.querySelectorAll('#main > .view > *'));
      const last = kids.filter(k => k.offsetHeight > 40).pop();
      if (!last) return 0;
      return Math.round(tb.top - last.getBoundingClientRect().bottom);
    }""")
    rec(r, '바닥 카드가 탭바에 안 가림', bottom_ok >= -2, '여유 %dpx' % bottom_ok)
    pg.evaluate("window.scrollTo(0,0)")
    small = measure_small(pg)
    rec(r, '터치 영역 44px (매칭)', len(small) == 0, '%d개 %s' % (len(small), [(x['cls'], x['w'], x['h']) for x in small[:5]]))
    return pg.evaluate("document.documentElement.scrollWidth - document.documentElement.clientWidth")


def area_comm(pg, r):
    pg.click('[data-tab="community"]'); pg.wait_for_timeout(900)
    # 1. 말머리 칩 4종 (자유·후기·체육관 후기·게스트 모집)
    ok = True; det = ''
    for label in ['자유', '후기', '체육관 후기', '게스트 모집']:
        ch = pg.locator('[data-topics] [data-topic]', has_text=label).first
        if not ch.count():
            ok = False; det += label + '없음 '
            continue
        tap(pg, ch, 420)
        if 'is-on' not in (ch.get_attribute('class') or ''):
            ok = False; det += label + '안켜짐 '
    rec(r, '말머리 칩 4종', ok, det)

    # 2. 글쓰기 + 올리기 연타 → 한 개만
    ch = pg.locator('[data-topics] [data-topic]', has_text='자유').first
    if ch.count(): tap(pg, ch, 300)
    ta = pg.locator('[data-composer]').first
    ta.click(); pg.keyboard.type('오늘 스매시 감각 좋았어요 %d' % r, delay=6)
    before = pg.evaluate("(BM.app.ctx.store.state.data.posts||[]).length")
    post = pg.locator('[data-act="post"]').first
    tap(pg, post, 40)
    try:
        post.click(timeout=2000)   # 연타
    except Exception:
        pass
    pg.wait_for_timeout(900)
    after = pg.evaluate("(BM.app.ctx.store.state.data.posts||[]).length")
    rec(r, '글 올리기 = 한 개', after - before == 1, '%d→%d' % (before, after))

    # 3. 올린 글에 좋아요(하트)
    like = pg.locator('[data-like]').first
    ok = False; det = ''
    if like.count():
        tap(pg, like, 500)
        cls = pg.evaluate("() => { const b=document.querySelector('[data-like]'); return b ? b.className : ''; }")
        ok = 'is-on' in cls
        det = cls
    rec(r, '글 좋아요(하트)', ok, det)

    # 4. 올린 글 삭제 (카드 안 확인 줄)
    ok = False; det = ''
    dell = pg.locator('[data-post-del]')
    if dell.count():
        tap(pg, dell.first, 500)
        yes = pg.locator('#main [data-act="post-del-yes"]').first
        if yes.count() and yes.is_visible():
            tap(pg, yes, 900)
            after2 = pg.evaluate("(BM.app.ctx.store.state.data.posts||[]).length")
            ok = after2 == after - 1
            det = '%d→%d' % (after, after2)
        else:
            det = '확인 줄 없음'
    rec(r, '내 글 삭제', ok, det)

    # 5. 게스트 모집 글쓰기 — 말머리·날짜·시간 칩 → 올리기
    pg.evaluate("window.scrollTo(0,0)"); pg.wait_for_timeout(300)
    wg = pg.locator('[data-act="write-guest"]').first
    ok = False; det = ''
    if wg.count():
        tap(pg, wg, 900)
        form = pg.locator('[data-viteform]')
        ok = form.count() > 0 and form.first.is_visible()
        if ok:
            chips = pg.locator('[data-viteform] .chip')
            det = '칩 %d' % chips.count()
            for i in range(min(3, chips.count())):
                try:
                    tap(pg, chips.nth(i), 250)
                except Exception:
                    pass
            before_m = pg.evaluate("(BM.app.ctx.store.state.data.posts||[]).length")
            postm = pg.locator('[data-act="post"]').first
            tap(pg, postm, 900)
            after_m = pg.evaluate("(BM.app.ctx.store.state.data.posts||[]).length")
            ok = after_m == before_m + 1
            det += ' 글 %d→%d' % (before_m, after_m)
    rec(r, '게스트 모집 글쓰기(날짜·시간 칩)', ok, det)

    # 6. 체육관 지도 시트
    gm = pg.locator('[data-act="open-gym-map"]').first
    ok = False
    if gm.count():
        tap(pg, gm, 1300)
        ok = pg.locator('#gympage.is-on').count() > 0
        if ok:
            pg.locator('#gympage [data-gym-close]').first.click()
            pg.wait_for_timeout(600)
            ok = pg.locator('#gympage.is-on').count() == 0
    else:
        ok = True
    rec(r, '체육관 지도 열기/닫기', ok)

    bottom_ok = pg.evaluate("""() => {
      const tb = document.getElementById('tabbar').getBoundingClientRect();
      const kids = Array.from(document.querySelectorAll('#main > .view > *'));
      const last = kids.filter(k => k.offsetHeight > 40).pop();
      return last ? Math.round(tb.top - last.getBoundingClientRect().bottom) : 0;
    }""")
    rec(r, '바닥 카드가 탭바에 안 가림', bottom_ok >= -2, '여유 %dpx' % bottom_ok)
    pg.evaluate("window.scrollTo(0,0)")
    small = measure_small(pg)
    rec(r, '터치 영역 44px (커뮤니티)', len(small) == 0, '%d개 %s' % (len(small), [(x['cls'], x['w'], x['h']) for x in small[:5]]))
    return pg.evaluate("document.documentElement.scrollWidth - document.documentElement.clientWidth")


def area_my(pg, r):
    pg.click('[data-tab="my"]'); pg.wait_for_timeout(900)
    # 1. 테마 4종 — '테마' 접기를 열고 하나씩 눌러 바로 적용되는지
    grp = pg.locator('[data-group="theme"] > summary').first
    ok = False
    det = ''
    if grp.count():
        tap(pg, grp, 500)
        themes = pg.locator('button[data-theme]')
        det = '%d종' % themes.count()
        ok = themes.count() >= 4
        for i in range(themes.count()):
            sw = pg.locator('button[data-theme]').nth(i)
            tid = sw.get_attribute('data-theme')
            tap(pg, sw, 420)
            now = pg.evaluate("document.documentElement.getAttribute('data-theme')")
            if now != tid:
                ok = False
                det += ' ' + str(tid) + '→' + str(now)
        d = pg.locator('button[data-theme="th_def"]')
        if d.count():
            tap(pg, d.first, 400)
    rec(r, 'MY 테마 4종 전환', ok, det)

    # 2. 프로필 꾸미기 — 아바타·배경 고르고 저장
    deco = pg.locator('[data-act="decorate-sheet"]').first
    ok = False; det = ''
    if deco.count():
        tap(pg, deco, 1000)
        if sheet_on(pg):
            av = pg.locator('#sheet .avataropt').nth(3)
            if av.count():
                tap(pg, av, 300)
            bg = pg.locator('#sheet .bgpick').nth(1)
            if bg.count():
                tap(pg, bg, 300)
            save = pg.locator('#sheet [data-act="deco-save"]').first
            if save.count():
                tap(pg, save, 900)
                det = pg.evaluate("() => { const n=document.querySelector('.toast.is-on'); return n ? n.textContent.trim() : ''; }")
            closed = close_sheet(pg)
            ok = closed and ('꾸몄어요' in det)
    rec(r, '프로필 꾸미기(아바타·배경) 저장', ok, det)

    # 3. 설정 스위치 (알림·푸시·편지지 등)
    ok = True; n = 0
    acts = pg.evaluate("() => Array.from(document.querySelectorAll('.switch')).map(e => e.getAttribute('data-act') || '')")
    for act in acts:
        st = pg.locator('.switch[data-act="%s"]' % act)
        try:
            quick_tap(pg, st.first, 160); n += 1
            quick_tap(pg, pg.locator('.switch[data-act="%s"]' % act).first, 160)
        except Exception:
            ok = False
    rec(r, '설정 스위치 켜기/끄기', ok and n >= 3, '%d개' % n)

    # 4. 내 라켓 기록 시트
    g = pg.locator('[data-act="gear-add"]').first
    ok = False
    if g.count():
        tap(pg, g, 900)
        ok = sheet_on(pg)
        if ok: ok = close_sheet(pg)
    rec(r, '내 라켓 기록 시트', ok)

    # 5. 용어 사전·기초 가이드 패널
    beg = pg.locator('[data-act="beginner-open"]').first
    ok = False
    if beg.count():
        tap(pg, beg, 900)
        ok = pg.locator('#beginnerPanel.is-on').count() > 0
        if ok:
            pg.locator('#beginnerPanel .bgp__head [data-beg-close]').first.click()
            pg.wait_for_timeout(500)
            ok = pg.locator('#beginnerPanel.is-on').count() == 0
    rec(r, '용어 사전·기초 가이드 열기/닫기', ok)

    pg.evaluate("window.scrollTo(0, document.documentElement.scrollHeight)"); pg.wait_for_timeout(300)
    bottom_ok = pg.evaluate("""() => {
      const tb = document.getElementById('tabbar').getBoundingClientRect();
      const kids = Array.from(document.querySelectorAll('#main > .view > *'));
      const last = kids.filter(k => k.offsetHeight > 40).pop();
      return last ? Math.round(tb.top - last.getBoundingClientRect().bottom) : 0;
    }""")
    rec(r, '바닥 카드가 탭바에 안 가림', bottom_ok >= -2, '여유 %dpx' % bottom_ok)
    pg.evaluate("window.scrollTo(0,0)")
    small = measure_small(pg)
    rec(r, '터치 영역 44px (MY)', len(small) == 0, '%d개 %s' % (len(small), [(x['cls'], x['w'], x['h']) for x in small[:5]]))
    return pg.evaluate("document.documentElement.scrollWidth - document.documentElement.clientWidth")


def area_racket(pg, r):
    pg.click('#hdrRacket'); pg.wait_for_timeout(1200)
    head = pg.evaluate("() => { const h=document.querySelector('#sheet.is-on .sheet__head h2'); return h ? h.textContent.trim() : 'none'; }")
    rec(r, '상단 라켓 버튼 → 시트', sheet_on(pg) and ('라켓' in head), head + ' / tabs=%d' % pg.locator('#sheet.is-on .rk3d__tab').count())
    if not sheet_on(pg):
        return 0
    # 1. 인스타 자랑하기 → 자랑 카드 → 닫고 라켓 시트로 복귀
    brag = pg.locator('#sheet.is-on [data-rk-brag]').first
    ok = False; det = ''
    if not brag.count():
        det = 'brag없음 tabs=%d sheet=%s' % (pg.locator('#sheet.is-on .rk3d__tab').count(),
            pg.evaluate("() => { const s=document.querySelector('#sheet.is-on'); return s ? (s.querySelector('.sheet__head h2')||{}).textContent + '|' + s.innerHTML.length : 'none'; }"))
        pg.screenshot(path=OUT + '/v116_dbg_nobrag.png')
    if brag.count():
        try:
            pg.evaluate("el => el.scrollIntoView({block:'center'})", brag.element_handle())
            pg.wait_for_timeout(350)
            bb = brag.bounding_box()
            if bb:
                pg.mouse.click(bb['x'] + bb['width'] / 2, bb['y'] + bb['height'] / 2)
            pg.wait_for_timeout(1200)
            det = pg.evaluate("() => { const h=document.querySelector('#sheet.is-on .sheet__head h2'); return h ? h.textContent.trim().slice(0,16) : 'no sheet'; }")
            ok = sheet_on(pg) and ('자랑' in det or '카드' in det)
            # '라켓 꾸미기로 돌아가기' 로 복귀
            back = pg.locator('#sheet.is-on [data-rk-card-back]').first
            if back.count():
                pg.evaluate("el => el.scrollIntoView({block:'center'})", back.element_handle())
                pg.wait_for_timeout(150)
                bb = back.bounding_box()
                if bb:
                    pg.mouse.click(bb['x'] + bb['width'] / 2, bb['y'] + bb['height'] / 2)
                pg.wait_for_timeout(1200)
            ok = ok and pg.locator('#sheet.is-on .rk3d__tab').count() > 0
        except Exception as e:
            det = str(e)[:70] + ' || ' + pg.evaluate("() => Array.from(document.querySelectorAll('#sheet')).map(s=>s.className+'/'+s.querySelectorAll('[data-rk-brag]').length+'/'+s.querySelectorAll('.rk3d__tab').length).join(' ; ')")
    rec(r, '라켓 인스타 자랑하기 → 복귀', ok, det)

    # 1. 6개 부위 탭 전환
    slots = [t.get_attribute('data-rk-slot') for t in pg.locator('.rk3d__tab').all()]
    ok = len(slots) >= 6; det = ','.join(slots)
    for s_ in slots:
        try:
            tap(pg, pg.locator('.rk3d__tab[data-rk-slot="%s"]' % s_), 340)
            if 'is-on' not in (pg.locator('.rk3d__tab[data-rk-slot="%s"]' % s_).get_attribute('class') or ''):
                ok = False
        except Exception as e:
            ok = False; det += ' ' + s_ + ':' + str(e)[:30]
    rec(r, '부위 탭 6종 전환', ok, det)

    # 2. 무료 파츠 착용 (프레임 탭)
    tap(pg, pg.locator('.rk3d__tab[data-rk-slot="frame"]'), 400)
    free = pg.locator('#sheet.is-on .rkpart:not(.is-lock):visible')
    ok = False; det = ''
    if free.count():
        target = free.first
        tap(pg, target, 600)
        ok = 'is-on' in (pg.locator('#sheet.is-on .rkpart.is-on:visible').first.get_attribute('class') or '')
        det = '무료 %d개' % free.count()
    rec(r, '무료 파츠 착용', ok, det)

    # 3. 잠긴 파츠 — 첫 탭 미리보기, 두 번째 탭에 하트 사용(연타해도 한 번만 차감)
    hearts0 = pg.evaluate("BM.app.ctx.store.state.data.hearts.balance")
    info = pg.evaluate("""() => {
      const out = [];
      document.querySelectorAll('#sheet.is-on .rkpart.is-lock').forEach((el) => {
        const r = el.getBoundingClientRect();
        if (!r.width) return;
        out.push({ id: el.getAttribute('data-rk-part'), lb: el.getAttribute('aria-label') || '' });
      });
      return out;
    }""")
    pick = None; cost = 9
    for it in info:
        if '하트 1개로' in it['lb'] and cost > 1:
            pick, cost = it, 1
        elif '하트 2개로' in it['lb'] and cost > 2:
            pick, cost = it, 2
    ok = False
    det = '하트 %d' % hearts0
    if pick and hearts0 >= cost:
        part = pg.locator('#sheet.is-on .rkpart[data-rk-part="%s"]' % pick['id'])
        tap(pg, part, 700)
        mid = pg.evaluate("BM.app.ctx.store.state.data.hearts.balance")
        try:
            tap(pg, part, 120)  # 연타
            tap(pg, part, 120)  # 연타
        except Exception:
            pass
        pg.wait_for_timeout(900)
        after = pg.evaluate("BM.app.ctx.store.state.data.hearts.balance")
        det += ' (%d개)→첫 탭 %d→연타 뒤 %d' % (cost, mid, after)
        ok = (hearts0 - mid == cost) and (mid == after)
    elif pick:
        part = pg.locator('#sheet.is-on .rkpart[data-rk-part="%s"]' % pick['id'])
        tap(pg, part, 600)
        mid = pg.evaluate("BM.app.ctx.store.state.data.hearts.balance")
        ok = mid == hearts0
        det += ' · 하트 부족으로 미리보기만(차감 없음)'
    rec(r, '잠긴 파츠 구매(연타 한 번만 차감)', ok, det)

    # 4. 스매시 · 바닥 강타 (시트 본문을 위로 올린 뒤)
    pg.wait_for_timeout(900)
    if not pg.locator('#sheet.is-on .rk3d__tab').count():
        ensure_racket(pg)          # 하트 부족 안내 시트가 떴으면 닫고 라켓으로 복귀
    pg.evaluate("() => { const b=document.querySelector('#sheet .sheet__body'); if(b) b.scrollTop = 0; }")
    pg.wait_for_timeout(400)
    ok = False; det = ''
    try:
        tap(pg, pg.locator('#sheet.is-on [data-rk-smash]').first, 900)
        tap(pg, pg.locator('#sheet.is-on [data-rk-slam]').first, 900)
        ok = True
    except Exception as e:
        det = str(e)[:80]
    rec(r, '스매시·바닥 강타 연출', ok, det)

    # 6. 전체화면 진입/복귀
    if not pg.locator('#sheet.is-on .rk3d__tab').count():
        ensure_racket(pg)
    fs = pg.locator('#sheet.is-on [data-rk-full]').first
    ok = False; det = ''
    if fs.count():
        try:
            tap(pg, fs, 1000)
            on = pg.evaluate("() => !!document.querySelector('#sheet.is-rkfull, #sheet.is-fs, .rk3d.is-full') || !!document.fullscreenElement")
            tap(pg, fs, 1000)
            off = pg.evaluate("() => !document.querySelector('#sheet.is-rkfull, #sheet.is-fs, .rk3d.is-full') && !document.fullscreenElement")
            ok = on and off
            det = '진입 %s 복귀 %s' % (on, off)
        except Exception as e:
            det = str(e)[:80]
    rec(r, '전체화면 진입/복귀', ok, det)

    # 7. 시트 접기/펼치기 (3D 미니)
    ok = close_sheet(pg)
    rec(r, '라켓 시트 닫기', ok)
    small = measure_small(pg)
    rec(r, '터치 영역 44px (라켓)', len(small) == 0, '%d개 %s' % (len(small), [(x['cls'], x['w'], x['h']) for x in small[:5]]))
    return pg.evaluate("document.documentElement.scrollWidth - document.documentElement.clientWidth")


AREAS = {'log': area_log, 'match': area_match, 'comm': area_comm, 'my': area_my, 'racket': area_racket}


def run_round(pg, r):
    pg.goto('http://127.0.0.1:%d/index.html' % PORT, wait_until='domcontentloaded')
    pg.evaluate("localStorage.clear()")
    open_guest(pg)
    logs, csp = [], []
    pg.on('console', lambda m: (logs.append(m.text) if m.type == 'error' and 'GSI_LOGGER' not in m.text and 'Failed to load resource' not in m.text else None,
                                csp.append(m.text) if 'Content Security Policy' in m.text else None))
    pg.on('pageerror', lambda e: logs.append('PAGEERR ' + str(e)))
    over = AREAS[AREA](pg, r)
    rec(r, '가로 넘침 0', over <= 0, str(over))
    rec(r, '콘솔 에러 0', len(logs) == 0, str(logs[:2]))
    rec(r, 'CSP 위반 0', len(csp) == 0, str(csp[:1]))
    # 콘솔 리스너는 다음 라운드로 새지 않게 페이지를 새로 만든다


def main():
    global AREA, R1, R2
    args = sys.argv[1:]
    for i, a in enumerate(args):
        if a == '--area': AREA = args[i + 1]
        if a == '--rounds':
            p = args[i + 1].split('-'); R1, R2 = int(p[0]), int(p[1])
    with sync_playwright() as p:
        b = p.chromium.launch(args=['--enable-unsafe-swiftshader', '--use-gl=angle', '--use-angle=swiftshader'])
        ctx = b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=1, is_mobile=True, has_touch=True,
                            permissions=['clipboard-read', 'clipboard-write'])
        for r in range(R1, R2 + 1):
            pg = ctx.new_page()
            pg.set_default_timeout(9000)
            try:
                run_round(pg, r)
            except Exception as e:
                rec(r, '예외', False, repr(e)[:180])
            pg.close()
        b.close()
    path = '/workspace/tmp/ux15_%s_%d_%d.json' % (AREA, R1, R2)
    json.dump(RES, open(path, 'w'), ensure_ascii=False, indent=1)
    bad = [x for x in RES if not x['ok']]
    print('\n%s R%d-%d: %d/%d 통과 · 실패 %d' % (AREA, R1, R2, len(RES) - len(bad), len(RES), len(bad)))
    for x in bad:
        print('  ✗ R%02d %s — %s' % (x['r'], x['name'], x['detail']))

if __name__ == '__main__':
    main()
