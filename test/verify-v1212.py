# -*- coding: utf-8 -*-
"""bm-v1.212.0 — v2.1 바탕화면 라이브 · Day 33(기한 만료·상태 정리) · 1:1 매칭 편지지 (로컬 · 라이브 공용)

  A) 버전/캐시 키 일치 — sw.js bm-v1.212.0 · app.js/js/push.js v1.212.0 · js/racket3d.js REV 1.212.0
     · styles.css?v=20261222-1 · twa-manifest 1.212.0(207) · wp.html v2.1 링크/문구
  B) 390×844 · 320×568 — 가로 넘침 0 · 콘솔 오류 0 · 페이지 예외 0 · CSP 위반 0
  C) 1:1 매칭 편지지 — 앱 진입 편지 날아오기(봉투 → 편지지) · 노트 좌우 여백 0 · keep-all ·
     '외 1건' 안내 · 다시 켜도 안 날아옴 · 받은 요청 카드 목록/상세 · 거절/수락(대화방 열림) ·
     작성(봉투 미리보기·보내기) · 중복 차단 · 보낸 요청 취소 · 빈 한마디 안내
  D) Day 33 — 지난 모집 글 '종료' 표시 · 참여 신청 잠금(활성 글만 신청) · 지도 안 게스트 모집
     활성 개수('반경 5km 안 모집 1건')·접어 둔 '지난 모집 1건' · 지난 모집 참여 버튼 잠금
  E) 라켓 시트 바탕화면 카드(접힘 밖 · 웹 토스트 · 코드 복사) + PC UA 설치 안내 +
     wp.html?c=…&tap=smash — shuttlixwp/intent · 「앱(v2.1) 받기」 링크 = Drive v2.1 · 코드 복사 · XSS 무해
  F) 캡처 — live-1222-212-letter-fly/-open/-list/-detail/-compose · racket-wp-btn · wp-html (+320px 짝)

  실행:
    LD_LIBRARY_PATH=/workspace/tmp/syslibs/usr/lib/x86_64-linux-gnu python3 test/verify-v1212.py local
    LD_LIBRARY_PATH=/workspace/tmp/syslibs/usr/lib/x86_64-linux-gnu python3 test/verify-v1212.py live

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
PORT = 9028
OUT = '/workspace/work/bm-check/downloads'
PREFIX = 'live-1222-212' if IS_LIVE else 'local-1222-212'
BASE = ('https://csw42060713-byte.github.io/badminton/?nocache=212' if IS_LIVE
        else 'http://127.0.0.1:%d/index.html?nocache=212' % PORT)
WPBASE = ('https://csw42060713-byte.github.io/badminton/wp.html' if IS_LIVE
          else 'http://127.0.0.1:%d/wp.html' % PORT)
REPORT = os.path.join(OUT, 'verify-1222-212-%s.json' % MODE)
os.makedirs(OUT, exist_ok=True)

ANDROID_UA = ('Mozilla/5.0 (Linux; Android 14; SM-S918N) AppleWebKit/537.36 '
              '(KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36')
APK_URL = 'https://drive.google.com/file/d/11qQGfOpU2XDZrHxv-xnFyUHjYwRzxshh/view'
HONEST_TOAST = '배경화면 선택창을 여는 중이에요 — 안 열리면 아래 코드 복사나 앱 받기를 눌러 주세요'
NOTE_TEXT = '토요일 오전 10시 나래울에서 같이 쳐요!'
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
  const wk = ['일', '월', '화', '수', '목', '금', '토'];
  const whenOf = off => { const d = new Date(now.getTime() + off * 86400000);
    return (d.getMonth() + 1) + '/' + d.getDate() + '(' + wk[d.getDay()] + ') 19:00~21:00'; };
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
      note: '평일 저녁에 같이 랠리 하실 분!' },
    { k: 'u_probe_c', n: '네트앞여우', lv: 'C조', disc: '혼합복식', reg: '경기', club: '망포 체육관', st: '올라운드', av: '🦉', g: '여성', note: '' }
  ];
  players.forEach((p, i) => {
    rows.push(D.toRow({ id: 'pf_' + p.k, type: '프로필', createdAt: stamp(-25 + i, 9, 10), date: ymd(0),
      nick: p.n, userKey: p.k, level: p.lv, discipline: p.disc,
      bio: p.n + '의 소개 글이에요. 즐겁게 치고 싶어요.',
      theme: { theme: 'th_def', avatar: p.av } }));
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

  /* Day 33 — 지난 모집 글 1개 + 진행 중 모집 글 1개 (같은 체육관) */
  rows.push(D.toRow({ id: 'p-active', type: '소셜', createdAt: stamp(-1, 10, 0), date: ymd(-1),
    nick: '콕집사', userKey: 'u_probe_a', text: '이번 주 게스트 모집합니다!',
    plan: { topic: '게스트 모집', meet: { when: whenOf(5), place: '나래울 배드민턴장', cap: '4', level: 'C조', fee: '5천원' } } }));
  rows.push(D.toRow({ id: 'p-past', type: '소셜', createdAt: stamp(-4, 10, 0), date: ymd(-4),
    nick: '셔틀버스', userKey: 'u_probe_b', text: '지난주 게스트 모집합니다!',
    plan: { topic: '게스트 모집', meet: { when: whenOf(-3), place: '나래울 배드민턴장', cap: '4', level: 'C조', fee: '' } } }));

  localStorage.setItem(rowsKey, JSON.stringify(rows));
  localStorage.setItem('bm_cache_v1', JSON.stringify({ me: { key: meKey, nick: '조환비',
    level: 'C조', discipline: '복식', theme: { theme: 'th_def' } } }));
  localStorage.removeItem('bm_letter_seen_v1');
  return { meKey: meKey, rowsKey: rowsKey, n: rows.length, activeWhen: whenOf(5), pastWhen: whenOf(-3) };
}
"""

