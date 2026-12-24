# -*- coding: utf-8 -*-
"""bm-v1.223.0 — 승인된 미리보기 3벌(12/23 점심·저녁 + 12/24 아침) 한 버전 반영 (로컬 · 라이브 공용)

  A) 버전/캐시 키 일치 — sw.js bm-v1.223.0 · app.js/js/push.js v1.223.0 · js/racket3d.js REV 1.223.0
     · styles.css?v=20261224-2 · twa-manifest 1.223.0(220) · BM.labels 보존
     · live: 서비스워커 캐시 bm-v1.223.0 하나 · activated · controlled
  B) 12/23 점심 ①~③ — 파츠 6종 초과 모든 탭 접기+등급 필터 통일 · 이니셜 각인 예시 범용 · 튜토리얼 용어 칩 15개
  C) 12/23 저녁 ①~④ — 매칭 비활동 배지 '휴식 중' 통일 · 프로필 '내 친구 코드 복사' · 편지지 시트 중복 입력칸 제거 +
     '이번만 편지지 없이 바로 보내기' · 커뮤니티 '경기 후기'·'용품' 작성 틀 + 거르기 '전체' pressed 유지
  D) 12/24 아침 ①~③ — 팔꿈치 통증 전완 부담 드릴 제외·안내 수 일치 · 저장된 처방 과거 약점 제거 ·
     대회 인증 영수증 부제 '오늘의 대회 영수증'
  E) 가로 넘침 0 · 콘솔 오류 0 · 페이지 예외 0 · CSP 위반 0
  F) 캡처 — {live|local}-1224-223-racket-grip · -tutorial-terms · -matching-rest · -letter-compose ·
     -community-guide · -log-drills · -log-care · -share-comp (+320px 짝)

  실행:
    python3 test/verify-v1223.py local
    python3 test/verify-v1223.py live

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
ROOT = '/workspace/badminton-autofix'
PORT = 9035
OUT = '/workspace/downloads'
PREFIX = 'live-1224-223' if IS_LIVE else 'local-1224-223'
BASE = ('https://csw42060713-byte.github.io/badminton/?nocache=223' if IS_LIVE
        else 'http://127.0.0.1:%d/index.html?nocache=223' % PORT)
REPORT = os.path.join(OUT, 'verify-1224-223-%s.json' % MODE)
os.makedirs(OUT, exist_ok=True)

ANDROID_UA = ('Mozilla/5.0 (Linux; Android 14; SM-S918N) AppleWebKit/537.36 '
              '(KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36')

BAD_HOSTS = ('supabase.co', 'jsdelivr', 'tile.openstreetmap', 'fonts.g', 'google-analytics',
             'googletag', 'pagead2', 'doubleclick', 'accounts.google.com', 'gstatic.com', 'google.com')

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

# 종합 시드 — 커스텀 라켓(그립) · 매칭(친구/대화 상대/오래 쉰 사람/최근) · 최근 30일 기록(스매시·리시브)
SEED = r"""
() => {
  const BM = window.BM, D = BM.domain, U = BM.util;
  const sess = BM.auth.session();
  const meKey = BM.auth.meKeyFor(sess);
  const rowsKey = BM.auth.rowsKeyFor(sess);
  const DAY = 86400000;
  const ago = (d, h) => { const x = new Date(Date.now() - d * DAY); return U.ymd(x) + ' ' + U.pad2(h || 10) + ':00:00'; };
  const rows = [];
  const push = (o) => rows.push(D.toRow(o));
  push({ id:'pf_me', type:'프로필', createdAt:'2026-12-01 09:00:00', userKey: meKey, nick:'조환비',
    level:'C조', discipline:'복식', region:'경기', club:'나래울',
    theme:{ theme:'th_def', avatar:'🦋', role:'club',
      gear:{ racket:'아스트록스 88D', string:'BG80', tension:26, strungAt:'2026-12-18', cycleDays:60,
        custom:{ frame:'matte', string:'bg80', grip:'black', stencil:'none', charm:'none', effect:'none', unlocked:[] } } } });
  push({ id:'mp_me', type:'매칭프로필', createdAt: ago(1, 10), userKey: meKey, nick:'조환비',
    payload:{ region:'경기', level:'C조', discipline:'복식', club:'나래울', availability:'주말',
      experience:'1~2년', bio:'주말 저녁 같이 쳐요', avatar:'🦋', gender:'남성' } });
  const person = (key, nick, days, bio) => {
    push({ id:'p_' + key, type:'프로필', createdAt: ago(days, 9), userKey:key, nick:nick,
      level:'C조', discipline:'복식', theme:{ theme:'th_def', avatar:'🏸' } });
    push({ id:'mp_' + key, type:'매칭프로필', createdAt: ago(days, 10), userKey:key, nick:nick,
      payload:{ region:'경기', level:'C조', discipline:'복식', club:'나래울', availability:'주말',
        experience:'1~2년', bio: bio || '같이 쳐요', avatar:'🏸', gender:'남성' } });
  };
  person('u_1223_bus', '셔틀버스', 35, '토요일 오전 좋아해요');
  person('u_1223_net', '네트앞여우', 40, '수비 연습 같이 해요');
  person('u_1223_kok', '콕집사', 50, '셔틀콕 정리 좋아합니다');
  person('u_1223_drive', '드라이브요정', 1, '드라이브 장인');
  push({ id:'fr_bus', type:'친구수락', createdAt: ago(30, 9), userKey: meKey, target:'u_1223_bus', nick:'조환비' });
  push({ id:'c_net', type:'매칭채팅', createdAt: ago(22, 19), userKey:'u_1223_net', target: meKey,
    team:'room_net', nick:'네트앞여우', text:'다음에 또 쳐요!' });
  const rec = (id, date, weak) => push({ id, type:'기록', createdAt: date + ' 20:00:00', date, nick:'조환비', userKey: meKey,
    cond:6, intensity:6, minutes:60, pain:[], weakness: weak, done: weak });
  rec('rec_1218', '2026-12-18', ['스매시']);
  rec('rec_1220', '2026-12-20', ['스매시', '리시브']);
  rec('rec_1222', '2026-12-22', ['리시브']);
  rec('rec_1223', '2026-12-23', ['리시브']);
  localStorage.setItem(rowsKey, JSON.stringify(rows));
  localStorage.setItem('bm_seen_v1', JSON.stringify(true));
  return { meKey, rowsKey, count: rows.length };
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
                              service_workers=('allow' if IS_LIVE else 'block'),
                              user_agent=ANDROID_UA)
    if IS_LIVE:
        ctx.route('**/*', lambda r: r.abort() if any(x in r.request.url for x in BAD_HOSTS) else r.continue_())
    else:
        ctx.route('**/*', lambda r: r.fulfill(status=204, body='') if any(x in r.request.url for x in BAD_HOSTS) else r.continue_())
    ctx.add_init_script(CSP_HOOK)
    return ctx


