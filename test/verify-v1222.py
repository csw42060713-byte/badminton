# -*- coding: utf-8 -*-
"""bm-v1.222.0 — 12/23 아침 동호인 사용성 점검 3건 반영 (로컬 · 라이브 공용)

  A) 버전/캐시 키 일치 — sw.js bm-v1.222.0 · app.js/js/push.js v1.222.0 · js/racket3d.js REV 1.222.0
     · styles.css?v=20261224-1 · twa-manifest 1.222.0(219) · BM.labels 보존
     · live: 서비스워커 캐시 bm-v1.222.0 하나 · activated · controlled
  B) ① 코트 점수판 팀 순서 — 세로 기본 내 팀(위) → 상대 팀(아래) · 가로 내 팀(왼쪽) → 상대(오른쪽)
     · 방향을 바꿔도 순서 그대로 · ⇄ 코트 교대(swap)를 누른 때만 상대 → 내 팀
  C) ② 보기 전환 버튼 — 세로 상태 '가로로 보기' / 가로 상태 '세로로 보기'(글자·title·aria-label)
     · 켜짐 표시는 is-on 클래스 · aria-pressed 없음 · styles.css .sbfull__rot.is-on
  D) ③ MY › 하트 부스트 — '하루 최대 +12개'(출석 2 + 광고 2×5) · 옛 '+6개' 없음 · 시트 문구 '까지 받아요'
  E) 가로 넘침 0 · 콘솔 오류 0 · 페이지 예외 0 · CSP 위반 0
  F) 캡처 — {live|local}-1224-222-scoreboard-port · -scoreboard-land · -my-boost (+320px 짝)

  실행:
    python3 test/verify-v1222.py local
    python3 test/verify-v1222.py live

  · Supabase·구글·타일·광고 요청은 막습니다 → 실DB에 아무것도 쓰지 않습니다.
"""
import functools
import http.server
import json
import os
import socketserver
import sys
import threading

from playwright.sync_api import sync_playwright

MODE = (sys.argv[1] if len(sys.argv) > 1 else 'local').strip()
IS_LIVE = MODE == 'live'
ROOT = '/workspace/badminton-autofix'
PORT = 9034
OUT = '/workspace/downloads'
PREFIX = 'live-1224-222' if IS_LIVE else 'local-1224-222'
BASE = ('https://csw42060713-byte.github.io/badminton/?nocache=222' if IS_LIVE
        else 'http://127.0.0.1:%d/index.html?nocache=222' % PORT)
REPORT = os.path.join(OUT, 'verify-1224-222-%s.json' % MODE)
os.makedirs(OUT, exist_ok=True)

ANDROID_UA = ('Mozilla/5.0 (Linux; Android 14; SM-S918N) AppleWebKit/537.36 '
              '(KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36')

CSP_HOOK = """
window.__csp = [];
document.addEventListener('securitypolicyviolation', (e) => {
  window.__csp.push((e.violatedDirective || '') + ' ' + (e.blockedURI || ''));
});
"""


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a, **k):
        pass


httpd = None
if not IS_LIVE:
    socketserver.TCPServer.allow_reuse_address = True
    httpd = socketserver.TCPServer(('127.0.0.1', PORT), functools.partial(Quiet, directory=ROOT))
    threading.Thread(target=httpd.serve_forever, daemon=True).start()

AUTH = r"""
(profile) => {
  localStorage.clear(); sessionStorage.clear();
  localStorage.setItem('bm_backend_v1', JSON.stringify('local'));
  localStorage.setItem('bm_auth_v1', JSON.stringify({ kind:'guest', guest:true, name:'조환비',
    at:new Date().toISOString(), onboardedAt:'2026-11-01 09:00:00', profile: profile }));
  localStorage.setItem('bm_seen_v1', JSON.stringify(true));
  return true;
}
"""


