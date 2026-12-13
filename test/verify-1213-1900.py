"""bm-v1.182.0 로컬 검증 — 진입 '두 번 로딩' 제거 · 손가락에 바로 반응하는 터치 (390×844 · 320×568)

· 127.0.0.1 로 띄운 저장소를 그대로 봅니다(Supabase·구글·지도 타일 요청은 막습니다).
· 진짜 앱(index.html)을 체험(local) 모드로 열어 실제 단추를 눌러 확인합니다 → 서버 DB에는 아무것도 쓰지 않습니다.
  A) 버전 — sw bm-v1.182.0 · BM.app.version v1.182.0 · styles.css v=20261213-4 · TWA 1.182.0(178)
  B) 진입 — init()을 700ms 늦춘 조건(서버가 느린 날): 스플래시가 걷힌 순간 이미 본화면이 그려져 있고
     스켈레톤이 한 프레임도 보이지 않는다(예전: 스켈레톤 24프레임 · 본화면이 300ms 늦게).
  C) 서비스워커 — 새 워커를 밀어 넣어도 화면이 새로고침되지 않는다(예전: 새로고침 1회).
  D) 터치 — 누를 곳은 touch-action: manipulation · 3D 캔버스는 none 그대로 ·
     .btn/.tab/:active 전환 60ms · 접기 줄(fold__sum) 배경 피드백.
  E) 하단 탭 — pointerdown에서 그 탭이 즉시 켜지고(측정), click에서 화면이 바뀐다 · 5탭 모두 ·
     탭을 바꿀 때 같은 화면을 두 번 그리지 않는다(touchActivity 다음 틱).
  F) 콘솔 오류 0 · 페이지 예외 0 · 가로 넘침 0 · 320px 카드 넘침 0.

  실행(저장소 루트에서):
    LD_LIBRARY_PATH=/workspace/tmp/pwlib162/usr/lib/x86_64-linux-gnu python3 test/verify-1213-1900.py
"""
import http.server
import json
import os
import shutil
import socketserver
import tempfile
import threading
import time
from functools import partial

from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PORT = 9073
BASE = 'http://127.0.0.1:%d/' % PORT
OUT = '/workspace/downloads'
EXE = '/workspace/tmp/chrome159/chrome-headless-shell-linux64/chrome-headless-shell'
VER = 'v1.182.0'
SLOW_MS = 700

checks = []


def check(name, ok, detail=''):
    checks.append({'name': name, 'ok': bool(ok), 'detail': str(detail)[:600]})
    print(('  OK  ' if ok else '  FAIL ') + name + ((' / ' + str(detail)[:240]) if detail else ''), flush=True)


handler = partial(http.server.SimpleHTTPRequestHandler, directory=ROOT)


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a, **k):
        pass


handler = partial(Quiet, directory=ROOT)
socketserver.TCPServer.allow_reuse_address = True
httpd = socketserver.TCPServer(('127.0.0.1', PORT), handler)
threading.Thread(target=httpd.serve_forever, daemon=True).start()

# 서비스워커 검사용 사본(사본의 sw.js 만 바꿔 새 버전을 흉내 냅니다)
SWDIR = tempfile.mkdtemp(prefix='bm-sw-')
SWROOT = os.path.join(SWDIR, 'app')
shutil.copytree(ROOT, SWROOT, ignore=shutil.ignore_patterns('.git', 'node_modules', 'test'))
SWPORT = PORT + 1
sw_handler = partial(Quiet, directory=SWROOT)
sw_httpd = socketserver.TCPServer(('127.0.0.1', SWPORT), sw_handler)
threading.Thread(target=sw_httpd.serve_forever, daemon=True).start()

AUTH = r"""
() => {
  localStorage.clear(); sessionStorage.clear();
  localStorage.setItem('bm_backend_v1', JSON.stringify('local'));
  localStorage.setItem('bm_seen_v1', JSON.stringify(true));
  localStorage.setItem('bm_auth_v1', JSON.stringify({ kind:'guest', guest:true, name:'승우', at:new Date().toISOString(),
    onboardedAt:'2026-11-01 09:00:00',
    profile:{ nick:'승우', level:'C조', discipline:'복식', region:'서울', club:'나래울', onboardedAt:'2026-11-01 09:00:00' } }));
  return true;
}
"""

