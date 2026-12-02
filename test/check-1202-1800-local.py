#!/usr/bin/env python3
"""2026-12-02 18시 사용성 점검 미리보기 — 3건 화면 검증 (390x844, has_touch)

  1) 커뮤니티 > 체육관 후기 : 내 체육관/즐겨찾기 빠른 선택 칩, 120곳 자동완성, 직접 입력 유지
  2) 커뮤니티 분류 : '경기 후기' / '용품' / '체육관 후기'로 나뉘고 안내 한 줄
  3) 코트 점수판 : 복식 상대 1/2 입력 + 득점 시 전체 다시 그리기 없이 숫자만 갱신

  실행: LD_LIBRARY_PATH=/workspace/tmp/syslibs python3 test/capture-1202.py
  결과: downloads/preview-1202-1800-*.png, downloads/preview-1202-1800-report.json
"""
import base64
import http.server
import json
import os
import socketserver
import threading

from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = '/workspace/downloads'
PORT = 8792
BASE = 'http://127.0.0.1:%d/index.html' % PORT

errors = []
page_errors = []
checks = []
report = {}


def check(name, ok, detail=''):
    checks.append({'name': name, 'ok': bool(ok), 'detail': str(detail)})
    print(('  OK  ' if ok else '  FAIL ') + name + ((' / ' + str(detail)) if detail else ''), flush=True)


class Handler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *a, **kw):
        super().__init__(*a, directory=ROOT, **kw)

    def log_message(self, *a):
        pass


socketserver.TCPServer.allow_reuse_address = True
httpd = socketserver.TCPServer(('127.0.0.1', PORT), Handler)
threading.Thread(target=httpd.serve_forever, daemon=True).start()

SEED = r"""() => {
  const D = BM.domain, U = BM.util;
  const me = 'demo_me';
  const today = U.ymd();
  const rows = [];
  const push = (e) => rows.push(D.toRow(e));
  [['demo_chi', '콕집사'], ['demo_foot', '발놀림장인'], ['demo_me', '승우']].forEach(([k, n]) => {
    push({ id: 'pf_' + k, type: '프로필', createdAt: today + ' 08:00:00', nick: n, userKey: k,
           level: 'C조', discipline: '복식', region: '경기', club: '나래울 배드민턴장',
           theme: { theme: 'th_night', avatar: '🦋' } });
  });
  push({ id: 'mp_me', type: '매칭프로필', createdAt: today + ' 08:05:00', nick: '승우', userKey: me,
         payload: { club: '나래울 배드민턴장', region: '경기', level: 'C조', discipline: '복식' } });
  push({ id: 'post_other', type: '소셜', createdAt: today + ' 09:10:00', date: today,
         nick: '콕집사', userKey: 'demo_chi',
         text: '🏟️ 광장동실내배드민턴장\n바닥 좋아요 · 조명 좋아요\n조명이 밝고 바닥이 미끄럽지 않아요.',
         plan: { topic: '체육관 후기', gym: { name: '광장동실내배드민턴장', floor: '좋아요', light: '좋아요' } } });
  push({ id: 'post_game', type: '소셜', createdAt: today + ' 09:20:00', date: today,
         nick: '발놀림장인', userKey: 'demo_foot', text: '오늘 3세트 쳤어요. 드라이브가 살아납니다.',
         plan: { topic: '후기' } });
  push({ id: 'post_gear', type: '소셜', createdAt: today + ' 09:30:00', date: today,
         nick: '콕집사', userKey: 'demo_chi', text: '스트링 26파운드로 올렸더니 손맛이 좋아요.',
         plan: { topic: '용품' } });
  localStorage.setItem('bm_rows_v1', JSON.stringify(rows));
  localStorage.setItem('bm_gym_fav_v1::demo_me', JSON.stringify(['naraeul', 'gwangjang']));
  return { rows: rows.length };
}"""

