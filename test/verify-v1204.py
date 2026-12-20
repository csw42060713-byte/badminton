# -*- coding: utf-8 -*-
"""bm-v1.204.0 — Day 31 URL 해시(#/탭) ↔ 탭 양방향 동기화 · 크림슨 카본 103품목 (로컬 · 라이브 공용)

  A) 버전/캐시 키 — sw.js bm-v1.204.0 · app.js/js/push.js v1.204.0 · js/racket3d.js REV 1.204.0
     · styles.css?v=20261220-1 · twa-manifest 1.204.0(200) · js/tabhash.js 로드
  B) Day 31 URL 해시 ↔ 탭 (390×844 · 320×568)
     - 다섯 탭 클릭 → 주소 #/탭 → 새로고침해도 그 탭 유지
     - #/matching · #/my 직접 접속, 줄여 쓴 #/match → matching·정식 주소
     - hashchange(#/coach) 반영, 모르는 주소는 탭을 바꾸지 않음
     - OAuth 콜백 해시(#error=…·#access_token=…)는 탭으로 오해하지 않고 덮어쓰지 않는다
     - history.state.bmOverlay 는 탭을 옮겨도 보존되고, 시트 닫기 back 이 정리한다
  C) 크림슨 카본(crimson_carbon) — #9e1f24 · 3❤ 에픽 · 무광, 프레임 18종 · 103품목
     - 2D SVG·캔버스 픽셀, 공유 카드 모델, 폰 바탕화면 설정
     - 꾸미기 시트 프레임 탭 칸 → 미리보기 → [❤ 3개로 열기] 실제 착용 → 3D 쇼룸 캡처
  D) 가로 넘침 0 · 겹침 0 · CSP 위반 0 · 콘솔 0 · 예외 0
  E) 캡처 — racket-crimson-chip · racket-crimson · racket-crimson-3d (390/320)

  실행:
    LD_LIBRARY_PATH=/workspace/tmp/syslibs/usr/lib/x86_64-linux-gnu python3 test/verify-v1204.py local
    LD_LIBRARY_PATH=/workspace/tmp/syslibs/usr/lib/x86_64-linux-gnu python3 test/verify-v1204.py live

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
PORT = 9014
OUT = '/workspace/work/bm-check/downloads'
PREFIX = 'live-1220-204' if IS_LIVE else 'local-1220-204'
BASE = ('https://csw42060713-byte.github.io/badminton/?nocache=204' if IS_LIVE
        else 'http://127.0.0.1:%d/index.html?nocache=204' % PORT)
REPORT = os.path.join(OUT, 'verify-1220-204-%s.json' % MODE)
os.makedirs(OUT, exist_ok=True)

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
  rows.push(D.toRow({ id:'pf_p1220', type:'프로필', createdAt: stamp(-40, 9, 0), date: ymd(0),
    nick:'조환비', userKey: meKey, level:'C조', discipline:'복식', region:'경기',
    club:'나래울', theme:{ theme:'th_def', avatar:'🏸' } }));
  const add = (off, extra) => rows.push(D.toRow(Object.assign({
    id:'rec_p1220_' + Math.abs(off), type:'기록', createdAt: stamp(off, 19, 0), date: ymd(off),
    userKey: meKey, nick:'조환비', cond:6, intensity:6, minutes:60, done:[], weakness:[], pain:[], games:[], note:''
  }, extra || {})));
  add(-3, { weakness:['드라이브'] });
  add(-10, { weakness:['드라이브'] });
  add(-17, { weakness:['풋워크'] });
  add(-24, {});
  localStorage.setItem(rowsKey, JSON.stringify(rows));
  localStorage.setItem('bm_cache_v1', JSON.stringify({ me: { key: meKey, nick:'조환비',
    level:'C조', discipline:'복식', theme:{ theme:'th_def' } } }));
  return rows.length;
}
"""