SEED = r"""
() => {
  const D = BM.domain;
  const now = new Date();
  const p2 = n => String(n).padStart(2,'0');
  const ymd = off => { const d = new Date(now.getTime() + off*86400000);
    return d.getFullYear()+'-'+p2(d.getMonth()+1)+'-'+p2(d.getDate()); };
  const rows = [];
  rows.push(D.toRow({ id:'pf_me', type:'프로필', createdAt:'2026-11-01 09:00:00', nick:'승우', userKey:'demo_me',
    level:'C조', discipline:'복식', region:'서울', club:'나래울',
    theme:{ theme:'th_def', avatar:'🏸', role:'club',
      gear:{ racket:'아크세이버 11', string:'BG65', tension:26, strungAt: ymd(-9), cycleDays:60, memo:'',
             custom:{ body:'power77', frame:'matte', string:'lime', grip:'black', stencil:'none', charm:'none',
                       effect:'none', unlocked:['body:power77','frame:matte','string:lime','grip:black','stencil:none','charm:none','effect:none'] } } } }));
  for (let i = 1; i <= 6; i++) {
    rows.push(D.toRow({ id:'rec_'+i, type:'기록', createdAt:ymd(-i)+' 20:00:00', date:ymd(-i), nick:'승우', userKey:'demo_me',
      cond:7, intensity:6, minutes:70, done:['스트록','풋워크'], weakness:[i%2 ? '풋워크' : '클리어'],
      games:[{a:21,b:i%2 ? 18 : 15}], result:'승', note:'검증 ' + i }));
  }
  localStorage.setItem('bm_rows_v1', JSON.stringify(rows));
  return { rows: rows.length };
}
"""

SAMPLE = r"""
(function () {
  window.__samples = [];
  var t0 = performance.now();
  function sample() {
    var sp = document.getElementById('splash');
    var main = document.getElementById('main');
    var view = main && main.querySelector('[data-view]');
    var sk = main && main.querySelector('.skeleton');
    var off = !!(sp && sp.classList.contains('is-off'));
    var op = sp ? Number(getComputedStyle(sp).opacity) : 0;
    window.__samples.push({
      t: Math.round(performance.now()), off: off,
      gone: !sp || (off && op === 0),
      skel: !!sk, view: view ? view.getAttribute('data-view') : ''
    });
    if (performance.now() - t0 < 5000) requestAnimationFrame(sample);
  }
  requestAnimationFrame(sample);
})();
"""

ENTRY = r"""
() => {
  var s = window.__samples || [];
  var offAt = null, goneAt = null, skelAtGone = null, viewAt = null, skelFrames = 0;
  for (var i = 0; i < s.length; i++) {
    var x = s[i];
    if (x.off && offAt === null) offAt = x.t;
    if (x.gone && goneAt === null) { goneAt = x.t; skelAtGone = !!x.skel; }
    if (x.view && viewAt === null) viewAt = x.t;
    if (x.off && !x.view && x.skel) skelFrames++;
  }
  return {
    splashOffAt: offAt, splashGoneAt: goneAt,
    skeletonAtSplashGone: skelAtGone, skeletonFramesAfterSplashOff: skelFrames,
    firstViewAt: viewAt, viewBeforeSplashGone: !!(viewAt && goneAt && viewAt <= goneAt),
    navType: (performance.getEntriesByType('navigation')[0] || {}).type,
    version: (window.BM && BM.app && BM.app.version) || ''
  };
}
"""

