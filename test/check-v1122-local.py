#!/usr/bin/env python3
"""bm-v1.122.0 — 웹앱 → 바탕화면 APK 연결(intent://) 로컬 실조작 점검 (390×844).

  실행(저장소 루트에서):  python3 test/check-v1122-local.py
  · 저장소를 http://127.0.0.1:8899 로 잠깐 열고(이 스크립트 안에서만) 크로미움으로 실제 앱을 씁니다.
  · 안드로이드 폰(UA)으로 열어 실제와 같은 길(안드로이드 분기)을 탑니다.
  · 확인: MY → 내 라켓 → 🎨 커스텀 라켓 시트의 바탕화면 카드
          → '📱 폰 바탕화면으로 설정하기' 가 **누른 순간 동기로** intent:// 를 연다
          → '잠금·홈 다시 고르기' 는 choose=1, '앱에서 설정 열기' 는 open=settings
          → intent 조각에 S.browser_fallback_url(지금 화면 + ?wp=needapp) 이 들어 있다
          → 1.2초 재시도(커스텀 스킴)가 걸린다 · 화면이 넘어가지 않는다(href: intent: 그대로)
          → ?wp=needapp 로 돌아오면 한 번 안내하고 주소를 지운다
          + 콘솔 오류 0 · 페이지 오류 0 · 4xx 0 · 가로 넘침 0 · 44px 미만 터치 0
  · 캡처: /workspace/downloads/v1122_wp_*.png
"""
import json, os, threading, functools, http.server, socketserver

from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.environ.get('BM_OUT', '/workspace/downloads')
PORT = int(os.environ.get('BM_PORT', '8899'))
URL = 'http://127.0.0.1:%d/index.html' % PORT

ANDROID_UA = ('Mozilla/5.0 (Linux; Android 14; SM-S918N) AppleWebKit/537.36 '
              '(KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36')

# intent:// 로 가는 <a> 클릭은 기록만 하고 실제 이동은 막습니다(점검용).
# 1.2초 재시도(커스텀 스킴)도 기록만 하고 막습니다 — 실제 기기에서는 앱이 떠서 화면이 숨겨집니다.
INIT = r"""
(function () {
  window.__wpIntents = [];
  const origClick = HTMLAnchorElement.prototype.click;
  HTMLAnchorElement.prototype.click = function () {
    const href = this.getAttribute('href') || '';
    if (href.indexOf('intent:') === 0) {
      window.__wpIntents.push({ href: href, at: performance.now(), visible: document.visibilityState });
      return;
    }
    return origClick.apply(this, arguments);
  };
  const origST = window.setTimeout;
  window.__wpRetries = 0;
  window.setTimeout = function (fn, ms) {
    if (window.__wpCapture && ms === 1200) { window.__wpRetries += 1; return 0; }
    return origST.apply(window, arguments);
  };
})();
"""

OVERFLOW_JS = r"""() => {
  const d = document.documentElement;
  const over = [];
  document.querySelectorAll('#sheet *, .view *').forEach((el) => {
    const r = el.getBoundingClientRect();
    if (r.width < 2 || r.height < 2) return;
    if (r.right > d.clientWidth + 1.5 || r.left < -1.5) {
      over.push({ cls: (el.className || '').toString().slice(0, 30), l: Math.round(r.left), r: Math.round(r.right) });
    }
  });
  return { docW: d.clientWidth, scrollW: d.scrollWidth, over: over.slice(0, 8) };
}
"""

SMALL_JS = r"""() => {
  const out = [];
  const root = document.querySelector('#sheet.is-on') || document.body;
  root.querySelectorAll('button, [role=button], a').forEach((el) => {
    const r = el.getBoundingClientRect();
    const cs = getComputedStyle(el);
    if (r.width < 1 || r.height < 1 || cs.visibility === 'hidden' || cs.display === 'none' || +cs.opacity === 0) return;
    let ex = 0;
    try {
      const af = getComputedStyle(el, '::after');
      const inset = parseFloat((af.inset || '0').split(' ')[0]) || 0;
      if (af.content && af.content !== 'none' && inset < 0) ex = -inset * 2;
    } catch (e) {}
    const h = r.height + ex, w = r.width + ex;
    if (h < 43.5 || w < 43.5) {
      out.push({ lbl: (el.getAttribute('aria-label') || el.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 24),
                 cls: (el.className || '').toString().slice(0, 34), w: Math.round(w), h: Math.round(h) });
    }
  });
  return out;
}
"""

