#!/usr/bin/env python3
"""2026-12-03 18시 사용성 점검 미리보기 — 3건 화면 검증 (390x844, has_touch)

  1) 일지 & AI : 저장 직후 폼 초기화 + 저장 직후 한 줄 + '지난 운동 그대로 채우기'가 오늘 이전 운동으로
  2) 배드민턴 AI : 공유 카드 요약이 '무난' 한 단어가 아님 + 통증 날 기술 안내/접힘 정리
  3) 1:1 매칭 : 상단 내 카드 '수락하면 보낸 분 하트 2개 차감'

  실행: LD_LIBRARY_PATH=/workspace/tmp/syslibs python3 test/check-1203-1800-local.py
  결과: downloads/preview-1203-1800-log-reset.png · -ai-card.png · -matching-heart.png
        downloads/preview-1203-1800-report.json
"""
import base64
import http.server
import json
import os
import socketserver
import threading

from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = '/workspace/downloads'
PORT = 8931
BASE = 'http://127.0.0.1:%d/index.html' % PORT

errors = []
page_errors = []
net_fails = []
checks = []
BLOCKED = ('supabase.co', 'google', 'jsdelivr', 'gstatic')


def check(name, ok, detail=''):
    checks.append({'name': name, 'ok': bool(ok), 'detail': str(detail)[:400]})
    print(('  OK  ' if ok else '  FAIL ') + name + ((' / ' + str(detail)[:200]) if detail else ''), flush=True)


class Handler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *a, **kw):
        super().__init__(*a, directory=ROOT, **kw)

    def log_message(self, *a):
        pass


socketserver.TCPServer.allow_reuse_address = True
httpd = socketserver.TCPServer(('127.0.0.1', PORT), Handler)
threading.Thread(target=httpd.serve_forever, daemon=True).start()

SEED = r"""() => {
  const D = BM.domain, U = BM.util;
  const today = U.ymd();
  const y1 = U.ymd(U.addDays(new Date(), -1));
  const y2 = U.ymd(U.addDays(new Date(), -2));
  const rows = [];
  const push = (e) => rows.push(D.toRow(e));
  push({ id:'pf_me', type:'프로필', createdAt:'2026-11-01 09:00:00', nick:'조환비', userKey:'demo_me',
         level:'C조', discipline:'복식', region:'서울', club:'마포구민체육센터', theme:{ theme:'th_def', avatar:'🦋' } });
  push({ id:'mp_me', type:'매칭프로필', createdAt:'2026-11-01 09:05:00', nick:'조환비', userKey:'demo_me',
         payload:{ club:'마포구민체육센터', region:'서울', level:'C조', discipline:'복식', activityAt: today + ' 12:00:00' } });
  // 지난 운동: 어제(y1) 70분 컨디션 5~6 · 드라이브 / 그 전(y2) 50분
  push({ id:'rec_y1', type:'기록', createdAt: y1 + ' 20:00:00', date: y1, userKey:'demo_me',
         cond: 6, intensity: 6, minutes: 70, done:['드라이브 연습'], weakness:['드라이브'] });
  push({ id:'rec_y2', type:'기록', createdAt: y2 + ' 20:00:00', date: y2, userKey:'demo_me',
         cond: 8, intensity: 7, minutes: 50, done:['풋워크'], weakness:['풋워크'] });
  localStorage.setItem('bm_rows_v1', JSON.stringify(rows));
  return { rows: rows.length, today: today, y1: y1, y2: y2 };
}"""

