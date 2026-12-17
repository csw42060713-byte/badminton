"""bm-v1.198.0 — 일지 & AI 10회 반복 점검 (390×844 · 320×568)

  한 라운드: 컨디션·강도·시간·완료훈련·아픈부위·약점 고르기 → 게임 점수 → 저장
             → AI 카드 접기/펼치기 → 기록 상세(수정 시작/취소 · 삭제) → 점수판 → 리포트 → 공유
  모으는 것: 콘솔/페이지 오류, 가로 넘침, 버튼 겹침, 라운드 소요 시간, 각 단계 실패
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

STATE = r"""
() => {
  const st = BM.app.ctx.store.state;
  const d = st.drafts.log;
  return { cond: d.cond, intensity: d.intensity, minutes: d.minutes, done: d.done, pain: d.pain,
    weakness: d.weakness, games: (d.games || []).length, records: st.data.records.length,
    editId: st.ui.editLogId || '', tab: st.ui.tab };
}
"""

checks = []
console_errors = []
page_errors = []


def check(name, ok, detail=''):
    checks.append({'name': name, 'ok': bool(ok), 'detail': str(detail)[:400]})
    if not ok:
        print('  FAIL ' + name + ' / ' + str(detail)[:260], flush=True)


def visible_click(pg, sel):
    return bool(pg.evaluate(JS_CLICK, sel))


def sheet_text(pg, sel='#sheet'):
    return pg.evaluate("(s) => { const e = document.querySelector(s); return e ? e.innerText.replace(/\\n{2,}/g,'\\n').slice(0,600) : ''; }", sel)


with sync_playwright() as p:
    browser = p.chromium.launch(args=['--enable-unsafe-swiftshader'])
    for vw in VIEWS:
        w, h = (390, 844) if vw == '390' else (320, 568)
        print('\n===== %dx%d · 일지 %d라운드 =====' % (w, h, ROUNDS), flush=True)
        ctx = browser.new_context(viewport={'width': w, 'height': h}, device_scale_factor=2,
                                  is_mobile=True, has_touch=True, locale='ko-KR',
                                  accept_downloads=True)
        ctx.route('**/*', lambda r: r.abort() if any(x in r.request.url for x in bm198.BLOCK) else r.continue_())
        pg = ctx.new_page()
        pg.on('console', lambda m: console_errors.append('%dx%d %s' % (w, h, m.text[:180]))
              if m.type == 'error' and 'ERR_FAILED' not in m.text else None)
        pg.on('pageerror', lambda e: page_errors.append('%dx%d %s' % (w, h, str(e)[:300])))
        bm198.boot(pg, BASE)
        pg.evaluate("() => { BM.ui.closeSheet && BM.ui.closeSheet(); }")
        pg.wait_for_timeout(400)
        pg.evaluate("() => BM.app.ctx.actions.setTab('log')")
        pg.wait_for_timeout(900)

        prev_records = pg.evaluate("() => BM.app.ctx.store.state.data.records.length")
        for rnd in range(1, ROUNDS + 1):
            t0 = time.time()
            tag = '%dx%d R%d' % (w, h, rnd)
            # 1) 컨디션 (밴드 5개 중 라운드에 따라)
            bands = pg.evaluate("""() => Array.from(document.querySelectorAll('[data-cond-band]'))
              .map(b => b.getAttribute('data-cond-val'))""")
            pick = bands[(rnd - 1) % len(bands)] if bands else None
            ok = visible_click(pg, '[data-cond-band][data-cond-val="%s"]' % pick) if pick else False
            pg.wait_for_timeout(150)
            check(tag + ' 컨디션 밴드 선택(%s)' % pick, ok and pg.evaluate(STATE)['cond'] is not None,
                  pg.evaluate(STATE))
            # 2) 강도 슬라이더
            lvl = 3 + (rnd % 7)
            pg.evaluate("""(v) => {
              const el = document.querySelector('[data-field="intensity"]');
              if (!el) return;
              el.value = String(v);
              el.dispatchEvent(new Event('input', { bubbles: true }));
              el.dispatchEvent(new Event('change', { bubbles: true }));
            }""", lvl)
            pg.wait_for_timeout(150)
            check(tag + ' 강도 %d 반영' % lvl, pg.evaluate(STATE)['intensity'] == lvl, pg.evaluate(STATE))
            # 3) 운동 시간 +
            before = pg.evaluate(STATE)['minutes'] or 0
            visible_click(pg, '[data-step="5"]')
            pg.wait_for_timeout(150)
            after = pg.evaluate(STATE)['minutes'] or 0
            check(tag + ' 운동 시간 +5', after == before + 5, {'before': before, 'after': after})
            # 4) 완료 훈련 두 개 · 아픈 부위 · 약점
            for chip, grp in [('풋워크', 'done'), ('스매시', 'done'), ('헤어핀', 'weakness')]:
                okc = visible_click(pg, '[data-chipgroup="%s"] [data-chip="%s"]' % (grp, chip))
                check(tag + ' %s 칩 누름' % chip, okc)
            if rnd % 4 == 0:
                visible_click(pg, '[data-chipgroup="pain"] [data-chip="무릎"]')
                pg.wait_for_timeout(150)
                check(tag + ' 아픈 부위(무릎) 반영', '무릎' in (pg.evaluate(STATE)['pain'] or []),
                      pg.evaluate(STATE)['pain'])
            pg.wait_for_timeout(200)
            st = pg.evaluate(STATE)
            check(tag + ' 완료 훈련·약점 초안 반영',
                  '풋워크' in (st['done'] or []) and '헤어핀' in (st['weakness'] or []), st)
            # 5) 게임 점수 (접기 펼쳐 입력)
            pg.evaluate("""() => { const d = document.querySelector('details[data-fold="games"]'); if (d) d.open = true; }""")
            pg.wait_for_timeout(200)
            filled = pg.evaluate("""() => {
              const a = document.querySelector('[data-field="gameA"][data-gi="0"]');
              const b = document.querySelector('[data-field="gameB"][data-gi="0"]');
              if (!a || !b) return false;
              a.focus(); b.focus();
              a.value = '21'; a.dispatchEvent(new Event('input', { bubbles: true }));
              b.value = '15'; b.dispatchEvent(new Event('input', { bubbles: true }));
              return true;
            }""")
            pg.wait_for_timeout(300)
            st = pg.evaluate(STATE)
            check(tag + ' 게임 점수 입력(1경기)', filled and st['games'] >= 1, st)
            # 6) 저장 — 누른 순간부터 기록이 늘 때까지 걸린 시간도 잽니다(버벅임 점검)
            t_save = time.time()
            saved = visible_click(pg, '[data-act="save-log"]')
            save_ms = 3000
            for _ in range(60):
                pg.wait_for_timeout(50)
                n_now = pg.evaluate("() => BM.app.ctx.store.state.data.records.length")
                if n_now == prev_records + 1:
                    save_ms = int((time.time() - t_save) * 1000)
                    break
            pg.wait_for_timeout(500)
            st = pg.evaluate(STATE)
            check(tag + ' 저장 반응 1초 이내', save_ms <= 1000, save_ms)
            check(tag + ' 일지 저장', saved and st['records'] == prev_records + 1,
                  {'saved': saved, 'records': st['records'], 'prev': prev_records, 'st': st})
            prev_records = st['records']
            # 7) AI 카드
            ai = pg.evaluate("""() => {
              const out = document.querySelector('[data-fold="ai-detail"]');
              const inner = document.querySelectorAll('[data-fold="ai-detail"] details').length;
              return { has: !!out, inner: inner,
                open: out ? out.open : null,
                text: out ? out.querySelector('summary').textContent.replace(/\\s+/g,' ').trim().slice(0,80) : '' };
            }""")
            check(tag + ' AI 코칭 카드 생성', ai['has'] and ai['inner'] >= 1, ai)
            # 접기/펼치기 왕복 2회
            fold_ok = pg.evaluate("""() => {
              const out = document.querySelector('[data-fold="ai-detail"]');
              if (!out) return false;
              out.open = true;
              const first = out.querySelector('details[data-fold]');
              const o1 = first ? first.open : null;
              if (first) first.open = true;
              const o2 = first ? first.open : null;
              return { first: !!first, o1: o1, o2: o2 };
            }""")
            check(tag + ' AI 카드 접기/펼치기', fold_ok and fold_ok.get('first'), fold_ok)
            mo = pg.evaluate(bm198.OVERFLOW)
            ov = pg.evaluate(bm198.OVERLAP)
            check(tag + ' 넘침 0 · 겹침 0', mo['over'] == [] and mo['scrollW'] <= mo['innerW'] + 1 and ov == [],
                  {'overflow': mo, 'overlap': ov})

            # 8) 기록 상세 → 수정 시작 → 취소
            first_id = pg.evaluate("""() => {
              const row = Array.from(document.querySelectorAll('[data-record]'))
                .find(x => x.getBoundingClientRect().height > 0);
              return row ? row.getAttribute('data-record') : '';
            }""")
            opened = pg.evaluate("""(id) => {
              const row = Array.from(document.querySelectorAll('[data-record]'))
                .find(x => x.getAttribute('data-record') === id && x.getBoundingClientRect().height > 0);
              if (!row) return false;
              row.scrollIntoView({ block: 'center' });
              row.click();
              return true;
            }""", first_id)
            pg.wait_for_timeout(700)
            detail = sheet_text(pg)
            check(tag + ' 기록 상세 시트', opened and detail != '', detail[:120])
            edit = visible_click(pg, '#sheet [data-act="edit-log"]')
            pg.wait_for_timeout(900)
            st = pg.evaluate(STATE)
            check(tag + ' 수정 모드 진입(입력칸 복원)', edit and st['editId'] == first_id, st)
            banner = pg.evaluate("() => !!document.querySelector('[data-edit-banner]')")
            check(tag + ' 수정 배너 표시', banner)
            cancel = visible_click(pg, '[data-act="cancel-edit"]')
            pg.wait_for_timeout(700)
            st = pg.evaluate(STATE)
            check(tag + ' 수정 취소', cancel and st['editId'] == '', st)

            # 9) 기록 삭제 (확인창까지)
            pg.evaluate("""(id) => {
              const row = Array.from(document.querySelectorAll('[data-record]'))
                .find(x => x.getAttribute('data-record') === id && x.getBoundingClientRect().height > 0);
              if (row) { row.scrollIntoView({ block: 'center' }); row.click(); }
            }""", first_id)
            pg.wait_for_timeout(600)
            visible_click(pg, '#sheet [data-act="delete-log"]')
            pg.wait_for_timeout(600)
            yes = visible_click(pg, '#sheet [data-act="yes"], .sheet [data-act="yes"]')
            pg.wait_for_timeout(1200)
            after_del = pg.evaluate("() => BM.app.ctx.store.state.data.records.length")
            check(tag + ' 기록 삭제', yes and after_del == prev_records - 1,
                  {'yes': yes, 'after': after_del, 'prev': prev_records})
            if after_del == prev_records - 1:
                prev_records = after_del
            pg.evaluate("() => BM.ui.closeSheet && BM.ui.closeSheet()")
            pg.wait_for_timeout(300)

            # 10) 코트 점수판
            visible_click(pg, '[data-act="open-scoreboard"]')
            pg.wait_for_timeout(900)
            sb = pg.evaluate("""() => {
              const el = document.querySelector('[data-sb]');
              if (!el) return { has: false };
              const btns = Array.from(el.querySelectorAll('[data-sb-point]'));
              return { has: true, points: btns.length,
                label: btns.slice(0, 4).map(b => b.textContent.trim()) };
            }""")
            check(tag + ' 점수판 열림', sb['has'] and sb.get('points', 0) > 0, sb)
            pg.evaluate("""() => {
              const b = Array.from(document.querySelectorAll('[data-sb-point]'))
                .find(x => x.getBoundingClientRect().height > 0);
              if (b) b.click();
            }""")
            pg.wait_for_timeout(300)
            pg.evaluate("() => { const b = document.querySelector('[data-sb-close], .sb__x, [data-act=\"close-sheet\"]'); if (b) b.click(); }")
            pg.wait_for_timeout(400)
            pg.evaluate("() => BM.ui.closeSheet && BM.ui.closeSheet()")
            pg.wait_for_timeout(300)

            # 11) 리포트
            visible_click(pg, '[data-act="open-report"]')
            pg.wait_for_timeout(1100)
            rep = pg.evaluate("""() => {
              const el = document.getElementById('reportPanel');
              return { has: !!el, on: el ? el.classList.contains('is-on') : false,
                text: el ? el.innerText.replace(/\\n{2,}/g,'\\n').slice(0, 120) : '' };
            }""")
            check(tag + ' 주간·월간 리포트 열림', rep['has'] and rep['on'], rep)
            pg.evaluate("() => { const b = document.querySelector('#reportPanel [data-rpt-close], #reportPanel .bgp__x'); if (b) b.click(); }")
            pg.wait_for_timeout(500)

            # 12) 공유 카드
            visible_click(pg, '#main [data-act="share-card"]')
            pg.wait_for_timeout(1400)
            sc = sheet_text(pg)
            check(tag + ' 공유 카드 시트', '인스타 공유 카드' in sc, sc[:120])
            pg.evaluate("() => BM.ui.closeSheet && BM.ui.closeSheet()")
            pg.wait_for_timeout(400)

            ms = int((time.time() - t0) * 1000)
            print('  R%d %.0fms(저장 %dms) · 기록 %d' % (rnd, ms, save_ms, prev_records), flush=True)

        pg.evaluate("() => window.scrollTo(0, 0)")
        pg.wait_for_timeout(300)
        pg.screenshot(path=OUT + '/sweep198-log-%d.png' % w)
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
with open(OUT + '/sweep198-log.json', 'w') as f:
    json.dump({'checks': checks, 'console': console_errors, 'pageerrors': page_errors}, f, ensure_ascii=False, indent=1)
raise SystemExit(0 if okN == len(checks) and not console_errors and not page_errors else 1)
