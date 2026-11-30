#!/usr/bin/env python3
"""bm-v1.113.0 — 인스타 공유 카드 배치 생성기 (390×844)

  · 일지 1건 + 내 커스텀 라켓(골드 세트) + 사진을 실제로 넣고
    디자인 5종 × 비율 2종 × 라켓 토글 2종을 모두 그려 PNG 로 저장합니다.
  · MODE=before → downloads/v113_before_*, MODE=after → downloads/v113_card_*
실행:
  PATH=/workspace/tmp/node/node-v20.18.0-linux-x64/bin:$PATH python3 test/shot-v1113.py
"""
import base64
import http.server
import os
import socketserver
import sys
import threading

from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = '/workspace/downloads'
PORT = 8831
MODE = os.environ.get('MODE', 'after')
PHOTO = os.environ.get('PHOTO', 'assets/share-bg/sunset-shuttle.jpg')
BASE = 'http://127.0.0.1:%d/index.html' % PORT

DESIGNS = ['magazine', 'receipt', 'film', 'sticker', 'smash']
RATIOS = ['feed', 'story']


class Handler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *a, **kw):
        super().__init__(*a, directory=ROOT, **kw)

    def log_message(self, *a):
        pass


socketserver.TCPServer.allow_reuse_address = True
httpd = socketserver.TCPServer(('127.0.0.1', PORT), Handler)
threading.Thread(target=httpd.serve_forever, daemon=True).start()

errors, page_errors = [], []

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

    def save_png(data_url, name):
        raw = data_url.split(',', 1)[1]
        path = os.path.join(OUT, name)
        os.makedirs(OUT, exist_ok=True)
        with open(path, 'wb') as fh:
            fh.write(base64.b64decode(raw))
        print('  card', name, flush=True)

    def shot(name, sel=None):
        path = os.path.join(OUT, name)
        if sel:
            box = pg.evaluate("(s) => { const e = document.querySelector(s); if (!e) return null;"
                              "const r = e.getBoundingClientRect(); return {x:r.x,y:r.y,width:r.width,height:r.height};}", sel)
            if box:
                pg.screenshot(path=path, clip=box)
                print('  shot', name, flush=True)
                return
        pg.screenshot(path=path, full_page=False)
        print('  shot', name, flush=True)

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
    pg.wait_for_timeout(1600)
    for _ in range(4):
        c = pg.locator('#sheet [data-close]')
        if c.count():
            c.first.click()
            pg.wait_for_timeout(250)
        else:
            break

    setup = pg.evaluate("""() => {
      const st = BM.app.ctx.store.state;
      st.me.admin = false; st.me.nick = '승우'; st.me.club = '매원고';
      const c = BM.racketcustom.normalizeCustom({
        body: 'power77', frame: 'gold', string: 'gold', grip: 'gold',
        stencil: 'star', charm: 'medal', effect: 'goldbolt', initial: 'SW',
        unlocked: ['frame:gold','string:gold','grip:gold','stencil:star','charm:medal','effect:goldbolt']
      });
      st.me.theme = st.me.theme || {}; st.me.theme.gear = st.me.theme.gear || {};
      st.me.theme.gear.custom = c;
      BM.app.ctx.store.actions.setGear({ custom: c });
      BM.app.ctx.store.actions.setDraft({ date: BM.util.ymd(), minutes: 90, cond: 4, intensity: 7,
        done: ['풋워크', '스트록'], weakness: ['스매시'], partner: '민호',
        note: '백핸드 클리어가 조금씩 잡힌다', games: [{a:21,b:17},{a:19,b:21},{a:21,b:15}] });
      const r = BM.app.ctx.store.actions.saveLog({});
      return { ok: !!(r && r.ok), recs: (st.data.records || []).length, min: (st.data.records[0] || {}).minutes };
    }""")
    print('setup', setup, flush=True)

    pg.evaluate("() => { BM.app.ctx.store.state.ui.tab = 'log'; }")
    pg.tap('[data-tab="log"]')
    pg.wait_for_timeout(700)
    pg.evaluate("() => { document.querySelectorAll('.saveshare').forEach(e => e.hidden = true); }")
    pg.tap('[data-act="share-card"][data-share-entry="log-hero"]')
    pg.wait_for_timeout(1200)
    print('sheet open', pg.evaluate("() => !!document.querySelector('.sc__canvas')"), flush=True)

    # 사진 넣기
    pg.set_input_files('[data-sc-photo]', os.path.join(ROOT, PHOTO))
    pg.wait_for_timeout(1400)
    print('photo', pg.evaluate("() => BM.sharecard._state().photo ? 'yes' : 'no'"), flush=True)

    prefix = 'v113_before_' if MODE == 'before' else 'v113_card_'
    shot(prefix + 'sheet_magazine.png')

    for design in DESIGNS:
        for ratio in RATIOS:
            for rk in ('on', 'off'):
                pg.evaluate("""([d, r, k]) => {
                  const q = (s) => document.querySelector(s);
                  const dsel = q('[data-sc-design="' + d + '"]');
                  if (q('[data-sc-smash]') && d === 'smash') {
                    if (q('[data-sc-smash]').getAttribute('aria-pressed') !== 'true') q('[data-sc-smash]').click();
                  } else {
                    if (dsel) dsel.click();
                    const sm = q('[data-sc-smash]');
                    if (sm && sm.getAttribute('aria-pressed') === 'true') sm.click();
                  }
                  const rr = q('[data-sc-ratio="' + r + '"]');
                  if (rr && rr.getAttribute('aria-pressed') !== 'true') rr.click();
                  const rt = q('[data-sc-rackettoggle]');
                  const want = (k === 'on');
                  const now = rt && rt.getAttribute('aria-pressed') === 'true';
                  if (rt && now !== want) rt.click();
                }""", [design, ratio, rk])
                pg.wait_for_timeout(650)
                data = pg.evaluate("() => { const cv = document.querySelector('.sc__canvas'); return cv ? cv.toDataURL('image/png') : ''; }")
                save_png(data, '%s%s_%s_%s.png' % (prefix, design, ratio, rk))

    # 시트 화면 캡처(전체) — UX 점검용
    pg.evaluate("""() => {
      const q = (s) => document.querySelector(s);
      if (q('[data-sc-ratio="feed"]')) q('[data-sc-ratio="feed"]').click();
      if (q('[data-sc-smash]') && q('[data-sc-smash]').getAttribute('aria-pressed') === 'true') q('[data-sc-smash]').click();
      const d = q('[data-sc-design="magazine"]'); if (d) d.click();
    }""")
    pg.wait_for_timeout(800)
    shot(prefix + 'sheet_top.png')
    pg.evaluate("() => { const b = document.querySelector('.sheet__body'); if (b) b.scrollTop = 640; }")
    pg.wait_for_timeout(400)
    shot(prefix + 'sheet_mid.png')

    print('console errors', len(errors), errors[:6], flush=True)
    print('page errors', len(page_errors), page_errors[:4], flush=True)
    b.close()

httpd.shutdown()
print('done', MODE, flush=True)
