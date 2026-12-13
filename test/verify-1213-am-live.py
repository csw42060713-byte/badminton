"""bm-v1.181.0 라이브 점검 — 12/13 아침 동호인 사용성 점검 3건 (390×844 · 320×568)

  ① 1:1 매칭 — [전체]로 쉬는 선수까지 본 뒤 [지역: 서울]을 골라도 전체 선수 보기가 풀리지 않고
     쉬고 있는 서울 선수(발놀림장인·콕콕이)가 '휴식 중' 배지로 남는다(서울 3명).
  ② 필터 패널 — [지역] 버튼 하나를 누르면 그 패널만 열리고(다른 세 줄은 접힘),
     줄의 [전체]는 그 조건만 풀며 급수 등 다른 조건·전체 선수 보기는 그대로 남는다.
  ③ 선수 프로필 모달 — 하트 안내·주 체육관 지도가 한 번씩만, 목록의 '휴식 중'과 같은 배지.

  실행: LD_LIBRARY_PATH=/workspace/.libs/root/usr/lib/x86_64-linux-gnu python3 test/verify-1213-am-live.py
"""
import json, os, urllib.request
from playwright.sync_api import sync_playwright

BASE = 'https://csw42060713-byte.github.io/badminton/?nocache=181'
OUT = '/workspace/downloads'
VER = 'v1.181.0'

AUTH = r"""
() => {
  localStorage.clear(); sessionStorage.clear();
  localStorage.setItem('bm_backend_v1', JSON.stringify('local'));
  localStorage.setItem('bm_seen_v1', JSON.stringify(true));
  localStorage.setItem('bm_auth_v1', JSON.stringify({ kind:'guest', guest:true, name:'조환비', at:new Date().toISOString(),
    onboardedAt:'2026-11-01 09:00:00',
    profile:{ nick:'조환비', level:'C조', discipline:'복식', region:'경기', club:'나래울', onboardedAt:'2026-11-01 09:00:00' } }));
  return true;
}
"""

SEED = r"""
() => {
  const D = BM.domain;
  const now = new Date();
  const p2 = n => String(n).padStart(2,'0');
  const stamp = off => { const d = new Date(now.getTime() + off*86400000);
    return d.getFullYear()+'-'+p2(d.getMonth()+1)+'-'+p2(d.getDate())+' 12:00:00'; };
  const rows = [];
  rows.push(D.toRow({ id:'pf_me', type:'프로필', createdAt:'2026-11-01 09:00:00', nick:'조환비', userKey:'demo_me',
    level:'C조', discipline:'복식', region:'경기', club:'나래울', theme:{ theme:'th_def', avatar:'🦋' } }));
  rows.push(D.toRow({ id:'mp_me', type:'매칭프로필', createdAt:'2026-11-01 09:00:00', userKey:'demo_me', nick:'조환비',
    payload:{ region:'경기', level:'C조', discipline:'복식', club:'나래울', availability:'주말', experience:'2~5년',
      bio:'주말에 같이 쳐요', avatar:'🦋', gender:'남성' } }));
  const people = [
    ['u_suttle','셔틀버스','경기',2,'남성'],
    ['u_net','네트앞여우','서울',1,'여성'],
    ['u_chi','콕집사','경기',20,'남성'],
    ['u_foot','발놀림장인','서울',30,'남성'],
    ['u_koala','콕콕이','서울',45,'남성']
  ];
  people.forEach(([key,nick,region,ago,gender]) => {
    const at = stamp(-ago);
    rows.push(D.toRow({ id:'p_'+key, type:'프로필', createdAt:at, userKey:key, nick:nick, level:'C조', discipline:'복식', bio:'주말에 같이 쳐요' }));
    rows.push(D.toRow({ id:'mp_'+key, type:'매칭프로필', createdAt:at, userKey:key, nick:nick,
      payload:{ region:region, level:'C조', discipline:'복식', club:'나래울', availability:'주말', experience:'2~5년',
        bio:'주말에 같이 쳐요', avatar:'🏸', gender:gender } }));
  });
  localStorage.setItem('bm_rows_v1', JSON.stringify(rows));
  return { rows: rows.length };
}
"""

errors = []
EXT = ('accounts.google.com', 'gsi', 'tile.openstreetmap', 'google-analytics', 'googletag', 'jsdelivr', 'fonts.g')


