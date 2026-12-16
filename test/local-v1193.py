"""bm-v1.193.0 로컬 점검 — 12/16 아침 동호인 사용성 점검 3건 + 승우 님 bm-v1.192.0 보존 + 버전

 ① 일지 & AI › 첫 화면 요약 — '최근 2주' 숫자에 '회' 단위
 ② 일지 & AI › 초보자 4주 루틴 [오늘 일지 바로 쓰기] — 누르면 이번 주 체크한 항목과
    예상 시간이 오늘 일지 메모·운동 시간 칸에 채워지고 그 자리로 건너간다
 ③ 코트 점수판 › 11점제 — 15점 상한(14:14에서 15점 선취), 안내 문구도 맞춤

④ bm-v1.192.0 보존 — BM.myLogic · '내 라켓 파츠 N/99 보유' 한 줄 · 코발트 타월 그립 · 99품목 SQL
⑤ 버전 — sw.js bm-v1.193.0 · app/push v1.193.0 · 3D REV 1.193.0 · styles.css?v=20261216-4 · TWA 1.193.0(189)

390×844 · 320×568 각각: 콘솔 오류 0 · 가로 넘침 0 · 캡처 6장
  downloads/local-1216-193-summary.png    ① 최근 2주 '3회'
  downloads/local-1216-193-routine.png     ② 채워진 메모(루틴 한 줄)
  downloads/local-1216-193-scoreboard.png  ③ 11점제 14:14 · 듀스 · 15점에서 끝
  (보조) local-1216-193-routine-card.png 루틴 카드 / -routine-fill.png 운동 시간 10분 /
        -scoreboard-end.png 15:14 세트 종료

실행:
  LD_LIBRARY_PATH=/workspace/.libs/root/usr/lib/x86_64-linux-gnu python3 test/local-v1193.py
"""
import http.server
import json
import os
import socketserver
import threading
from functools import partial

from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PORT = 8993
BASE = 'http://127.0.0.1:%d/index.html' % PORT
OUT = '/workspace/downloads'
os.makedirs(OUT, exist_ok=True)


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a, **k):
        pass


handler = partial(Quiet, directory=ROOT)
socketserver.TCPServer.allow_reuse_address = True
httpd = socketserver.TCPServer(('127.0.0.1', PORT), handler)
threading.Thread(target=httpd.serve_forever, daemon=True).start()

AUTH = r"""
() => {
  localStorage.clear(); sessionStorage.clear();
  localStorage.setItem('bm_backend_v1', JSON.stringify('local'));
  localStorage.setItem('bm_auth_v1', JSON.stringify({ kind:'guest', guest:true, name:'조환비',
    at:new Date().toISOString(), onboardedAt:'2026-11-01 09:00:00',
    profile:{ nick:'조환비', level:'초심', discipline:'복식', region:'서울', club:'나래울', onboardedAt:'2026-11-01 09:00:00' } }));
  localStorage.setItem('bm_seen_v1', JSON.stringify(true));
  return true;
}
"""

