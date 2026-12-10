#!/usr/bin/env python3
"""bm-v1.169.0 라이브 점검 — 같은 자세, 다른 타구(기만 · data-deception) 카드.

  390×844 · 320×568 두 화면에서
   · 버전 (sw bm-v1.169.0 / app v1.169.0 / styles.css?v=20261210-5 / TWA 1.169.0(165))
   · 오늘 일지: 드롭·리시브 약점 + 강도 6/60분 → data-deception="skill" 카드가
       '자세히 보기' 안, 리시브 카드 뒤에 접혀서 서고 진단에도 한 줄이 선다
   · 메모만 있는 날: 약점을 풋워크로 바꾸고 메모에 '기만' → data-deception="note" 카드
   · 카드 안에서 오른쪽으로 삐져나간 요소 0 · 가로 넘침 0 · 콘솔 오류 0 · CSP 위반 0 · 예외 0
   · 대표 캡처 390·320

  실행(라이브): python3 test/verify-v1169.py
"""
import datetime
import json
import os
import urllib.request

from playwright.sync_api import sync_playwright

OUT = os.environ.get('V1169_OUT') or '/workspace/downloads'
BASE = os.environ.get('BASE') or 'https://csw42060713-byte.github.io/badminton/?nocache=1169'

probe_js = """() => {
  const q = (s) => document.querySelector(s);
  const all = (s) => Array.from(document.querySelectorAll(s));
  const dec = q('[data-deception]');
  const serve = q('[data-serve-return]');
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
    decCount: all('[data-deception]').length,
    decLevel: dec ? dec.getAttribute('data-deception') : '',
    decInDetail: !!(dec && aiDetail && aiDetail.contains(dec)),
    decFoldClosed: dec ? !dec.querySelector('details[data-fold="deception"]').open : null,
    decAfterServe: !!(dec && serve) && (dec.compareDocumentPosition(serve) & Node.DOCUMENT_POSITION_PRECEDING) > 0,
    decHead: txt(dec).slice(0, 240),
    decBody: txt(dec),
    decBox: box(dec),
    decSpill: spill(dec),
    aiSummary: aiDetail ? txt(aiDetail.querySelector('.fold__sum')) : '',
    insightLabels: all('.insight__l').map((n) => (n.textContent || '').trim()),
    analysisRehab: (window.BM && BM.app && BM.app.ctx && BM.app.ctx.analysis && BM.app.ctx.analysis.care)
      ? BM.app.ctx.analysis.care.rehab : [],
    hasRehabText: (document.body.textContent || '').indexOf('기만 — 같은 백스윙') >= 0,
    rehabLines: all('.care__col').filter((c) => (c.querySelector('h4') || {}).textContent === '회복')
      .map((c) => Array.from(c.querySelectorAll('li')).map((n) => (n.textContent || '').trim())).flat(),
    foldCount: all('details.fold').length
  };
}"""

