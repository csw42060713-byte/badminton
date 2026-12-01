#!/usr/bin/env python3
"""bm-v1.120.0 — 라이브(390×844) 전체 화면 점검.

  실행(저장소 루트에서):
    python3 test/check-v1120.py

  · https://csw42060713-byte.github.io/badminton/ 에 실제로 올라간 판(sw.js · 앱 버전)이
    bm-v1.120.0 / v1.120.0 인지 확인합니다.
  · 5개 탭(일지 & AI · 매칭 · 커뮤니티 · 코치 · MY) + DM 채팅 + 3D 라켓 쇼룸을
    실제로 열고 스크롤·클릭하며 콘솔 오류 · 페이지 오류 · 4xx · 가로 넘침 ·
    44px 미만 터치를 함께 셉니다.
  · 이번 판에서 고친 것도 함께 확인합니다:
      - 상단 하위 탭(찾기/받은 요청/…)과 하단 5개 독이 불투명(뒤 글씨 비침 0)
      - 숫자·글꼴이 산세리프 + 고정폭(tabular-nums)
      - 매칭 카드 3단(상단 프로필+궁합 / 중단 소개+태그 / 하단 액션)
      - 마지막 카드가 하단 독에 반쯤 걸리지 않음(본문 아래 여백)
  · 화면 캡처는 /workspace/downloads/v1120_live_*.png 로 저장합니다.
  · 점검용 계정·기록은 이 브라우저 안에만 심습니다(서버에 쓰지 않음).
"""
import json, os
from playwright.sync_api import sync_playwright

URL = os.environ.get('BM_URL', 'https://csw42060713-byte.github.io/badminton/')
OUT = os.environ.get('BM_OUT', '/workspace/downloads')

SMALL_JS = r"""() => {
  const out = [];
  const sel = '#main button, #main [role=button], #main a, #main input:not([type=hidden]), ' +
              '#tabbar button, .hdr button, #sheet.is-on button, #sheet.is-on [role=tab], #sheet.is-on input';
  document.querySelectorAll(sel).forEach((el) => {
    if (/nsm7Bb|LgbsSe/.test((el.className || '').toString())) return;  /* 외부 로그인 마크업 */
    const r = el.getBoundingClientRect();
    const cs = getComputedStyle(el);
    if (r.width < 1 || r.height < 1 || cs.visibility === 'hidden' || cs.display === 'none' || +cs.opacity === 0) return;
    let ex = 0;
    try {
      const af = getComputedStyle(el, '::after');
      const inset = parseFloat((af.inset || '0').split(' ')[0]) || 0;
      if (af.content && af.content !== 'none' && inset < 0) ex = -inset * 2;
    } catch (e) {}
    const h = r.height + ex, w = r.width + ex;
    if (h < 43.5 || w < 43.5) {
      out.push({ lbl: (el.getAttribute('aria-label') || el.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 24),
                 cls: (el.className || '').toString().slice(0, 34), w: Math.round(w), h: Math.round(h) });
    }
  });
  return out;
}"""

OVERFLOW_JS = r"""() => {
  const d = document.documentElement;
  const over = [];
  document.querySelectorAll('#main *, #sheet.is-on *, .hdr *, #tabbar *').forEach((el) => {
    const r = el.getBoundingClientRect();
    if (r.width < 2) return;
    if (r.right > d.clientWidth + 1.5 || r.left < -1.5) {
      const cs = getComputedStyle(el);
      if (cs.position === 'fixed') return;
      over.push({ cls: (el.className || '').toString().slice(0, 30), l: Math.round(r.left), r: Math.round(r.right) });
    }
  });
  return { docW: d.clientWidth, scrollW: d.scrollWidth, over: over.slice(0, 8) };
}"""