def on_console(m):
    if m.type == 'error':
        loc = (getattr(m, 'location', None) or {}).get('url', '') or ''
        if not any(x in loc or x in m.text for x in EXT):
            errors.append('console.error: ' + m.text + (' @ ' + loc if loc else ''))


checks = []


def check(name, ok, detail=''):
    checks.append({'name': name, 'ok': bool(ok), 'detail': str(detail)[:400]})
    print(('  OK  ' if ok else '  FAIL ') + name + ((' / ' + str(detail)[:260]) if detail else ''), flush=True)


PROBE_FILTER = r"""
() => {
  const q = s => document.querySelector(s);
  const txt = el => el ? el.innerText.replace(/\s+/g,' ').trim() : '';
  const st = BM.app.ctx.store.state;
  const panels = Array.from(document.querySelectorAll('.fpanel'));
  const open = panels.filter(n => getComputedStyle(n).display !== 'none').map(n => n.getAttribute('data-panel'));
  const cards = Array.from(document.querySelectorAll('.pcard')).map(n => txt(n.querySelector('.pcard__name')));
  return {
    vw: innerWidth, docW: document.documentElement.scrollWidth,
    showRest: !!st.ui.matchShowRest, filter: st.ui.matchFilter, started: !!st.ui.matchStarted,
    openPanels: open, panelCount: panels.length,
    resultbar: txt(q('[data-region="results"] .resultbar')),
    cards: cards, restBadges: document.querySelectorAll('.pill--rest').length,
    quietBadges: document.querySelectorAll('.pill--quiet').length,
    empty: txt(q('[data-region="results"] .empty')),
    fsum: txt(q('.fsum')),
    toast: txt(q('#toast .toast__msg')),
    fbarH: (q('[data-fbar]') || {getBoundingClientRect:()=>({height:0})}).getBoundingClientRect().height,
    spill: Array.from(document.querySelectorAll('[data-region="filters"], [data-region="results"] *'))
      .filter(n => n.getBoundingClientRect().right > innerWidth + 1).length
  };
}
"""

PROBE_SHEET = r"""
() => {
  const q = s => document.querySelector(s);
  const txt = el => el ? el.innerText.replace(/\s+/g,' ').trim() : '';
  const sheet = q('#sheet');
  const body = sheet ? sheet.querySelector('.sheet__body') : null;
  const t = sheet ? txt(body) : '';
  return {
    vw: innerWidth, docW: document.documentElement.scrollWidth,
    open: !!sheet, title: txt(sheet ? sheet.querySelector('.sheet__head h2') : null),
    bodyText: t.slice(0, 500),
    heartCount: (t.match(/수락 시/g) || []).length,
    gymCount: sheet ? sheet.querySelectorAll('[data-gym-open]').length : -1,
    restPill: sheet ? sheet.querySelectorAll('.pill--rest').length : -1,
    quietPill: sheet ? sheet.querySelectorAll('.pill--quiet').length : -1,
    hasOldText: t.indexOf('오래전') >= 0,
    presence: sheet ? sheet.querySelectorAll('.presence').length : -1,
    pills: txt(sheet ? sheet.querySelector('.pp__pills') : null),
    meta: txt(sheet ? sheet.querySelector('.pp__meta') : null),
    spill: sheet ? Array.from(sheet.querySelectorAll('.sheet__body *'))
      .filter(n => n.getBoundingClientRect().right > innerWidth + 1).length : -1
  };
}
"""


def click(page, sel):
    page.evaluate("(s) => { const el = document.querySelector(s); if (el) el.scrollIntoView({block:'center'}); }", sel)
    page.wait_for_timeout(150)
    page.evaluate("(s) => { const el = document.querySelector(s); if (el) el.click(); }", sel)
    page.wait_for_timeout(500)


def live_text(path):
    req = urllib.request.Request(BASE.split('/badminton/')[0] + path, headers={'Cache-Control': 'no-cache', 'User-Agent': 'verify-1213-am'})
    with urllib.request.urlopen(req, timeout=30) as r:
        return r.read().decode('utf-8', 'replace')


host = 'https://csw42060713-byte.github.io/badminton/'
sw = live_text('/badminton/sw.js')
app = live_text('/badminton/app.js')
push = live_text('/badminton/js/push.js')
r3 = live_text('/badminton/js/racket3d.js')
styles = live_text('/badminton/styles.css')
index = live_text('/badminton/index.html')
twa = json.loads(live_text('/badminton/twa-manifest.json'))
storejs = live_text('/badminton/js/store.js')
matchjs = live_text('/badminton/js/views/matching.js')

