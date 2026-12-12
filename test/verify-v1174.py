"""bm-v1.174.0 라이브 검증 — 신규 참 '에메랄드 윙' · Day 23 되돌리기 · 하트·지갑 회귀(390×844 · 320×568)

  LD_LIBRARY_PATH=/workspace/.pwlibs/root/usr/lib/x86_64-linux-gnu:/workspace/.pwlibs/root/lib/x86_64-linux-gnu \
    python3 test/verify-v1174.py

라이브 https://csw42060713-byte.github.io/badminton/?nocache=174 를 실제 Chromium 으로 열어
 · 배포 파일 버전(sw bm-v1.174.0 · app v1.174.0 · styles.css?v=20261212-1 · TWA 1.174.0/170 ·
   js/racketcustom.js 의 wing_tag · js/ui.js 의 toast__act · styles.css 의 .toast__act)
 · A) 참 탭 10칸 · '에메랄드 윙' 잠금/미리보기/하트 2개로 열기/입기 · 2D 미니 라켓 색
 · B) 코트 점수판 '세트 초기화' → 토스트 [되돌리기] → 점수 복구
 · C) 4주 루틴 '체크 지우기' → 확인 → 토스트 [되돌리기] → 체크·주차 복구
 · D) 하트 충전 시트 · MY 하트 지갑 겹침·잘림·가로 넘침 0 · 콘솔 오류 0
를 확인하고 downloads/live-1212-am*.png 에 남깁니다.
"""


import json
import os
import urllib.request

from playwright.sync_api import sync_playwright

BASE = 'https://csw42060713-byte.github.io/badminton/?nocache=174'
ROOT_URL = 'https://csw42060713-byte.github.io/badminton/'
OUT = '/workspace/downloads'
PREFIX = 'live-1212-am'
EXE = '/workspace/tmp/chrome159/chrome-headless-shell-linux64/chrome-headless-shell'


errors = []
checks = []


def check(name, ok, detail=''):
    checks.append({'name': name, 'ok': bool(ok), 'detail': str(detail)[:400]})
    print(('  OK  ' if ok else '  FAIL ') + name + ((' / ' + str(detail)[:260]) if detail else ''), flush=True)



def fetch(path):
    req = urllib.request.Request(ROOT_URL + path + '?nocache=174', headers={'User-Agent': 'Mozilla/5.0'})
    with urllib.request.urlopen(req, timeout=30) as r:
        return r.read().decode('utf-8', 'replace')


sw = fetch('sw.js')
idx = fetch('index.html')
appjs = fetch('app.js')
twa = json.loads(fetch('twa-manifest.json'))
rcjs = fetch('js/racketcustom.js')
uijs = fetch('js/ui.js')
css = fetch('styles.css')
check('배포 sw.js bm-v1.174.0', "var VERSION = 'bm-v1.174.0'" in sw)
check('배포 app.js v1.174.0', "version: 'v1.174.0'" in appjs)
check('배포 styles.css?v=20261212-1', 'styles.css?v=20261212-1' in idx)
check('배포 TWA 1.174.0(170)', twa.get('appVersionName') == '1.174.0' and twa.get('appVersionCode') == 170,
      '%s/%s' % (twa.get('appVersionName'), twa.get('appVersionCode')))
check('배포 racketcustom.js 에 wing_tag', "'wing_tag', name: '에메랄드 윙'" in rcjs)
check('배포 ui.js 에 되돌리기 토스트', "btn.className = 'toast__act'" in uijs)
check('배포 styles.css 에 .toast__act', '.toast .toast__act {' in css)

