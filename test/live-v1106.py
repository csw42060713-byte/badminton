#!/usr/bin/env python3
"""bm-v1.106.0 검증 — 390×844 로컬(또는 BASE=라이브).

  ① 일반 계정: 미발견 히든 0~1개에서 정답 파츠 이름 0건 · '미보유 파츠 N개' 안내 · 히든 ⚡ 버튼 없음
  ② 관리자 계정: 도감 11종 전부 ⚡ 버튼 · 미발견 히든을 눌러 그 자리에서 완성(하트 0)
  ③ 전체화면: 도감을 펼친 상태에서 ▴ 잔존 0(화면·DOM) · 콘솔/CSP/가로 넘침 0
  캡처: /workspace/downloads/v1106_{tag}_*.png

  실행: LD_LIBRARY_PATH=/workspace/tmp/debs/root/usr/lib/x86_64-linux-gnu python3 test/live-v1106.py
        BASE=https://csw42060713-byte.github.io/badminton python3 test/live-v1106.py
"""
import http.server
import os
import socketserver
import threading

from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = '/workspace/downloads'
PORT = 8786
BASE = os.environ.get('BASE', '')
TAG = os.environ.get('TAG', 'live' if BASE else 'local')

fails = []


def check(name, cond, extra=''):
    print(('  ✓ ' if cond else '  ✗ ') + name + ((' → ' + str(extra)) if extra else ''))
    if not cond:
        fails.append(name)


class Handler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *a, **kw):
        super().__init__(*a, directory=ROOT, **kw)

    def log_message(self, *a):
        pass


PROBE_ROWS = """() => {
  const out = { secret: [], publicWhy: 0, hiddenApply: 0, apply: [] };
  document.querySelectorAll('.rkset__book .rkset__row').forEach((li) => {
    const c = (li.querySelector('.rkset__c') || {}).textContent || '';
    const t = (li.querySelector('.rkset__t') || {}).textContent || '';
    const n = (li.querySelector('.rkset__n') || {}).textContent || '';
    const bits = (li.querySelector('.rkset__apply') ? (li.querySelector('.rkset__apply').getAttribute('data-rk-apply-set')) : '');
    if (/\\?\\?\\? \\uD788\\uB4E0 \\uC870\\uD569/.test(n)) out.secret.push({ n: n.trim(), t: t.trim(), c: c.trim(), apply: bits });
    if (li.querySelector('.rkset__why')) out.publicWhy++;
    if (bits) out.apply.push(bits);
  });
  return out;
}"""

PROBE_FULL = """() => {
  const sheet = document.querySelector('.sheet');
  const rk = document.querySelector('.rkset');
  const vis = [];
  document.querySelectorAll('summary').forEach((s) => {
    const cs = getComputedStyle(s, '::after');
    if (s.offsetParent !== null && cs.content.indexOf('\\u25b4') >= 0) vis.push((s.textContent || '').trim().slice(0, 20));
  });
  const r = document.querySelector('.sheet__body');
  return {
    cls: sheet ? sheet.className : '',
    rkset: rk ? getComputedStyle(rk).display : '(none)',
    visibleCaret: vis,
    scroll: r ? Math.round(r.scrollTop) : -1,
    bodyH: r ? Math.round(r.getBoundingClientRect().height) : -1,
    overflowX: document.documentElement.scrollWidth - document.documentElement.clientWidth
  };
}"""


