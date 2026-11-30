#!/usr/bin/env python3
"""bm-v1.114.0 — 새 기능 화면 확인 (390×844)
  ① 보낸 요청 취소 버튼·확인 시트·목록에서 사라짐
  ② 요청 카드의 '함께 치기 좋은 때' 한 줄
  ③ 친구 코드 시트의 '요청 취소'
"""
import http.server
import os
import socketserver
import threading

from playwright.sync_api import sync_playwright

ROOT = '/workspace/work/bm-check'
OUT = '/workspace/downloads'


class H(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *a, **kw):
        super().__init__(*a, directory=ROOT, **kw)

    def log_message(self, *a):
        pass


socketserver.TCPServer.allow_reuse_address = True
httpd = socketserver.TCPServer(('127.0.0.1', 8869), H)
threading.Thread(target=httpd.serve_forever, daemon=True).start()

errors, page_errors = [], []
with sync_playwright() as p:
    b = p.chromium.launch(args=['--enable-unsafe-swiftshader'])
    ctx = b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2,
                        is_mobile=True, has_touch=True, locale='ko-KR', service_workers='block')
    ctx.route('**/*', lambda r: r.abort() if ('supabase.co' in r.request.url or 'google' in r.request.url) else r.continue_())
    pg = ctx.new_page()
    pg.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)
    pg.on('pageerror', lambda e: page_errors.append(str(e)))

    pg.goto('http://127.0.0.1:8869/index.html', wait_until='networkidle')
    pg.evaluate("""() => {
      localStorage.setItem('bm_backend_v1', JSON.stringify('local'));
      localStorage.setItem('bm_auth_v1', JSON.stringify({kind:'guest', guest:true, name:'승우',
        at:new Date().toISOString(), onboardedAt:'2026-11-30 08:40:00',
        profile:{nick:'승우', level:'B조', discipline:'복식', region:'경기', club:'나래울', onboardedAt:'2026-11-30 08:40:00'}}));
      localStorage.setItem('bm_seen_v1', 'true');
    }""")
    pg.reload(wait_until='networkidle')
    pg.wait_for_timeout(1500)

    fixtures = open(os.path.join(ROOT, 'test', 'fixtures.js'), encoding='utf-8').read()
    pg.evaluate(fixtures)
    info = pg.evaluate("""() => {
      const session = BM.auth.session();
      const me = BM.auth.meKeyFor(session);
      const rowsKey = BM.auth.rowsKeyFor(session);
      const col = BM.domain.COL;
      const rows = BM.fixtures.demo().map((r) => {
        const copy = r.slice();
        ['사용자ID', '대상', '팀'].forEach((name) => {
          const i = col[name];
          if (i != null && copy[i] === 'demo_me') copy[i] = me;
        });
        return copy;
      });
      localStorage.setItem(rowsKey, JSON.stringify(rows));
      return { me, count: rows.length };
    }""")
    print('seed', info, flush=True)
    pg.reload(wait_until='networkidle')
    pg.wait_for_timeout(1800)
    for _ in range(4):
        c = pg.locator('#sheet [data-close]')
        if c.count():
            c.first.click()
            pg.wait_for_timeout(200)
        else:
            break

    # 내 매칭 카드 + 요청 하나 (같은 주말·나래울 상대 = 데모 '콕집사')
    res = pg.evaluate("""() => {
      const ctx = BM.app.ctx;
      ctx.store.actions.saveMatchProfile({ region: '경기', club: '나래울', level: 'C조', discipline: '복식',
        gender: '남성', availability: '주말', experience: '2~5년', bio: '주말에 나래울에서 칩니다' });
      const p = (ctx.store.state.data.matchProfiles || []).filter((m) => m.userKey !== ctx.store.state.me.key);
      const target = p[0];
      const r = ctx.store.actions.requestMatch(target.userKey, '토요일 오전 나래울 어때요?');
      ctx.store.actions.setMatchTab('out');
      return { target: target.userKey, nick: target.nick, avail: target.availability, club: target.club, ok: r.ok };
    }""")
    print('request', res, flush=True)
    pg.wait_for_timeout(600)
    pg.tap('[data-tab="matching"]')
    pg.wait_for_timeout(900)
    pg.screenshot(path=os.path.join(OUT, 'v114_ui_sent_cancel.png'))
    fit = pg.evaluate("""() => {
      const el = document.querySelector('.rq__fit');
      return el ? { text: el.textContent.trim(), good: el.classList.contains('is-good') } : null;
    }""")
    print('fit line', fit, flush=True)

    # 요청 취소 → 확인 → 목록 0건
    btn = pg.locator('[data-cancel-match]').first
    if btn.count():
        btn.tap()
        pg.wait_for_timeout(500)
        pg.screenshot(path=os.path.join(OUT, 'v114_ui_cancel_confirm.png'))
        okbtn = pg.locator('#sheet [data-act="yes"]').first
        okbtn.tap()
        pg.wait_for_timeout(800)
        left = pg.evaluate("() => document.querySelectorAll('[data-cancel-match]').length")
        st = pg.evaluate("""() => {
          const st = BM.app.ctx.store.state;
          const r = (st.data.requests || [])[0] || {};
          return { status: r.status, pending: (st.data.requests || []).filter((x) => x.status === '대기').length };
        }""")
        print('after cancel', {'cancelButtons': left, **st}, flush=True)
        pg.screenshot(path=os.path.join(OUT, 'v114_ui_cancel_done.png'))

    # 친구 코드 시트 — 보낸 요청 취소 버튼
    pg.tap('[data-tab="my"]')
    pg.wait_for_timeout(800)
    pg.evaluate("""() => {
      const st = BM.app.ctx.store.state;
      const other = (st.data.matchProfiles || []).filter((m) => m.userKey !== st.me.key)[1];
      BM.app.ctx.store.actions.sendFriendRequest(other.userKey);
      BM.views.friends.open(BM.app.ctx);
    }""")
    pg.wait_for_timeout(700)
    code = pg.evaluate("""() => {
      const st = BM.app.ctx.store.state;
      const other = (st.data.matchProfiles || []).filter((m) => m.userKey !== st.me.key)[1];
      return BM.domain.friendCodeOf(other.userKey);
    }""")
    pg.locator('[data-code-input]').fill(code)
    pg.wait_for_timeout(300)
    pg.locator('[data-code-input]').press('Enter')
    pg.wait_for_timeout(800)
    has = pg.evaluate("() => !!document.querySelector('[data-code-cancel]')")
    print('friend cancel button', has, flush=True)
    pg.screenshot(path=os.path.join(OUT, 'v114_ui_friend_cancel.png'))

    over = pg.evaluate("() => document.documentElement.scrollWidth - document.documentElement.clientWidth")
    print('overflow', over, flush=True)
    print('console_errors', [e for e in errors if 'ERR_FAILED' not in e][:5], flush=True)
    print('page_errors', page_errors[:3], flush=True)
    b.close()
httpd.shutdown()
