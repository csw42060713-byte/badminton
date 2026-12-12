"""bm-v1.175.0 라이브 점검 — 백핸드 하이클리어 카드 (390×844 · 320×568)

· https://csw42060713-byte.github.io/badminton/ 배포본을 그대로 봅니다(외부 도메인 요청은 막습니다).
· 체험(local) 모드 + 기기 저장으로만 확인합니다 → 서버 DB에는 아무것도 쓰지 않습니다.
  A) 배포 파일 5종(sw·app·push·3D·index) + ai.js·log.js·twa
  B) 약점 '클리어' → 저장하고 AI 분석 → '자세히 보기' 요약에 '백핸드' · 기만 카드 뒤 백핸드 카드(접힘)
  C) 펼치면 코치 포인트 ①②③ · 급수 드릴 · 참고 논문 한 줄 · 논문 수치 0
  D) 콘솔 오류 0 · CSP 위반 0 · 페이지 예외 0 · 가로 넘침 0
· 실행:
  LD_LIBRARY_PATH=/workspace/tmp/deblibs/usr/lib/x86_64-linux-gnu:/workspace/tmp/deblibs2/usr/lib/x86_64-linux-gnu:/workspace/tmp/deblibs2/lib/x86_64-linux-gnu python3 test/verify-v1175.py
"""

import json
import urllib.request

from playwright.sync_api import sync_playwright

BASE = 'https://csw42060713-byte.github.io/badminton/'
EXE = '/workspace/tmp/chrome159/chrome-headless-shell-linux64/chrome-headless-shell'
OUT = '/workspace/downloads'
errors = []
csp = []
checks = []


def check(name, ok, detail=''):
    checks.append({'name': name, 'ok': bool(ok), 'detail': str(detail)[:600]})
    print(('  OK  ' if ok else '  FAIL ') + name + ((' / ' + str(detail)[:300]) if detail else ''), flush=True)


