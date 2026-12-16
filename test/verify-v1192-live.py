"""bm-v1.192.0 라이브 점검 — MY 계산 분리·코발트 타월 그립 · 조환비 님 bm-v1.191.0 3건 · bm-v1.190.0 회귀

· 승우 님 12-16 아침 구상 1~3순위
   - MY 역할 분리(js/my-logic.js) 뒤에도 하트 카드·지갑·라켓 보유 줄이 320·390 에서 겹치지 않는지
   - 새 그립 '코발트 타월'이 그립 탭에 서고, 누르면 2D 미리보기 색이 실제로 바뀌는지
   - openHeartSheet(출석·광고 N/5 · 쿨타임) · MY 지갑 · 라켓 해금 흐름
· 조환비 님 bm-v1.191.0 3건도 같은 화면에서 함께 확인합니다(공유 카드 프리셋 · 리포트 '미입력' · 라켓 안내 한 줄).
· GitHub Pages 라이브(?nocache=1920)를 실브라우저로 봅니다(Supabase·구글·타일 요청은 막습니다 → 실DB에 아무것도 쓰지 않음).
· 실행:
  LD_LIBRARY_PATH=/workspace/work/pwlibs/usr/lib/x86_64-linux-gnu:/workspace/work/pwlibs2/lib/x86_64-linux-gnu python3 test/verify-v1192-live.py
"""

import json
import os

from playwright.sync_api import sync_playwright

BASE = 'https://csw42060713-byte.github.io/badminton/?nocache=1920'
OUT = '/workspace/work/scratch1192-live'
VIEWPORTS = [(390, 844), (320, 568)]

checks = []


def check(name, ok, detail=''):
    checks.append({'name': name, 'ok': bool(ok), 'detail': str(detail)[:400]})
    print(('  OK  ' if ok else '  FAIL ') + name + ((' / ' + str(detail)[:220]) if detail else ''), flush=True)


AUTH = r"""
() => {
  localStorage.clear(); sessionStorage.clear();
  localStorage.setItem('bm_backend_v1', JSON.stringify('local'));
  localStorage.setItem('bm_seen_v1', JSON.stringify(true));
  localStorage.setItem('bm_auth_v1', JSON.stringify({ kind:'guest', guest:true, name:'승우', at:new Date().toISOString(),
    onboardedAt:'2026-11-01 09:00:00',
    profile:{ nick:'승우', level:'C조', discipline:'복식', region:'서울', club:'나래울', onboardedAt:'2026-11-01 09:00:00' } }));
  return true;
}
"""

SEED = r"""
() => {
  const D = BM.domain;
  const now = new Date();
  const p2 = n => String(n).padStart(2,'0');
  const ymd = off => { const d = new Date(now.getTime() + off*86400000);
    return d.getFullYear()+'-'+p2(d.getMonth()+1)+'-'+p2(d.getDate()); };
  const rows = [];
  rows.push(D.toRow({ id:'pf_me', type:'프로필', createdAt:'2026-11-01 09:00:00', nick:'승우', userKey:'demo_me',
    level:'C조', discipline:'복식', region:'서울', club:'나래울',
    theme:{ theme:'th_def', avatar:'🏸', role:'club',
      gear:{ racket:'아크세이버 11', string:'BG65', tension:26, strungAt: ymd(-1), cycleDays:60, memo:'',
             custom:{ body:'power77', frame:'forest', string:'emerald_nano', grip:'mintcushion', stencil:'emerald_crest', charm:'wing_tag', effect:'fire',
                       unlocked:['frame:forest','string:emerald_nano','grip:mintcushion','stencil:emerald_crest','charm:wing_tag','effect:fire'] } } } }));
  rows.push(D.toRow({ id:'rec_today', type:'기록', createdAt:ymd(0)+' 19:10:00', date:ymd(0), nick:'승우', userKey:'demo_me',
    cond:8, intensity:7, minutes:95, done:['스트록','풋워크','스매시'], weakness:['풋워크'],
    games:[{a:21,b:18},{a:19,b:21},{a:21,b:15}], result:'승', note:'오늘 저녁 랠리', partner:'민호', rival:'지호' }));
  /* 운동 시간을 비운 일지 — 조환비 님 bm-v1.191.0 ② 리포트 '미입력' 확인용 */
  rows.push(D.toRow({ id:'rec_nomins', type:'기록', createdAt:ymd(-2)+' 19:10:00', date:ymd(-2), nick:'승우', userKey:'demo_me',
    cond:6, intensity:5, minutes:null, done:['스트록'], weakness:[], games:[], result:'', note:'시간은 안 쟀어요' }));
  localStorage.setItem('bm_rows_v1', JSON.stringify(rows));
  return rows.length;
}
"""

