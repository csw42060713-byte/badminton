"""bm-v1.185.0 검증 — 12/13 저녁 동호인 사용성 점검 3건 반영 + bm-v1.184.0 런지 카드 보존 (390×844 · 320×568)

  로컬:  python3 test/verify-1214-1800.py
  라이브: python3 test/verify-1214-1800.py --live

확인하는 것
 A) 버전(sw bm-v1.185.0 · app/push v1.185.0 · racket3d REV 1.185.0 · styles.css?v=20261214-2 · TWA 1.185.0/181)
    · 배포 js/views/log.js 에 data-lunge·lungeBlock·'런지 착지' 카드, js/beginner.js 에 data-beg-searchwrap hidden
 B) ① '처음이라면' — 검색창은 '용어 사전' 탭에서만 보이고, '기술 가이드'에서 검색어가 들어와도 탭이 튕기지 않는다
 C) ② 배드민턴 AI '자세히 보기' — 제목의 '진단 N · 동작·드릴 M'이 실제 줄/카드 수와 같고,
    스플릿 두 카드가 한 장으로 합쳐지며, 전위 런지 착지 카드(bm-v1.184.0)는 스플릿 카드 바로 뒤에 1장 그대로
 D) ③ 일지 저장 직후 — 큰 복제 단추 없이 작은 글씨 링크 두 줄(지난 운동 · 방금 기록)
 E) 콘솔 오류 0 · 페이지 예외 0 · 가로 넘침 0 (390×844 · 320×568)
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
PORT = 9091
OUT = '/workspace/downloads'
EXE = '/workspace/.cache/ms-playwright/chromium_headless_shell-1255/chrome-headless-shell-linux64/chrome-headless-shell'
PREFIX = 'live-1214-185' if LIVE else 'local-1214-185'

if LIVE:
    BASE = 'https://csw42060713-byte.github.io/badminton/?nocache=185'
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
    req = urllib.request.Request(ROOT_URL + path + sep + 'nocache=185',
                                 headers={'User-Agent': 'Mozilla/5.0', 'Cache-Control': 'no-cache'})
    with urllib.request.urlopen(req, timeout=30) as r:
        return r.read().decode('utf-8', 'replace')


sw = fetch('sw.js')
idx = fetch('index.html')
appjs = fetch('app.js')
pushjs = fetch('js/push.js')
r3js = fetch('js/racket3d.js')
logjs = fetch('js/views/log.js')
begjs = fetch('js/beginner.js')
css = fetch('styles.css')
twa = json.loads(fetch('twa-manifest.json'))

check('버전 sw.js bm-v1.185.0', "var VERSION = 'bm-v1.185.0'" in sw, '')
check('버전 app.js·push.js v1.185.0',
      "version: 'v1.185.0'" in appjs and "version: 'v1.185.0'" in pushjs, '')
check('버전 racket3d.js REV 1.185.0', "var REV = '1.185.0'" in r3js, '')
check('버전 styles.css?v=20261214-2', 'styles.css?v=20261214-2' in idx, '')
check('버전 TWA 1.185.0(181)',
      twa.get('appVersionName') == '1.185.0' and twa.get('appVersion') == '1.185.0'
      and twa.get('appVersionCode') == 181,
      '%s/%s/%s' % (twa.get('appVersionName'), twa.get('appVersion'), twa.get('appVersionCode')))
check('배포 log.js — 런지 착지 카드(bm-v1.184.0) 보존 · 스플릿 한 장 합치기 · 진단/동작 두 숫자',
      '런지 착지' in logjs and 'function lungeBlock(' in logjs and 'data-lunge=' in logjs
      and '동작·드릴 점검 ' in logjs and '스플릿 스텝 · 반대발 0.3초 밀기와 타이밍' in logjs, '')
check('배포 beginner.js — 검색창은 용어 사전 탭에서만', 'data-beg-searchwrap hidden' in begjs
      and "wrap.hidden = panelState.tab !== 'terms'" in begjs, '')
check('배포 styles.css — 감춘 검색창은 자리도 차지 않음 · 작은 링크 줄바꿈',
      '.bgp__search[hidden] { display: none; }' in css and 'min-height: 32px' in css, '')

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
    theme:{ theme:'th_def', avatar:'🏸', role:'club' } }));
  /* 어제 기록 — 저장 직후 '지난 운동 그대로 채우기' 링크가 서려면 지난 운동이 있어야 합니다 */
  rows.push(D.toRow({ id:'rec_y', type:'기록', createdAt:stamp(-1,20,30), date:ymd(-1), nick:'승우', userKey:'demo_me',
    cond:7, intensity:6, minutes:75, done:['스트록','풋워크'], weakness:['헤어핀'], games:[{a:21,b:18}],
    result:'승', note:'어제 저녁 랠리' }));
  localStorage.setItem('bm_rows_v1', JSON.stringify(rows));
  return { rows: rows.length };
}
"""

