#!/usr/bin/env python3
"""preview-1211-1200 — 12-11 점심 점검 3건 로컬 미리보기 캡처 (390×844)

  ① 일지 & AI → 처음이라면 → 기술 가이드 (5종 중복 제거 · ①처음 연습 → ②기본 가이드)
  ② 커뮤니티 → 지난 게스트 모집 '종료' 표시 (+ ⚡ 번개 인원·급수 칩)
  ③ 코치 → 체험 모드 잠금 단추

  실행(로컬):
    cd <repo> && python3 -m http.server 8811 &
    BASE=http://127.0.0.1:8811/index.html python3 test/preview-1211-1200.py
"""
import json
import os

from playwright.sync_api import sync_playwright

OUT = os.environ.get('OUT') or '/workspace/downloads'
BASE = os.environ.get('BASE') or 'http://127.0.0.1:8811/index.html'

errors, page_errors, csp, checks = [], [], [], []


def check(name, ok, detail=''):
    checks.append({'name': name, 'ok': bool(ok), 'detail': str(detail)[:300]})
    print(('  OK  ' if ok else '  FAIL ') + name + ((' / ' + str(detail)[:240]) if detail else ''), flush=True)


SEED = r"""
() => {
  const D = BM.domain, U = BM.util, store = BM.app.ctx.store;
  const row = (o) => D.toRow(o);
  const isMe = (o) => (o.nick = (o.nick || '나래'));
  const rows = [
    row({ id: 'pv_me', type: '프로필', createdAt: U.stamp(), date: U.ymd(), userKey: 'demo_me', nick: '나래', level: 'C조', discipline: '복식', region: '서울', club: '나래울 배드민턴장' }),
    row({ id: 'pv_chi', type: '프로필', createdAt: U.stamp(), date: U.ymd(), userKey: 'pv_chi', nick: '코트지기', level: 'C조', discipline: '복식', region: '서울', club: '나래울 배드민턴장' }),
    row({ id: 'pv_coach', type: '프로필', createdAt: U.stamp(), date: U.ymd(), userKey: 'pv_coach', nick: '네트앞여우', level: '선수부', discipline: '복식', region: '경기', club: '나래울 배드민턴장' }),
    row({ id: 'pv_coach2', type: '프로필', createdAt: U.stamp(), date: U.ymd(), userKey: 'pv_coach2', nick: '콕집사', level: 'B조', discipline: '단식', region: '서울', club: '올림픽체육관' }),
    row({ id: 'pv_mentor1', type: '멘토신청', createdAt: U.stamp(), date: U.ymd(), userKey: 'pv_coach', nick: '네트앞여우', level: '선수부', target: D.ADMIN_TARGET,
          payload: { status: '승인', type: '동호인 멘토', experience: '8년', awards: '시 협회 대회 3위', reason: '기본기·풋워크 봐드려요', submitted: U.stamp() } }),
    row({ id: 'pv_mentor2', type: '멘토신청', createdAt: U.stamp(), date: U.ymd(), userKey: 'pv_coach2', nick: '콕집사', level: 'B조', target: D.ADMIN_TARGET,
          payload: { status: '승인', type: '동호인 멘토', experience: '5년', awards: '', reason: '초보 루틴 같이 짜드려요', submitted: U.stamp() } }),
    /* 이미 지난 게스트 모집 — 12/10(목) 19:00~21:00 */
    row({ id: 'pv_past', type: '소셜', createdAt: '2026-12-10 12:10:00', date: '2026-12-10', nick: '코트지기', level: 'C조', discipline: '복식', userKey: 'pv_chi',
          text: '지난 목요일 저녁 게스트 두 분 모셨어요. 다음 모집도 올릴게요!', likes: 1,
          plan: { topic: '게스트 모집', meet: { when: '12/10(목) 19:00~21:00', place: '나래울 배드민턴장', cap: '4', level: 'C조' } } }),
    /* 아직 남은 게스트 모집 — 12/31(목) */
    row({ id: 'pv_next', type: '소셜', createdAt: U.stamp(), date: U.ymd(), nick: '네트앞여우', level: '선수부', discipline: '복식', userKey: 'pv_coach',
          text: '연말에 가볍게 한 게임 하실 분?', likes: 0,
          plan: { topic: '게스트 모집', meet: { when: '12/31(목) 19:00~21:00', place: '올림픽체육관', cap: '4', level: '무관' } } })
  ];
  store.state.rows = rows;
  store.state.data = BM.store.derive(rows, BM.seed.ME);
  store.state.ui.composerTopic = '자유';
  return true;
}
"""


