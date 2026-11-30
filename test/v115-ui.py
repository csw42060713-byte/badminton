#!/usr/bin/env python3
"""bm-v1.115.0 로컬 점검 — 390×844 · 어깨 통증·스매시 AI 코칭(어깨 브레이크) 출력
   ① 관절 보호 접기를 열어 '어깨 브레이크' 원리 + 두 동작 + 내 급수 세트가 뜨는지
   ② 급수(초심 / C조)를 바꾸면 세트 안내가 바뀌는지
   ③ 콘솔 에러 0 · CSP 위반 0 · 가로 넘침 0
실행: LD_LIBRARY_PATH=/workspace/tmp/syslibs/usr/lib/x86_64-linux-gnu python3 test/v115-ui.py
"""
import http.server
import json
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
httpd = socketserver.TCPServer(('127.0.0.1', 8875), H)
threading.Thread(target=httpd.serve_forever, daemon=True).start()

errors, page_errors, csp = [], [], []
with sync_playwright() as p:
    b = p.chromium.launch(args=['--enable-unsafe-swiftshader'])
    ctx = b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2,
                        is_mobile=True, has_touch=True, locale='ko-KR', service_workers='block')
    ctx.route('**/*', lambda r: r.abort() if ('supabase.co' in r.request.url or 'google' in r.request.url) else r.continue_())
    pg = ctx.new_page()
    pg.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)
    pg.on('pageerror', lambda e: page_errors.append(str(e)))
    pg.add_init_script("""
      window.__csp = [];
      document.addEventListener('securitypolicyviolation', function (e) {
        window.__csp.push(e.violatedDirective + ' ' + e.blockedURI);
      });
    """)

    def overflow():
        return pg.evaluate("() => document.documentElement.scrollWidth - document.documentElement.clientWidth")

    pg.goto('http://127.0.0.1:8875/index.html', wait_until='networkidle')
    pg.evaluate("""() => {
      localStorage.setItem('bm_backend_v1', JSON.stringify('local'));
      localStorage.setItem('bm_auth_v1', JSON.stringify({kind:'guest', guest:true, name:'승우',
        at:new Date().toISOString(), onboardedAt:'2026-11-30 16:00:00',
        profile:{nick:'승우', level:'C조', discipline:'복식', region:'경기', club:'나래울', onboardedAt:'2026-11-30 16:00:00'}}));
      localStorage.setItem('bm_seen_v1', 'true');
    }""")
    pg.reload(wait_until='networkidle')
    pg.wait_for_timeout(1600)
    for _ in range(4):
        c = pg.locator('#sheet [data-close]')
        if c.count():
            c.first.click()
            pg.wait_for_timeout(200)
        else:
            break

    # 어깨 통증 + 스매시·클리어를 고른 오늘 일지
    pg.evaluate("""() => {
      BM.app.ctx.store.actions.setDraft({ date: BM.util.ymd(), cond: 5, intensity: 8, minutes: 100,
        done: ['스트록', '풋워크'], weakness: ['스매시', '클리어'], pain: ['어깨'],
        note: '어깨 브레이크 점검 일지' });
      BM.app.ctx.store.actions.analyze();
      BM.app.repaint();
    }""")
    pg.wait_for_timeout(600)
    pg.tap('[data-tab="log"]')
    pg.wait_for_timeout(1200)

    def open_guard():
        pg.evaluate("""() => {
          const x = document.querySelector('.sharebar__x');
          if (x) x.click();
          const fold = document.querySelector('[data-region="analysis"] [data-fold="guard"]');
          if (!fold) return;
          fold.open = true;
          const y = fold.getBoundingClientRect().top + window.scrollY - 74;
          window.scrollTo(0, Math.max(0, y));
        }""")
        pg.wait_for_timeout(900)

    info = pg.evaluate("""() => {
      const an = BM.app.ctx.store.state.analysis || {};
      const s = (an.guard || {}).shoulder || {};
      const fold = document.querySelector('[data-region="analysis"] [data-fold="guard"]');
      return {
        on: !!s.on, level: s.level, brakeTier: s.brakeTier, tierLabel: s.brakeTierLabel,
        levelLine: s.levelLine || '', names: (s.guides || []).map(function (g) { return g.name; }),
        foldText: fold ? fold.textContent : '', foldOpen: fold ? fold.open : null,
        hasFold: !!fold
      };
    }""")
    print('[1] C조', json.dumps({k: info[k] for k in ('on', 'level', 'brakeTier', 'tierLabel', 'names')}, ensure_ascii=False), flush=True)
    open_guard()
    state = pg.evaluate("""() => {
      const fold = document.querySelector('[data-region="analysis"] [data-fold="guard"]');
      return fold ? {open: fold.open, text: fold.innerText} : null;
    }""")
    ok_brake = bool(state and '어깨 브레이크' in state['text'] and '옆으로 누워 뒤쪽 어깨 풀기' in state['text']
                   and '3초 천천히' in state['text'] and 'C조~A조' in state['text'])
    print('[2] 접기 열림', bool(state and state['open']), '· 어깨 브레이크 본문', ok_brake, flush=True)
    print('    overflow(접기)', overflow(), flush=True)
    pg.screenshot(path=os.path.join(OUT, 'v115_local_shoulder_ai.png'))
    pg.evaluate("""() => {
      const fold = document.querySelector('[data-region="analysis"] [data-fold="guard"]');
      if (!fold) return 'no-fold';
      const box = fold.querySelectorAll('.planbox')[0];
      if (box) { const y = box.getBoundingClientRect().top + window.scrollY - 70; window.scrollTo(0, Math.max(0, y)); }
      return 'ok';
    }""")
    pg.wait_for_timeout(500)
    pg.screenshot(path=os.path.join(OUT, 'v115_local_shoulder_ai_top.png'))

    # 초심으로 바꾸면 8회 × 2세트로 바뀐다
    pg.evaluate("""() => {
      const st = BM.app.ctx.store.state;
      st.me.level = '초심';
      BM.app.ctx.store.actions.analyze();
      BM.app.repaint();
    }""")
    pg.wait_for_timeout(1200)
    open_guard()
    low = pg.evaluate("""() => {
      const s = ((BM.app.ctx.store.state.analysis || {}).guard || {}).shoulder || {};
      const fold = document.querySelector('[data-region="analysis"] [data-fold="guard"]');
      return { tier: s.brakeTier, label: s.brakeTierLabel, names: (s.guides || []).map(function (g) { return g.name; }),
               text: fold ? fold.innerText : '' };
    }""")
    print('[3] 초심', json.dumps({k: low[k] for k in ('tier', 'label', 'names')}, ensure_ascii=False), flush=True)
    ok_low = '8회 × 2' in low['text'] and '초심·D조' in low['text']
    print('    초심 문구 반영', ok_low, flush=True)
    pg.screenshot(path=os.path.join(OUT, 'v115_local_shoulder_ai_low.png'))

    over = overflow()
    print('overflow_final', over, flush=True)
    print('csp', pg.evaluate("() => window.__csp || []"), flush=True)
    print('console_errors', [e for e in errors if 'ERR_FAILED' not in e][:6], flush=True)
    print('page_errors', page_errors[:3], flush=True)
    b.close()
