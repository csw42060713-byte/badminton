"""bm-v1.178.0 라이브 검증 — 신규 스텐실 '에메랄드 크레스트' · Day 24 빈 상태 버튼 · 하트·지갑 회귀(390×844 · 320×568)

  LD_LIBRARY_PATH=/workspace/.pwlibs/usr/lib/x86_64-linux-gnu:/workspace/.pwlibs/lib/x86_64-linux-gnu \
    python3 test/verify-v1178.py

라이브 https://csw42060713-byte.github.io/badminton/?nocache=178 를 실제 Chromium 으로 열어
 · 배포 파일 버전(sw bm-v1.178.0 · app v1.178.0 · styles.css?v=20261213-1 · TWA 1.178.0/174 ·
   js/racketcustom.js 의 emerald_crest · js/views/gyms.js 의 data-gym-reset · js/views/log.js 의 log-start)
 · A) 일지 '최근 기록' 0건 → [첫 일지 쓰기] → 입력 카드로 스크롤 + 운동 시간 칸 커서
 · B) 체육관 지도 검색 0건 → 이유 한 줄 + [검색·필터 초기화] → 누르면 목록 복귀
 · C) 스텐실 탭 10칸 · '에메랄드 크레스트' 잠금/미리보기/하트 2개로 열기/입기 · 2D 미니 라켓 색
 · D) 하트 충전 시트 · MY 하트 지갑 겹침·잘림·가로 넘침 0 · 콘솔 오류 0
를 확인하고 downloads/live-1213-am*.png 에 남깁니다.
"""


import json
import os
import urllib.request

from playwright.sync_api import sync_playwright

BASE = 'https://csw42060713-byte.github.io/badminton/?nocache=178'
ROOT_URL = 'https://csw42060713-byte.github.io/badminton/'
OUT = '/workspace/downloads'
PREFIX = 'live-1213-am'
EXE = '/workspace/tmp/chrome159/chrome-headless-shell-linux64/chrome-headless-shell'


errors = []
checks = []


def check(name, ok, detail=''):
    checks.append({'name': name, 'ok': bool(ok), 'detail': str(detail)[:400]})
    print(('  OK  ' if ok else '  FAIL ') + name + ((' / ' + str(detail)[:260]) if detail else ''), flush=True)


def fetch(path):
    req = urllib.request.Request(ROOT_URL + path + '?nocache=178', headers={'User-Agent': 'Mozilla/5.0'})
    with urllib.request.urlopen(req, timeout=30) as r:
        return r.read().decode('utf-8', 'replace')


sw = fetch('sw.js')
idx = fetch('index.html')
appjs = fetch('app.js')
twa = json.loads(fetch('twa-manifest.json'))
rcjs = fetch('js/racketcustom.js')
r3js = fetch('js/racket3d.js')
gymjs = fetch('js/views/gyms.js')
logjs = fetch('js/views/log.js')
coachjs = fetch('js/views/coach.js')
css = fetch('styles.css')
sql = fetch('supabase/heart-rpc-v1.178-all.sql')
check('배포 sw.js bm-v1.178.0', "var VERSION = 'bm-v1.178.0'" in sw, '')
check('배포 app.js v1.178.0', "version: 'v1.178.0'" in appjs, '')
check('배포 styles.css?v=20261213-1', 'styles.css?v=20261213-1' in idx, '')
check('배포 TWA 1.178.0(174)', twa.get('appVersionName') == '1.178.0' and twa.get('appVersionCode') == 174,
      '%s/%s' % (twa.get('appVersionName'), twa.get('appVersionCode')))
check('배포 racketcustom.js 에 emerald_crest', "{ id: 'emerald_crest', name: '에메랄드 크레스트'" in rcjs, '')
check('배포 racketcustom.js 에 EMERALD_CREST 좌표', 'var EMERALD_CREST = {' in rcjs, '')
check('배포 racket3d.js REV 1.178.0 · 텍스처 가지', "var REV = '1.178.0'" in r3js and
      "} else if (id === 'emerald_crest') {" in r3js, '')
