#!/usr/bin/env python3
"""bm-v1.113.0 — 앱 전체 탭 직접 사용 점검 (390×844)
  · 손님 모드 + 데모 픽스처 + 오늘 일지 + 골드 세트
  · 탭 5개 + 라켓 쇼룸을 열어 화면을 찍고, 작은 버튼·넘침·겹침을 잽니다.
실행: LD_LIBRARY_PATH=/workspace/tmp/syslibs/usr/lib/x86_64-linux-gnu python3 test/ux-v1113.py
"""
import http.server
import json
import os
import socketserver
import threading

from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = '/workspace/downloads'
PORT = 8841
PREFIX = os.environ.get('UXPREFIX', 'v113_ux_')
BASE = 'http://127.0.0.1:%d/index.html' % PORT


class Handler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *a, **kw):
        super().__init__(*a, directory=ROOT, **kw)

    def log_message(self, *a):
        pass


socketserver.TCPServer.allow_reuse_address = True
httpd = socketserver.TCPServer(('127.0.0.1', PORT), Handler)
threading.Thread(target=httpd.serve_forever, daemon=True).start()

errors, page_errors = [], []

MEASURE = """() => {
  const out = { small: [], overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth };
  const seen = new Set();
  document.querySelectorAll('button, a, [role="button"], input, select, .chip, .tab, [data-act]').forEach(el => {
    const r = el.getBoundingClientRect();
    if (!r.width || !r.height) return;
    const st = getComputedStyle(el);
    if (st.visibility === 'hidden' || st.display === 'none' || st.opacity === '0') return;
    if (r.bottom < 0 || r.top > window.innerHeight) return;
    const label = (el.getAttribute('aria-label') || el.textContent || el.tagName).trim().slice(0, 24);
    if (seen.has(label + Math.round(r.x) + Math.round(r.y))) return;
    seen.add(label + Math.round(r.x) + Math.round(r.y));
    if (r.width < 40 || r.height < 40) {
      out.small.push({ label, w: Math.round(r.width), h: Math.round(r.height),
                       cls: String(el.className || '').slice(0, 40) });
    }
  });
  return out;
}"""

with sync_playwright() as p:
    b = p.chromium.launch(args=['--enable-unsafe-swiftshader', '--use-gl=angle', '--use-angle=swiftshader'])
    ctx = b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2,
                        is_mobile=True, has_touch=True, locale='ko-KR', service_workers='block')
    ctx.route('**/*', lambda r: r.abort()
              if ('supabase.co' in r.request.url or 'google' in r.request.url or 'jsdelivr' in r.request.url)
              else r.continue_())
    pg = ctx.new_page()
    pg.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)
    pg.on('pageerror', lambda e: page_errors.append(str(e)))

    def shot(name):
        pg.screenshot(path=os.path.join(OUT, PREFIX + name + '.png'))
        print('  shot', name, flush=True)

    def report(name):
        m = pg.evaluate(MEASURE)
        small = m['small'][:6]
        print('  [' + name + '] overflow=' + str(m['overflow']) + ' small=' + str(len(m['small'])),
              '|', '; '.join('%s(%dx%d)' % (s['label'], s['w'], s['h']) for s in small), flush=True)

    pg.goto(BASE, wait_until='networkidle')
    pg.evaluate("""() => {
      localStorage.setItem('bm_backend_v1', JSON.stringify('local'));
      localStorage.setItem('bm_auth_v1', JSON.stringify({kind:'guest', guest:true, name:'승우',
        at:new Date().toISOString(), onboardedAt:'2026-11-30 08:40:00',
        profile:{nick:'승우', level:'B조', discipline:'복식', region:'경기', club:'매원고', onboardedAt:'2026-11-30 08:40:00'}}));
      localStorage.setItem('bm_seen_v1', 'true');
      localStorage.removeItem('bm_share_prefs_v1');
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
    print('seed rows', info, flush=True)
    pg.reload(wait_until='networkidle')
    pg.wait_for_timeout(1800)
    for _ in range(5):
        c = pg.locator('#sheet [data-close]')
        if c.count():
            c.first.click()
            pg.wait_for_timeout(220)
        else:
            break

    pg.evaluate("""() => {
      const st = BM.app.ctx.store.state;
      st.me.nick = '승우'; st.me.club = '매원고'; st.me.level = 'B조';
      const c = BM.racketcustom.normalizeCustom({
        body: 'power77', frame: 'gold', string: 'gold', grip: 'gold',
        stencil: 'star', charm: 'medal', effect: 'goldbolt', initial: 'SW',
        unlocked: ['frame:gold','string:gold','grip:gold','stencil:star','charm:medal','effect:goldbolt']
      });
      st.me.theme = st.me.theme || {}; st.me.theme.gear = st.me.theme.gear || {};
      st.me.theme.gear.custom = c;
      BM.app.ctx.store.actions.setGear({ custom: c });
      BM.app.ctx.store.actions.setDraft({ date: BM.util.ymd(), minutes: 90, cond: 4, intensity: 7,
        done: ['풋워크','스트록'], weakness: ['스매시'], partner: '민호',
        note: '백핸드 클리어가 조금씩 잡힌다', games: [{a:21,b:17},{a:19,b:21},{a:21,b:15}] });
      BM.app.ctx.store.actions.saveLog({});
    }""")
    pg.wait_for_timeout(900)

    for tab, name in [('log', 'log'), ('matching', 'matching'), ('community', 'community'),
                      ('coach', 'coach'), ('my', 'my')]:
        pg.tap('[data-tab="%s"]' % tab)
        pg.wait_for_timeout(900)
        report(name)
        shot('tab_' + name)
        pg.evaluate("() => window.scrollTo(0, document.body.scrollHeight)")
        pg.wait_for_timeout(500)
        shot('tab_' + name + '_bottom')
        pg.evaluate("() => window.scrollTo(0, 0)")
        pg.wait_for_timeout(300)

    # 라켓 쇼룸
    pg.tap('[data-tab="my"]')
    pg.wait_for_timeout(700)
    if pg.locator('[data-act="racket-sheet"]').count():
        pg.tap('[data-act="racket-sheet"]')
        pg.wait_for_timeout(1800)
        report('racket')
        shot('racket_sheet')

    print('console errors', len(errors), errors[:5], flush=True)
    print('page errors', len(page_errors), page_errors[:3], flush=True)
    b.close()

httpd.shutdown()
print('done', flush=True)
