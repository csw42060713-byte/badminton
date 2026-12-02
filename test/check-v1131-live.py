#!/usr/bin/env python3
"""bm-v1.131.0 — 라이브 실터치 검증 + 캡처 (390×844, has_touch)

  · 라이브 https://csw42060713-byte.github.io/badminton/?nocache=1 에서 실제로 눌러 확인합니다.
    ① 일지 & AI: 빈 초안 '저장하고 AI 분석' → 저장 차단 + 안내 토스트 · 최근 기록 건수 그대로
    ② 채팅 서랍: 일지 & AI·커뮤니티·코치·MY 어느 탭에서든 '받은 요청에서 보기' → 매칭 · 받은 요청
    ③ 서랍 X · 뒤로 가기는 예전처럼 서랍만 닫기(회귀)
  · bm-v1.131.0 반영(sw.js · app.js · styles.css 캐시 키) · 콘솔 오류 0 · 페이지 오류 0 · 4xx/5xx 0

  실행: LD_LIBRARY_PATH=/workspace/tmp/syslibs python3 test/check-v1131-live.py
  결과: downloads/live-v1131-check.png, downloads/live-v1131-report.json

  ※ 이 작업 환경은 브라우저의 바깥 인터넷 접속이 막혀 있어(TargetClosedError), 라이브 파일을
    그대로 중계하는 1:1 통과 서버(127.0.0.1)로 열어 확인합니다. 화면에 올라오는 바이트는
    라이브(gh-pages)에서 받은 그대로이고, 받은 응답 코드를 4xx/5xx 로 함께 셉니다.
"""
import base64
import http.server
import json
import os
import socketserver
import threading
import urllib.error
import urllib.request

from playwright.sync_api import sync_playwright

ORIGIN = os.environ.get('BM_ORIGIN', 'https://csw42060713-byte.github.io/badminton')
PORT = int(os.environ.get('BM_PROXY_PORT', '8841'))
URL = os.environ.get('BM_URL', 'http://127.0.0.1:%d/index.html?nocache=1' % PORT)
OUT = '/workspace/downloads'
SHOT = 'live-v1131-check'

upstream = []          # (status, url) — 라이브에서 받은 응답 코드


class Proxy(http.server.BaseHTTPRequestHandler):
    """라이브(gh-pages) 파일을 그대로 받아 넘기는 통과 서버 — 화면 바이트는 라이브 그대로."""

    def do_GET(self):
        path = self.path if self.path.startswith('/') else '/' + self.path
        url = ORIGIN.rstrip('/') + path
        try:
            req = urllib.request.Request(url, headers={'User-Agent': 'BM-v1131-livecheck', 'Cache-Control': 'no-cache'})
            with urllib.request.urlopen(req, timeout=25) as r:
                body = r.read()
                status = r.status
                ctype = r.headers.get('Content-Type', 'application/octet-stream')
        except urllib.error.HTTPError as e:
            body = e.read() if hasattr(e, 'read') else b''
            status = e.code
            ctype = e.headers.get('Content-Type', 'text/plain') if e.headers else 'text/plain'
        except Exception:
            body = b''
            status = 599
            ctype = 'text/plain'
        upstream.append((status, url))
        self.send_response(status)
        self.send_header('Content-Type', ctype)
        self.send_header('Content-Length', str(len(body)))
        self.send_header('Cache-Control', 'no-store')
        self.end_headers()
        try:
            self.wfile.write(body)
        except Exception:
            pass

    def do_HEAD(self):
        self.do_GET()

    def log_message(self, *a):
        pass


socketserver.TCPServer.allow_reuse_address = True
class _Srv(socketserver.TCPServer):
    allow_reuse_address = True

    def finish_request(self, request, client_address):
        Proxy(request, client_address, self)


_httpd = _Srv(('127.0.0.1', PORT), None)
threading.Thread(target=_httpd.serve_forever, daemon=True).start()

errors, page_errors, http_errors, checks = [], [], [], []


def check(name, ok, detail=''):
    checks.append({'name': name, 'ok': bool(ok), 'detail': str(detail)[:400]})
    print(('  OK  ' if ok else '  FAIL ') + name + ((' / ' + str(detail)[:160]) if detail != '' else ''), flush=True)