def run(pg, w, h, save):
    def grab(name):
        path = os.path.join(OUT, name)
        pg.screenshot(path=path)
        return path

    def overflow():
        return pg.evaluate("() => document.documentElement.scrollWidth - document.documentElement.clientWidth")

    for _ in range(4):
        c = pg.locator('#sheet [data-close]')
        if c.count():
            c.first.click()
            pg.wait_for_timeout(120)
        else:
            break

    pg.evaluate(SEED)
    pg.wait_for_timeout(400)

    # ---------- ① 기술 가이드 ----------
    pg.evaluate("""() => { BM.app.ctx.actions.setTab('log'); }""")
    pg.wait_for_timeout(600)
    pg.evaluate("""() => { BM.beginner.open({ tab: 'guide' }); }""")
    pg.wait_for_timeout(700)
    pg.evaluate("""() => {
      const card = document.querySelector('[data-beg-guide="드라이브"]');
      if (card) card.open = true;
      const body = document.querySelector('[data-beg-body]');
      if (body) body.scrollTop = 0;
    }""")
    pg.wait_for_timeout(500)
    g = pg.evaluate("""() => {
      const body = document.querySelector('#beginnerPanel [data-beg-body]');
      return {
        cards: document.querySelectorAll('#beginnerPanel .bgt--guide').length,
        drills: document.querySelectorAll('#beginnerPanel .bgt--drill').length,
        start: document.querySelectorAll('#beginnerPanel .bgtier--start').length,
        next: document.querySelectorAll('#beginnerPanel .bgtier--next').length,
        head: (document.querySelector('#beginnerPanel .bgx__tiers') || {}).innerText || '',
        openCard: !!(document.querySelector('[data-beg-guide="드라이브"]') || {}).open,
        h: Math.round((document.querySelector('#beginnerPanel .bgp__body') || {getBoundingClientRect: () => ({height: -1})}).getBoundingClientRect().height)
      };
    }""")
    check('① 기술 가이드: 카드 5장·연습 카드 0장', g['cards'] == 5 and g['drills'] == 0, json.dumps(g, ensure_ascii=False))
    check('① 기술 가이드: ①·② 단계가 5장씩', g['start'] == 5 and g['next'] == 5, g['start'])
    check('① 기술 가이드: 카드가 펼쳐진다', g['openCard'], g['openCard'])
    check('① 기술 가이드: 두 단계 안내 한 줄', '① 처음 연습' in g['head'] and '② 기본 가이드' in g['head'], g['head'][:80])
    ov = overflow()
    check('① 기술 가이드: 가로 넘침 0 (%d)' % w, ov == 0, ov)
    if save:
        shots.append(grab('preview-1211-1200-guide.png'))
    pg.evaluate("""() => { BM.beginner.close(); }""")
    pg.wait_for_timeout(400)

    # ---------- ② 커뮤니티: 지난 모집 종료 ----------
    pg.evaluate("""() => {
      const acts = BM.app.ctx.actions;
      acts.setTopicFilter ? null : null;
      BM.app.ctx.actions.setTab('community');
    }""")
    pg.wait_for_timeout(900)
    pg.evaluate("""() => {
      const p = document.querySelector('[data-post="pv_past"]');
      if (p && p.scrollIntoView) p.scrollIntoView({ block: 'center' });
    }""")
    pg.wait_for_timeout(500)
    c = pg.evaluate("""() => {
      const card = document.querySelector('[data-post="pv_past"]');
      const vite = card ? card.querySelector('.vite') : null;
      const btn = vite ? vite.querySelector('.vite__btn') : null;
      const next = document.querySelector('[data-post="pv_next"] .vite');
      return {
        ended: !!document.querySelector('.vite--ended'),
        pill: !!document.querySelector('.pill--ended'),
        opacity: vite ? getComputedStyle(vite).opacity : '',
        btnText: btn ? btn.innerText.replace(/\\s+/g, ' ').trim() : '',
        btnGo: btn ? btn.getAttribute('data-vite-go') : '',
        disabled: btn ? btn.disabled : null,
        nextEnded: next ? next.className : '',
        nextGo: (document.querySelector('[data-post="pv_next"] .vite__btn') || {}).getAttribute
          ? document.querySelector('[data-post="pv_next"] .vite__btn').getAttribute('data-vite-go') : ''
      };
    }""")
    check('② 커뮤니티: 지난 모집 카드에 흐림', c['ended'] and float(c['opacity'] or 1) < 0.8, c['opacity'])
    check('② 커뮤니티: 지난 모집에 종료 배지·종료 단추', c['pill'] and c['btnText'].startswith('종료') and c['btnGo'] == 'ended', c['btnText'])
    check('② 커뮤니티: 종료 단추는 눌리지 않는다', c['disabled'] is True, c['disabled'])
    check('② 커뮤니티: 앞날 모집은 그대로 참여 신청', 'vite--ended' not in (c['nextEnded'] or '') and c['nextGo'] == 'apply', c['nextEnded'] + ' / ' + str(c['nextGo']))
    ov = overflow()
    check('② 커뮤니티: 가로 넘침 0 (%d)' % w, ov == 0, ov)
    if save:
        shots.append(grab('preview-1211-1200-community.png'))

    # ---------- ②-b ⚡ 번개 인원·급수 칩 ----------
    pg.evaluate("""() => {
      BM.app.ctx.actions.setTab('community');
      BM.app.ctx.actions.setComposerTopic(BM.domain.BOLT.topic);
    }""")
    pg.wait_for_timeout(900)
    pg.evaluate("""() => {
      const f = document.querySelector('[data-boltform]');
      if (f) { f.hidden = false; f.scrollIntoView({ block: 'center' }); }
    }""")
    pg.wait_for_timeout(400)
    b = pg.evaluate("""() => {
      const f = document.querySelector('[data-boltform]');
      return {
        shown: !!(f && f.getClientRects().length),
        caps: document.querySelectorAll('[data-boltcap-val]').length,
        levels: document.querySelectorAll('[data-boltlevel-val]').length,
        out: (document.querySelector('[data-boltout]') || {}).innerText || '',
        h: f ? Math.round(f.getBoundingClientRect().height) : -1
      };
    }""")
    check('②-b 번개: 인원 칩 3개·급수 칩 6개', b['caps'] == 3 and b['levels'] == 6, json.dumps(b, ensure_ascii=False))
    ov = overflow()
    check('②-b 번개: 가로 넘침 0 (%d)' % w, ov == 0, ov)
    if save:
        shots.append(grab('preview-1211-1200-community-bolt.png'))

    # ---------- ③ 코치: 체험 모드 잠금 단추 ----------
    pg.evaluate("""() => { BM.app.ctx.actions.setTab('coach'); }""")
    pg.wait_for_timeout(1000)
    pg.evaluate("""() => {
      const note = document.querySelector('[data-coach-demo-note]');
      if (note && note.scrollIntoView) note.scrollIntoView({ block: 'center' });
    }""")
    pg.wait_for_timeout(400)
    k = pg.evaluate("""() => {
      const locks = Array.prototype.map.call(document.querySelectorAll('.coachlock'), b => ({
        t: b.innerText.replace(/\\s+/g, ' ').trim(), d: b.disabled, a: b.getAttribute('aria-disabled')
      }));
      return {
        note: !!document.querySelector('[data-coach-demo-note]'),
        locks: locks,
        tags: document.querySelectorAll('.coachlock__tag').length,
        tagText: (document.querySelector('.coachlock__tag') || {}).innerText || '',
        primary: document.querySelectorAll('.coachcard__act .btn--primary[data-coach-ask]').length,
        cards: document.querySelectorAll('.coachcard').length
      };
    }""")
    check('③ 코치: 코치 카드가 보인다', k['cards'] > 0, k['cards'])
    check('③ 코치: 두 단추 모두 잠금', len(k['locks']) >= 2 and all(x['d'] and x['a'] == 'true' for x in k['locks']),
          json.dumps(k['locks'], ensure_ascii=False)[:200])
    check('③ 코치: 카드마다 로그인 필요 표시', k['tags'] >= k['cards'] and '로그인 필요' in k['tagText'], k['tags'])
    check('③ 코치: 활성 요청 단추 없음', k['primary'] == 0, k['primary'])
    check('③ 코치: 체험 모드 안내 함께', k['note'], k['note'])
    ov = overflow()
    check('③ 코치: 가로 넘침 0 (%d)' % w, ov == 0, ov)
    if save:
        shots.append(grab('preview-1211-1200-coach.png'))


