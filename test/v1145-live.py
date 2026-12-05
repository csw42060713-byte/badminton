#!/usr/bin/env python3
"""bm-v1.145.0 라이브 점검 — 390×844 · 12-04 저녁 사용성 점검 3건

  ① 배포본 버전(bm-v1.145.0 / app v1.145.0 / TWA 139)
  ② 1:1 매칭 '전체 선수 보기' — 쉬고 있는 5명까지 + '휴식 중' 배지 · 안내 문구
  ③ 정렬 버튼 — 1:1 매칭(궁합순·최근순) · 커뮤니티(최신·인기) is-on + aria-pressed
  ④ 코트 점수판 이름 칸 '적용' 버튼 + Enter 확정
  ⑤ 콘솔 에러 0 · CSP 위반 0 · 가로 넘침 0
  ⑥ 캡처: downloads/live-v1145-matching.png · downloads/live-v1145-scoreboard.png

  실행(라이브): LD_LIBRARY_PATH=/workspace/.sysroot/usr/lib/x86_64-linux-gnu python3 test/v1145-live.py
"""
import json
import os

from playwright.sync_api import sync_playwright

BASE = os.environ.get('V1145_BASE') or 'https://csw42060713-byte.github.io/badminton/?nocache=145'
OUT = os.environ.get('V1145_OUT') or '/workspace/downloads'
TAG = os.environ.get('V1145_TAG') or 'live-v1145'

errors, page_errors, bad_http = [], [], []
checks = []


def check(name, ok, detail=''):
    checks.append({'name': name, 'ok': bool(ok), 'detail': str(detail)[:400]})
    print(('  OK  ' if ok else '  FAIL ') + name + ((' / ' + str(detail)[:240]) if detail else ''), flush=True)


