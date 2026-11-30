#!/usr/bin/env python3
"""bm-v1.114.0 — 390×844 실제 화면 점검 + 3D 임팩트 캡처 (로컬)

  · 3D 쇼룸에서 효과별 정타 임팩트를 시간대별로 찍습니다 (downloads/v114_fx_*.png)
  · 12계정 QA에서 고친 '보낸 요청 취소'·'함께 치기 좋은 때'를 화면에서 확인합니다.
  · 콘솔 오류·CSP 위반·가로 넘침을 함께 잽니다.

실행:
  LD_LIBRARY_PATH=/workspace/tmp/syslibs/usr/lib/x86_64-linux-gnu python3 test/v114-fx.py
"""
import http.server
import os
import socketserver
import threading

from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = '/workspace/downloads'
PORT = 8864
BASE = 'http://127.0.0.1:%d/index.html' % PORT


class Handler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *a, **kw):
        super().__init__(*a, directory=ROOT, **kw)

    def end_headers(self):
        self.send_header('Cache-Control', 'no-store, max-age=0')
        super().end_headers()

    def log_message(self, *a):
        pass


socketserver.TCPServer.allow_reuse_address = True
httpd = socketserver.TCPServer(('127.0.0.1', PORT), Handler)
threading.Thread(target=httpd.serve_forever, daemon=True).start()

errors, page_errors = [], []
csp = []