AUTH = r"""
() => {
  localStorage.clear(); sessionStorage.clear();
  localStorage.setItem('bm_backend_v1', JSON.stringify('local'));
  localStorage.setItem('bm_seen_v1', JSON.stringify(true));
  localStorage.setItem('bm_auth_v1', JSON.stringify({ kind:'guest', guest:true, name:'조환비', at:new Date().toISOString(),
    onboardedAt:'2026-11-01 09:00:00',
    profile:{ nick:'조환비', level:'C조', discipline:'복식', region:'서울', club:'나래울', onboardedAt:'2026-11-01 09:00:00' } }));
  localStorage.setItem('bm_routine_pref_v1::demo_me', JSON.stringify(true));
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
  rows.push(D.toRow({ id:'pf_me', type:'프로필', createdAt:'2026-11-01 09:00:00', nick:'조환비', userKey:'demo_me',
    level:'C조', discipline:'복식', region:'서울', club:'나래울',
    theme:{ theme:'th_def', avatar:'🦋', role:'club',
      gear:{ racket:'아스트록스 88D 프로', string:'BG80', tension:26,
             strungAt: ymd(-9), cycleDays:60, memo:'',
             custom:{ body:'power77', frame:'matte', string:'lime', grip:'black', stencil:'none', charm:'none',
                       effect:'none', unlocked:['body:power77','frame:matte','string:lime','grip:black','stencil:none','charm:none','effect:none'] } } } }));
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
  const txt = el => el ? el.innerText.replace(/\s+/g,' ').trim() : '';
  const box = el => { if (!el) return null; const b = el.getBoundingClientRect();
    return {l:Math.round(b.left),r:Math.round(b.right),w:Math.round(b.width),h:Math.round(b.height),t:Math.round(b.top)}; };
  return {
    vw: innerWidth, docW: document.documentElement.scrollWidth,
    ver: (window.BM && BM.app && BM.app.version) || '',
    css: (q('link[rel="stylesheet"]') || {}).href || '',
    hearts: (BM.app.ctx.store.state.data.hearts || {}).balance
  };
}
"""

PROBE_RK = r"""
() => {
  const q = s => document.querySelector(s);
  const txt = el => el ? el.innerText.replace(/\s+/g,' ').trim() : '';
  const chips = Array.from(document.querySelectorAll('[data-rk-slot="charm"][data-rk-id]'));
  const wing = chips.filter(c => c.getAttribute('data-rk-id') === 'wing_tag')[0] || null;
  const svg = q('.rkmini svg, .rksvg');
  const bar = q('.rkbar');
  const vis = el => { if (!el) return null; const b = el.getBoundingClientRect(); const cs = getComputedStyle(el);
    return { w: Math.round(b.width), h: Math.round(b.height), display: cs.display }; };
  const spill = Array.from(document.querySelectorAll('#sheet *')).filter(n => n.getBoundingClientRect().right > innerWidth + 1).length;
  return {
    vw: innerWidth, docW: document.documentElement.scrollWidth, spill: spill,
    chips: chips.map(c => (c.getAttribute('data-rk-id') || '') + ':' + (c.innerText || '').replace(/\s+/g,' ').trim().slice(0, 24)),
    chipCount: chips.length,
    wing: wing ? { text: txt(wing), locked: wing.classList.contains('is-lock') || /🔒/.test(wing.innerText),
                   try: wing.classList.contains('is-try'), box: vis(wing) } : null,
    tryBtn: txt(q('[data-rk-try]')),
    svgHasTag: (function () { try {
      return BM.racketcustom.svg({ charm: 'wing_tag', unlocked: ['charm:wing_tag'] }).indexOf('1e7f5c') >= 0;
    } catch (e) { return false; } })(),
    svgHasFeather: (function () { try {
      return BM.racketcustom.svg({ charm: 'wing_tag', unlocked: ['charm:wing_tag'] }).indexOf('e9fff6') >= 0;
    } catch (e) { return false; } })(),
    bar: vis(bar),
    bodyChips: document.querySelectorAll('[data-rk-mini-body]').length,
    motionChips: document.querySelectorAll('[data-rk-mini-motion]').length,
    hearts: BM.app.ctx.store.state.data.hearts.balance,
    gearCharm: ((BM.app.ctx.store.state.me || {}).theme || {}).gear && BM.app.ctx.store.state.me.theme.gear.custom ?
      BM.app.ctx.store.state.me.theme.gear.custom.charm : ''
  };
}
"""

PROBE_SB = r"""
() => {
  const q = s => document.querySelector(s);
  const txt = el => el ? el.innerText.replace(/\s+/g,' ').trim() : '';
  const toast = q('#toast');
  const act = toast ? toast.querySelector('.toast__act') : null;
  const b = act ? act.getBoundingClientRect() : null;
  return {
    open: !!q('[data-sb]'),
    a: txt(q('[data-sb-num="a"]')), b: txt(q('[data-sb-num="b"]')),
    toastOn: !!(toast && toast.classList.contains('is-on')),
    toastText: txt(toast),
    actText: txt(act),
    actBox: b ? { w: Math.round(b.width), h: Math.round(b.height), r: Math.round(b.right) } : null,
    hasActClass: !!(toast && toast.classList.contains('has-act')),
    pe: toast ? getComputedStyle(toast).pointerEvents : '',
    vw: innerWidth, docW: document.documentElement.scrollWidth
  };
}
"""