def main():
    if BASE:
        url = BASE.rstrip('/') + '/index.html?cb=v1106'
    else:
        socketserver.TCPServer.allow_reuse_address = True
        httpd = socketserver.TCPServer(('127.0.0.1', PORT), Handler)
        threading.Thread(target=httpd.serve_forever, daemon=True).start()
        url = 'http://127.0.0.1:%d/index.html' % PORT

    console_errors, page_errors, csp = [], [], []
    with sync_playwright() as p:
        b = p.chromium.launch(args=['--enable-unsafe-swiftshader', '--use-gl=angle', '--use-angle=swiftshader'])
        ctx = b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2,
                            is_mobile=True, has_touch=True, service_workers='block')
        pg = ctx.new_page()
        pg.set_default_timeout(25000)
        pg.on('console', lambda m: (console_errors.append(m.text) if m.type == 'error' else None,
                                    csp.append(m.text) if 'Content Security Policy' in m.text else None))
        pg.on('pageerror', lambda e: page_errors.append(str(e)))
        pg.goto(url, wait_until='networkidle')
        pg.wait_for_timeout(1200)
        pg.click('.start__guest')
        pg.wait_for_timeout(1500)
        for _ in range(3):
            if pg.evaluate("() => !!document.querySelector('#sheet')"):
                pg.evaluate("() => BM.ui.closeSheet()")
                pg.wait_for_timeout(400)
            else:
                break

        # 하트 10개 (일반 계정 · 조건은 아직 못 채운 상태)
        pg.evaluate("""() => {
            const st = BM.app.ctx.store.state;
            const c = BM.racketcustom.customOf(st.me);
            c.unlocked = []; c.frame = 'matte'; c.string = 'lime'; c.grip = 'black'; c.effect = 'none';
            c.found = [];
            st.me.theme = st.me.theme || {};
            st.me.theme.gear = st.me.theme.gear || {};
            st.me.theme.gear.custom = c;
            st.hearts = st.hearts || {};
            st.hearts.balance = 10;
        }""")
        pg.click('[data-tab="my"]')
        pg.wait_for_timeout(700)
        pg.click('[data-act="racket-sheet"]')
        pg.wait_for_timeout(1600)
        book = pg.locator('.rkset__book summary')
        book.first.scroll_into_view_if_needed()
        pg.wait_for_timeout(250)
        book.first.click()
        pg.wait_for_timeout(500)

        rows = pg.evaluate(PROBE_ROWS)
        print('normal secret rows:', len(rows['secret']))
        check('일반: 미발견 히든 9줄', len(rows['secret']) == 9, len(rows['secret']))
        leaks = []
        for r in rows['secret']:
            if '맞출수록 힌트가 열려요' not in r['t']:
                leaks.append('teaser:' + r['n'])
            if ('오닉스' in r['c'] or '미드나잇' in r['c'] or '골드' in r['c'] and '?' not in r['c']) and ' ? ' in r['c']:
                pass
        check('일반: 히든 줄 안내 문구(감성 힌트)', all('맞출수록 힌트가 열려요' in r['t'] for r in rows['secret']))
        check('일반: 히든에 ⚡ 버튼 없음', all(not r['apply'] for r in rows['secret']))
        # 정답 파츠 이름 노출 검사 — 비밀 줄 안에서만(공개 세트는 원래 조건을 보여 줌)
        secret_txt = ' | '.join((r['n'] + r['t'] + r['c']) for r in rows['secret'])
        for word in ['미드나잇 블랙', '글레이셔 블루', '크림슨', '바이올렛', '메달']:
            check('일반: 비밀 줄에 정답 파츠 이름 "' + word + '" 없음', word not in secret_txt, secret_txt[:80])
        check('일반: 미보유 파츠 안내 한 줄', rows['publicWhy'] >= 1, rows['publicWhy'])
        pg.screenshot(path=os.path.join(OUT, 'v1106_%s_01_normal_book.png' % TAG))

        # ② 관리자 계정 — 11종 전부 ⚡
        pg.evaluate("""() => {
            const st = BM.app.ctx.store.state;
            st.me.admin = true;
            st.me.email = 'csw42060713@gmail.com';
        }""")
        pg.evaluate("() => BM.ui.closeSheet()")
        pg.wait_for_timeout(600)
        pg.click('[data-act="racket-sheet"]')
        pg.wait_for_timeout(1500)
        book = pg.locator('.rkset__book summary')
        if book.count() and not pg.evaluate("() => { const d=document.querySelector('.rkset__book'); return !!(d && d.open); }"):
            book.first.scroll_into_view_if_needed()
            book.first.click()
            pg.wait_for_timeout(400)
        rows2 = pg.evaluate(PROBE_ROWS)
        print('admin apply buttons:', len(rows2['apply']), rows2['apply'])
        check('관리자: 도감 15종 중 적용 중 1개 빼고 ⚡', len(rows2['apply']) >= 14, len(rows2['apply']))
        check('관리자: 미발견 히든에도 ⚡', all(s['apply'] for s in rows2['secret']))
        check('관리자: 정답 스포일러는 그대로 감춤', all('맞출수록 힌트가 열려요' in s['t'] for s in rows2['secret']))
        pg.screenshot(path=os.path.join(OUT, 'v1106_%s_02_admin_book.png' % TAG))

        # 미발견 히든(팬텀)을 ⚡ 로 완성 → 하트 0 · 즉시 장착
        before = pg.evaluate("() => ({ bal: BM.racketcustom.heartNow(BM.app.ctx.store.state), c: BM.racketcustom.customOf(BM.app.ctx.store.state.me) })")
        btn = pg.locator('[data-rk-apply-set="phantom"]')
        btn.first.scroll_into_view_if_needed()
        pg.wait_for_timeout(200)
        btn.first.click()
        pg.wait_for_timeout(1600)
        after = pg.evaluate("() => ({ bal: BM.racketcustom.heartNow(BM.app.ctx.store.state), c: BM.racketcustom.customOf(BM.app.ctx.store.state.me), act: (function(){ const a = BM.racketcustom.activeSet(BM.racketcustom.customOf(BM.app.ctx.store.state.me)); return a && a.set ? a.set.id : null; })() })")
        check('관리자: 팬텀 파츠로 장착', (after['c']['frame'], after['c']['string'], after['c']['grip'], after['c']['effect']) == ('onyx', 'black', 'violet', 'void'), after['c'])
        check('관리자: 자동 해금 기록', 'frame:onyx' in after['c']['unlocked'] and 'grip:violet' in after['c']['unlocked'])
        check('관리자: 하트 그대로', after['bal'] == before['bal'], (before['bal'], after['bal']))
        check('관리자: 세트 발동', after['act'] == 'phantom' or after['act'] is not None, after['act'])
        pg.screenshot(path=os.path.join(OUT, 'v1106_%s_03_admin_phantom.png' % TAG))

        # ③ 전체화면 — 도감 펼친 상태에서 ▴ 0
        book = pg.locator('.rkset__book summary')
        if book.count():
            book.first.scroll_into_view_if_needed()
            pg.wait_for_timeout(250)
            if not pg.evaluate("() => { const d=document.querySelector('.rkset__book'); return !!(d && d.open); }"):
                book.first.click()
                pg.wait_for_timeout(400)
        pg.evaluate("() => { const s=document.querySelector('.sheet__body'); s.scrollTop = Math.max(0, s.scrollHeight - s.clientHeight - 420); }")
        pg.wait_for_timeout(400)
        pg.click('[data-rk-full]')
        pg.wait_for_timeout(1100)
        full = pg.evaluate(PROBE_FULL)
        print('full:', full)
        check('전체화면: is-rkfull', 'is-rkfull' in full['cls'], full['cls'])
        check('전체화면: 도감 display none', full['rkset'] == 'none', full['rkset'])
        check('전체화면: 보이는 ▴ 0개', len(full['visibleCaret']) == 0, full['visibleCaret'])
        check('전체화면: 본문 높이 = 화면', full['bodyH'] >= 700, full['bodyH'])
        pg.screenshot(path=os.path.join(OUT, 'v1106_%s_04_full.png' % TAG))
        pg.click('[data-rk-full]')
        pg.wait_for_timeout(900)
        back = pg.evaluate(PROBE_FULL)
        check('전체화면 나가면 도감 복귀', back['rkset'] != 'none', back['rkset'])
        pg.screenshot(path=os.path.join(OUT, 'v1106_%s_05_back.png' % TAG))

        overflow = pg.evaluate("() => document.documentElement.scrollWidth - document.documentElement.clientWidth")
        check('가로 넘침 0px', overflow == 0, overflow)
        check('콘솔 에러 0건', len([e for e in console_errors if 'GSI_LOGGER' not in e and '403' not in e and 'Failed to load resource' not in e]) == 0, console_errors[:4])
        check('페이지 에러 0건', len(page_errors) == 0, page_errors[:4])
        check('CSP 위반 0건', len(csp) == 0, csp[:3])
        b.close()

    print('\n결과: ' + ('전부 통과' if not fails else ('실패 ' + str(len(fails)) + '건 → ' + ', '.join(fails))))
    return 0 if not fails else 1


if __name__ == '__main__':
    raise SystemExit(main())
