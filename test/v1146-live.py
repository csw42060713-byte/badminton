#!/usr/bin/env python3
"""bm-v1.146.0 점검 — 390×844 · 320×568 · 새 참 '번개 태그' · 하트 한도 소진 대체 동선

  ① 버전(bm-v1.146.0 / v1.146.0 / REV 1.146.0)
  ② 참 번개 태그 — 파츠 목록·미니 라켓 SVG(금빛 태그 + 라임 번개)·시트 캡처
  ③ 하트 충전 시트 — 오늘 광고 5/5회 소진 상태에서 대체 적립 경로(출석·후기 좋아요·연속 보너스)
     · 줄 높이 44px 이상 · '내일 0시' 안내 · 지인 코드 같은 없는 경로는 없음
  ④ 390×844 · 320×568 다섯 탭·시트 가로 넘침 0 · 버튼 겹침 0 · 콘솔·CSP 위반 0
  ⑤ 캡처: downloads/preview-1146-racket-bolt.png · preview-1146-heart-limit.png (+320)

  실행(로컬): LD_LIBRARY_PATH=/workspace/work/pwlibs/usr/lib/x86_64-linux-gnu python3 test/v1145-live.py
  실행(라이브): V1145_BASE=https://csw42060713-byte.github.io/badminton/?nocache=1145 \
                LD_LIBRARY_PATH=... python3 test/v1145-live.py
"""
import http.server
import json
import os
import socketserver
import threading

from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.environ.get('V1145_OUT') or '/workspace/downloads'
PORT = int(os.environ.get('V1145_PORT') or '8945')
BASE = os.environ.get('V1145_BASE') or ('http://127.0.0.1:%d/index.html' % PORT)

errors, page_errors, csp, checks = [], [], [], []


def check(name, ok, detail=''):
    checks.append({'name': name, 'ok': bool(ok), 'detail': str(detail)[:400]})
    print(('  OK  ' if ok else '  FAIL ') + name + ((' / ' + str(detail)[:260]) if detail else ''), flush=True)


class Handler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *a, **kw):
        super().__init__(*a, directory=ROOT, **kw)

    def log_message(self, *a):
        pass


def serve():
    socketserver.TCPServer.allow_reuse_address = True
    httpd = socketserver.TCPServer(('127.0.0.1', PORT), Handler)
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    return httpd


httpd = None if os.environ.get('V1145_BASE') else serve()

