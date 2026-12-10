/* ============================================================
 * test/v1120.test.js — bm-v1.138.0
 *
 *   승우 님 요청: "전체적인 이미지 좀더 사람들이 편하게 바꿔볼수있어?"
 *   화면을 390×844로 열어 보고 고친 전면 리디자인을 고정합니다.
 *
 *   1) 글꼴·숫자 — 한국어 산세리프 이름 고정 + 고정폭 숫자
 *      (숫자만 명조로 튀던 68점 · 11 · 90 · 63% 를 산세리프로)
 *   2) 표면 — 20px 라운드 · 옅은 선 · 낮은 그림자 · 넉넉한 여백
 *   3) 고정 바 — 위 하위 탭·아래 5개 독 불투명(뒤 글씨 비침 0) + 본문 아래 여백
 *   4) 구성 — 매칭 카드 3단(상단 프로필+궁합 / 중단 소개+태그 / 하단 액션),
 *      일지 공유 초대 펼침, MY 꾸미기 한 줄 버튼 + 두 입구 통일
 *   5) 기능 보호 — 문구·id·data-act 그대로, 44px 터치 규칙 유지
 *
 *   실행: node test/run.js
 * ============================================================ */
(function (root) {
  'use strict';
  var BM = root.BM;
  var t = BM.test, test = t.test, eq = t.eq, ok = t.ok, includes = t.includes, excludes = t.excludes;

  var hasNode = false;
  try { hasNode = typeof require === 'function' && typeof root.__REPO_ROOT__ === 'string'; } catch (e) { hasNode = false; }
  function readRoot(file) {
    var fs = require('fs'), path = require('path');
    return fs.readFileSync(path.join(root.__REPO_ROOT__, file), 'utf8');
  }
  /* 규칙 하나의 본문만 잘라 옵니다 (뒤에 덮어쓴 규칙과 섞이지 않게) */
  function block(css, selector) {
    var at = css.indexOf(selector + ' {');
    if (at < 0) at = css.indexOf(selector + '{');
    if (at < 0) return '';
    return css.slice(at, css.indexOf('}', at));
  }

  var ME = {
    key: BM.seed.ME, nick: '나래', level: 'C조', discipline: '복식', bio: '소개',
    region: '경기', club: '나래울', gender: '비공개', style: '공격형',
    theme: { theme: 'th_def', avatar: '🦋' }
  };

  function stateOf(extra) {
    var rows = BM.fixtures.demo();
    var data = BM.store.derive(rows, BM.seed.ME);
    data.stats = { count: 10, minutesMonth: 0, winRate: 63, streak: 2, sessions14: 10, avgCond: 6.2 };
    data.hearts = {
      balance: 8, adLimit: 5, adUsedToday: 0, todayEarned: 0, checkinReward: 1, adReward: 1,
      matchCost: 2, giftCost: 1, adCooldownSec: 30, history: []
    };
    var st = {
      ready: true, mode: 'local', me: JSON.parse(JSON.stringify(ME)), rows: rows, data: data,
      drafts: {
        log: { date: '2026-12-01', cond: 6, intensity: 6, minutes: 60, done: [], games: [{ a: '', b: '' }], pain: [], weakness: [], note: '', pro: {} }
      },
      ui: {
        tab: 'matching',
        matchFilter: { level: '', gender: '', region: '', discipline: '', query: '' },
        matchStarted: false, matchTab: 'find', matchSort: 'score', matchFilterOpen: '',
        chatRoom: null, chatOther: '', chatDraft: '', coachTab: '', coachPlayer: null,
        composer: '', composerTopic: '자유', replyTo: null
      },
      analysis: null, queue: [], locks: {}, syncState: 'idle', syncError: null, lastSync: '',
      stats: { writes: 0, blocked: 0, failed: 0 }
    };
    Object.keys(extra || {}).forEach(function (k) { st[k] = extra[k]; });
    return st;
  }

  /* ============================================================
   * 1. 글꼴 · 숫자
   * ============================================================ */

  test('v1.120 글꼴: 한국어 산세리프를 이름으로 고정하고 숫자는 고정폭으로', function () {
    if (!hasNode) return;
    var css = readRoot('styles.css');
    includes(css, '"Noto Sans CJK KR"', '리눅스·일부 안드로이드에서 명조로 대체되던 것을 막는 글꼴');
    includes(css, '"Noto Sans KR"', '안드로이드 기본 한국어 산세리프');
    includes(css, '"Pretendard"', '디자인 기본 글꼴');
    includes(css, 'font-feature-settings: "tnum" 1', '숫자 고정폭 켜기');
    includes(css, 'font-variant-numeric: tabular-nums', '숫자 폭 고정');
    /* 명조(serif)를 일부러 쓰는 규칙이 없어야 합니다 — 단, 세로 한자 각오 배경
     * (bm-v1.159.0)은 붓글씨 느낌을 위해 명조를 쓰는 것이 의도된 예외입니다(그 아래 구역만).
     * 버전이 오를 때마다 이 나눔점이 어긋나지 않게 글자(🖌️)로 나눕니다. */
    var body = css.split('🖌️')[0];
    excludes(body, 'font-family: serif', '명조 강제 없음');
    excludes(body, 'Noto Serif', '명조 글꼴 없음');
    includes(css, 'bm-v1.159.0 — 🖌️', '각오 배경 구역은 명조 예외로 분리');
  });

  test('v1.120 숫자: 궁합·기록·승률이 고정폭으로 그려진다', function () {
    if (!hasNode) return;
    var css = readRoot('styles.css');
    ['.fit strong', '.stat strong', '.heartstats strong'].forEach(function (sel) {
      var seg = block(css, sel);
      ok(seg, sel + ' 규칙이 있어야 합니다');
    });
    includes(css, '.fit strong, .stat strong, .heartstats strong', '주요 숫자 묶음 규칙');
  });

  /* ============================================================
   * 2. 표면 — 라운드 · 여백 · 그림자
   * ============================================================ */

  test('v1.120 표면: 카드는 20px 라운드 · 옅은 선 · 낮은 그림자 · 20px 안쪽 여백', function () {
    if (!hasNode) return;
    var css = readRoot('styles.css');
    var card = css.slice(css.lastIndexOf('.card {'));
    card = card.slice(0, card.indexOf('}'));
    includes(card, 'border-radius: 20px', '카드 라운드');
    includes(card, 'padding: 20px', '카드 안쪽 여백');
    includes(card, 'box-shadow', '낮은 그림자');
    includes(css, '.view { gap: 16px; }', '카드 사이 간격');
  });

  test('v1.120 여백: 5개 탭 본문 아래를 넉넉히 두어 마지막 카드가 독에 걸리지 않는다', function () {
    if (!hasNode) return;
    var css = readRoot('styles.css');
    includes(css, '.main > .view[data-view="log"] { padding-bottom: 150px; }', '일지 & AI 아래 여백(저장 바 + 독)');
    var main = css.slice(css.lastIndexOf('.main {'));
    main = main.slice(0, main.indexOf('}'));
    includes(main, 'var(--nav-h)', '독 높이만큼 비워 둠');
    includes(main, '48px', '독 위 여유');
  });

  /* ============================================================
   * 3. 고정 바 — 뒤 글씨가 비치지 않는다
   * ============================================================ */

  test('v1.120 고정 바: 매칭 하위 탭은 불투명 + 헤더에 붙고, 뒤가 비치지 않는다', function () {
    if (!hasNode) return;
    var css = readRoot('styles.css');
    /* 이번 판에서 덧쓴 규칙(마지막 .mtabs 블록)이 기준입니다 */
    var at = css.lastIndexOf('.mtabs {');
    ok(at > 0, '.mtabs 규칙');
    var seg = css.slice(at, css.indexOf('}', at));
    includes(seg, 'background: var(--bg)', '불투명한 바탕(화면과 같은 색)');
    includes(seg, '-webkit-backdrop-filter: none', '블러 반투명 해제');
    includes(seg, 'backdrop-filter: none', '블러 반투명 해제');
    includes(seg, 'top: calc(var(--hdr-h) + var(--safe-t))', '헤더에 딱 붙임(위로 새지 않게)');
    includes(seg, 'margin: 0 -16px', '화면 폭을 꽉 채우는 띠(모서리 사이로 새지 않게)');
    includes(seg, 'border-radius: 0', '둥근 모서리 없이 곧게');
    includes(seg, 'border-bottom: 1px solid', '은은한 하단 경계선');
    excludes(css, '.mtabs::before', '예전 반투명 띠는 지웠다');
  });

  test('v1.120 고정 바: 하단 5개 독도 불투명 + 바깥 띠 + 낮은 그림자', function () {
    if (!hasNode) return;
    var css = readRoot('styles.css');
    var at = css.lastIndexOf('\n.tabbar {');
    ok(at > 0, '.tabbar 규칙');
    var seg = css.slice(at, css.indexOf('}', at));
    includes(seg, 'background: color-mix(in srgb, var(--card) 97%, var(--bg))', '거의 불투명한 바탕');
    includes(seg, 'backdrop-filter: none', '블러 해제');
    includes(seg, 'box-shadow: 0 0 0 6px var(--bg)', '바깥 바탕색 띠');
    excludes(css, '.tabbar::before', '예전 반투명 띠 규칙은 지웠다');
    /* 밤 테마의 반투명 규칙([data-theme="th_night"] .tabbar)을 이기는 규칙 */
    includes(css, '[data-theme] .tabbar { background: color-mix(in srgb, var(--card) 97%, var(--bg)); }',
      '테마와 무관하게 불투명');
  });

  test('v1.120 고정 바: 저장하고 AI 분석 바도 같은 결(불투명 · 낮은 그림자)', function () {
    if (!hasNode) return;
    var css = readRoot('styles.css');
    includes(css, 'background: color-mix(in srgb, var(--card) 97%, var(--bg))', '불투명(독·저장 바 공통)');
    var at = css.lastIndexOf('.submit-wrap.savebar {');
    ok(at > 0, '저장 바 규칙');
    var seg = css.slice(at, css.indexOf('}', at));
    includes(seg, 'box-shadow', '낮은 그림자만 덧쓴다');
  });

  /* ============================================================
   * 4. 구성 — 매칭 카드 3단 · 일지 공유 · MY
   * ============================================================ */

  test('v1.120 매칭: 카드가 상단(프로필+궁합) / 중단(소개+태그) / 하단(액션) 3단', function () {
    var html = BM.views.matching.render(stateOf({ ui: { tab: 'matching', matchFilter: { level: '전체', region: '전체', discipline: '전체' } } }));
    includes(html, 'pcard__top', '상단');
    includes(html, 'pcard__mid', '중단(새 묶음)');
    includes(html, 'pcard__act', '하단');
    var top = html.slice(html.indexOf('pcard__top'), html.indexOf('pcard__mid'));
    includes(top, 'fit', '상단 오른쪽 궁합');
    /* 응원 버튼은 상단이 아니라 하단 액션 줄에 있다 */
    excludes(top, 'cheerbtn', '상단에는 응원 버튼이 없다');
    var act = html.slice(html.indexOf('pcard__act'));
    act = act.slice(0, act.indexOf('</article>'));
    includes(act, 'cheerbtn', '하단에 응원 버튼');
    includes(act, 'data-open-profile', '하단에 매칭 버튼');
    includes(top, 'pcard__name', '상단에 닉네임');
  });

  test('v1.120 매칭: 하단 액션 줄은 구분선으로 나누고 버튼은 44px 이상', function () {
    if (!hasNode) return;
    var css = readRoot('styles.css');
    var at = css.lastIndexOf('.pcard__act {');
    var seg = css.slice(at, css.indexOf('}', at));
    includes(seg, 'border-top: 1px solid', '얇은 구분선');
    var btn = css.slice(css.lastIndexOf('.pcard__act .btn'));
    btn = btn.slice(0, btn.indexOf('}'));
    includes(btn, 'min-height: 44px', '카드 버튼 44px');
  });

  test('v1.120 일지: 저장 직후 공유 초대는 큰 버튼 하나 + 조용한 보조 줄 + 작은 토글', function () {
    var me = stateOf().me;
    var st = stateOf({
      ui: { tab: 'log', matchFilter: {}, composer: '', replyTo: null, lastSavedLog: { date: '2026-12-01', minutes: 90, cond: 7, done: ['드라이브'], weakness: [] } },
      analysis: { score: 68, headline: '잘 채운 하루예요', focus: '드라이브 정확도', weakness: [], drills: { drills: [] },
        week: [], care: { warmup: [], rehab: [], stretch: [], mental: [] }, risk: [], metrics: [] }
    });
    var html = BM.views.log.render(st);
    includes(html, 'sharebar sharebar--now', '분석 카드 안 한 곳');
    includes(html, '스매시 임팩트 공유 카드 열기', '큰 버튼');
    includes(html, '커뮤니티에 오늘 운동 공유', '보조 줄(문구 그대로)');
    includes(html, 'sharebar__alt', '조용한 보조 줄 클래스');
    includes(html, '내 3D 라켓 함께 담기', '작은 토글');
    includes(html, 'data-act="toggle-racket"', '토글 동작 그대로');
    includes(html, 'data-act="share-card"', '공유 동작 그대로');
    includes(html, 'data-act="share-log"', '커뮤니티 공유 동작 그대로');
    ok(me, '상태 준비');
  });

  test('v1.120 일지: 공유 초대는 카드 안 또 다른 상자가 아니라 구분선으로 이어진다', function () {
    if (!hasNode) return;
    var css = readRoot('styles.css');
    var at = css.lastIndexOf('.sharebar--now {');
    var seg = css.slice(at, css.indexOf('}', at));
    includes(seg, 'background: transparent', '바탕 없음');
    includes(seg, 'border-top: 1px solid', '위 구분선 하나');
    includes(seg, 'border: 0', '상자 테두리 없음');
    includes(seg, 'box-shadow: none', '그림자 없음');
  });

  test('v1.120 MY: 꾸미기 버튼은 한 줄 가벼운 버튼 + 아래 안내 한 줄', function () {
    var html = BM.views.my.render(stateOf());
    includes(html, 'profile__deco', '버튼 클래스 그대로');
    includes(html, 'data-act="decorate-sheet"', '동작 그대로');
    includes(html, '프로필 꾸미기', '문구 그대로');
    includes(html, '닉네임 · 사진 · 프레임', '무엇을 고치는지 한 줄 안내(시트 범위)');
    /* 두 줄짜리 설명은 버튼 밖으로 나왔다 */
    var btn = html.slice(html.indexOf('class="btn btn--big profile__deco"'), html.indexOf('</button>', html.indexOf('profile__deco')));
    includes(btn, 'profile__deco-t', '한 줄 제목');
    excludes(btn, '닉네임 · 사진 · 프레임', '버튼 안에 긴 설명이 없다');
  });

  test('v1.120 MY: 꾸미기 버튼은 진초록 덩어리가 아니라 옅은 민트 한 줄', function () {
    if (!hasNode) return;
    var css = readRoot('styles.css');
    var at = css.lastIndexOf('.profile__deco {');
    var seg = css.slice(at, css.indexOf('}', at));
    includes(seg, 'background: color-mix(in srgb, var(--accent) 9%, transparent)', '옅은 민트');
    includes(seg, 'flex-direction: row', '한 줄');
    includes(seg, 'min-height: 46px', '44px 이상');
    includes(seg, 'box-shadow: none', '무거운 그림자 없음');
  });

  test('v1.120 MY: 인스타 공유 · 상세 리포트 입구가 같은 높이·같은 결', function () {
    var html = BM.views.my.render(stateOf());
    includes(html, 'share-entry', '공유 입구');
    includes(html, 'rptbtn', '리포트 입구');
    includes(html, 'rptbtn__ico', '리포트도 아이콘 타일');
    includes(BM.report.entryHtml(), '📊', '아이콘은 타일로 옮겨도 남아 있다');
    includes(BM.report.entryHtml(), '주간·월간 상세 리포트 보기', '문구 그대로');
    includes(BM.report.entryHtml(), 'data-act="open-report"', '동작 그대로');
    if (!hasNode) return;
    var css = readRoot('styles.css');
    var at = css.lastIndexOf('.share-entry, .rptbtn {');
    ok(at > 0, '두 입구를 함께 다루는 규칙');
    var seg = css.slice(at, css.indexOf('}', at));
    includes(seg, 'min-height: 64px', '같은 높이');
    includes(seg, 'background: var(--card)', '같은 바탕');
  });

  /* ============================================================
   * 5. 보호 — 기능·문구·터치 규칙
   * ============================================================ */

  test('v1.120 보호: 매칭·일지·MY의 기존 동작(data-act)이 그대로 있다', function () {
    var my = BM.views.my.render(stateOf());
    ['decorate-sheet', 'share-card', 'open-report', 'checkin', 'ad'].forEach(function (act) {
      includes(my, 'data-act="' + act + '"', 'MY ' + act);
    });
    var html = BM.views.matching.render(stateOf({ ui: { tab: 'matching', matchFilter: { level: '전체', region: '전체', discipline: '전체' } } }));
    ok(html.indexOf('data-open-profile') > 0, '매칭 카드 → 프로필');
    ok(html.indexOf('data-cheer') > 0, '응원 버튼');
  });

  test('v1.120 보호: 44px 터치 규칙은 그대로', function () {
    if (!hasNode) return;
    var css = readRoot('styles.css');
    includes(css, '@media (pointer: coarse)', '손가락 기기 규칙');
    includes(css, '.btn--sm, .chip, .chip--sm, .seg__btn, .mtab, .fbtn, .fall,', '버튼·칩 44px 목록');
    includes(css, '.mtab { border-radius: 12px; }', '탭 모양만 다듬고 높이는 규칙에 맡긴다');
  });

  test('v1.120 안전: 새 화면 문구도 esc 를 거치고 실존 선수 이름이 없다', function () {
    if (!hasNode) return;
    var files = ['styles.css', 'js/views/matching.js', 'js/views/log.js', 'js/views/my.js', 'js/report.js'];
    files.forEach(function (f) {
      var s = readRoot(f);
      ['김원호', '안세영', '서승재', '요넥스', 'YONEX'].forEach(function (n) {
        excludes(s, n, f + ' 에 실존 선수·브랜드 이름 없음');
      });
    });
    var src = readRoot('js/views/matching.js');
    includes(src, 'U.esc(p.nick)', '닉네임은 그대로 이스케이프');
  });

  /* ============================================================
   * 6. 버전 동기화
   * ============================================================ */

  test('v1.120 버전: sw · app · push · 3D rev · 스타일 캐시 · TWA · README · 테스트 목록', function () {
    if (!hasNode) return;
    includes(readRoot('sw.js'), "var VERSION = 'bm-v1.164.0'", 'sw 버전');
    includes(readRoot('app.js'), "version: 'v1.164.0'", 'app 버전');
    includes(readRoot('js/push.js'), "version: 'v1.164.0'", 'push 버전');
    includes(readRoot('js/racket3d.js'), "var REV = '1.164.0'", '3D rev');
    includes(readRoot('index.html'), 'styles.css?v=20261210-1', '스타일 캐시');
    var twa = JSON.parse(readRoot('twa-manifest.json'));
    eq(twa.appVersionName, '1.164.0', 'TWA 이름');
    eq(twa.appVersion, '1.164.0', 'TWA appVersion');
    eq(twa.appVersionCode, 158, 'TWA 코드');
    includes(readRoot('README.md'), 'bm-v1.164.0', 'README 변경 이력');
    includes(readRoot('test/run.js'), 'test/v1120.test.js', '테스트 목록');
    /* sw.js 변경 이력에도 이번 판이 남아 있다 */
    includes(readRoot('sw.js'), 'bm-v1.164.0', 'sw 변경 이력');
    includes(readRoot('sw.js'), 'v=20261201-5', 'sw 이력의 스타일 캐시 키');
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