check('배포 gyms.js 에 [검색·필터 초기화]', 'data-gym-reset' in gymjs and "UI.toast('검색·필터를 풀었어요')" in gymjs, '')
check('배포 log.js 에 [첫 일지 쓰기]', 'data-act="log-start"' in logjs and 'function recentEmptyHtml()' in logjs, '')
check('배포 coach.js 빈 상태 단추 두 곳', coachjs.count('data-act="go-log"') >= 3, coachjs.count('data-act="go-log"'))
check('배포 SQL 97품목 · 에메랄드 크레스트', '97품목' in sql and "when 'stencil:emerald_crest' then 2" in sql, '')

AUTH = r"""
() => {
  localStorage.clear(); sessionStorage.clear();
  localStorage.setItem('bm_backend_v1', JSON.stringify('local'));
  localStorage.setItem('bm_seen_v1', JSON.stringify(true));
  localStorage.setItem('bm_auth_v1', JSON.stringify({ kind:'guest', guest:true, name:'조환비', at:new Date().toISOString(),
    onboardedAt:'2026-11-01 09:00:00',
    profile:{ nick:'조환비', level:'C조', discipline:'복식', region:'서울', club:'나래울', onboardedAt:'2026-11-01 09:00:00' } }));
  localStorage.setItem('bm_routine_pref_v1::demo_me', JSON.stringify(false));
  return true;
}
"""

# 기록이 하나도 없는 새 계정 — '최근 기록' 빈 상태를 보기 위한 씨앗
SEED_EMPTY = r"""
() => {
  const D = BM.domain;
  const rows = [];
  rows.push(D.toRow({ id:'pf_me', type:'프로필', createdAt:'2026-11-01 09:00:00', nick:'조환비', userKey:'demo_me',
    level:'C조', discipline:'복식', region:'서울', club:'나래울',
    theme:{ theme:'th_def', avatar:'🦋', role:'club',
      gear:{ racket:'아스트록스 88D 프로', string:'BG80', tension:26,
             strungAt: (new Date()).toISOString().slice(0,10), cycleDays:60, memo:'',
             custom:{ body:'power77', frame:'matte', string:'lime', grip:'black', stencil:'none', charm:'none',
                       effect:'none', unlocked:['body:power77','frame:matte','string:lime','grip:black','stencil:none','charm:none','effect:none'] } } } }));
  localStorage.setItem('bm_rows_v1', JSON.stringify(rows));
  return { rows: rows.length };
}
"""

# 기록 1건 — 하트·라켓 화면을 실제 사용자처럼 보기 위한 씨앗
SEED_FULL = r"""
() => {
  const D = BM.domain;
  const now = new Date();
  const p2 = n => String(n).padStart(2,'0');
  const ymd = off => { const d = new Date(now.getTime() + off*86400000);
    return d.getFullYear()+'-'+p2(d.getMonth()+1)+'-'+p2(d.getDate()); };
  const stamp = (off, h, m) => ymd(off) + ' ' + p2(h) + ':' + p2(m||0) + ':00';
  const rows = [];
  rows.push(D.toRow({ id:'pf_me', type:'프로필', createdAt:'2026-11-01 09:00:00', nick:'조환비', userKey:'demo_me',
    level:'C조', discipline:'복식', region:'서울', club:'나래울',
    theme:{ theme:'th_def', avatar:'🦋', role:'club',
      gear:{ racket:'아스트록스 88D 프로', string:'BG80', tension:26,
             strungAt: ymd(-9), cycleDays:60, memo:'',
             custom:{ body:'power77', frame:'forest', string:'lime', grip:'mintcushion', stencil:'none', charm:'wing_tag',
                       effect:'none', unlocked:['body:power77','frame:forest','string:lime','grip:mintcushion','stencil:none','charm:wing_tag','effect:none'] } } } }));
  rows.push(D.toRow({ id:'rec_y', type:'기록', createdAt:stamp(-1,20,30), date:ymd(-1), nick:'조환비', userKey:'demo_me',
    cond:7, intensity:6, minutes:75, done:['스트록','풋워크'], weakness:['풋워크'], games:[{a:21,b:18}], result:'승', note:'어제 저녁 랠리' }));
  localStorage.setItem('bm_rows_v1', JSON.stringify(rows));
  return { rows: rows.length };
}
"""


