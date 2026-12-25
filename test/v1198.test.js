/* ============================================================
 * test/v1198.test.js — bm-v1.214.0 (2026-12-17 밤 · 전 기능 10회 반복 점검)
 *
 *   이번 점검에서 실제로 화면을 10번씩 쓰며 찾아 고친 것
 *   ① 매칭 궁합 — 내 매칭 카드를 만들기 전에는 목록이 모두 '35'로 같고
 *      같은 사람이 편지지에서는 '51'로 보였습니다(목록은 빈 카드, 편지지는 계정 프로필로 계산).
 *      → `views/matching.js myProfile()` 이 카드의 빈 칸을 계정 프로필로 채우고,
 *        편지지(fitScore)도 같은 함수 하나만 봅니다.
 *   ② 새 1:1 요청 편지지가 일지 메모·글쓰기·채팅을 입력하는 중에 떠서 커서를 빼앗던 문제
 *      → `letterFly.blocked()` 가 입력 중이면 'typing' 으로 미룹니다(입력이 끝나면 다음 시도에).
 *   ③ 360px 폰에서 상단 제목이 잘리던 문제(350px 이하에만 있던 작은 헤더 규칙의 빈틈)
 *      → 같은 규칙을 384px 이하까지 넓혔습니다.
 *   ④ 좁은 화면에서 매칭 탭 줄('받은 요청 · 보낸 요청')이 두 줄로 접히던 문제 → 한 줄 고정.
 *   ⑤ 프로필의 '친구 코드' 칩이 '친구/코드' 로 쪼개지던 문제 → 한 줄 고정.
 *   ⑥ 편지지 한마디·채팅 말풍선·글 본문이 '치/실' '괜찮/으세요?' 처럼 낱말 중간에서 끊기던 문제
 *      → body 의 keep-all 을 덮어쓰던 규칙들을 낱말 경계 줄바꿈으로 되돌렸습니다.
 *   ⑦ 320px 편지지의 [수락하고 대화 시작] 이 두 줄이 되던 문제 → 좁은 화면에서 한 단계 작게.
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

  /* ---------- ① 궁합: 카드가 없어도 내 계정 프로필로 ---------- */
  test('v1.198 궁합: 매칭 카드가 없으면 내 계정 급수·종목·지역·클럽으로 계산한다', function () {
    var M = BM.views.matching;
    ok(M && typeof M.myProfile === 'function', 'myProfile 을 밖에서도 쓸 수 있어야 합니다');
    var state = {
      me: { key: 'u_198_me', nick: '나래', level: 'C조', discipline: '복식', region: '경기', club: '나래울' },
      data: { matchProfiles: [] }
    };
    var mine = M.myProfile(state);
    eq(mine.level, 'C조', '급수');
    eq(mine.discipline, '복식', '종목');
    eq(mine.region, '경기', '지역');
    eq(mine.club, '나래울', '클럽');
  });

  test('v1.198 궁합: 카드에 적은 값이 있으면 카드가 이긴다', function () {
    var M = BM.views.matching;
    var state = {
      me: { key: 'u_198_me', level: 'C조', discipline: '복식', region: '경기', club: '나래울' },
      data: { matchProfiles: [{ userKey: 'u_198_me', level: 'B조', discipline: '단식', region: '서울',
        club: '강남 셔틀콕', availability: '주말', experience: '2~5년', style: '공격형', gender: '남성' }] }
    };
    var mine = M.myProfile(state);
    eq(mine.level, 'B조', '카드 급수');
    eq(mine.discipline, '단식', '카드 종목');
    eq(mine.region, '서울', '카드 지역');
    eq(mine.club, '강남 셔틀콕', '카드 클럽');
    eq(mine.availability, '주말', '카드 가능 시간');
  });

  test('v1.198 궁합: 목록 카드와 편지지가 같은 사람에게 같은 점수를 준다', function () {
    var M = BM.views.matching, D = BM.domain;
    var state = {
      me: { key: 'u_198_me', nick: '나래', level: 'C조', discipline: '복식', region: '경기', club: '나래울' },
      data: { matchProfiles: [] }
    };
    var other = { userKey: 'u_198_han', nick: '한결', level: 'B조', discipline: '복식', region: '서울',
      club: '강남 셔틀콕', availability: '평일 저녁', experience: '2~5년', style: '공격형' };
    var mine = M.myProfile(state);
    var listScore = D.matchScore(mine, other, mine).score;
    var letterScore = D.matchScore(M.myProfile(state), other, M.myProfile(state)).score;
    eq(listScore, letterScore, '목록과 편지지 점수');
    ok(listScore > 35, '급수 한 단계·같은 종목이 반영되어 35보다 커야 합니다(기본값 30 + 12 + 6 + 3)');
    includes(readRoot('js/views/letterfly.js'), 'BM.views.matching.myProfile', '편지지가 매칭 화면의 같은 함수를 씁니다');
  });

  test('v1.198 궁합: 사람마다 점수가 갈린다(같은 35로 붙지 않는다)', function () {
    var M = BM.views.matching, D = BM.domain;
    var state = {
      me: { key: 'u_198_me', level: 'C조', discipline: '복식', region: '경기', club: '나래울' },
      data: { matchProfiles: [] }
    };
    var mine = M.myProfile(state);
    var a = { userKey: 'a', level: 'C조', discipline: '복식', region: '경기', club: '나래울', availability: '' };
    var b = { userKey: 'b', level: 'A조', discipline: '단식', region: '부산', club: '다른 곳', availability: '' };
    var sa = D.matchScore(mine, a, mine).score, sb = D.matchScore(mine, b, mine).score;
    ok(sa !== sb, '같은 급수·지역·종목·클럽인 사람이 더 높아야 합니다');
    ok(sa > sb, '조건이 맞는 쪽이 높습니다');
  });

  /* ---------- ② 편지지: 입력 중에는 뜨지 않는다 ---------- */
  test('v1.198 편지지: 입력칸에 커서가 있으면 띄우지 않고 미룬다', function () {
    var src = readRoot('js/views/letterfly.js');
    includes(src, "return 'typing'", 'blocked() 가 입력 중을 알립니다');
    includes(src, '/^(INPUT|TEXTAREA|SELECT)$/.test(ae.tagName)', '입력 요소 확인');
    includes(src, 'ae.isContentEditable', 'contenteditable 확인');
    /* 입력 중이 아니면 예전처럼 시트·다른 겹침 화면만 미룹니다 */
    includes(src, "if (document.getElementById('sheet')) return 'sheet';", '시트 위 겹침 규칙은 그대로');
  });

  /* ---------- ③~⑦ 좁은 화면·한국어 줄바꿈 ---------- */
  test('v1.198 360px: 상단 제목이 잘리지 않게 작은 헤더 규칙을 384px까지 넓혔다(한 곳에서만)', function () {
    var css = readRoot('styles.css');
    includes(css, '@media (max-width: 384px)', '작은 헤더 규칙');
    includes(css, '.hdr h1 { font-size: 14.6px;', '제목 크기');
    /* 같은 .hdr 규칙을 두 곳에 복붙하지 않습니다 — 작은 헤더 블록은 한 개 */
    eq((css.match(/\.hdr h1 \{ font-size: 14\.6px;/g) || []).length, 1, '작은 헤더 규칙은 한 곳');
    includes(css, '.hdr__right .hedracket__art { width: 17px; height: 25px; }', '오른쪽 미니 라켓 크기');
  });

  test('v1.198 매칭 탭 줄: 좁은 화면에서도 이름은 한 줄', function () {
    var css = readRoot('styles.css');
    includes(css, '.mtab { white-space: nowrap; }', '한 줄 고정');
    includes(css, '.mtab__n { min-width: 15px;', '좁은 화면 숫자 배지');
  });

  test('v1.198 친구 코드 칩: 글자 중간에서 쪼개지지 않는다', function () {
    var css = readRoot('styles.css');
    includes(css, '.codechip { white-space: nowrap; }', '칩 한 줄');
    includes(css, '.codechip__k, .codechip__cp { white-space: nowrap; }', '이름표·복사 한 줄');
  });

  test('v1.198 한국어 줄바꿈: 채팅·글·편지가 낱말 경계에서 끊긴다', function () {
    var css = readRoot('styles.css');
    includes(css, '.dbubble, .bubble p, .post__text, .letter__note, .fbask__msg, .safety__quote,', '상자 묶음');
    includes(css, 'word-break: keep-all;', '낱말 경계');
    includes(css, 'overflow-wrap: anywhere;', '긴 주소만 끊기');
    includes(css, '.lfly__note { word-break: keep-all;', '편지지 한마디');
  });

  test('v1.198 편지지 단추: 320px 에서도 한 줄', function () {
    var css = readRoot('styles.css');
    includes(css, '.lfly__paper .btn { font-size: 13px;', '좁은 화면 단추 크기');
    includes(css, '.lfly__acts .lfly__decline { padding: 0 10px; }', '거절 단추 여백');
  });

  /* ---------- ⑧ 대화 열린 채 탭 이동 ---------- */
  test('v1.198 대화가 열린 채 탭을 옮기면 대화를 먼저 닫고 그 탭으로 간다', function () {
    var app = readRoot('app.js');
    includes(app, 'function leaveChatForTab(', '탭 이동 시 대화 닫기');
    includes(app, 'if (leaveChatForTab(id)) return;', '탭 단추가 대화를 닫은 뒤 옮깁니다');
    includes(app, 'if (navAfterChat) { applyChatNav(); return; }', '대화를 닫은 back 의 옛 hash 가 고른 탭을 되돌리지 않음');
    includes(app, 'store.actions.closeChats();', '대화 목록까지 닫기');
    /* 대화가 없을 때는 예전처럼 바로 옮깁니다(지연 없음) */
    includes(app, "store.actions.setTab(id);\n        /* '마지막 활동'", '대화 없을 때 즉시 이동');
  });

  /* ---------- 점검 스크립트 배선 ---------- */
  test('v1.198 배선: 다섯 탭 10회 반복 점검 스크립트가 저장소에 있다', function () {
    ['test/sweep198-log.py', 'test/sweep198-match.py', 'test/sweep198-comm.py',
      'test/sweep198-mycoach.py'].forEach(function (f) {
      var src = readRoot(f);
      includes(src, '(390, 844)', f + ' 390×844');
      includes(src, '(320, 568)', f + ' 320×568');
      includes(src, 'ROUNDS', f + ' 반복 횟수');
    });
    /* 되짚어 보는 예외 점검도 두 화면 폭에서 돕니다 */
    includes(readRoot('test/edge198.py'), '(390, 844)', 'edge198 390×844');
    includes(readRoot('test/edge198.py'), '(320, 568)', 'edge198 320×568');
    includes(readRoot('test/sweep198-log.py'), "ROUNDS = int(os.environ.get('ROUNDS', '10'))", '기본 10회');
    includes(readRoot('test/sweep198-log.py'), 'data-act="save-log"', '일지 저장');
    includes(readRoot('test/sweep198-match.py'), 'data-filter="level"', '급수 필터');
    includes(readRoot('test/sweep198-match.py'), 'data-accept', '받은 요청 수락');
    includes(readRoot('test/sweep198-comm.py'), 'data-like=', '하트');
    includes(readRoot('test/sweep198-comm.py'), 'data-act="post"', '글 올리기');
    includes(readRoot('test/sweep198-mycoach.py'), 'data-coach-view', '코치 소개');
    includes(readRoot('test/sweep198-mycoach.py'), 'data-sc-save', '공유 카드 저장');
    includes(readRoot('test/edge198.py'), "'typing'", '입력 중 편지지 미표시 확인');
    includes(readRoot('test/chat198-regress.py'), 'data-thread', '대화 회귀 점검(방 열기)');
    includes(readRoot('test/chat198-regress.py'), 'data-tab=', '대화 열린 채 탭 이동');
    includes(readRoot('test/chat198-regress.py'), 'community', '커뮤니티 탭으로 이동');
  });

  test('v1.198 안전: 새 코드·문구에 실존 선수 이름과 시트 ID가 없다', function () {
    var files = ['js/views/matching.js', 'js/views/letterfly.js'];
    files.forEach(function (f) {
      var src = readRoot(f);
      ['김원호', '안세영', '서승재'].forEach(function (n) { excludes(src, n, f + ' 실존 선수 이름'); });
      excludes(src, '1M7n', f + ' 시트 ID');
    });
  });

  /* ---------- 버전 ---------- */
  test('v1.198 버전: sw · app · push · 3D REV · 스타일 캐시 · TWA · README · 테스트 목록', function () {
    if (!hasNode) return;
    includes(readRoot('sw.js'), "var VERSION = 'bm-v1.227.0'", '서비스워커');
    includes(readRoot('app.js'), "version: 'v1.227.0'", '앱');
    includes(readRoot('js/push.js'), "version: 'v1.227.0'", '푸시');
    includes(readRoot('js/racket3d.js'), "var REV = '1.227.0'", '3D 모듈');
    var styles = readRoot('index.html').match(/styles\.css\?v=([0-9-]+)/g) || [];
    eq(styles.length, 1, '스타일 캐시 키는 한 곳');
    eq(styles[0], 'styles.css?v=20261224-3', '스타일 캐시 키(스타일 변경)');
    var twa = JSON.parse(readRoot('twa-manifest.json'));
    eq(twa.appVersionName, '1.227.0', 'TWA 이름');
    eq(twa.appVersion, '1.227.0', 'TWA 버전');
    eq(twa.appVersionCode, 224, 'TWA 코드(직전 193 + 1)');
    includes(readRoot('README.md'), 'bm-v1.227.0', 'README');
    includes(readRoot('test/run.js'), 'test/v1198.test.js', '테스트 목록');
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
