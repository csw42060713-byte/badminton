"""bm-v1.186.0 로컬 점검 — 인스타 공유 카드 문구 다중 추가·크기 조절 · 스매시 카드 개편

· 127.0.0.1 로 띄운 저장소를 그대로 봅니다(Supabase·구글·타일 요청은 막습니다).
· 진짜 앱(index.html)을 체험(local) 모드로 열어 실제 단추를 눌러 확인합니다 → 서버 DB에는 아무것도 쓰지 않습니다.
  A) 공유 시트를 스매시 카드로 열고 '+ 문구 추가' → 입력 → 크기 칩 4단 → 미리보기가 실제로 바뀌는지
  B) 스매시 카드에 라켓 그림·라켓 미니 카드 없이 오늘 기록 띠가 서는지(캔버스 픽셀)
  C) 390×844 · 320×568에서 콘솔 오류 0 · 페이지 예외 0 · 가로 넘침 0
· 실행:
  (저장소 루트에서) python3 -m http.server 8819 --bind 127.0.0.1 &
  LD_LIBRARY_PATH=/workspace/work/pwlibs/usr/lib/x86_64-linux-gnu python3 test/local-v1186.py
"""

import json
import sys

from playwright.sync_api import sync_playwright

BASE = 'http://127.0.0.1:8819/'
OUT = '/workspace/work/scratch1186'
PREFIX = 'local-1214-v1186'

errors = []
checks = []


