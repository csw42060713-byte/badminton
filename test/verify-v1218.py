# -*- coding: utf-8 -*-
"""bm-v1.218.0 — Day 34 명암 대비 점검 · 크림슨 타월 그립 106품목 (로컬 · 라이브 공용)

  A) 버전/캐시 키 일치 — sw.js bm-v1.218.0 · app.js/js/push.js v1.218.0 · js/racket3d.js REV 1.218.0
     · styles.css?v=20261223-1 · twa-manifest 1.218.0(213) · wp.html v2.2 링크 유지
  B) Day 34 명암 대비 — 라이트(th_def)·다크(th_night) × 390×844·320×568 실화면에서
     글자만 투명하게 찍은 배경 픽셀과 실제 계산된 전경색의 WCAG 대비를 재어 4.5:1 이상 확인:
     편지지(.lfly__kicker/__cost/__later-sub/__acc) · 라켓(.rk3d__tab.is-on/.rkhead b/.rkhead__now/.rkpart__n/__p/__pv)
     · 하트 시트(.charge__d/__n/.hint/.freeline__d) · 공유 카드(.sc__summary/.sc__guide i/.sc__notice)
  C) 크림슨 타월(crimson_towel) — 그립 22종 맨 끝 · #8e1e23 · 2❤ 레어 · weave towel · 2D SVG · 캔버스 픽셀 ·
     공유 카드 모델 · 폰 바탕화면 웹 설정 · Java 두 벌 정의 · 파츠 102 + 바디 4 = 106품목 · SQL v1.218 106:106.
     꾸미기 시트 그립 탭에 크림슨 타월 칸 → 미리보기 → [❤ 2개로 열기] 실제 착용 → 3D 쇼룸 캔버스 캡처.
  D) 다섯 탭 이동 · 가로 넘침 0 · 콘솔 오류 0 · 페이지 예외 0 · CSP 위반 0
     · 라이브는 서비스워커 캐시 bm-v1.218.0 하나 · activated · controlled.
  E) 캡처 — live-1223-218-racket-crimson-towel-chip · racket-crimson-towel-3d (+320px 짝, 로컬은 local-1223-218-*)
     · live-1223-218-contrast-light-racket (대비 보정 대표 화면, 390)

  실행:
    LD_LIBRARY_PATH=/workspace/tmp/syslibs/usr/lib/x86_64-linux-gnu python3 test/verify-v1218.py local
    LD_LIBRARY_PATH=/workspace/tmp/syslibs/usr/lib/x86_64-linux-gnu python3 test/verify-v1218.py live

  · Supabase·구글·타일·광고 요청은 막습니다 → 실DB에 아무것도 쓰지 않습니다.
"""
import functools
import http.server
import io
import json
import os
import socketserver
import sys
import threading

from PIL import Image
from playwright.sync_api import sync_playwright

MODE = (sys.argv[1] if len(sys.argv) > 1 else 'local').strip()
IS_LIVE = MODE == 'live'
ROOT = '/workspace/work/bm-check'
PORT = 9032
OUT = '/workspace/work/bm-check/downloads'
PREFIX = 'live-1223-218' if IS_LIVE else 'local-1223-218'
BASE = ('https://csw42060713-byte.github.io/badminton/?nocache=218' if IS_LIVE
        else 'http://127.0.0.1:%d/index.html?nocache=218' % PORT)
REPORT = os.path.join(OUT, 'verify-1223-218-%s.json' % MODE)
os.makedirs(OUT, exist_ok=True)

ANDROID_UA = ('Mozilla/5.0 (Linux; Android 14; SM-S918N) AppleWebKit/537.36 '
              '(KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36')

CSP_HOOK = """
window.__csp = [];
document.addEventListener('securitypolicyviolation', (e) => {
  window.__csp.push((e.violatedDirective || '') + ' ' + (e.blockedURI || ''));
});
"""

