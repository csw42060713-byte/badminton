"""bm-v1.187.0 로컬 점검 — 공유 카드 '카드 문구'를 시트를 열자마자 바로 고친다

승우 님 요청: "셔틀릭스 저문구도 바꿀수있게"
 · 카드 가운데 크게 뜨는 '셔틀릭스'가 접힌 '세부 옵션' 안에 숨어 있었고,
   입력칸도 [직접 쓰기]를 눌러야 열려 바꿀 수 있다는 걸 알 수 없었습니다.

· 127.0.0.1 로 띄운 저장소를 그대로 봅니다(Supabase·구글·타일 요청은 막습니다).
· 진짜 앱(index.html)을 체험(local) 모드로 열어 실제 단추를 눌러 확인합니다 → 서버 DB에는 아무것도 쓰지 않습니다.
  A) 시트를 열면 '카드 문구' 칸과 입력칸이 접기 밖에서 바로 보이고, 세부 옵션은 닫혀 있는지
  B) 입력칸에 글자를 넣으면 미리보기 카드가 실제로 바뀌는지(캔버스 픽셀)
  C) 프리셋 칩을 눌러도 입력칸이 그대로 열려 값만 바뀌는지 · '내 문구 더 쓰기'도 접기 밖인지
  D) 390×844 · 320×568에서 콘솔 오류 0 · 페이지 예외 0 · 가로 넘침 0
· 실행:
  (저장소 루트에서) python3 -m http.server 8821 --bind 127.0.0.1 &
  LD_LIBRARY_PATH=/workspace/work/pwlibs/usr/lib/x86_64-linux-gnu python3 test/local-v1187.py
"""

import json
import os
import sys

from playwright.sync_api import sync_playwright