SEED = r"""() => {
  const D = BM.domain, U = BM.util;
  const me = (BM.auth && BM.auth.meKeyFor) ? (BM.auth.meKeyFor(BM.auth.session()) || 'demo_me') : 'demo_me';
  const today = U.ymd();
  const rows = [];
  const push = (e) => rows.push(D.toRow(e));
  [['demo_chi', '콕집사'], ['demo_me', '승우']].forEach(([k, n]) => {
    push({ id: 'pf_' + k, type: '프로필', createdAt: today + ' 08:00:00', nick: n, userKey: k,
           level: 'C조', discipline: '복식', region: '경기', club: '나래울 배드민턴장',
           theme: { theme: 'th_night', avatar: '🦋' } });
  });
  push({ id: 'mp_me', type: '매칭프로필', createdAt: today + ' 08:05:00', nick: '승우', userKey: me,
         payload: { club: '나래울 배드민턴장', region: '경기', level: 'C조', discipline: '복식' } });
  push({ id: 'req_1', type: '매칭신청', createdAt: today + ' 10:00:00', nick: '콕집사',
         userKey: 'demo_chi', target: me, status: '대기', payload: { note: '같이 쳐요' } });
  const rowsKey = (BM.auth && BM.auth.rowsKeyFor) ? BM.auth.rowsKeyFor(BM.auth.session()) : 'bm_rows_v1';
  localStorage.setItem(rowsKey, JSON.stringify(rows));
  localStorage.setItem('bm_letter_seen_v1', JSON.stringify(['req_1']));
  return { rows: rows.length, me: me };
}"""

