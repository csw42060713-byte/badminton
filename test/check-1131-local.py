#!/usr/bin/env python3
"""bm-v1.131.0 로컬 검증 — 100회 테스트에서 나온 버그 2건(390x844 실터치)

  ① 일지 & AI : 아무것도 고르지 않은 빈 초안으로 '저장하고 AI 분석' → 저장 차단 + 토스트,
     최근 기록 건수·2주 배지 그대로. 컨디션을 한 번 눌러 저장하면 정상 저장.
  ② 채팅 서랍 : 일지 & AI·커뮤니티·코치·MY 어느 탭에서든 서랍을 열어
     '1:1 매칭 → 받은 요청에서 보기'를 누르면 서랍이 닫히고 매칭 탭 '받은 요청'으로 이동.

  실행: LD_LIBRARY_PATH=/workspace/tmp/syslibs python3 test/check-1131-local.py
  결과: downloads/preview-1131-*.png · downloads/preview-1131-report.json
"""
import base64
import http.server
import json
import os
import socketserver
import threading

from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = '/workspace/downloads'
PORT = 8831
BASE = 'http://127.0.0.1:%d/index.html' % PORT

errors = []
page_errors = []
checks = []


def check(name, ok, detail=''):
    checks.append({'name': name, 'ok': bool(ok), 'detail': str(detail)})
    print(('  OK  ' if ok else '  FAIL ') + name + ((' / ' + str(detail)) if detail else ''), flush=True)


class Handler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *a, **kw):
        super().__init__(*a, directory=ROOT, **kw)

    def log_message(self, *a):
        pass


socketserver.TCPServer.allow_reuse_address = True
httpd = socketserver.TCPServer(('127.0.0.1', PORT), Handler)
threading.Thread(target=httpd.serve_forever, daemon=True).start()

SEED = r"""() => {
  const D = BM.domain, U = BM.util;
  const me = 'demo_me';
  const today = U.ymd();
  const rows = [];
  const push = (e) => rows.push(D.toRow(e));
  [['demo_chi', '콕집사'], ['demo_me', '승우']].forEach(([k, n]) => {
    push({ id: 'pf_' + k, type: '프로필', createdAt: today + ' 08:00:00', nick: n, userKey: k,
           level: 'C조', discipline: '복식', region: '경기', club: '나래울 배드민턴장',
           theme: { theme: 'th_def', avatar: '🦋' } });
  });
  push({ id: 'mp_me', type: '매칭프로필', createdAt: today + ' 08:05:00', nick: '승우', userKey: me,
         payload: { club: '나래울 배드민턴장', region: '경기', level: 'C조', discipline: '복식' } });
  /* 받은 매칭 요청 1건 — 서랍의 '받은 요청에서 보기' 바로가기가 뜨게 */
  push({ id: 'req_1', type: '매칭신청', createdAt: today + ' 10:00:00', nick: '콕집사',
         userKey: 'demo_chi', target: me, status: '대기', payload: { note: '같이 쳐요' } });
  localStorage.setItem('bm_rows_v1', JSON.stringify(rows));
  localStorage.setItem('bm_letter_seen_v1', JSON.stringify(['req_1']));
  return { rows: rows.length };
}"""

