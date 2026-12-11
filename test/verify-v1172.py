"""bm-v1.172.0 라이브 검증 — 12/11 아침·점심 동호인 사용성 점검 6건 (390×844 · 320×568)

  LD_LIBRARY_PATH=/workspace/.tmp/lib:/workspace/.tmp/nsslib python3 verify-1211-live.py

라이브 https://csw42060713-byte.github.io/badminton/?nocache=1 를 실제 Chromium 으로 열어
 · 버전(bm-v1.172.0 · v1.172.0 · styles v=20261211-2 · TWA 1.172.0/168) · 콘솔 오류 0 · 가로 넘침 0
 · ① 내 커스텀 라켓 — 줄 상태 중복 정리(배지 '줄 갈고 1일' + '교체까지 59일' + 카드 한 줄)
 · ② 잠긴 바디 미리보기 — 칸의 '미리보기' 표시 → 첫 탭 3D 미리보기(하트 그대로) → 한 번 더 탭 열기
 · ③ 코트 점수판 — 듀스/선취 줄, 11점제 선취 11-10 종료, 헤더·설정 요약에 '선취'
 · ④ 기술 가이드 — 다섯 기술 한 카드(① 처음 연습 → ② 기본 가이드)
 · ⑤ 지난 게스트 모집 '종료' 배지·흐림 + ⚡ 번개 인원·급수 칩
 · ⑥ 코치 탭 체험 모드 — 잠금 단추·'로그인 필요'
를 확인하고 downloads/live-1211-*.png 에 남깁니다.
"""
import json
from datetime import datetime, timezone, timedelta
from playwright.sync_api import sync_playwright

BASE = 'https://csw42060713-byte.github.io/badminton/?nocache=172'
OUT = '/workspace/downloads'

AUTH = r"""
() => {
  localStorage.clear(); sessionStorage.clear();
  localStorage.setItem('bm_backend_v1', JSON.stringify('local'));
  localStorage.setItem('bm_seen_v1', JSON.stringify(true));
  localStorage.setItem('bm_auth_v1', JSON.stringify({ kind:'guest', guest:true, name:'조환비', at:new Date().toISOString(),
    onboardedAt:'2026-11-01 09:00:00',
    profile:{ nick:'조환비', level:'C조', discipline:'복식', region:'서울', club:'나래울', onboardedAt:'2026-11-01 09:00:00' } }));
  return true;
}
"""

SEED = r"""
() => {
  const D = BM.domain, U = BM.util;
  const now = new Date();
  const p2 = n => String(n).padStart(2,'0');
  const ymd = off => { const d = new Date(now.getTime() + off*86400000);
    return d.getFullYear()+'-'+p2(d.getMonth()+1)+'-'+p2(d.getDate()); };
  const stamp = (off, h, m) => ymd(off) + ' ' + p2(h) + ':' + p2(m||0) + ':00';
  const me = 'demo_me';
  const rows = [];
  rows.push(D.toRow({ id:'pf_me', type:'프로필', createdAt:'2026-11-01 09:00:00', nick:'조환비', userKey:me,
    level:'C조', discipline:'복식', region:'서울', club:'나래울',
    theme:{ theme:'th_def', avatar:'🦋', role:'club' } }));
  /* 하트 — 광고 보상 2줄(4개)로 바디 미리보기·열기를 실측할 수 있게 */
  rows.push(D.toRow({ id:'ad_1', type:'광고하트', createdAt:stamp(-1, 10, 0), nick:'조환비', userKey: me, likes: 2, target: me }));
  rows.push(D.toRow({ id:'ad_2', type:'광고하트', createdAt:stamp(0, 10, 0), nick:'조환비', userKey: me, likes: 2, target: me }));
  /* 어제 적은 일지 — 줄 상태·오늘 컨디션 카드가 서는 조건 */
  rows.push(D.toRow({ id:'rec_1', type:'기록', createdAt:stamp(-1, 20, 30), date:ymd(-1), nick:'조환비', userKey: me,
    cond:7, intensity:6, minutes:70, done:['스트록'], weakness:['풋워크'], games:[{a:21,b:18}], result:'승' }));
  /* 지난 게스트 모집(어제 저녁) + 앞날 모집(12/31) — 종료 표시 비교용 */
  rows.push(D.toRow({ id:'post_past', type:'소셜', createdAt:stamp(-3, 9, 0), date:ymd(-3), nick:'코트지기', userKey:'u_other1',
    text:'어제 저녁 게스트 모집합니다!', plan:{ topic:'게스트 모집', meet:{ when:'12/10(목) 19:00~21:00', place:'올림픽체육관', cap:'6', level:'C조' } } }));
  rows.push(D.toRow({ id:'post_next', type:'소셜', createdAt:stamp(0, 8, 0), date:ymd(0), nick:'네트앞여우', userKey:'u_other2',
    text:'연말에 같이 쳐요!', plan:{ topic:'게스트 모집', meet:{ when:'12/31(목) 19:00~21:00', place:'올림픽체육관', cap:'6', level:'C조' } } }));
  /* 승인된 코치 1명 — 체험 모드 잠금 단추 확인 */
  rows.push(D.toRow({ id:'pf_coach', type:'프로필', createdAt:stamp(-20,10,0), nick:'네트앞여우', userKey:'u_net',
    level:'선수부', discipline:'단식', region:'서울', club:'나래울',
    theme:{ theme:'th_def', avatar:'🦉', role:'coach' } }));
  rows.push(D.toRow({ id:'mt_mentor', type:'멘토신청', createdAt:stamp(-15,10,0), nick:'네트앞여우', userKey:'u_net',
    target: D.ADMIN_TARGET, status:'승인',
    payload:{ status:'승인', type:'체육관 코치', affiliation:'나래울', experience:'5년', reason:'지도',
      level:'선수부', discipline:'단식', region:'서울', club:'나래울', proof:'자격증' } }));
  localStorage.setItem('bm_rows_v1', JSON.stringify(rows));
  return { rows: rows.length };
}
"""