PROBE_BEG = r"""
() => {
  const q = s => document.querySelector(s);
  const qa = s => Array.from(document.querySelectorAll(s));
  const txt = el => el ? (el.innerText || el.textContent || '').replace(/\s+/g,' ').trim() : '';
  const wrap = q('[data-beg-searchwrap]');
  const input = q('[data-beg-search]');
  const tabOn = qa('[data-beg-tab][aria-selected="true"]').map(n => n.getAttribute('data-beg-tab'));
  const wr = wrap ? wrap.getBoundingClientRect() : null;
  return {
    vw: innerWidth, docW: document.documentElement.scrollWidth,
    open: !!q('#beginnerPanel'),
    wrapHidden: wrap ? !!wrap.hidden : null,
    wrapDisplay: wrap ? getComputedStyle(wrap).display : '',
    wrapH: wr ? Math.round(wr.height) : -1,
    inputVisible: input ? !!(input.offsetWidth || input.offsetHeight) : null,
    tabOn: tabOn,
    body: txt(q('[data-beg-body]')).slice(0, 120),
    terms: Number((txt(q('[data-beg-body]')).match(/(\d+)개 용어 표시 중/) || [0, '0'])[1]),
    spill: q('#beginnerPanel') ? Array.from(q('#beginnerPanel').querySelectorAll('*'))
      .filter(n => n.getBoundingClientRect().right > innerWidth + 1).length : -1
  };
}
"""

PROBE_AI = r"""
() => {
  const q = s => document.querySelector(s);
  const qa = s => Array.from(document.querySelectorAll(s));
  const txt = el => el ? (el.innerText || el.textContent || '').replace(/\s+/g,' ').trim() : '';
  const fold = q('[data-fold="ai-detail"]');
  const body = fold ? fold.querySelector('.fold__body') : null;
  const html = body ? body.innerHTML : '';
  const cards = body ? Array.from(body.children).filter(n => n.classList && n.classList.contains('planbox')
    && Array.from(n.attributes).some(a => a.name.indexOf('data-') === 0 && a.name !== 'data-fold')) : [];
  const segs = qa('[data-fold="ai-detail"] .planbox').filter(n => Array.from(n.attributes)
    .some(a => a.name.indexOf('data-') === 0 && a.name !== 'data-fold'));
  const cardAt = html.indexOf('data-lunge=');
  const splitAt = Math.max(html.indexOf('data-split-step='), html.indexOf('data-fold="split-step"'));
  return {
    vw: innerWidth, docW: document.documentElement.scrollWidth,
    fold: !!fold,
    sum: fold ? txt(fold.querySelector('.fold__sum small')) : '',
    insights: qa('[data-fold="ai-detail"] li.insight').length,
    cards: cards.length,
    cardNames: cards.map(n => Object.keys(n.dataset).join('+')),
    subtitle: txt(q('[data-fold="ai-detail"] h3[data-diag-cards]')),
    subtitleCount: q('[data-diag-cards]') ? Number((txt(q('[data-diag-cards]')).match(/(\d+)개/) || [0,0])[1]) : -1,
    lunge: qa('[data-lunge]').length,
    lungeLevel: q('[data-lunge]') ? q('[data-lunge]').getAttribute('data-lunge') : '',
    lungeTitle: q('[data-lunge]') ? txt(q('[data-lunge] .planbox__t')) : '',
    lungeGuard: qa('[data-lunge-guard-line]').length,
    splitStep: qa('[data-split-step]').length,
    pushOff: qa('[data-pushoff]').length,
    splitFold: qa('[data-fold="split-step"]').length,
    pushFold: qa('[data-fold="pushoff"]').length,
    mergedTitle: txt(q('[data-split-step] .planbox__t')),
    sevenMin: (txt(body) || '').indexOf('약 7분') >= 0,
    lungeAfterSplit: (cardAt >= 0 && splitAt >= 0 && cardAt > splitAt),
    lungeSeg: q('[data-lunge]') ? txt(q('[data-lunge]')).slice(0, 240) : '',
    guide: (body ? (body.textContent || '') : '').indexOf('따로 두 번째 드릴을 잡지 않습니다') >= 0,
    html: html.slice(0, 400),
    text: (txt(body) || '').slice(0, 700),
    spill: fold ? Array.from(fold.querySelectorAll('*'))
      .filter(n => n.getBoundingClientRect().right > innerWidth + 1).length : -1
  };
}
"""

