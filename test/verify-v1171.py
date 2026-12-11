#!/usr/bin/env python3
"""bm-v1.171.0 라이브 점검 — 점프 착지 발 각도·아킬레스건 보호 카드(data-landing).

  390×844 · 320×568 두 화면에서
   · 버전 (sw bm-v1.171.0 / app v1.171.0 / styles.css?v=20261211-1 / TWA 1.171.0(167))
   · 아킬레스건을 오늘 통증으로 + 강도 8/80분 → data-landing="pain" 카드가
       '자세히 보기' 안, 스매시 카드 뒤·스플릿 스텝 앞에 접혀서 서고 진단은 통증 줄 바로 뒤
   · 스매시 약점 → data-landing="weak" · 시저스 메모 → data-landing="note"
   · 관계없는 약점·메모·훈련(코어) → 카드 0장
   · 카드 안 오른쪽으로 삐져나간 요소 0 · 가로 넘침 0 · 콘솔 오류 0 · CSP 위반 0 · 예외 0
   · 화면에 N/kg·p값 없음(맨 아래 참고 논문 한 줄만)
   · 대표 캡처 390·320

  실행(라이브): python3 test/verify-v1171.py
"""
import datetime
import json
import os
import urllib.request

from playwright.sync_api import sync_playwright

OUT = os.environ.get('V1171_OUT') or '/workspace/downloads'
BASE = os.environ.get('BASE') or 'https://csw42060713-byte.github.io/badminton/?nocache=1171'

probe_js = """() => {
  const q = (s) => document.querySelector(s);
  const all = (s) => Array.from(document.querySelectorAll(s));
  const land = q('[data-landing]');
  const smash = q('[data-smash-point]');
  const pushoff = q('[data-pushoff]');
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
    landCount: all('[data-landing]').length,
    landLevel: land ? land.getAttribute('data-landing') : '',
    landInDetail: !!(land && aiDetail && aiDetail.contains(land)),
    landFoldClosed: land ? !land.querySelector('details[data-fold="landing"]').open : null,
    landAfterSmash: !!(land && smash) && (land.compareDocumentPosition(smash) & Node.DOCUMENT_POSITION_PRECEDING) > 0,
    landBeforePush: !!(land && pushoff) && (land.compareDocumentPosition(pushoff) & Node.DOCUMENT_POSITION_FOLLOWING) > 0,
    landHead: txt(land).slice(0, 260),
    landBody: txt(land),
    landBox: box(land),
    landSpill: spill(land),
    aiSummary: aiDetail ? txt(aiDetail.querySelector('.fold__sum')) : '',
    insightLabels: all('.insight__l').map((n) => (n.textContent || '').trim()),
    rehabLines: all('.care__col').filter((c) => (c.querySelector('h4') || {}).textContent === '회복')
      .map((c) => Array.from(c.querySelectorAll('li')).map((n) => (n.textContent || '').trim())).flat(),
    bodyText: (document.body.textContent || '').replace(/\\s+/g, ' '),
    foldCount: all('details.fold').length
  };
}"""

