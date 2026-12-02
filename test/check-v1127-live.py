#!/usr/bin/env python3
"""bm-v1.127.0 — 라이브 실터치 점검 (참·왕관·오라가 설정에 실려 나가는지)

  · 사용자의 실제 라켓(셀레스티얼 오팔 · 스타라이트 · 로열 오로라 · 스타 크라운 ·
    프리즘 코멧 참 · 셀레스티얼 효과)을 심고 '폰 바탕화면으로 설정하기'를 실제로 누릅니다.
  · 앱으로 가려 한 주소(intent://·shuttlix://)를 가로채 JSON 을 풀어
    charm·charmColor·effect·tapAction 이 그대로 실렸는지 확인합니다.
  · wp.html(앱 링크 릴레이)이 열리고 셔틀릭스 스킴을 시도하는지도 확인합니다.

  실행: LD_LIBRARY_PATH=/workspace/work/pwlibs/usr/lib/x86_64-linux-gnu:/workspace/work/pwlibs/lib/x86_64-linux-gnu \
        BM_URL=https://csw42060713-byte.github.io/badminton/ python3 test/check-v1127-live.py
"""
import os, json, threading, functools, http.server, socketserver
from urllib.parse import urlparse, parse_qs, unquote
from playwright.sync_api import sync_playwright

