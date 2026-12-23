# -*- coding: utf-8 -*-
"""bm-v1.220.0 — 🔗 셔틀릭스 웹앱 ↔ 통합 APK(vc216) 연결 마무리 (로컬 · 라이브 공용)

  A) 버전/캐시 키 일치 — sw.js bm-v1.220.0 · app.js/js/push.js v1.220.0 · js/racket3d.js REV 1.220.0
     · styles.css?v=20261223-2 · twa-manifest 1.220.0(217) · wp.html/intent = 통합 앱(shuttlix ·
     io.github.csw42060713_byte.badminton) · APK 링크 = 통합 앱 vc216 Drive(?usp=drivesdk)
  B) 390×844 · 320×568 — 가로 넘침 0 · 콘솔 오류 0 · 페이지 예외 0 · CSP 위반 0 · 다섯 탭 기본 이동
  C) 커스텀 라켓 시트 — 폰 바탕화면 카드(컴팩트 · 코드 복사 · 「통합 앱 받기」 = vc216 링크) ·
     단추 클릭 솔직한 토스트 · 코드 복사 토스트(「셔틀릭스」 앱 바탕화면 설정)
  D) wp.html?c=…&tap=smash — 주 intent(scheme=shuttlix;package=io.github.csw42060713_byte.badminton) ·
     shuttlix://wallpaper · 옛 앱 보조(scheme=shuttlixwp;package=com.shuttlix.wallpaper) ·
     「⬇️ 셔틀릭스 통합 앱(v2.2 · vc216) 받기」 · "따로 앱을 깔 필요 없이" · 코드 복사 = c JSON ·
     앱이 안 열리면 안내 전환 · XSS 무해 · 가로 넘침 0 · CSP 0
  E) PC(데스크톱 UA) — 단추 보임 · 코드 복사/앱 받기 숨김 · 안내 토스트 · wp.html 은 스킴 주소

  실행:
    LD_LIBRARY_PATH=/workspace/tmp/syslibs/usr/lib/x86_64-linux-gnu python3 test/verify-v1220.py local
    LD_LIBRARY_PATH=/workspace/tmp/syslibs/usr/lib/x86_64-linux-gnu python3 test/verify-v1220.py live

  · Supabase·구글·타일·광고 요청은 막습니다 → 실DB에 아무것도 쓰지 않습니다.
"""
import functools
import http.server
import json
import os
import socketserver
import sys
import threading
import urllib.parse

from playwright.sync_api import sync_playwright

MODE = (sys.argv[1] if len(sys.argv) > 1 else 'local').strip()
IS_LIVE = MODE == 'live'
ROOT = '/workspace/work/bm-check'
PORT = 9020
OUT = '/workspace/work/bm-check/downloads'
PREFIX = 'live-1223-220' if IS_LIVE else 'local-1223-220'
BASE = ('https://csw42060713-byte.github.io/badminton/?nocache=220' if IS_LIVE
        else 'http://127.0.0.1:%d/index.html?nocache=220' % PORT)
WPBASE = ('https://csw42060713-byte.github.io/badminton/wp.html?nocache=220' if IS_LIVE
          else 'http://127.0.0.1:%d/wp.html?nocache=220' % PORT)
REPORT = os.path.join(OUT, 'verify-1223-220-%s.json' % MODE)
os.makedirs(OUT, exist_ok=True)

ANDROID_UA = ('Mozilla/5.0 (Linux; Android 14; SM-S918N) AppleWebKit/537.36 '
              '(KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36')
APK_URL = 'https://drive.google.com/file/d/1WQqBbuqXJgx0qMvyavTSp_GTlhUBXISL/view?usp=drivesdk'
UNIFIED_PKG = 'io.github.csw42060713_byte.badminton'
OLD_PKG = 'com.shuttlix.wallpaper'
HONEST_TOAST = '배경화면 선택창을 여는 중이에요 — 안 열리면 아래 코드 복사나 앱 받기를 눌러 주세요'
CFG_JSON = json.dumps({
    'body': 'power77', 'frame': 'matte', 'frameColor': '#23272b', 'string': 'lime',
    'stringColor': '#c6f24e', 'grip': 'black', 'gripColor': '#111111', 'stencil': 'none',
    'effect': 'none', 'tapAction': 'smash', 'motion': 'showcase', 'initial': ''
}, separators=(',', ':'), ensure_ascii=False)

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

