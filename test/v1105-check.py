#!/usr/bin/env python3
"""bm-v1.105.0 — 390×844 실제 화면 점검 (로컬 · LIVE=1 이면 배포본)

  ① 커스텀 라켓 시트 3D 바로 아래 '📸 내 라켓 자랑하기' 버튼 → 카드 시트가 열린다
  ② 카드 이미지 1080×1350 → 9:16 으로 바꾸면 1080×1920
  ③ '폰에 이미지로 저장'으로 진짜 PNG 파일이 내려온다(/workspace/downloads)
  ④ 일지 저장 직후 아래 공유 바가 떠 있을 때 본문 아래 여백 186px · 바에 마지막 줄이 가리지 않음
  ⑤ 콘솔 에러 · 페이지 에러 · CSP 위반 · 가로 넘침 0건
  ⑥ (LIVE) 배포본 sw/app/TWA/스타일 캐시 키가 bm-v1.105.0

  실행: LD_LIBRARY_PATH=/workspace/tmp/syslibs/usr/lib/x86_64-linux-gnu python3 test/v1105-check.py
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
PORT = 8815
LIVE = os.environ.get('TS_LIVE', '') == '1'
BASE = ('https://csw42060713-byte.github.io/badminton/index.html?c=%d' % os.getpid() if LIVE
        else 'http://127.0.0.1:%d/index.html' % PORT)

errors, page_errors, csp, checks = [], [], [], []


def check(name, ok, detail=''):
    checks.append({'name': name, 'ok': bool(ok), 'detail': str(detail)})
    print(('  ✓ ' if ok else '  ✗ ') + name + ((' · ' + str(detail)) if detail else ''), flush=True)


class Handler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *a, **kw):
        super().__init__(*a, directory=ROOT, **kw)

    def log_message(self, *a):
        pass


httpd = None
if not LIVE:
    socketserver.TCPServer.allow_reuse_address = True
    httpd = socketserver.TCPServer(('127.0.0.1', PORT), Handler)
    threading.Thread(target=httpd.serve_forever, daemon=True).start()

LIVE_BASE = 'https://csw42060713-byte.github.io/badminton/'

if LIVE:
    import time as _time
    import urllib.request

    def _get(u):
        req = urllib.request.Request(u, headers={'Cache-Control': 'no-cache'})
        with urllib.request.urlopen(req, timeout=30) as r:
            return r.read().decode('utf-8', 'replace')

    _st = '?v=%d' % int(_time.time())
    _sw = _get(LIVE_BASE + 'sw.js' + _st)
    _index = _get(LIVE_BASE + 'index.html' + _st)
    _app = _get(LIVE_BASE + 'app.js' + _st)
    _twa = _get(LIVE_BASE + 'twa-manifest.json' + _st)
    _rc = _get(LIVE_BASE + 'js/racketcustom.js' + _st)
    _r3 = _get(LIVE_BASE + 'js/racket3d.js' + _st)
    _sql = _get(LIVE_BASE + 'supabase/heart-rpc-v1.105-all.sql' + _st)
    check('배포본 sw.js bm-v1.105.0', "var VERSION = 'bm-v1.105.0'" in _sw)
    check('배포본 app.js v1.105.0', "version: 'v1.105.0'" in _app)
    check('배포본 styles.css?v=20261129-1', 'styles.css?v=20261129-1' in _index)
    check('배포본 TWA 1.105.0 · 99', '"appVersionName": "1.105.0"' in _twa and '"appVersionCode": 99' in _twa)
    check('배포본 racketcustom.js 자랑 카드', 'data-rk-brag="1"' in _rc and 'function paintCard' in _rc)
    check('배포본 racket3d.js snap', 'snap: function (w, h)' in _r3)
    check('배포본 SQL 하트 보정', 'bm_json' in _sql and "p.type = '수정'" in _sql)
    try:
        _get(LIVE_BASE + 'test/v1105.test.js' + _st)
        check('배포본에 테스트 파일 없음', False, 'test/ 가 공개되어 있습니다')
    except Exception:
        check('배포본에 테스트 파일 없음', True)

SEED = r"""() => {
  const D = BM.domain, U = BM.util;
  const me = 'demo_me';
  const today = U.ymd();
  const rows = [];
  const push = (e) => rows.push(D.toRow(e));
  push({ id: 'pf_me', type: '프로필', createdAt: today + ' 08:00:00', nick: '승우', userKey: me,
         level: 'C조', discipline: '복식', bio: '같이 쳐요', region: '경기', club: '매원고',
         theme: { theme: 'th_night', avatar: '🦋',
           gear: { custom: {
             body: 'aero', frame: 'gold', string: 'lime', grip: 'towel', stencil: 'star',
             charm: 'none', effect: 'fire', initial: 'SW', found: [],
             unlocked: ['body:aero', 'frame:gold', 'grip:towel', 'stencil:star', 'effect:fire']
           } } } });
  /* 오늘 저장한 일지 하나 — 저장 직후 '아래 공유 바'를 띄우는 데 씁니다 */
  push({ id: 'rec_1', type: '기록', createdAt: today + ' 08:10:00', date: today, nick: '승우', userKey: me,
         minutes: 95, cond: 8, intensity: 7, done: ['스매시', '풋워크'], weakness: ['드라이브'],
         text: '오늘은 스매시와 풋워크 위주로 95분 훈련했어요.' });
  localStorage.setItem('bm_rows_v1', JSON.stringify(rows));
  return { rows: rows.length };
}"""

with sync_playwright() as p:
    b = p.chromium.launch(args=['--enable-unsafe-swiftshader', '--use-gl=angle', '--use-angle=swiftshader'])
    ctx = b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2,
                        is_mobile=True, has_touch=True, locale='ko-KR',
                        service_workers='block', accept_downloads=True)
    if not LIVE:
        def route(r):
            u = r.request.url
            if 'supabase.co' in u or 'google' in u or 'jsdelivr' in u:
                # 로컬 점검에서는 바깥 서비스를 부르지 않습니다(빈 응답).
                # abort 하면 콘솔에 ERR_FAILED 가 남아 '콘솔 에러 0' 을 가리므로 200 으로 답합니다.
                return r.fulfill(status=200, content_type='application/json', body='[]')
            return r.continue_()
        ctx.route('**/*', route)
    pg = ctx.new_page()
    cdp = ctx.new_cdp_session(pg)
    pg.on('console', lambda m: (errors.append(m.text) if m.type == 'error' else None,
                                csp.append(m.text) if 'Content Security Policy' in (m.text or '') else None))
    pg.on('pageerror', lambda e: page_errors.append(str(e)))

    def grab(name):
        r = cdp.send('Page.captureScreenshot', {'format': 'png', 'captureBeyondViewport': False})
        path = os.path.join(OUT, (('v1105_live_' if LIVE else 'v1105_') + name) + '.png')
        open(path, 'wb').write(base64.b64decode(r['data']))
        print('saved', os.path.basename(path), flush=True)
        return path

    def overflow():
        return pg.evaluate("() => document.documentElement.scrollWidth - document.documentElement.clientWidth")

    pg.goto(BASE, wait_until='networkidle')
    pg.evaluate("""() => {
      localStorage.setItem('bm_backend_v1', JSON.stringify('local'));
      localStorage.setItem('bm_auth_v1', JSON.stringify({kind:'guest', guest:true, name:'승우',
        at:new Date().toISOString(), onboardedAt:'2026-11-28 13:00:00',
        profile:{nick:'승우', level:'C조', discipline:'복식', region:'경기', club:'매원고', onboardedAt:'2026-11-28 13:00:00'}}));
      localStorage.setItem('bm_seen_v1', 'true');
    }""")
    if LIVE and pg.locator('.start__guest').count():
        pg.tap('.start__guest')
        pg.wait_for_timeout(1500)
    print('seed', pg.evaluate(SEED), flush=True)
    pg.evaluate("() => { localStorage.setItem('bm_backend_v1', JSON.stringify('local')); }")
    pg.reload(wait_until='networkidle')
    pg.wait_for_timeout(1800)
    for _ in range(4):
        c = pg.locator('#sheet .sheet__head [data-close]')
        if c.count():
            c.first.click()
            pg.wait_for_timeout(250)
        else:
            break

    # ① 헤더 미니 라켓 → 커스텀 라켓 시트
    pg.tap('#hdrRacket')
    pg.wait_for_timeout(1200)
    has_btn = pg.locator('[data-rk-brag]').count()
    check('자랑하기 버튼이 있다', has_btn == 1, has_btn)
    box = pg.locator('[data-rk-brag]').first.bounding_box()
    check('버튼이 화면 안에 (390 폭)', box and box['x'] >= 0 and box['x'] + box['width'] <= 390, box)
    check('커스텀 라켓 가로 넘침 0', overflow() == 0, overflow())
    grab('01_racket_brag_button')

    # ② 자랑 카드 시트
    pg.tap('[data-rk-brag]')
    pg.wait_for_timeout(1600)
    img = pg.evaluate("""() => {
      const el = document.querySelector('.rkcard__img');
      if (!el) return null;
      return { w: el.naturalWidth, h: el.naturalHeight, shown: el.getBoundingClientRect().width };
    }""")
    check('카드 시트가 열리고 이미지가 있다', img is not None, img)
    check('4:5 카드 1080×1350', img and img['w'] == 1080 and img['h'] == 1350, img)
    check('카드 시트 가로 넘침 0', overflow() == 0, overflow())
    grab('02_brag_card_feed')

    # ③ 9:16 으로 바꾸기
    pg.tap('[data-rk-card-ratio="9x16"]')
    pg.wait_for_timeout(900)
    img2 = pg.evaluate("""() => {
      const el = document.querySelector('.rkcard__img');
      return el ? { w: el.naturalWidth, h: el.naturalHeight } : null;
    }""")
    check('9:16 카드 1080×1920', img2 and img2['w'] == 1080 and img2['h'] == 1920, img2)
    grab('03_brag_card_story')

    # ④ 진짜 PNG 저장
    try:
        with pg.expect_download(timeout=8000) as dl:
            pg.tap('[data-rk-card-save]')
        d = dl.value
        path = os.path.join(OUT, 'v1105_racket_card.png')
        d.save_as(path)
        size = os.path.getsize(path)
        check('저장된 PNG 파일', size > 20000, '%s · %d bytes' % (os.path.basename(path), size))
    except Exception as e:
        check('저장된 PNG 파일', False, str(e)[:200])

    # 화면으로 돌아가기
    pg.tap('[data-rk-card-back]')
    pg.wait_for_timeout(1200)
    back = pg.evaluate("() => !!document.querySelector('[data-rk-3d]')")
    check('라켓 꾸미기로 돌아가기', back, back)
    for _ in range(3):
        c = pg.locator('#sheet .sheet__head [data-close]')
        if c.count():
            c.first.click()
            pg.wait_for_timeout(250)
        else:
            break

    # ⑤ 일지 저장 직후 아래 공유 바 여백
    pg.tap('[data-tab="log"]')
    pg.wait_for_timeout(800)
    pg.evaluate("""() => {
      /* 진짜 저장 경로로 일지 한 건을 저장합니다 — 아래 공유 바가 뜨는 조건 그대로 */
      const store = BM.app.ctx.store;
      const st = store.state;
      st.drafts.log = Object.assign({}, st.drafts.log, { minutes: 60, cond: 7, intensity: 6 });
      store.actions.saveLog({ keepDraft: true });
    }""")
    pg.evaluate("() => BM.app.repaint()")
    pg.wait_for_timeout(1200)
    bar = pg.evaluate("""() => {
      const bar = document.getElementById('saveShare');
      const view = document.querySelector('.main > .view[data-view="log"]');
      const cs = view ? getComputedStyle(view) : null;
      return {
        shown: bar && !bar.hidden,
        bodyClass: document.body.classList.contains('has-saveshare'),
        pad: cs ? cs.paddingBottom : '',
        scrollW: document.documentElement.scrollWidth,
        clientW: document.documentElement.clientWidth
      };
    }""")
    check('저장 직후 아래 공유 바가 뜬다', bar['shown'], bar)
    check('body.has-saveshare 로 여백 확보', bar['bodyClass'] and bar['pad'].startswith('186'), bar)
    check('일지 가로 넘침 0', bar['scrollW'] - bar['clientW'] == 0, bar)
    # 맨 아래로 내려 마지막 줄이 바에 가리지 않는지
    pg.evaluate("""() => {
      const m = document.getElementById('main');
      if (m) m.scrollTop = m.scrollHeight;
      window.scrollTo(0, document.body.scrollHeight);
    }""")
    pg.wait_for_timeout(700)
    covered = pg.evaluate("""() => {
      const bar = document.getElementById('saveShare');
      if (!bar || bar.hidden) return false;
      const pb = bar.getBoundingClientRect();
      const view = document.querySelector('.main > .view[data-view="log"]');
      if (!view) return false;
      const last = view.lastElementChild;
      if (!last) return false;
      const lr = last.getBoundingClientRect();
      /* 마지막 카드가 공유 바 영역과 겹치면 = 가려짐 */
      return !(lr.bottom <= pb.top || lr.top >= pb.bottom);
    }""")
    check('마지막 카드가 공유 바에 가리지 않는다', not covered, covered)
    grab('04_log_bottom_bar')

    check('콘솔 에러 0', len(errors) == 0, errors[:3])
    check('페이지 에러 0', len(page_errors) == 0, page_errors[:3])
    check('CSP 위반 0', len(csp) == 0, csp[:3])

    failed = [c for c in checks if not c['ok']]
    print('\n%d/%d 통과' % (len(checks) - len(failed), len(checks)), flush=True)
    json.dump(checks, open(os.path.join(OUT, 'v1105_report.json'), 'w'), ensure_ascii=False, indent=1)
    b.close()
    if failed:
        raise SystemExit(1)