def new_ctx(browser, W, H):
    ctx = browser.new_context(viewport={'width': W, 'height': H}, device_scale_factor=2,
                              is_mobile=True, has_touch=True, locale='ko-KR', service_workers='allow',
                              user_agent=ANDROID_UA)
    ctx.route('**/*', lambda r: r.abort() if any(x in r.request.url for x in (
        'supabase.co', 'jsdelivr', 'tile.openstreetmap', 'fonts.g', 'google-analytics',
        'googletag', 'pagead2', 'doubleclick', 'accounts.google.com', 'gstatic.com')) else r.continue_())
    ctx.add_init_script(CSP_HOOK)
    return ctx


def hook_logs(pg, W, H):
    pg.on('console', lambda m: console_errors.append('%dx%d %s' % (W, H, m.text))
          if m.type == 'error' and 'ERR_FAILED' not in m.text else None)
    pg.on('pageerror', lambda e: page_errors.append('%dx%d %s' % (W, H, e)))


def boot(pg):
    profile = {'nick': '조환비', 'level': 'C조', 'discipline': '복식', 'region': '경기',
               'club': '나래울', 'onboardedAt': '2026-11-01 09:00:00', 'theme': {'theme': 'th_def'}}
    pg.goto(BASE, wait_until='load')
    pg.evaluate(AUTH, profile)
    pg.reload(wait_until='load')
    pg.wait_for_function('() => window.BM && BM.app && BM.app.ctx', timeout=25000)
    pg.wait_for_timeout(350)
    pg.evaluate("() => { location.hash = '#/log'; }")
    pg.reload(wait_until='load')
    pg.wait_for_function('() => window.BM && BM.app && BM.app.ctx', timeout=25000)
    pg.wait_for_timeout(450)


def dismiss_letter(pg):
    try:
        pg.wait_for_selector('#letterfly', timeout=6000)
        pg.wait_for_timeout(1200)
        pg.evaluate("() => { try { BM.letterFly.close(); } catch (e) {} }")
        pg.wait_for_timeout(300)
    except Exception:
        pass


def overflow(pg):
    return pg.evaluate("""() => {
      const de = document.documentElement;
      const clipped = (el) => {
        let p = el.parentElement;
        while (p && p !== document.body) {
          const cs = getComputedStyle(p);
          if (/(auto|scroll|hidden|clip)/.test(cs.overflowX)) return true;
          p = p.parentElement;
        }
        return false;
      };
      const over = Array.from(document.querySelectorAll('main *, #letterfly *, .sheet__body *'))
        .filter(el => { const r = el.getBoundingClientRect();
          return r.width > 0 && (r.right > window.innerWidth + 1 || r.left < -1) && !clipped(el); })
        .slice(0, 8).map(el => (el.className || el.tagName) + ':' + Math.round(el.getBoundingClientRect().right));
      return { scrollW: de.scrollWidth, innerW: window.innerWidth, over: over };
    }""")


SB_JS = r"""
() => {
  const host = document.querySelector('#sbfull [data-sb]');
  if (!host) return { none: true };
  const cards = Array.from(host.querySelectorAll('[data-sb-board] [data-sb-point]'));
  const rot = host.querySelector('[data-sb-rotate]');
  const swp = host.querySelector('[data-sb-swap]');
  const txt = (el) => el ? (el.textContent || '').trim() : '';
  return {
    view: host.getAttribute('data-sb-view'),
    order: cards.map(c => c.getAttribute('data-sb-point')),
    labels: cards.map(c => c.getAttribute('aria-label')),
    firstIsMine: cards.length ? /내 팀/.test(cards[0].getAttribute('aria-label') || '') : null,
    tags: cards.map(c => { const t = c.querySelector('.sb__tag'); return t ? txt(t) : ''; }),
    rotText: txt(rot ? rot.querySelector('span') : null),
    rotAria: rot ? rot.getAttribute('aria-label') : null,
    rotTitle: rot ? rot.getAttribute('title') : null,
    rotClass: rot ? rot.getAttribute('class') : null,
    rotPressed: rot ? rot.getAttribute('aria-pressed') : null,
    swapPressed: swp ? swp.getAttribute('aria-pressed') : null
  };
}
"""


