# -*- coding: utf-8 -*-
"""bm-v1.211.0 — 폰 바탕화면 버튼 노출 · wp.html 갱신 (로컬 · 라이브 공용)

  A) 버전/캐시 키 일치 — sw.js bm-v1.211.0 · app.js/js/push.js v1.211.0 · js/racket3d.js REV 1.211.0
     · styles.css?v=20261221-4 · twa-manifest 1.211.0(206)
  B) 390×844 · 320×568 — 가로 넘침 0 · 콘솔 오류 0 · 페이지 예외 0 · CSP 위반 0
  C) 안드로이드 모바일 UA — MY → 내 커스텀 라켓 시트를 열어 **접힘을 열지 않은 채**
     ① 「📱 폰 바탕화면으로 설정하기」 단추가 바로 보이고(숨김 없음) 클릭 가능한가
     ② 카드가 3D 쇼룸 바로 아래(.rk3d 다음 형제)이고 저장·공유 접힘 안에 없나 (중복 1개)
     ③ 웹 컴팩트 카드(제목 줄 숨김 · 높이 ≤ 150) · 안드로이드 웹에서 「라켓 코드 복사」·「배경화면 앱 받기」 보임
     ④ 단추 클릭 → "배경화면 선택창을 여는 중이에요 — 안 열리면 아래 코드 복사나 앱 받기를 눌러 주세요"
        (intent:// 로 성공한 척하지 않는다)
     ⑤ 「라켓 코드 복사」 클릭 → 복사 안내 토스트
  D) PC(데스크톱 UA) — 웹에서도 주 단추는 hidden 없이 보이고, 누르면 안드로이드 앱 설치 안내
  E) wp.html?c=…&tap=smash — shuttlixwp:// + intent(scheme=shuttlixwp, package=com.shuttlix.wallpaper) ·
     「라켓 코드 복사」 클릭 → 클립보드에 c 값 · 성공 피드백 · 「배경화면 앱(v2.1) 받기」 링크 ·
     옛 shuttlix:// 보조 안내 · 자동 시도 실패 뒤(textContent) 안내 전환 · XSS 무해
  F) 캡처(390) — live-1221-211-racket-wp-btn · live-1221-211-wp-html (320은 -320 짝)

  실행:
    LD_LIBRARY_PATH=/workspace/tmp/syslibs/usr/lib/x86_64-linux-gnu python3 test/verify-v1211.py local
    LD_LIBRARY_PATH=/workspace/tmp/syslibs/usr/lib/x86_64-linux-gnu python3 test/verify-v1211.py live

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
PORT = 9027
OUT = '/workspace/work/bm-check/downloads'
PREFIX = 'live-1221-211' if IS_LIVE else 'local-1221-211'
BASE = ('https://csw42060713-byte.github.io/badminton/?nocache=211' if IS_LIVE
        else 'http://127.0.0.1:%d/index.html?nocache=211' % PORT)
WPBASE = ('https://csw42060713-byte.github.io/badminton/wp.html' if IS_LIVE
          else 'http://127.0.0.1:%d/wp.html' % PORT)
REPORT = os.path.join(OUT, 'verify-1221-211-%s.json' % MODE)
os.makedirs(OUT, exist_ok=True)

ANDROID_UA = ('Mozilla/5.0 (Linux; Android 14; SM-S918N) AppleWebKit/537.36 '
              '(KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36')
APK_URL = 'https://drive.google.com/file/d/11qQGfOpU2XDZrHxv-xnFyUHjYwRzxshh/view'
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

SEED = r"""
() => {
  const BM = window.BM, D = BM.domain;
  const sess = BM.auth.session();
  const meKey = BM.auth.meKeyFor(sess);
  const rowsKey = BM.auth.rowsKeyFor(sess);
  const now = new Date();
  const p2 = n => String(n).padStart(2, '0');
  const ymd = off => { const d = new Date(now.getTime() + off * 86400000);
    return d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate()); };
  const stamp = (off, h, m) => ymd(off) + ' ' + p2(h) + ':' + p2(m || 0) + ':00';
  const rows = [];
  rows.push(D.toRow({ id:'pf_p1221s', type:'프로필', createdAt: stamp(-40, 9, 0), date: ymd(0),
    nick:'조환비', userKey: meKey, level:'C조', discipline:'복식', region:'경기',
    club:'나래울', theme:{ theme:'th_def', avatar:'🏸' } }));
  localStorage.setItem(rowsKey, JSON.stringify(rows));
  localStorage.setItem('bm_cache_v1', JSON.stringify({ me: { key: meKey, nick:'조환비',
    level:'C조', discipline:'복식', theme:{ theme:'th_def' } } }));
  return rows.length;
}
"""

SHEET_INFO = r"""
() => {
  const card = document.querySelector('.rkwp');
  const btn = document.querySelector('[data-rk-wallpaper="1"]');
  const fold = document.querySelector('details[data-rk-fold="share"]');
  const rk3d = document.querySelector('.rk3d');
  const pick = document.querySelector('[data-rk-pick]');
  const body = document.querySelector('.sheet__body');
  const hiddenAnc = (el) => { let p = el && el.parentElement; while (p) { if (p.tagName === 'DETAILS' && !p.open) return true; p = p.parentElement; } return false; };
  if (!card || !btn || !body) return { missing: true };
  const rc = card.getBoundingClientRect(), rb = btn.getBoundingClientRect(), rp = pick.getBoundingClientRect();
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
    inClosedFold: hiddenAnc(btn),
    btnHiddenAttr: btn.hasAttribute('hidden'),
    btnVisible: rb.width > 0 && rb.height > 0,
    btnText: btn.textContent.trim(),
    cardRect: { x: Math.round(rc.x), y: Math.round(rc.y), w: Math.round(rc.width), h: Math.round(rc.height) },
    cardEnv: card.getAttribute('data-rk-wp-env'),
    topDisplay: top ? getComputedStyle(top).display : null,
    codeHidden: code ? code.hasAttribute('hidden') : null,
    apkHidden: apk ? apk.hasAttribute('hidden') : null,
    apkHref: apk ? apk.getAttribute('href') : null,
    linksText: (document.querySelector('.rkwp__links') || {}).textContent || '',
    linkRects: lr, linkOverlap: linkOverlap,
    hint: hint ? hint.textContent : '',
    bodyScrollW: body.scrollWidth, bodyClientW: body.clientWidth,
    docScrollW: document.documentElement.scrollWidth, innerW: window.innerWidth,
    pickCount: document.querySelectorAll('[data-rk-pick]').length,
    pickTopDoc: Math.round(rp.top + body.scrollTop)
  };
}
"""


def scroll_card_below_mini(pg):
    """붙박이(미니) 3D(상단 240px) 바로 아래에 카드가 오도록 시트 본문을 스크롤합니다."""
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


def overflow(pg):
    return pg.evaluate("""() => {
      const de = document.documentElement;
      const over = Array.from(document.querySelectorAll('main *'))
        .filter(el => { const r = el.getBoundingClientRect();
          return r.width > 0 && (r.right > window.innerWidth + 1 || r.left < -1); })
        .slice(0, 6).map(el => (el.className || el.tagName) + ':' + Math.round(el.getBoundingClientRect().right));
      return { scrollW: de.scrollWidth, innerW: window.innerWidth, over: over };
    }""")


checks = []
console_errors = []
page_errors = []


def check(name, ok, detail=''):
    checks.append({'name': name, 'ok': bool(ok), 'detail': str(detail)[:800]})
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
    pg.wait_for_timeout(400)
    pg.evaluate(SEED)
    pg.evaluate("() => { location.hash = '#/log'; }")
    pg.reload(wait_until='load')
    pg.wait_for_function('() => window.BM && BM.app && BM.app.ctx', timeout=25000)
    pg.wait_for_timeout(1200)


def open_racket_sheet(pg):
    """사용자 경로: MY 탭 → 🎨 내 커스텀 라켓. 버튼이 없으면 직접 openSheet 로 기록."""
    pg.click('[data-tab="my"]')
    pg.wait_for_timeout(600)
    via = 'my-button'
    if pg.evaluate("!!document.querySelector('[data-act=\"racket-sheet\"]')"):
        pg.click('[data-act="racket-sheet"]')
    else:
        via = 'js-openSheet'
        pg.evaluate('BM.racketcustom.openSheet(BM.app.ctx)')
    pg.wait_for_timeout(900)
    return via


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
          const q = '?x=211';
          const sw = await (await fetch('sw.js' + q)).text();
          const idx = await (await fetch('index.html' + q)).text();
          const push = await (await fetch('js/push.js' + q)).text();
          const r3 = await (await fetch('js/racket3d.js' + q)).text();
          const twa = await (await fetch('twa-manifest.json' + q)).json();
          const wp = await (await fetch('wp.html' + q)).text();
          return {
            sw: (sw.match(/var VERSION = '([^']+)'/) || [])[1],
            app: BM.app.version,
            push: (push.match(/version: '([^']+)'/) || [])[1],
            rev: (r3.match(/var REV = '([^']+)'/) || [])[1],
            styles: idx.match(/styles\.css\?v=[0-9-]+/g) || [],
            twaName: twa.appVersionName, twaCode: twa.appVersionCode,
            wpNew: wp.indexOf('shuttlixwp://wallpaper') >= 0 && wp.indexOf('intent://wallpaper') >= 0
                  && wp.indexOf('package=com.shuttlix.wallpaper') >= 0,
            wpCopy: wp.indexOf('라켓 코드 복사') >= 0,
            wpApk: wp.indexOf('11qQGfOpU2XDZrHxv-xnFyUHjYwRzxshh') >= 0
          };
        }""")
        check('%d ⓪ sw.js VERSION = bm-v1.211.0' % W, ver.get('sw') == 'bm-v1.211.0', ver.get('sw'))
        check('%d ⓪ 앱 · 푸시 · 3D REV = v1.211.0' % W,
              ver.get('app') == 'v1.211.0' and ver.get('push') == 'v1.211.0' and ver.get('rev') == '1.211.0',
              {'app': ver.get('app'), 'push': ver.get('push'), 'rev': ver.get('rev')})
        check('%d ⓪ styles.css?v 한 곳 = 20261221-4' % W,
              ver.get('styles') == ['styles.css?v=20261221-4'], ver.get('styles'))
        check('%d ⓪ TWA 1.211.0(206)' % W,
              ver.get('twaName') == '1.211.0' and ver.get('twaCode') == 206,
              {'name': ver.get('twaName'), 'code': ver.get('twaCode')})
        check('%d ⓪ 배포된 wp.html 이 shuttlixwp + intent + 코드 복사 + 앱(v2.1) 링크' % W,
              ver.get('wpNew') and ver.get('wpCopy') and ver.get('wpApk'),
              {'new': ver.get('wpNew'), 'copy': ver.get('wpCopy'), 'apk': ver.get('wpApk')})
        if IS_LIVE:
            pg.wait_for_timeout(1500)
            swc = pg.evaluate("""async () => {
              if (!navigator.serviceWorker) return { na: true };
              const reg = await navigator.serviceWorker.getRegistration();
              const keys = await caches.keys();
              return { keys: keys, active: !!(reg && reg.active), controlled: !!navigator.serviceWorker.controller };
            }""")
            check('%d ⓪ 서비스워커 캐시가 bm-v1.211.0 하나 · activated · controlled' % W,
                  swc.get('keys') == ['bm-v1.211.0'] and swc.get('active') and swc.get('controlled'), swc)

        mo = overflow(pg)
        check('%d B 일지 화면: 가로 넘침 0' % W,
              mo['over'] == [] and mo['scrollW'] <= mo['innerW'] + 1, mo)

        # ---------- C · 라켓 시트 — 바탕화면 카드가 접힘 밖 --------------------------------
        print('  === %d C · 커스텀 라켓 시트 — 폰 바탕화면 카드 ===' % W, flush=True)
        via = open_racket_sheet(pg)
        check('%d C 라켓 시트 열림 (경로: %s)' % (W, via),
              pg.evaluate("!!document.querySelector('.sheet.is-on .rkwp')"),
              via)
        info = pg.evaluate(SHEET_INFO)
        check('%d C 카드는 한 장만 · 3D 쇼룸 바로 아래(.rk3d 다음 형제)' % W,
              info.get('count') == 1 and info.get('wallCount') == 1 and info.get('nextIsWp') is True,
              {'count': info.get('count'), 'nextIsWp': info.get('nextIsWp')})
        check('%d C 저장·공유 접힘은 닫혀 있고 카드는 그 안에 없다' % W,
              info.get('foldOpen') is False and info.get('inClosedFold') is False,
              {'foldOpen': info.get('foldOpen'), 'inClosedFold': info.get('inClosedFold')})
        check('%d C 「📱 폰 바탕화면으로 설정하기」 단추 hidden 없음 · 바로 누를 수 있음' % W,
              info.get('btnHiddenAttr') is False and info.get('btnVisible') is True
              and '📱 폰 바탕화면으로 설정하기' in info.get('btnText', ''),
              {'hidden': info.get('btnHiddenAttr'), 'visible': info.get('btnVisible'), 'text': info.get('btnText')})
        check('%d C 웹 컴팩트 카드 — 제목 줄 숨김 · 높이 ≤ 150 (실측 %s)' % (W, info.get('cardRect', {}).get('h')),
              info.get('cardEnv') == 'web' and info.get('topDisplay') == 'none'
              and info.get('cardRect', {}).get('h', 999) <= 150,
              {'env': info.get('cardEnv'), 'top': info.get('topDisplay'), 'cardRect': info.get('cardRect')})
        check('%d C 안드로이드 웹: 라켓 코드 복사 · 배경화면 앱 받기 링크가 보인다' % W,
              info.get('codeHidden') is False and info.get('apkHidden') is False
              and info.get('apkHref') == APK_URL
              and '라켓 코드 복사' in info.get('linksText', '')
              and '배경화면 앱 받기' in info.get('linksText', ''),
              {'codeHidden': info.get('codeHidden'), 'apkHidden': info.get('apkHidden'), 'apk': info.get('apkHref')})
        check('%d C 링크 두 개가 겹치지 않고 한 줄에 선다 · 가로 넘침 0' % W,
              info.get('linkOverlap') is False and len(info.get('linkRects', [])) == 2
              and info.get('bodyScrollW', 999) <= info.get('bodyClientW', 0) + 1
              and info.get('docScrollW', 999) <= info.get('innerW', 0) + 1,
              {'links': info.get('linkRects'), 'body': [info.get('bodyScrollW'), info.get('bodyClientW')]})
        check('%d C 안내 줄에 바탕화면 안내가 있다' % W, '바탕화면' in info.get('hint', ''), info.get('hint'))
        check('%d C 파츠 선택(rkpik)은 카드 뒤에 그대로 있다' % W, info.get('pickCount') == 1, info.get('pickCount'))

        # 카드를 미니 3D 바로 아래로 스크롤해 화면에 보이게 (1차 → 미니 전한 뒤 2차)
        scroll_card_below_mini(pg)
        pg.wait_for_timeout(450)
        sc = scroll_card_below_mini(pg)
        pg.wait_for_timeout(450)
        vis = visible_at_center(pg, '[data-rk-wallpaper="1"]')
        check('%d C 스크롤 뒤 「📱 폰 바탕화면으로 설정하기」 단추가 화면 안에서 바로 누를 수 있는 자리에 있다 (미니3D 아래)' % W,
              vis.get('ok') is True and vis.get('inView') is True, {'vis': vis, 'scroll': sc})
        mo = overflow(pg)
        sh = pg.evaluate("""() => { const b = document.querySelector('.sheet__body'); const c = document.querySelector('.rkwp');
          return { bW: b.scrollWidth, bC: b.clientWidth, cR: Math.round(c.getBoundingClientRect().right), cL: Math.round(c.getBoundingClientRect().left), iw: window.innerWidth }; }""")
        csp = pg.evaluate('() => window.__csp || []')
        check('%d C 시트 화면: 가로 넘침 0 · CSP 위반 0 (미니3D=%s)' % (W, sc.get('mini')),
              mo['over'] == [] and mo['scrollW'] <= mo['innerW'] + 1 and len(csp) == 0
              and sh['bW'] <= sh['bC'] + 1 and sh['cR'] <= sh['iw'] and sh['cL'] >= 0,
              {'overflow': mo, 'sheet': sh, 'csp': csp[:3]})
        shot('racket-wp-btn')

        # 단추 클릭 → 솔직한 토스트
        pg.click('[data-rk-wallpaper="1"]')
        pg.wait_for_timeout(400)
        tt = toast_text(pg)
        check('%d C 단추 클릭 → "%s"' % (W, HONEST_TOAST),
              tt == HONEST_TOAST, tt)
        appenv = pg.evaluate('() => !!(BM.wallpaper.appEnv && BM.wallpaper.appEnv())')
        check('%d C 앱 밖(웹) 환경으로 판별된다(appEnv=false)' % W, appenv is False, appenv)

        # 라켓 코드 복사 클릭 → 안내 토스트
        pg.click('[data-rk-wallpaper-code="1"]')
        pg.wait_for_timeout(350)
        tt2 = toast_text(pg)
        check('%d C 「라켓 코드 복사」 클릭 → 복사 안내 토스트' % W,
              '라켓 코드를 복사했어요' in tt2 and '붙여넣기 → 적용' in tt2, tt2)

        # 시트 닫기
        pg.click('.sheet__head [data-close]')
        pg.wait_for_timeout(400)
        check('%d C 시트 닫힘' % W, pg.evaluate("!document.querySelector('.sheet.is-on')"))

        # ---------- E · wp.html ----------
        print('  === %d E · wp.html?c=…&tap=smash ===' % W, flush=True)
        csp_before = len(pg.evaluate('() => window.__csp || []'))
        wpurl = WPBASE + '?c=' + urllib.parse.quote(CFG_JSON, safe='') + '&tap=smash'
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
            docScrollW: document.documentElement.scrollWidth, innerW: window.innerWidth,
            overflowX: document.documentElement.scrollWidth > window.innerWidth + 1,
            sizes: Array.from(document.querySelectorAll('.card a, .card button')).map(e => {
              const r = e.getBoundingClientRect();
              return { t: e.textContent.trim().slice(0, 20), w: Math.round(r.width), h: Math.round(r.height) };
            })
          };
        }""")
        check('%d E 제목 "폰 바탕화면으로 보내는 중…"' % W, wp.get('title') == '폰 바탕화면으로 보내는 중…', wp.get('title'))
        check('%d E 주 단추 href = intent://wallpaper?… #Intent;scheme=shuttlixwp;package=com.shuttlix.wallpaper;…end' % W,
              wp.get('goHref', '').startswith('intent://wallpaper?')
              and '#Intent;scheme=shuttlixwp;package=com.shuttlix.wallpaper;' in wp.get('goHref', '')
              and wp.get('goHref', '').endswith(';end')
              and 'tap=smash' in wp.get('goHref', ''), wp.get('goHref')[:260])
        check('%d E 「shuttlixwp:// 로 열기」 href = shuttlixwp://wallpaper?…' % W,
              wp.get('appHref', '').startswith('shuttlixwp://wallpaper?') and 'tap=smash' in wp.get('appHref', ''),
              wp.get('appHref')[:140])
        check('%d E 옛 shuttlix:// 보조 길(옛 앱 패키지 intent)이 남아 있다' % W,
              ('scheme=shuttlix;package=io.github.csw42060713_byte.badminton;' in wp.get('oldHref', '')),
              wp.get('oldHref')[:220])
        check('%d E 「셔틀릭스 배경화면 앱(v2.1) 받기」 링크 = Drive 주소' % W,
              wp.get('apkHref') == APK_URL and '배경화면 앱(v2.1) 받기' in wp.get('apkText', ''),
              {'href': wp.get('apkHref'), 'text': wp.get('apkText')})
        check('%d E 「📋 라켓 코드 복사」 버튼이 보인다' % W,
              '라켓 코드 복사' in wp.get('copyText', ''), wp.get('copyText'))
        check('%d E 카드 버튼·링크 모두 손가락 크기(높이 ≥ 40)이고 가로 넘침 0' % W,
              wp.get('overflowX') is False and all(s['h'] >= 40 for s in wp.get('sizes', []))
              and all(s['w'] > 80 for s in wp.get('sizes', [])), wp.get('sizes'))
        mo = overflow(pg)
        check('%d E wp.html 가로 넘침 0' % W, mo['over'] == [] and mo['scrollW'] <= mo['innerW'] + 1, mo)

        pg.click('#copy')
        pg.wait_for_timeout(450)
        cp = pg.evaluate(r"""async () => {
          const el = document.getElementById('copyok');
          let clip = null, err = null;
          try { clip = await navigator.clipboard.readText(); } catch (e) { err = String(e); }
          return { msg: el ? el.textContent : '', shown: el ? !el.classList.contains('hide') : false,
                   btn: document.getElementById('copy').textContent.trim(), clip: clip, err: err };
        }""")
        check('%d E 「라켓 코드 복사」 클릭 → 성공 안내가 보인다' % W,
              cp.get('shown') is True and '라켓 코드를 복사했어요' in (cp.get('msg') or '')
              and '붙여넣기 → 적용' in (cp.get('msg') or ''),
              {'msg': cp.get('msg'), 'btn': cp.get('btn')})
        check('%d E 클립보드에 들어간 값 = 주소의 c (라켓 설정 JSON)' % W,
              cp.get('clip') == CFG_JSON, {'same': cp.get('clip') == CFG_JSON,
                                          'got': (cp.get('clip') or '')[:60], 'err': cp.get('err')})
        pg.wait_for_timeout(1700)
        missed = pg.evaluate("() => ({ title: document.getElementById('title').textContent.trim(), desc: document.getElementById('desc').textContent })")
        check('%d E 앱이 안 열리면 안내 문구로 바뀐다(textContent) — 라켓 코드 복사·앱(v2.1) 받기 안내' % W,
              missed.get('title') == '앱에서 열리지 않았어요'
              and '라켓 코드 복사' in missed.get('desc', '') and '앱(v2.1) 받기' in missed.get('desc', ''),
              missed)
        mo = overflow(pg)
        csp_now = pg.evaluate('() => window.__csp || []')
        check('%d E wp.html: 가로 넘침 0 · CSP 위반 0' % W,
              mo['over'] == [] and mo['scrollW'] <= mo['innerW'] + 1 and len(csp_now) == csp_before,
              {'overflow': mo, 'csp': csp_now[:3]})
        shot('wp-html')

        # XSS — c·tap 에 태그를 넣어도 글자로만 다룬다
        evil_c = '{"x":"<img src=x onerror=window.__xss=1>"}'
        evil_url = WPBASE + '?c=' + urllib.parse.quote(evil_c, safe='') + '&tap=' + urllib.parse.quote('smash<img src=x onerror=window.__xss=2>', safe='')
        pg.goto(evil_url, wait_until='load')
        pg.wait_for_timeout(500)
        xss = pg.evaluate(r"""() => {
          const app = document.getElementById('app'), old = document.getElementById('old');
          return {
            xss: typeof window.__xss === 'undefined' ? null : window.__xss,
            imgs: document.querySelectorAll('img').length,
            appHref: app ? app.getAttribute('href') : '',
            oldHref: old ? old.getAttribute('href') : '',
            scripts: document.querySelectorAll('script').length
          };
        }""")
        check('%d E XSS: c·tap 에 태그가 들어와도 실행·주입 없음 (img 0 · __xss 없음 · href 인코딩)' % W,
              xss.get('xss') is None and xss.get('imgs') == 0
              and '<' not in (xss.get('appHref') or '') and '<' not in (xss.get('oldHref') or '')
              and xss.get('scripts') == 1,
              xss)
        pg.click('#copy')
        pg.wait_for_timeout(350)
        xss2 = pg.evaluate("() => ({ msg: document.getElementById('copyok').textContent, imgs: document.querySelectorAll('img').length, xss: typeof window.__xss === 'undefined' ? null : window.__xss })")
        check('%d E XSS: 악성 c 도 코드 복사 안내는 글자로만 · 실행 없음' % W,
              xss2.get('xss') is None and xss2.get('imgs') == 0 and '라켓 코드를 복사했어요' in xss2.get('msg', ''), xss2)

        ctx.close()

    # ---------- D · PC(데스크톱 UA) — 주 단추는 숨기지 않고, 누르면 안드로이드 안내 -----------------
    print('\n===== 390x844 (%s · PC 데스크톱 UA) =====' % MODE, flush=True)
    ctx = new_ctx(browser, 390, 844, android=False)
    pg = ctx.new_page()
    hook_logs(pg, 390, 844)
    boot(pg)
    via = open_racket_sheet(pg)
    dinfo = pg.evaluate(SHEET_INFO)
    check('PC ① 웹(데스크톱 UA)에서도 「📱 폰 바탕화면으로 설정하기」 단추는 hidden 없음 · 보임',
          dinfo.get('btnHiddenAttr') is False and dinfo.get('btnVisible') is True
          and '📱 폰 바탕화면으로 설정하기' in dinfo.get('btnText', ''),
          {'hidden': dinfo.get('btnHiddenAttr'), 'visible': dinfo.get('btnVisible')})
    check('PC ② 데스크톱 UA 에서는 앱 전용 줄(다시 고르기·터치 칩·앱 설정) 숨김 · 코드 복사·앱 받기 숨김',
          dinfo.get('codeHidden') is True and dinfo.get('apkHidden') is True
          and dinfo.get('cardEnv') == 'web' and dinfo.get('topDisplay') == 'none', dinfo)
    scroll_card_below_mini(pg)
    pg.wait_for_timeout(450)
    scroll_card_below_mini(pg)
    pg.wait_for_timeout(450)
    visd = visible_at_center(pg, '[data-rk-wallpaper="1"]')
    check('PC ③ 단추가 화면 안에 보이고 클릭 가능', visd.get('ok') is True, visd)
    pg.click('[data-rk-wallpaper="1"]')
    pg.wait_for_timeout(400)
    ttd = toast_text(pg)
    check('PC ④ PC 에서 누르면 "안드로이드 셔틀릭스 앱을 설치하면 폰 바탕화면으로 쓸 수 있어요" 안내',
          '안드로이드 셔틀릭스 앱을 설치하면 폰 바탕화면으로 쓸 수 있어요' in ttd, ttd)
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
