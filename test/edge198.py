"""bm-v1.198.0 — 되짚어 보는 예외·경계 점검 (화면당 한 번씩, 320·390)

  ① 빈 일지 저장 막힘  ② 수정 저장은 새 줄을 만들지 않고 그 줄만 고침
  ③ 점수판 → 오늘 일지에 넣기  ④ 지난 운동 그대로 채우기
  ⑤ 커뮤니티 빈 글 막힘  ⑥ 채팅 빈 메시지 막힘  ⑦ 매칭 한마디 60자 제한
  ⑧ 출석 두 번(하루 1회 안내)  ⑨ 새 요청 편지지가 입력 중에는 뜨지 않음(이번 수정)
"""
import json
import os
import sys

from playwright.sync_api import sync_playwright

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bm198

OUT = bm198.OUT
BASE = 'http://127.0.0.1:8999/index.html'
httpd = bm198.serve(8999)

checks, console_errors, page_errors = [], [], []


def check(name, ok, detail=''):
    checks.append({'name': name, 'ok': bool(ok), 'detail': str(detail)[:400]})
    print(('  OK   ' if ok else '  FAIL ') + name + (' / ' + str(detail)[:200] if not ok else ''), flush=True)


def vclick(pg, sel):
    return bool(pg.evaluate("""(sel) => {
      const el = Array.from(document.querySelectorAll(sel))
        .find(e => { const r = e.getBoundingClientRect(); return r.height > 0 && r.width > 0; });
      if (!el) return false;
      el.scrollIntoView({ block: 'center' });
      el.click();
      return true;
    }""", sel))


def toast(pg):
    return pg.evaluate("() => { const t = document.getElementById('toast'); return t ? t.innerText.trim() : ''; }")