results = {}
errors, ext_errors = [], []
EXT = ('accounts.google.com', 'gsi', 'tile.openstreetmap', 'google-analytics', 'googletag', 'jsdelivr', 'fonts.g')


def on_console(m):
    if m.type != 'error':
        return
    loc = (getattr(m, 'location', None) or {}).get('url', '') or ''
    row = 'console.error: ' + m.text + (' @ ' + loc if loc else '')
    if any(x in loc or x in m.text for x in EXT):
        ext_errors.append(row)
    else:
        errors.append(row)


def overflow(page, scope='body *'):
    return page.evaluate("""(sel) => {
      const out = [];
      document.querySelectorAll(sel).forEach(el => {
        const r = el.getBoundingClientRect();
        if (r.width && (r.right > window.innerWidth + 1 || r.left < -1)) {
          out.push((el.tagName + '.' + (el.className || '')).slice(0, 70) + ' right=' + Math.round(r.right));
        }
      });
      return { docScroll: document.documentElement.scrollWidth, inner: window.innerWidth, over: out.slice(0, 6) };
    }""", scope)



def tap(page, sel):
    """요소를 화면 안으로 스크롤한 뒤 실제 탭. 좁은 화면에서 가려지면 DOM 클릭으로 넘어갑니다."""
    loc = page.locator(sel).first
    try:
        loc.scroll_into_view_if_needed(timeout=4000)
        loc.click(timeout=6000)
    except Exception:
        page.evaluate("(s) => { const el = document.querySelector(s); if (el) el.click(); }", sel)


def shot(page, path):
    page.screenshot(path=path)
    print('   저장', path)