PROBE_QF = r"""
() => {
  const q = s => document.querySelector(s);
  const qa = s => Array.from(document.querySelectorAll(s));
  const txt = el => el ? (el.innerText || el.textContent || '').replace(/\s+/g,' ').trim() : '';
  const bar = q('[data-quickfill]');
  const links = qa('[data-quickfill] .quickfill__link');
  return {
    vw: innerWidth, docW: document.documentElement.scrollWidth,
    bar: !!bar,
    barText: txt(bar),
    bigBtns: qa('[data-quickfill] .quickfill__btn').length,
    prevLink: qa('[data-quickfill] [data-act="quick-fill"]').length,
    lastLink: qa('[data-quickfill] [data-act="quick-fill-last"]').length,
    links: links.length,
    linkH: qa('[data-quickfill] .linkbtn').map(n => Math.round(n.getBoundingClientRect().height)),
    saved: !!q('[data-quickfill].quickfill--saved'),
    spill: bar ? Array.from(bar.querySelectorAll('*'))
      .filter(n => n.getBoundingClientRect().right > innerWidth + 1).length : -1,
    toast: txt(q('#toast'))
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
    page.wait_for_timeout(2400)
    return ctx, page


def run_size(browser, width, height, tag):
    ctx, page = new_page(browser, width, height)
    check('[%s] 앱이 뜨고 버전이 v1.185.0' % tag,
          page.evaluate("() => (window.BM && BM.app && BM.app.version) || ''") == 'v1.185.0',
          page.evaluate("() => (window.BM && BM.app && BM.app.version) || ''"))

    # ---------- B. ① 처음이라면 — 검색창은 용어 사전 탭에서만 ----------
    page.evaluate("() => { BM.beginner.open({ tab: 'guide' }); }")
    page.wait_for_timeout(700)
    g = page.evaluate(PROBE_BEG)
    print(json.dumps({k: v for k, v in g.items() if k != 'body'}, ensure_ascii=False)[:700], flush=True)
    check('[%s] 처음이라면 패널이 열린다(기술 가이드)' % tag, g['open'] and g['tabOn'] == ['guide'], g['tabOn'])
    check('[%s] 기술 가이드 탭 — 검색창이 보이지 않는다(hidden)' % tag,
          g['wrapHidden'] is True and g['wrapDisplay'] == 'none' and g['wrapH'] == 0,
          'hidden=%s display=%s h=%s' % (g['wrapHidden'], g['wrapDisplay'], g['wrapH']))
    check('[%s] 기술 가이드 본문은 그대로' % tag, '처음 연습' in g['body'], g['body'][:60])

    # 감춘 검색창에 글자가 들어와도 탭이 튕기지 않는다
    page.evaluate("""() => {
      const i = document.querySelector('[data-beg-search]');
      i.value = '풋워크';
      i.dispatchEvent(new Event('input', { bubbles: true }));
    }""")
    page.wait_for_timeout(500)
    g2 = page.evaluate(PROBE_BEG)
    check('[%s] 기술 가이드에서 검색어가 들어와도 용어 사전으로 튕기지 않는다' % tag,
          g2['tabOn'] == ['guide'] and '처음 연습' in g2['body'],
          '%s / %s' % (g2['tabOn'], g2['body'][:50]))
    check('[%s] 검색창은 여전히 감춰져 있다' % tag, g2['wrapHidden'] is True, g2['wrapHidden'])

    # 용어 사전 탭에서는 검색창이 서고 실제로 걸러진다
    page.evaluate("() => { const b = document.querySelector('[data-beg-tab=\"terms\"]'); if (b) b.click(); }")
    page.wait_for_timeout(600)
    t = page.evaluate(PROBE_BEG)
    check('[%s] 용어 사전 탭 — 검색창이 보인다' % tag,
          t['wrapHidden'] is False and t['wrapDisplay'] != 'none' and t['wrapH'] > 24,
          'hidden=%s h=%s' % (t['wrapHidden'], t['wrapH']))
    page.evaluate("""() => {
      const i = document.querySelector('[data-beg-search]');
      i.value = '';
      i.dispatchEvent(new Event('input', { bubbles: true }));
    }""")
    page.wait_for_timeout(500)
    allTerms = page.evaluate(PROBE_BEG)
    page.evaluate("""() => {
      const i = document.querySelector('[data-beg-search]');
      i.value = '풋워크';
      i.dispatchEvent(new Event('input', { bubbles: true }));
    }""")
    page.wait_for_timeout(600)
    filt = page.evaluate(PROBE_BEG)
    check('[%s] 용어 사전 검색이 걸러진다(전체 %d → 검색 %d)' % (tag, allTerms['terms'], filt['terms']),
          filt['terms'] >= 1 and filt['terms'] < allTerms['terms'] and '풋워크' in filt['body'],
          '%s / %s' % (filt['terms'], filt['body'][:60]))
    check('[%s] 검색창에서도 탭은 용어 사전 그대로' % tag, filt['tabOn'] == ['terms'], filt['tabOn'])
    check('[%s] 처음이라면 — 가로 넘침 0' % tag, filt['docW'] <= width + 1 and filt['spill'] == 0,
          'docW=%d spill=%s' % (filt['docW'], filt['spill']))
    page.evaluate("() => { BM.beginner.close(); }")
    page.wait_for_timeout(500)

    # ---------- D. ③ 저장 직후 — 큰 단추 없이 작은 링크 두 줄 ----------
    page.evaluate("""() => {
      BM.app.ctx.actions.setDraft({ date: null, cond: 6, intensity: 6, minutes: 60,
        done: ['풋워크'], weakness: ['풋워크','런지'], pain: [], note: '저녁 랠리 — 스플릿이 늦어요' });
    }""")
    page.wait_for_timeout(700)
    page.click('[data-act="save-log"]')
    page.wait_for_timeout(2600)
    qf = page.evaluate(PROBE_QF)
    print(json.dumps(qf, ensure_ascii=False)[:700], flush=True)
    check('[%s] 저장 직후 채우기 줄이 선다' % tag, qf['bar'] is True, qf['bar'])
    check('[%s] 큰 복제 단추 0개' % tag, qf['bigBtns'] == 0, qf['bigBtns'])
    check('[%s] 작은 링크 두 줄(지난 운동 · 방금 기록)' % tag, qf['prevLink'] == 1 and qf['lastLink'] == 1,
          '%s / %s' % (qf['prevLink'], qf['lastLink']))
    check('[%s] 누를 수 있는 높이(32px 이상)' % tag, all(h >= 32 for h in qf['linkH']), qf['linkH'])
    check('[%s] 채우기 줄이 화면 안(넘침 0)' % tag, qf['spill'] == 0 and qf['docW'] <= width + 1,
          'spill=%s docW=%s' % (qf['spill'], qf['docW']))

    # ---------- C. ② 자세히 보기 — 두 숫자 · 스플릿 한 장 · 런지 카드 보존 ----------
    page.evaluate("() => { const f = document.querySelector('[data-fold=\"ai-detail\"]'); if (f) f.open = true; }")
    page.wait_for_timeout(600)
    ai = page.evaluate(PROBE_AI)
    print(json.dumps({k: v for k, v in ai.items() if k not in ('html', 'text', 'lungeSeg')}, ensure_ascii=False)[:900], flush=True)
    check('[%s] 자세히 보기가 있다' % tag, ai['fold'] is True, ai['fold'])
    mD = ai['sum'].split('·')
    nDiag = page.evaluate("() => (BM.app.ctx.store.state.analysis || {}).insights ? BM.app.ctx.store.state.analysis.insights.length : -1")
    check('[%s] 제목 진단 수 = 실제 진단 줄(%d)' % (tag, ai['insights']),
          ('진단 %d' % ai['insights']) in ai['sum'], ai['sum'])
    check('[%s] 제목 동작·드릴 수 = 실제 카드 수(%d)' % (tag, ai['cards']),
          ('동작·드릴 %d' % ai['cards']) in ai['sum'], ai['sum'])
    check('[%s] 옛 한 숫자 표기(\'6개 진단\') 없음' % tag, '개 진단' not in ai['sum'], ai['sum'])
    check('[%s] 본문 소제목 숫자도 같다(%s)' % (tag, ai['subtitle']),
          ai['subtitleCount'] == ai['cards'], '%s / %s' % (ai['subtitleCount'], ai['cards']))
    check('[%s] 스플릿 두 카드가 한 장으로(스플릿 %d · 반대발 %d · 접기 %d/%d)' % (
        tag, ai['splitStep'], ai['pushOff'], ai['splitFold'], ai['pushFold']),
        ai['splitStep'] == 1 and ai['pushOff'] == 1 and ai['splitFold'] == 1 and ai['pushFold'] == 1,
        ai['mergedTitle'])
    check('[%s] 한 장 제목에 밀기와 타이밍이 같이' % tag, '반대발 0.3초 밀기와 타이밍' in ai['mergedTitle'], ai['mergedTitle'])
    check('[%s] 드릴 시간이 둘로 갈리지 않는다(약 7분 없음)' % tag, ai['sevenMin'] is False, ai['sevenMin'])
    check('[%s] 두 번째 드릴을 두지 않는 이유 한 줄' % tag, ai['guide'] is True, ai['guide'])
    check('[%s] 전위 런지 착지 카드 1장(bm-v1.184.0 보존)' % tag, ai['lunge'] == 1 and ai['lungeLevel'] == 'weak',
          '%s / %s' % (ai['lunge'], ai['lungeLevel']))
    check('[%s] 런지 카드는 스플릿 카드 바로 뒤' % tag, ai['lungeAfterSplit'] is True, ai['lungeAfterSplit'])
    check('[%s] 런지 카드 제목·부제 그대로' % tag,
          '전위 런지 착지 · 무릎·발목 보호 · 런지 감속' in ai['lungeTitle'], ai['lungeTitle'])
    check('[%s] 자세히 보기 요약에 런지 착지' % tag, '런지 착지' in ai['sum'], ai['sum'])
    check('[%s] 카드가 접힌 화면 안(넘침 0)' % tag, ai['spill'] == 0 and ai['docW'] <= width + 1,
          'spill=%s docW=%s' % (ai['spill'], ai['docW']))

    # 대표 캡처 — 390 은 요청 경로 이름으로 남긴다
    if width == 390:
        page.evaluate("""() => {
          const f = document.querySelector('[data-fold="ai-detail"]');
          if (f) f.scrollIntoView({ block: 'start' });
        }""")
        page.wait_for_timeout(600)
        shot = '/workspace/downloads/live-1214-185.png' if LIVE else os.path.join(OUT, '%s-ai-390.png' % PREFIX)
        page.screenshot(path=shot)
        check('[%s] 캡처(자세히 보기 · 스플릿 한 장 · 런지 카드)' % tag, True, shot)
        page.evaluate("""() => {
          const n = document.querySelector('[data-lunge]');
          if (n) n.scrollIntoView({ block: 'center' });
        }""")
        page.wait_for_timeout(500)
        if not LIVE:
            page.screenshot(path=os.path.join(OUT, '%s-lunge-390.png' % PREFIX))
    if width == 320:
        page.evaluate("""() => {
          const n = document.querySelector('[data-quickfill]');
          if (n) n.scrollIntoView({ block: 'center' });
        }""")
        page.wait_for_timeout(500)
        if not LIVE:
            page.screenshot(path=os.path.join(OUT, '%s-quickfill-320.png' % PREFIX))
    if width == 390 and not LIVE:
        page.evaluate("""() => {
          const n = document.querySelector('[data-quickfill]');
          if (n) n.scrollIntoView({ block: 'center' });
        }""")
        page.wait_for_timeout(500)
        page.screenshot(path=os.path.join(OUT, '%s-quickfill-390.png' % PREFIX))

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
with open(os.path.join(OUT, 'verify-1214-v1185-%s.json' % ('live' if LIVE else 'local')), 'w', encoding='utf8') as f:
    json.dump({'ok': okN, 'total': len(checks), 'checks': checks, 'errors': errors}, f, ensure_ascii=False, indent=1)
if not LIVE:
    httpd.shutdown()
if okN != len(checks):
    raise SystemExit(1)