CRIMSON_JS = r"""
() => {
  const RC = BM.racketcustom;
  const list = RC.itemsOf('frame');
  const it = RC.itemOf('frame', 'crimson_carbon');
  const svg = RC.svg({ frame: 'crimson_carbon', unlocked: ['frame:crimson_carbon'] });
  let crimsonPx = 0, totalPx = 0;
  try {
    const cv = document.createElement('canvas');
    cv.width = 320; cv.height = 420;
    const g = cv.getContext('2d');
    RC.drawRacket(g, 160, 210, 320, { frame: 'crimson_carbon', unlocked: ['frame:crimson_carbon'] }, {});
    const d = g.getImageData(0, 0, 320, 420).data;
    for (let i = 0; i < d.length; i += 4) {
      if (d[i + 3] < 20) continue;
      totalPx++;
      if (d[i] > d[i + 1] * 1.4 && d[i] > d[i + 2] * 1.4 && d[i] > 40) crimsonPx++;
    }
  } catch (e) { crimsonPx = -1; }
  const model = RC.cardModel({ me: { key: 'u1', nick: '승우',
    theme: { gear: { custom: { frame: 'crimson_carbon', unlocked: ['frame:crimson_carbon'] } } } } });
  const cardFrame = (model.parts || []).filter(p => p.slot === 'frame')[0] || {};
  const cfg = BM.wallpaper.configOf({ me: { nick: '승우',
    theme: { gear: { custom: { frame: 'crimson_carbon', unlocked: ['frame:crimson_carbon'] } } } } }, 'smash');
  let parts = 0;
  Object.keys(RC.PARTS).forEach(s => { parts += RC.itemsOf(s).length; });
  return {
    count: list.length, ids: list.map(x => x.id), it: it ? {
      name: it.name, color: it.color, heart: it.heart, rarity: it.rarity,
      finish: it.finish, shine: it.shine, note: it.note } : null,
    price: RC.priceOf('frame', 'crimson_carbon'),
    svgHas: svg.indexOf('#9e1f24') >= 0, svgCobalt: svg.indexOf('#1e4fa3') >= 0,
    crimsonPx: crimsonPx, totalPx: totalPx,
    cardFrame: { name: cardFrame.name, color: cardFrame.color },
    cfg: { frame: cfg.frame, frameColor: cfg.frameColor },
    parts: parts, total: parts + Object.keys(RC.BODIES).length,
    th: BM.tabHash ? { tabs: BM.tabHash.TABS, hashOf: BM.tabHash.hashOf('my'),
      oauth: BM.tabHash.isOAuthHash('#error=access_denied&error_description=x'),
      parseMatching: BM.tabHash.parse('#/matching').tab } : null
  };
}
"""

checks = []
console_errors = []
page_errors = []


def check(name, ok, detail=''):
    checks.append({'name': name, 'ok': bool(ok), 'detail': str(detail)[:800]})
    print(('  OK   ' if ok else '  FAIL ') + name + ((' / ' + str(detail)[:300]) if detail else ''), flush=True)


def overflow(pg):
    return pg.evaluate("""() => {
      const de = document.documentElement;
      const scrolls = (el) => {
        let p = el.parentElement;
        while (p && p !== document.body) {
          const s = getComputedStyle(p);
          if (/(auto|scroll)/.test(s.overflowX)) return true;
          p = p.parentElement;
        }
        return false;
      };
      const over = Array.from(document.querySelectorAll('main *'))
        .filter(el => { const r = el.getBoundingClientRect();
          return r.width > 0 && (r.right > window.innerWidth + 1 || r.left < -1) && !scrolls(el); })
        .slice(0, 6).map(el => (el.className || el.tagName) + ':' + Math.round(el.getBoundingClientRect().right));
      return { scrollW: de.scrollWidth, innerW: window.innerWidth, over: over };
    }""")