SEED_SESSION = """
(account) => {
  const session = {
    kind: 'email', email: account.email, name: account.name, token: '', source: 'local',
    at: '2026-11-21 08:30:00', onboardedAt: '2026-11-01 09:00:00',
    profile: { nick: account.name, level: 'C조', discipline: '복식', region: '경기', club: '나래울', onboardedAt: '2026-11-01 09:00:00' }
  };
  localStorage.setItem('bm_auth_v1', JSON.stringify(session));
  localStorage.setItem('bm_seen_v1', 'true');
  localStorage.setItem('bm_backend_v1', JSON.stringify('local'));
  localStorage.removeItem('bm_letter_seen_v1');
  return session;
}
"""

SEED_ROWS = """
() => {
  const session = BM.auth.session();
  const me = BM.auth.meKeyFor(session);
  const rowsKey = BM.auth.rowsKeyFor(session);
  const col = BM.domain.COL;
  const rows = BM.fixtures.demo().map((r) => {
    const copy = r.slice();
    ['사용자ID', '대상', '팀'].forEach((name) => {
      const i = col[name];
      if (i != null && copy[i] === 'demo_me') copy[i] = me;
    });
    const ti = col['대상'];
    if (ti != null && copy[0] != null) {
      if (String(copy[ti]) === 'th_night') copy[ti] = 'th_def';
      if (copy[col['사용자ID']] === me) {
        try {
          const deco = JSON.parse(copy[col['꾸미기']] || '{}');
          if (deco && deco.theme) { deco.theme = 'th_def'; copy[col['꾸미기']] = JSON.stringify(deco); }
        } catch (e) {}
      }
    }
    return copy;
  });
  localStorage.setItem(rowsKey, JSON.stringify(rows));
  return { me, count: rows.length };
}
"""


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


class Server(socketserver.TCPServer):
    allow_reuse_address = True


def serve():
    handler = functools.partial(Quiet, directory=ROOT)
    httpd = Server(('127.0.0.1', PORT), handler)
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    return httpd