def run(size, tag):
    r = {'size': '%dx%d' % size}
    with sync_playwright() as p:
        b = p.chromium.launch(args=['--disable-dev-shm-usage', '--no-sandbox', '--disable-gpu'])
        ctx = b.new_context(viewport={'width': size[0], 'height': size[1]}, device_scale_factor=2,
                            is_mobile=True, has_touch=True, locale='ko-KR')
        ctx.route('**/*', lambda rt: rt.abort() if any(x in rt.request.url for x in (
            'supabase.co', 'jsdelivr', 'tile.openstreetmap', 'fonts.g', 'google-analytics', 'googletag')) else rt.continue_())
        page = ctx.new_page()
        page.on('console', on_console)
        page.on('pageerror', lambda e: errors.append('pageerror: ' + str(e)))
        page.goto(BASE, wait_until='load')
        page.evaluate(AUTH)
        page.reload(wait_until='load')
        page.wait_for_timeout(500)
        page.evaluate(SEED)
        page.reload(wait_until='load')
        page.wait_for_timeout(2800)

        r['version'] = page.evaluate("() => BM.app.version")
        r['swVersion'] = page.evaluate("async () => { const t = await (await fetch('sw.js?t=' + Date.now())).text(); const m = t.match(/var VERSION = '([^']+)'/); return m ? m[1] : null; }")
        r['swControlled'] = page.evaluate("() => (navigator.serviceWorker && navigator.serviceWorker.controller) ? navigator.serviceWorker.controller.scriptURL : null")
        r['css'] = page.evaluate("() => { const l = document.querySelector('link[href*=\"styles.css\"]'); return l ? l.getAttribute('href') : null; }")
        r['twa'] = page.evaluate("async () => { try { const j = await (await fetch('twa-manifest.json?t=' + Date.now())).json(); return { name: j.appVersionName, code: j.appVersionCode, ver: j.appVersion }; } catch (e) { return String(e); } }")
        r['hearts'] = page.evaluate("() => { const h = BM.app.ctx.store.state.data.hearts; return h && h.balance; }")

        # ================= ①② MY → 내 커스텀 라켓 =================
        page.evaluate("""() => {
          const st = BM.app.ctx.store;
          st.actions.setGears([{ racket:'아스트록스 88D 프로', string:'BG80', tension:26,
            strungAt: (() => { const d = new Date(Date.now() - 86400000);
              const p2 = n => String(n).padStart(2,'0');
              return d.getFullYear()+'-'+p2(d.getMonth()+1)+'-'+p2(d.getDate()); })(), cycleDays:60, memo:'' }]);
          st.actions.setTab('my');
        }""")
        page.wait_for_timeout(1400)
        page.click('[data-act="racket-sheet"]')
        page.wait_for_timeout(1300)
        page.evaluate("() => { const b = document.querySelector('#sheet .sheet__body'); if (b) b.scrollTop = 0; }")
        page.wait_for_timeout(500)
        shot(page, OUT + '/live-1211-racket-top' + tag + '.png')
        r['stage'] = page.evaluate("""() => {
          const t = document.querySelector('.rkage__t'), s = document.querySelector('.rkage__s');
          const hb = document.querySelector('.rkhero__badge'), ht = document.querySelector('.rkhero__t'), hs = document.querySelector('.rkhero__s');
          const body = document.querySelector('#sheet .sheet__body');
          const txt = body ? body.innerText : '';
          return {
            badge: t ? t.textContent.trim() : null,
            sub: s ? s.textContent.trim() : null,
            heroBadge: hb ? hb.textContent.trim() : null,
            heroTitle: ht ? ht.textContent.trim() : null,
            heroSub: hs ? hs.textContent.trim() : null,
            jalgoCount: (txt.match(/줄 갈고/g) || []).length,
            gyocheCount: (txt.match(/교체까지/g) || []).length,
            heroHas59: (document.querySelector('.rkhero') || {}).innerText ? document.querySelector('.rkhero').innerText.indexOf('59일') >= 0 : null
          };
        }""")
        r['bodyChip'] = page.evaluate("""() => {
          const chip = document.querySelector('[data-rk-body="aero"]');
          const hint = document.querySelector('[data-rk-pv-hint]');
          return { text: chip ? chip.innerText.replace(/\\s+/g,' ').trim() : null,
                   cls: chip ? chip.className : null,
                   pv: chip && chip.querySelector('.rkpart__pv') ? chip.querySelector('.rkpart__pv').textContent : null,
                   aria: chip ? chip.getAttribute('aria-label') : null,
                   hint: hint ? hint.innerText.replace(/\\s+/g,' ').trim() : null };
        }""")
        r['heartsBeforeTap'] = page.evaluate("() => BM.app.ctx.store.state.data.hearts.balance")
        tap(page, '[data-rk-body="aero"]')
        page.wait_for_timeout(900)
        r['afterFirstTap'] = page.evaluate("""() => {
          const chip = document.querySelector('[data-rk-body="aero"]');
          const toast = document.getElementById('toast');
          return { cls: chip ? chip.className : null,
                   pv: chip && chip.querySelector('.rkpart__pv') ? chip.querySelector('.rkpart__pv').textContent : null,
                   hearts: BM.app.ctx.store.state.data.hearts.balance,
                   unlocked: (BM.app.ctx.store.state.me.theme.custom || {}).unlocked,
                   body: (BM.app.ctx.store.state.me.theme.custom || {}).body,
                   toast: toast ? toast.textContent : null };
        }""")
        page.evaluate("() => { const el = document.querySelector('[data-rk-body=\"aero\"]'); if (el && el.scrollIntoView) el.scrollIntoView({block:'center'}); }")
        page.wait_for_timeout(400)
        shot(page, OUT + '/live-1211-racket' + tag + '.png')
        tap(page, '[data-rk-body="aero"]')
        page.wait_for_timeout(1200)
        r['afterSecondTap'] = page.evaluate("""() => {
          const c = BM.app.ctx.store.state.me.theme.custom || {};
          const toast = document.getElementById('toast');
          return { hearts: BM.app.ctx.store.state.data.hearts.balance,
                   unlocked: c.unlocked, body: c.body,
                   toast: toast ? toast.textContent : null };
        }""")
        r['racketOverflow'] = overflow(page, '#sheet *')
        page.evaluate("() => BM.ui.closeSheet()")
        page.wait_for_timeout(700)

        # ================= ③ 코트 점수판 — 선취 =================
        page.evaluate("() => BM.app.ctx.store.actions.setTab('log')")
        page.wait_for_timeout(1500)
        page.click('[data-act="open-scoreboard"]')
        page.wait_for_timeout(1200)
        r['score'] = page.evaluate("""() => {
          const SB = BM.scoreboard;
          const fold = document.querySelector('[data-sb-fold]');
          if (fold && fold.innerText.indexOf('설정') >= 0) fold.click();
          const rule = document.querySelector('[data-sb-rule-val="sudden"]');
          return { hasRule: !!rule,
                   deuceOn: (document.querySelector('[data-sb-rule-val="deuce"]') || {}).getAttribute('aria-pressed'),
                   state: (document.querySelector('[data-sb-state]') || {}).textContent,
                   sub: (document.querySelector('[data-sb-sub]') || {}).textContent };
        }""")
        page.wait_for_timeout(400)
        # 11점제 + 선취 → 11-10 에서 세트 종료
        page.click('[data-sb-mode-val="11"]')
        page.wait_for_timeout(300)
        page.click('[data-sb-rule-val="sudden"]')
        page.wait_for_timeout(400)
        for i in range(10):
            page.click('[data-sb-point="a"]')
        for i in range(10):
            page.click('[data-sb-point="b"]')
        page.wait_for_timeout(300)
        r['scoreSudden10_10'] = page.evaluate("""() => ({ a: BM.views.log._sb && 1,
          state: (document.querySelector('[data-sb-state]') || {}).textContent,
          sub: (document.querySelector('[data-sb-sub]') || {}).textContent,
          sum: (document.querySelector('.sbfull__cfgsum-t') || {}).textContent })""")
        page.click('[data-sb-point="a"]')
        page.wait_for_timeout(500)
        r['scoreSudden11_10'] = page.evaluate("""() => ({ state: (document.querySelector('[data-sb-state]') || {}).textContent,
          sub: (document.querySelector('[data-sb-sub]') || {}).textContent,
          suddenOn: (document.querySelector('[data-sb-rule-val="sudden"]') || {}).getAttribute('aria-pressed') === 'true',
          deuceOn: (document.querySelector('[data-sb-rule-val="deuce"]') || {}).getAttribute('aria-pressed') === 'true' })""")
        shot(page, OUT + '/live-1211-score' + tag + '.png')
        r['scoreOverflow'] = overflow(page, '.sbfull *, .sbfull__cfg *')
        page.click('[data-sb-close]')
        page.wait_for_timeout(600)

        # ================= ④ 기술 가이드 — 한 카드 =================
        page.evaluate("() => BM.app.ctx.store.actions.setTab('my')")
        page.wait_for_timeout(1300)
        page.click('[data-act="beginner-open"]')
        page.wait_for_timeout(800)
        page.click('[data-beg-tab="guide"]')
        page.wait_for_timeout(700)
        r['guide'] = page.evaluate("""() => {
          const host = document.querySelector('[data-beg-body]');
          const html = host ? host.innerHTML : '';
          const cards = document.querySelectorAll('[data-beg-guide]');
          const first = document.querySelector('[data-beg-guide]');
          return { cards: cards.length,
                   starts: document.querySelectorAll('.bgtier--start').length,
                   nexts: document.querySelectorAll('.bgtier--next').length,
                   tiers: (document.querySelector('.bgx__tiers') || {}).innerText,
                   drills: document.querySelectorAll('.bgt--drill').length,
                   dupHeading: html.indexOf('초보자 맞춤 연습') >= 0,
                   firstCard: first ? first.innerText.replace(/\\s+/g,' ').slice(0, 120) : null };
        }""")
        shot(page, OUT + '/live-1211-guide' + tag + '.png')
        r['guideOverflow'] = overflow(page, '.bgp__body *')
        page.click('[data-beg-close]:not(.bgp__backdrop)')
        page.wait_for_timeout(600)

        # ================= ⑤ 커뮤니티 — 지난 모집 종료 · 번개 칩 =================
        page.evaluate("() => BM.app.ctx.store.actions.setTab('community')")
        page.wait_for_timeout(1600)
        r['meet'] = page.evaluate("""() => {
          const ended = document.querySelector('.vite--ended');
          const pill = document.querySelector('.pill--ended');
          const btn = document.querySelector('[data-vite-go="ended"]');
          return { endedCards: document.querySelectorAll('.vite--ended').length,
                   pill: pill ? pill.textContent.trim() : null,
                   endedBtn: !!btn,
                   endedBtnLocked: btn ? btn.disabled : null,
                   applyBtns: document.querySelectorAll('[data-vite-go="apply"]').length,
                   upcoming: document.querySelectorAll('.vite:not(.vite--ended)').length };
        }""")
        page.evaluate("() => { const el = document.querySelector('.vite--ended'); if (el && el.scrollIntoView) el.scrollIntoView({block:'center'}); }")
        page.wait_for_timeout(500)
        shot(page, OUT + '/live-1211-meet' + tag + '.png')
        page.evaluate("() => { const el = document.querySelector('[data-topicpick-toggle]'); if (el && el.scrollIntoView) el.scrollIntoView({block:'center'}); }")
        page.wait_for_timeout(400)
        page.click('[data-topicpick-toggle]')
        page.wait_for_timeout(400)
        page.click('[data-topic="번개 모임"]')
        page.wait_for_timeout(500)
        r['bolt'] = page.evaluate("""() => {
          const form = document.querySelector('[data-boltform]');
          return { open: form ? !form.hidden : null,
                   caps: Array.from(document.querySelectorAll('[data-boltcap-val]')).map(b => b.textContent.trim()),
                   levels: Array.from(document.querySelectorAll('[data-boltlevel-val]')).map(b => b.textContent.trim()),
                   labels: form ? form.innerText.replace(/\\s+/g,' ').slice(0, 120) : null };
        }""")
        page.click('[data-boltcap-val="4"]')
        page.wait_for_timeout(300)
        page.click('[data-boltlevel-val="C조"]')
        page.wait_for_timeout(400)
        r['boltPick'] = page.evaluate("""() => ({ out: (document.querySelector('[data-boltout]') || {}).textContent,
          cap: BM.app.ctx.store.state.ui.composerBolt && BM.app.ctx.store.state.ui.composerBolt.cap,
          level: BM.app.ctx.store.state.ui.composerBolt && BM.app.ctx.store.state.ui.composerBolt.level })""")
        shot(page, OUT + '/live-1211-community' + tag + '.png')
        r['commOverflow'] = overflow(page, '.vite *, .boltform *')

        # ================= ⑥ 코치 탭 — 체험 모드 잠금 =================
        page.evaluate("() => BM.app.ctx.store.actions.setTab('coach')")
        page.wait_for_timeout(1600)
        r['coach'] = page.evaluate("""() => {
          const note = document.querySelector('[data-coach-demo-note]');
          const ask = document.querySelector('[data-coach-ask]');
          const tag = document.querySelector('.coachlock__tag');
          const lockNote = document.querySelector('.coachcard__note--lock');
          return { note: note ? note.innerText.replace(/\\s+/g,' ').trim() : null,
                   askCls: ask ? ask.className : null,
                   askDisabled: ask ? ask.disabled : null,
                   ariaDisabled: ask ? ask.getAttribute('aria-disabled') : null,
                   tag: tag ? tag.innerText.trim() : null,
                   lockNote: lockNote ? lockNote.innerText.trim() : null,
                   locks: document.querySelectorAll('.coachlock').length };
        }""")
        shot(page, OUT + '/live-1211-coach' + tag + '.png')
        r['coachOverflow'] = overflow(page, '.coachcard *')
        b.close()
    return r


for size, tag in [((390, 844), ''), ((320, 568), '-320')]:
    print('====', size)
    out = run(size, tag)
    results[out['size']] = out
    print(json.dumps(out, ensure_ascii=False, indent=1))

print('---- 콘솔 오류 ----')
print(json.dumps({'app_errors': errors, 'external': ext_errors}, ensure_ascii=False, indent=1))
results['errors'] = {'app': errors, 'external': ext_errors}
results['checkedAt'] = datetime.now(timezone(timedelta(hours=9))).isoformat(timespec='seconds')
with open('/workspace/verify-1211-live.json', 'w') as f:
    json.dump(results, f, ensure_ascii=False, indent=1)
print('저장 /workspace/verify-1211-live.json')
