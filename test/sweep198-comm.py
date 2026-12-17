"""bm-v1.198.0 — 커뮤니티 10회 반복 점검 (390×844 · 320×568)

  라운드: 분류 필터 → 정렬 → 하트 → 답글 달기 → 글 쓰기 → 내 글 삭제 → 넘침/겹침
"""
import json
import os
import sys
import time

from playwright.sync_api import sync_playwright

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bm198

OUT = bm198.OUT
BASE = 'http://127.0.0.1:8999/index.html'
ROUNDS = int(os.environ.get('ROUNDS', '10'))
VIEWS = os.environ.get('VIEWS', '390,320').split(',')
httpd = bm198.serve(8999)

JS_CLICK = r"""
(sel) => {
  const els = Array.from(document.querySelectorAll(sel));
  const el = els.find(e => { const r = e.getBoundingClientRect(); return r.height > 0 && r.width > 0; });
  if (!el) return false;
  el.scrollIntoView({ block: 'center' });
  el.click();
  return true;
}
"""


def vclick(pg, sel):
    return bool(pg.evaluate(JS_CLICK, sel))


checks, console_errors, page_errors = [], [], []


def check(name, ok, detail=''):
    checks.append({'name': name, 'ok': bool(ok), 'detail': str(detail)[:400]})
    if not ok:
        print('  FAIL ' + name + ' / ' + str(detail)[:240], flush=True)


COMM = r"""
() => {
  const st = BM.app.ctx.store.state;
  return {
    posts: st.data.posts.length,
    ids: st.data.posts.map(p => p.id),
    topics: st.data.posts.map(p => p.topic),
    likes: st.data.posts.map(p => p.likes),
    replies: st.data.posts.map(p => p.replies.length),
    uiTopic: st.ui.topicFilter || st.ui.postTopic || '',
    sort: st.ui.postSort || st.ui.sortMode || '',
    cards: Array.from(document.querySelectorAll('[data-post]')).map(a => a.getAttribute('data-post')),
  };
}
"""

