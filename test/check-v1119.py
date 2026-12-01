#!/usr/bin/env python3
"""bm-v1.119.0 — 새 파츠(골드 셔틀 참 · 네온 투톤)와 라켓 상태 연출, 하트 충전 시트를
390×844 실제 터치 화면에서 열고 눌러 보는 점검.

  실행(저장소 루트에서):
    python3 test/check-v1119.py

  · 콘솔 오류 · CSP 위반 · 페이지 오류 · 가로 넘침 · 44px 미만 터치를 함께 셉니다.
  · 캡처는 /workspace/downloads/v1119_*.png 로 저장합니다.
"""
import http.server, os, socketserver, threading, json
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = '/workspace/downloads'
PORT = 8841

class H(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *a, **kw):
        super().__init__(*a, directory=ROOT, **kw)
    def end_headers(self):
        self.send_header('Cache-Control', 'no-store, max-age=0')
        super().end_headers()
    def log_message(self, *a):
        pass

socketserver.TCPServer.allow_reuse_address = True
httpd = socketserver.TCPServer(('127.0.0.1', PORT), H)
threading.Thread(target=httpd.serve_forever, daemon=True).start()

SMALL_JS = r"""() => {
  const out = [];
  const sel = '#main button, #main [role=button], #main a, #main input:not([type=hidden]), ' +
              '#tabbar button, .hdr button, #sheet.is-on button, #sheet.is-on [role=tab], #sheet.is-on input';
  document.querySelectorAll(sel).forEach((el) => {
    if (/nsm7Bb|LgbsSe/.test((el.className || '').toString())) return;  /* 외부 로그인 마크업 */
    const r = el.getBoundingClientRect();
    const cs = getComputedStyle(el);
    if (r.width < 1 || r.height < 1 || cs.visibility === 'hidden' || cs.display === 'none' || +cs.opacity === 0) return;
    let ex = 0;
    try {
      const af = getComputedStyle(el, '::after');
      const inset = parseFloat((af.inset || '0').split(' ')[0]) || 0;
      if (af.content && af.content !== 'none' && inset < 0) ex = -inset * 2;
    } catch (e) {}
    const h = r.height + ex, w = r.width + ex;
    if (h < 43.5 || w < 43.5) {
      out.push({ lbl: (el.getAttribute('aria-label') || el.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 24),
                 cls: (el.className || '').toString().slice(0, 34), w: Math.round(w), h: Math.round(h) });
    }
  });
  return out;
}"""

OVERFLOW_JS = r"""() => {
  const d = document.documentElement;
  const over = [];
  document.querySelectorAll('#main *, #sheet.is-on *, .hdr *, #tabbar *').forEach((el) => {
    const r = el.getBoundingClientRect();
    if (r.width < 2) return;
    if (r.right > d.clientWidth + 1.5 || r.left < -1.5) {
      const cs = getComputedStyle(el);
      if (cs.position === 'fixed') return;
      over.push({ cls: (el.className || '').toString().slice(0, 30), l: Math.round(r.left), r: Math.round(r.right) });
    }
  });
  return { docW: d.clientWidth, scrollW: d.scrollWidth, over: over.slice(0, 8) };
}"""


