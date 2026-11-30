#!/usr/bin/env python3
"""bm-v1.115.0 라이브 점검 — 390×844 · https://csw42060713-byte.github.io/badminton/
   ① 배포본 버전(bm-v1.115.0 / app v1.115.0)
   ② 어깨 통증 + 스매시·클리어 일지 → 관절 보호 접기에 '어깨 브레이크' 원리·두 동작·급수 세트
   ③ 콘솔 에러 0 · CSP 위반 0 · 가로 넘침 0
   ④ 캡처: downloads/v115_live_shoulder_ai.png
실행: LD_LIBRARY_PATH=/workspace/tmp/syslibs/usr/lib/x86_64-linux-gnu python3 test/v115-live.py
"""
import json
import os

from playwright.sync_api import sync_playwright

BASE = os.environ.get('V115_BASE') or 'https://csw42060713-byte.github.io/badminton/'
OUT = '/workspace/downloads'

errors, page_errors, bad_http = [], [], []
with sync_playwright() as p:
    b = p.chromium.launch(args=['--enable-unsafe-swiftshader', '--use-gl=angle', '--use-angle=swiftshader'])
    ctx = b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2,
                        is_mobile=True, has_touch=True, locale='ko-KR', service_workers='block')
    pg = ctx.new_page()
    pg.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)
    pg.on('pageerror', lambda e: page_errors.append(str(e)))
    pg.on('response', lambda r: bad_http.append(r.url + ' ' + str(r.status)) if r.status >= 400 else None)
    pg.add_init_script("""
      window.__csp = [];
      document.addEventListener('securitypolicyviolation', function (e) {
        window.__csp.push(e.violatedDirective + ' ' + e.blockedURI);
      });
    """)

    def overflow():
        return pg.evaluate("() => document.documentElement.scrollWidth - document.documentElement.clientWidth")

    pg.goto(BASE, wait_until='load')
    pg.wait_for_timeout(3200)
    print('version', pg.evaluate("""() => fetch('sw.js', {cache:'no-store'}).then(r => r.text()).then(t => {
      const m = t.match(/var VERSION = '(bm-v[0-9.]+)'/);
      return { sw: m ? m[1] : '?', app: BM.app.version };
    })"""), flush=True)

    pg.evaluate("""() => { localStorage.setItem('bm_backend_v1', JSON.stringify('local'));
      localStorage.setItem('bm_auth_v1', JSON.stringify({kind:'guest', guest:true, name:'승우',
        at:new Date().toISOString(), onboardedAt:'2026-11-30 16:00:00',
        profile:{nick:'승우', level:'B조', discipline:'복식', region:'경기', club:'나래울', onboardedAt:'2026-11-30 16:00:00'}}));
      localStorage.setItem('bm_seen_v1', 'true'); }""")
    pg.reload(wait_until='load')
    pg.wait_for_timeout(3400)
    for _ in range(4):
        c = pg.locator('#sheet [data-close]')
        if c.count():
            c.first.click()
            pg.wait_for_timeout(250)
        else:
            break

    pg.evaluate("""() => {
      BM.app.ctx.store.actions.setDraft({ date: BM.util.ymd(), cond: 5, intensity: 8, minutes: 100,
        done: ['스트록', '풋워크'], weakness: ['스매시', '클리어'], pain: ['어깨'],
        note: '어깨 브레이크 라이브 점검' });
      BM.app.ctx.store.actions.analyze();
      BM.app.repaint();
    }""")
    pg.wait_for_timeout(700)
    pg.tap('[data-tab="log"]')
    pg.wait_for_timeout(1300)

    info = pg.evaluate("""() => {
      const an = BM.app.ctx.store.state.analysis || {};
      const s = (an.guard || {}).shoulder || {};
      return { on: !!s.on, level: s.level, tier: s.brakeTier, label: s.brakeTierLabel,
               names: (s.guides || []).map(function (g) { return g.name; }) };
    }""")
    print('[1] shoulder', json.dumps(info, ensure_ascii=False), flush=True)

    pg.evaluate("""() => {
      const x = document.querySelector('.sharebar__x');
      if (x) x.click();
      const fold = document.querySelector('[data-region="analysis"] [data-fold="guard"]');
      if (fold) {
        fold.open = true;
        const y = fold.getBoundingClientRect().top + window.scrollY - 74;
        window.scrollTo(0, Math.max(0, y));
      }
    }""")
    pg.wait_for_timeout(1000)
    state = pg.evaluate("""() => {
      const fold = document.querySelector('[data-region="analysis"] [data-fold="guard"]');
      return fold ? { open: fold.open, text: fold.innerText } : null;
    }""")
    text = (state or {}).get('text', '')
    checks = {
        '접기 열림': bool(state and state['open']),
        '어깨 브레이크 원리': '어깨 브레이크 — 스매시 뒤를 잡아 주는 힘' in text,
        '① 뒤쪽 풀기 30초 × 3': '옆으로 누워 뒤쪽 어깨 풀기 (30초 × 3)' in text,
        '② 3초 천천히 12회 × 3': '밴드 어깨 브레이크 (3초 천천히 · 12회 × 3)' in text,
        '급수 안내(B조)': 'B조' in text or 'C조~A조' in text,
        '참고 논문 한 줄': 'Guermont 2023' in text,
    }
    print('[2]', json.dumps(checks, ensure_ascii=False), flush=True)
    print('    overflow(접기)', overflow(), flush=True)
    pg.screenshot(path=os.path.join(OUT, 'v115_live_shoulder_ai.png'))
    pg.evaluate("""() => {
      const fold = document.querySelector('[data-region="analysis"] [data-fold="guard"]');
      const box = fold && fold.querySelectorAll('.planbox')[0];
      if (box) { const y = box.getBoundingClientRect().top + window.scrollY - 70; window.scrollTo(0, Math.max(0, y)); }
    }""")
    pg.wait_for_timeout(500)
    pg.screenshot(path=os.path.join(OUT, 'v115_live_shoulder_ai_top.png'))
    # 두 동작이 같이 보이는 지점
    pg.evaluate("""() => {
      const fold = document.querySelector('[data-region="analysis"] [data-fold="guard"]');
      const items = fold ? fold.querySelectorAll('.bullets li') : [];
      const guide = items[items.length - 2] || null;
      if (guide) { const y = guide.getBoundingClientRect().top + window.scrollY - 120; window.scrollTo(0, Math.max(0, y)); }
    }""")
    pg.wait_for_timeout(500)
    pg.screenshot(path=os.path.join(OUT, 'v115_live_shoulder_drills.png'))

    # 다섯 탭 가로 넘침
    for tab in ['log', 'matching', 'community', 'coach', 'my']:
        pg.tap('[data-tab="%s"]' % tab)
        pg.wait_for_timeout(800)
        print('tab', tab, 'overflow', overflow(), flush=True)

    print('overflow_final', overflow(), flush=True)
    print('csp', pg.evaluate("() => window.__csp || []"), flush=True)
    print('console_errors', [e for e in errors if 'ERR_FAILED' not in e][:6], flush=True)
    print('page_errors', page_errors[:3], flush=True)
    print('http_4xx', [x for x in bad_http if 'favicon' not in x][:5], flush=True)
    b.close()
