"""bm-v1.188.0 렉 측정 — 스크롤·탭 전환·3D 라켓이 실제로 얼마나 끊기는지 숫자로 잡습니다.

승우 님 제보: "앱 자체가 렉이 많이 걸려" · "앱이 너무 무거워 진거 같아" · "안움직여지고 느려"

· 127.0.0.1 로 띄운 저장소를 그대로 봅니다(Supabase·구글·타일 요청은 막습니다).
· 체험(local) 모드로 진짜 index.html 을 열고, 탭마다 스크롤하며 프레임 간격을 모읍니다.
  - scroll: 스크롤하는 동안의 rAF 간격(중앙값·p95·20ms 넘은 비율)
  - long:  50ms 넘게 메인 스레드를 잡아먹은 긴 작업 수·총 시간(longtask)
  - dom:   그 탭의 DOM 노드 수
· 3D 라켓 시트를 열었다 닫은 뒤 남는 캔버스·rAF 수, 숨은 탭에서 도는 루프도 함께 봅니다.
· 실행:
  (저장소 루트에서) python3 -m http.server 8831 --bind 127.0.0.1 &
  LD_LIBRARY_PATH=/workspace/work/pwlibs/usr/lib/x86_64-linux-gnu python3 test/perf-v1188.py
"""

import json
import statistics
import sys

from playwright.sync_api import sync_playwright

BASE = 'http://127.0.0.1:8831/'
OUT = '/workspace/work/scratch1188'
VIEWPORTS = [(390, 844), (320, 568)]

AUTH = r"""
() => {
  localStorage.clear(); sessionStorage.clear();
  localStorage.setItem('bm_backend_v1', JSON.stringify('local'));
  localStorage.setItem('bm_seen_v1', JSON.stringify(true));
  localStorage.setItem('bm_auth_v1', JSON.stringify({ kind:'guest', guest:true, name:'승우', at:new Date().toISOString(),
    onboardedAt:'2026-11-01 09:00:00',
    profile:{ nick:'승우', level:'C조', discipline:'복식', region:'서울', club:'나래울', onboardedAt:'2026-11-01 09:00:00' } }));
  return true;
}
"""

SEED = r"""
() => {
  const D = BM.domain;
  const now = new Date();
  const p2 = n => String(n).padStart(2,'0');
  const ymd = off => { const d = new Date(now.getTime() + off*86400000);
    return d.getFullYear()+'-'+p2(d.getMonth()+1)+'-'+p2(d.getDate()); };
  const stamp = (off, h, m) => ymd(off) + ' ' + p2(h) + ':' + p2(m||0) + ':00';
  const rows = [];
  rows.push(D.toRow({ id:'pf_me', type:'프로필', createdAt:'2026-11-01 09:00:00', nick:'승우', userKey:'demo_me',
    level:'C조', discipline:'복식', region:'서울', club:'나래울',
    theme:{ theme:'th_def', avatar:'🏸', role:'club',
      gear:{ racket:'아크세이버 11', string:'BG65', tension:26, strungAt: ymd(-1), cycleDays:60, memo:'',
             custom:{ body:'power77', frame:'red', string:'gold', grip:'neon', stencil:'bolt', charm:'medal', effect:'flare',
                       unlocked:['body:power77','frame:red','string:gold','grip:neon','stencil:bolt','charm:medal','effect:flare'] } } } }));
  for (let i = 0; i < 12; i++) {
    rows.push(D.toRow({ id:'rec_'+i, type:'기록', createdAt:stamp(-i,19,10), date:ymd(-i), nick:'승우', userKey:'demo_me',
      cond:8, intensity:7, minutes:90, done:['스트록','풋워크','스매시'], weakness:['풋워크'],
      games:[{a:21,b:18},{a:19,b:21},{a:21,b:15}], result:'승', note:'오늘 저녁 랠리 ' + i,
      partner:'민호', rival:'지호' }));
  }
  for (let i = 0; i < 10; i++) {
    rows.push(D.toRow({ id:'post_'+i, type:'커뮤니티', createdAt:stamp(-i,12,0), nick:'동호인'+i, userKey:'u'+i,
      topic:'자유', text:'오늘 랠리 어땠나요? ' + i, likes: i, replies: [] }));
  }
  localStorage.setItem('bm_rows_v1', JSON.stringify(rows));
  return { rows: rows.length };
}
"""

MEASURE = r"""
async ({ ms }) => {
  // 스크롤하며 프레임 간격을 모읍니다.
  const gaps = [];
  const longs = [];
  const po = new PerformanceObserver(list => {
    for (const e of list.getEntries()) longs.push({ start: e.startTime, dur: e.duration });
  });
  try { po.observe({ entryTypes: ['longtask'] }); } catch (e) {}

  const step = 14;
  const target = document.scrollingElement || document.documentElement;
  let last = performance.now();
  let dir = 1;
  await new Promise(done => {
    const t0 = performance.now();
    function tick(t) {
      gaps.push(t - last);
      last = t;
      window.scrollBy(0, step * dir);
      if (window.scrollY + window.innerHeight >= target.scrollHeight - 2) dir = -1;
      if (window.scrollY <= 0) dir = 1;
      if (performance.now() - t0 < ms) requestAnimationFrame(tick);
      else done();
    }
    requestAnimationFrame(tick);
  });
  try { po.disconnect(); } catch (e) {}
  window.scrollTo(0, 0);
  const clean = gaps.slice(2).filter(g => g > 0);
  clean.sort((a, b) => a - b);
  const pct = p => clean.length ? clean[Math.min(clean.length - 1, Math.floor(clean.length * p))] : 0;
  return {
    frames: clean.length,
    median: +pct(0.5).toFixed(1),
    p95: +pct(0.95).toFixed(1),
    worst: +(clean.length ? clean[clean.length - 1] : 0).toFixed(1),
    over32: +((clean.filter(g => g > 32).length / Math.max(1, clean.length)) * 100).toFixed(1),
    longCount: longs.length,
    longTotal: +longs.reduce((s, e) => s + e.dur, 0).toFixed(0),
    domNodes: document.getElementsByTagName('*').length,
    canvases: document.querySelectorAll('canvas').length
  };
}
"""