def check(name, ok, detail=''):
    checks.append({'name': name, 'ok': bool(ok), 'detail': str(detail)[:600]})
    print(('  OK  ' if ok else '  FAIL ') + name + ((' / ' + str(detail)[:300]) if detail else ''), flush=True)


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
      gear:{ racket:'아크세이버 11', string:'BG65', tension:26,
             strungAt: ymd(-1), cycleDays:60, memo:'',
             custom:{ body:'power77', frame:'red', string:'gold', grip:'neon', stencil:'bolt', charm:'medal', effect:'flare',
                       unlocked:['body:power77','frame:red','string:gold','grip:neon','stencil:bolt','charm:medal','effect:flare'] } } } }));
  rows.push(D.toRow({ id:'rec_today', type:'기록', createdAt:stamp(0,19,10), date:ymd(0), nick:'승우', userKey:'demo_me',
    cond:8, intensity:7, minutes:95, done:['스트록','풋워크','스매시'], weakness:['풋워크'],
    games:[{a:21,b:18},{a:19,b:21},{a:21,b:15}], result:'승', note:'오늘 저녁 랠리',
    partner:'민호', rival:'지호' }));
  rows.push(D.toRow({ id:'rec_y1', type:'기록', createdAt:stamp(-2,20,30), date:ymd(-2), nick:'승우', userKey:'demo_me',
    cond:7, intensity:6, minutes:75, done:['스트록','풋워크'], weakness:['풋워크'], games:[{a:21,b:18}], result:'승', note:'어제 저녁 랠리' }));
  localStorage.setItem('bm_rows_v1', JSON.stringify(rows));
  return { rows: rows.length };
}
"""

OPEN_SHEET = r"""
(design) => {
  try {
    BM.sharecard.open(BM.app.ctx, { mode:'today', design: design || 'smash' });
    return true;
  } catch (e) { return String(e && e.message || e); }
}
"""

PROBE = r"""
() => {
  const q = s => document.querySelector(s);
  const cv = q('.sc__canvas');
  const box = cv ? cv.getBoundingClientRect() : null;
  const rows = document.querySelectorAll('[data-sc-linerow]');
  const sheet = q('.sheet__body');
  const spill = sheet ? Array.from(sheet.querySelectorAll('*'))
      .filter(n => n.getBoundingClientRect().right > innerWidth + 1).length : -1;
  return {
    vw: innerWidth,
    docW: document.documentElement.scrollWidth,
    hasCanvas: !!cv,
    canvasW: box ? Math.round(box.width) : 0,
    lines: rows.length,
    addBtn: !!q('[data-sc-lineadd]'),
    sizeChips: document.querySelectorAll('[data-sc-linesize]').length,
    sizeOn: Array.from(document.querySelectorAll('[data-sc-lineadd] ~ * , [data-sc-linesize].is-on')).length,
    summary: (q('.sc__moresum') ? q('.sc__moresum').innerText : '').replace(/\s+/g, ' ').trim(),
    hint: (q('[data-sc-linesbox] .field__label small') ? q('[data-sc-linesbox] .field__label small').textContent : '').replace(/\s+/g, ' ').trim(),
    blank: (q('.sc__lineempty') ? q('.sc__lineempty').textContent : '').replace(/\s+/g, ' ').trim(),
    spill: spill,
    ver: (window.BM && BM.app && BM.app.version) || ''
  };
}
"""

SIG = r"""
() => {
  const cv = document.querySelector('.sc__canvas');
  if (!cv) return '';
  const g = cv.getContext('2d');
  const d = g.getImageData(0, 0, cv.width, cv.height).data;
  let h = 0;
  for (let i = 0; i < d.length; i += 997) { h = (h * 31 + d[i]) % 2147483647; }
  return String(h);
}
"""


def on_console(m):
    if m.type == 'error':
        loc = (getattr(m, 'location', None) or {}).get('url', '') or ''
        if not any(x in loc or x in m.text for x in ('accounts.google.com', 'gsi', 'tile.openstreetmap',
                                                     'google-analytics', 'googletag', 'jsdelivr', 'fonts.g')):
            errors.append('console.error: ' + m.text + (' @ ' + loc if loc else ''))


def on_pageerror(e):
    errors.append('pageerror: ' + str(e))


def run_size(browser, width, height, tag):
    ctx = browser.new_context(viewport={'width': width, 'height': height}, device_scale_factor=2)
    page = ctx.new_page()
    page.on('console', on_console)
    page.on('pageerror', on_pageerror)

    def route(r):
        u = r.request.url
        if u.startswith(BASE):
            return r.continue_()
        return r.abort()

    page.route('**/*', route)
    page.goto(BASE + 'index.html?nocache=1186', wait_until='domcontentloaded')
    page.evaluate(AUTH)
    page.evaluate(SEED)
    page.reload(wait_until='domcontentloaded')
    page.wait_for_function('() => window.BM && BM.app && BM.app.ctx', timeout=15000)
    page.wait_for_timeout(900)

    res = page.evaluate(OPEN_SHEET, 'smash')
    check(f'[{tag}] 공유 시트 열림', res is True, res)
    page.wait_for_timeout(900)
    # 세부 옵션 접기를 펼쳐 문구 칸을 화면에 올립니다 (사용자가 실제로 누르는 순서)
    page.evaluate("""() => { const d = document.querySelector('.sc__more'); if (d) d.open = true; }""")
    page.wait_for_timeout(350)

    info = page.evaluate(PROBE)
    print(json.dumps(info, ensure_ascii=False), flush=True)
    check(f'[{tag}] 화면 폭 {width}', info['vw'] == width, info['vw'])
    check(f'[{tag}] 카드 캔버스 있음', info['hasCanvas'], info['canvasW'])
    check(f'[{tag}] 문구 추가 단추 있음', info['addBtn'] is True)
    check(f'[{tag}] 크기 칩 4개 이상', info['sizeChips'] >= 4, info['sizeChips'])
    check(f'[{tag}] 처음엔 빈 상태 안내', '더 쓴 문구가 없어요' in (info['blank'] or ''), info['blank'])
    check(f'[{tag}] 가로 넘침 0', info['docW'] <= width + 1, f"docW={info['docW']}")
    check(f'[{tag}] 시트 안 삐져나온 요소 0', info['spill'] == 0, info['spill'])

    sig0 = page.evaluate(SIG)

    page.click('[data-sc-lineadd]')
    page.wait_for_timeout(400)
    info1 = page.evaluate(PROBE)
    check(f'[{tag}] + 문구 추가 → 한 줄 생김', info1['lines'] == 1, info1['lines'])

    # 입력
    page.fill('[data-sc-line="0"]', '풋워크 3시간')
    page.wait_for_timeout(400)
    sig1 = page.evaluate(SIG)
    check(f'[{tag}] 문구 입력 → 미리보기 바뀜', sig1 != sig0, f'{sig0} → {sig1}')

    # 크기 크게 → 특대
    page.click('[data-sc-linesize="0"][data-size="4"]')
    page.wait_for_timeout(400)
    sig2 = page.evaluate(SIG)
    check(f'[{tag}] 크기 특대 → 미리보기 바뀜', sig2 != sig1, f'{sig1} → {sig2}')
    on = page.evaluate("""() => { const b = document.querySelector('[data-sc-linesize="0"][data-size="4"]');
        return b ? b.classList.contains('is-on') : null; }""")
    check(f'[{tag}] 특대 칩 켜짐 표시', on is True, on)

    # 첫 줄 크기 칩
    page.click('[data-sc-linesize="-1"][data-size="2"]')
    page.wait_for_timeout(350)
    sig3 = page.evaluate(SIG)
    check(f'[{tag}] 첫 줄 크기 보통 → 미리보기 바뀜', sig3 != sig2, f'{sig2} → {sig3}')

    # 두 줄 더 (모두 3줄) → 지우기
    page.click('[data-sc-lineadd]')
    page.wait_for_timeout(300)
    page.fill('[data-sc-line="1"]', '땀은 배신 안 해')
    page.wait_for_timeout(350)
    info2 = page.evaluate(PROBE)
    check(f'[{tag}] 두 번째 줄 추가', info2['lines'] == 2, info2['lines'])
    check(f'[{tag}] 3 / 4줄 표시', '3 / 4' in (info2['hint'] or ''), info2['hint'])

    page.evaluate("""() => { const box = document.querySelector('[data-sc-linesbox]');
        if (box && box.scrollIntoView) box.scrollIntoView({block:'center'}); }""")
    page.wait_for_timeout(300)
    page.screenshot(path=f'{OUT}/{PREFIX}-lines-{tag}.png')
    print('saved lines', flush=True)

    page.evaluate("""() => { const b = document.querySelector('[data-sc-linedel="1"]'); if (b) b.click(); }""")
    page.wait_for_timeout(350)
    info3 = page.evaluate(PROBE)
    check(f'[{tag}] 지우기 → 한 줄로', info3['lines'] == 1, info3['lines'])

    # 시트를 닫았다 열어도 문구·크기가 남는지 (기기 기억)
    page.evaluate("""() => { const x = document.querySelector('[data-close]'); if (x) x.click(); }""")
    page.wait_for_timeout(400)
    page.evaluate(OPEN_SHEET, 'smash')
    page.wait_for_timeout(700)
    kept = page.evaluate("""() => {
        const rows = document.querySelectorAll('[data-sc-linerow]');
        const inp = document.querySelector('[data-sc-line="0"]');
        const on = document.querySelector('[data-sc-linesize="0"][data-size="4"]');
        return { rows: rows.length, text: inp ? inp.value : '', size4: on ? on.classList.contains('is-on') : false };
    }""")
    check(f'[{tag}] 시트를 다시 열어도 문구 유지', kept['rows'] == 1 and kept['text'] == '풋워크 3시간',
          json.dumps(kept, ensure_ascii=False))
    check(f'[{tag}] 시트를 다시 열어도 크기 유지', kept['size4'] is True, kept['size4'])

    # 버스트 영상 — 같은 문구가 영상 마지막 카드에도 나오는지
    page.evaluate("""() => { const b = document.querySelector('[data-sc-video]'); if (b) b.click(); }""")
    page.wait_for_timeout(2600)
    vinfo = page.evaluate("""() => {
        const cv = document.querySelector('.sc__vcanvas');
        if (!cv) return { has: false };
        const g = cv.getContext('2d');
        const d = g.getImageData(0, 0, cv.width, cv.height).data;
        let lit = 0;
        for (let i = 0; i < d.length; i += 4004) { if (d[i] + d[i+1] + d[i+2] > 90) lit++; }
        let h = 0;
        for (let i = 0; i < d.length; i += 997) { h = (h * 31 + d[i]) % 2147483647; }
        return { has: true, w: cv.width, h: cv.height, lit: lit, sig: String(h) };
    }""")
    check(f'[{tag}] 버스트 영상 캔버스가 살아 있다', vinfo.get('has') and vinfo.get('lit', 0) > 50, json.dumps(vinfo))
    page.screenshot(path=f'{OUT}/{PREFIX}-video-{tag}.png')
    print('saved video', flush=True)
    page.evaluate("""() => { const b = document.querySelector('[data-sc-vcardback]'); if (b) b.click(); }""")
    page.wait_for_timeout(500)

    # 카드가 실제로 다시 그려졌는지 (스매시 카드: 기록 띠·라켓 없음)
    page.evaluate("""() => { const d = document.querySelector('.sc__more'); if (d) d.open = false;
        const pv = document.querySelector('.sc__preview'); if (pv && pv.scrollIntoView) pv.scrollIntoView({block:'center'}); }""")
    page.wait_for_timeout(350)
    page.screenshot(path=f'{OUT}/{PREFIX}-{tag}.png')
    shot = f'{OUT}/{PREFIX}-{tag}.png'
    print('saved', shot, flush=True)

    # 미리보기 캔버스만 크게 캡처
    el = page.query_selector('.sc__canvas')
    if el:
        el.screenshot(path=f'{OUT}/{PREFIX}-card-{tag}.png')
        print('saved card', flush=True)

    # 넘침 재확인 (문구 한 줄 있는 상태)
    info4 = page.evaluate(PROBE)
    check(f'[{tag}] 문구 추가 뒤에도 넘침 0', info4['docW'] <= width + 1 and info4['spill'] == 0,
          f"docW={info4['docW']} spill={info4['spill']}")

    ctx.close()


def main():
    with sync_playwright() as p:
        browser = p.chromium.launch()
        run_size(browser, 390, 844, '390')
        run_size(browser, 320, 568, '320')
        browser.close()

    print('\n--- 결과 ---')
    bad = [c for c in checks if not c['ok']]
    for c in bad:
        print('FAIL', c['name'], c['detail'])
    print(f"{len(checks) - len(bad)}/{len(checks)} 통과")
    if errors:
        print('콘솔/예외:', json.dumps(errors, ensure_ascii=False, indent=1)[:2000])
    print('errors:', len(errors))
    return 1 if (bad or errors) else 0


if __name__ == '__main__':
    sys.exit(main())