def overlap(pg, sel='button, a, input, summary'):
    return pg.evaluate("""(sel) => {
      const hiddenFold = (el) => {
        let p = el;
        while (p && p !== document.body) {
          if (p.tagName === 'DETAILS' && !p.open) {
            const s = p.querySelector(':scope > summary');
            if (!s || !s.contains(el)) return true;
          }
          p = p.parentElement;
        }
        p = el;
        while (p && p !== document.body) {
          if (getComputedStyle(p).contentVisibility === 'hidden') return true;
          p = p.parentElement;
        }
        return !!el.closest('[hidden]');
      };
      const vis = (el) => {
        if (el.closest('#tabbar') || hiddenFold(el)) return null;
        let p = el;
        while (p && p !== document.body) {
          const s = getComputedStyle(p);
          if (s.position === 'fixed' || s.position === 'sticky') return null;
          p = p.parentElement;
        }
        const r = el.getBoundingClientRect();
        if (r.width < 4 || r.height < 4) return null;
        const s = getComputedStyle(el);
        if (s.visibility === 'hidden' || s.display === 'none' || Number(s.opacity) === 0) return null;
        if (r.bottom < 0 || r.top > window.innerHeight * 3) return null;
        return r;
      };
      const els = Array.from(document.querySelectorAll(sel)).map(el => ({ el, r: vis(el) })).filter(x => x.r);
      const hits = [];
      for (let i = 0; i < els.length; i++) {
        for (let j = i + 1; j < els.length; j++) {
          const a = els[i].r, b = els[j].r;
          if (els[i].el.contains(els[j].el) || els[j].el.contains(els[i].el)) continue;
          const w = Math.min(a.right, b.right) - Math.max(a.left, b.left);
          const h = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
          if (w > 4 && h > 4) {
            const t = (el) => (el.getAttribute('data-act') || el.getAttribute('data-chip') ||
              el.getAttribute('data-tab') || el.textContent || '').trim().slice(0, 18);
            hits.push(t(els[i].el) + ' × ' + t(els[j].el));
          }
        }
      }
      return hits.slice(0, 6);
    }""", sel)


def wait_app(pg, timeout=25000):
    pg.wait_for_function('() => window.BM && BM.app && BM.app.ctx && BM.app.ctx.store && BM.app.ctx.store.state.ready', timeout=timeout)
    pg.wait_for_timeout(500)


def boot(pg):
    profile = {'nick': '조환비', 'level': 'C조', 'discipline': '복식',
               'region': '경기', 'club': '나래울', 'onboardedAt': '2026-11-01 09:00:00'}
    pg.goto(BASE, wait_until='load')
    pg.evaluate(AUTH, profile)
    pg.reload(wait_until='load')
    wait_app(pg)
    n = pg.evaluate(SEED)
    pg.evaluate("() => { location.hash = '#/log'; }")
    pg.reload(wait_until='load')
    wait_app(pg)
    pg.wait_for_timeout(900)
    return n


