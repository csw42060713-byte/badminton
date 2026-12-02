#!/usr/bin/env python3
"""bm-v1.125.0 폰 바탕화면 연결 수정 — 390×844 실터치 점검 + 캡처

  · ① 일반 모바일 브라우저(안드로이드 UA): '폰 바탕화면으로 설정하기' → intent:// 먼저
  · ② 앱(TWA) 안: 같은 단추 → shuttlix:// 커스텀 스킴 먼저 (자기 패키지 intent 는 커스텀 탭이 막음)
  · ③ '앱에서 바탕화면 설정 열기' → 앱 안에서는 shuttlix://wallpaper?open=settings 먼저
  · ④ 설정 JSON 압축: v·name·빈 색 제외, 주소 길이 짧아짐
  · ⑤ 웹 화면은 예전처럼 단추 1개(축소 정리 유지)

  콘솔 오류 0 · 페이지 오류 0 · 4xx/5xx 0 · 가로 넘침 0
  실행: python3 test/check-v1125-local.py
        BM_URL=https://csw42060713-byte.github.io/badminton/ python3 test/check-v1125-local.py   # 라이브
"""
import os, json, threading, functools, http.server, socketserver
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright

ROOT = os.environ.get('BM_ROOT', os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
OUT = os.environ.get('BM_OUT', '/workspace/downloads')
PREFIX = os.environ.get('BM_PREFIX', 'v1125-')
PORT = int(os.environ.get('BM_PORT', '8915'))
REMOTE = os.environ.get('BM_URL', '').strip()
URL = REMOTE or ('http://127.0.0.1:%d/index.html' % PORT)
LIVE = bool(REMOTE)

ANDROID_UA = ('Mozilla/5.0 (Linux; Android 14; SM-S918N) AppleWebKit/537.36 '
              '(KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36')

SEED_SESSION = """
(account) => {
  const session = {
    kind: 'email', email: account.email, name: account.name, token: '', source: 'local',
    at: '2026-12-02 10:00:00', onboardedAt: '2026-11-01 09:00:00',
    profile: { nick: account.name, level: 'C조', discipline: '복식', region: '경기', club: '나래울', onboardedAt: '2026-11-01 09:00:00' }
  };
  localStorage.setItem('bm_auth_v1', JSON.stringify(session));
  localStorage.setItem('bm_seen_v1', 'true');
  localStorage.setItem('bm_backend_v1', JSON.stringify('local'));
  localStorage.removeItem('bm_letter_seen_v1');
  localStorage.removeItem('bm_share_prefs_v1');
  return session;
}
"""

# 버튼을 눌렀을 때 '실제로 어디로 가려 했는지'만 적어 두고 이동은 막습니다.
SPY = """
() => {
  window.__wpCalls = [];
  window.__wpTimers = [];
  /* wallpaper.js 는 <a href> 를 만들어 .click() 합니다 — 그 href 를 적고 이동은 막습니다 */
  const proto = HTMLAnchorElement.prototype;
  proto.click = function () { window.__wpCalls.push(String(this.getAttribute('href'))); };
  const keepSetTimeout = window.setTimeout;
  window.setTimeout = function (fn, ms) {
    if (ms === 900 || ms === 1200) { window.__wpTimers.push(ms); return 0; }
    return keepSetTimeout(fn, ms);
  };
  return true;
}
"""


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


class Server(socketserver.TCPServer):
    allow_reuse_address = True


def serve():
    httpd = Server(('127.0.0.1', PORT), functools.partial(Quiet, directory=ROOT))
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    return httpd


def main():
    httpd = None if LIVE else serve()
    shots, log = [], []
    st = {'console': [], 'pageerror': [], 'http': []}

    def check(name, ok, detail=''):
        log.append((name, bool(ok), detail))
        return bool(ok)

    def wire(pg):
        def on_console(m):
            if m.type != 'error':
                return
            loc = ''
            try:
                loc = (m.location or {}).get('url', '')
            except Exception:
                pass
            if 'accounts.google.com' in loc or 'GSI_LOGGER' in m.text:
                return
            if 'intent://' in m.text or m.text.startswith('Not allowed to launch'):
                return  # 앱이 없는 점검 환경에서 정상적으로 막히는 소리
            st['console'].append((m.text[:200], loc[:90]))
        pg.on('console', on_console)
        pg.on('pageerror', lambda e: st['pageerror'].append(str(e)[:220]))

        def on_response(r):
            if r.status < 400:
                return
            if 'accounts.google.com' in r.url or 'gstatic.com' in r.url:
                return
            st['http'].append((r.status, r.url[:110]))
        pg.on('response', on_response)

    try:
        with sync_playwright() as p:
            br = p.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'])

            def new_ctx():
                return br.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2,
                                      is_mobile=True, has_touch=True, locale='ko-KR',
                                      timezone_id='Asia/Seoul', service_workers='block', color_scheme='light',
                                      user_agent=ANDROID_UA)

            def shot(pg, name):
                path = os.path.join(OUT, PREFIX + name + '.png')
                pg.screenshot(path=path)
                shots.append(path)
                return path

            def boot(pg):
                pg.goto(URL, wait_until='networkidle')
                pg.wait_for_timeout(800)
                if pg.locator('.start__guest').count():
                    pg.click('.start__guest')
                    pg.wait_for_timeout(900)
                pg.evaluate(SEED_SESSION, {'email': 'narae@example.com', 'name': '나래'})
                pg.reload()
                pg.wait_for_function("() => window.BM && document.querySelector('.view')", timeout=25000)
                pg.wait_for_timeout(2200)
                pg.evaluate("""() => {
                  const later = document.querySelector('.lfly__later');
                  if (later) later.click();
                  const el = document.getElementById('letterfly');
                  if (el && el.parentNode) el.parentNode.removeChild(el);
                  const g = document.getElementById('toast'); if (g) g.classList.remove('is-on');
                }""")
                pg.wait_for_timeout(250)

            def open_racket(pg):
                pg.evaluate("() => { const b = document.getElementById('hdrRacket'); if (b) b.click(); }")
                pg.wait_for_timeout(1900)
                return pg.evaluate("() => !!document.querySelector('#sheet.is-on')")

            def wp_state(pg):
                return pg.evaluate("""() => {
                  const sh = document.querySelector('#sheet.is-on');
                  if (!sh) return null;
                  const vis = (el) => !!el && el.getBoundingClientRect().height > 1 && getComputedStyle(el).display !== 'none';
                  const wp = sh.querySelector('.rkwp');
                  return {
                    btns: Array.from(wp.querySelectorAll('button')).filter(vis).map((b) => b.innerText.replace(/\\s+/g, ' ').trim()),
                    h: Math.round(wp.getBoundingClientRect().height)
                  };
                }""")

            def click_wp(pg, sel):
                pg.evaluate("""(s) => {
                  window.__wpCalls = [];
                  window.__wpTimers = [];
                  const b = document.querySelector('#sheet.is-on ' + s);
                  if (b) { b.scrollIntoView({ block: 'center' }); b.click(); }
                }""", sel)
                pg.wait_for_timeout(500)
                return pg.evaluate("() => ({ calls: window.__wpCalls || [], timers: window.__wpTimers || [] })")

            # ================= ① 일반 모바일 브라우저(웹) =================
            ctx = new_ctx()
            pg = ctx.new_page()
            wire(pg)
            boot(pg)
            ok_sheet = open_racket(pg)
            check('① 라켓 시트가 열린다', ok_sheet)
            state = wp_state(pg)
            check('① 웹: 바탕화면 단추가 1개만 보인다(축소 정리 유지)',
                  state and len(state['btns']) == 1 and '폰 바탕화면으로 설정하기' in state['btns'][0],
                  json.dumps(state['btns'] if state else None, ensure_ascii=False))
            pg.evaluate("""() => {
              const wp = document.querySelector('#sheet.is-on .rkwp');
              if (wp) wp.scrollIntoView({ block: 'center' });
            }""")
            pg.wait_for_timeout(400)
            shot(pg, '1-racket-web')

            pg.evaluate(SPY)
            res = click_wp(pg, '[data-rk-wallpaper="1"]')
            first = (res['calls'][0] if res['calls'] else '')
            check('① 웹: intent:// 를 누른 그 순간 먼저 연다', first.startswith('intent://wallpaper?c='), first[:120])
            check('① 웹: 앱 패키지·스킴·되돌아올 주소가 실린다',
                  ';package=io.github.csw42060713_byte.badminton' in first and ';scheme=shuttlix' in first
                  and 'S.browser_fallback_url=' in first, first[:200])

            packed = pg.evaluate("""() => {
              const st = BM.app && BM.app.ctx ? null : null;
              const c = BM.wallpaper.configOf({ }, 'both');
              return { pack: BM.wallpaper.packedJson(c), full: JSON.stringify(c) };
            }""")
            check('④ 압축: 보내는 JSON 이 원본보다 짧다', len(packed['pack']) < len(packed['full']),
                  '%d < %d' % (len(packed['pack']), len(packed['full'])))
            check('④ 압축: v·name 키를 보내지 않는다',
                  '"v":' not in packed['pack'] and '"name":' not in packed['pack'], packed['pack'][:160])
            check('④ 압축: 인텐트 주소가 1,000자 미만', len(first) < 1000, '%d자' % len(first))

            over = pg.evaluate("""() => {
              const bad = [];
              document.querySelectorAll('.view *').forEach((el) => {
                const r = el.getBoundingClientRect();
                if (r.width && r.right > window.innerWidth + 1) bad.push(el.className + ':' + Math.round(r.right));
              });
              return bad.slice(0, 6);
            }""")
            check('가로 넘침 없음', not over, json.dumps(over, ensure_ascii=False)[:200])
            pg.evaluate("""() => { const x = document.querySelector('#sheet.is-on .sheet__head [data-close]'); if (x) x.click(); }""")
            pg.wait_for_timeout(500)
            ctx.close()

            # ================= ② 앱(TWA) 안 =================
            ctx2 = new_ctx()
            pg2 = ctx2.new_page()
            wire(pg2)
            boot(pg2)
            # TWA 처럼 보이게 referrer 를 android-app:// 로 (실제 TWA 가 남기는 값과 같습니다)
            pg2.evaluate("""() => {
              Object.defineProperty(document, 'referrer', {
                configurable: true, get: () => 'android-app://io.github.csw42060713_byte.badminton/'
              });
              return BM.wallpaper.appEnv();
            }""")
            check('② TWA 로 인식된다(appEnv)', pg2.evaluate("() => BM.wallpaper.appEnv()") is True)
            open_racket(pg2)
            state2 = wp_state(pg2)
            check('② 앱 안: 단추가 전부 보인다(터치 칩·다시 고르기·설정 열기)',
                  state2 and len(state2['btns']) >= 3
                  and any('잠금' in b for b in state2['btns'])
                  and any('설정 열기' in b for b in state2['btns']),
                  json.dumps(state2['btns'] if state2 else None, ensure_ascii=False))
            pg2.evaluate("""() => {
              const wp = document.querySelector('#sheet.is-on .rkwp');
              if (wp) wp.scrollIntoView({ block: 'center' });
            }""")
            pg2.wait_for_timeout(400)
            shot(pg2, '2-racket-app')

            pg2.evaluate(SPY)
            res2 = click_wp(pg2, '[data-rk-wallpaper="1"]')
            first2 = (res2['calls'][0] if res2['calls'] else '')
            check('② 앱 안: shuttlix:// 커스텀 스킴을 먼저 연다', first2.startswith('shuttlix://wallpaper?c='), first2[:120])
            check('② 앱 안: intent:// 를 먼저 부르지 않는다', 'intent://' not in first2, first2[:160])
            check('② 앱 안: 0.9초 뒤 intent:// 재시도가 걸린다', 900 in (res2['timers'] or []), str(res2['timers']))

            res3 = click_wp(pg2, '[data-rk-wallpaper-settings="1"]')
            first3 = (res3['calls'][0] if res3['calls'] else '')
            check('③ 앱 안 설정 열기: shuttlix://…?open=settings 를 먼저', first3.startswith('shuttlix://wallpaper?open=settings'), first3[:120])
            shot(pg2, '2-racket-app-settings')

            pg2.evaluate("""() => { const x = document.querySelector('#sheet.is-on .sheet__head [data-close]'); if (x) x.click(); }""")
            pg2.wait_for_timeout(400)
            ctx2.close()
            br.close()
    finally:
        if httpd:
            httpd.shutdown()

    print()
    bad = 0
    for name, ok, detail in log:
        print(('  ✓ ' if ok else '  ✗ ') + name + (('  · ' + str(detail)) if (detail and not ok) else ''))
        if not ok:
            bad += 1
    print()
    print('콘솔 오류 %d · 페이지 오류 %d · 4xx/5xx %d' % (len(st['console']), len(st['pageerror']), len(st['http'])))
    for c in st['console'][:6]:
        print('   console:', c)
    for e in st['pageerror'][:6]:
        print('   pageerror:', e)
    for h in st['http'][:6]:
        print('   http:', h)
    print('캡처:', ', '.join(shots))
    ok_all = bad == 0 and not st['console'] and not st['pageerror'] and not st['http']
    print('\n%s — 확인 %d/%d · 390×844 · %s' % ('✅ 통과' if ok_all else '❌ 실패',
                                                len(log) - bad, len(log), '라이브' if LIVE else '로컬'))
    return 0 if ok_all else 1


if __name__ == '__main__':
    raise SystemExit(main())