def main():
    httpd = serve()
    shots, log = [], []
    st = {'console': [], 'pageerror': [], 'http': [], 'overflow': [], 'small': []}

    def check(name, ok, detail=''):
        log.append((name, bool(ok), detail))
        return bool(ok)

    try:
        with sync_playwright() as p:
            br = p.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
            ctx = br.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2,
                                 user_agent=ANDROID_UA, is_mobile=True, has_touch=True, locale='ko-KR',
                                 timezone_id='Asia/Seoul', service_workers='block')
            ctx.add_init_script(INIT)
            pg = ctx.new_page()

            def _console(m):
                if m.type != 'error':
                    return
                try:
                    loc = (m.location or {}).get('url', '')
                except Exception:
                    loc = ''
                if 'accounts.google.com' in loc or 'GSI_LOGGER' in m.text:
                    return
                st['console'].append((m.text[:200], loc[:90]))

            pg.on('console', _console)
            pg.on('pageerror', lambda e: st['pageerror'].append(str(e)[:220]))
            pg.on('response', lambda r: st['http'].append((r.status, r.url[:110]))
                  if r.status in (400, 401, 404, 500) else None)

            def shot(name):
                path = os.path.join(OUT, 'v1122_wp_' + name + '.png')
                pg.screenshot(path=path)
                shots.append(path)
                return path

            def wait_app():
                pg.wait_for_function("() => window.BM && document.querySelector('.view')", timeout=20000)
                pg.wait_for_timeout(2400)
                # 점검용 기록에 대기 요청이 있어 편지지 연출이 뜹니다 — 이 점검과 무관하니 닫습니다
                pg.evaluate("""() => {
                  const el = document.getElementById('letterfly');
                  const later = document.querySelector('.lfly__later');
                  if (later) later.click();
                  if (el && el.parentNode) el.parentNode.removeChild(el);
                }""")
                pg.wait_for_timeout(300)

            def kill_sheets():
                for _ in range(4):
                    if pg.locator('#sheet.is-on').count():
                        try:
                            pg.locator('#sheet .sheet__head [data-close]').first.click(timeout=1200)
                        except Exception:
                            pg.keyboard.press('Escape')
                    pg.wait_for_timeout(200)

            # ---------- 0. 앱 열기 · 점검용 계정/기록 ----------
            pg.goto(URL, wait_until='networkidle')
            pg.wait_for_timeout(900)
            if pg.locator('.start__guest').count():
                pg.click('.start__guest')
                pg.wait_for_timeout(1200)
            pg.evaluate(SEED_SESSION, {'email': 'narae@example.com', 'name': '나래'})
            pg.reload()
            wait_app()
            pg.add_script_tag(url='test/fixtures.js')
            pg.evaluate(SEED_ROWS)
            pg.reload()
            wait_app()
            kill_sheets()
            check('앱 버전 v1.122.0', pg.evaluate("() => (BM.app && BM.app.version) || ''") == 'v1.122.0',
                  pg.evaluate("() => (BM.app && BM.app.version) || ''"))
            check('안드로이드로 인식(실기기와 같은 길)',
                  pg.evaluate("() => BM.wallpaper.isAndroid()"))

            # ---------- 1. MY → 내 라켓 → 커스텀 라켓 시트 ----------
            pg.tap('[data-tab="my"]')
            pg.wait_for_timeout(700)
            pg.evaluate("""() => {
              const b = document.querySelector('[data-act="gear-sheet"], [data-act="gear-add"]');
              if (b) b.click();
            }""")
            pg.wait_for_timeout(900)
            pg.evaluate("""() => {
              const b = document.querySelector('[data-act="racket-sheet"]');
              if (!b) return;
              b.click();
            }""")
            pg.wait_for_timeout(1600)
            got = pg.evaluate("""() => {
              const card = document.querySelector('.rkwp');
              if (!card) return null;
              card.scrollIntoView({ block: 'center' });
              return {
                chips: Array.from(card.querySelectorAll('[data-rk-tap]')).map((c) => c.getAttribute('data-rk-tap')),
                on: (card.querySelector('[data-rk-tap].is-on') || {}).getAttribute
                      ? card.querySelector('[data-rk-tap].is-on').getAttribute('data-rk-tap') : '',
                apply: !!card.querySelector('[data-rk-wallpaper="1"]'),
                choose: !!card.querySelector('[data-rk-wallpaper-choose="1"]'),
                settings: !!card.querySelector('[data-rk-wallpaper-settings="1"]'),
                hint: (card.querySelector('.rkwp__hint') || {}).textContent || '',
                text: card.innerText.replace(/\\s+/g, ' ').slice(0, 200)
              };
            }""")
            pg.wait_for_timeout(300)
            shot('card')
            check('바탕화면 카드: 버튼 3개(설정·다시 고르기·앱 설정)',
                  bool(got) and got['apply'] and got['choose'] and got['settings'], json.dumps(got, ensure_ascii=False)[:200] if got else 'no card')
            check('바탕화면 카드: 터치 동작 칩 3개', bool(got) and got['chips'] == ['smash', 'spin', 'both'],
                  (got or {}).get('chips'))

            # ---------- 2. 📱 폰 바탕화면으로 설정하기 — 누른 순간 동기로 intent ----------
            pg.evaluate("() => { window.__wpIntents = []; window.__wpRetries = 0; window.__wpCapture = true; }")
            pg.evaluate("""() => {
              const chip = document.querySelector('.rkwp [data-rk-tap="spin"]');
              if (chip) chip.click();
            }""")
            pg.wait_for_timeout(250)
            pg.evaluate("""() => {
              const b = document.querySelector('.rkwp [data-rk-wallpaper="1"]');
              b.scrollIntoView({ block: 'center' });
              b.click();
            }""")
            pg.wait_for_timeout(250)
            first = pg.evaluate("() => ({ intents: window.__wpIntents, retries: window.__wpRetries, href: location.href, toast: (document.querySelector('#toast') || {}).textContent || '' })")
            shot('after_click')
            url = (first['intents'] or [{}])[0].get('href', '') if first['intents'] else ''
            check('누른 순간 intent:// 를 (타이머 없이) 바로 연다', len(first['intents']) == 1, json.dumps(first['intents'])[:160])
            check('intent 주소가 intent://wallpaper?c=… 로 시작', url.startswith('intent://wallpaper?c='), url[:70])
            check('패키지·스킴 지정', ';package=io.github.csw42060713_byte.badminton' in url and ';scheme=shuttlix' in url)
            check('커스텀 스킴을 먼저 부르지 않는다', 'shuttlix://wallpaper' not in url)
            check('고른 터치 동작(dong=spin)이 실린다', '&tap=spin' in url, url[-160:])
            check('앱이 없을 때 돌아올 주소(S.browser_fallback_url)가 있다',
                  'S.browser_fallback_url=' in url and ';end' in url)
            fb = ''
            if 'S.browser_fallback_url=' in url:
                fb = url.split('S.browser_fallback_url=')[1].split(';end')[0]
            from urllib.parse import unquote
            check('되돌아올 주소 = 지금 화면 + ?wp=needapp',
                  unquote(fb) == URL + '?wp=needapp', unquote(fb))
            check('그래도 화면은 그대로(#만 남은 앱 화면)', first['href'].split('#')[0] == URL, first['href'])
            check('1.2초 재시도(커스텀 스킴)는 예약만 된다', first['retries'] >= 1, first['retries'])
            check('안내 토스트가 뜬다', '바탕화면' in first['toast'], first['toast'][:80])

            # ---------- 3. 잠금·홈 다시 고르기 = choose=1 ----------
            pg.evaluate("() => { window.__wpIntents = []; window.__wpRetries = 0; }")
            pg.evaluate("""() => {
              const b = document.querySelector('.rkwp [data-rk-wallpaper-choose="1"]');
              b.scrollIntoView({ block: 'center' });
              b.click();
            }""")
            pg.wait_for_timeout(250)
            second = pg.evaluate("() => ({ intents: window.__wpIntents, toast: (document.querySelector('#toast') || {}).textContent || '' })")
            u2 = (second['intents'] or [{}])[0].get('href', '') if second['intents'] else ''
            check('잠금·홈 다시 고르기 → choose=1', '&choose=1' in u2 and u2.startswith('intent://'), u2[-80:])
            check('다시 고르기 안내 토스트', '화면' in second['toast'] or '창' in second['toast'], second['toast'][:80])

            # ---------- 4. 앱에서 바탕화면 설정 열기 = open=settings ----------
            pg.evaluate("() => { window.__wpIntents = []; window.__wpRetries = 0; }")
            pg.evaluate("""() => {
              const b = document.querySelector('.rkwp [data-rk-wallpaper-settings="1"]');
              b.scrollIntoView({ block: 'center' });
              b.click();
            }""")
            pg.wait_for_timeout(250)
            third = pg.evaluate("() => ({ intents: window.__wpIntents, toast: (document.querySelector('#toast') || {}).textContent || '' })")
            u3 = (third['intents'] or [{}])[0].get('href', '') if third['intents'] else ''
            check('앱 설정 열기 → intent://…?open=settings', u3.startswith('intent://wallpaper?open=settings'), u3[:80])
            check('앱 설정 열기에도 되돌아올 주소', 'S.browser_fallback_url=' in u3)

            pg.evaluate("() => { window.__wpCapture = false; }")
            st['overflow'].append(('sheet', pg.evaluate(OVERFLOW_JS)))
            st['small'].extend([('sheet', x) for x in pg.evaluate(SMALL_JS)])

            # ---------- 5. 앱이 없어 ?wp=needapp 로 돌아온 경우 ----------
            pg.goto(URL + '?wp=needapp', wait_until='networkidle')
            pg.wait_for_function("() => window.BM && document.querySelector('.view')", timeout=20000)
            pg.wait_for_timeout(1200)          # 안내는 0.9초 뒤에 뜹니다 — 떠 있는 동안 찍습니다
            back = pg.evaluate("""() => {
              const t = document.querySelector('#toast');
              return { url: location.href, search: location.search,
                       toast: t ? t.textContent : '', on: t ? t.className.indexOf('is-on') >= 0 : false,
                       kind: t ? t.dataset.kind : '' };
            }""")
            shot('back_needapp')
            check('앱 없이 돌아오면 한 번 안내한다(화면에 떠 있는 토스트)',
                  back['on'] and '바탕화면' in back['toast'] and '앱' in back['toast'], json.dumps(back, ensure_ascii=False)[:120])
            check('안내 뒤 주소에서 표시를 지운다', back['search'] == '', back['url'])

            ctx.close()
            br.close()
    finally:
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
    for tag, ov in st['overflow']:
        print('가로 넘침[%s] docW=%s scrollW=%s %s' % (tag, ov['docW'], ov['scrollW'], ov['over']))
    for tag, x in st['small']:
        print('44px 미만[%s]' % tag, x)
    print('캡처:', ', '.join(shots))
    ok_all = (bad == 0 and not st['console'] and not st['pageerror'] and not st['http']
              and all(ov['scrollW'] <= ov['docW'] + 1 and not ov['over'] for _, ov in st['overflow'])
              and not st['small'])
    print('\n%s — 확인 %d/%d · %s' % ('✅ 통과' if ok_all else '❌ 실패', len(log) - bad, len(log), '390×844'))
    return 0 if ok_all else 1


if __name__ == '__main__':
    raise SystemExit(main())
