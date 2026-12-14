"""bm-v1.183.0 검증 — 체육관 검색 0건 빈 상태 일원화 · 검색어·필터 풀기 한곳 · 수익화 회귀 (390×844 · 320×568)

  로컬:  python3 test/verify-1214-0900.py
  라이브: python3 test/verify-1214-0900.py --live

확인하는 것
 A) 버전(sw bm-v1.183.0 · app/push v1.183.0 · racket3d REV 1.183.0 · TWA 1.183.0/179)
 B) 체육관 지도 — 검색 결과 0건이면 ① 후보 상자는 접히고 ② 이유 한 줄 + [검색·필터 초기화]는 목록 한곳에만
    · [검색·필터 초기화]를 누르면 검색칸이 비고 목록이 돌아온다(안내 토스트)
    · 검색칸 × 버튼은 검색어만 지우고 보던 권역은 그대로
 C) 수익화 1순위 회귀 — openHeartSheet(출석·광고) · MY 하트 지갑 · 라켓 해금 시트가 겹침·잘림·클릭 무반응 없이
 D) 콘솔 오류 0 · 페이지 예외 0 · 가로 넘침 0
"""
import http.server
import json
import os
import socketserver
import sys
import threading

from playwright.sync_api import sync_playwright

LIVE = '--live' in sys.argv
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PORT = 9087
OUT = '/workspace/downloads'
EXE = '/workspace/tmp/chrome159/chrome-headless-shell-linux64/chrome-headless-shell'
PREFIX = 'live-1214-am' if LIVE else 'local-1214-am'

if LIVE:
    BASE = 'https://csw42060713-byte.github.io/badminton/?nocache=1183'
    ROOT_URL = 'https://csw42060713-byte.github.io/badminton/'
else:
    BASE = 'http://127.0.0.1:%d/index.html' % PORT
    ROOT_URL = 'http://127.0.0.1:%d/' % PORT
    handler = http.server.SimpleHTTPRequestHandler
    handler.log_message = lambda *a, **k: None
    socketserver.TCPServer.allow_reuse_address = True
    httpd = socketserver.TCPServer(('127.0.0.1', PORT),
                                   lambda *a, **k: http.server.SimpleHTTPRequestHandler(*a, directory=ROOT, **k))
    threading.Thread(target=httpd.serve_forever, daemon=True).start()

errors = []
checks = []


def check(name, ok, detail=''):
    checks.append({'name': name, 'ok': bool(ok), 'detail': str(detail)[:600]})
    print(('  OK  ' if ok else '  FAIL ') + name + ((' / ' + str(detail)[:240]) if detail else ''), flush=True)


def fetch(path):
    import urllib.request
    sep = '&' if '?' in path else '?'
    req = urllib.request.Request(ROOT_URL + path + sep + 'nocache=1183',
                                 headers={'User-Agent': 'Mozilla/5.0', 'Cache-Control': 'no-cache'})
    with urllib.request.urlopen(req, timeout=30) as r:
        return r.read().decode('utf-8', 'replace')


sw = fetch('sw.js')
idx = fetch('index.html')
appjs = fetch('app.js')
pushjs = fetch('js/push.js')
r3js = fetch('js/racket3d.js')
gymsjs = fetch('js/views/gyms.js')
twa = json.loads(fetch('twa-manifest.json'))

check('버전 sw.js bm-v1.183.0', "var VERSION = 'bm-v1.183.0'" in sw, '')
check('버전 app.js·push.js v1.183.0',
      "version: 'v1.183.0'" in appjs and "version: 'v1.183.0'" in pushjs, '')
check('버전 racket3d.js REV 1.183.0', "var REV = '1.183.0'" in r3js, '')
check('버전 styles.css?v=20261213-4 (CSS 변경 없음)', 'styles.css?v=20261213-4' in idx, '')
check('버전 TWA 1.183.0(179)',
      twa.get('appVersionName') == '1.183.0' and twa.get('appVersion') == '1.183.0'
      and twa.get('appVersionCode') == 179,
      '%s/%s/%s' % (twa.get('appVersionName'), twa.get('appVersion'), twa.get('appVersionCode')))
check('배포 gyms.js — clearSearchFilters 한 함수 · 후보 상자 빈 안내 없음',
      gymsjs.count('function clearSearchFilters(') == 1 and 'gymsug__none' not in gymsjs, '')

