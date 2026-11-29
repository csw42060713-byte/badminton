#!/usr/bin/env python3
"""bm-v1.107.0 검증 — 전완 회내 코칭 카드, 390×844 로컬(또는 BASE=라이브).

  ① 약점: 스매시 + 통증: 팔꿈치 → 관절 보호 체크 접기 안에 회내 카드(제목·실천 포인트·교정 드릴)
  ② 카드 문구에 DOI·영어 약어가 없고, 접기 요약에 '전완 회내'가 보인다
  ③ 둘 다 아닌 날(드라이브·통증 없음)에는 회내 카드가 없다
  ④ 콘솔/CSP/가로 넘침 0
  캡처: /workspace/downloads/v1107_{tag}_{n}_{name}.png

  실행: LD_LIBRARY_PATH=/workspace/tmp/debs/root/usr/lib/x86_64-linux-gnu python3 test/live-v1107.py
        BASE=https://csw42060713-byte.github.io/badminton python3 test/live-v1107.py
"""
import http.server
import os
import socketserver
import threading

from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = '/workspace/downloads'
PORT = int(os.environ.get('PORT', '8787'))
BASE = os.environ.get('BASE', '')
TAG = os.environ.get('TAG', 'live' if BASE else 'local')

fails = []


def check(name, cond, extra=''):
    print(('  ✓ ' if cond else '  ✗ ') + name + ((' → ' + str(extra)) if extra else ''))
    if not cond:
        fails.append(name)


class Handler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *a, **kw):
        super().__init__(*a, directory=ROOT, **kw)

    def log_message(self, *a):
        pass


SET_DRAFT = """(d) => {
  const A = BM.app.ctx.actions;
  A.setDraft(Object.assign({
    date: BM.util.ymd(), cond: 7, intensity: 6, minutes: 60, done: ['코어'], note: ''
  }, d));
  A.analyze();
  BM.app.repaint();
}"""

PROBE = """() => {
  const card = document.querySelector('[data-region="analysis"]');
  const fold = document.querySelector('details[data-fold="guard"]');
  const pr = document.querySelector('[data-pronation]');
  return {
    hasCard: !!card,
    hasFold: !!fold,
    foldSum: fold ? (fold.querySelector('summary').textContent || '').replace(/\\s+/g, ' ').trim() : '',
    foldOpen: fold ? fold.open : null,
    hasPr: !!pr,
    prLevel: pr ? pr.getAttribute('data-pronation') : '',
    prText: pr ? (pr.textContent || '').replace(/\\s+/g, ' ').trim() : '',
    overflowX: document.documentElement.scrollWidth - document.documentElement.clientWidth
  };
}"""


