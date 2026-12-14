"""bm-v1.187.0 라이브 점검 — 공유 카드 '카드 문구'를 시트를 열자마자 바로 고친다

승우 님 요청: "셔틀릭스 저문구도 바꿀수있게"
· 라이브(GitHub Pages)를 진짜 앱으로 열어(체험 local 모드 · 서버 DB 쓰기 없음) 실제 단추를 눌러 확인합니다.
  A) 시트를 열면 '카드 문구' 입력칸이 접기 밖에 있고(세부 옵션은 닫힘) 스크롤 없이 보이는지
  B) 칸에서 '셔틀릭스'를 지우고 쓰면 미리보기 카드가 실제로 바뀌는지(캔버스 픽셀)
  C) 프리셋 칩을 눌러도 칸이 열린 채 값만 바뀌는지 · '내 문구 더 쓰기'도 접기 밖인지
  D) 390×844 · 320×568 가로 넘침 0 · 콘솔 오류 0 · 페이지 예외 0
  E) 버전(sw · app · styles.css · TWA)이 bm-v1.187.0 으로 함께 올라갔는지
· 실행:
  LD_LIBRARY_PATH=/workspace/work/pwlibs/usr/lib/x86_64-linux-gnu python3 test/verify-v1187-live.py
"""

import json
import os
import sys

from playwright.sync_api import sync_playwright

