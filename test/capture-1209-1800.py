#!/usr/bin/env python3
"""2026-12-09 18:00 동호인 사용성 점검 3건 — 로컬 미리보기 검증 + 스크린샷.

  ① 내 커스텀 라켓 — 3D 아래 '각오 배경 · 저장·공유'가 두 줄로 접혀,
     파츠 탭(프레임/거트/그립)이 3D 바로 아래에서 보인다.
  ② 각오 배경 — 입력칸에 적고 '저장'을 누르지 않아도 9:16 배경화면 저장에 그 글자가 담긴다.
     시트 맨 아래에 겹쳐 보이던 '폰 바탕화면' 안내는 저장·공유 접힘 한 곳으로 모았다.
  ③ 일지 & AI — 저장 직후 '스매시 임팩트 공유 카드 열기' + '방금 저장한 오늘 기록 그대로 채우기'.

  390×844 · 320×568 각각: 콘솔 오류 0 · 가로 넘침 0 · 3장 캡처
    downloads/preview-1209-1800-racket.png
    downloads/preview-1209-1800-wallpaper.png
    downloads/preview-1209-1800-log.png

  실행: python3 -m http.server 8765 & BASE=http://127.0.0.1:8765/index.html \
        LD_LIBRARY_PATH=/workspace/.libs/root/usr/lib/x86_64-linux-gnu python3 test/capture-1209-1800.py
"""
import json
import os

from playwright.sync_api import sync_playwright

OUT = os.environ.get('OUT') or '/workspace/downloads'
BASE = os.environ.get('BASE') or 'http://127.0.0.1:8765/index.html'
report = {'base': BASE, 'viewports': []}