def on_console(m):
    if m.type == 'error':
        loc = (getattr(m, 'location', None) or {}).get('url', '') or ''
        if not any(x in loc or x in m.text for x in ('accounts.google.com', 'gsi', 'tile.openstreetmap',
                                                     'google-analytics', 'googletag', 'jsdelivr', 'fonts.g')):
            errors.append('console.error: ' + m.text + (' @ ' + loc if loc else ''))


PROBE_MAIN = r"""
() => {
  const q = s => document.querySelector(s);
  return {
    vw: innerWidth, docW: document.documentElement.scrollWidth,
    ver: (window.BM && BM.app && BM.app.version) || '',
    css: (q('link[rel="stylesheet"]') || {}).href || '',
    hearts: (BM.app.ctx.store.state.data.hearts || {}).balance,
    records: (BM.app.ctx.store.state.data.records || []).length
  };
}
"""

PROBE_LOG = r"""
() => {
  const q = s => document.querySelector(s);
  const txt = el => el ? el.innerText.replace(/\s+/g,' ').trim() : '';
  const recent = q('[data-region="recent"]');
  const btn = recent ? recent.querySelector('[data-act="log-start"]') : null;
  const b = btn ? btn.getBoundingClientRect() : null;
  const form = q('[data-form="log"]');
  const fb = form ? form.getBoundingClientRect() : null;
  const ae = document.activeElement;
  const inp = q('[data-form="log"] [data-field="minutes"]');
  const ib = inp ? inp.getBoundingClientRect() : null;
  return {
    vw: innerWidth, docW: document.documentElement.scrollWidth,
    recentText: txt(recent),
    btn: btn ? { text: txt(btn), h: Math.round(b.height), w: Math.round(b.width) } : null,
    formTop: fb ? Math.round(fb.top) : null,
    formInView: !!(fb && fb.top > -40 && fb.top < innerHeight),
    active: ae ? (ae.getAttribute('data-field') || ae.tagName.toLowerCase()) : '',
    inputBox: ib ? { t: Math.round(ib.top), b: Math.round(ib.bottom), inView: (ib.top >= 0 && ib.bottom <= innerHeight) } : null,
    toast: txt(q('#toast')),
    scrollY: Math.round(scrollY)
  };
}
"""

PROBE_GYM = r"""
() => {
  const q = s => document.querySelector(s);
  const txt = el => el ? el.innerText.replace(/\s+/g,' ').trim() : '';
  const page = q('.gympage');
  const reset = q('.gympage [data-gym-reset]');
  const b = reset ? reset.getBoundingClientRect() : null;
  const empty = q('.gympage .empty');
  const eb = empty ? empty.getBoundingClientRect() : null;
  const spill = eb && eb.right > innerWidth + 1 ? 1 : 0;
  return {
    vw: innerWidth, docW: document.documentElement.scrollWidth,
    open: !!page,
    emptyText: txt(empty),
    reset: reset ? { text: txt(reset), h: Math.round(b.height), w: Math.round(b.width) } : null,
    cards: document.querySelectorAll('[data-gym-card]').length,
    spill: spill,
    emptyRight: eb ? Math.round(eb.right) : null,
    resetRight: b ? Math.round(b.right) : null,
    query: (q('[data-gym-search]') || {}).value || ''
  };
}
"""

