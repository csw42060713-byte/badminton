# -*- coding: utf-8 -*-
"""bm-v1.208.0 — Day 32 모달 Esc·스크롤 가드 · 크림슨 크레스트 104품목 (로컬 · 라이브 공용)

  A) 버전/캐시 키 — sw.js bm-v1.208.0 · app.js/js/push.js v1.208.0 · js/racket3d.js REV 1.208.0
     · styles.css?v=20261221-2 · twa-manifest 1.208.0(204)
  B) Day 32 모달 열기·닫기 (Overlay & Back Guard) — 390×844 · 320×568
     - 시트 열면 no-scroll 잠금, ✕·바깥 배경·Esc·뒤로 가기(popstate) 모두 시트만 닫힘
     - 시트를 열기 전 scrollY 를 저장해 닫을 때 같은 위치로 복원(실측 수치 기록)
     - 입력칸에 커서가 있으면 Esc 무시, blur 뒤 Esc 는 닫힘
     - 시트가 열린 채 다른 시트로 교체(openSheet 재호출)해도 원래 scrollY 를 덮어쓰지 않고 복원
  C) 크림슨 크레스트(crimson_crest) — #9e1f24 · #ffe4e6 · 2❤ 레어, 스텐실 12종 · 104품목
     - 2D SVG·캔버스 픽셀, 공유 카드 모델, 폰 바탕화면 설정
     - 꾸미기 시트 스텐실 탭 칸 → 미리보기 → [❤ 2개로 열기] 실제 착용 → 3D 쇼룸 캡처
  D) 가로 넘침 0 · 겹침 0 · CSP 위반 0 · 콘솔 0 · 예외 0
  E) 캡처 — racket-crimson-crest-chip · racket-crimson-crest-3d (390/320)

  실행:
    LD_LIBRARY_PATH=/workspace/tmp/syslibs/usr/lib/x86_64-linux-gnu python3 test/verify-v1208.py local
    LD_LIBRARY_PATH=/workspace/tmp/syslibs/usr/lib/x86_64-linux-gnu python3 test/verify-v1208.py live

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
PORT = 9015
OUT = '/workspace/work/bm-check/downloads'
PREFIX = 'live-1221-208' if IS_LIVE else 'local-1221-208'
BASE = ('https://csw42060713-byte.github.io/badminton/?nocache=208' if IS_LIVE
        else 'http://127.0.0.1:%d/index.html?nocache=208' % PORT)
REPORT = os.path.join(OUT, 'verify-1221-208-%s.json' % MODE)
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
  rows.push(D.toRow({ id:'pf_p1221', type:'프로필', createdAt: stamp(-40, 9, 0), date: ymd(0),
    nick:'조환비', userKey: meKey, level:'C조', discipline:'복식', region:'경기',
    club:'나래울', theme:{ theme:'th_def', avatar:'🏸' } }));
  const add = (off, extra) => rows.push(D.toRow(Object.assign({
    id:'rec_p1221_' + Math.abs(off), type:'기록', createdAt: stamp(off, 19, 0), date: ymd(off),
    userKey: meKey, nick:'조환비', cond:6, intensity:6, minutes:60, done:[], weakness:[], pain:[], games:[], note:''
  }, extra || {})));
  add(-3, { weakness:['드라이브'] });
  add(-10, { weakness:['드라이브'] });
  add(-17, { weakness:['풋워크'] });
  add(-24, {});
  add(-31, { weakness:['스매시'], cond:5 });
  add(-38, {});
  localStorage.setItem(rowsKey, JSON.stringify(rows));
  localStorage.setItem('bm_cache_v1', JSON.stringify({ me: { key: meKey, nick:'조환비',
    level:'C조', discipline:'복식', theme:{ theme:'th_def' } } }));
  return rows.length;
}
"""