def main():
    if BASE:
        url = BASE.rstrip('/') + '/index.html?cb=v1107'
    else:
        socketserver.TCPServer.allow_reuse_address = True
        httpd = socketserver.TCPServer(('127.0.0.1', PORT), Handler)
        threading.Thread(target=httpd.serve_forever, daemon=True).start()
        url = 'http://127.0.0.1:%d/index.html' % PORT

    console_errors, page_errors, csp = [], [], []
    with sync_playwright() as p:
        b = p.chromium.launch(args=['--enable-unsafe-swiftshader', '--use-gl=angle', '--use-angle=swiftshader'])
        ctx = b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2,
                            is_mobile=True, has_touch=True, service_workers='block')
        pg = ctx.new_page()
        pg.set_default_timeout(25000)
        pg.on('console', lambda m: (console_errors.append(m.text) if m.type == 'error' else None,
                                    csp.append(m.text) if 'Content Security Policy' in m.text else None))
        pg.on('pageerror', lambda e: page_errors.append(str(e)))
        pg.goto(url, wait_until='networkidle')
        pg.wait_for_timeout(1200)
        pg.click('.start__guest')
        pg.wait_for_timeout(1600)
        for _ in range(4):
            if pg.evaluate("() => !!document.querySelector('#sheet')"):
                pg.evaluate("() => BM.ui.closeSheet()")
                pg.wait_for_timeout(350)
            else:
                break

        # ① 약점: 스매시 · 통증: 팔꿈치
        pg.evaluate(SET_DRAFT, {'weakness': ['스매시'], 'pain': ['팔꿈치']})
        pg.wait_for_timeout(1200)
        fold = pg.locator('details[data-fold="guard"]')
        if fold.count():
            fold.first.scroll_into_view_if_needed()
            pg.wait_for_timeout(250)
            if not pg.evaluate("() => document.querySelector('details[data-fold=\"guard\"]').open"):
                fold.first.locator('summary').click()
                pg.wait_for_timeout(400)
        r1 = pg.evaluate(PROBE)
        print('state 1:', {k: r1[k] for k in ('hasFold', 'foldOpen', 'hasPr', 'prLevel')})
        check('① 분석 카드가 떠 있다', r1['hasCard'])
        check('① 관절 보호 체크 접기 있음', r1['hasFold'])
        check('① 회내 카드 켜짐(pain)', r1['hasPr'] and r1['prLevel'] == 'pain', r1['prLevel'])
        check('① 접기 요약에 전완 회내', '전완 회내' in r1['foldSum'], r1['foldSum'][:80])
        for word in ['스매시·클리어 — 손목 대신 팔뚝 돌리기', '실천 포인트', '오늘 할 교정 드릴',
                     '회외', '초속 21m', '참고 논문 · Phomsoupha 2020']:
            check('① 카드에 "%s"' % word, word in r1['prText'], r1['prText'][:120])
        check('① 카드에 DOI 없음', 'DOI' not in r1['prText'])
        check('① 카드에 영어 약어 없음', all(x not in r1['prText'] for x in ['m/s', '°/s', 'p <']))
        check('① 가로 넘침 0px', r1['overflowX'] == 0, r1['overflowX'])
        pg.evaluate("() => { const el = document.querySelector('[data-pronation]'); el.scrollIntoView({block: 'center'}); }")
        pg.wait_for_timeout(300)
        pg.screenshot(path=os.path.join(OUT, 'v1107_%s_01_pronation_pain.png' % TAG))

        # ② 약점: 스매시만(통증 없음) → 머리 위 샷 단계
        pg.evaluate(SET_DRAFT, {'weakness': ['스매시'], 'pain': []})
        pg.wait_for_timeout(900)
        if pg.evaluate("() => !!document.querySelector('details[data-fold=\"guard\"]') && !document.querySelector('details[data-fold=\"guard\"]').open"):
            pg.locator('details[data-fold="guard"] summary').first.click()
            pg.wait_for_timeout(350)
        r2 = pg.evaluate(PROBE)
        check('② 회내 카드 켜짐(overhead)', r2['hasPr'] and r2['prLevel'] == 'overhead', r2['prLevel'])
        check('② 급수 드릴 문구', ('벽치기' in r2['prText']) or ('섀도우 회외 → 회내' in r2['prText']), r2['prText'][:100])
        pg.evaluate("() => { const el = document.querySelector('[data-pronation]'); el.scrollIntoView({block: 'center'}); }")
        pg.wait_for_timeout(300)
        pg.screenshot(path=os.path.join(OUT, 'v1107_%s_02_pronation_overhead.png' % TAG))

        # ②-b 접힌 요약 줄(관절 보호 체크 · 어깨 · 전완 회내) 모양
        pg.evaluate("() => { const d = document.querySelector('details[data-fold=\"guard\"]'); if (d) d.open = false; }")
        pg.wait_for_timeout(300)
        pg.evaluate("() => { const d = document.querySelector('details[data-fold=\"guard\"]'); if (d) d.scrollIntoView({block: 'center'}); }")
        pg.wait_for_timeout(250)
        pg.screenshot(path=os.path.join(OUT, 'v1107_%s_02b_summary.png' % TAG))

        # ③ 둘 다 아닌 날 → 카드 없음(기존 화면 그대로)
        pg.evaluate(SET_DRAFT, {'weakness': ['드라이브'], 'pain': []})
        pg.wait_for_timeout(900)
        r3 = pg.evaluate(PROBE)
        check('③ 회내 카드 없음', not r3['hasPr'])
        check('③ 가로 넘침 0px', r3['overflowX'] == 0, r3['overflowX'])
        pg.screenshot(path=os.path.join(OUT, 'v1107_%s_03_plain_day.png' % TAG))

        check('콘솔 에러 0건', len([e for e in console_errors
                                  if 'GSI_LOGGER' not in e and '403' not in e
                                  and 'Failed to load resource' not in e]) == 0, console_errors[:4])
        check('페이지 에러 0건', len(page_errors) == 0, page_errors[:4])
        check('CSP 위반 0건', len(csp) == 0, csp[:3])
        b.close()

    print('\n결과: ' + ('전부 통과' if not fails else ('실패 ' + str(len(fails)) + '건 → ' + ', '.join(fails))))
    return 0 if not fails else 1


if __name__ == '__main__':
    raise SystemExit(main())
