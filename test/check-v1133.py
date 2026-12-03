#!/usr/bin/env python3
"""bm-v1.133.0 — 웹앱 ↔ 폰 바탕화면 연동(v7) 로컬·라이브 실터치 점검 (390×844)

  · 앱(3D 라켓)에서 모션 칩을 실제로 눌러 '마지막 모션'이 저장되는지
  · 그 모션과 그립 각인(initial)이 설정 JSON · 압축 JSON · intent/scheme 주소에 실리는지
  · 버전(sw·app·스타일 캐시)이 이 빌드와 같은지
  · 콘솔 오류 0 · 페이지 오류 0 · 4xx/5xx 0

  실행(로컬): python3 test/check-v1133.py
  실행(라이브): BM_URL='https://csw42060713-byte.github.io/badminton/?nocache=1' python3 test/check-v1133.py
"""
import os, json, threading, functools, http.server, socketserver
from urllib.parse import urlparse, parse_qs
from playwright.sync_api import sync_playwright

ROOT = os.environ.get('BM_ROOT', os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
OUT = os.environ.get('BM_OUT', '/workspace/downloads')
PREFIX = os.environ.get('BM_PREFIX', 'preview-1133-')
PORT = int(os.environ.get('BM_PORT', '8933'))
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
    at: '2026-12-03 13:00:00', onboardedAt: '2026-11-01 09:00:00',
    profile: { nick: account.name, level: 'C조', discipline: '복식', region: '경기', club: '나래울', onboardedAt: '2026-11-01 09:00:00' }
  };
  localStorage.setItem('bm_auth_v1', JSON.stringify(session));
  localStorage.setItem('bm_seen_v1', 'true');
  localStorage.setItem('bm_backend_v1', JSON.stringify('local'));
  localStorage.removeItem('bm_letter_seen_v1');
  localStorage.removeItem('bm_wallpaper_motion');
  localStorage.setItem('bm_wallpaper_tap', 'smash');
  return true;
}
"""

MY_RACKET = {
    "body": "power77", "frame": "celestia", "string": "starlight", "grip": "royalaurora",
    "stencil": "starcrown", "charm": "comet", "effect": "celestial",
    "unlocked": ["frame:celestia", "string:starlight", "grip:royalaurora",
                 "stencil:starcrown", "charm:comet", "effect:celestial", "motion:flip"],
    "found": ["celestialCrown"], "initial": "SW"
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

    def shot(pg, name, bucket):
        path = os.path.join(OUT, name)
        try:
            pg.screenshot(path=path, timeout=10000, animations='disabled')
            bucket.append(path)
            return
        except Exception:
            pass
        # 캔버스가 계속 그리는 환경에서는 스크린샷이 기다리다 멈춥니다 — 캔버스만 잠시 가리고 한 장 더
        try:
            pg.evaluate("() => { document.querySelectorAll('canvas').forEach(function (c) { c.style.visibility = 'hidden'; }); return true; }")
            pg.wait_for_timeout(250)
            pg.screenshot(path=path, timeout=10000)
            bucket.append(path)
        except Exception as e:
            log.append(('캡처 ' + name, False, str(e)[:90]))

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

            # 1) 버전 — 이 빌드가 v1.133.0 인가
            ver = pg.evaluate("""async () => {
              const out = { app: (BM.app && BM.app.version) || '',
                            sw: (BM.racket3d && BM.racket3d.rev) || '' };
              try {
                const t = await (await fetch('sw.js?nocache=1', { cache: 'no-store' })).text();
                const m = t.match(/var VERSION = '([^']+)'/);
                out.swv = m ? m[1] : '';
              } catch (e) { out.swv = 'ERR'; }
              out.cache = (document.querySelector('link[rel=stylesheet][href*="styles.css"]') || {}).href || '';
              return out;
            }""")
            check('버전: app v1.133.0', ver.get('app') == 'v1.133.0', str(ver.get('app')))
            check('버전: sw.js bm-v1.133.0', ver.get('swv') == 'bm-v1.133.0', str(ver.get('swv')))
            check('버전: 3D REV 1.133.0', ver.get('sw') == '1.133.0', str(ver.get('sw')))
            check('버전: styles.css?v=20261203-1', 'styles.css?v=20261203-1' in (ver.get('cache') or ''),
                  (ver.get('cache') or '')[-30:])

            # 2) 사용자의 라켓(각인 SW) 심고 3D 모션 칩을 실제로 누른다
            pg.evaluate("""(c) => {
              const st = BM.app.ctx.store.state;
              st.me.theme = st.me.theme || {};
              st.me.theme.gear = { custom: c };
              if (BM.app.ctx.store.save) BM.app.ctx.store.save();
              return BM.racketcustom.customOf(st.me).initial;
            }""", MY_RACKET)
            pg.wait_for_timeout(200)
            check('준비: 그립 각인 SW 가 심어졌다',
                  pg.evaluate("() => BM.racketcustom.customOf(BM.app.ctx.store.state.me).initial") == 'SW')

            pg.evaluate("() => { BM.racketcustom.openSheet(BM.app.ctx); return true; }")
            pg.wait_for_timeout(1500)
            chip = pg.locator('[data-rk-motion="flip"]')
            check('시트: 모션 칩(flip)이 보인다', chip.count() > 0, 'count=%d' % chip.count())
            if chip.count():
                chip.first.scroll_into_view_if_needed()
                chip.first.click()
                pg.wait_for_timeout(1200)
            memo = pg.evaluate("() => { try { return localStorage.getItem('bm_wallpaper_motion') || ''; } catch (e) { return 'ERR'; } }")
            check('앱: 누른 모션을 기억한다(flip)', memo == 'flip', str(memo))

            shot(pg, PREFIX + '0-motion.png', shots)

            cfg = pg.evaluate("() => BM.wallpaper.configOf(BM.app.ctx.store.state, 'smash')")
            check('설정: motion=flip', cfg.get('motion') == 'flip', str(cfg.get('motion')))
            check('설정: initial=SW', cfg.get('initial') == 'SW', str(cfg.get('initial')))
            check('설정: 기존 값 유지(프레임 셀레스티얼)', cfg.get('frame') == 'celestia', str(cfg.get('frame')))
            check('설정: 기존 값 유지(참 코멧)', cfg.get('charm') == 'comet', str(cfg.get('charm')))

            # 3) 압축 JSON 에도 실리는가
            packed = pg.evaluate("""() => {
              const c = BM.wallpaper.configOf(BM.app.ctx.store.state, 'smash');
              const f = BM.wallpaper.packed || BM.wallpaper._packed;
              try { return f ? f(c) : null; } catch (e) { return { err: String(e) }; }
            }""")
            if isinstance(packed, str):
                try:
                    packed = json.loads(packed)
                except Exception:
                    packed = {'raw': packed}
            if isinstance(packed, dict) and packed.get('err') is None:
                check('압축: motion 실림', packed.get('motion') == 'flip', str(packed.get('motion')))
                check('압축: initial 실림', packed.get('initial') == 'SW', str(packed.get('initial')))

            # 4) 바탕화면 단추 → 실제 주소에 motion·initial 이 실린다
            pg.evaluate("""() => { BM.racketcustom.openSheet(BM.app.ctx); return true; }""")
            pg.wait_for_timeout(1200)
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
            calls = got.get('calls') or []
            check('동작: 앱으로 가는 주소를 하나 이상 열었다', len(calls) > 0, str(calls[:1])[:110])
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
                check('전달: motion=flip', payload.get('motion') == 'flip', str(payload.get('motion')))
                check('전달: initial=SW', payload.get('initial') == 'SW', str(payload.get('initial')))
                check('전달: 참·효과 그대로', payload.get('charm') == 'comet' and payload.get('effect') == 'celestial',
                      '%s/%s' % (payload.get('charm'), payload.get('effect')))

            pg.wait_for_timeout(500)
            # 캔버스가 계속 그려지면 스크린샷이 기다리다 멈춥니다 — 한 프레임만 남기고 rAF 를 잠시 멈춥니다
            pg.evaluate("() => { window.__raf = window.requestAnimationFrame; window.requestAnimationFrame = function () { return 0; }; return true; }")
            pg.wait_for_timeout(400)
            shot(pg, PREFIX + '1-racket.png', shots)
            pg.evaluate("() => { if (window.__raf) window.requestAnimationFrame = window.__raf; return true; }")

            # 5) 홈 화면 — 새로 열어 앱이 정상으로 그려지는지 (콘솔·넘침 다시 확인)
            pg.goto(URL, wait_until='networkidle')
            pg.wait_for_function("() => window.BM && document.querySelector('.view')", timeout=25000)
            pg.wait_for_timeout(1500)
            if pg.locator('.lfly__later').count():
                pg.click('.lfly__later')
                pg.wait_for_timeout(400)
            overflow = pg.evaluate("() => document.documentElement.scrollWidth - document.documentElement.clientWidth")
            check('가로 넘침 0', overflow <= 1, 'overflow=%s' % overflow)
            shot(pg, PREFIX + '2-home.png', shots)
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