with sync_playwright() as p:
    browser = p.chromium.launch(args=['--enable-unsafe-swiftshader'])
    for (w, h) in [(390, 844), (320, 568)]:
        print('\n===== %dx%d =====' % (w, h), flush=True)
        ctx = browser.new_context(viewport={'width': w, 'height': h}, device_scale_factor=2,
                                  is_mobile=True, has_touch=True, locale='ko-KR', accept_downloads=True)
        ctx.route('**/*', lambda r: r.abort() if any(x in r.request.url for x in bm198.BLOCK) else r.continue_())
        pg = ctx.new_page()
        pg.on('console', lambda m: console_errors.append('%dx%d %s' % (w, h, m.text[:180]))
              if m.type == 'error' and 'ERR_FAILED' not in m.text else None)
        pg.on('pageerror', lambda e: page_errors.append('%dx%d %s' % (w, h, str(e)[:300])))
        bm198.boot(pg, BASE)
        pg.wait_for_timeout(2600)
        pg.evaluate("() => { if (BM.letterFly && BM.letterFly.isOpen()) BM.letterFly.close(); }")
        pg.wait_for_timeout(300)

        # ① 빈 일지 저장
        pg.evaluate("() => BM.app.ctx.actions.setTab('log')")
        pg.wait_for_timeout(900)
        n0 = pg.evaluate("() => BM.app.ctx.store.state.data.records.length")
        vclick(pg, '[data-act="save-log"]')
        pg.wait_for_timeout(900)
        n1 = pg.evaluate("() => BM.app.ctx.store.state.data.records.length")
        guard = pg.evaluate("""() => {
          const bad = document.querySelector('[data-log-bad]');
          const form = document.querySelector('[data-form=\"log\"]');
          return { bad: bad ? bad.innerText.trim() : '', form: form ? form.innerText.slice(-80) : '' };
        }""")
        check('%d 빈 일지 저장 막힘' % w,
              n1 == n0 and (guard['bad'] != '' or toast(pg) != '' or '골라' in guard['form']),
              {'n0': n0, 'n1': n1, 'guard': guard, 'toast': toast(pg)})

        # ② 수정 저장 — 새 줄 없이 그 줄만
        rid = pg.evaluate("() => BM.app.ctx.store.state.data.records[0].id")
        before = pg.evaluate("(id) => BM.app.ctx.store.state.data.records.find(r => r.id === id).minutes", rid)
        pg.evaluate("""(id) => {
          const row = document.querySelector('[data-record="' + id + '"]');
          if (row) { row.scrollIntoView({ block: 'center' }); row.click(); }
        }""", rid)
        pg.wait_for_timeout(700)
        vclick(pg, '#sheet [data-act="edit-log"]')
        pg.wait_for_timeout(900)
        pg.evaluate("""() => {
          const el = document.querySelector('[data-field="minutes"]');
          if (el) { el.value = '88'; el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); }
        }""")
        pg.wait_for_timeout(300)
        vclick(pg, '[data-act="save-log"]')
        pg.wait_for_timeout(1300)
        after = pg.evaluate("""(id) => {
          const st = BM.app.ctx.store.state;
          const rec = st.data.records.find(r => r.id === id);
          return { n: st.data.records.length, mins: rec ? rec.minutes : null, editId: st.ui.editLogId || '' };
        }""", rid)
        check('%d 수정 저장(새 줄 없이 갱신)' % w,
              after['n'] == n1 and after['mins'] == 88 and after['editId'] == '',
              {'before': before, 'after': after, 'n1': n1})

        # ③ 점수판 → 오늘 일지에 넣기
        vclick(pg, '[data-act="open-scoreboard"]')
        pg.wait_for_timeout(900)
        pg.evaluate("""() => {
          const b = Array.from(document.querySelectorAll('[data-sb-point]')).find(x => x.getBoundingClientRect().height > 0);
          if (b) b.click();
        }""")
        pg.wait_for_timeout(600)
        # 21점까지 눌러 세트를 끝냅니다
        for _ in range(21):
            pg.evaluate("""() => {
              const b = Array.from(document.querySelectorAll('[data-sb-point]')).find(x => x.getBoundingClientRect().height > 0);
              if (b) b.click();
            }""")
        pg.wait_for_timeout(900)
        put = vclick(pg, '[data-sb-save]')
        pg.wait_for_timeout(1200)
        games = pg.evaluate("() => (BM.app.ctx.store.state.drafts.log.games || []).length")
        check('%d 점수판 → 일지에 넣기' % w, put and games >= 1, {'put': put, 'games': games, 'toast': toast(pg)})
        pg.evaluate("() => BM.ui.closeSheet && BM.ui.closeSheet()")
        pg.wait_for_timeout(400)

        # ④ 지난 운동 그대로 채우기
        pg.evaluate("() => BM.app.ctx.actions.setDraft({ cond: null, intensity: null, minutes: null, done: [], weakness: [], games: [] })")
        pg.wait_for_timeout(400)
        vclick(pg, '[data-act="quick-fill"]')
        pg.wait_for_timeout(900)
        d = pg.evaluate("() => { const d = BM.app.ctx.store.state.drafts.log; return { cond: d.cond, min: d.minutes, done: d.done.length }; }")
        check('%d 지난 운동 그대로 채우기' % w, d['cond'] is not None or d['min'], d)

        # ⑤ 커뮤니티 빈 글
        pg.evaluate("() => BM.app.ctx.actions.setTab('community')")
        pg.wait_for_timeout(800)
        p0 = pg.evaluate("() => BM.app.ctx.store.state.data.posts.length")
        vclick(pg, '[data-act="post"]')
        pg.wait_for_timeout(800)
        p1 = pg.evaluate("() => BM.app.ctx.store.state.data.posts.length")
        check('%d 커뮤니티 빈 글 막힘' % w, p1 == p0, {'p0': p0, 'p1': p1, 'toast': toast(pg)})

        # ⑥ 채팅 빈 메시지
        pg.evaluate("() => BM.app.ctx.actions.setTab('matching')")
        pg.wait_for_timeout(800)
        vclick(pg, '[data-match-tab="chat"]')
        pg.wait_for_timeout(700)
        vclick(pg, '#main li[data-open-chat]')
        pg.wait_for_timeout(800)
        c0 = pg.evaluate("() => BM.app.ctx.store.state.rows.filter(r => r[1] === '매칭채팅').length")
        vclick(pg, '.btn--send')
        pg.wait_for_timeout(700)
        c1 = pg.evaluate("() => BM.app.ctx.store.state.rows.filter(r => r[1] === '매칭채팅').length")
        check('%d 채팅 빈 메시지 막힘' % w, c1 == c0, {'c0': c0, 'c1': c1})
        pg.evaluate("() => { if (BM.app.ctx.store.state.ui.chatOpen) BM.app.ctx.actions.closeChats(); }")
        pg.wait_for_timeout(500)

        # ⑦ 매칭 한마디 60자 제한
        pg.evaluate("() => { const b = document.querySelector('[data-match-tab=\"find\"]'); if (b) b.click(); }")
        pg.wait_for_timeout(700)
        vclick(pg, '[data-act="show-all"]')
        pg.wait_for_timeout(700)
        vclick(pg, '[data-open-profile="u_yer198"]')
        pg.wait_for_timeout(800)
        limit = pg.evaluate("""() => {
          const i = document.querySelector('#sheet [data-note]');
          if (!i) return { has: false };
          i.focus(); i.value = '가'.repeat(61);
          i.dispatchEvent(new Event('input', { bubbles: true }));
          const btn = document.querySelector('#sheet [data-send-request]');
          return { has: true, max: i.getAttribute('maxlength'), disabled: btn ? btn.disabled : null };
        }""")
        check('%d 매칭 한마디 60자 제한' % w,
              limit.get('has') and (limit.get('disabled') is True or str(limit.get('max')) == '60'), limit)
        pg.evaluate("() => BM.ui.closeSheet && BM.ui.closeSheet()")
        pg.wait_for_timeout(400)

        # ⑧ 출석 두 번
        pg.evaluate("() => BM.app.ctx.actions.setTab('my')")
        pg.wait_for_timeout(800)
        h0 = pg.evaluate("() => BM.app.ctx.store.state.data.hearts.balance")
        vclick(pg, '[data-act="checkin"]')
        pg.wait_for_timeout(900)
        h1 = pg.evaluate("() => BM.app.ctx.store.state.data.hearts.balance")
        t1 = toast(pg)
        vclick(pg, '[data-act="checkin"]')
        pg.wait_for_timeout(900)
        h2 = pg.evaluate("() => BM.app.ctx.store.state.data.hearts.balance")
        t2 = toast(pg)
        check('%d 출석은 하루 1회' % w, h1 == h0 + 1 and h2 == h1, {'h': [h0, h1, h2], 't1': t1, 't2': t2})

        # ⑨ 입력 중에는 새 요청 편지지가 뜨지 않는다 (bm-v1.198.0)
        pg.evaluate("() => BM.app.ctx.actions.setTab('community')")
        pg.wait_for_timeout(800)
        res = pg.evaluate("""() => {
          const ta = document.querySelector('[data-composer]') || document.querySelector('textarea');
          const before = BM.letterFly.isOpen();
          let want = null;
          if (ta) {
            ta.focus();
            const r = BM.letterFly.maybeShow(BM.app.ctx, { force: true });
            want = { reason: (r && r.reason) || 'shown', open: BM.letterFly.isOpen(), focus: document.activeElement === ta };
            ta.blur();
          }
          return { before: before, want: want };
        }""")
        check('%d 입력 중 편지지 미표시(이번 수정)' % w,
              bool(res['want']) and res['want']['reason'] == 'typing' and not res['want']['open'],
              res)
        pg.evaluate("() => { if (BM.letterFly.isOpen()) BM.letterFly.close(); }")
        ctx.close()
    browser.close()
httpd.shutdown()

print('\n콘솔 %d · 예외 %d' % (len(console_errors), len(page_errors)), flush=True)
for e in console_errors[:5]:
    print('  C', e, flush=True)
for e in page_errors[:5]:
    print('  P', e, flush=True)
okN = sum(1 for c in checks if c['ok'])
print('%d/%d 통과' % (okN, len(checks)), flush=True)
with open(OUT + '/edge198.json', 'w') as f:
    json.dump({'checks': checks, 'console': console_errors, 'pageerrors': page_errors}, f, ensure_ascii=False, indent=1)
raise SystemExit(0 if okN == len(checks) and not console_errors and not page_errors else 1)
