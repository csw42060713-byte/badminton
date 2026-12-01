#!/usr/bin/env python3
"""bm-v1.121.0 — 라이브(390×844) 편지지 날아오기 실조작 점검.

  실행(저장소 루트에서):  python3 test/check-v1121.py      (BM_URL 로 주소 변경 가능)

  · https://csw42060713-byte.github.io/badminton/ 에 실제로 올라간 판(sw.js · 앱 버전)이
    bm-v1.121.0 / v1.121.0 / styles.css?v=20261201-3 인지 확인합니다.
  · 실제 대기 상태의 매칭 요청이 있는 화면으로 진입해
    봉투 날아오기 → 뚜껑 열림 → 펼쳐진 편지지 → 나중에 보기(받은 요청에 남음)
    → 다시 켜도 안 날아옴 → 여러 건이면 1건 + '외 N건' → 수락하면 대화방
    → 모션 줄이기 → 밤 테마까지 직접 눌러 봅니다.
  · 콘솔 오류 · 페이지 오류 · 4xx · 가로 넘침 · 44px 미만 터치를 함께 셉니다.
  · 화면 캡처는 /workspace/downloads/v1121_live_*.png 로 저장합니다.
  · 점검용 계정·기록은 이 브라우저 안에만 심습니다(서버에 쓰지 않음).
"""
import json, os

from playwright.sync_api import sync_playwright

URL = os.environ.get('BM_URL', 'https://csw42060713-byte.github.io/badminton/')
OUT = os.environ.get('BM_OUT', '/workspace/downloads')
BASE = URL.rsplit('/', 1)[0] + '/'   # index.html 로 끝나도 폴더 기준 주소