LFLY_INFO = r"""
() => {
  const n = document.getElementById('letterfly');
  if (!n) return { missing: true };
  const p = n.querySelector('.lfly__paper');
  const note = n.querySelector('.lfly__note');
  const env = n.querySelector('.lfly__env');
  const pr = p ? p.getBoundingClientRect() : null;
  const er = env ? env.getBoundingClientRect() : null;
  const cs = note ? getComputedStyle(note) : null;
  const btns = Array.from(n.querySelectorAll('.lfly__paper button')).map(b => {
    const r = b.getBoundingClientRect();
    return { t: b.textContent.replace(/\s+/g, ' ').trim().slice(0, 24), w: Math.round(r.width), h: Math.round(r.height),
             y: Math.round(r.y), bottom: Math.round(r.bottom), dis: !!b.disabled };
  });
  return {
    cls: n.className,
    text: p ? p.textContent.replace(/\s+/g, ' ').trim() : '',
    noteText: note ? note.textContent.trim() : '',
    marginL: cs ? cs.marginLeft : null, marginR: cs ? cs.marginRight : null, wordBreak: cs ? cs.wordBreak : null,
    paper: pr ? { x: Math.round(pr.x), y: Math.round(pr.y), w: Math.round(pr.width), h: Math.round(pr.height),
                  bottom: Math.round(pr.bottom), right: Math.round(pr.right) } : null,
    env: er ? { w: Math.round(er.width), h: Math.round(er.height), x: Math.round(er.x), y: Math.round(er.y) } : null,
    envOpacity: env ? getComputedStyle(env).opacity : null,
    envAnim: env ? (getComputedStyle(env).animationName || '') : '',
    paperOpacity: p ? getComputedStyle(p).opacity : null,
    innerW: window.innerWidth, innerH: window.innerHeight,
    docW: document.documentElement.scrollWidth,
    btns: btns,
    noteW: note ? Math.round(note.getBoundingClientRect().width) : null,
    headW: (() => { const h = n.querySelector('.lfly__head'); return h ? Math.round(h.getBoundingClientRect().width) : null; })()
  };
}
"""

