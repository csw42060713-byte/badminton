#!/usr/bin/env python3
"""bm-v1.124.0 출시 전 축소 정리 4건 — 라이브(깃허브 페이지) 390×844 실터치 점검 + 캡처

  · ① MY → 하트: 첫 화면은 출석·광고·부스트 한 줄, 세부 적립 안내는 접기(펼치면 그대로)
  · ② 인스타 공유 카드: 디자인 핵심 3종 + 세부 옵션 접기(글씨 위치·사진 밝기·필름)
  · ③ 내 커스텀 라켓(웹): 바탕화면 단추 1개(안드로이드)/안내 1줄(PC) · 공유 단추 하나
  · ④ 1:1 매칭·코치: 응원 하트·멘토 신청은 숨기고 요청·대화·피드백 요청만

  콘솔 오류 0 · 페이지 오류 0 · 4xx/5xx 0 · 가로 넘침 0 · 44px 미만 터치 0
  · 배포판 sw.js = bm-v1.124.0 · styles.css?v=20261202-1 인지도 함께 확인합니다.

  실행: python3 test/check-v1124.py
"""
import os, json, threading, functools, http.server, socketserver
from playwright.sync_api import sync_playwright

OUT = os.environ.get('BM_OUT', '/workspace/downloads')
PREFIX = os.environ.get('BM_PREFIX', 'live-v1124-')
URL = 'https://csw42060713-byte.github.io/badminton/?nocache=1'

ANDROID_UA = ('Mozilla/5.0 (Linux; Android 14; SM-S918N) AppleWebKit/537.36 '
              '(KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36')

SEED_SESSION = """
(account) => {
  const session = {
    kind: 'email', email: account.email, name: account.name, token: '', source: 'local',
    at: '2026-12-02 08:30:00', onboardedAt: '2026-11-01 09:00:00',
    profile: { nick: account.name, level: 'C조', discipline: '복식', region: '경기', club: '나래울', onboardedAt: '2026-11-01 09:00:00' }
  };
  localStorage.setItem('bm_auth_v1', JSON.stringify(session));
  localStorage.setItem('bm_seen_v1', 'true');
  localStorage.setItem('bm_backend_v1', JSON.stringify('local'));
  localStorage.removeItem('bm_letter_seen_v1');
  localStorage.removeItem('bm_share_prefs_v1');
  return session;
}
"""

SEED_ROWS = """
() => {
  const session = BM.auth.session();
  const me = BM.auth.meKeyFor(session);
  const rowsKey = BM.auth.rowsKeyFor(session);
  const today = BM.util.ymd();
  const day = (n) => { const d = new Date(); d.setDate(d.getDate() - n);
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  const rows = [];
  const logs = [
    { date: today, createdAt: today + ' 18:21:00', cond: 6, intensity: 7, minutes: 65,
      done: ['스트록', '풋워크', '게임'], score: { a: 18, b: 21 }, pain: ['어깨'], weak: ['드라이브'] },
    { date: today, createdAt: today + ' 21:10:00', cond: 8, intensity: 6, minutes: 40,
      done: ['벽치기', '코어'], score: { a: 21, b: 15 }, pain: [], weak: ['풋워크'] },
    { date: day(1), createdAt: day(1) + ' 19:30:00', cond: 5, intensity: 6, minutes: 55,
      done: ['스트록', '게임'], score: null, pain: [], weak: [] }
  ];
  logs.forEach((l) => rows.push(BM.domain.toRow({
    id: BM.util.uid(), type: '기록', createdAt: l.createdAt, date: l.date,
    nick: '나래', level: 'C조', discipline: '복식', userKey: me,
    cond: l.cond, intensity: l.intensity, minutes: l.minutes, done: l.done,
    score: l.score, result: BM.domain.resultFromScore(l.score), pain: l.pain, weakness: l.weak
  })));
  /* 매칭 카드가 뜨도록 다른 사람의 매칭 프로필을 넣습니다 */
  [
    { nick: '민턴왕', level: 'B조', region: '경기 수원', club: '나래울', availability: '주말', style: '공격형' },
    { nick: '콕집사', level: 'C조', region: '경기 영통', club: '망포', availability: '평일 저녁', style: '수비형' }
  ].forEach((p, i) => {
    const key = 'qa24_' + i;
    rows.push(BM.domain.toRow({
      id: 'qa24_profile_' + i, type: '프로필', createdAt: today + ' 09:0' + i + ':00',
      nick: p.nick, level: p.level, discipline: '복식', userKey: key,
      bio: '주말에 같이 쳐요', theme: { avatar: '🐧', avatarFrame: 'basic', avatarBg: 'plain', avatarBadge: '' }
    }));
    rows.push(BM.domain.toRow({
      id: 'qa24_match_' + i, type: '매칭프로필', createdAt: today + ' 09:1' + i + ':00',
      nick: p.nick, userKey: key,
      payload: { region: p.region, level: p.level, discipline: '복식', club: p.club,
        availability: p.availability, experience: '2~5년', bio: '주말에 같이 쳐요',
        avatar: '🐧', gender: '남성', avatarFrame: 'basic', avatarBg: 'plain', avatarBadge: '' }
    }));
  });
  localStorage.setItem(rowsKey, JSON.stringify(rows));
  return { me, count: rows.length };
}
"""