check('배포 파일 · sw.js %s' % VER, "var VERSION = 'bm-v1.181.0'" in sw, sw[sw.find('var VERSION'):sw.find('var VERSION') + 40])
check('배포 파일 · app.js', "version: 'v1.181.0'" in app)
check('배포 파일 · js/push.js', "version: 'v1.181.0'" in push)
check('배포 파일 · js/racket3d.js REV', "var REV = '1.181.0'" in r3)
check('배포 파일 · styles.css?v=20261213-3', 'styles.css?v=20261213-3' in index)
check('배포 파일 · twa-manifest.json', twa.get('appVersionName') == '1.181.0' and twa.get('appVersion') == '1.181.0' and twa.get('appVersionCode') == 177, twa.get('appVersionName'), )
check('배포 파일 · store.js clearMatchFilterKey', 'clearMatchFilterKey' in storejs and 'matchShowRest = false' not in storejs.split('setFilter: function')[1].split('setMatchQuery: function')[0])
check('배포 파일 · matching.js restBadge', 'function restBadge' in matchjs and 'clearMatchFilterKey' in matchjs)

with sync_playwright() as p:
    b = p.chromium.launch(args=['--disable-dev-shm-usage', '--no-sandbox', '--disable-gpu'])
    for vw, vh in ((390, 844), (320, 568)):
        ctx = b.new_context(viewport={'width': vw, 'height': vh}, device_scale_factor=2 if vw == 390 else 1,
                            is_mobile=True, has_touch=True, locale='ko-KR', service_workers='block')
        ctx.route('**/*', lambda rt: rt.abort() if any(x in rt.request.url for x in ('supabase.co', 'jsdelivr', 'tile.openstreetmap', 'fonts.g', 'google-analytics', 'googletag')) else rt.continue_())
        page = ctx.new_page()
        page.on('console', on_console)
        page.on('pageerror', lambda e: errors.append('pageerror: ' + str(e)))
        page.goto(BASE, wait_until='load')
        page.evaluate(AUTH)
        page.reload(wait_until='load')
        page.wait_for_timeout(400)
        page.evaluate(SEED)
        page.reload(wait_until='load')
        page.wait_for_timeout(2800)
        ver = page.evaluate("() => BM.app.version")
        check('%d 앱 부팅 · BM.app.version %s' % (vw, VER), ver == VER, ver)

        page.evaluate("() => { location.hash = '#/matching'; }")
        page.wait_for_timeout(900)

        # ================= ① 전체 선수 보기 + 지역: 서울 =================
        click(page, '[data-act="show-all"]')
        base = page.evaluate(PROBE_FILTER)
        check('%d ① [전체]를 누르면 쉬는 선수까지 5명' % vw, len(base['cards']) == 5, base['cards'])
        check('%d ① 전체 선수 보기 켜짐' % vw, base['showRest'] is True, base['showRest'])

        click(page, '[data-filter-open="region"]')
        opened = page.evaluate(PROBE_FILTER)
        check('%d ② [지역]을 누르면 그 패널 하나만 열린다' % vw, opened['openPanels'] == ['region'], opened['openPanels'])
        check('%d ② 나머지 세 줄은 닫혀 있다' % vw, opened['panelCount'] == 4, opened['panelCount'])

        click(page, '[data-filter="region"][data-value="서울"]')
        sel = page.evaluate(PROBE_FILTER)
        check('%d ① 지역: 서울을 골라도 전체 선수 보기가 유지된다' % vw, sel['showRest'] is True, sel['showRest'])
        check('%d ① 쉬는 서울 선수 두 명이 가려지지 않는다' % vw,
              all(n in ' '.join(sel['cards']) for n in ('발놀림장인', '콕콕이')), sel['cards'])
        check('%d ① “0명 찾음 · 다들 쉬는 중”으로 가려지지 않음' % vw,
              ('0명 찾음' not in sel['resultbar']) and ('잠시 쉬는 중' not in sel['empty']),
              sel['resultbar'] + ' / ' + sel['empty'])
        check('%d ① 서울 3명 찾음' % vw, '3명 찾음' in sel['resultbar'], sel['resultbar'])
        check('%d ① 카드에 휴식 중 배지 2개' % vw, sel['restBadges'] == 2, sel['restBadges'])
        check('%d ① 가로 넘침 0' % vw, sel['docW'] <= vw and sel['spill'] == 0,
              'docW=%d spill=%s' % (sel['docW'], sel['spill']))
        if vw == 390:
            page.wait_for_timeout(2400)   # 안내 토스트가 사라진 뒤
            page.evaluate("() => { document.documentElement.style.scrollBehavior = 'auto'; window.scrollTo({ top: 180, behavior: 'instant' }); }")
            page.wait_for_timeout(900)
            page.screenshot(path=os.path.join(OUT, 'live-1213-am.png'))

        # ================= ② 줄의 [전체]는 그 조건만 =================
        click(page, '[data-filter-open="level"]')
        only = page.evaluate(PROBE_FILTER)
        check('%d ② [급수]를 누르면 지역 패널은 닫히고 급수만' % vw, only['openPanels'] == ['level'], only['openPanels'])
        click(page, '[data-filter="level"][data-value="C조"]')
        two = page.evaluate(PROBE_FILTER)
        check('%d ② 급수 C조 + 지역 서울 두 조건' % vw,
              two['filter']['level'] == 'C조' and two['filter']['region'] == '서울', two['filter'])
        check('%d ② 두 조건에서도 전체 선수 보기 유지' % vw, two['showRest'] is True, two['showRest'])

        click(page, '[data-filter-open="region"]')
        click(page, '[data-panel="region"] [data-filter="region"][data-value="전체"]')
        one = page.evaluate(PROBE_FILTER)
        check('%d ② 지역 줄의 [전체]는 지역만 푼다' % vw, one['filter']['region'] == '', one['filter'])
        check('%d ② 급수 C조는 그대로 남는다' % vw, one['filter']['level'] == 'C조', one['filter'])
        check('%d ② “지역 조건만 풀었어요” 안내' % vw, '지역 조건만 풀었어요' in one['toast'], one['toast'])
        check('%d ② 전체 선수 보기도 그대로' % vw, one['showRest'] is True, one['showRest'])
        check('%d ② 가로 넘침 0(필터 줄)' % vw, one['docW'] <= vw and one['spill'] == 0,
              'docW=%d spill=%s fbarH=%.0f' % (one['docW'], one['spill'], one['fbarH']))

        # ================= ③ 선수 프로필 모달 =================
        click(page, '[data-player="u_chi"] [data-open-profile]')
        sh = page.evaluate(PROBE_SHEET)
        check('%d ③ 프로필 모달 열림' % vw, sh['open'], sh['title'])
        check('%d ③ 하트 안내는 한 번' % vw, sh['heartCount'] == 1, sh['heartCount'])
        check('%d ③ 주 체육관 지도 버튼도 한 번' % vw, sh['gymCount'] == 1, sh['gymCount'])
        check('%d ③ 목록과 같은 휴식 중 배지' % vw, sh['restPill'] == 1 and sh['pills'].count('휴식 중') >= 1, sh['pills'])
        check('%d ③ 모달에 오래전이 따로 나오지 않음' % vw, (not sh['hasOldText']) and sh['quietPill'] == 0, sh['bodyText'][:120])
        check('%d ③ 머리말은 지역만' % vw, sh['meta'] == '경기', sh['meta'])
        check('%d ③ 모달 가로 넘침 0' % vw, sh['spill'] == 0, sh['spill'])
        if vw == 390:
            page.wait_for_timeout(2400)   # 안내 토스트가 사라진 뒤
            page.screenshot(path=os.path.join(OUT, 'live-1213-am-modal.png'))

        check('%d 콘솔 오류 0 · 예외 0' % vw, len(errors) == 0, errors[:3])
        page.evaluate("() => { const b = document.querySelector('#sheet [data-close]'); if (b) b.click(); }")
        page.wait_for_timeout(300)
        if vw == 320:
            page.wait_for_timeout(600)
            page.screenshot(path=os.path.join(OUT, 'live-1213-am-320.png'))
        ctx.close()
    b.close()

bad = [c for c in checks if not c['ok']]
json.dump({'checks': checks, 'errors': errors, 'ok': not bad}, open(os.path.join(OUT, 'verify-1213-am-live.json'), 'w'), ensure_ascii=False, indent=1)
print('\n%d/%d 통과%s' % (len(checks) - len(bad), len(checks), (' · 실패 %d' % len(bad)) if bad else ''))
if bad:
    for c in bad:
        print('  FAIL ' + c['name'] + ' / ' + c['detail'])
    raise SystemExit(1)