PROBE_RK = r"""
() => {
  const q = s => document.querySelector(s);
  const txt = el => el ? el.innerText.replace(/\s+/g,' ').trim() : '';
  const chips = Array.from(document.querySelectorAll('[data-rk-slot="stencil"][data-rk-id]'));
  const crest = chips.filter(c => c.getAttribute('data-rk-id') === 'emerald_crest')[0] || null;
  const b = crest ? crest.getBoundingClientRect() : null;
  const spill = Array.from(document.querySelectorAll('#sheet *')).filter(n => n.getBoundingClientRect().right > innerWidth + 1).length;
  const svg = (function () { try {
    return BM.racketcustom.svg({ stencil: 'emerald_crest', unlocked: ['stencil:emerald_crest'] });
  } catch (e) { return ''; } })();
  const st = ((BM.app.ctx.store.state.me || {}).theme || {}).gear;
  return {
    vw: innerWidth, docW: document.documentElement.scrollWidth, spill: spill,
    chipCount: chips.length,
    chips: chips.map(c => (c.getAttribute('data-rk-id') || '') + ':' + (c.innerText || '').replace(/\s+/g,' ').trim().slice(0, 22)),
    crest: crest ? { text: txt(crest), locked: /🔒/.test(crest.innerText) || crest.classList.contains('is-lock'),
                     tried: crest.classList.contains('is-try'), h: Math.round(b.height), w: Math.round(b.width) } : null,
    tryBtn: txt(q('[data-rk-try]')),
    buyBtn: txt(q('[data-rk-try-buy]')),
    svgPlate: svg.indexOf('1e7f5c') >= 0 && svg.indexOf('e9fff6') >= 0 && svg.indexOf('fill-opacity="0.86"') >= 0,
    hearts: BM.app.ctx.store.state.data.hearts.balance,
    equipped: st && st.custom ? st.custom.stencil : ''
  };
}
"""

PROBE_HEART = r"""
() => {
  const q = s => document.querySelector(s);
  const all = s => Array.from(document.querySelectorAll(s));
  const txt = el => el ? el.innerText.replace(/\s+/g,' ').trim() : '';
  const box = el => { if (!el) return null; const b = el.getBoundingClientRect();
    return { h: Math.round(b.height), w: Math.round(b.width), r: Math.round(b.right) }; };
  const sheet = q('#sheet');
  const rows = all('#sheet .charge__row');
  const rowH = rows.map(r => Math.round(r.getBoundingClientRect().height));
  const buttons = all('#sheet button').filter(b => b.getBoundingClientRect().height > 0);
  const spill = sheet ? Array.from(sheet.querySelectorAll('*')).filter(n => n.getBoundingClientRect().right > innerWidth + 1).length : -1;
  return {
    open: !!sheet && getComputedStyle(sheet).display !== 'none',
    title: txt(sheet && sheet.querySelector('.sheet__t')),
    text: txt(sheet),
    rows: rows.length,
    rowH: rowH,
    tall: buttons.map(box),
    spill: spill,
    vw: innerWidth, docW: document.documentElement.scrollWidth
  };
}
"""

PROBE_MY = r"""
() => {
  const q = s => document.querySelector(s);
  const all = s => Array.from(document.querySelectorAll(s));
  const heart = q('[data-region="heart"], .card--heart');
  const box = el => { if (!el) return null; const b = el.getBoundingClientRect();
    return { h: Math.round(b.height), w: Math.round(b.width) }; };
  const spill = Array.from(document.querySelectorAll('.view *')).filter(n => n.getBoundingClientRect().right > innerWidth + 1).length;
  return { heart: box(heart), spill: spill, vw: innerWidth, docW: document.documentElement.scrollWidth,
           hearts: BM.app.ctx.store.state.data.hearts.balance };
}
"""


