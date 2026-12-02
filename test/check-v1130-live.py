#!/usr/bin/env python3
"""bm-v1.130.0 — 라이브 실터치 검증 + 캡처 (390×844, has_touch)

  · 라이브 https://csw42060713-byte.github.io/badminton/?nocache=1 에서 실제로 눌러 확인합니다.
    ① 커뮤니티 › 🏟️ 체육관 후기: 내 체육관·즐겨찾기 빠른 칩 · 120곳 datalist · 추천 줄 · 그대로 입력
    ② 커뮤니티 분류: '경기 후기' / '용품' / '🏟️ 체육관 후기' + 안내 한 줄 · 거르기 호환
    ③ 코트 점수판: 복식 상대 1·2 입력 · 카드/메모에 두 이름 · 득점은 숫자만 갱신(카드 노드 유지)
  · bm-v1.130.0 반영(sw.js · app.js · styles.css 캐시 키) · 콘솔 오류 0 · 페이지 오류 0 · 4xx/5xx 0

  실행: LD_LIBRARY_PATH=/workspace/tmp/syslibs python3 test/check-v1130-live.py
  결과: downloads/live-v1130-check.png, downloads/live-v1130-report.json
"""
import base64
import json
import os

from playwright.sync_api import sync_playwright

URL = os.environ.get('BM_URL', 'https://csw42060713-byte.github.io/badminton/?nocache=1')
OUT = '/workspace/downloads'
SHOT = 'live-v1130-check'

errors, page_errors, http_errors, checks = [], [], [], []
report = {}


def check(name, ok, detail=''):
    checks.append({'name': name, 'ok': bool(ok), 'detail': str(detail)[:400]})
    print(('  OK  ' if ok else '  FAIL ') + name + ((' / ' + str(detail)[:160]) if detail != '' else ''), flush=True)


SEED = r"""() => {
  const D = BM.domain, U = BM.util;
  const me = (BM.auth && BM.auth.meKeyFor) ? (BM.auth.meKeyFor(BM.auth.session()) || 'demo_me') : 'demo_me';
  const today = U.ymd();
  const rows = [];
  const push = (e) => rows.push(D.toRow(e));
  [['demo_chi', '콕집사'], ['demo_foot', '발놀림장인'], ['demo_me', '승우']].forEach(([k, n]) => {
    push({ id: 'pf_' + k, type: '프로필', createdAt: today + ' 08:00:00', nick: n, userKey: k,
           level: 'C조', discipline: '복식', region: '경기', club: '나래울 배드민턴장',
           theme: { theme: 'th_night', avatar: '🦋' } });
  });
  push({ id: 'mp_me', type: '매칭프로필', createdAt: today + ' 08:05:00', nick: '승우', userKey: me,
         payload: { club: '나래울 배드민턴장', region: '경기', level: 'C조', discipline: '복식' } });  push({ id: 'post_other', type: '소셜', createdAt: today + ' 09:10:00', date: today,
         nick: '콕집사', userKey: 'demo_chi',
         text: '🏟️ 광장동실내배드민턴장\n바닥 좋아요 · 조명 좋아요\n조명이 밝고 바닥이 미끄럽지 않아요.',
         plan: { topic: '체육관 후기', gym: { name: '광장동실내배드민턴장', floor: '좋아요', light: '좋아요' } } });
  push({ id: 'post_game', type: '소셜', createdAt: today + ' 09:20:00', date: today,
         nick: '발놀림장인', userKey: 'demo_foot', text: '오늘 3세트 쳤어요. 드라이브가 살아납니다.',
         plan: { topic: '후기' } });
  push({ id: 'post_gear', type: '소셜', createdAt: today + ' 09:30:00', date: today,
         nick: '콕집사', userKey: 'demo_chi', text: '스트링 26파운드로 올렸더니 손맛이 좋아요.',
         plan: { topic: '용품' } });
  const rowsKey = (BM.auth && BM.auth.rowsKeyFor) ? BM.auth.rowsKeyFor(BM.auth.session()) : 'bm_rows_v1';
  localStorage.setItem(rowsKey, JSON.stringify(rows));
  localStorage.setItem('bm_gym_fav_v1::' + String(me).toLowerCase(), JSON.stringify(['naraeul', 'gwangjang']));
  return { rows: rows.length, me: me };
}"""

