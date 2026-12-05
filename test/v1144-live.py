#!/usr/bin/env python3
"""bm-v1.144.0 라이브 점검 — 390×844 · 320×568 · 스매시 타점·점프 힘 AI 코칭

  ① 배포본 버전(bm-v1.144.0 / app v1.144.0)
  ② 일지 메모 '스매시가 자꾸 뜨고 네트에 걸렸다' → 분석에 점검 2단계(① 타점 → ② 다리 점프 힘)
  ③ '자세히 보기' 안 카드 — 점검 순서·드릴 3개·오늘 할 것·참고 한 줄
  ④ 약점/하체 통증·고강도/네트만/신호 없음 켜짐·꺼짐
  ⑤ 390×844 · 320×568 가로 넘침 0 · 버튼 겹침 0 · 콘솔·CSP 위반 0
  ⑥ 캡처: downloads/preview-1144-smash-ai.png (+ 320 캡처)

  실행(라이브): LD_LIBRARY_PATH=/workspace/.sysroot/usr/lib/x86_64-linux-gnu python3 test/v1144-live.py
  실행(로컬): V1144_BASE=http://127.0.0.1:8123/ ... python3 test/v1144-live.py
"""
import json
import os

from playwright.sync_api import sync_playwright

BASE = os.environ.get('V1144_BASE') or 'https://csw42060713-byte.github.io/badminton/?nocache=1144'
OUT = os.environ.get('V1144_OUT') or '/workspace/downloads'
TAG = os.environ.get('V1144_TAG') or 'preview-1144'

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
    check('버전 bm-v1.144.0 / v1.144.0', ver.get('sw') == 'bm-v1.144.0' and ver.get('app') == 'v1.144.0', ver)

    pg.evaluate("""() => { localStorage.setItem('bm_backend_v1', JSON.stringify('local'));
      localStorage.setItem('bm_auth_v1', JSON.stringify({kind:'guest', guest:true, name:'승우',
        at:new Date().toISOString(), onboardedAt:'2026-12-05 16:00:00',
        profile:{nick:'승우', level:'B조', discipline:'복식', region:'경기', club:'나래울', onboardedAt:'2026-12-05 16:00:00'}}));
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

    # ---------- ② 메모 '스매시가 뜨고 네트에 걸렸다' ----------
    pg.evaluate("""() => {
      BM.app.ctx.store.actions.setDraft({ date: BM.util.ymd(), cond: 6, intensity: 7, minutes: 70,
        done: ['스트록', '스매시'], weakness: ['스매시'], pain: [],
        note: '스매시가 자꾸 뜨고 네트에 걸렸다' });
      BM.app.ctx.store.actions.analyze();
      BM.app.repaint();
    }""")
    pg.wait_for_timeout(700)
    pg.tap('[data-tab="log"]')
    pg.wait_for_timeout(1300)

    info = pg.evaluate("""() => {
      const an = BM.app.ctx.store.state.analysis || {};
      const s = an.smashPoint || {};
      return { on: !!s.on, level: s.level, tired: !!s.tired, label: s.label,
               items: (s.items || []).map(function (i) { return i.name; }),
               drills: (s.drills || []).map(function (d) { return d.name; }),
               insight: (an.insights || []).some(function (i) { return i.label === '스매시 타점·점프 힘'; }),
               insightCount: (an.insights || []).length,
               rehab: (an.care && an.care.rehab || []).some(function (x) { return x.indexOf('스매시 타점 점검') >= 0; }),
               drillCount: ((an.drills || {}).drills || []).length,
               shoulder: !!((an.shoulderBrake || {}).on) };
    }""")
    print('[1] smash', json.dumps(info, ensure_ascii=False), flush=True)
    check('메모 날 켜짐(점검 2단계)', info.get('on') and len(info.get('items') or []) == 2, info.get('items'))
    check('① 타점 → ② 다리 점프 힘 순서', len(info.get('items') or []) == 2
          and '① 타점 위치' in (info['items'][0] or '') and '② 다리 점프 힘' in (info['items'][1] or ''), info.get('items'))
    check('타점 되찾기 드릴 3개', len(info.get('drills') or []) == 3, info.get('drills'))
    check('진단 한 줄', info.get('insight'))
    check('진단 6개 이하', (info.get('insightCount') or 0) <= 6, info.get('insightCount'))
    check('회복 처방 한 줄', info.get('rehab'))
    check('추천 드릴은 3개 그대로', info.get('drillCount') == 3, info.get('drillCount'))

    # '자세히 보기' 접기를 열고 카드 확인
    pg.evaluate("""() => {
      const fold = document.querySelector('[data-region="analysis"] [data-fold="ai-detail"]');
      if (fold) { fold.open = true; const box = document.querySelector('[data-smash-point]');
        const y = (box ? box.getBoundingClientRect().top + window.scrollY : 0) - 90;
        window.scrollTo(0, Math.max(0, y)); }
    }""")
    pg.wait_for_timeout(900)
    fold = pg.evaluate("""() => {
      const f = document.querySelector('[data-region="analysis"] [data-fold="ai-detail"]');
      const box = document.querySelector('[data-smash-point]');
      return { open: f ? f.open : false, text: box ? box.innerText : '', cards: document.querySelectorAll('[data-smash-point]').length };
    }""")
    text = (fold or {}).get('text', '')
    check('자세히 보기 열림', bool(fold and fold['open']))
    check('카드 1개', (fold or {}).get('cards') == 1, (fold or {}).get('cards'))
    for label, needle in [
        ('제목', '스매시 타점·점프 힘'),
        ('점검 소제목', '코트에서 이 순서로 점검'),
        ('① 타점 위치', '① 타점 위치'),
        ('② 다리 점프 힘', '② 다리 점프 힘'),
        ('뜨는 원인', '뒤로 밀렸으면'),
        ('네트에 걸림', '네트에 걸려요'),
        ('점프 최고점', '최고점'),
        ('드릴 소제목', '타점 되찾기 드릴'),
        ('드릴 1', '타점 잡기'),
        ('드릴 2', '점프 최고점 스매시'),
        ('드릴 3', '무릎 앉히기 리듬'),
        ('오늘 할 것', '오늘 이렇게'),
        ('참고 한 줄', 'Towler 2023')]:
        check(label + ' 보임', needle in text, needle)
    check('어려운 말 없음', not any(w in text for w in ['GIRD', 'OR ', 'FR240', '원심성', '관절낭', '외회전', '모멘트']))
    check('실존 선수 이름 없음', not any(w in pg.content() for w in ['김원호', '안세영', '서재승', '서승재']))
    print('    overflow(카드)', overflow(), flush=True)

    pg.evaluate("""() => {
      const box = document.querySelector('[data-smash-point]');
      if (box) { const y = box.getBoundingClientRect().top + window.scrollY - 90; window.scrollTo(0, Math.max(0, y)); }
    }""")
    pg.wait_for_timeout(600)
    cap = os.path.join(OUT, TAG + '-smash-ai.png')
    pg.screenshot(path=cap)
    print('saved', cap, flush=True)
    check('가로 넘침 0 (카드)', overflow() <= 0, overflow())

    el = pg.locator('[data-smash-point]')
    if el.count():
        el.first.screenshot(path=os.path.join(OUT, TAG + '-smash-card.png'))
        print('saved', TAG + '-smash-card.png', flush=True)
        box = el.first.bounding_box()
        check('카드 폭이 화면 안', bool(box and box['x'] >= 0 and box['x'] + box['width'] <= 390), box)

    # ---------- ④ 켜짐·꺼짐 경우 ----------
    cases = pg.evaluate("""() => {
      function run(d) {
        const an = BM.ai.analyze({ draft: d, records: [], level: 'B조', discipline: '복식', nick: '승우' });
        const s = an.smashPoint;
        return { on: !!s.on, level: s.level, tired: !!s.tired, advice: s.advice, brief: s.brief, reason: s.reason,
                 rehab: (an.care.rehab || []).some(function (x) { return x.indexOf('스매시 타점 점검') >= 0; }),
                 count: (an.drills.drills || []).length };
      }
      const today = BM.util.ymd();
      return {
        weak: run({ date: today, cond: 7, intensity: 6, minutes: 60, pain: [], weakness: ['스매시'] }),
        knee: run({ date: today, cond: 6, intensity: 9, minutes: 60, pain: ['무릎'], weakness: ['스매시'] }),
        netOnly: run({ date: today, cond: 7, intensity: 6, minutes: 60, pain: [], weakness: [], note: '네트 앞 연습 많이 함' }),
        none: run({ date: today, cond: 7, intensity: 5, minutes: 40, pain: [], weakness: ['헤어핀'] }),
        netSmash: run({ date: today, cond: 7, intensity: 6, minutes: 60, pain: [], weakness: [], note: '스매시가 네트에 걸려' })
      };
    }""")
    print('[2] cases', json.dumps(cases, ensure_ascii=False), flush=True)
    check('약점 스매시 → 켜짐', cases['weak']['on'], cases['weak'])
    check('무릎 통증 + 강도 9 → ②부터·절반', cases['knee']['on'] and cases['knee']['tired']
          and '②부터' in cases['knee']['reason'] and '절반으로' in cases['knee']['advice'], cases['knee'].get('reason'))
    check('네트만 적은 날 → 꺼짐', not cases['netOnly']['on'], cases['netOnly'])
    check('신호 없는 날 → 꺼짐', not cases['none']['on'], cases['none'])
    check('메모 스매시+네트 → 켜짐', cases['netSmash']['on'], cases['netSmash'])
    check('드릴 개수는 언제나 3개', all(c['count'] == 3 for c in cases.values()), [c['count'] for c in cases.values()])

    # ---------- ⑤ 다섯 탭 가로 넘침 (390) ----------
    for tab in ['log', 'matching', 'community', 'coach', 'my']:
        pg.tap('[data-tab="%s"]' % tab)
        pg.wait_for_timeout(700)
        print('tab', tab, 'overflow', overflow(), flush=True)
        check('가로 넘침 0 (' + tab + ')', overflow() <= 0, overflow())

    # ---------- ⑤ 320×568 ----------
    pg.set_viewport_size({'width': 320, 'height': 568})
    pg.wait_for_timeout(600)
    pg.tap('[data-tab="log"]')
    pg.wait_for_timeout(900)
    pg.evaluate("""() => {
      const fold = document.querySelector('[data-region="analysis"] [data-fold="ai-detail"]');
      if (fold) fold.open = true;
      const box = document.querySelector('[data-smash-point]');
      if (box) { const y = box.getBoundingClientRect().top + window.scrollY - 70; window.scrollTo(0, Math.max(0, y)); }
    }""")
    pg.wait_for_timeout(600)
    print('overflow(320)', overflow(), flush=True)
    check('가로 넘침 0 (320 카드)', overflow() <= 0, overflow())
    el320 = pg.locator('[data-smash-point]')
    if el320.count():
        box = el320.first.bounding_box()
        check('320 카드 폭이 화면 안', bool(box and box['x'] >= 0 and box['x'] + box['width'] <= 320), box)
        el320.first.screenshot(path=os.path.join(OUT, TAG + '-smash-card-320.png'))
        print('saved', TAG + '-smash-card-320.png', flush=True)
    pg.screenshot(path=os.path.join(OUT, TAG + '-smash-320.png'))
    print('saved', TAG + '-smash-320.png', flush=True)

    # 320에서 다섯 탭 넘침
    for tab in ['matching', 'community', 'coach', 'my', 'log']:
        pg.tap('[data-tab="%s"]' % tab)
        pg.wait_for_timeout(600)
        check('가로 넘침 0 (320 · ' + tab + ')', overflow() <= 0, overflow())

    # 버튼 겹침 — 분석 카드의 접기를 모두 펼친 뒤, 보이는 버튼·접기가 서로 덮지 않고
    # 실제 터치가 그 요소에 도달하는지(elementFromPoint) 함께 본다.
    pg.set_viewport_size({'width': 390, 'height': 844})
    pg.wait_for_timeout(500)
    pg.evaluate("""() => {
      document.querySelectorAll('[data-region="analysis"] details').forEach(function (d) { d.open = true; });
      window.scrollTo(0, 0);
    }""")
    pg.wait_for_timeout(500)
    overlap = pg.evaluate("""() => {
      function hidden(n) {
        for (let e = n; e; e = e.parentElement) {
          if (e.tagName === 'DETAILS' && !e.open) return true;
          const st = getComputedStyle(e);
          if (st.display === 'none' || st.visibility === 'hidden' || Number(st.opacity) === 0) return true;
        }
        return false;
      }
      const nodes = Array.from(document.querySelectorAll('[data-region="analysis"] button, [data-region="analysis"] summary'))
        .filter(function (n) { return !hidden(n); });
      const bad = [];
      for (let i = 0; i < nodes.length; i++) {
        for (let j = i + 1; j < nodes.length; j++) {
          if (nodes[i].contains(nodes[j]) || nodes[j].contains(nodes[i])) continue;
          const a = nodes[i].getBoundingClientRect(), b = nodes[j].getBoundingClientRect();
          if (a.width < 1 || b.width < 1) continue;
          const ox = Math.min(a.right, b.right) - Math.max(a.left, b.left);
          const oy = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
          if (ox > 6 && oy > 6) bad.push('겹침: ' + (nodes[i].innerText || nodes[i].tagName).slice(0, 18) + ' / ' + (nodes[j].innerText || nodes[j].tagName).slice(0, 18));
        }
      }
      /* 화면에 보이는 버튼은 그 자리 터치가 자기에게 도달해야 한다 */
      const vh = window.innerHeight;
      nodes.forEach(function (n) {
        const r = n.getBoundingClientRect();
        if (r.width < 8 || r.height < 8) return;
        const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
        if (cy < 0 || cy > vh) return;
        const hit = document.elementFromPoint(cx, cy);
        if (hit && !(n === hit || n.contains(hit))) bad.push('가려짐: ' + (n.innerText || n.tagName).slice(0, 18));
      });
      return bad.slice(0, 4);
    }""")
    check('버튼·접기 겹침 0', len(overlap) == 0, overlap)

    csp = pg.evaluate("() => window.__csp || []")
    errs = [e for e in errors if 'ERR_FAILED' not in e and 'Failed to load resource' not in e
            and 'GSI_LOGGER' not in e]
    print('csp', csp, flush=True)
    print('console_errors', errs[:6], flush=True)
    print('page_errors', page_errors[:3], flush=True)
    print('http_4xx', [x for x in bad_http
                      if 'favicon' not in x and 'accounts.google.com/gsi' not in x][:5], flush=True)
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