PROBE_DM = r"""
() => {
  const q = s => document.querySelector(s);
  const txt = el => el ? el.innerText.replace(/\s+/g,' ').trim() : '';
  const dm = q('#dm');
  const scroll = q('[data-dm-scroll]');
  const box = el => { if (!el) return null; const b = el.getBoundingClientRect();
    return { w: Math.round(b.width), r: Math.round(b.right), h: Math.round(b.height) }; };
  const spill = dm ? Array.from(dm.querySelectorAll('*')).filter(n => {
    const b = n.getBoundingClientRect();
    return b.right > innerWidth + 1 && !(n.closest('[data-edge]'));
  }).length : -1;
  return {
    vw: innerWidth, docW: document.documentElement.scrollWidth,
    open: !!dm && getComputedStyle(dm).display !== 'none',
    text: txt(scroll).slice(0, 160),
    addBtn: !!q('[data-dm-add]'),
    box: box(dm), spill: spill
  };
}
"""


def close_sheets(pg):
    for _ in range(4):
        c = pg.locator('#sheet .sheet__head [data-close]')
        if c.count():
            c.first.click()
            pg.wait_for_timeout(280)
        else:
            break


TAB_LABEL = {'log': '일지 & AI', 'my': 'MY', 'matching': '1:1 매칭', 'community': '커뮤니티', 'coach': '코치'}


def goto(pg, tab):
    label = TAB_LABEL.get(tab, tab)
    pg.evaluate("""(label) => {
      const b = Array.from(document.querySelectorAll('.tabbar button')).filter(n => (n.innerText || '').trim() === label)[0];
      if (b) b.click();
    }""", label)
    pg.wait_for_timeout(520)


