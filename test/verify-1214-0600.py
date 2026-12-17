"""12-14 아침 동호인 사용성 점검 3건 — 로컬 미리보기 실제 브라우저 확인.

 ① 커뮤니티 › 지난 게스트 모집의 명단 시트 — [모집 마감하기]·안내 없음, '종료' 한 줄
 ② 커뮤니티 › 일지 글쓰기 — 최근 일지 불러오기 · 날짜 띄어쓰기(요일 붙은 날짜 포함)
 ③ 코치 탭 — 체험 모드 코치 소개(경력·수상·피드백 예시) 미리보기 · [오늘 일지 남기기] 한 곳

사용: python3 test/verify-1214-0600.py
결과 그림(downloads/):
  preview-1214-0600-guest.png / preview-1214-0600-log.png / preview-1214-0600-coach.png
"""
import http.server
import json
import os
import socketserver
import threading
from functools import partial

from playwright.sync_api import sync_playwright

ROOT = '/workspace/badminton-preview-1214-0600'
PORT = 8943
BASE = 'http://127.0.0.1:%d/index.html' % PORT
OUT = '/workspace/downloads'
os.makedirs(OUT, exist_ok=True)

handler = partial(http.server.SimpleHTTPRequestHandler, directory=ROOT)
handler.log_message = lambda *a, **k: None
socketserver.TCPServer.allow_reuse_address = True
httpd = socketserver.TCPServer(('127.0.0.1', PORT), handler)
threading.Thread(target=httpd.serve_forever, daemon=True).start()

AUTH = r"""
() => {
  localStorage.clear(); sessionStorage.clear();
  localStorage.setItem('bm_backend_v1', JSON.stringify('local'));
  localStorage.setItem('bm_auth_v1', JSON.stringify({ kind:'guest', guest:true, name:'조환비',
    at:new Date().toISOString(), onboardedAt:'2026-11-01 09:00:00',
    profile:{ nick:'조환비', level:'C조', discipline:'복식', region:'서울', club:'나래울', onboardedAt:'2026-11-01 09:00:00' } }));
  localStorage.setItem('bm_seen_v1', JSON.stringify(true));
  return true;
}
"""

