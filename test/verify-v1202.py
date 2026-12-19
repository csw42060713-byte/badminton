# -*- coding: utf-8 -*-
"""bm-v1.202.0 — 12/18 저녁 동호인 사용성 점검 3건 (로컬 · 라이브 공용)

  A) 버전/캐시 키 일치 — sw.js bm-v1.202.0 · app.js/js/push.js v1.202.0 · js/racket3d.js REV 1.202.0
     · styles.css?v=20261219-2 · twa-manifest 1.202.0(198)
  B) 390×844 · 320×568 — 가로 넘침 0 · 겹침 0 · 콘솔 오류 0 · 페이지 예외 0 · CSP 위반 0
  C) 팔꿈치 통증 + 드라이브 약점 · 운동 시간 비어 있음(최근 7일 기록도 시간 없음)
     → 요약 태그·진단 상단: 오늘 통증 · 백핸드 엘보 · 드라이브 · 백핸드 / 가드된 백핸드 하이클리어 없음
     → 동작·드릴 카드: 백핸드 엘보 → 드라이브·백핸드가 맨 앞
     → 부하 점검: '시간 미입력' 안내, '0배 · 적음' 없음
  D) 일지 저장(save-log) 성공 시 '메모 · 영상 선택' 접기 자동 닫힘 (빈 메모·메모 있음 두 경우)
  E) 테스트용 저장 일지 삭제(deleteLog)로 기록 수 복구
  F) 보존 — 통증 없는 클리어 약점은 백핸드 하이클리어 진단 유지 · 운동 시간이 있으면 부하 계산 유지

  실행:
    LD_LIBRARY_PATH=/workspace/tmp/syslibs/usr/lib/x86_64-linux-gnu python3 test/verify-v1202.py local
    LD_LIBRARY_PATH=/workspace/tmp/syslibs/usr/lib/x86_64-linux-gnu python3 test/verify-v1202.py live

  · Supabase·구글·타일·광고 요청은 막습니다 → 실DB에 아무것도 쓰지 않습니다.
"""
import functools
import http.server
import json
import os
import socketserver
import sys
import threading

from playwright.sync_api import sync_playwright

MODE = (sys.argv[1] if len(sys.argv) > 1 else 'local').strip()
IS_LIVE = MODE == 'live'
ROOT = '/workspace/badminton-autofix'
PORT = 9102
OUT = '/workspace/downloads'
PREFIX = 'live-1218-202' if IS_LIVE else 'local-1218-202'
BASE = ('https://csw42060713-byte.github.io/badminton/?nocache=202' if IS_LIVE
        else 'http://127.0.0.1:%d/index.html?nocache=202' % PORT)
REPORT = os.path.join(OUT, 'verify-1218-202-%s.json' % MODE)
os.makedirs(OUT, exist_ok=True)

CSP_HOOK = """
window.__csp = [];
document.addEventListener('securitypolicyviolation', (e) => {
  window.__csp.push((e.violatedDirective || '') + ' ' + (e.blockedURI || ''));
});
"""


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a, **k):
        pass


httpd = None
if not IS_LIVE:
    socketserver.TCPServer.allow_reuse_address = True
    httpd = socketserver.TCPServer(('127.0.0.1', PORT), functools.partial(Quiet, directory=ROOT))
    threading.Thread(target=httpd.serve_forever, daemon=True).start()

