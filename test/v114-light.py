#!/usr/bin/env python3
"""bm-v1.114.0 — 기본 테마를 흰색(라이트)으로: 첫 진입 화면과 5탭·DM·코치·라켓·공유 시트 캡처
   · 저장된 테마가 없는 새 기기(=처음 설치) 상태로 엽니다.
   · 흰 배경 대비가 낮은 글자(밝은 회색·흰 글씨)를 찾아 함께 보고합니다.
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

    def end_headers(self):
        self.send_header('Cache-Control', 'no-store, max-age=0')
        super().end_headers()

    def log_message(self, *a):
        pass


socketserver.TCPServer.allow_reuse_address = True
httpd = socketserver.TCPServer(('127.0.0.1', 8870), H)
threading.Thread(target=httpd.serve_forever, daemon=True).start()

LOW = """() => {
  function lum(c) {
    const m = c.match(/rgba?\\(([^)]+)\\)/); if (!m) return null;
    const p = m[1].split(',').map(Number);
    if (p.length > 3 && p[3] < 0.5) return null;
    function f(v) { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }
    return 0.2126 * f(p[0]) + 0.7152 * f(p[1]) + 0.0722 * f(p[2]);
  }
  function bgOf(el) {
    let n = el;
    while (n && n !== document.documentElement) {
      const b = getComputedStyle(n).backgroundColor;
      const l = lum(b);
      if (l != null && !/rgba\\(0, 0, 0, 0\\)/.test(b)) return l;
      n = n.parentElement;
    }
    return lum(getComputedStyle(document.body).backgroundColor) || 1;
  }
  const out = [];
  document.querySelectorAll('body *').forEach(el => {
    if (!el.textContent || !el.textContent.trim()) return;
    if (el.children.length && el.childElementCount > 2) return;
    const r = el.getBoundingClientRect();
    if (!r.width || !r.height || r.top < 0 || r.top > innerHeight) return;
    const st = getComputedStyle(el);
    if (st.visibility === 'hidden' || st.display === 'none' || Number(st.opacity) < 0.4) return;
    const fg = lum(st.color); if (fg == null) return;
    const bg = bgOf(el);
    const ratio = (Math.max(fg, bg) + 0.05) / (Math.min(fg, bg) + 0.05);
    if (ratio < 2.2) {
      out.push({ text: el.textContent.trim().slice(0, 22), ratio: Math.round(ratio * 100) / 100,
                 color: st.color, cls: String(el.className || '').slice(0, 40) });
    }
  });
  return out.slice(0, 12);
}"""

errors, page_errors = [], []
with sync_playwright() as p:
    b = p.chromium.launch(args=['--enable-unsafe-swiftshader', '--use-gl=angle', '--use-angle=swiftshader'])
    ctx = b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2,
                        is_mobile=True, has_touch=True, locale='ko-KR', service_workers='block')
    ctx.route('**/*', lambda r: r.abort() if ('supabase.co' in r.request.url or 'google' in r.request.url or 'jsdelivr' in r.request.url) else r.continue_())
    pg = ctx.new_page()
    pg.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)
    pg.on('pageerror', lambda e: page_errors.append(str(e)))

    # 1) 완전 새 기기 — 로그인 전 시작 화면
    pg.goto('http://127.0.0.1:8870/index.html', wait_until='networkidle')
    pg.wait_for_timeout(1800)
    pg.screenshot(path=os.path.join(OUT, 'v114_light_00_start.png'))
    print('theme at start', pg.evaluate("() => document.documentElement.getAttribute('data-theme')"), flush=True)

    # 2) 손님(게스트)으로 시작 — 저장된 테마가 없는 상태
    pg.evaluate("""() => {
      localStorage.setItem('bm_backend_v1', JSON.stringify('local'));
      localStorage.setItem('bm_auth_v1', JSON.stringify({kind:'guest', guest:true, name:'승우',
        at:new Date().toISOString(), onboardedAt:'2026-11-30 14:00:00',
        profile:{nick:'승우', level:'B조', discipline:'복식', region:'경기', club:'나래울', onboardedAt:'2026-11-30 14:00:00'}}));
      localStorage.setItem('bm_seen_v1', 'true');
      localStorage.removeItem('bm_cache_v1');
    }""")
    pg.reload(wait_until='networkidle')
    pg.wait_for_timeout(1600)
    print('theme after guest', pg.evaluate("() => document.documentElement.getAttribute('data-theme')"), flush=True)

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
    pg.evaluate("() => { const a = BM.app.ctx.store.actions; a.closeChat(); a.closeChats(); }")
    pg.wait_for_timeout(300)

    pg.evaluate("""() => {
      const st = BM.app.ctx.store.state;
      st.me.theme = st.me.theme || {};
      st.me.theme.gear = st.me.theme.gear || {};
      st.me.theme.gear.custom = BM.racketcustom.normalizeCustom({
        body: 'power77', frame: 'gold', string: 'gold', grip: 'gold', stencil: 'star', charm: 'medal',
        effect: 'fire', unlocked: ['frame:gold','string:gold','grip:gold','stencil:star','charm:medal','effect:fire']
      });
      st.me.theme.theme = 'th_def';
      document.documentElement.setAttribute('data-theme', 'th_def');
      BM.app.ctx.store.actions.setDraft({ date: BM.util.ymd(), minutes: 90, cond: 4, intensity: 7,
        done: ['풋워크','스트록'], weakness: ['스매시'], partner: '민호',
        note: '백핸드 클리어가 조금씩 잡힌다', games: [{a:21,b:17},{a:19,b:21},{a:21,b:15}] });
      BM.app.ctx.store.actions.saveLog({});
    }""")
    pg.wait_for_timeout(1200)

    for tab, name in [('log', 'log'), ('matching', 'matching'), ('community', 'community'),
                      ('coach', 'coach'), ('my', 'my')]:
        pg.tap('[data-tab="%s"]' % tab)
        pg.wait_for_timeout(900)
        low = pg.evaluate(LOW)
        over = pg.evaluate("() => document.documentElement.scrollWidth - document.documentElement.clientWidth")
        print('tab', name, 'low-contrast', len(low), 'overflow', over, low[:3], flush=True)
        pg.screenshot(path=os.path.join(OUT, 'v114_light_tab_%s.png' % name))
        pg.evaluate("() => window.scrollTo(0, document.body.scrollHeight)")
        pg.wait_for_timeout(350)
        pg.screenshot(path=os.path.join(OUT, 'v114_light_tab_%s_bottom.png' % name))
        pg.evaluate("() => window.scrollTo(0, 0)")
        pg.wait_for_timeout(250)

    # DM (대화 탭)
    pg.tap('[data-tab="matching"]')
    pg.wait_for_timeout(700)
    pg.evaluate("""() => {
      const ctx = BM.app.ctx, st = ctx.store.state;
      const thread = (st.data.threads || [])[0];
      if (thread) { ctx.store.actions.openChats(); ctx.store.actions.openChat(thread.roomId, thread.other); }
    }""")
    pg.wait_for_timeout(900)
    low = pg.evaluate(LOW)
    print('dm low-contrast', len(low), low[:3], flush=True)
    pg.screenshot(path=os.path.join(OUT, 'v114_light_dm.png'))
    pg.evaluate("() => { const a = BM.app.ctx.store.actions; a.closeChat(); a.closeChats(); }")
    pg.wait_for_timeout(600)

    # 3D 라켓 시트
    pg.tap('[data-tab="my"]')
    pg.wait_for_timeout(700)
    pg.evaluate("() => BM.racketcustom.openSheet(BM.app.ctx)")
    pg.wait_for_timeout(2200)
    pg.screenshot(path=os.path.join(OUT, 'v114_light_racket.png'))
    pg.evaluate("() => BM.ui.closeSheet()")
    pg.wait_for_timeout(500)

    # 인스타 공유 시트
    pg.tap('[data-tab="log"]')
    pg.wait_for_timeout(800)
    pg.evaluate("""() => {
      if (BM.sharecard && BM.sharecard.open) {
        const recs = BM.app.ctx.store.state.data.records || [];
        BM.sharecard.open(BM.app.ctx, recs[0] || null);
      }
    }""")
    pg.wait_for_timeout(1400)
    low = pg.evaluate(LOW)
    print('share low-contrast', len(low), low[:3], flush=True)
    pg.screenshot(path=os.path.join(OUT, 'v114_light_share.png'))

    print('theme final', pg.evaluate("() => document.documentElement.getAttribute('data-theme')"), flush=True)
    print('console_errors', [e for e in errors if 'ERR_FAILED' not in e][:5], flush=True)
    print('page_errors', page_errors[:3], flush=True)
    b.close()
httpd.shutdown()