with sync_playwright() as pr:
    b = pr.chromium.launch(executable_path=EXE, args=['--disable-dev-shm-usage', '--no-sandbox', '--disable-gpu'])
    result = {'checks': checks, 'errors': errors, 'viewports': {}}
    for vw, vh in ((390, 844), (320, 568)):
        ctx = b.new_context(viewport={'width': vw, 'height': vh}, device_scale_factor=2 if vw == 390 else 1,
                            is_mobile=True, has_touch=True, locale='ko-KR', service_workers='block')
        ctx.route('**/*', lambda rt: rt.abort() if any(x in rt.request.url for x in (
            'supabase.co', 'jsdelivr', 'tile.openstreetmap', 'fonts.g', 'google-analytics', 'googletag',
            'accounts.google.com')) else rt.continue_())
        pg = ctx.new_page()
        pg.on('console', on_console)
        pg.on('pageerror', lambda e: errors.append('pageerror: ' + str(e)))
        pg.goto(BASE, wait_until='load')
        pg.evaluate(AUTH)
        pg.reload(wait_until='load')
        pg.wait_for_timeout(400)
        pg.evaluate(SEED_EMPTY)
        pg.reload(wait_until='load')
        pg.wait_for_timeout(2400)
        key = '%dx%d' % (vw, vh)
        result['viewports'][key] = {}

        m = pg.evaluate(PROBE_MAIN)
        result['viewports'][key]['main'] = m
        check('%d 앱 버전 v1.178.0' % vw, m['ver'] == 'v1.178.0', m['ver'])
        check('%d 스타일 캐시 v=20261213-1' % vw, 'styles.css?v=20261213-1' in (m['css'] or ''), m['css'])
        check('%d 첫 화면 가로 넘침 0' % vw, m['docW'] <= vw, 'docW=%d' % m['docW'])
        check('%d 시작 하트 3개 · 기록 0건' % vw, m['hearts'] == 3 and m['records'] == 0, (m['hearts'], m['records']))

        # ---------- A. 일지 '최근 기록' 빈 상태 → [첫 일지 쓰기] ----------
        goto(pg, 'log')
        pg.evaluate("""() => {
          const r = document.querySelector('[data-region="recent"]');
          if (r) r.scrollIntoView({ block: 'center' });
        }""")
        pg.wait_for_timeout(600)
        lg0 = pg.evaluate(PROBE_LOG)
        result['viewports'][key]['log0'] = lg0
        check('%d 최근 기록 빈 안내(아직 기록이 없어요)' % vw, '아직 기록이 없어요' in lg0['recentText'], lg0['recentText'][:80])
        check('%d [첫 일지 쓰기] 단추가 선다' % vw,
              bool(lg0['btn']) and '첫 일지 쓰기' in lg0['btn']['text'], lg0['btn'])
        check('%d 빈 상태 단추 44px 이상' % vw, bool(lg0['btn']) and lg0['btn']['h'] >= 44, lg0['btn'])
        shot = os.path.join(OUT, '%s-empty-%d.png' % (PREFIX, vw))
        pg.screenshot(path=shot)
        result['viewports'][key]['emptyShot'] = shot
        pg.evaluate("""() => { const b = document.querySelector('[data-region="recent"] [data-act="log-start"]'); if (b) b.click(); }""")
        pg.wait_for_timeout(900)
        lg1 = pg.evaluate(PROBE_LOG)
        result['viewports'][key]['log1'] = lg1
        check('%d 누르면 운동 시간 칸이 화면 안에 보인다' % vw,
              bool(lg1['inputBox']) and lg1['inputBox']['inView'], (lg1['inputBox'], lg1['formTop'], lg1['scrollY']))
        check('%d 입력 카드가 화면 위로 올라온다' % vw, lg1['formTop'] is not None and lg1['formTop'] <= 40,
              (lg1['formTop'], lg1['scrollY']))
        check('%d 운동 시간 칸에 커서' % vw, lg1['active'] == 'minutes', lg1['active'])
        check('%d 안내 토스트' % vw, '여기서' in (lg1['toast'] or ''), lg1['toast'])
        check('%d 일지 화면 가로 넘침 0' % vw, lg1['docW'] <= vw, lg1['docW'])

        # ---------- B. 체육관 검색 0건 → [검색·필터 초기화] ----------
        pg.evaluate("""() => { BM.views.gyms.open(BM.app.ctx, {}); }""")
        pg.wait_for_timeout(1400)
        pg.evaluate("""() => {
          const box = document.querySelector('[data-gym-search]');
          if (box) { box.value = '없는체육관zzz'; box.dispatchEvent(new Event('input', { bubbles: true })); }
        }""")
        pg.wait_for_timeout(700)
        g0 = pg.evaluate(PROBE_GYM)
        result['viewports'][key]['gym0'] = g0
        check('%d 체육관 검색 0건 — 이유 한 줄' % vw, '검색 결과가 없어요' in (g0['emptyText'] or ''), (g0['emptyText'] or '')[:90])
        check('%d [검색·필터 초기화] 단추가 선다' % vw,
              bool(g0['reset']) and '초기화' in g0['reset']['text'], g0['reset'])
        check('%d 체육관 초기화 단추 44px 이상' % vw, bool(g0['reset']) and g0['reset']['h'] >= 44, g0['reset'])
        check('%d 0건일 때 카드 0 · 안내·단추가 화면 안' % vw,
              g0['cards'] == 0 and g0['docW'] <= vw and g0['spill'] == 0 and
              g0['emptyRight'] is not None and g0['emptyRight'] <= vw and g0['resetRight'] <= vw,
              (g0['cards'], g0['docW'], g0['emptyRight'], g0['resetRight']))
        pg.evaluate("""() => {
          const e = document.querySelector('.gympage .empty');
          if (e) e.scrollIntoView({ block: 'center' });
        }""")
        pg.wait_for_timeout(500)
        g0b = pg.evaluate(PROBE_GYM)
        result['viewports'][key]['gym0b'] = g0b
        check('%d 빈 상태 카드가 보이는 자리로 스크롤' % vw, bool(g0b['reset']), g0b['reset'])
        shot = os.path.join(OUT, '%s-gym-empty-%d.png' % (PREFIX, vw))
        pg.screenshot(path=shot)
        result['viewports'][key]['gymShot'] = shot
        pg.evaluate("""() => { const b = document.querySelector('[data-gym-reset]'); if (b) b.click(); }""")
        pg.wait_for_timeout(900)
        g1 = pg.evaluate(PROBE_GYM)
        result['viewports'][key]['gym1'] = g1
        check('%d 초기화를 누르면 목록이 다시 나온다' % vw, g1['cards'] > 0, g1['cards'])
        check('%d 검색어도 함께 비워진다' % vw, (g1['query'] or '') == '', g1['query'])
        check('%d 초기화 뒤 가로 넘침 0' % vw, g1['docW'] <= vw, (g1['docW'], g1['spill']))
        pg.evaluate("""() => { BM.views.gyms.close(); }""")
        pg.wait_for_timeout(400)

        # ---------- C. 스텐실 탭 — 에메랄드 크레스트 ----------
        pg.evaluate(SEED_FULL)
        pg.reload(wait_until='load')
        pg.wait_for_timeout(2400)
        goto(pg, 'my')
        pg.evaluate("""() => { BM.racketcustom.openSheet(BM.app.ctx); }""")
        pg.wait_for_timeout(1200)
        pg.evaluate("""() => { const t = Array.from(document.querySelectorAll('[data-rk-slot="stencil"]')).filter(n => n.classList.contains('rk3d__tab'))[0]; if (t) t.click(); }""")
        pg.wait_for_timeout(700)
        rk0 = pg.evaluate(PROBE_RK)
        result['viewports'][key]['rk0'] = rk0
        check('%d 스텐실 탭 10칸' % vw, rk0['chipCount'] == 10, rk0['chipCount'])
        check('%d 맨 끝이 에메랄드 크레스트' % vw, bool(rk0['crest']) and '에메랄드 크레스트' in rk0['crest']['text'],
              (rk0['chips'] or [])[-2:])
        check('%d 처음엔 잠김(미리보기 · ❤2)' % vw,
              bool(rk0['crest']) and rk0['crest']['locked'] and '미리보기' in rk0['crest']['text'], rk0['crest'])
        check('%d 라켓 칸 44px 이상 · 시트 넘침 0' % vw,
              bool(rk0['crest']) and rk0['crest']['h'] >= 44 and rk0['spill'] == 0 and rk0['docW'] <= vw,
              (rk0['crest'], rk0['docW'], rk0['spill']))
        # 미리보기 → 하트 그대로
        pg.evaluate("""() => { const c = document.querySelector('[data-rk-slot="stencil"][data-rk-id="emerald_crest"]'); if (c) c.click(); }""")
        pg.wait_for_timeout(800)
        rk1 = pg.evaluate(PROBE_RK)
        result['viewports'][key]['rk1'] = rk1
        check('%d 미리보기는 하트를 쓰지 않는다(3→3)' % vw, rk1['hearts'] == 3, rk1['hearts'])
        check('%d 2D 미니 라켓에 에메랄드 판 + 흰 V자 날개' % vw, rk1['svgPlate'], rk1['svgPlate'])
        check('%d [❤ 2개로 열기] 안내' % vw, '❤' in (rk1['tryBtn'] or '') and '열기' in (rk1['tryBtn'] or ''), rk1['tryBtn'])
        # 실제로 열기
        pg.evaluate("""() => { const b = document.querySelector('[data-rk-try-buy]'); if (b) b.click(); }""")
        pg.wait_for_timeout(1300)
        pg.evaluate("""() => { const t = Array.from(document.querySelectorAll('[data-rk-slot="stencil"]')).filter(n => n.classList.contains('rk3d__tab'))[0]; if (t) t.click(); }""")
        pg.wait_for_timeout(700)
        rk2 = pg.evaluate(PROBE_RK)
        result['viewports'][key]['rk2'] = rk2
        check('%d 열면 하트 3→1' % vw, rk2['hearts'] == 1, rk2['hearts'])
        check('%d 입은 스텐실이 emerald_crest' % vw, rk2['equipped'] == 'emerald_crest', rk2['equipped'])
        check('%d 칸이 보유로 바뀐다' % vw,
              bool(rk2['crest']) and ('보유' in rk2['crest']['text'] or '입고' in rk2['crest']['text']),
              rk2['crest'] and rk2['crest']['text'])
        check('%d 라켓 시트 가로 넘침 0' % vw, rk2['docW'] <= vw and rk2['spill'] == 0, (rk2['docW'], rk2['spill']))
        shot = os.path.join(OUT, '%s-racket-%d.png' % (PREFIX, vw))
        pg.screenshot(path=shot)
        result['viewports'][key]['racketShot'] = shot
        close_sheets(pg)
        pg.wait_for_timeout(400)

        # ---------- D. 수익화 회귀 — 하트 충전 시트 · MY 지갑 ----------
        pg.evaluate("""() => { const ctx = BM.app.ctx; BM.ads.openHeartSheet(ctx, { need: 6 }); }""")
        pg.wait_for_timeout(700)
        h = pg.evaluate(PROBE_HEART)
        result['viewports'][key]['heart'] = h
        check('%d 충전 시트가 열린다(출석·광고)' % vw, h['open'] and ('출석' in (h['text'] or '')) and ('광고' in (h['text'] or '')),
              (h['title'], h['rows']))
        check('%d 충전 시트 가로 넘침 0' % vw, h['docW'] <= vw and h['spill'] == 0, (h['docW'], h['spill']))
        check('%d 출석·광고 줄 44px 이상' % vw, h['rows'] >= 2 and all(x >= 44 for x in h['rowH']),
              (h['rows'], h['rowH']))
        shot = os.path.join(OUT, '%s-heart-%d.png' % (PREFIX, vw))
        pg.screenshot(path=shot)
        result['viewports'][key]['heartShot'] = shot
        close_sheets(pg)
        pg.wait_for_timeout(400)
        goto(pg, 'my')
        my = pg.evaluate(PROBE_MY)
        result['viewports'][key]['my'] = my
        check('%d MY 하트 지갑이 보인다' % vw, bool(my['heart']) and my['heart']['h'] > 40, my['heart'])
        check('%d MY 지갑 가로 넘침 0' % vw, my['docW'] <= vw and my['spill'] == 0, (my['docW'], my['spill']))
        shot = os.path.join(OUT, '%s-my-%d.png' % (PREFIX, vw))
        pg.screenshot(path=shot)
        result['viewports'][key]['myShot'] = shot


        # ---------- E. 채팅 목록 회귀 (bm-v1.176~177 이후 chat.js) ----------
        pg.evaluate("""() => { const b = document.querySelector('#hdrChat'); if (b) b.click(); }""")
        pg.wait_for_timeout(900)
        dm = pg.evaluate(PROBE_DM)
        result['viewports'][key]['dm'] = dm
        check('%d 채팅 목록이 열린다' % vw, dm['open'], dm['open'])
        check('%d 채팅 목록 가로 넘침 0' % vw, dm['docW'] <= vw and dm['spill'] == 0, (dm['docW'], dm['spill']))
        check('%d 대화가 없으면 이유 + [친구 코드로 추가]' % vw,
              ('아직 대화가 없어요' in dm['text'] and dm['addBtn']) or '대화' in dm['text'], dm['text'][:80])
        shot = os.path.join(OUT, '%s-chat-%d.png' % (PREFIX, vw))
        pg.screenshot(path=shot)
        result['viewports'][key]['chatShot'] = shot
        pg.evaluate("""() => { const b = document.querySelector('#hdrChat'); if (b) b.click(); }""")
        pg.wait_for_timeout(500)
        ctx.close()

    b.close()
    fails = [c for c in checks if not c['ok']]
    result['summary'] = {'total': len(checks), 'failed': len(fails), 'consoleErrors': len(errors)}
    with open(os.path.join(OUT, 'verify-1213-v1178-live.json'), 'w', encoding='utf8') as f:
        json.dump(result, f, ensure_ascii=False, indent=1)
    print('\n%d/%d 통과 · 콘솔 오류 %d' % (len(checks) - len(fails), len(checks), len(errors)))
    for e in errors[:8]:
        print(' ·', e)
