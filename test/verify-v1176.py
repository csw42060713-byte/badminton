"""bm-v1.176.0 라이브 점검 — 12/12 아침 동호인 사용성 점검 3건 (390×844 · 320×568)

· https://csw42060713-byte.github.io/badminton/ 배포본을 그대로 봅니다(외부 도메인 요청은 막습니다).
· 체험(local) 모드 + 기기 저장으로만 확인합니다 → 서버 DB에는 아무것도 쓰지 않습니다.
  A) 배포 파일(sw·app·push·3D·index·twa) 버전 · 캐시 키
  B) ① 체육관 지도 '예시 동호인' 카드 → [예시 프로필 · 실제 동호인 찾기] 한 단추 → 1:1 매칭 탭
  C) ② 내 집 정하기 → '동탄'·'수원' 찾기 → 고른 곳이 기준점 · 반경 5km 다시 계산
  D) ③ 커뮤니티 '일지' → 최근 일지 불러오기 · 확인 줄 · 옛 글 '🏸 12/3컨디션…' 띄어쓰기
  E) 콘솔 오류 0 · 페이지 예외 0 · 가로 넘침 0
· 실행:
  LD_LIBRARY_PATH=/workspace/.libs/root/usr/lib/x86_64-linux-gnu python3 test/verify-v1176.py
"""
import json
import os
import urllib.request
from playwright.sync_api import sync_playwright

BASE = 'https://csw42060713-byte.github.io/badminton/'
OUT = '/workspace/downloads'


def fetch(path):
    with urllib.request.urlopen(BASE + path + '?nocache=1176', timeout=30) as r:
        return r.read().decode('utf-8', 'replace')


