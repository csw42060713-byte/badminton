# -*- coding: utf-8 -*-
"""bm-v1.224.0 — 승인된 12/24 점심 동호인 사용성 점검 미리보기 3건 반영 (로컬 · 라이브 공용)

  A) 버전/캐시 키 일치 — sw.js bm-v1.224.0 · app.js/js/push.js v1.224.0 · js/racket3d.js REV 1.224.0
     · styles.css?v=20261224-2 유지(CSS 변경 없음) · twa-manifest 1.224.0(221)
     · live: 서비스워커 캐시 bm-v1.224.0 하나 · activated · controlled
  B) ① 내 커스텀 라켓 › 참 — 에메랄드 윙 중복 노출·중복 결제 방지
     · 처음엔 6종 접힘 [참 12종 모두 보기 · 6종 더 보기 ▾] + 등급 칩(전체12)
     · 펼치면 12칸 · emerald_wing 칸 없음 · wing_tag 한 칸(보유 · 입고 있음) · 윙 참 3칸 그대로
     · 보유한 칸 클릭 시 하트 그대로(중복 결제 없음) · emerald_wing 보유자도 wing_tag 한 칸(보유) ·
       미보유자는 잠김 · 미리보기 ❤ 2
  C) ② 📱 폰 바탕화면으로 설정하기 — 웹 클릭 시 설치 안내 시트: 통합 앱(v2.2 · vc216) 받기(APK_URL) ·
     wp.html 안내 페이지 · 라켓 꾸미기로 돌아가기 → 내 커스텀 라켓 시트 복귀 · 빨간 오류 토스트 없음
  D) ③ MY — 빈 항목 안내 `성별 · 플레이 스타일(공격형·수비형 등) [채우기]` · `12/10 교체` · `🎨 꾸미기`
     · [채우기] → 꾸미기 시트 → 저장하면 안내 사라짐
  E) 가로 넘침 0 · 콘솔 오류 0 · 페이지 예외 0 · CSP 위반 0
  F) 캡처 — {live|local}-1224-224-my · -charm-folded · -charm-expanded · -wallpaper-guide (+320px 짝)

  실행:
    python3 test/verify-v1224.py local
    python3 test/verify-v1224.py live

  · Supabase·구글·타일·광고 요청은 막습니다 → 실DB에 아무것도 쓰지 않습니다.
"""
import functools
import http.server
import json
import os
import socketserver
import sys
import threading
import urllib.request

from playwright.sync_api import sync_playwright

MODE = (sys.argv[1] if len(sys.argv) > 1 else 'local').strip()
IS_LIVE = MODE == 'live'
ROOT = '/workspace/badminton-autofix'
PORT = 9036
OUT = '/workspace/downloads'
PREFIX = 'live-1224-224' if IS_LIVE else 'local-1224-224'
BASE = ('https://csw42060713-byte.github.io/badminton/?nocache=224' if IS_LIVE
        else 'http://127.0.0.1:%d/index.html?nocache=224' % PORT)
REPORT = os.path.join(OUT, 'verify-1224-224-%s.json' % MODE)
os.makedirs(OUT, exist_ok=True)

ANDROID_UA = ('Mozilla/5.0 (Linux; Android 14; SM-S918N) AppleWebKit/537.36 '
              '(KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36')

BAD_HOSTS = ('supabase.co', 'jsdelivr', 'tile.openstreetmap', 'fonts.g', 'google-analytics',
             'googletag', 'pagead2', 'doubleclick', 'accounts.google.com', 'gstatic.com', 'google.com')

APK_URL = 'https://drive.google.com/file/d/1WQqBbuqXJgx0qMvyavTSp_GTlhUBXISL/view?usp=drivesdk'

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
() => {
  localStorage.clear(); sessionStorage.clear();
  localStorage.setItem('bm_backend_v1', JSON.stringify('local'));
  localStorage.setItem('bm_auth_v1', JSON.stringify({ kind:'guest', guest:true, name:'조환비',
    at:new Date().toISOString(), onboardedAt:'2026-11-01 09:00:00',
    profile:{ nick:'조환비', level:'C조', discipline:'복식', region:'경기', club:'나래울',
      onboardedAt:'2026-11-01 09:00:00', theme:{ theme:'th_def', avatar:'🦋' } } }));
  localStorage.setItem('bm_seen_v1', JSON.stringify(true));
  return true;
}
"""


def seed_js(charm='wing_tag', unlocked=('charm:wing_tag',), strung='2026-12-10'):
    return r"""
