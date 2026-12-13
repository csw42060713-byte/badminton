"""bm-v1.182.0 라이브 검증 — 진입 '두 번 로딩' 제거 · 손가락에 바로 반응하는 터치 (390×844 · 320×568)

· https://csw42060713-byte.github.io/badminton/?nocache=182 를 실브라우저로 엽니다.
· 체험(local) 모드로 열어 서버 DB에는 아무것도 쓰지 않습니다(Supabase·구글·지도 타일 요청은 막습니다).
  A) 배포본 버전 — sw bm-v1.182.0 · BM.app.version v1.182.0 · push v1.182.0 · racket3d REV 1.182.0 ·
     styles.css v=20261213-4 · TWA 1.182.0(178) · 배포된 app.js 에 splashGuard/lightTab/noteNewVersion 있고
     reloadForNewVersion·location.reload() 없음(새 워커가 넘어와도 새로고침하지 않는 코드)
  B) 진입 — 스플래시가 걷힌 순간 이미 본화면이 그려져 있고 스켈레톤이 한 프레임도 보이지 않는다
  C) 터치 — 누를 곳 touch-action: manipulation · 3D 캔버스 none 그대로 · .btn/.tab 전환 60ms
  D) 하단 탭 5개 — 손가락이 닿는 즉시 켜지고(측정) 화면이 바뀐다 · 그리기 160ms 안
  E) 콘솔 오류 0 · 페이지 예외 0 · 가로 넘침 0
· 새 워커 활성화 시 '새로고침 0회'는 같은 코드를 로컬에서 새 워커를 밀어 넣어 확인했습니다
  (test/verify-1213-1900.py C — 라이브에서는 sw.js 를 바꿀 수 없어 배포본 코드·표시로 함께 확인).

  실행:
    LD_LIBRARY_PATH=/workspace/tmp/pwlib162/usr/lib/x86_64-linux-gnu python3 test/verify-1213-1900-live.py
"""
import json
import os

from playwright.sync_api import sync_playwright

BASE = 'https://csw42060713-byte.github.io/badminton/?nocache=182'
ROOT = 'https://csw42060713-byte.github.io/badminton/'
OUT = '/workspace/downloads'
EXE = '/workspace/tmp/chrome159/chrome-headless-shell-linux64/chrome-headless-shell'
VER = 'v1.182.0'

checks = []
errors = []