with sync_playwright() as p:
    browser = p.chromium.launch(args=['--enable-unsafe-swiftshader'])
    for vw in VIEWS:
        w, h = (390, 844) if vw == '390' else (320, 568)
        print('\n===== %dx%d · 커뮤니티 %d라운드 =====' % (w, h, ROUNDS), flush=True)
        ctx = browser.new_context(viewport={'width': w, 'height': h}, device_scale_factor=2,
                                  is_mobile=True, has_touch=True, locale='ko-KR', accept_downloads=True)
        ctx.route('**/*', lambda r: r.abort() if any(x in r.request.url for x in bm198.BLOCK) else r.continue_())
        pg = ctx.new_page()
        pg.on('console', lambda m: console_errors.append('%dx%d %s' % (w, h, m.text[:180]))
              if m.type == 'error' and 'ERR_FAILED' not in m.text else None)
        pg.on('pageerror', lambda e: page_errors.append('%dx%d %s' % (w, h, str(e)[:300])))
        bm198.boot(pg, BASE)
        pg.evaluate("() => BM.app.ctx.actions.setTab('community')")
        pg.wait_for_timeout(1000)
        base_n = pg.evaluate('() => BM.app.ctx.store.state.data.posts.length')

        for rnd in range(1, ROUNDS + 1):
            t0 = time.time()
            tag = '%dx%d R%d' % (w, h, rnd)
            # 1) 분류 필터
            fok = vclick(pg, '[data-topicfilter="자유"]')
            pg.wait_for_timeout(700)
            free_ok = pg.evaluate("""() => {
              const cards = Array.from(document.querySelectorAll('[data-post]'));
              return { n: cards.length,
                topics: cards.map(c => (c.querySelector('.post__topic') || {}).textContent || '') };
            }""")
            check(tag + ' 분류 자유 필터', fok and free_ok['n'] >= 1 and all(t.strip() == '자유' for t in free_ok['topics']), free_ok)
            vclick(pg, '[data-topicfilter="게스트 모집"]')
            pg.wait_for_timeout(700)
            g = pg.evaluate("""() => Array.from(document.querySelectorAll('[data-post] .post__topic'))
              .map(e => e.textContent.trim())""")
            check(tag + ' 게스트 모집 필터', len(g) >= 1 and all('게스트 모집' in t for t in g), g)
            vclick(pg, '[data-topicfilter="전체"]')
            pg.wait_for_timeout(700)
            st = pg.evaluate(COMM)
            check(tag + ' 전체 글 보기로 복귀', len(st['cards']) == base_n, {'cards': len(st['cards']), 'base': base_n})

            # 2) 정렬
            vclick(pg, '[data-sortval="hot"]')
            pg.wait_for_timeout(600)
            first_hot = pg.evaluate("() => (document.querySelector('[data-post]') || {}).getAttribute && document.querySelector('[data-post]').getAttribute('data-post')")
            vclick(pg, '[data-sortval="new"]')
            pg.wait_for_timeout(600)
            first_new = pg.evaluate("() => document.querySelector('[data-post]').getAttribute('data-post')")
            check(tag + ' 인기/최신 정렬 전환', bool(first_hot) and bool(first_new), {'hot': first_hot, 'new': first_new})

            # 3) 하트 켜고 끄기 (첫 글)
            pid = first_new
            before = pg.evaluate("(id) => (BM.app.ctx.store.state.data.posts.find(p => p.id === id) || {}).likes", pid)
            vclick(pg, '[data-like="%s"]' % pid)
            pg.wait_for_timeout(500)
            mid = pg.evaluate("(id) => (BM.app.ctx.store.state.data.posts.find(p => p.id === id) || {}).likes", pid)
            vclick(pg, '[data-like="%s"]' % pid)
            pg.wait_for_timeout(500)
            after = pg.evaluate("(id) => (BM.app.ctx.store.state.data.posts.find(p => p.id === id) || {}).likes", pid)
            check(tag + ' 하트 +1 → -1', mid == before + 1 and after == before, {'b': before, 'm': mid, 'a': after})

            # 4) 답글 달기
            rep_id = pg.evaluate("""() => {
              const p = BM.app.ctx.store.state.data.posts.filter(x => x.id).sort((a, b) => b.replies.length - a.replies.length)[0];
              return p ? p.id : '';
            }""")
            has_form = pg.evaluate("(id) => !!document.querySelector('[data-reply-form=\"' + id + '\"]')", rep_id)
            if not has_form:
                vclick(pg, '[data-toggle-reply="%s"]' % rep_id)
                pg.wait_for_timeout(700)
            rep_before = pg.evaluate("(id) => (BM.app.ctx.store.state.data.posts.find(p => p.id === id) || {}).replies.length", rep_id)
            typed = pg.evaluate("""(id) => {
              const i = document.querySelector('[data-reply-input="' + id + '"]');
              if (!i) return false;
              i.focus(); i.value = '저도 같은 자세로 연습 중이에요';
              i.dispatchEvent(new Event('input', { bubbles: true }));
              return true;
            }""", rep_id)
            pg.wait_for_timeout(200)
            submitted = pg.evaluate("""(id) => {
              const f = document.querySelector('[data-reply-form="' + id + '"]');
              if (!f) return false;
              f.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
              return true;
            }""", rep_id)
            pg.wait_for_timeout(900)
            rep_after = pg.evaluate("(id) => (BM.app.ctx.store.state.data.posts.find(p => p.id === id) || {}).replies.length", rep_id)
            check(tag + ' 답글 달기', typed and submitted and rep_after == rep_before + 1,
                  {'t': typed, 's': submitted, 'b': rep_before, 'a': rep_after})

            # 5) 글 쓰기
            text = 'R%d 자동 점검 글 — 배드민턴 기록 남겨요' % rnd
            wrote = pg.evaluate("""(t) => {
              const ta = document.querySelector('.composer textarea, textarea');
              if (!ta) return false;
              ta.focus(); ta.value = t;
              ta.dispatchEvent(new Event('input', { bubbles: true }));
              return true;
            }""", text)
            pg.wait_for_timeout(300)
            posted = vclick(pg, '[data-act="post"]')
            pg.wait_for_timeout(1100)
            st = pg.evaluate(COMM)
            check(tag + ' 글 올리기', wrote and posted and st['posts'] == base_n + 1,
                  {'w': wrote, 'p': posted, 'n': st['posts'], 'base': base_n})
            my_new = pg.evaluate("(t) => (BM.app.ctx.store.state.data.posts.find(p => p.text === t) || {}).id", text)
            check(tag + ' 새 글이 목록에 뜸', bool(my_new))

            # 6) 내 글 삭제
            if my_new:
                vclick(pg, '[data-post-del="%s"]' % my_new)
                pg.wait_for_timeout(500)
                confirm = pg.evaluate("() => !!document.querySelector('[data-act=\"post-del-yes\"]')")
                yes = vclick(pg, '[data-act="post-del-yes"]')
                pg.wait_for_timeout(1000)
                st = pg.evaluate(COMM)
                check(tag + ' 내 글 삭제(확인 후)', confirm and yes and st['posts'] == base_n,
                      {'confirm': confirm, 'yes': yes, 'n': st['posts'], 'base': base_n})

            mo = pg.evaluate(bm198.OVERFLOW)
            ov = pg.evaluate(bm198.OVERLAP)
            check(tag + ' 넘침·겹침 0', mo['over'] == [] and mo['scrollW'] <= mo['innerW'] + 1 and ov == [],
                  {'overflow': mo, 'overlap': ov})
            print('  R%d %.0fms · 글 %d' % (rnd, (time.time() - t0) * 1000, st['posts']), flush=True)

        # 게스트 모집 작성 칸 (한 번만)
        pg.evaluate("() => { window.scrollTo(0, 0); }")
        vclick(pg, '[data-topics] [data-topic="게스트 모집"]')
        pg.wait_for_timeout(700)
        meet_fields = pg.evaluate("""() => {
          const box = document.querySelector('[data-meetbox], .meetbox, [data-vitebox]');
          return { has: !!box,
            fields: Array.from(document.querySelectorAll('input, select')).map(i => i.getAttribute('data-meetfield') || i.getAttribute('data-vitefield') || i.placeholder || '').slice(0, 12) };
        }""")
        check('%dx%d 게스트 모집 작성 칸' % (w, h), meet_fields['has'] or any(meet_fields['fields']), meet_fields)
        pg.screenshot(path=OUT + '/sweep198-comm-meet-%d.png' % w)

        pg.evaluate("() => window.scrollTo(0, 0)")
        pg.wait_for_timeout(300)
        pg.screenshot(path=OUT + '/sweep198-comm-%d.png' % w)
        ctx.close()
    browser.close()
httpd.shutdown()

print('\n콘솔 %d · 예외 %d' % (len(console_errors), len(page_errors)), flush=True)
for e in console_errors[:6]:
    print('  C', e, flush=True)
for e in page_errors[:6]:
    print('  P', e, flush=True)
okN = sum(1 for c in checks if c['ok'])
print('%d/%d 통과' % (okN, len(checks)), flush=True)
with open(OUT + '/sweep198-comm.json', 'w') as f:
    json.dump({'checks': checks, 'console': console_errors, 'pageerrors': page_errors}, f, ensure_ascii=False, indent=1)
raise SystemExit(0 if okN == len(checks) and not console_errors and not page_errors else 1)
