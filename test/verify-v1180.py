"""bm-v1.180.0 라이브 검증 — 스플릿 스텝 타이밍 · 첫 발 출발 카드 (390×844 · 320×568)

  LD_LIBRARY_PATH=/workspace/.pwdlibs/usr/lib/x86_64-linux-gnu:/workspace/.sysroot/usr/lib/x86_64-linux-gnu \
    python3 test/verify-v1180.py

라이브 https://csw42060713-byte.github.io/badminton/?nocache=1180 를 실제 Chromium 으로 열어
 · 배포 파일 버전(sw bm-v1.180.0 · app v1.180.0 · push v1.180.0 · racket3d REV 1.180.0 ·
   styles.css?v=20261213-3 · TWA 1.180.0/176 · js/ai.js 의 splitStepGuide·SPLIT_STEP_STATS·DOI ·
   js/views/log.js 의 data-fold="split-step")
 · 약점 '풋워크' → 저장하고 AI 분석 → '자세히 보기' 요약 '스플릿 타이밍' · 카드 1장(접힘, 백핸드 뒤)
 · 접기: 코치 포인트 4개 · C·D조 드릴 3개 · 참고 논문 세 편 · 기존 반대발 카드로 잇는 한 줄
 · 오늘 발목 통증 날: 하체 드릴 쉼 한 장에 카드 이름이 오르고 카드는 서지 않음
 · 콘솔 오류 0 · 페이지 예외 0 · 가로 넘침 0
를 확인하고 downloads/live-v1180-split-step-390.png 등으로 남깁니다.
"""

import json
import urllib.request

from playwright.sync_api import sync_playwright

BASE = 'https://csw42060713-byte.github.io/badminton/?nocache=1180'
ROOT_URL = 'https://csw42060713-byte.github.io/badminton/'
EXE = '/workspace/tmp/chrome159/chrome-headless-shell-linux64/chrome-headless-shell'
OUT = '/workspace/downloads'
PREFIX = 'live-v1180'

errors = []
checks = []


def check(name, ok, detail=''):
    checks.append({'name': name, 'ok': bool(ok), 'detail': str(detail)[:600]})
    print(('  OK  ' if ok else '  FAIL ') + name + ((' / ' + str(detail)[:260]) if detail else ''), flush=True)


def fetch(path):
    req = urllib.request.Request(ROOT_URL + path + '?nocache=1180', headers={'User-Agent': 'Mozilla/5.0'})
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

check('배포 sw.js bm-v1.180.0', "var VERSION = 'bm-v1.180.0'" in sw, '')
check('배포 app.js v1.180.0 · push v1.180.0',
      "version: 'v1.180.0'" in appjs and "version: 'v1.180.0'" in pushjs, '')
check('배포 styles.css?v=20261213-3', 'styles.css?v=20261213-3' in idx, '')
check('배포 TWA 1.180.0(176)',
      twa.get('appVersionName') == '1.180.0' and twa.get('appVersion') == '1.180.0' and twa.get('appVersionCode') == 176,
      '%s/%s/%s' % (twa.get('appVersionName'), twa.get('appVersion'), twa.get('appVersionCode')))
check('배포 racket3d.js REV 1.180.0', "var REV = '1.180.0'" in r3js, '')
check('배포 ai.js 스플릿 가이드·통계·DOI',
      'function splitStepGuide' in aijs and 'SPLIT_STEP_STATS' in aijs and 'splitStepTierOf' in aijs
      and '10.1371/journal.pone.0316632' in aijs and '10.3390/bioengineering11050501' in aijs, '')
check('배포 ai.js 카드 제목·단어·가드',
      "'스플릿 스텝 타이밍'" in aijs and '발놀림' in aijs and '낮은 스플릿(언웨이팅)' in aijs
      and '보폭 줄인 첫 발' in aijs, '')