def check(name, ok, detail=''):
    checks.append({'name': name, 'ok': bool(ok), 'detail': str(detail)[:600]})
    print(('  OK  ' if ok else '  FAIL ') + name + ((' / ' + str(detail)[:240]) if detail else ''), flush=True)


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
      games:[{a:21,b:i%2 ? 18 : 15}], result:'승', note:'라이브 검증 ' + i }));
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
      gone: !sp || (off && op === 0), skel: !!sk,
      view: view ? view.getAttribute('data-view') : ''
    });
    if (performance.now() - t0 < 6000) requestAnimationFrame(sample);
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
    splashOffAt: offAt, splashGoneAt: goneAt, skeletonAtSplashGone: skelAtGone,
    skeletonFramesAfterSplashOff: skelFrames, firstViewAt: viewAt,
    viewBeforeSplashGone: !!(viewAt && goneAt && viewAt <= goneAt),
    version: (window.BM && BM.app && BM.app.version) || '',
    pushVersion: (window.ShuttlixPush && window.ShuttlixPush.version) || '',
    racketRev: (window.BM && BM.racket3d && BM.racket3d.rev) || ''
  };
}
"""

TOUCH = r"""
() => {
  const cs = (sel) => { const e = document.querySelector(sel); return e ? getComputedStyle(e) : null; };
  const dur = (sel) => { const c = cs(sel); return c ? c.transitionDuration.split(',')[0].trim() : ''; };
  return {
    bodyTa: getComputedStyle(document.body).touchAction,
    tabTa: (cs('#tabbar [data-tab="log"]') || {}).touchAction || '',
    btnDur: dur('.btn'),
    tabDur: dur('#tabbar [data-tab="log"]'),
    stylesKey: (document.querySelector('link[rel=stylesheet][href*=styles]') || {}).getAttribute
      ? document.querySelector('link[rel=stylesheet][href*=styles]').getAttribute('href') : ''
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
    let tDown = 0, tClick = 0, tOn = 0, tView = 0, tPaint = 0;
    window.addEventListener('pointerdown', function onDown() { tDown = performance.now(); },
      { once: true, capture: true });
    const main = document.getElementById('main');
    const mo = new MutationObserver(() => {
      if (!tOn && btn.classList.contains('is-on')) tOn = performance.now();
      const v = main.querySelector('[data-view]');
      if (v && v.getAttribute('data-view') === tabId && !tView) {
        tView = performance.now();
        requestAnimationFrame(() => { tPaint = performance.now(); });
      }
    });
    mo.observe(document.body, { subtree: true, attributes: true, attributeFilter: ['class'] });
    mo.observe(main, { subtree: true, childList: true });
    setTimeout(() => {
      mo.disconnect();
      const v = main.querySelector('[data-view]');
      out.msLightFromDown = tDown && tOn ? Math.round(tOn - tDown) : null;
      out.msPaintFromClick = tClick && tPaint ? Math.round(tPaint - tClick) : null;
      out.viewMounted = !!tView;
      out.view = v ? v.getAttribute('data-view') : '';
      res(out);
    }, 1500);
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

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=EXE, args=['--no-sandbox'])

    for vw, vh in [(390, 844), (320, 568)]:
        errors.clear()
        ctx = browser.new_context(viewport={'width': vw, 'height': vh}, has_touch=True, is_mobile=True,
                                  device_scale_factor=2, locale='ko-KR')
        ctx.route('**/supabase.co/**', lambda r: r.abort())
        ctx.route('**/script.google.com/**', lambda r: r.abort())
        ctx.route('**/tile.openstreetmap.org/**', lambda r: r.abort())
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
        page.wait_for_timeout(6000)

        entry = page.evaluate(ENTRY)
        check('%d A BM.app.version' % vw, entry['version'] == VER, entry['version'])
        check('%d A push v1.182.0' % vw, entry['pushVersion'] in (VER, 'v1.182.0'), entry['pushVersion'])
        check('%d A racket3d REV 1.182.0' % vw, entry['racketRev'] in ('1.182.0', None), entry['racketRev'])
        check('%d B 진입: 스플래시 걷힌 순간 스켈레톤 0' % vw,
              entry['skeletonAtSplashGone'] is False and entry['skeletonFramesAfterSplashOff'] == 0,
              'skelAtGone=%s frames=%s' % (entry['skeletonAtSplashGone'], entry['skeletonFramesAfterSplashOff']))
        check('%d B 진입: 본화면이 스플래시보다 먼저' % vw,
              entry['viewBeforeSplashGone'], 'view@%s gone@%s' % (entry['firstViewAt'], entry['splashGoneAt']))

        touch = page.evaluate(TOUCH)
        check('%d C body touch-action' % vw, touch['bodyTa'] == 'manipulation', touch['bodyTa'])
        check('%d C 하단 탭 touch-action' % vw, touch['tabTa'] == 'manipulation', touch['tabTa'])
        check('%d C .btn 전환 60ms' % vw, touch['btnDur'].startswith('0.06s'), touch['btnDur'])
        check('%d C .tab 전환 60ms' % vw, touch['tabDur'].startswith('0.06s'), touch['tabDur'])
        check('%d C styles.css v=20261213-4' % vw, 'v=20261213-4' in touch['stylesKey'], touch['stylesKey'])

        for tab in ['matching', 'community', 'coach', 'my', 'log']:
            page.wait_for_timeout(400)
            tp = page.evaluate(TAB_PROBE, tab)
            check('%d D 탭 %s 즉시 점등' % (vw, tab),
                  tp.get('msLightFromDown') is not None and tp['msLightFromDown'] <= 30, tp.get('msLightFromDown'))
            check('%d D 탭 %s 화면 전환' % (vw, tab),
                  tp.get('viewMounted') and tp.get('view') == tab, tp)
            check('%d D 탭 %s 그리기 160ms 안' % (vw, tab),
                  tp.get('msPaintFromClick') is not None and tp['msPaintFromClick'] <= 160, tp.get('msPaintFromClick'))
            ov = page.evaluate(OVERFLOW)
            check('%d E 탭 %s 가로 넘침 0' % (vw, tab), ov['docW'] <= vw and ov['spill'] == 0, ov)

        if vw == 390:
            page.screenshot(path=os.path.join(OUT, 'live-1213-1900-390.png'))
        else:
            page.screenshot(path=os.path.join(OUT, 'live-1213-1900-320.png'))
        check('%d E 콘솔 오류 0 · 예외 0' % vw,
              len([e for e in errors if 'GSI' not in e and '403' not in e]) == 0, errors[:3])
        ctx.close()

    # ---------------- A: 배포 파일 버전·코드 ----------------
    ctx = browser.new_context(locale='ko-KR')
    page = ctx.new_page()
    page.goto(ROOT + 'twa-manifest.json?cb=182', wait_until='load')
    twa = json.loads(page.inner_text('body'))
    check('A TWA 1.182.0 (178)', twa.get('appVersionName') == '1.182.0' and twa.get('appVersionCode') == 178,
          '%s/%s' % (twa.get('appVersionName'), twa.get('appVersionCode')))
    page.goto(ROOT + 'sw.js?cb=182', wait_until='load')
    sw = page.inner_text('body')
    check('A sw.js bm-v1.182.0', "var VERSION = 'bm-v1.182.0'" in sw, sw[:40])
    page.goto(ROOT + 'app.js?cb=182', wait_until='load')
    app = page.inner_text('body')
    check('A app.js splashGuard', 'splashGuard = setTimeout(hideSplash, 2500);' in app, 'splashGuard')
    check('A app.js lightTab', 'function lightTab(id) {' in app, 'lightTab')
    check('A app.js noteNewVersion', 'function noteNewVersion() {' in app, 'noteNewVersion')
    check('A app.js 새로고침 코드 없음',
          'reloadForNewVersion' not in app and 'location.reload();' not in app and 'bm_sw_reloaded_at' not in app,
          'reload 코드 0')
    check('A app.js booting(첫 화면 한 번만)', 'if (booting) return;' in app, 'booting')
    page.goto(ROOT + 'js/util.js?cb=182', wait_until='load')
    check('A util.js afterPaint', 'afterPaint: afterPaint' in page.inner_text('body'), 'afterPaint')
    ctx.close()
    browser.close()

bad = [c for c in checks if not c['ok']]
summary = {'version': VER, 'passed': len(checks) - len(bad), 'total': len(checks), 'checks': checks}
with open(os.path.join(OUT, 'verify-1213-1900-live.json'), 'w', encoding='utf-8') as f:
    json.dump(summary, f, ensure_ascii=False, indent=1)
print('\n%d/%d 통과%s' % (summary['passed'], summary['total'], (' · 실패 %d' % len(bad)) if bad else ''))
if bad:
    for c in bad:
        print('  FAIL ' + c['name'] + ' / ' + c['detail'])
    raise SystemExit(1)