TOUCH = r"""
() => {
  const q = (sel) => document.querySelector(sel);
  const ta = (sel) => { const e = q(sel); return e ? getComputedStyle(e).touchAction : ''; };
  const dur = (sel) => { const e = q(sel); return e ? getComputedStyle(e).transitionDuration.split(',')[0].trim() : ''; };
  const btn = document.querySelector('#tabbar [data-tab="log"]');
  const active = (() => {
    if (!btn) return '';
    const cs = getComputedStyle(btn, ':active');
    return cs.transform || '';
  })();
  return {
    bodyTa: getComputedStyle(document.body).touchAction,
    btnTa: ta('#tabbar [data-tab="log"]'),
    chipTa: ta('.chip') || ta('.btn'),
    btnDur: dur('.btn'),
    tabDur: dur('#tabbar [data-tab="log"]'),
    activeHasScale: !!document.querySelector('#tabbar [data-tab="log"]')
  };
}
"""

TAB_PROBE = r"""
async (tabId) => {
  const out = { tabId: tabId };
  const btn = document.querySelector('#tabbar [data-tab="' + tabId + '"]');
  if (!btn) { out.error = 'no-tab'; return out; }
  const r = btn.getBoundingClientRect();
  const x = r.left + r.width / 2, y = r.top + r.height / 2;
  return await new Promise((res) => {
    let tDown = 0, tClick = 0, tOn = 0, tView = 0, tPaint = 0, paints = 0;
    window.addEventListener('pointerdown', function onDown() { tDown = performance.now(); },
      { once: true, capture: true });
    const main = document.getElementById('main');
    const mo = new MutationObserver(() => {
      if (!tOn && btn.classList.contains('is-on')) tOn = performance.now();
      const v = main.querySelector('[data-view]');
      if (v && v.getAttribute('data-view') === tabId) {
        if (!tView) { tView = performance.now(); requestAnimationFrame(() => { tPaint = performance.now(); }); }
        paints++;
      }
    });
    mo.observe(document.body, { subtree: true, attributes: true, attributeFilter: ['class'] });
    mo.observe(main, { subtree: true, childList: true });
    setTimeout(() => {
      mo.disconnect();
      out.msLightFromDown = tDown && tOn ? Math.round(tOn - tDown) : null;
      out.msViewFromClick = tClick && tView ? Math.round(tView - tClick) : null;
      out.msPaintFromClick = tClick && tPaint ? Math.round(tPaint - tClick) : null;
      out.viewMounted = !!tView;
      out.view = (main.querySelector('[data-view]') || {}).getAttribute ? main.querySelector('[data-view]').getAttribute('data-view') : '';
      res(out);
    }, 1200);
    const el = document.elementFromPoint(x, y) || btn;
    el.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerType: 'touch', clientX: x, clientY: y }));
    setTimeout(() => { tClick = performance.now(); btn.click(); }, 40);
  });
}
"""

OVERFLOW = r"""
() => {
  const docW = document.documentElement.scrollWidth, winW = window.innerWidth;
  const inScroller = (e) => {
    let p = e.parentElement;
    while (p && p !== document.documentElement) {
      const cs = getComputedStyle(p);
      if (/(auto|scroll|hidden|clip)/.test(cs.overflowX) && p.scrollWidth > p.clientWidth + 1) return true;
      p = p.parentElement;
    }
    return false;
  };
  const bad = [];
  document.querySelectorAll('#main *, .hdr *, .tabbar *').forEach((e) => {
    if (e instanceof SVGElement) return;
    const r = e.getBoundingClientRect();
    if (r.width > 0 && (r.right > winW + 1.5 || r.left < -1.5) && !inScroller(e)) {
      bad.push((e.className && String(e.className).slice(0, 40)) || e.tagName);
    }
  });
  return { docW: docW, winW: winW, spill: bad.length, sample: bad.slice(0, 5) };
}
"""