with sync_playwright() as p:
    b = p.chromium.launch(args=['--no-sandbox', '--enable-unsafe-swiftshader', '--use-gl=angle', '--use-angle=swiftshader'])
    ctx = b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2,
                        is_mobile=True, has_touch=True, locale='ko-KR', timezone_id='Asia/Seoul',
                        service_workers='block', color_scheme='light')
    pg = ctx.new_page()
    cdp = ctx.new_cdp_session(pg)

    def on_console(m):
        if m.type != 'error':
            return
        try:
            loc = (m.location or {}).get('url', '')
        except Exception:
            loc = ''
        if 'accounts.google.com' in loc or 'GSI_LOGGER' in (m.text or '') or 'Failed to load resource' in (m.text or ''):
            return
        errors.append(m.text)

    def on_response(r):
        if r.status < 400:
            return
        if 'accounts.google.com' in r.url or 'gstatic.com' in r.url or 'tile.openstreetmap.org' in r.url:
            return
        http_errors.append('%d %s' % (r.status, r.url[:120]))

    pg.on('console', on_console)
    pg.on('pageerror', lambda e: page_errors.append(str(e)[:220]))
    pg.on('response', on_response)

    def wait_app():
        pg.wait_for_function("() => window.BM && document.querySelector('.view')", timeout=25000)
        pg.wait_for_timeout(1800)
        pg.evaluate("""() => {
          document.querySelectorAll('#letterfly [data-lfly-close], #letterfly .lfly__later, .lfly__later')
            .forEach((b) => { try { b.click(); } catch (e) {} });
          const el = document.getElementById('letterfly');
          if (el && el.parentNode) el.parentNode.removeChild(el);
        }""")
        pg.wait_for_timeout(300)

    def grab(name):
        r = cdp.send('Page.captureScreenshot', {'format': 'png', 'captureBeyondViewport': False})
        path = os.path.join(OUT, name + '.png')
        open(path, 'wb').write(base64.b64decode(r['data']))
        print('saved', os.path.basename(path), flush=True)
        return path

    def overflow():
        return pg.evaluate("() => document.documentElement.scrollWidth - document.documentElement.clientWidth")

    pg.goto(URL, wait_until='networkidle')
    pg.wait_for_timeout(1000)
    pg.evaluate("""(account) => {
      const session = { kind: 'email', email: account.email, name: account.name, token: '', source: 'local',
        at: '2026-12-02 18:00:00', onboardedAt: '2026-11-01 09:00:00',
        profile: { nick: account.name, level: 'C조', discipline: '복식', region: '경기', club: '나래울 배드민턴장', onboardedAt: '2026-11-01 09:00:00' } };
      localStorage.setItem('bm_auth_v1', JSON.stringify(session));
      localStorage.setItem('bm_seen_v1', 'true');
      localStorage.setItem('bm_backend_v1', JSON.stringify('local'));
      return session.kind;
    }""", {'email': 'haneul@example.com', 'name': '승우'})
    pg.reload(wait_until='networkidle')
    wait_app()
    print('seed', pg.evaluate(SEED), flush=True)
    pg.reload(wait_until='networkidle')
    wait_app()
    for _ in range(4):
        c = pg.locator('#sheet [data-close]')
        if c.count():
            c.first.click()
            pg.wait_for_timeout(250)
        else:
            break

    # ---------- 0) 버전 반영 ----------
    ver = pg.evaluate("""async () => {
      const sw = await (await fetch('sw.js?nocache=1', {cache: 'no-store'})).text();
      const html = await (await fetch('index.html?nocache=1', {cache: 'no-store'})).text();
      const m = html.match(/styles\\.css\\?v=([^"']+)/);
      return { sw: (sw.match(/var VERSION = '([^']+)'/) || [])[1] || '',
               app: (BM.app && BM.app.version) || '',
               css: m ? m[1] : '' };
    }""")
    print('version', ver, flush=True)
    check('sw.js VERSION = bm-v1.130.0', ver['sw'] == 'bm-v1.130.0', ver['sw'])
    check('app.js 버전 = v1.130.0', ver['app'] == 'v1.130.0', ver['app'])
    check('styles.css 캐시 키 = 20261202-6', ver['css'] == '20261202-6', ver['css'])

    # ---------- 1) 체육관 후기 : 빠른 칩 / 자동완성 / 그대로 입력 ----------
    pg.tap('[data-tab="community"]')
    pg.wait_for_timeout(800)
    pg.tap('[data-topic="체육관 후기"]')
    pg.wait_for_timeout(600)

    quick = pg.evaluate("""() => {
      const host = document.querySelector('[data-gymquick]');
      return host ? Array.from(host.querySelectorAll('[data-gymquick-pick]')).map(b => ({
        name: b.getAttribute('data-gymquick-pick'), tag: (b.querySelector('small') || {}).textContent || ''
      })) : [];
    }""")
    print('quick', quick, flush=True)
    check('빠른 선택 칩(내 체육관 · 즐겨찾기)', len(quick) >= 2 and quick[0]['name'] == '나래울 배드민턴장'
          and any(q['tag'] == '즐겨찾기' for q in quick), quick)

    data = pg.evaluate("""() => {
      const dl = document.querySelector('datalist#bm-gym-names');
      const inp = document.querySelector('[data-gymfield="name"]');
      return { options: dl ? dl.querySelectorAll('option').length : -1,
               hasList: !!(inp && inp.getAttribute('list') === 'bm-gym-names'),
               hint: (document.querySelector('[data-gymhint]') || {}).textContent || '' };
    }""")
    print('list', data, flush=True)
    check('120곳 datalist + 입력칸 연결', data['options'] == 120 and data['hasList'], data)

    inp = pg.locator('[data-gymfield="name"]').first
    inp.scroll_into_view_if_needed()
    pg.wait_for_timeout(200)
    inp.click()
    pg.keyboard.type('광장', delay=90)
    pg.wait_for_timeout(700)
    sug = pg.evaluate("""() => {
      const host = document.querySelector('[data-gymsug]');
      return { hidden: host.hidden, rows: Array.from(host.querySelectorAll('[data-gymsug-pick]')).map(b => b.getAttribute('data-gymsug-pick')) };
    }""")
    print('suggest', sug, flush=True)
    check('치는 동안 추천 줄이 열린다', (not sug['hidden']) and any('광장동' in r for r in sug['rows']), sug)

    pg.tap('[data-gymsug-pick]')
    pg.wait_for_timeout(700)
    picked = pg.evaluate("""() => {
      const inp2 = document.querySelector('[data-gymfield="name"]');
      const st = BM.app.ctx.store.state;
      return { value: inp2.value, saved: (st.ui.composerGym || {}).name || '',
               hint: (document.querySelector('[data-gymhint]') || {}).textContent || '',
               chipOn: !!document.querySelector('[data-gymquick-pick].is-on') };
    }""")
    print('picked', picked, flush=True)
    check('추천을 고르면 칸·저장 값이 함께 채워진다', picked['value'] == '광장동실내배드민턴장'
          and picked['saved'] == '광장동실내배드민턴장', picked)
    check('등록 체육관 안내 한 줄', '등록된' in picked['hint'], picked['hint'])
    check('고른 빠른 칩이 켜진다', picked['chipOn'], picked['chipOn'])

    inp.click()
    pg.keyboard.press('Control+a')
    pg.keyboard.type('동네 체육공원', delay=60)
    pg.wait_for_timeout(600)
    free = pg.evaluate("""() => ({
      value: document.querySelector('[data-gymfield="name"]').value,
      hint: (document.querySelector('[data-gymhint]') || {}).textContent || '',
      keep: !!document.querySelector('[data-gymsug-keep]')
    })""")
    print('free', free, flush=True)
    check('목록에 없는 이름도 그대로 + 안내', free['value'] == '동네 체육공원'
          and '그대로 올라가요' in free['hint'] and free['keep'], free)

    # ---------- 2) 분류 : 경기 후기 / 용품 ----------
    cats = pg.evaluate("""() => {
      const host = document.querySelector('[data-topics]');
      return { labels: Object.fromEntries(Array.from(host.querySelectorAll('[data-topic]')).map(b =>
                 [b.getAttribute('data-topic'), (b.textContent || '').trim()])),
               hint: (document.querySelector('[data-topichint]') || {}).textContent || '',
               dup: document.body.innerText.indexOf('경기·용품 후기') >= 0 };
    }""")
    print('cats', cats, flush=True)
    check("'경기 후기' / '용품' / '🏟️ 체육관 후기'로 나뉜다",
          cats['labels'].get('후기') == '경기 후기' and cats['labels'].get('용품') == '용품'
          and cats['labels'].get('체육관 후기') == '🏟️ 체육관 후기' and not cats['dup'], cats['labels'])
    check('분류 아래 안내 한 줄', len(cats['hint']) > 0, cats['hint'])

    pg.tap('[data-topicfilter="후기"]')
    pg.wait_for_timeout(700)
    filt = pg.evaluate("""() => {
      const bar = document.querySelector('[data-topicfilterbar]');
      return { ids: Array.from(document.querySelectorAll('[data-post]')).map(a => a.getAttribute('data-post')),
               label: ((bar.querySelector('.chip.is-on') || {}).textContent || '').trim() };
    }""")
    print('filter', filt, flush=True)
    check("'경기 후기' 거르기 = 경기 글만 · 이름표도 경기 후기", filt['ids'] == ['post_game'] and filt['label'] == '경기 후기', filt)
    pg.tap('[data-topicfilter="전체"]')
    pg.wait_for_timeout(500)

    # ---------- 3) 코트 점수판 : 복식 상대 두 명 · 부분 갱신 ----------
    pg.tap('[data-tab="log"]')
    pg.wait_for_timeout(900)
    pg.tap('[data-act="open-scoreboard"]')
    pg.wait_for_timeout(900)
    check('점수판이 열린다', pg.locator('[data-sb]').count() == 1)

    pg.tap('[data-sb-pick="rival"]')
    pg.wait_for_timeout(700)
    slots = pg.evaluate("""() => ({
      one: !!document.querySelector('[data-sb-name-input="rival"]'),
      two: !!document.querySelector('[data-sb-name-input="rival2"]'),
      labels: Array.from(document.querySelectorAll('.sb__pick-slot-l')).map(n => n.textContent.trim())
    })""")
    print('slots', slots, flush=True)
    check("복식 '상대 1'·'상대 2' 두 칸", slots['one'] and slots['two']
          and any('상대 1' in s for s in slots['labels']) and any('상대 2' in s for s in slots['labels']), slots)

    pg.locator('[data-sb-name-input="rival"]').first.click()
    pg.keyboard.type('지호', delay=70)
    pg.locator('[data-sb-name-input="rival2"]').first.click()
    pg.keyboard.type('민수', delay=70)
    pg.wait_for_timeout(400)
    pg.tap('[data-sb-pick-close]')
    pg.wait_for_timeout(700)
    names = pg.evaluate("""() => ({
      btn: document.querySelector('[data-sb-pick="rival"] .sb__team-v').textContent,
      who: document.querySelector('[data-sb-point="b"] .sb__who').textContent
    })""")
    print('names', names, flush=True)
    check('카드·이름표에 두 이름(지호·민수)', '지호' in names['btn'] and '민수' in names['btn']
          and '지호' in names['who'] and '민수' in names['who'], names)

    card = pg.locator('[data-sb-point="a"]').first
    card.scroll_into_view_if_needed()
    pg.wait_for_timeout(200)
    card.evaluate("(el) => { el.__probe = 'before'; }")
    for _ in range(3):
        bb = card.bounding_box()
        pg.touchscreen.tap(bb['x'] + bb['width'] / 2, bb['y'] + bb['height'] / 2)
        pg.wait_for_timeout(240)
    got = pg.evaluate("""() => {
      const c = document.querySelector('[data-sb-point="a"]');
      const num = document.querySelector('[data-sb-num="a"]');
      return { probe: c.__probe || '', num: num.textContent, bump: num.classList.contains('is-bump') };
    }""")
    print('after point', got, flush=True)
    check('세 번 누르면 3점 · 카드 노드 유지 · 숫자만 튐', got['num'] == '3' and got['probe'] == 'before' and got['bump'], got)

    pg.tap('[data-sb-undo]')
    pg.wait_for_timeout(400)
    undo = pg.evaluate("""() => ({ probe: document.querySelector('[data-sb-point="a"]').__probe || '',
      num: document.querySelector('[data-sb-num="a"]').textContent })""")
    check('되돌리기 2점 · 카드 유지', undo['num'] == '2' and undo['probe'] == 'before', undo)

    pg.wait_for_timeout(300)
    grab(SHOT.replace('check', 'scoreboard'))

    check('점수판 가로 넘침 0', overflow() == 0, overflow())
    pg.tap('[data-sb-close]')
    pg.wait_for_timeout(500)
    check('커뮤니티 가로 넘침 0', overflow() == 0, overflow())

    # 마지막 캡처 — 체육관 후기 작성 칸(빠른 칩 + 추천 줄 + 안내 한 줄)
    pg.tap('[data-tab="community"]')
    pg.wait_for_timeout(900)
    pg.tap('[data-topic="체육관 후기"]')
    pg.wait_for_timeout(600)
    box = pg.locator('[data-gymfield="name"]').first
    box.scroll_into_view_if_needed()
    pg.wait_for_timeout(200)
    box.click()
    pg.keyboard.press('Control+a')
    pg.keyboard.type('광장', delay=90)
    pg.wait_for_timeout(800)
    grab(SHOT)

    check('콘솔 오류 0', len(errors) == 0, errors[:5])
    check('페이지 오류 0', len(page_errors) == 0, page_errors[:5])
    check('네트워크 4xx/5xx 0', len(http_errors) == 0, http_errors[:5])

    ctx.close()
    b.close()

passed = sum(1 for c in checks if c['ok'])
report = {'url': URL, 'checks': checks, 'passed': passed, 'total': len(checks),
          'console_errors': errors, 'page_errors': page_errors, 'http_errors': http_errors}
with open(os.path.join(OUT, 'live-v1130-report.json'), 'w', encoding='utf-8') as f:
    json.dump(report, f, ensure_ascii=False, indent=2)
print('\n%d/%d 통과 / 콘솔 %d / 페이지 %d / 네트워크 %d' % (passed, len(checks), len(errors), len(page_errors), len(http_errors)), flush=True)
raise SystemExit(0 if passed == len(checks) else 1)