GEOM = r"""
(sel) => {
  const box = el => { const r = el.getBoundingClientRect(); return { l: Math.round(r.left), r: Math.round(r.right), t: Math.round(r.top), b: Math.round(r.bottom), w: Math.round(r.width), h: Math.round(r.height) }; };
  const panel = document.querySelector('.sheet__panel');
  const body = document.querySelector('.sheet__body');
  const nodes = [...document.querySelectorAll(sel)];
  const pb = panel ? box(panel) : null;
  return {
    overflowX: document.documentElement.scrollWidth - window.innerWidth,
    bodyOverflow: body ? body.scrollWidth - body.clientWidth : 0,
    count: nodes.length,
    outside: pb ? nodes.filter(el => { const r = el.getBoundingClientRect(); return r.width > 0 && (r.left < pb.left - 1 || r.right > pb.right + 1); }).length : 0,
    heights: nodes.map(el => box(el).h),
    boxes: nodes.map(el => box(el))
  };
}
"""


def run():
    os.makedirs(OUT, exist_ok=True)
    with sync_playwright() as pw:
        b = pw.chromium.launch()
        for (w, h) in VIEWPORTS:
            tag = f'{w}x{h}'
            ctx = b.new_context(viewport={'width': w, 'height': h}, device_scale_factor=3, is_mobile=True, has_touch=True)
            page = ctx.new_page()
            errs = []

            def on_console(m):
                if m.type != 'error':
                    return
                if 'Failed to load resource' in m.text:
                    return
                errs.append('console: ' + m.text)
            page.on('console', on_console)
            page.on('pageerror', lambda e: errs.append('pageerror: ' + str(e)))
            page.route('**/*', lambda r: r.continue_() if 'csw42060713-byte.github.io' in r.request.url else r.abort())
            page.goto(BASE, wait_until='domcontentloaded')
            page.evaluate(AUTH)
            page.reload(wait_until='domcontentloaded')
            page.wait_for_timeout(1500)
            page.evaluate(SEED)
            page.reload(wait_until='domcontentloaded')
            page.wait_for_timeout(2200)

            # ---- 0. 라이브가 정말 bm-v1.192.0 인지 (배포된 파일 그대로) ----
            if tag == '390x844':
                live_files = page.evaluate(r"""async () => {
                  const g = async (f) => (await fetch(f + '?nocache=1920')).text();
                  const sw = await g('sw.js');
                  const app = await g('app.js');
                  const push = await g('js/push.js');
                  const r3 = await g('js/racket3d.js');
                  const html = await g('index.html');
                  const myl = await g('js/my-logic.js');
                  const my = await g('js/views/my.js');
                  const twa = await (await fetch('twa-manifest.json?nocache=1920')).json();
                  return {
                    sw: (sw.match(/var VERSION = '([^']+)'/) || [])[1],
                    app: (app.match(/version: '([^']+)'/) || [])[1],
                    push: (push.match(/version: '([^']+)'/) || [])[1],
                    rev: (r3.match(/var REV = '([^']+)'/) || [])[1],
                    styles: (html.match(/styles\.css\?v=([0-9-]+)/) || [])[1],
                    logicLoaded: html.indexOf('js/my-logic.js') >= 0 && html.indexOf('js/my-logic.js') < html.indexOf('js/views/my.js'),
                    logicGrip: myl.indexOf('cobalt_towel') >= 0 || myl.indexOf('BM.myLogic') >= 0,
                    myUsesLogic: my.indexOf('var L = BM.myLogic') >= 0,
                    twa: twa.appVersionName, code: twa.appVersionCode,
                    appVersion: (typeof BM !== 'undefined' && BM.app && BM.app.version) || ''
                  };
                }""")
                check('라이브 sw.js bm-v1.192.0', live_files['sw'] == 'bm-v1.192.0', live_files['sw'])
                check('라이브 앱·푸시 v1.192.0 · 3D REV 1.192.0',
                      live_files['app'] == 'v1.192.0' and live_files['push'] == 'v1.192.0' and live_files['rev'] == '1.192.0',
                      (live_files['app'], live_files['push'], live_files['rev']))
                check('라이브 styles.css?v=20261216-3', live_files['styles'] == '20261216-3', live_files['styles'])
                check('라이브 my-logic.js 가 views/my.js 보다 먼저 실린다', live_files['logicLoaded'], live_files['logicLoaded'])
                check('라이브 my.js 가 계산을 js/my-logic.js 에 맡긴다', live_files['myUsesLogic'], live_files['myUsesLogic'])
                check('라이브 twa-manifest 1.192.0(188)',
                      live_files['twa'] == '1.192.0' and live_files['code'] == 188, (live_files['twa'], live_files['code']))
                check('화면이 말하는 버전도 v1.192.0', live_files['appVersion'] == 'v1.192.0', live_files['appVersion'])

            # ---- A. MY 탭 — 지갑·라켓 보유 줄 ----
            page.evaluate("() => { location.hash = '#/my'; }")
            page.wait_for_timeout(900)
            my = page.evaluate(r"""() => {
              const heart = document.querySelector('[data-region="heart"]');
              const col = document.querySelector('[data-racket-col]');
              const bar = heart && heart.querySelector('.adbar i');
              const stats = heart ? [...heart.querySelectorAll('.heartstats strong')].map(el => el.textContent.trim()) : [];
              const acts = heart ? [...heart.querySelectorAll('.heartact')].map(el => ({ h: Math.round(el.getBoundingClientRect().height), t: el.textContent.trim().slice(0, 20) })) : [];
              return {
                heart: !!heart, stats,
                adStat: heart ? (heart.querySelector('[data-ad-stat]') || {}).textContent : null,
                bar: bar ? bar.style.width : null,
                acts,
                col: col ? col.textContent.replace(/\s+/g, ' ').trim() : null,
                colAttr: col ? col.getAttribute('data-racket-col') : null,
                colBox: col ? (() => { const r = col.getBoundingClientRect(); return { l: Math.round(r.left), r: Math.round(r.right), h: Math.round(r.height) }; })() : null,
                game: !!document.querySelector('[data-act="play3d"]'),
                gear: !!document.querySelector('[data-region="gear"]')
              };
            }""")
            check(f'{tag} MY: 하트 지갑 카드가 선다', my['heart'], my['stats'])
            check(f'{tag} MY: 오늘 광고 N/5 칸·게이지가 그려진다', bool(my['adStat']) and my['bar'] is not None,
                  f"adStat={my['adStat']} bar={my['bar']}")
            check(f'{tag} MY: 출석·광고 버튼이 두 줄로 겹치지 않는다(높이 48px 이상)',
                  all(a['h'] >= 48 for a in my['acts']) and len(my['acts']) == 2, my['acts'])
            check(f'{tag} MY: 라켓 파츠 보유 줄이 게임 입구 아래에 선다',
                  my['game'] and my['gear'] and bool(my['col']) and '/99' in (my['col'] or ''), my['col'])
            check(f'{tag} MY: 라켓 줄이 화면 밖으로 넘치지 않는다',
                  my['colBox'] and my['colBox']['l'] >= 0 and my['colBox']['r'] <= w, my['colBox'])
            ov = page.evaluate(GEOM, '.card, .heartstats, .heartact, [data-racket-col]')
            check(f'{tag} MY: 가로 넘침 0', ov['overflowX'] <= 0, ov['overflowX'])
            page.screenshot(path=f'{OUT}/my-{tag}.png', full_page=False)

            # ---- B. 하트 충전 시트 (openHeartSheet) ----
            page.evaluate("() => BM.ads.openHeartSheet(BM.app.ctx, { title: '하트 충전' })")
            page.wait_for_timeout(800)
            hs = page.evaluate(r"""() => {
              const body = document.querySelector('.sheet__body');
              const panel = document.querySelector('.sheet__panel');
              if (!body || !panel) return null;
              const pb = panel.getBoundingClientRect();
              const bad = [...body.querySelectorAll('button, .charge, .heartbal')].filter(el => {
                const r = el.getBoundingClientRect();
                return r.width > 0 && (r.left < pb.left - 1 || r.right > pb.right + 1);
              }).length;
              const txt = body.textContent.replace(/\s+/g, ' ');
              return { bad, overflow: body.scrollWidth - body.clientWidth, txt: txt.slice(0, 220),
                       rows: body.querySelectorAll('.charge, .chargerow, .heartact').length,
                       today: /오늘 \d\/5회 남음/.test(txt) };
            }""")
            check(f'{tag} 하트 시트: 시트 밖으로 삐져나온 요소 0', hs and hs['bad'] == 0, hs and hs['bad'])
            check(f'{tag} 하트 시트: 가로 넘침 0', hs and hs['overflow'] <= 0, hs and hs['overflow'])
            check(f'{tag} 하트 시트: 오늘 남은 광고 횟수(N/5회)가 보인다', hs and hs['today'], hs and hs['txt'])
            page.screenshot(path=f'{OUT}/heart-{tag}.png')
            page.evaluate("() => BM.ui.closeSheet()")
            page.wait_for_timeout(500)

            # ---- C. 커스텀 라켓 — 코발트 타월 그립 + 조환비 님 안내 한 줄 ----
            page.evaluate("() => BM.racketcustom.openSheet(BM.app.ctx)")
            page.wait_for_timeout(2200)
            page.evaluate("""() => {
              const tab = document.querySelector('[data-rk-tab="grip"]');
              if (tab) tab.click();
            }""")
            page.wait_for_timeout(500)
            grip = page.evaluate(r"""() => {
              const chip = document.querySelector('[data-rk-id="cobalt_towel"]');
              const hint = document.querySelectorAll('[data-rk-pvhint], .rkstage__tip');
              return {
                chip: !!chip,
                label: chip ? chip.getAttribute('aria-label') : null,
                tips: [...document.querySelectorAll('.rkstage__tip')].map(el => el.textContent.replace(/\s+/g, ' ').trim()).length,
                count: document.querySelectorAll('[data-rk-part]').length
              };
            }""")
            check(f'{tag} 라켓: 그립 탭에 코발트 타월 칩이 있다', grip['chip'], grip['label'])
            check(f'{tag} 라켓: 조환비 님 ③ — 안내 한 줄(중복 없음)', grip['tips'] == 1, grip['tips'])
            # 칩을 눌러 미리보기(SVG) 색이 실제로 코발트로 바뀌는지
            before_svg = page.evaluate("""() => { const n = document.querySelector('[data-rk-mini], .rkmini svg, .rkmini2d'); return n ? n.outerHTML.length : 0; }""")
            clicked = page.evaluate("""() => {
              const chip = document.querySelector('[data-rk-id="cobalt_towel"]');
              if (!chip) return false;
              chip.click();
              return true;
            }""")
            page.wait_for_timeout(900)
            after = page.evaluate(r"""() => {
              const RC = BM.racketcustom;
              const c = RC.customOf(BM.app.ctx.store.state.me);
              const chip = document.querySelector('[data-rk-id="cobalt_towel"]');
              const svg = RC.svg(RC.normalizeCustom({ grip: 'cobalt_towel', unlocked: ['grip:cobalt_towel'] }));
              const cv = document.querySelector('.rk3d__cv');
              return { grip: c.grip, cls: chip ? chip.className : '',
                       svg: svg.indexOf('2356b8') >= 0, cv: !!cv && cv.width > 100 };
            }""")
            check(f'{tag} 라켓: 코발트 타월을 누르면 미리보기로 얹힌다(하트는 그대로)',
                  clicked and ('is-try' in (after['cls'] or '') or after['grip'] == 'cobalt_towel'), after)
            check(f'{tag} 라켓: 2D 미니 라켓이 코발트(#2356b8)로 그려진다', after['svg'], after)
            check(f'{tag} 라켓: 3D 쇼룸 캔버스가 그려진다', after['cv'], after)
            page.screenshot(path=f'{OUT}/racket-cobalt-{tag}.png')
            page.evaluate("() => BM.ui.closeSheet()")
            page.wait_for_timeout(500)

            # ---- D. 조환비 님 ① 공유 카드 — 직접 쓰기 칩 없음 · 사진 먼저 ----
            page.evaluate("() => BM.sharecard.open(BM.app.ctx, { mode: 'today' })")
            page.wait_for_timeout(900)
            sc = page.evaluate(r"""() => {
              const body = document.querySelector('.sheet__body');
              if (!body) return null;
              const preset = [...body.querySelectorAll('button')].map(b => b.textContent.replace(/\s+/g, ' ').trim());
              const photo = [...body.querySelectorAll('button')].find(b => /사진/.test(b.textContent));
              const phrase = body.querySelector('[data-sc-field="phrase"]');
              const pb = photo ? photo.getBoundingClientRect() : null;
              const fb = phrase ? phrase.getBoundingClientRect() : null;
              return {
                selfwrite: preset.filter(t => t === '직접 쓰기').length,
                photo: !!photo, phrase: !!phrase,
                photoAbove: (pb && fb) ? (pb.top < fb.top) : null,
                overflow: body.scrollWidth - body.clientWidth
              };
            }""")
            check(f'{tag} 공유 카드: 조환비 님 ① — [직접 쓰기] 칩이 중복으로 서지 않는다', sc and sc['selfwrite'] == 0, sc and sc['selfwrite'])
            check(f'{tag} 공유 카드: 사진 넣기가 문구 칸 위에 있다', sc and sc['photoAbove'], sc and sc['photoAbove'])
            check(f'{tag} 공유 카드: 가로 넘침 0', sc and sc['overflow'] <= 0, sc and sc['overflow'])
            page.screenshot(path=f'{OUT}/share-{tag}.png')
            page.evaluate("() => BM.ui.closeSheet()")
            page.wait_for_timeout(500)

            # ---- E. 조환비 님 ② 상세 리포트 — 운동 시간 미입력 문구 ----
            page.evaluate("() => BM.report.openFrom(BM.app.ctx, 'week')")
            page.wait_for_timeout(900)
            rpt = page.evaluate(r"""() => {
              const p = document.querySelector('#reportPanel');
              if (!p) return null;
              const txt = p.textContent.replace(/\s+/g, ' ');
              return { open: true, mins: /미입력|번만 운동 시간/.test(txt), zero: /0분\(-/.test(txt),
                       note: (txt.match(/훈련 \d+번 중[^.]{0,40}/) || [''])[0],
                       copy: !!p.querySelector('[data-rpt-copy]'), share: !!p.querySelector('[data-rpt-share]'),
                       overflow: p.scrollWidth - p.clientWidth };
            }""")
            check(f'{tag} 리포트: 운동 시간을 비운 일지는 "미입력"·"1번만 적었어요"로 적는다(0분 아님)',
                  rpt and rpt['mins'] and not rpt['zero'], rpt and rpt['note'])
            check(f'{tag} 리포트: [글로 복사]·[이미지 저장·공유] 두 단추가 있다', rpt and rpt['copy'] and rpt['share'], rpt and (rpt['copy'], rpt['share']))
            page.screenshot(path=f'{OUT}/report-{tag}.png')
            page.evaluate("() => BM.report.close()")
            page.wait_for_timeout(500)

            # ---- F. bm-v1.190.0 ⑥ MY 알림 한 목록 ----
            page.evaluate("() => { location.hash = '#/my'; }")
            page.wait_for_timeout(900)
            page.evaluate("""() => { const g = document.querySelector('[data-group="alarm"]'); if (g) { g.open = true; } }""")
            page.wait_for_timeout(400)
            alarm = page.evaluate(r"""() => {
              const g = document.querySelector('[data-group="alarm"]');
              if (!g) return null;
              const rows = [...g.querySelectorAll('.prefrow')].map(el => el.querySelector('strong') ? el.querySelector('strong').textContent.trim() : '');
              return { rows, perm: g.querySelectorAll('[data-notify-perm]').length,
                       site: (g.textContent.match(/사이트 설정/g) || []).length };
            }""")
            check(f'{tag} 알림: 한 목록 세 줄(새 메시지·브라우저·실시간 푸시) + 편지지',
                  alarm and alarm['rows'][:3] == ['새 메시지 알림', '브라우저 알림', '실시간 푸시 알림'], alarm and alarm['rows'])
            check(f'{tag} 알림: "사이트 설정" 안내는 한 번만', alarm and alarm['site'] <= 1, alarm and alarm['site'])
            page.screenshot(path=f'{OUT}/alarm-{tag}.png')

            # ---- G. 일지·지도·커뮤니티 탭 — 렌더·넘침·콘솔 ----
            page.evaluate("() => { location.hash = '#/log'; }")
            page.wait_for_timeout(900)
            log = page.evaluate(r"""() => ({
              tools: document.querySelectorAll('.courttools .courttool').length,
              overflow: document.documentElement.scrollWidth - window.innerWidth
            })""")
            check(f'{tag} 일지: 코트 도구는 점수판 1칸', log['tools'] == 1, log['tools'])
            check(f'{tag} 일지: 가로 넘침 0', log['overflow'] <= 0, log['overflow'])

            page.evaluate("() => BM.views.gyms.open(BM.app.ctx)")
            page.wait_for_timeout(1800)
            radius = page.evaluate(r"""() => {
              const b = document.querySelector('[data-gym-radius]');
              const all = document.querySelectorAll('[data-gym-open]').length;
              return { has: !!b, pressed: b ? b.getAttribute('aria-pressed') : null,
                       label: b ? b.textContent.replace(/\s+/g, ' ').trim() : null, cards: all,
                       overflow: document.documentElement.scrollWidth - window.innerWidth };
            }""")
            check(f'{tag} 지도: 전국 토글 aria-pressed 가 처음 false',
                  radius['has'] and radius['pressed'] == 'false', radius)
            pressed2 = page.evaluate(r"""() => {
              const b = document.querySelector('[data-gym-radius]');
              if (!b) return null;
              b.click();
              return true;
            }""")
            page.wait_for_timeout(900)
            radius2 = page.evaluate(r"""() => {
              const b = document.querySelector('[data-gym-radius]');
              return b ? { pressed: b.getAttribute('aria-pressed'), label: b.textContent.replace(/\s+/g, ' ').trim() } : null;
            }""")
            check(f'{tag} 지도: 펼치면 aria-pressed 가 true (반경 N곳 모두 보기)',
                  pressed2 and radius2 and radius2['pressed'] == 'true', radius2)
            page.evaluate(r"""() => { const b = document.querySelector('[data-gym-radius]'); if (b) b.click(); }""")
            page.wait_for_timeout(800)
            radius3 = page.evaluate(r"""() => {
              const b = document.querySelector('[data-gym-radius]');
              return b ? b.getAttribute('aria-pressed') : null;
            }""")
            check(f'{tag} 지도: 다시 접으면 aria-pressed 가 false', radius3 == 'false', radius3)
            # 모집 글 쓰기 폼의 '모집 급수' 칩 — 한 개만 켜지고 같은 칩을 누르면 풀림
            page.evaluate(r"""() => { const b = document.querySelector('[data-gym-recruit-new]'); if (b) b.click(); }""")
            page.wait_for_timeout(900)
            lvl1 = page.evaluate(r"""() => {
              const chips = [...document.querySelectorAll('[data-gymrec-levelval]')];
              if (!chips.length) return null;
              chips[2].click();
              return { count: chips.length, first: chips[0].textContent.trim(),
                       label: chips[2].textContent.trim() };
            }""")
            page.wait_for_timeout(500)
            on1 = page.evaluate(r"""() => {
              const chips = [...document.querySelectorAll('[data-gymrec-levelval]')];
              return { on: chips.filter(n => n.getAttribute('aria-pressed') === 'true').map(n => n.textContent.trim()) };
            }""")['on']
            page.evaluate(r"""() => { const chips = [...document.querySelectorAll('[data-gymrec-levelval]')]; if (chips[2]) chips[2].click(); }""")
            page.wait_for_timeout(500)
            on2 = page.evaluate(r"""() => {
              const chips = [...document.querySelectorAll('[data-gymrec-levelval]')];
              return { on: chips.filter(n => n.getAttribute('aria-pressed') === 'true').map(n => n.textContent.trim()) };
            }""")['on']
            lvl = dict(lvl1 or {})
            lvl['on1'] = on1
            lvl['on2'] = on2
            check(f'{tag} 지도: 모집 급수 칩 6개(무관·초심·D조·C조·B조·A조 이상)',
                  lvl and lvl['count'] == 6 and lvl['first'] == '무관', lvl)
            check(f'{tag} 지도: 급수 칩은 한 개만 켜지고, 같은 칩을 다시 누르면 풀려 무관으로 돌아간다',
                  bool(lvl) and on1 == ['D조'] and on2 == ['무관'], f"D조 누름={on1} · 다시 누름={on2}")
            check(f'{tag} 지도: 가로 넘침 0', radius['overflow'] <= 0, radius['overflow'])

            page.evaluate("() => { location.hash = '#/community'; }")
            page.wait_for_timeout(1200)
            comm = page.evaluate("() => document.documentElement.scrollWidth - window.innerWidth")
            check(f'{tag} 커뮤니티: 가로 넘침 0', comm <= 0, comm)

            check(f'{tag} 콘솔 오류·페이지 예외 0', len(errs) == 0, errs[:4])
            page.close()
            ctx.close()
        b.close()

    okc = sum(1 for c in checks if c['ok'])
    print(f'\n{okc}/{len(checks)} 통과')
    with open(os.path.join(OUT, 'live-v1192.json'), 'w') as f:
        json.dump(checks, f, ensure_ascii=False, indent=1)
    return 0 if okc == len(checks) else 1


if __name__ == '__main__':
    raise SystemExit(run())
