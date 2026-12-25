# -*- coding: utf-8 -*-
"""bm-v1.226.0 — Day 36 고유 ID·중복 방지 가드 · 새 그립 '에메랄드 타월(emerald_towel)' 108품목 (로컬 · 라이브 공용)

  A) 버전/캐시 키 일치 — sw.js bm-v1.226.0 · app.js/js/push.js v1.226.0 · js/racket3d.js REV 1.226.0
     · styles.css?v=20261224-3 (CSS 무변경 유지) · twa-manifest 1.226.0(223) · wp.html v2.2/vc216 보존
     · live: 서비스워커 캐시 bm-v1.226.0 하나 · activated · controlled
  B) Day 36 — 카탈로그 108품목 고유 ID 중복 0 · 별칭(emerald_wing→wing_tag) 외 표시 이름 중복 0
  C) 에메랄드 타월(emerald_towel) — 그립 23종 맨 끝 · #17684a · towel · 2❤ 레어 · 2D SVG·캔버스·
     공유 카드·웹 바탕화면 설정·파츠 104 + 바디 4 = 108품목·SQL v1.226 108:108·Java 두 벌
  D) 꾸미기 그립 탭 [그립 23종 모두 보기] 펼침 → 에메랄드 타월 칸 → 미리보기 → [❤ 2개로 열기] 실제 착용 →
     3D 쇼룸 캔버스 캡처
  E) 다섯 탭 이동 · 가로 넘침 0 · 콘솔 오류 0 · 페이지 예외 0 · CSP 위반 0
  F) 캡처 — live-1225-226-emerald-towel-chip · live-1225-226-emerald-towel-3d (+320px 짝, 로컬은 local-1225-226-*)

  실행:
    LD_LIBRARY_PATH=/workspace/tmp/syslibs/usr/lib/x86_64-linux-gnu python3 test/verify-v1226.py local
    LD_LIBRARY_PATH=/workspace/tmp/syslibs/usr/lib/x86_64-linux-gnu python3 test/verify-v1226.py live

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
PORT = 9038
OUT = '/workspace/work/bm-check/downloads'
PREFIX = 'live-1225-226' if IS_LIVE else 'local-1225-226'
BASE = ('https://csw42060713-byte.github.io/badminton/?nocache=226' if IS_LIVE
        else 'http://127.0.0.1:%d/index.html?nocache=226' % PORT)
REPORT = os.path.join(OUT, 'verify-1225-226-%s.json' % MODE)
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
  rows.push(D.toRow({ id: 'pf_me', type: '프로필', createdAt: stamp(-40, 9, 0), date: ymd(0),
    nick: '조환비', userKey: meKey, level: 'C조', discipline: '복식', region: '경기',
    club: '나래울', theme: { theme: 'th_def', avatar: '🦋' } }));
  rows.push(D.toRow({ id: 'mp_me', type: '매칭프로필', createdAt: stamp(-30, 9, 0), userKey: meKey, nick: '조환비',
    payload: { level: 'C조', discipline: '복식', region: '경기', club: '나래울', availability: '주말',
      experience: '1~2년', style: '공격형', gender: '비공개', avatar: '🦋' } }));
  localStorage.setItem(rowsKey, JSON.stringify(rows));
  localStorage.setItem('bm_cache_v1', JSON.stringify({ me: { key: meKey, nick: '조환비',
    level: 'C조', discipline: '복식', theme: { theme: 'th_def' } } }));
  localStorage.removeItem('bm_letter_seen_v1');
  return { meKey: meKey, rowsKey: rowsKey, n: rows.length };
}
"""

