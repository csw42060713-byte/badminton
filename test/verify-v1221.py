# -*- coding: utf-8 -*-
"""bm-v1.221.0 — Day 35 상태 동기화·용어 표 통일 · 새 참 '에메랄드 윙(emerald_wing)' 107품목 (로컬 · 라이브 공용)

  A) 버전/캐시 키 일치 — sw.js bm-v1.221.0 · app.js/js/push.js v1.221.0 · js/racket3d.js REV 1.221.0
     · styles.css?v=20261223-2 (CSS 무변경 유지) · twa-manifest 1.221.0(218) · wp.html v2.2/vc216 보존
     · live: 서비스워커 캐시 bm-v1.221.0 하나 · activated · controlled
  B) Day 35 — BM.labels 공통 라벨 표 · 커뮤니티 작성 말머리 클릭 시 is-on·aria-pressed ·
     피드 거르기 aria-pressed · 매칭 필터 이름·aria-pressed · is-on/aria-pressed 불일치 0
  C) 에메랄드 윙(emerald_wing) — 참 13종 맨 끝 · #1e7f5c / #e9fff6 · 2❤ 레어 · 2D SVG·캔버스·
     공유 카드·웹 바탕화면 설정·파츠 103 + 바디 4 = 107품목·SQL v1.221 107:107·Java 두 벌
  D) 꾸미기 참 탭 에메랄드 윙 칸 → 미리보기 → [❤ 2개로 열기] 실제 착용 → 3D 쇼룸 캔버스 캡처
  E) 다섯 탭 이동 · 가로 넘침 0 · 콘솔 오류 0 · 페이지 예외 0 · CSP 위반 0
  F) 캡처 — live-1224-221-racket-emerald-wing-chip · live-1224-221-racket-emerald-wing-3d ·
     live-1224-221-community-filter (+320px 짝, 로컬은 local-1224-221-*)

  실행:
    LD_LIBRARY_PATH=/workspace/tmp/syslibs/usr/lib/x86_64-linux-gnu python3 test/verify-v1221.py local
    LD_LIBRARY_PATH=/workspace/tmp/syslibs/usr/lib/x86_64-linux-gnu python3 test/verify-v1221.py live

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
PORT = 9033
OUT = '/workspace/work/bm-check/downloads'
PREFIX = 'live-1224-221' if IS_LIVE else 'local-1224-221'
BASE = ('https://csw42060713-byte.github.io/badminton/?nocache=221' if IS_LIVE
        else 'http://127.0.0.1:%d/index.html?nocache=221' % PORT)
REPORT = os.path.join(OUT, 'verify-1224-221-%s.json' % MODE)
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
  const players = [
    { k: 'u_probe_a', n: '콕집사', lv: 'B조', disc: '복식', reg: '경기', club: '나래울', st: '공격형', av: '🐧', g: '남성' },
    { k: 'u_probe_b', n: '셔틀버스', lv: 'C조', disc: '복식', reg: '경기', club: '나래울 배드민턴장', st: '수비형', av: '🦊', g: '남성' }
  ];
  players.forEach((p, i) => {
    rows.push(D.toRow({ id: 'pf_' + p.k, type: '프로필', createdAt: stamp(-25 + i, 9, 10), date: ymd(0),
      nick: p.n, userKey: p.k, level: p.lv, discipline: p.disc,
      bio: p.n + '의 소개 글이에요. 즐겁게 치고 싶어요.', theme: { theme: 'th_def', avatar: p.av } }));
    rows.push(D.toRow({ id: 'mp_' + p.k, type: '매칭프로필', createdAt: stamp(-20 + i, 10, 20), userKey: p.k, nick: p.n,
      payload: { level: p.lv, discipline: p.disc, region: p.reg, club: p.club, availability: '주말',
        experience: '2~5년', style: p.st, gender: p.g, bio: p.n + '의 한 줄 소개예요.', avatar: p.av } }));
  });
  rows.push(D.toRow({ id: 'req_in_1', type: '매칭신청', createdAt: stamp(-1, 18, 30), date: ymd(-1),
    nick: '콕집사', userKey: 'u_probe_a', target: meKey, status: '대기',
    payload: { note: '토요일 오전 10시 나래울 배드민턴장에서 같이 치실 분 찾아요!', heartCost: 2, payOn: 'accept' } }));
  localStorage.setItem(rowsKey, JSON.stringify(rows));
  localStorage.setItem('bm_cache_v1', JSON.stringify({ me: { key: meKey, nick: '조환비',
    level: 'C조', discipline: '복식', theme: { theme: 'th_def' } } }));
  localStorage.removeItem('bm_letter_seen_v1');
  return { meKey: meKey, rowsKey: rowsKey, n: rows.length };
}
"""