AUTH = r"""
() => {
  localStorage.clear(); sessionStorage.clear();
  localStorage.setItem('bm_backend_v1', JSON.stringify('local'));
  localStorage.setItem('bm_seen_v1', JSON.stringify(true));
  localStorage.setItem('bm_auth_v1', JSON.stringify({ kind:'guest', guest:true, name:'승우', at:new Date().toISOString(),
    onboardedAt:'2026-11-01 09:00:00',
    profile:{ nick:'승우', level:'C조', discipline:'복식', region:'서울', club:'나래울', onboardedAt:'2026-11-01 09:00:00' } }));
  return true;
}
"""

SEED = r"""
() => {
  const D = BM.domain;
  const now = new Date();
  const p2 = n => String(n).padStart(2,'0');
  const ymd = off => { const d = new Date(now.getTime() + off*86400000);
    return d.getFullYear()+'-'+p2(d.getMonth()+1)+'-'+p2(d.getDate()); };
  const stamp = (off, h, m) => ymd(off) + ' ' + p2(h) + ':' + p2(m||0) + ':00';
  const rows = [];
  rows.push(D.toRow({ id:'pf_me', type:'프로필', createdAt:'2026-11-01 09:00:00', nick:'승우', userKey:'demo_me',
    level:'C조', discipline:'복식', region:'서울', club:'나래울',
    theme:{ theme:'th_def', avatar:'🏸', role:'club',
      gear:{ racket:'아크세이버 11', string:'BG65', tension:26, strungAt: ymd(-9), cycleDays:60, memo:'',
             custom:{ body:'power77', frame:'forest', string:'lime', grip:'mintcushion', stencil:'emerald_crest',
                       charm:'wing_tag', effect:'none',
                       unlocked:['body:power77','frame:forest','string:lime','grip:mintcushion',
                                 'stencil:emerald_crest','charm:wing_tag'] } } } }));
  rows.push(D.toRow({ id:'rec_y', type:'기록', createdAt:stamp(-1,20,30), date:ymd(-1), nick:'승우', userKey:'demo_me',
    cond:7, intensity:6, minutes:75, done:['스트록','풋워크'], weakness:['헤어핀'], games:[{a:21,b:18}],
    result:'승', note:'어제 저녁 랠리' }));
  /* 후기에만 남은 체육관 — 검색어에 맞으면 후보 상자가 예전처럼 후기를 보여 줘야 한다 */
  rows.push(D.toRow({ id:'rv_1', type:'소셜', createdAt:stamp(-2,19,0), nick:'지호', userKey:'u_jh',
    text:'🏟️ 올림픽공원 배드민턴장\n코트가 넓고 조명이 밝아요', plan:{ topic:'체육관 후기', gym:{ name:'올림픽공원 배드민턴장', floor:'좋아요' } } }));
  localStorage.setItem('bm_rows_v1', JSON.stringify(rows));
  return { rows: rows.length };
}
"""

PROBE_GYM = r"""
() => {
  const q = s => document.querySelector(s);
  const qa = s => Array.from(document.querySelectorAll(s));
  const txt = el => el ? (el.innerText || el.textContent || '').replace(/\s+/g,' ').trim() : '';
  const page = q('#gympage');
  const list = q('[data-gymlist]');
  const box = q('[data-gym-search]');
  const pageTxt = page ? (page.innerText || '') : '';
  const resetBtns = qa('[data-gym-reset]');
  const emptyBoxes = qa('[data-gymlist] .empty');
  return {
    vw: innerWidth, docW: document.documentElement.scrollWidth,
    ver: (window.BM && BM.app && BM.app.version) || '',
    open: !!page,
    value: box ? box.value : null,
    cards: qa('[data-gymlist] [data-gym-card]').length,
    sugNone: qa('.gymsug__none').length,
    sugBox: qa('[data-gymsuggest] .gymsug').length,
    sugReview: qa('[data-gym-review-pick]').length,
    noneOnce: (pageTxt.match(/검색 결과가 없어요/g) || []).length,
    emptyStateOnce: (pageTxt.match(/찾은 체육관이 없어요/g) || []).length,
    resetCount: resetBtns.length,
    resetText: resetBtns.length ? txt(resetBtns[0]) : '',
    emptyBlocks: emptyBoxes.length,
    listText: txt(list).slice(0, 160),
    regionOn: qa('[data-gym-region][aria-pressed="true"]').map(n => n.getAttribute('data-gym-region')),
    sortText: txt(q('[data-gymlist-sort]')),
    toast: txt(q('#toast'))
  };
}
"""