() => {
  const BM = window.BM, D = BM.domain;
  const sess = BM.auth.session();
  const meKey = BM.auth.meKeyFor(sess);
  const rowsKey = BM.auth.rowsKeyFor(sess);
  const rows = [];
  const push = (o) => rows.push(D.toRow(o));
  push({ id:'pf_me', type:'프로필', createdAt:'2026-12-01 09:00:00', userKey:meKey, nick:'조환비',
    level:'C조', discipline:'복식', region:'경기', club:'나래울',
    theme:{ theme:'th_def', avatar:'🦋', role:'club', style:'',
      gear:{ racket:'아스트록스 88D', string:'BG80', tension:26, strungAt:'%(strung)s', cycleDays:60,
        custom:{ frame:'matte', string:'bg80', grip:'black', stencil:'none', charm:'%(charm)s', effect:'none',
          unlocked:%(unlocked)s } } } });
  push({ id:'mp_me', type:'매칭프로필', createdAt:'2026-12-01 09:01:00', userKey:meKey, nick:'조환비',
    payload:{ region:'경기', level:'C조', discipline:'복식', club:'나래울', gender:'비공개', style:'' } });
  localStorage.setItem(rowsKey, JSON.stringify(rows));
  localStorage.setItem('bm_seen_v1', JSON.stringify(true));
  return { meKey, rowsKey, count: rows.length };
}
""" % {'charm': charm, 'unlocked': json.dumps(list(unlocked)), 'strung': strung}


MY_STATE = r"""
() => {
  const miss = document.querySelector('[data-my-missing]');
  const gear = document.querySelector('[data-region="gear"]');
  const deco = document.querySelector('.gear__deco');
  const fill = document.querySelector('.profile__decofill');
  return {
    missing: BM.views.my.missingOf(BM.app.ctx.store.state),
    missAttr: miss ? miss.getAttribute('data-my-missing') : null,
    missText: miss ? miss.textContent.replace(/\s+/g, ' ').trim() : '',
    fillText: fill ? fill.textContent.trim() : '',
    gearText: gear ? gear.textContent.replace(/\s+/g, ' ').trim() : '',
    decoText: deco ? deco.textContent.replace(/\s+/g, ' ').trim() : '',
    decoAria: deco ? deco.getAttribute('aria-label') : '',
    decoTag: deco ? deco.tagName : ''
  };
}
"""

CHARM_STATE = r"""
() => {
  const g = document.querySelector('#sheet [data-rk-group="charm"]');
  if (!g) return null;
  const cards = Array.from(g.querySelectorAll('.rkparts [data-rk-part]'));
  const more = g.querySelector('.rkparts [data-rk-more]');
  const chips = Array.from(g.querySelectorAll('.rkfilter [data-rk-rarity-filter]')).map(b => b.textContent.replace(/\s+/g, ''));
  const cells = cards.map(b => ({
    key: b.getAttribute('data-rk-part'), id: b.getAttribute('data-rk-id'),
    name: (b.querySelector('.rkpart__n') || {}).textContent || '',
    text: b.textContent.replace(/\s+/g, ' ').trim(),
    on: b.classList.contains('is-on'), lock: b.classList.contains('is-lock')
  }));
  return {
    count: cards.length,
    cells: cells.map(c => [c.id, c.text.slice(0, 40), c.on, c.lock]),
    emerald: cells.filter(c => c.name === '에메랄드 윙'),
    emeraldAny: cells.filter(c => c.key === 'charm:emerald_wing'),
    wingIds: cells.filter(c => c.id && c.id.indexOf('wing') >= 0).map(c => c.id).sort(),
    cobalt: cells.filter(c => c.id === 'cobalt_wing').length,
    crimson: cells.filter(c => c.id === 'crimson_wing').length,
    more: more ? more.textContent.replace(/\s+/g, ' ').trim() : null,
    moreAria: more ? more.getAttribute('aria-expanded') : null,
    chips: chips,
    hearts: BM.app.ctx.store.state.data.hearts.balance
  };
}
"""

GUIDE_STATE = r"""
() => {
  const apk = document.querySelector('#sheet [data-rk-wp-apk]');
  const page = document.querySelector('#sheet [data-rk-wp-page]');
  const back = document.querySelector('#sheet [data-rk-wp-back]');
  const t = document.querySelector('#toast');
  return {
    title: (document.querySelector('#sheet .sheet__head h2') || {}).textContent || '',
    text: ((document.querySelector('#sheet .sheet__body') || {}).textContent || '').replace(/\s+/g, ' ').trim(),
    apkHref: apk ? apk.getAttribute('href') : null,
    apkText: apk ? apk.textContent.trim() : '',
    apkTarget: apk ? apk.getAttribute('target') : '',
    pageHref: page ? page.getAttribute('href') : null,
    pageAbs: page ? page.href : null,
    pageText: page ? page.textContent.trim() : '',
    hasBack: !!back,
    toast: t ? t.textContent.trim() : '',
    toastOn: !!(t && t.classList.contains('is-on'))
  };
}
"""

OVERFLOW = r"""
() => {
  const de = document.documentElement;
  const inScroller = el => {
    for (let n = el.parentElement; n && n !== document.documentElement; n = n.parentElement) {
      const cs = getComputedStyle(n);
      if (cs.overflowX === 'hidden' || cs.overflowX === 'clip') return true;
      if ((cs.overflowX === 'auto' || cs.overflowX === 'scroll') && n.scrollWidth > n.clientWidth + 1) return true;
    }
    return false;
  };
  const over = Array.from(document.querySelectorAll('body *'))
    .filter(el => { const r = el.getBoundingClientRect();
      return r.width > 0 && (r.right > window.innerWidth + 1 || r.left < -1) && !inScroller(el); })
    .slice(0, 6).map(el => (String(el.className) || el.tagName) + ':' + Math.round(el.getBoundingClientRect().right));
  return { scrollW: de.scrollWidth, clientW: de.clientWidth, over: over };
}
"""

checks = []
console_errors = []
page_errors = []
csp_errors = []


def check(name, ok, detail=''):
    checks.append({'name': name, 'ok': bool(ok), 'detail': str(detail)[:900]})
    print(('  OK   ' if ok else '  FAIL ') + name + ((' / ' + str(detail)[:300]) if detail != '' else ''), flush=True)


def new_ctx(browser, W, H):
    ctx = browser.new_context(viewport={'width': W, 'height': H}, device_scale_factor=2,
                              is_mobile=True, has_touch=True, locale='ko-KR', timezone_id='Asia/Seoul',
                              service_workers=('allow' if IS_LIVE else 'block'))
    if IS_LIVE:
        ctx.route('**/*', lambda r: r.abort() if any(x in r.request.url for x in BAD_HOSTS) else r.continue_())
    else:
        ctx.route('**/*', lambda r: r.fulfill(status=204, body='') if any(x in r.request.url for x in BAD_HOSTS) else r.continue_())
    ctx.add_init_script(CSP_HOOK)
    return ctx


def boot(pg, seed=None):
    pg.goto(BASE, wait_until='load')
    pg.evaluate(AUTH)
    pg.reload(wait_until='load')
    pg.wait_for_timeout(300)
    pg.evaluate(seed or seed_js())
    pg.reload(wait_until='load')
    pg.wait_for_function('() => window.BM && BM.app && BM.app.ctx && BM.app.ctx.store.state.ready', timeout=30000)
    pg.wait_for_timeout(900)


def dismiss_overlays(pg):
    try:
        if pg.locator('#letterfly').count():
            pg.wait_for_timeout(900)
            pg.evaluate("() => { try { BM.letterFly.close(); } catch (e) {} }")
            pg.wait_for_timeout(250)
    except Exception:
        pass


def open_charm_tab(pg):
    pg.evaluate("() => { const b = document.querySelector('[data-act=\"racket-sheet\"]'); if (b) b.scrollIntoView({block:'center'}); }")
    pg.wait_for_timeout(250)
    pg.click('[data-act="racket-sheet"]')
    pg.wait_for_selector('#sheet .rk3d__tabs', timeout=15000)
    pg.wait_for_timeout(800)
    pg.evaluate("() => { const b = document.querySelector('#sheet .rk3d__tab[data-rk-slot=\"charm\"]'); if (b) b.click(); }")
    pg.wait_for_timeout(700)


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

        boot(pg)
        dismiss_overlays(pg)

        # ---------- A · 버전/캐시 키 ----------
        ver = pg.evaluate(r"""async () => {
          const q = '?x=224';
          const sw = await (await fetch('sw.js' + q)).text();
          const push = await (await fetch('js/push.js' + q)).text();
          const r3 = await (await fetch('js/racket3d.js' + q)).text();
          const idx = await (await fetch('index.html' + q)).text();
          const css = await (await fetch('styles.css' + q)).text();
          const twa = await (await fetch('twa-manifest.json' + q)).json();
          return {
            sw: (sw.match(/var VERSION = '([^']+)'/) || [])[1],
            app: BM.app.version,
            push: (push.match(/version: '([^']+)'/) || [])[1],
            rev: (r3.match(/var REV = '([^']+)'/) || [])[1],
            styles: idx.match(/styles\.css\?v=[0-9-]+/g) || [],
            twaName: twa.appVersionName, twaCode: twa.appVersionCode, twaVer: twa.appVersion,
            visibleFn: /visibleItems: visibleItems/.test(await (await fetch('js/racketcustom.js' + q)).text()),
            sql107: (await (await fetch('supabase/heart-rpc-v1.221-all.sql' + q)).text()).indexOf('107품목') >= 0
          };
        }""")
        check('%d A sw.js VERSION = bm-v1.224.0' % W, ver.get('sw') == 'bm-v1.224.0', ver.get('sw'))
        check('%d A 앱 · 푸시 · 3D REV = v1.224.0' % W,
              ver.get('app') == 'v1.224.0' and ver.get('push') == 'v1.224.0' and ver.get('rev') == '1.224.0',
              {'app': ver.get('app'), 'push': ver.get('push'), 'rev': ver.get('rev')})
        check('%d A styles.css?v 한 곳 = 20261224-2 (CSS 변경 없음)' % W,
              ver.get('styles') == ['styles.css?v=20261224-2'], ver.get('styles'))
        check('%d A TWA 1.224.0(221) · visibleItems 연결 · heart-rpc 107품목 그대로' % W,
              ver.get('twaName') == '1.224.0' and ver.get('twaCode') == 221 and ver.get('twaVer') == '1.224.0'
              and ver.get('visibleFn') and ver.get('sql107'),
              {'twa': [ver.get('twaName'), ver.get('twaCode')], 'visibleFn': ver.get('visibleFn'), 'sql107': ver.get('sql107')})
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
                if swc.get('keys') == ['bm-v1.224.0'] and swc.get('controlled'):
                    break
            check('%d A 서비스워커 캐시가 bm-v1.224.0 하나 · activated · controlled' % W,
                  swc.get('keys') == ['bm-v1.224.0'] and swc.get('active') and swc.get('controlled'), swc)

        # ================= D · ③ MY 빈 항목 안내 · 12/10 교체 · 🎨 꾸미기 =================
        pg.evaluate("() => { const b = document.querySelector('.tab[data-tab=\"my\"]'); if (b) b.click(); }")
        pg.wait_for_timeout(900)
        st = pg.evaluate(MY_STATE)
        print('  [my] ' + json.dumps({'missing': st['missing'], 'missText': st['missText']}, ensure_ascii=False), flush=True)
        check('%d D MY 빈 항목: 실제로 빈 항목만 [성별, 플레이 스타일] 로 잡힌다' % W,
              st['missing'] == ['성별', '플레이 스타일'], st['missing'])
        check('%d D MY 안내: 실제 빈 항목 모두 나열 + 플레이 스타일 예시 괄호 · \" 등을 채우면\" 없음' % W,
              st['missAttr'] == '성별,플레이 스타일' and '아직 비어 있는 매칭 항목' in st['missText']
              and '성별 · 플레이 스타일(공격형·수비형 등)' in st['missText'] and ' 등을 채우면' not in st['missText'],
              st['missText'])
        check('%d D MY 안내: [채우기] 바로가기 버튼' % W, st['fillText'] == '채우기', st['fillText'])
        check('%d D 내 라켓 · 스트링: 교체일이 \"12/10 교체\" · \" 맴\" 없음' % W,
              '12/10 교체' in st['gearText'] and ' 맴' not in st['gearText'], st['gearText'][:160])
        check('%d D 🎨 단추: 보이는 라벨 \"꾸미기\" + 읽어 주는 이름' % W,
              st['decoText'].endswith('꾸미기') and '라켓 꾸미기' in st['decoAria'],
              [st['decoText'], st['decoAria']])
        ov = pg.evaluate(OVERFLOW)
        check('%d D MY 가로 넘침 0' % W, ov['over'] == [] and ov['scrollW'] <= ov['clientW'] + 1, ov)

        if W == 390:
            pg.evaluate("""() => { const miss = document.querySelector('[data-my-missing]');
                const y = miss.getBoundingClientRect().top + window.scrollY - 62;
                window.scrollTo(0, Math.max(0, y)); }""")
            pg.wait_for_timeout(500)
            shot('my')

        # [채우기] → 꾸미기 시트 → 저장 → 안내 사라짐
        pg.locator('.profile__decofill').first.scroll_into_view_if_needed()
        pg.locator('.profile__decofill').first.click()
        pg.wait_for_timeout(800)
        deco = pg.evaluate("""() => ({ title: (document.querySelector('#sheet .sheet__head h2') || {}).textContent || '',
          fill: !!document.querySelector('#sheet [data-deco-fill]'),
          fillText: ((document.querySelector('#sheet [data-deco-fill]') || {}).textContent || '').replace(/\\s+/g, ' ').trim() })""")
        check('%d D [채우기] → 프로필 꾸미기 시트(빈 항목 카드)가 열린다' % W,
              deco['title'] == '프로필 꾸미기' and deco['fill'] and '플레이 스타일' in deco['fillText'], deco)
        pg.locator('#sheet [data-dfield="style"][data-dval="공격형"]').first.click()
        pg.wait_for_timeout(250)
        pg.locator('#sheet [data-dfield="gender"][data-dval="여성"]').first.click()
        pg.wait_for_timeout(250)
        pg.locator('#sheet [data-act="deco-save"]').first.click()
        pg.wait_for_timeout(900)
        st2 = pg.evaluate(MY_STATE)
        check('%d D 성별·스타일까지 저장하면 빈 항목 안내가 사라진다' % W,
              st2['missing'] == [] and st2['missAttr'] is None and '아직 비어 있는 매칭 항목' not in st2['missText'],
              [st2['missing'], st2['missAttr']])
        if pg.locator('#sheet [data-close]').count():
            pg.locator('#sheet [data-close]').first.click()
            pg.wait_for_timeout(400)

        # ================= B · ① 참 탭 — 에메랄드 윙 한 칸 · 6종 접힘 =================
        open_charm_tab(pg)
        ch = pg.evaluate(CHARM_STATE)
        print('  [charm folded] ' + json.dumps({'count': ch['count'], 'more': ch['more'], 'chips': ch['chips']}, ensure_ascii=False), flush=True)
        check('%d B① 참 탭 처음: 6종 접힘 · [참 12종 모두 보기 · 6종 더 보기 ▾] · aria-expanded=false' % W,
              ch['count'] == 6 and ch['more'] and '참 12종 모두 보기' in ch['more'] and '6종 더 보기' in ch['more']
              and '▾' in ch['more'] and ch['moreAria'] == 'false', [ch['count'], ch['more'], ch['moreAria']])
        check('%d B① 참 탭 등급 칩: 전체12 포함(접힘 전에도 참 12칸 기준)' % W,
              any(c == '전체12' for c in ch['chips']), ch['chips'])
        ov = pg.evaluate(OVERFLOW)
        check('%d B 참 탭 접힘 가로 넘침 0' % W, ov['over'] == [] and ov['scrollW'] <= ov['clientW'] + 1, ov)
        if W == 390:
            pg.evaluate("""() => { const body = document.querySelector('#sheet .sheet__body');
              const grp = body.querySelector('[data-rk-group="charm"]');
              if (grp) { const br = body.getBoundingClientRect(), gr = grp.getBoundingClientRect();
                body.scrollTop = Math.max(0, body.scrollTop + (gr.top - br.top) - 150); } }""")
            pg.wait_for_timeout(450)
            shot('charm-folded')

        pg.evaluate("() => { const b = document.querySelector('#sheet [data-rk-group=\"charm\"] [data-rk-more]'); if (b) b.click(); }")
        pg.wait_for_timeout(800)
        ch2 = pg.evaluate(CHARM_STATE)
        print('  [charm expanded] ' + json.dumps({'count': ch2['count'], 'emerald': [(e['id'], e['text'][:30], e['on'], e['lock']) for e in ch2['emerald']]}, ensure_ascii=False), flush=True)
        check('%d B① 참 탭 펼침: 12칸 · emerald_wing 칸 없음 · 에메랄드 윙(wing_tag) 한 칸' % W,
              ch2['count'] == 12 and len(ch2['emerald']) == 1 and ch2['emerald'][0]['id'] == 'wing_tag'
              and len(ch2['emeraldAny']) == 0, [(c[0], c[1][:16]) for c in ch2['cells']][:14])
        check('%d B① wing_tag 보유자: 그 한 칸이 보유 · 입고 있음 · 미리보기 ❤ 2 아님' % W,
              ch2['emerald'][0]['on'] and not ch2['emerald'][0]['lock'] and '보유' in ch2['emerald'][0]['text']
              and '미리보기' not in ch2['emerald'][0]['text'], ch2['emerald'][0]['text'])
        check('%d B① 윙 참은 wing_tag·cobalt·crimson 3칸 그대로 · [참 접기 · 6종만 보기 ▴]' % W,
              ch2['wingIds'] == ['cobalt_wing', 'crimson_wing', 'wing_tag'] and ch2['cobalt'] == 1 and ch2['crimson'] == 1
              and ch2['more'] and '참 접기' in ch2['more'] and '6종만 보기' in ch2['more'] and ch2['moreAria'] == 'true',
              [ch2['wingIds'], ch2['more']])
        ov = pg.evaluate(OVERFLOW)
        check('%d B 참 탭 펼침 가로 넘침 0' % W, ov['over'] == [] and ov['scrollW'] <= ov['clientW'] + 1, ov)
        if W == 390:
            pg.evaluate("""() => { const b = document.querySelector('#sheet [data-rk-id="wing_tag"]');
                if (b) b.scrollIntoView({ block: 'center' }); }""")
            pg.wait_for_timeout(450)
            shot('charm-expanded')

        # 보유한 wing_tag 칸 클릭: 하트 그대로 · 구매 토스트 없음
        hb = pg.evaluate("() => BM.app.ctx.store.state.data.hearts.balance")
        pg.locator('#sheet [data-rk-id="wing_tag"]').first.scroll_into_view_if_needed()
        pg.locator('#sheet [data-rk-id="wing_tag"]').first.click()
        pg.wait_for_timeout(500)
        ha = pg.evaluate("() => BM.app.ctx.store.state.data.hearts.balance")
        toastTxt = pg.evaluate("() => ((document.querySelector('#toast') || {}).textContent || '').trim()")
        check('%d B① 보유한 에메랄드 윙 칸 클릭: 하트 그대로 · 구매 토스트 없음' % W,
              hb == ha and '열었어요' not in toastTxt and '미리보기' not in toastTxt, [hb, ha, toastTxt])

        # ================= C · ② 폰 바탕화면으로 설정하기 → 설치 안내 시트 =================
        pg.locator('#sheet [data-rk-wallpaper="1"]').first.scroll_into_view_if_needed()
        pg.wait_for_timeout(250)
        pg.locator('#sheet [data-rk-wallpaper="1"]').first.click()
        pg.wait_for_timeout(800)
        gd = pg.evaluate(GUIDE_STATE)
        print('  [guide] ' + json.dumps({k: gd[k] for k in ('title', 'apkHref', 'pageHref', 'toast', 'hasBack')}, ensure_ascii=False), flush=True)
        check('%d C 웹에서 클릭 → \"📱 폰 바탕화면 설정\" 설치 안내 시트가 열린다' % W,
              gd['title'] == '📱 폰 바탕화면 설정' and '셔틀릭스 통합 앱' in gd['text'], gd['title'])
        check('%d C 시트의 「⬇️ 셔틀릭스 통합 앱(v2.2 · vc216) 받기」 링크 = APK_URL · 새 창' % W,
              gd['apkHref'] == APK_URL and '통합 앱(v2.2 · vc216) 받기' in gd['apkText'] and gd['apkTarget'] == '_blank',
              [gd['apkHref'], gd['apkText']])
        check('%d C 시트의 「바탕화면 설정 안내 페이지 열기」 = wp.html' % W,
              gd['pageHref'] == 'wp.html' and gd['pageAbs'].endswith('/wp.html') and '안내' in gd['pageText'],
              [gd['pageHref'], gd['pageAbs']])
        check('%d C 안내 시트가 솔직하게 설명(안드로이드 통합 앱 · 라이브 배경화면 · 다시 누르기)' % W,
              '안드로이드' in gd['text'] and '라이브 배경화면' in gd['text']
              and '📱 폰 바탕화면으로 설정하기' in gd['text'], gd['text'][:220])
        check('%d C 빨간 오류 토스트 없음(시트가 안내)' % W,
              not (gd['toastOn'] and '안드로이드 셔틀릭스 앱을 설치하면' in gd['toast']), [gd['toastOn'], gd['toast']])
        check('%d C 시트에 \"🏸 라켓 꾸미기로 돌아가기\"' % W, gd['hasBack'], gd['hasBack'])
        ov2 = pg.evaluate(OVERFLOW)
        check('%d C 안내 시트 가로 넘침 0' % W, ov2['over'] == [] and ov2['scrollW'] <= ov2['clientW'] + 1, ov2)
        if W == 390:
            pg.wait_for_timeout(2600)   # 앞선 '라켓 색을 바꿨어요' 토스트가 사라진 뒤
            shot('wallpaper-guide')

        pg.locator('#sheet [data-rk-wp-back]').first.click()
        pg.wait_for_timeout(800)
        backTitle = pg.evaluate("() => (document.querySelector('#sheet .sheet__head h2') || {}).textContent || ''")
        check('%d C 돌아가기 → 🏸 내 커스텀 라켓 시트로 복귀' % W, backTitle == '🏸 내 커스텀 라켓', backTitle)

        csp = pg.evaluate("() => window.__csp || []")
        check('%d E CSP 위반 0' % W, len(csp) == 0, csp[:5])
        ctx.close()

    # ---------- 추가 시드: emerald_wing 보유자 · 미보유자 (390×844) ----------
    print('\n===== emerald_wing 보유자 (390×844) =====', flush=True)
    ctx = new_ctx(browser, 390, 844)
    pg = ctx.new_page()
    pg.on('console', lambda m: console_errors.append('emerald console: %s' % m.text)
          if m.type == 'error' and 'ERR_FAILED' not in m.text and 'net::ERR' not in m.text else None)
    pg.on('pageerror', lambda e: page_errors.append('emerald pageerror: %s' % e))
    boot(pg, seed_js(charm='emerald_wing', unlocked=('charm:emerald_wing',)))
    dismiss_overlays(pg)
    pg.evaluate("() => { const b = document.querySelector('.tab[data-tab=\"my\"]'); if (b) b.click(); }")
    pg.wait_for_timeout(800)
    open_charm_tab(pg)
    pg.evaluate("() => { const b = document.querySelector('#sheet [data-rk-group=\"charm\"] [data-rk-more]'); if (b) b.click(); }")
    pg.wait_for_timeout(700)
    ch2 = pg.evaluate(CHARM_STATE)
    check('emerald_wing 보유자: 펼쳐도 12칸 · 한 칸(wing_tag)이 보유 · 입고 있음',
          ch2['count'] == 12 and len(ch2['emerald']) == 1 and ch2['emerald'][0]['id'] == 'wing_tag'
          and ch2['emerald'][0]['on'] and not ch2['emerald'][0]['lock'] and '보유' in ch2['emerald'][0]['text']
          and len(ch2['emeraldAny']) == 0, [(e['id'], e['text'][:24], e['on']) for e in ch2['emerald']])
    collect = pg.evaluate("() => window.__csp || []")
    for v in collect:
        csp_errors.append('emerald ' + str(v))
    ctx.close()

    print('\n===== 미보유 (390×844) =====', flush=True)
    ctx = new_ctx(browser, 390, 844)
    pg = ctx.new_page()
    pg.on('console', lambda m: console_errors.append('blank console: %s' % m.text)
          if m.type == 'error' and 'ERR_FAILED' not in m.text and 'net::ERR' not in m.text else None)
    pg.on('pageerror', lambda e: page_errors.append('blank pageerror: %s' % e))
    boot(pg, seed_js(charm='none', unlocked=()))
    dismiss_overlays(pg)
    pg.evaluate("() => { const b = document.querySelector('.tab[data-tab=\"my\"]'); if (b) b.click(); }")
    pg.wait_for_timeout(800)
    open_charm_tab(pg)
    pg.evaluate("() => { const b = document.querySelector('#sheet [data-rk-group=\"charm\"] [data-rk-more]'); if (b) b.click(); }")
    pg.wait_for_timeout(700)
    ch3 = pg.evaluate(CHARM_STATE)
    check('미보유자: 펼쳐도 12칸 · 에메랄드 윙 한 칸 잠김 · 미리보기 ❤ 2',
          ch3['count'] == 12 and len(ch3['emerald']) == 1 and ch3['emerald'][0]['lock']
          and '미리보기' in ch3['emerald'][0]['text'] and '❤ 2' in ch3['emerald'][0]['text'],
          ch3['emerald'][0]['text'] if ch3['emerald'] else ch3)
    for v in pg.evaluate("() => window.__csp || []"):
        csp_errors.append('blank ' + str(v))
    ctx.close()

    # wp.html 실제 파일 확인
    wp_url = 'https://csw42060713-byte.github.io/badminton/wp.html?x=224' if IS_LIVE else 'http://127.0.0.1:%d/wp.html' % PORT
    try:
        wp = urllib.request.urlopen(wp_url, timeout=15).read().decode('utf-8')
        check('wp.html: 통합 앱 받기 링크·라켓 코드 복사 안내가 실제 파일에 있다',
              '⬇️ 셔틀릭스 통합 앱(v2.2 · vc216) 받기' in wp and '📋 라켓 코드 복사' in wp
              and APK_URL in wp, wp_url)
    except Exception as e:
        check('wp.html 실제 파일 확인', False, str(e))

    browser.close()

if httpd is not None:
    httpd.shutdown()

check('콘솔 오류 0', len(console_errors) == 0, console_errors[:5])
check('페이지 예외 0', len(page_errors) == 0, page_errors[:5])
check('CSP 위반 0 (전체)', len(csp_errors) == 0, csp_errors[:5])

passed = sum(1 for c in checks if c['ok'])
total = len(checks)
print('\n%d/%d 통과 (%s)' % (passed, total, MODE), flush=True)
with open(REPORT, 'w', encoding='utf-8') as f:
    json.dump({'mode': MODE, 'passed': passed, 'total': total, 'checks': checks,
               'console_errors': console_errors, 'page_errors': page_errors, 'csp_errors': csp_errors},
              f, ensure_ascii=False, indent=1)
print('report -> ' + REPORT, flush=True)
sys.exit(0 if passed == total else 1)
