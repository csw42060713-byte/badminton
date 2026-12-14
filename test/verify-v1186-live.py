"""bm-v1.186.0 라이브 점검 — 인스타 공유 카드 문구 여러 개·크기 4단 · 스매시 카드 '터진 직후'

· 라이브(GitHub Pages)를 진짜 앱으로 열어(체험 local 모드 · 서버 DB 쓰기 없음) 실제 단추를 눌러 확인합니다.
  A) 공유 시트(스매시)에서 '+ 문구 추가' → 입력 → 크기 4단 → 미리보기가 실제로 바뀌는지
  B) 4줄이 차면 '4줄까지 쓸 수 있어요' 안내 · 줄 지우기
  C) 버스트 영상 패널이 열리고 캔버스가 살아 있는지
  D) 390×844 · 320×568 가로 넘침 0 · 콘솔 오류 0 · 페이지 예외 0
  E) 버전(sw · app · styles.css · TWA)이 bm-v1.186.0 으로 함께 올라갔는지
· 실행:
  LD_LIBRARY_PATH=/workspace/work/pwlibs/usr/lib/x86_64-linux-gnu python3 test/verify-v1186-live.py
"""

import json
import sys

from playwright.sync_api import sync_playwright

BASE = 'https://csw42060713-byte.github.io/badminton/'
OUT = '/workspace/downloads'
PREFIX = 'live-v1186'

errors = []
checks = []