LETTER_LIST_INFO = r"""
() => {
  const cards = Array.from(document.querySelectorAll('.letter'));
  const pendingCards = Array.from(document.querySelectorAll('.letters:not(.letters--done) .letter'));
  const doneCards = Array.from(document.querySelectorAll('.letters--done .letter'));
  return {
    n: cards.length,
    pending: pendingCards.length,
    accepted: doneCards.length,
    head: (document.querySelector('[data-region="reqbody"] .card__head') || {}).textContent || '',
    cards: cards.map(c => {
      const name = c.querySelector('.letter__name'), meta = c.querySelector('.letter__meta');
      const stamp = c.querySelector('.letter__stamp');
      const nr = name ? name.getBoundingClientRect() : null, sr = stamp ? stamp.getBoundingClientRect() : null;
      const overlap = nr && sr ? (Math.min(nr.right, sr.right) - Math.max(nr.left, sr.left) > 2 &&
        Math.min(nr.bottom, sr.bottom) - Math.max(nr.top, sr.top) > 2) : false;
      return {
        text: c.textContent.replace(/\s+/g, ' ').trim().slice(0, 120),
        nameH: name ? Math.round(name.clientHeight) : null,
        metaText: meta ? meta.textContent.trim() : '',
        metaH: meta ? Math.round(meta.clientHeight) : null,
        stampOverlap: overlap,
        accept: !!c.querySelector('[data-accept]'), decline: !!c.querySelector('[data-decline]'),
        open: !!c.querySelector('[data-open-letter]')
      };
    }),
    docW: document.documentElement.scrollWidth, innerW: window.innerWidth
  };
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
    linksText: (document.querySelector('.rkwp__links') || {}).textContent || '',
    linkRects: lr, linkOverlap: linkOverlap,
    hint: hint ? hint.textContent : '',
    bodyScrollW: body.scrollWidth, bodyClientW: body.clientWidth,
    docScrollW: document.documentElement.scrollWidth, innerW: window.innerWidth
  };
}
"""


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
      const over = Array.from(document.querySelectorAll('main *, #letterfly *, .sheet__body *, #gympage *'))
        .filter(el => { const r = el.getBoundingClientRect();
          return r.width > 0 && (r.right > window.innerWidth + 1 || r.left < -1) && !clipped(el); })
        .slice(0, 8).map(el => (el.className || el.tagName) + ':' + Math.round(el.getBoundingClientRect().right));
      return { scrollW: de.scrollWidth, innerW: window.innerWidth, over: over };
    }""")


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
    pg.wait_for_timeout(400)
    seed = pg.evaluate(SEED)
    pg.evaluate("() => { location.hash = '#/log'; }")
    pg.reload(wait_until='load')
    pg.wait_for_function('() => window.BM && BM.app && BM.app.ctx', timeout=25000)
    return seed


def wait_ctx(pg):
    pg.wait_for_function('() => window.BM && BM.app && BM.app.ctx', timeout=25000)


def open_racket_sheet(pg):
    pg.click('[data-tab="my"]')
    pg.wait_for_timeout(600)
    via = 'my-button'
    if pg.evaluate("!!document.querySelector('[data-act=\\\"racket-sheet\\\"]')"):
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
        seed = boot(pg)
        ver = pg.evaluate(r"""async () => {
          const q = '?x=212';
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
            wpV21: wp.indexOf('셔틀릭스 배경화면 앱(v2.1) 받기') >= 0 && wp.indexOf('배경화면 앱(v2) 받기') < 0,
            wpApk: wp.indexOf('11qQGfOpU2XDZrHxv-xnFyUHjYwRzxshh') >= 0,
            wpNew: wp.indexOf('shuttlixwp://wallpaper') >= 0 && wp.indexOf('intent://wallpaper') >= 0
                  && wp.indexOf('package=com.shuttlix.wallpaper') >= 0,
            wpCopy: wp.indexOf('라켓 코드 복사') >= 0,
            walApk: wal.indexOf('var APK_URL = \'' + '11qQGfOpU2XDZrHxv-xnFyUHjYwRzxshh') >= 0 || wal.indexOf('11qQGfOpU2XDZrHxv-xnFyUHjYwRzxshh') >= 0
          };
        }""")
        check('%d ⓪ sw.js VERSION = bm-v1.212.0' % W, ver.get('sw') == 'bm-v1.212.0', ver.get('sw'))
        check('%d ⓪ 앱 · 푸시 · 3D REV = v1.212.0' % W,
              ver.get('app') == 'v1.212.0' and ver.get('push') == 'v1.212.0' and ver.get('rev') == '1.212.0',
              {'app': ver.get('app'), 'push': ver.get('push'), 'rev': ver.get('rev')})
        check('%d ⓪ styles.css?v 한 곳 = 20261222-1' % W,
              ver.get('styles') == ['styles.css?v=20261222-1'], ver.get('styles'))
        check('%d ⓪ TWA 1.212.0(207)' % W,
              ver.get('twaName') == '1.212.0' and ver.get('twaCode') == 207,
              {'name': ver.get('twaName'), 'code': ver.get('twaCode')})
        check('%d ⓪ 배포된 wp.html — shuttlixwp/intent · 코드 복사 · 「앱(v2.1) 받기」 · 새 Drive 링크' % W,
              ver.get('wpNew') and ver.get('wpCopy') and ver.get('wpApk') and ver.get('wpV21') and ver.get('walApk'),
              {'new': ver.get('wpNew'), 'copy': ver.get('wpCopy'), 'apk': ver.get('wpApk'), 'v21': ver.get('wpV21'), 'wal': ver.get('walApk')})
        if IS_LIVE:
            pg.wait_for_timeout(1500)
            swc = pg.evaluate("""async () => {
              if (!navigator.serviceWorker) return { na: true };
              const reg = await navigator.serviceWorker.getRegistration();
              const keys = await caches.keys();
              return { keys: keys, active: !!(reg && reg.active), controlled: !!navigator.serviceWorker.controller };
            }""")
            check('%d ⓪ 서비스워커 캐시가 bm-v1.212.0 하나 · activated · controlled' % W,
                  swc.get('keys') == ['bm-v1.212.0'] and swc.get('active') and swc.get('controlled'), swc)

        # ---------- C · 1:1 매칭 편지지 — 날아오기 ----------
        print('  === %d C · 1:1 매칭 편지지 ===' % W, flush=True)
        try:
            pg.wait_for_selector('#letterfly', timeout=7000)
            arrived = True
        except Exception as e:
            arrived = False
        check('%d C 앱에 들어오면 새 편지지가 날아온다' % W, arrived, '')
        if arrived:
            pg.wait_for_timeout(240)
            fly = pg.evaluate(LFLY_INFO)
            shot('letter-fly')
            check('%d C 날아올 때는 봉투가 날아오는 연출(lflyFly)로 보인다' % W,
                  fly.get('env') is not None and fly.get('env', {}).get('w', 0) > 150
                  and 'lflyFly' in (fly.get('envAnim') or '')
                  and ('is-open' not in (fly.get('cls') or '') or float(fly.get('envOpacity') or 0) > 0),
                  {'cls': fly.get('cls'), 'env': fly.get('env'), 'op': fly.get('envOpacity'), 'anim': fly.get('envAnim')})
            pg.wait_for_timeout(1100)
            lf = pg.evaluate(LFLY_INFO)
            shot('letter-open')
            check('%d C 편지지가 펼쳐지고 발신자·한마디·외 1건 안내가 보인다' % W,
                  'is-open' in (lf.get('cls') or '') and '콕집사' in lf.get('text', '')
                  and '토요일 오전 10시' in lf.get('text', '') and '외 1건의 새 요청이 더 있어요' in lf.get('text', '')
                  and '수락하고 대화 시작' in lf.get('text', '') and '정중히 거절' in lf.get('text', ''),
                  lf.get('text', '')[:200])
            check('%d C 편지지 메모는 좌우 여백 0 · 한국어 단어 경계 줄바꿈 · 종이 폭을 꽉 쓴다' % W,
                  lf.get('marginL') == '0px' and lf.get('marginR') == '0px'
                  and lf.get('wordBreak') == 'keep-all'
                  and lf.get('noteW') is not None and lf.get('headW') is not None
                  and abs((lf.get('noteW') or 0) - (lf.get('headW') or 0)) <= 2,
                  {'mL': lf.get('marginL'), 'mR': lf.get('marginR'), 'wb': lf.get('wordBreak'),
                   'noteW': lf.get('noteW'), 'headW': lf.get('headW')})
            pr = lf.get('paper') or {}
            check('%d C 편지지가 화면 안에 들어오고 버튼이 모두 보인다 · 가로 넘침 0' % W,
                  pr.get('x', -1) >= 0 and pr.get('right', 9999) <= lf.get('innerW', 0) + 1
                  and pr.get('y', -1) >= 0 and pr.get('bottom', 9999) <= lf.get('innerH', 0) + 1
                  and all(b.get('h', 0) >= 40 and (b.get('w', 0) >= 40) and (b.get('t') == '' or b.get('w', 0) > 60) for b in lf.get('btns', []))
                  and lf.get('docW', 9999) <= lf.get('innerW', 0) + 1,
                  {'paper': pr, 'btns': lf.get('btns'), 'docW': lf.get('docW'), 'innerW': lf.get('innerW')})
            seen = pg.evaluate("() => { try { return JSON.parse(localStorage.getItem('bm_letter_seen_v1') || '[]'); } catch (e) { return []; } }")
            check('%d C 띄운 편지(요청 2건)는 이 기기에 기록된다' % W,
                  'req_in_1' in seen and 'req_in_2' in seen, seen)
            mo = overflow(pg)
            csp = pg.evaluate('() => window.__csp || []')
            check('%d C 편지지 화면: 가로 넘침 0 · CSP 위반 0' % W,
                  mo['over'] == [] and mo['scrollW'] <= mo['innerW'] + 1 and len(csp) == 0,
                  {'overflow': mo, 'csp': csp[:3]})

            if W == 320:
                # 320: 날아온 편지지에서 바로 수락 → 1:1 대화방
                pg.click('[data-lfly-accept]')
                pg.wait_for_timeout(900)
                acc = pg.evaluate("""() => {
                  const st = BM.app.ctx.store.state;
                  const r = (st.data.requests || []).filter(x => x.id === 'req_in_1')[0] || {};
                  const dm = document.getElementById('dm');
                  return { status: r.status, chatOpen: !!st.ui.chatOpen, dmShown: !!(dm && !dm.hidden),
                           dmText: dm ? dm.textContent.replace(/\\s+/g, ' ').slice(0, 120) : '',
                           lfly: !!document.getElementById('letterfly'), toast: (document.getElementById('toast') || {}).textContent || '' };
                }""")
                check('320 C 날아온 편지지에서 [수락하고 대화 시작] → 요청 수락 · 1:1 대화방이 열린다',
                      acc.get('status') == '수락' and acc.get('chatOpen') is True and acc.get('dmShown') is True
                      and acc.get('lfly') is False and '수락' in acc.get('toast', ''),
                      acc)
                # 대화방 닫기
                if pg.evaluate("!!document.querySelector('[data-dm-close]')"):
                    pg.click('[data-dm-close]')
                    pg.wait_for_timeout(400)
                pg.evaluate("() => { if (BM.app.ctx.store.state.ui.chatOpen) BM.app.ctx.actions.closeChats(); }")
                pg.wait_for_timeout(300)
            else:
                # 390: '나중에 보기'로 닫고, 다시 켜도 또 날아오지 않는다
                pg.click('.lfly__later')
                pg.wait_for_timeout(500)
                check('390 C [나중에 보기] → 편지지가 닫히고 스크롤 잠금이 풀린다',
                      pg.evaluate("!document.getElementById('letterfly') && !document.body.classList.contains('no-scroll')"))
                pg.reload(wait_until='load')
                wait_ctx(pg)
                pg.wait_for_timeout(1700)
                check('390 C 다시 켜도 같은 편지가 또 날아오지 않는다',
                      pg.evaluate("!document.getElementById('letterfly')"))
                check('390 C 다시 켜도 데이터·화면이 정상 (콕집사 요청이 그대로 남아 있음)',
                      pg.evaluate("BM.app.ctx.store.state.data.requests.filter(r => r.status === '대기').length") == 2,
                      pg.evaluate("BM.app.ctx.store.state.data.requests.map(r => r.id + ':' + r.status)"))

        # ---------- 받은 요청 목록 → 상세(거절/수락) ----------
        pg.click('[data-tab="matching"]')
        pg.wait_for_timeout(500)
        if pg.evaluate("!!document.querySelector('[data-match-tab=\"in\"]')"):
            pg.click('[data-match-tab="in"]')
            pg.wait_for_timeout(500)
        lst = pg.evaluate(LETTER_LIST_INFO)
        shot('letter-list')
        expect_n = 2 if W == 390 else 1
        expect_acc = 0 if W == 390 else 1
        check('%d C 받은 요청 탭 — 대기 편지지 %d장(수락한 요청 %d장) · 머리글 %d건' % (W, expect_n, expect_acc, expect_n),
              lst.get('pending') == expect_n and lst.get('accepted') == expect_acc
              and ('%d건' % expect_n) in (lst.get('head') or ''),
              {'pending': lst.get('pending'), 'accepted': lst.get('accepted'), 'head': lst.get('head')})
        if lst.get('cards'):
            c0 = lst['cards'][0]
            check('%d C 편지지 카드 — 이름 줄·급수·성별 배지가 한 줄, 우표와 겹치지 않고, 지도 링크 없이 짧은 한 줄 정보' % W,
                  (c0.get('nameH') or 99) <= 28 and c0.get('stampOverlap') is False
                  and '지도' not in (c0.get('metaText') or '') and '경기' in (c0.get('metaText') or '')
                  and c0.get('accept') is True and c0.get('decline') is True and c0.get('open') is True,
                  c0)
        mo = overflow(pg)
        check('%d C 받은 요청 목록: 가로 넘침 0' % W, mo['over'] == [] and mo['scrollW'] <= mo['innerW'] + 1, mo)

        pg.evaluate("() => { const c = document.querySelector('.letter'); if (c) c.click(); }")
        pg.wait_for_timeout(600)
        det = pg.evaluate(r"""() => {
          const box = document.querySelector('.lettermail');
          if (!box) return { missing: true };
          const title = document.querySelector('.sheet__head') ? document.querySelector('.sheet__head').textContent.trim() : '';
          const note = box.querySelector('.lettermail__note');
          const acc = box.querySelector('[data-accept]'), dec = box.querySelector('[data-decline]');
          const body = document.querySelector('.sheet__body');
          const cs = note ? getComputedStyle(note) : null;
          const btns = Array.from(box.querySelectorAll('.btn')).map(b => { const r = b.getBoundingClientRect();
            return { t: b.textContent.trim(), w: Math.round(r.width), h: Math.round(r.height), bottom: Math.round(r.bottom) }; });
          return { title: title, text: box.textContent.replace(/\s+/g, ' ').trim().slice(0, 260),
                   wb: cs ? cs.wordBreak : null, hasAcc: !!acc, hasDec: !!dec,
                   accText: acc ? acc.textContent.trim() : '', decText: dec ? dec.textContent.trim() : '',
                   btns: btns, bodyW: body ? body.scrollWidth : null, bodyC: body ? body.clientWidth : null,
                   innerW: window.innerWidth, innerH: window.innerHeight };
        }""")
        shot('letter-detail')
        check('%d C 상세 편지지 — 받은 편지지 시트에 보낸 분 정보·한마디·수락/거절 버튼이 있다' % W,
              det.get('title') == '받은 편지지' and '보낸 분 정보' in det.get('text', '') and det.get('hasAcc')
              and det.get('hasDec') and det.get('wb') == 'keep-all'
              and all(b.get('h', 0) >= 38 for b in det.get('btns', [])),
              {'title': det.get('title'), 'wb': det.get('wb'), 'hasAcc': det.get('hasAcc'), 'hasDec': det.get('hasDec'), 'btns': det.get('btns')})
        check('%d C 상세 편지지: 가로 넘침 0' % W,
              det.get('bodyW', 9999) <= (det.get('bodyC') or 0) + 1, {'bw': det.get('bodyW'), 'bc': det.get('bodyC')})

        if W == 390:
            # 거절 → 토스트 → 대기 1건
            pg.click('.lettermail [data-decline]')
            pg.wait_for_timeout(600)
            tt = toast_text(pg)
            left = pg.evaluate("BM.app.ctx.store.state.data.requests.filter(r => r.status === '대기').length")
            check('390 C 상세 편지지 [거절] → 요청 거절 토스트 · 받은 요청 1건 남음',
                  '요청을 거절했어요' in tt and left == 1, {'toast': tt, 'left': left})
            pg.wait_for_timeout(300)
            pg.evaluate("() => { const c = document.querySelector('.letter'); if (c) c.click(); }")
            pg.wait_for_timeout(600)
            pg.click('.lettermail [data-accept]')
            pg.wait_for_timeout(900)
            acc2 = pg.evaluate("""() => {
              const st = BM.app.ctx.store.state;
              const r = (st.data.requests || []).filter(x => x.id === 'req_in_2')[0] || {};
              const dm = document.getElementById('dm');
              return { status: r.status, chatOpen: !!st.ui.chatOpen, dmShown: !!(dm && !dm.hidden),
                       dmText: dm ? dm.textContent.replace(/\\s+/g, ' ').slice(0, 120) : '',
                       toast: (document.getElementById('toast') || {}).textContent || '' };
            }""")
            check('390 C 상세 편지지 [수락하고 대화하기] → 수락 · 1:1 대화방이 열린다',
                  acc2.get('status') == '수락' and acc2.get('chatOpen') is True and acc2.get('dmShown') is True
                  and '수락' in acc2.get('toast', '') and '셔틀버스' in (acc2.get('dmText') or ''),
                  acc2)
            pg.evaluate("() => { if (BM.app.ctx.store.state.ui.chatOpen) BM.app.ctx.actions.closeChats(); }")
            pg.wait_for_timeout(400)
        else:
            pg.click('.sheet__head [data-close]')
            pg.wait_for_timeout(400)

        # ---------- 편지지 작성 → 보내기 → 중복 차단 → 취소 ----------
        pg.click('[data-match-tab="find"]')
        pg.wait_for_timeout(600)
        has_target = pg.evaluate("Array.from(document.querySelectorAll('.pcard')).some(c => c.textContent.indexOf('네트앞여우') >= 0)")
        if not has_target:
            pg.click('[data-act="show-all"]')
            pg.wait_for_timeout(2600)   # '전체 선수를 보여드릴게요' 토스트(2.4초)가 걷힌 뒤 캡처
        clicked = pg.evaluate("""() => {
          const cards = Array.from(document.querySelectorAll('.pcard'));
          const c = cards.filter(x => x.textContent.indexOf('네트앞여우') >= 0)[0];
          if (!c) return false;
          c.click();
          return true;
        }""")
        pg.wait_for_timeout(700)
        prof = pg.evaluate("""() => {
          const pp = document.querySelector('.pp');
          const inp = document.querySelector('[data-note]');
          const send = document.querySelector('[data-send-request]');
          return { hasProf: !!pp, hasInput: !!inp, hasSend: !!send,
                   hint: pp ? (pp.textContent.indexOf('편지지 형식이 켜져 있어요') >= 0) : false };
        }""")
        check('%d C 선수 프로필 → 한마디 입력 + [요청 보내기](편지지 형식) 가 보인다' % W,
              clicked and prof.get('hasProf') and prof.get('hasInput') and prof.get('hasSend') and prof.get('hint'), prof)
        if prof.get('hasInput'):
            pg.fill('[data-note]', NOTE_TEXT)
            pg.wait_for_timeout(200)
            cnt = pg.evaluate("(document.querySelector('[data-note-count]') || {}).textContent || ''")
            check('%d C 한마디 입력 → 글자 수 표시(%d자)' % (W, len(NOTE_TEXT)), ('%d / 60자' % len(NOTE_TEXT)) in cnt, cnt)
            pg.click('[data-send-request]')
            pg.wait_for_timeout(700)
            env = pg.evaluate(r"""() => {
              const env = document.querySelector('.env');
              if (!env) return { missing: true };
              const title = document.querySelector('.sheet__head') ? document.querySelector('.sheet__head').textContent.trim() : '';
              const note = env.querySelector('.env__note');
              const inp = document.querySelector('[data-note]');
              const send = document.querySelector('[data-letter-send]');
              const off = document.querySelector('[data-letter-off]');
              const cs = env ? getComputedStyle(env) : null;
              return { title: title, text: env.textContent.replace(/\s+/g, ' ').trim(),
                       noteText: note ? note.textContent.trim() : '',
                       hasSend: !!send, hasOff: !!off, inputVal: inp ? inp.value : null,
                       hasDataEnv: env.hasAttribute('data-env'),
                       plain: document.querySelector('[data-env-note]') ? document.querySelector('[data-env-note]').textContent.trim() : '',
                       bg: cs ? cs.backgroundImage : null,
                       docW: document.documentElement.scrollWidth, innerW: window.innerWidth };
            }""")
            shot('letter-compose')
            check('%d C [요청 보내기] → 편지지로 요청 보내기 시트 — 봉투 미리보기에 이름·한마디·하트 규칙' % W,
                  env.get('title') == '편지지로 요청 보내기' and env.get('hasDataEnv') and '네트앞여우님에게' in env.get('text', '')
                  and NOTE_TEXT in env.get('noteText', '') and '수락 시 보낸 분의 하트 2개 차감' in env.get('text', '')
                  and env.get('hasSend') and env.get('hasOff') and env.get('inputVal') == NOTE_TEXT,
                  {'title': env.get('title'), 'note': env.get('noteText'), 'text': env.get('text', '')[:120]})
            check('%d C 봉투 미리보기는 받는 편지와 같은 크림 종이 톤이다' % W,
                  '253, 247, 232' in (env.get('bg') or '') or '245, 234, 212' in (env.get('bg') or ''),
                  (env.get('bg') or '')[:160])
            mo = overflow(pg)
            check('%d C 작성 시트: 가로 넘침 0' % W, mo['over'] == [] and mo['scrollW'] <= mo['innerW'] + 1, mo)

            # 빈 한마디 → 미리보기 안내 + 보내기 가능(선택)
            pg.fill('[data-note]', '')
            pg.wait_for_timeout(250)
            empt = pg.evaluate("""() => ({
              preview: (document.querySelector('[data-env-note]') || {}).textContent || '',
              cnt: (document.querySelector('[data-note-count]') || {}).textContent || '',
              dis: !!((document.querySelector('[data-letter-send]') || {}).disabled)
            })""")
            check('%d C 한마디를 비우면 미리보기에 안내 문구 · 보내기 버튼은 살아 있다(선택 입력)' % W,
                  '한마디를 적어 보내 보세요.' in empt.get('preview', '') and '0 / 60자' in empt.get('cnt', '')
                  and empt.get('dis') is False, empt)
            pg.fill('[data-note]', NOTE_TEXT)
            pg.wait_for_timeout(200)
            pg.click('[data-letter-send]')
            pg.wait_for_timeout(800)
            sent = pg.evaluate("""() => {
              const st = BM.app.ctx.store.state;
              const req = (st.data.requests || []).filter(r => r.userKey === BM.auth.meKeyFor(BM.auth.session()) && r.target === 'u_probe_c')[0] || {};
              st.locks = {};
              return { sheet: !!document.querySelector('.sheet.is-on'), status: req.status || '', note: (req.payload && req.payload.note) || '',
                       toast: (document.getElementById('toast') || {}).textContent || '',
                       again: BM.app.ctx.actions.requestMatch('u_probe_c', '또 보내요') };
            }""")
            check('%d C [편지 보내기] → 시트 닫힘 · 편지지를 보냈어요 토스트 · 대기 상태로 저장(한마디 포함)' % W,
                  sent.get('sheet') is False and '편지지를 보냈어요' in sent.get('toast', '')
                  and sent.get('status') == '대기' and sent.get('note') == NOTE_TEXT,
                  {'sheet': sent.get('sheet'), 'status': sent.get('status'), 'note': sent.get('note'), 'toast': sent.get('toast')})
            again = sent.get('again') or {}
            check('%d C 같은 상대에게 중복 전송은 already 로 막힌다' % W,
                  again.get('ok') is False and again.get('reason') == 'already', again)

            # 보낸 요청 탭 → 대기 중 · 요청 취소
            pg.click('[data-match-tab="out"]')
            pg.wait_for_timeout(600)
            out = pg.evaluate("""() => {
              const li = Array.from(document.querySelectorAll('.rq'));
              const mine = li.filter(x => x.textContent.indexOf('네트앞여우') >= 0)[0];
              return { n: li.length, has: !!mine, text: mine ? mine.textContent.replace(/\\s+/g, ' ').trim().slice(0, 140) : '',
                       cancel: !!(mine && mine.querySelector('[data-cancel-match]')),
                       toast: (document.getElementById('toast') || {}).textContent || '' };
            }""")
            check('%d C 보낸 요청 탭 — 네트앞여우 · 대기 중 · [요청 취소] 버튼' % W,
                  out.get('has') and '대기 중' in out.get('text', '') and out.get('cancel') is True, out)
            if out.get('cancel'):
                pg.click('[data-cancel-match]')
                pg.wait_for_timeout(500)
                conf = pg.evaluate("() => { const t = document.querySelector('.sheet__text'); return t ? t.textContent : ''; }")
                check('%d C [요청 취소] → 한 번 더 묻는 확인 시트' % W, '보낸 요청을 취소할까요?' in conf, conf)
                pg.click('.sheet [data-act="yes"]')
                pg.wait_for_timeout(700)
                can = pg.evaluate("""() => {
                  const li = Array.from(document.querySelectorAll('.rq'));
                  const st = BM.app.ctx.store.state;
                  const req = (st.data.requests || []).filter(r => r.target === 'u_probe_c' && r.userKey === BM.auth.meKeyFor(BM.auth.session()))[0] || {};
                  return { still: li.some(x => x.textContent.indexOf('네트앞여우') >= 0), status: req.status || '',
                           toast: (document.getElementById('toast') || {}).textContent || '' };
                }""")
                check('%d C [요청 취소] 확인 → 보낸 목록에서 사라지고(행은 취소로 보존) 토스트' % W,
                      can.get('still') is False and can.get('status') == '취소' and '보낸 요청을 취소했어요' in can.get('toast', ''),
                      can)

        # ---------- D · Day 33 — 지난 모집 vs 진행 중 모집 ----------
        print('  === %d D · Day 33 (지난 모집·지도 안 모집) ===' % W, flush=True)
        pg.click('[data-tab="community"]')
        pg.wait_for_timeout(700)
        com = pg.evaluate(r"""() => {
          const past = document.querySelector('[data-post="p-past"]');
          const active = document.querySelector('[data-post="p-active"]');
          const pinfo = past ? {
            ended: !!past.querySelector('.vite--ended'),
            pill: !!past.querySelector('.pill--ended'),
            txt: (past.querySelector('.vite') || past).textContent.replace(/\s+/g, ' ').trim().slice(0, 160),
            btnTxt: past.querySelector('.vite__btn') ? past.querySelector('.vite__btn').textContent.trim() : '',
            disabled: past.querySelector('.vite__btn') ? !!past.querySelector('.vite__btn').disabled : null,
            go: past.querySelector('[data-vite-go]') ? past.querySelector('[data-vite-go]').getAttribute('data-vite-go') : ''
          } : null;
          const ainfo = active ? {
            ended: !!active.querySelector('.vite--ended'),
            btnTxt: active.querySelector('.vite__btn') ? active.querySelector('.vite__btn').textContent.trim() : '',
            disabled: active.querySelector('.vite__btn') ? !!active.querySelector('.vite__btn').disabled : null,
            go: active.querySelector('[data-vite-go]') ? active.querySelector('[data-vite-go]').getAttribute('data-vite-go') : ''
          } : null;
          return { past: pinfo, active: ainfo, docW: document.documentElement.scrollWidth, innerW: window.innerWidth };
        }""")
        check('%d D 커뮤니티 — 지난 모집 글: 종료 배지 + 흐림 + 참여 신청 잠금 (눌러도 신청 안 됨)' % W,
              com.get('past') is not None and com['past'].get('ended') is True and com['past'].get('pill') is True
              and '종료' in (com['past'].get('btnTxt') or '') and com['past'].get('disabled') is True
              and com['past'].get('go') == 'ended',
              com.get('past'))
        check('%d D 커뮤니티 — 진행 중 모집 글: 그대로 [참여 신청] 활성' % W,
              com.get('active') is not None and com['active'].get('ended') is False
              and '참여 신청' in (com['active'].get('btnTxt') or '') and com['active'].get('disabled') is False
              and com['active'].get('go') == 'apply',
              com.get('active'))
        mo = overflow(pg)
        check('%d D 커뮤니티 화면: 가로 넘침 0' % W, mo['over'] == [] and mo['scrollW'] <= mo['innerW'] + 1, mo)

        # 지도 안 게스트 모집
        pg.click('[data-tab="matching"]')
        pg.wait_for_timeout(500)
        if not pg.evaluate("!!document.querySelector('[data-act=\"open-gym-map\"]')"):
            if pg.evaluate("!!document.querySelector('[data-match-tab=\"find\"]')"):
                pg.click('[data-match-tab="find"]')
                pg.wait_for_timeout(500)
        pg.click('[data-act="open-gym-map"]')
        pg.wait_for_timeout(1100)
        gym = pg.evaluate(r"""() => {
          const sum = document.querySelector('[data-recruit-sum]');
          const past = document.querySelector('[data-recruit-past]');
          const pastCard = document.querySelector('[data-gym-recruit-card="p-past"]');
          const actCard = document.querySelector('[data-gym-recruit-card="p-active"]');
          const endedBtn = pastCard ? pastCard.querySelector('[data-gym-recruit-ended]') : null;
          const openBtn = actCard ? actCard.querySelector('[data-gym-recruit-open]') : null;
          const badges = Array.from(document.querySelectorAll('.gymcard .pill--live')).map(e => e.textContent.trim());
          const recBtns = Array.from(document.querySelectorAll('.gymcard__rec')).map(e => e.textContent.replace(/\s+/g, ' ').trim());
          return {
            sum: sum ? sum.textContent.replace(/\s+/g, ' ').trim() : '',
            pastOpen: past ? past.hasAttribute('open') : null,
            pastSummary: past && past.querySelector('summary') ? past.querySelector('summary').textContent.trim() : '',
            pastPill: pastCard ? !!pastCard.querySelector('.pill--ended') : false,
            endedDisabled: endedBtn ? !!endedBtn.disabled : null,
            actOpen: !!openBtn,
            actDisabled: openBtn ? !!openBtn.disabled : null,
            badges: badges, recBtns: recBtns
          };
        }""")
        shot('day33-gyms')
        check('%d D 지도 안 게스트 모집 — 활성 개수는 진행 중만 (반경 5km 안 모집 1건 · 지난 모집 1건)' % W,
              '반경 5km 안 모집 1건' in gym.get('sum', '') and '지난 모집 1건' in gym.get('sum', ''),
              gym.get('sum'))
        check('%d D 지난 모집은 접어 둔 기록(details) — 종료 배지 · 참여 버튼 잠금 · 활성 글만 문의 열기' % W,
              gym.get('pastOpen') is False and '지난 모집 1건' in (gym.get('pastSummary') or '')
              and gym.get('pastPill') is True and gym.get('endedDisabled') is True
              and gym.get('actOpen') is True and gym.get('actDisabled') is False,
              gym)
        check('%d D 체육관 카드 모집 배지는 진행 중만 센다 (모집 1 · 지난 모집 미포함)' % W,
              '모집 1' in (gym.get('badges') or []) and '모집 2' not in (gym.get('badges') or [])
              and any('· 1건' in t for t in (gym.get('recBtns') or []))
              and not any('· 2건' in t for t in (gym.get('recBtns') or [])),
              {'badges': gym.get('badges'), 'rec': gym.get('recBtns')})
        csp = pg.evaluate('() => window.__csp || []')
        mo = overflow(pg)
        check('%d D 체육관 지도 화면: 가로 넘침 0 · CSP 위반 0' % W,
              mo['over'] == [] and mo['scrollW'] <= mo['innerW'] + 1 and len(csp) == 0, {'overflow': mo, 'csp': csp[:3]})
        pg.click('[data-gym-close]')
        pg.wait_for_timeout(600)

        # ---------- E · 라켓 시트 바탕화면 카드 ----------
        print('  === %d E · 커스텀 라켓 시트 · wp.html ===' % W, flush=True)
        via = open_racket_sheet(pg)
        info = pg.evaluate(SHEET_INFO)
        check('%d E 라켓 시트 — 폰 바탕화면 카드는 한 장 · 3D 쇼룸 바로 아래 · 접힘 밖 (경로 %s)' % (W, via),
              info.get('count') == 1 and info.get('wallCount') == 1 and info.get('nextIsWp') is True
              and info.get('foldOpen') is False and info.get('btnHiddenAttr') is False and info.get('btnVisible') is True,
              {'count': info.get('count'), 'nextIsWp': info.get('nextIsWp'), 'foldOpen': info.get('foldOpen')})
        check('%d E 안드로이드 웹 — 컴팩트 카드 · 라켓 코드 복사 · 배경화면 앱 받기(v2.1 링크)' % W,
              info.get('cardEnv') == 'web' and info.get('topDisplay') == 'none'
              and info.get('codeHidden') is False and info.get('apkHidden') is False
              and info.get('apkHref') == APK_URL and info.get('linkOverlap') is False,
              {'env': info.get('cardEnv'), 'apk': info.get('apkHref'), 'code': info.get('codeHidden'), 'apkHid': info.get('apkHidden')})
        scroll_card_below_mini(pg)
        pg.wait_for_timeout(450)
        scroll_card_below_mini(pg)
        pg.wait_for_timeout(450)
        vis = visible_at_center(pg, '[data-rk-wallpaper="1"]')
        check('%d E 「📱 폰 바탕화면으로 설정하기」 단추가 화면 안에서 바로 누를 수 있다' % W,
              vis.get('ok') is True and vis.get('inView') is True, vis)
        mo = overflow(pg)
        sh = pg.evaluate("""() => { const b = document.querySelector('.sheet__body'); const c = document.querySelector('.rkwp');
          return { bW: b.scrollWidth, bC: b.clientWidth, cR: Math.round(c.getBoundingClientRect().right), iw: window.innerWidth }; }""")
        csp = pg.evaluate('() => window.__csp || []')
        check('%d E 시트 화면: 가로 넘침 0 · CSP 위반 0' % W,
              mo['over'] == [] and mo['scrollW'] <= mo['innerW'] + 1 and len(csp) == 0
              and sh['bW'] <= sh['bC'] + 1 and sh['cR'] <= sh['iw'], {'overflow': mo, 'sheet': sh, 'csp': csp[:3]})
        shot('racket-wp-btn')
        pg.click('[data-rk-wallpaper="1"]')
        pg.wait_for_timeout(400)
        tt = toast_text(pg)
        check('%d E 단추 클릭 → 앱 밖(웹) 솔직한 토스트' % W, tt == HONEST_TOAST, tt)
        pg.click('[data-rk-wallpaper-code="1"]')
        pg.wait_for_timeout(350)
        tt2 = toast_text(pg)
        check('%d E 「라켓 코드 복사」 클릭 → 복사 안내 토스트' % W,
              '라켓 코드를 복사했어요' in tt2 and '붙여넣기 → 적용' in tt2, tt2)
        pg.click('.sheet__head [data-close]')
        pg.wait_for_timeout(400)
        check('%d E 시트 닫힘' % W, pg.evaluate("!document.querySelector('.sheet.is-on')"))

        # ---------- wp.html ----------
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
            note: (g('note') || {}).textContent || '',
            overflowX: document.documentElement.scrollWidth > window.innerWidth + 1,
            sizes: Array.from(document.querySelectorAll('.card a, .card button')).map(e => {
              const r = e.getBoundingClientRect();
              return { t: e.textContent.trim().slice(0, 20), w: Math.round(r.width), h: Math.round(r.height) };
            })
          };
        }""")
        check('%d E wp.html — 「앱(v2.1) 받기」 링크 = Drive v2.1 · 안내 문구도 v2.1' % W,
              wp.get('apkHref') == APK_URL and '배경화면 앱(v2.1) 받기' in wp.get('apkText', '')
              and '앱(v2.1) 받기' in wp.get('note', '') and '앱(v2) 받기' not in wp.get('note', ''),
              {'href': wp.get('apkHref'), 'text': wp.get('apkText')})
        check('%d E wp.html — intent(shuttlixwp/com.shuttlix.wallpaper) · shuttlixwp:// · 옛 shuttlix:// 보조' % W,
              wp.get('goHref', '').startswith('intent://wallpaper?')
              and '#Intent;scheme=shuttlixwp;package=com.shuttlix.wallpaper;' in wp.get('goHref', '')
              and wp.get('appHref', '').startswith('shuttlixwp://wallpaper?')
              and 'scheme=shuttlix;package=io.github.csw42060713_byte.badminton;' in wp.get('oldHref', ''),
              wp.get('goHref', '')[:160])
        check('%d E wp.html — 버튼·링크 높이 ≥ 40 · 가로 넘침 0' % W,
              wp.get('overflowX') is False and all(s['h'] >= 40 for s in wp.get('sizes', [])), wp.get('sizes'))
        pg.click('#copy')
        pg.wait_for_timeout(450)
        cp = pg.evaluate(r"""async () => {
          const el = document.getElementById('copyok');
          let clip = null, err = null;
          try { clip = await navigator.clipboard.readText(); } catch (e) { err = String(e); }
          return { msg: el ? el.textContent : '', shown: el ? !el.classList.contains('hide') : false, clip: clip, err: err };
        }""")
        check('%d E 「라켓 코드 복사」 → 성공 안내 · 클립보드 값 = c JSON' % W,
              cp.get('shown') is True and '라켓 코드를 복사했어요' in (cp.get('msg') or '') and cp.get('clip') == CFG_JSON,
              {'msg': cp.get('msg'), 'same': cp.get('clip') == CFG_JSON, 'err': cp.get('err')})
        pg.wait_for_timeout(1700)
        missed = pg.evaluate("() => ({ title: document.getElementById('title').textContent.trim(), desc: document.getElementById('desc').textContent })")
        check('%d E 앱이 안 열리면 안내 문구로 바뀐다 — 라켓 코드 복사·앱(v2.1) 받기 안내' % W,
              missed.get('title') == '앱에서 열리지 않았어요'
              and '라켓 코드 복사' in missed.get('desc', '') and '앱(v2.1) 받기' in missed.get('desc', ''),
              missed)
        shot('wp-html')
        evil_c = '{"x":"<img src=x onerror=window.__xss=1>"}'
        evil_url = WPBASE + '?c=' + urllib.parse.quote(evil_c, safe='') + '&tap=' + urllib.parse.quote('smash<img src=x onerror=window.__xss=2>', safe='')
        pg.goto(evil_url, wait_until='load')
        pg.wait_for_timeout(500)
        xss = pg.evaluate(r"""() => ({
          xss: typeof window.__xss === 'undefined' ? null : window.__xss,
          imgs: document.querySelectorAll('img').length,
          scripts: document.querySelectorAll('script').length
        })""")
        check('%d E wp.html XSS: c·tap 태그가 들어와도 실행·주입 없음' % W,
              xss.get('xss') is None and xss.get('imgs') == 0 and xss.get('scripts') == 1, xss)
        mo = overflow(pg)
        csp_now = pg.evaluate('() => window.__csp || []')
        check('%d E wp.html: 가로 넘침 0 · CSP 위반 0' % W,
              mo['over'] == [] and mo['scrollW'] <= mo['innerW'] + 1 and len(csp_now) == csp_before,
              {'overflow': mo, 'csp': csp_now[:3]})
        ctx.close()

    # ---------- PC(데스크톱 UA) ----------
    print('\n===== 390x844 (%s · PC 데스크톱 UA) =====' % MODE, flush=True)
    ctx = new_ctx(browser, 390, 844, android=False)
    pg = ctx.new_page()
    hook_logs(pg, 390, 844)
    boot(pg)
    # PC 에서는 날아온 편지지를 닫고 시작
    try:
        pg.wait_for_selector('#letterfly', timeout=5000)
        pg.click('.lfly__later')
        pg.wait_for_timeout(400)
    except Exception:
        pass
    via = open_racket_sheet(pg)
    dinfo = pg.evaluate(SHEET_INFO)
    check('PC ① 웹(데스크톱 UA)에서도 「📱 폰 바탕화면으로 설정하기」 단추는 hidden 없음 · 보임',
          dinfo.get('btnHiddenAttr') is False and dinfo.get('btnVisible') is True
          and '📱 폰 바탕화면으로 설정하기' in dinfo.get('btnText', ''),
          {'hidden': dinfo.get('btnHiddenAttr'), 'visible': dinfo.get('btnVisible')})
    check('PC ② 데스크톱 UA 에서는 코드 복사·앱 받기 숨김 · 컴팩트 카드',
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
