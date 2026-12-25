# -*- coding: utf-8 -*-
"""bm-v1.227.0 — 소리 상향 (스매시 효과음 VOLUME 0.46→0.72 · 알림 삑 0.06→0.22 · 3D v1.28.33 동기화)

  A) 버전/캐시 키 일치 — sw.js bm-v1.227.0 · app.js/js/push.js v1.227.0 · js/racket3d.js REV 1.227.0
     · styles.css?v=20261224-3 (CSS 무변경 유지) · twa-manifest 1.227.0(224) · wp.html v2.2/vc216 보존
     · live: 서비스워커 캐시 bm-v1.227.0 하나 · activated · controlled
  B) 소리 — BM.smashsound.VOLUME 0.72 · OfflineAudioContext 실측 피크(기본 ≥0.55 · 불꽃 ≥0.55 ·
     셀레스티얼 ≥0.60 · 바닥강타 ≥0.60 · 1.0 미만) · 레이어·HIT_AT·음소거 키 보존 · app.js beep gain 0.22
  C) 다섯 탭 이동 · 가로 넘침 0 · 콘솔 오류 0 · 페이지 예외 0 · CSP 위반 0
  D) 캡처 — live-1225-227-home · live-1225-227-racket-3d (+320px 짝, 로컬은 local-1225-227-*)

  실행:
    LD_LIBRARY_PATH=/workspace/tmp/syslibs/usr/lib/x86_64-linux-gnu python3 test/verify-v1227.py local
    LD_LIBRARY_PATH=/workspace/tmp/syslibs/usr/lib/x86_64-linux-gnu python3 test/verify-v1227.py live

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
ROOT = '/workspace/work/bm-check'
PORT = 9039
OUT = '/workspace/work/bm-check/downloads'
PREFIX = 'live-1225-227' if IS_LIVE else 'local-1225-227'
BASE = ('https://csw42060713-byte.github.io/badminton/?nocache=227' if IS_LIVE
        else 'http://127.0.0.1:%d/index.html?nocache=227' % PORT)
REPORT = os.path.join(OUT, 'verify-1225-227-%s.json' % MODE)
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

SOUND_JS = r"""
async () => {
  const OAC = window.OfflineAudioContext || window.webkitOfflineAudioContext;
  const RealAC = window.AudioContext, RealWAC = window.webkitAudioContext;
  const S = window.BM.smashsound;
  const SR = 44100;
  const renderOne = async (fn) => {
    let off = null;
    window.AudioContext = function () { off = new OAC(2, SR, SR * 2); return off; };
    window.webkitAudioContext = window.AudioContext;
    fn();
    window.AudioContext = RealAC; window.webkitAudioContext = RealWAC;
    if (!off) return null;
    const buf = await off.startRendering();
    let peak = 0;
    for (let ch = 0; ch < buf.numberOfChannels; ch++) {
      const d = buf.getChannelData(ch);
      for (let i = 0; i < d.length; i++) { const a = Math.abs(d[i]); if (a > peak) peak = a; }
    }
    return +peak.toFixed(3);
  };
  // smashsound 의 첫 ctx() 생성이 OfflineAudioContext 를 잡도록 먼저 한 번만 부른 뒤
  // 내부 AC 를 바꿀 수 없으므로, 매 측정마다 새 AudioContext 를 만들도록 스크립트를 다시 평가합니다.
  return null;
}
"""


def sound_probe(page, fx, kind, src):
    """새 OfflineAudioContext 로 smashsound 한 번 재생해 피크를 잽니다(내부 AC 캐시 우회를 위해 매번 새 페이지)."""
    js = r"""async (cfg) => {
      const OAC = window.OfflineAudioContext || window.webkitOfflineAudioContext;
      let off = null;
      const RealAC = window.AudioContext, RealWAC = window.webkitAudioContext;
      window.AudioContext = function () { off = new OAC(2, 44100, 44100 * 2); return off; };
      window.webkitAudioContext = window.AudioContext;
      await new Promise((res, rej) => {
        const sc = document.createElement('script');
        sc.src = 'js/smashsound.js?x=227';   // 같은 출처 외부 스크립트(CSP 'self' 허용)
        sc.onload = res; sc.onerror = () => rej(new Error('smashsound load fail'));
        document.head.appendChild(sc);
      });
      const S = window.BM.smashsound;
      if (cfg.kind === 'motion') S.motion(cfg.fx, { landAt: 800, spins: [80, 380, 680] });
      else S.play(cfg.fx, cfg.mk);
      window.AudioContext = RealAC; window.webkitAudioContext = RealWAC;
      if (!off) return { err: 'no ctx', muted: S.muted(), sup: S.supported() };
      const buf = await off.startRendering();
      let peak = 0;
      for (let ch = 0; ch < buf.numberOfChannels; ch++) {
        const d = buf.getChannelData(ch);
        for (let i = 0; i < d.length; i++) { const a = Math.abs(d[i]); if (a > peak) peak = a; }
      }
      return { peak: +peak.toFixed(3), peakDb: +(20 * Math.log10(Math.max(1e-6, peak))).toFixed(1),
               vol: S.VOLUME, hitAt: S.HIT_AT };
    }"""
    return page.evaluate(js, {'fx': fx, 'mk': kind, 'kind': 'motion' if kind == 'motion' else 'play'})


def new_ctx(browser, W, H):
    ctx = browser.new_context(viewport={'width': W, 'height': H}, device_scale_factor=2,
                              is_mobile=True, has_touch=True, locale='ko-KR', service_workers='allow',
                              user_agent=ANDROID_UA)
    ctx.route('**/*', lambda r: r.abort() if any(x in r.request.url for x in (
        'supabase.co', 'jsdelivr', 'tile.openstreetmap', 'fonts.g', 'google-analytics',
        'googletag', 'pagead2', 'doubleclick', 'accounts.google.com', 'gstatic.com')) else r.continue_())
    ctx.add_init_script(CSP_HOOK)
    return ctx


def boot(pg):
    profile = {'nick': '조환비', 'level': 'C조', 'discipline': '복식', 'region': '경기',
               'club': '나래울', 'onboardedAt': '2026-11-01 09:00:00', 'theme': {'theme': 'th_def'}}
    pg.goto(BASE, wait_until='load')
    pg.evaluate(AUTH, profile)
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
        pg.on('console', lambda m, W=W, H=H: console_errors.append('%dx%d %s' % (W, H, m.text))
              if m.type == 'error' and 'ERR_FAILED' not in m.text and 'net::ERR' not in m.text else None)
        pg.on('pageerror', lambda e, W=W, H=H: page_errors.append('%dx%d %s' % (W, H, e)))

        def shot(name):
            path = OUT + '/' + PREFIX + '-' + name + ('' if W == 390 else '-320') + '.png'
            pg.screenshot(path=path)
            print('  shot ' + os.path.basename(path), flush=True)

        # ---------- A · 버전/캐시 키 ----------
        boot(pg)
        dismiss_letter(pg)
        ver = pg.evaluate(r"""async () => {
          const q = '?x=227';
          const sw = await (await fetch('sw.js' + q)).text();
          const push = await (await fetch('js/push.js' + q)).text();
          const r3 = await (await fetch('js/racket3d.js' + q)).text();
          const idx = await (await fetch('index.html' + q)).text();
          const twa = await (await fetch('twa-manifest.json' + q)).json();
          const wp = await (await fetch('wp.html' + q)).text();
          const app = await (await fetch('app.js' + q)).text();
          return {
            sw: (sw.match(/var VERSION = '([^']+)'/) || [])[1],
            app: BM.app.version,
            push: (push.match(/version: '([^']+)'/) || [])[1],
            rev: (r3.match(/var REV = '([^']+)'/) || [])[1],
            styles: idx.match(/styles\.css\?v=[0-9-]+/g) || [],
            twaName: twa.appVersionName, twaCode: twa.appVersionCode, twaVer: twa.appVersion,
            wpV22: wp.indexOf('셔틀릭스 통합 앱(v2.2 · vc216) 받기') >= 0,
            wpApk: wp.indexOf('1WQqBbuqXJgx0qMvyavTSp_GTlhUBXISL') >= 0,
            beep22: app.indexOf('gain.gain.exponentialRampToValueAtTime(0.22, t + 0.02);') >= 0,
            beep06: app.indexOf('gain.gain.exponentialRampToValueAtTime(0.06, t + 0.02);') >= 0,
            vol72: (sw + r3).length > 0 && BM.smashsound.VOLUME === 0.72,
            smashSrc: await (await fetch('js/smashsound.js' + q)).text(),
          };
        }""")
        check('%d A sw.js VERSION = bm-v1.227.0' % W, ver.get('sw') == 'bm-v1.227.0', ver.get('sw'))
        check('%d A 앱 · 푸시 · 3D REV = v1.227.0' % W,
              ver.get('app') == 'v1.227.0' and ver.get('push') == 'v1.227.0' and ver.get('rev') == '1.227.0',
              {'app': ver.get('app'), 'push': ver.get('push'), 'rev': ver.get('rev')})
        check('%d A styles.css?v 한 곳 = 20261224-3 (CSS 무변경)' % W,
              ver.get('styles') == ['styles.css?v=20261224-3'], ver.get('styles'))
        check('%d A TWA 1.227.0(224) · wp.html v2.2 · vc216 링크 유지' % W,
              ver.get('twaName') == '1.227.0' and ver.get('twaCode') == 224 and ver.get('twaVer') == '1.227.0'
              and ver.get('wpV22') and ver.get('wpApk'),
              {'twa': [ver.get('twaName'), ver.get('twaCode')], 'wp': [ver.get('wpV22'), ver.get('wpApk')]})
        if IS_LIVE:
            swc = {}
            for _ in range(8):
                pg.wait_for_timeout(1500)
                swc = pg.evaluate("""async () => {
                  if (!navigator.serviceWorker) return { na: true };
                  const reg = await navigator.serviceWorker.getRegistration();
                  const keys = await caches.keys();
                  return { keys: keys, active: !!(reg && reg.active), controlled: !!navigator.serviceWorker.controller };
                }""")
                if swc.get('keys') == ['bm-v1.227.0'] and swc.get('controlled'):
                    break
            check('%d A 서비스워커 캐시가 bm-v1.227.0 하나 · activated · controlled' % W,
                  swc.get('keys') == ['bm-v1.227.0'] and swc.get('active') and swc.get('controlled'), swc)

        # ---------- B · 소리 ----------
        src = ver.get('smashSrc', '')
        check('%d B smashsound VOLUME 0.72 · HIT_AT 0.346 · 음소거 저장키 bm_sound_v1 유지' % W,
              ver.get('vol72') and 'var VOLUME = 0.72;' in src and 'var KEY = \'bm_sound_v1\';' in src
              and 'var HIT_AT = 0.346;' in src, {'vol': 0.72, 'hitAt': 0.346})
        check('%d B app.js 알림 삑 gain 0.22 (예전 0.06 없음)' % W,
              ver.get('beep22') and not ver.get('beep06'), {'g22': ver.get('beep22'), 'g06': ver.get('beep06')})

        # OfflineAudioContext 실측 — 매 측정마다 새 페이지로 smashsound 내부 AC 캐시를 피합니다
        light = BASE.replace('index.html?nocache=227', 'privacy.html') if not IS_LIVE else BASE.replace('/?nocache=227', '/privacy.html')
        peaks = {}
        for (fx, kind) in [('none', 'air'), ('fire', 'air'), ('celestial', 'air'), ('none', 'slam')]:
            p2 = ctx.new_page()
            p2.goto(light, wait_until='load')
            p2.wait_for_timeout(200)
            peaks[fx + '_' + kind] = sound_probe(p2, fx, kind, ver.get('smashSrc', ''))
            p2.close()
        pv = {k: (v or {}).get('peak') for k, v in peaks.items()}
        okp = (all(isinstance(x, (int, float)) for x in pv.values())
               and pv.get('none_air', 0) >= 0.55 and pv.get('fire_air', 0) >= 0.55
               and pv.get('celestial_air', 0) >= 0.60 and pv.get('none_slam', 0) >= 0.60
               and all(x < 1.0 for x in pv.values()))
        check('%d B 효과음 실측 피크 상향(기본 ≥0.55 · 불꽃 ≥0.55 · 셀레스티얼 ≥0.60 · 바닥강타 ≥0.60 · 1.0 미만)' % W,
              okp, peaks)

        # ---------- C · 화면 · 탭 ----------
        shot('home')
        tabs2 = pg.evaluate("""async () => {
          const out = [];
          for (const id of ['log', 'matching', 'community', 'coach', 'my']) {
            const b = document.querySelector('[data-tab="' + id + '"]');
            if (!b) { out.push(id + ':none'); continue; }
            b.click();
            await new Promise(r => setTimeout(r, 450));
            out.push(id + ':' + (BM.app.ctx.store.state.ui.tab === id ? 'ok' : 'x'));
          }
          return out;
        }""")
        check('%d C 다섯 탭 모두 이동' % W, all(t.endswith(':ok') for t in tabs2), tabs2)
        pg.evaluate("() => { const b = document.querySelector('[data-tab=\"log\"]'); if (b) b.click(); }")
        pg.wait_for_timeout(400)
        shot('log')
        mo = overflow(pg)
        csp = pg.evaluate('() => window.__csp || []')
        check('%d C 화면 가로 넘침 0 · CSP 위반 0' % W,
              mo['over'] == [] and mo['scrollW'] <= mo['innerW'] + 1 and len(csp) == 0,
              {'overflow': mo, 'csp': csp[:3]})
        ctx.close()

    browser.close()

if httpd is not None:
    httpd.shutdown()

print('\n콘솔 오류 %d · 페이지 예외 %d' % (len(console_errors), len(page_errors)), flush=True)
for e in console_errors[:8]:
    print('  console:', e, flush=True)
for e in page_errors[:8]:
    print('  pageerror:', e, flush=True)
okN = sum(1 for c in checks if c['ok'])
print('\n%d/%d 통과' % (okN, len(checks)), flush=True)
for c in [c for c in checks if not c['ok']]:
    print('  FAIL:', c['name'], '|', c['detail'][:400], flush=True)
with open(REPORT, 'w') as f:
    json.dump({'mode': MODE, 'checks': checks, 'console': console_errors, 'pageerrors': page_errors},
              f, ensure_ascii=False, indent=1)
raise SystemExit(0 if okN == len(checks) and not console_errors and not page_errors else 1)
