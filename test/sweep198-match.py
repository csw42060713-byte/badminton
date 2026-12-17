"""bm-v1.198.0 — 1:1 매칭 10회 반복 점검 (390×844 · 320×568)

  라운드마다 앱을 다시 켜고(시드 새로) 실제 사용자처럼:
   편지지 닫기 → 찾기(전체) → 조건/검색/정렬 → 프로필 시트 → 편지 보내기
   → 받은 요청 수락(대화방 열림) → 대화 보내기 → 하트 시트 → 넘침·겹침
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

checks, console_errors, page_errors = [], [], []


def check(name, ok, detail=''):
    checks.append({'name': name, 'ok': bool(ok), 'detail': str(detail)[:400]})
    if not ok:
        print('  FAIL ' + name + ' / ' + str(detail)[:240], flush=True)


def vclick(pg, sel):
    return bool(pg.evaluate(JS_CLICK, sel))


def txt(pg, sel='#sheet'):
    return pg.evaluate("(s) => { const e = document.querySelector(s); return e ? e.innerText.replace(/\\n{2,}/g,'\\n') : ''; }", sel)


MATCH = r"""
() => {
  const st = BM.app.ctx.store.state;
  const me = st.me.key;
  return {
    tab: st.ui.matchTab,
    players: (st.data.matchProfiles || []).filter(m => m.userKey !== me).length,
    requests: (st.data.requests || []).length,
    rooms: (st.data.rooms || []).length,
    hearts: st.data.hearts.balance,
    cards: Array.from(document.querySelectorAll('[data-player]')).map(a => a.getAttribute('data-player')),
    scores: Array.from(document.querySelectorAll('[data-player] .fit strong'))
      .map(e => e.textContent.replace(/\s+/g, ' ').trim()),
    mainText: document.getElementById('main').innerText.replace(/\n{2,}/g, '\n').slice(0, 300),
    list: Array.from(document.querySelectorAll('[data-player]')).map(a => a.innerText.split('\n').slice(0, 2).join(' ')),
  };
}
"""

with sync_playwright() as p:
    browser = p.chromium.launch(args=['--enable-unsafe-swiftshader'])
    for vw in VIEWS:
        w, h = (390, 844) if vw == '390' else (320, 568)
        print('\n===== %dx%d · 매칭 %d라운드 =====' % (w, h, ROUNDS), flush=True)
        ctx = browser.new_context(viewport={'width': w, 'height': h}, device_scale_factor=2,
                                  is_mobile=True, has_touch=True, locale='ko-KR', accept_downloads=True)
        ctx.route('**/*', lambda r: r.abort() if any(x in r.request.url for x in bm198.BLOCK) else r.continue_())
        pg = ctx.new_page()
        pg.on('console', lambda m: console_errors.append('%dx%d %s' % (w, h, m.text[:180]))
              if m.type == 'error' and 'ERR_FAILED' not in m.text else None)
        pg.on('pageerror', lambda e: page_errors.append('%dx%d %s' % (w, h, str(e)[:300])))

        for rnd in range(1, ROUNDS + 1):
            t0 = time.time()
            tag = '%dx%d R%d' % (w, h, rnd)
            bm198.boot(pg, BASE)
            pg.wait_for_timeout(400)
            # 0) 편지지가 날아오면 닫기
            fly = pg.evaluate("() => { const n = document.querySelector('#letterfly'); return n ? n.innerText.slice(0,120) : ''; }")
            if fly:
                closed = pg.evaluate("""() => {
                  const b = document.querySelector('#letterfly [data-lf-close], #letterfly .lfly__x, #letterfly [data-close]');
                  if (b) { b.click(); return true; }
                  return false;
                }""")
                pg.wait_for_timeout(600)
                gone = pg.evaluate("() => !document.querySelector('#letterfly .lfly__paper, #letterfly.is-on')")
                check(tag + ' 새 요청 편지지가 뜨고 닫힌다', closed and gone, {'fly': fly[:80], 'closed': closed, 'gone': gone})
            else:
                check(tag + ' 새 요청 편지지', True, 'none')

            pg.evaluate("() => BM.app.ctx.actions.setTab('matching')")
            pg.wait_for_timeout(800)
            vclick(pg, '[data-act="show-all"]')
            pg.wait_for_timeout(700)
            m = pg.evaluate(MATCH)
            check(tag + ' 찾기: 다른 선수 3명 카드', len(m['cards']) == 3, m['cards'])
            # 궁합 값이 사람마다 다른가 (2026-12-17 수정: 카드 없을 때 계정 프로필로 계산)
            check(tag + ' 궁합이 사람마다 다르게 계산', len(set(m['scores'])) > 1, m['scores'])
            mo = pg.evaluate(bm198.OVERFLOW)
            ov = pg.evaluate(bm198.OVERLAP)
            check(tag + ' 찾기 화면 넘침·겹침 0',
                  mo['over'] == [] and mo['scrollW'] <= mo['innerW'] + 1 and ov == [],
                  {'overflow': mo, 'overlap': ov})

            # 1) 조건 필터 — 급수 B조
            vclick(pg, '[data-filter-open="level"]')
            pg.wait_for_timeout(350)
            okf = vclick(pg, '[data-filter="level"][data-value="B조"]')
            pg.wait_for_timeout(700)
            m = pg.evaluate(MATCH)
            check(tag + ' 급수 B조 필터', okf and m['cards'] == ['u_han198'], {'ok': okf, 'cards': m['cards']})
            # 조건만 풀기
            vclick(pg, '[data-filter-reset="level"]')
            pg.wait_for_timeout(600)
            m = pg.evaluate(MATCH)
            check(tag + ' 급수 조건만 풀기 → 3명', len(m['cards']) == 3, m['cards'])
            # 지역 인천
            vclick(pg, '[data-filter-open="region"]')
            pg.wait_for_timeout(300)
            vclick(pg, '[data-filter="region"][data-value="인천"]')
            pg.wait_for_timeout(700)
            m = pg.evaluate(MATCH)
            check(tag + ' 지역 인천 필터', m['cards'] == ['u_yer198'], m['cards'])
            vclick(pg, '[data-act="show-all"]')
            pg.wait_for_timeout(600)

            # 2) 검색
            pg.evaluate("""() => {
              const i = document.querySelector('.searchbar input');
              if (!i) return;
              i.focus(); i.value = '한';
              i.dispatchEvent(new Event('input', { bubbles: true }));
            }""")
            pg.wait_for_timeout(800)
            m = pg.evaluate(MATCH)
            check(tag + ' 검색 "한" → 한결만', m['cards'] == ['u_han198'], m['cards'])
            vclick(pg, '[data-act="clear-search"]')
            pg.wait_for_timeout(600)

            # 3) 정렬
            vclick(pg, '[data-sort="recent"]')
            pg.wait_for_timeout(500)
            s1 = pg.evaluate("() => BM.app.ctx.store.state.ui.matchSort")
            vclick(pg, '[data-sort="score"]')
            pg.wait_for_timeout(400)
            s2 = pg.evaluate("() => BM.app.ctx.store.state.ui.matchSort")
            check(tag + ' 정렬 전환', s1 == 'recent' and s2 == 'score', {'a': s1, 'b': s2})

            # 4) 프로필 시트 → 편지 보내기 (예린)
            vclick(pg, '[data-open-profile="u_yer198"]')
            pg.wait_for_timeout(800)
            prof = txt(pg)
            check(tag + ' 프로필 시트 열림', '예린' in prof and '요청' in prof, prof[:160])
            sent = vclick(pg, '#sheet [data-peek-match], #sheet [data-send-request]')
            pg.wait_for_timeout(800)
            compose = txt(pg)
            check(tag + ' 편지 작성 시트', sent and ('한마디' in compose or '편지' in compose or '보내' in compose), compose[:160])
            pg.evaluate("""() => {
              const i = document.querySelector('#sheet textarea, #sheet [data-letter-text], #sheet input[type="text"]');
              if (!i) return;
              i.focus(); i.value = '이번 주말 오전 어때요?';
              i.dispatchEvent(new Event('input', { bubbles: true }));
            }""")
            pg.wait_for_timeout(300)
            send2 = vclick(pg, '#sheet [data-letter-send], #sheet [data-send], #sheet .btn--primary')
            pg.wait_for_timeout(1200)
            m = pg.evaluate(MATCH)
            sent_rows = pg.evaluate("""() => BM.app.ctx.store.state.data.requests
              .filter(r => r.userKey === BM.app.ctx.store.state.me.key).length""")
            check(tag + ' 요청 보내기(보낸 요청 2건)', send2 and sent_rows >= 2, {'send': send2, 'sent': sent_rows})

            # 5) 받은 요청 수락
            vclick(pg, '[data-match-tab="in"]')
            pg.wait_for_timeout(900)
            incoming = pg.evaluate("() => document.getElementById('main').innerText.replace(/\\n{2,}/g,'\\n').slice(0,300)")
            print('   [in tab]', incoming[:160].replace('\n', ' | '), flush=True)
            accept = vclick(pg, '#main [data-accept], #main .rq__b[data-accept]')
            if not accept:
                # 편지지 카드를 먼저 열어야 하는 형식
                vclick(pg, '#main [data-letter-open], #main .lettercard, #main [data-open-letter]')
                pg.wait_for_timeout(700)
                accept = vclick(pg, '#sheet [data-accept]')
            pg.wait_for_timeout(1300)
            after = pg.evaluate("""() => {
              const st = BM.app.ctx.store.state;
              return { threads: (st.data.threads || []).map(t => t.roomId),
                accepted: (st.data.requests || []).filter(r => r.status === '수락').length,
                toast: (document.getElementById('toast') || {}).innerText || '' };
            }""")
            check(tag + ' 받은 요청 수락 → 대화방 생김',
                  accept and after['accepted'] >= 1 and any(x.startswith('req_in') for x in after['threads']),
                  after)

            # 6) 대화 보내기
            vclick(pg, '[data-match-tab="chat"]')
            pg.wait_for_timeout(800)
            opened = pg.evaluate("""() => {
              const b = Array.from(document.querySelectorAll('#main [data-open-chat]'))
                .find(x => x.getBoundingClientRect().height > 0);
              if (!b) return '';
              b.click();
              return b.getAttribute('data-open-chat') || 'x';
            }""")
            pg.wait_for_timeout(900)
            before_cnt = pg.evaluate("""() => (BM.app.ctx.store.state.data.threads || []).length""")
            typed = pg.evaluate("""() => {
              const i = Array.from(document.querySelectorAll('textarea, input[type=text]'))
                .find(x => (x.placeholder || '').indexOf('메시지') >= 0 && x.getBoundingClientRect().height > 0);
              if (!i) return false;
              i.focus(); i.value = '네 좋아요';
              i.dispatchEvent(new Event('input', { bubbles: true }));
              return true;
            }""")
            pg.wait_for_timeout(200)
            snt = vclick(pg, '.btn--send')
            pg.wait_for_timeout(900)
            chat_txt = pg.evaluate("() => document.body.innerText.replace(/\\n{2,}/g,'\\n')")
            check(tag + ' 대화 보내기', typed and (snt or '네 좋아요' in chat_txt),
                  {'typed': typed, 'send': snt, 'room': opened, 'text': chat_txt[-160:]})
            pg.evaluate("() => BM.ui.closeSheet && BM.ui.closeSheet()")
            pg.wait_for_timeout(400)

            # 7) 하트 시트
            hs = pg.evaluate("() => { try { BM.ads.openHeartSheet(BM.app.ctx, { need: 5, title: '하트가 부족해요' }); return true; } catch (e) { return String(e); } }")
            pg.wait_for_timeout(700)
            sheet = txt(pg)
            check(tag + ' 하트 시트', hs is True and '하트' in sheet, {'hs': hs, 'sheet': sheet[:120]})
            pg.evaluate("() => BM.ui.closeSheet && BM.ui.closeSheet()")
            pg.wait_for_timeout(300)

            mo2 = pg.evaluate(bm198.OVERFLOW)
            ov2 = pg.evaluate(bm198.OVERLAP)
            check(tag + ' 마무리 화면 넘침·겹침 0',
                  mo2['over'] == [] and ov2 == [], {'overflow': mo2, 'overlap': ov2})
            ms = int((time.time() - t0) * 1000)
            print('  R%d %.0fms' % (rnd, ms), flush=True)

        pg.screenshot(path=OUT + '/sweep198-match-%d.png' % w)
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
for c in [c for c in checks if not c['ok']][:25]:
    print('  FAIL:', c['name'], '|', c['detail'][:200], flush=True)
with open(OUT + '/sweep198-match.json', 'w') as f:
    json.dump({'checks': checks, 'console': console_errors, 'pageerrors': page_errors}, f, ensure_ascii=False, indent=1)
raise SystemExit(0 if okN == len(checks) and not console_errors and not page_errors else 1)
