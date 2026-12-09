#!/usr/bin/env python3
"""bm-v1.162.0 라이브 점검 — 리시브 첫발 0.18초(data-serve-return) · 어깨 안쪽 회전·감속(data-gird).

  390×844 · 320×568 두 화면에서
   · 버전 (sw bm-v1.162.0 / app v1.162.0 / JS 1.162.0 / styles.css?v=20261209-6)
   · 오늘 일지: 리시브 약점 + 스매시 + 어깨 통증 + 강도 8/100분 → 두 카드가 함께 켜진다
       - data-serve-return="skill"  (자세히 보기 안, 스플릿 스텝 카드 뒤)
       - data-gird="pain"            (관절 보호 체크 안, 어깨 통증 날이라 맨 위)
   · 카드 안에서 오른쪽으로 삐져나간 요소 0 · 가로 넘침 0 · 콘솔 오류 0 · CSP 위반 0 · 예외 0
   · 대표 캡처 390·320

  실행(라이브): python3 test/v1162-live.py
"""
import json
import os
import datetime
import urllib.request

from playwright.sync_api import sync_playwright

OUT = os.environ.get('V1162_OUT') or '/workspace/downloads'
BASE = os.environ.get('BASE') or 'https://csw42060713-byte.github.io/badminton/?nocache=1162'

probe_js = """() => {
  const q = (s) => document.querySelector(s);
  const all = (s) => Array.from(document.querySelectorAll(s));
  const serve = q('[data-serve-return]');
  const gird = q('[data-gird]');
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
  const txt = (el) => el ? (el.textContent || '').replace(/\\s+/g, ' ').trim() : '';
  return {
    vw: window.innerWidth,
    docW: document.documentElement.scrollWidth,
    appVersion: (window.BM && BM.app && BM.app.version) || '',
    swControlled: (() => { try { return !!(navigator.serviceWorker && navigator.serviceWorker.controller); } catch (e) { return false; } })(),
    cssHref: (q('link[rel="stylesheet"]') || {}).href || '',
    serveCount: all('[data-serve-return]').length,
    serveLevel: serve ? serve.getAttribute('data-serve-return') : '',
    serveInDetail: !!(serve && aiDetail && aiDetail.contains(serve)),
    serveFoldClosed: serve ? !serve.querySelector('details[data-fold="serve-return"]').open : null,
    serveHead: txt(serve).slice(0, 200),
    serveBody: txt(serve),
    serveBox: box(serve),
    serveSpill: spill(serve),
    girdCount: all('[data-gird]').length,
    girdLevel: gird ? gird.getAttribute('data-gird') : '',
    girdInGuard: !!(gird && guard && guard.contains(gird)),
    girdFirstInGuard: !!(gird && guard && guard.querySelector('[data-gird]') === gird &&
      guard.querySelector('.fold__body') && guard.querySelector('.fold__body').firstElementChild === gird),
    girdHead: txt(gird).slice(0, 200),
    girdBody: txt(gird),
    girdBox: box(gird),
    girdSpill: spill(gird),
    guardSummary: guard ? txt(guard.querySelector('.fold__sum')) : '',
    aiSummary: aiDetail ? txt(aiDetail.querySelector('.fold__sum')) : '',
    insightLabels: all('.insight__l').map((n) => (n.textContent || '').trim()),
    rehabLines: all('.care__col li').map((n) => (n.textContent || '').trim()).slice(0, 12),
    helpHead: !!(serve && serve.textContent.indexOf('라켓 보기') >= 0)
  };
}"""