GRIP_JS = r"""
() => {
  const RC = BM.racketcustom;
  const list = RC.itemsOf('grip');
  const it = RC.itemOf('grip', 'emerald_towel');
  const svg = RC.svg({ grip: 'emerald_towel', unlocked: ['grip:emerald_towel'] });
  let px = 0, total = 0, hasDeep = 0, hasCrimson = 0, hasCobalt = 0;
  try {
    const cv = document.createElement('canvas'); cv.width = 320; cv.height = 420;
    const g = cv.getContext('2d');
    RC.drawRacket(g, 160, 210, 320, { grip: 'emerald_towel', unlocked: ['grip:emerald_towel'] }, {});
    const d = g.getImageData(0, 0, 320, 420).data;
    for (let i = 0; i < d.length; i += 4) {
      if (d[i + 3] < 20) continue;
      total++;
      const r = d[i], gr = d[i + 1], b = d[i + 2];
      if (Math.abs(r - 23) < 24 && Math.abs(gr - 104) < 26 && Math.abs(b - 74) < 24) hasDeep++;
      if (Math.abs(r - 142) < 18 && Math.abs(gr - 30) < 18 && Math.abs(b - 35) < 18) hasCrimson++;
      if (Math.abs(r - 35) < 18 && Math.abs(gr - 86) < 18 && Math.abs(b - 184) < 18) hasCobalt++;
    }
  } catch (e) { px = -1; }
  const me = { key: 'u1', nick: '승우',
    theme: { gear: { custom: { grip: 'emerald_towel', unlocked: ['grip:emerald_towel'] } } } };
  const model = RC.cardModel({ me: me });
  const gp = (model.parts || []).filter(p => p.slot === 'grip')[0] || {};
  const cfg = BM.wallpaper.configOf({ me: me }, 'spin');
  let parts = 0;
  const keys = {}; let dupIds = 0;
  Object.keys(RC.PARTS).forEach(s => {
    parts += RC.itemsOf(s).length;
    RC.itemsOf(s).forEach(i => { const k = s + ':' + i.id; if (keys[k]) dupIds++; keys[k] = 1; });
  });
  Object.keys(RC.BODIES).forEach(id => { const k = 'body:' + id; if (keys[k]) dupIds++; keys[k] = 1; });
  const dups = [];
  Object.keys(RC.PARTS).forEach(slot => {
    const seen = {};
    RC.visibleItems(slot).forEach(i => { if (seen[i.name]) dups.push(slot + ':' + i.name); seen[i.name] = 1; });
  });
  const prevIds = list.slice(-3).map(x => x.id);
  const crimson = RC.itemOf('grip', 'crimson_towel') || {};
  const cobalt = RC.itemOf('grip', 'cobalt_towel') || {};
  const emeraldGrip = RC.itemOf('grip', 'emerald') || {};
  return {
    count: list.length, prevIds: prevIds,
    it: it ? { name: it.name, color: it.color, heart: it.heart, rarity: it.rarity, weave: it.weave, note: it.note } : null,
    price: RC.priceOf('grip', 'emerald_towel'), colorOf: RC.colorOf('grip', 'emerald_towel'),
    svgHas: svg.indexOf('#17684a') >= 0, svgTowel: svg.indexOf('0.28') >= 0,
    svgNoCrimson: svg.indexOf('#8e1e23') < 0, svgNoCobalt: svg.indexOf('#2356b8') < 0,
    px: px, totalPx: total, hasDeep: hasDeep, hasCrimson: hasCrimson, hasCobalt: hasCobalt,
    touch: (() => { try { const l = BM.racketcustom.itemsOf('grip').filter(x => x.id === 'emerald_towel')[0];
      return !!(l && l.name === '에메랄드 타월'); } catch (e) { return false; } })(),
    card: { name: gp.name, color: gp.color },
    cfg: { grip: cfg.grip, gripColor: cfg.gripColor },
    parts: parts, total: parts + Object.keys(RC.BODIES).length, dupIds: dupIds, nameDups: dups,
    crimson: { heart: crimson.heart, color: crimson.color },
    cobalt: { heart: cobalt.heart, color: cobalt.color },
    emeraldGrip: { name: emeraldGrip.name, color: emeraldGrip.color },
    wp: BM.wallpaper.configOf({ me: { nick: '승우',
      theme: { gear: { custom: { grip: 'emerald_towel', unlocked: ['grip:emerald_towel'] } } } } }, 'spin')
  };
}
"""

