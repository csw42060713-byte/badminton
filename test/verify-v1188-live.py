"""bm-v1.188.0 라이브 점검 — 공유 카드 문구 4줄(320·390) · 일지 코트 도구 · 하트 시트

· 승우 님 요청
   - 자세 비교를 빼고 일지 탭을 깔끔하게
   - 공유 카드 '내 문구 4줄 + 특대'가 작은 화면에서도 겹치지 않게
   - 하트 적립(MY 지갑) 흐름은 그대로
· 127.0.0.1 로 띄운 저장소를 그대로 봅니다(Supabase·구글·타일 요청은 막습니다 → 실DB에 아무것도 쓰지 않음).
· 실행:
  (저장소 루트에서) python3 -m http.server 8841 --bind 127.0.0.1 &
  LD_LIBRARY_PATH=/workspace/work/pwlibs/usr/lib/x86_64-linux-gnu:/workspace/work/pwlibs2/lib/x86_64-linux-gnu python3 test/local-v1188.py
"""

import json
import os

from playwright.sync_api import sync_playwright

BASE = 'https://csw42060713-byte.github.io/badminton/'
OUT = '/workspace/work/scratch1188-live'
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
             custom:{ body:'power77', frame:'forest', string:'emerald_nano', grip:'mintcushion', stencil:'emerald_crest', charm:'wing_tag', effect:'flare',
                       unlocked:['body:power77','frame:forest','string:emerald_nano','grip:mintcushion','stencil:emerald_crest','charm:wing_tag','effect:flare'] } } } }));
  rows.push(D.toRow({ id:'rec_today', type:'기록', createdAt:ymd(0)+' 19:10:00', date:ymd(0), nick:'승우', userKey:'demo_me',
    cond:8, intensity:7, minutes:95, done:['스트록','풋워크','스매시'], weakness:['풋워크'],
    games:[{a:21,b:18},{a:19,b:21},{a:21,b:15}], result:'승', note:'오늘 저녁 랠리', partner:'민호', rival:'지호' }));
  localStorage.setItem('bm_rows_v1', JSON.stringify(rows));
  return rows.length;
}
"""

GEOM = r"""
() => {
  const out = { overflowX: document.documentElement.scrollWidth - window.innerWidth, items: [] };
  const panel = document.querySelector('.sheet__panel');
  const box = (el) => { const r = el.getBoundingClientRect(); return { l: Math.round(r.left), r: Math.round(r.right), t: Math.round(r.top), b: Math.round(r.bottom), w: Math.round(r.width), h: Math.round(r.height) }; };
  const inside = (a, b) => !(a.r <= b.l || a.l >= b.r || a.b <= b.t || a.t >= b.b);
  const rows = [...document.querySelectorAll('.sc__linerow')];
  rows.forEach((row, i) => {
    const inp = row.querySelector('.sc__lineinput');
    const del = row.querySelector('.sc__linedel');
    const chips = row.querySelector('.sc__linesizes');
    const ib = box(inp), db = box(del), cb = box(chips);
    out.items.push({ i, input: ib, del: db, chips: cb,
      overlapInputDel: inside(ib, db), overlapInputChips: inside(ib, cb), overlapDelChips: inside(db, cb) });
  });
  const pbox = panel ? box(panel) : null;
  out.panel = pbox;
  out.rowOutside = out.items.filter(it => pbox && (it.input.l < pbox.l - 1 || it.input.r > pbox.r + 1)).length;
  out.bodyOverflowX = (() => {
    const b = document.querySelector('.sheet__body');
    return b ? b.scrollWidth - b.clientWidth : 0;
  })();
  const save = document.querySelector('[data-sc-save], .sc__save, [data-act="sc-save"]');
  out.save = save ? box(save) : null;
  const rowsBox = rows.length ? box(rows[rows.length - 1]) : null;
  out.saveUnderLastRow = (save && rowsBox) ? inside(box(save), rowsBox) : false;
  return out;
}
"""

CAP = r"""
() => {
  const cv = document.querySelector('.sc__canvas');
  if (!cv) return null;
  const g = cv.getContext('2d');
  const d = g.getImageData(0, 0, cv.width, cv.height).data;
  let h = 0;
  for (let i = 0; i < d.length; i += 97) h = (h * 31 + d[i]) % 2147483647;
  return h;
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
                # 우리가 막은 바깥 요청(구글·Supabase·폰트)은 'Failed to load resource' 로 찍힙니다 — 앱 오류가 아니므로 셉니다만 걸러 냅니다
                if m.type != 'error':
                    return
                if 'Failed to load resource' in m.text:
                    return
                errs.append('console: ' + m.text)
            page.on('console', on_console)
            page.on('pageerror', lambda e: errs.append('pageerror: ' + str(e)))
            page.route('**/*', lambda r: r.abort() if ('supabase.co' in r.request.url or 'google' in r.request.url or 'tile' in r.request.url) else r.continue_())
            page.goto(BASE + 'index.html', wait_until='domcontentloaded')
            page.evaluate(AUTH)
            page.reload(wait_until='domcontentloaded')
            page.wait_for_timeout(1500)
            page.evaluate(SEED)
            page.reload(wait_until='domcontentloaded')
            page.wait_for_timeout(2600)

            # ---- 버전·파일 확인 (라이브) ----
            ver = page.evaluate("""() => ({
              sw: !!navigator.serviceWorker,
              app: (window.BM && BM.app && BM.app.version) || '',
              cache: [...document.querySelectorAll('link[rel=stylesheet]')].map(l => l.getAttribute('href')).join(','),
              poseScript: !!document.querySelector('script[src*="pose.js"]'),
              poseLoaded: !!(window.BM && BM.pose)
            })""")
            check(f'{tag} 라이브: 앱 버전 v1.188.0', ver['app'] == 'v1.188.0', ver)
            check(f'{tag} 라이브: 스타일 캐시 20261215-1', 'styles.css?v=20261215-1' in ver['cache'], ver['cache'])
            check(f'{tag} 라이브: 자세 비교 스크립트·모듈 없음', (not ver['poseScript']) and (not ver['poseLoaded']), ver)

            # ---- A0. 스크롤·탭 전환이 실제로 움직이는지 ----
            page.evaluate("() => { location.hash = '#/log'; }")
            page.wait_for_timeout(700)
            moved = page.evaluate("""() => {
              window.scrollTo(0, 0);
              const before = window.scrollY;
              window.scrollTo(0, 420);
              const after = window.scrollY;
              return { before, after, locked: document.body.classList.contains('no-scroll'),
                       h: document.documentElement.scrollHeight, vh: innerHeight };
            }""")
            check(f'{tag} 스크롤이 실제로 움직인다', moved['after'] > moved['before'] and not moved['locked'], moved)

            # ---- A. 일지 탭: 코트 도구는 점수판 하나 ----
            page.evaluate("() => { location.hash = '#/log'; }")
            page.wait_for_timeout(900)
            tools = page.evaluate("""() => {
              const box = document.querySelector('.courttools');
              return { count: document.querySelectorAll('.courttools .courttool').length,
                       hasPose: !!document.querySelector('[data-act="open-pose"]'),
                       cols: box ? getComputedStyle(box).gridTemplateColumns : '',
                       poseScript: !!document.querySelector('script[src*="pose.js"]') };
            }""")
            check(f'{tag} 일지: 코트 도구는 점수판 1개', tools['count'] == 1, tools)
            check(f'{tag} 일지: 자세 비교 입구·스크립트 없음', (not tools['hasPose']) and (not tools['poseScript']), tools)
            check(f'{tag} 일지: 코트 도구가 한 칸(1열)', tools['cols'].split(' ').__len__() == 1, tools['cols'])
            page.screenshot(path=f'{OUT}/log-{tag}.png')

            # ---- B. 공유 카드: 4줄 + 특대 ----
            page.evaluate("() => BM.sharecard.open(BM.app.ctx, { mode:'today' })")
            page.wait_for_timeout(900)
            before = page.evaluate(CAP)
            page.evaluate("() => { const b = document.querySelector('[data-sc-lineadd]'); if (b) b.click(); }")
            page.wait_for_timeout(250)
            page.evaluate("() => { const b = document.querySelector('[data-sc-lineadd]'); if (b) b.click(); }")
            page.wait_for_timeout(250)
            page.evaluate("() => { const b = document.querySelector('[data-sc-lineadd]'); if (b) b.click(); }")
            page.wait_for_timeout(350)
            rows = page.evaluate("() => document.querySelectorAll('.sc__linerow').length")
            check(f'{tag} 카드 문구: 줄 3개를 더해 모두 4줄', rows == 3, f'rows={rows}')
            # 마지막 줄 글씨를 특대(XL)로 + 글자 채우기
            page.evaluate("""() => {
              const rows = [...document.querySelectorAll('.sc__linerow')];
              const last = rows[rows.length - 1];
              const inp = last.querySelector('.sc__lineinput');
              inp.value = '오늘은 풋워크 3시간';
              inp.dispatchEvent(new Event('input', { bubbles: true }));
              const chips = [...last.querySelectorAll('[data-sc-linesize]')];
              const xl = chips[chips.length - 1];
              if (xl) xl.click();
            }""")
            page.wait_for_timeout(400)
            geo = page.evaluate(GEOM)
            check(f'{tag} 카드 문구: 입력·삭제·크기 버튼이 서로 겹치지 않음',
                  all(not it['overlapInputDel'] and not it['overlapInputChips'] and not it['overlapDelChips'] for it in geo['items']),
                  geo['items'])
            check(f'{tag} 카드 문구: 4줄이 시트 안에 들어옴', geo['rowOutside'] == 0, geo['rowOutside'])
            check(f'{tag} 카드 문구: 가로 넘침 0', geo['overflowX'] <= 0 and geo['bodyOverflowX'] <= 0,
                  f"page={geo['overflowX']} sheetbody={geo['bodyOverflowX']}")
            check(f'{tag} 카드 문구: 저장 버튼이 마지막 줄에 가리지 않음', not geo['saveUnderLastRow'], geo['save'])
            page.screenshot(path=f'{OUT}/share-4lines-{tag}.png')

            # 빈 줄 → 미리보기 그대로(빈 줄은 카드에 안 그려짐)
            filled = page.evaluate(CAP)
            page.evaluate("""() => {
              const rows = [...document.querySelectorAll('.sc__linerow')];
              const inp = rows[rows.length - 1].querySelector('.sc__lineinput');
              inp.value = '   ';
              inp.dispatchEvent(new Event('input', { bubbles: true }));
            }""")
            page.wait_for_timeout(350)
            blank = page.evaluate(CAP)
            check(f'{tag} 카드 문구: 빈 줄은 카드에 그리지 않음', blank == before, f'{before} → {blank} (filled {filled})')

            # 스매시 카드에서는 4줄이 실제로 '사방으로 퍼지는' 문구로 그려진다
            page.evaluate("""() => {
              const rows = [...document.querySelectorAll('.sc__linerow')];
              const inp = rows[rows.length - 1].querySelector('.sc__lineinput');
              inp.value = '오늘은 풋워크 3시간';
              inp.dispatchEvent(new Event('input', { bubbles: true }));
              const sc = BM.sharecard;
              if (sc && sc._setState) {
                // 스매시 카드로 바꿔 같은 4줄이 카드에 그려지는지 픽셀로 확인합니다
                const st = sc._state ? sc._state() : null;
              }
              const b = document.querySelector('[data-sc-smash]');
              if (b) b.click();
            }""")
            page.wait_for_timeout(700)
            smash1 = page.evaluate(CAP)
            page.evaluate("""() => {
              const rows = [...document.querySelectorAll('.sc__linerow')];
              if (!rows.length) return;
              const inp = rows[rows.length - 1].querySelector('.sc__lineinput');
              inp.value = '12월 첫 스매시 문구';
              inp.dispatchEvent(new Event('input', { bubbles: true }));
            }""")
            page.wait_for_timeout(600)
            smash2 = page.evaluate(CAP)
            check(f'{tag} 스매시 카드: 추가한 줄이 카드 픽셀에 그려진다', smash1 != smash2, f'{smash1} → {smash2}')
            page.screenshot(path=f'{OUT}/share-smash-{tag}.png')

            # 줄 삭제 → 2줄로 줄고 카드가 다시 그려짐
            page.evaluate("""() => {
              const rows = [...document.querySelectorAll('.sc__linerow')];
              const del = rows[rows.length - 1].querySelector('.sc__linedel');
              if (del) del.click();
            }""")
            page.wait_for_timeout(400)
            left = page.evaluate("() => document.querySelectorAll('.sc__linerow').length")
            check(f'{tag} 카드 문구: 줄 삭제가 바로 반영', left == 2, f'rows={left}')

            # 직접 입력(카드 문구 비우고 새로 쓰기) → 카드 픽셀이 바뀐다
            page.evaluate("""() => {
              const inp = document.querySelector('[data-sc-field="phrase"]');
              inp.value = '12월 첫 스매시';
              inp.dispatchEvent(new Event('input', { bubbles: true }));
            }""")
            page.wait_for_timeout(450)
            typed = page.evaluate(CAP)
            check(f'{tag} 카드 문구: 직접 쓴 글이 카드에 반영', typed != blank, f'{blank} → {typed}')
            page.screenshot(path=f'{OUT}/share-typed-{tag}.png')

            # 시트 닫기 → body 잠금이 남지 않는다(스크롤 가능)
            page.evaluate("() => BM.ui.closeSheet()")
            page.wait_for_timeout(600)
            stuck = page.evaluate("""() => ({ locked: document.body.classList.contains('no-scroll'),
                                             sheet: !!document.querySelector('#sheet') })""")
            check(f'{tag} 시트 닫은 뒤 스크롤 잠금이 남지 않음', (not stuck['locked']) and (not stuck['sheet']), stuck)

            # ---- C. 하트 시트(출석·광고) ----
            page.evaluate("() => { location.hash = '#/my'; }")
            page.wait_for_timeout(800)
            page.evaluate("() => BM.ads.openHeartSheet(BM.app.ctx, { title:'하트 충전' })")
            page.wait_for_timeout(700)
            heart = page.evaluate("""() => {
              const body = document.querySelector('.sheet__body');
              const panel = document.querySelector('.sheet__panel');
              if (!body || !panel) return null;
              const pb = panel.getBoundingClientRect();
              const bad = [...body.querySelectorAll('button, .heartbal, .charge')].filter(el => {
                const r = el.getBoundingClientRect();
                return r.width > 0 && (r.left < pb.left - 1 || r.right > pb.right + 1);
              }).length;
              return { bad, bodyOverflow: body.scrollWidth - body.clientWidth, h: body.scrollHeight };
            }""")
            check(f'{tag} 하트 시트: 시트 밖으로 삐져나온 요소 0', heart and heart['bad'] == 0, heart)
            check(f'{tag} 하트 시트: 가로 넘침 0', heart and heart['bodyOverflow'] <= 0, heart)
            page.screenshot(path=f'{OUT}/heart-{tag}.png')
            page.evaluate("() => BM.ui.closeSheet()")
            page.wait_for_timeout(500)

            # ---- D. 3D 라켓(에메랄드 나노) ----
            page.evaluate("() => BM.racketcustom.openSheet(BM.app.ctx)")
            page.wait_for_timeout(2500)
            rk = page.evaluate("""() => {
              const cv = document.querySelector('.rk3d__cv');
              const item = BM.racketcustom.itemOf('string', 'emerald_nano');
              return { cv: !!cv, w: cv ? cv.width : 0, h: cv ? cv.height : 0,
                       name: item && item.name, color: item && item.color, heart: item && item.heart };
            }""")
            check(f'{tag} 라켓: 에메랄드 나노 파츠가 앱에 있다', rk['name'] == '에메랄드 나노' and rk['heart'] == 2, rk)
            check(f'{tag} 라켓: 3D 캔버스가 그려진다', rk['cv'] and rk['w'] > 100, rk)
            page.screenshot(path=f'{OUT}/racket-{tag}.png')
            page.evaluate("() => BM.ui.closeSheet()")
            page.wait_for_timeout(500)

            check(f'{tag} 콘솔 오류·페이지 예외 0', len(errs) == 0, errs[:4])
            page.close()
            ctx.close()
        b.close()

    ok = sum(1 for c in checks if c['ok'])
    print(f'\n{ok}/{len(checks)} 통과')
    with open(os.path.join(OUT, 'local-v1188.json'), 'w') as f:
        json.dump(checks, f, ensure_ascii=False, indent=1)
    return 0 if ok == len(checks) else 1


if __name__ == '__main__':
    raise SystemExit(run())