IDLE = r"""
async ({ ms }) => {
  // 가만히 둔 채로 메인 스레드가 얼마나 붙잡히는지 + rAF 가 계속 도는지
  const longs = [];
  const po = new PerformanceObserver(list => {
    for (const e of list.getEntries()) longs.push(e.duration);
  });
  try { po.observe({ entryTypes: ['longtask'] }); } catch (e) {}
  let frames = 0; let t0 = performance.now(); let stop = false;
  function tick() { frames++; if (!stop) requestAnimationFrame(tick); }
  requestAnimationFrame(tick);
  await new Promise(r => setTimeout(r, ms));
  stop = true;
  const sec = (performance.now() - t0) / 1000;
  try { po.disconnect(); } catch (e) {}
  return { fps: +(frames / sec).toFixed(1), longCount: longs.length,
           longTotal: +longs.reduce((s, d) => s + d, 0).toFixed(0),
           canvases: document.querySelectorAll('canvas').length };
}
"""


def run():
    results = {'meta': {}, 'runs': []}
    with sync_playwright() as pw:
        browser = pw.chromium.launch(args=['--use-gl=swiftshader', '--enable-unsafe-swiftshader'])
        for (w, h) in VIEWPORTS:
            ctx = browser.new_context(viewport={'width': w, 'height': h}, device_scale_factor=3,
                                      is_mobile=True, has_touch=True)
            page = ctx.new_page()
            console = []
            page.on('console', lambda m: console.append(m.type + ': ' + m.text) if m.type == 'error' else None)
            page.on('pageerror', lambda e: console.append('pageerror: ' + str(e)))

            def route(r):
                u = r.request.url
                if '127.0.0.1' in u or 'localhost' in u:
                    return r.continue_()
                return r.abort()
            page.route('**/*', route)

            page.goto(BASE + 'index.html', wait_until='domcontentloaded')
            page.evaluate(AUTH)
            page.reload(wait_until='domcontentloaded')
            page.wait_for_timeout(1200)
            page.evaluate(SEED)
            page.reload(wait_until='domcontentloaded')
            page.wait_for_timeout(2200)

            for tab in ['log', 'matching', 'community', 'coach', 'my']:
                page.evaluate("t => { location.hash = '#/' + t; }", tab)
                page.wait_for_timeout(900)
                m = page.evaluate(MEASURE, {'ms': 2600})
                m['tab'] = tab
                m['viewport'] = f'{w}x{h}'
                results['runs'].append(m)
                print(f"  {w}x{h} {tab:10s} median={m['median']:5.1f}ms p95={m['p95']:6.1f} over32={m['over32']:5.1f}% "
                      f"long={m['longCount']}({m['longTotal']}ms) dom={m['domNodes']} cv={m['canvases']}", flush=True)

            # 숨은 탭(다른 탭으로 이동) 뒤 가만히 있을 때
            page.evaluate("() => { location.hash = '#/my'; }")
            page.wait_for_timeout(800)
            idle = page.evaluate(IDLE, {'ms': 2000})
            print(f"  {w}x{h} idle       fps={idle['fps']} long={idle['longCount']}({idle['longTotal']}ms) cv={idle['canvases']}", flush=True)
            results['runs'].append({'tab': 'idle', 'viewport': f'{w}x{h}', **idle})

            # 3D 라켓 시트 열고 닫기
            page.evaluate("() => { if (BM.racketcustom && BM.racketcustom.openSheet) BM.racketcustom.openSheet(BM.app.ctx); }")
            page.wait_for_timeout(2500)
            inside = page.evaluate(IDLE, {'ms': 2000})
            print(f"  {w}x{h} 3d-open    fps={inside['fps']} long={inside['longCount']}({inside['longTotal']}ms) cv={inside['canvases']}", flush=True)
            results['runs'].append({'tab': '3d-open', 'viewport': f'{w}x{h}', **inside})
            page.evaluate("() => { if (BM.ui && BM.ui.closeSheet) BM.ui.closeSheet(); }")
            page.wait_for_timeout(1200)
            after = page.evaluate(IDLE, {'ms': 2000})
            print(f"  {w}x{h} 3d-closed  fps={after['fps']} long={after['longCount']}({after['longTotal']}ms) cv={after['canvases']}", flush=True)
            results['runs'].append({'tab': '3d-closed', 'viewport': f'{w}x{h}', **after})

            results['meta'][f'{w}x{h}'] = {'consoleErrors': console[:10]}
            ctx.close()
        browser.close()
    import os
    os.makedirs(OUT, exist_ok=True)
    with open(os.path.join(OUT, 'perf.json'), 'w') as f:
        json.dump(results, f, ensure_ascii=False, indent=1)
    print('saved', os.path.join(OUT, 'perf.json'))


if __name__ == '__main__':
    run()
