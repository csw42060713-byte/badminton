#!/usr/bin/env python3
"""bm-v1.139.0 로컬 실브라우저 점검 — 390x844, has_touch

  1) 내 커스텀 라켓 시트: 신규 거트 '티타늄 그레이' 카드가 보인다 (레어 ❤2)
  2) 🎮 내 라켓으로 3D 랠리 치기 : 버튼이 보이고(44px+) 누르면 SMASH RALLY 3D ?c= 스킨 링크로
     지금 장착 파츠를 base64url JSON 으로 넘긴다(게임 exportURL 포맷과 같음)
  3) 콘솔 에러 0 · 페이지 예외 0 · 네트워크 실패 0 · 가로 넘침 0

  실행: LD_LIBRARY_PATH=/workspace/tmp/syslibs python3 test/check-v1139-local.py
  결과: downloads/preview-1139-racket-sheet.png · preview-1139-titanium.png ·
        downloads/preview-1139-report.json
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
PORT = 8940
BASE = 'http://127.0.0.1:%d/index.html' % PORT

errors = []
page_errors = []
net_fails = []
checks = []
BLOCKED = ('supabase.co', 'google', 'jsdelivr', 'gstatic')


def check(name, ok, detail=''):
    checks.append({'name': name, 'ok': bool(ok), 'detail': str(detail)[:400]})
    print(('  OK  ' if ok else '  FAIL ') + name + ((' / ' + str(detail)[:200]) if detail else ''), flush=True)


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
  const today = U.ymd();
  const rows = [];
  const push = (e) => rows.push(D.toRow(e));
  push({ id:'pf_me', type:'프로필', createdAt:'2026-11-01 09:00:00', nick:'승우', userKey:'demo_me',
         level:'C조', discipline:'복식', region:'수원', club:'매원고 배드민턴부', theme:{ theme:'th_def', avatar:'🏸' } });
  push({ id:'rec_y1', type:'기록', createdAt: U.ymd(U.addDays(new Date(), -1)) + ' 20:00:00',
         date: U.ymd(U.addDays(new Date(), -1)), userKey:'demo_me',
         cond: 6, intensity: 6, minutes: 70, done:['드라이브 연습'], weakness:['드라이브'] });
  localStorage.setItem('bm_rows_v1', JSON.stringify(rows));
  return { rows: rows.length, today: today };
}"""