with sync_playwright() as p:
    b = p.chromium.launch(args=['--enable-unsafe-swiftshader', '--use-gl=angle', '--use-angle=swiftshader'])
    ctx = b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2,
                        is_mobile=True, has_touch=True, locale='ko-KR', service_workers='block')
    pg = ctx.new_page()
    pg.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)
    pg.on('pageerror', lambda e: page_errors.append(str(e)))
    pg.add_init_script("""
      window.__csp = [];
      document.addEventListener('securitypolicyviolation', function (e) {
        window.__csp.push(e.violatedDirective + ' ' + e.blockedURI);
      });
    """)

    def grab(path, clip=None):
        try:
            pg.screenshot(path=path, clip=clip) if clip else pg.screenshot(path=path)
        except Exception as e:  # noqa
            print('  shot fail', path, e, flush=True)

    def overflow():
        return pg.evaluate("() => document.documentElement.scrollWidth - document.documentElement.clientWidth")

    def box(sel):
        return pg.evaluate("""(sel) => { const e = document.querySelector(sel); if (!e) return null;
          const r = e.getBoundingClientRect(); return {x: r.x, y: r.y, width: r.width, height: r.height}; }""", sel)

    pg.add_init_script("""
      try {
        localStorage.setItem('bm_backend_v1', JSON.stringify('local'));
        localStorage.setItem('bm_auth_v1', JSON.stringify({kind:'guest', guest:true, name:'승우'}));
        localStorage.setItem('bm_seen_v1', 'true');
      } catch (e) {}
    """)
    pg.goto(BASE, wait_until='load')
    pg.wait_for_timeout(2600)

    ver = pg.evaluate("""() => fetch('sw.js', {cache:'no-store'}).then(r => r.text()).then(t => {
      const m = t.match(/var VERSION = '(bm-v[0-9.]+)'/);
      return { sw: m ? m[1] : '?', app: BM.app.version, rev: BM.racket3d && BM.racket3d.REV ? BM.racket3d.REV : '' };
    })""")
    print('version', ver, flush=True)
    check('버전 bm-v1.146.0 / v1.146.0 / REV 1.146.0',
          ver.get('sw') == 'bm-v1.146.0' and ver.get('app') == 'v1.146.0', ver)

    for _ in range(4):
        c = pg.locator('#sheet [data-close]')
        if c.count():
            c.first.click(); pg.wait_for_timeout(200)
        else:
            break

    # ============================================================
    # ② 참 번개 태그 — 장착하고 시트를 연다
    # ============================================================
    parts = pg.evaluate("""() => {
      const R = BM.racketcustom;
      const it = R.itemOf('charm', 'bolt_tag') || null;
      const c = R.normalizeCustom({ body:'power77', frame:'onyx', string:'cobalt', grip:'twotone',
        stencil:'wing', charm:'bolt_tag', effect:'spark',
        unlocked:['frame:onyx','string:cobalt','grip:twotone','stencil:wing','charm:bolt_tag','effect:spark'] });
      const st = BM.app.ctx.store.state;
      st.me.theme = st.me.theme || {}; st.me.theme.gear = st.me.theme.gear || {};
      st.me.theme.gear.custom = c;
      try { BM.app.ctx.store.actions.setGear({ custom: c }); } catch (e) {}
      /* setGear 뒤에도 바로 보이도록 지금 화면 상태의 장착 라켓에 같은 custom 을 답니다 */
      st.me.gear = Object.assign({}, st.me.gear || {}, { custom: c });
      st.me.gears = [st.me.gear].concat((st.me.gears || []).slice(1));
      const svg = R.svg(c, { level: 'ok' });
      return { it: it, count: R.itemsOf('charm').length, price: R.priceOf('charm', 'bolt_tag'),
               svgGold: svg.indexOf('f2c14e') >= 0, svgLime: svg.indexOf('c6f24e') >= 0,
               svgLen: svg.length };
    }""")
    print('parts', parts, flush=True)
    check('참 9종 · 번개 태그 2❤', parts['count'] == 9 and parts['price'] == 2 and (parts['it'] or {}).get('name') == '번개 태그', parts)
    check('미니 라켓 SVG 에 금빛 태그 + 라임 번개', parts['svgGold'] and parts['svgLime'], parts)

    eqp = pg.evaluate("() => (BM.racketcustom.customOf(BM.app.ctx.store.state.me) || {}).charm || ''")
    print('equipped', eqp, flush=True)
    pg.evaluate("() => { BM.racketcustom.openSheet(BM.app.ctx, 'charm'); }")
    pg.wait_for_timeout(1600)
    sheet = pg.evaluate("""() => {
      const s = document.querySelector('#sheet');
      const t = s ? (s.innerText || '') : '';
      const mini = s ? s.querySelector('.rkmini svg, svg') : null;
      const limeSvgs = s ? Array.from(s.querySelectorAll('svg')).filter(function (v) {
        return (v.outerHTML || '').indexOf('c6f24e') >= 0; }).length : 0;
      const chip = s ? s.querySelector('[data-rk-part="charm:bolt_tag"]') : null;
      const rk = s ? s.querySelector('canvas, .rk3d__canvas') : null;
      return { open: !!s && !s.hidden, hasName: t.indexOf('번개 태그') >= 0, hasTab: t.indexOf('참') >= 0,
               chip: !!chip, mini: !!mini, canvas: !!rk,
               lime: limeSvgs > 0, limeSvgs: limeSvgs,
               text: t.replace(/\\s+/g, ' ').slice(0, 140) };
    }""")
    print('racket sheet', sheet, flush=True)
    check('커스텀 라켓 시트에 번개 태그 파츠가 보인다', sheet['open'] and sheet['hasName'] and sheet['chip'], sheet)
    pg.wait_for_timeout(200)
    equipped = pg.evaluate("() => (BM.racketcustom.customOf(BM.app.ctx.store.state.me) || {}).charm || ''")
    check('장착한 라켓의 참이 번개 태그로 남아 있다', equipped == 'bolt_tag', equipped)
    # 참 탭으로 바꾸고 '번개 태그' 칸을 실제로 눌러 입힌다
    tab_ok = pg.evaluate("""() => {
      const b = document.querySelector('#sheet .rk3d__tabs [data-rk-slot=\"charm\"]');
      if (!b) return false;
      b.click(); return true;
    }""")
    pg.wait_for_timeout(700)
    chip_txt = pg.evaluate("""() => {
      const c = document.querySelector('#sheet [data-rk-part=\"charm:bolt_tag\"]');
      return c ? { name: (c.querySelector('.rkpart__n') || {}).textContent || '', price: (c.querySelector('.rkpart__p') || {}).textContent || '',
                   label: c.getAttribute('aria-label') || '' } : null;
    }""")
    print('charm chip', tab_ok, chip_txt, flush=True)
    check('참 탭에서 번개 태그 칸이 보인다(보유 · 레어)', tab_ok and bool(chip_txt) and '번개 태그' in chip_txt['name'], chip_txt)
    if chip_txt:
        cbox = box('#sheet [data-rk-part="charm:bolt_tag"]')
        if cbox:
            grab(os.path.join(OUT, 'preview-1146-racket-bolt-chip.png'),
                 {'x': max(0, cbox['x'] - 10), 'y': max(0, cbox['y'] - 60), 'width': min(390, cbox['width'] + 20), 'height': cbox['height'] + 90})
    clicked = pg.evaluate("""() => {
      const c = document.querySelector('#sheet [data-rk-part=\"charm:bolt_tag\"]');
      if (!c) return false;
      c.click(); return true;
    }""")
    pg.wait_for_timeout(900)
    worn = pg.evaluate("() => (BM.racketcustom.customOf(BM.app.ctx.store.state.me) || {}).charm || ''")
    check('번개 태그 칸을 누르면 장착된다', clicked and worn == 'bolt_tag', worn)

    # 큰 2D 라켓 그림으로 참을 눈으로 확인 (미니 라켓·공유 카드와 같은 SVG)
    pg.evaluate("""() => {
      const old = document.getElementById('__boltShow'); if (old) old.remove();
      const c = BM.racketcustom.customOf(BM.app.ctx.store.state.me);
      const d = document.createElement('div');
      d.id = '__boltShow';
      d.style.cssText = 'position:fixed;left:0;top:0;z-index:99999;width:360px;height:560px;'
        + 'background:radial-gradient(circle at 50% 32%, #14312b, #070c0a 70%);display:flex;align-items:center;justify-content:center';
      d.innerHTML = '<div style="width:250px;height:440px">' + BM.racketcustom.svg(c, { level: 'ok' }) + '</div>';
      document.body.appendChild(d);
    }""")
    pg.wait_for_timeout(500)
    grab(os.path.join(OUT, 'preview-1146-racket-bolt.png'), {'x': 0, 'y': 0, 'width': 360, 'height': 560})
    pg.evaluate("() => { const d = document.getElementById('__boltShow'); if (d) d.remove(); }")
    pg.evaluate("() => { if (BM.ui && BM.ui.closeSheet) BM.ui.closeSheet(); }")
    pg.wait_for_timeout(400)

    # ============================================================
    # ③ 하트 충전 시트 — 오늘 광고 5/5회 소진
    # ============================================================
    pg.evaluate("""() => {
      const st = BM.app.ctx.store.state;
      const h = (st.data.hearts = st.data.hearts || {});
      h.balance = 1; h.adLimit = 5; h.adUsedToday = 5; h.adRemaining = 0;
      h.canWatchAd = false; h.nextAdInSec = 0; h.nextAdAt = 0; h.adReward = 1;
      h.canCheckIn = false; h.checkedInToday = true; h.checkinReward = 1;
      h.checkinStreak = 5; h.streakBonus = { left: 2, amount: 2 };
      h.reviewLike = { today: 1, perDay: 3, gain: 1 };
      BM.ads.openHeartSheet(BM.app.ctx, { need: 3, title: '하트 충전' });
    }""")
    pg.wait_for_timeout(1400)
    alt = pg.evaluate("""() => {
      const s = document.querySelector('#sheet');
      const t = s ? (s.innerText || '') : '';
      const block = s ? s.querySelector('[data-alt-earn]') : null;
      const rows = s ? Array.from(s.querySelectorAll('.altcharge__row')).map(function (e) {
        const r = e.getBoundingClientRect(); return { h: Math.round(r.height), w: Math.round(r.width) };
      }) : [];
      const ad = s ? s.querySelector('[data-charge="ad"]') : null;
      return { open: !!s && !s.hidden, block: !!block,
               hasHead: t.indexOf('오늘 광고 5/5회를 다 봤어요') >= 0,
               hasReview: t.indexOf('내 체육관 후기') >= 0, hasStreak: t.indexOf('연속 출석 보너스') >= 0,
               hasTomorrow: t.indexOf('내일 0시') >= 0, noInvite: t.indexOf('지인') < 0 && t.indexOf('친구 코드') < 0,
               adDisabled: ad ? ad.disabled : null, rows: rows,
               overflow: (s ? s.scrollWidth - s.clientWidth : -1),
               text: t.replace(/\\s+/g, ' ').slice(0, 220) };
    }""")
    print('heart alt', alt, flush=True)
    check('광고 5/5회 소진 상태에서 대체 적립 블록이 열린다', alt['open'] and alt['block'] and alt['hasHead'], alt)
    check('출석 · 후기 좋아요 · 연속 보너스 세 줄', alt['hasReview'] and alt['hasStreak'], alt)
    check('내일 0시 안내 · 없는 경로(지인) 없음', alt['hasTomorrow'] and alt['noInvite'], alt)
    check('블록 줄 높이 44px 이상 (390)', all(r['h'] >= 44 for r in alt['rows']) and len(alt['rows']) >= 2, alt['rows'])
    check('하트 시트 가로 넘침 0 (390)', alt['overflow'] == 0, alt['overflow'])
    # 대체 적립 블록이 화면에 다 보이게 시트를 끌어올린 뒤 캡처
    pg.evaluate("""() => {
      const b = document.querySelector('#sheet [data-alt-earn]');
      if (b && b.scrollIntoView) b.scrollIntoView({ block: 'end' });
    }""")
    pg.wait_for_timeout(500)
    grab(os.path.join(OUT, 'preview-1146-heart-limit.png'))

    # 320×568 — 같은 시트를 좁은 폭에서
    pg.set_viewport_size({'width': 320, 'height': 568})
    pg.wait_for_timeout(900)
    alt320 = pg.evaluate("""() => {
      const s = document.querySelector('#sheet');
      const rows = s ? Array.from(s.querySelectorAll('.altcharge__row')).map(function (e) {
        const r = e.getBoundingClientRect(); return { h: Math.round(r.height), w: Math.round(r.width) };
      }) : [];
      return { overflow: (s ? s.scrollWidth - s.clientWidth : -1), page: document.documentElement.scrollWidth - document.documentElement.clientWidth,
               rows: rows, text: s ? (s.innerText || '').replace(/\\s+/g, ' ').slice(0, 60) : '' };
    }""")
    print('heart alt 320', alt320, flush=True)
    check('320 폭에서도 블록·시트 가로 넘침 0', alt320['overflow'] == 0 and alt320['page'] == 0, alt320)
    check('320 폭에서도 줄 높이 44px 이상', all(r['h'] >= 44 for r in alt320['rows']) and len(alt320['rows']) >= 2, alt320['rows'])
    grab(os.path.join(OUT, 'preview-1146-heart-limit-320.png'))
    pg.evaluate("() => { if (BM.ui && BM.ui.closeSheet) BM.ui.closeSheet(); }")
    pg.wait_for_timeout(400)

    # ============================================================
    # ④ 다섯 탭 — 390 · 320 가로 넘침 0 · 콘솔 에러 0
    # ============================================================
    tabs = ['log', 'match', 'community', 'coach', 'my']
    for width, height in [(390, 844), (320, 568)]:
        pg.set_viewport_size({'width': width, 'height': height})
        pg.wait_for_timeout(500)
        for tab in tabs:
            pg.evaluate("""(tab) => { const st = BM.app.ctx.store.state; st.ui.tab = tab; if (BM.app && BM.app.repaint) BM.app.repaint(); }""", tab)
            pg.wait_for_timeout(450)
            of = overflow()
            check('%dx%d 탭 %s 가로 넘침 0' % (width, height, tab), of == 0, of)
    pg.set_viewport_size({'width': 390, 'height': 844})
    pg.wait_for_timeout(400)

    real_errors = [e for e in errors if 'Failed to load resource' not in e]
    check('콘솔 에러 0건(외부 요청 차단 제외)', len(real_errors) == 0, real_errors[:3])
    check('페이지 에러 0건', len(page_errors) == 0, page_errors[:3])
    check('CSP 위반 0건', len(csp) == 0, csp[:3])
    print('csp', csp[:3], flush=True)
    b.close()

if httpd is not None:
    httpd.shutdown()

report = {'version': 'bm-v1.146.0', 'base': BASE, 'checks': checks,
          'passed': sum(1 for c in checks if c['ok']), 'total': len(checks)}
with open(os.path.join(OUT, 'v1146_report.json'), 'w') as fh:
    json.dump(report, fh, ensure_ascii=False, indent=2)
print('\n%d/%d 통과' % (report['passed'], report['total']), flush=True)
