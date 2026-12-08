#!/usr/bin/env python3
"""bm-v1.156.0 검증 — 몸통 코어(TRUNK_CORE) · 스플릿 스텝(PUSH_OFF) AI 카드.

  로컬: python3 test/check-v1156.py
  라이브: BASE=https://csw42060713-byte.github.io/badminton/ python3 test/check-v1156.py

  390×844 · 320×568 두 화면에서
   · 관절 보호 체크 안 몸통 코어 카드(data-trunk)가 서고 허리 통증이면 pain 단계
   · 자세히 보기 안 스플릿 스텝 카드(data-pushoff)가 footwork 단계로 접힌 채 선다
   · 콘솔 오류 0 · CSP 위반 0 · 페이지 예외 0 · 가로 넘침 0
   · 새 카드 안에서 오른쪽으로 삐져나간 요소 0
   · 대표 캡처 2장(downloads/)
"""
import json
import os
import http.server
import socketserver
import threading
import urllib.request
import datetime

from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BASE = os.environ.get('BASE')
OUT = '/workspace/downloads'
PORT = 8776


def serve_local():
    class H(http.server.SimpleHTTPRequestHandler):
        def __init__(self, *a, **kw):
            super().__init__(*a, directory=ROOT, **kw)

        def log_message(self, *a):
            pass

    socketserver.TCPServer.allow_reuse_address = True
    httpd = socketserver.TCPServer(('127.0.0.1', PORT), H)
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    return httpd


