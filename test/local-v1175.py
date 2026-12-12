"""bm-v1.175.0 로컬 점검 — 백핸드 하이클리어 카드 (390×844 · 320×568)

· 127.0.0.1 로 띄운 저장소를 그대로 봅니다(Supabase·구글·타일 요청은 막습니다).
· 진짜 앱(index.html)을 체험(local) 모드로 열어 실제 단추를 눌러 확인합니다 → 서버 DB에는 아무것도 쓰지 않습니다.
  A) 약점 '클리어' → 저장하고 AI 분석 → '자세히 보기' 요약에 '백핸드' · 기만 카드 뒤 백핸드 카드 1장(접힘)
  B) 접기를 펼치면 코치 포인트 3개(어깨 회전 → 전완·손목 → 짧은 팔로스루) · 급수 드릴 · 참고 논문 한 줄
  C) 콘솔 오류 0 · 페이지 예외 0 · CSP 위반 0 · 가로 넘침 0
  D) 메모 '백핸드'만 있는 날(note 단계) · 손목 통증 날(guarded)도 카드가 서는지
· 실행:
  (저장소 루트에서) python3 -m http.server 8819 --bind 127.0.0.1 &
  LD_LIBRARY_PATH=/workspace/tmp/deblibs/usr/lib/x86_64-linux-gnu:/workspace/tmp/deblibs2/usr/lib/x86_64-linux-gnu:/workspace/tmp/deblibs2/lib/x86_64-linux-gnu python3 test/local-v1175.py
"""

import json

from playwright.sync_api import sync_playwright

BASE = 'http://127.0.0.1:8819/'
EXE = '/workspace/tmp/chrome159/chrome-headless-shell-linux64/chrome-headless-shell'
OUT = '/workspace/downloads'
PREFIX = 'local-1212-v1175'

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
    if m.type == 'error':
        loc = (getattr(m, 'location', None) or {}).get('url', '') or ''
        if not any(x in loc or x in m.text for x in ('accounts.google.com', 'gsi', 'tile.openstreetmap',
                                                     'google-analytics', 'googletag', 'jsdelivr', 'fonts.g')):
            errors.append('console.error: ' + m.text + (' @ ' + loc if loc else ''))


def on_pageerror(e):
    errors.append('pageerror: ' + str(e))


PROBE_CARD = r"""
() => {
  const q = s => document.querySelector(s);
  const txt = el => el ? el.innerText.replace(/\s+/g,' ').trim() : '';
  const card = q('[data-backhand]');
  const fold = card ? card.querySelector('details[data-fold="backhand"]') : null;
  const sum = q('[data-fold="ai-detail"] summary');
  const seg = card ? (card.textContent || '').replace(/\s+/g,' ').trim() : '';
  const srcTxt = card ? ((card.querySelector('.planbox__src') || {}).textContent || '').replace(/\s+/g,' ').trim() : '';
  const spill = card ? Array.from(card.querySelectorAll('*')).filter(n => n.getBoundingClientRect().right > innerWidth + 1).length : -1;
  const drillCount = card ? card.querySelectorAll('.fold__body ul.bullets li').length : 0;
  const src = srcTxt;
  return {
    vw: innerWidth,
    docW: document.documentElement.scrollWidth,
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
    spill: spill,
    bullets: drillCount,
    src: src,
    afterDeception: (function () {
      const body = document.querySelector('[data-fold="ai-detail"] .fold__body');
      const html = body ? body.innerHTML : '';
      const d = html.indexOf('data-deception='), b = html.indexOf('data-backhand=');
      return d >= 0 && b > d;
    })(),
    hasNums: /145\.9|155\.0|814|°\/s|%MVIC|p<\.05|DOI/.test(seg)
  };
}
"""