checks = []
console_errors = []
page_errors = []


def check(name, ok, detail=''):
    checks.append({'name': name, 'ok': bool(ok), 'detail': str(detail)[:900]})
    print(('  OK   ' if ok else '  FAIL ') + name + ((' / ' + str(detail)[:260]) if detail != '' else ''), flush=True)


with sync_playwright() as p:
    browser = p.chromium.launch(args=['--enable-unsafe-swiftshader'])
    for (W, H) in [(390, 844), (320, 568)]:
        print('\n===== %dx%d (%s) =====' % (W, H, MODE), flush=True)
        ctx = new_ctx(browser, W, H)
        pg = ctx.new_page()
        hook_logs(pg, W, H)

        def shot(name):
            path = OUT + '/' + PREFIX + '-' + name + ('' if W == 390 else '-320') + '.png'
            pg.screenshot(path=path)
            print('  shot ' + os.path.basename(path), flush=True)

        # ---------- A · 버전/캐시 키 ----------
        boot(pg)
        dismiss_letter(pg)
        ver = pg.evaluate(r"""async () => {
          const q = '?x=222';
          const sw = await (await fetch('sw.js' + q)).text();
          const push = await (await fetch('js/push.js' + q)).text();
          const r3 = await (await fetch('js/racket3d.js' + q)).text();
          const idx = await (await fetch('index.html' + q)).text();
          const css = await (await fetch('styles.css' + q)).text();
          const twa = await (await fetch('twa-manifest.json' + q)).json();
          return {
            sw: (sw.match(/var VERSION = '([^']+)'/) || [])[1],
            app: BM.app.version,
            push: (push.match(/version: '([^']+)'/) || [])[1],
            rev: (r3.match(/var REV = '([^']+)'/) || [])[1],
            styles: idx.match(/styles\.css\?v=[0-9-]+/g) || [],
            labels: idx.indexOf('js/labels.js') >= 0 && sw.indexOf('./js/labels.js') >= 0,
            labelObj: !!(BM.labels && BM.labels.topicOf),
            twaName: twa.appVersionName, twaCode: twa.appVersionCode, twaVer: twa.appVersion,
            cssIsOn: css.indexOf('.sbfull__rot.is-on') >= 0,
            cssOldPressed: css.indexOf('.sbfull__rot[aria-pressed') >= 0
          };
        }""")
        check('%d A sw.js VERSION = bm-v1.222.0' % W, ver.get('sw') == 'bm-v1.222.0', ver.get('sw'))
        check('%d A 앱 · 푸시 · 3D REV = v1.222.0' % W,
              ver.get('app') == 'v1.222.0' and ver.get('push') == 'v1.222.0' and ver.get('rev') == '1.222.0',
              {'app': ver.get('app'), 'push': ver.get('push'), 'rev': ver.get('rev')})
        check('%d A styles.css?v 한 곳 = 20261224-1' % W,
              ver.get('styles') == ['styles.css?v=20261224-1'], ver.get('styles'))
        check('%d A TWA 1.222.0(219) · labels.js 보존 · .sbfull__rot.is-on' % W,
              ver.get('twaName') == '1.222.0' and ver.get('twaCode') == 219 and ver.get('twaVer') == '1.222.0'
              and ver.get('labels') and ver.get('labelObj') and ver.get('cssIsOn') and not ver.get('cssOldPressed'),
              {'twa': [ver.get('twaName'), ver.get('twaCode')], 'labels': ver.get('labels'),
               'cssIsOn': ver.get('cssIsOn'), 'cssOldPressed': ver.get('cssOldPressed')})
        if IS_LIVE:
            swc = {}
            for _ in range(4):
                pg.wait_for_timeout(1500)
                swc = pg.evaluate("""async () => {
                  if (!navigator.serviceWorker) return { na: true };
                  const reg = await navigator.serviceWorker.getRegistration();
                  const keys = await caches.keys();
                  return { keys: keys, active: !!(reg && reg.active), controlled: !!navigator.serviceWorker.controller };
                }""")
                if swc.get('keys') == ['bm-v1.222.0'] and swc.get('controlled'):
                    break
            check('%d A 서비스워커 캐시가 bm-v1.222.0 하나 · activated · controlled' % W,
                  swc.get('keys') == ['bm-v1.222.0'] and swc.get('active') and swc.get('controlled'), swc)

        # ---------- B/C · 코트 점수판 ----------
        over_log = overflow(pg)
        pg.evaluate("""() => { const b = document.querySelector('[data-act="open-scoreboard"]'); if (b) b.click(); }""")
        try:
            pg.wait_for_selector('#sbfull [data-sb]', timeout=5000)
        except Exception:
            pg.evaluate("() => BM.views.log.scoreboardOpen(BM.app.ctx)")
            pg.wait_for_selector('#sbfull [data-sb]', timeout=5000)
        pg.wait_for_timeout(600)
        s0 = pg.evaluate(SB_JS)
        shot('scoreboard-port')
        check('%d B 세로 기본: 내 팀(위) → 상대 팀(아래)' % W,
              s0.get('view') == 'port' and s0.get('order') == ['a', 'b'] and s0.get('firstIsMine') is True, s0)
        check('%d C 세로 상태 버튼: 글자·title·aria-label = 가로로 보기 · is-on 없음 · aria-pressed 없음' % W,
              s0.get('rotText') == '가로로 보기' and s0.get('rotAria') == '가로로 보기' and s0.get('rotTitle') == '가로로 보기'
              and s0.get('rotPressed') is None and 'is-on' not in (s0.get('rotClass') or ''), s0)

        pg.evaluate("""() => { const b = document.querySelector('#sbfull [data-sb-rotate]'); if (b) b.click(); }""")
        pg.wait_for_timeout(700)
        s1 = pg.evaluate(SB_JS)
        shot('scoreboard-land')
        check('%d B 가로 전환 후에도 순서 그대로: 내 팀(왼쪽) → 상대 팀(오른쪽)' % W,
              s1.get('view') == 'land' and s1.get('order') == ['a', 'b'] and s1.get('firstIsMine') is True
              and s1.get('tags') == ['내 팀', '상대 팀'], s1)
        check('%d C 가로 상태 버튼: 글자·title·aria-label = 세로로 보기 · is-on · aria-pressed 없음' % W,
              s1.get('rotText') == '세로로 보기' and s1.get('rotAria') == '세로로 보기' and s1.get('rotTitle') == '세로로 보기'
              and s1.get('rotPressed') is None and 'is-on' in (s1.get('rotClass') or ''), s1)

        pg.evaluate("""() => { const b = document.querySelector('#sbfull [data-sb-swap]'); if (b) b.click(); }""")
        pg.wait_for_timeout(350)
        s2 = pg.evaluate(SB_JS)
        check('%d B ⇄ 코트 교대를 누른 때만 순서가 바뀐다(가로: 상대 → 내 팀)' % W,
              s2.get('order') == ['b', 'a'] and s2.get('firstIsMine') is False and s2.get('swapPressed') == 'true'
              and s2.get('rotText') == '세로로 보기', s2)
        pg.evaluate("""() => { const b = document.querySelector('#sbfull [data-sb-swap]'); if (b) b.click(); }""")
        pg.wait_for_timeout(350)
        pg.evaluate("""() => { const b = document.querySelector('#sbfull [data-sb-rotate]'); if (b) b.click(); }""")
        pg.wait_for_timeout(700)
        s3 = pg.evaluate(SB_JS)
        check('%d B/C 세로로 되돌리면 순서·버튼 글자가 원래대로' % W,
              s3.get('view') == 'port' and s3.get('order') == ['a', 'b'] and s3.get('rotText') == '가로로 보기'
              and 'is-on' not in (s3.get('rotClass') or ''), s3)
        pg.evaluate("""() => { const b = document.querySelector('#sbfull [data-sb-close]'); if (b) b.click(); }""")
        pg.wait_for_timeout(500)

        # ---------- D · MY › 하트 부스트 ----------
        pg.evaluate("() => { location.hash = '#/my'; }")
        pg.wait_for_timeout(800)
        pg.evaluate("""() => { const el = document.querySelector('[data-region="boost"]'); if (el) el.scrollIntoView({ block: 'center' }); }""")
        pg.wait_for_timeout(400)
        boost = pg.evaluate("""() => {
          const el = document.querySelector('[data-region="boost"]');
          if (!el) return { none: true };
          const perks = Array.from(el.querySelectorAll('.boostline__perks em')).map(e => (e.textContent || '').trim());
          return {
            title: (el.querySelector('.boostline__t') || {}).textContent || '',
            text: (el.textContent || '').replace(/\\s+/g, ' ').trim(),
            perks: perks,
            has12: (el.textContent || '').indexOf('하루 최대 +12개') >= 0,
            has6: (el.textContent || '').indexOf('하루 최대 +6개') >= 0
          };
        }""")
        shot('my-boost')
        check('%d D MY 하트 부스트 카드: 영구 하트 부스트 · 꾸미기' % W,
              boost.get('title') == '영구 하트 부스트 · 꾸미기', boost.get('title'))
        check('%d D 하루 최대 +12개(출석 2 + 광고 2×5) · 옛 +6개 없음' % W,
              boost.get('has12') and not boost.get('has6') and boost.get('perks') == ['출석 +1→+2', '광고 +1→+2', '하루 최대 +12개'],
              {'perks': boost.get('perks'), 'text': (boost.get('text') or '')[:160]})
        # 충전 시트 문구도 같은 계산 — heartCard 에서 시트 안내가 쓰는 boostGainText
        sheet = pg.evaluate("""() => {
          const hearts = (BM.app.ctx.store.state.data && BM.app.ctx.store.state.data.hearts) || {};
          return { gain: BM.myLogic.boostGain(hearts).cap, text: BM.myLogic.boostGainText(hearts),
                   my: BM.views.my.heartCard(hearts).indexOf('하루 최대 +12개') >= 0 };
        }""")
        check('%d D boostGain().cap = 12 · boostGainText · heartCard 하루 최대 +12개' % W,
              sheet.get('gain') == 12 and '하루 최대 +12개' in (sheet.get('text') or '') and sheet.get('my'), sheet)

        over_my = overflow(pg)
        csp = pg.evaluate("() => window.__csp || []")
        check('%d E 가로 넘침 0 (일지 %s·MY %s)' % (W, over_log, over_my),
              over_log.get('over') == [] and over_my.get('over') == [] and over_log.get('scrollW', 0) <= over_log.get('innerW', 0)
              and over_my.get('scrollW', 0) <= over_my.get('innerW', 0),
              {'log': over_log, 'my': over_my})
        check('%d E CSP 위반 0' % W, len(csp) == 0, csp[:5])

        ctx.close()
    browser.close()

check('콘솔 오류 0', len(console_errors) == 0, console_errors[:5])
check('페이지 예외 0', len(page_errors) == 0, page_errors[:5])

passed = sum(1 for c in checks if c['ok'])
total = len(checks)
print('\n%d/%d 통과 (%s)' % (passed, total, MODE), flush=True)
with open(REPORT, 'w', encoding='utf-8') as f:
    json.dump({'mode': MODE, 'passed': passed, 'total': total, 'checks': checks}, f, ensure_ascii=False, indent=1)
print('report -> ' + REPORT, flush=True)
sys.exit(0 if passed == total else 1)