SEED = r"""
() => {
  const BM = window.BM, D = BM.domain;
  const sess = BM.auth.session();
  const meKey = BM.auth.meKeyFor(sess);
  const rowsKey = BM.auth.rowsKeyFor(sess);
  const now = new Date();
  const p2 = n => String(n).padStart(2, '0');
  const ymd = off => { const d = new Date(now.getTime() + off * 86400000);
    return d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate()); };
  const md = off => { const d = new Date(now.getTime() + off * 86400000);
    return (d.getMonth() + 1) + '/' + d.getDate(); };
  const stamp = (off, h, m) => ymd(off) + ' ' + p2(h) + ':' + p2(m || 0) + ':00';
  const rows = [];
  rows.push(D.toRow({ id:'pf_me', type:'프로필', createdAt: stamp(-30, 9, 0), nick:'조환비', userKey: meKey,
    level:'C조', discipline:'복식', region:'서울', club:'나래울', theme:{ theme:'th_def', avatar:'🏸' } }));
  // 승인된 코치 한 명 — 소개 시트 확인용
  rows.push(D.toRow({ id:'pf_coach', type:'프로필', createdAt: stamp(-40, 9, 0), nick:'네트앞여우', userKey:'demo_coach',
    level:'B조', discipline:'복식', region:'경기', club:'나래울 배드민턴장' }));
  rows.push(D.toRow({ id:'mt_coach', type:'멘토신청', createdAt: stamp(-20, 9, 0), date: ymd(-20), nick:'네트앞여우',
    userKey:'demo_coach', target: D.ADMIN_TARGET, status:'승인', payload:{
      type:'체육관 코치', affiliation:'나래울 배드민턴장', experience:'7년 · B조 리그 3회', awards:'시 대회 3위',
      intro:'스매시 폼과 어깨 부상 예방 위주로 봐드립니다.', proof:'협회 지도자 3급',
      status:'승인', submitted: stamp(-20, 9, 0), level:'B조', discipline:'복식' } }));
  // 최근 일지 (4일 전)
  rows.push(D.toRow({ id:'rec_prev', type:'기록', createdAt: stamp(-4, 20, 30), date: ymd(-4), userKey: meKey, nick:'조환비',
    cond: 6, intensity: 6, minutes: 60, done: ['스트로크'], weakness: ['풋워크'], games: [], pain: [] }));
  // 이미 지난 게스트 모집 글(내 글)
  rows.push(D.toRow({ id:'post_ended', type:'소셜', createdAt: stamp(-6, 12, 0), date: ymd(-6), userKey: meKey, nick:'조환비',
    text:'지난 목요일 정기 모임 늦게 올려요', target:'', plan:{ topic:'게스트 모집',
      meet:{ when: md(-5) + '(목) 19:00~21:00', place:'나래울 배드민턴장', cap:'4', level:'C조', fee:'' } } }));
  // 앞날 게스트 모집 글(내 글) — 마감 단추가 그대로인지
  rows.push(D.toRow({ id:'post_open', type:'소셜', createdAt: stamp(-1, 12, 0), date: ymd(-1), userKey: meKey, nick:'조환비',
    text:'이번 주 모임 같이 해요', target:'', plan:{ topic:'게스트 모집',
      meet:{ when: md(4) + '(목) 19:00~21:00', place:'나래울 배드민턴장', cap:'4', level:'C조', fee:'' } } }));
  // 옛 버전이 남긴 일지 공유 글 (요일이 붙은 날짜)
  rows.push(D.toRow({ id:'post_legacy', type:'소셜', createdAt: stamp(-3, 21, 0), date: ymd(-3), userKey: meKey, nick:'조환비',
    text:'12/3(수)컨디션 6/10 · 아픈 곳 무릎', target:'', plan:{ topic:'일지' } }));
  localStorage.setItem(rowsKey, JSON.stringify(rows));
  return rows.length;
}
"""

checks = []
console_errors = []
page_errors = []


def check(name, ok, detail=''):
    checks.append({'name': name, 'ok': bool(ok), 'detail': str(detail)[:600]})
    print(('  OK   ' if ok else '  FAIL ') + name + ((' / ' + str(detail)[:300]) if detail else ''), flush=True)


def overflow(pg, sel='main *'):
    return pg.evaluate("""(sel) => {
      const de = document.documentElement;
      const scrolls = (el) => {          /* 가로 스크롤 상자 안의 칩은 페이지를 넘치지 않는다 */
        let p = el.parentElement;
        while (p && p !== document.body) {
          const s = getComputedStyle(p);
          if (/(auto|scroll)/.test(s.overflowX)) return true;
          p = p.parentElement;
        }
        return false;
      };
      const over = Array.from(document.querySelectorAll(sel))
        .filter(el => { const r = el.getBoundingClientRect();
          return r.width > 0 && (r.right > window.innerWidth + 1 || r.left < -1) && !scrolls(el); })
        .slice(0, 6).map(el => (el.className || el.tagName) + ':' + Math.round(el.getBoundingClientRect().right));
      return { scrollW: de.scrollWidth, clientW: de.clientWidth, innerW: window.innerWidth, over: over };
    }""", sel)


def dismiss(pg):
    for _ in range(4):
        if pg.locator('#sheet .sheet__head [data-close]').count():
            try:
                pg.locator('#sheet .sheet__head [data-close]').first.click(timeout=1200)
            except Exception:
                pg.evaluate("() => { if (window.BM && BM.ui) BM.ui.closeSheet(); }")
            pg.wait_for_timeout(220)
        else:
            break