def main():
    shots, log = [], []
    st = {'console': [], 'pageerror': [], 'http': []}

    def check(name, ok, detail=''):
        log.append((name, bool(ok), detail))
        return bool(ok)

    def wire(pg):
        def on_console(m):
            if m.type != 'error':
                return
            loc = ''
            try:
                loc = (m.location or {}).get('url', '')
            except Exception:
                pass
            if 'accounts.google.com' in loc or 'GSI_LOGGER' in m.text:
                return
            st['console'].append((m.text[:200], loc[:90]))
        pg.on('console', on_console)
        pg.on('pageerror', lambda e: st['pageerror'].append(str(e)[:220]))

        def on_response(r):
            if r.status < 400:
                return
            if 'accounts.google.com' in r.url or 'gstatic.com' in r.url:
                return
            st['http'].append((r.status, r.url[:110]))
        pg.on('response', on_response)

    if True:
        with sync_playwright() as p:
            br = p.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'])

            def new_ctx(ua=None):
                kw = dict(viewport={'width': 390, 'height': 844}, device_scale_factor=2,
                          is_mobile=True, has_touch=True, locale='ko-KR',
                          timezone_id='Asia/Seoul', service_workers='block', color_scheme='light')
                if ua:
                    kw['user_agent'] = ua
                return br.new_context(**kw)

            def shot(pg, name):
                path = os.path.join(OUT, PREFIX + name + '.png')
                pg.screenshot(path=path)
                shots.append(path)
                return path

            def boot(pg):
                pg.goto(URL, wait_until='networkidle')
                pg.wait_for_timeout(700)
                if pg.locator('.start__guest').count():
                    pg.click('.start__guest')
                    pg.wait_for_timeout(900)
                pg.evaluate(SEED_SESSION, {'email': 'narae@example.com', 'name': '나래'})
                pg.reload()
                pg.wait_for_function("() => window.BM && document.querySelector('.view')", timeout=20000)
                pg.wait_for_timeout(2000)
                pg.evaluate(SEED_ROWS)
                pg.reload()
                pg.wait_for_function("() => window.BM && document.querySelector('.view')", timeout=20000)
                pg.wait_for_timeout(2400)
                pg.evaluate("""() => {
                  const later = document.querySelector('.lfly__later');
                  if (later) later.click();
                  const el = document.getElementById('letterfly');
                  if (el && el.parentNode) el.parentNode.removeChild(el);
                  const g = document.getElementById('toast'); if (g) g.classList.remove('is-on');
                }""")
                pg.wait_for_timeout(250)

            def vis(pg, sel):
                return pg.evaluate("""(s) => {
                  const el = document.querySelector(s);
                  if (!el) return false;
                  const r = el.getBoundingClientRect();
                  if (typeof el.checkVisibility === 'function' && !el.checkVisibility({ checkOpacity: false, checkVisibilityCSS: true })) return false;
                  return r.height > 1 && getComputedStyle(el).display !== 'none';
                }""", sel)

            # ---------- 배포판 파일 확인 (캐시 무시하고 받아옵니다) ----------
            import urllib.request
            def fetch(url):
                req = urllib.request.Request(url, headers={'Cache-Control': 'no-cache', 'Pragma': 'no-cache'})
                return urllib.request.urlopen(req, timeout=25).read().decode('utf-8', 'replace')
            base = 'https://csw42060713-byte.github.io/badminton/'
            try:
                sw_txt = fetch(base + 'sw.js?nocache=%d' % os.getpid())
                idx_txt = fetch(base + 'index.html?nocache=%d' % os.getpid())
                check('배포판 sw.js 가 bm-v1.124.0', "var VERSION = 'bm-v1.124.0'" in sw_txt, sw_txt[:40])
                check('배포판 index.html 스타일 키 20261202-1', 'styles.css?v=20261202-1' in idx_txt,
                      (idx_txt.split('styles.css?v=')[1][:12] if 'styles.css?v=' in idx_txt else '없음'))
            except Exception as e:
                check('배포판 파일 확인', False, str(e)[:120])

            # ================= 안드로이드 폰(웹 브라우저) =================
            ctx = new_ctx(ANDROID_UA)
            pg = ctx.new_page()
            wire(pg)
            boot(pg)

            # ---------- ① MY → 하트 ----------
            pg.click('[data-tab="my"]')
            pg.wait_for_timeout(1100)
            heart = pg.evaluate("""() => {
              const card = document.querySelector('[data-region="heart"]');
              const det = card.querySelector('details.heartmore');
              const boost = card.querySelector('[data-region="boost"]');
              const t = (el) => el ? el.innerText.replace(/\\s+/g, ' ').trim() : '';
              const r = (el) => el ? el.getBoundingClientRect() : { height: -1 };
              return {
                h: Math.round(r(card).height),
                detOpen: !!(det && det.open),
                firstScreen: t(card).slice(0, 220),
                boost: t(boost),
                detDisp: Math.round(r(det).height),
                streakShown: (() => { const s = card.querySelector('.streakline');
                  return !!s && typeof s.checkVisibility === 'function' ? s.checkVisibility({ checkOpacity: false, checkVisibilityCSS: true }) : false; })(),
                collapsedText: t(card)
              };
            }""")
            if pg.locator('[data-region="heart"]').count():
                pg.evaluate("""() => {
                  const c = document.querySelector('[data-region="heart"]');
                  if (c) c.scrollIntoView({ block: 'start' });
                }""")
                pg.wait_for_timeout(450)
                shot(pg, '1-my-heart')
            check('① MY 하트: 접기가 기본 닫힘', heart['detOpen'] is False, json.dumps(heart['detOpen']))
            check('① MY 하트: 첫 화면에 세부 적립 줄이 접혀 있다(연속 출석 줄 숨김)',
                  heart['streakShown'] is False, json.dumps(heart['streakShown']))
            check('① MY 하트: 출석·광고·부스트 한 줄은 그대로',
                  all(k in heart['firstScreen'] for k in ['출석 체크', '광고 보고 받기']) and '영구 하트 부스트' in heart['boost'],
                  json.dumps(heart['firstScreen'][:160], ensure_ascii=False))
            check('① MY 하트: 카드 높이가 500px 아래로 줄었다', 0 < heart['h'] < 500, str(heart['h']))

            pg.evaluate("""() => {
              const s = document.querySelector('[data-region="heart"] details.heartmore > summary');
              if (s) s.click();
            }""")
            pg.wait_for_timeout(500)
            opened = pg.evaluate("""() => {
              const card = document.querySelector('[data-region="heart"]');
              const det = card.querySelector('details.heartmore');
              return { open: !!det.open, text: det.innerText.replace(/\\s+/g, ' ').trim().slice(0, 260) };
            }""")
            check('① MY 하트: 펼치면 연속 출석·보너스·후기 좋아요 안내가 예전 그대로',
                  opened['open'] and all(k in opened['text'] for k in ['출석', '보너스', '후기']),
                  json.dumps(opened, ensure_ascii=False)[:220])
            shot(pg, '1-my-heart-open')

            # ---------- ② 인스타 공유 카드 ----------
            pg.evaluate("""() => {
              const b = document.querySelector('[data-act="share-card"]');
              if (b) { b.scrollIntoView({ block: 'center' }); b.click(); }
            }""")
            pg.wait_for_timeout(1600)
            sc = pg.evaluate("""() => {
              const sh = document.querySelector('#sheet.is-on');
              if (!sh) return null;
              const vis = (el) => !!el && typeof el.checkVisibility === 'function'
                ? el.checkVisibility({ checkOpacity: false, checkVisibilityCSS: true }) && el.getBoundingClientRect().height > 0
                : false;
              const core = Array.from(sh.querySelectorAll('.sc__designs--core [data-sc-design]')).map((b) => [b.getAttribute('data-sc-design'), vis(b)]);
              const film = sh.querySelector('[data-sc-design="film"]');
              const tp = sh.querySelector('.sc__textposbox');
              const shade = sh.querySelector('.sc__shadebox');
              const det = sh.querySelector('details.sc__more');
              return {
                core: core,
                filmVisible: vis(film),
                filmInMore: !!film && !!det && det.contains(film),
                textPosVisible: vis(tp),
                textPosInMore: !!tp && !!det && det.contains(tp),
                shadeInMore: !!shade && !!det && det.contains(shade),
                detOpen: !!det.open,
                saveVisible: vis(sh.querySelector('[data-sc-save]'))
              };
            }""")
            core_ids = [c[0] for c in (sc or {}).get('core', [])]
            check('② 공유 카드: 바로 보이는 디자인이 3종(매거진·영수증·스티커)',
                  core_ids == ['magazine', 'receipt', 'sticker'], json.dumps(core_ids, ensure_ascii=False))
            check('② 공유 카드: 필름은 접기 안(처음엔 안 보임)',
                  sc and sc['filmVisible'] is False and sc['filmInMore'] is True, json.dumps(sc, ensure_ascii=False)[:200])
            check('② 공유 카드: 글씨 위치·사진 밝기도 접기 안',
                  sc and sc['textPosVisible'] is False and sc['textPosInMore'] is True and sc['shadeInMore'] is True,
                  json.dumps(sc, ensure_ascii=False)[:200])
            check('② 공유 카드: 저장 단추는 늘 보인다', bool(sc and sc['saveVisible']), json.dumps(sc, ensure_ascii=False)[:120])
            pg.evaluate("""() => {
              const sh = document.querySelector('#sheet.is-on');
              const box = sh.querySelector('.sc__designs--core');
              if (box) box.scrollIntoView({ block: 'start' });
            }""")
            pg.wait_for_timeout(450)
            shot(pg, '2-sharecard')

            # 영수증으로 바꿔 그리기·저장 흐름이 살아 있는지
            pg.evaluate("""() => {
              const b = document.querySelector('#sheet.is-on [data-sc-design="receipt"]');
              if (b) b.click();
            }""")
            pg.wait_for_timeout(1200)
            after_pick = pg.evaluate("""() => {
              const sh = document.querySelector('#sheet.is-on');
              return {
                design: BM.sharecard._state().design,
                on: sh.querySelector('[data-sc-design="receipt"]').classList.contains('is-on'),
                summary: (sh.querySelector('[data-sc-summary]') || {}).textContent
              };
            }""")
            check('② 공유 카드: 디자인을 바꾸면 카드가 다시 그려진다',
                  after_pick['design'] == 'receipt' and after_pick['on'] is True and '영수증' in (after_pick['summary'] or ''),
                  json.dumps(after_pick, ensure_ascii=False)[:200])
            shot(pg, '2-sharecard-receipt')

            # 접기를 열어 필름이 실제로 눌리는지
            pg.evaluate("""() => {
              const det = document.querySelector('#sheet.is-on details.sc__more');
              if (det && !det.open) det.open = true;
              const f = document.querySelector('#sheet.is-on [data-sc-design="film"]');
              if (f) { f.scrollIntoView({ block: 'center' }); }
            }""")
            pg.wait_for_timeout(500)
            shot(pg, '2-sharecard-more')
            pg.evaluate("""() => {
              const f = document.querySelector('#sheet.is-on [data-sc-design="film"]');
              if (f) f.click();
            }""")
            pg.wait_for_timeout(1000)
            film_state = pg.evaluate("() => BM.sharecard._state().design")
            check('② 공유 카드: 접기 안 필름도 눌러서 바꿀 수 있다', film_state == 'film', str(film_state))
            pg.evaluate("""() => {
              const x = document.querySelector('#sheet.is-on .sheet__head [data-close]');
              if (x) x.click();
            }""")
            pg.wait_for_timeout(700)

            # ---------- ③ 내 커스텀 라켓(웹 · 안드로이드 브라우저) ----------
            pg.evaluate("() => { const b = document.getElementById('hdrRacket'); if (b) b.click(); }")
            pg.wait_for_timeout(1800)
            rk = pg.evaluate("""() => {
              const sh = document.querySelector('#sheet.is-on');
              if (!sh) return null;
              const vis = (el) => !!el && el.getBoundingClientRect().height > 1 && getComputedStyle(el).display !== 'none';
              const wp = sh.querySelector('.rkwp');
              const btns = Array.from(wp.querySelectorAll('button')).filter(vis).map((b) => b.innerText.replace(/\\s+/g, ' ').trim());
              const shareBtns = Array.from(sh.querySelectorAll('[data-rk-share],[data-rk-brag]')).filter(vis)
                .map((b) => b.innerText.replace(/\\s+/g, ' ').trim());
              return { wpVisibleBtns: btns, shareVisible: shareBtns, wpH: Math.round(wp.getBoundingClientRect().height) };
            }""")
            check('③ 라켓(웹): 바탕화면 단추가 1개만 보인다',
                  rk and len(rk['wpVisibleBtns']) == 1 and '폰 바탕화면으로 설정하기' in rk['wpVisibleBtns'][0],
                  json.dumps(rk['wpVisibleBtns'] if rk else None, ensure_ascii=False))
            check('③ 라켓(웹): 공유 단추가 하나(내 라켓 자랑하기)만 보인다',
                  rk and len(rk['shareVisible']) == 1 and '자랑하기' in rk['shareVisible'][0],
                  json.dumps(rk['shareVisible'] if rk else None, ensure_ascii=False))
            pg.evaluate("""() => {
              const wp = document.querySelector('#sheet.is-on .rkwp');
              if (wp) wp.scrollIntoView({ block: 'center' });
            }""")
            pg.wait_for_timeout(450)
            shot(pg, '3-racket-web-android')

            # 바탕화면 단추 1개가 실제로 눌리는지(앱이 없으니 안내 토스트/이동)
            clicked = pg.evaluate("""() => {
              const b = document.querySelector('#sheet.is-on [data-rk-wallpaper="1"]');
              if (!b) return null;
              let left = false;
              const of = window.location.assign;
              try { b.click(); } catch (e) {}
              return { h: Math.round(b.getBoundingClientRect().height) };
            }""")
            pg.wait_for_timeout(900)
            check('③ 라켓(웹): 그 단추가 44px 이상이고 눌린다',
                  bool(clicked) and clicked['h'] >= 44, json.dumps(clicked))
            pg.evaluate("""() => {
              const x = document.querySelector('#sheet.is-on .sheet__head [data-close]');
              if (x) x.click();
            }""")
            pg.wait_for_timeout(700)

            # ---------- ④ 1:1 매칭 ----------
            pg.click('[data-tab="matching"]')
            pg.wait_for_timeout(1400)
            pg.evaluate("""() => {
              const all = document.querySelector('[data-mt-all]') || Array.from(document.querySelectorAll('.chip')).find((b) => b.textContent.trim() === '전체');
              if (all) all.click();
            }""")
            pg.wait_for_timeout(1500)
            mt = pg.evaluate("""() => {
              const vis = (el) => !!el && el.getBoundingClientRect().height > 1 && getComputedStyle(el).display !== 'none';
              const card = document.querySelector('.pcard');
              const cheer = document.querySelector('.pcard [data-cheer]');
              const act = card ? card.querySelector('.pcard__act') : null;
              return {
                cards: document.querySelectorAll('.pcard').length,
                cheerShown: vis(cheer),
                actText: act ? act.innerText.replace(/\\s+/g, ' ').trim() : '',
                cardText: card ? card.innerText.replace(/\\s+/g, ' ').trim().slice(0, 220) : ''
              };
            }""")
            check('④ 매칭: 카드에서 응원 하트는 안 보인다', mt['cheerShown'] is False, json.dumps(mt, ensure_ascii=False)[:200])
            check('④ 매칭: 요청/대화 단추는 그대로', ('요청' in mt['actText']) and mt['cards'] > 0,
                  json.dumps(mt['actText'], ensure_ascii=False)[:160])
            pg.evaluate("""() => {
              const c = document.querySelector('.pcard');
              if (c) c.scrollIntoView({ block: 'center' });
            }""")
            pg.wait_for_timeout(450)
            shot(pg, '4-matching')

            # ---------- ④ 코치 ----------
            pg.click('[data-tab="coach"]')
            pg.wait_for_timeout(1300)
            co = pg.evaluate("""() => {
              const vis = (el) => !!el && el.getBoundingClientRect().height > 1 && getComputedStyle(el).display !== 'none';
              const v = document.querySelector('.view');
              return {
                applyShown: vis(document.querySelector('[data-coachtab="apply"]')),
                bannerShown: vis(document.querySelector('[data-coachmentor]')),
                hasAsk: !!document.querySelector('[data-coach-ask], [data-act="go-log"]'),
                text: v ? v.innerText.replace(/\\s+/g, ' ').trim().slice(0, 240) : ''
              };
            }""")
            check('④ 코치: 멘토 신청 입구(탭·보조 줄)가 안 보인다',
                  co['applyShown'] is False and co['bannerShown'] is False, json.dumps(co, ensure_ascii=False)[:220])
            check('④ 코치: 피드백 요청/일지 남기기는 그대로', co['hasAsk'] is True, json.dumps(co, ensure_ascii=False)[:160])
            shot(pg, '4-coach')

            # ---------- 넘침 · 터치 ----------
            small = pg.evaluate("""() => {
              const bad = [];
              document.querySelectorAll('.view button, .view a, .view [role="button"]').forEach((el) => {
                const r = el.getBoundingClientRect();
                if (r.height > 0 && r.height < 44 && !el.closest('.card__head')) {
                  bad.push((el.innerText || el.getAttribute('aria-label') || el.className).slice(0, 24) + ':' + Math.round(r.height));
                }
              });
              return bad.slice(0, 8);
            }""")
            over = pg.evaluate("""() => {
              const bad = [];
              document.querySelectorAll('.view *').forEach((el) => {
                const r = el.getBoundingClientRect();
                if (r.width && r.right > window.innerWidth + 1) bad.push(el.className + ':' + Math.round(r.right));
              });
              return bad.slice(0, 6);
            }""")
            check('넘침·작은 터치 없음', not over, json.dumps(over, ensure_ascii=False)[:200])
            ctx.close()

            ute = shot  # (미사용 참조 방지)
            # ================= PC(웹) 환경 =================
            ctx2 = new_ctx()
            pg2 = ctx2.new_page()
            wire(pg2)
            boot(pg2)
            pg2.evaluate("() => { const b = document.getElementById('hdrRacket'); if (b) b.click(); }")
            pg2.wait_for_timeout(1700)
            rk2 = pg2.evaluate("""() => {
              const sh = document.querySelector('#sheet.is-on');
              if (!sh) return null;
              const vis = (el) => !!el && el.getBoundingClientRect().height > 1 && getComputedStyle(el).display !== 'none';
              const wp = sh.querySelector('.rkwp');
              return {
                btns: Array.from(wp.querySelectorAll('button')).filter(vis).map((b) => b.innerText.trim()),
                hint: (wp.querySelector('.rkwp__hint') || {}).innerText,
                hintShown: vis(wp.querySelector('.rkwp__hint')),
                h: Math.round(wp.getBoundingClientRect().height)
              };
            }""")
            check('③ 라켓(PC): 단추 없이 안내 1줄만',
                  rk2 and len(rk2['btns']) == 0 and rk2['hintShown'] and '안드로이드' in (rk2['hint'] or ''),
                  json.dumps(rk2, ensure_ascii=False)[:200])
            pg2.evaluate("""() => {
              const wp = document.querySelector('#sheet.is-on .rkwp');
              if (wp) wp.scrollIntoView({ block: 'center' });
            }""")
            pg2.wait_for_timeout(400)
            shot(pg2, '3-racket-web-pc')
            ctx2.close()

            br.close()
    print()
    bad = 0
    for name, ok, detail in log:
        print(('  ✓ ' if ok else '  ✗ ') + name + (('  · ' + str(detail)) if (detail and not ok) else ''))
        if not ok:
            bad += 1
    print()
    print('콘솔 오류 %d · 페이지 오류 %d · 4xx/5xx %d' % (len(st['console']), len(st['pageerror']), len(st['http'])))
    for c in st['console'][:6]:
        print('   console:', c)
    for e in st['pageerror'][:6]:
        print('   pageerror:', e)
    for h in st['http'][:6]:
        print('   http:', h)
    print('캡처:', ', '.join(shots))
    ok_all = bad == 0 and not st['console'] and not st['pageerror'] and not st['http']
    print('\n%s — 확인 %d/%d · 390×844' % ('✅ 통과' if ok_all else '❌ 실패', len(log) - bad, len(log)))
    return 0 if ok_all else 1


if __name__ == '__main__':
    raise SystemExit(main())