SMALL_JS = r"""() => {
  const out = [];
  const root = document.getElementById('letterfly');
  if (!root) return out;
  root.querySelectorAll('button, [role=button], a').forEach((el) => {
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
  const root = document.getElementById('letterfly');
  if (!root) return { docW: d.clientWidth, scrollW: d.scrollWidth, over: [] };
  root.querySelectorAll('*').forEach((el) => {
    const r = el.getBoundingClientRect();
    if (r.width < 2) return;
    if (r.right > d.clientWidth + 1.5 || r.left < -1.5) {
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
  localStorage.removeItem('bm_letter_seen_v1');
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

ADD_REQUEST = """
(opt) => {
  const session = BM.auth.session();
  const me = BM.auth.meKeyFor(session);
  const rowsKey = BM.auth.rowsKeyFor(session);
  const rows = JSON.parse(localStorage.getItem(rowsKey) || '[]');
  const when = new Date(Date.now() - (opt.hoursAgo || 1) * 3600 * 1000);
  const row = BM.domain.toRow({
    id: opt.id, type: '매칭신청', createdAt: BM.util.stamp(when), date: BM.util.ymd(when),
    nick: opt.nick, userKey: opt.key, target: me, status: '대기',
    payload: { note: opt.note, heartCost: 2, payOn: 'accept' }
  });
  rows.push(row);
  localStorage.setItem(rowsKey, JSON.stringify(rows));
  localStorage.removeItem('bm_letter_seen_v1');
  return rows.length;
}
"""


def main():
    shots, log = [], []
    st = {'console': [], 'pageerror': [], 'http': [], 'overflow': [], 'small': []}
    try:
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
                st['console'].append((m.text[:200], loc[:90]))

            pg.on('console', _console)
            pg.on('pageerror', lambda e: st['pageerror'].append(str(e)[:220]))
            pg.on('response', lambda r: st['http'].append((r.status, r.url[:110]))
                  if r.status in (400, 401, 404, 500) else None)

            def shot(name):
                path = os.path.join(OUT, 'v1121_live_' + name + '.png')
                pg.screenshot(path=path)
                shots.append(path)
                return path

            def measure(tag):
                st['overflow'].append((tag, pg.evaluate(OVERFLOW_JS)))
                st['small'].extend([(tag, x) for x in pg.evaluate(SMALL_JS)])

            def wait_app():
                pg.wait_for_function("() => window.BM && document.querySelector('.view')", timeout=20000)
                pg.wait_for_timeout(400)

            def kill_sheets():
                for _ in range(4):
                    if pg.locator('#sheet.is-on').count():
                        try:
                            pg.locator('#sheet .sheet__head [data-close]').first.click(timeout=1200)
                        except Exception:
                            pg.keyboard.press('Escape')
                    pg.wait_for_timeout(200)

            # ---------- 0. 앱 열기 · 점검용 계정/기록 심기 ----------
            pg.goto(URL, wait_until='networkidle')
            pg.wait_for_timeout(1000)
            sw = pg.evaluate("async () => (await fetch('sw.js', {cache:'no-store'})).text()")
            idxdoc = pg.evaluate("async () => (await fetch('index.html', {cache:'no-store'})).text()")
            log.append(('라이브 sw.js 가 bm-v1.121.0', "var VERSION = 'bm-v1.121.0'" in sw))
            log.append(('라이브 styles.css?v=20261201-3', 'styles.css?v=20261201-3' in idxdoc))
            if pg.locator('.start__guest').count():
                pg.click('.start__guest')
                pg.wait_for_timeout(1200)
            pg.evaluate(SEED_SESSION, {'email': 'narae@example.com', 'name': '나래'})
            pg.reload()
            wait_app()
            pg.add_script_tag(url=BASE + 'test/fixtures.js')
            pg.evaluate(SEED_ROWS)
            pg.reload()
            wait_app()
            kill_sheets()
            appver = pg.evaluate("() => (BM.app && BM.app.version) || ''")
            log.append(('앱 버전 v1.121.0', appver == 'v1.121.0', appver))

            # ---------- 1. 새 매칭 요청 1건 → 봉투 날아오기 ----------
            pg.evaluate("() => localStorage.removeItem('bm_letter_seen_v1')")
            pg.reload()
            wait_app()
            kill_sheets()
            pg.wait_for_selector('#letterfly', state='attached', timeout=12000)
            # 날아오는 중 한 장면 — 애니메이션을 0.3초 지점에서 잠깐 멈춰 찍습니다
            pg.evaluate("""() => {
              document.getAnimations().forEach((a) => {
                try { a.pause(); a.currentTime = 300; } catch (e) {}
              });
            }""")
            pg.wait_for_timeout(120)
            fly = pg.evaluate("""() => {
              const el = document.querySelector('#letterfly');
              const env = el && el.querySelector('.lfly__env');
              if (!el || !env) return null;
              const r = env.getBoundingClientRect();
              const cs = getComputedStyle(env);
              return { anim: cs.animationName, cls: el.className,
                       top: Math.round(r.top), left: Math.round(r.left), w: Math.round(r.width),
                       opacity: +cs.opacity };
            }""")
            shot('fly')
            log.append(('봉투가 화면 위에서 날아오는 중(lflyFly)', bool(fly) and fly['anim'] == 'lflyFly' and fly['opacity'] > 0.5 and fly['top'] < 240, json.dumps(fly)))
            pg.evaluate("""() => { document.getAnimations().forEach((a) => { try { a.play(); } catch (e) {} }); }""")

            # ---------- 2. 착지 → 뚜껑 열림 → 편지지 펼침 ----------
            pg.wait_for_function("() => document.querySelector('#letterfly.is-open')", timeout=8000)
            pg.wait_for_timeout(700)
            shot('open')
            opened = pg.evaluate("""() => {
              const el = document.querySelector('#letterfly');
              const paper = el && el.querySelector('.lfly__paper');
              if (!el || !paper) return null;
              const cs = getComputedStyle(paper);
              const r = paper.getBoundingClientRect();
              const flap = getComputedStyle(el.querySelector('.lfly__flap'));
              return {
                opacity: +cs.opacity, transform: cs.transform,
                w: Math.round(r.width), h: Math.round(r.height),
                top: Math.round(r.top), bottom: Math.round(r.bottom),
                flap: flap.transform,
                nick: (el.querySelector('.lfly__name') || {}).textContent || '',
                text: el.innerText.replace(/\\s+/g, ' ').slice(0, 220),
                z: getComputedStyle(el).zIndex
              };
            }""")
            log.append(('편지지가 펼쳐짐(불투명·변형 없음)', bool(opened) and opened['opacity'] > 0.95 and opened['transform'] in ('none', 'matrix(1, 0, 0, 1, 0, 0)'), json.dumps(opened, ensure_ascii=False)[:300]))
            log.append(('편지지 내용: 닉네임·궁합·한마디·버튼', bool(opened) and '셔틀버스' in opened['text'] and '궁합' in opened['text'] and '평일 저녁 어때요?' in opened['text'] and '수락하고 대화 시작' in opened['text'], (opened or {}).get('text', '')[:120]))
            log.append(('시트(80)보다 위 z-index 86', bool(opened) and opened['z'] == '86', (opened or {}).get('z')))
            log.append(('편지지가 화면 안(390×844)에 다 들어옴', bool(opened) and opened['top'] >= 0 and opened['bottom'] <= 844 and opened['w'] <= 390, json.dumps({k: opened[k] for k in ('w', 'h', 'top', 'bottom')}) if opened else ''))
            measure('letter_open')

            # ---------- 3. 나중에 보기 → 받은 요청에 그대로 ----------
            pg.locator('#letterfly .lfly__later').click()
            pg.wait_for_timeout(600)
            log.append(('#letterfly 가 닫힌다', pg.locator('#letterfly').count() == 0))
            pg.evaluate("() => { location.hash = '#/matching'; }")
            pg.wait_for_timeout(700)
            pg.evaluate("""() => {
              const b = Array.from(document.querySelectorAll('[data-match-tab="in"]'))[0];
              if (b) b.click();
            }""")
            pg.wait_for_timeout(700)
            shot('after')
            kept = pg.evaluate("""() => {
              const cards = Array.from(document.querySelectorAll('[data-letter]'));
              return { n: cards.length, has: cards.some((c) => c.innerText.indexOf('셔틀버스') >= 0),
                       accept: document.querySelectorAll('[data-accept]').length };
            }""")
            log.append(('닫아도 매칭 > 받은 요청에 그대로 남는다', kept['n'] >= 1 and kept['has'] and kept['accept'] >= 1, json.dumps(kept)))
            log.append(('본 요청은 기기에 기록됨', pg.evaluate("() => (JSON.parse(localStorage.getItem('bm_letter_seen_v1')||'[]')).length") >= 1))

            # ---------- 4. 다시 켜도 같은 편지는 안 날아온다 ----------
            pg.reload()
            wait_app()
            kill_sheets()
            pg.wait_for_timeout(2600)
            log.append(('앱을 다시 켜도 같은 편지가 또 날아오지 않는다', pg.locator('#letterfly').count() == 0))

            # ---------- 5. 여러 건이면 1건만 + '외 N건' ----------
            pg.evaluate(ADD_REQUEST, {'id': 'req_extra_1', 'key': 'demo_koala', 'nick': '콕콕이',
                                      'hoursAgo': 1, 'note': '주말에 같이 쳐요!'})
            pg.reload()
            wait_app()
            kill_sheets()
            pg.wait_for_selector('#letterfly.is-open', timeout=12000)
            pg.wait_for_timeout(700)
            shot('multi')
            multi = pg.evaluate("""() => {
              const el = document.querySelector('#letterfly');
              const cards = el ? el.querySelectorAll('.lfly__paper') : [];
              const t = el ? el.innerText.replace(/\\s+/g, ' ') : '';
              return { cards: cards.length, more: (t.match(/외 \\d+건의 새 요청이 더 있어요/) || [''])[0],
                       name: (el.querySelector('.lfly__name') || {}).textContent || '' };
            }""")
            log.append(('여러 건이어도 편지는 1장, 가장 최근 1건', multi['cards'] == 1 and '콕콕이' in multi['name'], json.dumps(multi, ensure_ascii=False)))
            log.append(("'외 N건의 새 요청이 더 있어요' 안내", multi['more'] == '외 1건의 새 요청이 더 있어요', multi['more']))
            measure('letter_multi')

            # ---------- 6. 수락 → 바로 대화방 ----------
            pg.locator('#letterfly .lfly__accept').click()
            pg.wait_for_timeout(1500)
            shot('accepted')
            after = pg.evaluate("""() => {
              const s = BM.app.ctx && BM.app.ctx.store && BM.app.ctx.store.state;
              const req = ((s && s.data.requests) || []).filter((r) => String(r.id) === 'req_extra_1')[0] || {};
              const dm = document.getElementById('dm');
              return { letter: !!document.getElementById('letterfly'),
                       status: req.status || '', chatOpen: !!(s && s.ui.chatOpen),
                       dmShown: !!(dm && !dm.hidden), room: (s && s.ui.chatRoom) || '',
                       charged: (req.payload && req.payload.charged) };
            }""")
            log.append(('수락하면 편지지가 닫히고 바로 대화방이 열린다', (not after['letter']) and after['chatOpen'] and after['dmShown'], json.dumps(after, ensure_ascii=False)))
            log.append(('수락 상태가 저장된다(대기 → 수락)', after['status'] == '수락', after['status']))
            measure('accepted_chat')
            pg.keyboard.press('Escape')
            pg.wait_for_timeout(400)

            # ---------- 7. 모션 줄이기 — 날지 않고 바로 펼쳐짐 ----------
            pg.emulate_media(reduced_motion='reduce')
            pg.evaluate("() => localStorage.removeItem('bm_letter_seen_v1')")
            pg.reload()
            wait_app()
            kill_sheets()
            pg.wait_for_selector('#letterfly .lfly__paper', timeout=12000)
            pg.wait_for_timeout(1600)
            shot('reduced')
            red = pg.evaluate("""() => {
              const el = document.querySelector('#letterfly');
              if (!el) return null;
              const env = el.querySelector('.lfly__env');
              const paper = el.querySelector('.lfly__paper');
              const pcs = paper ? getComputedStyle(paper) : null;
              return { static: el.className.indexOf('is-static') >= 0,
                       envShown: env ? getComputedStyle(env).display !== 'none' : false,
                       opacity: pcs ? +pcs.opacity : 0, transform: pcs ? pcs.transform : '' };
            }""")
            log.append(('모션 줄이기: 봉투 없이 편지지가 바로 펼쳐진 상태', bool(red) and red['static'] and not red['envShown'] and red['opacity'] > 0.95, json.dumps(red)))
            measure('letter_reduced')

            # ---------- 8. 밤 테마에서도 편지지가 읽히는지 ----------
            pg.emulate_media(reduced_motion='no-preference')
            pg.evaluate("""() => {
              if (BM.app && BM.app.ctx) BM.app.ctx.actions.setTheme('th_night');
              localStorage.removeItem('bm_letter_seen_v1');
              if (BM.letterFly) BM.letterFly.reset();
            }""")
            pg.wait_for_timeout(600)
            pg.evaluate("""() => { if (BM.letterFly) BM.letterFly.maybeShow(BM.app.ctx, { force: true }); }""")
            pg.wait_for_timeout(1800)
            shot('night')
            night = pg.evaluate("""() => {
              const el = document.getElementById('letterfly');
              const paper = el && el.querySelector('.lfly__paper');
              if (!paper) return null;
              const cs = getComputedStyle(paper);
              const theme = document.documentElement.getAttribute('data-theme');
              return { theme: theme, bg: cs.backgroundColor, color: cs.color, opacity: +cs.opacity };
            }""")
            log.append(('밤 테마에서도 편지지가 그대로 보인다', bool(night) and night['theme'] == 'th_night' and night['opacity'] > 0.95, json.dumps(night, ensure_ascii=False)))
            measure('letter_night')

            br.close()
    finally:
        pass

    # ---------- 결과 ----------
    print('\n=== 점검 결과 ===')
    bad = 0
    for row in log:
        okv = bool(row[1])
        if not okv:
            bad += 1
        print(('  ✓ ' if okv else '  ✗ ') + row[0] + ('' if len(row) < 3 or row[2] in ('', True) else '  · ' + str(row[2])))
    print('\n콘솔 오류 %d · 페이지 오류 %d · 4xx %d' % (len(st['console']), len(st['pageerror']), len(st['http'])))
    for c in st['console'][:6]:
        print('   console:', c)
    for e in st['pageerror'][:6]:
        print('   pageerror:', e)
    for h in st['http'][:6]:
        print('   http:', h)
    small = [x for x in st['small'] if x[1]]
    print('가로 넘침: ' + json.dumps([o for o in st['overflow'] if o[1]['over']], ensure_ascii=False))
    print('44px 미만 터치: ' + json.dumps(small[:8], ensure_ascii=False))
    print('캡처:')
    for s in shots:
        print('   ' + s)
    code = 0
    if bad or st['console'] or st['pageerror'] or st['http'] or small:
        code = 1
    if any(o[1]['over'] for o in st['overflow']):
        code = 1
    print('\n결과: ' + ('통과' if code == 0 else '확인 필요'))
    raise SystemExit(code)


if __name__ == '__main__':
    main()