# 최근 2주 안에 일지 3건(오늘·2일 전·5일 전) + 루틴 체크 2개(1주차)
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
  const stamp = (off, h, m) => ymd(off) + ' ' + p2(h) + ':' + p2(m || 0) + ':00';
  const rows = [];
  rows.push(D.toRow({ id:'pf_me', type:'프로필', createdAt: stamp(-40, 9, 0), nick:'조환비', userKey: meKey,
    level:'초심', discipline:'복식', region:'서울', club:'나래울', theme:{ theme:'th_def', avatar:'🏸' },
    gear:{ racket:'아스트록스 88D', tension:26, strungAt: ymd(-1), cycleDays: 60 } }));
  [0, 2, 5].forEach((off, i) => {
    rows.push(D.toRow({ id:'rec_' + off, type:'기록', createdAt: stamp(-off, 20, 10), date: ymd(-off),
      userKey: meKey, nick:'조환비', cond: 6 + (i % 2), intensity: 6, minutes: 40,
      done: ['스트록'], weakness: ['풋워크'], games: [], pain: [], note: '가볍게 랠리 위주로' }));
  });
  localStorage.setItem(rowsKey, JSON.stringify(rows));
  /* 루틴 체크 상태 — 1주차 두 개(라켓 그립 5분 · 준비 자세 5분) = 예상 10분 */
  const scope = String(meKey || 'guest').toLowerCase();
  localStorage.setItem('bm_routine_v1::' + scope, JSON.stringify({ w1_grip: true, w1_ready: true }));
  localStorage.setItem('bm_routine_pref_v1::' + scope, JSON.stringify(true));
  return rows.length;
}
"""

checks = []
console_errors = []
page_errors = []
bad_hosts = ('supabase.co', 'jsdelivr', 'tile.openstreetmap', 'fonts.g', 'google-analytics',
             'googletag', 'pagead2', 'doubleclick', 'accounts.google.com', 'gstatic.com')


def check(name, ok, detail=''):
    checks.append({'name': name, 'ok': bool(ok), 'detail': str(detail)[:600]})
    print(('  OK   ' if ok else '  FAIL ') + name + ((' / ' + str(detail)[:280]) if detail else ''), flush=True)


def overflow(pg):
    return pg.evaluate("""() => {
      const de = document.documentElement;
      const inScroller = el => {
        for (let n = el.parentElement; n && n !== document.documentElement; n = n.parentElement) {
          const cs = getComputedStyle(n);
          if (cs.overflowX === 'hidden' || cs.overflowX === 'clip') return true;
          if ((cs.overflowX === 'auto' || cs.overflowX === 'scroll') && n.scrollWidth > n.clientWidth + 1) return true;
        }
        return false;
      };
      const over = Array.from(document.querySelectorAll('body *'))
        .filter(el => { const r = el.getBoundingClientRect();
          return r.width > 0 && (r.right > window.innerWidth + 1 || r.left < -1) && !inScroller(el); })
        .slice(0, 6).map(el => (String(el.className) || el.tagName) + ':' + Math.round(el.getBoundingClientRect().right));
      return { scrollW: de.scrollWidth, clientW: de.clientWidth, over: over, innerW: window.innerWidth };
    }""")


with sync_playwright() as p:
    browser = p.chromium.launch(args=['--enable-unsafe-swiftshader'])
    for (w, h) in [(390, 844), (320, 568)]:
        print('\n===== %dx%d =====' % (w, h), flush=True)
        ctx = browser.new_context(viewport={'width': w, 'height': h}, device_scale_factor=2,
                                  is_mobile=True, has_touch=True, locale='ko-KR',
                                  service_workers='block')
        # 바깥 요청은 끊지 않고 빈 응답으로 돌려 콘솔에 'Failed to load resource'가 남지 않게 합니다
        ctx.route('**/*', lambda r: r.fulfill(status=204, body='') if any(x in r.request.url for x in bad_hosts) else r.continue_())
        pg = ctx.new_page()
        pg.on('console', lambda m: console_errors.append('%dx%d console.error: %s' % (w, h, m.text)) if m.type == 'error' else None)
        pg.on('pageerror', lambda e: page_errors.append('%dx%d pageerror: %s' % (w, h, e)))

        pg.goto(BASE, wait_until='load')
        pg.evaluate(AUTH)
        pg.reload(wait_until='load')
        pg.wait_for_timeout(300)
        pg.evaluate(SEED)
        pg.reload(wait_until='load')
        pg.wait_for_function('() => window.BM && BM.app && BM.app.ctx', timeout=25000)
        pg.evaluate("() => { location.hash = '#/log'; }")
        pg.wait_for_timeout(1600)

        # ================= ① 최근 2주 '회' 단위 =================
        hero = pg.evaluate(r"""() => {
          const box = document.querySelector('.card--hero');
          if (!box) return { found: false };
          const strong = box.querySelector('.hero__stat strong');
          const unit = strong ? strong.querySelector('i') : null;
          const strip = box.querySelector('.stat-strip');
          return {
            found: true,
            stat: strong ? strong.innerText.replace(/\s+/g, '') : '',
            label: box.querySelector('.hero__stat span') ? box.querySelector('.hero__stat span').innerText.trim() : '',
            unitText: unit ? unit.textContent : '',
            unitSize: unit ? parseFloat(getComputedStyle(unit).fontSize) : -1,
            numSize: strong ? parseFloat(getComputedStyle(strong).fontSize) : -1,
            strip: strip ? strip.innerText.replace(/\s+/g, ' ').trim() : ''
          };
        }""")
        print(json.dumps(hero, ensure_ascii=False), flush=True)
        check('① 최근 2주 숫자에 회 단위', hero.get('found') and hero.get('unitText') == '회' and hero.get('stat', '').endswith('회'), hero)
        check('① 칸 이름·옆 칸(승률·이번 달)은 그대로', hero.get('label') == '최근 2주'
              and '승률' in (hero.get('strip') or '') and '이번 달' in (hero.get('strip') or '') and '분' in (hero.get('strip') or ''), hero.get('strip'))
        check('① 회 글자는 숫자보다 작다', 0 < hero.get('unitSize', 0) < hero.get('numSize', 0), {'unit': hero.get('unitSize'), 'num': hero.get('numSize')})
        ov = overflow(pg)
        check('① 가로 넘침 0', ov['over'] == [] and ov['scrollW'] <= ov['clientW'] + 1, ov)
        if w == 390:
            pg.evaluate("""() => {
              const hdr = document.querySelector('header.hdr');
              const hh = hdr ? Math.round(hdr.getBoundingClientRect().height) : 60;
              const c = document.querySelector('.card--hero');
              if (!c) return;
              const top = c.getBoundingClientRect().top + window.scrollY;
              window.scrollTo(0, Math.max(0, top - hh - 6));
            }""")
            pg.wait_for_timeout(500)
            pg.screenshot(path=OUT + '/local-1216-193-summary.png')
            print('  shot local-1216-193-summary.png', flush=True)

        # ================= ② 루틴 → 오늘 일지 채우기 =================
        rtn = pg.evaluate(r"""() => {
          const d = document.querySelector('details[data-rtn]');
          if (d) { d.open = true; }
          const card = document.querySelector('.card--rtn');
          const btn = card ? card.querySelector('[data-act="jump-log"]') : null;
          const checked = Array.from(document.querySelectorAll('[data-rtn-item]')).filter(c => c.checked)
            .map(c => c.getAttribute('data-rtn-item'));
          return { open: !!(d && d.open), btn: btn ? btn.innerText.replace(/\s+/g, ' ').trim() : '', checked: checked };
        }""")
        print(json.dumps(rtn, ensure_ascii=False), flush=True)
        check('② 루틴 카드를 펼치면 [오늘 일지 바로 쓰기]가 있다', rtn.get('open') and '오늘 일지 바로 쓰기' in (rtn.get('btn') or ''), rtn)
        check('② 1주차 두 항목이 체크되어 있다', rtn.get('checked') == ['w1_grip', 'w1_ready'], rtn.get('checked'))
        pg.evaluate("""() => {
          const hdr = document.querySelector('header.hdr');
          const hh = hdr ? Math.round(hdr.getBoundingClientRect().height) : 60;
          const c = document.querySelector('.card--rtn');
          if (!c) return;
          const top = c.getBoundingClientRect().top + window.scrollY;
          window.scrollTo(0, Math.max(0, top - hh - 6));
        }""")
        pg.wait_for_timeout(500)
        if w == 390:
            pg.screenshot(path=OUT + '/local-1216-193-routine-card.png')
            print('  shot local-1216-193-routine-card.png', flush=True)

        before = pg.evaluate(r"""() => {
          const note = document.querySelector('[data-field="note"]');
          const min = document.querySelector('[data-field="minutes"]');
          const f = document.querySelector('[data-form="log"]');
          return { note: note ? note.value : null, minutes: min ? min.value : null,
                   formTop: f ? Math.round(f.getBoundingClientRect().top) : null };
        }""")
        print('before: ' + json.dumps(before, ensure_ascii=False), flush=True)
        check('② 누르기 전에는 메모·운동 시간이 비어 있다', before.get('note') == '' and before.get('minutes') == '', before)

        pg.click('.card--rtn [data-act="jump-log"]')
        pg.wait_for_timeout(900)

        after = pg.evaluate(r"""() => {
          const note = document.querySelector('[data-field="note"]');
          const min = document.querySelector('[data-field="minutes"]');
          const f = document.querySelector('[data-form="log"]');
          const toast = document.querySelector('.toast');
          return { note: note ? note.value : null, minutes: min ? min.value : null,
                   formTop: f ? Math.round(f.getBoundingClientRect().top) : null,
                   jump: f ? f.classList.contains('is-jump') : false,
                   toast: toast ? toast.innerText.replace(/\s+/g, ' ').trim() : '',
                   scrollY: Math.round(window.scrollY) };
        }""")
        print(json.dumps(after, ensure_ascii=False), flush=True)
        check('② 메모에 이번 주 루틴 요약이 채워짐', '초보자 4주 루틴 1주차' in (after.get('note') or '')
              and '라켓 그립 익히기' in (after.get('note') or '') and '(약 10분)' in (after.get('note') or ''), after.get('note'))
        check('② 운동 시간 10분이 채워짐', after.get('minutes') == '10', after.get('minutes'))
        check('② 일지 입력 카드로 건너감(화면 위로)', after.get('formTop') is not None and -8 <= after.get('formTop', 9999) <= 120, after.get('formTop'))
        check('② 채운 뒤 안내 한 줄', '저장만 누르면 돼요' in (after.get('toast') or ''), after.get('toast'))
        ov = overflow(pg)
        check('② 가로 넘침 0', ov['over'] == [] and ov['scrollW'] <= ov['clientW'] + 1, ov)
        if w == 390:
            # ②-a 건너온 자리(운동 시간 10분) + 안내 한 줄
            pg.screenshot(path=OUT + '/local-1216-193-routine-fill.png')
            print('  shot local-1216-193-routine-fill.png', flush=True)
            # ②-b 메모 칸에 채워진 루틴 한 줄 — 일지 카드 아래쪽으로
            pg.evaluate("""() => {
              const n = document.querySelector('[data-field="note"]');
              if (n) n.scrollIntoView({block: 'center'});
            }""")
            pg.wait_for_timeout(450)
            pg.screenshot(path=OUT + '/local-1216-193-routine.png')
            print('  shot local-1216-193-routine.png', flush=True)

        # 두 번 눌러도 같은 줄이 겹치지 않는지 (메모) — 다시 루틴 카드로
        twice = pg.evaluate(r"""() => {
          const d = document.querySelector('details[data-rtn]');
          if (d) d.open = true;
          const b = document.querySelector('.card--rtn [data-act="jump-log"]');
          if (b) b.click();
          return true;
        }""")
        pg.wait_for_timeout(800)
        dup = pg.evaluate(r"""() => {
          const note = document.querySelector('[data-field="note"]');
          const v = note ? note.value : '';
          return { value: v, count: v.split('초보자 4주 루틴').length - 1 };
        }""")
        check('② 다시 눌러도 루틴 줄이 두 번 붙지 않는다', dup.get('count') == 1, dup)

        # ================= ③ 코트 점수판 11점제 15점 상한 =================
        pg.evaluate("() => { const b = document.querySelector('[data-act=\"open-scoreboard\"]'); if (b) b.click(); }")
        pg.wait_for_timeout(900)
        sb_open = pg.evaluate("() => !!document.querySelector('[data-sb]')")
        check('③ 점수판이 열린다', sb_open, '')

        pg.evaluate("""() => {
          const m = document.querySelector('[data-sb-mode-val="11"]');
          if (m) m.click();
        }""")
        pg.wait_for_timeout(600)
        rule11 = pg.evaluate(r"""() => {
          const st = document.querySelector('[data-sb-state]');
          const sub = document.querySelector('[data-sb-sub]');
          const on = document.querySelector('[data-sb-mode-val="11"]');
          return { state: st ? st.innerText.replace(/\s+/g, ' ') : '', sub: sub ? sub.innerText.replace(/\s+/g, ' ') : '',
                   pressed: on ? on.getAttribute('aria-pressed') : '' };
        }""")
        print(json.dumps(rule11, ensure_ascii=False), flush=True)
        check('③ 11점제를 고르면 안내에 최대 15점', '11점제 · 2점 차 · 최대 15점' in (rule11.get('state') or ''), rule11)
        check('③ 헤더 아랫줄도 11점제', '11점제' in (rule11.get('sub') or ''), rule11.get('sub'))

        # 14:14까지 (양쪽 14점) — 누르는 방식으로
        pg.evaluate("""() => {
          for (let i = 0; i < 14; i++) {
            const a = document.querySelector('[data-sb-point="a"]'); if (a) a.click();
            const b = document.querySelector('[data-sb-point="b"]'); if (b) b.click();
          }
        }""")
        pg.wait_for_timeout(900)
        deuce = pg.evaluate(r"""() => {
          const st = document.querySelector('[data-sb-state]');
          const nums = Array.from(document.querySelectorAll('[data-sb-num]')).map(n => n.textContent);
          const foot = document.querySelector('[data-sb-foot]');
          return { state: st ? st.innerText.replace(/\s+/g, ' ') : '', cls: st ? st.className : '',
                   nums: nums, foot: foot ? foot.innerText.replace(/\s+/g, ' ').trim() : '' };
        }""")
        print(json.dumps(deuce, ensure_ascii=False), flush=True)
        check('③ 14:14는 아직 안 끝나고 듀스 안내에 15점 상한', '14' in deuce.get('nums', []) and '15점에서 끝' in (deuce.get('state') or ''), deuce)
        check('③ 14:14에서 세트가 끝나지 않았다', '세트 종료' not in (deuce.get('state') or ''), deuce.get('state'))
        ov = overflow(pg)
        check('③ 가로 넘침 0', ov['over'] == [] and ov['scrollW'] <= ov['clientW'] + 1, ov)
        if w == 390:
            pg.screenshot(path=OUT + '/local-1216-193-scoreboard.png')
            print('  shot local-1216-193-scoreboard.png', flush=True)

        pg.evaluate("""() => { const a = document.querySelector('[data-sb-point="a"]'); if (a) a.click(); }""")
        pg.wait_for_timeout(800)
        over = pg.evaluate(r"""() => {
          const st = document.querySelector('[data-sb-state]');
          const nums = Array.from(document.querySelectorAll('[data-sb-num]')).map(n => n.textContent);
          const foot = document.querySelector('[data-sb-foot]');
          return { state: st ? st.innerText.replace(/\s+/g, ' ') : '', nums: nums,
                   foot: foot ? foot.innerText.replace(/\s+/g, ' ').trim() : '' };
        }""")
        print(json.dumps(over, ensure_ascii=False), flush=True)
        check('③ 15:14에서 세트 종료(승)', '세트 종료' in (over.get('state') or '') and '승' in (over.get('state') or ''), over.get('state'))
        if w == 390:
            pg.screenshot(path=OUT + '/local-1216-193-scoreboard-end.png')
            print('  shot local-1216-193-scoreboard-end.png', flush=True)

        # 선취로 바꾸면 상한 없이 11점에서 끝나는지 (옵션 유지) — 세트를 비우고 규칙만 바꿔 봅니다
        pg.evaluate("""() => {
          const rs = document.querySelector('[data-sb-reset]'); if (rs) rs.click();
        }""")
        pg.wait_for_timeout(500)
        pg.evaluate("""() => {
          const r = document.querySelector('[data-sb-rule-val="sudden"]'); if (r) r.click();
        }""")
        pg.wait_for_timeout(700)
        sud = pg.evaluate(r"""() => {
          const st = document.querySelector('[data-sb-state]');
          const on = document.querySelector('[data-sb-rule-val="sudden"]');
          return { state: st ? st.innerText.replace(/\s+/g, ' ') : '', pressed: on ? on.getAttribute('aria-pressed') : '' };
        }""")
        print(json.dumps(sud, ensure_ascii=False), flush=True)
        check('③ 선취(듀스 없음) 옵션은 그대로 동작', sud.get('pressed') == 'true' and '선취(듀스 없음) · 11점 먼저' in (sud.get('state') or ''), sud)
        pg.evaluate("""() => {
          for (let i = 0; i < 11; i++) { const a = document.querySelector('[data-sb-point=\"a\"]'); if (a) a.click(); }
          const b = document.querySelector('[data-sb-point=\"b\"]'); if (b) b.click();
        }""")
        pg.wait_for_timeout(700)
        sud2 = pg.evaluate(r"""() => {
          const st = document.querySelector('[data-sb-state]');
          return { state: st ? st.innerText.replace(/\s+/g, ' ') : '' };
        }""")
        check('③ 선취는 11점에서 바로 세트 종료(상한 없음)', '세트 종료' in (sud2.get('state') or ''), sud2)

        pg.evaluate("""() => { const x = document.querySelector('.sb__x, [data-sb-close], [aria-label="점수판 닫기"]'); if (x) x.click(); }""")
        pg.wait_for_timeout(400)
        # ========== ④ bm-v1.192.0 보존 (승우 님 MY 역할 분리 · 코발트 타월) ==========
        pg.evaluate("() => { location.hash = '#/my'; }")
        pg.wait_for_timeout(1400)
        my = pg.evaluate(r"""() => {
          const col = document.querySelector('[data-racket-col]');
          const heart = document.querySelector('[data-region="heart"]');
          const cbox = col ? (() => { const r = col.getBoundingClientRect(); return { l: Math.round(r.left), r: Math.round(r.right) }; })() : null;
          return {
            logic: typeof BM.myLogic,
            logicKeys: BM.myLogic ? Object.keys(BM.myLogic).length : 0,
            game: !!document.querySelector('[data-act="play3d"]'),
            gear: !!document.querySelector('[data-region="gear"]'),
            col: col ? col.textContent.replace(/\s+/g, ' ').trim() : null,
            colBox: cbox,
            heart: !!heart
          };
        }""")
        print('my: ' + json.dumps(my, ensure_ascii=False), flush=True)
        check('192 보존: js/my-logic.js 가 BM.myLogic 로 실린다', my.get('logic') == 'object' and my.get('logicKeys', 0) >= 6, my.get('logicKeys'))
        check('192 보존: MY 게임 입구 아래 라켓 파츠 N/99 한 줄', my.get('game') and my.get('gear') and '/99' in (my.get('col') or ''), my.get('col'))
        check('192 보존: 라켓 줄이 화면 밖으로 넘치지 않는다', my.get('colBox') and my.get('colBox')['l'] >= 0 and my.get('colBox')['r'] <= w, my.get('colBox'))
        ov = overflow(pg)
        check('192 보존: MY 화면 가로 넘침 0', ov['over'] == [] and ov['scrollW'] <= ov['clientW'] + 1, ov)
        if w == 390:
            pg.screenshot(path=OUT + '/local-1216-193-my.png')
            print('  shot local-1216-193-my.png', flush=True)

        pg.evaluate("() => { BM.racketcustom.openSheet(BM.app.ctx); }")
        pg.wait_for_timeout(2200)
        pg.evaluate("""() => { const t = document.querySelector('[data-rk-slot="grip"]'); if (t) t.click(); }""")
        pg.wait_for_timeout(600)
        cb = pg.evaluate(r"""() => {
          const grp = document.querySelector('[data-rk-group="grip"]');
          const chip = grp ? grp.querySelector('[data-rk-id="cobalt_towel"]') : null;
          const svg = BM.racketcustom.svg(BM.racketcustom.normalizeCustom({ grip: 'cobalt_towel', unlocked: ['grip:cobalt_towel'] }));
          return { chip: !!chip, groupOn: grp ? !grp.hidden : false,
                   label: chip ? chip.getAttribute('aria-label') : null,
                   cobalt: svg.indexOf('2356b8') >= 0 };
        }""")
        print('cobalt: ' + json.dumps(cb, ensure_ascii=False), flush=True)
        check('192 보존: 그립 탭(열림)에 코발트 타월 칩이 있다', cb.get('chip') and cb.get('groupOn'), {'group': cb.get('groupOn'), 'label': cb.get('label')})
        check('192 보존: 2D 미니 라켓이 코발트(#2356b8)로 그려진다', cb.get('cobalt'), cb.get('cobalt'))
        if w == 390:
            pg.screenshot(path=OUT + '/local-1216-193-racket-cobalt.png')
            print('  shot local-1216-193-racket-cobalt.png', flush=True)
        pg.evaluate("() => BM.ui.closeSheet()")
        pg.wait_for_timeout(500)

        # ================= ⑤ 버전·캐시 키 =================
        ver = pg.evaluate(r"""async () => {
          const sw = await (await fetch('sw.js?x=1')).text();
          const idx = await (await fetch('index.html?x=1')).text();
          const push = await (await fetch('js/push.js?x=1')).text();
          const r3 = await (await fetch('js/racket3d.js?x=1')).text();
          const twa = await (await fetch('twa-manifest.json?x=1')).json();
          const hdr = await (await fetch('supabase/heart-rpc-v1.192-all.sql?x=1')).text();
          const keys = idx.match(/styles\.css\?v=[0-9-]+/g) || [];
          return {
            sw: (sw.match(/var VERSION = '([^']+)'/) || [])[1],
            app: BM.app.version,
            push: (push.match(/version: '([^']+)'/) || [])[1],
            rev: (r3.match(/var REV = '([^']+)'/) || [])[1],
            styles: keys,
            twaName: twa.appVersionName, twaVer: twa.appVersion, twaCode: twa.appVersionCode,
            sql: hdr.length, sqlItems: (hdr.match(/when '[a-z:0-9_]+'/g) || []).length, sqlCobalt: hdr.indexOf('cobalt_towel') > 0,
            logicFirst: idx.indexOf('js/my-logic.js') > 0 && idx.indexOf('js/my-logic.js') < idx.indexOf('js/views/my.js')
          };
        }""")
        print('ver: ' + json.dumps(ver, ensure_ascii=False), flush=True)
        check('⑤ sw.js VERSION = bm-v1.193.0', ver.get('sw') == 'bm-v1.193.0', ver.get('sw'))
        check('⑤ 앱 버전 = v1.193.0', ver.get('app') == 'v1.193.0', ver.get('app'))
        check('⑤ push · 3D REV = 1.193.0', ver.get('push') == 'v1.193.0' and ver.get('rev') == '1.193.0', {'push': ver.get('push'), 'rev': ver.get('rev')})
        check('⑤ styles.css?v=20261216-4', ver.get('styles') == ['styles.css?v=20261216-4'], ver.get('styles'))
        check('⑤ TWA 1.193.0 (code 189)', ver.get('twaName') == '1.193.0' and ver.get('twaVer') == '1.193.0' and ver.get('twaCode') == 189, {'name': ver.get('twaName'), 'code': ver.get('twaCode')})
        check('192 보존: supabase/heart-rpc-v1.192-all.sql — 99품목 가격표·코발트 타월 그대로', ver.get('sql', 0) > 10000 and ver.get('sqlItems', 0) >= 99 and ver.get('sqlCobalt'), {'bytes': ver.get('sql'), 'items': ver.get('sqlItems'), 'cobalt': ver.get('sqlCobalt')})
        check('192 보존: js/my-logic.js 가 js/views/my.js 보다 먼저 실린다', ver.get('logicFirst'), ver.get('logicFirst'))

        ctx.close()

    browser.close()

print('\n===== 결과 =====', flush=True)
failed = [c for c in checks if not c['ok']]
print('%d/%d OK · 실패 %d' % (len(checks) - len(failed), len(checks), len(failed)), flush=True)
print('console errors: %d' % len(console_errors), flush=True)
for e in console_errors[:10]:
    print('  ' + e, flush=True)
print('page errors: %d' % len(page_errors), flush=True)
for e in page_errors[:10]:
    print('  ' + e, flush=True)
json.dump({'checks': checks, 'console_errors': console_errors, 'page_errors': page_errors},
          open('/workspace/local-1216-193-report.json', 'w'), ensure_ascii=False, indent=1)