def main():
    base = BASE or ('http://127.0.0.1:%d/' % PORT)
    httpd = None if BASE else serve_local()
    stamp = datetime.datetime.now().strftime('%Y%m%d-%H%M%S')
    res = {'base': base, 'version': {}, 'viewports': {}, 'console_errors': [], 'csp_errors': [],
           'page_errors': [], 'shots': []}

    # 배포본 파일 확인 (서비스워커·캐시 키)
    sw = urllib.request.urlopen(base + 'sw.js?cb=' + stamp, timeout=30).read().decode('utf-8')
    res['version']['sw'] = [l for l in sw.splitlines() if l.startswith('var VERSION')][0]
    html = urllib.request.urlopen(base + 'index.html?cb=' + stamp, timeout=30).read().decode('utf-8')
    res['version']['css_key'] = 'styles.css?v=20261208-3' in html
    ai = urllib.request.urlopen(base + 'js/ai.js?cb=' + stamp, timeout=30).read().decode('utf-8')
    res['version']['trunk_code'] = 'function trunkGuide' in ai
    res['version']['pushoff_code'] = 'function pushOffGuide' in ai
    print('version:', res['version'])

    probe_js = """() => {
      const q = (s) => document.querySelector(s);
      const all = (s) => Array.from(document.querySelectorAll(s));
      const trunk = q('[data-trunk]');
      const pushoff = q('[data-pushoff]');
      const guard = q('[data-fold="guard"]');
      const aiDetail = q('[data-fold="ai-detail"]');
      const box = (el) => { if (!el) return null; const r = el.getBoundingClientRect();
        return { l: Math.round(r.left), r: Math.round(r.right), w: Math.round(r.width), h: Math.round(r.height) }; };
      const spill = (el) => {
        if (!el) return [];
        const out = [];
        Array.from(el.querySelectorAll('*')).forEach((n) => {
          const r = n.getBoundingClientRect();
          if (r.width > 0 && (r.right > window.innerWidth + 1 || r.left < -1)) {
            out.push((n.tagName || '') + '.' + (n.className || '') + ' ' + Math.round(r.left) + '~' + Math.round(r.right));
          }
        });
        return out.slice(0, 6);
      };
      return {
        vw: window.innerWidth,
        docW: document.documentElement.scrollWidth,
        appVersion: (window.BM && BM.app && BM.app.version) || '',
        swVersion: (window.BM && BM.app && BM.app.ctx && BM.app.ctx.sw && BM.app.ctx.sw.version) || '',
        cssHref: (q('link[rel="stylesheet"]') || {}).href || '',
        trunkCount: all('[data-trunk]').length,
        trunkLevel: trunk ? trunk.getAttribute('data-trunk') : '',
        trunkInGuard: !!(trunk && guard && guard.contains(trunk)),
        trunkText: trunk ? (trunk.textContent || '').replace(/\\s+/g, ' ').trim() : '',
        trunkBox: box(trunk),
        trunkSpill: spill(trunk),
        pushCount: all('[data-pushoff]').length,
        pushLevel: pushoff ? pushoff.getAttribute('data-pushoff') : '',
        pushInDetail: !!(pushoff && aiDetail && aiDetail.contains(pushoff)),
        pushFoldClosed: pushoff ? !pushoff.querySelector('details[data-fold="pushoff"]').open : null,
        pushHead: pushoff ? (pushoff.textContent || '').replace(/\\s+/g, ' ').trim().slice(0, 180) : '',
        pushBody: pushoff ? (pushoff.textContent || '').replace(/\\s+/g, ' ').trim() : '',
        pushBox: box(pushoff),
        pushSpill: spill(pushoff),
        guardSummary: guard ? (guard.querySelector('.fold__sum').textContent || '').replace(/\\s+/g, ' ').trim() : '',
        aiSummary: aiDetail ? (aiDetail.querySelector('.fold__sum').textContent || '').replace(/\\s+/g, ' ').trim() : '',
        insightLabels: all('.insight__l').map((n) => (n.textContent || '').trim()),
        metricChips: all('.ai-metric').map((n) => n.innerText.trim())
      };
    }"""

    with sync_playwright() as p:
        b = p.chromium.launch(args=['--enable-unsafe-swiftshader', '--use-gl=angle', '--use-angle=swiftshader'])
        for vw, vh in ((390, 844), (320, 568)):
            pg = b.new_page(viewport={'width': vw, 'height': vh}, device_scale_factor=1,
                            is_mobile=True, has_touch=True)
            pg.set_default_timeout(25000)
            errs, csp, page_errs = [], [], []
            pg.on('console', lambda m, e=errs, c=csp: (e.append(m.text) if m.type == 'error' else None,
                                                      c.append(m.text) if 'Content Security Policy' in m.text else None))
            pg.on('pageerror', lambda e, pe=page_errs: pe.append(str(e)))
            pg.goto(base + 'index.html?bm=156&vw=%d' % vw, wait_until='networkidle')
            pg.wait_for_timeout(1200)
            guest = pg.locator('.start__guest')
            if guest.count():
                guest.first.click()
                pg.wait_for_timeout(2200)
            for _ in range(3):
                c = pg.locator('#sheet [data-close]')
                if c.count():
                    c.first.click()
                    pg.wait_for_timeout(400)
                else:
                    break
            # 오늘 일지: 허리 통증 + 풋워크 약점 → 두 카드가 모두 켜지는 조건
            pg.evaluate("""() => {
              const st = BM.app.ctx.store.state;
              st.ui.tab = 'log';
              const d = st.drafts.log;
              d.date = BM.util.ymd();
              d.cond = 6; d.intensity = 7; d.minutes = 70;
              d.done = d.done || [];
              d.pain = ['허리'];
              d.weakness = ['풋워크'];
              d.note = '';
              BM.app.ctx.store.actions.analyze();
              BM.app.repaint();
            }""")
            pg.wait_for_timeout(900)
            data = pg.evaluate(probe_js)
            data['console_errors'] = errs[:]
            data['csp_errors'] = csp[:]
            data['page_errors'] = page_errs[:]
            res['viewports'][str(vw)] = data
            res['console_errors'] += errs
            res['csp_errors'] += csp
            res['page_errors'] += page_errs
            print('%dx%d' % (vw, vh), 'trunk', data['trunkCount'], data['trunkLevel'],
                  '| pushoff', data['pushCount'], data['pushLevel'],
                  '| docW', data['docW'], '| errs', len(errs), len(csp), len(page_errs))
            # 캡처: 390은 몸통 코어(관절 보호 펼침), 320은 스플릿 스텝(자세히 보기 펼침)
            #   시트가 떠 있으면 본문 스크롤이 잠기므로 한 번 더 닫고, 카드 위쪽이 상단 바에
            #   가리지 않게 90px 내려서 잡습니다.
            for _ in range(2):
                sh = pg.locator('#sheet [data-close]')
                if sh.count():
                    sh.first.click()
                    pg.wait_for_timeout(350)
                else:
                    break
            if vw == 390:
                pg.evaluate("""() => {
                  const g = document.querySelector('[data-fold="guard"]');
                  if (g) g.open = true;
                  const t = document.querySelector('[data-trunk]');
                  if (t) { t.scrollIntoView({ block: 'start' }); document.scrollingElement.scrollTop -= 90; }
                }""")
                pg.wait_for_timeout(500)
                res.setdefault('shot_pos', {})[str(vw)] = pg.evaluate(
                    "() => ({st: Math.round(document.scrollingElement.scrollTop), top: Math.round(document.querySelector('[data-trunk]').getBoundingClientRect().top)})")
                shot = os.path.join(OUT, 'live-v156-trunk-390.png')
                # 카드 한 장이 통째로 보이게 요소 캡처(스크롤 위치와 무관)
                pg.screenshot(path=shot, full_page=False)
                res['shots'].append(shot)
            else:
                pg.evaluate("""() => {
                  const ai = document.querySelector('[data-fold="ai-detail"]');
                  if (ai) ai.open = true;
                  const f = document.querySelector('details[data-fold="pushoff"]');
                  if (f) f.open = true;
                  const p = document.querySelector('[data-pushoff]');
                  if (p) { p.scrollIntoView({ block: 'start' }); document.scrollingElement.scrollTop -= 90; }
                }""")
                pg.wait_for_timeout(500)
                res.setdefault('shot_pos', {})[str(vw)] = pg.evaluate(
                    "() => ({st: Math.round(document.scrollingElement.scrollTop), top: Math.round(document.querySelector('[data-pushoff]').getBoundingClientRect().top)})")
                shot = os.path.join(OUT, 'live-v156-pushoff-320.png')
                pg.screenshot(path=shot, full_page=False)
                res['shots'].append(shot)
            pg.close()
        b.close()
    if httpd:
        httpd.shutdown()
    out = os.path.join(OUT, 'v156_check.json')
    with open(out, 'w', encoding='utf-8') as f:
        json.dump(res, f, ensure_ascii=False, indent=1)
    print('json:', out)
    print('shots:', res['shots'])


if __name__ == '__main__':
    main()