def main():
    with sync_playwright() as p:
        browser = p.chromium.launch(args=['--enable-unsafe-swiftshader'])
        for (w, h) in [(390, 844), (320, 568)]:
            ctx = browser.new_context(viewport={'width': w, 'height': h}, device_scale_factor=2,
                                      is_mobile=True, has_touch=True, locale='ko-KR',
                                      service_workers='block', accept_downloads=True)
            pg = ctx.new_page()
            pg.add_init_script("""
              try {
                localStorage.setItem('bm_backend_v1', JSON.stringify('local'));
                localStorage.setItem('bm_auth_v1', JSON.stringify({kind:'guest', guest:true, name:'나래'}));
                localStorage.setItem('bm_seen_v1', 'true');
              } catch (e) {}
            """)
            console, pageerr = [], []
            pg.on('console', lambda m: console.append(m.text) if m.type == 'error' else None)
            pg.on('pageerror', lambda e: pageerr.append(str(e)))
            pg.goto(BASE + '?nocache=1209-1800', wait_until='load')
            booted = False
            for _try in range(4):
                try:
                    pg.wait_for_function('() => window.BM && BM.app && BM.app.ctx', timeout=12000)
                    booted = True
                    break
                except Exception:  # noqa
                    print('  boot retry %d' % _try, pg.evaluate('() => document.body.innerText.slice(0,80)'), flush=True)
                    pg.reload(wait_until='load')
            if not booted:
                check('앱 부팅', False, pg.evaluate('() => document.body.innerText.slice(0,120)'))
                ctx.close()
                continue
            pg.wait_for_timeout(1800)
            one = {'w': w, 'h': h, 'checks': [], 'shots': {}}

            def check(name, ok, detail=''):
                one['checks'].append({'name': name, 'ok': bool(ok), 'detail': detail})
                print(('  OK   ' if ok else '  FAIL ') + '%d %s %s' % (w, name, detail), flush=True)

            def overflow():
                return pg.evaluate('() => document.documentElement.scrollWidth - document.documentElement.clientWidth')

            for _ in range(4):
                c = pg.locator('#sheet .sheet__head [data-close]')
                if not c.count():
                    break
                try:
                    c.first.click(timeout=2000)
                except Exception:
                    break
                pg.wait_for_timeout(200)

            # ---------- ① 라켓 꾸미기 시트 ----------
            pg.evaluate("""() => {
              const S = BM.racketcustom, st = BM.app.ctx.store.state;
              const c = S.normalizeCustom({ body: 'power77', frame: 'matte', string: 'lime', grip: 'black',
                stencil: 'none', charm: 'none', effect: 'none', solo: 'jagang', daily: '스텝 20분' });
              st.me.theme = st.me.theme || {};
              st.me.theme.gear = Object.assign({}, st.me.theme.gear || {}, { custom: c });
              st.me.gear = Object.assign({}, st.me.gear || {}, { custom: c });
              S.openSheet(BM.app.ctx);
            }""")
            pg.wait_for_timeout(2400)

            geom = pg.evaluate("""() => {
              const box = s => { const e = document.querySelector(s); if (!e) return null;
                const r = e.getBoundingClientRect(); return { top: Math.round(r.top), h: Math.round(r.height) }; };
              const body = document.querySelector('.sheet__body');
              const pick = document.querySelector('[data-rk-pick]');
              const m = document.querySelector('[data-rk-fold="motto"]');
              const s = document.querySelector('[data-rk-fold="share"]');
              return { pick: box('[data-rk-pick]'), motto: box('[data-rk-fold="motto"]'),
                share: box('[data-rk-fold="share"]'), mottoOpen: m ? m.open : null, shareOpen: s ? s.open : null,
                scrollTop: body ? Math.round(body.scrollTop) : null,
                pickOffset: pick && subject(pick), viewH: window.innerHeight,
                wallpapers: document.querySelectorAll('.rkwp').length,
                rkmottoInside: !!document.querySelector('[data-rk-fold="motto"] .rkmotto'),
                bragInside: !!document.querySelector('[data-rk-fold="share"] .rkbrag'),
                playInside: !!document.querySelector('[data-rk-fold="share"] .rkplay'),
                wpInside: !!document.querySelector('[data-rk-fold="share"] .rkwp'),
                wpInsideMotto: !!document.querySelector('[data-rk-fold="motto"] .rkwp') };
              function subject(e) { const r = e.getBoundingClientRect(); return Math.round(r.top + (document.querySelector('.sheet__body') || {scrollTop: 0}).scrollTop); }
            }""")
            check('① 두 줄이 기본 접힘', geom['mottoOpen'] is False and geom['shareOpen'] is False, geom)
            check('① 폰 바탕화면 카드는 저장·공유 접힘 안 한 곳', geom['wallpapers'] == 1 and geom['wpInside'] and not geom['wpInsideMotto'], geom)
            check('① 자랑·3D 랠리도 접힘 안', geom['bragInside'] and geom['playInside'])
            # 3D 카드와 파츠 탭 사이에는 접힌 두 줄만 있어야 합니다(예전엔 카드 네 장)
            between = pg.evaluate("""() => {
              const sheet = document.querySelector('.rksheet');
              const kids = sheet ? Array.from(sheet.children).map(e => e.getAttribute('data-rk-fold') ? 'rkfold' : e.className.split(' ')[0]) : [];
              const pick = document.querySelector('[data-rk-pick]');
              const rk3d = document.querySelector('[data-rk-3d]');
              const pb = pick.getBoundingClientRect(), rb = rk3d.getBoundingClientRect();
              return { kids: kids, gap: Math.round(pb.top - rb.bottom) };
            }""")
            mid = between['kids'][between['kids'].index('rk3d') + 1:between['kids'].index('rkpick')]
            check('① 3D와 파츠 탭 사이는 접힌 두 줄뿐', mid == ['rkfold', 'rkfold'] and between['gap'] <= 170, between)

            # 스크린샷 — 3D 아래 두 줄 + 파츠 탭이 한 장에
            #  · 먼저 3D 가 붙박이로 바뀌기 직전까지 내려(카드가 잘리기 전) 보고,
            #    그래도 탭이 안 보이면 붙박이(미니) 상태에서 탭이 보이게 맞춥니다.
            pg.evaluate("""(vh) => {
              const body = document.querySelector('.sheet__body');
              const tabs = document.querySelector('.rk3d__tabs');
              const cv = document.querySelector('.rk3d__cv');
              if (!body || !tabs || !cv) return;
              const bodyTop = body.getBoundingClientRect().top;
              const cvBottom = cv.getBoundingClientRect().bottom - bodyTop + body.scrollTop;
              const tabsOffset = tabs.getBoundingClientRect().top - bodyTop + body.scrollTop;
              let s = Math.max(0, cvBottom - 98);
              if (bodyTop + tabsOffset - s + 50 > vh) {
                s = Math.max(0, tabsOffset - ((vh - 120) - bodyTop));
              }
              body.scrollTop = s;
            }""", h)
            pg.wait_for_timeout(700)
            shot = os.path.join(OUT, 'preview-1209-1800-racket.png' if w == 390 else 'preview-1209-1800-racket-320.png')
            pg.screenshot(path=shot)
            one['shots']['racket'] = shot
            check('① 가로 넘침 0(라켓)', overflow() == 0, overflow())
            sheet_over0 = pg.evaluate("""() => {
              const b = document.querySelector('.sheet__body');
              return b ? b.scrollWidth - b.clientWidth : -1;
            }""")
            check('① 가로 넘침 0(접힌 시트 안)', sheet_over0 <= 0, sheet_over0)

            # ---------- ② 각오 배경 펼침 + 9:16 저장 ----------
            pg.locator('[data-rk-fold-sum="motto"]').click()
            pg.wait_for_timeout(400)
            pg.locator('[data-rk-fold-sum="share"]').click()
            pg.wait_for_timeout(500)
            pg.evaluate("""() => {
              const body = document.querySelector('.sheet__body');
              const m = document.querySelector('[data-rk-fold="motto"]');
              if (body && m) body.scrollTop = Math.max(0, m.getBoundingClientRect().top + body.scrollTop - 110);
            }""")
            pg.wait_for_timeout(600)
            opened = pg.evaluate("""() => ({ motto: document.querySelector('[data-rk-fold="motto"]').open,
              share: document.querySelector('[data-rk-fold="share"]').open })""")
            check('② 한 줄을 누르면 그 자리에서 펼쳐진다', opened['motto'] and opened['share'], opened)
            detail = pg.evaluate("""() => {
              const body = document.querySelector('.sheet__body');
              const dl = document.querySelector('[data-rk-poster-save]');
              const hint = document.querySelector('.rkwp__hint');
              const text = hint ? hint.textContent.trim() : '';
              return { dl: dl ? Math.round(dl.getBoundingClientRect().height) : -1,
                wallHint: text, repeats: (document.body.innerText.match(/안드로이드 셔틀릭스 앱을 설치하면/g) || []).length,
                scrollH: body ? Math.round(body.scrollHeight) : null };
            }""")
            check('② 9:16 저장 단추 44px 이상', detail['dl'] >= 44, detail)
            check('② 옛 안내(안드로이드 셔틀릭스 앱을 설치하면…)는 화면에 없다', detail['repeats'] == 0, detail)
            check('② 바탕화면 안내가 9:16 사진 저장과 구분된다', '라이브' in detail['wallHint'], detail['wallHint'])
            sheet_over = pg.evaluate("""() => {
              const b = document.querySelector('.sheet__body');
              return b ? b.scrollWidth - b.clientWidth : -1;
            }""")
            check('② 가로 넘침 0(펼친 시트 안)', sheet_over <= 0, sheet_over)
            shot = os.path.join(OUT, 'preview-1209-1800-wallpaper.png' if w == 390 else 'preview-1209-1800-wallpaper-320.png')
            pg.screenshot(path=shot)
            one['shots']['wallpaper'] = shot

            # 입력칸에 적고 '저장'을 누르지 않은 채 9:16 저장
            pg.evaluate("""() => {
              const ta = document.querySelector('[data-rk-daily-input]');
              ta.value = '스매시 200개 · 풋워크 10분';
              ta.dispatchEvent(new Event('input', { bubbles: true }));
            }""")
            pg.wait_for_timeout(200)
            pg.evaluate("() => { const b = document.querySelector('[data-rk-poster-save]'); if (b) b.click(); }")
            pg.wait_for_timeout(2600)
            poster = pg.evaluate("""() => {
              const img = document.querySelector('#sheet [data-rk-prev-img]');
              const note = document.querySelector('#sheet .rkprev__note');
              const g = BM.app.ctx.store.state.me.theme.gear || {};
              const prev = BM.racketcustom._posterPrev ? BM.racketcustom._posterPrev() : null;
              return { img: !!img, iw: img ? img.naturalWidth : 0, ih: img ? img.naturalHeight : 0,
                note: note ? note.textContent : '', savedDaily: (g.custom || {}).daily || '',
                prevDaily: prev ? (prev.autoDaily || '') : '', overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth };
            }""")
            check('② 9:16 미리보기 1080×1920', poster['iw'] == 1080 and poster['ih'] == 1920, poster)
            check('② 입력칸 글자가 그림에 담겼다(자동 동기화)', '스매시 200개' in poster['note'] and
                  poster['prevDaily'] == '스매시 200개 · 풋워크 10분', poster['note'])
            check('② 그 글이 저장값에도 반영됐다', poster['savedDaily'] == '스매시 200개 · 풋워크 10분', poster['savedDaily'])
            check('② 가로 넘침 0(미리보기)', poster['overflow'] == 0, poster['overflow'])
            # 돌아가서 접힘 요약이 새 글자로 바뀌었는지
            pg.evaluate("() => { const b = document.querySelector('#sheet [data-rk-prev-back]'); if (b) b.click(); }")
            pg.wait_for_timeout(2000)
            now = pg.evaluate("""() => {
              const n = document.querySelector('[data-rk-fold-now="motto"]');
              const m = document.querySelector('[data-rk-fold="motto"]');
              const ta = document.querySelector('[data-rk-daily-input]');
              return { now: n ? n.textContent : '', open: m ? m.open : null, ta: ta ? ta.value : '' };
            }""")
            check('② 돌아와도 펼친 상태 · 요약이 새 글자', now['open'] is True and '스매시 200개' in now['now'] and now['ta'].startswith('스매시 200개'), now)

            # ---------- ③ 일지 & AI 저장 직후 ----------
            pg.evaluate("""() => {
              const c = document.querySelector('#sheet .sheet__head [data-close]');
              if (c) c.click();
            }""")
            pg.wait_for_timeout(800)
            saved = pg.evaluate("""() => {
              const S = BM.app.ctx.store.actions, U = BM.util;
              const y = U.ymd(U.addDays(new Date(), -1));
              S.setDraft({ date: y, minutes: 70, cond: 8, intensity: 6, done: ['스트록'], weakness: ['풋워크'] });
              const res = S.saveLog();
              return { ok: !!(res && res.ok), reason: (res && res.reason) || '' };
            }""")
            pg.wait_for_timeout(1600)
            saved2 = pg.evaluate("""() => {
              const S = BM.app.ctx.store.actions, U = BM.util;
              S.setDraft({ date: U.ymd(), minutes: 45, cond: 7, intensity: 6, done: ['드라이브', '풋워크'] });
              const res = S.saveLog();
              S.setTab('log');
              return { ok: !!(res && res.ok), reason: (res && res.reason) || '',\n                lastSaved: !!(BM.app.ctx.store.state.ui.lastSavedLog) };
            }""")
            pg.wait_for_timeout(1600)
            check('③ 오늘 일지 저장 → 공유 카드·채우기 줄', saved['ok'] and saved2['ok'] and saved2['lastSaved'], {'y': saved, 'today': saved2})
            log = pg.evaluate("""() => {
              const bt = document.querySelector('.sharebar [data-act="share-card"]');
              const qf = document.querySelector('[data-quickfill]');
              const last = document.querySelector('[data-act="quick-fill-last"]');
              const body = document.querySelector('#app') || document.body;
              const y = e => e ? Math.round(e.getBoundingClientRect().top + window.scrollY) : null;
              return { btn: bt ? bt.textContent.trim() : '', btnH: bt ? Math.round(bt.getBoundingClientRect().height) : -1,
                hint: (document.querySelector('.sharebar__hint') || {}).textContent || '',
                quick: qf ? qf.textContent.replace(/\\s+/g, ' ').trim() : '', lastLine: last ? last.textContent.replace(/\\s+/g, ' ').trim() : '',
                yBtn: y(bt), yQuick: y(qf), overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth };
            }""")
            check('③ 공유 버튼 문구 = 카드 열기', '공유 카드 열기' in log['btn'] and '카드 미리보기가 열려요' in log['hint'], log)
            check('③ 방금 저장한 오늘 기록 줄이 함께 선다', '방금 저장한 오늘 기록 그대로 채우기' in log['quick'] and log['lastLine'] != '', log['quick'])
            check('③ 가로 넘침 0(일지)', log['overflow'] == 0, log['overflow'])
            # 저장 직후 공유 카드(새 버튼 문구 + 안내) — 이 한 장에
            pg.evaluate("""() => {
              const bt = document.querySelector('.sharebar [data-act="share-card"]');
              if (bt) window.scrollTo(0, Math.max(0, bt.getBoundingClientRect().top + window.scrollY - 300));
            }""")
            pg.wait_for_timeout(600)
            shot = os.path.join(OUT, 'preview-1209-1800-log.png' if w == 390 else 'preview-1209-1800-log-320.png')
            pg.screenshot(path=shot)
            one['shots']['log'] = shot
            # 채우기 두 줄(어제 · 방금 저장한 오늘) — 따로 한 장
            pg.evaluate("""() => {
              const q = document.querySelector('[data-quickfill]');
              if (q) window.scrollTo(0, Math.max(0, q.getBoundingClientRect().top + window.scrollY - 140));
            }""")
            pg.wait_for_timeout(500)
            shot = os.path.join(OUT, 'preview-1209-1800-log-fill.png' if w == 390 else 'preview-1209-1800-log-fill-320.png')
            pg.screenshot(path=shot)
            one['shots']['logFill'] = shot

            # 방금 저장한 기록 줄을 실제로 눌러 채우기
            try:
                pg.locator('[data-act="quick-fill-last"]').first.click(timeout=3000)
                pg.wait_for_timeout(700)
                filled = pg.evaluate("""() => {
                  const d = BM.app.ctx.store.state.drafts.log;
                  return { minutes: d.minutes, done: (d.done || []).join(','), cond: d.cond };
                }""")
                check('③ 누르면 방금 저장한 값(45분·드라이브)으로 채운다', filled['minutes'] == 45 and '드라이브' in filled['done'], filled)
            except Exception as e:  # noqa
                check('③ 방금 저장한 기록 줄 누르기', False, str(e)[:200])

            # ---------- 넘침 · 콘솔 ----------
            final_over = pg.evaluate("""() => {
              const bad = [];
              document.querySelectorAll('*').forEach(el => {
                const r = el.getBoundingClientRect();
                if (r.width > 0 && (r.right > window.innerWidth + 1 || r.left < -1)) {
                  const cs = getComputedStyle(el);
                  if (cs.position === 'fixed' || cs.overflow === 'hidden') return;
                  if (el.closest('.sheet') || el.closest('#sheet')) return;
                  bad.push((el.className || el.tagName) + ':' + Math.round(r.right));
                }
              });
              return { doc: document.documentElement.scrollWidth - document.documentElement.clientWidth, bad: bad.slice(0, 6) };
            }""")
            check('가로 넘침 0(전체)', final_over['doc'] <= 0, final_over)
            check('콘솔 오류 0', len(console) == 0, console[:4])
            check('페이지 예외 0', len(pageerr) == 0, pageerr[:4])

            one['console'] = console[:10]
            one['pageErrors'] = pageerr[:10]
            report['viewports'].append(one)
            ctx.close()
        browser.close()

    fails = [c for v in report['viewports'] for c in v['checks'] if not c['ok']]
    report['fail'] = len(fails)
    print('\n== %d checks · 실패 %d ==' % (sum(len(v['checks']) for v in report['viewports']), len(fails)), flush=True)
    with open(os.path.join(OUT, 'preview-1209-1800-report.json'), 'w', encoding='utf-8') as f:
        json.dump(report, f, ensure_ascii=False, indent=1)
    return 0 if not fails else 1


if __name__ == '__main__':
    raise SystemExit(main())