def main():
    stamp = datetime.datetime.now().strftime('%Y%m%d-%H%M%S')
    res = {'base': BASE, 'version': {}, 'viewports': {}, 'console_errors': [], 'csp_errors': [],
           'page_errors': [], 'shots': [], 'checks': []}

    def check(name, ok, detail=''):
        res['checks'].append({'name': name, 'ok': bool(ok), 'detail': str(detail)[:400]})
        print(('  OK  ' if ok else '  FAIL ') + name + ((' / ' + str(detail)[:300]) if detail else ''), flush=True)

    # ---------- ① 배포 파일 ----------
    root = BASE.split('?')[0]
    sw = urllib.request.urlopen(root + 'sw.js?cb=' + stamp, timeout=40).read().decode('utf-8')
    res['version']['sw'] = [l for l in sw.splitlines() if l.startswith('var VERSION')][0]
    html = urllib.request.urlopen(root + 'index.html?cb=' + stamp, timeout=40).read().decode('utf-8')
    res['version']['css_new'] = 'styles.css?v=20261209-6' in html
    aijs = urllib.request.urlopen(root + 'js/ai.js?cb=' + stamp, timeout=40).read().decode('utf-8')
    res['version']['serve_code'] = 'function serveReturnGuide' in aijs
    res['version']['gird_code'] = 'function girdDecelGuide' in aijs
    res['version']['rob20'] = '[ROB20] Roberts J.W.' in aijs
    logjs = urllib.request.urlopen(root + 'js/views/log.js?cb=' + stamp, timeout=40).read().decode('utf-8')
    res['version']['blocks'] = ('function serveReturnBlock' in logjs) and ('function girdBlock' in logjs)
    print('version:', res['version'])
    check('배포: sw bm-v1.162.0', 'bm-v1.162.0' in res['version']['sw'], res['version']['sw'])
    check('배포: styles.css?v=20261209-6', res['version']['css_new'])
    check('배포: ai.js 에 serveReturnGuide·girdDecelGuide·[ROB20]',
          res['version']['serve_code'] and res['version']['gird_code'] and res['version']['rob20'])
    check('배포: log.js 에 serveReturnBlock·girdBlock', res['version']['blocks'])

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
            pg.goto(BASE + '&vw=%d' % vw, wait_until='networkidle')
            pg.wait_for_timeout(1400)
            guest = pg.locator('.start__guest')
            if guest.count():
                guest.first.click()
                pg.wait_for_timeout(2200)
            for _ in range(3):
                c = pg.locator('#sheet [data-close]')
                if c.count():
                    c.first.click()
                    pg.wait_for_timeout(350)
                else:
                    break
            # 오늘 일지 — 리시브·스매시 약점 + 어깨 통증 + 강도 8/100분 → 두 카드 모두 켜짐
            pg.evaluate("""() => {
              const st = BM.app.ctx.store.state;
              st.ui.tab = 'log';
              const d = st.drafts.log;
              d.date = BM.util.ymd();
              d.cond = 6; d.intensity = 8; d.minutes = 100;
              d.done = d.done || [];
              d.pain = ['어깨'];
              d.weakness = ['리시브', '스매시'];
              d.note = '';
              BM.app.ctx.store.actions.analyze();
              BM.app.repaint();
            }""")
            pg.wait_for_timeout(1000)
            data = pg.evaluate(probe_js)
            data['console_errors'] = errs[:]
            data['csp_errors'] = csp[:]
            data['page_errors'] = page_errs[:]
            res['viewports'][str(vw)] = data
            res['console_errors'] += errs
            res['csp_errors'] += csp
            res['page_errors'] += page_errs
            print('%dx%d' % (vw, vh), 'serve', data['serveCount'], data['serveLevel'],
                  '| gird', data['girdCount'], data['girdLevel'], '| docW', data['docW'],
                  '| errs', len(errs), len(csp), len(page_errs), flush=True)
            cache_keys = pg.evaluate("async () => { try { return await caches.keys(); } catch (e) { return []; } }")
            data['cacheKeys'] = cache_keys
            res['viewports'][str(vw)] = data
            check('%d 버전 일치 (app v1.162.0 · 서비스워커 bm-v1.162.0 캐시)' % vw,
                  data['appVersion'] == 'v1.162.0' and any('1.162.0' in k for k in cache_keys),
                  '%s / %s / ctrl=%s' % (data['appVersion'], cache_keys, data['swControlled']))
            check('%d 리시브 카드 1장 · 약점 단계 · 자세히 보기 안 · 접힌 상태' % vw,
                  data['serveCount'] == 1 and data['serveLevel'] == 'skill' and data['serveInDetail']
                  and data['serveFoldClosed'] is True,
                  '%d/%s/%s/%s' % (data['serveCount'], data['serveLevel'], data['serveInDetail'], data['serveFoldClosed']))
            check('%d 리시브 카드 문구 (0.18초 · 라켓 보기 · 참고 논문)' % vw,
                  '0.18초' in data['serveBody'] and '참고 논문' in data['serveBody'] and '라켓 보기' in data['serveHead'],
                  data['serveHead'])
            check('%d 어깨 카드 1장 · 통증 단계 · 관절 보호 접기 안 맨 위' % vw,
                  data['girdCount'] == 1 and data['girdLevel'] == 'pain' and data['girdInGuard'],
                  '%d/%s/%s' % (data['girdCount'], data['girdLevel'], data['girdInGuard']))
            check('%d 어깨 카드 문구 (각도 재기 · 감속 순서 · 한 번만)' % vw,
                  '각도 재기' in data['girdBody'] and '감속' in data['girdBody'] and 'Guermont' in data['girdBody'],
                  data['girdHead'])
            check('%d 진단에 리시브 첫발 한 줄' % vw,
                  any('리시브' in x for x in data['insightLabels']), data['insightLabels'])
            check('%d 가로 넘침 0' % vw, data['docW'] <= vw, 'docW=%d' % data['docW'])
            check('%d 카드 안 삐져나온 요소 0' % vw,
                  not data['serveSpill'] and not data['girdSpill'],
                  (data['serveSpill'], data['girdSpill']))
            check('%d 콘솔 오류 0 · CSP 0 · 예외 0' % vw,
                  not errs and not csp and not page_errs,
                  (errs[:2], csp[:2], page_errs[:2]))

            # ---------- 캡처 ----------
            for _ in range(2):
                sh = pg.locator('#sheet [data-close]')
                if sh.count():
                    sh.first.click()
                    pg.wait_for_timeout(300)
                else:
                    break
            if vw == 390:
                pg.evaluate("""() => {
                  const g = document.querySelector('[data-fold="guard"]');
                  if (g) g.open = true;
                  const el = document.querySelector('[data-gird]');
                  if (el) { el.scrollIntoView({ block: 'start' }); document.scrollingElement.scrollTop -= 80; }
                }""")
                pg.wait_for_timeout(500)
                shot = os.path.join(OUT, 'live-v162-gird-390.png')
                pg.screenshot(path=shot)
                res['shots'].append(shot)
                pg.evaluate("""() => {
                  const ai = document.querySelector('[data-fold="ai-detail"]');
                  if (ai) ai.open = true;
                  const f = document.querySelector('details[data-fold="serve-return"]');
                  if (f) f.open = true;
                  const el = document.querySelector('[data-serve-return]');
                  if (el) { el.scrollIntoView({ block: 'start' }); document.scrollingElement.scrollTop -= 80; }
                }""")
                pg.wait_for_timeout(500)
                shot = os.path.join(OUT, 'live-v162-serve-390.png')
                pg.screenshot(path=shot)
                res['shots'].append(shot)
            else:
                pg.evaluate("""() => {
                  const ai = document.querySelector('[data-fold="ai-detail"]');
                  if (ai) ai.open = true;
                  const g = document.querySelector('[data-fold="guard"]');
                  if (g) g.open = true;
                  const el = document.querySelector('[data-gird]');
                  if (el) { el.scrollIntoView({ block: 'start' }); document.scrollingElement.scrollTop -= 70; }
                }""")
                pg.wait_for_timeout(500)
                shot = os.path.join(OUT, 'live-v162-ai-320.png')
                pg.screenshot(path=shot)
                res['shots'].append(shot)
            pg.close()
        b.close()

    passed = sum(1 for c in res['checks'] if c['ok'])
    total = len(res['checks'])
    print('checks: %d/%d' % (passed, total))
    res['passed'] = passed
    res['total'] = total
    out = os.path.join(OUT, 'v1162_live.json')
    with open(out, 'w', encoding='utf-8') as f:
        json.dump(res, f, ensure_ascii=False, indent=1)
    print('json:', out)
    print('shots:', res['shots'])


if __name__ == '__main__':
    main()
