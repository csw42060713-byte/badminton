#!/usr/bin/env python3
"""bm-v1.108.0 — 👑 최고가 파츠·셀레스티얼 크라운 3D 시각 점검 (390×844)

  ① 최상위 레전드 7종을 입힌 3D 쇼룸 — 아이들 / 회전 / 다른 각도
  ② 셀레스티얼 히든 세트 발동 — 바닥 오라 + 별빛 리본 + 별 왕관
  ③ 스매시 정타(임팩트) 여러 프레임 — 피크/잔상
  ④ 바닥 강타 / 프리즘 크라운 스핀(회전)
  ⑤ 콘솔 에러 0 · 페이지 에러 0 · 가로 넘침 0

실행: LD_LIBRARY_PATH=/workspace/tmp/syslibs/usr/lib/x86_64-linux-gnu python3 test/capture-v1109.py
      TS_LIVE=1 ... 라이브(깃허브 페이지)
결과: /workspace/downloads/v1109_*.png · v1109_report.json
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
PORT = 8819
LIVE = os.environ.get('TS_LIVE', '') == '1'
BASE = ('https://csw42060713-byte.github.io/badminton/index.html?c=%d' % os.getpid() if LIVE
        else 'http://127.0.0.1:%d/index.html' % PORT)

errors, page_errors, csp, checks = [], [], [], []


def check(name, ok, detail=''):
    checks.append({'name': name, 'ok': bool(ok), 'detail': str(detail)})
    print(('  ✓ ' if ok else '  ✗ ') + name + ((' · ' + str(detail)) if detail else ''), flush=True)


class Handler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *a, **kw):
        super().__init__(*a, directory=ROOT, **kw)

    def log_message(self, *a):
        pass


httpd = None
if not LIVE:
    socketserver.TCPServer.allow_reuse_address = True
    httpd = socketserver.TCPServer(('127.0.0.1', PORT), Handler)
    threading.Thread(target=httpd.serve_forever, daemon=True).start()

with sync_playwright() as p:
    b = p.chromium.launch(args=['--enable-unsafe-swiftshader', '--use-gl=angle', '--use-angle=swiftshader'])
    ctx = b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2,
                        is_mobile=True, has_touch=True, locale='ko-KR', service_workers='block')
    if not LIVE:
        ctx.route('**/*', lambda r: r.abort()
                  if ('supabase.co' in r.request.url or 'google' in r.request.url or 'jsdelivr' in r.request.url)
                  else r.continue_())
    pg = ctx.new_page()
    cdp = ctx.new_cdp_session(pg)

    def on_console(m):
        if m.type == 'error':
            errors.append(m.text)
        if 'Content Security Policy' in (m.text or ''):
            csp.append(m.text)

    pg.on('console', on_console)
    pg.on('pageerror', lambda e: page_errors.append(str(e)))

    def grab(path, clip=None):
        args = {'format': 'png', 'captureBeyondViewport': False}
        if clip:
            args['clip'] = {'x': clip['x'], 'y': clip['y'], 'width': clip['width'],
                            'height': clip['height'], 'scale': 2}
        r = cdp.send('Page.captureScreenshot', args)
        os.makedirs(os.path.dirname(path), exist_ok=True)
        with open(path, 'wb') as fh:
            fh.write(base64.b64decode(r['data']))
        print('saved', os.path.basename(path), flush=True)

    def canvas_box():
        return pg.evaluate("() => { const r = document.querySelector('.rk3d__cv').getBoundingClientRect(); "
                           "return {x:r.x,y:r.y,width:r.width,height:r.height}; }")

    def shot_canvas(name):
        grab(os.path.join(OUT, name + '.png'), canvas_box())

    def overflow():
        return pg.evaluate("() => document.documentElement.scrollWidth - document.documentElement.clientWidth")

    pg.goto(BASE, wait_until='networkidle')
    pg.evaluate("""() => {
      localStorage.setItem('bm_backend_v1', JSON.stringify('local'));
      localStorage.setItem('bm_auth_v1', JSON.stringify({kind:'guest', guest:true, name:'승우',
        at:new Date().toISOString(), onboardedAt:'2026-11-29 16:00:00',
        profile:{nick:'승우', level:'B조', discipline:'복식', region:'경기', club:'매원고', onboardedAt:'2026-11-29 16:00:00'}}));
      localStorage.setItem('bm_seen_v1', 'true');
    }""")
    if LIVE and pg.locator('.start__guest').count():
        pg.tap('.start__guest')
        pg.wait_for_timeout(1500)
    if not LIVE:
        pg.reload(wait_until='networkidle')
        pg.wait_for_timeout(1600)
    for _ in range(4):
        c = pg.locator('#sheet [data-close]')
        if c.count():
            c.first.click()
            pg.wait_for_timeout(250)
        else:
            break

    # 관리자 + 최상위 세트 장착 (하트 0으로 전부 열림)
    print('setup', pg.evaluate("""() => {
      const st = BM.app.ctx.store.state;
      st.me.admin = true; st.me.email = 'csw42060713@gmail.com';
      st.me.nick = '승우';
      const c = BM.racketcustom.normalizeCustom({
        body: 'smash', frame: 'celestia', string: 'starlight', grip: 'royalaurora',
        stencil: 'starcrown', charm: 'comet', effect: 'celestial', initial: '',
        unlocked: ['body:smash', 'frame:celestia', 'string:starlight', 'grip:royalaurora',
          'stencil:starcrown', 'charm:comet', 'effect:celestial', 'motion:prismspin']
      });
      st.me.theme = st.me.theme || {}; st.me.theme.gear = st.me.theme.gear || {};
      st.me.theme.gear.custom = c;
      const r = BM.app.ctx.store.actions.setGear({ custom: c });
      return { ok: !!(r && r.ok), set: (BM.racketcustom.activeSet(c) || {}).set };
    }"""), flush=True)

    pg.tap('[data-tab="my"]')
    pg.wait_for_timeout(500)
    pg.tap('[data-act="racket-sheet"]')
    pg.wait_for_timeout(2000)
    pg.evaluate("() => { const a = BM.racketcustom._last3d; if (a && a.fit) a.fit(); }")
    pg.wait_for_timeout(600)

    info = pg.evaluate("""() => {
      const a = BM.racketcustom._last3d;
      const d = a && a.dbg ? a.dbg() : {};
      return { set: d.set ? d.set() : '', engine: a && a.engine, ready: a && a.ready && a.ready() };
    }""")
    print('3D', info, flush=True)
    check('3D 엔진(three)으로 셀레스티얼 크라운 세트가 켜졌다', info.get('engine') == 'three' and info.get('set') == 'celestialCrown', info)

    # ① 아이들
    shot_canvas('v1109_idle_a')
    pg.wait_for_timeout(1400)
    shot_canvas('v1109_idle_b')

    # 각도 바꿔 두 장
    pg.evaluate("() => { const a = BM.racketcustom._last3d; a.view.yaw = -1.15; a.view.pitch = 0.30; a.paint(); }")
    pg.wait_for_timeout(500)
    shot_canvas('v1109_angle_left')
    pg.evaluate("() => { const a = BM.racketcustom._last3d; a.view.yaw = 0.95; a.view.pitch = -0.12; a.paint(); }")
    pg.wait_for_timeout(500)
    shot_canvas('v1109_angle_right')
    pg.evaluate("() => { const a = BM.racketcustom._last3d; a.view.yaw = -0.52; a.view.pitch = 0.16; a.paint(); }")
    pg.wait_for_timeout(400)

    # ② 세트 발동(축하 연출)
    pg.evaluate("() => { const a = BM.racketcustom._last3d; a.setburst('celestialCrown', 2200); }")
    pg.wait_for_timeout(700)
    shot_canvas('v1109_setburst_700')
    pg.wait_for_timeout(500)
    shot_canvas('v1109_setburst_1200')
    pg.wait_for_timeout(2500)

    # ③ 스매시 정타 — 피크/잔상 (hold 로 프레임 고정)
    for ms in (150, 260, 380, 560):
        pg.evaluate("(ms) => { const a = BM.racketcustom._last3d; a.hold(ms, 'air'); }", ms)
        pg.wait_for_timeout(320)
        shot_canvas('v1109_smash_%d' % ms)
    pg.evaluate("() => { const a = BM.racketcustom._last3d; a.resume(); }")
    pg.wait_for_timeout(1600)

    # ④ 바닥 강타 — 파편화 → 재조립
    for ms in (150, 340, 520, 660, 900, 1150):
        pg.evaluate("(ms) => { const a = BM.racketcustom._last3d; a.hold(ms, 'slam'); }", ms)
        pg.wait_for_timeout(300)
        shot_canvas('v1109_slam_%d' % ms)
    state = pg.evaluate("""() => {
      const a = BM.racketcustom._last3d;
      return a.shatterState ? a.shatterState() : null;
    }""")
    print('재조립 뒤', state, flush=True)
    check('바닥 강타가 끝나면 라켓 모델이 되살아나고 파편이 사라진다',
          state and state.get('model') and not state.get('group'), state)
    # 다른 버튼을 누르면 즉시 복구
    pg.evaluate("() => { const a = BM.racketcustom._last3d; a.hold(500, 'slam'); }")
    pg.wait_for_timeout(250)
    mid = pg.evaluate("() => BM.racketcustom._last3d.shatterState()")
    pg.evaluate("() => { const a = BM.racketcustom._last3d; a.motion('twist'); }")
    pg.wait_for_timeout(400)
    after = pg.evaluate("() => BM.racketcustom._last3d.shatterState()")
    print('중단 점검', mid, '→', after, flush=True)
    check('파편 중간에 다른 연출을 눌러도 라켓은 즉시 온전해진다',
          mid and mid.get('group') and after and after.get('model') and not after.get('group'),
          [mid, after])
    pg.evaluate("() => { const a = BM.racketcustom._last3d; a.resume(); }")
    pg.wait_for_timeout(1500)

    # ⑤ 프리즘 크라운 스핀(회전) — 3 프레임
    for ms in (700, 1100, 1900):
        pg.evaluate("(ms) => { const a = BM.racketcustom._last3d; a.motion('prismspin'); a.motionHold(ms); }", ms)
        pg.wait_for_timeout(320)
        shot_canvas('v1109_spin_%d' % ms)
    pg.evaluate("() => { const a = BM.racketcustom._last3d; a.motionHold(2200); }")
    pg.wait_for_timeout(400)

    # 전체화면 한 장
    pg.evaluate("() => { const el = document.querySelector('.sheet__body'); if (el) el.scrollTo({top:0}); }")
    pg.wait_for_timeout(400)
    if pg.locator('.rk3d__full').count():
        pg.locator('.rk3d__full').scroll_into_view_if_needed()
        pg.wait_for_timeout(200)
        pg.tap('.rk3d__full')
        pg.wait_for_timeout(1400)
        grab(os.path.join(OUT, 'v1109_full.png'))
        name = pg.evaluate("() => (BM.racketcustom.stageModeGet && BM.racketcustom.stageModeGet()) || ''")
        print('스테이지 모드', name, flush=True)
        pg.tap('.rk3d__full')
        pg.wait_for_timeout(900)

    # 파츠 탭 — 최상위 카드가 목록 맨 끝에 하트 가격과 함께
    pg.evaluate("() => { const b = document.querySelector('.sheet__body'); b.scrollTo({top: 9999}); }")
    pg.wait_for_timeout(600)
    grab(os.path.join(OUT, 'v1109_sheet_bottom.png'))
    cards = pg.evaluate("""() => {
      const out = [];
      document.querySelectorAll('[data-rk-part]').forEach(e => out.push(e.getAttribute('data-rk-part')));
      return out;
    }""")
    print('카드 수', len(cards), flush=True)

    check('가로 넘침 0', overflow() == 0, overflow())
    real_errors = [e for e in errors if 'Failed to load resource' not in e]
    check('콘솔 에러 0', len(real_errors) == 0, real_errors[:3])
    check('페이지 에러 0', len(page_errors) == 0, page_errors[:3])
    check('CSP 위반 0', len(csp) == 0, csp[:2])
    b.close()

if httpd:
    httpd.shutdown()

failed = [c for c in checks if not c['ok']]
print('\n%d/%d 통과' % (len(checks) - len(failed), len(checks)), flush=True)
json.dump({'checks': checks, 'errors': errors, 'page_errors': page_errors, 'csp': csp,
           'passed': len(checks) - len(failed), 'total': len(checks)},
          open(os.path.join(OUT, 'v1109_report.json' if not LIVE else 'v1109_report_live.json'), 'w'),
          ensure_ascii=False, indent=1)
if failed:
    raise SystemExit(1)