ROOT = os.environ.get('BM_ROOT', os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
OUT = os.environ.get('BM_OUT', '/workspace/downloads')
PREFIX = os.environ.get('BM_PREFIX', 'v1127-')
PORT = int(os.environ.get('BM_PORT', '8927'))
REMOTE = os.environ.get('BM_URL', '').strip()
URL = REMOTE or ('http://127.0.0.1:%d/index.html' % PORT)
LIVE = bool(REMOTE)
BASE = URL.rsplit('/', 1)[0] + '/'

ANDROID_UA = ('Mozilla/5.0 (Linux; Android 14; SM-S918N) AppleWebKit/537.36 '
              '(KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36')

SEED = """
(account) => {
  const session = {
    kind: 'email', email: account.email, name: account.name, token: '', source: 'local',
    at: '2026-12-02 12:00:00', onboardedAt: '2026-11-01 09:00:00',
    profile: { nick: account.name, level: 'C조', discipline: '복식', region: '경기', club: '나래울', onboardedAt: '2026-11-01 09:00:00' }
  };
  localStorage.setItem('bm_auth_v1', JSON.stringify(session));
  localStorage.setItem('bm_seen_v1', 'true');
  localStorage.setItem('bm_backend_v1', JSON.stringify('local'));
  localStorage.removeItem('bm_letter_seen_v1');
  localStorage.setItem('bm_wallpaper_tap', 'smash');
  return true;
}
"""

SPY = """
() => {
  window.__wpCalls = [];
  const proto = HTMLAnchorElement.prototype;
  const orig = proto.click;
  proto.click = function () {
    try { window.__wpCalls.push(String(this.getAttribute('href'))); } catch (e) {}
    /* 실제 이동은 하지 않습니다(점검 환경) */
  };
  window.__spy = true;
  return window.__wpCalls.length;
}
"""

MY_RACKET = {
    "body": "power77", "frame": "celestia", "string": "starlight", "grip": "royalaurora",
    "stencil": "starcrown", "charm": "comet", "effect": "celestial",
    "unlocked": ["frame:celestia", "string:starlight", "grip:royalaurora",
                 "stencil:starcrown", "charm:comet", "effect:celestial"],
    "found": ["celestialCrown"], "initial": ""
}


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
    log, shots = [], []
    st = {'console': [], 'pageerror': [], 'http': []}

    def check(name, ok, detail=''):
        log.append((name, bool(ok), detail))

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
                return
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
            ctx = br.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2,
                                 is_mobile=True, has_touch=True, locale='ko-KR',
                                 timezone_id='Asia/Seoul', service_workers='block',
                                 color_scheme='light', user_agent=ANDROID_UA)
            pg = ctx.new_page()
            wire(pg)
            pg.goto(URL, wait_until='networkidle')
            pg.wait_for_timeout(900)
            if pg.locator('.start__guest').count():
                pg.click('.start__guest')
                pg.wait_for_timeout(900)
            pg.evaluate(SEED, {'email': 'narae@example.com', 'name': '나래'})
            pg.reload()
            pg.wait_for_function("() => window.BM && document.querySelector('.view')", timeout=25000)
            pg.wait_for_timeout(1800)
            if pg.locator('.lfly__later').count():
                pg.click('.lfly__later')
                pg.wait_for_timeout(400)

            # 사용자의 실제 라켓을 심습니다
            pg.evaluate("""(c) => {
              const st = BM.app.ctx.store.state;
              st.me.theme = st.me.theme || {};
              st.me.theme.gear = { custom: c };
              if (BM.app.ctx.store.save) BM.app.ctx.store.save();
              return BM.racketcustom.customOf(st.me).charm;
            }""", MY_RACKET)
            pg.wait_for_timeout(200)

            cfg = pg.evaluate("""() => BM.wallpaper.configOf(BM.app.ctx.store.state, 'smash')""")
            check('설정: 프레임 셀레스티얼', cfg.get('frame') == 'celestia', str(cfg.get('frame')))
            check('설정: 참 프리즘 코멧', cfg.get('charm') == 'comet', str(cfg.get('charm')))
            check('설정: 참 색', (cfg.get('charmColor') or '').lower() == '#bfe3ff', str(cfg.get('charmColor')))
            check('설정: 효과 셀레스티얼', cfg.get('effect') == 'celestial', str(cfg.get('effect')))
            check('설정: 터치 동작 스매시', cfg.get('tapAction') == 'smash', str(cfg.get('tapAction')))

            # 라켓 시트를 열고, 실제 단추를 눌러 앱으로 가려는 주소를 그대로 받아 봅니다
            pg.evaluate("""() => { BM.racketcustom.openSheet(BM.app.ctx); return true; }""")
            pg.wait_for_timeout(1300)
            btn = pg.locator('[data-rk-wallpaper]')
            check('시트: 바탕화면 단추가 보인다', btn.count() > 0, 'count=%d' % btn.count())

            got = pg.evaluate("""() => {
              window.__c = [];
              const orig = HTMLAnchorElement.prototype.click;
              HTMLAnchorElement.prototype.click = function () { window.__c.push(String(this.getAttribute('href'))); };
              const el = document.querySelector('[data-rk-wallpaper]');
              if (el) el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
              HTMLAnchorElement.prototype.click = orig;
              return { clicked: !!el, calls: window.__c };
            }""")
            check('동작: 단추를 누르면 앱으로 넘긴다', bool(got.get('clicked')), '')
            calls = got.get('calls') or []
            check('동작: 앱으로 가는 주소를 하나 이상 열었다', len(calls) > 0, str(calls[:1])[:110])

            pg.wait_for_timeout(700)
            pg.screenshot(path=os.path.join(OUT, PREFIX + '1-racket-web.png'))
            shots.append(os.path.join(OUT, PREFIX + '1-racket-web.png'))

            payload = None
            for href in calls:
                if 'c=' in href:
                    try:
                        q = parse_qs(urlparse(href).query)
                        if 'c' in q:
                            payload = json.loads(q['c'][0])
                            break
                    except Exception:
                        continue
            check('동작: 설정 JSON 을 풀었다', payload is not None, '')
            if payload:
                check('전달: 참이 실렸다', payload.get('charm') == 'comet', str(payload.get('charm')))
                check('전달: 참 색이 실렸다', (payload.get('charmColor') or '').lower() == '#bfe3ff', str(payload.get('charmColor')))
                check('전달: 스텐실 스타 크라운', payload.get('stencil') == 'starcrown', str(payload.get('stencil')))
                check('전달: 그립 로열 오로라', payload.get('grip') == 'royalaurora', str(payload.get('grip')))
                check('전달: 효과 셀레스티얼', payload.get('effect') == 'celestial', str(payload.get('effect')))
                check('전달: 터치 스매시', payload.get('tapAction') == 'smash', str(payload.get('tapAction')))

            # 앱 링크 릴레이 페이지 — 열리고 셔틀릭스 스킴을 시도하는가
            pg2 = ctx.new_page()
            wire(pg2)
            q = pg2.evaluate("""() => 1""")  # noop
            relay = BASE + 'wp.html?tap=smash&c=' + json.dumps({'charm': 'comet'}, ensure_ascii=False)
            from urllib.parse import quote
            relay = BASE + 'wp.html?tap=smash&c=' + quote(json.dumps({'charm': 'comet'}, ensure_ascii=False))
            pg2.goto(relay, wait_until='networkidle')
            pg2.wait_for_timeout(1500)
            txt = pg2.inner_text('body')
            check('릴레이: 안내 화면이 뜬다', ('바탕화면' in txt and '셔틀릭스' in txt), txt[:60].replace('\n', ' '))
            href = pg2.get_attribute('#go', 'href') or ''
            check('릴레이: 셔틀릭스 스킴이 실린다', href.startswith('shuttlix://wallpaper'), href[:60])
            pg2.screenshot(path=os.path.join(OUT, PREFIX + '3-wp-relay.png'))
            shots.append(os.path.join(OUT, PREFIX + '3-wp-relay.png'))
            pg2.close()
    finally:
        if httpd:
            httpd.shutdown()

    print()
    bad = 0
    for name, ok, detail in log:
        print(('  ✓ ' if ok else '  ✗ ') + name + (('  ' + detail) if detail else ''))
        if not ok:
            bad += 1
    print('\n콘솔 오류 %d · 페이지 오류 %d · 4xx/5xx %d' % (len(st['console']), len(st['pageerror']), len(st['http'])))
    for c in st['console'][:5]:
        print('   console:', c)
    for e in st['pageerror'][:5]:
        print('   error:', e)
    for h in st['http'][:5]:
        print('   http:', h)
    print('캡처:', ', '.join(shots))
    print(('\n✅ 통과 — 확인 %d/%d · 390×844 · %s' % (len(log) - bad, len(log), '라이브' if LIVE else '로컬'))
          if bad == 0 else ('\n❌ 실패 %d건' % bad))
    raise SystemExit(0 if bad == 0 else 1)


if __name__ == '__main__':
    main()