check('배포 log.js data-fold="split-step" · 카드',
      'data-fold="split-step"' in logjs and 'splitStepBlock' in logjs
      and 'data-split-step-guard' in logjs, '')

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
    cond:7, intensity:6, minutes:75, done:['스트록','풋워크'], weakness:['풋워크'], games:[{a:21,b:18}], result:'승', note:'어제 저녁 랠리' }));
  localStorage.setItem('bm_rows_v1', JSON.stringify(rows));
  return { rows: rows.length };
}
"""

EXT = ('accounts.google.com', 'gsi', 'tile.openstreetmap', 'google-analytics', 'googletag', 'jsdelivr', 'fonts.g')


def on_console(m):
    if m.type == 'error':
        loc = (getattr(m, 'location', None) or {}).get('url', '') or ''
        if not any(x in loc or x in m.text for x in EXT):
            errors.append('console.error: ' + m.text + (' @ ' + loc if loc else ''))


PROBE_CARD = r"""
() => {
  const q = s => document.querySelector(s);
  const txt = el => el ? el.innerText.replace(/\s+/g,' ').trim() : '';
  const card = q('[data-split-step]');
  const fold = card ? card.querySelector('details[data-fold="split-step"]') : null;
  const sum = q('[data-fold="ai-detail"] summary');
  const seg = card ? (card.textContent || '').replace(/\s+/g,' ').trim() : '';
  const srcTxt = card ? ((card.querySelector('.planbox__src') || {}).textContent || '').replace(/\s+/g,' ').trim() : '';
  const spill = card ? Array.from(card.querySelectorAll('*')).filter(n => n.getBoundingClientRect().right > innerWidth + 1).length : -1;
  const body = q('[data-fold="ai-detail"] .fold__body');
  const html = body ? body.innerHTML : '';
  return {
    vw: innerWidth, docW: document.documentElement.scrollWidth,
    ver: (window.BM && BM.app && BM.app.version) || '',
    aiSummary: txt(sum), cardCount: document.querySelectorAll('[data-split-step]').length,
    level: card ? card.getAttribute('data-split-step') : '',
    guard: card ? card.getAttribute('data-split-step-guard') : null,
    title: card ? txt(card.querySelector('.planbox__t')) : '',
    advice: card ? txt(card.querySelector('[data-split-step-advice]')) : '',
    foldOpen: fold ? fold.hasAttribute('open') : null,
    foldSummary: fold ? txt(fold.querySelector('summary')) : '',
    body: seg, bullets: card ? card.querySelectorAll('.fold__body ul.bullets li').length : 0,
    link: card ? txt(card.querySelector('[data-split-step-link]')) : '',
    src: srcTxt,
    afterBackhand: (function () {
      const b = html.indexOf('data-backhand='), s = html.indexOf('data-split-step=');
      return { back: b, split: s, ok: b >= 0 ? s > b : null };
    })(),
    pauseText: txt(q('[data-pause="leg"]')),
    pushCard: document.querySelectorAll('[data-fold="pushoff"]').length,
    hasNums: /N\/kg|%MVIC|p<\.05|p < \.05|DOI/.test(seg),
    hasNaN: /undefined|NaN/.test(seg)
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


def fill_and_save(page, tag, weakness=('풋워크',), pain=(), cond='6', intensity='6', minutes='60'):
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
        page.wait_for_timeout(1600)
    det = page.query_selector('[data-fold="ai-detail"]')
    check('[%s] 자세히 보기 접기 있음' % tag, det is not None)
    if det:
        page.evaluate("() => { const d = document.querySelector('[data-fold=\"ai-detail\"]'); if (d) d.open = true; }")
        page.wait_for_timeout(300)


def run_size(browser, width, height, tag):
    ctx = browser.new_context(viewport={'width': width, 'height': height},
                              device_scale_factor=2 if width == 390 else 1,
                              is_mobile=True, has_touch=True, locale='ko-KR', service_workers='block')
    ctx.route('**/*', lambda rt: rt.abort() if any(x in rt.request.url for x in (
        'supabase.co', 'jsdelivr', 'tile.openstreetmap', 'fonts.g', 'google-analytics', 'googletag',
        'accounts.google.com')) else rt.continue_())
    page = ctx.new_page()
    page.on('console', on_console)
    page.on('pageerror', lambda e: errors.append('pageerror: ' + str(e)))
    page.goto(BASE, wait_until='load')
    page.evaluate(AUTH)
    page.reload(wait_until='load')
    page.wait_for_timeout(700)
    page.evaluate(SEED)
    page.reload(wait_until='load')
    page.wait_for_timeout(2000)
    open_log(page)

    fill_and_save(page, tag)
    info = page.evaluate(PROBE_CARD)
    print(json.dumps({k: (v if not isinstance(v, str) or len(v) < 260 else v[:260]) for k, v in info.items()},
                     ensure_ascii=False, indent=1)[:2400], flush=True)

    check('[%s] 화면 폭 %d' % (tag, width), info['vw'] == width, info['vw'])
    check('[%s] 앱 버전 v1.180.0' % tag, info['ver'] == 'v1.180.0', info['ver'])
    check('[%s] 스플릿 스텝 카드 1장' % tag, info['cardCount'] == 1, info['cardCount'])
    check('[%s] 약점 단계(weak)' % tag, info['level'] == 'weak', info['level'])
    check('[%s] 제목·부제' % tag, '스플릿 스텝 타이밍 · 임팩트 박자 · 첫 발 반응 · 약 7분' in (info['title'] or ''), info['title'])
    check('[%s] 오늘 이렇게 한 줄' % tag, '오늘 이렇게 —' in (info['advice'] or ''), (info['advice'] or '')[:120])
    check('[%s] 접기는 닫힌 채' % tag, info['foldOpen'] is False, info['foldOpen'])
    check('[%s] 접기 요약' % tag, '타이밍 · 첫 발' in (info['foldSummary'] or ''), info['foldSummary'])
    check('[%s] 자세히 보기 요약에 스플릿 타이밍' % tag, '스플릿 타이밍' in (info['aiSummary'] or ''), info['aiSummary'])
    check('[%s] 백핸드 카드 뒤' % tag, (info['afterBackhand'] or {}).get('ok') in (True, None), info['afterBackhand'])
    check('[%s] 기존 반대발 카드도 함께' % tag, info['pushCard'] == 1, info['pushCard'])
    check('[%s] 본문에 논문 수치·DOI 없음' % tag, info['hasNums'] is False, info['body'][:150])
    check('[%s] undefined/NaN 없음' % tag, info['hasNaN'] is False, '')
    check('[%s] 가로 넘침 0' % tag, info['docW'] <= width + 1, 'docW=%s' % info['docW'])
    check('[%s] 카드 안 글머리 7개(코치 4 + 드릴 3)' % tag, info['bullets'] >= 7, info['bullets'])

    # 접기 펼치기 — 캡처
    page.evaluate("""() => {
      const d = document.querySelector('[data-fold="split-step"]');
      if (d) { d.open = true; d.scrollIntoView({block:'center'}); }
    }""")
    page.wait_for_timeout(500)
    open_info = page.evaluate(PROBE_CARD)
    body = open_info['body']
    check('[%s] ① 임팩트 박자' % tag, '① 상대 라켓이 셔틀에 닿는 순간' in body, '')
    check('[%s] ② 스탠스 폭' % tag, '② 발은 어깨보다 조금 넓게' in body, '')
    check('[%s] ③ 베이스' % tag, '③ 서는 자리는 코트 중앙' in body, '')
    check('[%s] ④ 반대발 첫 발' % tag, '④ 착지한 뒤 가는 쪽 반대발' in body, '')
    check('[%s] C·D조 드릴 3개' % tag, 'C·D조 드릴' in body and '네 방향 첫 발 12개 × 3세트' in body, '')
    src = open_info['src'] or ''
    check('[%s] 참고 논문 세 편' % tag,
          '참고 논문' in src and 'PLoS ONE' in src and 'ISBS' in src and 'Bioengineering' in src, src)
    check('[%s] 반대발 카드로 잇는 한 줄' % tag, '반대발 0.3초 밀기' in (open_info['link'] or ''), open_info['link'])
    shot = (OUT + '/live-v1180-split-step-%d.png' % width)
    page.screenshot(path=shot)
    check('[%s] 라이브 캡처' % tag, True, shot)

    ctx.close()


def run_pause_check(browser):
    tag = '390-pain'
    ctx = browser.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2,
                              is_mobile=True, has_touch=True, locale='ko-KR', service_workers='block')
    ctx.route('**/*', lambda rt: rt.abort() if any(x in rt.request.url for x in (
        'supabase.co', 'jsdelivr', 'tile.openstreetmap', 'fonts.g', 'google-analytics', 'googletag',
        'accounts.google.com')) else rt.continue_())
    page = ctx.new_page()
    page.on('console', on_console)
    page.on('pageerror', lambda e: errors.append('pageerror: ' + str(e)))
    page.goto(BASE, wait_until='load')
    page.evaluate(AUTH)
    page.reload(wait_until='load')
    page.wait_for_timeout(700)
    page.evaluate(SEED)
    page.reload(wait_until='load')
    page.wait_for_timeout(2000)
    open_log(page)
    fill_and_save(page, tag, weakness=('풋워크',), pain=('발목',), cond='5', intensity='4', minutes='50')
    info = page.evaluate(PROBE_CARD)
    check('[%s] 스플릿 카드는 서지 않음' % tag, info['cardCount'] == 0, info['cardCount'])
    check('[%s] 하체 드릴 쉼 카드에 이름' % tag, '스플릿 스텝 타이밍' in (info['pauseText'] or ''), (info['pauseText'] or '')[:180])
    page.evaluate("""() => { const p = document.querySelector('[data-pause="leg"]'); if (p) p.scrollIntoView({block:'center'}); }""")
    page.wait_for_timeout(400)
    page.screenshot(path=OUT + '/live-v1180-pause-390.png')
    ctx.close()


with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=EXE, args=['--no-sandbox', '--disable-dev-shm-usage', '--disable-gpu'])
    for w, h, tag in ((390, 844, '390'), (320, 568, '320')):
        run_size(browser, w, h, tag)
    run_pause_check(browser)
    browser.close()

fails = [c for c in checks if not c['ok']]
print('\n%d/%d 통과 · 콘솔 오류 %d' % (len(checks) - len(fails), len(checks), len(errors)))
for e in errors[:8]:
    print(' ·', e)
with open(OUT + '/verify-1213-v1180-live.json', 'w', encoding='utf8') as f:
    json.dump({'checks': checks, 'errors': errors}, f, ensure_ascii=False, indent=1)