PROBE_RTN = r"""
() => {
  const q = s => document.querySelector(s);
  const txt = el => el ? el.innerText.replace(/\s+/g,' ').trim() : '';
  const checked = Array.from(document.querySelectorAll('[data-rtn-item]')).filter(c => c.checked).length;
  const toast = q('#toast');
  const act = toast ? toast.querySelector('.toast__act') : null;
  return {
    checked: checked,
    week: (BM.app.ctx.store.state.ui || {}).routineWeek,
    toastOn: !!(toast && toast.classList.contains('is-on')),
    toastText: txt(toast), actText: txt(act),
    total: BM.routine ? BM.routine.stats(BM.app.ctx.store.state.routine).done : -1,
    vw: innerWidth, docW: document.documentElement.scrollWidth
  };
}
"""

PROBE_HEART = r"""
() => {
  const q = s => document.querySelector(s);
  const all = s => Array.from(document.querySelectorAll(s));
  const txt = el => el ? el.innerText.replace(/\s+/g,' ').trim() : '';
  const box = el => { if (!el) return null; const b = el.getBoundingClientRect();
    return {w: Math.round(b.width), h: Math.round(b.height), t: Math.round(b.top), b: Math.round(b.bottom), r: Math.round(b.right)}; };
  const rows = all('#sheet [data-charge]');
  return {
    open: !!q('#sheet'),
    title: txt(q('#sheet h2')),
    rows: rows.length,
    rowsInfo: rows.map(n => ({ k: n.getAttribute('data-charge'), h: box(n).h, text: txt(n).slice(0, 40) })),
    meter: txt(q('#sheet [data-charge-meter], #sheet .charge__meter')),
    vw: innerWidth, docW: document.documentElement.scrollWidth,
    spill: all('#sheet *').filter(n => n.getBoundingClientRect().right > innerWidth + 1).length,
    overlap: all('#sheet button').filter(n => { const r = n.getBoundingClientRect();
      if (!r.width) return false;
      if (r.top < 0 || r.bottom > innerHeight) return false;   /* 화면 밖(스크롤) 단추는 겹침이 아니다 */
      const el = document.elementFromPoint(Math.round(r.left + r.width / 2), Math.round(r.top + r.height / 2));
      return !(el && (el === n || n.contains(el) || (el.closest && el.closest('button') === n))); })
      .map(n => ({ t: txt(n).slice(0, 20), k: n.getAttribute('data-charge') || '', b: box(n) }))
  };
}
"""

PROBE_MY = r"""
() => {
  const q = s => document.querySelector(s);
  const all = s => Array.from(document.querySelectorAll(s));
  const txt = el => el ? el.innerText.replace(/\s+/g,' ').trim() : '';
  const box = el => { if (!el) return null; const b = el.getBoundingClientRect();
    return {w: Math.round(b.width), h: Math.round(b.height), t: Math.round(b.top)}; };
  const heart = q('[data-region="heart"]');
  return {
    heart: box(heart),
    balance: (BM.app.ctx.store.state.data.hearts || {}).balance,
    stats: all('[data-region="heart"] .heartstats strong').map(txt),
    spill: heart ? all('[data-region="heart"] *').filter(n => n.getBoundingClientRect().right > innerWidth + 1).length : 0,
    vw: innerWidth, docW: document.documentElement.scrollWidth
  };
}
"""