WING_JS = r"""
() => {
  const RC = BM.racketcustom;
  const list = RC.itemsOf('charm');
  const it = RC.itemOf('charm', 'emerald_wing');
  const svg = RC.svg({ charm: 'emerald_wing', unlocked: ['charm:emerald_wing'] });
  let px = 0, total = 0, hasTag = 0, hasFeather = 0;
  try {
    const cv = document.createElement('canvas'); cv.width = 320; cv.height = 420;
    const g = cv.getContext('2d');
    RC.drawRacket(g, 160, 210, 320, { charm: 'emerald_wing', unlocked: ['charm:emerald_wing'] }, {});
    const d = g.getImageData(0, 0, 320, 420).data;
    for (let i = 0; i < d.length; i += 4) {
      if (d[i + 3] < 20) continue;
      total++;
      const r = d[i], gr = d[i + 1], b = d[i + 2];
      if (gr > r * 1.5 && gr > b * 1.15 && gr > 70) px++;
      if (Math.abs(r - 30) < 18 && Math.abs(gr - 127) < 18 && Math.abs(b - 92) < 18) hasTag++;
      if (r > 220 && gr > 245 && b > 230) hasFeather++;
    }
  } catch (e) { px = -1; }
  const model = RC.cardModel({ me: { key: 'u1', nick: '승우',
    theme: { gear: { custom: { charm: 'emerald_wing', unlocked: ['charm:emerald_wing'] } } } } });
  const ch = (model.parts || []).filter(p => p.slot === 'charm')[0] || {};
  const cfg = BM.wallpaper.configOf({ me: { nick: '승우',
    theme: { gear: { custom: { charm: 'emerald_wing', unlocked: ['charm:emerald_wing'] } } } } }, 'spin');
  let parts = 0;
  Object.keys(RC.PARTS).forEach(s => { parts += RC.itemsOf(s).length; });
  const crimson = RC.itemOf('charm', 'crimson_wing') || {};
  const wing = RC.itemOf('charm', 'wing_tag') || {};
  return {
    count: list.length, lastId: list[list.length - 1].id, prevId: list[list.length - 2].id,
    it: it ? { name: it.name, color: it.color, color2: it.color2, heart: it.heart, rarity: it.rarity, note: it.note } : null,
    price: RC.priceOf('charm', 'emerald_wing'), colorOf: RC.colorOf('charm', 'emerald_wing'),
    svgHas: svg.indexOf('#1e7f5c') >= 0, svgFeather: svg.indexOf('#e9fff6') >= 0,
    svgEdge: svg.indexOf('#0e4534') >= 0,
    px: px, totalPx: total, hasTag: hasTag, hasFeather: hasFeather,
    card: { name: ch.name, color: ch.color },
    cfg: { charm: cfg.charm, charmColor: cfg.charmColor },
    parts: parts, total: parts + Object.keys(RC.BODIES).length,
    crimson: { heart: crimson.heart, color: crimson.color },
    wing: { name: wing.name, color: wing.color }
  };
}
"""

SQL_CHECK_JS = r"""
async () => {
  const RC = BM.racketcustom;
  const txt = async (u) => { const r = await fetch(u + '?x=221'); return r.ok ? await r.text() : ''; };
  const sql = await txt('supabase/heart-rpc-v1.221-all.sql');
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
  const javOk = [j1, j2].every(j => j.indexOf('CHARMS.put("emerald_wing", 0xFF1E7F5C);') >= 0 &&
    j.indexOf('{"emerald_wing", "에메랄드 윙"}') >= 0 && j.indexOf('/* 참 13종 (none 은 색 없음)') >= 0);
  const artOk = [a1, a2].every(j => j.indexOf('"emerald_wing".equals(id)') >= 0);
  return { sqlLen: sql.length, header: sql.indexOf('heart-rpc-v1.221-all.sql — bm-v1.221.0') >= 0,
    hasEmerald: sql.indexOf("when 'charm:emerald_wing' then 2") >= 0,
    appN: Object.keys(app).length, dbN: Object.keys(db).length, bad: bad.slice(0, 5), extra: extra.slice(0, 5),
    javOk: javOk, artOk: artOk, scene107: jt.indexOf('check(total == 107,') >= 0, sceneEmerald: jt.indexOf('emerald_wing') >= 0 };
}
"""

