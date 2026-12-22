# -*- coding: utf-8 -*-
"""bm-v1.214.0 — 크림슨 윙 105품목 · 편지지 비행 중 바깥 클릭 가드 · 하트 적립 엣지 회귀 (로컬 · 라이브 공용)

  A) 버전/캐시 키 일치 — sw.js bm-v1.214.0 · app.js/js/push.js v1.214.0 · js/racket3d.js REV 1.214.0
     · styles.css?v=20261222-2 · twa-manifest 1.214.0(209) · wp.html v2.2 링크 유지
  B) 1:1 매칭 편지지 — 봉투가 날아오는 초기 0.8초 동안 바깥 어두운 배경(scrim)을 눌러도 닫히지 않는다.
     펼친 뒤에는 ✕ · 나중에 보기 · 배경 클릭이 모두 정상 동작하고, 320에서는 수락 → 대화방이 열린다.
  C) 크림슨 윙(crimson_wing) — 참 12종 맨 끝 · #9e1f24 / #ffe4e6 / #5e0f14 · 2❤ 레어 · 2D SVG · 캔버스 픽셀 ·
     공유 카드 모델 · 폰 바탕화면 웹 설정 · 105품목.
     꾸미기 시트 참 탭에 크림슨 윙 칸 → 미리보기 → [❤ 2개로 열기] 실제 착용 → 3D 쇼룸 캔버스 캡처.
  D) 390×844 · 320×568 — 다섯 탭 이동 · 가로 넘침 0 · 콘솔 오류 0 · 페이지 예외 0 · CSP 위반 0
     · 라이브는 서비스워커 캐시 bm-v1.214.0 하나 · activated · controlled.
  E) 캡처 — live-1222-214-letter-fly-guard · letter-open · racket-crimson-wing-chip · racket-crimson-wing-3d
     (+320px 짝, 로컬은 local-1222-214-*)

  실행:
    LD_LIBRARY_PATH=/workspace/tmp/syslibs/usr/lib/x86_64-linux-gnu python3 test/verify-v1214.py local
    LD_LIBRARY_PATH=/workspace/tmp/syslibs/usr/lib/x86_64-linux-gnu python3 test/verify-v1214.py live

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
PORT = 9028
OUT = '/workspace/work/bm-check/downloads'
PREFIX = 'live-1222-214' if IS_LIVE else 'local-1222-214'
BASE = ('https://csw42060713-byte.github.io/badminton/?nocache=214' if IS_LIVE
        else 'http://127.0.0.1:%d/index.html?nocache=214' % PORT)
REPORT = os.path.join(OUT, 'verify-1222-214-%s.json' % MODE)
os.makedirs(OUT, exist_ok=True)

ANDROID_UA = ('Mozilla/5.0 (Linux; Android 14; SM-S918N) AppleWebKit/537.36 '
              '(KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36')
APK_URL = 'https://drive.google.com/file/d/1vJ5rxBPJ86ULrQg7Qwze2iwHn9TYDpcJ/view'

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

WING_JS = r"""
() => {
  const RC = BM.racketcustom;
  const list = RC.itemsOf('charm');
  const it = RC.itemOf('charm', 'crimson_wing');
  const svg = RC.svg({ charm: 'crimson_wing', unlocked: ['charm:crimson_wing'] });
  let crimsonPx = 0, pinkPx = 0, totalPx = 0;
  try {
    const cv = document.createElement('canvas');
    cv.width = 320; cv.height = 420;
    const g = cv.getContext('2d');
    RC.drawRacket(g, 160, 210, 320, { charm: 'crimson_wing', unlocked: ['charm:crimson_wing'] }, {});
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
    theme: { gear: { custom: { charm: 'crimson_wing', frame: 'crimson_carbon', unlocked: ['charm:crimson_wing', 'frame:crimson_carbon'] } } } } });
  const cardCharm = (model.parts || []).filter(p => p.slot === 'charm')[0] || {};
  const cfg = BM.wallpaper.configOf({ me: { nick: '승우',
    theme: { gear: { custom: { charm: 'crimson_wing', unlocked: ['charm:crimson_wing'] } } } } }, 'smash');
  let parts = 0;
  Object.keys(RC.PARTS).forEach(s => { parts += RC.itemsOf(s).length; });
  return {
    count: list.length, lastId: list[list.length - 1].id, ids: list.slice(-3).map(x => x.id),
    it: it ? { name: it.name, color: it.color, color2: it.color2, heart: it.heart, rarity: it.rarity, note: it.note } : null,
    price: RC.priceOf('charm', 'crimson_wing'),
    svgCrimson: svg.indexOf('#9e1f24') >= 0, svgPink: svg.indexOf('#ffe4e6') >= 0,
    svgEdge: svg.indexOf('#5e0f14') >= 0, svgCobalt: svg.indexOf('#1e4fa3') >= 0,
    crimsonPx: crimsonPx, pinkPx: pinkPx, totalPx: totalPx,
    cardCharm: { name: cardCharm.name, color: cardCharm.color },
    cfg: { charm: cfg.charm, charmColor: cfg.charmColor },
    parts: parts, total: parts + Object.keys(RC.BODIES).length
  };
}
"""

checks = []
console_errors = []
page_errors = []


def check(name, ok, detail=''):
    checks.append({'name': name, 'ok': bool(ok), 'detail': str(detail)[:900]})
    print(('  OK   ' if ok else '  FAIL ') + name + ((' / ' + str(detail)[:300]) if detail else ''), flush=True)


def new_ctx(browser, W, H):
    kw = dict(viewport={'width': W, 'height': H}, device_scale_factor=2,
              is_mobile=True, has_touch=True, locale='ko-KR', service_workers='allow',
              user_agent=ANDROID_UA)
    ctx = browser.new_context(**kw)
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


def click_scrim(pg, W, H):
    # 바깥 어두운 배경(scrim)을 누른다 — 종이 바깥(왼쪽 위 모서리)
    pg.mouse.click(6, 6)
    return True


def reopen_letter(pg):
    return pg.evaluate("""() => {
      const st = BM.app.ctx.store.state;
      const r = (st.data.requests || []).filter(x => x.id === 'req_in_1')[0];
      if (!r) return false;
      const n = BM.letterFly.open(BM.app.ctx, r, { extra: 0, ids: [] });
      return !!n;
    }""")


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
          const q = '?x=214';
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
            wpApk: wp.indexOf('1vJ5rxBPJ86ULrQg7Qwze2iwHn9TYDpcJ') >= 0
          };
        }""")
        check('%d A sw.js VERSION = bm-v1.214.0' % W, ver.get('sw') == 'bm-v1.214.0', ver.get('sw'))
        check('%d A 앱 · 푸시 · 3D REV = v1.214.0' % W,
              ver.get('app') == 'v1.214.0' and ver.get('push') == 'v1.214.0' and ver.get('rev') == '1.214.0',
              {'app': ver.get('app'), 'push': ver.get('push'), 'rev': ver.get('rev')})
        check('%d A styles.css?v 한 곳 = 20261222-2' % W,
              ver.get('styles') == ['styles.css?v=20261222-2'], ver.get('styles'))
        check('%d A TWA 1.214.0(209)' % W,
              ver.get('twaName') == '1.214.0' and ver.get('twaCode') == 209,
              {'name': ver.get('twaName'), 'code': ver.get('twaCode')})
        check('%d A wp.html v2.2 링크 유지' % W, ver.get('wpV22') and ver.get('wpApk'), ver)
        if IS_LIVE:
            pg.wait_for_timeout(1500)
            swc = pg.evaluate("""async () => {
              if (!navigator.serviceWorker) return { na: true };
              const reg = await navigator.serviceWorker.getRegistration();
              const keys = await caches.keys();
              return { keys: keys, active: !!(reg && reg.active), controlled: !!navigator.serviceWorker.controller };
            }""")
            check('%d A 서비스워커 캐시가 bm-v1.214.0 하나 · activated · controlled' % W,
                  swc.get('keys') == ['bm-v1.214.0'] and swc.get('active') and swc.get('controlled'), swc)

        # ---------- B · 편지지 날아오기 0.8초 바깥 클릭 가드 ----------
        print('  === %d B · 편지지 비행 중 바깥 클릭 가드 ===' % W, flush=True)
        try:
            pg.wait_for_selector('#letterfly', timeout=7000)
            arrived = True
        except Exception:
            arrived = False
        check('%d B 앱에 들어오면 새 편지지가 날아온다' % W, arrived, '')
        if arrived:
            # 자동으로 뜬 편지지는 접고, 같은 요청을 바로 열어 0.8초 비행 타이밍을 정확히 잰다
            pg.evaluate("""() => {
              try { BM.letterFly.close(); } catch (e) {}
              BM.letterFly.reset();
            }""")
            # 앞선 자동 표시의 0.8초 타이머가 끝난 뒤 새로 열어야 비행 시간을 정확히 잴 수 있다
            pg.wait_for_timeout(950)
            reopened = reopen_letter(pg)
            check('%d B 편지지 비행 타이밍 재현(같은 요청 다시 열기)' % W, reopened, '')
            pg.wait_for_timeout(90)
            f0 = pg.evaluate(LFLY_INFO)
            shot('letter-fly-guard')
            check('%d B 날아오는 중에는 아직 펼쳐지지 않았다(is-open 전 · lflyFly)' % W,
                  f0.get('missing') is not True and not f0.get('isOpen')
                  and 'lflyFly' in (f0.get('envAnim') or ''),
                  {'cls': f0.get('cls'), 'anim': f0.get('envAnim')})
            # 1) 비행 중 바깥 배경(scrim) 클릭 → 닫히면 안 된다 (같은 evaluate 안에서 즉시 눌러 지연 0)
            g1 = pg.evaluate("""() => {
              const n = document.getElementById('letterfly');
              if (!n) return { missing: true };
              const scrim = n.querySelector('.lfly__scrim');
              const wasOpen = n.classList.contains('is-open');
              if (scrim) scrim.click();
              return { missing: false, wasOpen: wasOpen,
                existsAfter: !!document.getElementById('letterfly'),
                clsAfter: (document.getElementById('letterfly') || {}).className || '' };
            }""")
            check('%d B 비행 중 바깥 배경(scrim)을 눌러도 편지지가 닫히지 않는다' % W,
                  g1.get('existsAfter') is True and not g1.get('wasOpen')
                  and 'is-open' not in (g1.get('clsAfter') or ''),
                  g1)
            # 2) 아직 0.8초 안 — 한 번 더 눌러도 그대로
            if pg.evaluate("() => { const n = document.getElementById('letterfly'); return !!(n && !n.classList.contains('is-open')); }"):
                g2 = pg.evaluate("""() => {
                  const n = document.getElementById('letterfly');
                  const scrim = n ? n.querySelector('.lfly__scrim') : null;
                  if (scrim) scrim.click();
                  return { existsAfter: !!document.getElementById('letterfly') };
                }""")
                check('%d B 0.8초 안 두 번째 바깥 클릭도 무시한다' % W, g2.get('existsAfter') is True, g2)
            # 3) 0.8초가 지나면 펼쳐진다
            try:
                pg.wait_for_function("() => { const n = document.getElementById('letterfly'); return n && n.classList.contains('is-open'); }", timeout=2500)
                opened = True
            except Exception:
                opened = False
            lf = pg.evaluate(LFLY_INFO)
            shot('letter-open')
            check('%d B 0.8초 뒤 편지지가 펼쳐지고 내용이 보인다' % W,
                  opened and lf.get('isOpen') and '콕집사' in lf.get('text', '')
                  and '수락하고 대화 시작' in lf.get('text', '') and '나중에 보기' in lf.get('text', ''),
                  {'cls': lf.get('cls'), 'text': lf.get('text', '')[:120]})
            mo = overflow(pg)
            csp = pg.evaluate('() => window.__csp || []')
            check('%d B 편지지 화면: 가로 넘침 0 · CSP 위반 0' % W,
                  mo['over'] == [] and mo['scrollW'] <= mo['innerW'] + 1 and len(csp) == 0,
                  {'overflow': mo, 'csp': csp[:3]})

            if W == 390:
                # 펼친 뒤 ✕ · 나중에 보기 · 바깥 배경 모두 정상 동작
                pg.click('.lfly__x')
                pg.wait_for_timeout(350)
                check('390 B 펼친 뒤 ✕ → 편지지가 닫힌다',
                      pg.evaluate("!document.getElementById('letterfly') && !document.body.classList.contains('no-scroll')"))
                reopen_letter(pg)
                pg.wait_for_timeout(1100)
                pg.click('.lfly__later')
                pg.wait_for_timeout(350)
                check('390 B 펼친 뒤 [나중에 보기] → 편지지가 닫힌다',
                      pg.evaluate("!document.getElementById('letterfly')"))
                reopen_letter(pg)
                pg.wait_for_timeout(1100)
                g3 = pg.evaluate("""() => {
                  const n = document.getElementById('letterfly');
                  const scrim = n ? n.querySelector('.lfly__scrim') : null;
                  if (scrim) scrim.click();
                  const after = document.getElementById('letterfly');
                  return { clsAfter: after ? after.className : '' };
                }""")
                pg.wait_for_timeout(350)
                check('390 B 펼친 뒤 바깥 배경 클릭 → 편지지가 닫힌다(가드가 영구 차단이 아님)',
                      'is-on' not in (g3.get('clsAfter') or '')
                      and pg.evaluate("!document.getElementById('letterfly')"), g3)
            else:
                # 320: 펼친 편지지에서 바로 수락 → 1:1 대화방
                pg.click('[data-lfly-accept]')
                pg.wait_for_timeout(900)
                acc = pg.evaluate("""() => {
                  const st = BM.app.ctx.store.state;
                  const r = (st.data.requests || []).filter(x => x.id === 'req_in_1')[0] || {};
                  const dm = document.getElementById('dm');
                  return { status: r.status, chatOpen: !!st.ui.chatOpen, dmShown: !!(dm && !dm.hidden),
                           lfly: !!document.getElementById('letterfly'),
                           toast: (document.getElementById('toast') || {}).textContent || '' };
                }""")
                check('320 B 펼친 편지지 [수락하고 대화 시작] → 수락 · 대화방 열림',
                      acc.get('status') == '수락' and acc.get('chatOpen') is True and acc.get('dmShown') is True
                      and acc.get('lfly') is False and '수락' in acc.get('toast', ''), acc)
                pg.evaluate("() => { if (BM.app.ctx.store.state.ui.chatOpen) BM.app.ctx.actions.closeChats(); }")
                pg.wait_for_timeout(300)

        # ---------- C · 크림슨 윙 · 105품목 ----------
        print('  === %d C · 크림슨 윙 ===' % W, flush=True)
        pg.evaluate("() => { try { BM.letterFly.close(); } catch (e) {} }")
        pg.evaluate("() => { location.hash = '#/log'; }")
        pg.wait_for_timeout(400)
        cw = pg.evaluate(WING_JS)
        check('%d C 참 12종 · 맨 끝 crimson_wing(코발트 윙 다음)' % W,
              cw['count'] == 12 and cw['lastId'] == 'crimson_wing'
              and cw['ids'][-2] == 'cobalt_wing' and cw['ids'][-3] == 'wing_tag',
              {'count': cw['count'], 'tail': cw['ids']})
        itc = cw['it'] or {}
        check('%d C 크림슨 윙 = #9e1f24 · #ffe4e6 · 2❤ · rare' % W,
              itc.get('name') == '크림슨 윙' and itc.get('color') == '#9e1f24'
              and itc.get('color2') == '#ffe4e6' and itc.get('heart') == 2
              and itc.get('rarity') == 'rare' and cw['price'] == 2, itc)
        check('%d C 2D SVG 에 크림슨·핑크 실버·짙은 크림슨 테두리 · 코발트색 없음' % W,
              cw['svgCrimson'] and cw['svgPink'] and cw['svgEdge'] and not cw['svgCobalt'],
              {'crimson': cw['svgCrimson'], 'pink': cw['svgPink'], 'edge': cw['svgEdge'], 'cobalt': cw['svgCobalt']})
        check('%d C 캔버스(공유/영상 카드) 크림슨 %dpx · 핑크 실버 %dpx' % (W, cw['crimsonPx'], cw['pinkPx']),
              cw['crimsonPx'] > 20 and cw['pinkPx'] > 5,
              {'crimsonPx': cw['crimsonPx'], 'pinkPx': cw['pinkPx'], 'totalPx': cw['totalPx']})
        check('%d C 공유 카드 모델 참 = 크림슨 윙 #9e1f24' % W,
              cw['cardCharm'].get('name') == '크림슨 윙' and cw['cardCharm'].get('color') == '#9e1f24',
              cw['cardCharm'])
        check('%d C 폰 바탕화면 웹 설정 = crimson_wing · #9e1f24' % W,
              cw['cfg'].get('charm') == 'crimson_wing' and cw['cfg'].get('charmColor') == '#9e1f24',
              cw['cfg'])
        check('%d C 파츠 101 + 바디 4 = 105품목' % W,
              cw['parts'] == 101 and cw['total'] == 105, {'parts': cw['parts'], 'total': cw['total']})

        # 꾸미기 시트 — 참 탭에 크림슨 윙 칸 → 미리보기 → 실제 착용 → 3D 쇼룸
        pg.click('[data-tab="my"]')
        pg.wait_for_timeout(500)
        if pg.evaluate("!!document.querySelector('[data-act=\\\"racket-sheet\\\"]')"):
            pg.click('[data-act="racket-sheet"]')
        else:
            pg.evaluate('BM.racketcustom.openSheet(BM.app.ctx)')
        pg.wait_for_timeout(1800)
        tabClick = pg.evaluate("""() => {
          const tabs = Array.from(document.querySelectorAll('#sheet [data-rk-slot][role="tab"]'));
          const tab = tabs.find(t => t.getAttribute('data-rk-slot') === 'charm');
          if (tab) tab.click();
          return { tabs: tabs.length, clicked: !!tab };
        }""")
        pg.wait_for_timeout(800)
        chip = pg.evaluate(r"""() => {
          const el = document.querySelector('#sheet [data-rk-part="charm:crimson_wing"]') ||
            Array.from(document.querySelectorAll('#sheet [data-rk-part]')).find(c => c.getAttribute('data-rk-id') === 'crimson_wing');
          if (!el) return { found: false, chips: document.querySelectorAll('#sheet [data-rk-part]').length };
          el.scrollIntoView({ block: 'center' });
          const r = el.getBoundingClientRect();
          return { found: true, text: el.textContent.replace(/\s+/g, ' ').trim(),
            inView: r.top >= 0 && r.bottom <= window.innerHeight + 1 };
        }""")
        check('%d C 꾸미기 참 탭에 크림슨 윙 칸이 화면 안에 선다' % W,
              tabClick.get('clicked') and chip.get('found') and chip.get('inView')
              and '크림슨 윙' in chip.get('text', ''), {'tabClick': tabClick, 'chip': chip})
        pg.wait_for_timeout(300)
        shot('racket-crimson-wing-chip')
        heatBefore = pg.evaluate("() => BM.ads.heartSummary(BM.app.ctx.store.state).balance")
        if chip.get('found') and heatBefore >= 2:
            pg.evaluate("""() => {
              const el = document.querySelector('#sheet [data-rk-part="charm:crimson_wing"]') ||
                Array.from(document.querySelectorAll('#sheet [data-rk-part]')).find(c => c.getAttribute('data-rk-id') === 'crimson_wing');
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
              return { charm: c.charm, unlocked: c.unlocked.indexOf('charm:crimson_wing') >= 0,
                heart: BM.ads.heartSummary(BM.app.ctx.store.state).balance };
            }""")
            check('%d C 미리보기 → [❤ 2개로 열기]로 실제 착용 (하트 %s→%s)' % (W, heatBefore, wear.get('heart')),
                  wear.get('charm') == 'crimson_wing' and wear.get('unlocked') is True
                  and (buy is None or '2' in (buy or '')) and (heatBefore - wear.get('heart', 0)) == 2,
                  {'wear': wear, 'buy': buy, 'before': heatBefore})
        else:
            check('%d C 하트가 부족하거나 칸을 못 찾아 착용 단계를 건너뜀' % W, False,
                  {'found': chip.get('found'), 'heart': heatBefore})
        pg.wait_for_timeout(1500)
        pg.evaluate("""() => {
          const el = document.querySelector('#sheet [data-rk-part="charm:crimson_wing"]') ||
            Array.from(document.querySelectorAll('#sheet [data-rk-part]')).find(c => c.getAttribute('data-rk-id') === 'crimson_wing');
          if (el) el.scrollIntoView({ block: 'center' });
        }""")
        pg.wait_for_timeout(500)
        cvInfo = pg.evaluate("""() => { const e = document.querySelector('.rk3d__cv'); if (!e) return null;
          const r = e.getBoundingClientRect();
          return { x: r.x, y: r.y, width: r.width, height: r.height, w: e.width, h: e.height }; }""")
        check('%d C 3D 쇼룸 캔버스가 렌더링 크기로 있다' % W,
              bool(cvInfo) and cvInfo['width'] > 80 and cvInfo['height'] > 80 and cvInfo['w'] > 10, cvInfo)
        if cvInfo:
            # 3D 쇼룸 캔버스 영역만 저장 (390: live-1222-214-racket-crimson-wing-3d.png)
            clip_path = OUT + '/' + PREFIX + '-racket-crimson-wing-3d' + ('' if W == 390 else '-320') + '.png'
            pg.screenshot(path=clip_path, clip={'x': cvInfo['x'], 'y': cvInfo['y'],
                                               'width': cvInfo['width'], 'height': cvInfo['height']})
            print('  shot(clip) ' + os.path.basename(clip_path), flush=True)
        mo_sheet = pg.evaluate("() => ({ scrollW: document.documentElement.scrollWidth, innerW: window.innerWidth })")
        check('%d C 꾸미기 시트 가로 넘침 0' % W, mo_sheet['scrollW'] <= mo_sheet['innerW'] + 1, mo_sheet)
        pg.evaluate("() => BM.ui.closeSheet()")
        pg.wait_for_timeout(600)

        # ---------- D · 다섯 탭 · 넘침 · CSP ----------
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
        check('%d D 다섯 탭 모두 이동' % W, all(t.endswith(':ok') for t in tabs2), tabs2)
        mo = overflow(pg)
        csp = pg.evaluate('() => window.__csp || []')
        check('%d D 화면 가로 넘침 0 · CSP 위반 0' % W,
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