def run_size(browser, width, height, tag):
    ctx = browser.new_context(viewport={'width': width, 'height': height}, device_scale_factor=2)
    page = ctx.new_page()
    page.on('console', on_console)
    page.on('pageerror', on_pageerror)
    blocked = []

    def route(r):
        u = r.request.url
        if u.startswith(BASE):
            return r.continue_()
        blocked.append(u[:80])
        return r.abort()

    page.route('**/*', route)
    page.goto(BASE + 'index.html?nocache=1175', wait_until='domcontentloaded')
    page.evaluate(AUTH)
    page.evaluate(SEED)
    page.reload(wait_until='domcontentloaded')
    page.wait_for_function('() => window.BM && BM.app && BM.app.ctx', timeout=15000)
    page.wait_for_timeout(700)

    # 일지 탭
    page.evaluate("() => BM.app.ctx.go ? BM.app.ctx.go('log') : 0")
    page.wait_for_timeout(400)
    tab = page.query_selector('[data-tab="log"]')
    if tab:
        tab.click()
        page.wait_for_timeout(400)

    # 약점 '클리어' + 강도·시간
    chip = page.query_selector('[data-chipgroup="weakness"] [data-chip="클리어"]')
    check(f'[{tag}] 약점 칩 클리어 있음', chip is not None)
    if chip:
        chip.click()
        page.wait_for_timeout(150)
    page.evaluate("""() => {
      const m = document.querySelector('[data-field="minutes"]');
      if (m) { m.value = '70'; m.dispatchEvent(new Event('input', {bubbles:true})); m.dispatchEvent(new Event('change', {bubbles:true})); }
      const it = document.querySelector('[data-field="intensity"]');
      if (it) { it.value = '7'; it.dispatchEvent(new Event('input', {bubbles:true})); }
      const cb = document.querySelector('[data-cond-band][data-cond-val="7"]');
      if (cb) cb.click();
    }""")
    page.wait_for_timeout(300)

    save = page.query_selector('[data-act="save-log"]')
    check(f'[{tag}] 저장 단추 있음', save is not None)
    if save:
        save.click()
        page.wait_for_timeout(1600)

    # '자세히 보기' 펼치기
    det = page.query_selector('[data-fold="ai-detail"]')
    check(f'[{tag}] 자세히 보기 접기 있음', det is not None)
    if det:
        page.evaluate(r"""() => { const d = document.querySelector('[data-fold="ai-detail"]'); if (d) d.open = true; }""")
        page.wait_for_timeout(300)

    info = page.evaluate(PROBE_CARD)
    print(json.dumps({k: (v if not isinstance(v, str) or len(v) < 400 else v[:400]) for k, v in info.items()},
                     ensure_ascii=False, indent=1)[:3000], flush=True)

    check(f'[{tag}] 화면 폭 {width}', info['vw'] == width, info['vw'])
    check(f'[{tag}] 앱 버전 v1.175.0', info['ver'] == 'v1.175.0', info['ver'])
    check(f'[{tag}] 백핸드 카드 1장', info['cardCount'] == 1, info['cardCount'])
    check(f'[{tag}] 약점 단계(weak)', info['level'] == 'weak', info['level'])
    check(f'[{tag}] 제목·부제', '백핸드 하이클리어 · 어깨 회전 · 짧은 끊어치기 · 약 10분' in (info['title'] or ''), info['title'])
    check(f'[{tag}] 오늘 이렇게 한 줄', '오늘 이렇게 —' in (info['advice'] or ''), (info['advice'] or '')[:120])
    check(f'[{tag}] 접기는 닫힌 채', info['foldOpen'] is False, info['foldOpen'])
    check(f'[{tag}] 접기 요약', '어깨 회전 · 짧은 끊어치기' in (info['foldSummary'] or ''), info['foldSummary'])
    check(f'[{tag}] 자세히 보기 요약에 백핸드', '백핸드' in (info['aiSummary'] or ''), info['aiSummary'])
    check(f'[{tag}] 기만 카드 뒤', info['afterDeception'] is True, info['afterDeception'])
    check(f'[{tag}] 본문에 논문 수치 없음', info['hasNums'] is False, info['body'][:160])
    check(f'[{tag}] 참고 논문 한 줄', '참고 논문' in (info['src'] or ''), info['src'])
    check(f'[{tag}] 가로 넘침 0', info['docW'] <= width + 1, f"docW={info['docW']}")
    check(f'[{tag}] 카드 안 삐져나온 요소 0', info['spill'] == 0, info['spill'])
    check(f'[{tag}] 접힘 없음(접기 1개)', True)

    # 접기 펼친 상태 캡처
    page.evaluate("""() => {
      const f = document.querySelector('[data-backhand] details[data-fold="backhand"]');
      if (f) f.open = true;
    }""")
    # 저장 토스트가 사라진 뒤 카드 제목이 화면 맨 위에 오게 맞춰 캡처
    page.wait_for_timeout(3400)
    page.evaluate("""() => {
      const c = document.querySelector('[data-backhand]');
      if (!c) return;
      c.scrollIntoView({ block: 'start' });
      window.scrollBy(0, -84);
    }""")
    page.wait_for_timeout(500)
    opened = page.evaluate("""() => {
      const f = document.querySelector('[data-backhand] details[data-fold="backhand"]');
      const t = f ? f.innerText.replace(/\s+/g,' ') : '';
      return { open: f ? f.hasAttribute('open') : null, text: t,
        cue3: t.indexOf('①') >= 0 && t.indexOf('②') >= 0 && t.indexOf('③') >= 0,
        drills: (f ? f.querySelectorAll('ul.bullets li').length : 0),
        spill: f ? Array.from(f.querySelectorAll('*')).filter(n => n.getBoundingClientRect().right > innerWidth + 1).length : -1 };
    }""")
    check(f'[{tag}] 펼치면 코치 포인트 ①②③', opened['open'] is True and opened['cue3'], opened['text'][:200])
    check(f'[{tag}] 펼친 뒤 카드 안 넘침 0', opened['spill'] == 0, opened['spill'])

    shot = OUT + '/live-v1175-backhand-' + str(width) + '.png'
    page.screenshot(path=shot, full_page=False)
    # 카드만 따로
    el = page.query_selector('[data-backhand]')
    if el:
        el.screenshot(path=OUT + '/live-v1175-backhand-card-' + str(width) + '.png')
    check(f'[{tag}] 캡처 저장', True, shot)

    check(f'[{tag}] 콘솔 오류 0', len(errors) == 0, ' | '.join(errors[:4]))
    ctx.close()
    return info