AUTH = r"""
(profile) => {
  localStorage.clear(); sessionStorage.clear();
  localStorage.setItem('bm_backend_v1', JSON.stringify('local'));
  localStorage.setItem('bm_auth_v1', JSON.stringify({ kind:'guest', guest:true, name:'조환비',
    at:new Date().toISOString(), onboardedAt:'2026-11-01 09:00:00', profile: profile }));
  localStorage.setItem('bm_seen_v1', JSON.stringify(true));
  return true;
}
"""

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
  rows.push(D.toRow({ id:'pf_p1218', type:'프로필', createdAt: stamp(-40, 9, 0), date: ymd(0),
    nick:'조환비', userKey: meKey, level:'C조', discipline:'복식', region:'경기',
    club:'나래울', theme:{ theme:'th_def', avatar:'🏸' } }));
  const add = (off, extra) => rows.push(D.toRow(Object.assign({
    id:'rec_p1218_' + Math.abs(off), type:'기록', createdAt: stamp(off, 19, 0), date: ymd(off),
    userKey: meKey, nick:'조환비', cond:6, intensity:6, minutes:60, done:[], weakness:[], pain:[], games:[], note:''
  }, extra || {})));
  add(-3, { weakness:['클리어'], intensity:6, minutes:null });      /* 최근 7일: 약점 클리어 · 운동 시간 비어 있음 */
  add(-10, { weakness:['클리어'] });
  add(-17, { weakness:['드라이브'] });
  add(-24, {});
  add(-31, {});
  add(-38, {});
  localStorage.setItem(rowsKey, JSON.stringify(rows));
  localStorage.setItem('bm_cache_v1', JSON.stringify({ me: { key: meKey, nick:'조환비',
    level:'C조', discipline:'복식', theme:{ theme:'th_def' } } }));
  return rows.length;
}
"""

checks = []
console_errors = []
page_errors = []


def check(name, ok, detail=''):
    checks.append({'name': name, 'ok': bool(ok), 'detail': str(detail)[:800]})
    print(('  OK   ' if ok else '  FAIL ') + name + ((' / ' + str(detail)[:300]) if detail else ''), flush=True)


def overflow(pg):
    return pg.evaluate("""() => {
      const de = document.documentElement;
      const over = Array.from(document.querySelectorAll('main *'))
        .filter(el => { const r = el.getBoundingClientRect();
          return r.width > 0 && (r.right > window.innerWidth + 1 || r.left < -1); })
        .slice(0, 6).map(el => (el.className || el.tagName) + ':' + Math.round(el.getBoundingClientRect().right));
      return { scrollW: de.scrollWidth, innerW: window.innerWidth, over: over };
    }""")


def overlap(pg, sel='button, a, input, summary'):
    return pg.evaluate("""(sel) => {
      const hiddenFold = (el) => {
        let p = el;
        while (p && p !== document.body) {
          if (p.tagName === 'DETAILS' && !p.open) {
            const s = p.querySelector(':scope > summary');
            if (!s || !s.contains(el)) return true;
          }
          p = p.parentElement;
        }
        p = el;
        while (p && p !== document.body) {
          if (getComputedStyle(p).contentVisibility === 'hidden') return true;
          p = p.parentElement;
        }
        return !!el.closest('[hidden]');
      };
      const vis = (el) => {
        if (el.closest('#tabbar') || hiddenFold(el)) return null;
        let p = el;
        while (p && p !== document.body) {
          const s = getComputedStyle(p);
          if (s.position === 'fixed' || s.position === 'sticky') return null;
          p = p.parentElement;
        }
        const r = el.getBoundingClientRect();
        if (r.width < 4 || r.height < 4) return null;
        const s = getComputedStyle(el);
        if (s.visibility === 'hidden' || s.display === 'none' || Number(s.opacity) === 0) return null;
        if (r.bottom < 0 || r.top > window.innerHeight * 3) return null;
        return r;
      };
      const els = Array.from(document.querySelectorAll(sel)).map(el => ({ el, r: vis(el) })).filter(x => x.r);
      const hits = [];
      for (let i = 0; i < els.length; i++) {
        for (let j = i + 1; j < els.length; j++) {
          const a = els[i].r, b = els[j].r;
          if (els[i].el.contains(els[j].el) || els[j].el.contains(els[i].el)) continue;
          const w = Math.min(a.right, b.right) - Math.max(a.left, b.left);
          const h = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
          if (w > 4 && h > 4) {
            const t = (el) => (el.getAttribute('data-act') || el.getAttribute('data-chip') ||
              el.getAttribute('data-tab') || el.textContent || '').trim().slice(0, 18);
            hits.push(t(els[i].el) + ' × ' + t(els[j].el));
          }
        }
      }
      return hits.slice(0, 6);
    }""", sel)


def boot(pg):
    profile = {'nick': '조환비', 'level': 'C조', 'discipline': '복식',
               'region': '경기', 'club': '나래울', 'onboardedAt': '2026-11-01 09:00:00'}
    pg.goto(BASE, wait_until='load')
    pg.evaluate(AUTH, profile)
    pg.reload(wait_until='load')
    pg.wait_for_function('() => window.BM && BM.app && BM.app.ctx', timeout=25000)
    pg.wait_for_timeout(400)
    n = pg.evaluate(SEED)
    pg.evaluate("() => { location.hash = '#/log'; }")
    pg.reload(wait_until='load')
    pg.wait_for_function('() => window.BM && BM.app && BM.app.ctx', timeout=25000)
    pg.wait_for_timeout(1200)
    return n


def ui_fill(pg, note=None):
    pg.click('[data-cond-band="normal"]')
    pg.wait_for_timeout(250)
    pg.click('[data-chipgroup="pain"] [data-chip="팔꿈치"]')
    pg.wait_for_timeout(200)
    pg.click('[data-chipgroup="weakness"] [data-chip="드라이브"]')
    pg.wait_for_timeout(200)
    pg.click('[data-fold="detail"] summary')
    pg.wait_for_timeout(300)
    if note is not None:
        pg.fill('[data-fold="detail"] [data-field="note"]', note)
        pg.wait_for_timeout(200)
    return pg.evaluate("""() => {
      const f = document.querySelector('[data-fold="detail"]');
      const st = BM.app.ctx.store.state;
      return { open: !!(f && f.open), draft: { cond: st.drafts.log.cond, intensity: st.drafts.log.intensity,
        minutes: st.drafts.log.minutes, pain: st.drafts.log.pain.slice(), weakness: st.drafts.log.weakness.slice(),
        note: st.drafts.log.note } };
    }""")


def analysis_state(pg):
    return pg.evaluate("""() => {
      const st = BM.app.ctx.store.state;
      const an = st.analysis;
      const fold = document.querySelector('[data-fold="detail"]');
      const ai = document.querySelector('[data-region="analysis"]');
      const metrics = Array.from(document.querySelectorAll('.ai-metric')).map(x => x.textContent.trim());
      const labels = Array.from(document.querySelectorAll('.insight__l')).map(x => x.textContent.trim());
      const order = [];
      const rx = /data-(pause|smash-point|landing|pushoff|serve-return|deception|backhand|split-step|lunge|rotation|net-grip|drive-backhand|backhand-elbow)=/g;
      const html = ai ? ai.innerHTML : '';
      let m; while ((m = rx.exec(html))) order.push(m[1]);
      const detail = document.querySelector('[data-fold="ai-detail"]');
      const detailText = detail ? detail.textContent.replace(/\\s+/g, ' ').trim() : '';
      const load = an && an.load ? { zone: an.load.zone, ratio: an.load.ratio, tips: an.load.tips } : null;
      const last = st.ui && st.ui.lastSavedLog ? { id: st.ui.lastSavedLog.id, note: st.ui.lastSavedLog.text || '' } : null;
      return {
        detailOpen: fold ? !!fold.open : null,
        detailSummary: (() => { const s = document.querySelector('[data-fold="detail"] summary'); return s ? s.textContent.replace(/\\s+/g, ' ').trim() : ''; })(),
        metrics, labels, order, detailText: detailText.slice(0, 30000), load,
        lastSaved: last, records: st.data.records.length,
        loadHeadingShown: /부하 점검/.test(detailText), missingShown: /시간 미입력/.test(detailText)
      };
    }""")


with sync_playwright() as p:
    browser = p.chromium.launch(args=['--enable-unsafe-swiftshader'])
    for (W, H) in [(390, 844), (320, 568)]:
        print('\n===== %dx%d (%s) =====' % (W, H, MODE), flush=True)
        ctx = browser.new_context(viewport={'width': W, 'height': H}, device_scale_factor=2,
                                  is_mobile=True, has_touch=True, locale='ko-KR',
                                  service_workers='allow')
        ctx.route('**/*', lambda r: r.abort() if any(x in r.request.url for x in (
            'supabase.co', 'jsdelivr', 'tile.openstreetmap', 'fonts.g', 'google-analytics',
            'googletag', 'pagead2', 'doubleclick', 'accounts.google.com', 'gstatic.com')) else r.continue_())
        ctx.add_init_script(CSP_HOOK)
        pg = ctx.new_page()
        pg.on('console', lambda m: console_errors.append('%dx%d %s' % (W, H, m.text))
              if m.type == 'error' and 'ERR_FAILED' not in m.text else None)
        pg.on('pageerror', lambda e: page_errors.append('%dx%d %s' % (W, H, e)))

        def shot(name):
            if W != 390:
                return
            pg.screenshot(path=OUT + '/' + PREFIX + '-' + name + '.png')
            print('  shot ' + PREFIX + '-' + name + '.png', flush=True)

        # ---------- A · 버전/캐시 키 ----------
        boot(pg)
        ver = pg.evaluate(r"""async () => {
          const q = '?x=202';
          const sw = await (await fetch('sw.js' + q)).text();
          const idx = await (await fetch('index.html' + q)).text();
          const push = await (await fetch('js/push.js' + q)).text();
          const r3 = await (await fetch('js/racket3d.js' + q)).text();
          const twa = await (await fetch('twa-manifest.json' + q)).json();
          return {
            sw: (sw.match(/var VERSION = '([^']+)'/) || [])[1],
            app: BM.app.version,
            push: (push.match(/version: '([^']+)'/) || [])[1],
            rev: (r3.match(/var REV = '([^']+)'/) || [])[1],
            styles: idx.match(/styles\.css\?v=[0-9-]+/g) || [],
            twaName: twa.appVersionName, twaCode: twa.appVersionCode
          };
        }""")
        check('%d ⓪ sw.js VERSION = bm-v1.202.0' % W, ver.get('sw') == 'bm-v1.202.0', ver.get('sw'))
        check('%d ⓪ 앱 · 푸시 · 3D REV = v1.202.0' % W,
              ver.get('app') == 'v1.202.0' and ver.get('push') == 'v1.202.0' and ver.get('rev') == '1.202.0',
              {'app': ver.get('app'), 'push': ver.get('push'), 'rev': ver.get('rev')})
        check('%d ⓪ styles.css?v 한 곳 = 20261219-2' % W,
              ver.get('styles') == ['styles.css?v=20261219-2'], ver.get('styles'))
        check('%d ⓪ TWA 1.202.0(198)' % W,
              ver.get('twaName') == '1.202.0' and ver.get('twaCode') == 198,
              {'name': ver.get('twaName'), 'code': ver.get('twaCode')})
        if IS_LIVE:
            pg.wait_for_timeout(1500)
            swc = pg.evaluate("""async () => {
              if (!navigator.serviceWorker) return { na: true };
              const reg = await navigator.serviceWorker.getRegistration();
              const keys = await caches.keys();
              return { keys: keys, active: !!(reg && reg.active), controlled: !!navigator.serviceWorker.controller };
            }""")
            check('%d ⓪ 서비스워커 캐시가 bm-v1.202.0 하나 · activated · controlled' % W,
                  swc.get('keys') == ['bm-v1.202.0'] and swc.get('active') and swc.get('controlled'), swc)

        # ---------- 보존 · 분석 단위 확인 ----------
        preserve = pg.evaluate("""() => {
          const today = BM.util.ymd();
          const mk = (off, extra) => Object.assign({ id:'x'+off, type:'기록',
            date: BM.util.ymd(BM.util.addDays(new Date(), off)), createdAt:'', nick:'나래', level:'C조',
            discipline:'단식', userKey:'u_check', cond:6, intensity:6, minutes:60, done:[], weakness:[], pain:[], games:[] }, extra || {});
          const hist = [mk(-3, { weakness:['클리어'], minutes:null, intensity:6 }), mk(-10, { weakness:['클리어'] }),
            mk(-17, { weakness:['드라이브'] }), mk(-24, {}), mk(-31, {}), mk(-38, {})];
          const draft = { date: today, cond:6, intensity:null, minutes:null, pain:['팔꿈치'], weakness:['드라이브'], note:'', done:[], games:[] };
          const an = BM.ai.analyze({ draft: draft, records: hist, level:'C조', discipline:'복식', nick:'나래' });
          const clr = BM.ai.analyze({ draft: Object.assign({}, draft, { pain:[], weakness:['클리어'] }),
            records: [], level:'C조', discipline:'단식', nick:'나래' });
          const timed = BM.ai.analyze({ draft: Object.assign({}, draft, { minutes: 60, intensity: 6 }),
            records: hist, level:'C조', discipline:'복식', nick:'나래' });
          return { zone: an.load.zone, ratio: an.load.ratio,
            clearLabels: clr.insights.map(i => i.label),
            timedZone: timed.load.zone, timedTips: timed.load.tips.length };
        }""")
        check('%d 보존: 통증 없는 클리어 약점은 백핸드 하이클리어 진단 유지' % W,
              any('백핸드 하이클리어' in x for x in preserve['clearLabels']), preserve['clearLabels'])
        check('%d 보존: 운동 시간이 있으면 부하를 계산(ok 구간 · 조언 있음)' % W,
              preserve['timedZone'] == 'ok' and preserve['timedTips'] >= 1,
              {'zone': preserve['timedZone'], 'tips': preserve['timedTips']})
        check('%d 시간 미입력 날 zone = missing · ratio 0' % W,
              preserve['zone'] == 'missing' and preserve['ratio'] == 0, {'zone': preserve['zone'], 'ratio': preserve['ratio']})

        # ---------- 시나리오 A ----------
        print('  === %d A · 팔꿈치 + 드라이브 · 운동 시간 미입력 · 메모·영상 펼침(빈 칸) ===' % W, flush=True)
        seedN = pg.evaluate('() => BM.app.ctx.store.state.data.records.length')
        before = ui_fill(pg)
        check('%d A 저장 전: 메모·영상 접기가 열려 있다' % W, before['open'] is True, before)
        check('%d A 저장 전 초안: 컨디션 6 · 팔꿈치 · 드라이브 · 운동 시간 비움' % W,
              before['draft']['cond'] == 6 and before['draft']['pain'] == ['팔꿈치'] and
              before['draft']['weakness'] == ['드라이브'] and before['draft']['minutes'] is None, before['draft'])
        pg.click('[data-act="save-log"]')
        pg.wait_for_timeout(1800)
        st = analysis_state(pg)
        check('%d A 저장 직후: 메모·영상 접기가 함께 닫혔다' % W, st['detailOpen'] is False,
              {'detailOpen': st['detailOpen'], 'summary': st['detailSummary']})
        check('%d A AI 요약 태그: 오늘 통증·백핸드 엘보·드라이브' % W,
              len(st['metrics']) >= 3 and st['metrics'][0].startswith('오늘 통증') and
              '백핸드 엘보 · 어깨 보호' in st['metrics'] and '드라이브 · 백핸드 전환' in st['metrics'], st['metrics'])
        check('%d A 요약 태그에 백핸드 하이클리어 없음' % W,
              all('백핸드 하이클리어' not in x for x in st['metrics']), st['metrics'])
        labels = st['labels']
        check('%d A 진단: 첫 줄 오늘 통증 · 상위 3줄에 백핸드 엘보·드라이브' % W,
              bool(labels) and labels[0].startswith('오늘 통증') and '백핸드 엘보 · 어깨 보호' in labels[:3] and
              '드라이브 · 백핸드 전환' in labels[:3], labels)
        check('%d A 가드된 백핸드 하이클리어는 진단 줄에 없음' % W,
              all('백핸드 하이클리어' not in x for x in labels), labels)
        check('%d A 동작·드릴 카드 순서: 백핸드 엘보 → 드라이브·백핸드' % W,
              len(st['order']) >= 2 and st['order'][0] == 'backhand-elbow' and st['order'][1] == 'drive-backhand', st['order'])
        dt = st['detailText']
        check('%d A 부하 점검: 시간 미입력 안내 · 0배·적음 없음' % W,
              bool(st['load'] and st['load']['zone'] == 'missing' and st['loadHeadingShown'] and st['missingShown'] and
              '0배 · 적음' not in dt and '0배 · 적음' not in dt and '운동 시간(분)을 적으면' in dt), st['load'])
        mo = overflow(pg)
        ov = overlap(pg)
        check('%d A 화면: 가로 넘침 0 · 겹침 0' % W,
              mo['over'] == [] and mo['scrollW'] <= mo['innerW'] + 1 and ov == [], {'overflow': mo, 'overlap': ov})
        csp = pg.evaluate('() => window.__csp || []')
        check('%d A CSP 위반 0' % W, len(csp) == 0, csp[:5])

        if W == 390:
            pg.evaluate("""() => {
              const a = document.querySelector('[data-region="analysis"]');
              if (a) a.scrollIntoView({ block: 'start' });
              window.scrollBy(0, -70);
            }""")
            pg.wait_for_timeout(500)
            shot('ai')
            pg.evaluate("""() => {
              document.querySelectorAll('[data-fold="ai-detail"]').forEach(d => { d.open = true; });
            }""")
            pg.wait_for_timeout(400)
            pg.evaluate("""() => {
              const el = document.querySelector('[data-backhand-elbow]');
              if (el) el.scrollIntoView({ block: 'start' });
              window.scrollBy(0, -60);
            }""")
            pg.wait_for_timeout(500)
            shot('detail')
            loadBox = pg.evaluate("""() => {
              const hs = Array.from(document.querySelectorAll('[data-fold="ai-detail"] .sec-title'));
              const h = hs.filter(x => /부하 점검/.test(x.textContent))[0];
              if (!h) return null;
              const box = h.nextElementSibling;
              h.scrollIntoView({ block: 'start' });
              window.scrollBy(0, -70);
              return box ? box.textContent.replace(/\\s+/g, ' ').trim() : null;
            }""")
            pg.wait_for_timeout(400)
            shot('load')
            check('390 A 부하 점검 박스 문구 확인',
                  bool(loadBox) and '시간 미입력' in loadBox and '운동 시간(분)을 적으면' in loadBox and '0배' not in loadBox, loadBox)

        saved_id = st['lastSaved']['id'] if st['lastSaved'] else None
        if saved_id:
            deleted = pg.evaluate("""(id) => {
              const r = BM.app.ctx.store.actions.deleteLog(id);
              return { ok: !!(r && r.ok), records: BM.app.ctx.store.state.data.records.length };
            }""", saved_id)
            check('%d A 테스트용 저장 일지 삭제 → 기록 수 복구 (%d)' % (W, seedN),
                  deleted and deleted['ok'] and deleted['records'] == seedN, {'id': saved_id, **deleted})
        else:
            check('%d A 테스트용 저장 일지 삭제' % W, False, 'lastSavedLog 없음')

        # ---------- 시나리오 B ----------
        print('  === %d B · 메모를 적고 펼친 상태로 저장 ===' % W, flush=True)
        boot(pg)
        seedN2 = pg.evaluate('() => BM.app.ctx.store.state.data.records.length')
        before2 = ui_fill(pg, note='팔꿈치 조금 뻑뻑했음 · 테스트 메모')
        check('%d B 저장 전: 메모를 적고 접기가 열려 있다' % W,
              before2['open'] is True and '테스트 메모' in before2['draft']['note'], before2)
        pg.click('[data-act="save-log"]')
        pg.wait_for_timeout(1800)
        st2 = analysis_state(pg)
        check('%d B 메모를 적은 저장도 접기가 닫혔다' % W, st2['detailOpen'] is False,
              {'detailOpen': st2['detailOpen'], 'summary': st2['detailSummary']})
        check('%d B 저장된 일지에 메모가 남았다' % W,
              st2['lastSaved'] and '테스트 메모' in st2['lastSaved']['note'], st2['lastSaved'])
        check('%d B 메모 저장 뒤에도 부하 점검은 시간 미입력' % W,
              st2['load'] and st2['load']['zone'] == 'missing' and st2['missingShown'], st2['load'])
        saved_id2 = st2['lastSaved']['id'] if st2['lastSaved'] else None
        if saved_id2:
            deleted2 = pg.evaluate("""(id) => {
              const r = BM.app.ctx.store.actions.deleteLog(id);
              return { ok: !!(r && r.ok), records: BM.app.ctx.store.state.data.records.length };
            }""", saved_id2)
            check('%d B 테스트용 저장 일지 2 삭제 → 기록 수 복구 (%d)' % (W, seedN2),
                  deleted2 and deleted2['ok'] and deleted2['records'] == seedN2, {'id': saved_id2, **deleted2})
        ctx.close()
    browser.close()

if httpd is not None:
    httpd.shutdown()

print('\n콘솔 오류 %d · 페이지 예외 %d' % (len(console_errors), len(page_errors)), flush=True)
for e in console_errors[:8]:
    print('  console:', e, flush=True)
for e in page_errors[:8]:
    print('  pageerror:', e, flush=True)
okN = sum(1 for c in checks if c['ok'])
print('\n%d/%d 통과' % (okN, len(checks)), flush=True)
for c in [c for c in checks if not c['ok']]:
    print('  FAIL:', c['name'], '|', c['detail'][:400], flush=True)
with open(REPORT, 'w') as f:
    json.dump({'mode': MODE, 'checks': checks, 'console': console_errors, 'pageerrors': page_errors},
              f, ensure_ascii=False, indent=1)
raise SystemExit(0 if okN == len(checks) and not console_errors and not page_errors else 1)
