#!/usr/bin/env python3
"""bm-v1.143.0 라이브 점검 — 390×844 · 어깨 브레이크 AI 코칭

  ① 배포본 버전(bm-v1.143.0 / app v1.143.0)
  ② 어깨 통증 일지 → 관절 보호 카드 안 '오늘 어깨 브레이크' 세 동작 + 오늘 강도
  ③ 진단 한 줄·스트레칭 처방에 같은 코칭
  ④ 강도 9 / 120분 날은 '센 날' 단계, 드라이브만 고른 가벼운 날은 꺼짐(기존 화면 그대로)
  ⑤ 콘솔 에러 0 · CSP 위반 0 · 가로 넘침 0
  ⑥ 캡처: downloads/preview-1143-ai.png

  실행(로컬): V1143_BASE=http://127.0.0.1:8123/ LD_LIBRARY_PATH=... python3 test/v1143-live.py
  실행(라이브): LD_LIBRARY_PATH=... python3 test/v1143-live.py
"""
import json
import os

from playwright.sync_api import sync_playwright

BASE = os.environ.get('V1143_BASE') or 'https://csw42060713-byte.github.io/badminton/?nocache=1143'
OUT = '/workspace/downloads'
TAG = os.environ.get('V1143_TAG') or 'preview-1143'

errors, page_errors, bad_http = [], [], []
checks = []