SQL_CHECK_JS = r"""
async () => {
  const RC = BM.racketcustom;
  const txt = async (u) => { const r = await fetch(u + '?x=226'); return r.ok ? await r.text() : ''; };
  const sql = await txt('supabase/heart-rpc-v1.226-all.sql');
  const app = {};
  Object.keys(RC.PARTS).forEach(slot => RC.itemsOf(slot).forEach(i => { app[slot + ':' + i.id] = i.heart == null ? 0 : i.heart; }));
  Object.keys(RC.BODIES).forEach(id => { app['body:' + id] = RC.BODIES[id].heart == null ? 0 : RC.BODIES[id].heart; });
  const db = {};
  (sql.match(/when '([^']+)'\s+then (\d+)/g) || []).forEach(line => {
    const mm = line.match(/when '([^']+)'\s+then (\d+)/); db[mm[1]] = Number(mm[2]);
  });
  const bad = [];
  Object.keys(app).forEach(k => { if (db[k] !== app[k]) bad.push(k + ':' + app[k] + '/' + db[k]); });
  const extra = Object.keys(db).filter(k => app[k] == null);
  const j1 = await txt('android-wallpaper/WallpaperConfig.java');
  const j2 = await txt('android-wallpaper/v14/WallpaperConfig.java');
  const a1 = await txt('android-wallpaper/WallpaperArt.java');
  const a2 = await txt('android-wallpaper/v14/WallpaperArt.java');
  const jt = await txt('android-wallpaper/test/TestRacketScene.java');
  const jtc = await txt('android-wallpaper/test/TestWallpaperConfig.java');
  const javOk = [j1, j2].every(j => j.indexOf('GRIPS.put("emerald_towel", 0xFF17684A);') >= 0 &&
    j.indexOf('GRIP_WEAVE.put("emerald_towel", "towel");') >= 0 &&
    j.indexOf('{"emerald_towel", "에메랄드 타월"}') >= 0);
  const jtOk = jtc.indexOf('에메랄드 타월') >= 0 && jt.indexOf('check(total == 108,') >= 0 &&
    jt.indexOf('emerald_towel') >= 0;
  const artOk = [a1, a2].every(j => j.indexOf('"towel".equals(weave)') >= 0);
  return { sqlLen: sql.length, header: sql.indexOf('heart-rpc-v1.226-all.sql — bm-v1.226.0') >= 0,
    hasEmerald: sql.indexOf("when 'grip:emerald_towel' then 2") >= 0,
    count108: sql.indexOf('108품목') >= 0,
    appN: Object.keys(app).length, dbN: Object.keys(db).length, bad: bad.slice(0, 5), extra: extra.slice(0, 5),
    javOk: javOk, jtOk: jtOk, artOk: artOk, scene108: jt.indexOf('check(total == 108,') >= 0,
    sceneEmerald: jt.indexOf('emerald_towel') >= 0 };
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


def boot(pg):
    profile = {'nick': '조환비', 'level': 'C조', 'discipline': '복식', 'region': '경기',
               'club': '나래울', 'onboardedAt': '2026-11-01 09:00:00', 'theme': {'theme': 'th_def'}}
    pg.goto(BASE, wait_until='load')
    pg.evaluate(AUTH, profile)
    pg.reload(wait_until='load')
    pg.wait_for_function('() => window.BM && BM.app && BM.app.ctx', timeout=25000)
    pg.wait_for_timeout(350)
    seed = pg.evaluate(SEED)
    pg.evaluate("() => { location.hash = '#/log'; }")
    pg.reload(wait_until='load')
    pg.wait_for_function('() => window.BM && BM.app && BM.app.ctx', timeout=25000)
    pg.wait_for_timeout(450)
    return seed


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


def set_theme(pg, theme):
    pg.evaluate("""(t) => {
      try { const st = BM.app.ctx.store.state; if (st.me) { st.me.theme = st.me.theme || {}; st.me.theme.theme = t; }
        document.documentElement.setAttribute('data-theme', t); BM.app.repaint(); } catch (e) {}
    }""", theme)
    pg.wait_for_timeout(350)


def open_racket(pg):
    if pg.evaluate('!!document.querySelector(\'[data-act="racket-sheet"]\')'):
        pg.click('[data-act="racket-sheet"]')
    else:
        pg.evaluate('BM.racketcustom.openSheet(BM.app.ctx)')
    pg.wait_for_timeout(1700)


def click_slot(pg, slot):
    return pg.evaluate("""(slot) => {
      const t = Array.from(document.querySelectorAll('#sheet [data-rk-slot][role="tab"]')).find(x => x.getAttribute('data-rk-slot') === slot);
      if (t) t.click();
      return !!t;
    }""", slot)


def scroll_to_el(pg, sel, top):
    return pg.evaluate("""([sel, top]) => {
      const c = document.querySelector('.sheet__body'); const e = document.querySelector(sel);
      if (!c || !e) return null;
      const delta = e.getBoundingClientRect().top - c.getBoundingClientRect().top + c.scrollTop - top;
      c.scrollTop = Math.max(0, delta);
      return c.scrollTop;
    }""", [sel, top])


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
          const q = '?x=226';
          const sw = await (await fetch('sw.js' + q)).text();
          const push = await (await fetch('js/push.js' + q)).text();
          const r3 = await (await fetch('js/racket3d.js' + q)).text();
          const idx = await (await fetch('index.html' + q)).text();
          const twa = await (await fetch('twa-manifest.json' + q)).json();
          const wp = await (await fetch('wp.html' + q)).text();
          return {
            sw: (sw.match(/var VERSION = '([^']+)'/) || [])[1],
            app: BM.app.version,
            push: (push.match(/version: '([^']+)'/) || [])[1],
            rev: (r3.match(/var REV = '([^']+)'/) || [])[1],
            styles: idx.match(/styles\.css\?v=[0-9-]+/g) || [],
            twaName: twa.appVersionName, twaCode: twa.appVersionCode, twaVer: twa.appVersion,
            wpV22: wp.indexOf('셔틀릭스 통합 앱(v2.2 · vc216) 받기') >= 0,
            wpApk: wp.indexOf('1WQqBbuqXJgx0qMvyavTSp_GTlhUBXISL') >= 0,
            theme: document.documentElement.getAttribute('data-theme')
          };
        }""")
        check('%d A sw.js VERSION = bm-v1.226.0' % W, ver.get('sw') == 'bm-v1.226.0', ver.get('sw'))
        check('%d A 앱 · 푸시 · 3D REV = v1.226.0' % W,
              ver.get('app') == 'v1.226.0' and ver.get('push') == 'v1.226.0' and ver.get('rev') == '1.226.0',
              {'app': ver.get('app'), 'push': ver.get('push'), 'rev': ver.get('rev')})
        check('%d A styles.css?v 한 곳 = 20261224-3 (CSS 무변경)' % W,
              ver.get('styles') == ['styles.css?v=20261224-3'], ver.get('styles'))
        check('%d A TWA 1.226.0(223) · wp.html v2.2 · vc216 링크 유지' % W,
              ver.get('twaName') == '1.226.0' and ver.get('twaCode') == 223 and ver.get('twaVer') == '1.226.0'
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
                if swc.get('keys') == ['bm-v1.226.0'] and swc.get('controlled'):
                    break
            check('%d A 서비스워커 캐시가 bm-v1.226.0 하나 · activated · controlled' % W,
                  swc.get('keys') == ['bm-v1.226.0'] and swc.get('active') and swc.get('controlled'), swc)

        # ---------- B · Day 36 중복 0 ----------
        gg = pg.evaluate(GRIP_JS)
        check('%d B 카탈로그 108품목 · 고유 ID 중복 %d건 · 화면 표시 이름 중복 %d건' % (W, gg['dupIds'], len(gg['nameDups'])),
              gg['dupIds'] == 0 and len(gg['nameDups']) == 0, {'dupIds': gg['dupIds'], 'nameDups': gg['nameDups']})

        # ---------- C · 에메랄드 타월 · 108품목 ----------
        check('%d C 그립 23종 · 맨 끝 emerald_towel (그 앞 크림슨 · 코발트)' % W,
              gg['count'] == 23 and gg['prevIds'] == ['cobalt_towel', 'crimson_towel', 'emerald_towel'], gg['prevIds'])
        itc = gg['it'] or {}
        check('%d C 에메랄드 타월 = #17684a · towel · 2❤ · rare · note' % W,
              itc.get('name') == '에메랄드 타월' and itc.get('color') == '#17684a'
              and itc.get('heart') == 2 and itc.get('rarity') == 'rare' and itc.get('weave') == 'towel'
              and itc.get('note') == '딥 에메랄드 타월 오버그립' and gg['price'] == 2
              and gg['colorOf'] == '#17684a', itc)
        check('%d C 2D SVG 에 딥 에메랄드 · 타월 결 · 다른 타월 색 없음' % W,
              gg['svgHas'] and gg['svgTowel'] and gg['svgNoCrimson'] and gg['svgNoCobalt'],
              {'deep': gg['svgHas'], 'towel': gg['svgTowel'], 'noCrimson': gg['svgNoCrimson'], 'noCobalt': gg['svgNoCobalt']})
        check('%d C 캔버스 딥 에메랄드 픽셀 %dpx (크림슨 %d · 코발트 %d)' % (W, gg['hasDeep'], gg['hasCrimson'], gg['hasCobalt']),
              gg['hasDeep'] > 20 and gg['hasCrimson'] == 0 and gg['hasCobalt'] == 0,
              {'deep': gg['hasDeep'], 'crimson': gg['hasCrimson'], 'cobalt': gg['hasCobalt'], 'total': gg['totalPx']})
        check('%d C 공유 카드 그립 = 에메랄드 타월 #17684a' % W,
              gg['card'].get('name') == '에메랄드 타월' and gg['card'].get('color') == '#17684a', gg['card'])
        check('%d C 웹 바탕화면 설정 grip = emerald_towel · #17684a' % W,
              gg['cfg'].get('grip') == 'emerald_towel' and gg['cfg'].get('gripColor') == '#17684a', gg['cfg'])
        check('%d C 파츠 104 + 바디 4 = 108품목 · 기존 107품목 보존' % W,
              gg['parts'] == 104 and gg['total'] == 108
              and gg['crimson'].get('heart') == 2 and gg['crimson'].get('color') == '#8e1e23'
              and gg['cobalt'].get('color') == '#2356b8' and gg['emeraldGrip'].get('color') == '#2fbf92',
              {'parts': gg['parts'], 'total': gg['total'], 'crimson': gg['crimson'], 'emeraldGrip': gg['emeraldGrip']})
        sq = pg.evaluate(SQL_CHECK_JS)
        check('%d C SQL heart-rpc-v1.226-all.sql 108:108 일치 · emerald_towel 2❤' % W,
              sq.get('header') and sq.get('hasEmerald') and sq.get('count108')
              and sq.get('appN') == 108 and sq.get('dbN') == 108 and sq.get('bad') == [] and sq.get('extra') == [], sq)
        check('%d C Java 두 벌 정의(팔레트·결·설정 목록) · TestRacketScene 108' % W,
              sq.get('javOk') and sq.get('jtOk') and sq.get('artOk') and sq.get('scene108') and sq.get('sceneEmerald'), sq)

        # ---------- D · 그립 탭 → 펼침 → 칸 → 미리보기 → 착용 → 3D 캡처 ----------
        open_racket(pg)
        click_slot(pg, 'grip')
        pg.wait_for_timeout(650)
        fold = pg.evaluate(r"""() => {
          const c = document.querySelector('#sheet [data-rk-group="grip"]');
          const b = c ? c.querySelector('[data-rk-more]') : null;
          const txt = b ? b.textContent.replace(/\s+/g, ' ').trim() : null;
          const cardsBefore = c ? c.querySelectorAll('[data-rk-part]').length : 0;
          if (b) b.click();
          return { has: !!b, text: txt, cards: cardsBefore };
        }""")
        check('%d D 그립 탭 6종 접힘 · [그립 23종 모두 보기 · 17종 더 보기]' % W,
              fold.get('has') and fold.get('cards') == 6 and '그립 23종 모두 보기' in (fold.get('text') or '')
              and '17종 더 보기' in (fold.get('text') or ''), fold)
        pg.wait_for_timeout(800)
        chip = pg.evaluate(r"""() => {
          const el = document.querySelector('#sheet [data-rk-part="grip:emerald_towel"]') ||
            Array.from(document.querySelectorAll('#sheet [data-rk-part]')).find(c => c.getAttribute('data-rk-id') === 'emerald_towel');
          const all = document.querySelectorAll('#sheet [data-rk-group="grip"] [data-rk-part]').length;
          if (!el) return { found: false, all: all };
          el.scrollIntoView({ block: 'center' });
          const r = el.getBoundingClientRect();
          return { found: true, all: all, text: el.textContent.replace(/\s+/g, ' ').trim(),
            inView: r.top >= 0 && r.bottom <= window.innerHeight + 1,
            pressed: el.getAttribute('aria-pressed'),
            lock: el.classList.contains('is-lock') };
        }""")
        check('%d D 그립 펼침 23칸 · 에메랄드 타월 칸이 화면 안에 선다(잠김 · 미리보기 ❤ 2)' % W,
              chip.get('found') and chip.get('all') == 23 and chip.get('inView')
              and '에메랄드 타월' in chip.get('text', '') and chip.get('lock') is True
              and '미리보기' in chip.get('text', '') and '❤ 2' in chip.get('text', ''), chip)
        pg.wait_for_timeout(350)
        shot('emerald-towel-chip')
        heatBefore = pg.evaluate("() => BM.ads.heartSummary(BM.app.ctx.store.state).balance")
        pg.evaluate(r"""() => {
          const el = document.querySelector('#sheet [data-rk-part="grip:emerald_towel"]') ||
            Array.from(document.querySelectorAll('#sheet [data-rk-part]')).find(c => c.getAttribute('data-rk-id') === 'emerald_towel');
          if (el) { el.scrollIntoView({ block: 'center' }); el.click(); }
        }""")
        pg.wait_for_timeout(750)
        buy = pg.evaluate(r"""() => {
          const b = document.querySelector('#sheet [data-rk-try-buy]');
          if (b) { b.scrollIntoView({ block: 'center' }); b.click(); }
          return b ? b.textContent.replace(/\s+/g, ' ').trim() : null;
        }""")
        pg.wait_for_timeout(1700)
        wear = pg.evaluate("""() => {
          const c = BM.racketcustom.customOf(BM.app.ctx.store.state.me);
          return { grip: c.grip, unlocked: c.unlocked.indexOf('grip:emerald_towel') >= 0,
            heart: BM.ads.heartSummary(BM.app.ctx.store.state).balance };
        }""")
        check('%d D 미리보기 → [❤ 2개로 열기]로 실제 착용 (하트 %s→%s)' % (W, heatBefore, wear.get('heart')),
              wear.get('grip') == 'emerald_towel' and wear.get('unlocked') is True
              and (buy is None or '2' in (buy or '')) and (heatBefore - wear.get('heart', 0)) == 2,
              {'wear': wear, 'buy': buy, 'before': heatBefore})
        pg.wait_for_timeout(900)
        pg.evaluate("""() => {
          const el = document.querySelector('#sheet [data-rk-part="grip:emerald_towel"]');
          if (el) el.scrollIntoView({ block: 'center' });
          const c = document.querySelector('.sheet__body');
          if (c) c.scrollTop = 0;
        }""")
        pg.wait_for_timeout(800)
        cvInfo = pg.evaluate("""() => { const e = document.querySelector('.rk3d__cv'); if (!e) return null;
          const r = e.getBoundingClientRect();
          return { x: r.x, y: r.y, width: r.width, height: r.height, w: e.width, h: e.height }; }""")
        check('%d D 3D 쇼룸 캔버스가 렌더링 크기로 있다' % W,
              bool(cvInfo) and cvInfo['width'] > 80 and cvInfo['height'] > 80 and cvInfo['w'] > 10, cvInfo)
        equipped = pg.evaluate("""() => {
          const c = BM.racketcustom.customOf(BM.app.ctx.store.state.me);
          return { grip: c.grip };
        }""")
        check('%d D 3D 캡처 시점에도 에메랄드 타월 장착 상태' % W, equipped.get('grip') == 'emerald_towel', equipped)
        if cvInfo:
            clip_path = OUT + '/' + PREFIX + '-emerald-towel-3d' + ('' if W == 390 else '-320') + '.png'
            pg.screenshot(path=clip_path, clip={'x': cvInfo['x'], 'y': cvInfo['y'],
                                               'width': cvInfo['width'], 'height': cvInfo['height']})
            print('  shot(clip) ' + os.path.basename(clip_path), flush=True)
        mo_sheet = pg.evaluate("() => ({ scrollW: document.documentElement.scrollWidth, innerW: window.innerWidth })")
        check('%d D 꾸미기 시트 가로 넘침 0' % W, mo_sheet['scrollW'] <= mo_sheet['innerW'] + 1, mo_sheet)
        pg.evaluate("() => BM.ui.closeSheet()")
        pg.wait_for_timeout(400)

        # ---------- D2 · 라이트/다크 테마 — 에메랄드 타월 칸이 두 테마에서 같은 고정 밝은 글자 ----------
        theme_rows = {}
        for th in ('th_def', 'th_night'):
            set_theme(pg, th)
            open_racket(pg)
            click_slot(pg, 'grip')
            pg.wait_for_timeout(650)
            pg.evaluate("""() => {
              const c = document.querySelector('#sheet [data-rk-group="grip"]');
              if (!document.querySelector('#sheet [data-rk-part="grip:emerald_towel"]')) {
                const b = c ? c.querySelector('[data-rk-more]') : null; if (b) b.click();
              }
            }""")
            pg.wait_for_timeout(700)
            theme_rows[th] = pg.evaluate(r"""() => {
              const el = document.querySelector('#sheet [data-rk-part="grip:emerald_towel"]');
              if (!el) return null;
              el.scrollIntoView({ block: 'center' });
              const n = el.querySelector('.rkpart__n'), p = el.querySelector('.rkpart__p'), pv = el.querySelector('.rkpart__pv');
              const cs = (e) => e ? getComputedStyle(e).color : null;
              return { name: (n || {}).textContent || '', nameColor: cs(n), priceColor: cs(p), pvColor: cs(pv),
                text: el.textContent.replace(/\s+/g, ' ').trim() };
            }""")
            pg.evaluate("() => BM.ui.closeSheet()")
            pg.wait_for_timeout(400)
        set_theme(pg, 'th_def')
        lr, dr = theme_rows.get('th_def') or {}, theme_rows.get('th_night') or {}
        check('%d D2 라이트·다크 두 테마에서 에메랄드 타월 칸이 같은 고정 밝은 글자(테마 변수에 안 묻힘)' % W,
              bool(lr) and bool(dr) and lr.get('name') == '에메랄드 타월' and dr.get('name') == '에메랄드 타월'
              and lr.get('nameColor') == dr.get('nameColor') and lr.get('priceColor') == dr.get('priceColor')
              and lr.get('pvColor') == dr.get('pvColor'),
              {'light': lr, 'dark': dr})

        # ---------- E · 다섯 탭 · 넘침 · CSP ----------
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
        check('%d E 다섯 탭 모두 이동' % W, all(t.endswith(':ok') for t in tabs2), tabs2)
        mo = overflow(pg)
        csp = pg.evaluate('() => window.__csp || []')
        check('%d E 화면 가로 넘침 0 · CSP 위반 0' % W,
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