def check(name, ok, detail=''):
    checks.append({'name': name, 'ok': bool(ok), 'detail': str(detail)[:500]})
    print(('  OK  ' if ok else '  FAIL ') + name + ((' / ' + str(detail)[:260]) if detail else ''), flush=True)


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
    cond:7, intensity:6, minutes:75, done:['스트록','풋워크'], weakness:['풋워크'], games:[{a:21,b:18}], result:'승' }));
  localStorage.setItem('bm_rows_v1', JSON.stringify(rows));
  return rows.length;
}
"""

OPEN_SHEET = r"""
(design) => {
  try { BM.sharecard.open(BM.app.ctx, { mode:'today', design: design || 'smash' }); return true; }
  catch (e) { return String(e && e.message || e); }
}
"""

PROBE = r"""
() => {
  const q = s => document.querySelector(s);
  const cv = q('.sc__canvas');
  const box = cv ? cv.getBoundingClientRect() : null;
  const sheet = q('.sheet__body');
  const spill = sheet ? Array.from(sheet.querySelectorAll('*'))
      .filter(n => n.getBoundingClientRect().right > innerWidth + 1).length : -1;
  return {
    vw: innerWidth, docW: document.documentElement.scrollWidth,
    hasCanvas: !!cv, canvasW: box ? Math.round(box.width) : 0,
    lines: document.querySelectorAll('[data-sc-linerow]').length,
    addBtn: !!q('[data-sc-lineadd]'),
    sizeChips: document.querySelectorAll('[data-sc-linesize]').length,
    hint: (q('[data-sc-linesbox] .field__label small') ? q('[data-sc-linesbox] .field__label small').textContent : ''),
    blank: (q('.sc__lineempty') ? q('.sc__lineempty').textContent : ''),
    full: (q('.sc__linefull') ? q('.sc__linefull').textContent : ''),
    spill: spill,
    ver: (window.BM && BM.app && BM.app.version) || ''
  };
}
"""

SIG = r"""
() => {
  const cv = document.querySelector('.sc__canvas');
  if (!cv) return '';
  const d = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data;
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


def run_size(browser, width, height, tag, capture=None):
    ctx = browser.new_context(viewport={'width': width, 'height': height}, device_scale_factor=2)
    page = ctx.new_page()
    page.on('console', on_console)
    page.on('pageerror', on_pageerror)
    page.goto(BASE + '?nocache=186', wait_until='domcontentloaded')
    page.evaluate(AUTH)
    page.evaluate(SEED)
    page.reload(wait_until='domcontentloaded')
    page.wait_for_function('() => window.BM && BM.app && BM.app.ctx', timeout=25000)
    page.wait_for_timeout(1200)

    info = page.evaluate(PROBE.replace('() =>', '() =>'))
    check(f'[{tag}] 앱 버전 v1.186.0', info['ver'] == 'v1.186.0', info['ver'])

    res = page.evaluate(OPEN_SHEET, 'smash')
    check(f'[{tag}] 공유 시트 열림', res is True, res)
    page.wait_for_timeout(1000)
    page.evaluate("""() => { const d = document.querySelector('.sc__more'); if (d) d.open = true; }""")
    page.wait_for_timeout(400)

    p0 = page.evaluate(PROBE)
    check(f'[{tag}] 문구 추가 단추', p0['addBtn'] is True)
    check(f'[{tag}] 크기 칩 4개 이상', p0['sizeChips'] >= 4, p0['sizeChips'])
    check(f'[{tag}] 빈 상태 안내', '더 쓴 문구가 없어요' in (p0['blank'] or ''), p0['blank'])
    check(f'[{tag}] 가로 넘침 0', p0['docW'] <= width + 1, f"docW={p0['docW']}")
    check(f'[{tag}] 시트 안 삐져나온 요소 0', p0['spill'] == 0, p0['spill'])

    sig0 = page.evaluate(SIG)
    page.click('[data-sc-lineadd]')
    page.wait_for_timeout(400)
    page.fill('[data-sc-line="0"]', '풋워크 3시간')
    page.wait_for_timeout(400)
    sig1 = page.evaluate(SIG)
    check(f'[{tag}] 문구 입력 → 카드가 바뀐다', sig1 != sig0, f'{sig0} → {sig1}')
    page.click('[data-sc-linesize="0"][data-size="4"]')
    page.wait_for_timeout(400)
    sig2 = page.evaluate(SIG)
    check(f'[{tag}] 크기 특대 → 카드가 바뀐다', sig2 != sig1, f'{sig1} → {sig2}')

    # 4줄까지 채워 안내 확인
    for i in range(2):
        page.click('[data-sc-lineadd]')
        page.wait_for_timeout(250)
    page.fill('[data-sc-line="1"]', '땀은 배신 안 해')
    page.fill('[data-sc-line="2"]', '내일도 코트')
    page.wait_for_timeout(450)
    p3 = page.evaluate(PROBE)
    check(f'[{tag}] 4줄이 차면 안내', '4줄까지 쓸 수 있어요' in (p3['full'] or ''), p3['full'])
    check(f'[{tag}] 4 / 4줄 표시', '4 / 4' in (p3['hint'] or ''), p3['hint'])
    check(f'[{tag}] 다 채워도 넘침 0', p3['docW'] <= width + 1 and p3['spill'] == 0,
          f"docW={p3['docW']} spill={p3['spill']}")

    # 줄 지우기
    page.evaluate("""() => { const b = document.querySelector('[data-sc-linedel="2"]'); if (b) b.click(); }""")
    page.wait_for_timeout(350)
    p4 = page.evaluate(PROBE)
    check(f'[{tag}] 지우기 → 두 줄', p4['lines'] == 2, p4['lines'])

    # 스토리 비율로 바꾸고 카드 캡처 (인스타 스토리에 올릴 모습)
    page.evaluate("""() => { const b = document.querySelector('[data-sc-ratio="story"]'); if (b) b.click(); }""")
    page.wait_for_timeout(600)
    page.evaluate("""() => { const d = document.querySelector('.sc__more'); if (d) d.open = false;
        const pv = document.querySelector('.sc__preview'); if (pv && pv.scrollIntoView) pv.scrollIntoView({block:'center'}); }""")
    page.wait_for_timeout(500)

    if capture:
        el = page.query_selector('.sc__canvas')
        if el:
            el.screenshot(path=capture)
            check(f'[{tag}] 카드 캡처 저장', True, capture)
    page.screenshot(path=f'{OUT}/{PREFIX}-sheet-{tag}.png')

    # 버스트 영상
    page.evaluate("""() => { const b = document.querySelector('[data-sc-video]'); if (b) b.click(); }""")
    page.wait_for_timeout(2800)
    vinfo = page.evaluate("""() => {
        const cv = document.querySelector('.sc__vcanvas');
        if (!cv) return { has: false };
        const d = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data;
        let lit = 0;
        for (let i = 0; i < d.length; i += 4004) { if (d[i] + d[i+1] + d[i+2] > 90) lit++; }
        return { has: true, w: cv.width, h: cv.height, lit: lit };
    }""")
    check(f'[{tag}] 버스트 영상 캔버스 살아 있음', vinfo.get('has') and vinfo.get('lit', 0) > 50, json.dumps(vinfo))
    page.screenshot(path=f'{OUT}/{PREFIX}-video-{tag}.png')

    ctx.close()


def version_checks(browser):
    ctx = browser.new_context(viewport={'width': 390, 'height': 844})
    page = ctx.new_page()
    page.goto(BASE + 'sw.js?nocache=186', wait_until='domcontentloaded')
    sw = page.inner_text('body')
    check('[버전] sw.js bm-v1.186.0', "VERSION = 'bm-v1.186.0'" in sw, sw[:80].replace('\n', ' '))
    page.goto(BASE + 'index.html?nocache=186', wait_until='domcontentloaded')
    html = page.content()
    check('[버전] styles.css?v=20261214-3', 'styles.css?v=20261214-3' in html, '')
    page.goto(BASE + 'twa-manifest.json?nocache=186', wait_until='domcontentloaded')
    twa = json.loads(page.inner_text('body'))
    check('[버전] TWA 1.186.0 (182)', twa.get('appVersionName') == '1.186.0' and twa.get('appVersionCode') == 182,
          f"{twa.get('appVersionName')} / {twa.get('appVersionCode')}")
    ctx.close()


def main():
    with sync_playwright() as p:
        browser = p.chromium.launch()
        version_checks(browser)
        run_size(browser, 390, 844, '390', capture=f'{OUT}/{PREFIX}-sharecard-390.png')
        run_size(browser, 320, 568, '320')
        browser.close()

    print('\n--- 결과 ---')
    bad = [c for c in checks if not c['ok']]
    for c in bad:
        print('FAIL', c['name'], c['detail'])
    print(f"{len(checks) - len(bad)}/{len(checks)} 통과")
    with open(f'{OUT}/verify-1214-v1186-live.json', 'w') as f:
        json.dump({'checks': checks, 'errors': errors}, f, ensure_ascii=False, indent=1)
    if errors:
        print('콘솔/예외:', json.dumps(errors, ensure_ascii=False, indent=1)[:2000])
    print('errors:', len(errors))
    return 1 if (bad or errors) else 0


if __name__ == '__main__':
    sys.exit(main())