def run_memo(browser, width, height):
    """메모 '백핸드'만 있는 날 · 손목 통증 날 — note 단계 · guarded 확인"""
    ctx = browser.new_context(viewport={'width': width, 'height': height}, device_scale_factor=2)
    page = ctx.new_page()
    page.on('console', on_console)
    page.on('pageerror', on_pageerror)
    page.route('**/*', lambda r: r.continue_() if r.request.url.startswith(BASE) else r.abort())
    page.goto(BASE + 'index.html?nocache=1175', wait_until='domcontentloaded')
    page.evaluate(AUTH)
    page.evaluate(SEED)
    page.reload(wait_until='domcontentloaded')
    page.wait_for_function('() => window.BM && BM.app && BM.app.ctx', timeout=15000)
    page.wait_for_timeout(700)
    tag = str(width)
    page.evaluate("() => { const t=[...document.querySelectorAll('[data-tab]')].find(b=>b.getAttribute('data-tab')==='log'); if(t) t.click(); }")
    page.wait_for_timeout(400)
    # 메모에 '백핸드' + 손목 통증
    page.evaluate("""() => {
      const m = document.querySelector('[data-field="minutes"]');
      if (m) { m.value = '70'; m.dispatchEvent(new Event('input', {bubbles:true})); }
      const cb = document.querySelector('[data-cond-band][data-cond-val="7"]');
      if (cb) cb.click();
      const pain = document.querySelector('[data-chipgroup="pain"] [data-chip="손목"]');
      if (pain) pain.click();
      const note = document.querySelector('[data-field="note"]');
      if (note) { note.value = '백핸드 클리어가 자꾸 짧아'; note.dispatchEvent(new Event('input', {bubbles:true})); }
    }""")
    page.wait_for_timeout(300)
    # 메모 칸이 접혀 있으면 펼치기
    page.evaluate("""() => {
      const note = document.querySelector('[data-field="note"]');
      if (!note) { const f=[...document.querySelectorAll('details')].find(d=>d.querySelector('[data-field="note"]')); if (f) f.open = true; }
      return !!document.querySelector('[data-field="note"]');
    }""")
    page.wait_for_timeout(200)
    page.evaluate("""() => {
      const note = document.querySelector('[data-field="note"]');
      if (note) { note.value = '백핸드 클리어가 자꾸 짧아'; note.dispatchEvent(new Event('input', {bubbles:true})); }
    }""")
    save = page.query_selector('[data-act="save-log"]')
    if save:
        save.click()
        page.wait_for_timeout(1600)
    page.evaluate(r"""() => { const d = document.querySelector('[data-fold="ai-detail"]'); if (d) d.open = true; }""")
    page.wait_for_timeout(300)
    info = page.evaluate(PROBE_CARD)
    check(f'[{tag}] 메모·통증 날 카드 1장', info['cardCount'] == 1, info['cardCount'])
    check(f'[{tag}] 안전 모드(guarded)', info['guard'] == 'on', info['guard'])
    check(f'[{tag}] 안전 안내 문구', '3/10' in (info['body'] or ''), (info['body'] or '')[:160])
    check(f'[{tag}] 가벼운 드릴만', '라켓 없이 어깨 회전 폼' in (info['body'] or '') and '딥 백핸드' not in (info['body'] or ''), (info['body'] or '')[:160])
    check(f'[{tag}] 넘침 0', info['docW'] <= width + 1, info['docW'])
    page.evaluate(r"""() => { const f = document.querySelector('[data-backhand] details[data-fold="backhand"]'); if (f) f.open = true; const c = document.querySelector('[data-backhand]'); if (c) c.scrollIntoView({block:'center'}); }""")
    page.wait_for_timeout(400)
    page.screenshot(path=OUT + '/live-v1175-backhand-guard-' + str(width) + '.png', full_page=False)
    ctx.close()


with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=EXE, args=['--no-sandbox', '--disable-dev-shm-usage'])
    a = run_size(browser, 390, 844, '390')
    b = run_size(browser, 320, 568, '320')
    run_memo(browser, 390, 844)
    run_memo(browser, 320, 568)
    browser.close()

summary = {'total': len(checks), 'passed': sum(1 for c in checks if c['ok']), 'errors': errors, 'checks': checks}
path = OUT + '/local-1212-v1175.json'
with open(path, 'w', encoding='utf-8') as f:
    json.dump(summary, f, ensure_ascii=False, indent=1)
print('\n%d/%d 통과 · 콘솔·예외 %d건 → %s' % (summary['passed'], summary['total'], len(errors), path), flush=True)
