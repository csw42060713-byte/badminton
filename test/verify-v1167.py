#!/usr/bin/env python3
"""bm-v1.167.2 검증 — 각오 배경 제거 + 라켓 줄 상태(실제 스트링 나이) 로컬 실브라우저 점검.

  390×844 · 320×568 각각에서
   ① 라켓 꾸미기 시트: 각오 배경(접힘 카드·사자성어 칩·입력칸·3D 세로 한자·낙관)이 하나도 없다
      · '저장·공유' 접힘 한 줄만, 그 안에 3D 카드 · 3D 랠리 · 📱 9:16 배경화면 · 폰 바탕화면
      · 접힘 바로 뒤가 파츠 고르기
   ② 예전 저장값(theme.gear.custom.solo·daily)이 남아 있어도 화면이 깨지지 않는다
   ③ 9:16 배경화면 저장 → 미리보기 시트에 1080×1920 그림이 뜨고 글자 없이 라켓만
   ④ 줄 상태: 교체 시기 지남(✂️ + 오늘 새 줄로 갈았어요) / 오늘 갈음(🔥 새 줄) /
      일지만 있고 라켓 기록 없음(📝, 일지 회복 버튼 없음)
   ⑤ 가로 넘침 0 · 콘솔 오류 0

  실행: python3 -m http.server 8765 & BASE=http://127.0.0.1:8765/index.html \
        python3 test/verify-v1167.py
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
            pg.goto(BASE + '?nocache=1167', wait_until='load')
            booted = False
            for _try in range(4):
                try:
                    pg.wait_for_function('() => window.BM && BM.app && BM.app.ctx', timeout=15000)
                    booted = True
                    break
                except Exception:
                    pg.reload(wait_until='load')
            one = {'w': w, 'h': h, 'checks': [], 'shots': {}}
            if not booted:
                one['checks'].append({'name': '앱 부팅', 'ok': False,
                                      'detail': pg.evaluate('() => document.body.innerText.slice(0,120)')})
                report['viewports'].append(one)
                ctx.close()
                continue
            pg.wait_for_timeout(1500)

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
                    c.first.click(timeout=1500)
                except Exception:
                    break
                pg.wait_for_timeout(150)

            # ---------- ② 예전 각오 저장값이 남은 라켓으로 시트 열기 ----------
            pg.evaluate("""() => {
              const S = BM.racketcustom, st = BM.app.ctx.store.state;
              const c = S.normalizeCustom({ body: 'power77', frame: 'matte', string: 'lime', grip: 'black',
                stencil: 'none', charm: 'none', effect: 'none' });
              st.me.theme = st.me.theme || {};
              st.me.theme.gear = Object.assign({}, st.me.theme.gear || {}, {
                custom: Object.assign({}, c, { solo: 'jagang', daily: '스텝 20분\\n스매시 100개' }),
                strungAt: (() => { const d = new Date(); d.setDate(d.getDate() - 45); return BM.util.ymd(d); })(),
                cycleDays: 30, string: 'BG80', tension: 26
              });
              st.me.gear = Object.assign({}, st.me.gear || {}, st.me.theme.gear);
              S.openSheet(BM.app.ctx);
            }""")
            pg.wait_for_timeout(2200)

            geom = pg.evaluate("""() => {
              const sheet = document.querySelector('.rksheet');
              const kids = sheet ? Array.from(sheet.children).map(e => e.getAttribute('data-rk-fold') ? ('fold:' + e.getAttribute('data-rk-fold')) : e.className.split(' ')[0]) : [];
              const box = s => { const e = document.querySelector(s); if (!e) return null;
                const r = e.getBoundingClientRect(); return { top: Math.round(r.top), h: Math.round(r.height) }; };
              const share = document.querySelector('[data-rk-fold="share"]');
              return {
                kids: kids,
                folds: document.querySelectorAll('[data-rk-fold]').length,
                mottoFold: document.querySelectorAll('[data-rk-fold="motto"]').length,
                rkmotto: document.querySelectorAll('.rkmotto').length,
                rkposter: document.querySelectorAll('[data-rk-poster]').length,
                hanja: document.querySelectorAll('.rkposter__han i').length,
                dailyInput: document.querySelectorAll('[data-rk-daily-input]').length,
                soloChips: document.querySelectorAll('[data-rk-solo]').length,
                shareOpen: share ? share.open : null,
                bragIn: !!document.querySelector('[data-rk-fold="share"] .rkbrag'),
                playIn: !!document.querySelector('[data-rk-fold="share"] .rkplay'),
                dlIn: !!document.querySelector('[data-rk-fold="share"] [data-rk-poster-save]'),
                wpIn: !!document.querySelector('[data-rk-fold="share"] .rkwp'),
                wpCount: document.querySelectorAll('.rkwp').length,
                shareBox: box('[data-rk-fold="share"]'),
                pickBox: box('[data-rk-pick]'),
                pickInBody: document.querySelectorAll('.sheet__body [data-rk-pick]').length,
                stateBadge: (document.querySelector('[data-rk-state]') || {}).getAttribute
                  ? document.querySelector('[data-rk-state]').getAttribute('data-rk-state') : null,
                stateText: (document.querySelector('.rkstate') || {}).innerText || '',
                recoverBtns: Array.from(document.querySelectorAll('[data-rk-recover]')).map(e => e.getAttribute('data-rk-recover')),
                ageText: (document.querySelector('.rkage') || {}).innerText || ''
              };
            }""")
            check('① 접힘은 저장·공유 한 줄', geom['folds'] == 1 and geom['mottoFold'] == 0, geom['kids'])
            check('① 3D와 파츠 사이 = 접힘 한 줄', geom['kids'][geom['kids'].index('rk3d') + 1:geom['kids'].index('rkpick')] == ['fold:share'], geom['kids'])
            check('① 각오 카드·칩·입력·한자 0', geom['rkmotto'] == 0 and geom['soloChips'] == 0
                  and geom['dailyInput'] == 0 and geom['rkposter'] == 0 and geom['hanja'] == 0, geom)
            check('② 예전 solo·daily 저장값이 있어도 화면 그대로', geom['shareOpen'] is False)
            check('① 접힘 안에 자랑·랠리·9:16·바탕화면', geom['bragIn'] and geom['playIn'] and geom['dlIn'] and geom['wpIn'] and geom['wpCount'] == 1)
            check('④ 줄 상태 = 교체 시기(✂️)', geom['stateBadge'] == 'broken' and '줄 교체 시기' in geom['stateText']
                  and geom['recoverBtns'] == ['restring'], geom['stateText'].replace('\n', ' | '))
            check('④ 일지 회복 버튼·문구 없음', '일지' not in geom['stateText'] and '회복' not in geom['stateText'], geom['stateText'])
            check('화면 넘침 0', overflow() == 0, overflow())

            pg.screenshot(path=os.path.join(OUT, 'live-1167-sheet-%d.png' % w))

            # 접힘을 펼쳐 9:16 단추가 실제로 서는지
            pg.evaluate("""() => { const d = document.querySelector('[data-rk-fold="share"]'); if (d) d.open = true; }""")
            pg.wait_for_timeout(500)
            opened = pg.evaluate("""() => {
              const b = document.querySelector('[data-rk-poster-save]');
              if (!b) return null;
              const r = b.getBoundingClientRect();
              return { h: Math.round(r.height), label: b.innerText.replace(/\\s+/g, ' ') };
            }""")
            check('① 펼치면 9:16 저장 단추(44px 이상)', bool(opened) and opened['h'] >= 44, opened)
            pg.screenshot(path=os.path.join(OUT, 'live-1167-share-%d.png' % w))

            # ---------- ③ 9:16 미리보기 ----------
            pg.evaluate("""() => {
              const b = document.querySelector('[data-rk-poster-save]');
              if (b) b.click();
            }""")
            pg.wait_for_timeout(2600)
            prev = pg.evaluate("""() => {
              const img = document.querySelector('[data-rk-prev-img]');
              const title = (document.querySelector('.sheet__head') || {}).innerText || '';
              return {
                sheet: title.split('\\n')[0],
                img: img ? { w: img.naturalWidth, h: img.naturalHeight, src: String(img.src).slice(0, 22) } : null,
                note: (document.querySelector('.rkprev__note') || {}).innerText || '',
                hasHanjaNote: !!document.querySelector('[data-rk-prev]') && /글귀|운동/.test((document.querySelector('.rkprev__note') || {}).innerText || '')
              };
            }""")
            check('③ 9:16 미리보기 1080×1920', bool(prev['img']) and prev['img']['w'] == 1080 and prev['img']['h'] == 1920, prev['img'])
            check('③ 안내는 라켓만 담았다고', '라켓만' in prev['note'] and not prev['hasHanjaNote'], prev['note'])
            check('③ 그림 주소는 data:image/png', bool(prev['img']) and prev['img']['src'].startswith('data:image/png'), prev['img'] and prev['img']['src'])
            pg.screenshot(path=os.path.join(OUT, 'live-1167-poster-%d.png' % w))
            # 미리보기를 닫고 라켓 꾸미기로
            pg.evaluate("""() => { const b = document.querySelector('[data-rk-prev-back]'); if (b) b.click(); }""")
            pg.wait_for_timeout(1200)

            # ---------- ④ 오늘 새 줄 / 기록 없음 ----------
            fresh = pg.evaluate("""() => {
              const S = BM.racketcustom, st = BM.app.ctx.store.state;
              const g = Object.assign({}, st.me.theme.gear, { strungAt: BM.util.ymd(), cycleDays: 30 });
              st.me.theme.gear = g; st.me.gear = g;
              const c = S.conditionOf(st);
              return { level: c.level, title: c.title, line: c.line, state: c.gearState };
            }""")
            check('④ 오늘 갈면 🔥 새 줄(D+0)', fresh['level'] == 'prime' and fresh['state'] == 'ok', fresh)

            noGear = pg.evaluate("""() => {
              const S = BM.racketcustom, st = BM.app.ctx.store.state;
              st.me.theme.gear = Object.assign({}, st.me.theme.gear, { strungAt: '', cycleDays: 0 });
              st.me.gear = st.me.theme.gear;
              const c = S.conditionOf(st);
              const js = S.stageState(st);
              return { level: c.level, title: c.title, line: c.line, action: js.action, badge: js.badge };
            }""")
            check('④ 날짜 없으면 📝 날짜를 적으라는 안내', '줄 간 날짜' in noGear['line'] and noGear['action'] == '', noGear)
            dup = pg.evaluate("""() => {
              const st = BM.racketcustom, s = BM.app.ctx.store.state;
              s.me.theme.gear = Object.assign({}, s.me.theme.gear, { strungAt: '' });
              s.me.gear = s.me.theme.gear;
              st.openSheet(BM.app.ctx);
              return null;
            }""")
            pg.wait_for_timeout(1500)
            btns = pg.evaluate("""() => Array.from(document.querySelectorAll('[data-rk-recover],[data-rk-restring]'))
                .map(e => (e.getAttribute('data-rk-recover') || 'fix') + ':' + e.innerText.trim())""")
            check('④ 날짜 없을 때 교체 기록 단추는 하나', len(btns) == 1 and '오늘 갈았어요' in btns[0], btns)

            # 탭 5개 가로 넘침
            for tab in ['log', 'match', 'community', 'coach', 'my']:
                pg.evaluate("(t) => { if (BM.app.ctx.actions.setTab) BM.app.ctx.actions.setTab(t); }", tab)
                pg.wait_for_timeout(350)
                if overflow() != 0:
                    check('탭 넘침 %s' % tab, False, overflow())
            check('탭 5개 넘침 0', overflow() == 0, overflow())

            one['console'] = console[:8]
            one['pageerrors'] = pageerr[:8]
            check('콘솔 오류 0', len(console) == 0, console[:3])
            check('페이지 예외 0', len(pageerr) == 0, pageerr[:3])

            report['viewports'].append(one)
            ctx.close()
        browser.close()

    json.dump(report, open(os.path.join(OUT, 'v1167_local.json'), 'w'), ensure_ascii=False, indent=2)
    total = sum(len(v['checks']) for v in report['viewports'])
    good = sum(1 for v in report['viewports'] for c in v['checks'] if c['ok'])
    print('%d/%d 통과' % (good, total))


if __name__ == '__main__':
    main()