def main():
    shots = []
    log = []
    state = {'errors': [], 'csp': [], 'pageerrors': [], 'overflow': [], 'small': []}
    with sync_playwright() as p:
        br = p.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
        ctx = br.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2,
                             is_mobile=True, has_touch=True, service_workers='block')
        pg = ctx.new_page()
        pg.on('console', lambda m: state['errors'].append(m.text[:200]) if m.type == 'error' else None)
        pg.on('pageerror', lambda e: state['pageerrors'].append(str(e)[:200]))
        pg.on('response', lambda r: state['csp'].append((r.status, r.url)) if r.status in (400, 401, 403, 404, 500) else None)

        pg.goto('http://127.0.0.1:%d/index.html' % PORT, wait_until='networkidle')
        pg.wait_for_timeout(900)
        if pg.locator('.start__guest').count():
            pg.click('.start__guest')
            pg.wait_for_timeout(1300)
        for _ in range(4):
            if pg.locator('#sheet.is-on').count():
                try:
                    pg.locator('#sheet .sheet__head [data-close]').first.click(timeout=2000)
                except Exception:
                    pg.keyboard.press('Escape')
            pg.wait_for_timeout(280)

        def shot(name):
            path = os.path.join(OUT, 'v1119_' + name + '.png')
            pg.screenshot(path=path)
            shots.append(path)
            return path

        def open_racket():
            for _ in range(3):
                if pg.locator('#sheet.is-on').count():
                    try:
                        pg.locator('#sheet .sheet__head [data-close]').first.click(timeout=1500)
                    except Exception:
                        pg.keyboard.press('Escape')
                    pg.wait_for_timeout(250)
            pg.click('#hdrRacket')
            pg.wait_for_timeout(1600)

        # ---------- ① 새 파츠를 낀 3D 라켓 ----------
        pg.evaluate("""() => {
          const store = BM.app.ctx.store;
          store.actions.setGear({ custom: {
            body: 'smash', frame: 'gold', string: 'gold', grip: 'neon2tone', stencil: 'star',
            charm: 'goldshuttle', effect: 'goldbolt', initial: 'SW', found: [],
            unlocked: ['body:smash','frame:gold','string:gold','grip:neon2tone','stencil:star','charm:goldshuttle','effect:goldbolt']
          } });
          BM.app.repaint();
        }""")
        pg.wait_for_timeout(500)
        open_racket()
        pg.wait_for_function("() => { const c = document.querySelector('.rk3d__cv'); return c && c.width > 100; }", timeout=9000)
        pg.wait_for_timeout(1400)
        log.append(('라켓 시트(3D)', pg.locator('#sheet.is-on .rk3d__cv').count() > 0))
        shot('racket_goldshuttle')

        # 그립 탭에서 새 파츠 칸이 보이는지
        grp = pg.locator('#sheet.is-on .rk3d__tab', has_text='그립')
        if grp.count():
            grp.first.click()
            pg.wait_for_timeout(600)
        has_neon = pg.locator('#sheet.is-on .rkpart', has_text='네온 투톤').count()
        log.append(('그립 탭 · 네온 투톤 칸', has_neon > 0))
        if has_neon:
            pg.locator('#sheet.is-on .rkpart', has_text='네온 투톤').first.scroll_into_view_if_needed()
            pg.wait_for_timeout(300)
            shot('grip_neon2tone')
        chp = pg.locator('#sheet.is-on .rk3d__tab', has_text='참')
        if chp.count():
            chp.first.click()
            pg.wait_for_timeout(600)
        has_shuttle = pg.locator('#sheet.is-on .rkpart', has_text='골드 셔틀 참').count()
        log.append(('참 탭 · 골드 셔틀 참 칸', has_shuttle > 0))
        if has_shuttle:
            pg.locator('#sheet.is-on .rkpart', has_text='골드 셔틀 참').first.scroll_into_view_if_needed()
            pg.wait_for_timeout(300)
            shot('charm_goldshuttle')

        # ---------- ② worn 상태 ----------
        pg.evaluate("""() => {
          const store = BM.app.ctx.store;
          const d = new Date(); d.setDate(d.getDate() - 5);
          store.actions.setGear({ strungAt: BM.util.ymd(d), cycleDays: 7 });
          BM.app.repaint();
        }""")
        pg.wait_for_timeout(700)
        open_racket()
        pg.wait_for_timeout(1200)
        worn = pg.locator('#sheet.is-on [data-rk-state="worn"]')
        log.append(('worn 상태 배지', worn.count() > 0))
        go = pg.locator('#sheet.is-on .rkstate__go')
        h = 0
        if go.count():
            h = pg.evaluate("() => Math.round(document.querySelector('#sheet.is-on .rkstate__go').getBoundingClientRect().height)")
        log.append(('worn 회복 버튼 높이 44px', h >= 44, str(h)))
        shot('state_worn')

        # ---------- ③ broken 상태 ----------
        pg.evaluate("""() => {
          const store = BM.app.ctx.store;
          const d = new Date(); d.setDate(d.getDate() - 45);
          store.actions.setGear({ strungAt: BM.util.ymd(d), cycleDays: 30 });
          BM.app.repaint();
        }""")
        pg.wait_for_timeout(700)
        open_racket()
        pg.wait_for_timeout(1400)
        broken = pg.locator('#sheet.is-on [data-rk-state="broken"]')
        log.append(('broken 상태 배지', broken.count() > 0))
        h2 = 0
        if pg.locator('#sheet.is-on .rkstate__go').count():
            h2 = pg.evaluate("() => Math.round(document.querySelector('#sheet.is-on .rkstate__go').getBoundingClientRect().height)")
        log.append(('broken 회복 버튼 높이 44px', h2 >= 44, str(h2)))
        shot('state_broken')
        state['overflow'].append(('racket_sheet', pg.evaluate(OVERFLOW_JS)))
        state['small'].extend([('racket_sheet', x) for x in pg.evaluate(SMALL_JS)])

        # 버튼을 실제로 눌러 본다 — '오늘 새 줄로 갈았어요'
        if pg.locator('#sheet.is-on .rkstate__go').count():
            pg.locator('#sheet.is-on .rkstate__go').first.click()
            pg.wait_for_timeout(1200)
            log.append(('회복 버튼이 눌리고 상태가 바뀐다', pg.locator('#sheet.is-on [data-rk-state="prime"]').count() > 0
                        or pg.locator('#sheet.is-on [data-rk-state="ok"]').count() > 0))
            shot('state_after_restring')

        # ---------- ④ 하트 충전 시트(부족 · 광고 안내) ----------
        pg.evaluate("""() => {
          for (let i = 0; i < 3; i++) { if (document.querySelector('#sheet .sheet__head [data-close]')) document.querySelector('#sheet .sheet__head [data-close]').click(); }
        }""")
        pg.wait_for_timeout(400)
        pg.evaluate("""() => {
          const store = BM.app.ctx.store;
          store.state.data.hearts.balance = 0;
          BM.ads.openHeartSheet(BM.app.ctx, { need: 3, title: '하트 충전', intro: '새 파츠에는 하트 3개가 필요해요.', continueLabel: '골드 셔틀 참 바로 열기', onContinue: function () {} });
        }""")
        pg.wait_for_timeout(800)
        adleft = pg.locator('#sheet.is-on [data-ad-left-t]').first.inner_text() if pg.locator('#sheet.is-on [data-ad-left-t]').count() else ''
        short = pg.locator('#sheet.is-on [data-ad-short]').first.inner_text() if pg.locator('#sheet.is-on [data-ad-short]').count() else ''
        log.append(('충전 시트 남은 횟수 줄', '회' in adleft, adleft))
        log.append(('충전 시트 부족 줄', '부족' in short, short))
        shot('heart_sheet')

        # 광고 미리보기(3초)를 실제로 보고 하트가 채워지는지
        fill = pg.locator('#sheet.is-on [data-ad-fill]')
        if fill.count():
            fill.first.click()
            pg.wait_for_timeout(1200)
            wrap = pg.locator('#sheet.is-on .adpreview, #sheet.is-on [data-ad-preview]')
            if wrap.count():
                shot('ad_preview')
                try:
                    pg.locator('#sheet.is-on [data-ad-preview]').first.click()
                except Exception:
                    pass
            pg.wait_for_timeout(4200)
            bal = pg.evaluate("() => (BM.app.ctx.store.state.data.hearts || {}).balance")
            log.append(('광고 1회 뒤 하트 적립', bal >= 1, 'balance=' + str(bal)))
            ready = pg.locator('#sheet.is-on .btn.is-ready').count()
            log.append(('광고 뒤 이어서 하기 강조', pg.locator('#sheet.is-on [data-charge="continue"]').count() > 0, 'is-ready=' + str(ready)))
            shot('heart_sheet_after_ad')

        # ---------- ⑤ 넘침 · 작은 터치 ----------
        state['overflow'].append(('heart_sheet', pg.evaluate(OVERFLOW_JS)))
        state['small'].extend([('heart_sheet', x) for x in pg.evaluate(SMALL_JS)])
        try:
            pg.locator('#sheet .sheet__head [data-close]').first.click(timeout=1500)
        except Exception:
            pg.keyboard.press('Escape')
        pg.wait_for_timeout(400)
        for tab in ['log', 'match', 'comm', 'my']:
            pg.evaluate("(t) => location.hash = '#/' + t", tab)
            pg.wait_for_timeout(900)
            state['overflow'].append((tab, pg.evaluate(OVERFLOW_JS)))
            state['small'].extend([(tab, x) for x in pg.evaluate(SMALL_JS)])

        ctx.close()
        br.close()

    print('\n== 확인 ==')
    for row in log:
        print(('  OK   ' if row[1] else '  FAIL ') + str(row[0]) + ((' — ' + str(row[2])) if len(row) > 2 else ''))
    print('\n저장:')
    for s in shots:
        print(' ', os.path.relpath(s, '/workspace'), os.path.getsize(s) // 1024, 'KB')
    print('\n콘솔 오류', len(state['errors']), '· 페이지 오류', len(state['pageerrors']), '· 4xx', len(state['csp']))
    for code, url in state['csp'][:6]:
        print('  http', code, url[:120])
    for e in state['errors'][:6]:
        print('  console:', e)
    for e in state['pageerrors'][:6]:
        print('  pageerror:', e)
    print('\n가로 넘침:')
    for name, ov in state['overflow']:
        print(' ', name, 'doc', ov['docW'], 'scroll', ov['scrollW'], 'over', json.dumps(ov['over'], ensure_ascii=False))
    print('\n44px 미만 터치:', len(state['small']))
    for name, x in state['small'][:10]:
        print(' ', name, json.dumps(x, ensure_ascii=False))

if __name__ == '__main__':
    main()
