"""2026-12-15 06:00 동호인 사용성 점검 3건 — 로컬 미리보기 실제 브라우저 확인.

 ① 인스타 공유 카드 — 카드 문구 입력칸은 늘 열려 있고(프리셋 줄의 [직접 쓰기] 칩은 걷어냄),
    📷 사진 넣기가 문구 블록보다 먼저 보인다("1 사진 고르고 → 2 저장" 동선).
 ② 주간·월간 상세 리포트 — 시간을 안 적은 일지만 있으면 '운동 시간 미입력'과 이유 한 줄,
    결과를 글로 복사 / 이미지로 저장·공유하는 두 단추.
 ③ 내 커스텀 라켓 — 잠긴 바디·파츠 안내는 화면에 한 번만, [🎨 꾸미기]가 무엇을 바꾸는지 한 줄.

390×844 · 320×568 각각: 콘솔 오류 0 · 가로 넘침 0 · 3장 캡처
  downloads/preview-1215-0600-share.png
  downloads/preview-1215-0600-report.png
  downloads/preview-1215-0600-racket.png

실행:
  LD_LIBRARY_PATH=/workspace/.libs/root/usr/lib/x86_64-linux-gnu python3 test/verify-1215-0600.py
"""
import http.server
import json
import os
import socketserver
import threading
from functools import partial

from playwright.sync_api import sync_playwright