with sync_playwright() as p:
    b = p.chromium.launch(args=['--enable-unsafe-swiftshader', '--use-gl=angle', '--use-angle=swiftshader'])
    ctx = b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2,
                        is_mobile=True, has_touch=True, locale='ko-KR', service_workers='block')
    blocked = []

    def route(r):
        u = r.request.url
        if ('supabase.co' in u or 'google' in u or 'jsdelivr' in u or 'gstatic' in u):
            blocked.append(u)
            return r.abort()
        return r.continue_()

    ctx.route('**/*', route)
    pg = ctx.new_page()
    cdp = ctx.new_cdp_session(pg)

    def on_console(m):
        if m.type == 'error' and 'Failed to load resource' not in (m.text or ''):
            errors.append(m.text)

    pg.on('console', on_console)
    pg.on('pageerror', lambda e: page_errors.append(str(e)))

    def grab(name):
        r = cdp.send('Page.captureScreenshot', {'format': 'png', 'captureBeyondViewport': False})
        path = os.path.join(OUT, name + '.png')
        open(path, 'wb').write(base64.b64decode(r['data']))
        print('saved', os.path.basename(path), flush=True)
        return path

    def overflow():
        return pg.evaluate("() => document.documentElement.scrollWidth - document.documentElement.clientWidth")

    pg.goto(BASE, wait_until='networkidle')
    pg.evaluate("""() => {
      localStorage.setItem('bm_backend_v1', JSON.stringify('local'));
      localStorage.setItem('bm_auth_v1', JSON.stringify({kind:'guest', guest:true, name:'승우',
        at:new Date().toISOString(), onboardedAt:'2026-12-02 08:00:00',
        profile:{nick:'승우', level:'C조', discipline:'복식', region:'경기', club:'나래울 배드민턴장', onboardedAt:'2026-12-02 08:00:00'}}));
      localStorage.setItem('bm_seen_v1', 'true');
    }""")
    print('seed', pg.evaluate(SEED), flush=True)
    pg.reload(wait_until='networkidle')
    pg.wait_for_timeout(1800)
    for _ in range(4):
        c = pg.locator('#sheet [data-close]')
        if c.count():
            c.first.click()
            pg.wait_for_timeout(250)
        else:
            break

    # ---------- 1) 체육관 후기 : 구장 빠른 선택 / 자동완성 ----------
    pg.tap('[data-tab="community"]')
    pg.wait_for_timeout(700)
    pg.tap('[data-topic="체육관 후기"]')
    pg.wait_for_timeout(500)

    quick = pg.evaluate("""() => {
      const host = document.querySelector('[data-gymquick]');
      return host ? Array.from(host.querySelectorAll('[data-gymquick-pick]')).map(b => ({
        name: b.getAttribute('data-gymquick-pick'),
        tag: (b.querySelector('small') || {}).textContent || ''
      })) : [];
    }""")
    print('quick', quick, flush=True)
    check('빠른 선택 칩이 보인다', len(quick) >= 2, quick)
    check('첫 칩은 내 체육관(나래울)', bool(quick) and quick[0]['name'] == '나래울 배드민턴장' and quick[0]['tag'] == '내 체육관', quick[:1])
    check('즐겨찾기 칩도 있다', any(q['tag'] == '즐겨찾기' for q in quick), quick)

    data = pg.evaluate("""() => {
      const dl = document.querySelector('datalist#bm-gym-names');
      const inp = document.querySelector('[data-gymfield="name"]');
      return { options: dl ? dl.querySelectorAll('option').length : -1,
               hasList: !!(inp && inp.getAttribute('list') === 'bm-gym-names'),
               hint: (document.querySelector('[data-gymhint]') || {}).textContent || '' };
    }""")
    print('list', data, flush=True)
    check('120곳 datalist', data['options'] == 120, data['options'])
    check('입력칸이 datalist와 연결', data['hasList'], data)

    inp = pg.locator('[data-gymfield="name"]').first
    inp.scroll_into_view_if_needed()
    pg.wait_for_timeout(200)
    inp.click()
    pg.keyboard.type('광장', delay=90)
    pg.wait_for_timeout(600)
    sug = pg.evaluate("""() => {
      const host = document.querySelector('[data-gymsug]');
      return { hidden: host.hidden, rows: Array.from(host.querySelectorAll('[data-gymsug-pick]')).map(b => b.getAttribute('data-gymsug-pick')) };
    }""")
    print('suggest', sug, flush=True)
    check('글자를 치면 추천 줄이 열린다', (not sug['hidden']) and len(sug['rows']) > 0, sug)
    grab('preview-1202-1800-gym-review')

    pg.tap('[data-gymsug-pick]')
    pg.wait_for_timeout(600)
    picked = pg.evaluate("""() => {
      const inp2 = document.querySelector('[data-gymfield="name"]');
      const st = BM.app.ctx.store.state;
      return { value: inp2.value, saved: (st.ui.composerGym || {}).name || '',
               hint: (document.querySelector('[data-gymhint]') || {}).textContent || '',
               chipOn: !!document.querySelector('[data-gymquick-pick].is-on') };
    }""")
    print('picked', picked, flush=True)
    check('추천을 고르면 칸에 들어간다', picked['value'] == '광장동실내배드민턴장', picked)
    check('고른 이름이 저장 값으로도 간다', picked['saved'] == '광장동실내배드민턴장', picked['saved'])
    check('등록 체육관 안내로 바뀐다', '등록된' in picked['hint'], picked['hint'])

    pg.locator('[data-gymquick-pick="나래울 배드민턴장"]').first.scroll_into_view_if_needed()
    pg.wait_for_timeout(150)
    pg.tap('[data-gymquick-pick="나래울 배드민턴장"]')
    pg.wait_for_timeout(500)
    home = pg.evaluate("""() => {
      const inp3 = document.querySelector('[data-gymfield="name"]');
      const st = BM.app.ctx.store.state;
      return { value: inp3.value, saved: (st.ui.composerGym || {}).name || '' };
    }""")
    check('내 체육관 칩 한 번에 채워진다', home['value'] == '나래울 배드민턴장' and home['saved'] == '나래울 배드민턴장', home)

    inp.click()
    pg.keyboard.press('Control+a')
    pg.keyboard.type('동네 체육공원', delay=60)
    pg.wait_for_timeout(500)
    free = pg.evaluate("""() => ({
      value: document.querySelector('[data-gymfield="name"]').value,
      hint: (document.querySelector('[data-gymhint]') || {}).textContent || '',
      keep: !!document.querySelector('[data-gymsug-keep]')
    })""")
    print('free', free, flush=True)
    check('목록에 없는 이름도 그대로 입력된다', free['value'] == '동네 체육공원', free)
    check('목록에 없어도 올라간다고 알려 준다', '그대로 올라가요' in free['hint'], free['hint'])
    check('그대로 쓰기 줄이 함께 있다', free['keep'], free)

    # ---------- 2) 커뮤니티 분류 ----------
    cats = pg.evaluate("""() => {
      const host = document.querySelector('[data-topics]');
      const chips = Array.from(host.querySelectorAll('[data-topic]')).map(b => ({
        value: b.getAttribute('data-topic'), label: (b.textContent || '').trim()
      }));
      return { chips: chips, hint: (document.querySelector('[data-topichint]') || {}).textContent || '',
               dup: document.body.innerText.indexOf('경기·용품 후기') >= 0 };
    }""")
    print('cats', cats, flush=True)
    labels = {c['value']: c['label'] for c in cats['chips']}
    check('경기 후기 이름표', labels.get('후기') == '경기 후기', labels)
    check('용품은 따로', labels.get('용품') == '용품', labels)
    check('체육관 후기 그대로', labels.get('체육관 후기') == '🏟️ 체육관 후기', labels)
    check('겹치던 경기·용품 후기 이름표 없음', not cats['dup'], cats['dup'])
    check('말머리 아래 안내 한 줄', len(cats['hint']) > 0, cats['hint'])

    pg.tap('[data-topic="용품"]')
    pg.wait_for_timeout(400)
    gear_hint = pg.evaluate("() => (document.querySelector('[data-topichint]') || {}).textContent || ''")
    check('용품을 고르면 용품 안내로 바뀐다', '라켓' in gear_hint, gear_hint)

    pg.locator('[data-topics]').first.scroll_into_view_if_needed()
    pg.wait_for_timeout(250)
    grab('preview-1202-1800-community-cats')

    pg.tap('[data-topicfilter="후기"]')
    pg.wait_for_timeout(500)
    filt = pg.evaluate("""() => {
      const bar = document.querySelector('[data-topicfilterbar]');
      const ids = Array.from(document.querySelectorAll('[data-post]')).map(a => a.getAttribute('data-post'));
      return { ids: ids, label: ((bar.querySelector('.chip.is-on') || {}).textContent || '').trim() };
    }""")
    print('filter', filt, flush=True)
    check('거르기 이름표도 경기 후기', filt['label'] == '경기 후기', filt['label'])
    check("'경기 후기' 거르기는 경기 글만", filt['ids'] == ['post_game'], filt['ids'])
    pg.tap('[data-topicfilter="전체"]')
    pg.wait_for_timeout(400)

    # ---------- 3) 코트 점수판 : 복식 상대 2명 / 부분 갱신 ----------
    pg.tap('[data-tab="log"]')
    pg.wait_for_timeout(800)
    pg.tap('[data-act="open-scoreboard"]')
    pg.wait_for_timeout(800)
    check('점수판이 열린다', pg.locator('[data-sb]').count() == 1)

    pg.tap('[data-sb-pick="rival"]')
    pg.wait_for_timeout(500)
    slots = pg.evaluate("""() => {
      const inp1 = document.querySelector('[data-sb-name-input="rival"]');
      const inp2 = document.querySelector('[data-sb-name-input="rival2"]');
      return { one: !!inp1, two: !!inp2,
               labels: Array.from(document.querySelectorAll('.sb__pick-slot-l')).map(n => n.textContent.trim()) };
    }""")
    print('slots', slots, flush=True)
    check('복식 상대 1/상대 2 칸이 있다', slots['one'] and slots['two'], slots)
    check('두 칸 이름표', any('상대 1' in s for s in slots['labels']) and any('상대 2' in s for s in slots['labels']), slots['labels'])

    pg.locator('[data-sb-name-input="rival"]').first.click()
    pg.keyboard.type('지호', delay=70)
    pg.locator('[data-sb-name-input="rival2"]').first.click()
    pg.keyboard.type('민수', delay=70)
    pg.wait_for_timeout(400)
    grab('preview-1202-1800-scoreboard-input')
    pg.tap('[data-sb-pick-close]')
    pg.wait_for_timeout(500)
    names = pg.evaluate("""() => {
      const btn = document.querySelector('[data-sb-pick="rival"] .sb__team-v');
      const who = document.querySelector('[data-sb-point="b"] .sb__who');
      return { btn: btn.textContent, who: who.textContent };
    }""")
    print('names', names, flush=True)
    check('상대 팀 이름이 둘 다 보인다', '지호' in names['btn'] and '민수' in names['btn'], names)
    check('카드 위에도 두 이름', '지호' in names['who'] and '민수' in names['who'], names['who'])

    card = pg.locator('[data-sb-point="a"]').first
    card.scroll_into_view_if_needed()
    pg.wait_for_timeout(200)
    card.evaluate("(el) => { el.__probe = 'before'; }")
    for _ in range(3):
        bb = card.bounding_box()
        pg.touchscreen.tap(bb['x'] + bb['width'] / 2, bb['y'] + bb['height'] / 2)
        pg.wait_for_timeout(220)
    state = pg.evaluate("""() => {
      const c = document.querySelector('[data-sb-point="a"]');
      const num = document.querySelector('[data-sb-num="a"]');
      return { probe: c.__probe || '', num: num.textContent,
               bump: num.classList.contains('is-bump'),
               set: (document.querySelector('[data-sb-set]') || {}).textContent || '',
               stateText: (document.querySelector('[data-sb-state]') || {}).textContent || '' };
    }""")
    print('after point', state, flush=True)
    check('세 번 누르면 3점', state['num'] == '3', state['num'])
    check('+1 카드가 다시 그려지지 않았다(노드 유지)', state['probe'] == 'before', state['probe'])
    check('점수 숫자에만 튀는 표시', state['bump'], state)

    undo = pg.locator('[data-sb-undo]').first
    bb = undo.bounding_box()
    pg.touchscreen.tap(bb['x'] + bb['width'] / 2, bb['y'] + bb['height'] / 2)
    pg.wait_for_timeout(350)
    after_undo = pg.evaluate("""() => {
      const c = document.querySelector('[data-sb-point="a"]');
      return { probe: c.__probe || '', num: document.querySelector('[data-sb-num="a"]').textContent };
    }""")
    print('undo', after_undo, flush=True)
    check('되돌리면 2점', after_undo['num'] == '2', after_undo['num'])
    check('되돌리기에도 카드 노드 유지', after_undo['probe'] == 'before', after_undo)

    pg.evaluate("() => { const c = document.querySelector('[data-sb-point=\"b\"]'); c.__probe = 'b'; }")
    for _ in range(26):
        got = pg.evaluate("() => document.querySelector('[data-sb-num=\"b\"]').textContent")
        if got == '21':
            break
        bb = pg.locator('[data-sb-point="b"]').first.bounding_box()
        pg.touchscreen.tap(bb['x'] + bb['width'] / 2, bb['y'] + bb['height'] / 2)
        pg.wait_for_timeout(160)
    pg.wait_for_timeout(300)
    over = pg.evaluate("""() => {
      const c = document.querySelector('[data-sb-point="b"]');
      return { probe: c.__probe || '', b: document.querySelector('[data-sb-num="b"]').textContent,
        set: ((document.querySelector('[data-sb-set]') || {}).textContent || '').trim(),
        stateText: (document.querySelector('[data-sb-state]') || {}).textContent || '',
        next: !!document.querySelector('[data-sb-next]'),
        save: !!document.querySelector('[data-sb-save]'),
        sets: (document.querySelector('[data-sb-setslot]') || {}).textContent || '' };
    }""")
    print('set over', over, flush=True)
    check('상대 21점 / 세트 종료 안내', over['b'] == '21' and '세트 종료' in over['stateText'], over)
    check('헤더 세트 스코어 0-1', over['set'] == '0-1', over['set'])
    check('다음 세트/일지에 넣기 버튼이 따라온다', over['next'] and over['save'], over)
    check('세트 목록에도 한 줄', '1세트' in over['sets'] and '21' in over['sets'], over['sets'])
    check('세트 종료에도 카드 노드 유지', over['probe'] == 'b', over['probe'])

    pg.wait_for_timeout(400)
    grab('preview-1202-1800-scoreboard')

    # 다음 세트 — 세트 목록은 남고 점수만 0:0으로 (부분 갱신)
    pg.tap('[data-sb-next]')
    pg.wait_for_timeout(500)
    nxt = pg.evaluate("""() => ({
      a: document.querySelector('[data-sb-num=\"a\"]').textContent,
      b: document.querySelector('[data-sb-num=\"b\"]').textContent,
      sub: ((document.querySelector('[data-sb-sub]') || {}).textContent || '').trim(),
      sets: (document.querySelector('[data-sb-setslot]') || {}).textContent || '',
      next: !!document.querySelector('[data-sb-next]'),
      probe: document.querySelector('[data-sb-point=\"b\"]').__probe || ''
    })""")
    print('next set', nxt, flush=True)
    check('다음 세트 → 0:0 · 2세트', nxt['a'] == '0' and nxt['b'] == '0' and nxt['sub'].startswith('2세트'), nxt)
    check('끝난 1세트는 목록에 남는다', '1세트' in nxt['sets'], nxt['sets'])
    check('다음 세트 버튼은 사라진다', not nxt['next'], nxt)
    check('다음 세트에도 카드 노드 유지', nxt['probe'] == 'b', nxt['probe'])

    pg.tap('[data-sb-type-val="단식"]')
    pg.wait_for_timeout(500)
    pg.tap('[data-sb-pick="rival"]')
    pg.wait_for_timeout(400)
    single = pg.evaluate("""() => ({
      one: !!document.querySelector('[data-sb-name-input="rival"]'),
      two: !!document.querySelector('[data-sb-name-input="rival2"]'),
      partner: !!document.querySelector('[data-sb-pick="partner"]')
    })""")
    print('single', single, flush=True)
    check('단식은 상대 한 칸', single['one'] and not single['two'], single)
    check('단식에는 파트너 버튼 없음', not single['partner'], single)
    pg.tap('[data-sb-pick-close]')
    pg.wait_for_timeout(300)

    report['overflow_sb'] = overflow()
    check('점수판 가로 넘침 0', overflow() == 0, overflow())
    pg.tap('[data-sb-close]')
    pg.wait_for_timeout(400)
    report['overflow_community'] = pg.evaluate("() => document.documentElement.scrollWidth - document.documentElement.clientWidth")
    check('화면 가로 넘침 0', report['overflow_community'] == 0, report['overflow_community'])

    check('콘솔 오류 0', len(errors) == 0, errors[:5])
    check('페이지 오류 0', len(page_errors) == 0, page_errors[:5])

    ctx.close()
    b.close()

httpd.shutdown()

passed = sum(1 for c in checks if c['ok'])
report.update({'checks': checks, 'passed': passed, 'total': len(checks),
               'console_errors': errors, 'page_errors': page_errors})
with open(os.path.join(OUT, 'preview-1202-1800-report.json'), 'w', encoding='utf-8') as f:
    json.dump(report, f, ensure_ascii=False, indent=2)
print('\n%d/%d 통과 / 콘솔 오류 %d / 페이지 오류 %d' % (passed, len(checks), len(errors), len(page_errors)), flush=True)
raise SystemExit(0 if passed == len(checks) else 1)