def boot(pg):
    pg.goto(BASE, wait_until='load')
    pg.evaluate(AUTH)
    pg.reload(wait_until='load')
    pg.wait_for_timeout(300)
    pg.evaluate(SEED)
    pg.reload(wait_until='load')
    pg.wait_for_function('() => window.BM && BM.app && BM.app.ctx && BM.app.ctx.store.state.ready', timeout=25000)
    pg.wait_for_timeout(800)


def dismiss_letter(pg):
    try:
        pg.wait_for_selector('#letterfly', timeout=5000)
        pg.wait_for_timeout(1200)
        pg.evaluate("() => { try { BM.letterFly.close(); } catch (e) {} }")
        pg.wait_for_timeout(300)
    except Exception:
        pass


def click_tab(pg, name):
    pg.evaluate("(t) => { const b = document.querySelector('.tab[data-tab=\"' + t + '\"]'); if (b) b.click(); }", name)
    pg.wait_for_timeout(900)


def scroll_to(pg, selector, block='center'):
    pg.evaluate("""(args) => { const el = document.querySelector(args.sel); if (el) el.scrollIntoView({block: args.block, behavior: 'instant'}); }""",
                {'sel': selector, 'block': block})
    pg.wait_for_timeout(350)


SHEET_STATE = r"""
() => {
  const body = document.querySelector('#sheet .sheet__body');
  const sheet = document.querySelector('#sheet');
  if (!body || !sheet) return null;
  const slot = window.__slot || 'grip';
  const group = body.querySelector('[data-rk-group="' + slot + '"]');
  const cards = (g) => g ? Array.from(g.querySelectorAll('.rkparts [data-rk-part]')) : [];
  const more = (g) => g ? g.querySelector('.rkparts [data-rk-more]') : null;
  const ink = body.querySelector('[data-rk-ink-input]');
  const chips = (g) => g ? Array.from(g.querySelectorAll('.rkfilter [data-rk-rarity-filter]')).map(b => b.textContent.replace(/\s+/g, '')) : [];
  const g = group;
  return {
    slot,
    cards: cards(g).length,
    slots: cards(g).map(c => c.getAttribute('data-rk-slot')),
    rarities: cards(g).map(c => c.getAttribute('data-rk-rarity')),
    more: more(g) ? more(g).textContent.replace(/\s+/g, ' ').trim() : null,
    moreAria: more(g) ? more(g).getAttribute('aria-expanded') : null,
    moreAttr: more(g) ? more(g).getAttribute('data-rk-more') : null,
    chips: chips(g),
    ink: ink ? { placeholder: ink.getAttribute('placeholder'), aria: ink.getAttribute('aria-label') } : null,
    sheetText: sheet.textContent.replace(/\s+/g, ' '),
    inner: [window.innerWidth, window.innerHeight],
    scrollW: document.documentElement.scrollWidth, clientW: document.documentElement.clientWidth
  };
}
"""

