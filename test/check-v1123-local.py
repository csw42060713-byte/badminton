#!/usr/bin/env python3
"""2026-12-01 저녁 점검 3건 — 로컬 미리보기 검증 + 캡처 (390×844)

  · 1) 인스타 공유 카드 → 스매시 임팩트: 글씨 위치 칸 숨김 · 카드에 맥락 없는 숫자 없음
  · 2) 일지 선택 드롭다운: 날짜 + 짧은 요약
  · 3) MY → 하트: 영구 하트 부스트 · 꾸미기 (무료 줄과 이름 분리)
  · 콘솔 오류 0 · 페이지 오류 0 · 4xx/5xx 0
  캡처: downloads/preview-1201-{smash-impact,log-select,heart-boost}.png
"""
import os, json, threading, functools, http.server, socketserver
from playwright.sync_api import sync_playwright

ROOT = os.environ.get('BM_ROOT', '/workspace/badminton-ux-preview')
OUT = os.environ.get('BM_OUT', '/workspace/downloads')
PREFIX = os.environ.get('BM_PREFIX', 'preview-1201-')
PORT = int(os.environ.get('BM_PORT', '8899'))
URL = 'http://127.0.0.1:%d/index.html' % PORT

INIT_TEXTS = r"""
(function () {
  window.__canvasTexts = [];
  const proto = CanvasRenderingContext2D.prototype;
  const orig = proto.fillText;
  proto.fillText = function (t) {
    try {
      const m = String(this.font || '').match(/(\d+)px/);
      if (m && Number(m[1]) >= 300) window.__canvasTexts.push(String(t));
    } catch (e) {}
    return orig.apply(this, arguments);
  };
})();
"""

SEED_SESSION = """
(account) => {
  const session = {
    kind: 'email', email: account.email, name: account.name, token: '', source: 'local',
    at: '2026-11-21 08:30:00', onboardedAt: '2026-11-01 09:00:00',
    profile: { nick: account.name, level: 'C조', discipline: '복식', region: '경기', club: '나래울', onboardedAt: '2026-11-01 09:00:00' }
  };
  localStorage.setItem('bm_auth_v1', JSON.stringify(session));
  localStorage.setItem('bm_seen_v1', 'true');
  localStorage.setItem('bm_backend_v1', JSON.stringify('local'));
  localStorage.removeItem('bm_letter_seen_v1');
  localStorage.removeItem('bm_share_prefs_v1');
  return session;
}
"""

SEED_ROWS = """
() => {
  const session = BM.auth.session();
  const me = BM.auth.meKeyFor(session);
  const rowsKey = BM.auth.rowsKeyFor(session);
  const col = BM.domain.COL;
  const today = BM.util.ymd();
  const day = (n) => { const d = new Date(); d.setDate(d.getDate() - n);
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  const logs = [
    { date: today, createdAt: today + ' 18:21:00', cond: 6, intensity: 7, minutes: 65,
      done: ['스트록', '풋워크', '게임'], score: { a: 18, b: 21 }, pain: ['어깨'], weak: ['드라이브'] },
    { date: today, createdAt: today + ' 21:10:00', cond: 8, intensity: 6, minutes: 40,
      done: ['벽치기', '코어'], score: { a: 21, b: 15 }, pain: [], weak: ['풋워크'] },
    { date: day(1), createdAt: day(1) + ' 19:30:00', cond: 5, intensity: 6, minutes: 55,
      done: ['스트록', '게임'], score: null, pain: [], weak: [] },
    { date: day(2), createdAt: day(2) + ' 20:10:00', cond: 7, intensity: 8, minutes: 90,
      done: ['풋워크', '게임'], score: { a: 21, b: 19 }, pain: ['무릎'], weak: ['헤어핀'] }
  ];
  const rows = logs.map((l) => BM.domain.toRow({
    id: BM.util.uid(), type: '기록', createdAt: l.createdAt, date: l.date,
    nick: '나래', level: 'C조', discipline: '복식', userKey: me,
    cond: l.cond, intensity: l.intensity, minutes: l.minutes, done: l.done,
    score: l.score, result: BM.domain.resultFromScore(l.score), pain: l.pain, weakness: l.weak
  }));
  localStorage.setItem(rowsKey, JSON.stringify(rows));
  return { me, count: rows.length, today };
}
"""

class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass

class Server(socketserver.TCPServer):
    allow_reuse_address = True

def serve():
    httpd = Server(('127.0.0.1', PORT), functools.partial(Quiet, directory=ROOT))
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    return httpd