def check(name, ok, detail=''):
    checks.append({'name': name, 'ok': bool(ok), 'detail': str(detail)[:400]})
    print(('  OK  ' if ok else '  FAIL ') + name + ((' / ' + str(detail)[:240]) if detail else ''), flush=True)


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
    pg.wait_for_timeout(3000)
    ver = pg.evaluate("""() => fetch('sw.js', {cache:'no-store'}).then(r => r.text()).then(t => {
      const m = t.match(/var VERSION = '(bm-v[0-9.]+)'/);
      return { sw: m ? m[1] : '?', app: BM.app.version };
    })""")
    print('version', ver, flush=True)
    check('버전 bm-v1.143.0 / v1.143.0', ver.get('sw') == 'bm-v1.143.0' and ver.get('app') == 'v1.143.0', ver)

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

    # ---------- ② 어깨 통증 + 머리 위 샷 날 ----------
    pg.evaluate("""() => {
      BM.app.ctx.store.actions.setDraft({ date: BM.util.ymd(), cond: 6, intensity: 8, minutes: 100,
        done: ['스트록', '풋워크'], weakness: ['스매시'], pain: ['어깨'],
        note: '어깨 브레이크 라이브 점검' });
      BM.app.ctx.store.actions.analyze();
      BM.app.repaint();
    }""")
    pg.wait_for_timeout(700)
    pg.tap('[data-tab="log"]')
    pg.wait_for_timeout(1300)

    info = pg.evaluate("""() => {
      const an = BM.app.ctx.store.state.analysis || {};
      const s = an.shoulderBrake || {};
      const g = (an.guard || {}).shoulder || {};
      return { on: !!s.on, level: s.level, tier: s.tier, label: s.label,
               names: (s.items || []).map(function (i) { return i.name; }),
               insight: (an.insights || []).some(function (i) { return i.label === '어깨 브레이크'; }),
               stretch: (an.care && an.care.stretch || []).some(function (x) { return x.indexOf('어깨 브레이크') >= 0; }),
               card: !!((g.brakeToday || {}).on), drills: ((an.drills || {}).drills || []).length };
    }""")
    print('[1] shoulder', json.dumps(info, ensure_ascii=False), flush=True)
    check('어깨 통증 날 켜짐(pain)', info.get('on') and info.get('level') == 'pain', info.get('level'))
    check('관절 카드에 오늘 브레이크', info.get('card'))
    check('세 동작', len(info.get('names') or []) == 3, info.get('names'))
    check('진단 한 줄', info.get('insight'))
    check('스트레칭 처방 한 줄', info.get('stretch'))
    check('추천 드릴은 3개 그대로', info.get('drills') == 3, info.get('drills'))

    pg.evaluate("""() => {
      const fold = document.querySelector('[data-region="analysis"] [data-fold="guard"]');
      if (fold) { fold.open = true; const y = fold.getBoundingClientRect().top + window.scrollY - 74;
        window.scrollTo(0, Math.max(0, y)); }
    }""")
    pg.wait_for_timeout(900)
    fold = pg.evaluate("""() => {
      const f = document.querySelector('[data-region="analysis"] [data-fold="guard"]');
      return f ? { open: f.open, text: f.innerText } : null;
    }""")
    text = (fold or {}).get('text', '')
    check('접기 열림', bool(fold and fold['open']))
    check('오늘 어깨 브레이크 소제목', '오늘 어깨 브레이크' in text)
    check('① 뒤쪽 어깨 풀기 30초 × 3', '옆으로 누워 뒤쪽 어깨 풀기 (30초 × 3)' in text)
    check('② 팔 가슴 앞으로 당기기', '팔 가슴 앞으로 당기기 (30초 × 좌우 2)' in text)
    check('③ 급수 세트(B조 → C조~A조 12회 × 3)', '밴드 어깨 브레이크 (3초 천천히 · 12회 × 3)' in text)
    check('오늘 강도 안내', '오늘 강도' in text and '절반으로' in text)
    check('참고 논문 한 줄', 'Guermont 2023' in text)
    check('어려운 말 없음', not any(w in text for w in ['GIRD', 'FR240', '원심성', '관절낭', '외회전', 'HRmax']))
    print('    overflow(접기)', overflow(), flush=True)

    # 카드가 보이는 위치로 스크롤해서 캡처
    pg.evaluate("""() => {
      const box = document.querySelector('[data-shoulder-brake]');
      if (box) { const y = box.getBoundingClientRect().top + window.scrollY - 80; window.scrollTo(0, Math.max(0, y)); }
    }""")
    pg.wait_for_timeout(600)
    cap = os.path.join(OUT, TAG + '-ai.png')
    pg.screenshot(path=cap)
    print('saved', cap, flush=True)
    check('가로 넘침 0 (카드)', overflow() <= 0, overflow())

    # 카드 전체 한 장 더 (요소 캡처)
    el = pg.locator('[data-shoulder-brake]')
    if el.count():
        el.first.screenshot(path=os.path.join(OUT, TAG + '-ai-card.png'))
        print('saved', TAG + '-ai-card.png', flush=True)

    # 진단 한 줄도 한 장 (어깨 브레이크)
    pg.evaluate("""() => {
      const region = document.querySelector('[data-region="analysis"]');
      if (region) region.scrollIntoView({block: 'start'});
    }""")
    pg.wait_for_timeout(500)
    ins = pg.evaluate("""() => {
      const fold = document.querySelector('[data-region="analysis"] [data-fold="ai-detail"]');
      if (fold) fold.open = true;
      const rows = Array.from(document.querySelectorAll('[data-region="analysis"] ul.insights > li.insight'));
      const row = rows.filter(function (r) { return r.innerText.indexOf('어깨 브레이크') >= 0; })[0];
      if (!row) return null;
      const y = row.getBoundingClientRect().top + window.scrollY - 160;
      window.scrollTo(0, Math.max(0, y));
      return row.innerText.split(String.fromCharCode(10)).join(' | ');
    }""")
    check('진단 줄 화면에 보임', bool(ins), ins)
    pg.wait_for_timeout(500)
    pg.screenshot(path=os.path.join(OUT, TAG + '-ai-insight.png'))
    print('saved', TAG + '-ai-insight.png', flush=True)

    # ---------- ③ 강도 9 · 120분 (센 날) / 드라이브 가벼운 날(꺼짐) ----------
    cases = pg.evaluate("""() => {
      function run(d) {
        const an = BM.ai.analyze({ draft: d, records: [], level: 'B조', discipline: '복식', nick: '승우' });
        return { on: !!an.shoulderBrake.on, level: an.shoulderBrake.level,
                 advice: an.shoulderBrake.advice,
                 card: !!((an.guard.shoulder || {}).brakeToday || {}).on };
      }
      return {
        hard: run({ date: BM.util.ymd(), cond: 6, intensity: 9, minutes: 60, pain: [], weakness: [] }),
        long: run({ date: BM.util.ymd(), cond: 6, intensity: 6, minutes: 120, pain: [], weakness: [] }),
        driveLight: run({ date: BM.util.ymd(), cond: 7, intensity: 5, minutes: 60, pain: [], weakness: ['드라이브'] }),
        none: run({ date: BM.util.ymd(), cond: 7, intensity: 5, minutes: 40, pain: [], weakness: ['헤어핀'] }),
        note: run({ date: BM.util.ymd(), cond: 6, intensity: 5, minutes: 50, pain: [], weakness: [], note: '어깨가 묵직했다' })
      };
    }""")
    print('[2] cases', json.dumps(cases, ensure_ascii=False), flush=True)
    check('강도 9 → 센 날(load)', cases['hard']['on'] and cases['hard']['level'] == 'load', cases['hard'])
    check('120분 → 센 날(load)', cases['long']['on'] and cases['long']['level'] == 'load', cases['long'])
    check('메모 묵직 → note', cases['note']['on'] and cases['note']['level'] == 'note', cases['note'])
    check('드라이브+강도5 → 꺼짐', not cases['driveLight']['on'], cases['driveLight'])
    check('신호 없음 → 꺼짐', not cases['none']['on'], cases['none'])

    # ---------- ④ 다섯 탭 가로 넘침 ----------
    for tab in ['log', 'matching', 'community', 'coach', 'my']:
        pg.tap('[data-tab="%s"]' % tab)
        pg.wait_for_timeout(700)
        print('tab', tab, 'overflow', overflow(), flush=True)
        check('가로 넘침 0 (' + tab + ')', overflow() <= 0, overflow())

    csp = pg.evaluate("() => window.__csp || []")
    errs = [e for e in errors if 'ERR_FAILED' not in e and 'Failed to load resource' not in e]
    print('csp', csp, flush=True)
    print('console_errors', errs[:6], flush=True)
    print('page_errors', page_errors[:3], flush=True)
    print('http_4xx', [x for x in bad_http if 'favicon' not in x][:5], flush=True)
    check('CSP 위반 0', len(csp) == 0, csp)
    check('콘솔 에러 0', len(errs) == 0, errs[:3])
    check('페이지 예외 0', len(page_errors) == 0, page_errors[:3])

    bad = [c for c in checks if not c['ok']]
    print('\n결과: %d/%d 통과' % (len(checks) - len(bad), len(checks)), flush=True)
    for c in bad:
        print('  FAILED:', c['name'], '/', c['detail'], flush=True)
    open(os.path.join(OUT, TAG + '-report.json'), 'w', encoding='utf-8').write(
        json.dumps({'base': BASE, 'checks': checks, 'cases': cases}, ensure_ascii=False, indent=1))
    b.close()