with sync_playwright() as p:
    b = p.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader',
                                '--ignore-gpu-blocklist', '--enable-webgl'])
    ctx = b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2,
                        is_mobile=True, has_touch=True, locale='ko-KR', service_workers='block')
    ctx.route('**/*', lambda r: r.abort()
              if ('supabase.co' in r.request.url or 'google' in r.request.url or 'jsdelivr' in r.request.url)
              else r.continue_())
    pg = ctx.new_page()
    pg.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)
    pg.on('pageerror', lambda e: page_errors.append(str(e)))
    pg.add_init_script("""
      window.__csp = [];
      document.addEventListener('securitypolicyviolation', function (e) {
        window.__csp.push(e.violatedDirective + ' ' + e.blockedURI);
      });
    """)

    pg.goto(BASE, wait_until='networkidle')
    pg.evaluate("""() => {
      localStorage.setItem('bm_backend_v1', JSON.stringify('local'));
      localStorage.setItem('bm_auth_v1', JSON.stringify({kind:'guest', guest:true, name:'승우',
        at:new Date().toISOString(), onboardedAt:'2026-11-30 08:40:00',
        profile:{nick:'승우', level:'B조', discipline:'복식', region:'경기', club:'매원고', onboardedAt:'2026-11-30 08:40:00'}}));
      localStorage.setItem('bm_seen_v1', 'true');
    }""")
    pg.reload(wait_until='networkidle')
    pg.wait_for_timeout(1600)
    # 샘플 커뮤니티 글은 넣지 않습니다 (실사용자 화면과 같게)

    print('version', pg.evaluate("() => ({app: BM.app.version})"), flush=True)

    gear = pg.evaluate("""() => {
      const st = BM.app.ctx.store.state;
      st.me.theme = st.me.theme || {};
      st.me.theme.gear = st.me.theme.gear || {};
      st.me.theme.gear.custom = BM.racketcustom.normalizeCustom({
        body: 'power77', frame: 'gold', string: 'gold', grip: 'gold', stencil: 'star', charm: 'medal',
        effect: 'fire', unlocked: ['frame:gold','string:gold','grip:gold','stencil:star','charm:medal','effect:fire']
      });
      BM.racketcustom.openSheet(BM.app.ctx);
      return !!document.querySelector('.rk3d__cv');
    }""")
    print('sheet', gear, flush=True)
    pg.wait_for_timeout(2200)

    box = pg.evaluate("() => { const r = document.querySelector('.rk3d__cv').getBoundingClientRect();"
                      " return {x:r.x + window.scrollX, y:r.y + window.scrollY, width:r.width, height:r.height}; }")

    def getbox():
        return pg.evaluate("() => { const c = document.querySelector('.rk3d__cv'); if (!c) return null;"
                           " const r = c.getBoundingClientRect();"
                           " return {x:r.x + window.scrollX, y:r.y + window.scrollY, width:r.width, height:r.height}; }")

    ONLY = os.environ.get('V114_ONLY', '')

    def fx(effect, frames, tag=None):
        if ONLY and ONLY not in (tag or effect):
            return
        print('  step', tag or effect, 'errors', len([e for e in errors if 'ERR_FAILED' not in e]), flush=True)
        pg.evaluate("""(fx) => {
          const st = BM.app.ctx.store.state;
          const c = BM.racketcustom.normalizeCustom({
            body: 'power77', frame: 'gold', string: 'lime', grip: 'black', stencil: 'none', charm: 'none',
            effect: fx, unlocked: ['frame:gold', 'string:lime', 'grip:black', 'effect:' + fx]
          });
          st.me.theme.gear.custom = c;
          BM.racketcustom._last3d.paint();
        }""", effect)
        pg.wait_for_timeout(320)
        for ms in frames:
            pg.evaluate("(ms) => { const s = BM.racketcustom._last3d; s.smash('%s'); s.hold(ms); }" % effect, ms)
            pg.wait_for_timeout(90)
            name = tag or effect
            pg.locator('.rk3d__cv').screenshot(path=os.path.join(OUT, 'v114_fx_%s_%03d.png' % (name, ms)))
            print('  saved', name, ms, flush=True)
            pg.evaluate("() => { const s = BM.racketcustom._last3d; s.resume(); }")
            pg.wait_for_timeout(700)

    # 주요 임팩트 — 정타 순간(120) · 퍼지는 중(260) · 가라앉는 끝(430)
    fx('fire', [356, 420, 560, 760], 'blaze')
    fx('ice', [356, 430, 600], 'ice')
    fx('thunder', [356, 420, 560], 'bolt')
    fx('prism', [356, 430, 600], 'prism')
    fx('riptide', [360, 440, 620], 'aqua')
    fx('ember', [360, 440, 620], 'lava')

    print('  step celestial-set errors', len([e for e in errors if 'ERR_FAILED' not in e]), flush=True)
    # 셀레스티얼 (세트 없이 효과만) — 오팔빛 결정·다색 파동
    fx('celestial', [358, 430, 600, 800], 'celestial')

    # 바닥 강타 (파편화 → 재조립)
    for ms in ([420, 520, 700] if not ONLY or 'slam' in ONLY else []):
        pg.evaluate("(ms) => { const s = BM.racketcustom._last3d; s.slam('celestial'); s.hold(ms, 'slam'); }", ms)
        pg.wait_for_timeout(80)
        pg.locator('.rk3d__cv').screenshot(path=os.path.join(OUT, 'v114_fx_slam_%03d.png' % ms))
        print('  saved slam', ms, flush=True)
        pg.evaluate("() => { const s = BM.racketcustom._last3d; s.resume(); }")
        pg.wait_for_timeout(900)

    # 3D 시트 전체 + 가로 넘침
    pg.evaluate("() => { const s = BM.racketcustom._last3d; s.view.yaw = -0.46; s.view.pitch = 0.10; s.fit(); }")
    pg.wait_for_timeout(500)
    pg.screenshot(path=os.path.join(OUT, 'v114_fx_sheet.png'))
    over = pg.evaluate("""() => {
      const de = document.documentElement;
      return { scrollW: de.scrollWidth, clientW: de.clientWidth };
    }""")
    print('overflow_sheet', over, flush=True)
    pg.evaluate("() => BM.ui.closeSheet && BM.ui.closeSheet()")
    pg.wait_for_timeout(600)

    # 매칭 — 보낸 요청 취소 · 함께 치기 좋은 때
    pg.evaluate("""() => {
      const ctx = BM.app.ctx;
      const st = ctx.store.state;
      ctx.store.actions.saveMatchProfile({ region: '경기', club: '매원고', level: 'B조', discipline: '복식',
        gender: '남성', availability: '주말', experience: '2~5년', bio: '주말에 칩니다' });
      ctx.store.actions.requestMatch('u_qa_demo_1', '토요일 오전 어때요?');
      ctx.store.actions.setMatchTab('out');
    }""")
    # 상대 계정이 없으면 요청이 만들어지지 않습니다 — 화면 구조만 확인
    pg.wait_for_timeout(700)
    pg.tap('[data-tab="matching"]')
    pg.wait_for_timeout(900)
    pg.screenshot(path=os.path.join(OUT, 'v114_ui_matching_out.png'))
    print('sent tab', pg.evaluate("""() => {
      const st = BM.app.ctx.store.state;
      return { requests: (st.data.requests||[]).length, tab: st.ui.matchTab };
    }"""), flush=True)

    # 5개 탭 넘침 점검
    for tb in ['log', 'matching', 'community', 'coach', 'my']:
        pg.tap('[data-tab="%s"]' % tb)
        pg.wait_for_timeout(650)
        pg.evaluate("() => window.scrollTo(0, document.body.scrollHeight)")
        pg.wait_for_timeout(250)
        ov = pg.evaluate("() => document.documentElement.scrollWidth - document.documentElement.clientWidth")
        print('tab', tb, 'overflow', ov, flush=True)
        pg.evaluate("() => window.scrollTo(0, 0)")
        pg.wait_for_timeout(200)

    print('csp', pg.evaluate("() => window.__csp || []"), flush=True)
    print('console_errors', [e for e in errors if 'ERR_FAILED' not in e][:6], flush=True)
    print('page_errors', page_errors[:3], flush=True)
    b.close()

httpd.shutdown()
print('done', flush=True)