def main():
    httpd = serve()
    shots, log = [], []
    st = {'console': [], 'pageerror': [], 'http': []}

    def check(name, ok, detail=''):
        log.append((name, bool(ok), detail))
        return bool(ok)

    try:
        with sync_playwright() as p:
            br = p.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
            ctx = br.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2,
                                 is_mobile=True, has_touch=True, locale='ko-KR', timezone_id='Asia/Seoul',
                                 service_workers='block', color_scheme='light')
            ctx.add_init_script(INIT_TEXTS)
            pg = ctx.new_page()

            def on_console(m):
                if m.type != 'error':
                    return
                try:
                    loc = (m.location or {}).get('url', '')
                except Exception:
                    loc = ''
                if 'accounts.google.com' in loc or 'GSI_LOGGER' in m.text:
                    return
                st['console'].append((m.text[:200], loc[:90]))

            pg.on('console', on_console)
            pg.on('pageerror', lambda e: st['pageerror'].append(str(e)[:220]))
            def on_response(r):
                if r.status < 400:
                    return
                # 구글 로그인 버튼(GSI)은 이 환경에서 늘 403 — 앱 요청이 아니라 건너뜁니다
                if 'accounts.google.com' in r.url or 'gstatic.com' in r.url:
                    return
                st['http'].append((r.status, r.url[:110]))

            pg.on('response', on_response)

            def shot(name):
                path = os.path.join(OUT, PREFIX + name + '.png')
                pg.screenshot(path=path)
                shots.append(path)
                return path

            def wait_app():
                pg.wait_for_function("() => window.BM && document.querySelector('.view')", timeout=20000)
                pg.wait_for_timeout(2200)
                pg.evaluate("""() => {
                  const later = document.querySelector('.lfly__later');
                  if (later) later.click();
                  const el = document.getElementById('letterfly');
                  if (el && el.parentNode) el.parentNode.removeChild(el);
                  const g = document.getElementById('toast'); if (g) g.classList.remove('is-on');
                }""")
                pg.wait_for_timeout(250)

            # ---------- 앱 · 점검용 계정 · 오늘 두 건 포함 기록 ----------
            pg.goto(URL, wait_until='networkidle')
            pg.wait_for_timeout(800)
            if pg.locator('.start__guest').count():
                pg.click('.start__guest'); pg.wait_for_timeout(1000)
            pg.evaluate(SEED_SESSION, {'email': 'narae@example.com', 'name': '나래'})
            pg.reload()
            wait_app()
            seed = pg.evaluate(SEED_ROWS)
            pg.reload()
            wait_app()
            check('앱이 뜨고 오늘 일지 2건이 준비됨', seed.get('count') == 4, json.dumps(seed, ensure_ascii=False))

            # ---------- 1. 스매시 임팩트 ----------
            pg.click('[data-tab="my"]')
            pg.wait_for_timeout(1000)
            pg.evaluate("""() => {
              const b = document.querySelector('[data-act="share-card"][data-sc-mode="today"]');
              if (b) { b.scrollIntoView({ block: 'center' }); b.click(); }
            }""")
            pg.wait_for_timeout(1500)
            pg.evaluate("""() => {
              window.__canvasTexts = [];
              const b = document.querySelector('#sheet.is-on [data-sc-smash]');
              if (b) b.click();
            }""")
            pg.wait_for_timeout(1400)
            smash = pg.evaluate("""() => {
              const sh = document.querySelector('#sheet.is-on');
              const box = sh.querySelector('.sc__textposbox');
              const tp = sh.querySelector('[data-sc-textpos]');
              const r = (el) => el ? el.getBoundingClientRect() : null;
              const visible = (el) => !!el && el.getBoundingClientRect().height > 1 && getComputedStyle(el).display !== 'none';
              /* 카드 캔버스에 실제로 그려진 글자 — 큰 글씨(고스트)만 따로 */
              const cv = sh.querySelector('.sc__canvas');
              return {
                state: BM.sharecard._state().design,
                boxHidden: !!box && box.hidden,
                boxVisible: visible(box),
                boxH: box ? Math.round(box.getBoundingClientRect().height) : -1,
                tpVisible: visible(tp),
                summary: (sh.querySelector('[data-sc-summary]') || {}).textContent,
                banner: (sh.querySelector('[data-sc-smash] .sc__smashsw') || {}).textContent || '',
                canvas: { w: cv.width, h: cv.height }
              };
            }""")
            check('스매시 카드가 켜짐', smash['state'] == 'smash', smash['state'])
            check('스매시 배너가 "켜짐"', smash['banner'] == '켜짐', smash['banner'])
            check('스매시에서는 글씨 위치 칸을 숨김', smash['boxHidden'] is True and not smash['boxVisible'],
                  json.dumps({'hidden': smash['boxHidden'], 'visible': smash['boxVisible'], 'h': smash['boxH']}, ensure_ascii=False))
            # 카드 아래쪽을 덮던 맥락 없는 숫자(고스트) — 스매시를 켜며 그린 300px 이상 글씨
            big = pg.evaluate("() => window.__canvasTexts || []")
            check('카드에 아주 큰 맥락 없는 숫자를 그리지 않음', len(big) == 0, json.dumps(big, ensure_ascii=False))
            pg.evaluate("""() => {
              const sh = document.querySelector('#sheet.is-on');
              const card = sh.querySelector('.sc__preview');
              if (card) card.scrollIntoView({ block: 'start' });
            }""")
            pg.wait_for_timeout(500)
            shot('smash-impact')
            pg.evaluate("""() => {
              const sh = document.querySelector('#sheet.is-on');
              const ratio = sh.querySelector('[data-sc-ratio]');
              const band = ratio ? ratio.closest('.field') : null;
              if (band) band.scrollIntoView({ block: 'start' });
            }""")
            pg.wait_for_timeout(500)
            shot('smash-impact-options')

            # ---------- 2. 일지 선택 드롭다운 ----------
            opts = pg.evaluate("""() => {
              const sel = document.querySelector('#sheet.is-on select[data-sc-field="recordId"]');
              if (!sel) return null;
              return Array.from(sel.options).map((o) => o.textContent.trim());
            }""")
            check('일지 선택 칸이 날짜 + 짧은 요약을 보여 줌', bool(opts) and all(len(o) > 5 and '·' in o for o in opts),
                  json.dumps(opts, ensure_ascii=False))
            if opts:
                check('같은 날 두 건이 서로 다른 이름', opts[0] != opts[1], json.dumps(opts[:2], ensure_ascii=False))
                check('요약에 운동 시간·컨디션 같은 핵심이 함께', any('분' in o for o in opts) and any('컨디션' in o for o in opts),
                      json.dumps(opts, ensure_ascii=False))
            pg.evaluate("""() => {
              const box = document.querySelector('#sheet.is-on select[data-sc-field="recordId"]');
              const det = box ? box.closest('details') : null;
              if (det && !det.open) { det.open = true; }
              const lab = document.querySelector('#sheet.is-on select[data-sc-field="recordId"]');
              if (lab) lab.closest('label').scrollIntoView({ block: 'center' });
            }""")
            pg.wait_for_timeout(700)
            shot('log-select')

            # ---------- 3. MY → 하트 ----------
            pg.evaluate("""() => {
              const x = document.querySelector('#sheet.is-on .sheet__head [data-close]');
              if (x) x.click();
            }""")
            pg.wait_for_timeout(700)
            pg.click('[data-tab="my"]')
            pg.wait_for_timeout(1200)
            heart = pg.evaluate("""() => {
              const line = document.querySelector('.boostline');
              if (line) { line.scrollIntoView({ block: 'center' }); }
              const daily = document.querySelector('[data-region="dailyboost"]') || document.querySelector('.dailyboost');
              const card = line ? line.closest('.card') || line.parentElement : null;
              return {
                line: line ? line.innerText.replace(/\\s+/g, ' ').trim() : '',
                near: card ? card.innerText.replace(/\\s+/g, ' ').slice(0, 400) : ''
              };
            }""")
            pg.wait_for_timeout(600)
            check('MY → 하트에 영구 하트 부스트 · 꾸미기 줄이 보임',
                  '영구 하트 부스트 · 꾸미기' in (heart['line'] + ' ' + heart['near']),
                  json.dumps(heart, ensure_ascii=False)[:220])
            check('무료 줄(오늘의 하트 부스트)이 그대로 보임',
                  '오늘의 하트 부스트' in heart['near'], json.dumps(heart, ensure_ascii=False)[:220])
            shot('heart-boost')

            ctx.close(); br.close()
    finally:
        httpd.shutdown()

    print()
    bad = 0
    for name, ok, detail in log:
        print(('  ✓ ' if ok else '  ✗ ') + name + (('  · ' + str(detail)) if (detail and not ok) else ''))
        if not ok:
            bad += 1
    print()
    print('콘솔 오류 %d · 페이지 오류 %d · 4xx/5xx %d' % (len(st['console']), len(st['pageerror']), len(st['http'])))
    for c in st['console'][:6]:
        print('   console:', c)
    for e in st['pageerror'][:6]:
        print('   pageerror:', e)
    for h in st['http'][:6]:
        print('   http:', h)
    print('캡처:', ', '.join(shots))
    ok_all = bad == 0 and not st['console'] and not st['pageerror'] and not st['http']
    print('\n%s — 확인 %d/%d · 390×844' % ('✅ 통과' if ok_all else '❌ 실패', len(log) - bad, len(log)))
    return 0 if ok_all else 1

if __name__ == '__main__':
    raise SystemExit(main())