with sync_playwright() as p:
    b = p.chromium.launch(args=['--enable-unsafe-swiftshader', '--use-gl=angle', '--use-angle=swiftshader'])
    ctx = b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2,
                        is_mobile=True, has_touch=True, locale='ko-KR', service_workers='block')
    pg = ctx.new_page()
    pg.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)
    pg.on('pageerror', lambda e: page_errors.append(str(e)))
    pg.on('response', lambda r: bad_http.append(r.url + ' ' + str(r.status)) if r.status >= 400 else None)
    pg.add_init_script("""
      window.__csp = [];
      document.addEventListener('securitypolicyviolation', function (e) {
        window.__csp.push(e.violatedDirective + ' ' + e.blockedURI);
      });
    """)

    def overflow():
        return pg.evaluate("() => document.documentElement.scrollWidth - document.documentElement.clientWidth")

    pg.goto(BASE, wait_until='load')
    pg.wait_for_timeout(2500)

    # ---------- ② 점검에서 본 그대로의 데이터 — 활동 2명 + 쉬는 5명 ----------
    setup = pg.evaluate("""() => {
      const D = BM.domain, U = BM.util;
      const DAY = 24 * 60 * 60 * 1000;
      const ME = 'u145_me';
      const PAY = { region: '경기', level: 'C조', discipline: '복식', club: '나래울',
        availability: '주말', experience: '2~5년', bio: '주말에 같이 쳐요', avatar: '🏸', gender: '남성' };
      const rows = [];
      function pRow(key, nick, ago) {
        return D.toRow({ id: 'p_' + key, type: '프로필', createdAt: U.stamp(new Date(Date.now() - ago)),
          userKey: key, nick: nick, level: 'C조', discipline: '복식', bio: '소개' });
      }
      function mpRow(key, nick, ago) {
        const payload = {}; Object.keys(PAY).forEach(function (k) { payload[k] = PAY[k]; });
        return D.toRow({ id: 'mp_' + key, type: '매칭프로필', createdAt: U.stamp(new Date(Date.now() - ago)),
          userKey: key, nick: nick, payload: payload });
      }
      [['u145_suttle', '셔틀버스', 2], ['u145_net', '네트앞여우', 6],
       ['u145_chi', '콕집사', 20], ['u145_foot', '발놀림장인', 30], ['u145_bear', '스매시곰', 45],
       ['u145_drive', '드라이브요정', 60], ['u145_koala', '콕콕이', 90]].forEach(function (r) {
        rows.push(pRow(r[0], r[1], r[2] * DAY), mpRow(r[0], r[1], r[2] * DAY));
      });
      localStorage.setItem('bm_rows_v1', JSON.stringify(rows));
      localStorage.setItem('bm_backend_v1', JSON.stringify('local'));
      localStorage.setItem('bm_auth_v1', JSON.stringify({ kind: 'guest', guest: true, name: '나래',
        at: new Date().toISOString(), onboardedAt: '2026-12-06 08:00:00',
        profile: { nick: '나래', level: 'C조', discipline: '복식', region: '경기', club: '나래울',
          onboardedAt: '2026-12-06 08:00:00' } }));
      localStorage.setItem('bm_seen_v1', 'true');
      return rows.length;
    }""")
    print('seed rows', setup, flush=True)
    pg.reload(wait_until='load')
    pg.wait_for_timeout(3200)
    for _ in range(4):
        c = pg.locator('#sheet [data-close]')
        if c.count():
            c.first.click()
            pg.wait_for_timeout(250)
        else:
            break

    ver = pg.evaluate("""() => fetch('sw.js', {cache:'no-store'}).then(r => r.text()).then(t => {
      const m = t.match(/var VERSION = '(bm-v[0-9.]+)'/);
      return { sw: m ? m[1] : '?', app: BM.app.version };
    })""")
    print('version', ver, flush=True)
    check('버전 bm-v1.145.0 / v1.145.0', ver.get('sw') == 'bm-v1.145.0' and ver.get('app') == 'v1.145.0', ver)

    # ---------- ② 1:1 매칭 '전체 선수 보기' ----------
    pg.tap('[data-tab="matching"]')
    pg.wait_for_timeout(1200)
    rec = pg.evaluate("""() => {
      const st = BM.app.ctx.store.state;
      const txt = document.querySelector('[data-region="results"], .resultbar, main') ? document.body.innerText : '';
      return { started: st.ui.matchStarted, rest: st.ui.matchShowRest,
        cards: document.querySelectorAll('[data-player]').length,
        note: txt.indexOf('쉬고 있는 선수까지 모두 볼 수 있어요') >= 0,
        allBtn: !!document.querySelector('[data-act="show-all"]'),
        allPressed: (document.querySelector('[data-act="show-all"]') || {}).getAttribute
          ? document.querySelector('[data-act="show-all"]').getAttribute('aria-pressed') : null };
    }""")
    print('[1] recommend', json.dumps(rec, ensure_ascii=False), flush=True)
    check('추천 화면 — 전체 선수 보기 안내', rec['note'])
    check('추천 화면 — 전체 버튼 aria-pressed=false', rec['allPressed'] == 'false', rec['allPressed'])
    check('추천 화면 — 활동한 2명만', rec['cards'] == 2, rec['cards'])

    pg.tap('[data-act="show-all"]')
    pg.wait_for_timeout(1000)
    # '전체 선수를 보여드릴게요' 안내 토스트가 사라진 뒤에 캡처합니다
    try:
        pg.wait_for_function("() => { const t = document.querySelector('#toast'); return !t || !t.classList.contains('is-on'); }", timeout=9000)
    except Exception:
        pass
    allv = pg.evaluate("""() => {
      const st = BM.app.ctx.store.state;
      const html = document.body.innerHTML;
      const txt = document.body.innerText;
      const names = Array.prototype.map.call(document.querySelectorAll('[data-player]'),
        function (el) { return el.getAttribute('data-player'); });
      return { rest: st.ui.matchShowRest,
        cards: names.length, names: names,
        restBadges: (html.match(/pill--rest/g) || []).length,
        restCards: (html.match(/pcard--rest/g) || []).length,
        badgeText: (html.match(/>휴식 중<\\/span>/g) || []).length,
        note: txt.indexOf('전체 선수를 보여 드려요') >= 0,
        noteRest: txt.indexOf('오래 쉬고 있는') >= 0 && txt.indexOf('휴식 중') >= 0,
        hiddenNote: txt.indexOf('잠시 감춰 뒀어요') >= 0,
        count: txt.indexOf('7명 찾음') >= 0,
        allPressed: document.querySelector('[data-act="show-all"]').getAttribute('aria-pressed') };
    }""")
    print('[2] show-all', json.dumps(allv, ensure_ascii=False), flush=True)
    check('전체 보기 — matchShowRest 켜짐', allv['rest'])
    check('전체 보기 — 7명 모두 카드로', allv['cards'] == 7, allv['cards'])
    check('전체 보기 — 쉬는 5명 카드', allv['restCards'] == 5, allv['restCards'])
    check('전체 보기 — 휴식 중 배지 5개', allv['restBadges'] == 5 and allv['badgeText'] == 5,
          [allv['restBadges'], allv['badgeText']])
    check('전체 보기 — 안내가 함께 보여요 + 휴식 중', allv['note'] and allv['noteRest'])
    check('전체 보기 — 감춰 뒀어요 안내 없음', not allv['hiddenNote'])
    check('전체 보기 — 7명 찾음', allv['count'])
    check('전체 보기 — 전체 버튼 aria-pressed=true', allv['allPressed'] == 'true', allv['allPressed'])
    check('전체 보기 — 가로 넘침 0', overflow() <= 0, overflow())

    # 쉬고 있는 선수 카드가 화면에 보이도록 내려서 캡처 (배지가 실제로 보이는지)
    pg.evaluate("""() => {
      const rb = document.querySelector('.resultbar');
      if (rb) { const y = rb.getBoundingClientRect().top + window.scrollY - 150; window.scrollTo(0, Math.max(0, y)); }
    }""")
    pg.wait_for_timeout(700)
    vis = pg.evaluate("""() => {
      const el = document.querySelector('.pcard--rest');
      const rb = document.querySelector('.resultbar');
      if (!el) return null;
      const r = el.getBoundingClientRect();
      const rr = rb ? rb.getBoundingClientRect() : null;
      return { top: r.top, bottom: r.bottom, badge: el.innerText.indexOf('휴식 중') >= 0,
        badgeVisible: !!el.querySelector('.pill--rest'),
        barTop: rr ? rr.top : null, barText: rb ? rb.textContent : '' };
    }""")
    print('[2b] resting card in view', json.dumps(vis, ensure_ascii=False), flush=True)
    check('휴식 중 카드가 화면 안', bool(vis and vis['top'] >= 0 and vis['bottom'] <= 844 and vis['badge'] and vis['badgeVisible']), vis)
    cap = os.path.join(OUT, TAG + '-matching.png')
    pg.screenshot(path=cap)
    print('saved', cap, flush=True)

    # ---------- ③ 정렬 버튼 ----------
    srt = pg.evaluate("""() => {
      const on = Array.prototype.map.call(document.querySelectorAll('.sortseg__b'), function (b) {
        return { t: b.innerText.trim(), on: b.classList.contains('is-on'), p: b.getAttribute('aria-pressed') };
      });
      const grp = document.querySelector('.sortseg');
      return { on: on, role: grp ? grp.getAttribute('role') : '', label: grp ? grp.getAttribute('aria-label') : '' };
    }""")
    print('[3] sort', json.dumps(srt, ensure_ascii=False), flush=True)
    check('1:1 정렬 — 궁합순 선택(aria-pressed)', any(x['t'] == '궁합순' and x['on'] and x['p'] == 'true' for x in srt['on']))
    check('1:1 정렬 — 최근순 미선택', any(x['t'] == '최근순' and not x['on'] and x['p'] == 'false' for x in srt['on']))
    check('1:1 정렬 — 눌린 버튼 하나', sum(1 for x in srt['on'] if x['on']) == 1, srt['on'])
    check('1:1 정렬 — 묶음 이름', srt['role'] == 'group' and srt['label'] == '정렬 기준', srt)

    pg.locator('.sortseg__b[data-sort="recent"]').first.click()
    pg.wait_for_timeout(800)
    srt2 = pg.evaluate("""() => {
      const st = BM.app.ctx.store.state;
      const on = Array.prototype.map.call(document.querySelectorAll('.sortseg__b'), function (b) {
        return { t: b.innerText.trim(), on: b.classList.contains('is-on'), p: b.getAttribute('aria-pressed') };
      });
      return { sort: st.ui.matchSort, rest: st.ui.matchShowRest, on: on };
    }""")
    print('[3b] sort recent', json.dumps(srt2, ensure_ascii=False), flush=True)
    check('최근순 누르면 그 기준으로', srt2['sort'] == 'recent')
    check('최근순 선택 표시', any(x['t'] == '최근순' and x['on'] and x['p'] == 'true' for x in srt2['on']))
    check('정렬만 바꾸면 전체 보기 유지', srt2['rest'])

    cm = pg.evaluate("""() => {
      BM.app.ctx.store.actions.setTab('community');
      BM.app.repaint();
      return true;
    }""")
    pg.wait_for_timeout(900)
    comm = pg.evaluate("""() => {
      const btns = Array.prototype.map.call(document.querySelectorAll('[data-sortval]'), function (b) {
        return { v: b.getAttribute('data-sortval'), on: b.classList.contains('is-on'), p: b.getAttribute('aria-pressed') };
      });
      const grp = document.querySelector('[data-sort]');
      return { btns: btns, sort: grp ? grp.getAttribute('data-sort') : '',
        cls: grp ? grp.className : '', role: grp ? grp.getAttribute('role') : '' };
    }""")
    print('[3c] community sort', json.dumps(comm, ensure_ascii=False), flush=True)
    check('커뮤니티 — 최신 선택 aria-pressed', any(x['v'] == 'new' and x['on'] and x['p'] == 'true' for x in comm['btns']))
    check('커뮤니티 — 인기 미선택', any(x['v'] == 'hot' and not x['on'] and x['p'] == 'false' for x in comm['btns']))
    check('커뮤니티 — 정렬 줄 구분 클래스', 'seg--sort' in (comm['cls'] or ''), comm['cls'])

    # ---------- ④ 코트 점수판 이름 '적용' ----------
    pg.evaluate("""() => { BM.app.ctx.store.actions.setTab('log'); BM.app.repaint(); }""")
    pg.wait_for_timeout(900)
    pg.tap('[data-act="open-scoreboard"]')
    pg.wait_for_timeout(900)
    sb = pg.evaluate("""() => ({ open: !!document.querySelector('#sbfull') })""")
    check('점수판 열림', sb['open'])

    pg.tap('[data-sb-pick="partner"]')
    pg.wait_for_timeout(700)
    pick = pg.evaluate("""() => {
      const row = document.querySelector('.sb__name-row');
      const inp = document.querySelector('[data-sb-name-input="partner"]');
      const btn = document.querySelector('[data-sb-name-apply="partner"]');
      const r = row ? row.getBoundingClientRect() : null;
      const bb = btn ? btn.getBoundingClientRect() : null;
      return { row: !!row, inp: !!inp, btn: !!btn,
        sameRow: !!(r && bb && bb.top >= r.top - 1 && bb.bottom <= r.bottom + 1),
        inView: !!(bb && bb.top >= 0 && bb.bottom <= 844),
        label: btn ? btn.getAttribute('aria-label') : '',
        text: btn ? btn.innerText.trim() : '' };
    }""")
    print('[4] name row', json.dumps(pick, ensure_ascii=False), flush=True)
    check('이름 칸 옆 적용 버튼', pick['row'] and pick['btn'] and pick['sameRow'], pick)
    check('적용 버튼 글자·이름표', pick['text'] == '적용' and pick['label'] == '파트너 이름 적용', pick)

    pg.fill('[data-sb-name-input="partner"]', '민수')
    pg.wait_for_timeout(300)
    cap2 = os.path.join(OUT, TAG + '-scoreboard.png')
    pg.screenshot(path=cap2)
    print('saved', cap2, flush=True)

    pg.tap('[data-sb-name-apply="partner"]')
    pg.wait_for_timeout(800)
    applied = pg.evaluate("""() => {
      const st = BM.views.log;
      const txt = document.body.innerText;
      return { picker: !!document.querySelector('[data-sb-picker="partner"]'),
        toast: txt.indexOf('파트너 이름을 적용했어요') >= 0,
        name: (document.querySelector('[data-sb-pick="partner"]') || {}).innerText || '' };
    }""")
    print('[4b] applied', json.dumps(applied, ensure_ascii=False), flush=True)
    check('적용 → 이름 확정', '민수' in applied['name'], applied['name'])
    check('적용 → 칸 닫힘', not applied['picker'])

    # Enter 확정
    pg.tap('[data-sb-pick="partner"]')
    pg.wait_for_timeout(600)
    pg.fill('[data-sb-name-input="partner"]', '지호')
    pg.press('[data-sb-name-input="partner"]', 'Enter')
    pg.wait_for_timeout(700)
    entered = pg.evaluate("""() => ({
      picker: !!document.querySelector('[data-sb-picker="partner"]'),
      name: (document.querySelector('[data-sb-pick="partner"]') || {}).innerText || '' })""")
    print('[4c] enter', json.dumps(entered, ensure_ascii=False), flush=True)
    check('Enter → 이름 확정·칸 닫힘', '지호' in entered['name'] and not entered['picker'], entered)
    check('점수판 가로 넘침 0', overflow() <= 0, overflow())

    pg.tap('[data-sb-close]')
    pg.wait_for_timeout(600)

    # ---------- ⑤ 다섯 탭 가로 넘침 + 오류 ----------
    for tab in ['log', 'matching', 'community', 'coach', 'my']:
        pg.tap('[data-tab="%s"]' % tab)
        pg.wait_for_timeout(600)
        ov = overflow()
        print('tab', tab, 'overflow', ov, flush=True)
        check('가로 넘침 0 (' + tab + ')', ov <= 0, ov)

    csp = pg.evaluate("() => window.__csp || []")
    print('[5] console errors', errors, flush=True)
    print('[5] page errors', page_errors, flush=True)
    print('[5] csp', csp, flush=True)
    print('[5] bad http', [u for u in bad_http if 'favicon' not in u][:10], flush=True)
    check('콘솔 에러 0', len(errors) == 0, errors[:3])
    check('페이지 예외 0', len(page_errors) == 0, page_errors[:3])
    check('CSP 위반 0', len(csp) == 0, csp[:3])

    passed = sum(1 for c in checks if c['ok'])
    print('\n%d/%d 통과 · 실패 %d' % (passed, len(checks), len(checks) - passed), flush=True)
    print('CAPTURES', cap, cap2, flush=True)
    b.close()