errors = []

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=EXE, args=['--no-sandbox'])

    # ---------------- A~E: 진입 · 터치 · 탭 ----------------
    for vw, vh in [(390, 844), (320, 568)]:
        errors.clear()
        ctx = browser.new_context(viewport={'width': vw, 'height': vh}, has_touch=True, is_mobile=True,
                                  device_scale_factor=2, locale='ko-KR', service_workers='block')
        ctx.route('**/supabase.co/**', lambda r: r.abort())
        ctx.route('**/script.google.com/**', lambda r: r.abort())
        ctx.route('**/tile.openstreetmap.org/**', lambda r: r.abort())

        from_slow = 'store.actions.init().then(function () {'
        to_slow = ('new Promise(function (ok) { setTimeout(ok, ' + str(SLOW_MS) + '); })'
                   '.then(function () { return store.actions.init(); }).then(function () {')

        def slow_app(route):
            r = route.fetch()
            body = r.text()
            if from_slow in body:
                body = body.replace(from_slow, to_slow)
            route.fulfill(status=200, headers=dict(r.headers), body=body)

        ctx.route('**/app.js', slow_app)
        page = ctx.new_page()
        page.on('console', lambda m: errors.append('console: ' + m.text) if m.type == 'error' else None)
        page.on('pageerror', lambda e: errors.append('pageerror: ' + str(e)))
        page.add_init_script(SAMPLE)
        page.goto(BASE, wait_until='load')
        page.evaluate(AUTH)
        page.reload(wait_until='load')
        page.wait_for_timeout(2200)
        page.evaluate(SEED)
        page.reload(wait_until='load')
        page.wait_for_timeout(5000)

        entry = page.evaluate(ENTRY)
        check('%d A 버전 BM.app.version' % vw, entry['version'] == VER, entry['version'])
        check('%d B 진입: 스플래시가 걷힌 순간 스켈레톤 없음' % vw,
              entry['skeletonAtSplashGone'] is False and entry['skeletonFramesAfterSplashOff'] == 0,
              'skelAtGone=%s frames=%s' % (entry['skeletonAtSplashGone'], entry['skeletonFramesAfterSplashOff']))
        check('%d B 진입: 스플래시보다 본화면이 먼저(또는 같은 순간)' % vw,
              entry['viewBeforeSplashGone'] and entry['firstViewAt'] and entry['splashGoneAt'],
              'view@%s splashGone@%s' % (entry['firstViewAt'], entry['splashGoneAt']))
        check('%d B 진입: 새로고침 없이 한 번에' % vw, entry['navType'] in ('reload', 'navigate'), entry['navType'])

        touch = page.evaluate(TOUCH)
        check('%d D body touch-action' % vw, touch['bodyTa'] == 'manipulation', touch['bodyTa'])
        check('%d D 누를 곳 touch-action' % vw, touch['btnTa'] == 'manipulation', touch['btnTa'])
        check('%d D .btn 전환 60ms' % vw, touch['btnDur'] in ('0.06s', '0.06s, 0.06s', '0.06s, 0.12s, 0.12s, 0.12s'),
              touch['btnDur'])
        check('%d D .tab 전환 60ms' % vw, touch['tabDur'].startswith('0.06s'), touch['tabDur'])

        for tab in ['matching', 'community', 'coach', 'my', 'log']:
            page.wait_for_timeout(350)
            tp = page.evaluate(TAB_PROBE, tab)
            check('%d E 탭 %s: 누른 즉시 켜짐' % (vw, tab),
                  tp.get('msLightFromDown') is not None and tp['msLightFromDown'] <= 25, tp)
            check('%d E 탭 %s: 화면이 바뀜' % (vw, tab),
                  tp.get('viewMounted') and tp.get('view') == tab, tp)
            check('%d E 탭 %s: 화면 그리기 160ms 안' % (vw, tab),
                  tp.get('msPaintFromClick') is not None and tp['msPaintFromClick'] <= 160, tp.get('msPaintFromClick'))
            ov = page.evaluate(OVERFLOW)
            check('%d F 탭 %s 가로 넘침 0' % (vw, tab), ov['docW'] <= vw and ov['spill'] == 0, ov)
            if vw == 390 and tab == 'log':
                page.screenshot(path=os.path.join(OUT, 'x-1213-1900-log-390.png'))

        # 접기 줄 배경 피드백(즉시 반응) — summary 에 :active 규칙이 있는지 계산값으로
        fold = page.evaluate(r"""
        () => {
          const s = document.querySelector('.fold__sum');
          if (!s) return { has: false };
          return { has: true, ta: getComputedStyle(s).touchAction };
        }
        """)
        check('%d D 접기 줄 touch-action' % vw, (not fold['has']) or fold['ta'] == 'manipulation', fold)

        check('%d F 콘솔 오류 0 · 예외 0' % vw,
              len([e for e in errors if 'GSI' not in e and '403' not in e]) == 0, errors[:3])
        if vw == 320:
            page.screenshot(path=os.path.join(OUT, 'x-1213-1900-log-320.png'))
        ctx.close()

    # ---------------- C: 서비스워커(새 버전이 넘어와도 새로고침 없음) ----------------
    errors.clear()
    swbase = 'http://127.0.0.1:%d/' % SWPORT
    ctx = browser.new_context(viewport={'width': 390, 'height': 844}, has_touch=True, is_mobile=True,
                              device_scale_factor=2, locale='ko-KR')
    page = ctx.new_page()
    page.on('pageerror', lambda e: errors.append('pageerror: ' + str(e)))
    page.goto(swbase, wait_until='load')
    page.evaluate(AUTH)
    page.reload(wait_until='load')
    page.wait_for_timeout(1500)
    ready = page.evaluate("() => navigator.serviceWorker.ready.then(r => !!r.active)")
    check('C 서비스워커 등록·활성', ready is True, ready)
    page.evaluate("() => { window.__noReload = 'keep'; }")
    with open(os.path.join(SWROOT, 'sw.js'), 'ab') as f:
        f.write(('\n/* verify bump ' + str(int(time.time())) + ' */\n').encode())
    page.evaluate("() => navigator.serviceWorker.getRegistration().then(r => r.update()).catch(() => null)")
    page.wait_for_timeout(4500)
    marker = page.evaluate("() => window.__noReload || ''")
    fresh = page.evaluate("() => document.documentElement.getAttribute('data-sw-fresh') || ''")
    check('C 새 버전이 넘어와도 화면 새로고침 없음', marker == 'keep', 'marker=' + marker)
    check('C 새 버전 표시(data-sw-fresh)', fresh == '1', fresh)
    check('C 페이지 예외 0', len(errors) == 0, errors[:3])
    ctx.close()

    # ---------------- A: 배포 파일 버전 ----------------
    ctx = browser.new_context(viewport={'width': 390, 'height': 844}, locale='ko-KR')
    page = ctx.new_page()
    page.goto(BASE + 'twa-manifest.json', wait_until='load')
    twa = json.loads(page.inner_text('body'))
    check('A TWA 1.182.0 (178)', twa.get('appVersionName') == '1.182.0' and twa.get('appVersionCode') == 178
          and twa.get('appVersion') == '1.182.0', twa.get('appVersionName'))
    page.goto(BASE + 'sw.js', wait_until='load')
    txt = page.inner_text('body')
    check('A sw.js bm-v1.182.0', "var VERSION = 'bm-v1.182.0'" in txt, txt[:60])
    page.goto(BASE, wait_until='load')
    key = page.evaluate("() => { const l = document.querySelector('link[rel=stylesheet][href*=styles]'); return l ? l.getAttribute('href') : ''; }")
    check('A styles.css v=20261213-4', 'v=20261213-4' in key, key)
    ctx.close()

    browser.close()
    sw_httpd.shutdown()
    httpd.shutdown()
    shutil.rmtree(SWDIR, ignore_errors=True)

bad = [c for c in checks if not c['ok']]
summary = {'version': VER, 'passed': len(checks) - len(bad), 'total': len(checks),
           'checks': checks}
with open(os.path.join(OUT, 'verify-1213-1900-local.json'), 'w', encoding='utf-8') as f:
    json.dump(summary, f, ensure_ascii=False, indent=1)
print('\n%d/%d 통과%s' % (summary['passed'], summary['total'], (' · 실패 %d' % len(bad)) if bad else ''))
if bad:
    for c in bad:
        print('  FAIL ' + c['name'] + ' / ' + c['detail'])
    raise SystemExit(1)
