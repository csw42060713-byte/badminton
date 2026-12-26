# -*- coding: utf-8 -*-
"""bm-v1.229.0 — Day 37 비간섭 토스트(pointer-events) · 새 스텐실 '바이올렛 크레스트(violet_crest)' 109품목 (로컬 · 라이브 공용)

  A) 버전/캐시 키 일치 — sw.js bm-v1.229.0 · app.js/js/push.js v1.229.0 · js/racket3d.js REV 1.229.0
     · styles.css?v=20261226-1 (CSS 변경: 토스트 pointer-events) · twa-manifest 1.229.0(226) · wp.html v2.2/vc216 보존
     · live: 서비스워커 캐시 bm-v1.229.0 하나 · activated · controlled
  B) Day 36 가드 — 카탈로그 109품목 고유 ID 중복 0 · 별칭(emerald_wing→wing_tag) 외 표시 이름 중복 0
  C) 바이올렛 크레스트(violet_crest) — 스텐실 13종 맨 끝 · #4a3aa8 · #ede8ff · 2❤ 레어 · 2D SVG·캔버스·
     공유 카드·웹 바탕화면 설정·파츠 105 + 바디 4 = 109품목·SQL v1.229 109:109·Java 두 벌
  D) 꾸미기 스텐실 탭 [스텐실 13종 모두 보기 · 7종 더 보기] 펼침 → 바이올렛 크레스트 칸 → 미리보기 →
     [❤ 2개로 열기] 실제 착용 → 3D 쇼룸 캔버스 캡처 · 라이트/다크 두 테마 같은 고정 밝은 글자
  E) Day 37 비간섭 토스트 — 390×844 · 320×568
     E1) 일지 탭: 토스트 상자·글자 칸 pointer-events none · [되돌리기] 만 auto · 터치 영역 ≥44×44
         · 문구 영역 클릭 통과(아래 요소가 실제로 클릭됨) · 하단 저장 바(.submit-wrap.savebar)와 겹침 0
     E2) 전체 점수판: 도구 줄(.sb__tools)과 겹침 0 · 문구 클릭 통과(점수 카드) · [되돌리기] 클릭
     E3) 공유 카드 시트: 저장 바(.sc__savebar)와 겹침 0 · 문구 클릭 통과 · [되돌리기] 클릭
     E4) 채팅(DM): 입력줄(.dm__composer)과 겹침 0 · 문구 클릭 통과 · [되돌리기] 클릭
     E5) 하단 막대가 없는 화면(매칭 탭)에서는 기본 위치(bottom: nav-h + safe + 28px) 그대로
  F) 다섯 탭 이동 · 가로 넘침 0 · 콘솔 오류 0 · 페이지 예외 0 · CSP 위반 0
  G) 캡처 — live-1226-229-toast-log · -toast-sb · -toast-sheet · -toast-dm · -violet-crest-chip · -violet-crest-3d
     (+320px 짝, 로컬은 local-1226-229-*)

  실행:
    LD_LIBRARY_PATH=/workspace/tmp/syslibs/usr/lib/x86_64-linux-gnu python3 test/verify-v1229.py local
    LD_LIBRARY_PATH=/workspace/tmp/syslibs/usr/lib/x86_64-linux-gnu python3 test/verify-v1229.py live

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
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PORT = 9042
OUT = os.path.join(ROOT, 'downloads')
PREFIX = 'live-1226-229' if IS_LIVE else 'local-1226-229'
BASE = ('https://csw42060713-byte.github.io/badminton/?nocache=229' if IS_LIVE
        else 'http://127.0.0.1:%d/index.html?nocache=229' % PORT)
REPORT = os.path.join(OUT, 'verify-1226-229-%s.json' % MODE)
os.makedirs(OUT, exist_ok=True)

ANDROID_UA = ('Mozilla/5.0 (Linux; Android 14; SM-S918N) AppleWebKit/537.36 '
              '(KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36')

CSP_HOOK = """
window.__csp = [];
document.addEventListener('securitypolicyviolation', (e) => {
  window.__csp.push((e.violatedDirective || '') + ' ' + (e.blockedURI || ''));
});
window.__lastClick = null;
document.addEventListener('click', function (e) { window.__lastClick = e.target; }, true);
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
  rows.push(D.toRow({ id: 'p_peer229', type: '프로필', createdAt: stamp(-20, 9, 1), date: ymd(0),
    nick: '콕집사', userKey: 'u_peer229', theme: { avatar: '🐧' } }));
  rows.push(D.toRow({ id: 'mp_peer229', type: '매칭프로필', createdAt: stamp(-20, 9, 2), date: ymd(0),
    userKey: 'u_peer229', nick: '콕집사',
    payload: { region: '경기', level: 'C조', discipline: '복식', club: '나래울' } }));
  rows.push(D.toRow({ id: 'room229', type: '매칭신청', createdAt: stamp(-3, 9, 5), date: ymd(0),
    userKey: meKey, target: 'u_peer229', status: '수락',
    payload: { note: '한 게임 해요', heartCost: 2, payOn: 'accept', charged: 0 } }));
  rows.push(D.toRow({ id: 'msg229a', type: '매칭채팅', createdAt: stamp(-1, 9, 6), date: ymd(0),
    userKey: 'u_peer229', target: meKey, team: 'room229', text: '안녕하세요! 언제 치실래요?' }));
  localStorage.setItem(rowsKey, JSON.stringify(rows));
  localStorage.setItem('bm_cache_v1', JSON.stringify({ me: { key: meKey, nick: '조환비',
    level: 'C조', discipline: '복식', theme: { theme: 'th_def' } } }));
  localStorage.removeItem('bm_letter_seen_v1');
  return { meKey: meKey, rowsKey: rowsKey, n: rows.length };
}
"""

STENCIL_JS = r"""
() => {
  const RC = BM.racketcustom;
  const list = RC.itemsOf('stencil');
  const it = RC.itemOf('stencil', 'violet_crest');
  const svg = RC.svg({ stencil: 'violet_crest', unlocked: ['stencil:violet_crest'] });
  let px = 0, total = 0, hasViolet = 0, hasLight = 0, hasCrimson = 0, hasCobalt = 0, hasEmerald = 0;
  try {
    const cv = document.createElement('canvas'); cv.width = 320; cv.height = 420;
    const g = cv.getContext('2d');
    RC.drawRacket(g, 160, 210, 320, { stencil: 'violet_crest', unlocked: ['stencil:violet_crest'], string: 'none', grip: 'none' }, {});
    const d = g.getImageData(0, 0, 320, 420).data;
    for (let i = 0; i < d.length; i += 4) {
      if (d[i + 3] < 20) continue;
      total++;
      const r = d[i], gr = d[i + 1], b = d[i + 2];
      if (Math.abs(r - 74) < 34 && Math.abs(gr - 58) < 34 && Math.abs(b - 168) < 40) hasViolet++;
      if (r > 190 && gr > 185 && b > 215 && Math.abs(r - b) < 45 && b >= r) hasLight++;
      if (Math.abs(r - 158) < 18 && Math.abs(gr - 31) < 18 && Math.abs(b - 36) < 18) hasCrimson++;
      if (Math.abs(r - 30) < 18 && Math.abs(gr - 79) < 18 && Math.abs(b - 163) < 18) hasCobalt++;
      if (Math.abs(r - 30) < 18 && Math.abs(gr - 127) < 18 && Math.abs(b - 92) < 18) hasEmerald++;
    }
  } catch (e) { px = -1; }
  const me = { key: 'u1', nick: '승우',
    theme: { gear: { custom: { stencil: 'violet_crest', unlocked: ['stencil:violet_crest'] } } } };
  const model = RC.cardModel({ me: me });
  const stp = (model.parts || []).filter(p => p.slot === 'stencil')[0] || {};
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
  const ids = list.map(x => x.id);
  const raw = {};
  const rawDups = [];
  Object.keys(RC.PARTS).forEach(slot => RC.itemsOf(slot).forEach(i => {
    const k = slot + '|' + i.name;
    if (raw[k]) rawDups.push(slot + ':' + raw[k] + '↔' + i.id); else raw[k] = i.id;
  }));
  const crimson = RC.itemOf('stencil', 'crimson_crest') || {};
  const cobalt = RC.itemOf('stencil', 'cobalt_crest') || {};
  const emerald = RC.itemOf('stencil', 'emerald_crest') || {};
  return {
    count: list.length, ids: ids, last3: ids.slice(-3),
    it: it ? { name: it.name, color: it.color, color2: it.color2, heart: it.heart, rarity: it.rarity, note: it.note } : null,
    price: RC.priceOf('stencil', 'violet_crest'), cost: RC.heartCostOf('stencil', 'violet_crest'), colorOf: RC.colorOf('stencil', 'violet_crest'),
    svgHas: svg.indexOf('#4a3aa8') >= 0, svgLight: svg.indexOf('#ede8ff') >= 0,
    svgNoCrimson: svg.indexOf('#9e1f24') < 0, svgNoCobalt: svg.indexOf('#1e4fa3') < 0, svgNoEmerald: svg.indexOf('#1e7f5c') < 0,
    svgAlpha: svg.indexOf('0.86') >= 0,
    px: px, totalPx: total, hasViolet: hasViolet, hasLight: hasLight, hasCrimson: hasCrimson, hasCobalt: hasCobalt, hasEmerald: hasEmerald,
    card: { name: stp.name, color: stp.color },
    cfg: { stencil: cfg.stencil, stencilColor: cfg.stencilColor },
    parts: parts, total: parts + Object.keys(RC.BODIES).length, dupIds: dupIds, nameDups: dups, rawDups: rawDups,
    crimson: { heart: crimson.heart, color: crimson.color, color2: crimson.color2 },
    cobalt: { color: cobalt.color, color2: cobalt.color2 },
    emerald: { color: emerald.color, color2: emerald.color2 },
    frameViolet: (RC.itemOf('frame', 'violet') || {}).color,
    emeraldTowel: (RC.itemOf('grip', 'emerald_towel') || {}).color
  };
}
"""

SQL_CHECK_JS = r"""
async () => {
  const RC = BM.racketcustom;
  const txt = async (u) => { const r = await fetch(u + '?x=229'); return r.ok ? await r.text() : ''; };
  const sql = await txt('supabase/heart-rpc-v1.229-all.sql');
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
  const jtc2 = await txt('android-wallpaper/v14/test/TestWallpaperConfig.java');
  const javOk = [j1, j2].every(j => j.indexOf('STENCILS.put("violet_crest", 0xFF4A3AA8);') >= 0 &&
    j.indexOf('{"violet_crest", "바이올렛 크레스트"}') >= 0 &&
    j.indexOf('/* 스텐실 13종 (none 은 색 없음) */') >= 0 &&
    j.indexOf('STENCILS.put("crimson_crest", 0xFF9E1F24);') >= 0);
  const artOk = [a1, a2].every(j => j.indexOf('"violet_crest".equals(st)') >= 0 &&
    j.indexOf('if ("violet_crest".equals(st)) crestLight = 0xFFEDE8FF;') >= 0 &&
    j.indexOf('"cobalt_crest".equals(st) ? 0xFFE8F3FF : 0xFFE9FFF6') >= 0);
  const jtOk = [jtc, jtc2].every(j => j.indexOf('WallpaperConfig.STENCIL_PRESETS.length == 13') >= 0 &&
    j.indexOf('nameOf("stencil", "violet_crest")') >= 0 && j.indexOf('0xFF4A3AA8') >= 0) &&
    jt.indexOf('check(total == 109,') >= 0 && jt.indexOf('"violet_crest"') >= 0;
  return { sqlLen: sql.length, header: sql.indexOf('heart-rpc-v1.229-all.sql — bm-v1.229.0') >= 0,
    hasViolet: sql.indexOf("when 'stencil:violet_crest' then 2") >= 0,
    count109: sql.indexOf('109품목') >= 0, hasOld226: sql.indexOf('violet') >= 0,
    appN: Object.keys(app).length, dbN: Object.keys(db).length, bad: bad.slice(0, 5), extra: extra.slice(0, 5),
    javOk: javOk, jtOk: jtOk, artOk: artOk, scene109: jt.indexOf('check(total == 109,') >= 0,
    sceneViolet: jt.indexOf('violet_crest') >= 0 };
}
"""

TOAST_GEO = r"""
() => {
  const R = (el) => { if (!el) return null; const b = el.getBoundingClientRect();
    return { t: Math.round(b.top), b: Math.round(b.bottom), l: Math.round(b.left), r: Math.round(b.right),
             w: Math.round(b.width), h: Math.round(b.height) }; };
  const toast = document.querySelector('#toast');
  if (!toast) return { missing: true };
  const msg = toast.querySelector('.toast__msg');
  const act = toast.querySelector('.toast__act');
  const cs = getComputedStyle(toast), csm = getComputedStyle(msg), csa = act ? getComputedStyle(act) : null;
  /* toastLift 와 같은 규칙 — 오버레이(전체 점수판·시트·대화)가 열려 있으면 그 안의 막대만 본다 */
  const sbFull = document.querySelector('.sbfull.is-on');
  const sheetEl = document.querySelector('.sheet.is-on');
  const chatEl = document.querySelector('.chat.is-on');
  const dmEl = document.querySelector('.dm:not([hidden])');
  const dmOn = dmEl && dmEl.getBoundingClientRect().width > 0 ? dmEl : null;
  const scope = sbFull || sheetEl || chatEl || dmOn || document;
  const BAR_SEL = '.submit-wrap.savebar, .sc__savebar, .deco__savebar, .sb__tools, .sb__foot, .dm__composer, .chat__input';
  let barEls = Array.from(scope.querySelectorAll(BAR_SEL));
  if (scope === document) barEls = barEls.concat(Array.from(document.querySelectorAll('.tabbar')));
  const bars = {};
  barEls.forEach(e => { if (e.getBoundingClientRect().width > 0 && e.getBoundingClientRect().height > 0) bars[e.className.split(' ').slice(0, 2).join('.').replace(/^/, '.')] = R(e); });
  const tr = R(toast), mr = R(msg), ar = R(act);
  const overlaps = [];
  Object.keys(bars).forEach(k => { const b = bars[k]; if (!(tr.b <= b.t || tr.t >= b.b)) overlaps.push(k); });
  const cx = mr.l + mr.w / 2, cy = mr.t + mr.h / 2;
  const at = document.elementFromPoint(cx, cy);
  const hit = at ? (at.id ? '#' + at.id : (typeof at.className === 'string' && at.className ? '.' + at.className.split(' ').slice(0, 2).join('.') : at.tagName)) : null;
  const hitInToast = !!(at && at.closest && at.closest('#toast'));
  return { toast: tr, msg: mr, act: ar, cx: cx, cy: cy,
    acx: ar ? ar.l + ar.w / 2 : null, acy: ar ? ar.t + ar.h / 2 : null,
    pe: cs.pointerEvents, msgPe: csm.pointerEvents, actPe: csa ? csa.pointerEvents : null,
    bottom: cs.bottom, inlineBottom: toast.style.bottom || '',
    bars: bars, overlaps: overlaps, hit: hit, hitInToast: hitInToast,
    on: toast.classList.contains('is-on'), hasAct: toast.classList.contains('has-act') };
}
"""

TOAST_SHOW = r"""
([msg, label]) => {
  window.__undone = 0; window.__lastClick = null;
  BM.ui.toast(msg, 'info', { action: { label: label, onAct: function () { window.__undone++; } } });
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


checks = []
console_errors = []
page_errors = []


def check(name, ok, detail=''):
    checks.append({'name': name, 'ok': bool(ok), 'detail': str(detail)[:900]})
    print(('  OK   ' if ok else '  FAIL ') + name + ((' / ' + str(detail)[:260]) if detail != '' else ''), flush=True)


def toast_flow(pg, W, tag, shot, expect_lift=None):
    """토스트를 띄워 pointer-events·겹침·클릭 통과·되돌리기 클릭을 잰다."""
    pg.evaluate(TOAST_SHOW, ['세트를 초기화했어요', '되돌리기'])
    pg.wait_for_timeout(280)
    g = pg.evaluate(TOAST_GEO)
    if g.get('missing'):
        check('%d %s 토스트가 떴다' % (W, tag), False, g)
        return g
    shot('toast-' + tag)
    check('%d %s pointer-events — 상자 %s · 글자 %s · [되돌리기] %s' % (W, tag, g.get('pe'), g.get('msgPe'), g.get('actPe')),
          g.get('pe') == 'none' and g.get('msgPe') == 'none' and g.get('actPe') == 'auto',
          {'pe': g.get('pe'), 'msgPe': g.get('msgPe'), 'actPe': g.get('actPe')})
    a = g.get('act') or {}
    check('%d %s [되돌리기] 터치 영역 %s×%s (≥44×44)' % (W, tag, a.get('w'), a.get('h')),
          a.get('w', 0) >= 44 and a.get('h', 0) >= 44, a)
    check('%d %s 하단 주요 막대와 겹침 0 (겹침 %s)' % (W, tag, g.get('overlaps')),
          g.get('overlaps') == [], {'overlaps': g.get('overlaps'), 'bars': g.get('bars'), 'toast': g.get('toast')})
    if expect_lift is True:
        check('%d %s 막대 위로 올라갔다 (inline bottom %s · 기본 %s)' % (W, tag, g.get('inlineBottom'), g.get('bottom')),
              (g.get('inlineBottom') or '') != '', {'inlineBottom': g.get('inlineBottom'), 'bottom': g.get('bottom')})
    if expect_lift is False:
        check('%d %s 올림 없이 기본 위치 그대로 (bottom %s · inline 없음)' % (W, tag, g.get('bottom')),
              (g.get('inlineBottom') or '') == '', {'inlineBottom': g.get('inlineBottom'), 'bottom': g.get('bottom')})
    check('%d %s 문구 영역 클릭 통과 — elementFromPoint = %s' % (W, tag, g.get('hit')),
          g.get('hitInToast') is False, {'hit': g.get('hit'), 'hitInToast': g.get('hitInToast')})
    # 진짜 마우스 클릭: 캡처 리스너로 실제 눌린 요소 확인
    pg.mouse.click(g['cx'], g['cy'])
    pg.wait_for_timeout(200)
    lc = pg.evaluate("""() => { const e = window.__lastClick; if (!e) return null;
      return { inToast: !!(e.closest && e.closest('#toast')), tag: (e.id ? '#' + e.id : (typeof e.className === 'string' ? '.' + e.className.split(' ').slice(0, 2).join('.') : e.tagName)) }; }""")
    check('%d %s 문구 영역 실제 클릭이 아래 요소에 닿았다 (%s)' % (W, tag, (lc or {}).get('tag')),
          bool(lc) and lc.get('inToast') is False, lc)
    if tag == 'log':
        # 클릭 통과로 아래 '처음이라면' 안내 패널이 열렸으면 닫고 이어 간다(통과 확인 자체는 위에서 끝)
        pg.evaluate("() => { try { if (window.BM && BM.beginner && BM.beginner.close) BM.beginner.close(); } catch (e) {} }")
        pg.wait_for_timeout(250)
    # 되돌리기 단추 클릭
    pg.mouse.click(g['acx'], g['acy'])
    pg.wait_for_timeout(250)
    after = pg.evaluate("() => ({ undone: window.__undone, on: document.querySelector('#toast').classList.contains('is-on') })")
    check('%d %s [되돌리기] 클릭 → onAct 1회 · 토스트 닫힘' % (W, tag),
          after.get('undone') == 1 and after.get('on') is False, after)
    return g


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
          const q = '?x=229';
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
        check('%d A sw.js VERSION = bm-v1.229.0' % W, ver.get('sw') == 'bm-v1.229.0', ver.get('sw'))
        check('%d A 앱 · 푸시 · 3D REV = v1.229.0' % W,
              ver.get('app') == 'v1.229.0' and ver.get('push') == 'v1.229.0' and ver.get('rev') == '1.229.0',
              {'app': ver.get('app'), 'push': ver.get('push'), 'rev': ver.get('rev')})
        check('%d A styles.css?v 한 곳 = 20261226-1 (CSS 변경: 토스트 pointer-events)' % W,
              ver.get('styles') == ['styles.css?v=20261226-1'], ver.get('styles'))
        check('%d A TWA 1.229.0(226) · wp.html v2.2 · vc216 링크 유지' % W,
              ver.get('twaName') == '1.229.0' and ver.get('twaCode') == 226 and ver.get('twaVer') == '1.229.0'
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
                if swc.get('keys') == ['bm-v1.229.0'] and swc.get('controlled'):
                    break
            check('%d A 서비스워커 캐시가 bm-v1.229.0 하나 · activated · controlled' % W,
                  swc.get('keys') == ['bm-v1.229.0'] and swc.get('active') and swc.get('controlled'), swc)

        # ---------- E1 · Day 37 토스트 — 일지 탭 (하단 저장 바 위로) ----------
        has_savebar = pg.evaluate("() => { const e = document.querySelector('.submit-wrap.savebar'); return !!(e && e.getBoundingClientRect().height > 0); }")
        check('%d E1 일지 탭 하단 저장 바(.submit-wrap.savebar)가 떠 있다' % W, has_savebar)
        toast_flow(pg, W, 'log', shot, expect_lift=has_savebar)

        # ---------- B · Day 36 중복 0 ----------
        gg = pg.evaluate(STENCIL_JS)
        check('%d B 카탈로그 109품목 · 고유 ID 중복 %d건 · 화면 표시 이름 중복 %d건' % (W, gg['dupIds'], len(gg['nameDups'])),
              gg['dupIds'] == 0 and len(gg['nameDups']) == 0, {'dupIds': gg['dupIds'], 'nameDups': gg['nameDups']})
        check('%d B 원본 이름 중복은 허용 별칭 한 쌍뿐' % W, gg['rawDups'] == ['charm:wing_tag↔emerald_wing'], gg['rawDups'])

        # ---------- C · 바이올렛 크레스트 · 109품목 ----------
        check('%d C 스텐실 13종 · 맨 끝 violet_crest (앞에 코발트·크림슨)' % W,
              gg['count'] == 13 and gg['last3'] == ['cobalt_crest', 'crimson_crest', 'violet_crest'], gg['last3'])
        itc = gg['it'] or {}
        check('%d C 바이올렛 크레스트 = #4a3aa8 · #ede8ff · 2❤ · rare · note' % W,
              itc.get('name') == '바이올렛 크레스트' and itc.get('color') == '#4a3aa8' and itc.get('color2') == '#ede8ff'
              and itc.get('heart') == 2 and itc.get('rarity') == 'rare'
              and itc.get('note') == '바이올렛 방패에 연보라 실버 V자 날개 아크' and gg['price'] == 2
              and gg['cost'] == 2 and gg['colorOf'] == '#4a3aa8', itc)
        check('%d C 2D SVG 에 바이올렛·연보라 실버 · 알파 0.86 · 다른 크레스트 색 없음' % W,
              gg['svgHas'] and gg['svgLight'] and gg['svgAlpha'] and gg['svgNoCrimson'] and gg['svgNoCobalt'] and gg['svgNoEmerald'],
              {'violet': gg['svgHas'], 'light': gg['svgLight'], 'alpha': gg['svgAlpha']})
        check('%d C 캔버스 바이올렛 픽셀 %d · 밝은 선 %d (크림슨 %d · 코발트 %d · 에메랄드 %d)' % (
            W, gg['hasViolet'], gg['hasLight'], gg['hasCrimson'], gg['hasCobalt'], gg['hasEmerald']),
              gg['hasViolet'] > 20 and gg['hasLight'] > 5 and gg['hasCrimson'] == 0 and gg['hasCobalt'] == 0 and gg['hasEmerald'] == 0,
              {'violet': gg['hasViolet'], 'light': gg['hasLight'], 'total': gg['totalPx']})
        check('%d C 공유 카드 스텐실 = 바이올렛 크레스트 #4a3aa8' % W,
              gg['card'].get('name') == '바이올렛 크레스트' and gg['card'].get('color') == '#4a3aa8', gg['card'])
        check('%d C 웹 바탕화면 설정 stencil = violet_crest · #4a3aa8' % W,
              gg['cfg'].get('stencil') == 'violet_crest' and gg['cfg'].get('stencilColor') == '#4a3aa8', gg['cfg'])
        check('%d C 파츠 105 + 바디 4 = 109품목 · 기존 108품목 보존' % W,
              gg['parts'] == 105 and gg['total'] == 109
              and gg['crimson'].get('heart') == 2 and gg['crimson'].get('color') == '#9e1f24' and gg['crimson'].get('color2') == '#ffe4e6'
              and gg['cobalt'].get('color') == '#1e4fa3' and gg['emerald'].get('color') == '#1e7f5c'
              and gg['frameViolet'] == '#4a3aa8' and gg['emeraldTowel'] == '#17684a',
              {'parts': gg['parts'], 'total': gg['total'], 'frameViolet': gg['frameViolet'], 'emeraldTowel': gg['emeraldTowel']})
        sq = pg.evaluate(SQL_CHECK_JS)
        check('%d C SQL heart-rpc-v1.229-all.sql 109:109 일치 · violet_crest 2❤' % W,
              sq.get('header') and sq.get('hasViolet') and sq.get('count109')
              and sq.get('appN') == 109 and sq.get('dbN') == 109 and sq.get('bad') == [] and sq.get('extra') == [], sq)
        check('%d C Java 두 벌 정의(팔레트·설정 목록·그리기) · 테스트 13종·109품목' % W,
              sq.get('javOk') and sq.get('artOk') and sq.get('jtOk') and sq.get('scene109') and sq.get('sceneViolet'), sq)

        # ---------- D · 스텐실 탭 → 펼침 → 칸 → 미리보기 → 착용 → 3D 캡처 ----------
        open_racket(pg)
        click_slot(pg, 'stencil')
        pg.wait_for_timeout(650)
        fold = pg.evaluate(r"""() => {
          const c = document.querySelector('#sheet [data-rk-group="stencil"]');
          const b = c ? c.querySelector('[data-rk-more]') : null;
          const txt = b ? b.textContent.replace(/\s+/g, ' ').trim() : null;
          const cardsBefore = c ? c.querySelectorAll('[data-rk-part]').length : 0;
          if (b) b.click();
          return { has: !!b, text: txt, cards: cardsBefore };
        }""")
        check('%d D 스텐실 탭 6종 접힘 · [스텐실 13종 모두 보기 · 7종 더 보기]' % W,
              fold.get('has') and fold.get('cards') == 6 and '스텐실 13종 모두 보기' in (fold.get('text') or '')
              and '7종 더 보기' in (fold.get('text') or ''), fold)
        pg.wait_for_timeout(800)
        chip = pg.evaluate(r"""() => {
          const el = document.querySelector('#sheet [data-rk-part="stencil:violet_crest"]') ||
            Array.from(document.querySelectorAll('#sheet [data-rk-part]')).find(c => c.getAttribute('data-rk-id') === 'violet_crest');
          const all = document.querySelectorAll('#sheet [data-rk-group="stencil"] [data-rk-part]').length;
          if (!el) return { found: false, all: all };
          el.scrollIntoView({ block: 'center' });
          const r = el.getBoundingClientRect();
          return { found: true, all: all, text: el.textContent.replace(/\s+/g, ' ').trim(),
            inView: r.top >= 0 && r.bottom <= window.innerHeight + 1,
            pressed: el.getAttribute('aria-pressed'),
            lock: el.classList.contains('is-lock') };
        }""")
        check('%d D 스텐실 펼침 13칸 · 바이올렛 크레스트 칸이 화면 안에 선다(잠김 · 미리보기 ❤ 2)' % W,
              chip.get('found') and chip.get('all') == 13 and chip.get('inView')
              and '바이올렛 크레스트' in chip.get('text', '') and chip.get('lock') is True
              and '미리보기' in chip.get('text', '') and '❤ 2' in chip.get('text', ''), chip)
        pg.wait_for_timeout(350)
        shot('violet-crest-chip')
        heatBefore = pg.evaluate("() => BM.ads.heartSummary(BM.app.ctx.store.state).balance")
        pg.evaluate(r"""() => {
          const el = document.querySelector('#sheet [data-rk-part="stencil:violet_crest"]') ||
            Array.from(document.querySelectorAll('#sheet [data-rk-part]')).find(c => c.getAttribute('data-rk-id') === 'violet_crest');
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
          return { stencil: c.stencil, unlocked: c.unlocked.indexOf('stencil:violet_crest') >= 0,
            heart: BM.ads.heartSummary(BM.app.ctx.store.state).balance };
        }""")
        check('%d D 미리보기 → [❤ 2개로 열기]로 실제 착용 (하트 %s→%s)' % (W, heatBefore, wear.get('heart')),
              wear.get('stencil') == 'violet_crest' and wear.get('unlocked') is True
              and (buy is None or '2' in (buy or '')) and (heatBefore - wear.get('heart', 0)) == 2,
              {'wear': wear, 'buy': buy, 'before': heatBefore})
        pg.wait_for_timeout(900)
        pg.evaluate("""() => {
          const el = document.querySelector('#sheet [data-rk-part="stencil:violet_crest"]');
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
        equipped = pg.evaluate("() => ({ stencil: BM.racketcustom.customOf(BM.app.ctx.store.state.me).stencil })")
        check('%d D 3D 캡처 시점에도 바이올렛 크레스트 장착 상태' % W, equipped.get('stencil') == 'violet_crest', equipped)
        if cvInfo:
            clip_path = OUT + '/' + PREFIX + '-violet-crest-3d' + ('' if W == 390 else '-320') + '.png'
            pg.screenshot(path=clip_path, clip={'x': cvInfo['x'], 'y': cvInfo['y'],
                                               'width': cvInfo['width'], 'height': cvInfo['height']})
            print('  shot(clip) ' + os.path.basename(clip_path), flush=True)
        mo_sheet = pg.evaluate("() => ({ scrollW: document.documentElement.scrollWidth, innerW: window.innerWidth })")
        check('%d D 꾸미기 시트 가로 넘침 0' % W, mo_sheet['scrollW'] <= mo_sheet['innerW'] + 1, mo_sheet)

        # ---------- E3 · 공유 카드 시트(저장 바 .sc__savebar) 위에서 토스트 ----------
        # 시트를 닫고 일지 탭에서 '공유 카드' 시트를 연다
        pg.evaluate("() => BM.ui.closeSheet()")
        pg.wait_for_timeout(400)
        pg.evaluate("() => { const b = document.querySelector('[data-act=\"share-card\"]'); if (b) b.click(); }")
        pg.wait_for_timeout(1600)
        has_sc = pg.evaluate("() => { const e = document.querySelector('#sheet .sc__savebar'); return !!(e && e.getBoundingClientRect().height > 0); }")
        if has_sc:
            toast_flow(pg, W, 'sheet', shot, expect_lift=False)
            sc_ov = pg.evaluate("() => { const s = document.querySelector('#sheet .sc__savebar').getBoundingClientRect(); const t = document.querySelector('#toast'); return { scTop: Math.round(s.top) }; }")
            print('    .sc__savebar top = %s' % sc_ov, flush=True)
        else:
            check('%d E3 공유 카드 시트의 저장 바(.sc__savebar)가 떴다' % W, False)
        pg.evaluate("() => BM.ui.closeSheet()")
        pg.wait_for_timeout(400)

        # ---------- E2 · 전체 점수판(.sb__tools) 위에서 토스트 ----------
        pg.evaluate("() => { try { BM.views.log.scoreboardOpen(BM.app.ctx); } catch (e) {} }")
        pg.wait_for_timeout(800)
        has_sb = pg.evaluate("() => { const e = document.querySelector('#sbfull .sb__tools'); return !!(e && e.getBoundingClientRect().height > 0); }")
        check('%d E2 전체 점수판 도구 줄(.sb__tools)이 떴다' % W, has_sb)
        if has_sb:
            g2 = toast_flow(pg, W, 'sb', shot, expect_lift=None)
            tg = (g2.get('toast') or {}).get('b'); tl = (g2.get('bars') or {}).get('.sb__tools', {}).get('t')
            lifted = (g2.get('inlineBottom') or '') != ''
            onscreen_tools = pg.evaluate("""() => { const e = document.querySelector('#sbfull .sb__tools'); if (!e) return false;
  const b = e.getBoundingClientRect(); if (b.top >= innerHeight || b.bottom <= 0) return false;
  const at = document.elementFromPoint(b.left + b.width / 2, Math.min(b.top + b.height / 2, innerHeight - 2));
  return !!(at && at.closest && at.closest('.sb__tools')); }""")
            # 390: 도구 줄이 화면 안 → 도구 줄 위로 올라가야 한다 · 320: 도구 줄이 접힌 아래(스크롤 밖) → 기본 위치로도 이미 안 겹친다
            check('%d E2 점수판 도구 줄과 겹침 0 — 토스트 아래끝 %s · 도구 줄 위 %s · 올림 %s (화면 안 도구 줄 %s)' % (W, tg, tl, lifted, onscreen_tools),
                  tg is not None and (tl is None or tg <= tl) and ((not onscreen_tools) or lifted),
                  {'toast': g2.get('toast'), 'tools': (g2.get('bars') or {}).get('.sb__tools'), 'inlineBottom': g2.get('inlineBottom')})
        pg.evaluate("() => { const x = document.querySelector('#sbfull [data-sb-close]'); if (x) x.click(); }")
        pg.wait_for_timeout(500)

        # ---------- E4 · 채팅(DM) 입력줄 위에서 토스트 ----------
        try:
            pg.evaluate("() => { BM.app.ctx.actions.openChats(); }")
            pg.wait_for_timeout(700)
            opened = pg.evaluate("""() => { const t = document.querySelector('[data-thread]'); if (t) { t.click(); return true; } return false; }""")
            pg.wait_for_timeout(900)
            has_dm = pg.evaluate("() => { const e = document.querySelector('.dm__composer'); return !!(e && e.getBoundingClientRect().height > 0); }")
            check('%d E4 채팅(DM) 입력줄(.dm__composer)이 떴다' % W, opened and has_dm)
            if opened and has_dm:
                toast_flow(pg, W, 'dm', shot, expect_lift=False)
            # 채팅 닫기
            pg.evaluate("""() => { const b = document.querySelector('.dm [data-chat-close], .dm [data-dm-close], .dm .iconbtn'); if (b) b.click(); }""")
            pg.wait_for_timeout(500)
            if pg.evaluate("() => { const d = document.querySelector('.dm'); return !!(d && !d.hidden && d.getBoundingClientRect().width > 0); }"):
                pg.evaluate("() => { try { BM.app.ctx.actions.closeChats && BM.app.ctx.actions.closeChats(); } catch (e) {} }")
                pg.wait_for_timeout(400)
        except Exception as e:
            check('%d E4 채팅(DM) 토스트 점검' % W, False, str(e)[:200])

        # ---------- E5 · 하단 막대 없는 화면(매칭 탭)에서는 기본 위치 ----------
        pg.evaluate("() => { const b = document.querySelector('#tabbar [data-tab=\"matching\"]'); if (b) b.click(); }")
        pg.wait_for_timeout(700)
        barless = pg.evaluate("() => !document.querySelector('.submit-wrap.savebar') || document.querySelector('.submit-wrap.savebar').getBoundingClientRect().height === 0")
        if barless:
            g5 = toast_flow(pg, W, 'matching', lambda n: None, expect_lift=False)
            check('%d E5 매칭 탭 토스트 기본 bottom = %s (nav-h 62 + safe 0 + 28 = 90px)' % (W, (g5 or {}).get('bottom')),
                  (g5 or {}).get('bottom') == '90px', (g5 or {}).get('bottom'))
        else:
            print('    (매칭 탭에 하단 막대가 있어 E5 건너뜀)', flush=True)

        # ---------- D2 · 라이트/다크 테마 — 바이올렛 크레스트 칸이 두 테마에서 같은 고정 밝은 글자 ----------
        pg.evaluate("() => { location.hash = '#/log'; }")
        pg.wait_for_timeout(500)
        theme_rows = {}
        for th in ('th_def', 'th_night'):
            set_theme(pg, th)
            open_racket(pg)
            click_slot(pg, 'stencil')
            pg.wait_for_timeout(650)
            pg.evaluate("""() => {
              const c = document.querySelector('#sheet [data-rk-group="stencil"]');
              if (!document.querySelector('#sheet [data-rk-part="stencil:violet_crest"]')) {
                const b = c ? c.querySelector('[data-rk-more]') : null; if (b) b.click();
              }
            }""")
            pg.wait_for_timeout(700)
            theme_rows[th] = pg.evaluate(r"""() => {
              const el = document.querySelector('#sheet [data-rk-part="stencil:violet_crest"]');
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
        check('%d D2 라이트·다크 두 테마에서 바이올렛 크레스트 칸이 같은 고정 밝은 글자(테마 변수에 안 묻힘)' % W,
              bool(lr) and bool(dr) and lr.get('name') == '바이올렛 크레스트' and dr.get('name') == '바이올렛 크레스트'
              and lr.get('nameColor') == dr.get('nameColor') and lr.get('priceColor') == dr.get('priceColor')
              and lr.get('pvColor') == dr.get('pvColor'),
              {'light': lr, 'dark': dr})

        # ---------- F · 다섯 탭 · 넘침 · CSP ----------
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
        check('%d F 다섯 탭 모두 이동' % W, all(t.endswith(':ok') for t in tabs2), tabs2)
        mo = overflow(pg)
        csp = pg.evaluate('() => window.__csp || []')
        check('%d F 화면 가로 넘침 0 · CSP 위반 0' % W,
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