BASE = 'http://127.0.0.1:8821/'
OUT = '/workspace/work/scratch1187'
PREFIX = 'local-1214-v1187'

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
    BM.sharecard.open(BM.app.ctx, { mode:'today', design: design || 'magazine' });
    return true;
  } catch (e) { return String(e && e.message || e); }
}
"""

PROBE = r"""
() => {
  const q = s => document.querySelector(s);
  const box = n => { if (!n) return null; const r = n.getBoundingClientRect(); return { t: Math.round(r.top), b: Math.round(r.bottom), h: Math.round(r.height), w: Math.round(r.width) }; };
  const phrase = q('.sc__phrase');
  const pin = q('.sc__phraseinput');
  const more = q('.sc__more');
  const lines = q('[data-sc-linesbox]');
  const sheet = q('.sheet__body');
  const inMore = n => !!(n && more && more.contains(n));
  const spill = sheet ? Array.from(sheet.querySelectorAll('*'))
      .filter(n => n.getBoundingClientRect().right > innerWidth + 1).length : -1;
  return {
    vw: innerWidth, vh: innerHeight,
    docW: document.documentElement.scrollWidth,
    sheet: box(q('.sheet')),
    phrase: box(phrase),
    input: box(pin),
    inputValue: pin ? pin.value : null,
    inputHidden: pin ? !!(pin.hidden || pin.offsetParent === null) : null,
    inputInMore: inMore(pin),
    phraseInMore: inMore(phrase),
    linesInMore: inMore(lines),
    moreOpen: more ? !!more.open : null,
    moreSummary: q('.sc__moresum') ? q('.sc__moresum').innerText.replace(/\s+/g, ' ').trim() : '',
    hint: q('.sc__phrasehint') ? q('.sc__phrasehint').textContent.replace(/\s+/g, ' ').trim() : '',
    lineAdd: !!q('[data-sc-lineadd]'),
    lineAddInMore: inMore(q('[data-sc-lineadd]')),
    canvas: box(q('.sc__canvas')),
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
    page.goto(BASE + 'index.html?nocache=187', wait_until='domcontentloaded')
    page.evaluate(AUTH)
    page.evaluate(SEED)
    page.reload(wait_until='domcontentloaded')
    page.wait_for_function('() => window.BM && BM.app && BM.app.ctx', timeout=15000)
    page.wait_for_timeout(900)

    res = page.evaluate(OPEN_SHEET, 'magazine')
    check(f'[{tag}] 공유 시트 열림', res is True, res)
    page.wait_for_timeout(900)

    info = page.evaluate(PROBE)
    print(json.dumps(info, ensure_ascii=False), flush=True)
    check(f'[{tag}] 화면 폭 {width}', info['vw'] == width, info['vw'])
    check(f'[{tag}] 카드 캔버스 있음', info['canvas'] is not None, info['canvas'])
    check(f'[{tag}] 세부 옵션은 기본 닫힘', info['moreOpen'] is False, info['moreOpen'])
    check(f'[{tag}] 세부 옵션 이름이 색·내용', '색 · 내용 바꾸기' in (info['moreSummary'] or ''), info['moreSummary'])

    # ① 카드 문구 칸·입력칸이 접기 밖에 있고 열려 있다
    check(f'[{tag}] 카드 문구 칸이 접기 밖', info['phraseInMore'] is False, info['phraseInMore'])
    check(f'[{tag}] 입력칸이 접기 밖', info['inputInMore'] is False, info['inputInMore'])
    check(f'[{tag}] 입력칸이 보인다(hidden 아님)', info['inputHidden'] is False, info['inputHidden'])
    check(f'[{tag}] 입력칸 값이 지금 문구', info['inputValue'] == '셔틀릭스', info['inputValue'])
    check(f'[{tag}] 내 문구 더 쓰기도 접기 밖', info['linesInMore'] is False, info['linesInMore'])
    check(f'[{tag}] 문구 추가 단추가 접기 밖', info['lineAdd'] is True and info['lineAddInMore'] is False,
          f"{info['lineAdd']} / {info['lineAddInMore']}")
    check(f'[{tag}] 바로 고칠 수 있다는 안내 한 줄', '카드 가운데 크게 뜨는 글자' in (info['hint'] or ''), info['hint'])
    # 카드(미리보기) 아래에서 문구 칸이 시작한다
    check(f'[{tag}] 카드 아래에 문구 칸', info['canvas'] and info['phrase']
          and info['phrase']['t'] >= info['canvas']['b'] - 2, f"canvas={info['canvas']} phrase={info['phrase']}")
    if width == 390:
        check('[390] 시트를 열면 스크롤 없이 입력칸이 화면 안',
              info['input'] is not None and info['input']['b'] <= height + 1, info['input'])
    check(f'[{tag}] 가로 넘침 0', info['docW'] <= width + 1, f"docW={info['docW']}")
    check(f'[{tag}] 시트 안 삐져나온 요소 0', info['spill'] == 0, info['spill'])

    sig0 = page.evaluate(SIG)
    page.screenshot(path=f'{OUT}/{PREFIX}-open-{tag}.png')

    # ② 입력칸에서 '셔틀릭스'를 지우고 내 문구로 바꾸면 카드가 바로 바뀐다
    page.evaluate("""() => { const p = document.querySelector('.sc__phraseinput');
        if (p && p.scrollIntoView) p.scrollIntoView({block:'center'}); }""")
    page.wait_for_timeout(250)
    page.fill('.sc__phraseinput', '')
    page.wait_for_timeout(200)
    page.fill('.sc__phraseinput', '12월 첫 스매시')
    page.wait_for_timeout(450)
    sig1 = page.evaluate(SIG)
    check(f'[{tag}] 입력칸에 쓴 글이 미리보기를 바꾼다', sig1 != sig0 and sig1 != '', f'{sig0} → {sig1}')
    val = page.evaluate("""() => { const p = document.querySelector('.sc__phraseinput'); return p ? p.value : null; }""")
    check(f'[{tag}] 입력칸 값이 그대로 남는다', val == '12월 첫 스매시', val)
    custom = page.evaluate("""() => { const b = document.querySelector('[data-sc-phrase="custom"]');
        return b ? b.classList.contains('is-on') : null; }""")
    check(f'[{tag}] 직접 쓰기 칩이 켜진다', custom is True, custom)
    page.screenshot(path=f'{OUT}/{PREFIX}-typed-{tag}.png')

    # ③ 프리셋 칩을 눌러도 칸은 열린 채 값만 바뀐다
    page.click('[data-sc-phrase="today"]')
    page.wait_for_timeout(450)
    info2 = page.evaluate(PROBE)
    check(f'[{tag}] 프리셋을 누르면 입력칸 값이 바뀐다', info2['inputValue'] == '오늘도, 배드민턴', info2['inputValue'])
    check(f'[{tag}] 프리셋을 눌러도 입력칸은 그대로 열려 있다', info2['inputHidden'] is False, info2['inputHidden'])
    sig2 = page.evaluate(SIG)
    check(f'[{tag}] 프리셋으로도 카드가 바뀐다', sig2 != sig1, f'{sig1} → {sig2}')

    # 직접 쓰기 칩 → 커서가 입력칸으로
    page.click('[data-sc-phrase="custom"]')
    page.wait_for_timeout(350)
    focused = page.evaluate("""() => { const a = document.activeElement;
        return a ? (a.className || a.tagName) : ''; }""")
    check(f'[{tag}] 직접 쓰기를 누르면 입력칸에 커서', 'sc__phraseinput' in str(focused), focused)

    # ④ 내 문구 더 쓰기 — 접기 밖에서 바로 추가 (카드에 반영되는 건 스매시 카드에서)
    page.evaluate("""() => { const b = document.querySelector('[data-sc-lineadd]');
        if (b && b.scrollIntoView) b.scrollIntoView({block:'center'}); }""")
    page.wait_for_timeout(250)
    page.click('[data-sc-lineadd]')
    page.wait_for_timeout(400)
    rows = page.evaluate("""() => document.querySelectorAll('[data-sc-linerow]').length""")
    check(f'[{tag}] 문구 추가가 접기 밖에서 바로 된다', rows == 1, rows)
    page.fill('[data-sc-line="0"]', '풋워크 3시간')
    page.wait_for_timeout(400)
    kept = page.evaluate("""() => { const p = document.querySelector('[data-sc-line="0"]'); return p ? p.value : ''; }""")
    check(f'[{tag}] 둘째 줄 값이 남는다', kept == '풋워크 3시간', kept)

    # ⑤ 스매시 카드에서도 같은 자리 · 그때는 둘째 줄이 카드에 퍼진다
    page.evaluate("""() => { const b = document.querySelector('[data-sc-smash]'); if (b) b.click(); }""")
    page.wait_for_timeout(900)
    sig3 = page.evaluate(SIG)
    check(f'[{tag}] 스매시 카드에서 둘째 줄이 카드에 반영', sig3 != sig2, f'{sig2} → {sig3}')
    s = page.evaluate(PROBE)
    check(f'[{tag}] 스매시 카드도 문구 칸이 접기 밖', s['phraseInMore'] is False and s['inputHidden'] is False,
          f"inMore={s['phraseInMore']} hidden={s['inputHidden']}")
    check(f'[{tag}] 스매시 카드도 세부 옵션은 닫힘', s['moreOpen'] is False, s['moreOpen'])
    page.evaluate("""() => { const p = document.querySelector('.sc__preview'); if (p && p.scrollIntoView) p.scrollIntoView({block:'center'}); }""")
    page.wait_for_timeout(350)
    page.screenshot(path=f'{OUT}/{PREFIX}-smash-{tag}.png')
    el = page.query_selector('.sc__canvas')
    if el:
        el.screenshot(path=f'{OUT}/{PREFIX}-card-{tag}.png')

    # 대회 인증 탭 — 제목 칸도 접기 밖
    page.evaluate("""() => { const b = document.querySelector('[data-sc-mode="comp"]'); if (b) b.click(); }""")
    page.wait_for_timeout(900)
    c = page.evaluate(PROBE)
    check(f'[{tag}] 대회 카드 제목도 접기 밖', c['phraseInMore'] is False and c['inputHidden'] is False,
          f"inMore={c['phraseInMore']} hidden={c['inputHidden']}")

    info4 = page.evaluate(PROBE)
    check(f'[{tag}] 넘침 재확인 0', info4['docW'] <= width + 1 and info4['spill'] == 0,
          f"docW={info4['docW']} spill={info4['spill']}")

    ctx.close()


def main():
    os.makedirs(OUT, exist_ok=True)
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