SET_DRAFT = """(cfg) => {
  const st = BM.app.ctx.store.state;
  st.ui.tab = 'log';
  const d = st.drafts.log;
  d.date = BM.util.ymd();
  d.cond = cfg.cond == null ? 6 : cfg.cond;
  d.intensity = cfg.intensity == null ? 6 : cfg.intensity;
  d.minutes = cfg.minutes == null ? 60 : cfg.minutes;
  d.done = cfg.done || [];
  d.pain = cfg.pain || [];
  d.weakness = cfg.weakness || [];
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
    res['version']['css_new'] = 'styles.css?v=20261211-1' in html
    aijs = urllib.request.urlopen(root + 'js/ai.js?cb=' + stamp, timeout=40).read().decode('utf-8')
    res['version']['landing_code'] = 'function landingGuide' in aijs
    res['version']['kald22'] = '[KALD22] Kaldau N.C.' in aijs
    logjs = urllib.request.urlopen(root + 'js/views/log.js?cb=' + stamp, timeout=40).read().decode('utf-8')
    res['version']['block'] = 'function landingBlock' in logjs
    twaj = json.loads(urllib.request.urlopen(root + 'twa-manifest.json?cb=' + stamp, timeout=40).read().decode('utf-8'))
    res['version']['twa'] = [twaj.get('appVersionName'), twaj.get('appVersionCode')]
    print('version:', res['version'], flush=True)
    check('배포: sw bm-v1.171.0', 'bm-v1.171.0' in res['version']['sw'], res['version']['sw'])
    check('배포: styles.css?v=20261211-1', res['version']['css_new'])
    check('배포: ai.js 에 landingGuide·[KALD22]',
          res['version']['landing_code'] and res['version']['kald22'])
    check('배포: log.js 에 landingBlock', res['version']['block'])
    check('배포: TWA 1.171.0(167)', res['version']['twa'] == ['1.171.0', 167], res['version']['twa'])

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
            # ① 아킬레스건 오늘 통증 + 강도 8/80분 — 브레이크 단계
            pg.evaluate(SET_DRAFT, {'weakness': [], 'pain': ['아킬레스건'], 'intensity': 8, 'minutes': 80})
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
            print('%dx%d' % (vw, vh), 'landing', data['landCount'], data['landLevel'],
                  '| afterSmash', 1 if data['landAfterSmash'] else 0, '| docW', data['docW'],
                  '| errs', len(errs), len(csp), len(page_errs), flush=True)
            check('%d 버전 일치 (app v1.171.0 · 서비스워커 bm-v1.171.0 캐시)' % vw,
                  data['appVersion'] == 'v1.171.0' and any('1.171.0' in k for k in cache_keys),
                  '%s / %s / ctrl=%s' % (data['appVersion'], cache_keys, data['swControlled']))
            check('%d 착지 카드 1장 · 통증 단계 · 자세히 보기 안 · 접힌 상태' % vw,
                  data['landCount'] == 1 and data['landLevel'] == 'pain' and data['landInDetail']
                  and data['landFoldClosed'] is True,
                  '%d/%s/%s/%s' % (data['landCount'], data['landLevel'], data['landInDetail'], data['landFoldClosed']))
            check('%d 착지 카드 문구 (제목·70~80도·1초·참고 논문)' % vw,
                  '점프 착지 발 각도 · 아킬레스건 보호' in data['landBody'] and '70~80' in data['landBody']
                  and '1초' in data['landBody'] and '참고 논문' in data['landBody'],
                  data['landHead'])
            check('%d 진단: 오늘 통증 바로 뒤에 착지 한 줄' % vw,
                  (lambda ls: ('오늘 통증: 아킬레스건' in ls) and
                   (ls.index('오늘 통증: 아킬레스건') + 1 < len(ls)) and
                   (ls[ls.index('오늘 통증: 아킬레스건') + 1] == '점프 착지 발 각도 · 아킬레스건 보호'))(data['insightLabels']),
                  data['insightLabels'])
            check('%d 진단 여섯 줄 안' % vw, len(data['insightLabels']) <= 6, len(data['insightLabels']))
            check('%d 회복 처방 여섯 줄 이하 (통증 날 기존 처방 유지)' % vw,
                  len(data['rehabLines']) <= 6, data['rehabLines'][:6])
            check('%d 착지 카드 본문에 N/kg·p값·DOI 없음' % vw,
                  ('N/kg' not in data['landBody'] and 'p=0' not in data['landBody']
                   and 'p = 0' not in data['landBody'] and 'DOI' not in data['landBody']),
                  data['landBody'][-160:])
            check('%d 가로 넘침 0' % vw, data['docW'] <= vw, 'docW=%d' % data['docW'])
            check('%d 카드 안 삐져나온 요소 0' % vw, not data['landSpill'], data['landSpill'])
            check('%d 콘솔 오류 0 · CSP 0 · 예외 0' % vw,
                  not errs and not csp and not page_errs,
                  (errs[:2], csp[:2], page_errs[:2]))

            # ② 스매시 약점 — 약점 단계(스매시 카드 뒤·스플릿 스텝 앞)
            pg.evaluate(SET_DRAFT, {'weakness': ['스매시'], 'pain': [], 'intensity': 7, 'minutes': 70})
            pg.wait_for_timeout(900)
            weak = pg.evaluate(probe_js)
            res['viewports'][str(vw)]['weak'] = weak
            check('%d 스매시 약점: 착지 카드(weak) 1장 · 스매시 카드 뒤' % vw,
                  weak['landCount'] == 1 and weak['landLevel'] == 'weak' and weak['landAfterSmash'],
                  '%d/%s/%s' % (weak['landCount'], weak['landLevel'], weak['landAfterSmash']))
            check('%d 스매시 약점: 진단 여섯 줄 안 · 가로 넘침 0' % vw,
                  len(weak['insightLabels']) <= 6 and weak['docW'] <= vw,
                  '%d/%d' % (len(weak['insightLabels']), weak['docW']))
            check('%d 스매시 약점: 회복 처방에 착지 한 줄' % vw,
                  any(str(x).startswith('점프 착지') for x in weak['rehabLines']), weak['rehabLines'][:6])

            # ③ 시저스 메모 — 메모 단계
            pg.evaluate(SET_DRAFT, {'weakness': ['풋워크'], 'pain': [], 'note': '시저스 킥 착지 연습했어'})
            pg.wait_for_timeout(900)
            note = pg.evaluate(probe_js)
            res['viewports'][str(vw)]['note'] = note
            check('%d 메모 단계: 착지 카드(note) 1장 · 진단 여섯 줄 안' % vw,
                  note['landCount'] == 1 and note['landLevel'] == 'note' and len(note['insightLabels']) <= 6,
                  '%d/%s/%d' % (note['landCount'], note['landLevel'], len(note['insightLabels'])))
            check('%d 메모 단계 카드에 시저스 문장' % vw, '시저스' in note['landBody'], note['landHead'])
            check('%d 메모 단계 가로 넘침 0 · 삐져나온 요소 0' % vw,
                  note['docW'] <= vw and not note['landSpill'], 'docW=%d' % note['docW'])

            # ④ 꺼진 날 — 관계없는 약점·메모·훈련(코어)
            pg.evaluate(SET_DRAFT, {'weakness': ['서브'], 'pain': [], 'done': ['코어'],
                                    'note': '가벼운 스트록 위주', 'intensity': 5, 'minutes': 40})
            pg.wait_for_timeout(800)
            off = pg.evaluate(probe_js)
            res['viewports'][str(vw)]['off'] = {'landCount': off['landCount'], 'insightLabels': off['insightLabels'],
                                                'aiSummary': off['aiSummary'], 'docW': off['docW']}
            check('%d 꺼진 날: 착지 카드 0장 · 진단·요약에도 없음' % vw,
                  off['landCount'] == 0 and not any('점프 착지' in x for x in off['insightLabels'])
                  and '착지 발끝' not in off['aiSummary'],
                  '%d / %s / %s' % (off['landCount'], off['insightLabels'], off['aiSummary']))
            check('%d 꺼진 날 콘솔 오류 0 · 예외 0' % vw, not errs and not page_errs, (errs[:2], page_errs[:2]))

            # ---------- 캡처 (다시 통증 날로) ----------
            pg.evaluate(SET_DRAFT, {'weakness': [], 'pain': ['아킬레스건'], 'intensity': 8, 'minutes': 80})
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
              const f = document.querySelector('details[data-fold="landing"]');
              if (f) f.open = true;
              const el = document.querySelector('[data-landing]');
              if (el) { el.scrollIntoView({ block: 'start' }); document.scrollingElement.scrollTop -= 80; }
            }""")
            pg.wait_for_timeout(600)
            shot = os.path.join(OUT, 'live-v1171-landing-%d.png' % vw)
            pg.screenshot(path=shot)
            res['shots'].append(shot)
            # 접힌 겉면 한 장
            pg.evaluate("""() => {
              const f = document.querySelector('details[data-fold="landing"]');
              if (f) f.open = false;
              const el = document.querySelector('[data-landing]');
              if (el) { el.scrollIntoView({ block: 'center' }); }
            }""")
            pg.wait_for_timeout(500)
            shot2 = os.path.join(OUT, 'live-v1171-landing-%d-folded.png' % vw)
            pg.screenshot(path=shot2)
            res['shots'].append(shot2)
            pg.close()
        b.close()

    passed = sum(1 for c in res['checks'] if c['ok'])
    total = len(res['checks'])
    print('checks: %d/%d' % (passed, total))
    res['passed'] = passed
    res['total'] = total
    out = os.path.join(OUT, 'v1171_live.json')
    with open(out, 'w', encoding='utf-8') as f:
        json.dump(res, f, ensure_ascii=False, indent=1)
    print('json:', out)
    print('shots:', res['shots'])


if __name__ == '__main__':
    main()