PANEL_STATE = r"""
() => {
  const p = document.querySelector('#beginnerPanel');
  if (!p) return null;
  const body = p.querySelector('[data-beg-body]');
  const chips = Array.from(p.querySelectorAll('[data-beg-term]')).map(b => ({ word: b.getAttribute('data-beg-term'), on: b.classList.contains('is-on'), aria: b.getAttribute('aria-expanded') }));
  const def = p.querySelector('[data-beg-def]');
  return {
    tab: (p.querySelector('.bgp__tab.is-on') || {}).textContent || '',
    chipCount: chips.length,
    plain: p.querySelectorAll('.bgx__chip.is-plain').length,
    chips: chips,
    def: def ? { word: def.getAttribute('data-beg-def'), text: def.textContent.replace(/\s+/g, ' ').trim().slice(0, 300) } : null,
    groupOpen: Array.from(p.querySelectorAll('[data-beg-open]')).map(g => g.getAttribute('data-beg-open')),
    hint: (p.querySelector('.bgx__hint') || {}).textContent || '',
    inner: [window.innerWidth, window.innerHeight],
    scrollW: document.documentElement.scrollWidth, clientW: document.documentElement.clientWidth
  };
}
"""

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
        dismiss_letter(pg)

        # ---------- A · 버전/캐시 키 ----------
        ver = pg.evaluate(r"""async () => {
          const q = '?x=223';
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
            labels: idx.indexOf('js/labels.js') >= 0 && sw.indexOf('./js/labels.js') >= 0,
            labelObj: !!(BM.labels && BM.labels.topicOf),
            twaName: twa.appVersionName, twaCode: twa.appVersionCode, twaVer: twa.appVersion,
            cssTopic: css.indexOf('.topicguide {') >= 0,
            cssChip: css.indexOf('.bgx__chip {') >= 0,
            cssEnv: css.indexOf('.env__from {') >= 0,
            cssHint: css.indexOf('.pp__invitehint {') >= 0
          };
        }""")
        check('%d A sw.js VERSION = bm-v1.223.0' % W, ver.get('sw') == 'bm-v1.223.0', ver.get('sw'))
        check('%d A 앱 · 푸시 · 3D REV = v1.223.0' % W,
              ver.get('app') == 'v1.223.0' and ver.get('push') == 'v1.223.0' and ver.get('rev') == '1.223.0',
              {'app': ver.get('app'), 'push': ver.get('push'), 'rev': ver.get('rev')})
        check('%d A styles.css?v 한 곳 = 20261224-2' % W, ver.get('styles') == ['styles.css?v=20261224-2'], ver.get('styles'))
        check('%d A TWA 1.223.0(220) · labels.js 보존 · 새 CSS 4종' % W,
              ver.get('twaName') == '1.223.0' and ver.get('twaCode') == 220 and ver.get('twaVer') == '1.223.0'
              and ver.get('labels') and ver.get('labelObj') and ver.get('cssTopic') and ver.get('cssChip')
              and ver.get('cssEnv') and ver.get('cssHint'),
              {'twa': [ver.get('twaName'), ver.get('twaCode')], 'labels': ver.get('labels'),
               'css': [ver.get('cssTopic'), ver.get('cssChip'), ver.get('cssEnv'), ver.get('cssHint')]})
        if IS_LIVE:
            swc = {}
            for _ in range(6):
                pg.wait_for_timeout(1500)
                swc = pg.evaluate("""async () => {
                  if (!navigator.serviceWorker) return { na: true };
                  const reg = await navigator.serviceWorker.getRegistration();
                  const keys = await caches.keys();
                  return { keys: keys, active: !!(reg && reg.active), controlled: !!navigator.serviceWorker.controller };
                }""")
                if swc.get('keys') == ['bm-v1.223.0'] and swc.get('controlled'):
                    break
            check('%d A 서비스워커 캐시가 bm-v1.223.0 하나 · activated · controlled' % W,
                  swc.get('keys') == ['bm-v1.223.0'] and swc.get('active') and swc.get('controlled'), swc)

        # ================= B · 12/23 점심 ①~③ =================
        click_tab(pg, 'my')
        pg.evaluate("() => { const b = document.querySelector('[data-act=\"racket-sheet\"]'); if (b) b.scrollIntoView({block:'center'}); }")
        pg.wait_for_timeout(250)
        pg.click('[data-act="racket-sheet"]')
        pg.wait_for_selector('#sheet .rk3d__tabs', timeout=12000)
        pg.wait_for_timeout(900)

        def slot_state(slot):
            pg.evaluate("(s) => { window.__slot = s; }", slot)
            return pg.evaluate(SHEET_STATE)

        def click_slot(pg_, slot):
            pg_.evaluate("(s) => { const b = document.querySelector('#sheet .rk3d__tab[data-rk-slot=\"' + s + '\"]'); if (b) b.click(); }", slot)
            pg_.wait_for_timeout(600)

        st = slot_state('frame')
        check('B① 프레임(기준): 6종 접힘 + [프레임 18종 모두 보기 · 12종 더 보기] + 등급 칩',
              st['cards'] == 6 and st['more'] and '프레임 18종 모두 보기' in st['more'] and '12종 더 보기' in st['more']
              and st['moreAria'] == 'false' and any('전체18' == c or '전체' in c for c in st['chips']),
              [st['cards'], st['more'], st['chips']])

        click_slot(pg, 'grip')
        g = slot_state('grip')
        check('B① 그립: 6종 접힘 + [그립 22종 모두 보기 · 16종 더 보기] + 등급 칩(전체22)',
              g['cards'] == 6 and g['moreAttr'] == 'grip' and g['more'] and '그립 22종 모두 보기' in g['more']
              and '16종 더 보기' in g['more'] and g['moreAria'] == 'false'
              and any(c == '전체22' for c in g['chips']), [g['cards'], g['more'], g['chips']])
        check('B② 이니셜 각인 placeholder = "예: AB · ACE · 민턴" · 승우 없음 · aria 유지',
              g['ink'] and g['ink']['placeholder'] == '예: AB · ACE · 민턴'
              and '승우' not in g['sheetText'] and 'SW · ACE' not in g['sheetText']
              and g['ink']['aria'] == '그립에 새길 이니셜 · 최대 6자 · 비워 두면 각인 없음', g['ink'])
        ov = pg.evaluate(OVERFLOW)
        check('%d B 그립 접힘 가로 넘침 0' % W, ov['over'] == [] and ov['scrollW'] <= ov['clientW'] + 1, ov)
        if W == 390:
            pg.evaluate("""() => {
              const body = document.querySelector('#sheet .sheet__body');
              const ink = body.querySelector('[data-rk-ink]');
              if (ink) { const br = body.getBoundingClientRect(), ir = ink.getBoundingClientRect();
                body.scrollTop = Math.max(0, body.scrollTop + (ir.top - br.top) - 247); }
            }""")
            pg.wait_for_timeout(500)
            shot('racket-grip')

        pg.evaluate("() => { const b = document.querySelector('#sheet [data-rk-group=\"grip\"] [data-rk-more]'); if (b) b.click(); }")
        pg.wait_for_timeout(700)
        g2 = slot_state('grip')
        check('B① 그립 펼침: 22종 · [그립 접기 · 6종만 보기]',
              g2['cards'] == 22 and g2['more'] and '그립 접기' in g2['more'] and '6종만 보기' in g2['more']
              and g2['moreAria'] == 'true' and all(s == 'grip' for s in g2['slots']), [g2['cards'], g2['more']])
        pg.evaluate("() => { const b = document.querySelector('#sheet [data-rk-group=\"grip\"] [data-rk-rarity-filter=\"legend\"]'); if (b) b.click(); }")
        pg.wait_for_timeout(700)
        g3 = slot_state('grip')
        check('B① 그립 등급 거르기(레전드): 접힘 초기화 · 레전드만 · 6종 이하라 단추 없음',
              0 < g3['cards'] <= 6 and all(r == 'legend' for r in g3['rarities']) and g3['more'] is None,
              [g3['cards'], g3['more'], g3['rarities']])
        pg.evaluate("() => { const b = document.querySelector('#sheet [data-rk-group=\"grip\"] [data-rk-rarity-filter=\"all\"]'); if (b) b.click(); }")
        pg.wait_for_timeout(700)
        g4 = slot_state('grip')
        check('B① 그립 전체로 되돌리면 다시 6종 접힘', g4['cards'] == 6 and g4['moreAria'] == 'false', [g4['cards'], g4['moreAria']])

        for slot in ['string', 'stencil', 'charm', 'effect']:
            click_slot(pg, slot)
            s = slot_state(slot)
            check('B① %s 탭도 같은 기준: 6종 접힘 + 더 보기 + 등급 칩' % slot,
                  s['cards'] == 6 and s['moreAttr'] == slot and s['moreAria'] == 'false' and len(s['chips']) >= 4,
                  [s['cards'], s['more'], s['chips']])

        pg.evaluate("() => { const c = document.querySelector('#sheet [data-close]'); if (c) c.click(); }")
        pg.wait_for_timeout(500)

        # ---------- B③ tutorial terms ----------
        click_tab(pg, 'log')
        pg.evaluate("() => { const b = document.querySelector('[data-act=\"beginner-open\"]'); if (b) { b.scrollIntoView({block:'center'}); b.click(); } }")
        pg.wait_for_selector('#beginnerPanel [data-beg-body]', timeout=10000)
        pg.wait_for_timeout(600)
        ps = pg.evaluate(PANEL_STATE)
        check('B③ 튜토리얼: 용어 칩 15개 모두 단추 · 누를 수 없는 칩 없음 · 안내 문구',
              ps['tab'] == '튜토리얼' and ps['chipCount'] == 15 and ps['plain'] == 0
              and '용어를 누르면 바로 뜻을 볼 수 있어요' in ps['hint'], [ps['tab'], ps['chipCount'], ps['plain']])
        pg.evaluate("() => { const b = document.querySelector('#beginnerPanel [data-beg-term=\"헤어핀\"]'); if (b) { b.scrollIntoView({block:'center'}); b.click(); } }")
        pg.wait_for_timeout(600)
        ps2 = pg.evaluate(PANEL_STATE)
        check('B③ 헤어핀 누르면 그 묶음 아래 뜻이 펼쳐진다 · 칩 켜짐',
              ps2['def'] and ps2['def']['word'] == '헤어핀' and '네트 바로 앞에서' in ps2['def']['text']
              and ps2['groupOpen'] == ['헤어핀']
              and any(c['word'] == '헤어핀' and c['on'] and c['aria'] == 'true' for c in ps2['chips']), ps2['def'])
        if W == 390:
            pg.evaluate("""() => {
              const body = document.querySelector('#beginnerPanel [data-beg-body]');
              const def = body.querySelector('[data-beg-def]');
              if (def) { const br = body.getBoundingClientRect(), dr = def.getBoundingClientRect();
                body.scrollTop = Math.max(0, body.scrollTop + (dr.top - br.top) - 150); }
            }""")
            pg.wait_for_timeout(400)
            shot('tutorial-terms')
        pg.evaluate("() => { const b = document.querySelector('#beginnerPanel [data-beg-term=\"헤어핀\"]'); if (b) b.click(); }")
        pg.wait_for_timeout(500)
        ps3 = pg.evaluate(PANEL_STATE)
        pg.evaluate("() => { const b = document.querySelector('#beginnerPanel [data-beg-term=\"전술\"]'); if (b) { b.scrollIntoView({block:'center'}); b.click(); } }")
        pg.wait_for_timeout(500)
        ps4 = pg.evaluate(PANEL_STATE)
        check('B③ 다시 누르면 접힘 · 사전에 없는 "전술"은 덧풀이',
              ps3['def'] is None and ps3['groupOpen'] == [] and ps4['def'] and ps4['def']['word'] == '전술'
              and '경기 운영 방법' in ps4['def']['text'], [ps3['def'], ps4['def']])
        ov = pg.evaluate(OVERFLOW)
        check('%d B 튜토리얼 패널 가로 넘침 0' % W, ov['over'] == [] and ov['scrollW'] <= ov['clientW'] + 1, ov)
        pg.evaluate("() => { const b = document.querySelector('#beginnerPanel [data-beg-close]'); if (b) b.click(); }")
        pg.wait_for_timeout(500)

        # ================= C · 12/23 저녁 ①~④ =================
        click_tab(pg, 'matching')
        rec = pg.evaluate(r"""() => {
          const root = document.querySelector('[data-view="matching"]');
          const cards = Array.from(root.querySelectorAll('.pcard')).map(c => ({
            key: c.getAttribute('data-player'),
            pills: Array.from(c.querySelectorAll('.pcard__name .pill')).map(x => ({ cls: x.className, text: x.textContent.trim(), title: x.getAttribute('title') || '' }))
          }));
          return { cards, hasOld: root.innerText.indexOf('오래전') >= 0,
            restN: root.querySelectorAll('.pill--rest').length, quietN: root.querySelectorAll('.pill--quiet').length,
            recGroup: (root.querySelector('[data-rec-group="kept"]') || {}).textContent || '' };
        }""")
        bus = [c for c in rec['cards'] if c['key'] == 'u_1223_bus']
        net = [c for c in rec['cards'] if c['key'] == 'u_1223_net']
        check('C① 기본 추천: 셔틀버스·네트앞여우 모두 휴식 중 배지(pill--rest) · 오래전 0 · pill--quiet 0',
              bool(bus) and bool(net)
              and any('pill--rest' in x['cls'] and x['text'] == '휴식 중' for x in bus[0]['pills'])
              and any('pill--rest' in x['cls'] and x['text'] == '휴식 중' for x in net[0]['pills'])
              and any('pill--keep' in x['cls'] and x['text'] == '대화 중' for x in net[0]['pills'])
              and not any(x['text'] == '오래전' for x in bus[0]['pills'] + net[0]['pills'])
              and (not rec['hasOld']) and rec['quietN'] == 0 and rec['restN'] == 2,
              [(c['key'], c['pills']) for c in rec['cards']])
        check('C① 남은 이유 말풍선: 친구·대화 중이라 함께 보여요',
              any('친구·대화 중이라 함께 보여요' in x['title'] for x in (bus[0]['pills'] if bus else []))
              and any('친구·대화 중이라 함께 보여요' in x['title'] for x in (net[0]['pills'] if net else [])),
              [x['title'] for x in (bus[0]['pills'] if bus else [])])
        ov = pg.evaluate(OVERFLOW)
        check('%d C 매칭 기본 추천 가로 넘침 0' % W, ov['over'] == [] and ov['scrollW'] <= ov['clientW'] + 1, ov)
        if W == 390:
            scroll_to(pg, '[data-rec-group="kept"]', 'start')
            pg.evaluate("() => window.scrollBy(0, -90)")
            pg.wait_for_timeout(300)
            shot('matching-rest')

        pg.evaluate("() => { const b = document.querySelector('[data-act=\"show-all\"]'); if (b) b.click(); }")
        pg.wait_for_timeout(900)
        allst = pg.evaluate(r"""() => {
          const root = document.querySelector('[data-view="matching"]');
          const kok = root.querySelector('.pcard[data-player="u_1223_kok"]');
          return { kok: !!kok, restN: root.querySelectorAll('.pill--rest').length,
            kokPills: kok ? Array.from(kok.querySelectorAll('.pcard__name .pill')).map(x => x.textContent.trim() + '|' + (x.getAttribute('title') || '')) : [],
            note: (root.querySelector('[data-rest-note]') || {}).textContent || '',
            hasOld: root.innerText.indexOf('오래전') >= 0 };
        }""")
        check('C① 전체 선수 보기: 콕집사 휴식 중 · 오래전 0 · 안내에 휴식 중',
              allst['kok'] and any(p.startswith('휴식 중|') for p in allst['kokPills']) and not allst['hasOld']
              and '휴식 중' in allst['note'] and allst['restN'] == 3, allst)

        scroll_to(pg, '.pcard[data-player="u_1223_kok"]')
        pg.click('.pcard[data-player="u_1223_kok"]')
        pg.wait_for_selector('#sheet .pp', timeout=8000)
        pg.wait_for_timeout(500)
        prof = pg.evaluate(r"""() => {
          const pp = document.querySelector('#sheet .pp');
          const inv = pp.querySelector('.pp__invite');
          const hint = pp.querySelector('[data-invite-hint]');
          const note = pp.querySelector('[data-note]');
          const cnt = pp.querySelector('[data-note-count]');
          const send = pp.querySelector('[data-send-request]');
          const hr = hint ? hint.getBoundingClientRect() : null;
          return {
            pills: Array.from(pp.querySelectorAll('.pp__pills .pill')).map(x => x.textContent.trim() + '|' + x.className),
            hasOld: pp.innerText.indexOf('오래전') >= 0,
            invText: inv ? inv.textContent.trim() : '', invAria: inv ? inv.getAttribute('aria-label') : '',
            invTitle: inv ? inv.getAttribute('title') : '', invCode: inv ? inv.getAttribute('data-code-copy') : '',
            hint: hint ? hint.textContent.replace(/\s+/g, ' ').trim() : '',
            hintInView: hr ? (hr.left >= 0 && hr.right <= window.innerWidth + 1) : false,
            noteVal: note ? note.value : null, noteMax: note ? note.getAttribute('maxlength') : null,
            cnt: cnt ? cnt.textContent.trim() : '', sendText: send ? send.textContent.trim() : '',
            sendDisabled: send ? !!send.disabled : null
          };
        }""")
        check('C① 프로필 모달: 콕집사도 휴식 중 · 오래전 없음',
              any(x.startswith('휴식 중|') and 'pill--rest' in x for x in prof['pills']) and not prof['hasOld'], prof['pills'])
        check('C② 프로필: "내 친구 코드 복사" · 옛 "친구 코드 초대" 없음 · aria/title 설명 · 아래 한 줄',
              prof['invText'] == '내 친구 코드 복사' and '복사해서 콕집사님에게 보내면 친구로 추가할 수 있어요' in prof['invAria']
              and '복사해서 콕집사님에게 보내면 친구로 추가할 수 있어요' in prof['invTitle'] and '#' in prof['invCode']
              and '복사한 코드를 콕집사님에게 보내면 서로 친구로 연결돼요' in prof['hint'] and prof['hintInView'],
              [prof['invText'], prof['invAria'], prof['hint']])
        check('C③ 프로필에 한마디 입력칸 하나 (maxlength 60 · 0 / 60자 · 요청 보내기)',
              prof['noteMax'] == '60' and prof['cnt'] == '0 / 60자' and prof['sendDisabled'] is False
              and prof['sendText'] == '요청 보내기', prof)
        if W == 390:
            try:
                pg.click('#sheet .pp__invite')
                pg.wait_for_timeout(500)
                toast = pg.evaluate("() => (document.getElementById('toast') || {}).textContent || ''")
                check('C② [내 친구 코드 복사] 누르면 실제로 복사 토스트(내 코드 포함)', '친구 코드를 복사했어요' in toast and '#' in toast, toast)
                pg.wait_for_timeout(3200)
            except Exception as e:  # noqa
                check('C② [내 친구 코드 복사] 누르면 실제로 복사 토스트(내 코드 포함)', False, str(e))
        pg.evaluate("""() => { const body = document.querySelector('#sheet .sheet__body'); if (body) body.scrollTop = body.scrollHeight; }""")
        pg.wait_for_timeout(400)

        NOTE = '토요일 오전 어떠세요?'
        pg.fill('#sheet [data-note]', NOTE)
        pg.wait_for_timeout(300)
        pg.click('#sheet [data-send-request]')
        pg.wait_for_timeout(800)
        comp = pg.evaluate(r"""() => {
          const sheet = document.querySelector('#sheet');
          const env = sheet ? sheet.querySelector('.env') : null;
          return {
            title: sheet && sheet.querySelector('.sheet__head h2') ? sheet.querySelector('.sheet__head h2').textContent.trim() : '',
            hasEnv: !!env, envNote: env && env.querySelector('[data-env-note]') ? env.querySelector('[data-env-note]').textContent.trim() : '',
            inputs: sheet ? sheet.querySelectorAll('input[type="text"]').length : -1,
            notes: sheet ? sheet.querySelectorAll('[data-note]').length : -1,
            counts: sheet ? sheet.querySelectorAll('[data-note-count]').length : -1,
            fromLine: sheet && sheet.querySelector('[data-env-from]') ? sheet.querySelector('[data-env-from]').textContent.replace(/\s+/g, ' ').trim() : '',
            editBtn: !!(sheet && sheet.querySelector('[data-letter-editnote]')),
            sendText: sheet && sheet.querySelector('[data-letter-send]') ? sheet.querySelector('[data-letter-send]').textContent.trim() : '',
            offText: sheet && sheet.querySelector('[data-letter-off]') ? sheet.querySelector('[data-letter-off]').textContent.trim() : '',
            offHint: sheet && sheet.querySelector('[data-letter-offhint]') ? sheet.querySelector('[data-letter-offhint]').textContent.trim() : '',
            text: sheet ? sheet.innerText.replace(/\s+/g, ' ').trim() : ''
          };
        }""")
        check('C③ 편지지 시트: 봉투에 적어 둔 한마디 · 중복 60자 입력칸 없음 · 프로필 안내 + [한마디 고치기]',
              comp['title'] == '편지지로 요청 보내기' and comp['hasEnv'] and comp['envNote'] == NOTE
              and comp['inputs'] == 0 and comp['notes'] == 0 and comp['counts'] == 0
              and '프로필에서 적은 한마디를 그대로 담았어요' in comp['fromLine'] and comp['editBtn'], comp)
        check('C③ "이번만 편지지 없이 바로 보내기" · 전역 끄기 문구 없음 · 안내 한 줄',
              comp['offText'] == '이번만 편지지 없이 바로 보내기' and '편지지 형식 끄기' not in comp['text']
              and '편지지 형식 설정은 그대로 두고' in comp['offHint'], [comp['offText'], comp['offHint']])
        ov = pg.evaluate(OVERFLOW)
        check('%d C 편지지 시트 가로 넘침 0' % W, ov['over'] == [] and ov['scrollW'] <= ov['clientW'] + 1, ov)
        if W == 390:
            pg.evaluate("""() => { const body = document.querySelector('#sheet .sheet__body'); if (body) body.scrollTop = 0; }""")
            pg.wait_for_timeout(300)
            shot('letter-compose')

        pg.click('#sheet [data-letter-editnote]')
        pg.wait_for_timeout(700)
        back = pg.evaluate(r"""() => {
          const pp = document.querySelector('#sheet .pp');
          const inp = pp ? pp.querySelector('[data-note]') : null;
          return { prof: !!pp, val: inp ? inp.value : null, send: !!(pp && pp.querySelector('[data-send-request]')) };
        }""")
        check('C③ [한마디 고치기]: 프로필로 돌아가고 적어 둔 한마디 그대로',
              back['prof'] and back['val'] == NOTE and back['send'], back)
        pg.evaluate("""() => { const body = document.querySelector('#sheet .sheet__body'); if (body) body.scrollTop = body.scrollHeight; }""")
        pg.wait_for_timeout(300)
        pg.click('#sheet [data-send-request]')
        pg.wait_for_timeout(700)
        before = pg.evaluate("() => ({ letter: BM.app.ctx.store.state.prefs.letter })")
        pg.click('#sheet [data-letter-off]')
        pg.wait_for_timeout(900)
        sent = pg.evaluate(r"""() => {
          const st = BM.app.ctx.store.state;
          const me = BM.auth.meKeyFor(BM.auth.session());
          const req = (st.data.requests || []).filter(r => r.userKey === me && r.target === 'u_1223_kok')[0] || {};
          return { sheet: !!document.querySelector('#sheet.is-on'), letter: st.prefs.letter,
            status: req.status || '', note: (req.payload && req.payload.note) || '',
            toast: (document.getElementById('toast') || {}).textContent || '' };
        }""")
        check('C③ [이번만 바로 보내기]: 요청 전송(대기) · 한마디 포함 · 전역 prefs.letter 그대로 true',
              sent['sheet'] is False and sent['status'] == '대기' and sent['note'] == NOTE
              and sent['letter'] is True and before['letter'] is True, sent)
        check('C③ 토스트: 편지지 없이 요청을 보냈어요', '편지지 없이 요청을 보냈어요' in sent['toast'], sent['toast'])

        # ---------- C④ community ----------
        click_tab(pg, 'community')
        pg.click('[data-topicpick-toggle]')
        pg.wait_for_timeout(300)
        pg.click('[data-topics] [data-topic="후기"]')
        pg.wait_for_timeout(800)
        st2 = pg.evaluate(r"""() => {
          const root = document.querySelector('[data-view="community"]');
          const bar = root.querySelector('[data-topicfilterbar]');
          const chips = bar ? Array.from(bar.querySelectorAll('.chip')).map(b => ({
            tag: b.getAttribute('data-topicfilter'), on: b.classList.contains('is-on'), pressed: b.getAttribute('aria-pressed') })) : [];
          const guide = root.querySelector('[data-topicguide]');
          const h = guide ? guide.getBoundingClientRect() : null;
          return { topic: BM.app.ctx.store.state.ui.composerTopic, guide: guide ? guide.getAttribute('data-topicguide') : null,
            guideText: guide ? guide.textContent.replace(/\s+/g, ' ').trim() : '',
            guideInView: h ? (h.left >= 0 && h.right <= window.innerWidth + 1) : false,
            chips, mismatch: chips.filter(c => c.on !== (c.pressed === 'true')).length,
            barTag: bar ? bar.getAttribute('data-tag') : null };
        }""")
        check('C④ 분류 후기: 경기 후기 작성 틀 · 거르기 "전체" is-on · aria-pressed=true (불일치 0)',
              st2['topic'] == '후기' and st2['guide'] == '후기' and '경기 후기 틀' in st2['guideText']
              and '결과 승·패' in st2['guideText'] and '예: 오늘 C조 21:18 승' in st2['guideText'] and st2['guideInView']
              and st2['barTag'] == '전체' and any(c['tag'] == '전체' and c['on'] and c['pressed'] == 'true' for c in st2['chips'])
              and st2['mismatch'] == 0 and sum(1 for c in st2['chips'] if c['on']) == 1, st2)
        ov = pg.evaluate(OVERFLOW)
        check('%d C 커뮤니티 가로 넘침 0' % W, ov['over'] == [] and ov['scrollW'] <= ov['clientW'] + 1, ov)
        if W == 390:
            pg.evaluate("() => { const card = document.querySelector('[data-view=\"community\"] .card--composer'); if (card) card.scrollIntoView({block:'start'}); window.scrollBy(0, -70); }")
            pg.wait_for_timeout(350)
            shot('community-guide')
        pg.click('[data-topicpick-toggle]')
        pg.wait_for_timeout(300)
        pg.click('[data-topics] [data-topic="용품"]')
        pg.wait_for_timeout(800)
        st3 = pg.evaluate(r"""() => {
          const root = document.querySelector('[data-view="community"]');
          const bar = root.querySelector('[data-topicfilterbar]');
          const chips = bar ? Array.from(bar.querySelectorAll('.chip')).map(b => ({
            tag: b.getAttribute('data-topicfilter'), on: b.classList.contains('is-on'), pressed: b.getAttribute('aria-pressed') })) : [];
          const guide = root.querySelector('[data-topicguide]');
          return { topic: BM.app.ctx.store.state.ui.composerTopic,
            guide: guide ? guide.getAttribute('data-topicguide') : null,
            guideText: guide ? guide.textContent.replace(/\s+/g, ' ').trim() : '',
            chips, mismatch: chips.filter(c => c.on !== (c.pressed === 'true')).length, barTag: bar ? bar.getAttribute('data-tag') : null };
        }""")
        check('C④ 분류 용품: 용품 후기 틀 · 거르기 전체 pressed 유지',
              st3['topic'] == '용품' and st3['guide'] == '용품' and '용품 후기 틀' in st3['guideText']
              and '종류 라켓·스트링·그립' in st3['guideText'] and st3['barTag'] == '전체' and st3['mismatch'] == 0
              and any(c['tag'] == '전체' and c['on'] and c['pressed'] == 'true' for c in st3['chips']), st3)
        pg.click('[data-topicpick-toggle]')
        pg.wait_for_timeout(300)
        pg.click('[data-topics] [data-topic="후기"]')
        pg.wait_for_timeout(700)
        pg.click('[data-topicfilterbar] [data-topicfilter="후기"]')
        pg.wait_for_timeout(600)
        pg.click('[data-topicpick-toggle]')
        pg.wait_for_timeout(300)
        pg.click('[data-topics] [data-topic="용품"]')
        pg.wait_for_timeout(700)
        keep = pg.evaluate(r"""() => {
          const root = document.querySelector('[data-view="community"]');
          const bar = root.querySelector('[data-topicfilterbar]');
          const chips = Array.from(bar.querySelectorAll('.chip')).map(b => ({ tag: b.getAttribute('data-topicfilter'), on: b.classList.contains('is-on'), pressed: b.getAttribute('aria-pressed') }));
          return { barTag: bar.getAttribute('data-tag'), on: chips.filter(c => c.on).map(c => c.tag), mismatch: chips.filter(c => c.on !== (c.pressed === 'true')).length };
        }""")
        check('C④ 거르기를 "후기"로 둔 채 작성 분류를 바꿔도 거르기는 후기 하나만 눌림',
              keep['barTag'] == '후기' and keep['on'] == ['후기'] and keep['mismatch'] == 0, keep)
        pg.click('[data-topicfilterbar] [data-topicfilter="전체"]')
        pg.wait_for_timeout(500)

        # ================= D · 12/24 아침 ①~③ =================
        click_tab(pg, 'log')
        pg.wait_for_selector('[data-cond-band="normal"]', timeout=10000)
        el = pg.locator('[data-cond-band="normal"]').first
        el.scroll_into_view_if_needed()
        el.click()
        pg.wait_for_timeout(200)
        for nm in ('팔꿈치', '헤어핀'):
            c = pg.locator('[data-chip="%s"]' % nm).first
            c.scroll_into_view_if_needed()
            c.click()
            pg.wait_for_timeout(200)
        save = pg.locator('[data-act="save-log"], [data-form="log"] button[type="submit"]').first
        save.scroll_into_view_if_needed()
        save.click()
        pg.wait_for_function('() => !!document.querySelector("[data-region=\\"analysis\\"] .drills--core li")', timeout=15000)
        pg.wait_for_timeout(900)
        card = pg.evaluate(r"""() => {
          const card = document.querySelector('[data-region="analysis"]');
          const drills = Array.from(card.querySelectorAll('.drills--core li .drill__top strong')).map(e => e.textContent.trim());
          const swap = card.querySelector('[data-drill-swap]');
          return { swapNote: swap ? swap.textContent.replace(/\s+/g, ' ').trim() : '', drills,
            cardText: card.textContent.replace(/\s+/g, ' ').trim() };
        }""")
        names = ' | '.join(card['drills'])
        bad = ('리시브', '리프트', '킬', '푸시', '손목', '스매시', '드라이브', '클리어', '스윙')
        check('D① 추천 드릴 3개 · 팔꿈치 안내 · 리시브 반응 훈련 빠짐 · 전완 부담 낱말 없음 · 안내 2개',
              len(card['drills']) == 3 and '팔꿈치 통증이 있어' in card['swapNote']
              and '리시브 반응 훈련' not in names and '리시브 반응 훈련' not in card['cardText']
              and all(k not in dn for dn in card['drills'] for k in bad)
              and '부담이 큰 드릴 2개를 빼고' in card['swapNote'], [card['drills'], card['swapNote']])
        ov = pg.evaluate(OVERFLOW)
        check('%d D 일지 가로 넘침 0' % W, ov['over'] == [] and ov['scrollW'] <= ov['clientW'] + 1, ov)
        if W == 390:
            pg.wait_for_timeout(2600)
            pg.evaluate("""() => { const s = document.querySelector('[data-region="analysis"] [data-drill-swap]');
                if (s) s.scrollIntoView({ block: 'start' }); window.scrollBy(0, -150); }""")
            pg.wait_for_timeout(500)
            shot('log-drills')

        row = pg.locator('.logrow[data-record]').first
        row.scroll_into_view_if_needed()
        row.click()
        pg.wait_for_selector('#sheet .sheet__body', timeout=10000)
        pg.wait_for_timeout(700)
        dt = pg.evaluate(r"""() => {
          const sheet = document.querySelector('#sheet');
          const body = sheet.querySelector('.sheet__body') || sheet;
          const care = body.querySelector('.care');
          const cols = care ? Array.from(care.querySelectorAll('.care__col')).map(c => ({
            head: (c.querySelector('h4') || {}).textContent || '',
            items: Array.from(c.querySelectorAll('li')).map(li => li.textContent.replace(/\s+/g, ' ').trim()) })) : [];
          const heads = Array.from(body.querySelectorAll('.sec-title')).map(h => h.textContent.trim());
          return { hasCare: !!care, cols, secTitles: heads, text: body.textContent.replace(/\s+/g, ' ').trim() };
        }""")
        rehab = ' | '.join([it for c in dt['cols'] if c['head'] == '회복' for it in c['items']])
        stretch = ' | '.join([it for c in dt['cols'] if c['head'] == '스트레칭' for it in c['items']])
        check('D② 일지 상세 저장된 처방: 팔꿈치 처방 유지 · 점프 최고점 스매시·허리 보호·어깨 브레이크 없음',
              dt['hasCare'] and '저장된 처방' in dt['secTitles']
              and '테니스 엘보 밴드' in rehab and '점프 최고점 스매시' not in rehab and '스매시 타점 점검' not in rehab
              and '손목 굽히기 스트레칭' in stretch and '허리 보호' not in stretch and '어깨 브레이크' not in stretch
              and '점프 최고점 스매시' not in dt['text'] and '허리 보호 — 뒤로 젖히는' not in dt['text'],
              {'rehab': rehab[:200], 'stretch': stretch[:200]})
        if W == 390:
            pg.evaluate("() => { const c = document.querySelector('#sheet .care'); if (c) c.scrollIntoView({ block: 'center' }); }")
            pg.wait_for_timeout(400)
            shot('log-care')

        pg.locator('#sheet [data-act="share-card"]').first.click()
        pg.wait_for_function('() => !!document.querySelector("[data-sc-mode=\\"comp\\"]")', timeout=10000)
        pg.wait_for_timeout(600)
        pg.locator('#sheet [data-sc-mode="comp"]').first.click()
        pg.wait_for_timeout(700)
        sc = pg.evaluate(r"""() => {
          const sheet = document.querySelector('#sheet') || document;
          const designs = Array.from(sheet.querySelectorAll('[data-sc-design]')).map(b => ({
            id: b.getAttribute('data-sc-design'), name: (b.querySelector('b') || {}).textContent || '',
            note: (b.querySelector('span') || {}).textContent || '' }));
          return { designs, text: (sheet.querySelector('.sheet__body') || sheet).textContent.replace(/\s+/g, ' ').trim() };
        }""")
        rc = [d for d in sc['designs'] if d['id'] == 'receipt']
        check('D③ 대회 인증 탭: 영수증 디자인 부제 = "오늘의 대회 영수증" · 오늘의 민턴 영수증 없음',
              rc and rc[0]['note'] == '오늘의 대회 영수증' and '오늘의 민턴 영수증' not in sc['text'], rc)
        check('D③ 다른 디자인 부제 그대로 (매거진)',
              any(d['id'] == 'magazine' and d['note'] == '사진 꽉 차게 · 큰 숫자' for d in sc['designs']),
              [(d['id'], d['note']) for d in sc['designs']])
        if W == 390:
            pg.evaluate("() => { const b = document.querySelector('[data-sc-design=\"receipt\"]'); if (b) b.scrollIntoView({ block: 'center' }); }")
            pg.wait_for_timeout(400)
            shot('share-comp')
        pg.locator('#sheet [data-sc-mode="today"]').first.click()
        pg.wait_for_timeout(500)
        sc2 = pg.evaluate(r"""() => {
          const sheet = document.querySelector('#sheet') || document;
          return Array.from(sheet.querySelectorAll('[data-sc-design]')).map(b => ({
            id: b.getAttribute('data-sc-design'), note: (b.querySelector('span') || {}).textContent || '' }));
        }""")
        rc2 = [d for d in sc2 if d['id'] == 'receipt']
        check('D③ 오늘 운동 탭: 영수증 부제는 "오늘의 민턴 영수증" 그대로',
              rc2 and rc2[0]['note'] == '오늘의 민턴 영수증', rc2)
        ov2 = pg.evaluate(OVERFLOW)
        check('%d D 공유 카드 시트 가로 넘침 0' % W, ov2['over'] == [] and ov2['scrollW'] <= ov2['clientW'] + 1, ov2)

        csp = pg.evaluate("() => window.__csp || []")
        check('%d E CSP 위반 0' % W, len(csp) == 0, csp[:5])
        ctx.close()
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