with sync_playwright() as p:
    browser = p.chromium.launch(args=['--enable-unsafe-swiftshader'])
    for (w, h) in [(390, 844), (320, 568)]:
        print('\n===== %dx%d =====' % (w, h), flush=True)
        ctx = browser.new_context(viewport={'width': w, 'height': h}, device_scale_factor=2,
                                  is_mobile=True, has_touch=True, locale='ko-KR',
                                  service_workers='block')
        ctx.route('**/*', lambda r: r.abort() if any(x in r.request.url for x in (
            'supabase.co', 'jsdelivr', 'tile.openstreetmap', 'fonts.g', 'google-analytics',
            'googletag', 'pagead2', 'doubleclick', 'accounts.google.com', 'gstatic.com')) else r.continue_())
        pg = ctx.new_page()
        pg.on('console', lambda m: console_errors.append('%dx%d %s' % (w, h, m.text))
              if m.type == 'error' and 'ERR_FAILED' not in m.text else None)
        pg.on('pageerror', lambda e: page_errors.append('%dx%d %s' % (w, h, e)))

        pg.goto(BASE, wait_until='load')
        pg.evaluate(AUTH)
        pg.reload(wait_until='load')
        pg.wait_for_function('() => window.BM && BM.app && BM.app.ctx', timeout=25000)
        pg.wait_for_timeout(700)
        n = pg.evaluate(SEED)
        check('%d 자료 준비' % w, n == 7, 'rows=%s' % n)
        pg.reload(wait_until='load')
        pg.wait_for_timeout(1200)
        pg.goto(BASE + '#/community', wait_until='load')
        pg.wait_for_timeout(1500)
        dismiss(pg)

        # ---------- ① 지난 모집 명단 시트 ----------
        opened = pg.evaluate("""() => {
          const ended = Array.from(document.querySelectorAll('.vite')).find(c => c.classList.contains('vite--ended'));
          const b = ended && ended.querySelector('[data-vite-members]');
          if (b) b.click();
          return !!b;
        }""")
        check('%d 지난 모집 글에서 명단 보기 열림' % w, opened)
        pg.wait_for_timeout(800)
        sheet = pg.evaluate("""() => {
          const s = document.getElementById('sheet');
          if (!s) return { open:false };
          const t = (s.innerText || '').replace(/\\s+/g, ' ');
          return { open: true, text: t.slice(0, 500),
            closeBtn: s.querySelectorAll('[data-meet-close]').length,
            endedRow: s.querySelectorAll('[data-meet-ended]').length,
            oldHint: t.indexOf('정원이 차기 전에도') >= 0,
            closeLabel: t.indexOf('모집 마감하기') >= 0,
            reopenBtn: s.querySelectorAll('[data-meet-reopen]').length };
        }""")
        check('%d 종료 글: [모집 마감하기] 없음' % w, sheet.get('open') and sheet.get('closeBtn') == 0 and not sheet.get('closeLabel'), sheet)
        check('%d 종료 글: 마감 안내 없음' % w, not sheet.get('oldHint'), sheet)
        check('%d 종료 글: 카드와 같은 말(종료) + 이유 한 줄' % w,
              sheet.get('endedRow') == 1 and '종료' in (sheet.get('text') or '') and '일시가 지난 모집이에요' in (sheet.get('text') or ''), sheet)
        check('%d 종료 글: 다시 열기도 없음' % w, sheet.get('reopenBtn') == 0, sheet)
        if w == 390:
            pg.screenshot(path=OUT + '/preview-1214-0600-guest.png')
            print('  shot preview-1214-0600-guest.png', flush=True)
        else:
            pg.screenshot(path=OUT + '/preview-1214-0600-guest-320.png')
            print('  shot preview-1214-0600-guest-320.png', flush=True)
        mo = overflow(pg, '#sheet *')
        check('%d 명단 시트 가로 넘침 0' % w, mo['over'] == [], mo)
        dismiss(pg)

        # 앞날 모집은 마감 단추가 그대로 눌린다
        pg.evaluate("""() => {
          const cards = Array.from(document.querySelectorAll('.vite'));
          const open = cards.find(c => !c.classList.contains('vite--ended') && c.querySelector('[data-vite-members]'));
          const b = open && open.querySelector('[data-vite-members]');
          if (b) b.click();
        }""")
        pg.wait_for_timeout(700)
        openSheet = pg.evaluate("""() => {
          const s = document.getElementById('sheet');
          const t = (s.innerText || '').replace(/\\s+/g, ' ');
          return { closeBtn: s.querySelectorAll('[data-meet-close]').length,
            hint: t.indexOf('정원이 차기 전에도') >= 0, ended: s.querySelectorAll('[data-meet-ended]').length };
        }""")
        check('%d 앞날 모집: 마감 단추·안내 그대로' % w,
              openSheet['closeBtn'] == 1 and openSheet['hint'] and openSheet['ended'] == 0, openSheet)
        dismiss(pg)

        # ---------- ② 일지 글쓰기 ----------
        legacy = pg.evaluate("""() => {
          const v = document.querySelector('[data-view="community"]');
          return { glued: (v.innerText || '').indexOf('12/3(수)컨디션') >= 0,
                   spaced: (v.innerText || '').indexOf('12/3(수) · 컨디션') >= 0 };
        }""")
        check('%d 옛 일지 글: 붙은 날짜 없이 띄어 보임' % w, legacy['spaced'] and not legacy['glued'], legacy)

        pg.evaluate("() => { const b = document.querySelector('[data-topicpick-toggle]'); if (b) b.click(); }")
        pg.wait_for_timeout(400)
        pg.evaluate("""() => {
          const b = Array.from(document.querySelectorAll('[data-topicpick] [data-topic]'))
            .find(x => x.getAttribute('data-topic') === '일지');
          if (b) b.click();
        }""")
        pg.wait_for_timeout(700)
        fillUi = pg.evaluate("""() => {
          const log = document.querySelector('[data-logfill]');
          return { text: log ? (log.innerText || '').replace(/\\s+/g, ' ') : '',
                   hidden: log ? log.hidden : null,
                   buttons: document.querySelectorAll('[data-act="fill-recent-log"]').length };
        }""")
        check('%d 일지 분류: 최근 일지 불러오기 단추' % w,
              fillUi['buttons'] == 1 and not fillUi['hidden'] and '최근 일지 불러오기' in fillUi['text'], fillUi)
        pg.evaluate("""() => { const b = document.querySelector('[data-act="fill-recent-log"]'); if (b) b.click(); }""")
        pg.wait_for_timeout(1100)
        filled = pg.evaluate("""() => (document.querySelector('[data-composer]') || {}).value || ''""")
        check('%d 불러온 글이 날짜·본문 사이를 띄운다' % w,
              ' · ' in filled and '/컨디션' not in filled.replace(' ', '') and '컨디션' in filled, filled)
        if w == 390:
            pg.evaluate("""() => {
              const card = document.querySelector('[data-view="community"] .card--composer');
              if (card && card.scrollIntoView) card.scrollIntoView({ block: 'center' });
            }""")
            pg.wait_for_timeout(500)
            pg.screenshot(path=OUT + '/preview-1214-0600-log.png')
            print('  shot preview-1214-0600-log.png', flush=True)
        else:
            pg.evaluate("""() => {
              const card = document.querySelector('[data-view="community"] .card--composer');
              if (card && card.scrollIntoView) card.scrollIntoView({ block: 'center' });
            }""")
            pg.wait_for_timeout(500)
            pg.screenshot(path=OUT + '/preview-1214-0600-log-320.png')
            print('  shot preview-1214-0600-log-320.png', flush=True)
        mo2 = overflow(pg)
        check('%d 커뮤니티 가로 넘침 0' % w, mo2['over'] == [] and mo2['scrollW'] <= mo2['clientW'] + 1, mo2)

        # ---------- ③ 코치 탭 ----------
        pg.goto(BASE + '#/coach', wait_until='load')
        pg.wait_for_timeout(1500)
        coach = pg.evaluate("""() => {
          const v = document.querySelector('[data-view="coach"]');
          const t = (v.innerText || '').replace(/\\s+/g, ' ');
          return { goLog: v.querySelectorAll('[data-act="go-log"]').length,
                   view: v.querySelectorAll('[data-coach-view]').length,
                   locked: v.querySelectorAll('.coachlock').length,
                   demoNote: !!v.querySelector('[data-coach-demo-note]'),
                   noteText: (v.querySelector('[data-coach-demo-note]') || {}).innerText || '',
                   hint: t.indexOf('코치 소개 보기') >= 0 };
        }""")
        check('%d [오늘 일지 남기기]는 한 곳' % w, coach['goLog'] == 1, coach)
        check('%d 체험 모드: 보내기·채팅은 잠금 그대로' % w, coach['locked'] == 2, coach)
        check('%d 체험 모드: 코치 소개 입구가 열려 있음' % w, coach['view'] == 1 and coach['hint'], coach)
        check('%d 체험 안내가 미리보기를 알려 줌' % w,
              coach['demoNote'] and '경력과 피드백 예시는 미리 볼 수' in coach['noteText'], coach['noteText'])
        pg.evaluate("""() => {
          const card = document.querySelector('.coachcard');
          if (card && card.scrollIntoView) card.scrollIntoView({ block: 'center' });
        }""")
        pg.wait_for_timeout(400)
        pg.screenshot(path=OUT + '/preview-1214-0600-coach-card%s.png' % ('' if w == 390 else '-320'))
        print('  shot preview-1214-0600-coach-card%s.png' % ('' if w == 390 else '-320'), flush=True)

        pg.evaluate("""() => { const b = document.querySelector('[data-coach-view]'); if (b) b.click(); }""")
        pg.wait_for_timeout(800)
        view = pg.evaluate("""() => {
          const s = document.getElementById('sheet');
          if (!s) return { open:false };
          const t = (s.innerText || '').replace(/\\s+/g, ' ');
          return { open: true, text: t.slice(0, 600),
                   facts: s.querySelectorAll('.coachview__facts dt').length,
                   sample: t.indexOf('예시') >= 0, career: t.indexOf('7년 · B조 리그 3회') >= 0,
                   award: t.indexOf('시 대회 3위') >= 0, demo: t.indexOf('체험 모드예요') >= 0,
                   reason: t.indexOf('초보 스매시를 봐드릴 수 있어요') >= 0 };
        }""")
        check('%d 코치 소개: 경력·수상·피드백 예시' % w,
              view.get('open') and view.get('career') and view.get('award') and view.get('sample')
              and view.get('facts') >= 3, view)
        check('%d 코치 소개: 체험 모드 안내 · 지원 사유는 없음' % w,
              view.get('demo') and not view.get('reason'), view)
        if w == 390:
            pg.screenshot(path=OUT + '/preview-1214-0600-coach.png')
            print('  shot preview-1214-0600-coach.png', flush=True)
        else:
            pg.screenshot(path=OUT + '/preview-1214-0600-coach-320.png')
            print('  shot preview-1214-0600-coach-320.png', flush=True)
        mo3 = overflow(pg, '#sheet *')
        check('%d 코치 소개 시트 가로 넘침 0' % w, mo3['over'] == [], mo3)
        dismiss(pg)
        mo4 = overflow(pg)
        check('%d 코치 화면 가로 넘침 0' % w, mo4['over'] == [] and mo4['scrollW'] <= mo4['clientW'] + 1, mo4)

        # 로그인 상태에서는 같은 시트에 체험 안내가 없다 (390만)
        if w == 390:
            pg.evaluate("""() => {
              localStorage.setItem('bm_auth_v1', JSON.stringify({ kind:'email', email:'hwanbijo@gmail.com', name:'조환비',
                at:new Date().toISOString(), onboardedAt:'2026-11-01 09:00:00',
                profile:{ nick:'조환비', level:'C조', discipline:'복식', region:'서울', club:'나래울', onboardedAt:'2026-11-01 09:00:00' } }));
            }""")
            pg.reload(wait_until='load')
            pg.wait_for_timeout(900)
            pg.evaluate(SEED)          # 로그인 계정의 행 저장소에 같은 자료를 다시 둔다
            pg.reload(wait_until='load')
            pg.wait_for_timeout(1200)
            pg.goto(BASE + '#/coach', wait_until='load')
            pg.wait_for_timeout(1500)
            pg.evaluate("""() => { const b = document.querySelector('[data-coach-view]'); if (b) b.click(); }""")
            pg.wait_for_timeout(700)
            on = pg.evaluate("""() => {
              const s = document.getElementById('sheet');
              const t = s ? (s.innerText || '').replace(/\\s+/g, ' ') : '';
              const v = document.querySelector('[data-view="coach"]');
              return { text: t.slice(0, 300), demo: t.indexOf('체험 모드예요') >= 0,
                       need: t.indexOf('로그인 필요') >= 0,
                       locked: v ? v.querySelectorAll('.coachlock').length : -1,
                       ask: v ? v.querySelectorAll('[data-coach-ask]:not([disabled])').length : -1,
                       goLog: v ? v.querySelectorAll('[data-act="go-log"]').length : -1 };
            }""")
            check('390 로그인: 코치 소개는 그대로 · 체험 안내 없음',
                  on['text'] != '' and not on['demo'] and not on['need'] and on['locked'] == 0 and on['ask'] == 1, on)
            check('390 로그인: [오늘 일지 남기기] 한 곳', on['goLog'] == 1, on)
            dismiss(pg)

            # 저장한 일지가 하나도 없을 때 — 빈 자리 대신 안내 (390)
            pg.evaluate("""() => {
              const BM = window.BM;
              const sess = BM.auth.session();
              const rowsKey = BM.auth.rowsKeyFor(sess);
              const rows = JSON.parse(localStorage.getItem(rowsKey) || '[]')
                .filter(r => r[BM.domain.COL['유형']] !== '기록');
              localStorage.setItem(rowsKey, JSON.stringify(rows));
            }""")
            pg.reload(wait_until='load')
            pg.wait_for_timeout(1200)
            pg.goto(BASE + '#/community', wait_until='load')
            pg.wait_for_timeout(1400)
            pg.evaluate("() => { const b = document.querySelector('[data-topicpick-toggle]'); if (b) b.click(); }")
            pg.wait_for_timeout(400)
            pg.evaluate("""() => {
              const b = Array.from(document.querySelectorAll('[data-topicpick] [data-topic]'))
                .find(x => x.getAttribute('data-topic') === '일지');
              if (b) b.click();
            }""")
            pg.wait_for_timeout(700)
            none = pg.evaluate("""() => {
              const log = document.querySelector('[data-logfill]');
              return { text: log ? (log.innerText || '').replace(/\\s+/g, ' ') : '',
                       hidden: log ? log.hidden : null,
                       buttons: document.querySelectorAll('[data-act="fill-recent-log"]').length };
            }""")
            check('390 일지 없음: 빈 자리 대신 안내',
                  none['buttons'] == 0 and not none['hidden'] and '불러올 수 있어요' in none['text'], none)

    browser.close()

print('\n결과: %d/%d 통과' % (sum(1 for c in checks if c['ok']), len(checks)))
print('콘솔 오류: %s / 페이지 예외: %s' % (console_errors, page_errors))
with open(OUT + '/verify-1214-0600.json', 'w') as f:
    json.dump({'checks': checks, 'console': console_errors, 'page': page_errors}, f, ensure_ascii=False, indent=1)
print('저장: downloads/verify-1214-0600.json')