BASE = 'https://csw42060713-byte.github.io/badminton/'
OUT = '/workspace/downloads'
PREFIX = 'live-v1187'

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
  try { BM.sharecard.open(BM.app.ctx, { mode:'today', design: design || 'magazine' }); return true; }
  catch (e) { return String(e && e.message || e); }
}
"""

PROBE = r"""
() => {
  const q = s => document.querySelector(s);
  const box = n => { if (!n) return null; const r = n.getBoundingClientRect(); return { t: Math.round(r.top), b: Math.round(r.bottom) }; };
  const more = q('.sc__more');
  const pin = q('.sc__phraseinput');
  const sheet = q('.sheet__body');
  const spill = sheet ? Array.from(sheet.querySelectorAll('*'))
      .filter(n => n.getBoundingClientRect().right > innerWidth + 1).length : -1;
  return {
    vw: innerWidth, docW: document.documentElement.scrollWidth,
    canvas: box(q('.sc__canvas')), phrase: box(q('.sc__phrase')), input: box(pin),
    inputValue: pin ? pin.value : null,
    inputHidden: pin ? !!(pin.hidden || pin.offsetParent === null) : null,
    inputInMore: !!(pin && more && more.contains(pin)),
    phraseInMore: !!(q('.sc__phrase') && more && more.contains(q('.sc__phrase'))),
    linesInMore: !!(q('[data-sc-linesbox]') && more && more.contains(q('[data-sc-linesbox]'))),
    moreOpen: more ? !!more.open : null,
    moreSummary: q('.sc__moresum') ? q('.sc__moresum').innerText.replace(/\s+/g, ' ').trim() : '',
    lineAdd: !!q('[data-sc-lineadd]'),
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
    page.goto(BASE + '?nocache=187', wait_until='domcontentloaded')
    page.evaluate(AUTH)
    page.evaluate(SEED)
    page.reload(wait_until='domcontentloaded')
    page.wait_for_function('() => window.BM && BM.app && BM.app.ctx', timeout=25000)
    page.wait_for_timeout(1200)

    info = page.evaluate(PROBE)
    print(json.dumps(info, ensure_ascii=False), flush=True)
    check(f'[{tag}] 앱 버전 v1.187.0', info['ver'] == 'v1.187.0', info['ver'])

    res = page.evaluate(OPEN_SHEET, 'magazine')
    check(f'[{tag}] 공유 시트 열림', res is True, res)
    page.wait_for_timeout(1000)

    p0 = page.evaluate(PROBE)
    check(f'[{tag}] 세부 옵션은 기본 닫힘', p0['moreOpen'] is False, p0['moreOpen'])
    check(f'[{tag}] 접기 이름이 색·내용', '색 · 내용 바꾸기' in (p0['moreSummary'] or ''), p0['moreSummary'])
    check(f'[{tag}] 카드 문구 칸이 접기 밖', p0['phraseInMore'] is False, p0['phraseInMore'])
    check(f'[{tag}] 입력칸이 접기 밖', p0['inputInMore'] is False, p0['inputInMore'])
    check(f'[{tag}] 입력칸이 열려 있다', p0['inputHidden'] is False, p0['inputHidden'])
    check(f'[{tag}] 입력칸 값이 지금 문구', p0['inputValue'] == '셔틀릭스', p0['inputValue'])
    check(f'[{tag}] 내 문구 더 쓰기도 접기 밖', p0['linesInMore'] is False, p0['linesInMore'])
    check(f'[{tag}] 문구 추가 단추도 접기 밖', p0['lineAdd'] is True, p0['lineAdd'])
    check(f'[{tag}] 카드 아래에 문구 칸', p0['canvas'] and p0['phrase'] and p0['phrase']['t'] >= p0['canvas']['b'] - 2,
          f"canvas={p0['canvas']} phrase={p0['phrase']}")
    if width == 390:
        check(f'[{tag}] 스크롤 없이 입력칸이 화면 안', p0['input'] and 0 <= p0['input']['t'] and p0['input']['b'] <= height,
              p0['input'])
    else:
        # 320×568은 카드(1:1)가 화면을 크게 쓰는 작은 폰 — 문구 칸은 첫 화면에 걸치고, 입력칸은 한 번만 내리면 있습니다
        check(f'[{tag}] 첫 화면에 카드 문구 칸이 걸친다', p0['phrase'] and p0['phrase']['t'] < height
              and (p0['input'] or {}).get('b', 9999) <= height + 120, f"phrase={p0['phrase']} input={p0['input']}")
    check(f'[{tag}] 가로 넘침 0', p0['docW'] <= width + 1, f"docW={p0['docW']}")
    check(f'[{tag}] 시트 안 삐져나온 요소 0', p0['spill'] == 0, p0['spill'])

    # 캡처: 계획서에 적힌 이름은 '시트를 연 모습'(카드 + 카드 문구 칸) · 카드만은 따로
    page.screenshot(path=f'{OUT}/{PREFIX}-sharecard-{tag}.png')
    el = page.query_selector('.sc__canvas')
    if el:
        el.screenshot(path=f'{OUT}/{PREFIX}-card-{tag}.png')
        check(f'[{tag}] 카드 캡처 저장', True, f'{OUT}/{PREFIX}-card-{tag}.png')

    sig0 = page.evaluate(SIG)
    page.evaluate("""() => { const p = document.querySelector('.sc__phraseinput');
        if (p && p.scrollIntoView) p.scrollIntoView({block:'center'}); }""")
    page.wait_for_timeout(250)
    page.fill('.sc__phraseinput', '')
    page.wait_for_timeout(180)
    page.fill('.sc__phraseinput', '12월 첫 스매시')
    page.wait_for_timeout(450)
    sig1 = page.evaluate(SIG)
    check(f'[{tag}] 칸에 쓴 글이 카드를 바꾼다', sig1 != sig0, f'{sig0} → {sig1}')
    page.screenshot(path=f'{OUT}/{PREFIX}-typed-{tag}.png')

    page.click('[data-sc-phrase="today"]')
    page.wait_for_timeout(450)
    p2 = page.evaluate(PROBE)
    check(f'[{tag}] 프리셋을 누르면 칸 값이 바뀐다', p2['inputValue'] == '오늘도, 배드민턴', p2['inputValue'])
    check(f'[{tag}] 프리셋을 눌러도 칸은 열려 있다', p2['inputHidden'] is False, p2['inputHidden'])
    sig2 = page.evaluate(SIG)
    check(f'[{tag}] 프리셋으로도 카드가 바뀐다', sig2 != sig1, f'{sig1} → {sig2}')

    page.evaluate("""() => { const b = document.querySelector('[data-sc-lineadd]');
        if (b && b.scrollIntoView) b.scrollIntoView({block:'center'}); }""")
    page.wait_for_timeout(250)
    page.click('[data-sc-lineadd]')
    page.wait_for_timeout(400)
    rows = page.evaluate("""() => document.querySelectorAll('[data-sc-linerow]').length""")
    check(f'[{tag}] 문구 추가가 접기 밖에서 바로 된다', rows == 1, rows)

    page.evaluate("""() => { const b = document.querySelector('[data-sc-smash]'); if (b) b.click(); }""")
    page.wait_for_timeout(1000)
    s = page.evaluate(PROBE)
    check(f'[{tag}] 스매시 카드도 문구 칸이 접기 밖', s['phraseInMore'] is False and s['inputHidden'] is False,
          f"inMore={s['phraseInMore']} hidden={s['inputHidden']}")
    sig3 = page.evaluate(SIG)
    check(f'[{tag}] 스매시 카드가 그려졌다', sig3 != sig2, f'{sig2} → {sig3}')
    page.evaluate("""() => { const p = document.querySelector('.sc__preview'); if (p && p.scrollIntoView) p.scrollIntoView({block:'center'}); }""")
    page.wait_for_timeout(350)
    page.screenshot(path=f'{OUT}/{PREFIX}-smash-{tag}.png')

    p4 = page.evaluate(PROBE)
    check(f'[{tag}] 넘침 재확인 0', p4['docW'] <= width + 1 and p4['spill'] == 0,
          f"docW={p4['docW']} spill={p4['spill']}")

    ctx.close()


def version_checks(browser):
    ctx = browser.new_context(viewport={'width': 390, 'height': 844})
    page = ctx.new_page()
    page.goto(BASE + 'sw.js?nocache=187', wait_until='domcontentloaded')
    sw = page.inner_text('body')
    check('[버전] sw.js bm-v1.187.0', "VERSION = 'bm-v1.187.0'" in sw, sw[:80].replace('\n', ' '))
    page.goto(BASE + 'index.html?nocache=187', wait_until='domcontentloaded')
    html = page.content()
    check('[버전] styles.css?v=20261214-4', 'styles.css?v=20261214-4' in html, '')
    page.goto(BASE + 'js/sharecard.js?nocache=187', wait_until='domcontentloaded')
    js = page.inner_text('body')
    check('[배포] 카드 문구가 접기 밖(phrasePicks)', 'var phrasePicks = phraseBlock(ui.mode) + phraseLinesBlock();' in js, '')
    check('[배포] 입력칸이 늘 열림(hidden 없음)', 'aria-label="카드 문구 직접 입력" value="\' + U.esc(cur) + \'">' in js, '')
    check('[배포] 여닫기 코드 없음', 'syncPhraseInput' not in js and 'phraseEdit' not in js, '')
    check('[배포] 접기 이름 색·내용', '세부 옵션 · 색 · 내용 바꾸기' in js, '')
    page.goto(BASE + 'twa-manifest.json?nocache=187', wait_until='domcontentloaded')
    twa = json.loads(page.inner_text('body'))
    check('[버전] TWA 1.187.0 (183)', twa.get('appVersionName') == '1.187.0' and twa.get('appVersionCode') == 183,
          f"{twa.get('appVersionName')} / {twa.get('appVersionCode')}")
    ctx.close()


def main():
    os.makedirs(OUT, exist_ok=True)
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
    with open(f'{OUT}/verify-1214-v1187-live.json', 'w') as f:
        json.dump({'checks': checks, 'errors': errors}, f, ensure_ascii=False, indent=1)
    if errors:
        print('콘솔/예외:', json.dumps(errors, ensure_ascii=False, indent=1)[:2000])
    print('errors:', len(errors))
    return 1 if (bad or errors) else 0


if __name__ == '__main__':
    sys.exit(main())
