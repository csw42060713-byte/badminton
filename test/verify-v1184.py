"""bm-v1.184.0 검증 — 전위 런지 착지 · 무릎/발목 부상 예방 AI 카드 (390×844 · 320×568)

  로컬:  python3 test/verify-v1184.py
  라이브: python3 test/verify-v1184.py --live

확인하는 것
 A) 버전(sw bm-v1.184.0 · app/push v1.184.0 · racket3d REV 1.184.0 · styles.css?v=20261214-1 ·
    TWA 1.184.0/180) · 배포 js/ai.js 의 lungeGuide·LUNGE_BRAKE·DOI 3편 · js/views/log.js 의 data-fold="lunge"
 B) 일지 & AI — 약점 '런지' → 저장하고 AI 분석 → '자세히 보기' 요약 '런지 착지' · 카드 1장(접힘, 스플릿 카드 뒤)
    · 접기: 코치 포인트 4개 · C·D조·동호인 드릴 3개 · 참고 논문 세 편 · 본문에 N/kg·DOI 없음
 C) 지난 일지 무릎 통증 3회 → 가드 카드(보폭 70%·뒤꿈치 롤링·2단 복귀), 오늘 발목 통증 → 하체 드릴 쉼 카드
 D) 콘솔 오류 0 · 페이지 예외 0 · 가로 넘침 0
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
PORT = 9091
OUT = '/workspace/downloads'
EXE = '/workspace/tmp/chrome159/chrome-headless-shell-linux64/chrome-headless-shell'
PREFIX = 'live-v1184' if LIVE else 'local-v1184'

if LIVE:
    BASE = 'https://csw42060713-byte.github.io/badminton/?nocache=184'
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
    req = urllib.request.Request(ROOT_URL + path + sep + 'nocache=184',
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
twa = json.loads(fetch('twa-manifest.json'))

check('버전 sw.js bm-v1.184.0', "var VERSION = 'bm-v1.184.0'" in sw, '')
check('버전 app.js·push.js v1.184.0',
      "version: 'v1.184.0'" in appjs and "version: 'v1.184.0'" in pushjs, '')
check('버전 racket3d.js REV 1.184.0', "var REV = '1.184.0'" in r3js, '')
check('버전 styles.css?v=20261214-1', 'styles.css?v=20261214-1' in idx, '')
check('버전 TWA 1.184.0(180)',
      twa.get('appVersionName') == '1.184.0' and twa.get('appVersion') == '1.184.0'
      and twa.get('appVersionCode') == 180,
      '%s/%s/%s' % (twa.get('appVersionName'), twa.get('appVersion'), twa.get('appVersionCode')))
check('배포 ai.js 런지 가이드·통계·DOI 3편',
      'function lungeGuide' in aijs and 'LUNGE_BRAKE_STATS' in aijs and 'lungeTierOf' in aijs
      and '10.7717/peerj.10300' in aijs and '10.1155/2017/5397656' in aijs
      and '10.1080/14763141.2020.1749720' in aijs, '')
check('배포 ai.js 카드 제목·가드 동작',
      '전위 런지 착지' in aijs and '보폭 70% 런지 착지' in aijs and '뒤꿈치 롤링 감속' in aijs
      and '2단계 리커버리' in aijs, '')
check('배포 log.js data-fold="lunge" · lungeBlock',
      'data-fold="lunge"' in logjs and 'lungeBlock' in logjs and 'data-lunge-guard' in logjs, '')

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
      gear:{ racket:'아크세이버 11', string:'BG65', tension:26,
             strungAt: ymd(-9), cycleDays:60, memo:'',
             custom:{ body:'power77', frame:'matte', string:'lime', grip:'black', stencil:'none', charm:'none',
                       effect:'none', unlocked:['body:power77','frame:matte','string:lime','grip:black','stencil:none','charm:none','effect:none'] } } } }));
  rows.push(D.toRow({ id:'rec_y', type:'기록', createdAt:stamp(-1,20,30), date:ymd(-1), nick:'승우', userKey:'demo_me',
    cond:7, intensity:6, minutes:75, done:['스트록','풋워크'], weakness:['헤어핀'], games:[{a:21,b:18}], result:'승', note:'어제 저녁 랠리' }));
  localStorage.setItem('bm_rows_v1', JSON.stringify(rows));
  return { rows: rows.length };
}
"""