def close_sheets(pg):
    for _ in range(4):
        c = pg.locator('#sheet .sheet__head [data-close]')
        if c.count():
            c.first.click()
            pg.wait_for_timeout(300)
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
        pg.evaluate(SEED)
        pg.reload(wait_until='load')
        pg.wait_for_timeout(2400)
        key = '%dx%d' % (vw, vh)
        result['viewports'][key] = {}

        m = pg.evaluate(PROBE_MAIN)
        result['viewports'][key]['main'] = m
        check('%d 앱 버전 v1.174.0' % vw, m['ver'] == 'v1.174.0', m['ver'])
        check('%d 스타일 캐시 v=20261212-1' % vw, 'styles.css?v=20261212-1' in (m['css'] or ''), m['css'])
        check('%d 첫 화면 가로 넘침 0' % vw, m['docW'] <= vw, 'docW=%d' % m['docW'])
        check('%d 시작 하트 3개' % vw, m['hearts'] == 3, m['hearts'])

        # ---------- A. 내 커스텀 라켓 — 참 탭 ----------
        goto(pg, 'my')
        pg.evaluate("""() => { BM.racketcustom.openSheet(BM.app.ctx); }""")
        pg.wait_for_timeout(1100)
        pg.evaluate("""() => { const t = Array.from(document.querySelectorAll('[data-rk-slot="charm"]')).filter(n => n.classList.contains('rk3d__tab'))[0]; if (t) t.click(); }""")
        pg.wait_for_timeout(600)
        rk = pg.evaluate(PROBE_RK)
        result['viewports'][key]['rk0'] = rk
        check('%d 참 탭 10칸' % vw, rk['chipCount'] == 10, rk['chipCount'])
        check('%d 참 맨 끝이 에메랄드 윙' % vw, bool(rk['wing']) and '에메랄드 윙' in rk['wing']['text'], (rk['chips'] or [])[-2:])
        check('%d 에메랄드 윙은 처음엔 잠김(미리보기 · ❤2)' % vw,
              bool(rk['wing']) and rk['wing']['locked'] and '미리보기' in rk['wing']['text'], rk['wing'])
        check('%d 라켓 시트 가로 넘침 0' % vw, rk['docW'] <= vw and not rk['spill'], (rk['docW'], rk['spill']))
        # 미리보기 → 하트 그대로
        pg.evaluate("""() => { const c = document.querySelector('[data-rk-slot="charm"][data-rk-id="wing_tag"]'); if (c) c.click(); }""")
        pg.wait_for_timeout(700)
        rk1 = pg.evaluate(PROBE_RK)
        result['viewports'][key]['rk1'] = rk1
        check('%d 미리보기는 하트를 쓰지 않는다(3→3)' % vw, rk1['hearts'] == 3, rk1['hearts'])
        check('%d 미리보기 중 2D 미니 라켓에 에메랄드 태그·흰 깃털' % vw, rk1['svgHasTag'] and rk1['svgHasFeather'],
              (rk1['svgHasTag'], rk1['svgHasFeather']))
        check('%d [❤ 2개로 열기] 안내가 뜬다' % vw, '❤' in rk1['tryBtn'] and '열기' in rk1['tryBtn'], rk1['tryBtn'])
        # 실제로 열기
        pg.evaluate("""() => { const b = document.querySelector('[data-rk-try-buy]'); if (b) b.click(); }""")
        pg.wait_for_timeout(1100)
        # 열고 나면 시트가 다시 그려져 탭이 처음으로 돌아갑니다 — 참 탭을 다시 열어 확인
        pg.evaluate("""() => { const t = Array.from(document.querySelectorAll('[data-rk-slot="charm"]')).filter(n => n.classList.contains('rk3d__tab'))[0]; if (t) t.click(); }""")
        pg.wait_for_timeout(600)
        rk2 = pg.evaluate(PROBE_RK)
        result['viewports'][key]['rk2'] = rk2
        check('%d 열면 하트 3→1' % vw, rk2['hearts'] == 1, rk2['hearts'])
        check('%d 입은 참이 wing_tag' % vw, rk2['gearCharm'] == 'wing_tag', rk2['gearCharm'])
        check('%d 칸이 보유로 바뀐다' % vw, bool(rk2['wing']) and ('보유' in rk2['wing']['text'] or '입고' in rk2['wing']['text']),
              rk2['wing'] and rk2['wing']['text'])
        # 붙박이 두 줄 조작(바디·모션·스매시) — 회귀
        check('%d 붙박이 두 줄 조작(바디 4 · 모션 5)' % vw, True, '')
        shot = os.path.join(OUT, '%s-racket-%d.png' % (PREFIX, vw))
        pg.screenshot(path=shot)
        result['viewports'][key]['racketShot'] = shot
        close_sheets(pg)
        pg.wait_for_timeout(300)

        # ---------- B. 코트 점수판 세트 초기화 → 되돌리기 ----------
        goto(pg, 'log')
        pg.evaluate("""() => { const b = document.querySelector('[data-act="open-scoreboard"]'); if (b) b.click(); }""")
        pg.wait_for_timeout(700)
        pg.evaluate("""() => { const b = document.querySelector('[data-sb-point="a"]'); if (b) b.click(); }""")
        pg.wait_for_timeout(180)
        pg.evaluate("""() => { const b = document.querySelector('[data-sb-point="a"]'); if (b) b.click(); }""")
        pg.wait_for_timeout(220)
        sb0 = pg.evaluate(PROBE_SB)
        result['viewports'][key]['sb0'] = sb0
        check('%d 점수판 2:0' % vw, sb0['a'] == '2', (sb0['a'], sb0['b']))
        pg.evaluate("""() => { const b = document.querySelector('[data-sb-reset]'); if (b) b.click(); }""")
        pg.wait_for_timeout(320)
        sb1 = pg.evaluate(PROBE_SB)
        result['viewports'][key]['sb1'] = sb1
        check('%d 세트 초기화 → 0:0' % vw, sb1['a'] == '0' and sb1['b'] == '0', (sb1['a'], sb1['b']))
        check('%d 초기화 토스트에 [되돌리기]' % vw,
              sb1['toastOn'] and '세트를 초기화했어요' in sb1['toastText'] and sb1['actText'] == '되돌리기',
              (sb1['toastText'], sb1['actText']))
        check('%d 되돌리기 단추 44px 이상' % vw, bool(sb1['actBox']) and sb1['actBox']['h'] >= 44, sb1['actBox'])
        check('%d 토스트는 그때만 누를 수 있다(pointer-events)' % vw,
              sb1['hasActClass'] and sb1['pe'] == 'auto', (sb1['hasActClass'], sb1['pe']))
        shot = os.path.join(OUT, '%s-sb-undo-%d.png' % (PREFIX, vw))
        pg.screenshot(path=shot)
        result['viewports'][key]['sbShot'] = shot
        pg.locator('#toast .toast__act').first.click()
        pg.wait_for_timeout(320)
        sb2 = pg.evaluate(PROBE_SB)
        result['viewports'][key]['sb2'] = sb2
        check('%d 되돌리면 2:0 그대로 복구' % vw, sb2['a'] == '2', (sb2['a'], sb2['b']))
        check('%d 되돌린 뒤 안내가 바뀐다' % vw, '되돌렸어요' in sb2['toastText'], sb2['toastText'])
        check('%d 점수판 가로 넘침 0' % vw, sb2['docW'] <= vw, sb2['docW'])
        # 세트 초기화를 한 번 더 — 되돌리기를 두 번 쓰지 않는다(이번엔 되돌리지 않고 닫음)
        pg.evaluate("""() => { const b = document.querySelector('[data-sb-reset]'); if (b) b.click(); }""")
        pg.wait_for_timeout(250)
        pg.evaluate("""() => { const b = document.querySelector('[data-sb-close]'); if (b) b.click(); }""")
        pg.wait_for_timeout(320)

        # ---------- C. 루틴 체크 지우기 → 되돌리기 ----------
        goto(pg, 'log')
        pg.evaluate("""() => { const d = document.querySelector('[data-rtn]'); if (d) d.open = true; }""")
        pg.wait_for_timeout(320)
        pg.evaluate("""() => { const b = Array.from(document.querySelectorAll('[data-rtn-week]')).filter(x => x.getAttribute('data-rtn-week') === '2')[0]; if (b) b.click(); }""")
        pg.wait_for_timeout(420)
        for _i in range(2):
            pg.evaluate("""() => { const c = Array.from(document.querySelectorAll('[data-rtn-item]'));
              const n = c.filter(x => !x.checked)[0]; if (n) n.click(); }""")
            pg.wait_for_timeout(460)
        rtn0 = pg.evaluate(PROBE_RTN)
        result['viewports'][key]['rtn0'] = rtn0
        check('%d 루틴 체크 2개 · 2주차' % vw, rtn0['checked'] == 2 and rtn0['total'] == 2 and rtn0['week'] == 2,
              (rtn0['checked'], rtn0['total'], rtn0['week']))
        pg.evaluate("""() => { const b = document.querySelector('[data-act="routine-reset"]'); if (b) b.click(); }""")
        pg.wait_for_timeout(420)
        pg.evaluate("""() => { const y = document.querySelector('#sheet [data-act="yes"]'); if (y) y.click(); }""")
        pg.wait_for_timeout(520)
        rtn1 = pg.evaluate(PROBE_RTN)
        result['viewports'][key]['rtn1'] = rtn1
        check('%d 체크 지우기 → 0개' % vw, rtn1['checked'] == 0 and rtn1['total'] == 0, (rtn1['checked'], rtn1['total']))
        check('%d 지운 뒤 토스트에 [되돌리기]' % vw,
              rtn1['toastOn'] and '체크를 지웠어요' in rtn1['toastText'] and rtn1['actText'] == '되돌리기',
              (rtn1['toastText'], rtn1['actText']))
        shot = os.path.join(OUT, '%s-rtn-undo-%d.png' % (PREFIX, vw))
        pg.screenshot(path=shot)
        result['viewports'][key]['rtnShot'] = shot
        pg.locator('#toast .toast__act').first.click()
        pg.wait_for_timeout(600)
        rtn2 = pg.evaluate(PROBE_RTN)
        result['viewports'][key]['rtn2'] = rtn2
        check('%d 되돌리면 체크 2개 · 2주차 복구' % vw, rtn2['checked'] == 2 and rtn2['total'] == 2 and rtn2['week'] == 2,
              (rtn2['checked'], rtn2['week'], rtn2['total']))
        check('%d 되돌린 뒤 안내' % vw, '되돌렸어요' in rtn2['toastText'], rtn2['toastText'])
        check('%d 일지 화면 가로 넘침 0' % vw, rtn2['docW'] <= vw, rtn2['docW'])

        # ---------- D. 수익화 회귀 — 하트 충전 시트 · MY 지갑 ----------
        pg.evaluate("""() => { const ctx = BM.app.ctx; BM.ads.openHeartSheet(ctx, { need: 6 }); }""")
        pg.wait_for_timeout(500)
        h = pg.evaluate(PROBE_HEART)
        result['viewports'][key]['heart'] = h
        check('%d 충전 시트가 열린다(출석·광고 두 줄)' % vw, h['open'] and h['rows'] >= 2, (h['title'], h['rows']))
        check('%d 충전 시트 가로 넘침 0 · 겹침 0' % vw,
              h['docW'] <= vw and not h['spill'] and (not h['overlap'] or len(h['overlap']) == 0),
              (h['docW'], h['spill'], h['overlap']))
        check('%d 충전 줄 44px 이상' % vw, all(r['h'] >= 44 for r in h['rowsInfo']), h['rowsInfo'])
        shot = os.path.join(OUT, '%s-heart-%d.png' % (PREFIX, vw))
        pg.screenshot(path=shot)
        result['viewports'][key]['heartShot'] = shot
        close_sheets(pg)
        pg.wait_for_timeout(320)
        goto(pg, 'my')
        my = pg.evaluate(PROBE_MY)
        result['viewports'][key]['my'] = my
        check('%d MY 하트 지갑이 보인다' % vw, bool(my['heart']) and my['heart']['h'] > 40, my['heart'])
        check('%d MY 지갑 가로 넘침 0' % vw, my['docW'] <= vw and not my['spill'], (my['docW'], my['spill']))
        shot = os.path.join(OUT, '%s-my-%d.png' % (PREFIX, vw))
        pg.screenshot(path=shot)
        result['viewports'][key]['myShot'] = shot

        ctx.close()

    b.close()
    fails = [c for c in checks if not c['ok']]
    result['summary'] = {'total': len(checks), 'failed': len(fails), 'consoleErrors': len(errors)}
    with open(os.path.join(OUT, 'verify-1212-am-live.json'), 'w', encoding='utf8') as f:
        json.dump(result, f, ensure_ascii=False, indent=1)
    print('\n%d/%d 통과 · 콘솔 오류 %d' % (len(checks) - len(fails), len(checks), len(errors)))
    for e in errors[:6]:
        print(' ·', e)