STATE_SCAN_JS = r"""
() => {
  const chips = Array.from(document.querySelectorAll('.chip, .seg__btn, .mtab, .fbtn'));
  const bad = chips.filter(c => {
    if (c.hasAttribute('aria-pressed')) {
      const on = c.classList.contains('is-on');
      return (c.getAttribute('aria-pressed') === 'true') !== on;
    }
    if (c.hasAttribute('aria-selected')) {
      const on = c.classList.contains('is-on');
      return (c.getAttribute('aria-selected') === 'true') !== on;
    }
    return false;
  }).map(c => (c.className || '') + '|' + (c.getAttribute('data-topic') || c.getAttribute('data-topicfilter') || c.getAttribute('data-filter') || c.textContent.trim().slice(0, 12)) + '|' + c.getAttribute('aria-pressed'));
  return { total: chips.length, bad: bad.slice(0, 10) };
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
        hook_logs(pg, W, H)

        def shot(name):
            path = OUT + '/' + PREFIX + '-' + name + ('' if W == 390 else '-320') + '.png'
            pg.screenshot(path=path)
            print('  shot ' + os.path.basename(path), flush=True)

        # ---------- A · 버전/캐시 키 ----------
        boot(pg)
        dismiss_letter(pg)
        ver = pg.evaluate(r"""async () => {
          const q = '?x=221';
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
            labels: idx.indexOf('js/labels.js') >= 0 && sw.indexOf('./js/labels.js') >= 0,
            labelObj: !!(BM.labels && BM.labels.topicOf && BM.labels.filterOf),
            twaName: twa.appVersionName, twaCode: twa.appVersionCode,
            wpV22: wp.indexOf('셔틀릭스 통합 앱(v2.2 · vc216) 받기') >= 0,
            wpApk: wp.indexOf('1WQqBbuqXJgx0qMvyavTSp_GTlhUBXISL') >= 0,
            theme: document.documentElement.getAttribute('data-theme')
          };
        }""")
        check('%d A sw.js VERSION = bm-v1.221.0' % W, ver.get('sw') == 'bm-v1.221.0', ver.get('sw'))
        check('%d A 앱 · 푸시 · 3D REV = v1.221.0' % W,
              ver.get('app') == 'v1.221.0' and ver.get('push') == 'v1.221.0' and ver.get('rev') == '1.221.0',
              {'app': ver.get('app'), 'push': ver.get('push'), 'rev': ver.get('rev')})
        check('%d A styles.css?v 한 곳 = 20261223-2 (CSS 무변경)' % W,
              ver.get('styles') == ['styles.css?v=20261223-2'], ver.get('styles'))
        check('%d A TWA 1.221.0(218) · labels.js 로드 · BM.labels' % W,
              ver.get('twaName') == '1.221.0' and ver.get('twaCode') == 218 and ver.get('labels') and ver.get('labelObj'),
              {'twa': [ver.get('twaName'), ver.get('twaCode')], 'labels': ver.get('labels'), 'labelObj': ver.get('labelObj')})
        check('%d A wp.html v2.2 · vc216 링크 유지' % W, ver.get('wpV22') and ver.get('wpApk'), ver)
        if IS_LIVE:
            pg.wait_for_timeout(1500)
            swc = pg.evaluate("""async () => {
              if (!navigator.serviceWorker) return { na: true };
              const reg = await navigator.serviceWorker.getRegistration();
              const keys = await caches.keys();
              return { keys: keys, active: !!(reg && reg.active), controlled: !!navigator.serviceWorker.controller };
            }""")
            check('%d A 서비스워커 캐시가 bm-v1.221.0 하나 · activated · controlled' % W,
                  swc.get('keys') == ['bm-v1.221.0'] and swc.get('active') and swc.get('controlled'), swc)

        # ---------- B · Day 35 상태 동기화 · 공통 라벨 ----------
        pg.click('[data-tab="community"]')
        pg.wait_for_timeout(650)
        # 기본 커뮤니티 상태 — '자유'만 켜짐
        base = pg.evaluate("""() => {
          const on = Array.from(document.querySelectorAll('[data-topic]'));
          return {
            tab: BM.app.ctx.store.state.ui.tab,
            free: (document.querySelector('[data-topic="자유"]') || {}).getAttribute && document.querySelector('[data-topic="자유"]').getAttribute('aria-pressed'),
            freeCls: document.querySelector('[data-topic="자유"]') ? document.querySelector('[data-topic="자유"]').classList.contains('is-on') : null,
            onN: on.filter(b => b.getAttribute('aria-pressed') === 'true').length
          };
        }""")
        check('%d B 커뮤니티 첫 화면: 작성 말머리 자유만 aria-pressed=true · is-on' % W,
              base.get('tab') == 'community' and base.get('free') == 'true' and base.get('freeCls') and base.get('onN') == 1, base)
        pg.evaluate("""() => {
          const t = document.querySelector('[data-topic="용품"]');
          if (t) t.click();
        }""")
        pg.wait_for_timeout(450)
        picked = pg.evaluate("""() => {
          const chips = Array.from(document.querySelectorAll('[data-topics] [data-topic]'));
          return {
            state: BM.app.ctx.store.state.ui.composerTopic,
            tag: (document.querySelector('[data-topics]') || {}).getAttribute ? document.querySelector('[data-topics]').getAttribute('data-tag') : null,
            pressed: chips.filter(b => b.getAttribute('aria-pressed') === 'true').map(b => b.getAttribute('data-topic')),
            onN: chips.filter(b => b.classList.contains('is-on')).length,
            mismatch: chips.filter(b => (b.getAttribute('aria-pressed') === 'true') !== b.classList.contains('is-on')).length,
            now: (document.querySelector('[data-topicpick-now]') || {}).textContent || ''
          };
        }""")
        check('%d B 말머리 클릭 후: 상태=용품 · aria-pressed·is-on 함께 한 개만' % W,
              picked.get('state') == '용품' and picked.get('tag') == '용품' and picked.get('pressed') == ['용품']
              and picked.get('onN') == 1 and picked.get('mismatch') == 0 and picked.get('now') == '용품', picked)
        # 피드 거르기 '용품' 클릭 → aria-pressed · is-on
        pg.evaluate("""() => {
          const b = document.querySelector('[data-topicfilter="용품"]');
          if (b) { b.scrollIntoView({ block: 'center' }); b.click(); }
        }""")
        pg.wait_for_timeout(500)
        filt = pg.evaluate("""() => {
          const chips = Array.from(document.querySelectorAll('[data-topicfilterbar] [data-topicfilter]'));
          return {
            tag: (document.querySelector('[data-topicfilterbar]') || {}).getAttribute ? document.querySelector('[data-topicfilterbar]').getAttribute('data-tag') : null,
            pressed: chips.filter(b => b.getAttribute('aria-pressed') === 'true').map(b => b.getAttribute('data-topicfilter')),
            onN: chips.filter(b => b.classList.contains('is-on')).length,
            mismatch: chips.filter(b => (b.getAttribute('aria-pressed') === 'true') !== b.classList.contains('is-on')).length,
            count: chips.length
          };
        }""")
        check('%d B 피드 거르기 클릭 후: 용품만 aria-pressed=true · is-on · data-tag=용품' % W,
              filt.get('tag') == '용품' and filt.get('pressed') == ['용품'] and filt.get('onN') == 1
              and filt.get('mismatch') == 0 and filt.get('count') == 8, filt)
        pg.evaluate("() => { window.scrollTo(0, 0); }")
        pg.wait_for_timeout(300)
        shot('community-filter')
        scan = pg.evaluate(STATE_SCAN_JS)
        check('%d B 커뮤니티 is-on·aria-pressed 불일치 0' % W, scan.get('bad') == [] and scan.get('total') > 0, scan)

        # 매칭 필터 — 이름표(공통 라벨) · aria-pressed
        pg.click('[data-tab="matching"]')
        pg.wait_for_timeout(650)
        pg.evaluate("""() => {
          const b = document.querySelector('[data-filter-open="level"]');
          if (b) b.click();
        }""")
        pg.wait_for_timeout(350)
        labelsSeen = pg.evaluate("""() => Array.from(document.querySelectorAll('.filter-line__label')).map(e => e.textContent.trim())""")
        check('%d B 매칭 필터 줄 이름 = 급수·지역·종목·성별 (공통 라벨)' % W,
              labelsSeen[:4] == ['급수', '지역', '종목', '성별'], labelsSeen)
        pg.evaluate("""() => {
          const b = document.querySelector('[data-filter="level"][data-value="C조"]');
          if (b) { b.scrollIntoView({ block: 'center' }); b.click(); }
        }""")
        pg.wait_for_timeout(600)
        mf = pg.evaluate("""() => {
          const chips = Array.from(document.querySelectorAll('[data-filter="level"]'));
          const st = BM.app.ctx.store.state.ui.matchFilter;
          return {
            level: st.level,
            pressed: chips.filter(b => b.getAttribute('aria-pressed') === 'true').map(b => b.getAttribute('data-value')),
            onN: chips.filter(b => b.classList.contains('is-on')).length,
            mismatch: chips.filter(b => (b.getAttribute('aria-pressed') === 'true') !== b.classList.contains('is-on')).length
          };
        }""")
        check('%d B 매칭 급수 C조 클릭 후: 상태 · aria-pressed · is-on 하나만' % W,
              mf.get('level') == 'C조' and mf.get('pressed') == ['C조'] and mf.get('onN') == 1 and mf.get('mismatch') == 0, mf)
        scan2 = pg.evaluate(STATE_SCAN_JS)
        check('%d B 매칭 is-on·aria-pressed 불일치 0' % W, scan2.get('bad') == [], scan2)

        # ---------- C · 에메랄드 윙 · 107품목 ----------
        wg = pg.evaluate(WING_JS)
        check('%d C 참 13종 · 맨 끝 emerald_wing(그 앞 크림슨 윙)' % W,
              wg['count'] == 13 and wg['lastId'] == 'emerald_wing' and wg['prevId'] == 'crimson_wing',
              {'count': wg['count'], 'last': wg['lastId'], 'prev': wg['prevId']})
        itc = wg['it'] or {}
        check('%d C 에메랄드 윙 = #1e7f5c · #e9fff6 · 2❤ · rare · note' % W,
              itc.get('name') == '에메랄드 윙' and itc.get('color') == '#1e7f5c' and itc.get('color2') == '#e9fff6'
              and itc.get('heart') == 2 and itc.get('rarity') == 'rare'
              and itc.get('note') == '에메랄드 메탈 태그에 화이트 깃털 날개' and wg['price'] == 2
              and wg['colorOf'] == '#1e7f5c', itc)
        check('%d C 2D SVG 에 태그·화이트 깃털·짙은 테두리' % W,
              wg['svgHas'] and wg['svgFeather'] and wg['svgEdge'], {'tag': wg['svgHas'], 'feather': wg['svgFeather'], 'edge': wg['svgEdge']})
        check('%d C 캔버스 에메랄드 픽셀 %dpx · 태그 %dpx · 깃 %dpx' % (W, wg['px'], wg['hasTag'], wg['hasFeather']),
              wg['px'] > 20 and wg['hasTag'] > 0 and wg['hasFeather'] > 0,
              {'px': wg['px'], 'tag': wg['hasTag'], 'feather': wg['hasFeather'], 'total': wg['totalPx']})
        check('%d C 공유 카드 참 = 에메랄드 윙 #1e7f5c' % W,
              wg['card'].get('name') == '에메랄드 윙' and wg['card'].get('color') == '#1e7f5c', wg['card'])
        check('%d C 웹 바탕화면 설정 = emerald_wing · #1e7f5c' % W,
              wg['cfg'].get('charm') == 'emerald_wing' and wg['cfg'].get('charmColor') == '#1e7f5c', wg['cfg'])
        check('%d C 파츠 103 + 바디 4 = 107품목 · 기존 106품목 보존' % W,
              wg['parts'] == 103 and wg['total'] == 107 and wg['crimson'].get('heart') == 2 and wg['crimson'].get('color') == '#9e1f24'
              and wg['wing'].get('color') == '#1e7f5c', {'parts': wg['parts'], 'total': wg['total'], 'crimson': wg['crimson']})
        sq = pg.evaluate(SQL_CHECK_JS)
        check('%d C SQL heart-rpc-v1.221-all.sql 107:107 일치 · emerald_wing 2❤' % W,
              sq.get('header') and sq.get('hasEmerald') and sq.get('appN') == 107 and sq.get('dbN') == 107
              and sq.get('bad') == [] and sq.get('extra') == [], sq)
        check('%d C Java 두 벌 정의(팔레트·설정 목록·그리기) · TestRacketScene 107' % W,
              sq.get('javOk') and sq.get('artOk') and sq.get('scene107') and sq.get('sceneEmerald'), sq)

        # ---------- D · 참 칸 → 미리보기 → 착용 → 3D 캡처 ----------
        open_racket(pg)
        click_slot(pg, 'charm')
        pg.wait_for_timeout(550)
        chip = pg.evaluate(r"""() => {
          const el = document.querySelector('#sheet [data-rk-part="charm:emerald_wing"]') ||
            Array.from(document.querySelectorAll('#sheet [data-rk-part]')).find(c => c.getAttribute('data-rk-id') === 'emerald_wing');
          if (!el) return { found: false, chips: document.querySelectorAll('#sheet [data-rk-part]').length };
          el.scrollIntoView({ block: 'center' });
          const r = el.getBoundingClientRect();
          return { found: true, text: el.textContent.replace(/\s+/g, ' ').trim(),
            inView: r.top >= 0 && r.bottom <= window.innerHeight + 1,
            pressed: el.getAttribute('aria-pressed') };
        }""")
        check('%d D 참 탭에 에메랄드 윙 칸이 화면 안에 선다' % W,
              chip.get('found') and chip.get('inView') and '에메랄드 윙' in chip.get('text', ''), chip)
        pg.wait_for_timeout(350)
        shot('racket-emerald-wing-chip')
        heatBefore = pg.evaluate("() => BM.ads.heartSummary(BM.app.ctx.store.state).balance")
        pg.evaluate("""() => {
          const el = document.querySelector('#sheet [data-rk-part="charm:emerald_wing"]') ||
            Array.from(document.querySelectorAll('#sheet [data-rk-part]')).find(c => c.getAttribute('data-rk-id') === 'emerald_wing');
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
          return { charm: c.charm, unlocked: c.unlocked.indexOf('charm:emerald_wing') >= 0,
            heart: BM.ads.heartSummary(BM.app.ctx.store.state).balance };
        }""")
        check('%d D 미리보기 → [❤ 2개로 열기]로 실제 착용 (하트 %s→%s)' % (W, heatBefore, wear.get('heart')),
              wear.get('charm') == 'emerald_wing' and wear.get('unlocked') is True
              and (buy is None or '2' in (buy or '')) and (heatBefore - wear.get('heart', 0)) == 2,
              {'wear': wear, 'buy': buy, 'before': heatBefore})
        pg.wait_for_timeout(900)
        pg.evaluate("""() => {
          const el = document.querySelector('#sheet [data-rk-part="charm:emerald_wing"]');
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
          return { charm: c.charm };
        }""")
        check('%d D 3D 캡처 시점에도 에메랄드 윙 장착 상태' % W, equipped.get('charm') == 'emerald_wing', equipped)
        if cvInfo:
            clip_path = OUT + '/' + PREFIX + '-racket-emerald-wing-3d' + ('' if W == 390 else '-320') + '.png'
            pg.screenshot(path=clip_path, clip={'x': cvInfo['x'], 'y': cvInfo['y'],
                                               'width': cvInfo['width'], 'height': cvInfo['height']})
            print('  shot(clip) ' + os.path.basename(clip_path), flush=True)
        mo_sheet = pg.evaluate("() => ({ scrollW: document.documentElement.scrollWidth, innerW: window.innerWidth })")
        check('%d D 꾸미기 시트 가로 넘침 0' % W, mo_sheet['scrollW'] <= mo_sheet['innerW'] + 1, mo_sheet)
        pg.evaluate("() => BM.ui.closeSheet()")
        pg.wait_for_timeout(400)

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