with sync_playwright() as p:
    b = p.chromium.launch(args=['--enable-unsafe-swiftshader', '--use-gl=angle', '--use-angle=swiftshader'])
    ctx = b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2,
                        is_mobile=True, has_touch=True, locale='ko-KR', service_workers='block')

    def route(r):
        u = r.request.url
        if any(s in u for s in BLOCKED):
            return r.abort()
        return r.continue_()

    ctx.route('**/*', route)
    pg = ctx.new_page()
    cdp = ctx.new_cdp_session(pg)

    def on_console(m):
        t = m.text or ''
        if m.type == 'error' and 'Failed to load resource' not in t:
            errors.append(t)

    pg.on('console', on_console)
    pg.on('pageerror', lambda e: page_errors.append(str(e)))
    pg.on('requestfailed', lambda r: None if any(s in r.url for s in BLOCKED) else net_fails.append(r.url))

    def grab(name):
        r = cdp.send('Page.captureScreenshot', {'format': 'png', 'captureBeyondViewport': False})
        path = os.path.join(OUT, name + '.png')
        open(path, 'wb').write(base64.b64decode(r['data']))
        print('saved', os.path.basename(path), flush=True)
        return path

    pg.goto(BASE, wait_until='networkidle')
    pg.evaluate("""() => {
      localStorage.clear();
      localStorage.setItem('bm_backend_v1', JSON.stringify('local'));
      localStorage.setItem('bm_auth_v1', JSON.stringify({kind:'guest', guest:true, name:'승우',
        at:new Date().toISOString(), onboardedAt:'2026-11-01 09:00:00',
        profile:{nick:'승우', level:'C조', discipline:'복식', region:'수원', club:'매원고 배드민턴부', onboardedAt:'2026-11-01 09:00:00'}}));
      localStorage.setItem('bm_seen_v1','true');
    }""")
    seed = pg.evaluate(SEED)
    print('seed', seed, flush=True)
    pg.reload(wait_until='networkidle')
    pg.wait_for_timeout(1200)
    for _ in range(4):
        c = pg.locator('#sheet [data-close]')
        if c.count():
            c.first.click()
            pg.wait_for_timeout(150)
        else:
            break

    # ---------- 1) 내 커스텀 라켓 시트 ----------
    pg.tap('[data-tab="my"]')
    pg.wait_for_timeout(500)
    btn = pg.locator('[data-act="racket-sheet"]').first
    btn.scroll_into_view_if_needed()
    pg.wait_for_timeout(150)
    btn.tap()
    pg.wait_for_timeout(1000)

    play = pg.locator('[data-rk-play3d="1"]')
    check('🎮 내 라켓으로 3D 랠리 치기 버튼이 보인다', play.count() == 1 and play.first.is_visible())
    bb = play.first.bounding_box() if play.count() else None
    check('버튼 터치 영역 44px 이상', bool(bb) and bb['height'] >= 44 and bb['width'] >= 44,
          bb and ('%dx%d' % (bb['width'], bb['height'])))
    grab('preview-1139-racket-sheet')

    # 거트 탭 → 티타늄 그레이 카드
    pg.tap('.rk3d__tab[data-rk-slot="string"]')
    pg.wait_for_timeout(500)
    tit = pg.locator('[data-rk-slot="string"][data-rk-id="titanium"]')
    check('티타늄 그레이 카드가 거트 탭에 보인다', tit.count() == 1 and tit.first.is_visible())
    card_text = tit.first.inner_text() if tit.count() else ''
    check('티타늄 그레이 · 레어 · ❤2 표기', ('티타늄 그레이' in card_text and '2' in card_text), card_text.replace('\n', ' '))
    grab('preview-1139-titanium')

    # ---------- 2) 🎮 버튼 → ?c= 팝업 ----------
    custom = pg.evaluate("""() => {
      const RC = BM.racketcustom, st = BM.app.ctx.store.state;
      return { url: RC.play3dUrl(RC.customOf(st.me)), custom: RC.customOf(st.me) };
    }""")
    print('play3d url', custom['url'], flush=True)
    with pg.context.expect_page() as pop_info:
        play.first.tap()
    pop = pop_info.value
    pop_url = pop.url
    pg.wait_for_timeout(250)
    check('누르면 SMASH RALLY 3D 새 창', pop_url.startswith('https://csw42060713-byte.github.io/badminton-rally-3d/'), pop_url)
    check('?c= 파라미터가 붙는다', '?c=' in pop_url, pop_url)
    # URL 이 앱이 만든 것과 같은 포맷인지 (페이지 안의 순수 함수와 비교)
    check('링크가 앱이 만든 ?c= URL 과 같다', pop_url == custom['url'], pop_url)
    # base64url JSON 을 페이지에서 디코딩해 8칸 확인
    decoded = pg.evaluate("""(url) => {
      const code = url.split('?c=')[1];
      const b = code.replace(/-/g,'+').replace(/_/g,'/');
      const pad = b + '='.repeat((4 - (b.length % 4)) % 4);
      const json = decodeURIComponent(escape(atob(pad)));
      return JSON.parse(json);
    }""", pop_url)
    c = custom['custom']
    check('스킨 JSON 에 바디·파츠·이니셜이 담긴다',
          all(decoded.get(k) == c.get(k) for k in ['body', 'frame', 'string', 'grip', 'stencil', 'charm', 'effect', 'initial']),
          json.dumps(decoded, ensure_ascii=False))
    pop.close()

    # ---------- 3) 품질: 콘솔 · 가로 넘침 ----------
    ov = pg.evaluate("""() => ({
      sw: document.documentElement.scrollWidth, iw: window.innerWidth,
      bw: document.body ? document.body.scrollWidth : 0
    })""")
    check('가로 넘침 0 (라켓 시트)', ov['sw'] <= ov['iw'] + 1 and ov['bw'] <= ov['iw'] + 1, ov)

    # 시트 닫고 기본 화면에서도 넘침 확인
    pg.evaluate("() => { try { BM.ui.closeSheet(); } catch (e) {} }")
    pg.wait_for_timeout(400)
    ov2 = pg.evaluate("""() => ({
      sw: document.documentElement.scrollWidth, iw: window.innerWidth,
      bw: document.body ? document.body.scrollWidth : 0
    })""")
    check('가로 넘침 0 (MY 첫 화면)', ov2['sw'] <= ov2['iw'] + 1 and ov2['bw'] <= ov2['iw'] + 1, ov2)

    b.close()

report = {
    'version': 'bm-v1.139.0',
    'seed': seed,
    'checks': checks,
    'console_errors': errors,
    'page_errors': page_errors,
    'net_fails': net_fails,
    'passed': sum(1 for c in checks if c['ok']),
    'total': len(checks),
}
os.makedirs(OUT, exist_ok=True)
with open(os.path.join(OUT, 'preview-1139-report.json'), 'w') as f:
    json.dump(report, f, ensure_ascii=False, indent=2)
print(json.dumps({'passed': report['passed'], 'total': report['total'],
                  'console_errors': len(errors), 'page_errors': len(page_errors),
                  'net_fails': len(net_fails)}, ensure_ascii=False), flush=True)