HIDE_TEXT_CSS = ("* { color: transparent !important; text-shadow: none !important; "
                 "-webkit-text-fill-color: transparent !important; }\n"
                 "*::before, *::after { color: transparent !important; }\n")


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
    { k: 'u_probe_a', n: '콕집사', lv: 'B조', disc: '복식', reg: '경기', club: '나래울', st: '공격형', av: '🐧', g: '남성',
      note: '토요일 오전 10시 나래울 배드민턴장에서 같이 치실 분 찾아요! 초보도 편하게 오세요 😊' },
    { k: 'u_probe_b', n: '셔틀버스', lv: 'C조', disc: '복식', reg: '경기', club: '나래울 배드민턴장', st: '수비형', av: '🦊', g: '남성',
      note: '평일 저녁에 같이 랠리 하실 분!' }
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
    payload: { note: players[0].note, heartCost: 2, payOn: 'accept' } }));
  rows.push(D.toRow({ id: 'req_in_2', type: '매칭신청', createdAt: stamp(-2, 12, 10), date: ymd(-2),
    nick: '셔틀버스', userKey: 'u_probe_b', target: meKey, status: '대기',
    payload: { note: players[1].note, heartCost: 2, payOn: 'accept' } }));
  localStorage.setItem(rowsKey, JSON.stringify(rows));
  localStorage.setItem('bm_cache_v1', JSON.stringify({ me: { key: meKey, nick: '조환비',
    level: 'C조', discipline: '복식', theme: { theme: 'th_def' } } }));
  localStorage.removeItem('bm_letter_seen_v1');
  return { meKey: meKey, rowsKey: rowsKey, n: rows.length };
}
"""

LFLY_INFO = r"""
() => {
  const n = document.getElementById('letterfly');
  if (!n) return { missing: true };
  const p = n.querySelector('.lfly__paper');
  const env = n.querySelector('.lfly__env');
  const pr = p ? p.getBoundingClientRect() : null;
  return {
    cls: n.className,
    isOpen: n.classList.contains('is-open'),
    isStatic: n.classList.contains('is-static'),
    text: p ? p.textContent.replace(/\s+/g, ' ').trim().slice(0, 200) : '',
    envAnim: env ? (getComputedStyle(env).animationName || '') : '',
    envOpacity: env ? getComputedStyle(env).opacity : null,
    paper: pr ? { x: Math.round(pr.x), y: Math.round(pr.y), w: Math.round(pr.width), h: Math.round(pr.height),
                  bottom: Math.round(pr.bottom), right: Math.round(pr.right) } : null,
    innerW: window.innerWidth, innerH: window.innerHeight,
    docW: document.documentElement.scrollWidth
  };
}
"""


COLLECT_JS = r"""
(sels) => {
  const out = [];
  sels.forEach(sel => {
    const els = document.querySelectorAll(sel);
    let el = null, r = null;
    for (let i = 0; i < els.length; i++) {
      const e = els[i]; const rr = e.getBoundingClientRect(); const cs = getComputedStyle(e);
      if (cs.display === 'none' || cs.visibility === 'hidden') continue;
      if (rr.width < 1 || rr.height < 1) continue;
      if (rr.top < 0 || rr.bottom > window.innerHeight || rr.left < 0 || rr.right > window.innerWidth) continue;
      el = e; r = rr; break;
    }
    if (!el) { out.push({ sel: sel, missing: true, n: els.length }); return; }
    const cs = getComputedStyle(el);
    let op = 1, p = el;
    while (p && p !== document.body) { op *= parseFloat(getComputedStyle(p).opacity); p = p.parentElement; }
    out.push({ sel: sel, color: cs.color, opacity: op,
      x: r.x, y: r.y, w: r.width, h: r.height,
      text: (el.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 30) });
  });
  return out;
}
"""

TOWEL_JS = r"""
() => {
  const RC = BM.racketcustom;
  const list = RC.itemsOf('grip');
  const it = RC.itemOf('grip', 'crimson_towel');
  const svg = RC.svg({ grip: 'crimson_towel', unlocked: ['grip:crimson_towel'] });
  let px = 0, total = 0;
  try {
    const cv = document.createElement('canvas'); cv.width = 320; cv.height = 420;
    const g = cv.getContext('2d');
    RC.drawRacket(g, 160, 210, 320, { grip: 'crimson_towel', unlocked: ['grip:crimson_towel'] }, {});
    const d = g.getImageData(0, 0, 320, 420).data;
    for (let i = 0; i < d.length; i += 4) {
      if (d[i + 3] < 20) continue;
      total++;
      const r = d[i], gr = d[i + 1], b = d[i + 2];
      if (r > 90 && r > gr * 1.8 && r > b * 1.6 && gr < 90) px++;
    }
  } catch (e) { px = -1; }
  const model = RC.cardModel({ me: { key: 'u1', nick: '승우',
    theme: { gear: { custom: { grip: 'crimson_towel', frame: 'crimson_carbon',
      unlocked: ['grip:crimson_towel', 'frame:crimson_carbon'] } } } } });
  const gg = (model.parts || []).filter(p => p.slot === 'grip')[0] || {};
  const cfg = BM.wallpaper.configOf({ me: { nick: '승우',
    theme: { gear: { custom: { grip: 'crimson_towel', unlocked: ['grip:crimson_towel'] } } } } }, 'spin');
  let parts = 0;
  Object.keys(RC.PARTS).forEach(s => { parts += RC.itemsOf(s).length; });
  const cobalt = RC.itemOf('grip', 'cobalt_towel') || {};
  return {
    count: list.length, lastId: list[list.length - 1].id, prevId: list[list.length - 2].id,
    it: it ? { name: it.name, color: it.color, heart: it.heart, rarity: it.rarity, weave: it.weave, note: it.note } : null,
    price: RC.priceOf('grip', 'crimson_towel'), colorOf: RC.colorOf('grip', 'crimson_towel'),
    svgHas: svg.indexOf('#8e1e23') >= 0, svgCobalt: svg.indexOf('#2356b8') >= 0,
    px: px, totalPx: total,
    cardGrip: { name: gg.name, color: gg.color },
    cfg: { grip: cfg.grip, gripColor: cfg.gripColor },
    parts: parts, total: parts + Object.keys(RC.BODIES).length,
    cobalt: { color: cobalt.color, heart: cobalt.heart }
  };
}
"""

SQL_CHECK_JS = r"""
async () => {
  const RC = BM.racketcustom;
  const txt = async (u) => { const r = await fetch(u + '?x=218'); return r.ok ? await r.text() : ''; };
  const sql = await txt('supabase/heart-rpc-v1.218-all.sql');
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
  const jt = await txt('android-wallpaper/test/TestRacketScene.java');
  const javOk = [j1, j2].every(j => j.indexOf('GRIPS.put("crimson_towel", 0xFF8E1E23);') >= 0 &&
    j.indexOf('GRIP_WEAVE.put("crimson_towel", "towel");') >= 0 && j.indexOf('{"crimson_towel", "크림슨 타월"}') >= 0);
  return { sqlLen: sql.length, header: sql.indexOf('heart-rpc-v1.218-all.sql — bm-v1.218.0') >= 0,
    hasCrimsonTowel: sql.indexOf("when 'grip:crimson_towel' then 2") >= 0,
    appN: Object.keys(app).length, dbN: Object.keys(db).length, bad: bad.slice(0, 5), extra: extra.slice(0, 5),
    javOk: javOk, scene106: jt.indexOf('check(total == 106,') >= 0, sceneTowel: jt.indexOf('crimson_towel') >= 0 };
}
"""


def parse_color(s):
    s = s.strip()
    if s.startswith('color('):
        inner = s[s.index('(') + 1:s.index(')')].replace('/', ' ').split()
        nums = [float(x) for x in inner[1:]]
        r, g, b = [int(round(x * 255)) for x in nums[:3]]
        a = nums[3] if len(nums) > 3 else 1.0
        return (r, g, b, a)
    if s.startswith('rgba'):
        nums = s[s.index('(') + 1:s.index(')')].split(',')
        return (int(float(nums[0])), int(float(nums[1])), int(float(nums[2])), float(nums[3]) if len(nums) > 3 else 1.0)
    if s.startswith('rgb'):
        nums = s[s.index('(') + 1:s.index(')')].split(',')
        return (int(float(nums[0])), int(float(nums[1])), int(float(nums[2])), 1.0)
    return (0, 0, 0, 1.0)


def lin(c):
    c = c / 255.0
    return c / 12.92 if c <= 0.03928 else ((c + 0.055) / 1.055) ** 2.4


def lum(rgb):
    return 0.2126 * lin(rgb[0]) + 0.7152 * lin(rgb[1]) + 0.0722 * lin(rgb[2])


def ratio_of(fg, bg):
    l1, l2 = lum(fg), lum(bg)
    if l1 < l2:
        l1, l2 = l2, l1
    return (l1 + 0.05) / (l2 + 0.05)


def measure(pg, sels):
    items = pg.evaluate(COLLECT_JS, sels)
    vis = [i for i in items if 'color' in i]
    if not vis:
        return []
    st = pg.add_style_tag(content=HIDE_TEXT_CSS)
    pg.wait_for_timeout(110)
    png = pg.screenshot()
    pg.evaluate("(el) => el.remove()", st)
    img = Image.open(io.BytesIO(png)).convert('RGB')
    W, H = img.size
    scale = W / pg.viewport_size['width']
    out = []
    for it in vis:
        fg = parse_color(it['color'])
        cols = []
        for fx in (0.3, 0.5, 0.7):
            sx = max(0, min(W - 1, int((it['x'] + it['w'] * fx) * scale)))
            sy = max(0, min(H - 1, int((it['y'] + it['h'] / 2) * scale)))
            cols.append(img.getpixel((sx, sy)))
        cols.sort(key=lum)
        bg = cols[1]
        a = fg[3] * it.get('opacity', 1.0)
        fg_eff = (int(round(fg[0] * a + bg[0] * (1 - a))), int(round(fg[1] * a + bg[1] * (1 - a))),
                  int(round(fg[2] * a + bg[2] * (1 - a)))) if a < 1 else (fg[0], fg[1], fg[2])
        out.append({'sel': it['sel'], 'text': it['text'], 'fg': fg_eff, 'bg': bg,
                    'ratio': round(ratio_of(fg_eff, bg), 2)})
    return out


checks = []
console_errors = []
page_errors = []


def check(name, ok, detail=''):
    checks.append({'name': name, 'ok': bool(ok), 'detail': str(detail)[:900]})
    print(('  OK   ' if ok else '  FAIL ') + name + ((' / ' + str(detail)[:260]) if detail != '' else ''), flush=True)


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
    pg.wait_for_timeout(300)
    return seed


def set_theme(pg, theme):
    pg.evaluate("""(t) => {
      try { const st = BM.app.ctx.store.state; if (st.me) { st.me.theme = st.me.theme || {}; st.me.theme.theme = t; }
        document.documentElement.setAttribute('data-theme', t); BM.app.repaint(); } catch (e) {}
    }""", theme)
    pg.wait_for_timeout(350)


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


def contrast_suite(pg, tag, shot_shot=None):
    """라켓(그립 탭) → 하트 시트 → 공유 카드 순서로 대비를 잽니다. 결과는 (label, sel, ratio) 목록."""
    rows = []
    open_racket(pg)
    click_slot(pg, 'grip')
    pg.wait_for_timeout(450)
    scroll_to_el(pg, '.rkpick .rk3d__tabs', 232)
    pg.wait_for_timeout(350)
    for r in measure(pg, ['.rk3d__tab.is-on', '.rkhead b', '.rkhead__now', '.rkhead span']):
        rows.append((tag + ' racket-tabs', r))
    scroll_to_el(pg, '.rkgroup.is-active .rkpart', 290)
    pg.wait_for_timeout(350)
    for r in measure(pg, ['.rkpart__n', '.rkpart__p', '.rkpart__pv']):
        rows.append((tag + ' racket-parts', r))
    if shot_shot:
        shot_shot('contrast-' + ('light' if tag == 'light' else 'dark') + '-racket')
    pg.evaluate('() => BM.ui.closeSheet()')
    pg.wait_for_timeout(350)

    pg.evaluate('() => BM.ads.openHeartSheet(BM.app.ctx, {})')
    pg.wait_for_timeout(700)
    for r in measure(pg, ['.charge__d', '.charge__n', '.hint', '.freeline__d']):
        rows.append((tag + ' heart', r))
    pg.evaluate('() => BM.ui.closeSheet()')
    pg.wait_for_timeout(300)

    pg.evaluate("() => BM.sharecard.open(BM.app.ctx, { mode: 'today' })")
    pg.wait_for_timeout(1400)
    for r in measure(pg, ['.sc__summary', '.sc__guide i', '.sc__notice']):
        rows.append((tag + ' share', r))
    pg.evaluate('() => BM.ui.closeSheet()')
    pg.wait_for_timeout(300)
    return rows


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
        ver = pg.evaluate(r"""async () => {
          const q = '?x=218';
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
            twaName: twa.appVersionName, twaCode: twa.appVersionCode,
            wpV22: wp.indexOf('셔틀릭스 배경화면 앱(v2.2) 받기') >= 0,
            wpApk: wp.indexOf('1vJ5rxBPJ86ULrQg7Qwze2iwHn9TYDpcJ') >= 0,
            theme: document.documentElement.getAttribute('data-theme')
          };
        }""")
        check('%d A sw.js VERSION = bm-v1.218.0' % W, ver.get('sw') == 'bm-v1.218.0', ver.get('sw'))
        check('%d A 앱 · 푸시 · 3D REV = v1.218.0' % W,
              ver.get('app') == 'v1.218.0' and ver.get('push') == 'v1.218.0' and ver.get('rev') == '1.218.0',
              {'app': ver.get('app'), 'push': ver.get('push'), 'rev': ver.get('rev')})
        check('%d A styles.css?v 한 곳 = 20261223-1' % W,
              ver.get('styles') == ['styles.css?v=20261223-1'], ver.get('styles'))
        check('%d A TWA 1.218.0(213)' % W,
              ver.get('twaName') == '1.218.0' and ver.get('twaCode') == 213,
              {'name': ver.get('twaName'), 'code': ver.get('twaCode')})
        check('%d A wp.html v2.2 링크 유지 · 기본 테마 th_def' % W,
              ver.get('wpV22') and ver.get('wpApk') and ver.get('theme') == 'th_def', ver)
        if IS_LIVE:
            pg.wait_for_timeout(1500)
            swc = pg.evaluate("""async () => {
              if (!navigator.serviceWorker) return { na: true };
              const reg = await navigator.serviceWorker.getRegistration();
              const keys = await caches.keys();
              return { keys: keys, active: !!(reg && reg.active), controlled: !!navigator.serviceWorker.controller };
            }""")
            check('%d A 서비스워커 캐시가 bm-v1.218.0 하나 · activated · controlled' % W,
                  swc.get('keys') == ['bm-v1.218.0'] and swc.get('active') and swc.get('controlled'), swc)

        # ---------- B · 편지지 대비 (라이트, 테마 무관 종이) ----------
        try:
            pg.wait_for_selector('#letterfly', timeout=7000)
            pg.wait_for_timeout(1150)
            lf = pg.evaluate(LFLY_INFO)
            check('%d B 새 편지지가 펼쳐진다' % W, lf.get('isOpen') is True and '콕집사' in lf.get('text', ''),
                  {'cls': lf.get('cls')})
            for r in measure(pg, ['.lfly__kicker', '.lfly__cost', '.lfly__later-sub', '.lfly__accept']):
                check('%d B letterfly %s 대비 %.2f ≥ 4.5' % (W, r['sel'], r['ratio']), r['ratio'] >= 4.5, r)
            pg.evaluate("() => { try { BM.letterFly.close(); } catch (e) {} }")
            pg.wait_for_timeout(300)
        except Exception as e:
            check('%d B 편지지가 떴다' % W, False, str(e))

        # ---------- C · 크림슨 타월 · 106품목 ----------
        cw = pg.evaluate(TOWEL_JS)
        check('%d C 그립 22종 · 맨 끝 crimson_towel(코발트 타월 다음)' % W,
              cw['count'] == 22 and cw['lastId'] == 'crimson_towel' and cw['prevId'] == 'cobalt_towel',
              {'count': cw['count'], 'last': cw['lastId'], 'prev': cw['prevId']})
        itc = cw['it'] or {}
        check('%d C 크림슨 타월 = #8e1e23 · 2❤ · rare · towel' % W,
              itc.get('name') == '크림슨 타월' and itc.get('color') == '#8e1e23' and itc.get('heart') == 2
              and itc.get('rarity') == 'rare' and itc.get('weave') == 'towel' and cw['price'] == 2
              and cw['colorOf'] == '#8e1e23', itc)
        check('%d C 2D SVG 에 크림슨 #8e1e23 · 코발트색(#2356b8) 없음' % W,
              cw['svgHas'] and not cw['svgCobalt'], {'has': cw['svgHas'], 'cobalt': cw['svgCobalt']})
        check('%d C 캔버스(공유/영상 카드) 크림슨 픽셀 %dpx' % (W, cw['px']), cw['px'] > 20,
              {'px': cw['px'], 'total': cw['totalPx']})
        check('%d C 공유 카드 모델 그립 = 크림슨 타월 #8e1e23' % W,
              cw['cardGrip'].get('name') == '크림슨 타월' and cw['cardGrip'].get('color') == '#8e1e23', cw['cardGrip'])
        check('%d C 폰 바탕화면 웹 설정 = crimson_towel · #8e1e23' % W,
              cw['cfg'].get('grip') == 'crimson_towel' and cw['cfg'].get('gripColor') == '#8e1e23', cw['cfg'])
        check('%d C 파츠 102 + 바디 4 = 106품목 · 코발트 타월 보존' % W,
              cw['parts'] == 102 and cw['total'] == 106 and cw['cobalt'].get('color') == '#2356b8'
              and cw['cobalt'].get('heart') == 2, {'parts': cw['parts'], 'total': cw['total']})
        sq = pg.evaluate(SQL_CHECK_JS)
        check('%d C SQL heart-rpc-v1.218-all.sql 106:106 일치 · 크림슨 타월 2❤' % W,
              sq.get('header') and sq.get('hasCrimsonTowel') and sq.get('appN') == 106 and sq.get('dbN') == 106
              and sq.get('bad') == [] and sq.get('extra') == [], sq)
        check('%d C Java 두 벌 정의(팔레트·타월 결·설정 목록) · TestRacketScene 106' % W,
              sq.get('javOk') and sq.get('scene106') and sq.get('sceneTowel'), sq)

        # ---------- D · 대비(라이트) + 크림슨 타월 칸·착용·3D 캡처 ----------
        rows_l = contrast_suite(pg, 'light', lambda n: shot(n) if W == 390 else None)
        for lab, r in rows_l:
            check('%d D %s %s 대비 %.2f ≥ 4.5' % (W, lab, r['sel'], r['ratio']), r['ratio'] >= 4.5,
                  {'text': r['text'], 'fg': r['fg'], 'bg': r['bg']})

        # 그립 탭에서 크림슨 타월 칸 → 미리보기 → 실제 착용 → 3D 쇼룸
        open_racket(pg)
        click_slot(pg, 'grip')
        pg.wait_for_timeout(500)
        chip = pg.evaluate(r"""() => {
          const el = document.querySelector('#sheet [data-rk-part="grip:crimson_towel"]') ||
            Array.from(document.querySelectorAll('#sheet [data-rk-part]')).find(c => c.getAttribute('data-rk-id') === 'crimson_towel');
          if (!el) return { found: false, chips: document.querySelectorAll('#sheet [data-rk-part]').length };
          el.scrollIntoView({ block: 'center' });
          const r = el.getBoundingClientRect();
          return { found: true, text: el.textContent.replace(/\s+/g, ' ').trim(),
            inView: r.top >= 0 && r.bottom <= window.innerHeight + 1 };
        }""")
        check('%d D 꾸미기 그립 탭에 크림슨 타월 칸이 화면 안에 선다' % W,
              chip.get('found') and chip.get('inView') and '크림슨 타월' in chip.get('text', ''), chip)
        pg.wait_for_timeout(350)
        shot('racket-crimson-towel-chip')
        heatBefore = pg.evaluate("() => BM.ads.heartSummary(BM.app.ctx.store.state).balance")
        if chip.get('found') and heatBefore >= 2:
            pg.evaluate("""() => {
              const el = document.querySelector('#sheet [data-rk-part="grip:crimson_towel"]') ||
                Array.from(document.querySelectorAll('#sheet [data-rk-part]')).find(c => c.getAttribute('data-rk-id') === 'crimson_towel');
              if (el) { el.scrollIntoView({ block: 'center' }); el.click(); }
            }""")
            pg.wait_for_timeout(700)
            buy = pg.evaluate(r"""() => {
              const b = document.querySelector('#sheet [data-rk-try-buy]');
              if (b) { b.scrollIntoView({ block: 'center' }); b.click(); }
              return b ? b.textContent.replace(/\s+/g, ' ').trim() : null;
            }""")
            pg.wait_for_timeout(1500)
            wear = pg.evaluate("""() => {
              const c = BM.racketcustom.customOf(BM.app.ctx.store.state.me);
              return { grip: c.grip, unlocked: c.unlocked.indexOf('grip:crimson_towel') >= 0,
                heart: BM.ads.heartSummary(BM.app.ctx.store.state).balance };
            }""")
            check('%d D 미리보기 → [❤ 2개로 열기]로 실제 착용 (하트 %s→%s)' % (W, heatBefore, wear.get('heart')),
                  wear.get('grip') == 'crimson_towel' and wear.get('unlocked') is True
                  and (buy is None or '2' in (buy or '')) and (heatBefore - wear.get('heart', 0)) == 2,
                  {'wear': wear, 'buy': buy, 'before': heatBefore})
        else:
            check('%d D 하트가 부족하거나 칸을 못 찾아 착용 단계를 건너뜀' % W, False,
                  {'found': chip.get('found'), 'heart': heatBefore})
        pg.wait_for_timeout(1500)
        pg.evaluate("""() => {
          const el = document.querySelector('#sheet [data-rk-part="grip:crimson_towel"]') ||
            Array.from(document.querySelectorAll('#sheet [data-rk-part]')).find(c => c.getAttribute('data-rk-id') === 'crimson_towel');
          if (el) el.scrollIntoView({ block: 'center' });
          const c = document.querySelector('.sheet__body');
          if (c) c.scrollTop = 0;
        }""")
        pg.wait_for_timeout(700)
        cvInfo = pg.evaluate("""() => { const e = document.querySelector('.rk3d__cv'); if (!e) return null;
          const r = e.getBoundingClientRect();
          return { x: r.x, y: r.y, width: r.width, height: r.height, w: e.width, h: e.height }; }""")
        check('%d D 3D 쇼룸 캔버스가 렌더링 크기로 있다' % W,
              bool(cvInfo) and cvInfo['width'] > 80 and cvInfo['height'] > 80 and cvInfo['w'] > 10, cvInfo)
        if cvInfo:
            clip_path = OUT + '/' + PREFIX + '-racket-crimson-towel-3d' + ('' if W == 390 else '-320') + '.png'
            pg.screenshot(path=clip_path, clip={'x': cvInfo['x'], 'y': cvInfo['y'],
                                               'width': cvInfo['width'], 'height': cvInfo['height']})
            print('  shot(clip) ' + os.path.basename(clip_path), flush=True)
        mo_sheet = pg.evaluate("() => ({ scrollW: document.documentElement.scrollWidth, innerW: window.innerWidth })")
        check('%d D 꾸미기 시트 가로 넘침 0' % W, mo_sheet['scrollW'] <= mo_sheet['innerW'] + 1, mo_sheet)
        pg.evaluate("() => BM.ui.closeSheet()")
        pg.wait_for_timeout(400)

        # ---------- E · 대비(다크) ----------
        set_theme(pg, 'th_night')
        rows_d = contrast_suite(pg, 'dark', None)
        for lab, r in rows_d:
            check('%d E %s %s 대비 %.2f ≥ 4.5' % (W, lab, r['sel'], r['ratio']), r['ratio'] >= 4.5,
                  {'text': r['text'], 'fg': r['fg'], 'bg': r['bg']})
        set_theme(pg, 'th_def')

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