with sync_playwright() as p:
    b = p.chromium.launch(args=['--no-sandbox', '--enable-unsafe-swiftshader', '--use-gl=angle', '--use-angle=swiftshader'])
    ctx = b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2,
                        is_mobile=True, has_touch=True, locale='ko-KR', timezone_id='Asia/Seoul',
                        service_workers='block', color_scheme='light')
    # 바깥 인터넷(Supabase·구글 로그인·CDN)은 이 환경에서 페이지를 닫히게 하므로 끊습니다.
    def route(r):
        if '127.0.0.1' in r.request.url:
            return r.continue_()
        return r.abort()

    ctx.route('**/*', route)
    pg = ctx.new_page()
    cdp = ctx.new_cdp_session(pg)

    def on_console(m):
        if m.type != 'error':
            return
        try:
            loc = (m.location or {}).get('url', '')
        except Exception:
            loc = ''
        if 'accounts.google.com' in loc or 'GSI_LOGGER' in (m.text or '') or 'Failed to load resource' in (m.text or ''):
            return
        errors.append(m.text)

    def on_response(r):
        if r.status < 400:
            return
        if 'accounts.google.com' in r.url or 'gstatic.com' in r.url or 'tile.openstreetmap.org' in r.url:
            return
        if '127.0.0.1' in r.url:
            return       # 라이브 응답 코드는 upstream 목록에서 셉니다
        http_errors.append('%d %s' % (r.status, r.url[:120]))

    pg.on('console', on_console)
    pg.on('pageerror', lambda e: page_errors.append(str(e)[:220]))
    pg.on('response', on_response)

    def wait_app():
        pg.wait_for_function("() => window.BM && document.querySelector('.view')", timeout=25000)
        pg.wait_for_timeout(1800)
        pg.evaluate("""() => {
          document.querySelectorAll('#letterfly [data-lfly-close], #letterfly .lfly__later, .lfly__later')
            .forEach((b) => { try { b.click(); } catch (e) {} });
          const el = document.getElementById('letterfly');
          if (el && el.parentNode) el.parentNode.removeChild(el);
        }""")
        pg.wait_for_timeout(300)

    def grab(name):
        r = cdp.send('Page.captureScreenshot', {'format': 'png', 'captureBeyondViewport': False})
        path = os.path.join(OUT, name + '.png')
        open(path, 'wb').write(base64.b64decode(r['data']))
        print('saved', os.path.basename(path), flush=True)
        return path

    def overflow():
        return pg.evaluate("() => document.documentElement.scrollWidth - document.documentElement.clientWidth")

    pg.goto(URL, wait_until='domcontentloaded')
    pg.wait_for_timeout(1000)
    pg.evaluate("""(account) => {
      const session = { kind: 'email', email: account.email, name: account.name, token: '', source: 'local',
        at: '2026-12-02 19:40:00', onboardedAt: '2026-11-01 09:00:00',
        profile: { nick: account.name, level: 'C조', discipline: '복식', region: '경기', club: '나래울 배드민턴장', onboardedAt: '2026-11-01 09:00:00' } };
      localStorage.setItem('bm_auth_v1', JSON.stringify(session));
      localStorage.setItem('bm_seen_v1', 'true');
      localStorage.setItem('bm_backend_v1', JSON.stringify('local'));
      return session.kind;
    }""", {'email': 'haneul@example.com', 'name': '승우'})
    pg.reload(wait_until='domcontentloaded')
    wait_app()
    print('seed', pg.evaluate(SEED), flush=True)
    pg.reload(wait_until='domcontentloaded')
    wait_app()
    for _ in range(4):
        c = pg.locator('#sheet [data-close]')
        if c.count():
            c.first.click()
            pg.wait_for_timeout(250)
        else:
            break

    # ---------- 0) 버전 반영 ----------
    ver = pg.evaluate("""async () => {
      const sw = await (await fetch('sw.js?nocache=1', {cache: 'no-store'})).text();
      const html = await (await fetch('index.html?nocache=1', {cache: 'no-store'})).text();
      const m = html.match(/styles\\.css\\?v=([^"']+)/);
      return { sw: (sw.match(/var VERSION = '([^']+)'/) || [])[1] || '',
               app: (BM.app && BM.app.version) || '',
               css: m ? m[1] : '' };
    }""")
    print('version', ver, flush=True)
    check('sw.js VERSION = bm-v1.131.0', ver['sw'] == 'bm-v1.131.0', ver['sw'])
    check('app.js 버전 = v1.131.0', ver['app'] == 'v1.131.0', ver['app'])
    check('styles.css 캐시 키 = 20261202-7', ver['css'] == '20261202-7', ver['css'])

    def state():
        return pg.evaluate("""() => { const st = BM.app.ctx.store.state; const v = document.querySelector('[data-view]');
          return { tab: st.ui.tab, matchTab: st.ui.matchTab, chatOpen: !!st.ui.chatOpen,
                   view: v ? v.getAttribute('data-view') : null, hash: location.hash,
                   records: (st.data.records || []).length }; }""")

    def recent_badge():
        return pg.evaluate("""() => { const h = document.querySelector('[data-region="recent"] .card__head .muted');
          return h ? h.textContent : ''; }""")

    # ---------- 1) 빈 일지 저장 차단 ----------
    pg.tap('[data-tab="log"]')
    pg.wait_for_timeout(700)
    pg.evaluate("() => { BM.app.ctx.store.actions.resetDraft(); }")
    pg.wait_for_timeout(300)
    pg.evaluate("() => { window.scrollTo(0, 0); document.querySelector('main').scrollTop = 0; }")
    pg.wait_for_timeout(200)

    s0 = state()
    badge0 = recent_badge()
    print('before', s0, badge0, flush=True)

    btn = pg.locator('[data-act="save-log"]').last
    btn.scroll_into_view_if_needed()
    pg.wait_for_timeout(250)
    btn.click()
    pg.wait_for_timeout(900)
    s1 = state()
    toast = pg.evaluate("() => { const t = document.querySelector('#toast'); return t ? { text: t.textContent, on: t.classList.contains('is-on') } : {}; }")
    print('after-empty-save', s1, toast, flush=True)
    grab(SHOT)
    check('라이브: 빈 초안은 저장되지 않는다', s1['records'] == s0['records'], '%s → %s' % (s0['records'], s1['records']))
    check('라이브: 빈 초안이면 안내 토스트', toast.get('on') and '하나만 골라' in (toast.get('text') or ''), toast)
    check('라이브: 최근 기록 건수 그대로', recent_badge() == badge0, '%s → %s' % (badge0, recent_badge()))

    pg.locator('[data-cond-band]').first.scroll_into_view_if_needed()
    pg.wait_for_timeout(200)
    pg.locator('[data-cond-band]').first.click()
    pg.wait_for_timeout(350)
    btn.scroll_into_view_if_needed()
    pg.wait_for_timeout(250)
    btn.click()
    pg.wait_for_timeout(1400)
    s2 = state()
    check('라이브: 값을 하나 고르면 정상 저장', s2['records'] == s0['records'] + 1, '%s → %s' % (s0['records'], s2['records']))
    check('라이브: 최근 기록 건수 1 증가', recent_badge() != badge0, '%s → %s' % (badge0, recent_badge()))

    # ---------- 2) 서랍 바로가기 (네 탭) ----------
    for tab in ['log', 'community', 'coach', 'my']:
        pg.tap('[data-tab="%s"]' % tab)
        pg.wait_for_timeout(800)
        pg.tap('#hdrChat')
        pg.wait_for_timeout(600)
        has = pg.evaluate("() => !!document.querySelector('[data-goto-match-in]')")
        if not has:
            check('라이브 [%s]: 서랍에 바로가기' % tab, False, '')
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
                   onLabel: on ? on.textContent.trim() : '' }; }""")
        print(tab, '→', r, sub, flush=True)
        check('라이브 [%s]: 서랍이 닫힌다' % tab, r['chatOpen'] is False and sub['dmHidden'], r)
        check('라이브 [%s]: 매칭 탭으로 이동' % tab, r['tab'] == 'matching' and r['view'] == 'matching', r)
        check('라이브 [%s]: 받은 요청 서브탭 선택' % tab, r['matchTab'] == 'in' and sub['recvOn'], sub)
        check('라이브 [%s]: hash = #/matching' % tab, r['hash'] == '#/matching', r)
        check('라이브 [%s]: 받은 요청 카드가 보인다' % tab, '콕집사' in pg.inner_text('main'), '')
        if tab == 'log':
            grab(SHOT.replace('check', 'drawer-shortcut'))

    # ---------- 3) 서랍 X · 뒤로 가기 회귀 ----------
    pg.tap('[data-tab="log"]')
    pg.wait_for_timeout(700)
    pg.tap('#hdrChat')
    pg.wait_for_timeout(600)
    pg.locator('#dm [data-dm-close]').first.click()
    pg.wait_for_timeout(600)
    x = state()
    check('라이브: 서랍 X는 서랍만 닫는다', x['chatOpen'] is False and x['tab'] == 'log', x)

    pg.tap('#hdrChat')
    pg.wait_for_timeout(600)
    pg.evaluate("() => window.history.back()")
    pg.wait_for_timeout(800)
    x2 = state()
    check('라이브: 뒤로 가기는 서랍만 닫는다', x2['chatOpen'] is False, x2)

    check('라이브: 가로 넘침 0', overflow() == 0, overflow())
    check('라이브: 콘솔 오류 0', len(errors) == 0, errors[:5])
    check('라이브: 페이지 오류 0', len(page_errors) == 0, page_errors[:5])
    live_bad = [(st, u) for (st, u) in upstream if st >= 400]
    check('라이브: 네트워크 4xx/5xx 0', len(http_errors) == 0 and len(live_bad) == 0,
          'browser=%s live=%s' % (http_errors[:3], live_bad[:5]))
    check('라이브: 받은 파일 전부 200', all(st == 200 for (st, u) in upstream) and len(upstream) > 5,
          '%d건 · %s' % (len(upstream), sorted(set(st for st, u in upstream))))

    ctx.close()
    b.close()

passed = sum(1 for c in checks if c['ok'])
report = {'url': URL, 'origin': ORIGIN, 'upstream': upstream, 'checks': checks, 'passed': passed, 'total': len(checks),
          'console_errors': errors, 'page_errors': page_errors, 'http_errors': http_errors}
with open(os.path.join(OUT, 'live-v1131-report.json'), 'w', encoding='utf-8') as f:
    json.dump(report, f, ensure_ascii=False, indent=2)
print('\n%d/%d 통과 / 콘솔 %d / 페이지 %d / 네트워크 %d' % (passed, len(checks), len(errors), len(page_errors), len(http_errors)), flush=True)
raise SystemExit(0 if passed == len(checks) else 1)