SET_DRAFT = """(cfg) => {
  const st = BM.app.ctx.store.state;
  st.ui.tab = 'log';
  const d = st.drafts.log;
  d.date = BM.util.ymd();
  d.cond = 6; d.intensity = 6; d.minutes = 60;
  d.done = d.done || [];
  d.pain = [];
  d.weakness = cfg.weakness;
  d.note = cfg.note || '';
  BM.app.ctx.store.actions.analyze();
  BM.app.repaint();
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
    res['version']['css_new'] = 'styles.css?v=20261210-5' in html
    aijs = urllib.request.urlopen(root + 'js/ai.js?cb=' + stamp, timeout=40).read().decode('utf-8')
    res['version']['deception_code'] = 'function deceptionGuide' in aijs
    res['version']['park19'] = '[PARK19] Park S.H.' in aijs
    logjs = urllib.request.urlopen(root + 'js/views/log.js?cb=' + stamp, timeout=40).read().decode('utf-8')
    res['version']['block'] = 'function deceptionBlock' in logjs
    twaj = json.loads(urllib.request.urlopen(root + 'twa-manifest.json?cb=' + stamp, timeout=40).read().decode('utf-8'))
    res['version']['twa'] = [twaj.get('appVersionName'), twaj.get('appVersionCode')]
    print('version:', res['version'])
    check('배포: sw bm-v1.169.0', 'bm-v1.169.0' in res['version']['sw'], res['version']['sw'])
    check('배포: styles.css?v=20261210-5', res['version']['css_new'])
    check('배포: ai.js 에 deceptionGuide·[PARK19]',
          res['version']['deception_code'] and res['version']['park19'])
    check('배포: log.js 에 deceptionBlock', res['version']['block'])
    check('배포: TWA 1.169.0(165)', res['version']['twa'] == ['1.169.0', 165], res['version']['twa'])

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
            # ① 드롭·리시브 약점 — 기만 카드(약점 단계)
            pg.evaluate(SET_DRAFT, {'weakness': ['드롭', '리시브'], 'note': ''})
            pg.wait_for_timeout(1000)
            data = pg.evaluate(probe_js)
            data['console_errors'] = errs[:]
            data['csp_errors'] = csp[:]
            data['page_errors'] = page_errs[:]
            cache_keys = pg.evaluate("async () => { try { return await caches.keys(); } catch (e) { return []; } }")
            data['cacheKeys'] = cache_keys
            res['viewports'][str(vw)] = data
            res['console_errors'] += errs
            res['csp_errors'] += csp
            res['page_errors'] += page_errs
            print('%dx%d' % (vw, vh), 'deception', data['decCount'], data['decLevel'],
                  '| serve', 1 if data['decAfterServe'] else 0, '| docW', data['docW'],
                  '| errs', len(errs), len(csp), len(page_errs), flush=True)
            check('%d 버전 일치 (app v1.169.0 · 서비스워커 bm-v1.169.0 캐시)' % vw,
                  data['appVersion'] == 'v1.169.0' and any('1.169.0' in k for k in cache_keys),
                  '%s / %s / ctrl=%s' % (data['appVersion'], cache_keys, data['swControlled']))
            check('%d 기만 카드 1장 · 약점 단계 · 자세히 보기 안 · 접힌 상태' % vw,
                  data['decCount'] == 1 and data['decLevel'] == 'skill' and data['decInDetail']
                  and data['decFoldClosed'] is True,
                  '%d/%s/%s/%s' % (data['decCount'], data['decLevel'], data['decInDetail'], data['decFoldClosed']))
            check('%d 기만 카드가 리시브 카드 뒤에 선다' % vw, data['decAfterServe'])
            check('%d 기만 카드 문구 (같은 자세·라켓면·참고 논문)' % vw,
                  '같은 자세, 다른 타구 — 기만' in data['decBody'] and '라켓면' in data['decBody']
                  and '참고 논문' in data['decBody'],
                  data['decHead'])
            check('%d 진단에 기만 한 줄' % vw,
                  any('기만' in x for x in data['insightLabels']), data['insightLabels'])
            check('%d 회복 처방에 기만 한 줄' % vw,
                  data['hasRehabText'] and any(str(x).startswith('기만') for x in data['rehabLines']),
                  'text=%s rehab=%s' % (data['hasRehabText'], data['rehabLines'][:4]))
            check('%d 가로 넘침 0' % vw, data['docW'] <= vw, 'docW=%d' % data['docW'])
            check('%d 카드 안 삐져나온 요소 0' % vw, not data['decSpill'], data['decSpill'])
            check('%d 콘솔 오류 0 · CSP 0 · 예외 0' % vw,
                  not errs and not csp and not page_errs,
                  (errs[:2], csp[:2], page_errs[:2]))

            # ② 메모만 있는 날 — 기만 카드(메모 단계) · 약점은 풋워크
            pg.evaluate(SET_DRAFT, {'weakness': ['풋워크'], 'note': '상대가 페이크를 많이 써서 계속 속았어'})
            pg.wait_for_timeout(900)
            note = pg.evaluate(probe_js)
            res['viewports'][str(vw)]['note'] = note
            check('%d 메모 단계: 기만 카드 1장(note) · 진단 여섯 줄 안' % vw,
                  note['decCount'] == 1 and note['decLevel'] == 'note' and len(note['insightLabels']) <= 6,
                  '%d/%s/%d' % (note['decCount'], note['decLevel'], len(note['insightLabels'])))
            check('%d 메모 단계 카드에 페이크 문장' % vw, '페이크' in note['decBody'], note['decHead'])
            check('%d 메모 단계 가로 넘침 0 · 삐져나온 요소 0' % vw,
                  note['docW'] <= vw and not note['decSpill'], 'docW=%d' % note['docW'])

            # ③ 꺼진 날 — 관계없는 약점·메모면 카드가 없다
            pg.evaluate(SET_DRAFT, {'weakness': ['풋워크'], 'note': '가벼운 스트록 위주'})
            pg.wait_for_timeout(800)
            off = pg.evaluate(probe_js)
            res['viewports'][str(vw)]['off'] = {'decCount': off['decCount'], 'insightLabels': off['insightLabels']}
            check('%d 꺼진 날: 기만 카드 0장 · 진단에도 없음' % vw,
                  off['decCount'] == 0 and not any('기만' in x for x in off['insightLabels']),
                  '%d / %s' % (off['decCount'], off['insightLabels']))
            check('%d 꺼진 날 콘솔 오류 0 · 예외 0' % vw, not errs and not page_errs, (errs[:2], page_errs[:2]))

            # ---------- 캡처 (다시 약점 단계로) ----------
            pg.evaluate(SET_DRAFT, {'weakness': ['드롭', '리시브'], 'note': ''})
            pg.wait_for_timeout(800)
            for _ in range(2):
                sh = pg.locator('#sheet [data-close]')
                if sh.count():
                    sh.first.click()
                    pg.wait_for_timeout(300)
                else:
                    break
            pg.evaluate("""() => {
              const ai = document.querySelector('[data-fold="ai-detail"]');
              if (ai) ai.open = true;
              const f = document.querySelector('details[data-fold="deception"]');
              if (f) f.open = true;
              const el = document.querySelector('[data-deception]');
              if (el) { el.scrollIntoView({ block: 'start' }); document.scrollingElement.scrollTop -= 80; }
            }""")
            pg.wait_for_timeout(600)
            shot = os.path.join(OUT, 'v1169-%dx%d-deception.png' % (vw, vh))
            pg.screenshot(path=shot)
            res['shots'].append(shot)
            # 접힌 겉면 한 장
            pg.evaluate("""() => {
              const f = document.querySelector('details[data-fold="deception"]');
              if (f) f.open = false;
              const el = document.querySelector('[data-deception]');
              if (el) { el.scrollIntoView({ block: 'center' }); }
            }""")
            pg.wait_for_timeout(500)
            shot2 = os.path.join(OUT, 'v1169-%dx%d-deception-folded.png' % (vw, vh))
            pg.screenshot(path=shot2)
            res['shots'].append(shot2)
            pg.close()
        b.close()

    passed = sum(1 for c in res['checks'] if c['ok'])
    total = len(res['checks'])
    print('checks: %d/%d' % (passed, total))
    res['passed'] = passed
    res['total'] = total
    out = os.path.join(OUT, 'v1169_live.json')
    with open(out, 'w', encoding='utf-8') as f:
        json.dump(res, f, ensure_ascii=False, indent=1)
    print('json:', out)
    print('shots:', res['shots'])


if __name__ == '__main__':
    main()