PROBE_SHEET = r"""
() => {
  const q = s => document.querySelector(s);
  const qa = s => Array.from(document.querySelectorAll(s));
  const txt = el => el ? (el.innerText || el.textContent || '').replace(/\s+/g,' ').trim() : '';
  const sheet = q('#sheet');
  const rect = el => el ? el.getBoundingClientRect() : null;
  const rows = qa('#sheet .charge__row');
  const btn = q('#sheet [data-charge="continue"]') || q('#sheet [data-charge="my"]') || q('#sheet [data-charge="ad-fill"]');
  const br = rect(btn);
  const sr = sheet ? sheet.getBoundingClientRect() : null;
  return {
    vw: innerWidth, docW: document.documentElement.scrollWidth,
    sheet: !!sheet,
    title: txt(q('#sheet h2, #sheet .sheet__title')),
    text: txt(sheet).slice(0, 260),
    rows: rows.length,
    rowHeights: rows.map(n => Math.round(n.getBoundingClientRect().height)),
    checkin: !!q('#sheet [data-charge="checkin"]'),
    ad: !!q('#sheet [data-charge="ad"]'),
    adLeft: txt(q('#sheet [data-ad-left]')),
    free: txt(q('#sheet [data-free]')),
    hint: txt(q('#sheet [data-hint]')),
    meter: !!q('#sheet .chargemeter'),
    mainBtn: txt(btn),
    mainBtnVisible: br ? (br.top >= -1 && br.bottom <= innerHeight + 1 && br.width > 40) : false,
    sheetFits: sr ? (sr.left >= -1 && sr.right <= innerWidth + 1) : false,
    spill: sheet ? Array.from(sheet.querySelectorAll('*'))
      .filter(n => n.getBoundingClientRect().right > innerWidth + 1).length : -1,
    balance: (BM.app.ctx.store.state.data.hearts || {}).balance
  };
}
"""

PROBE_MY = r"""
() => {
  const q = s => document.querySelector(s);
  const qa = s => Array.from(document.querySelectorAll(s));
  const txt = el => el ? (el.innerText || el.textContent || '').replace(/\s+/g,' ').trim() : '';
  const card = q('[data-region="heart"]');
  const acts = qa('[data-region="heart"] [data-act]');
  return {
    vw: innerWidth, docW: document.documentElement.scrollWidth,
    card: !!card,
    chip: txt(q('[data-region="heart"] .heartchip')),
    acts: acts.map(n => n.getAttribute('data-act')),
    actHeights: acts.map(n => Math.round(n.getBoundingClientRect().height)),
    adLeft: txt(q('[data-region="heart"] [data-ad-left-t]')),
    bumped: txt(q('[data-region="heart"] .heartstats')),
    spill: card ? Array.from(card.querySelectorAll('*'))
      .filter(n => n.getBoundingClientRect().right > innerWidth + 1).length : -1,
    balance: (BM.app.ctx.store.state.data.hearts || {}).balance
  };
}
"""

PROBE_RK = r"""
() => {
  const q = s => document.querySelector(s);
  const qa = s => Array.from(document.querySelectorAll(s));
  const txt = el => el ? (el.innerText || el.textContent || '').replace(/\s+/g,' ').trim() : '';
  const sheet = q('#sheet');
  const sr = sheet ? sheet.getBoundingClientRect() : null;
  return {
    vw: innerWidth, docW: document.documentElement.scrollWidth,
    sheet: !!sheet,
    title: txt(q('#sheet h2, #sheet .sheet__title')),
    tabs: qa('#sheet [data-rk-slot]').length,
    parts: qa('#sheet [data-rk-part]').length,
    fits: sr ? (sr.left >= -1 && sr.right <= innerWidth + 1) : false,
    spill: sheet ? Array.from(sheet.querySelectorAll('*'))
      .filter(n => n.getBoundingClientRect().right > innerWidth + 1).length : -1,
    forest: txt(sheet).indexOf('포레스트') >= 0,
    emerald: txt(sheet).indexOf('에메랄드 크레스트') >= 0
  };
}
"""

EXT = ('accounts.google.com', 'gsi', 'tile.openstreetmap', 'google-analytics', 'googletag',
       'jsdelivr', 'fonts.g', 'supabase.co')