shots = []


def main():
    with sync_playwright() as p:
        browser = p.chromium.launch(args=['--enable-unsafe-swiftshader'])
        for (w, h, save) in [(390, 844, True), (320, 568, False)]:
            ctx = browser.new_context(viewport={'width': w, 'height': h}, device_scale_factor=2,
                                      is_mobile=True, has_touch=True, locale='ko-KR',
                                      service_workers='block')
            pg = ctx.new_page()
            pg.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)
            pg.on('pageerror', lambda e: page_errors.append(str(e)))
            pg.add_init_script("""
              try {
                localStorage.setItem('bm_backend_v1', JSON.stringify('local'));
                localStorage.setItem('bm_auth_v1', JSON.stringify({kind:'guest', guest:true, name:'나래'}));
                localStorage.setItem('bm_seen_v1', 'true');
              } catch (e) {}
            """)
            pg.goto(BASE + '?nocache=1211-1200', wait_until='load')
            pg.wait_for_function('() => window.BM && BM.app && BM.app.ctx', timeout=20000)
            pg.wait_for_timeout(1200)
            pg.evaluate("""() => {
              window.__csp = [];
              document.addEventListener('securitypolicyviolation', e => window.__csp.push(e.violatedDirective + ' ' + e.blockedURI));
            }""")
            run(pg, w, h, save)
            csp.extend(pg.evaluate("() => window.__csp || []"))
            ctx.close()
        browser.close()

    print('\n--- 요약 ---')
    bad = [c for c in checks if not c['ok']]
    print('검사 %d/%d 통과' % (len(checks) - len(bad), len(checks)))
    print('콘솔 오류 %d · 페이지 예외 %d · CSP 위반 %d' % (len(errors), len(page_errors), len(csp)))
    for e in errors[:8]:
        print('  console:', e[:160])
    for e in page_errors[:8]:
        print('  pageerror:', e[:160])
    for e in csp[:8]:
        print('  csp:', e[:160])
    print('스크린샷:', json.dumps(shots, ensure_ascii=False))


if __name__ == '__main__':
    main()