CRIMSON_JS = r"""
() => {
  const RC = BM.racketcustom;
  const list = RC.itemsOf('stencil');
  const it = RC.itemOf('stencil', 'crimson_crest');
  const svg = RC.svg({ stencil: 'crimson_crest', unlocked: ['stencil:crimson_crest'] });
  let crimsonPx = 0, pinkPx = 0, totalPx = 0;
  try {
    const cv = document.createElement('canvas');
    cv.width = 320; cv.height = 420;
    const g = cv.getContext('2d');
    RC.drawRacket(g, 160, 210, 320, { stencil: 'crimson_crest', unlocked: ['stencil:crimson_crest'] }, {});
    const d = g.getImageData(0, 0, 320, 420).data;
    for (let i = 0; i < d.length; i += 4) {
      if (d[i + 3] < 20) continue;
      totalPx++;
      const r = d[i], gr = d[i + 1], b = d[i + 2];
      if (r > gr * 1.4 && r > b * 1.4 && r > 40) crimsonPx++;
      if (r > 215 && gr > 185 && b > 185 && r > gr + 8 && gr > b - 30) pinkPx++;
    }
  } catch (e) { crimsonPx = -1; pinkPx = -1; }
  const model = RC.cardModel({ me: { key: 'u1', nick: '승우',
    theme: { gear: { custom: { stencil: 'crimson_crest', frame: 'crimson_carbon', unlocked: ['stencil:crimson_crest', 'frame:crimson_carbon'] } } } } });
  const cardStencil = (model.parts || []).filter(p => p.slot === 'stencil')[0] || {};
  const cfg = BM.wallpaper.configOf({ me: { nick: '승우',
    theme: { gear: { custom: { stencil: 'crimson_crest', unlocked: ['stencil:crimson_crest'] } } } } }, 'smash');
  let parts = 0;
  Object.keys(RC.PARTS).forEach(s => { parts += RC.itemsOf(s).length; });
  return {
    count: list.length, lastId: list[list.length - 1].id, ids: list.map(x => x.id), it: it ? {
      name: it.name, color: it.color, color2: it.color2, heart: it.heart, rarity: it.rarity, note: it.note } : null,
    price: RC.priceOf('stencil', 'crimson_crest'),
    svgHas: svg.indexOf('#9e1f24') >= 0, svgPink: svg.indexOf('#ffe4e6') >= 0,
    svgCobalt: svg.indexOf('#1e4fa3') >= 0,
    crimsonPx: crimsonPx, pinkPx: pinkPx, totalPx: totalPx,
    cardStencil: { name: cardStencil.name, color: cardStencil.color },
    cfg: { stencil: cfg.stencil, stencilColor: cfg.stencilColor },
    parts: parts, total: parts + Object.keys(RC.BODIES).length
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


def scroll_state(pg):
    return pg.evaluate("""() => ({
      y: Math.round(window.scrollY),
      max: Math.max(0, document.documentElement.scrollHeight - window.innerHeight),
      sheet: !!document.getElementById('sheet'),
      on: !!(document.getElementById('sheet') && document.getElementById('sheet').classList.contains('is-on')),
      noScroll: document.body.classList.contains('no-scroll'),
      depth: BM.ui.overlay.depth(),
      state: history.state
    })""")


def open_sheet(pg, title, body):
    pg.evaluate("""({title, body}) => { BM.ui.openSheet({ title: title, body: body }); }""",
                {'title': title, 'body': body})
    pg.wait_for_timeout(360)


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
          const q = '?x=208';
          const sw = await (await fetch('sw.js' + q)).text();
          const idx = await (await fetch('index.html' + q)).text();
          const push = await (await fetch('js/push.js' + q)).text();
          const r3 = await (await fetch('js/racket3d.js' + q)).text();
          const ui = await (await fetch('js/ui.js' + q)).text();
          const twa = await (await fetch('twa-manifest.json' + q)).json();
          return {
            sw: (sw.match(/var VERSION = '([^']+)'/) || [])[1],
            app: BM.app.version,
            push: (push.match(/version: '([^']+)'/) || [])[1],
            rev: (r3.match(/var REV = '([^']+)'/) || [])[1],
            styles: idx.match(/styles\.css\?v=[0-9-]+/g) || [],
            esc: ui.indexOf("ev.key !== 'Escape'") >= 0 && ui.indexOf('restoreSheetScroll') >= 0,
            twaName: twa.appVersionName, twaCode: twa.appVersionCode
          };
        }""")
        check('%d ⓪ sw.js VERSION = bm-v1.208.0' % W, ver.get('sw') == 'bm-v1.208.0', ver.get('sw'))
        check('%d ⓪ 앱 · 푸시 · 3D REV = v1.208.0' % W,
              ver.get('app') == 'v1.208.0' and ver.get('push') == 'v1.208.0' and ver.get('rev') == '1.208.0',
              {'app': ver.get('app'), 'push': ver.get('push'), 'rev': ver.get('rev')})
        check('%d ⓪ styles.css?v 한 곳 = 20261221-2' % W,
              ver.get('styles') == ['styles.css?v=20261221-2'], ver.get('styles'))
        check('%d ⓪ TWA 1.208.0(204)' % W,
              ver.get('twaName') == '1.208.0' and ver.get('twaCode') == 204,
              {'name': ver.get('twaName'), 'code': ver.get('twaCode')})
        check('%d ⓪ js/ui.js 에 Esc 리스너 · scroll 복원 코드' % W, ver.get('esc'), ver.get('esc'))
        if IS_LIVE:
            pg.wait_for_timeout(1500)
            swc = pg.evaluate("""async () => {
              if (!navigator.serviceWorker) return { na: true };
              const reg = await navigator.serviceWorker.getRegistration();
              const keys = await caches.keys();
              return { keys: keys, active: !!(reg && reg.active), controlled: !!navigator.serviceWorker.controller };
            }""")
            check('%d ⓪ 서비스워커 캐시가 bm-v1.208.0 하나 · activated · controlled' % W,
                  swc.get('keys') == ['bm-v1.208.0'] and swc.get('active') and swc.get('controlled'), swc)

        # ---------- B · Day 32 Esc · 스크롤 가드 ----------
        print('  === %d B · Day 32 Esc · scroll ===' % W, flush=True)
        pg.goto(BASE + '#/log', wait_until='load')
        wait_app(pg)
        pg.wait_for_timeout(700)
        st0 = scroll_state(pg)
        check('%d B 일지 화면이 스크롤 가능(최대 %dpx)' % (W, st0['max']), st0['max'] >= 180, st0)
        target = min(340, max(120, st0['max'] - 40))
        pg.evaluate("(y) => window.scrollTo(0, y)", target)
        pg.wait_for_timeout(250)
        base = scroll_state(pg)
        check('%d B 기준 스크롤 위치 %dpx 로 이동' % (W, base['y']), abs(base['y'] - target) <= 2 and base['y'] >= 100,
              {'target': target, 'y': base['y']})

        # 1) 열기 → Esc 닫기
        open_sheet(pg, '12-21 Esc 점검', '<p class="sheet__text">Esc 로 닫히는지 확인합니다.</p>')
        s1 = scroll_state(pg)
        check('%d B 시트 열림: #sheet.is-on · no-scroll 잠금 · depth 1' % W,
              s1['sheet'] and s1['on'] and s1['noScroll'] and s1['depth'] == 1, s1)
        pg.keyboard.press('Escape')
        pg.wait_for_timeout(520)
        s2 = scroll_state(pg)
        check('%d B Esc 닫기: 시트 사라짐 · no-scroll 해제 · scrollY %d→%d 복원' % (W, base['y'], s2['y']),
              (not s2['sheet']) and (not s2['noScroll']) and abs(s2['y'] - base['y']) <= 2 and s2['depth'] == 0,
              {'base': base['y'], 'after': s2['y'], 's2': s2})

        # 2) 바깥 배경 클릭으로 닫기
        open_sheet(pg, '12-21 배경 점검', '<p class="sheet__text">바깥 어두운 배경을 눌러 닫습니다.</p>')
        pg.wait_for_timeout(150)
        pg.evaluate("""() => { const b = document.querySelector('#sheet .sheet__backdrop'); if (b) b.click(); }""")
        pg.wait_for_timeout(520)
        s3 = scroll_state(pg)
        check('%d B 바깥 배경 클릭 닫기: scrollY 복원 %d→%d' % (W, base['y'], s3['y']),
              (not s3['sheet']) and (not s3['noScroll']) and abs(s3['y'] - base['y']) <= 2,
              {'base': base['y'], 'after': s3['y']})

        # 3) ✕ 버튼으로 닫기
        open_sheet(pg, '12-21 ✕ 점검', '<p class="sheet__text">닫기 버튼을 눌러 닫습니다.</p>')
        pg.wait_for_timeout(150)
        pg.evaluate("""() => { const b = document.querySelector('#sheet .sheet__head [data-close]'); if (b) b.click(); }""")
        pg.wait_for_timeout(520)
        s4 = scroll_state(pg)
        check('%d B ✕ 버튼 닫기: scrollY 복원 %d→%d' % (W, base['y'], s4['y']),
              (not s4['sheet']) and (not s4['noScroll']) and abs(s4['y'] - base['y']) <= 2,
              {'base': base['y'], 'after': s4['y']})

        # 4) 입력칸에 커서가 있으면 Esc 무시 → blur 뒤 Esc 닫힘
        open_sheet(pg, '12-21 입력 점검', '<input id="tEscInput" type="text" value="적는 중">')
        pg.evaluate("""() => { const i = document.getElementById('tEscInput'); if (i) i.focus(); }""")
        pg.wait_for_timeout(120)
        pg.keyboard.press('Escape')
        pg.wait_for_timeout(350)
        s5 = scroll_state(pg)
        check('%d B 입력칸에 커서가 있으면 Esc 무시(시트 유지)' % W,
              s5['sheet'] and s5['on'] and s5['noScroll'], s5)
        pg.evaluate("""() => { const i = document.getElementById('tEscInput'); if (i) i.blur(); }""")
        pg.wait_for_timeout(100)
        pg.keyboard.press('Escape')
        pg.wait_for_timeout(520)
        s6 = scroll_state(pg)
        check('%d B blur 뒤 Esc 닫힘: scrollY 복원 %d→%d' % (W, base['y'], s6['y']),
              (not s6['sheet']) and (not s6['noScroll']) and abs(s6['y'] - base['y']) <= 2,
              {'base': base['y'], 'after': s6['y']})

        # 5) 시트가 열린 채 다른 시트로 교체 — 원래 scrollY 덮어쓰지 않음
        open_sheet(pg, '12-21 교체 A', '<p class="sheet__text">첫 번째 시트</p>')
        swapped = pg.evaluate("""(orig) => {
          let overrideOk = true;
          const desc = Object.getOwnPropertyDescriptor(window, 'scrollY');
          try { Object.defineProperty(window, 'scrollY', { get: () => orig + 177, configurable: true }); }
          catch (e) { overrideOk = false; }
          BM.ui.openSheet({ title: '12-21 교체 B', body: '<p class="sheet__text">두 번째 시트</p>' });
          let restoredDesc = false;
          try {
            if (desc) Object.defineProperty(window, 'scrollY', desc);
            else delete window.scrollY;
            restoredDesc = true;
          } catch (e2) {}
          return { overrideOk: overrideOk, restoredDesc: restoredDesc, sheets: document.querySelectorAll('#sheet').length };
        }""", base['y'])
        pg.wait_for_timeout(420)
        s7 = scroll_state(pg)
        check('%d B 연속 시트 교체: #sheet 하나만 · depth 1 유지' % W,
              s7['sheet'] and s7['on'] and s7['depth'] == 1 and swapped.get('sheets') == 1,
              {'s7': s7, 'swapped': swapped})
        pg.keyboard.press('Escape')
        pg.wait_for_timeout(520)
        s8 = scroll_state(pg)
        check('%d B 교체 뒤 Esc 닫기: 원래 scrollY %d→%d 복원(덮어쓰기 없음)' % (W, base['y'], s8['y']),
              (not s8['sheet']) and abs(s8['y'] - base['y']) <= 2,
              {'base': base['y'], 'after': s8['y'], 'override': swapped.get('overrideOk')})

        # 6) 모바일 뒤로 가기(popstate)로 닫기
        pg.evaluate("(y) => window.scrollTo(0, y)", target)
        pg.wait_for_timeout(220)
        backBase = scroll_state(pg)
        open_sheet(pg, '12-21 뒤로가기 점검', '<p class="sheet__text">뒤로 가기로 닫힙니다.</p>')
        backOpen = scroll_state(pg)
        pg.go_back()
        pg.wait_for_timeout(620)
        s9 = scroll_state(pg)
        check('%d B 뒤로 가기: bmOverlay 상태 · 시트 닫힘 · scrollY %d→%d 복원' % (W, backBase['y'], s9['y']),
              isinstance(backOpen.get('state'), dict) and backOpen['state'].get('bmOverlay') == 1
              and (not s9['sheet']) and (not s9['noScroll']) and s9['depth'] == 0
              and abs(s9['y'] - backBase['y']) <= 2,
              {'open': backOpen['state'], 'base': backBase['y'], 'after': s9['y'], 's9': s9})

        # 7) 시트가 없을 때 Esc 는 조용히 무시
        pre = scroll_state(pg)
        pg.keyboard.press('Escape')
        pg.wait_for_timeout(200)
        post = scroll_state(pg)
        check('%d B 시트 없을 때 Esc 무시(탭·스크롤 그대로)' % W,
              (not post['sheet']) and post['y'] == pre['y'], {'pre': pre['y'], 'post': post['y']})

        # ---------- C · 크림슨 크레스트 · 104품목 ----------
        pg.goto(BASE + '#/community', wait_until='load')
        wait_app(pg)
        pg.wait_for_timeout(600)
        cr = pg.evaluate(CRIMSON_JS)
        check('%d C 스텐실 12종 · 맨 끝이 crimson_crest(코발트 다음)' % W,
              cr['count'] == 12 and cr['lastId'] == 'crimson_crest'
              and cr['ids'][-2] == 'cobalt_crest' and cr['ids'][-3] == 'emerald_crest',
              {'count': cr['count'], 'tail': cr['ids'][-3:]})
        itc = cr['it'] or {}
        check('%d C 크림슨 크레스트 = #9e1f24 · #ffe4e6 · 2❤ · rare' % W,
              itc.get('name') == '크림슨 크레스트' and itc.get('color') == '#9e1f24'
              and itc.get('color2') == '#ffe4e6' and itc.get('heart') == 2
              and itc.get('rarity') == 'rare' and cr['price'] == 2, itc)
        check('%d C 2D SVG 에 크림슨·핑크 실버 · 코발트색 없음' % W,
              cr['svgHas'] and cr['svgPink'] and not cr['svgCobalt'],
              {'svgHas': cr['svgHas'], 'svgPink': cr['svgPink'], 'svgCobalt': cr['svgCobalt']})
        check('%d C 캔버스(공유/영상 카드) 크림슨 %dpx · 핑크 실버 %dpx' % (W, cr['crimsonPx'], cr['pinkPx']),
              cr['crimsonPx'] > 20 and cr['pinkPx'] > 5,
              {'crimsonPx': cr['crimsonPx'], 'pinkPx': cr['pinkPx'], 'totalPx': cr['totalPx']})
        check('%d C 공유 카드 모델 스텐실 = 크림슨 크레스트 #9e1f24' % W,
              cr['cardStencil'].get('name') == '크림슨 크레스트' and cr['cardStencil'].get('color') == '#9e1f24',
              cr['cardStencil'])
        check('%d C 폰 바탕화면 웹 설정 = crimson_crest · #9e1f24' % W,
              cr['cfg'].get('stencil') == 'crimson_crest' and cr['cfg'].get('stencilColor') == '#9e1f24',
              cr['cfg'])
        check('%d C 파츠 100 + 바디 4 = 104품목' % W,
              cr['parts'] == 100 and cr['total'] == 104, {'parts': cr['parts'], 'total': cr['total']})

        # 꾸미기 시트 — 스텐실 탭에 크림슨 크레스트 칸 → 미리보기 → 실제 착용 → 3D 쇼룸
        pg.evaluate("() => BM.racketcustom.openSheet(BM.app.ctx)")
        pg.wait_for_timeout(2200)
        pg.evaluate("() => { try { BM.letterFly.close(); } catch (e) {} }")
        pg.wait_for_timeout(300)
        tabClick = pg.evaluate("""() => {
          const tabs = Array.from(document.querySelectorAll('#sheet [data-rk-slot][role="tab"]'));
          const tab = tabs.find(t => t.getAttribute('data-rk-slot') === 'stencil');
          if (tab) tab.click();
          return { tabs: tabs.length, clicked: !!tab };
        }""")
        pg.wait_for_timeout(800)
        chip = pg.evaluate("""() => {
          const el = document.querySelector('#sheet [data-rk-part="stencil:crimson_crest"]');
          if (el) {
            el.scrollIntoView({ block: 'center' });
            const r = el.getBoundingClientRect();
            return { found: true, slot: 'stencil', text: el.textContent.replace(/\\s+/g, ' ').trim(),
              inView: r.top >= 0 && r.bottom <= window.innerHeight + 1 };
          }
          const chips = Array.from(document.querySelectorAll('#sheet [data-rk-part]'));
          const c2 = chips.find(c => c.getAttribute('data-rk-id') === 'crimson_crest');
          if (!c2) return { found: false, chips: chips.length };
          c2.scrollIntoView({ block: 'center' });
          const r2 = c2.getBoundingClientRect();
          return { found: true, chips: chips.length, text: c2.textContent.replace(/\\s+/g, ' ').trim(),
            inView: r2.top >= 0 && r2.bottom <= window.innerHeight + 1 };
        }""")
        check('%d C 꾸미기 스텐실 탭에 크림슨 크레스트 칸이 화면 안에 선다' % W,
              tabClick.get('clicked') and chip.get('found') and chip.get('inView')
              and '크림슨 크레스트' in chip.get('text', ''), {'tabClick': tabClick, 'chip': chip})
        heatBefore = pg.evaluate("() => BM.ads.heartSummary(BM.app.ctx.store.state).balance")
        pg.evaluate("""() => {
          const el = document.querySelector('#sheet [data-rk-part="stencil:crimson_crest"]') ||
            Array.from(document.querySelectorAll('#sheet [data-rk-part]')).find(c => c.getAttribute('data-rk-id') === 'crimson_crest');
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
          return { stencil: c.stencil, unlocked: c.unlocked.indexOf('stencil:crimson_crest') >= 0,
            heart: BM.ads.heartSummary(BM.app.ctx.store.state).balance };
        }""")
        check('%d C 미리보기 → [❤ 2개로 열기]로 실제 착용 (하트 %s→%s)' % (W, heatBefore, wear.get('heart')),
              wear.get('stencil') == 'crimson_crest' and wear.get('unlocked') is True
              and (buy is None or '2' in (buy or '')) and (heatBefore - wear.get('heart', 0)) == 2,
              {'wear': wear, 'buy': buy, 'before': heatBefore})
        pg.wait_for_timeout(2500)
        pg.evaluate("""() => {
          const el = document.querySelector('#sheet [data-rk-part="stencil:crimson_crest"]') ||
            Array.from(document.querySelectorAll('#sheet [data-rk-part]')).find(c => c.getAttribute('data-rk-id') === 'crimson_crest');
          if (el) el.scrollIntoView({ block: 'center' });
        }""")
        pg.wait_for_timeout(600)
        shot('racket-crimson-crest-chip')
        cvInfo = pg.evaluate("""() => { const e = document.querySelector('.rk3d__cv'); if (!e) return null;
          const r = e.getBoundingClientRect();
          return { x: r.x, y: r.y, width: r.width, height: r.height, w: e.width, h: e.height }; }""")
        check('%d C 3D 쇼룸 캔버스가 렌더링 크기로 있다' % W,
              bool(cvInfo) and cvInfo['width'] > 80 and cvInfo['height'] > 80 and cvInfo['w'] > 10,
              cvInfo)
        if cvInfo:
            shot('racket-crimson-crest-3d', {'x': cvInfo['x'], 'y': cvInfo['y'],
                                              'width': cvInfo['width'], 'height': cvInfo['height'], 'scale': 1})
        mo_sheet = pg.evaluate("""() => {
          const de = document.documentElement;
          return { scrollW: de.scrollWidth, innerW: window.innerWidth };
        }""")
        check('%d C 꾸미기 시트 가로 넘침 0' % W,
              mo_sheet['scrollW'] <= mo_sheet['innerW'] + 1, mo_sheet)
        pg.evaluate("() => BM.ui.closeSheet()")
        pg.wait_for_timeout(700)

        # ---------- D · CSP · 기존 핵심 버튼 · 넘침/겹침 ----------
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
        # 다섯 탭 넘침 한 번씩
        bad_tabs = []
        for tid in ['log', 'matching', 'community', 'coach', 'my']:
            pg.evaluate("(id) => document.querySelector('[data-tab=\"' + id + '\"]').click()", tid)
            pg.wait_for_timeout(450)
            mo = overflow(pg)
            if mo['over'] != [] or mo['scrollW'] > mo['innerW'] + 1:
                bad_tabs.append({tid: mo})
        check('%d D 다섯 탭 가로 넘침 0' % W, bad_tabs == [], bad_tabs)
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