with sync_playwright() as p:
    browser = p.chromium.launch(args=['--enable-unsafe-swiftshader'])
    for (W, H) in [(390, 844), (320, 568)]:
        print('\n===== %dx%d (%s) =====' % (W, H, MODE), flush=True)
        ctx = browser.new_context(viewport={'width': W, 'height': H}, device_scale_factor=2,
                                  is_mobile=True, has_touch=True, locale='ko-KR',
                                  service_workers='allow')
        ctx.route('**/*', lambda r: r.abort() if any(x in r.request.url for x in (
            'supabase.co', 'jsdelivr', 'tile.openstreetmap', 'fonts.g', 'google-analytics',
            'googletag', 'pagead2', 'doubleclick', 'accounts.google.com', 'gstatic.com')) else r.continue_())
        ctx.add_init_script(CSP_HOOK)
        pg = ctx.new_page()
        pg.on('console', lambda m: console_errors.append('%dx%d %s' % (W, H, m.text))
              if m.type == 'error' and 'ERR_FAILED' not in m.text else None)
        pg.on('pageerror', lambda e: page_errors.append('%dx%d %s' % (W, H, e)))

        def shot(name, clip=None):
            path = OUT + '/' + PREFIX + '-' + name + ('' if W == 390 else '-320') + '.png'
            if clip:
                pg.screenshot(path=path, clip=clip)
            else:
                pg.screenshot(path=path)
            print('  shot ' + os.path.basename(path), flush=True)

        # ---------- A · 버전/캐시 키 ----------
        boot(pg)
        ver = pg.evaluate(r"""async () => {
          const q = '?x=204';
          const sw = await (await fetch('sw.js' + q)).text();
          const idx = await (await fetch('index.html' + q)).text();
          const push = await (await fetch('js/push.js' + q)).text();
          const r3 = await (await fetch('js/racket3d.js' + q)).text();
          const th = await (await fetch('js/tabhash.js' + q)).text();
          const twa = await (await fetch('twa-manifest.json' + q)).json();
          return {
            sw: (sw.match(/var VERSION = '([^']+)'/) || [])[1],
            app: BM.app.version,
            push: (push.match(/version: '([^']+)'/) || [])[1],
            rev: (r3.match(/var REV = '([^']+)'/) || [])[1],
            styles: idx.match(/styles\.css\?v=[0-9-]+/g) || [],
            hasTabHash: idx.indexOf('js/tabhash.js') >= 0 && th.indexOf('BM.tabHash') >= 0,
            shellTabHash: sw.indexOf("'./js/tabhash.js'") >= 0,
            twaName: twa.appVersionName, twaCode: twa.appVersionCode
          };
        }""")
        check('%d ⓪ sw.js VERSION = bm-v1.204.0' % W, ver.get('sw') == 'bm-v1.204.0', ver.get('sw'))
        check('%d ⓪ 앱 · 푸시 · 3D REV = v1.204.0' % W,
              ver.get('app') == 'v1.204.0' and ver.get('push') == 'v1.204.0' and ver.get('rev') == '1.204.0',
              {'app': ver.get('app'), 'push': ver.get('push'), 'rev': ver.get('rev')})
        check('%d ⓪ styles.css?v 한 곳 = 20261220-1' % W,
              ver.get('styles') == ['styles.css?v=20261220-1'], ver.get('styles'))
        check('%d ⓪ TWA 1.204.0(200)' % W,
              ver.get('twaName') == '1.204.0' and ver.get('twaCode') == 200,
              {'name': ver.get('twaName'), 'code': ver.get('twaCode')})
        check('%d ⓪ js/tabhash.js 로드 · 서비스워커 SHELL' % W,
              ver.get('hasTabHash') and ver.get('shellTabHash'), ver)
        if IS_LIVE:
            pg.wait_for_timeout(1500)
            swc = pg.evaluate("""async () => {
              if (!navigator.serviceWorker) return { na: true };
              const reg = await navigator.serviceWorker.getRegistration();
              const keys = await caches.keys();
              return { keys: keys, active: !!(reg && reg.active), controlled: !!navigator.serviceWorker.controller };
            }""")
            check('%d ⓪ 서비스워커 캐시가 bm-v1.204.0 하나 · activated · controlled' % W,
                  swc.get('keys') == ['bm-v1.204.0'] and swc.get('active') and swc.get('controlled'), swc)

        # ---------- B · Day 31 URL 해시 ↔ 탭 ----------
        print('  === %d B · URL 해시 ↔ 탭 ===' % W, flush=True)
        th0 = pg.evaluate("() => ({ tabs: BM.tabHash.TABS, my: BM.tabHash.hashOf('my'), "
                          "oauth: BM.tabHash.isOAuthHash('#error=access_denied&error_description=x'), "
                          "bad: BM.tabHash.hashOf('gyms') })")
        check('%d B tabHash 허용 탭 5개 · #/my · OAuth 판별' % W,
              th0.get('tabs') == ['log', 'matching', 'community', 'coach', 'my']
              and th0.get('my') == '#/my' and th0.get('oauth') is True and th0.get('bad') == '', th0)

        # 1) 다섯 탭 클릭 → 주소 → 새로고침 유지
        for tab in ['log', 'matching', 'community', 'coach', 'my']:
            clicked = pg.evaluate("""(id) => {
              const b = document.querySelector('[data-tab="' + id + '"]');
              if (!b) return null;
              b.click();
              return true;
            }""", tab)
            pg.wait_for_timeout(600)
            st1 = pg.evaluate("() => ({ tab: BM.app.ctx.store.state.ui.tab, hash: location.hash, "
                              "title: (document.getElementById('hdrTitle') || {}).textContent || '' })")
            check('%d B 탭 클릭 %s → 주소 #/%s' % (W, tab, tab),
                  clicked and st1['tab'] == tab and st1['hash'] == '#/' + tab, st1)
            pg.reload(wait_until='load')
            wait_app(pg)
            pg.wait_for_timeout(600)
            st2 = pg.evaluate("() => ({ tab: BM.app.ctx.store.state.ui.tab, hash: location.hash })")
            check('%d B 새로고침(%s) → 같은 탭 유지' % (W, tab),
                  st2['tab'] == tab and st2['hash'] == '#/' + tab, st2)
            mo = overflow(pg)
            check('%d B %s 화면 가로 넘침 0' % (W, tab),
                  mo['over'] == [] and mo['scrollW'] <= mo['innerW'] + 1, mo)

        # 2) #/my 직접 접속 — 하트 지갑 진입 동선
        pg.goto(BASE + '#/my', wait_until='load')
        wait_app(pg)
        pg.wait_for_timeout(600)
        direct_my = pg.evaluate("() => ({ tab: BM.app.ctx.store.state.ui.tab, hash: location.hash, "
                                "hasHeart: !!document.querySelector('[data-region=\"heart\"]') || "
                                "!!Array.from(document.querySelectorAll('main *')).find(e => (e.className||'').toString().indexOf('heart') >= 0) })")
        check('%d B #/my 직접 접속 → MY 탭' % W,
              direct_my['tab'] == 'my' and direct_my['hash'] == '#/my' and direct_my['hasHeart'], direct_my)

        # 3) #/matching 직접 접속
        pg.goto(BASE + '#/matching', wait_until='load')
        wait_app(pg)
        pg.wait_for_timeout(600)
        direct_m = pg.evaluate("() => ({ tab: BM.app.ctx.store.state.ui.tab, hash: location.hash })")
        check('%d B #/matching 직접 접속 → 매칭 탭' % W,
              direct_m['tab'] == 'matching' and direct_m['hash'] == '#/matching', direct_m)

        # 4) #/match 줄여 쓴 주소 → matching + 정식 주소
        pg.goto(BASE + '#/match', wait_until='load')
        wait_app(pg)
        pg.wait_for_timeout(600)
        alias = pg.evaluate("() => ({ tab: BM.app.ctx.store.state.ui.tab, hash: location.hash })")
        check('%d B #/match 줄여 쓴 주소 → matching · #/matching 정식화' % W,
              alias['tab'] == 'matching' and alias['hash'] == '#/matching', alias)

        # 5) hashchange — 유효 탭은 반영, 모르는 주소는 무시
        pg.evaluate("() => { location.hash = '#/coach'; }")
        pg.wait_for_timeout(700)
        hc = pg.evaluate("() => ({ tab: BM.app.ctx.store.state.ui.tab, hash: location.hash })")
        check('%d B hashchange #/coach → 코치 탭' % W,
              hc['tab'] == 'coach' and hc['hash'] == '#/coach', hc)
        pg.evaluate("() => { location.hash = '#/nonexistent'; }")
        pg.wait_for_timeout(600)
        bad = pg.evaluate("() => ({ tab: BM.app.ctx.store.state.ui.tab, hash: location.hash })")
        check('%d B 모르는 주소 #/nonexistent → 탭 그대로(coach)' % W,
              bad['tab'] == 'coach' and bad['hash'] == '#/nonexistent', bad)
        pg.evaluate("() => { location.hash = '#/log'; }")
        pg.wait_for_timeout(600)

        # 6) OAuth 콜백 해시 가드 — 탭으로 오해하지 않고, 덮어쓰지 않는다
        pg.goto(BASE + '#error=access_denied&error_description=cancelled', wait_until='load')
        wait_app(pg)
        pg.wait_for_timeout(600)
        oa = pg.evaluate("() => ({ tab: BM.app.ctx.store.state.ui.tab, hash: location.hash })")
        check('%d B OAuth 오류 해시로 열면 탭은 log · 해시는 그대로' % W,
              oa['tab'] == 'log' and oa['hash'] == '#error=access_denied&error_description=cancelled', oa)
        oa2 = pg.evaluate("""() => {
          BM.app.ctx.store.actions.setTab('community');
          return { tab: BM.app.ctx.store.state.ui.tab, hash: location.hash };
        }""")
        check('%d B OAuth 해시가 남아 있으면 setTab 도 주소를 덮지 않는다' % W,
              oa2['tab'] == 'community' and oa2['hash'] == '#error=access_denied&error_description=cancelled', oa2)
        oa3 = pg.evaluate("""() => {
          location.hash = '#access_token=abc&refresh_token=def&expires_in=3600';
          return { oauth: BM.tabHash.isOAuthHash(location.hash), parseTab: BM.tabHash.parse(location.hash).tab };
        }""")
        pg.wait_for_timeout(400)
        oa4 = pg.evaluate("() => ({ tab: BM.app.ctx.store.state.ui.tab, hash: location.hash, "
                          "oauth: BM.tabHash.isOAuthHash(location.hash) })")
        check('%d B #access_token 해시도 탭으로 오해하지 않는다' % W,
              oa3['oauth'] is True and oa3['parseTab'] == '' and oa4['tab'] == 'community'
              and oa4['hash'].startswith('#access_token='), {'oa3': oa3, 'oa4': oa4})

        # 7) 겹침 기록(history.state.bmOverlay) 보존 — 시트 닫기 back 정리
        pg.goto(BASE + '#/matching', wait_until='load')
        wait_app(pg)
        pg.wait_for_timeout(600)
        ov1 = pg.evaluate("""() => {
          BM.racketcustom.openSheet(BM.app.ctx);
          return { state: history.state, depth: BM.ui.overlay.depth(), hash: location.hash };
        }""")
        pg.wait_for_timeout(900)
        check('%d B 시트를 열면 history.state.bmOverlay = 1 · depth 1' % W,
              isinstance(ov1.get('state'), dict) and ov1['state'].get('bmOverlay') == 1
              and ov1.get('depth') == 1, ov1)
        ov2 = pg.evaluate("""() => {
          BM.app.ctx.store.actions.setTab('community');
          return { state: history.state, hash: location.hash, tab: BM.app.ctx.store.state.ui.tab,
            depth: BM.ui.overlay.depth() };
        }""")
        pg.wait_for_timeout(400)
        check('%d B 겹침 중 탭 변경 → bmOverlay 기록 보존 · 해시 #/community' % W,
              ov2.get('tab') == 'community' and ov2.get('hash') == '#/community'
              and isinstance(ov2.get('state'), dict) and ov2['state'].get('bmOverlay') == 1, ov2)
        pg.evaluate("() => BM.ui.closeSheet()")
        pg.wait_for_timeout(800)
        ov3 = pg.evaluate("() => ({ state: history.state, depth: BM.ui.overlay.depth(), sheet: !!document.getElementById('sheet'), hash: location.hash })")
        check('%d B 시트를 닫으면 겹침 기록이 정리된다(뒤로 가기 back)' % W,
              ov3.get('depth') == 0 and not ov3.get('sheet')
              and not (isinstance(ov3.get('state'), dict) and ov3['state'].get('bmOverlay') == 1), ov3)

        # ---------- C · 크림슨 카본 ----------
        pg.goto(BASE + '#/community', wait_until='load')
        wait_app(pg)
        pg.wait_for_timeout(600)
        cr = pg.evaluate(CRIMSON_JS)
        check('%d C 프레임 18종 · crimson_carbon 이 셀레스티얼 바로 앞(뒤에서 2번째)' % W,
              cr['count'] == 18 and cr['ids'][-2] == 'crimson_carbon' and cr['ids'][-1] == 'celestia'
              and cr['ids'][-3] == 'cobalt_carbon', cr['ids'])
        itc = cr['it'] or {}
        check('%d C 크림슨 카본 = #9e1f24 · 3❤ · epic · matte · shine #ffd0d2' % W,
              itc.get('name') == '크림슨 카본' and itc.get('color') == '#9e1f24' and itc.get('heart') == 3
              and itc.get('rarity') == 'epic' and itc.get('finish') == 'matte'
              and itc.get('shine') == '#ffd0d2' and cr['price'] == 3, itc)
        check('%d C 2D SVG 에 크림슨(#9e1f24) · 코발트색 없음' % W,
              cr['svgHas'] and not cr['svgCobalt'], {'svgHas': cr['svgHas'], 'svgCobalt': cr['svgCobalt']})
        check('%d C 캔버스(공유/영상 카드) 크림슨 픽셀 %d' % (W, cr['crimsonPx']),
              cr['crimsonPx'] > 20, {'crimsonPx': cr['crimsonPx'], 'totalPx': cr['totalPx']})
        check('%d C 공유 카드 모델 프레임 = 크림슨 카본 #9e1f24' % W,
              cr['cardFrame'].get('name') == '크림슨 카본' and cr['cardFrame'].get('color') == '#9e1f24',
              cr['cardFrame'])
        check('%d C 폰 바탕화면 웹 설정 = crimson_carbon · #9e1f24' % W,
              cr['cfg'].get('frame') == 'crimson_carbon' and cr['cfg'].get('frameColor') == '#9e1f24',
              cr['cfg'])
        check('%d C 파츠 99 + 바디 4 = 103품목' % W,
              cr['parts'] == 99 and cr['total'] == 103, {'parts': cr['parts'], 'total': cr['total']})

        # 꾸미기 시트 — 프레임 탭에 크림슨 카본 칸 → 미리보기 → 실제 착용 → 3D 쇼룸
        pg.evaluate("() => BM.racketcustom.openSheet(BM.app.ctx)")
        pg.wait_for_timeout(2200)
        pg.evaluate("() => { try { BM.letterFly.close(); } catch (e) {} }")
        pg.wait_for_timeout(300)
        tabClick = pg.evaluate("""() => {
          const tabs = Array.from(document.querySelectorAll('#sheet [data-rk-slot][role="tab"]'));
          const tab = tabs.find(t => t.getAttribute('data-rk-slot') === 'frame');
          if (tab) tab.click();
          return { tabs: tabs.length, clicked: !!tab };
        }""")
        pg.wait_for_timeout(800)
        chip = pg.evaluate("""() => {
          const el = document.querySelector('#sheet [data-rk-part="frame:crimson_carbon"]');
          if (!el) {
            const chips = Array.from(document.querySelectorAll('#sheet [data-rk-part]'));
            const c2 = chips.find(c => c.getAttribute('data-rk-id') === 'crimson_carbon');
            if (!c2) return { found: false, chips: chips.length };
            c2.scrollIntoView({ block: 'center' });
            const r2 = c2.getBoundingClientRect();
            return { found: true, chips: chips.length, text: c2.textContent.replace(/\\s+/g, ' ').trim(),
              inView: r2.top >= 0 && r2.bottom <= window.innerHeight + 1 };
          }
          el.scrollIntoView({ block: 'center' });
          const r = el.getBoundingClientRect();
          return { found: true, slot: 'frame', text: el.textContent.replace(/\\s+/g, ' ').trim(),
            inView: r.top >= 0 && r.bottom <= window.innerHeight + 1 };
        }""")
        check('%d C 꾸미기 프레임 탭에 크림슨 카본 칸이 화면 안에 선다' % W,
              tabClick.get('clicked') and chip.get('found') and chip.get('inView')
              and '크림슨 카본' in chip.get('text', ''), {'tabClick': tabClick, 'chip': chip})
        heatBefore = pg.evaluate("() => BM.ads.heartSummary(BM.app.ctx.store.state).balance")
        pg.evaluate("""() => {
          const el = document.querySelector('#sheet [data-rk-part="frame:crimson_carbon"]') ||
            Array.from(document.querySelectorAll('#sheet [data-rk-part]')).find(c => c.getAttribute('data-rk-id') === 'crimson_carbon');
          if (el) { el.scrollIntoView({ block: 'center' }); el.click(); }
        }""")
        pg.wait_for_timeout(700)
        buy = pg.evaluate("""() => {
          const b = document.querySelector('#sheet [data-rk-try-buy]');
          if (b) { b.scrollIntoView({ block: 'center' }); b.click(); }
          return b ? b.textContent.replace(/\\s+/g, ' ').trim() : null;
        }""")
        pg.wait_for_timeout(1500)
        wear = pg.evaluate("""() => {
          const c = BM.racketcustom.customOf(BM.app.ctx.store.state.me);
          return { frame: c.frame, unlocked: c.unlocked.indexOf('frame:crimson_carbon') >= 0,
            heart: BM.ads.heartSummary(BM.app.ctx.store.state).balance };
        }""")
        check('%d C 미리보기 → [❤ 3개로 열기]로 실제 착용 (하트 %s→%s)' % (W, heatBefore, wear.get('heart')),
              wear.get('frame') == 'crimson_carbon' and wear.get('unlocked') is True
              and (buy is None or '3' in buy), {'wear': wear, 'buy': buy, 'before': heatBefore})
        pg.wait_for_timeout(2500)
        pg.evaluate("""() => {
          const el = document.querySelector('#sheet [data-rk-part="frame:crimson_carbon"]') ||
            Array.from(document.querySelectorAll('#sheet [data-rk-part]')).find(c => c.getAttribute('data-rk-id') === 'crimson_carbon');
          if (el) el.scrollIntoView({ block: 'center' });
        }""")
        pg.wait_for_timeout(600)
        shot('racket-crimson-chip')
        shot('racket-crimson')
        bb = pg.evaluate("() => { const e = document.querySelector('.rk3d__cv'); if (!e) return null; const r = e.getBoundingClientRect(); return {x:r.x,y:r.y,width:r.width,height:r.height}; }")
        if bb:
            shot('racket-crimson-3d', {'x': bb['x'], 'y': bb['y'], 'width': bb['width'], 'height': bb['height'], 'scale': 1})
        mo_sheet = pg.evaluate("""() => {
          const de = document.documentElement;
          const sh = document.getElementById('sheet');
          return { scrollW: de.scrollWidth, innerW: window.innerWidth,
            sheetOver: sh ? sh.querySelectorAll('*').length : 0 };
        }""")
        check('%d C 꾸미기 시트 가로 넘침 0' % W,
              mo_sheet['scrollW'] <= mo_sheet['innerW'] + 1, mo_sheet)
        pg.evaluate("() => BM.ui.closeSheet()")
        pg.wait_for_timeout(600)

        # ---------- D · CSP · 기존 핵심 버튼 ----------
        csp = pg.evaluate("() => window.__csp || []")
        check('%d D CSP 위반 0' % W, len(csp) == 0, csp[:5])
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
        check('%d D 핵심 버튼: 다섯 탭 모두 이동' % W, all(t.endswith(':ok') for t in tabs2), tabs2)
        mo2 = overflow(pg)
        ov2 = overlap(pg)
        check('%d D MY 화면: 가로 넘침 0 · 겹침 0' % W,
              mo2['over'] == [] and mo2['scrollW'] <= mo2['innerW'] + 1 and ov2 == [],
              {'overflow': mo2, 'overlap': ov2})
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