with sync_playwright() as p:
    b = p.chromium.launch(args=['--enable-unsafe-swiftshader', '--use-gl=angle', '--use-angle=swiftshader'])
    ctx = b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2,
                        is_mobile=True, has_touch=True, locale='ko-KR', service_workers='block')

    def route(r):
        u = r.request.url
        if ('supabase.co' in u or 'google' in u or 'jsdelivr' in u or 'gstatic' in u):
            return r.abort()
        return r.continue_()

    ctx.route('**/*', route)
    pg = ctx.new_page()
    cdp = ctx.new_cdp_session(pg)

    def on_console(m):
        if m.type == 'error' and 'Failed to load resource' not in (m.text or ''):
            errors.append(m.text)

    pg.on('console', on_console)
    pg.on('pageerror', lambda e: page_errors.append(str(e)))

    def grab(name):
        r = cdp.send('Page.captureScreenshot', {'format': 'png', 'captureBeyondViewport': False})
        path = os.path.join(OUT, name + '.png')
        open(path, 'wb').write(base64.b64decode(r['data']))
        print('saved', os.path.basename(path), flush=True)
        return path

    pg.goto(BASE, wait_until='networkidle')
    pg.evaluate("""() => {
      localStorage.setItem('bm_backend_v1', JSON.stringify('local'));
      localStorage.setItem('bm_auth_v1', JSON.stringify({kind:'guest', guest:true, name:'승우',
        at:new Date().toISOString(), onboardedAt:'2026-12-02 08:00:00',
        profile:{nick:'승우', level:'C조', discipline:'복식', region:'경기', club:'나래울 배드민턴장', onboardedAt:'2026-12-02 08:00:00'}}));
      localStorage.setItem('bm_seen_v1', 'true');
    }""")
    print('seed', pg.evaluate(SEED), flush=True)
    pg.reload(wait_until='networkidle')
    pg.wait_for_timeout(2000)
    for _ in range(6):
        c = pg.locator('#sheet [data-close]')
        lf = pg.locator('#letterfly [data-lfly-close]')
        if c.count():
            c.first.click()
            pg.wait_for_timeout(250)
        elif lf.count():
            lf.first.click()
            pg.wait_for_timeout(400)
        else:
            break

    def state():
        return pg.evaluate("""() => { const st = BM.app.ctx.store.state; const v = document.querySelector('[data-view]');
          return { tab: st.ui.tab, matchTab: st.ui.matchTab, chatOpen: !!st.ui.chatOpen,
                   view: v ? v.getAttribute('data-view') : null, hash: location.hash,
                   records: (st.data.records || []).length,
                   draftEmpty: (function(){ const d = st.drafts.log;
                     return !d.cond && d.minutes == null && (!d.done || !d.done.length) && (!d.games || !d.games.filter(g => g.a !== '' && g.b !== '').length)
                       && (!d.pain || !d.pain.length) && (!d.weakness || !d.weakness.length) && !String(d.note || '').trim(); })() }; }""")

    def recent_badge():
        return pg.evaluate("""() => { const h = document.querySelector('[data-region="recent"] .card__head .muted');
          return h ? h.textContent : ''; }""")

    # ============ ① 빈 일지 저장 차단 ============
    pg.tap('[data-tab="log"]')
    pg.wait_for_timeout(600)
    pg.evaluate("() => { BM.app.ctx.store.actions.resetDraft(); }")
    pg.wait_for_timeout(300)
    pg.evaluate("() => { document.querySelector('main').scrollTop = 0; window.scrollTo(0, 0); }")
    pg.wait_for_timeout(200)

    s0 = state()
    badge0 = recent_badge()
    check('처음 초안은 비어 있다', s0['draftEmpty'], s0)
    print('before', s0, badge0, flush=True)

    btn = pg.locator('[data-act="save-log"]').last
    btn.scroll_into_view_if_needed()
    pg.wait_for_timeout(250)
    btn.click()
    pg.wait_for_timeout(900)
    s1 = state()
    toast = pg.evaluate("() => { const t = document.querySelector('#toast'); return t ? { text: t.textContent, on: t.classList.contains('is-on') } : {}; }")
    print('after-empty-save', s1, toast, flush=True)
    grab('preview-1131-empty-block')
    check('빈 초안은 저장되지 않는다 (기록 수 그대로)', s1['records'] == s0['records'], '%s → %s' % (s0['records'], s1['records']))
    check('빈 초안 저장이 막히면 안내 토스트가 뜬다', toast.get('on') and '하나만 골라' in (toast.get('text') or ''), toast)
    check('최근 기록 건수도 그대로', recent_badge() == badge0, '%s → %s' % (badge0, recent_badge()))
    check('콘솔 오류 없음 (①)', len(errors) == 0, errors[:3])
    check('페이지 오류 없음 (①)', len(page_errors) == 0, page_errors[:3])

    # 값을 하나 골라 저장 — 컨디션 카드를 실제로 누른다
    pg.locator('[data-cond-band]').first.scroll_into_view_if_needed()
    pg.wait_for_timeout(200)
    pg.locator('[data-cond-band]').first.click()
    pg.wait_for_timeout(350)
    picked = state()
    print('after-cond', picked, flush=True)
    check('컨디션을 누르면 초안이 빈다는 표시가 사라진다', picked['draftEmpty'] is False, picked)
    btn.scroll_into_view_if_needed()
    pg.wait_for_timeout(250)
    btn.click()
    pg.wait_for_timeout(1400)
    s2 = state()
    toast2 = pg.evaluate("() => { const t = document.querySelector('#toast'); return t ? t.textContent : ''; }")
    print('after-valid-save', s2, toast2, flush=True)
    check('값을 하나 고르면 정상 저장된다', s2['records'] == s0['records'] + 1, '%s → %s' % (s0['records'], s2['records']))
    check('저장 토스트가 뜬다', '저장했어요' in (toast2 or ''), toast2)
    check('최근 기록 건수가 1 늘어난다', recent_badge() != badge0, '%s → %s' % (badge0, recent_badge()))

    # ============ ② 서랍 바로가기 ============
    for tab in ['log', 'community', 'coach', 'my']:
        pg.tap('[data-tab="%s"]' % tab)
        pg.wait_for_timeout(700)
        pg.tap('#hdrChat')
        pg.wait_for_timeout(500)
        opened = pg.evaluate("""() => ({ open: !!BM.app.ctx.store.state.ui.chatOpen,
          shortcut: !!document.querySelector('[data-goto-match-in]'),
          dmOpen: !(document.getElementById('dm') || {}).hidden })""")
        if not opened['shortcut']:
            check('[%s] 서랍에 바로가기가 보인다' % tab, False, opened)
            pg.tap('#hdrChat')
            pg.wait_for_timeout(300)
            continue
        pg.locator('[data-goto-match-in]').first.click()
        pg.wait_for_timeout(900)
        r = state()
        sub = pg.evaluate("""() => {
          const on = document.querySelector('[data-match-tab].is-on');
          const recv = document.querySelector('[data-match-tab="in"]');
          return { dmHidden: (document.getElementById('dm') || {}).hidden,
                   recvOn: !!(recv && recv.classList.contains('is-on') && recv.getAttribute('aria-selected') === 'true'),
                   onLabel: on ? on.textContent.trim() : '',
                   heading: (document.querySelector('[data-region="requests"] h2') || {}).textContent || '' }; }""")
        print(tab, '→', r, sub, flush=True)
        check('[%s] 서랍이 닫힌다' % tab, r['chatOpen'] is False and sub['dmHidden'], r)
        check('[%s] 매칭 탭으로 이동한다' % tab, r['tab'] == 'matching' and r['view'] == 'matching', r)
        check('[%s] 받은 요청 서브탭이 선택된다' % tab, r['matchTab'] == 'in', r)
        check('[%s] 화면의 받은 요청 탭이 켜져 있다' % tab, sub['recvOn'] and '받은 요청' in (sub['onLabel'] or ''), sub)
        check('[%s] 주소 hash도 매칭으로 맞는다' % tab, r['hash'] == '#/matching', r)
        check('[%s] 받은 요청 화면에 요청이 보인다' % tab, '콕집사' in pg.inner_text('main'), '')
        if tab == 'log':
            grab('preview-1131-drawer-shortcut')

    # ============ 서랍 그대로 쓰기(회귀) ============
    pg.tap('[data-tab="log"]')
    pg.wait_for_timeout(600)
    pg.tap('#hdrChat')
    pg.wait_for_timeout(500)
    pg.locator('#dm [data-dm-close]').first.click()
    pg.wait_for_timeout(600)
    x = state()
    check('서랍 X 버튼은 예전처럼 서랍만 닫는다', x['chatOpen'] is False and x['tab'] == 'log', x)

    pg.tap('#hdrChat')
    pg.wait_for_timeout(500)
    pg.evaluate("() => window.history.back()")
    pg.wait_for_timeout(800)
    x2 = state()
    print('after-back', x2, flush=True)
    check('뒤로 가기는 예전처럼 서랍만 닫는다', x2['chatOpen'] is False, x2)

    # ---------- ④ back이 조금 늦게 와도 탭이 되돌아가지 않는다 ----------
    pg.evaluate("""() => {
      const orig = history.back.bind(history);
      window.__origBack = orig;
      history.back = function () { setTimeout(function () { orig(); }, 350); };
    }""")
    pg.tap('[data-tab="coach"]')
    pg.wait_for_timeout(700)
    pg.tap('#hdrChat')
    pg.wait_for_timeout(500)
    pg.locator('[data-goto-match-in]').first.click()
    pg.wait_for_timeout(1500)
    slow = state()
    print('slow-back', slow, flush=True)
    check('서랍 back이 늦게 와도 매칭 · 받은 요청에 머문다', slow['tab'] == 'matching' and slow['matchTab'] == 'in'
          and slow['view'] == 'matching' and slow['hash'] == '#/matching' and slow['chatOpen'] is False, slow)
    pg.evaluate("() => { if (window.__origBack) history.back = window.__origBack; }")

    check('가로 넘침 없음', pg.evaluate("() => document.documentElement.scrollWidth - document.documentElement.clientWidth") == 0, '')
    check('콘솔 오류 없음 (전체)', len(errors) == 0, errors[:3])
    check('페이지 오류 없음 (전체)', len(page_errors) == 0, page_errors[:3])

    report = {'checks': checks, 'errors': errors, 'pageErrors': page_errors,
              'passed': sum(1 for c in checks if c['ok']), 'total': len(checks)}
    open(os.path.join(OUT, 'preview-1131-report.json'), 'w').write(json.dumps(report, ensure_ascii=False, indent=1))
    print('\n%d/%d 통과' % (report['passed'], report['total']), flush=True)
    print('errors', errors, page_errors, flush=True)
    b.close()