with sync_playwright() as p:
    b = p.chromium.launch(args=['--enable-unsafe-swiftshader', '--use-gl=angle', '--use-angle=swiftshader'])
    ctx = b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2,
                        is_mobile=True, has_touch=True, locale='ko-KR', service_workers='block')

    def route(r):
        u = r.request.url
        if any(s in u for s in BLOCKED):
            return r.abort()
        return r.continue_()

    ctx.route('**/*', route)
    pg = ctx.new_page()
    cdp = ctx.new_cdp_session(pg)

    def on_console(m):
        t = m.text or ''
        if m.type == 'error' and 'Failed to load resource' not in t:
            errors.append(t)

    pg.on('console', on_console)
    pg.on('pageerror', lambda e: page_errors.append(str(e)))
    pg.on('requestfailed', lambda r: None if any(s in r.url for s in BLOCKED) else net_fails.append(r.url))

    def grab(name):
        r = cdp.send('Page.captureScreenshot', {'format': 'png', 'captureBeyondViewport': False})
        path = os.path.join(OUT, name + '.png')
        open(path, 'wb').write(base64.b64decode(r['data']))
        print('saved', os.path.basename(path), flush=True)
        return path

    pg.goto(BASE, wait_until='networkidle')
    pg.evaluate("""() => {
      localStorage.clear();
      localStorage.setItem('bm_backend_v1', JSON.stringify('local'));
      localStorage.setItem('bm_auth_v1', JSON.stringify({kind:'guest', guest:true, name:'조환비',
        at:new Date().toISOString(), onboardedAt:'2026-11-01 09:00:00',
        profile:{nick:'조환비', level:'C조', discipline:'복식', region:'서울', club:'마포구민체육센터', onboardedAt:'2026-11-01 09:00:00'}}));
      localStorage.setItem('bm_seen_v1','true');
    }""")
    seed = pg.evaluate(SEED)
    print('seed', seed, flush=True)
    pg.reload(wait_until='networkidle')
    pg.wait_for_timeout(1600)
    for _ in range(4):
        c = pg.locator('#sheet [data-close]')
        if c.count():
            c.first.click()
            pg.wait_for_timeout(220)
        else:
            break

    # ================= 1) 일지 & AI : 저장 직후 폼 초기화 =================
    pg.tap('[data-tab="log"]')
    pg.wait_for_timeout(800)
    before = pg.evaluate("""() => {
      const q = document.querySelector('[data-quickfill]');
      return { text: q ? q.innerText.replace(/\\s+/g, ' ').trim() : '' };
    }""")
    check('저장 전 지난 운동은 어제 일지(70분)', '70분' in before['text'], before['text'])

    pg.tap('[data-cond-band="normal"]')
    pg.wait_for_timeout(250)
    pg.tap('[data-chipgroup="pain"] [data-chip="무릎"]')
    pg.wait_for_timeout(250)
    pg.locator('[data-field="minutes"]').first.fill('40')
    pg.wait_for_timeout(200)
    pg.tap('[data-chipgroup="weakness"] [data-chip="드라이브"]')
    pg.wait_for_timeout(250)
    pg.locator('[data-act="save-log"]').first.scroll_into_view_if_needed()
    pg.wait_for_timeout(200)
    save_btn = pg.locator('[data-act="save-log"]').first.bounding_box()
    pg.touchscreen.tap(save_btn['x'] + save_btn['width'] / 2, save_btn['y'] + save_btn['height'] / 2)
    pg.wait_for_timeout(1900)

    after = pg.evaluate("""() => {
      const st = BM.app.ctx.store.state;
      const on = document.querySelector('[data-cond-band].is-on');
      const q = document.querySelector('[data-quickfill]');
      const note = document.querySelector('[data-log-saved]');
      const minEl = document.querySelector('[data-form="log"] [data-field="minutes"]');
      return {
        draft: { cond: st.drafts.log.cond, minutes: st.drafts.log.minutes,
                 pain: st.drafts.log.pain, weakness: st.drafts.log.weakness },
        condOn: on ? on.getAttribute('data-cond-band') : null,
        hours: minEl ? minEl.value : 'x',
        painOn: Array.from(document.querySelectorAll('[data-chipgroup="pain"] .chip.is-on')).map(c => c.getAttribute('data-chip')),
        weakOn: Array.from(document.querySelectorAll('[data-chipgroup="weakness"] .chip.is-on')).map(c => c.getAttribute('data-chip')),
        savedNote: note ? note.innerText.replace(/\\s+/g, ' ').trim() : '',
        quick: q ? q.innerText.replace(/\\s+/g, ' ').trim() : '',
        records: st.data.records.length
      };
    }""")
    print('after save', json.dumps(after, ensure_ascii=False), flush=True)
    check('저장하면 초안이 비워진다(컨디션·시간)', after['draft']['cond'] is None and after['draft']['minutes'] is None, after['draft'])
    check('입력 폼 컨디션 선택도 꺼진다', after['condOn'] is None, after['condOn'])
    check('운동 시간 칸도 빈다', after['hours'] == '', after['hours'])
    check('아픈 부위·약점 칩도 꺼진다', after['painOn'] == [] and after['weakOn'] == [], after['painOn'] + after['weakOn'])
    check('저장 직후 한 줄이 보인다', '방금 저장했어요' in after['savedNote'] and '비워 뒀어요' in after['savedNote'], after['savedNote'])
    check('지난 운동 버튼은 방금 저장한 오늘 일지가 아니라 어제 일지', '70분' in after['quick'] and '40분' not in after['quick'], after['quick'])

    # 폼 위쪽(저장 직후 한 줄 + 빈 칸) 화면
    pg.evaluate("""() => {
      const f = document.querySelector('[data-form="log"]');
      if (f) f.scrollIntoView({ block: 'start' });
    }""")
    pg.wait_for_timeout(500)
    grab('preview-1203-1800-log-reset')

    # ================= 2) 배드민턴 AI : 요약 · 접힘 =================
    ai = pg.evaluate("""() => {
      const share = document.querySelector('[data-region="share"] .sharebar__s');
      const folds = Array.from(document.querySelectorAll('[data-region="analysis"] > details.fold'));
      const drills = Array.from(document.querySelectorAll('.drills--core .drill__top strong')).map(n => n.innerText);
      return {
        summary: share ? share.innerText.trim() : '',
        folds: folds.map(d => ({ fold: d.getAttribute('data-fold'),
          sum: ((d.querySelector('.fold__sum') || {}).innerText || '').replace(/\\s+/g, ' ').trim() })),
        easyGuide: !!document.querySelector('[data-fold="easy-guide"]'),
        swap: (document.querySelector('[data-drill-swap]') || {}).innerText || '',
        drills: drills
      };
    }""")
    print('ai', json.dumps(ai, ensure_ascii=False, indent=1), flush=True)
    check('공유 요약이 "무난" 한 단어가 아니다', ai['summary'] not in ('무난', '') and len(ai['summary']) > 8, ai['summary'])
    check('요약에 컨디션·시간·아픈 부위', ('무난한 컨디션' in ai['summary']) and ('40분' in ai['summary']) and ('무릎' in ai['summary']), ai['summary'])
    check('통증 날에는 기술 드릴 쉬운 설명 접기가 없다', ai['easyGuide'] is False, ai['easyGuide'])
    check('통증 안내 한 줄은 그대로', '무릎 통증' in ai['swap'], ai['swap'])
    check('회복 드릴 3가지', len(ai['drills']) == 3 and '스트레칭' in ' '.join(ai['drills']), ai['drills'])
    tops = [f['fold'] for f in ai['folds']]
    check('AI 카드 접힘이 4줄로 정리', len(tops) <= 4, tops)
    check('접힘: 자세히 보기 · 관절 보호 · 맞춤 처방 · 더 보기', tops == ['ai-detail', 'guard', 'care', 'more'], tops)
    check('선수 루틴 접기는 감춤', 'pro' not in tops, tops)

    pg.evaluate("""() => {
      const s = document.querySelector('[data-region="share"]');
      if (s) s.scrollIntoView({ block: 'center' });
    }""")
    pg.wait_for_timeout(450)
    grab('preview-1203-1800-ai-card')
    # 접힘 목록이 몇 줄인지도 한 장 더 (점검 지적: 8줄 → 4줄)
    pg.evaluate("""() => {
      const f = document.querySelector('[data-region="analysis"] [data-fold="ai-detail"]');
      if (f) f.scrollIntoView({ block: 'center' });
    }""")
    pg.wait_for_timeout(450)
    grab('preview-1203-1800-ai-folds')

    # 지난 운동 그대로 채우기 → 어제 값이 들어오는지
    pg.tap('[data-act="quick-fill"]')
    pg.wait_for_timeout(1200)
    filled = pg.evaluate("""() => {
      const st = BM.app.ctx.store.state;
      const on = document.querySelector('[data-cond-band].is-on');
      return { cond: st.drafts.log.cond, minutes: st.drafts.log.minutes,
               done: st.drafts.log.done, band: on ? on.getAttribute('data-cond-band') : null,
               note: !!document.querySelector('[data-log-saved]') };
    }""")
    print('after fill', json.dumps(filled, ensure_ascii=False), flush=True)
    check('지난 운동 그대로 채우기 = 어제 값(70분·5~6점)', filled['minutes'] == 70 and filled['cond'] == 6, filled)
    check('채우면 폼에 바로 반영', filled['band'] == 'normal', filled['band'])
    check('새로 적기 시작하면 저장 직후 한 줄은 사라진다', filled['note'] is False, filled['note'])

    # ================= 3) 1:1 매칭 : 상단 배너 하트 =================
    pg.tap('[data-tab="matching"]')
    pg.wait_for_timeout(1000)
    match = pg.evaluate("""() => {
      const hearts = document.querySelector('.mycard__hearts');
      const txt = document.body.innerText;
      return {
        banner: hearts ? hearts.innerText.replace(/\\s+/g, ' ').trim() : '',
        html: hearts ? hearts.innerHTML : '',
        old: txt.indexOf('수락 시 하트 2개') >= 0
      };
    }""")
    print('match', json.dumps(match, ensure_ascii=False), flush=True)
    check('상단 배너에 "보낸 분 하트 2개 차감"', '보낸 분' in match['banner'] and '하트 2개 차감' in match['banner'], match['banner'])
    check('내 하트가 빠지는 것처럼 읽히던 문구 없음', match['old'] is False, match['old'])

    pg.evaluate("""() => { const c = document.querySelector('.mycard__hearts'); if (c) c.scrollIntoView({ block: 'center' }); }""")
    pg.wait_for_timeout(400)
    grab('preview-1203-1800-matching-heart')

    # ---------- 오류 0 확인 ----------
    check('콘솔 오류 0건', len(errors) == 0, errors[:3])
    check('페이지 예외 0건', len(page_errors) == 0, page_errors[:3])
    check('네트워크 실패 0건(외부 분석도구 제외)', len(net_fails) == 0, net_fails[:3])

    report = {
        'checks': checks,
        'passed': sum(1 for c in checks if c['ok']),
        'total': len(checks),
        'console_errors': errors,
        'page_errors': page_errors,
        'network_failures': net_fails,
        'seed': seed,
        'after_save': after,
        'ai': ai,
        'matching': match
    }
    with open(os.path.join(OUT, 'preview-1203-1800-report.json'), 'w') as f:
        json.dump(report, f, ensure_ascii=False, indent=1)
    print('\n%d/%d checks passed' % (report['passed'], report['total']), flush=True)
    b.close()
