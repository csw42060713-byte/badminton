"""bm-v1.188.0 렉 확인 2 — '화면에 없으면 3D 루프가 정말 멈추는지'를 CDP 지표로 봅니다.

· 시트를 열어 캔버스가 보일 때 / 시트 본문을 스크롤해 캔버스가 화면 밖일 때 /
  시트를 닫았을 때의 메인 스레드 TaskDuration(1.5초) 을 비교합니다.
· 실행:
  (저장소 루트에서) python3 -m http.server 8831 --bind 127.0.0.1 &
  LD_LIBRARY_PATH=... python3 test/perf-v1188-idle.py
"""
import json
import os

from playwright.sync_api import sync_playwright

import os as _os
BASE = _os.environ.get('BASE', 'http://127.0.0.1:8831/')
OUT = '/workspace/work/scratch1188'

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


def task_ms(cdp):
    m = {x['name']: x['value'] for x in cdp.send('Performance.getMetrics')['metrics']}
    return m.get('TaskDuration', 0) * 1000


def run():
    res = {}
    with sync_playwright() as pw:
        b = pw.chromium.launch()
        ctx = b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=3, is_mobile=True, has_touch=True)
        page = ctx.new_page()
        page.route('**/*', lambda r: r.continue_() if '127.0.0.1' in r.request.url else r.abort())
        page.goto(BASE + 'index.html', wait_until='domcontentloaded')
        page.evaluate(AUTH)
        page.reload(wait_until='domcontentloaded')
        page.wait_for_timeout(2500)

        cdp = ctx.new_cdp_session(page)
        cdp.send('Performance.enable')

        # 1) 시트 닫힘
        page.wait_for_timeout(600)
        t0 = task_ms(cdp); page.wait_for_timeout(1500); t1 = task_ms(cdp)
        res['sheet-closed'] = round(t1 - t0)
        print('sheet-closed     ', res['sheet-closed'], 'ms / 1.5s')

        # 2) 시트 열림 · 캔버스가 보임
        page.evaluate("() => BM.racketcustom.openSheet(BM.app.ctx)")
        page.wait_for_timeout(2000)
        t0 = task_ms(cdp); page.wait_for_timeout(1500); t1 = task_ms(cdp)
        res['3d-in-view'] = round(t1 - t0)
        print('3d-in-view       ', res['3d-in-view'], 'ms / 1.5s')

        # 3) 캔버스를 화면 밖으로 (아래로 3000px 밀어 둠 — IntersectionObserver 가 '안 보임'으로 봐야 함)
        page.evaluate("""() => {
          const cv = document.querySelector('.rk3d__cv');
          if (cv && cv.parentNode) cv.parentNode.style.transform = 'translateY(3000px)';
        }""")
        page.wait_for_timeout(1200)
        t0 = task_ms(cdp); page.wait_for_timeout(1500); t1 = task_ms(cdp)
        res['3d-off-screen'] = round(t1 - t0)
        print('3d-off-screen    ', res['3d-off-screen'], 'ms / 1.5s')

        # 3-b) 숨은 탭 (Emulation.setPageVisibilityOverride)
        page.evaluate("""() => {
          const cv = document.querySelector('.rk3d__cv');
          if (cv && cv.parentNode) cv.parentNode.style.transform = '';
        }""")
        page.wait_for_timeout(1200)
        try:
            cdp.send('Emulation.setPageVisibilityOverride', {'visibility': 'hidden'})
            page.wait_for_timeout(500)
            t0 = task_ms(cdp); page.wait_for_timeout(1500); t1 = task_ms(cdp)
            res['3d-tab-hidden'] = round(t1 - t0)
            print('3d-tab-hidden    ', res['3d-tab-hidden'], 'ms / 1.5s')
            cdp.send('Emulation.setPageVisibilityOverride', {'visibility': 'visible'})
            page.wait_for_timeout(600)
        except Exception as e:
            print('visibility override not supported:', e)

        # 4) 닫고 나서
        page.evaluate("() => BM.ui.closeSheet()")
        page.wait_for_timeout(900)
        t0 = task_ms(cdp); page.wait_for_timeout(1500); t1 = task_ms(cdp)
        res['3d-closed'] = round(t1 - t0)
        print('3d-closed        ', res['3d-closed'], 'ms / 1.5s')

        b.close()
    os.makedirs(OUT, exist_ok=True)
    with open(os.path.join(OUT, 'idle.json'), 'w') as f:
        json.dump(res, f, ensure_ascii=False, indent=1)


if __name__ == '__main__':
    run()
