"""bm-v1.194.0 검증 — 랠리-휴식 1:2 인터벌 페이스 AI 카드 (390×844 · 320×568)

  로컬:  python3 test/verify-v1194.py
  라이브: python3 test/verify-v1194.py --live

확인하는 것
 A) 버전(sw bm-v1.194.0 · app/push v1.194.0 · racket3d REV 1.194.0 · styles.css?v=20261216-5 ·
    TWA 1.194.0/190) · 배포 js/ai.js 의 intervalGuide·INTERVAL_PACE_STATS·DOI 5편 ·
    js/views/log.js 의 data-fold="interval"·intervalBlock
 B) 컨디션 3 + 약점 풋워크·헤어핀 → 저장하고 AI 분석 → '자세히 보기' 안 인터벌 카드 1장(런지 카드 뒤, 접힘)
    · 데이터 속성 data-interval="cond" · 가드 on · 제목·부제 · 오늘 이렇게 · 가드 안내 줄
    · 펼치면 코치 포인트 4개 · 가드 드릴 2개 · 참고 논문 한 줄 · 본문에 DOI/mmol 없음
 C) 컨디션 7 + 메모 '체력이 딸려요' → data-interval="note" · 가드 없음 · 10초 랠리 → 20초 휴식
    · C·B·A조·동호인 드릴 3개
 D) 강도 9·100분 → data-interval="load" · 가드 on · 휴식 20~30초
 E) 평소 날(컨디션 6·강도 5·45분·메모 없음) → 인터벌 카드 없음
 F) 콘솔 오류 0 · 페이지 예외 0 · 가로 넘침 0
"""
import http.server
import json
import os
import socketserver
import sys
import threading
import urllib.request

from playwright.sync_api import sync_playwright

LIVE = '--live' in sys.argv
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PORT = 9092
OUT = '/workspace/downloads'
EXE = '/workspace/.cache/ms-playwright/chromium_headless_shell-1255/chrome-headless-shell-linux64/chrome-headless-shell'
PREFIX = 'live-1216-194' if LIVE else 'local-1216-194'

if LIVE:
    BASE = 'https://csw42060713-byte.github.io/badminton/?nocache=194'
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
    print(('  OK  ' if ok else '  FAIL ') + name + ((' / ' + str(detail)[:260]) if detail else ''), flush=True)


def fetch(path):
    sep = '&' if '?' in path else '?'
    req = urllib.request.Request(ROOT_URL + path + sep + 'nocache=194',
                                 headers={'User-Agent': 'Mozilla/5.0', 'Cache-Control': 'no-cache'})
    with urllib.request.urlopen(req, timeout=30) as r:
        return r.read().decode('utf-8', 'replace')


sw = fetch('sw.js')
idx = fetch('index.html')
appjs = fetch('app.js')
pushjs = fetch('js/push.js')
r3js = fetch('js/racket3d.js')
aijs = fetch('js/ai.js')
logjs = fetch('js/views/log.js')
readme = fetch('README.md')
twa = json.loads(fetch('twa-manifest.json'))

check('버전 sw.js bm-v1.194.0', "var VERSION = 'bm-v1.194.0'" in sw, '')
check('버전 app.js·push.js v1.194.0',
      "version: 'v1.194.0'" in appjs and "version: 'v1.194.0'" in pushjs, '')
check('버전 racket3d.js REV 1.194.0', "var REV = '1.194.0'" in r3js, '')
check('버전 styles.css?v=20261216-5', 'styles.css?v=20261216-5' in idx, '')
check('버전 TWA 1.194.0(190)',
      twa.get('appVersionName') == '1.194.0' and twa.get('appVersion') == '1.194.0'
      and twa.get('appVersionCode') == 190,
      '%s/%s/%s' % (twa.get('appVersionName'), twa.get('appVersion'), twa.get('appVersionCode')))
check('배포 ai.js 인터벌 가이드·통계·DOI 5편',
      'function intervalGuide' in aijs and 'INTERVAL_PACE_STATS' in aijs and 'intervalTierOf' in aijs
      and 'function intervalBlock' not in aijs
      and '10.1007/s00421-007-0441-8' in aijs and '10.3390/sports11020035' in aijs
      and '10.1002/ejsc.12196' in aijs and '10.3389/fphys.2023.1189688' in aijs
      and '10.1371/journal.pone.0229604' in aijs, '')