def fetch(path):
    with urllib.request.urlopen(BASE + path + '?nocache=1175', timeout=30) as r:
        return r.read().decode('utf-8', 'replace')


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
             strungAt: ymd(-9), cycleDays:60, memo:'',
             custom:{ body:'power77', frame:'matte', string:'lime', grip:'black', stencil:'none', charm:'none',
                       effect:'none', unlocked:['body:power77','frame:matte','string:lime','grip:black','stencil:none','charm:none','effect:none'] } } } }));
  rows.push(D.toRow({ id:'rec_y', type:'기록', createdAt:stamp(-1,20,30), date:ymd(-1), nick:'승우', userKey:'demo_me',
    cond:7, intensity:6, minutes:75, done:['스트록','풋워크'], weakness:['풋워크'], games:[{a:21,b:18}], result:'승', note:'어제 저녁 랠리' }));
  localStorage.setItem('bm_rows_v1', JSON.stringify(rows));
  return { rows: rows.length };
}
"""


def on_console(m):
    t = m.text or ''
    if 'Content Security Policy' in t or 'CSP' in t:
        csp.append(t[:200])
        return
    if m.type == 'error':
        loc = (getattr(m, 'location', None) or {}).get('url', '') or ''
        if not any(x in loc or x in t for x in ('accounts.google.com', 'gsi', 'tile.openstreetmap',
                                                'google-analytics', 'googletag', 'jsdelivr', 'fonts.g')):
            errors.append('console.error: ' + t + (' @ ' + loc if loc else ''))


def on_pageerror(e):
    errors.append('pageerror: ' + str(e))


PROBE_CARD = r"""
() => {
  const q = s => document.querySelector(s);
  const txt = el => el ? (el.textContent || '').replace(/\s+/g,' ').trim() : '';
  const card = q('[data-backhand]');
  const fold = card ? card.querySelector('details[data-fold="backhand"]') : null;
  const sum = q('[data-fold="ai-detail"] summary');
  const seg = card ? txt(card) : '';
  const spill = card ? Array.from(card.querySelectorAll('*')).filter(n => n.getBoundingClientRect().right > innerWidth + 1).length : -1;
  const body = q('[data-fold="ai-detail"] .fold__body');
  const html = body ? body.innerHTML : '';
  return {
    vw: innerWidth, docW: document.documentElement.scrollWidth,
    ver: (window.BM && BM.app && BM.app.version) || '',
    aiSummary: txt(sum),
    cardCount: document.querySelectorAll('[data-backhand]').length,
    level: card ? card.getAttribute('data-backhand') : '',
    guard: card ? card.getAttribute('data-backhand-guard') : null,
    title: card ? txt(card.querySelector('.planbox__t')) : '',
    advice: card ? txt(card.querySelector('[data-backhand-advice]')) : '',
    foldOpen: fold ? fold.hasAttribute('open') : null,
    foldSummary: fold ? txt(fold.querySelector('summary')) : '',
    body: seg,
    src: card ? txt(card.querySelector('.planbox__src')) : '',
    spill: spill,
    afterDeception: html.indexOf('data-deception=') >= 0 && html.indexOf('data-backhand=') > html.indexOf('data-deception='),
    hasNums: /145\.9|155\.0|814|°\/s|%MVIC|p<\.05|DOI/.test(seg)
  };
}
"""


def boot(browser, width, height):
    ctx = browser.new_context(viewport={'width': width, 'height': height}, device_scale_factor=2)
    page = ctx.new_page()
    page.on('console', on_console)
    page.on('pageerror', on_pageerror)
    page.route('**/*', lambda r: r.continue_() if r.request.url.startswith(BASE) else r.abort())
    page.goto(BASE + 'index.html?nocache=1175', wait_until='domcontentloaded')
    page.evaluate(AUTH)
    page.evaluate(SEED)
    page.reload(wait_until='domcontentloaded')
    page.wait_for_function('() => window.BM && BM.app && BM.app.ctx', timeout=30000)
    page.wait_for_timeout(900)
    return ctx, page


def save_log(page, weak=None, pain=None, note=None):
    page.evaluate("() => { const t=[...document.querySelectorAll('[data-tab]')].find(b=>b.getAttribute('data-tab')==='log'); if(t) t.click(); }")
    page.wait_for_timeout(400)
    if weak:
        page.click('[data-chipgroup="weakness"] [data-chip="%s"]' % weak)
        page.wait_for_timeout(150)
    if pain:
        page.click('[data-chipgroup="pain"] [data-chip="%s"]' % pain)
        page.wait_for_timeout(150)
    page.evaluate("""() => {
      const m = document.querySelector('[data-field="minutes"]');
      if (m) { m.value = '70'; m.dispatchEvent(new Event('input', {bubbles:true})); m.dispatchEvent(new Event('change', {bubbles:true})); }
      const it = document.querySelector('[data-field="intensity"]');
      if (it) { it.value = '7'; it.dispatchEvent(new Event('input', {bubbles:true})); }
      const cb = document.querySelector('[data-cond-band][data-cond-val="7"]');
      if (cb) cb.click();
      const f = [...document.querySelectorAll('details')].find(d => d.querySelector('[data-field="note"]'));
      if (f) f.open = true;
    }""")
    page.wait_for_timeout(300)
    if note:
        page.evaluate("""(txt) => {
          const n = document.querySelector('[data-field="note"]');
          if (n) { n.value = txt; n.dispatchEvent(new Event('input', {bubbles:true})); }
        }""", note)
        page.wait_for_timeout(200)
    page.click('[data-act="save-log"]')
    page.wait_for_timeout(1800)


def run_size(browser, width, height):
    tag = str(width)
    ctx, page = boot(browser, width, height)
    save_log(page, weak='클리어')
    page.evaluate(r"""() => { const d = document.querySelector('[data-fold="ai-detail"]'); if (d) d.open = true; }""")
    page.wait_for_timeout(300)
    info = page.evaluate(PROBE_CARD)
    print(json.dumps({k: (v if not isinstance(v, str) or len(v) < 260 else v[:260]) for k, v in info.items()},
                     ensure_ascii=False, indent=1)[:2200], flush=True)
    check(f'[{tag}] 화면 폭', info['vw'] == width, info['vw'])
    check(f'[{tag}] 앱 버전 v1.175.0', info['ver'] == 'v1.175.0', info['ver'])
    check(f'[{tag}] 백핸드 카드 1장', info['cardCount'] == 1, info['cardCount'])
    check(f'[{tag}] 약점 단계', info['level'] == 'weak', info['level'])
    check(f'[{tag}] 제목·부제', '백핸드 하이클리어 · 어깨 회전 · 짧은 끊어치기 · 약 10분' in (info['title'] or ''), info['title'])
    check(f'[{tag}] 오늘 이렇게', '오늘 이렇게 —' in (info['advice'] or ''), (info['advice'] or '')[:100])
    check(f'[{tag}] 접힌 채로 선다', info['foldOpen'] is False, info['foldOpen'])
    check(f'[{tag}] 접기 요약', '어깨 회전 · 짧은 끊어치기' in (info['foldSummary'] or ''), info['foldSummary'])
    check(f'[{tag}] 자세히 보기 요약에 백핸드', '백핸드' in (info['aiSummary'] or ''), info['aiSummary'])
    check(f'[{tag}] 기만 카드 뒤', info['afterDeception'] is True, info['afterDeception'])
    check(f'[{tag}] 참고 논문 한 줄', '참고 논문' in (info['src'] or ''), info['src'])
    check(f'[{tag}] 논문 수치 0', info['hasNums'] is False, info['body'][:120])
    check(f'[{tag}] 가로 넘침 0', info['docW'] <= width + 1, info['docW'])
    check(f'[{tag}] 카드 안 넘침 0', info['spill'] == 0, info['spill'])

    page.evaluate(r"""() => { const f = document.querySelector('[data-backhand] details[data-fold="backhand"]'); if (f) f.open = true; }""")
    page.wait_for_timeout(3300)
    opened = page.evaluate(r"""() => {
      const f = document.querySelector('[data-backhand] details[data-fold="backhand"]');
      const t = f ? (f.textContent || '').replace(/\s+/g,' ') : '';
      return { open: f ? f.hasAttribute('open') : null,
        cue3: t.indexOf('①') >= 0 && t.indexOf('②') >= 0 && t.indexOf('③') >= 0,
        drills: (f ? f.querySelectorAll('ul.bullets li').length : 0),
        spill: f ? Array.from(f.querySelectorAll('*')).filter(n => n.getBoundingClientRect().right > innerWidth + 1).length : -1,
        text: t.slice(0, 160) };
    }""")
    check(f'[{tag}] 펼치면 ①②③', opened['open'] is True and opened['cue3'], opened['text'])
    check(f'[{tag}] 펼친 뒤 넘침 0', opened['spill'] == 0, opened['spill'])
    page.evaluate(r"""() => {
      const c = document.querySelector('[data-backhand]');
      if (!c) return; c.scrollIntoView({block:'start'}); window.scrollBy(0, -84);
    }""")
    page.wait_for_timeout(500)
    page.screenshot(path=OUT + '/live-v1175-backhand-' + tag + '.png', full_page=False)
    check(f'[{tag}] 캡처', True, OUT + '/live-v1175-backhand-' + tag + '.png')
    check(f'[{tag}] 콘솔 오류 0', len(errors) == 0, ' | '.join(errors[:3]))
    check(f'[{tag}] CSP 위반 0', len(csp) == 0, ' | '.join(csp[:2]))
    ctx.close()


def run_guard(browser, width, height):
    tag = str(width)
    ctx, page = boot(browser, width, height)
    save_log(page, weak='클리어', pain='손목', note='백핸드 클리어가 자꾸 짧아')
    page.evaluate(r"""() => { const d = document.querySelector('[data-fold="ai-detail"]'); if (d) d.open = true; }""")
    page.wait_for_timeout(300)
    info = page.evaluate(PROBE_CARD)
    check(f'[{tag}] 통증 날 카드 1장', info['cardCount'] == 1, info['cardCount'])
    check(f'[{tag}] 안전 모드(on)', info['guard'] == 'on', info['guard'])
    check(f'[{tag}] 3/10 안내', '3/10' in (info['body'] or ''), (info['body'] or '')[:150])
    check(f'[{tag}] 가벼운 드릴만', '라켓 없이 어깨 회전 폼' in (info['body'] or '') and
          '딥 백핸드' not in (info['body'] or '') and '10개 × 3세트' not in (info['body'] or ''), (info['body'] or '')[:150])
    check(f'[{tag}] 넘침 0', info['docW'] <= width + 1, info['docW'])
    page.evaluate(r"""() => { const f = document.querySelector('[data-backhand] details[data-fold="backhand"]'); if (f) f.open = true; }""")
    page.wait_for_timeout(3300)
    page.evaluate(r"""() => {
      const g = document.querySelector('[data-backhand-guard-line]');
      if (g) g.scrollIntoView({block:'center'});
    }""")
    page.wait_for_timeout(500)
    page.screenshot(path=OUT + '/live-v1175-backhand-guard-' + tag + '.png', full_page=False)
    ctx.close()


# ---------- 배포 파일 ----------
for path, needle, label in [
    ('sw.js', "var VERSION = 'bm-v1.175.0'", 'sw.js 버전'),
    ('app.js', "version: 'v1.175.0'", 'app.js 버전'),
    ('js/push.js', "version: 'v1.175.0'", 'push.js 버전'),
    ('js/racket3d.js', "var REV = '1.175.0'", '3D rev'),
    ('index.html', 'styles.css?v=20261212-2', '스타일 캐시 키'),
    ('js/ai.js', 'var BACKHAND_CLEAR = {', 'ai.js BACKHAND_CLEAR'),
    ('js/ai.js', 'function backhandTierOf(', 'ai.js backhandTierOf'),
    ('js/ai.js', '10.5103/kjsb.2014.24.1.011', 'ai.js 논문 DOI'),
    ('js/views/log.js', 'data-fold="backhand"', 'log.js 접기'),
    ('js/views/log.js', 'backhandBlock(an && an.backhand)', 'log.js 배선'),
]:
    try:
        body = fetch(path)
        check('배포 ' + label, needle in body, path)
    except Exception as e:
        check('배포 ' + label, False, str(e))
try:
    twa = json.loads(fetch('twa-manifest.json'))
    check('배포 twa 1.175.0 (171)', twa.get('appVersionName') == '1.175.0' and twa.get('appVersionCode') == 171, twa.get('appVersionCode'))
except Exception as e:
    check('배포 twa', False, str(e))

with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=EXE, args=['--no-sandbox', '--disable-dev-shm-usage'])
    run_size(browser, 390, 844)
    run_size(browser, 320, 568)
    run_guard(browser, 390, 844)
    run_guard(browser, 320, 568)
    browser.close()

summary = {'total': len(checks), 'passed': sum(1 for c in checks if c['ok']),
           'consoleErrors': errors, 'csp': csp, 'checks': checks}
path = OUT + '/verify-1212-v1175-live.json'
with open(path, 'w', encoding='utf-8') as f:
    json.dump(summary, f, ensure_ascii=False, indent=1)
print('\n%d/%d 통과 · 콘솔 %d · CSP %d → %s' % (summary['passed'], summary['total'], len(errors), len(csp), path), flush=True)