SEED_SESSION = """
(account) => {
  const session = {
    kind: 'email', email: account.email, name: account.name, token: '', source: 'local',
    at: '2026-11-21 08:30:00', onboardedAt: '2026-11-01 09:00:00',
    profile: { nick: account.name, level: 'C조', discipline: '복식', region: '경기', club: '나래울', onboardedAt: '2026-11-01 09:00:00' }
  };
  localStorage.setItem('bm_auth_v1', JSON.stringify(session));
  localStorage.setItem('bm_seen_v1', 'true');
  localStorage.setItem('bm_backend_v1', JSON.stringify('local'));
  return session;
}
"""

SEED_ROWS = """
() => {
  const session = BM.auth.session();
  const me = BM.auth.meKeyFor(session);
  const rowsKey = BM.auth.rowsKeyFor(session);
  const col = BM.domain.COL;
  const rows = BM.fixtures.demo().map((r) => {
    const copy = r.slice();
    ['사용자ID', '대상', '팀'].forEach((name) => {
      const i = col[name];
      if (i != null && copy[i] === 'demo_me') copy[i] = me;
    });
    const ti = col['대상'];
    if (ti != null && copy[0] != null) {
      if (String(copy[ti]) === 'th_night') copy[ti] = 'th_def';
      /* 픽스처 데모 계정은 나이트 테마라, 흰색 기본 테마(th_def)로 맞춰 찍습니다 */
      if (copy[col['사용자ID']] === me) {
        try {
          const deco = JSON.parse(copy[col['꾸미기']] || '{}');
          if (deco && deco.theme) { deco.theme = 'th_def'; copy[col['꾸미기']] = JSON.stringify(deco); }
        } catch (e) {}
      }
    }
    return copy;
  });
  localStorage.setItem(rowsKey, JSON.stringify(rows));
  return { me, count: rows.length };
}
"""