check('배포 ai.js 카드 제목·가드 동작',
      '랠리-휴식 1:2 인터벌 페이스' in aijs and '10초 랠리 · 20~30초 휴식' in aijs
      and '세트 사이 5분 · 호흡 회복 확인' in aijs and '멀티피딩 10초 랠리' in aijs, '')
check('배포 log.js data-fold="interval" · intervalBlock',
      'data-fold="interval"' in logjs and 'function intervalBlock' in logjs
      and 'data-interval-guard' in logjs and '인터벌 페이스' in logjs, '')
check('README 에 bm-v1.194.0 기록', 'bm-v1.194.0' in readme, '')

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
    level:'C조', discipline:'복식', region:'서울', club:'나래울', theme:{ theme:'th_def', avatar:'🏸', role:'club' } }));
  rows.push(D.toRow({ id:'rec_y', type:'기록', createdAt:stamp(-1,20,30), date:ymd(-1), nick:'승우', userKey:'demo_me',
    cond:7, intensity:6, minutes:75, done:['스트록','풋워크'], weakness:['헤어핀'], games:[{a:21,b:18}], result:'승',
    note:'어제 저녁 랠리' }));
  localStorage.setItem('bm_rows_v1', JSON.stringify(rows));
  return { rows: rows.length };
}
"""

EXT = ('accounts.google.com', 'gsi', 'tile.openstreetmap', 'google-analytics', 'googletag',
       'jsdelivr', 'fonts.g', 'supabase.co')


def on_console(m):
    if m.type == 'error':
        loc = (getattr(m, 'location', None) or {}).get('url', '') or ''
        if not any(x in loc or x in m.text for x in EXT):
            errors.append('console.error: ' + m.text + (' @ ' + loc if loc else ''))


PROBE = r"""
() => {
  const q = s => document.querySelector(s);
  const txt = el => el ? (el.innerText || el.textContent || '').replace(/\s+/g,' ').trim() : '';
  const card = q('[data-interval]');
  const fold = card ? card.querySelector('details[data-fold="interval"]') : null;
  const body = q('[data-fold="ai-detail"] .fold__body');
  const html = body ? body.innerHTML : '';
  const seg = card ? (card.textContent || '').replace(/\s+/g,' ').trim() : '';
  const lunge = q('[data-lunge]');
  const spill = card ? Array.from(card.querySelectorAll('*'))
    .filter(n => { const r = n.getBoundingClientRect(); return r.width > 0 && (r.right > innerWidth + 1 || r.left < -1); }).length : -1;
  return {
    vw: innerWidth, docW: document.documentElement.scrollWidth,
    ver: (window.BM && BM.app && BM.app.version) || '',
    aiSummary: txt(q('[data-fold="ai-detail"] summary')),
    cardCount: document.querySelectorAll('[data-interval]').length,
    level: card ? card.getAttribute('data-interval') : '',
    guard: card ? card.getAttribute('data-interval-guard') : null,
    title: card ? txt(card.querySelector('.planbox__t')) : '',
    advice: card ? txt(card.querySelector('[data-interval-advice]')) : '',
    guardLine: card ? txt(card.querySelector('[data-interval-guard-line]')) : '',
    foldOpen: fold ? fold.hasAttribute('open') : null,
    foldSummary: fold ? txt(fold.querySelector('summary')) : '',
    body: seg, bullets: card ? card.querySelectorAll('.fold__body ul.bullets li').length : 0,
    src: card ? txt(card.querySelector('.planbox__src')) : '',
    afterLunge: (function () {
      if (!card) return null;
      if (!lunge) return { lunge: false, ok: true };
      return { lunge: true, ok: !!(lunge.compareDocumentPosition(card) & Node.DOCUMENT_POSITION_FOLLOWING) };
    })(),
    hasNums: /DOI|mmol\/L|N\/kg|±|p\s*</.test(seg),
    hasNaN: /undefined|NaN/.test(seg),
    spill: spill,
    panel: card ? (function (r) { return { w: Math.round(r.width), l: Math.round(r.left), r: Math.round(r.right) }; })(card.getBoundingClientRect()) : null
  };
}
"""


def open_log(page):
    page.evaluate("() => BM.app.ctx.go ? BM.app.ctx.go('log') : 0")
    page.wait_for_timeout(400)
    tab = page.query_selector('[data-tab="log"]')
    if tab:
        tab.click()
        page.wait_for_timeout(400)


def fill_and_save(page, tag, weakness=(), pain=(), cond='6', intensity='6', minutes='60', note=''):
    for w in weakness:
        chip = page.query_selector('[data-chipgroup="weakness"] [data-chip="%s"]' % w)
        check('[%s] 약점 칩 %s 있음' % (tag, w), chip is not None)
        if chip:
            chip.click()
            page.wait_for_timeout(160)
    for p in pain:
        chip = page.query_selector('[data-chipgroup="pain"] [data-chip="%s"]' % p)
        check('[%s] 통증 칩 %s 있음' % (tag, p), chip is not None)
        if chip:
            chip.click()
            page.wait_for_timeout(160)
    page.evaluate("""(v) => {
      const m = document.querySelector('[data-field="minutes"]');
      if (m) { m.value = v.minutes; m.dispatchEvent(new Event('input', {bubbles:true})); m.dispatchEvent(new Event('change', {bubbles:true})); }
      const it = document.querySelector('[data-field="intensity"]');
      if (it) { it.value = v.intensity; it.dispatchEvent(new Event('input', {bubbles:true})); }
      const nt = document.querySelector('[data-field="note"]');
      if (nt) { nt.value = v.note; nt.dispatchEvent(new Event('input', {bubbles:true})); }
      const cb = document.querySelector('[data-cond-band][data-cond-val="' + v.cond + '"]');
      if (cb) cb.click();
    }""", {'minutes': minutes, 'intensity': intensity, 'cond': cond, 'note': note})
    page.wait_for_timeout(350)
    save = page.query_selector('[data-act="save-log"]')
    check('[%s] 저장 단추 있음' % tag, save is not None)
    if save:
        save.click()
        page.wait_for_timeout(1700)
    det = page.query_selector('[data-fold="ai-detail"]')
    check('[%s] 자세히 보기 접기 있음' % tag, det is not None)
    if det:
        page.evaluate("() => { const d = document.querySelector('[data-fold=\\\"ai-detail\\\"]'); if (d) d.open = true; }")
        page.wait_for_timeout(300)


def new_page(browser, width, height, seed):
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
    page.wait_for_timeout(700)
    page.evaluate(seed)
    page.reload(wait_until='load')
    page.wait_for_timeout(2100)
    return ctx, page


def run_cond(browser, width, height, tag):
    """컨디션 3 + 약점 풋워크·헤어핀 → cond 카드(가드)"""
    ctx, page = new_page(browser, width, height, SEED)
    open_log(page)
    fill_and_save(page, tag, weakness=('풋워크', '헤어핀'), cond='4', intensity='5', minutes='50')
    info = page.evaluate(PROBE)
    check('[%s] 화면 폭 %d' % (tag, width), info['vw'] == width, info['vw'])
    check('[%s] 앱 버전 v1.194.0' % tag, info['ver'] == 'v1.194.0', info['ver'])
    check('[%s] 인터벌 카드 1장' % tag, info['cardCount'] == 1, info['cardCount'])
    check('[%s] 컨디션 단계(cond)' % tag, info['level'] == 'cond', info['level'])
    check('[%s] 가드 표시' % tag, info['guard'] == 'on', info['guard'])
    check('[%s] 제목·부제' % tag, '랠리-휴식 1:2 인터벌 페이스 · 인터벌 회복 · 약 12분' in (info['title'] or ''), info['title'])
    check('[%s] 오늘 이렇게 한 줄' % tag, '오늘 이렇게 —' in (info['advice'] or '') and '20~30초' in (info['advice'] or ''), (info['advice'] or '')[:140])
    check('[%s] 가드 안내 줄(컨디션 4)' % tag, '컨디션 4' in (info['guardLine'] or '') and '1세트만' in (info['guardLine'] or ''), (info['guardLine'] or '')[:160])
    check('[%s] 접기는 닫힌 채' % tag, info['foldOpen'] is False, info['foldOpen'])
    check('[%s] 접기 요약(가드 페이스)' % tag, '10초 랠리 → 휴식 20~30초' in (info['foldSummary'] or '') and '세트 사이 5분' in (info['foldSummary'] or ''), info['foldSummary'])
    check('[%s] 자세히 보기 요약에 인터벌 페이스' % tag, '인터벌 페이스' in (info['aiSummary'] or ''), info['aiSummary'])
    check('[%s] 런지 카드 뒤' % tag, (info['afterLunge'] or {}).get('ok') is True and (info['afterLunge'] or {}).get('lunge') is True, info['afterLunge'])
    check('[%s] 본문에 DOI·mmol 없음' % tag, info['hasNums'] is False, info['body'][:160])
    check('[%s] undefined/NaN 없음' % tag, info['hasNaN'] is False, '')
    check('[%s] 가로 넘침 0' % tag, info['docW'] <= width + 1, 'docW=%s' % info['docW'])
    check('[%s] 카드 안 삐져나온 요소 0' % tag, info['spill'] == 0, info['spill'])
    check('[%s] 카드가 화면 안' % tag,
          bool(info['panel']) and info['panel']['l'] >= -1 and info['panel']['r'] <= width + 1, info['panel'])

    page.evaluate("""() => {
      const c = document.querySelector('[data-interval]');
      if (c) c.scrollIntoView({block:'center'});
    }""")
    page.wait_for_timeout(400)
    el = page.query_selector('[data-interval]')
    if el:
        el.screenshot(path=os.path.join(OUT, '%s-card-%d.png' % (PREFIX, width)))
    page.evaluate("""() => {
      const d = document.querySelector('[data-fold="interval"]');
      if (d) { d.open = true; d.scrollIntoView({block:'center'}); }
    }""")
    page.wait_for_timeout(500)
    opened = page.evaluate(PROBE)
    body = opened['body']
    check('[%s] ① 랠리 10초·휴식 20초' % tag, '① 랠리 10초 · 휴식 20초' in body, '')
    check('[%s] ③ 다음 세트 랠리 수 20%% 줄이기' % tag, '③ 다음 세트는 랠리 수만 20% 줄이기' in body, '')
    check('[%s] ④ 긴 랠리 다음 3구' % tag, '④ 긴 랠리가 나오면 다음 랠리 첫 2~3구는 깊게 길게' in body, '')
    check('[%s] 가드 드릴 2개' % tag, '10초 랠리 · 20~30초 휴식' in body and '세트 사이 5분 · 호흡 회복 확인' in body, '')
    check('[%s] 강한 드릴 없음' % tag, '4코너 멀티피딩' not in body and '12회 × 3세트' not in body, '')
    src = opened['src'] or ''
    check('[%s] 참고 논문 한 줄' % tag,
          '참고 논문' in src and 'Faude 2007' in src and 'Green 2023' in src and 'Edel 2024' in src and 'Gómez 2020' in src, src)
    check('[%s] 펼친 뒤에도 가로 넘침 0' % tag, opened['docW'] <= width + 1, 'docW=%s' % opened['docW'])
    shot = os.path.join(OUT, '%s-cond-%d.png' % (PREFIX, width))
    page.screenshot(path=shot)
    check('[%s] 캡처' % tag, True, shot)
    ctx.close()


def run_note(browser, width, height, tag):
    """컨디션 7 + 메모 '체력이 딸려요' → note 카드(가드 없음, 10초/20초)"""
    ctx, page = new_page(browser, width, height, SEED)
    open_log(page)
    fill_and_save(page, tag, weakness=('풋워크',), cond='8', intensity='6', minutes='60', note='체력이 딸려요')
    info = page.evaluate(PROBE)
    check('[%s] 인터벌 카드 1장' % tag, info['cardCount'] == 1, info['cardCount'])
    check('[%s] 메모 단계(note)' % tag, info['level'] == 'note', info['level'])
    check('[%s] 가드 없음' % tag, info['guard'] is None, info['guard'])
    check('[%s] 접기 요약(기본 페이스)' % tag, '10초 랠리 → 20초 휴식' in (info['foldSummary'] or '') and '세트 사이 5분' in (info['foldSummary'] or ''), info['foldSummary'])
    check('[%s] 가드 안내 없음' % tag, not info['guardLine'], (info['guardLine'] or '')[:80])
    page.evaluate("""() => {
      const d = document.querySelector('[data-fold="interval"]');
      if (d) { d.open = true; d.scrollIntoView({block:'center'}); }
    }""")
    page.wait_for_timeout(500)
    opened = page.evaluate(PROBE)
    body = opened['body']
    check('[%s] 동호인 드릴 3개' % tag,
          'C·B·A조·동호인 드릴' in body and '멀티피딩 10초 랠리 · 20초 휴식' in body
          and '2세트째 10초 유지' in body and '긴 랠리 다음 3구' in body, '')
    check('[%s] 본문에 DOI·mmol 없음' % tag, opened['hasNums'] is False, '')
    check('[%s] 가로 넘침 0' % tag, opened['docW'] <= width + 1, 'docW=%s' % opened['docW'])
    check('[%s] 카드 안 삐져나온 요소 0' % tag, opened['spill'] == 0, opened['spill'])
    shot = os.path.join(OUT, '%s-note-%d.png' % (PREFIX, width))
    page.screenshot(path=shot)
    check('[%s] 캡처' % tag, True, shot)
    ctx.close()


def run_load(browser, width, height, tag):
    """강도 9·100분 → load 카드(가드)"""
    ctx, page = new_page(browser, width, height, SEED)
    open_log(page)
    fill_and_save(page, tag, weakness=('풋워크',), cond='6', intensity='9', minutes='100')
    info = page.evaluate(PROBE)
    check('[%s] 인터벌 카드 1장' % tag, info['cardCount'] == 1, info['cardCount'])
    check('[%s] 고부하 단계(load)' % tag, info['level'] == 'load', info['level'])
    check('[%s] 가드 표시' % tag, info['guard'] == 'on', info['guard'])
    check('[%s] 가드 안내 줄(강도 9·100분)' % tag,
          '강도 9' in (info['guardLine'] or '') and '100분' in (info['guardLine'] or '') and '1~2세트만' in (info['guardLine'] or ''),
          (info['guardLine'] or '')[:160])
    page.evaluate("""() => {
      const d = document.querySelector('[data-fold="interval"]');
      if (d) { d.open = true; d.scrollIntoView({block:'center'}); }
    }""")
    page.wait_for_timeout(500)
    opened = page.evaluate(PROBE)
    check('[%s] 가드 드릴 2개' % tag, '10초 랠리 · 20~30초 휴식' in opened['body'], '')
    check('[%s] 가로 넘침 0' % tag, opened['docW'] <= width + 1, 'docW=%s' % opened['docW'])
    shot = os.path.join(OUT, '%s-load-%d.png' % (PREFIX, width))
    page.screenshot(path=shot)
    check('[%s] 캡처' % tag, True, shot)
    ctx.close()


def run_off(browser):
    """평소 날 — 인터벌 카드 없음"""
    tag = '390-off'
    ctx, page = new_page(browser, 390, 844, SEED)
    open_log(page)
    fill_and_save(page, tag, weakness=('풋워크',), cond='6', intensity='5', minutes='45', note='가볍게 랠리')
    info = page.evaluate(PROBE)
    check('[%s] 인터벌 카드 없음' % tag, info['cardCount'] == 0, info['cardCount'])
    check('[%s] 자세히 보기 요약에 인터벌 없음' % tag, '인터벌 페이스' not in (info['aiSummary'] or ''), info['aiSummary'])
    check('[%s] 가로 넘침 0' % tag, info['docW'] <= 390 + 1, 'docW=%s' % info['docW'])
    ctx.close()


with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=EXE,
                                args=['--no-sandbox', '--disable-dev-shm-usage', '--disable-gpu'])
    for w, h, tag in ((390, 844, '390'), (320, 568, '320')):
        run_cond(browser, w, h, tag + '-cond')
    run_note(browser, 390, 844, '390-note')
    run_note(browser, 320, 568, '320-note')
    run_load(browser, 390, 844, '390-load')
    run_off(browser)
    browser.close()

check('콘솔 오류 0 · 페이지 예외 0', len(errors) == 0, ' | '.join(errors[:3]))

okN = sum(1 for c in checks if c['ok'])
print('\n%s %d/%d 통과 · 콘솔 오류 %d' % ('라이브' if LIVE else '로컬', okN, len(checks), len(errors)))
for e in errors[:6]:
    print(' ·', e)
with open(os.path.join(OUT, 'verify-1216-194-%s.json' % ('live' if LIVE else 'local')), 'w', encoding='utf8') as f:
    json.dump({'ok': okN, 'total': len(checks), 'checks': checks, 'errors': errors}, f, ensure_ascii=False, indent=1)
if not LIVE:
    httpd.shutdown()
if okN != len(checks):
    raise SystemExit(1)