SEED_HISTORY = r"""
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
  [-9, -6, -3].forEach((off, i) => {
    rows.push(D.toRow({ id:'rec_p'+i, type:'기록', createdAt:stamp(off,20,0), date:ymd(off), nick:'승우', userKey:'demo_me',
      cond:6, intensity:6, minutes:60, done:['풋워크'], weakness:[], games:[], pain:['무릎'], note:'무릎이 뻐근한 날' }));
  });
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
  const card = q('[data-lunge]');
  const fold = card ? card.querySelector('details[data-fold="lunge"]') : null;
  const body = q('[data-fold="ai-detail"] .fold__body');
  const html = body ? body.innerHTML : '';
  const seg = card ? (card.textContent || '').replace(/\s+/g,' ').trim() : '';
  const spill = card ? Array.from(card.querySelectorAll('*'))
    .filter(n => n.getBoundingClientRect().right > innerWidth + 1).length : -1;
  return {
    vw: innerWidth, docW: document.documentElement.scrollWidth,
    ver: (window.BM && BM.app && BM.app.version) || '',
    aiSummary: txt(q('[data-fold="ai-detail"] summary')),
    cardCount: document.querySelectorAll('[data-lunge]').length,
    level: card ? card.getAttribute('data-lunge') : '',
    guard: card ? card.getAttribute('data-lunge-guard') : null,
    title: card ? txt(card.querySelector('.planbox__t')) : '',
    advice: card ? txt(card.querySelector('[data-lunge-advice]')) : '',
    guardLine: card ? txt(card.querySelector('[data-lunge-guard-line]')) : '',
    foldOpen: fold ? fold.hasAttribute('open') : null,
    foldSummary: fold ? txt(fold.querySelector('summary')) : '',
    body: seg, bullets: card ? card.querySelectorAll('.fold__body ul.bullets li').length : 0,
    src: card ? txt(card.querySelector('.planbox__src')) : '',
    afterSplit: (function () {
      const s = html.indexOf('data-split-step='), l = html.indexOf('data-lunge=');
      return { split: s, lunge: l, ok: s >= 0 ? l > s : null };
    })(),
    hasNums: /N\/kg|%MVIC|p<\s*\.?05|p <|DOI/.test(seg),
    hasNaN: /undefined|NaN/.test(seg),
    spill: spill,
    pauseText: txt(q('[data-pause="leg"]')),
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


def fill_and_save(page, tag, weakness=(), pain=(), cond='6', intensity='6', minutes='60'):
    for w in weakness:
        chip = page.query_selector('[data-chipgroup="weakness"] [data-chip="%s"]' % w)
        check('[%s] 약점 칩 %s 있음' % (tag, w), chip is not None)
        if chip:
            chip.click()
            page.wait_for_timeout(150)
    for p in pain:
        chip = page.query_selector('[data-chipgroup="pain"] [data-chip="%s"]' % p)
        check('[%s] 통증 칩 %s 있음' % (tag, p), chip is not None)
        if chip:
            chip.click()
            page.wait_for_timeout(150)
    page.evaluate("""(v) => {
      const m = document.querySelector('[data-field="minutes"]');
      if (m) { m.value = v.minutes; m.dispatchEvent(new Event('input', {bubbles:true})); m.dispatchEvent(new Event('change', {bubbles:true})); }
      const it = document.querySelector('[data-field="intensity"]');
      if (it) { it.value = v.intensity; it.dispatchEvent(new Event('input', {bubbles:true})); }
      const cb = document.querySelector('[data-cond-band][data-cond-val="' + v.cond + '"]');
      if (cb) cb.click();
    }""", {'minutes': minutes, 'intensity': intensity, 'cond': cond})
    page.wait_for_timeout(300)
    save = page.query_selector('[data-act="save-log"]')
    check('[%s] 저장 단추 있음' % tag, save is not None)
    if save:
        save.click()
        page.wait_for_timeout(1700)
    det = page.query_selector('[data-fold="ai-detail"]')
    check('[%s] 자세히 보기 접기 있음' % tag, det is not None)
    if det:
        page.evaluate("() => { const d = document.querySelector('[data-fold=\"ai-detail\"]'); if (d) d.open = true; }")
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


def run_size(browser, width, height, tag):
    ctx, page = new_page(browser, width, height, SEED)
    open_log(page)
    fill_and_save(page, tag, weakness=('풋워크', '헤어핀'))
    info = page.evaluate(PROBE)
    print(json.dumps({k: (v if not isinstance(v, str) or len(v) < 240 else v[:240]) for k, v in info.items()},
                     ensure_ascii=False, indent=1)[:2200], flush=True)

    check('[%s] 화면 폭 %d' % (tag, width), info['vw'] == width, info['vw'])
    check('[%s] 앱 버전 v1.184.0' % tag, info['ver'] == 'v1.184.0', info['ver'])
    check('[%s] 런지 카드 1장' % tag, info['cardCount'] == 1, info['cardCount'])
    check('[%s] 약점 단계(weak)' % tag, info['level'] == 'weak', info['level'])
    check('[%s] 가드 표시 없음' % tag, info['guard'] is None, info['guard'])
    check('[%s] 제목·부제' % tag, '전위 런지 착지 · 무릎·발목 보호 · 런지 감속 · 약 9분' in (info['title'] or ''), info['title'])
    check('[%s] 오늘 이렇게 한 줄' % tag, '오늘 이렇게 —' in (info['advice'] or ''), (info['advice'] or '')[:120])
    check('[%s] 접기는 닫힌 채' % tag, info['foldOpen'] is False, info['foldOpen'])
    check('[%s] 접기 요약' % tag, '런지 감속' in (info['foldSummary'] or '') and '2단 복귀' in (info['foldSummary'] or ''), info['foldSummary'])
    check('[%s] 자세히 보기 요약에 런지 착지' % tag, '런지 착지' in (info['aiSummary'] or ''), info['aiSummary'])
    check('[%s] 스플릿 카드 뒤' % tag, (info['afterSplit'] or {}).get('ok') is True, info['afterSplit'])
    check('[%s] 본문에 논문 수치·DOI 없음' % tag, info['hasNums'] is False, info['body'][:160])
    check('[%s] undefined/NaN 없음' % tag, info['hasNaN'] is False, '')
    check('[%s] 가로 넘침 0' % tag, info['docW'] <= width + 1, 'docW=%s' % info['docW'])
    check('[%s] 카드 안 삐져나온 요소 0' % tag, info['spill'] == 0, info['spill'])
    check('[%s] 카드가 화면 안' % tag,
          bool(info['panel']) and info['panel']['l'] >= -1 and info['panel']['r'] <= width + 1, info['panel'])

    # 접기 펼치기 — 코치 포인트 · 드릴 · 근거
    page.evaluate("""() => {
      const d = document.querySelector('[data-fold="lunge"]');
      if (d) { d.open = true; d.scrollIntoView({block:'center'}); }
    }""")
    page.wait_for_timeout(500)
    opened = page.evaluate(PROBE)
    body = opened['body']
    check('[%s] ① 보폭(무릎 아래)' % tag, '① 들어가는 보폭은 앞발이 무릎 아래에' in body, '')
    check('[%s] ② 무릎 정렬(발끝 방향)' % tag, '② 무릎은 발끝이 가리키는 방향' in body, '')
    check('[%s] ③ 뒤꿈치 바깥→앞꿈치 안쪽' % tag, '③ 착지는 뒤꿈치 바깥쪽' in body, '')
    check('[%s] ④ 2단 복귀' % tag, '④ 멈춘 자리에서 바로 서지 말고' in body, '')
    check('[%s] 동호인 드릴 3개' % tag,
          'C·D조·동호인 드릴' in body and '뒤꿈치 바깥 → 앞꿈치 안쪽 롤링' in body and '2단 복귀 12개 × 3세트' in body, '')
    src = opened['src'] or ''
    check('[%s] 참고 논문 세 편' % tag,
          '참고 논문' in src and 'Lam 2020 PeerJ' in src and 'Fu 2017' in src and 'Chen 2020' in src, src)
    check('[%s] 본문 글머리 7개 이상' % tag, opened['bullets'] >= 7, opened['bullets'])
    check('[%s] 펼친 뒤에도 가로 넘침 0' % tag, opened['docW'] <= width + 1, 'docW=%s' % opened['docW'])
    shot = os.path.join(OUT, '%s-lunge-%d.png' % (PREFIX, width))
    page.screenshot(path=shot)
    check('[%s] 캡처' % tag, True, shot)
    ctx.close()


def run_guard(browser, width, height, tag):
    """지난 일지 무릎 통증 3회 → 가드 카드(보폭 70%·뒤꿈치 롤링·2단 복귀)"""
    ctx, page = new_page(browser, width, height, SEED_HISTORY)
    open_log(page)
    fill_and_save(page, tag, weakness=(), cond='6', intensity='5', minutes='50')
    info = page.evaluate(PROBE)
    check('[%s] 가드 카드 1장' % tag, info['cardCount'] == 1, info['cardCount'])
    check('[%s] 가드 표시' % tag, info['guard'] == 'on', info['guard'])
    check('[%s] 지난 통증 단계(past)' % tag, info['level'] == 'past', info['level'])
    check('[%s] 안전 안내 줄' % tag, '3/10' in (info['guardLine'] or ''), (info['guardLine'] or '')[:140])
    page.evaluate("""() => {
      const d = document.querySelector('[data-fold="lunge"]');
      if (d) { d.open = true; d.scrollIntoView({block:'center'}); }
    }""")
    page.wait_for_timeout(400)
    opened = page.evaluate(PROBE)
    body = opened['body']
    check('[%s] 보폭 70퍼센트 런지 착지' % tag, '보폭 70% 런지 착지' in body, '')
    check('[%s] 뒤꿈치 롤링 감속' % tag, '뒤꿈치 롤링 감속' in body, '')
    check('[%s] 2단계 리커버리' % tag, '2단계 리커버리' in body, '')
    check('[%s] 깊은 런지·멀티셔틀 없음' % tag, '멀티셔틀' not in body and '깊은 전위 런지' not in body, '')
    check('[%s] 가로 넘침 0' % tag, opened['docW'] <= width + 1, 'docW=%s' % opened['docW'])
    shot = os.path.join(OUT, '%s-lunge-guard-%d.png' % (PREFIX, width))
    page.screenshot(path=shot)
    check('[%s] 가드 캡처' % tag, True, shot)
    ctx.close()


def run_pause(browser):
    """오늘 발목 통증 → 하체 드릴 쉼 카드 한 장, 런지 카드는 서지 않음"""
    tag = '390-pain'
    ctx, page = new_page(browser, 390, 844, SEED)
    open_log(page)
    fill_and_save(page, tag, weakness=('풋워크', '헤어핀'), pain=('발목',), cond='5', intensity='4', minutes='50')
    info = page.evaluate(PROBE)
    check('[%s] 런지 카드는 서지 않음' % tag, info['cardCount'] == 0, info['cardCount'])
    check('[%s] 하체 드릴 쉼 카드에 이름' % tag, '전위 런지 착지' in (info['pauseText'] or ''), (info['pauseText'] or '')[:180])
    page.evaluate("""() => { const p = document.querySelector('[data-pause="leg"]'); if (p) p.scrollIntoView({block:'center'}); }""")
    page.wait_for_timeout(400)
    page.screenshot(path=os.path.join(OUT, '%s-lunge-pause-390.png' % PREFIX))
    ctx.close()


with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=EXE,
                                args=['--no-sandbox', '--disable-dev-shm-usage', '--disable-gpu'])
    for w, h, tag in ((390, 844, '390'), (320, 568, '320')):
        run_size(browser, w, h, tag)
    run_guard(browser, 390, 844, '390-past')
    run_pause(browser)
    browser.close()

check('콘솔 오류 0 · 페이지 예외 0', len(errors) == 0, ' | '.join(errors[:3]))

okN = sum(1 for c in checks if c['ok'])
print('\n%s %d/%d 통과 · 콘솔 오류 %d' % ('라이브' if LIVE else '로컬', okN, len(checks), len(errors)))
for e in errors[:6]:
    print(' ·', e)
with open(os.path.join(OUT, 'verify-1214-v1184-%s.json' % ('live' if LIVE else 'local')), 'w', encoding='utf8') as f:
    json.dump({'ok': okN, 'total': len(checks), 'checks': checks, 'errors': errors}, f, ensure_ascii=False, indent=1)
if not LIVE:
    httpd.shutdown()
if okN != len(checks):
    raise SystemExit(1)
