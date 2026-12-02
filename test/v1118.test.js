/* ============================================================
 * test/v1118.test.js — bm-v1.125.0
 *
 *   승우 님 요청(2026-11-30): "앱 전체 15회 반복 사용성 점검 및 개선"
 *   — 실제 모바일 390×844 터치로 일지·매칭·커뮤니티·코치·MY·3D 라켓을
 *     15바퀴씩 눌러 보며 찾은 불편을 고정하는 테스트입니다.
 *
 *   1) 터치 영역 44px — 칩·탭·작은 버튼·스위치·헤더 아이콘
 *   2) 완료 훈련·아픈 부위·약점 기술 칩은 390px에서 두 줄로 접힌다
 *   3) 올리기 버튼은 누르면 잠기고 '올리는 중…'으로 바뀐다(연타 중복 방지)
 *   4) 달이 바뀌어도(1일·2일) '이번 달' 통계 테스트가 깨지지 않는다
 *   5) 버전 동기화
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

  /* 44px 블록만 잘라 냅니다 — 예전 규칙(34px·29px)과 섞이지 않게 */
  function touchBlock(css) {
    var i = css.indexOf('bm-v1.118.0 — 15회 반복 사용성 점검');
    return i < 0 ? '' : css.slice(i);
  }

  /* =========================================================
   * 1. 손가락 터치 영역 44px
   * ========================================================= */
  test('v1.118 터치: 칩·작은 버튼·탭·스위치가 44px 규칙을 갖는다', function () {
    if (!hasNode) return;
    var css = readRoot('styles.css');
    var block = touchBlock(css);
    ok(block.length > 200, 'v1.118 터치 블록이 있다');
    includes(block, '@media (pointer: coarse)', '손가락 화면에서만');
    includes(block, '.chip--sm', '작은 칩');
    includes(block, '.seg__btn', '세그먼트 탭');
    includes(block, '.btn--sm', '작은 버튼');
    includes(block, '.mtab', '매칭 하위 탭');
    includes(block, '.fbtn', '필터 버튼');
    includes(block, '#main .btn', '카드 안에서 더 작게 잡은 버튼도 44px');
    includes(block, '#sheet .chip', '시트 안 칩도 44px');
    includes(block, '#sbfull .seg__btn', '점수판 탭도 44px');
    includes(block, '.switch::after', '스위치는 누르는 범위만 넓힌다');
    includes(block, '.matchpill::after', '상태 알약도 누르는 범위 확장');
    includes(block, '.heartchip::after', '헤더 하트');
    includes(block, '.sharebar__x::after', '공유 바 닫기');
    includes(block, '.post__del::after', '글 삭제 아이콘');
    includes(block, 'min-height: 44px', '44px 최소 높이');
  });

  test('v1.118 터치: 44px 블록이 예전 34px 규칙보다 뒤에 온다', function () {
    if (!hasNode) return;
    var css = readRoot('styles.css');
    var oldRule = css.indexOf('.chip--sm { min-height: 29px');
    var newBlock = css.indexOf('bm-v1.118.0 — 15회 반복 사용성 점검');
    ok(oldRule > 0, '예전 29px 규칙이 있다');
    ok(newBlock > oldRule, '새 규칙이 뒤에서 이긴다');
  });

  /* =========================================================
   * 2. 칩 두 줄 — 마지막 칩이 잘리지 않는다
   * ========================================================= */
  test('v1.118 칩: 완료 훈련·아픈 부위·약점 기술은 두 줄로 접힌다', function () {
    if (!hasNode) return;
    var css = readRoot('styles.css');
    var block = touchBlock(css);
    includes(block, '#main .chips--scroll', '로그 폼의 스크롤 칩 줄');
    includes(block, 'flex-wrap: wrap', '줄바꿈');
    includes(block, 'mask-image: none', '끝을 흐리지 않는다(잘린 느낌 제거)');
    var log = readRoot('js/views/log.js');
    includes(log, "UI.chips('done'", '완료 훈련');
    includes(log, "UI.chips('pain'", '아픈 부위');
    includes(log, "UI.chips('weakness'", '약점 기술');
  });

  /* =========================================================
   * 3. 올리기 버튼 잠금 (Day 12)
   * ========================================================= */
  test('v1.118 올리기: 누르면 disabled + "올리는 중…"으로 잠긴다', function () {
    if (!hasNode) return;
    var js = readRoot('js/views/community.js');
    includes(js, "postBtn.dataset.busy = '1'", '연타 잠금 표시');
    includes(js, 'postBtn.disabled = true', '버튼 비활성');
    includes(js, '올리는 중…', '진행 문구');
    includes(js, 'postBtn.disabled = false', '끝나면 다시 풀림');
    includes(js, "if (postBtn && postBtn.dataset.busy === '1') return;", '두 번째 누름은 무시');
  });

  test('v1.118 저장 연타: 저장 버튼 잠금은 그대로다', function () {
    if (!hasNode) return;
    var app = readRoot('app.js');
    includes(app, "btn.dataset.busy = '1'", '저장 버튼 잠금');
    includes(app, '저장 중…', '진행 문구');
    includes(app, "if (btn.dataset.busy === '1') return;", '연타 무시');
  });

  /* =========================================================
   * 4. 날짜가 바뀌어도 깨지지 않는 테스트 (Day 11)
   * ========================================================= */
  test('v1.118 날짜: "이번 달" 통계 테스트가 오늘 날짜로 계산한다', function () {
    if (!hasNode) return;
    var logic = readRoot('test/logic.test.js');
    includes(logic, "U.ymd().slice(0, 7)", '오늘 날짜 함수로 이번 달 판정');
    excludes(logic, "eq(s.minutesMonth, 180", '고정 180분을 박아 두지 않는다');
    /* 앱 코드에는 오늘 날짜가 글자로 박혀 있지 않다 */
    var views = ['js/views/log.js', 'js/views/community.js', 'js/views/matching.js', 'js/views/my.js'];
    views.forEach(function (f) {
      var src = readRoot(f);
      excludes(src, "'2026-11-", f + '에 고정 날짜 없음');
      excludes(src, '"2026-11-', f + '에 고정 날짜 없음');
    });
  });

  /* =========================================================
   * 5. 버전 · 배포 동기화
   * ========================================================= */
  test('v1.118 버전: sw · app · push · 3D rev · 스타일 캐시 · TWA · README · 테스트 목록', function () {
    if (!hasNode) return;
    includes(readRoot('sw.js'), "var VERSION = 'bm-v1.125.0'", 'sw 버전');
    includes(readRoot('app.js'), "version: 'v1.125.0'", 'app 버전');
    includes(readRoot('js/push.js'), "version: 'v1.125.0'", 'push 버전');
    includes(readRoot('js/racket3d.js'), "var REV = '1.125.0'", '3D 모듈');
    includes(readRoot('index.html'), 'styles.css?v=20261202-1', '스타일 캐시 키');
    var twa = JSON.parse(readRoot('twa-manifest.json'));
    eq(twa.appVersionName, '1.125.0', 'TWA 이름');
    eq(twa.appVersion, '1.125.0', 'TWA 버전');
    eq(twa.appVersionCode, 119, 'TWA 코드');
    includes(readRoot('README.md'), 'bm-v1.125.0', 'README 변경 이력');
    includes(readRoot('test/run.js'), 'test/v1118.test.js', '테스트 목록');
  });

  test('v1.118 안전: 실존 선수 이름을 화면·코드에 넣지 않는다', function () {
    if (!hasNode) return;
    ['app.js', 'js/views/log.js', 'js/views/matching.js', 'js/views/community.js', 'js/views/my.js', 'styles.css'].forEach(function (f) {
      var src = readRoot(f);
      ['김원호', '안세영', '서승재'].forEach(function (name) {
        excludes(src, name, f + '에 실존 선수 이름 없음');
      });
    });
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