def on_console(m):
    if m.type == 'error':
        loc = getattr(m, 'location', None) or {}
        loc = loc.get('url', '') if isinstance(loc, dict) else ''
        if not any(x in loc or x in m.text for x in EXT):
            errors.append('console.error: ' + m.text + (' @ ' + loc if loc else ''))


def new_page(browser, width, height):
    ctx = browser.new_context(viewport={'width': width, 'height': height},
                              device_scale_factor=2 if width == 390 else 1,
                              is_mobile=True, has_touch=True, locale='ko-KR', service_workers='block')
    ctx.route('**/*', lambda rt: rt.abort() if any(x in rt.request.url for x in EXT) else rt.continue_())
    page = ctx.new_page()
    page.on('console', on_console)
    page.on('pageerror', lambda e: errors.append('pageerror: ' + str(e)))
    page.goto(BASE, wait_until='load')
    page.evaluate(AUTH)
    page.reload(wait_until='load')
    page.wait_for_timeout(600)
    page.evaluate(SEED)
    page.reload(wait_until='load')
    page.wait_for_timeout(2200)
    return ctx, page


def run_size(browser, width, height, tag):
    ctx, page = new_page(browser, width, height)

    # ---------- B. 체육관 지도 — 검색 0건 한 겹 ----------
    page.evaluate("() => { BM.views.gyms.open(BM.app.ctx); }")
    page.wait_for_timeout(1200)
    check('[%s] 체육관 지도가 열린다' % tag, page.query_selector('#gympage') is not None)

    box = page.query_selector('[data-gym-search]')
    box.click()
    box.fill('없는체육관zzz')
    page.wait_for_timeout(700)
    info = page.evaluate(PROBE_GYM)
    print(json.dumps({k: v for k, v in info.items() if k != 'listText'}, ensure_ascii=False)[:900], flush=True)

    check('[%s] 검색 결과 0건 — 후보 상자 빈 안내 0' % tag, info['sugNone'] == 0, info['sugNone'])
    check('[%s] 검색 결과 0건 — 후보 상자 자체가 접힘' % tag, info['sugBox'] == 0, info['sugBox'])
    check('[%s] 이유 한 줄은 한 번만' % tag, info['noneOnce'] == 1, info['noneOnce'])
    check('[%s] 목록 빈 상태도 한 번만' % tag, info['emptyBlocks'] <= 1, info['emptyBlocks'])
    check('[%s] [검색·필터 초기화] 단추 1개' % tag,
          info['resetCount'] == 1 and info['resetText'] == '검색·필터 초기화',
          '%s / %s' % (info['resetCount'], info['resetText']))
    check('[%s] 카드 0장' % tag, info['cards'] == 0, info['cards'])
    check('[%s] 검색칸 글자는 그대로' % tag, info['value'] == '없는체육관zzz', info['value'])
    check('[%s] 가로 넘침 0 (0건 화면)' % tag, info['docW'] <= width + 1, 'docW=%d' % info['docW'])
    if width == 390:
        page.evaluate("() => { const n = document.querySelector('[data-gymlist]'); if (n) n.scrollIntoView({block:'center'}); }")
        page.wait_for_timeout(400)
        shot = os.path.join(OUT, ('%s-gyms-empty-390.png' % PREFIX))
        page.screenshot(path=shot)
        check('[%s] 캡처' % tag, True, shot)

    # 초기화 단추 → 검색칸이 비고 목록이 돌아온다
    page.click('[data-gym-reset]')
    page.wait_for_timeout(900)
    after = page.evaluate(PROBE_GYM)
    check('[%s] 초기화 — 검색칸이 빈다' % tag, after['value'] == '', after['value'])
    check('[%s] 초기화 — 목록이 돌아온다' % tag, after['cards'] >= 1 and '곳' in (after['sortText'] or ''),
          '%s / %s' % (after['cards'], after['sortText']))
    check('[%s] 초기화 — 빈 상태·단추 사라짐' % tag, after['resetCount'] == 0 and after['emptyBlocks'] == 0,
          '%s / %s' % (after['resetCount'], after['emptyBlocks']))
    check('[%s] 초기화 — 안내 토스트' % tag, '검색·필터를 풀었어요' in (after['toast'] or ''), after['toast'])
    check('[%s] 초기화 — 가로 넘침 0' % tag, after['docW'] <= width + 1, 'docW=%d' % after['docW'])

    # × 버튼은 검색어만 — 고른 권역은 그대로
    page.click('[data-gym-region="gg"]')
    page.wait_for_timeout(700)
    reg = page.evaluate(PROBE_GYM)
    check('[%s] 권역 경기·인천 선택' % tag, reg['regionOn'] == ['gg'], reg['regionOn'])
    box = page.query_selector('[data-gym-search]')
    box.click()
    box.fill('없는체육관zzz')
    page.wait_for_timeout(700)
    zero = page.evaluate(PROBE_GYM)
    check('[%s] 권역+검색 0건도 한 겹' % tag, zero['noneOnce'] == 1 and zero['sugNone'] == 0 and zero['resetCount'] == 1,
          '%s/%s/%s' % (zero['noneOnce'], zero['sugNone'], zero['resetCount']))
    page.evaluate("() => { const b = document.querySelector('.gymsearch__x'); if (b) b.click(); }")
    page.wait_for_timeout(800)
    cleared = page.evaluate(PROBE_GYM)
    check('[%s] × 버튼 — 검색어가 빈다' % tag, cleared['value'] == '', cleared['value'])
    check('[%s] × 버튼 — 권역 경기·인천은 그대로' % tag, cleared['regionOn'] == ['gg'], cleared['regionOn'])
    check('[%s] × 버튼 — 권역 목록이 다시 나온다' % tag,
          cleared['cards'] >= 1 and cleared['resetCount'] == 0 and bool(cleared['sortText']),
          '%s / %s' % (cleared['cards'], cleared['sortText']))
    if width == 390:
        page.screenshot(path=os.path.join(OUT, ('%s-gyms-region-390.png' % PREFIX)))
    page.evaluate("() => { const b = document.querySelector('#gympage [data-gym-close]'); if (b) b.click(); }")
    page.wait_for_timeout(700)

    # ---------- C. 수익화 — 하트 충전 시트 ----------
    before = page.evaluate("() => (BM.app.ctx.store.state.data.hearts || {}).balance")
    page.evaluate("() => { BM.ads.openHeartSheet(BM.app.ctx, { need: 2 }); }")
    page.wait_for_timeout(800)
    sh = page.evaluate(PROBE_SHEET)
    print(json.dumps({k: v for k, v in sh.items() if k != 'text'}, ensure_ascii=False)[:900], flush=True)
    check('[%s] 하트 시트가 열린다' % tag, sh['sheet'] and sh['rows'] == 2, '%s/%s' % (sh['sheet'], sh['rows']))
    check('[%s] 출석·광고 행이 있다' % tag, sh['checkin'] and sh['ad'], '%s/%s' % (sh['checkin'], sh['ad']))
    check('[%s] 남은 횟수·무료 하트·안내 줄' % tag,
          ('남' in (sh['adLeft'] or '')) and bool(sh['free']) and bool(sh['hint']),
          '%s | %s | %s' % (sh['adLeft'], (sh['free'] or '')[:40], (sh['hint'] or '')[:40]))
    check('[%s] 하트 게이지' % tag, sh['meter'] is True, sh['meter'])
    check('[%s] 버튼 높이 44px 이상' % tag, all(h >= 44 for h in sh['rowHeights']), sh['rowHeights'])
    check('[%s] 시트가 화면 안에 (겹침·잘림 없음)' % tag, sh['sheetFits'] and sh['spill'] == 0,
          'fits=%s spill=%s' % (sh['sheetFits'], sh['spill']))
    check('[%s] 주요 단추가 화면에 보인다' % tag, sh['mainBtnVisible'], sh['mainBtn'])
    check('[%s] 가로 넘침 0 (시트)' % tag, sh['docW'] <= width + 1, sh['docW'])
    if width == 390:
        shot = os.path.join(OUT, ('%s-heart-390.png' % PREFIX))
        page.screenshot(path=shot)
        check('[%s] 캡처(하트 시트)' % tag, True, shot)

    # 출석 체크가 실제로 잔액을 올린다 (오늘 이미 했으면 안내만)
    ci = page.query_selector('#sheet [data-charge="checkin"]')
    disabled = ci.get_attribute('disabled') if ci else None
    page.evaluate("() => { const b = document.querySelector('#sheet [data-charge=\"checkin\"]'); if (b && !b.disabled) b.click(); }")
    page.wait_for_timeout(1500)
    mid = page.evaluate("() => ({ bal: (BM.app.ctx.store.state.data.hearts || {}).balance, txt: (document.querySelector('#sheet') || {}).innerText || '' })")
    if disabled is None:
        check('[%s] 출석 체크로 하트 +1' % tag, mid['bal'] == before + 1, '%s → %s' % (before, mid['bal']))
    else:
        check('[%s] 출석 체크는 오늘 완료 상태(잔액 그대로)' % tag, mid['bal'] == before, '%s → %s' % (before, mid['bal']))
    page.evaluate("() => { BM.ui.closeSheet(); }")
    page.wait_for_timeout(600)

    # ---------- C. MY 하트 지갑 ----------
    tab = page.query_selector('[data-tab="my"]')
    if tab:
        tab.click()
    else:
        page.evaluate("() => { BM.app.ctx.go ? BM.app.ctx.go('my') : 0; }")
    page.wait_for_timeout(1400)
    my = page.evaluate(PROBE_MY)
    check('[%s] MY 하트 카드가 있다' % tag, my['card'] is True, my['card'])
    check('[%s] MY 지갑 — 출석·광고 단추' % tag,
          'checkin' in my['acts'] and 'ad' in my['acts'], my['acts'])
    check('[%s] MY 지갑 — 단추 높이 44px 이상' % tag, all(h >= 44 for h in my['actHeights']), my['actHeights'])
    check('[%s] MY 지갑 — 남은 광고 줄' % tag, '남' in (my['adLeft'] or ''), my['adLeft'])
    check('[%s] MY 지갑 — 가로 넘침·잘림 0' % tag, my['docW'] <= width + 1 and my['spill'] == 0,
          'docW=%d spill=%s' % (my['docW'], my['spill']))
    check('[%s] MY 지갑 — 잔액이 시트와 같다' % tag, my['balance'] == mid['bal'], '%s / %s' % (my['balance'], mid['bal']))
    if width == 390:
        page.evaluate("() => { const c = document.querySelector('[data-region=\"heart\"]'); if (c) c.scrollIntoView({block:'center'}); }")
        page.wait_for_timeout(400)
        page.screenshot(path=os.path.join(OUT, ('%s-my-wallet-390.png' % PREFIX)))

    # ---------- C. 라켓 해금 시트 ----------
    page.evaluate("() => { BM.racketcustom.openSheet(BM.app.ctx); }")
    page.wait_for_timeout(1600)
    rk = page.evaluate(PROBE_RK)
    check('[%s] 라켓 시트가 열린다' % tag, rk['sheet'] is True, rk['sheet'])
    check('[%s] 라켓 파츠 칸이 그려진다' % tag, rk['parts'] >= 20, rk['parts'])
    check('[%s] 라켓 시트 — 겹침·잘림 0' % tag, rk['fits'] and rk['spill'] == 0,
          'fits=%s spill=%s' % (rk['fits'], rk['spill']))
    check('[%s] 라켓 시트 — 가로 넘침 0' % tag, rk['docW'] <= width + 1, rk['docW'])
    if width == 390:
        page.screenshot(path=os.path.join(OUT, ('%s-racket-390.png' % PREFIX)))
    page.evaluate("() => { BM.ui.closeSheet(); }")
    page.wait_for_timeout(500)

    # ---------- D. 콘솔·예외 ----------
    ctx.close()


with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=EXE,
                                args=['--no-sandbox', '--disable-dev-shm-usage', '--disable-gpu',
                                      '--autoplay-policy=no-user-gesture-required'])
    for w, h, tag in ((390, 844, '390'), (320, 568, '320')):
        run_size(browser, w, h, tag)
    browser.close()

check('콘솔 오류 0 · 페이지 예외 0', len(errors) == 0, ' | '.join(errors[:3]))

okN = sum(1 for c in checks if c['ok'])
print('\n%s %d/%d 통과 · 콘솔 오류 %d' % ('라이브' if LIVE else '로컬', okN, len(checks), len(errors)))
for e in errors[:6]:
    print(' ·', e)
with open(os.path.join(OUT, 'verify-1214-v1183-%s.json' % ('live' if LIVE else 'local')), 'w', encoding='utf8') as f:
    json.dump({'ok': okN, 'total': len(checks), 'checks': checks, 'errors': errors}, f, ensure_ascii=False, indent=1)
if not LIVE:
    httpd.shutdown()
if okN != len(checks):
    raise SystemExit(1)