ROOT = '/workspace/badminton-preview-1215-0600'
PORT = 8971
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
    profile:{ nick:'조환비', level:'C조', discipline:'복식', region:'경기', club:'나래울', onboardedAt:'2026-11-01 09:00:00' } }));
  localStorage.setItem('bm_seen_v1', JSON.stringify(true));
  return true;
}
"""

# 이번 주 5건은 컨디션·약점만 적고 시간은 비움 · 지난주에는 95분짜리 한 건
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
    level:'C조', discipline:'복식', region:'경기', club:'나래울', theme:{ theme:'th_def', avatar:'🏸' },
    gear:{ racket:'아스트록스 88D', tension:26, strungAt: ymd(-1), cycleDays: 60 } }));
  // 이번 주 5건 — 시간을 비우고 컨디션·약점만
  for (let i = 0; i < 5; i++) {
    rows.push(D.toRow({ id:'rec_nm' + i, type:'기록', createdAt: stamp(-i, 20, 10), date: ymd(-i),
      userKey: meKey, nick:'조환비', cond: 6 + (i % 2), intensity: null, minutes: null,
      done: [], weakness: ['풋워크'], games: [], pain: i === 0 ? ['무릎'] : [], note: '몸풀기만 하고 왔어요' }));
  }
  // 지난주 — 95분 적은 일지
  rows.push(D.toRow({ id:'rec_prev', type:'기록', createdAt: stamp(-9, 20, 30), date: ymd(-9),
    userKey: meKey, nick:'조환비', cond: 8, intensity: 7, minutes: 95,
    done: ['스트록', '풋워크'], weakness: ['드라이브'], games: [], pain: [] }));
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
      const scrolls = (el) => {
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


def close_all(pg):
    pg.evaluate("""() => {
      try { if (window.BM && BM.report && BM.report.close) BM.report.close(); } catch (e) {}
      try { if (window.BM && BM.ui && BM.ui.closeSheet) BM.ui.closeSheet(); } catch (e) {}
      const back = document.querySelector('.bgp__backdrop');
      if (back) back.click();
    }""")
    pg.wait_for_timeout(350)


with sync_playwright() as p:
    browser = p.chromium.launch(args=['--enable-unsafe-swiftshader'])
    for (w, h) in [(390, 844), (320, 568)]:
        print('\n===== %dx%d =====' % (w, h), flush=True)
        ctx = browser.new_context(viewport={'width': w, 'height': h}, device_scale_factor=2,
                                  is_mobile=True, has_touch=True, locale='ko-KR',
                                  service_workers='block', accept_downloads=True)
        ctx.grant_permissions(['clipboard-read', 'clipboard-write'])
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
        pg.wait_for_timeout(1400)
        close_all(pg)

        # ---------- ① 인스타 공유 카드 ----------
        opened = pg.evaluate("""() => {
          if (!(window.BM && BM.sharecard && BM.app && BM.app.ctx)) return false;
          return !!BM.sharecard.open(BM.app.ctx, { mode: 'today' });
        }""")
        pg.wait_for_timeout(1200)
        check('%d 공유 카드 시트 열림' % w, opened)
        share = pg.evaluate("""() => {
          const s = document.getElementById('sheet');
          if (!s) return { open:false };
          const chips = s.querySelectorAll('[data-sc-phrase]');
          const input = s.querySelector('.sc__phraseinput');
          const photo = s.querySelector('.sc__photo');
          const phrase = s.querySelector('.sc__phrase');
          const body = s.querySelector('.sheet__body') || s;
          const box = el => el ? el.getBoundingClientRect().top + (body.scrollTop || 0) : -1;
          return {
            open: true,
            chipCount: chips.length,
            customChip: s.querySelectorAll('[data-sc-phrase="custom"]').length,
            hasCustomText: (s.innerText || '').indexOf('직접 쓰기') >= 0,
            inputOpen: !!input && input.offsetHeight > 0,
            inputValue: input ? input.value : '',
            photoTop: box(photo), phraseTop: box(phrase),
            photoVisible: !!photo && photo.offsetHeight > 0,
            guide: (s.querySelector('.sc__guide') || {}).innerText || '',
            photoLabel: photo ? (photo.innerText || '').replace(/\s+/g, ' ') : ''
          };
        }""")
        check('%d 프리셋 칩 5개 · 직접 쓰기 칩 없음' % w,
              share.get('chipCount') == 5 and share.get('customChip') == 0 and not share.get('hasCustomText'), share)
        check('%d 문구 입력칸은 늘 열려 있다' % w, share.get('inputOpen') and share.get('inputValue') != '', share)
        check('%d 사진 넣기가 문구 칸보다 먼저' % w,
              share.get('photoVisible') and -1 < share.get('photoTop') < share.get('phraseTop'), share)
        check('%d 안내는 "사진 고르고 → 저장"' % w,
              '사진 고르고' in (share.get('guide') or '') and '사진 넣기' in (share.get('photoLabel') or ''), share)
        # 사진 넣기·카드 문구가 한 화면에 들어오도록 시트 본문을 조금 내린다 (자연 스크롤 아님)
        pg.evaluate("""() => {
          const s = document.getElementById('sheet');
          const body = s && (s.querySelector('.sheet__body') || s);
          const photo = s && s.querySelector('.sc__photo');
          if (body && photo) body.scrollTop = photo.offsetTop - 90;
        }""")
        pg.wait_for_timeout(500)
        name = 'preview-1215-0600-share.png' if w == 390 else 'preview-1215-0600-share-320.png'
        pg.screenshot(path=OUT + '/' + name)
        print('  shot ' + name, flush=True)
        mo = overflow(pg, '#sheet *')
        check('%d 공유 카드 가로 넘침 0' % w, mo['over'] == [], mo)
        close_all(pg)

        # ---------- ② 주간·월간 상세 리포트 ----------
        pg.evaluate("() => { if (BM.report) BM.report.openFrom(BM.app.ctx, 'week'); }")
        pg.wait_for_timeout(900)
        rep = pg.evaluate("""() => {
          const p = document.getElementById('reportPanel');
          if (!p) return { open:false };
          const txt = (p.innerText || '').replace(/\\s+/g, ' ');
          const stat = Array.from(p.querySelectorAll('.rpt__stat')).map(x => (x.innerText || '').replace(/\\s+/g, ' '));
          const note = p.querySelector('[data-rpt-mnote]');
          return {
            open: true,
            stats: stat,
            noteKind: note ? note.getAttribute('data-rpt-mnote') : '',
            noteText: note ? (note.innerText || '').replace(/\\s+/g, ' ') : '',
            copyBtn: p.querySelectorAll('[data-rpt-copy]').length,
            shareBtn: p.querySelectorAll('[data-rpt-share]').length,
            hasMinuteCell: stat.some(s => s.indexOf('미입력') === 0 || s.indexOf('미입력') > 1),
            zeroMinute: stat.some(s => /^0분/.test(s)),
            prevHint: txt.indexOf('95분') >= 0,
            text: txt.slice(0, 400)
          };
        }""")
        check('%d 리포트 열림' % w, rep.get('open'), rep)
        check('%d 운동 시간 칸은 "미입력" (0분 아님)' % w, rep.get('hasMinuteCell') and not rep.get('zeroMinute'), rep)
        check('%d 시간을 안 적은 이유 한 줄' % w,
              rep.get('noteKind') == 'none' and '운동 시간을 적은 일지는 없어요' in (rep.get('noteText') or ''), rep)
        check('%d 지난주 95분은 그대로 보인다' % w, rep.get('prevHint'), rep)
        check('%d 결과 복사 · 이미지 저장/공유 단추' % w,
              rep.get('copyBtn') == 1 and rep.get('shareBtn') == 1, rep)
        name = 'preview-1215-0600-report.png' if w == 390 else 'preview-1215-0600-report-320.png'
        pg.screenshot(path=OUT + '/' + name)
        print('  shot ' + name, flush=True)
        mo2 = overflow(pg, '#reportPanel *')
        check('%d 리포트 가로 넘침 0' % w, mo2['over'] == [], mo2)

        # 글로 복사 — 실제 클립보드까지
        pg.click('[data-rpt-copy]')
        pg.wait_for_timeout(700)
        clip = pg.evaluate("""async () => {
          try { return await navigator.clipboard.readText(); } catch (e) { return 'ERR:' + e; }
        }""")
        check('%d [결과 글로 복사]가 글을 클립보드에 넣는다' % w,
              isinstance(clip, str) and '셔틀릭스' in clip and '훈련' in clip and '미입력' in clip, str(clip)[:200])

        # 이미지 저장·공유 — headless 에선 내려받기로 끝난다
        saved = None
        try:
            with pg.expect_download(timeout=15000) as dl:
                pg.click('[data-rpt-share]')
            d = dl.value
            saved = {'name': d.suggested_filename, 'size': os.path.getsize(d.path()) if os.path.exists(d.path()) else 0}
        except Exception as e:  # noqa
            saved = {'error': str(e)[:200]}
        check('%d [이미지 저장·공유]가 PNG를 만든다' % w,
              bool(saved) and str(saved.get('name', '')).endswith('.png') and saved.get('size', 0) > 5000, saved)
        close_all(pg)

        # ---------- ③ 내 커스텀 라켓 ----------
        pg.evaluate("() => { if (BM.racketcustom) BM.racketcustom.openSheet(BM.app.ctx); }")
        pg.wait_for_timeout(1600)
        rk = pg.evaluate("""() => {
          const s = document.getElementById('sheet');
          if (!s) return { open:false };
          const hints = s.querySelectorAll('[data-rk-pv-hint]');
          const tip = s.querySelector('[data-rk-mode-tip]');
          const paint = s.querySelector('[data-rk-mode="paint"]');
          return {
            open: true,
            hintCount: hints.length,
            hintText: hints.length ? (hints[0].innerText || '').replace(/\\s+/g, ' ') : '',
            tip: tip ? (tip.innerText || '').replace(/\\s+/g, ' ') : '',
            paintTitle: paint ? paint.getAttribute('title') : '',
            oldParts: (s.innerText || '').indexOf('잠긴 파츠는 먼저 입어 볼 수 있어요') >= 0,
            oldBody: (s.innerText || '').indexOf('잠긴 바디도 먼저 입어 볼 수 있어요') >= 0
          };
        }""")
        check('%d 라켓 시트 열림' % w, rk.get('open'), rk)
        check('%d 잠긴 안내는 한 번만' % w,
              rk.get('hintCount') == 1 and '잠긴 바디·파츠는 먼저 입어 볼 수 있어요' in (rk.get('hintText') or '')
              and not rk.get('oldParts') and not rk.get('oldBody'), rk)
        check('%d [🎨 꾸미기] 설명 한 줄' % w,
              '라켓을 톡 치면 스매시가 터져요' in (rk.get('tip') or '')
              and '탭으로 바로 가요' in (rk.get('paintTitle') or ''), rk)
        # 꾸미기 모드로 눌러 안내가 바뀌는지 (같은 화면에서 확인)
        pg.click('[data-rk-mode="paint"]')
        pg.wait_for_timeout(1000)
        rk2 = pg.evaluate("""() => {
          const s = document.getElementById('sheet');
          const t = s && s.querySelector('[data-rk-mode-tip]');
          const b = s && s.querySelector('[data-rk-mode="paint"]');
          return { tip: t ? (t.innerText || '').replace(/\\s+/g, ' ') : '',
            pressed: b ? b.getAttribute('aria-pressed') : '',
            hints: s ? s.querySelectorAll('[data-rk-pv-hint]').length : 0 };
        }""")
        check('%d 꾸미기로 바꾸면 안내도 바뀐다' % w,
              '파츠 탭으로 바로 가요' in (rk2.get('tip') or '') and rk2.get('pressed') == 'true'
              and rk2.get('hints') == 1, rk2)
        name = 'preview-1215-0600-racket.png' if w == 390 else 'preview-1215-0600-racket-320.png'
        pg.screenshot(path=OUT + '/' + name)
        print('  shot ' + name, flush=True)
        mo3 = overflow(pg, '#sheet *')
        check('%d 라켓 시트 가로 넘침 0' % w, mo3['over'] == [], mo3)
        close_all(pg)
        ctx.close()
    browser.close()

httpd.shutdown()

print('\n콘솔 오류 %d · 페이지 예외 %d' % (len(console_errors), len(page_errors)), flush=True)
for e in console_errors[:8]:
    print('  console:', e, flush=True)
for e in page_errors[:8]:
    print('  pageerror:', e, flush=True)

okN = sum(1 for c in checks if c['ok'])
print('\n%d/%d 통과' % (okN, len(checks)), flush=True)
fails = [c for c in checks if not c['ok']]
for c in fails:
    print('  FAIL:', c['name'], '|', c['detail'][:400], flush=True)
with open('/workspace/preview-1215-0600-report.json', 'w') as f:
    json.dump({'checks': checks, 'console': console_errors, 'pageerrors': page_errors}, f, ensure_ascii=False, indent=1)
raise SystemExit(0 if okN == len(checks) and not console_errors and not page_errors else 1)