AUTH = r"""
() => {
  localStorage.clear(); sessionStorage.clear();
  localStorage.setItem('bm_backend_v1', JSON.stringify('local'));
  localStorage.setItem('bm_seen_v1', JSON.stringify(true));
  localStorage.setItem('bm_auth_v1', JSON.stringify({ kind:'guest', guest:true, name:'조환비', at:new Date().toISOString(),
    onboardedAt:'2026-11-01 09:00:00',
    profile:{ nick:'조환비', level:'C조', discipline:'복식', region:'서울', club:'나래울', onboardedAt:'2026-11-01 09:00:00' } }));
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
    theme:{ theme:'th_def', avatar:'🦋', role:'club', gear:{ racket:'아스트록스 88D 프로', string:'BG80', tension:26,
      strungAt: ymd(-9), cycleDays:60, memo:'', custom:{ body:'power77', frame:'frame_carbon', string:'string_bg80', grip:'grip_white', stencil:'', charm:'', effect:'', unlocked:[] } } } }));
  rows.push(D.toRow({ id:'rec_y', type:'기록', createdAt:stamp(-1,20,30), date:ymd(-1), nick:'조환비', userKey:'demo_me',
    cond:7, intensity:6, minutes:75, done:['스트록','풋워크'], weakness:['풋워크'], pain:['무릎'], games:[{a:21,b:18}], result:'승', note:'어제 저녁 랠리' }));
  /* 옛 버전이 남긴 일지 공유 글 — 날짜와 본문이 붙어 저장된 글 */
  rows.push(D.toRow({ id:'post_legacy', type:'소셜', createdAt:stamp(0,6,10), date:ymd(0), nick:'조환비', userKey:'demo_me',
    text:'12/3컨디션 6/10 · 아픈 곳 무릎', plan:{ topic:'일지' } }));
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


def open_map(page):
    page.evaluate("""() => {
      const st = BM.app.ctx.store.state;
      if (st.ui.matchTab) st.ui.matchTab = 'find';
      location.hash = '#/matching';
    }""")
    page.wait_for_timeout(800)
    entry = page.locator('[data-act="open-gym-map"]')
    if entry.count():
        entry.first.click()
    else:
        page.evaluate("() => BM.views.gyms.open(BM.app.ctx)")
    page.wait_for_timeout(900)


def shut_map(page):
    page.evaluate("""() => {
      const b = document.querySelector('#gympage [data-gym-close]');
      if (b) b.click();
    }""")
    page.wait_for_timeout(400)


def goto_tab(page, tab):
    page.evaluate("(t) => { location.hash = '#/' + t; }", tab)
    page.wait_for_timeout(700)


PROBE_ACT = r"""
() => {
  const q = s => document.querySelector(s);
  const txt = el => el ? el.innerText.replace(/\s+/g,' ').trim() : '';
  const act = q('.nearact');
  const b = act ? act.querySelector('.nearact__acts .btn') : null;
  const bb = b ? b.getBoundingClientRect() : null;
  return {
    vw: innerWidth, docW: document.documentElement.scrollWidth,
    hasAct: !!act, actText: txt(act),
    matchBtn: act ? act.querySelectorAll('[data-gym-match]').length : -1,
    findBtn: act ? act.querySelectorAll('[data-gym-find-mates]').length : -1,
    btnText: txt(b), btnH: bb ? Math.round(bb.height) : 0,
    hint: txt(act ? act.querySelector('.nearact__hint') : null),
    spill: act ? Array.from(act.querySelectorAll('*')).filter(n => n.getBoundingClientRect().right > innerWidth + 1).length : -1
  };
}
"""

PROBE_HOME = r"""
() => {
  const q = s => document.querySelector(s);
  const txt = el => el ? el.innerText.replace(/\s+/g,' ').trim() : '';
  const rows = Array.from(document.querySelectorAll('.homehit')).map(n => n.innerText.replace(/\s+/g,' ').trim());
  const input = q('[data-home-search]');
  const row = q('[data-gymhome]');
  return {
    vw: innerWidth, docW: document.documentElement.scrollWidth,
    sheet: !!q('#sheet'), title: txt(q('#sheet .sheet__head h2')),
    hasInput: !!input, inputVal: input ? input.value : '',
    rowCount: rows.length, rows: rows.slice(0, 4),
    noMsg: txt(q('.homefind__no')),
    homeRow: txt(row),
    demoBadge: !!q('[data-gymhome] .gymhome__demo'),
    chips: document.querySelectorAll('[data-home-place]').length,
    nowBtn: !!q('[data-home-now]'), mapBtn: !!q('[data-home-pickmap]'),
    spill: Array.from(document.querySelectorAll('#sheet *')).filter(n => n.getBoundingClientRect().right > innerWidth + 1).length
  };
}
"""

PROBE_COMM = r"""
() => {
  const q = s => document.querySelector(s);
  const txt = el => el ? el.innerText.replace(/\s+/g,' ').trim() : '';
  const ta = q('[data-composer]');
  const fill = q('.logfill');
  const post = q('.post');
  return {
    vw: innerWidth, docW: document.documentElement.scrollWidth,
    fillHidden: fill ? fill.hidden : null,
    fillText: txt(fill),
    chip: !!q('[data-act="fill-recent-log"]'),
    ask: !!q('[data-logfill-ask]'),
    topicNow: txt(q('[data-topicpick-now]')),
    taValue: ta ? ta.value : '',
    taH: ta ? Math.round(ta.getBoundingClientRect().height) : 0,
    postText: post ? txt(post.querySelector('.post__body') || post) : '',
    spill: fill ? Array.from(fill.querySelectorAll('*')).filter(n => n.getBoundingClientRect().right > innerWidth + 1).length : -1
  };
}
"""

# ================= A) 배포 파일 버전 =================
sw = fetch('sw.js')
app = fetch('app.js')
push = fetch('js/push.js')
r3 = fetch('js/racket3d.js')
idx = fetch('index.html')
twa = fetch('twa-manifest.json')
gymsjs = fetch('js/views/gyms.js')
commjs = fetch('js/views/community.js')
nearjs = fetch('js/nearby.js')
css = fetch('styles.css')
check('A sw.js bm-v1.176.0', "var VERSION = 'bm-v1.176.0'" in sw)
check('A app.js v1.176.0', "version: 'v1.176.0'" in app)
check('A push.js v1.176.0', "version: 'v1.176.0'" in push)
check('A racket3d REV 1.176.0', "var REV = '1.176.0'" in r3)
check('A index styles.css?v=20261212-3', 'styles.css?v=20261212-3' in idx)
check('A TWA 1.176.0 (172)', '"appVersionName": "1.176.0"' in twa and '"appVersionCode": 172' in twa, twa[:200].replace('\n', ' '))
check('A gyms.js 예시 프로필 단추 · 전국 찾기', 'data-gym-find-mates' in gymsjs and 'searchPlaces' in gymsjs)
check('A community.js 최근 일지 불러오기', 'fill-recent-log' in commjs)
check('A nearby.js searchPlaces', 'function searchPlaces' in nearjs)
check('A styles.css .homehit · .logfill', '.homehit {' in css and '.logfill__b {' in css)

with sync_playwright() as p:
    b = p.chromium.launch(args=['--disable-dev-shm-usage', '--no-sandbox', '--disable-gpu'])
    for vw, vh in ((390, 844), (320, 568)):
        ctx = b.new_context(viewport={'width': vw, 'height': vh}, device_scale_factor=2 if vw == 390 else 1,
                            is_mobile=True, has_touch=True, locale='ko-KR', service_workers='block')
        ctx.route('**/*', lambda rt: rt.continue_() if rt.request.url.startswith(BASE) else rt.abort())
        page = ctx.new_page()
        page.on('console', on_console)
        page.on('pageerror', lambda e: errors.append('pageerror: ' + str(e)))
        page.goto(BASE + 'index.html?nocache=176', wait_until='load')
        page.evaluate(AUTH)
        page.reload(wait_until='load')
        page.wait_for_timeout(400)
        page.evaluate(SEED)
        page.reload(wait_until='load')
        page.wait_for_timeout(2600)
        check('%d 앱 부팅 · 버전 그대로' % vw, page.evaluate("() => BM.app.version") == 'v1.176.0', page.evaluate("() => BM.app.version"))

        # ================= ① 예시 동호인 카드 =================
        open_map(page)
        check('%d 지도 열림' % vw, page.evaluate("() => !!document.getElementById('gympage')"))
        page.evaluate("""() => { const el = document.querySelector('[data-gym-person="nd5"]');
          if (el) { el.scrollIntoView({block:'center'}); el.click(); } }""")
        page.wait_for_timeout(800)
        act = page.evaluate(PROBE_ACT)
        check('%d ① 카드 열림' % vw, act['hasAct'], act['actText'][:80])
        check('%d ① 예시에게 매칭 요청 없음' % vw, act['matchBtn'] == 0, act['matchBtn'])
        check('%d ① 대신 실제 동호인 찾기 한 단추' % vw,
              act['findBtn'] == 1 and '예시 프로필 · 실제 동호인 찾기' in act['btnText'], act['btnText'])
        check('%d ① 단추 높이 36px 이상(손가락)' % vw, act['btnH'] >= 36, act['btnH'])
        check('%d ① 안내는 "실제 동호인이 오면 열린다"로' % vw,
              '실제 동호인이 프로필을 올리면 이 자리에서' in act['hint'], act['hint'])
        check('%d ① 가로 넘침 0' % vw, act['docW'] <= vw and act['spill'] == 0, 'docW=%d spill=%s' % (act['docW'], act['spill']))
        page.evaluate("""() => { const el = document.querySelector('.nearact'); if (el) el.scrollIntoView({block:'center'}); }""")
        page.wait_for_timeout(400)
        if vw == 390:
            page.screenshot(path=os.path.join(OUT, 'live-1212-am-find-%d.png' % vw))
        # 누르면 1:1 매칭 찾기로 — 안내 모달이 한 번 더 열리지 않는다
        page.evaluate("""() => { const b = document.querySelector('.nearact [data-gym-find-mates]'); if (b) b.click(); }""")
        page.wait_for_timeout(900)
        after = page.evaluate("""() => {
          const st = BM.app.ctx.store.state;
          return { gym: !!document.getElementById('gympage'), tab: st.ui.tab,
                   sheet: !!document.getElementById('sheet'),
                   body: (document.body.innerText||'').replace(/\s+/g,' ').slice(0, 160) };
        }""")
        check('%d ① 누르면 지도를 닫고 매칭 탭' % vw, (not after['gym']) and after['tab'] == 'matching', after)
        check('%d ① 헛걸음 안내 모달이 다시 뜨지 않음' % vw, not after['sheet'], after['sheet'])

        # ================= ② 내 집 정하기 — 전국 찾기 =================
        open_map(page)
        page.evaluate("() => { const b = document.querySelector('[data-gym-home]'); if (b) b.click(); }")
        page.wait_for_timeout(700)
        home0 = page.evaluate(PROBE_HOME)
        check('%d ② 시트 열림 · 서울 칩/현재 위치/지도에서 찍기 유지' % vw,
              home0['sheet'] and home0['title'] == '내 집(기준 위치) 정하기' and home0['chips'] >= 9
              and home0['nowBtn'] and home0['mapBtn'], home0['title'] + ' chips=' + str(home0['chips']))
        check('%d ② 찾기 칸이 있다' % vw, home0['hasInput'], home0['inputVal'])
        # 320에서도 손가락으로 누를 수 있는 높이인지 (gymsearch 44px)
        box = page.evaluate("""() => { const el = document.querySelector('.homefind__box'); if (!el) return null;
          const b = el.getBoundingClientRect(); return { h: Math.round(b.height), w: Math.round(b.width) }; }""")
        check('%d ② 찾기 칸 높이 44px 이상' % vw, (box or {}).get('h', 0) >= 44, box)

        page.locator('[data-home-search]').fill('동탄')
        page.wait_for_timeout(500)
        hit = page.evaluate(PROBE_HOME)
        check('%d ② "동탄" 후보가 나온다' % vw, hit['rowCount'] >= 2, hit['rows'])
        check('%d ② 후보에 나래울·동탄다목적체육관' % vw,
              any('나래울' in r for r in hit['rows']) and any('동탄다목적체육관' in r for r in hit['rows']), hit['rows'])
        check('%d ② 후보 줄에 동네/지역 이름이 함께 보인다' % vw,
              any('동탄' in r for r in hit['rows']), hit['rows'])
        check('%d ② 가로 넘침 0 (시트 안)' % vw, hit['docW'] <= vw and hit['spill'] == 0, 'docW=%d spill=%s' % (hit['docW'], hit['spill']))
        if vw == 390:
            page.screenshot(path=os.path.join(OUT, 'live-1212-am-home-%d.png' % vw))
        # 서울 밖 이름도 찾는다 — "수원"
        page.locator('[data-home-search]').fill('수원')
        page.wait_for_timeout(450)
        suwon = page.evaluate(PROBE_HOME)
        check('%d ② "수원" 후보 3곳 이상' % vw, suwon['rowCount'] >= 3, suwon['rows'])
        # 없는 이름은 이유를 알려 준다
        page.locator('[data-home-search]').fill('없는동네zz')
        page.wait_for_timeout(450)
        none = page.evaluate(PROBE_HOME)
        check('%d ② 없는 이름이면 안내' % vw, '찾은 동네·체육관이 없어요' in none['noMsg'], none['noMsg'][:80])
        # 다시 "동탄"으로 골라 적용
        page.locator('[data-home-search]').fill('동탄')
        page.wait_for_timeout(450)
        first = page.evaluate("() => { const el = document.querySelector('.homehit'); return el ? el.innerText.replace(/\\s+/g,' ').trim() : ''; }")
        page.evaluate("() => { const el = document.querySelector('.homehit'); if (el) el.click(); }")
        page.wait_for_timeout(1200)
        applied = page.evaluate(PROBE_HOME)
        check('%d ② 고른 곳이 내 집 기준점으로' % vw,
              '동탄' in applied['homeRow'] and applied['sheet'] is False, applied['homeRow'] + ' / ' + first)
        check('%d ② 예시 기준점 배지 사라짐' % vw, applied['demoBadge'] is False, applied['demoBadge'])
        saved = page.evaluate("() => { const h = BM.nearby.home('demo_me'); return { label: h.label, lat: h.lat, lng: h.lng, demo: h.demo }; }")
        check('%d ② 저장된 좌표가 화성 동탄' % vw,
              saved['demo'] is False and 37.1 < saved['lat'] < 37.4 and 126.9 < saved['lng'] < 127.2, saved)
        near = page.evaluate("() => { const r = document.querySelector('[data-gymnear]'); return r ? r.innerText.replace(/\\s+/g,' ').slice(0, 120) : ''; }")
        check('%d ② 바뀐 기준점으로 반경 5km 목록이 다시 계산됨' % vw, '반경 5km 동네 동호인' in near, near)
        check('%d ② 지도 화면 가로 넘침 0' % vw, page.evaluate("() => document.documentElement.scrollWidth") <= vw)
        shut_map(page)

        # ================= ③ 커뮤니티 — 최근 일지 불러오기 · 띄어쓰기 =================
        goto_tab(page, 'community')
        page.evaluate("""() => {
          const t = document.querySelector('[data-topicpick-toggle]');
          if (t) t.click();
        }""")
        page.wait_for_timeout(450)
        page.evaluate("""() => { const c = document.querySelector('[data-topic="일지"]'); if (c) c.click(); }""")
        page.wait_for_timeout(600)
        comm = page.evaluate(PROBE_COMM)
        check('%d ③ 분류 일지에서 불러오기 단추' % vw,
              comm['chip'] and '최근 일지 불러오기' in comm['fillText'] and comm['fillHidden'] is False, comm['fillText'][:90])
        check('%d ③ 단추에 어느 일지인지(날짜)' % vw, '/' in comm['fillText'], comm['fillText'][:90])
        # 적어 둔 글이 있으면 한 번 묻는다
        page.locator('[data-composer]').fill('적던 글')
        page.wait_for_timeout(350)
        page.evaluate("() => { const b = document.querySelector('[data-act=\\\"fill-recent-log\\\"]'); if (b) b.click(); }")
        page.wait_for_timeout(450)
        ask = page.evaluate(PROBE_COMM)
        check('%d ③ 적어 둔 글이 있으면 확인 줄' % vw, ask['ask'] and '적어 둔 글을' in ask['fillText'], ask['fillText'][:90])
        check('%d ③ 확인 전에는 입력칸 그대로' % vw, ask['taValue'] == '적던 글', ask['taValue'])
        page.evaluate("() => { const b = document.querySelector('[data-act=\\\"fill-recent-log-no\\\"]'); if (b) b.click(); }")
        page.wait_for_timeout(400)
        keep = page.evaluate(PROBE_COMM)
        check('%d ③ 그대로 두기 → 글 유지 · 확인 줄 닫힘' % vw, keep['taValue'] == '적던 글' and keep['ask'] is False, keep['taValue'])
        page.locator('[data-composer]').fill('')
        page.wait_for_timeout(300)
        page.evaluate("() => { const b = document.querySelector('[data-act=\\\"fill-recent-log\\\"]'); if (b) b.click(); }")
        page.wait_for_timeout(800)
        filled = page.evaluate(PROBE_COMM)
        expect = '12/11 · 75분 · 스트록·풋워크 · 1경기 1승 0패 · 컨디션 7/10 · 아픈 곳 무릎'
        check('%d ③ 최근 일지 요약이 입력칸에 (띄어쓰기 포함)' % vw,
              filled['taValue'].startswith('12/11 · ') and '· 컨디션 7/10' in filled['taValue'], filled['taValue'][:110])
        check('%d ③ 어제 일지 값과 같다' % vw, filled['taValue'] == expect, filled['taValue'])
        check('%d ③ 입력칸이 글 높이에 맞게 늘어남' % vw, filled['taH'] >= 60, filled['taH'])
        check('%d ③ 옛 일지 글이 화면에서 띄어 보인다' % vw,
              '12/3 · 컨디션 6/10 · 아픈 곳 무릎' in filled['postText'] and '12/3컨디션' not in filled['postText'],
              filled['postText'][:110])
        check('%d ③ 가로 넘침 0' % vw, filled['docW'] <= vw and filled['spill'] == 0, 'docW=%d spill=%s' % (filled['docW'], filled['spill']))
        page.evaluate("""() => {
          const card = document.querySelector('.card--composer');
          if (card) card.scrollIntoView({ block: 'start' });
          window.scrollBy(0, -8);
        }""")
        page.wait_for_timeout(500)
        if vw == 390:
            page.screenshot(path=os.path.join(OUT, 'live-1212-am-community-%d.png' % vw))
        # 같은 일지를 또 불러오려 하면 확인 줄을 또 띄우지 않는다
        page.evaluate("() => { const b = document.querySelector('[data-act=\\\"fill-recent-log\\\"]'); if (b) b.click(); }")
        page.wait_for_timeout(450)
        again = page.evaluate(PROBE_COMM)
        check('%d ③ 같은 글을 또 불러올 땐 확인 줄 없이 그대로' % vw,
              again['ask'] is False and again['taValue'] == filled['taValue'], again['fillText'][:80])
        # 올리면 같은 글(띄어 쓴)이 실제 글감으로 올라간다
        page.evaluate("() => { const b = document.querySelector('[data-act=\\\"post\\\"]'); if (b) b.click(); }")
        page.wait_for_timeout(1200)
        posted = page.evaluate("""() => {
          const st = BM.app.ctx.store.state;
          const mine = (st.data.posts || [])[0];
          return { text: mine ? mine.text : '', topic: mine ? mine.topic : '', composer: st.ui.composer };
        }""")
        check('%d ③ 올리면 띄어 쓴 일지 글이 올라간다' % vw,
              posted['text'] == expect and posted['topic'] == '일지' and posted['composer'] == '', posted)

        check('%d 콘솔 오류 0' % vw, len(errors) == 0, errors[-2:] if errors else '')
        ctx.close()
    b.close()

with open(OUT + '/verify-1212-v1176-live.json', 'w', encoding='utf-8') as fj:
    json.dump({'version': 'bm-v1.176.0', 'checks': checks, 'errors': errors,
               'passed': sum(1 for c in checks if c['ok']), 'total': len(checks)}, fj, ensure_ascii=False, indent=1)

fails = [c for c in checks if not c['ok']]
print('\n%d/%d 통과 · 실패 %d' % (len(checks) - len(fails), len(checks), len(fails)))
print('콘솔/예외 오류: %d' % len(errors))
for e in errors[:5]:
    print('  ! ' + e)
