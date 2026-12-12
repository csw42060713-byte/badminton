"""bm-v1.177.0 라이브 점검 — 12/12 점심 동호인 사용성 점검 3건 (390×844 · 320×568)

  ① 1:1 채팅 → 코트 약속 잡기 → 지도에서 고르기
     · 약속 시트는 지도를 고르는 동안 내려가고(한 겹만), 고르거나 닫으면 약속 입력으로 돌아온다
     · 코치 프로필(네트앞여우)과 매칭으로 열린 방·코치 피드백 방에는 '같이 친 경기 어땠어요?' 평가 카드가 없다
  ② 인스타 공유 카드 → 대회 인증 탭에는 '오늘 운동'용 버스트 영상·스매시 임팩트 입구가 없다
  ③ 세부 옵션 → 카드 문구: 프리셋이 걸려 있으면 직접 입력칸은 접혀 있고,
     [직접 쓰기]를 눌렀을 때만 열린다(세부 옵션도 접히지 않음)

  실행: python3 test/verify-v1177.py
        (LD_LIBRARY_PATH=/workspace/.libs/root/usr/lib/x86_64-linux-gnu)
"""
import json, os, urllib.request
from playwright.sync_api import sync_playwright

BASE = 'https://csw42060713-byte.github.io/badminton/'
OUT = '/workspace/downloads'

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
  const me = 'demo_me';
  const rows = [];
  rows.push(D.toRow({ id:'pf_me', type:'프로필', createdAt:'2026-11-01 09:00:00', nick:'조환비', userKey:me,
    level:'C조', discipline:'복식', region:'서울', club:'나래울',
    theme:{ theme:'th_def', avatar:'🦋', role:'club' } }));
  /* 동호인 매칭 대화 (셔틀버스) */
  rows.push(D.toRow({ id:'pf_bus', type:'프로필', createdAt:stamp(-20,9,0), nick:'셔틀버스', userKey:'u_bus',
    level:'C조', discipline:'복식', region:'서울', club:'나래울',
    theme:{ theme:'th_def', avatar:'🚌', role:'club' } }));
  rows.push(D.toRow({ id:'mr_1', type:'매칭신청', createdAt:stamp(-3,9,0), nick:'셔틀버스', userKey:'u_bus', target:me,
    status:'수락', letter:'주말에 같이 쳐요' }));
  rows.push(D.toRow({ id:'c1', type:'매칭채팅', createdAt:stamp(-1,19,10), nick:'셔틀버스', userKey:'u_bus', target:me,
    team:'mr_1', text:'안녕하세요! 주말에 나래울 어떠세요?' }));
  rows.push(D.toRow({ id:'c2', type:'매칭채팅', createdAt:stamp(-1,19,22), nick:'조환비', userKey:me, target:'u_bus',
    team:'mr_1', text:'좋아요, 토요일 저녁 어떠세요?' }));
  /* 승인된 코치 — 매칭으로 열린 대화방(kind match) + 코치 피드백 방(coach_) 둘 다 */
  rows.push(D.toRow({ id:'pf_net', type:'프로필', createdAt:stamp(-30,10,0), nick:'네트앞여우', userKey:'u_net',
    level:'선수부', discipline:'단식', region:'서울', club:'나래울',
    theme:{ theme:'th_def', avatar:'🦉', role:'coach' } }));
  rows.push(D.toRow({ id:'mt_mentor', type:'멘토신청', createdAt:stamp(-25,10,0), nick:'네트앞여우', userKey:'u_net',
    target: D.ADMIN_TARGET, status:'승인',
    payload:{ status:'승인', type:'체육관 코치', affiliation:'나래울', experience:'5년', reason:'지도',
      level:'선수부', discipline:'단식', region:'서울', club:'나래울', proof:'자격증' } }));
  rows.push(D.toRow({ id:'mr_net', type:'매칭신청', createdAt:stamp(-6,9,0), nick:'네트앞여우', userKey:'u_net', target:me,
    status:'수락', letter:'같이 한 게임 쳐요' }));
  rows.push(D.toRow({ id:'c5', type:'매칭채팅', createdAt:stamp(-2,19,10), nick:'네트앞여우', userKey:'u_net', target:me,
    team:'mr_net', text:'지난번 게임 재밌었어요. 다음에 또 쳐요!' }));
  rows.push(D.toRow({ id:'c6', type:'매칭채팅', createdAt:stamp(-2,19,24), nick:'조환비', userKey:me, target:'u_net',
    team:'mr_net', text:'네 좋아요!' }));
  const croom = D.coachRoomId(me, 'u_net');
  rows.push(D.toRow({ id:'c3', type:'매칭채팅', createdAt:stamp(-1,20,10), nick:'조환비', userKey:me, target:'u_net',
    team:croom, text:'코치님, 12/11 일지(아픈 곳 무릎) 보고 한 줄 피드백 부탁드려요.' }));
  rows.push(D.toRow({ id:'c4', type:'매칭채팅', createdAt:stamp(-1,21,40), nick:'네트앞여우', userKey:'u_net', target:me,
    team:croom, text:'무릎이면 오늘은 스플릿 스텝 대신 상체 위주로 가볍게 하세요.' }));
  rows.push(D.toRow({ id:'rec_y', type:'기록', createdAt:stamp(-1,20,30), date:ymd(-1), nick:'조환비', userKey:me,
    cond:7, intensity:6, minutes:75, done:['스트록','풋워크'], weakness:['풋워크'], pain:['무릎'], games:[{a:21,b:18}], result:'승', note:'어제 저녁 랠리' }));
  localStorage.setItem('bm_rows_v1', JSON.stringify(rows));
  return { rows: rows.length };
}
"""

errors, ext_notes = [], []
EXT = ('accounts.google.com', 'gsi', 'tile.openstreetmap', 'google-analytics', 'googletag', 'jsdelivr', 'fonts.g')


def on_console(m):
    if m.type == 'error':
        loc = (getattr(m, 'location', None) or {}).get('url', '') or ''
        if not any(x in loc or x in m.text for x in EXT):
            errors.append('console.error: ' + m.text + (' @ ' + loc if loc else ''))
    elif m.type == 'warning':
        loc = (getattr(m, 'location', None) or {}).get('url', '') or ''
        if not any(x in loc for x in EXT):
            ext_notes.append('console.warning: ' + m.text)


checks = []


def check(name, ok, detail=''):
    checks.append({'name': name, 'ok': bool(ok), 'detail': str(detail)[:400]})
    print(('  OK  ' if ok else '  FAIL ') + name + ((' / ' + str(detail)[:240]) if detail else ''), flush=True)


PROBE_CHAT = r"""
() => {
  const q = s => document.querySelector(s);
  const txt = el => el ? el.innerText.replace(/\s+/g,' ').trim() : '';
  const hidden = el => { if (!el) return null; const r = el.getBoundingClientRect();
    return getComputedStyle(el).display === 'none' || (r.width === 0 && r.height === 0); };
  /* 가로로 밀어 보는 줄(권역 칩·동네 동호인 카드) 안쪽은 넘침으로 세지 않습니다 */
  const spilling = root => { if (!root) return -1;
    const scrollable = n => { for (let p = n.parentElement; p; p = p.parentElement) {
      const s = getComputedStyle(p); if (s.overflowX === 'auto' || s.overflowX === 'scroll') return true; } return false; };
    return Array.from(root.querySelectorAll('*')).filter(n => {
      const r = n.getBoundingClientRect();
      if (!r.width || !r.height) return false;
      if (r.right <= innerWidth + 1) return false;
      return !scrollable(n);
    }).length; };
  const sheet = q('#sheet');
  const inp = q('[data-apt-field="gym"]');
  const ib = inp ? inp.getBoundingClientRect() : null;
  const list = q('[data-gymlist]');
  const lb = list ? list.getBoundingClientRect() : null;
  return {
    vw: innerWidth, docW: document.documentElement.scrollWidth,
    sheet: !!sheet,
    sheetDisplay: sheet ? getComputedStyle(sheet).display : 'none',
    sheetHidden: hidden(sheet),
    sheetTitle: txt(q('#sheet .sheet__head h2')),
    gympage: !!q('#gympage'),
    picking: !!q('#gympage.gympage--picking'),
    statHidden: hidden(q('[data-gymmystat]')),
    nearHidden: hidden(q('[data-gymnear]')),
    homeHidden: hidden(q('[data-gymhome]')),
    listTop: lb ? Math.round(lb.top) : null, listShown: lb ? lb.height > 40 : false,
    mapBox: !!q('[data-gymmap]'), mapH: (() => { const n = q('[data-gymmap]'); if (!n) return 0; return Math.round(n.getBoundingClientRect().height); })(),
    mapTop: (() => { const n = q('[data-gymmap]'); return n ? Math.round(n.getBoundingClientRect().top) : null; })(),
    gym: inp ? inp.value : null,
    gymInView: ib ? (ib.top >= 0 && ib.bottom <= innerHeight + 1) : null,
    hint: txt(q('[data-apt-hint]')),
    onChips: Array.from(document.querySelectorAll('[data-apt-gym-pick].is-on')).map(n => n.textContent.trim()),
    spillSheet: spilling(sheet),
    spillPage: spilling(q('#gympage'))
  };
}
"""

PROBE_ROOM = r"""
() => {
  const q = s => document.querySelector(s);
  const txt = el => el ? el.innerText.replace(/\s+/g,' ').trim() : '';
  const head = q('.dmhead--room');
  return {
    vw: innerWidth, docW: document.documentElement.scrollWidth,
    room: !!head, head: txt(head),
    manner: document.querySelectorAll('[data-manner]').length,
    mannerText: txt(q('[data-manner]')),
    body: (document.body.innerText || '').replace(/\s+/g,' '),
    spill: (() => { const scrollable = n => { for (let p = n.parentElement; p; p = p.parentElement) {
        const st = getComputedStyle(p); if (st.overflowX === 'auto' || st.overflowX === 'scroll') return true; } return false; };
      return Array.from(document.querySelectorAll('.dm__panel *')).filter(n => {
        const r = n.getBoundingClientRect();
        if (!r.width || !r.height) return false;
        if (r.right <= innerWidth + 1) return false;
        return !scrollable(n); }).length; })()
  };
}
"""

PROBE_CARD = r"""
() => {
  const q = s => document.querySelector(s);
  const txt = el => el ? el.innerText.replace(/\s+/g,' ').trim() : '';
  const summ = txt(q('[data-sc-summary]'));
  const pin = q('.sc__phraseinput');
  const det = q('details.sc__more');
  const preview = q('.sc__preview');
  return {
    vw: innerWidth, docW: document.documentElement.scrollWidth,
    sheet: !!q('#sheet'), title: txt(q('#sheet .sheet__head h2')),
    mode: (Array.from(document.querySelectorAll('[data-sc-mode].is-on')).map(n => n.textContent.trim())[0] || ''),
    video: document.querySelectorAll('[data-sc-video]').length,
    smash: document.querySelectorAll('[data-sc-smash]').length,
    body: (document.querySelector('#sheet .sheet__body') ? document.querySelector('#sheet .sheet__body').innerText : '').replace(/\s+/g,' '),
    phraseInput: !!pin, inputHidden: pin ? !!pin.hidden : null, inputValue: pin ? pin.value : null,
    inputFocused: pin ? (document.activeElement === pin) : null,
    detailsOpen: det ? det.open : null,
    chipsOn: Array.from(document.querySelectorAll('[data-sc-phrase].is-on')).map(n => n.textContent.trim()),
    presets: document.querySelectorAll('[data-sc-phrase]').length,
    previewSmash: preview ? preview.classList.contains('is-smash') : null,
    compFields: document.querySelectorAll('[data-sc-field="contest"]').length,
    summary: summ,
    spill: (() => { const scrollable = n => { for (let p = n.parentElement; p; p = p.parentElement) {
        const st = getComputedStyle(p); if (st.overflowX === 'auto' || st.overflowX === 'scroll') return true; } return false; };
      return Array.from(document.querySelectorAll('#sheet *')).filter(n => {
        const r = n.getBoundingClientRect();
        if (!r.width || !r.height) return false;
        if (r.right <= innerWidth + 1) return false;
        return !scrollable(n); }).length; })()
  };
}
"""


def open_room(page, room, other):
    page.evaluate("() => { BM.app.ctx.actions.openChats(); }")
    page.wait_for_timeout(350)
    page.evaluate("(a) => { BM.app.ctx.actions.openChat(a.room, a.other); }", {'room': room, 'other': other})
    page.wait_for_timeout(600)



def fetch(path):
    req = urllib.request.Request(BASE + path + '?nocache=177', headers={'Cache-Control': 'no-cache'})
    with urllib.request.urlopen(req, timeout=30) as r:
        return r.read().decode('utf-8', 'replace')


try:
    sw = fetch('sw.js'); app = fetch('app.js'); push = fetch('js/push.js'); r3 = fetch('js/racket3d.js')
    idx = fetch('index.html'); twa = fetch('twa-manifest.json'); css = fetch('styles.css')
    chatjs = fetch('js/views/chat.js'); scjs = fetch('js/sharecard.js')
    check('A sw.js bm-v1.177.0', "var VERSION = 'bm-v1.177.0'" in sw)
    check('A app.js v1.177.0', "version: 'v1.177.0'" in app)
    check('A push.js v1.177.0', "version: 'v1.177.0'" in push)
    check('A racket3d REV 1.177.0', "var REV = '1.177.0'" in r3)
    check('A index styles.css?v=20261212-4', 'styles.css?v=20261212-4' in idx)
    check('A TWA 1.177.0 (173)', '"appVersionName": "1.177.0"' in twa and '"appVersionCode": 173' in twa,
          twa[:160].replace('\n', ' '))
    check('A chat.js 시트 내려 두기 · 코치 여부', 'is-behind' in chatjs and 'coachPerson' in chatjs)
    check('A sharecard.js 대회 인증 탭 입구 정리', 'phraseEdit' in scjs and "mode === 'comp'" in scjs)
    check('A styles.css .sheet.is-behind', '.sheet.is-behind {' in css)
except Exception as e:
    check('A 배포 파일 확인', False, str(e))


with sync_playwright() as p:
    b = p.chromium.launch(args=['--disable-dev-shm-usage', '--no-sandbox', '--disable-gpu'])
    for vw, vh in ((390, 844), (320, 568)):
        ctx = b.new_context(viewport={'width': vw, 'height': vh}, device_scale_factor=2 if vw == 390 else 1,
                            is_mobile=True, has_touch=True, locale='ko-KR', service_workers='block')
        ctx.route('**/*', lambda rt: rt.continue_() if rt.request.url.startswith(BASE) else rt.abort())
        page = ctx.new_page()
        page.on('console', on_console)
        page.on('pageerror', lambda e: errors.append('pageerror: ' + str(e)))
        page.goto(BASE + 'index.html?nocache=177', wait_until='load')
        page.evaluate(AUTH)
        page.reload(wait_until='load')
        page.wait_for_timeout(400)
        seeded = page.evaluate(SEED)
        page.reload(wait_until='load')
        page.wait_for_timeout(2600)
        check('%d 앱 부팅 · 버전 bm-v1.177.0' % vw, page.evaluate("() => BM.app.version") == 'v1.177.0',
              page.evaluate("() => BM.app.version"))
        check('%d 씨앗 rows' % vw, (seeded or {}).get('rows', 0) >= 13, seeded)

        # ================= ① 코트 약속 잡기 → 지도에서 고르기 =================
        open_room(page, 'mr_1', 'u_bus')
        bus = page.evaluate(PROBE_ROOM)
        check('%d ① 동호인 방 열림 · 평가 카드는 그대로' % vw,
              bus['room'] and bus['manner'] == 1 and '같이 친 경기 어땠어요?' in bus['mannerText'],
              bus['head'][:70])
        page.click('[data-dm-appt]')
        page.wait_for_timeout(500)
        s0 = page.evaluate(PROBE_CHAT)
        check('%d ① 약속 시트 열림' % vw, s0['sheet'] and '코트 약속 잡기' in s0['sheetTitle'], s0['sheetTitle'])
        page.click('[data-apt-gym-map]')
        page.wait_for_timeout(1300)
        m0 = page.evaluate(PROBE_CHAT)
        check('%d ① 지도는 체육관 고르기로 열린다' % vw, m0['gympage'] and m0['picking'], m0['picking'])
        check('%d ① 지도를 고르는 동안 약속 시트는 내려가 있다(한 겹만)' % vw,
              m0['sheet'] and m0['sheetHidden'] is True, 'sheet=%s hidden=%s' % (m0['sheet'], m0['sheetHidden']))
        check('%d ① 고르기 화면에선 내 상태·내 집·동네 동호인 카드를 접는다' % vw,
              m0['statHidden'] is True and m0['homeHidden'] is True and m0['nearHidden'] is True,
              'stat=%s home=%s near=%s' % (m0['statHidden'], m0['homeHidden'], m0['nearHidden']))
        check('%d ① 체육관 목록이 첫 화면 가까이에 있다' % vw,
              m0['listShown'] and (m0['listTop'] or 9999) < vh * 1.6, 'top=%s' % m0['listTop'])
        check('%d ① 고르기 화면에 지도도 그대로 있다' % vw, m0['mapBox'] and m0['mapH'] >= 120, 'h=%s' % m0['mapH'])
        check('%d ① 가로 넘침 0 (지도)' % vw, m0['docW'] <= vw and m0['spillPage'] == 0,
              'docW=%d spill=%s' % (m0['docW'], m0['spillPage']))
        if vw == 390:
            page.screenshot(path=os.path.join(OUT, 'live-1212-pm-map-390.png'))
        # 체육관 하나 고르기
        page.evaluate("() => { const b = document.querySelector('#gympage [data-gym-pick]'); if (b) b.scrollIntoView({block:'center'}); }")
        page.wait_for_timeout(300)
        picked = page.evaluate("() => { const b = document.querySelector('#gympage [data-gym-pick]'); b.click(); return b.textContent.trim(); }")
        page.wait_for_timeout(1200)
        r0 = page.evaluate(PROBE_CHAT)
        check('%d ① 고르면 지도가 닫히고 약속 입력으로 돌아온다' % vw,
              (not r0['gympage']) and r0['sheet'] and r0['sheetHidden'] is False,
              'page=%s sheet=%s hidden=%s' % (r0['gympage'], r0['sheet'], r0['sheetHidden']))
        check('%d ① 고른 체육관이 칸에 들어간다' % vw, r0['gym'] and r0['gym'] != '', r0['gym'])
        check('%d ① 돌아온 시트에서 체육관 칸이 화면 안에 보인다' % vw, r0['gymInView'] is True, r0['gymInView'])
        check('%d ① 안내도 고른 곳으로 바뀐다' % vw, '넣었어요' in (r0['hint'] or '') and r0['gym'] in (r0['hint'] or ''),
              r0['hint'][:80])
        check('%d ① 다른 체육관 칩이 잘못 켜져 있지 않다' % vw,
              all(c == r0['gym'] for c in r0['onChips']), r0['onChips'])
        check('%d ① 가로 넘침 0 (약속 시트)' % vw, r0['docW'] <= vw and r0['spillSheet'] == 0,
              'docW=%d spill=%s' % (r0['docW'], r0['spillSheet']))
        if vw == 390:
            page.screenshot(path=os.path.join(OUT, 'live-1212-pm-chat-390.png'))
        # 취소(뒤로)로 닫아도 약속 입력이 그대로 돌아온다
        before_cancel = r0['gym']
        page.click('[data-apt-gym-map]')
        page.wait_for_timeout(900)
        page.evaluate("() => { const b = document.querySelector('#gympage [data-gym-close]'); if (b) b.click(); }")
        page.wait_for_timeout(900)
        c0 = page.evaluate(PROBE_CHAT)
        check('%d ① 지도를 그냥 닫아도 약속 입력으로 돌아온다' % vw,
              (not c0['gympage']) and c0['sheet'] and c0['sheetHidden'] is False, c0['sheetHidden'])
        check('%d ① 닫기만 하면 고른 체육관은 그대로' % vw, c0['gym'] == before_cancel, c0['gym'])
        page.evaluate("() => { const b = document.querySelector('#sheet [data-close]'); if (b) b.click(); }")
        page.wait_for_timeout(500)

        # 코치 프로필 방 — 매칭으로 열린 방(kind match)과 코치 피드백 방 둘 다
        open_room(page, 'mr_net', 'u_net')
        net = page.evaluate(PROBE_ROOM)
        check('%d ① 코치 프로필과 매칭된 방: 평가 카드 없음' % vw,
              net['room'] and net['manner'] == 0, 'manner=%s / %s' % (net['manner'], net['head'][:60]))
        check('%d ① 코치 방 본문에도 평가 문구 없음' % vw, '같이 친 경기 어땠어요?' not in net['body'])
        check('%d ① 코치 방은 가로 넘침 0' % vw, net['docW'] <= vw and net['spill'] == 0,
              'docW=%d spill=%s' % (net['docW'], net['spill']))
        if vw == 390:
            page.screenshot(path=os.path.join(OUT, 'live-1212-pm-coach-390.png'))
        page.evaluate("() => { const r = BM.domain.coachRoomId('demo_me','u_net'); BM.app.ctx.actions.openChat(r, 'u_net'); }")
        page.wait_for_timeout(700)
        cro = page.evaluate(PROBE_ROOM)
        check('%d ① 코치 피드백 방(coach_)도 평가 카드 없음' % vw, cro['room'] and cro['manner'] == 0, cro['manner'])
        page.evaluate("() => { BM.app.ctx.actions.closeChats(); }")
        page.wait_for_timeout(400)

        # 일반 '체육관 지도'(1:1 매칭 입구)는 예전처럼 지도 → 목록 순서 그대로
        page.evaluate("() => { BM.views.gyms.open(BM.app.ctx); }")
        page.wait_for_timeout(1100)
        gmap = page.evaluate(PROBE_CHAT)
        check('%d ① 일반 지도는 고르기 화면이 아니다' % vw, gmap['gympage'] and not gmap['picking'], gmap['picking'])
        check('%d ① 일반 지도는 지도 → 목록 순서 그대로' % vw,
              gmap['mapBox'] and gmap['listShown'] and gmap['mapTop'] < gmap['listTop'],
              'map=%s list=%s' % (gmap['mapTop'], gmap['listTop']))
        page.evaluate("() => { const b = document.querySelector('#gympage [data-gym-close]'); if (b) b.click(); }")
        page.wait_for_timeout(600)

        # ================= ② 인스타 공유 카드 → 대회 인증 =================
        page.evaluate("() => { BM.sharecard.open(BM.app.ctx); }")
        page.wait_for_timeout(900)
        t0 = page.evaluate(PROBE_CARD)
        check('%d ② 공유 카드 시트 열림' % vw, t0['sheet'] and '인스타 공유 카드' in t0['title'], t0['title'])
        check('%d ② 오늘 운동 탭에는 버스트 영상·스매시 임팩트가 있다' % vw,
              t0['mode'] == '오늘 운동' and t0['video'] == 1 and t0['smash'] == 1,
              'mode=%s video=%s smash=%s' % (t0['mode'], t0['video'], t0['smash']))
        # 오늘 운동에서 스매시 임팩트를 켠 뒤 대회 인증으로 — 스매시 카드가 따라오지 않는다
        page.evaluate("() => { const b = document.querySelector('[data-sc-smash]'); if (b) b.click(); }")
        page.wait_for_timeout(600)
        sm = page.evaluate(PROBE_CARD)
        check('%d ② 오늘 운동에서 스매시 임팩트 켜짐' % vw, sm['previewSmash'] is True, sm['previewSmash'])
        page.evaluate("() => { const b = document.querySelector('[data-sc-mode=\"comp\"]'); if (b) b.click(); }")
        page.wait_for_timeout(900)
        t1 = page.evaluate(PROBE_CARD)
        check('%d ② 대회 인증 탭으로 바뀐다' % vw, t1['mode'] == '대회 인증', t1['mode'])
        check('%d ② 대회 인증 탭에는 버스트 영상 버튼이 없다' % vw, t1['video'] == 0, t1['video'])
        check('%d ② 대회 인증 탭에는 스매시 임팩트 버튼이 없다' % vw, t1['smash'] == 0, t1['smash'])
        check('%d ② "오늘 운동이 떠요" 문구가 남지 않는다' % vw, '오늘 운동이 떠요' not in t1['body'])
        check('%d ② 스매시 카드도 따라오지 않고 대회 입력칸이 보인다' % vw,
              t1['previewSmash'] is False and t1['compFields'] == 1, 'smash=%s comp=%s' % (t1['previewSmash'], t1['compFields']))
        check('%d ② 가로 넘침 0 (대회 인증)' % vw, t1['docW'] <= vw and t1['spill'] == 0,
              'docW=%d spill=%s' % (t1['docW'], t1['spill']))
        if vw == 390:
            page.screenshot(path=os.path.join(OUT, 'live-1212-pm-tourney-390.png'))

        # ================= ③ 세부 옵션 → 카드 문구 =================
        page.evaluate("() => { const b = document.querySelector('[data-sc-mode=\"today\"]'); if (b) b.click(); }")
        page.wait_for_timeout(700)
        page.evaluate("() => { const d = document.querySelector('details.sc__more'); if (d) { d.open = true; d.scrollIntoView({block:'start'}); } }")
        page.wait_for_timeout(600)
        c1 = page.evaluate(PROBE_CARD)
        check('%d ③ 세부 옵션 펼침 · 프리셋 6칩(직접 쓰기 포함)' % vw,
              c1['detailsOpen'] is True and c1['presets'] == 6, 'open=%s presets=%s' % (c1['detailsOpen'], c1['presets']))
        check('%d ③ 프리셋이 걸려 있으면 직접 입력칸은 접혀 있다' % vw,
              c1['inputHidden'] is True and '셔틀릭스' in c1['chipsOn'], 'hidden=%s chips=%s' % (c1['inputHidden'], c1['chipsOn']))
        if vw == 390:
            page.evaluate("() => { const f = document.querySelector('.sc__phrase'); if (f) f.scrollIntoView({block:'center'}); }")
            page.wait_for_timeout(400)
            page.screenshot(path=os.path.join(OUT, 'live-1212-pm-caption-390.png'))
        # 직접 쓰기 → 입력칸이 열리고 커서가 간다 · 세부 옵션은 접히지 않는다
        page.evaluate("() => { const b = document.querySelector('[data-sc-phrase=\"custom\"]'); if (b) b.scrollIntoView({block:'center'}); b.click(); }")
        page.wait_for_timeout(500)
        c2 = page.evaluate(PROBE_CARD)
        check('%d ③ [직접 쓰기]를 누르면 입력칸이 열린다' % vw, c2['inputHidden'] is False, c2['inputHidden'])
        check('%d ③ 커서가 입력칸으로 간다' % vw, c2['inputFocused'] is True, c2['inputFocused'])
        check('%d ③ 세부 옵션이 접히지 않는다' % vw, c2['detailsOpen'] is True, c2['detailsOpen'])
        # 직접 쓴 문구가 카드에 들어간다
        page.locator('.sc__phraseinput').fill('12월 첫 대회 우승')
        page.wait_for_timeout(600)
        c3 = page.evaluate(PROBE_CARD)
        check('%d ③ 직접 쓴 문구가 카드에 들어간다' % vw, '직접 쓰기' in c3['chipsOn'], c3['chipsOn'])
        check('%d ③ 타이핑해도 입력칸이 사라지지 않는다' % vw, c3['inputHidden'] is False, c3['inputHidden'])
        page.locator('.sc__phraseinput').fill('셔틀릭스')
        page.wait_for_timeout(500)
        c3b = page.evaluate(PROBE_CARD)
        check('%d ③ 프리셋과 같은 글자를 쳐도 입력칸은 그대로' % vw,
              c3b['inputHidden'] is False and '셔틀릭스' in c3b['chipsOn'],
              'hidden=%s chips=%s' % (c3b['inputHidden'], c3b['chipsOn']))
        page.locator('.sc__phraseinput').fill('12월 첫 대회 우승')
        page.wait_for_timeout(400)
        check('%d ③ 가로 넘침 0 (문구 칸)' % vw, c3['docW'] <= vw and c3['spill'] == 0,
              'docW=%d spill=%s' % (c3['docW'], c3['spill']))
        if vw == 390:
            page.screenshot(path=os.path.join(OUT, 'live-1212-pm-caption-open-390.png'))
        # 프리셋을 다시 고르면 입력칸은 접히고 그 문구로
        page.evaluate("() => { const b = document.querySelector('[data-sc-phrase=\"today\"]'); if (b) b.click(); }")
        page.wait_for_timeout(500)
        c4 = page.evaluate(PROBE_CARD)
        check('%d ③ 프리셋을 고르면 입력칸은 다시 접힌다' % vw,
              c4['inputHidden'] is True and '오늘도, 배드민턴' in c4['chipsOn'], 'hidden=%s chips=%s' % (c4['inputHidden'], c4['chipsOn']))
        check('%d ③ 입력칸 값도 고른 프리셋으로' % vw, c4['inputValue'] == '오늘도, 배드민턴', c4['inputValue'])
        page.evaluate("() => { if (BM.sharecard && BM.sharecard.close) BM.sharecard.close(); else BM.ui.closeSheet(); }")
        page.wait_for_timeout(400)
        ctx.close()

    check('콘솔 오류 0 · 예외 0', len(errors) == 0, ' / '.join(errors[:4]))
    b.close()

okN = sum(1 for c in checks if c['ok'])
print('\n%d/%d 통과' % (okN, len(checks)))
with open(os.path.join('/workspace/downloads', 'verify-1212-v1177-live.json'), 'w') as f:
    json.dump({'ok': okN, 'total': len(checks), 'checks': checks, 'errors': errors, 'warnings': ext_notes[:10]},
              f, ensure_ascii=False, indent=1)
if okN != len(checks):
    raise SystemExit(1)