def main():
    shots, log = [], []
    st = {'console': [], 'pageerror': [], 'http': [], 'overflow': [], 'small': []}
    with sync_playwright() as p:
        br = p.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
        ctx = br.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2,
                             is_mobile=True, has_touch=True, locale='ko-KR',
                             timezone_id='Asia/Seoul', service_workers='block')
        pg = ctx.new_page()

        def _console(m):
            if m.type != 'error':
                return
            try:
                loc = (m.location or {}).get('url', '')
            except Exception:
                loc = ''
            if 'accounts.google.com' in loc or 'GSI_LOGGER' in m.text:
                return
            st['console'].append((m.text[:160], loc[:80]))

        pg.on('console', _console)
        pg.on('pageerror', lambda e: st['pageerror'].append(str(e)[:200]))
        pg.on('response', lambda r: st['http'].append((r.status, r.url[:110]))
              if r.status in (400, 401, 404, 500) else None)

        def shot(name):
            path = os.path.join(OUT, 'v1120_live_' + name + '.png')
            pg.screenshot(path=path)
            shots.append(path)

        def measure(tag):
            st['overflow'].append((tag, pg.evaluate(OVERFLOW_JS)))
            st['small'].extend([(tag, x) for x in pg.evaluate(SMALL_JS)])

        def scroll(y):
            pg.evaluate('(y) => window.scrollTo(0, y)', y)
            pg.wait_for_timeout(420)

        # ---------- 0. 라이브 판 확인 ----------
        pg.goto(URL, wait_until='networkidle')
        pg.wait_for_timeout(1000)
        sw = pg.evaluate("async () => (await fetch('sw.js', {cache:'no-store'})).text()")
        lock = pg.evaluate("async () => (await fetch('index.html', {cache:'no-store'})).text()")
        log.append(('라이브 sw.js 가 bm-v1.120.0', "var VERSION = 'bm-v1.120.0'" in sw))
        log.append(('라이브 styles.css?v=20261201-2', 'styles.css?v=20261201-2' in lock))

        # ---------- 1. 화면을 채우기 (이 브라우저 안에서만) ----------
        if pg.locator('.start__guest').count():
            pg.click('.start__guest')
            pg.wait_for_timeout(1200)
        pg.evaluate(SEED_SESSION, {'email': 'narae@example.com', 'name': '나래'})
        pg.reload()
        pg.wait_for_function("() => window.BM && document.querySelector('.view')", timeout=15000)
        pg.add_script_tag(url=URL + 'test/fixtures.js')
        pg.evaluate(SEED_ROWS)
        pg.reload()
        pg.wait_for_function("() => window.BM && document.querySelector('.view')", timeout=15000)
        for _ in range(4):
            if pg.locator('#sheet.is-on').count():
                try:
                    pg.locator('#sheet .sheet__head [data-close]').first.click(timeout=1500)
                except Exception:
                    pg.keyboard.press('Escape')
            pg.wait_for_timeout(240)
        appver = pg.evaluate("() => (BM.app && BM.app.version) || ''")
        log.append(('앱 버전 v1.120.0', appver == 'v1.120.0', appver))

        # ---------- 2. 글꼴·숫자 ----------
        font = pg.evaluate("""() => {
          const b = getComputedStyle(document.body);
          const num = document.querySelector('.hero__stat strong, .stat strong, .fit strong');
          const ns = num ? getComputedStyle(num) : null;
          return { family: b.fontFamily, feature: b.fontFeatureSettings,
                   numVariant: ns ? ns.fontVariantNumeric : '' };
        }""")
        log.append(('본문 글꼴에 한국어 산세리프', 'Noto Sans' in font['family'] or 'Pretendard' in font['family'],
                    font['family'][:70]))
        log.append(('숫자 고정폭(tnum)', '"tnum" 1' in font['feature'] or 'tabular' in (font['numVariant'] or ''),
                    font['feature'] + ' / ' + font['numVariant']))

        # ---------- 3. 다섯 탭 ----------
        for h, name, label in (('#/log', '1_log', '일지 & AI'), ('#/matching', '2_matching', '매칭'),
                               ('#/community', '3_community', '커뮤니티'), ('#/coach', '4_coach', '코치'),
                               ('#/my', '5_my', 'MY')):
            pg.evaluate("(h) => { location.hash = h; }", h)
            pg.wait_for_timeout(900)
            scroll(0)
            shot(name + '_top')
            scroll(760)
            shot(name + '_mid')
            scroll(4000)
            pg.wait_for_timeout(500)
            measure(name + '_bottom')
            # 마지막 카드가 하단 독에 걸리지 않는지: 문서 끝에서 마지막 카드 아래 여백
            gap = pg.evaluate("""() => {
              const cards = Array.from(document.querySelectorAll('#main .view > *')).filter((el) => el.getBoundingClientRect().height > 40);
              const last = cards[cards.length - 1];
              if (!last) return null;
              const bar = document.querySelector('.tabbar') || document.querySelector('#tabbar');
              const r = last.getBoundingClientRect();
              const b = bar ? bar.getBoundingClientRect() : null;
              return { cardBottom: Math.round(r.bottom), barTop: b ? Math.round(b.top) : null,
                       scrollGap: Math.round(document.querySelector('#main').getBoundingClientRect().bottom - (b ? b.top : 0)) };
            }""")
            log.append((label + ' — 끝까지 내려도 마지막 카드가 독 위에서 끝남',
                        bool(gap) and gap['cardBottom'] <= (gap['barTop'] or 0) + 2, json.dumps(gap)))
            scroll(0)

        # ---------- 4. 매칭 하위 탭·하단 독 불투명 확인 ----------
        pg.evaluate("() => { location.hash = '#/matching'; }")
        pg.wait_for_timeout(800)
        bars = pg.evaluate("""() => {
          const m = document.querySelector('.mtabs');
          const t = document.querySelector('.tabbar');
          const cs = (el) => { const s = getComputedStyle(el); return { bg: s.backgroundColor, bf: s.backdropFilter || s.webkitBackdropFilter }; };
          return { mtabs: m ? cs(m) : null, tabbar: t ? cs(t) : null };
        }""")
        def opaque(c):
            if not c:
                return False
            bg = c['bg'] or ''
            alpha = 1
            if 'rgba' in bg:
                try:
                    alpha = float(bg.rsplit(',', 1)[1].strip(' )'))
                except Exception:
                    alpha = 1
            return alpha >= 0.95 and (c['bf'] in ('none', ''))
        log.append(('매칭 하위 탭 불투명(뒤 비침 0)', opaque(bars['mtabs']), json.dumps(bars['mtabs'], ensure_ascii=False)))
        log.append(('하단 5개 독 불투명(뒤 비침 0)', opaque(bars['tabbar']), json.dumps(bars['tabbar'], ensure_ascii=False)))

        # 스크롤해서 하위 탭이 붙은 상태 캡처 + 매칭 카드 3단
        scroll(740)
        shot('2_matching_sticky')
        thirds = pg.evaluate("""() => {
          const c = document.querySelector('.pcard');
          if (!c) return null;
          return { top: !!c.querySelector('.pcard__top'), mid: !!c.querySelector('.pcard__mid'),
                   act: !!c.querySelector('.pcard__act'),
                   cheerInAct: !!(c.querySelector('.pcard__act .cheerbtn')) };
        }""")
        log.append(('매칭 카드 3단(상단/중단/하단) + 응원은 하단', bool(thirds) and thirds['top'] and thirds['mid'] and thirds['act'] and thirds['cheerInAct'],
                    json.dumps(thirds)))
        pg.locator('.pcard').first.click()
        pg.wait_for_timeout(900)
        shot('2_matching_profile')
        pg.keyboard.press('Escape')
        pg.wait_for_timeout(500)
        scroll(0)

        # ---------- 5. 일지 저장 → AI 분석 + 공유 초대 ----------
        pg.evaluate("() => { location.hash = '#/log'; }")
        pg.wait_for_timeout(800)
        for chip in ('드라이브', '헤어핀'):
            pg.evaluate("""(name) => {
              const el = Array.from(document.querySelectorAll('button, span, label'))
                .filter((e) => e.textContent.trim() === name)[0];
              if (el) el.click();
            }""", chip)
            pg.wait_for_timeout(150)
        field = pg.query_selector("[data-field='minutes']")
        if field:
            field.fill('90')
        btn = pg.query_selector("[data-act='save-log']")
        if btn:
            btn.scroll_into_view_if_needed()
            btn.click()
            pg.wait_for_timeout(3200)
        has_ai = pg.locator('[data-region="analysis"]').count() > 0
        has_share = pg.locator('[data-region="share"]').count() > 0
        log.append(('일지 저장 → AI 분석 카드', has_ai))
        log.append(('저장 직후 공유 초대(큰 버튼 + 보조 줄 + 토글)', has_share))
        if has_share:
            log.append(('공유 초대 동작 3개 그대로',
                        pg.locator('[data-act="share-card"]').count() > 0
                        and pg.locator('[data-act="share-log"]').count() > 0
                        and pg.locator('[data-act="toggle-racket"]').count() > 0))
            pg.evaluate("""() => {
              const el = document.querySelector('[data-region="share"]');
              window.scrollTo(0, Math.max(0, el.getBoundingClientRect().top + window.scrollY - 110));
            }""")
            pg.wait_for_timeout(500)
            shot('1_log_share')
        measure('log_after_save')

        # ---------- 6. MY 꾸미기 시트 열고 닫기 ----------
        pg.evaluate("() => { location.hash = '#/my'; }")
        pg.wait_for_timeout(900)
        scroll(0)
        if pg.locator("[data-act='decorate-sheet']").count():
            pg.locator("[data-act='decorate-sheet']").first.click()
            pg.wait_for_timeout(1200)
            log.append(('MY 프로필 꾸미기 시트가 열린다', pg.locator('#sheet.is-on').count() > 0))
            shot('5_my_decorate')
            measure('my_decorate')
            try:
                pg.locator('#sheet .sheet__head [data-close]').first.click(timeout=2000)
            except Exception:
                pg.keyboard.press('Escape')
            pg.wait_for_timeout(600)
            log.append(('꾸미기 시트가 닫힌다', pg.locator('#sheet.is-on').count() == 0))
        scroll(0)
        shot('5_my_top2')

        # ---------- 7. DM 채팅 ----------
        pg.click('#hdrChat')
        pg.wait_for_timeout(900)
        shot('6_chat_list')
        rooms = pg.locator('[data-thread]').count()
        log.append(('DM 대화 목록이 열린다', rooms > 0, str(rooms)))
        if rooms:
            pg.locator('[data-thread]').first.click()
            pg.wait_for_timeout(1000)
            pg.evaluate("""() => { const b = document.querySelector('.dm__scroll'); if (b) b.scrollTop = b.scrollHeight; }""")
            pg.wait_for_timeout(400)
            shot('6_chat_room')
            measure('chat_room')
            log.append(('DM 대화방에 말풍선이 보인다', pg.locator('.dmsg').count() > 0, str(pg.locator('.dmsg').count())))
            pg.keyboard.press('Escape')
            pg.wait_for_timeout(500)

        # ---------- 8. 3D 라켓 쇼룸 ----------
        pg.click('#hdrRacket')
        pg.wait_for_timeout(1600)
        try:
            pg.wait_for_function("() => { const c = document.querySelector('.rk3d__cv'); return c && c.width > 100; }", timeout=9000)
            has3d = True
        except Exception:
            has3d = False
        pg.wait_for_timeout(900)
        log.append(('3D 라켓 쇼룸 캔버스가 그려진다', has3d))
        shot('7_racket_3d')
        measure('racket_3d')
        if pg.locator('#sheet .sheet__head [data-close]').count():
            try:
                pg.locator('#sheet .sheet__head [data-close]').first.click(timeout=2000)
            except Exception:
                pg.keyboard.press('Escape')
        pg.wait_for_timeout(500)
        scroll(0)
        shot('8_after_all')
        ctx.close()
        br.close()

    # ---------- 결과 ----------
    print('=== 라이브 판 ===')
    for row in log[:4]:
        print(' ', row)
    print('=== 화면 점검 ===')
    bad = 0
    for row in log[4:]:
        ok = bool(row[1])
        if not ok:
            bad += 1
        print(('  ✓' if ok else '  ✗'), row[0], ('· ' + str(row[2])) if len(row) > 2 else '')
    overflow = [o for o in st['overflow'] if o[1]['over'] or o[1]['scrollW'] > o[1]['docW']]
    print('=== 가로 넘침 ===', '0' if not overflow else json.dumps(overflow, ensure_ascii=False)[:600])
    print('=== 44px 미만 터치 ===', '0' if not st['small'] else json.dumps(st['small'][:8], ensure_ascii=False))
    cons = list(st['console'])
    print('=== 콘솔 오류 ===', len(cons), cons[:4])
    print('=== 페이지 오류 ===', len(st['pageerror']), st['pageerror'][:4])
    http = [h for h in st['http'] if 'accounts.google.com' not in h[1] and '/gsi/' not in h[1]]
    print('=== 4xx/5xx ===', len(http), http[:4])
    print('=== 캡처 ===')
    for s in shots:
        print(' ', s)
    print('=== 요약 ===', '실패 %d' % bad if bad else '모두 통과',
          '| 넘침 %d · 44px미만 %d · 콘솔 %d · 페이지오류 %d · 4xx %d'
          % (len(overflow), len(st['small']), len(cons), len(st['pageerror']), len(http)))


if __name__ == '__main__':
    main()