SHEET_INFO = r"""
() => {
  const card = document.querySelector('.rkwp');
  const btn = document.querySelector('[data-rk-wallpaper="1"]');
  const fold = document.querySelector('details[data-rk-fold="share"]');
  const rk3d = document.querySelector('.rk3d');
  const body = document.querySelector('.sheet__body');
  if (!card || !btn || !body) return { missing: true };
  const rc = card.getBoundingClientRect(), rb = btn.getBoundingClientRect();
  const links = Array.from(document.querySelectorAll('.rkwp__links .rkwp__link:not([hidden])'));
  const lr = links.map(e => { const r = e.getBoundingClientRect(); return { t: e.textContent.trim(), x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) }; });
  let linkOverlap = false;
  for (let i = 0; i < lr.length; i++) for (let j = i + 1; j < lr.length; j++) {
    const a = lr[i], b = lr[j];
    if (Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x) > 2 && Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y) > 2) linkOverlap = true;
  }
  const code = document.querySelector('[data-rk-wallpaper-code="1"]');
  const apk = document.querySelector('.rkwp__link--apk');
  const top = document.querySelector('.rkwp__top');
  const hint = document.querySelector('.rkwp__hint');
  return {
    count: document.querySelectorAll('.rkwp').length,
    wallCount: document.querySelectorAll('[data-rk-wallpaper="1"]').length,
    nextIsWp: !!(rk3d && rk3d.nextElementSibling === card),
    foldOpen: fold ? fold.open : null,
    btnHiddenAttr: btn.hasAttribute('hidden'),
    btnVisible: rb.width > 0 && rb.height > 0,
    btnText: btn.textContent.trim(),
    cardRect: { x: Math.round(rc.x), y: Math.round(rc.y), w: Math.round(rc.width), h: Math.round(rc.height) },
    cardEnv: card.getAttribute('data-rk-wp-env'),
    topDisplay: top ? getComputedStyle(top).display : null,
    codeHidden: code ? code.hasAttribute('hidden') : null,
    apkHidden: apk ? apk.hasAttribute('hidden') : null,
    apkHref: apk ? apk.getAttribute('href') : null,
    apkText: apk ? apk.textContent.trim() : null,
    linksText: (document.querySelector('.rkwp__links') || {}).textContent || '',
    linkRects: lr, linkOverlap: linkOverlap,
    hint: hint ? hint.textContent : '',
    bodyScrollW: body.scrollWidth, bodyClientW: body.clientWidth,
    docScrollW: document.documentElement.scrollWidth, innerW: window.innerWidth
  };
}
"""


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
      const over = Array.from(document.querySelectorAll('main *, .sheet__body *'))
        .filter(el => { const r = el.getBoundingClientRect();
          return r.width > 0 && (r.right > window.innerWidth + 1 || r.left < -1) && !clipped(el); })
        .slice(0, 8).map(el => (el.className || el.tagName) + ':' + Math.round(el.getBoundingClientRect().right));
      return { scrollW: de.scrollWidth, innerW: window.innerWidth, over: over };
    }""")


def scroll_card_below_mini(pg):
    return pg.evaluate(r"""() => {
      const body = document.querySelector('.sheet__body');
      const card = document.querySelector('.rkwp');
      const rk3d = document.querySelector('.rk3d');
      if (!body || !card) return null;
      const bTop = body.getBoundingClientRect().top;
      const cardTopInBody = card.getBoundingClientRect().top - bTop + body.scrollTop;
      const miniH = (rk3d && rk3d.classList.contains('is-mini')) ? 240 : 0;
      body.scrollTop = Math.max(0, cardTopInBody - miniH - 14);
      return { scrollTop: Math.round(body.scrollTop), mini: rk3d ? rk3d.classList.contains('is-mini') : null };
    }""")


def visible_at_center(pg, sel):
    return pg.evaluate(r"""(sel) => {
      const el = document.querySelector(sel);
      if (!el) return { ok: false, why: 'none' };
      const r = el.getBoundingClientRect();
      const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
      const hit = document.elementFromPoint(cx, cy);
      return {
        ok: r.width > 0 && r.height > 0 && r.top >= 0 && r.bottom <= window.innerHeight + 0.5
            && r.left >= 0 && r.right <= window.innerWidth + 0.5 && !!hit && (hit === el || el.contains(hit)),
        rect: { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) },
        hit: hit ? (hit.tagName + '.' + (hit.className || '')) : null,
        inView: r.top >= 0 && r.bottom <= window.innerHeight + 0.5
      };
    }""", sel)


def toast_text(pg):
    return pg.evaluate("(() => { const t = document.getElementById('toast'); return t ? t.textContent.replace(/\\s+/g,' ').trim() : ''; })()")


checks = []
console_errors = []
page_errors = []


def check(name, ok, detail=''):
    checks.append({'name': name, 'ok': bool(ok), 'detail': str(detail)[:900]})
    print(('  OK   ' if ok else '  FAIL ') + name + ((' / ' + str(detail)[:300]) if detail else ''), flush=True)


def new_ctx(browser, W, H, android=True):
    kw = dict(viewport={'width': W, 'height': H}, device_scale_factor=2,
              is_mobile=True, has_touch=True, locale='ko-KR', service_workers='allow')
    if android:
        kw['user_agent'] = ANDROID_UA
    ctx = browser.new_context(**kw)
    ctx.route('**/*', lambda r: r.abort() if any(x in r.request.url for x in (
        'supabase.co', 'jsdelivr', 'tile.openstreetmap', 'fonts.g', 'google-analytics',
        'googletag', 'pagead2', 'doubleclick', 'accounts.google.com', 'gstatic.com')) else r.continue_())
    ctx.add_init_script(CSP_HOOK)
    try:
        ctx.grant_permissions(['clipboard-read', 'clipboard-write'])
    except Exception:
        pass
    return ctx


def hook_logs(pg, W, H):
    pg.on('console', lambda m: console_errors.append('%dx%d %s' % (W, H, m.text))
          if m.type == 'error' and 'ERR_FAILED' not in m.text else None)
    pg.on('pageerror', lambda e: page_errors.append('%dx%d %s' % (W, H, e)))


def boot(pg):
    profile = {'nick': '조환비', 'level': 'C조', 'discipline': '복식',
               'region': '경기', 'club': '나래울', 'onboardedAt': '2026-11-01 09:00:00'}
    pg.goto(BASE, wait_until='load')
    pg.evaluate(AUTH, profile)
    pg.reload(wait_until='load')
    pg.wait_for_function('() => window.BM && BM.app && BM.app.ctx', timeout=25000)
    pg.wait_for_timeout(500)


def open_racket_sheet(pg):
    pg.click('[data-tab="my"]')
    pg.wait_for_timeout(600)
    if pg.evaluate("!!document.querySelector('[data-act=\\\"racket-sheet\\\"]')"):
        pg.click('[data-act="racket-sheet"]')
    else:
        pg.evaluate('BM.racketcustom.openSheet(BM.app.ctx)')
    pg.wait_for_timeout(900)


with sync_playwright() as p:
    browser = p.chromium.launch(args=['--enable-unsafe-swiftshader'])
    for (W, H) in [(390, 844), (320, 568)]:
        print('\n===== %dx%d (%s · 안드로이드 UA) =====' % (W, H, MODE), flush=True)
        ctx = new_ctx(browser, W, H, android=True)
        pg = ctx.new_page()
        hook_logs(pg, W, H)

        def shot(name):
            path = OUT + '/' + PREFIX + '-' + name + ('' if W == 390 else '-320') + '.png'
            pg.screenshot(path=path)
            print('  shot ' + os.path.basename(path), flush=True)

        # ---------- A · 버전/캐시 키 ----------
        boot(pg)
        ver = pg.evaluate(r"""async () => {
          const q = '?x=220';
          const sw = await (await fetch('sw.js' + q)).text();
          const idx = await (await fetch('index.html' + q)).text();
          const push = await (await fetch('js/push.js' + q)).text();
          const r3 = await (await fetch('js/racket3d.js' + q)).text();
          const twa = await (await fetch('twa-manifest.json' + q)).json();
          const wp = await (await fetch('wp.html' + q)).text();
          const wal = await (await fetch('js/wallpaper.js' + q)).text();
          return {
            sw: (sw.match(/var VERSION = '([^']+)'/) || [])[1],
            app: BM.app.version,
            push: (push.match(/version: '([^']+)'/) || [])[1],
            rev: (r3.match(/var REV = '([^']+)'/) || [])[1],
            styles: idx.match(/styles\.css\?v=[0-9-]+/g) || [],
            twaName: twa.appVersionName, twaCode: twa.appVersionCode,
            wpUnified: wp.indexOf('scheme=shuttlix;package=io.github.csw42060713_byte.badminton;') >= 0
                       && wp.indexOf("var scheme = 'shuttlix://wallpaper?'") >= 0,
            wpOldFallback: wp.indexOf('scheme=shuttlixwp;package=com.shuttlix.wallpaper;') >= 0
                           && wp.indexOf("var legacyScheme = 'shuttlixwp://wallpaper?'") >= 0,
            wpApk: wp.indexOf('https://drive.google.com/file/d/1WQqBbuqXJgx0qMvyavTSp_GTlhUBXISL/view?usp=drivesdk') >= 0,
            wpText: wp.indexOf('⬇️ 셔틀릭스 통합 앱(v2.2 · vc216) 받기') >= 0
                    && wp.indexOf('따로 앱을 깔 필요 없이 셔틀릭스 통합 앱 하나') >= 0,
            wpNoOldLink: wp.indexOf('1vJ5rxBPJ86ULrQg7Qwze2iwHn9TYDpcJ') < 0,
            wpCopy: wp.indexOf('라켓 코드 복사') >= 0,
            wal: wal.indexOf("var PKG = 'io.github.csw42060713_byte.badminton'") >= 0
                 && wal.indexOf("var SCHEME = 'shuttlix'") >= 0
                 && wal.indexOf("var OLD_PKG = 'com.shuttlix.wallpaper'") >= 0
                 && wal.indexOf("var OLD_SCHEME = 'shuttlixwp'") >= 0
                 && wal.indexOf('https://drive.google.com/file/d/1WQqBbuqXJgx0qMvyavTSp_GTlhUBXISL/view?usp=drivesdk') >= 0
          };
        }""")
        check('%d ⓪ sw.js VERSION = bm-v1.220.0' % W, ver.get('sw') == 'bm-v1.220.0', ver.get('sw'))
        check('%d ⓪ 앱 · 푸시 · 3D REV = v1.220.0' % W,
              ver.get('app') == 'v1.220.0' and ver.get('push') == 'v1.220.0' and ver.get('rev') == '1.220.0',
              {'app': ver.get('app'), 'push': ver.get('push'), 'rev': ver.get('rev')})
        check('%d ⓪ styles.css?v 한 곳 = 20261223-2' % W,
              ver.get('styles') == ['styles.css?v=20261223-2'], ver.get('styles'))
        check('%d ⓪ TWA 1.220.0(217)' % W,
              ver.get('twaName') == '1.220.0' and ver.get('twaCode') == 217,
              {'name': ver.get('twaName'), 'code': ver.get('twaCode')})
        check('%d ⓪ 배포된 wp.html — 통합 앱 shuttlix/intent · 옛 앱 보조 · 코드 복사 · vc216 링크/문구' % W,
              ver.get('wpUnified') and ver.get('wpOldFallback') and ver.get('wpApk') and ver.get('wpText')
              and ver.get('wpNoOldLink') and ver.get('wpCopy'),
              {k: ver.get(k) for k in ('wpUnified', 'wpOldFallback', 'wpApk', 'wpText', 'wpNoOldLink', 'wpCopy')})
        check('%d ⓪ js/wallpaper.js — 통합 앱 PKG/SCHEME · 옛 앱 OLD_* · vc216 APK_URL' % W, ver.get('wal'), ver.get('wal'))
        if IS_LIVE:
            pg.wait_for_timeout(1500)
            swc = pg.evaluate("""async () => {
              if (!navigator.serviceWorker) return { na: true };
              const reg = await navigator.serviceWorker.getRegistration();
              const keys = await caches.keys();
              return { keys: keys, active: !!(reg && reg.active), controlled: !!navigator.serviceWorker.controller };
            }""")
            check('%d ⓪ 서비스워커 캐시가 bm-v1.220.0 하나 · activated · controlled' % W,
                  swc.get('keys') == ['bm-v1.220.0'] and swc.get('active') and swc.get('controlled'), swc)

        # ---------- B · 기본 화면 · 다섯 탭 ----------
        print('  === %d B · 기본 화면 · 다섯 탭 ===' % W, flush=True)
        mo = overflow(pg)
        csp = pg.evaluate('() => window.__csp || []')
        check('%d B 첫 화면: 가로 넘침 0 · CSP 위반 0' % W,
              mo['over'] == [] and mo['scrollW'] <= mo['innerW'] + 1 and len(csp) == 0,
              {'overflow': mo, 'csp': csp[:3]})
        tabs = []
        for tab in ['log', 'matching', 'community', 'coach', 'my']:
            pg.click('[data-tab="%s"]' % tab)
            pg.wait_for_timeout(450)
            mo = overflow(pg)
            csp = pg.evaluate('() => window.__csp || []')
            tabs.append({'tab': tab, 'over': mo['over'], 'scrollW': mo['scrollW'], 'innerW': mo['innerW'], 'csp': len(csp)})
        check('%d B 다섯 탭 이동 — 가로 넘침 0 · CSP 위반 0' % W,
              all(t['over'] == [] and t['scrollW'] <= t['innerW'] + 1 and t['csp'] == 0 for t in tabs), tabs)

        # ---------- C · 라켓 시트 바탕화면 카드 ----------
        print('  === %d C · 커스텀 라켓 시트 · 바탕화면 카드 ===' % W, flush=True)
        open_racket_sheet(pg)
        info = pg.evaluate(SHEET_INFO)
        check('%d C 라켓 시트 — 폰 바탕화면 카드는 한 장 · 3D 쇼룸 바로 아래 · 접힘 밖' % W,
              info.get('count') == 1 and info.get('wallCount') == 1 and info.get('nextIsWp') is True
              and info.get('foldOpen') is False and info.get('btnHiddenAttr') is False and info.get('btnVisible') is True,
              {'count': info.get('count'), 'nextIsWp': info.get('nextIsWp'), 'foldOpen': info.get('foldOpen')})
        check('%d C 안드로이드 웹 — 컴팩트 카드 · 라켓 코드 복사 · 「통합 앱 받기」 = vc216 링크 · 안내 문구' % W,
              info.get('cardEnv') == 'web' and info.get('topDisplay') == 'none'
              and info.get('codeHidden') is False and info.get('apkHidden') is False
              and info.get('apkHref') == APK_URL and info.get('apkText') == '통합 앱 받기'
              and info.get('linkOverlap') is False,
              {'env': info.get('cardEnv'), 'apk': info.get('apkHref'), 'apkText': info.get('apkText'),
               'code': info.get('codeHidden'), 'apkHid': info.get('apkHidden')})
        check('%d C 카드 안내 문구가 셔틀릭스 앱 기준 · 옛 「배경화면」 앱 이름 없음' % W,
              '셔틀릭스 앱에서 폰 바탕화면으로 떠요' in (info.get('hint') or '')
              and '배경화면」 앱' not in (info.get('hint') or ''),
              info.get('hint'))
        scroll_card_below_mini(pg)
        pg.wait_for_timeout(450)
        scroll_card_below_mini(pg)
        pg.wait_for_timeout(450)
        vis = visible_at_center(pg, '[data-rk-wallpaper="1"]')
        check('%d C 「📱 폰 바탕화면으로 설정하기」 단추가 화면 안에서 바로 누를 수 있다' % W,
              vis.get('ok') is True and vis.get('inView') is True, vis)
        mo = overflow(pg)
        sh = pg.evaluate("""() => { const b = document.querySelector('.sheet__body'); const c = document.querySelector('.rkwp');
          return { bW: b.scrollWidth, bC: b.clientWidth, cR: Math.round(c.getBoundingClientRect().right), iw: window.innerWidth }; }""")
        csp = pg.evaluate('() => window.__csp || []')
        check('%d C 시트 화면: 가로 넘침 0 · CSP 위반 0' % W,
              mo['over'] == [] and mo['scrollW'] <= mo['innerW'] + 1 and len(csp) == 0
              and sh['bW'] <= sh['bC'] + 1 and sh['cR'] <= sh['iw'], {'overflow': mo, 'sheet': sh, 'csp': csp[:3]})
        shot('racket-wp-btn')
        pg.click('[data-rk-wallpaper="1"]')
        pg.wait_for_timeout(400)
        tt = toast_text(pg)
        check('%d C 단추 클릭 → 앱 밖(웹) 솔직한 토스트' % W, tt == HONEST_TOAST, tt)
        pg.click('[data-rk-wallpaper-code="1"]')
        pg.wait_for_timeout(350)
        tt2 = toast_text(pg)
        check('%d C 「라켓 코드 복사」 → 「셔틀릭스」 앱 바탕화면 설정 붙여넣기 안내' % W,
              '라켓 코드를 복사했어요' in tt2 and '「셔틀릭스」 앱 바탕화면 설정' in tt2, tt2)
        pg.click('.sheet__head [data-close]')
        pg.wait_for_timeout(400)
        check('%d C 시트 닫힘' % W, pg.evaluate("!document.querySelector('.sheet.is-on')"))

        # ---------- D · wp.html ----------
        print('  === %d D · wp.html (통합 앱 릴레이) ===' % W, flush=True)
        csp_before = len(pg.evaluate('() => window.__csp || []'))
        wpurl = WPBASE + '&c=' + urllib.parse.quote(CFG_JSON, safe='') + '&tap=smash'
        pg.goto(wpurl, wait_until='load')
        pg.wait_for_timeout(500)
        wp = pg.evaluate(r"""() => {
          const g = (id) => document.getElementById(id);
          const go = g('go'), app = g('app'), old = g('old'), apk = g('apk'), copy = g('copy');
          return {
            title: g('title').textContent.trim(),
            goHref: go ? go.getAttribute('href') : '',
            appHref: app ? app.getAttribute('href') : '',
            oldHref: old ? old.getAttribute('href') : '',
            apkHref: apk ? apk.getAttribute('href') : '',
            apkText: apk ? apk.textContent.trim() : '',
            copyText: copy ? copy.textContent.trim() : '',
            note: (g('note') || {}).textContent || '',
            overflowX: document.documentElement.scrollWidth > window.innerWidth + 1,
            sizes: Array.from(document.querySelectorAll('.card a, .card button')).map(e => {
              const r = e.getBoundingClientRect();
              return { t: e.textContent.trim().slice(0, 20), w: Math.round(r.width), h: Math.round(r.height) };
            })
          };
        }""")
        check('%d D wp.html — 주 단추 = 통합 앱 intent(scheme=shuttlix;package=%s) + fallback' % (W, UNIFIED_PKG),
              wp.get('goHref', '').startswith('intent://wallpaper?')
              and ('#Intent;scheme=shuttlix;package=' + UNIFIED_PKG + ';') in wp.get('goHref', '')
              and 'S.browser_fallback_url=' in wp.get('goHref', '')
              and wp.get('goHref', '').endswith(';end'),
              wp.get('goHref', '')[:180])
        check('%d D wp.html — 「shuttlix:// 로 열기」 = shuttlix://wallpaper?…tap=smash' % W,
              wp.get('appHref', '').startswith('shuttlix://wallpaper?')
              and 'tap=smash' in wp.get('appHref', '') and '&c=' in wp.get('appHref', ''),
              wp.get('appHref', '')[:120])
        check('%d D wp.html — 옛 별도 앱 보조 = intent(scheme=shuttlixwp;package=%s)' % (W, OLD_PKG),
              wp.get('oldHref', '').startswith('intent://wallpaper?')
              and ('#Intent;scheme=shuttlixwp;package=' + OLD_PKG + ';') in wp.get('oldHref', ''),
              wp.get('oldHref', '')[:160])
        check('%d D wp.html — 「⬇️ 셔틀릭스 통합 앱(v2.2 · vc216) 받기」 · 新 Drive 링크 · "따로 앱을 깔 필요 없이"' % W,
              wp.get('apkHref') == APK_URL
              and wp.get('apkText') == '⬇️ 셔틀릭스 통합 앱(v2.2 · vc216) 받기'
              and '따로 앱을 깔 필요 없이' in wp.get('note', '')
              and '⬇️ 셔틀릭스 통합 앱(v2.2 · vc216) 받기' in wp.get('note', ''),
              {'href': wp.get('apkHref'), 'text': wp.get('apkText')})
        check('%d D wp.html — 버튼·링크 높이 ≥ 40 · 가로 넘침 0' % W,
              wp.get('overflowX') is False and all(s['h'] >= 40 for s in wp.get('sizes', [])), wp.get('sizes'))
        pg.click('#copy')
        pg.wait_for_timeout(450)
        cp = pg.evaluate(r"""async () => {
          const el = document.getElementById('copyok');
          let clip = null, err = null;
          try { clip = await navigator.clipboard.readText(); } catch (e) { err = String(e); }
          return { msg: el ? el.textContent : '', shown: el ? !el.classList.contains('hide') : false, clip: clip, err: err };
        }""")
        check('%d D 「📋 라켓 코드 복사」 → 성공 안내 · 클립보드 값 = c JSON' % W,
              cp.get('shown') is True and '라켓 코드를 복사했어요' in (cp.get('msg') or '')
              and '「셔틀릭스」 앱 바탕화면 설정' in (cp.get('msg') or '') and cp.get('clip') == CFG_JSON,
              {'msg': cp.get('msg'), 'same': cp.get('clip') == CFG_JSON, 'err': cp.get('err')})
        pg.wait_for_timeout(1700)
        missed = pg.evaluate("() => ({ title: document.getElementById('title').textContent.trim(), desc: document.getElementById('desc').textContent })")
        check('%d D 앱이 안 열리면 안내 문구로 바뀐다 — 라켓 코드 복사·통합 앱(v2.2 · vc216) 받기 안내' % W,
              missed.get('title') == '앱에서 열리지 않았어요'
              and '라켓 코드 복사' in missed.get('desc', '')
              and '통합 앱(v2.2 · vc216) 받기' in missed.get('desc', ''),
              missed)
        shot('wp-html')
        evil_c = '{"x":"<img src=x onerror=window.__xss=1>"}'
        evil_url = WPBASE + '&c=' + urllib.parse.quote(evil_c, safe='') + '&tap=' + urllib.parse.quote('smash<img src=x onerror=window.__xss=2>', safe='')
        pg.goto(evil_url, wait_until='load')
        pg.wait_for_timeout(500)
        xss = pg.evaluate(r"""() => ({
          xss: typeof window.__xss === 'undefined' ? null : window.__xss,
          imgs: document.querySelectorAll('img').length,
          scripts: document.querySelectorAll('script').length
        })""")
        check('%d D wp.html XSS: c·tap 태그가 들어와도 실행·주입 없음' % W,
              xss.get('xss') is None and xss.get('imgs') == 0 and xss.get('scripts') == 1, xss)
        mo = overflow(pg)
        csp_now = pg.evaluate('() => window.__csp || []')
        check('%d D wp.html: 가로 넘침 0 · CSP 위반 0' % W,
              mo['over'] == [] and mo['scrollW'] <= mo['innerW'] + 1 and len(csp_now) == csp_before,
              {'overflow': mo, 'csp': csp_now[:3]})
        ctx.close()

    # ---------- E · PC(데스크톱 UA) ----------
    print('\n===== 390x844 (%s · PC 데스크톱 UA) =====' % MODE, flush=True)
    ctx = new_ctx(browser, 390, 844, android=False)
    pg = ctx.new_page()
    hook_logs(pg, 390, 844)
    boot(pg)
    open_racket_sheet(pg)
    dinfo = pg.evaluate(SHEET_INFO)
    check('PC ① 웹(데스크톱 UA)에서도 「📱 폰 바탕화면으로 설정하기」 단추는 hidden 없음 · 보임',
          dinfo.get('btnHiddenAttr') is False and dinfo.get('btnVisible') is True
          and '📱 폰 바탕화면으로 설정하기' in dinfo.get('btnText', ''),
          {'hidden': dinfo.get('btnHiddenAttr'), 'visible': dinfo.get('btnVisible')})
    check('PC ② 데스크톱 UA 에서는 코드 복사·통합 앱 받기 숨김 · 컴팩트 카드',
          dinfo.get('codeHidden') is True and dinfo.get('apkHidden') is True
          and dinfo.get('cardEnv') == 'web' and dinfo.get('topDisplay') == 'none', dinfo)
    scroll_card_below_mini(pg)
    pg.wait_for_timeout(450)
    scroll_card_below_mini(pg)
    pg.wait_for_timeout(450)
    visd = visible_at_center(pg, '[data-rk-wallpaper="1"]')
    pg.click('[data-rk-wallpaper="1"]')
    pg.wait_for_timeout(400)
    ttd = toast_text(pg)
    check('PC ③ PC 에서 누르면 "안드로이드 셔틀릭스 앱을 설치하면 폰 바탕화면으로 쓸 수 있어요" 안내',
          visd.get('ok') is True and '안드로이드 셔틀릭스 앱을 설치하면 폰 바탕화면으로 쓸 수 있어요' in ttd, ttd)
    ctx.close()

    # PC UA wp.html — intent 대신 스킴 주소
    ctx = new_ctx(browser, 390, 844, android=False)
    pg = ctx.new_page()
    hook_logs(pg, 390, 844)
    wpurl = WPBASE + '&c=' + urllib.parse.quote(CFG_JSON, safe='') + '&tap=spin'
    pg.goto(wpurl, wait_until='load')
    pg.wait_for_timeout(500)
    wpc = pg.evaluate(r"""() => {
      const g = (id) => document.getElementById(id);
      return { go: g('go').getAttribute('href'), app: g('app').getAttribute('href'), old: g('old').getAttribute('href') };
    }""")
    check('PC ④ wp.html(PC UA) — 주소는 스킴(shuttlix://wallpaper?…tap=spin) · 옛 앱은 shuttlixwp://',
          wpc.get('go', '').startswith('shuttlix://wallpaper?') and 'tap=spin' in wpc.get('go', '')
          and wpc.get('app', '') == wpc.get('go')
          and wpc.get('old', '').startswith('shuttlixwp://wallpaper?'),
          {'go': wpc.get('go', '')[:100], 'old': wpc.get('old', '')[:60]})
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
