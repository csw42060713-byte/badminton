/* ============================================================
 * test/ux1223-1200.test.js — 2026-12-23 점심 동호인 사용성 점검 3건 (로컬 미리보기)
 *
 *   ① 내 커스텀 라켓 › 그립 탭 접기/펼치기 · 등급 거르기 기준 통일
 *      · 프레임 탭에만 있던 6종 접기([프레임 18종 모두 보기])와 그립 탭에만 있던
 *        등급 거르기 칩을, '파츠 6종 초과'라는 같은 기준으로 모든 파츠 탭에 적용합니다.
 *      · 지금 고른 파츠가 첫 6종 밖에 있으면 접힌 목록에도 함께 보여 줍니다.
 *      · 등급을 거르면 그 탭은 다시 6종 접힘부터입니다(거른 결과가 6종 이하면 단추 없음).
 *   ② 내 커스텀 라켓 › 그립 ✍️ 이니셜 각인 예시 문구
 *      · 제작자 이름이 드러나던 placeholder "예: SW · ACE · 승우" →
 *        누구나 쓸 수 있는 "예: AB · ACE · 민턴".
 *   ③ 처음이라면 › 튜토리얼 3묶음 용어 칩
 *      · 이동 기술·타구 기술·경기 운영의 용어를 누르면 그 묶음 아래에서 바로 뜻을 펼칩니다.
 *      · 용어 사전(TERMS)에 없는 튜토리얼 전용 낱말 '전술'은 짧은 덧풀이로 채웁니다.
 *
 *   실행: node test/run.js
 * ============================================================ */
(function (root) {
  'use strict';
  var BM = root.BM;
  var U = BM.util;
  var t = BM.test, test = t.test, eq = t.eq, ok = t.ok, includes = t.includes, excludes = t.excludes;
  var RC = BM.racketcustom, B = BM.beginner;

  var hasNode = false;
  try { hasNode = typeof require === 'function' && typeof root.__REPO_ROOT__ === 'string'; } catch (e) { hasNode = false; }
  function readRoot(file) {
    var fs = require('fs'), path = require('path');
    return fs.readFileSync(path.join(root.__REPO_ROOT__, file), 'utf8');
  }

  var ME = BM.seed.ME;

  function stateOf(customPatch) {
    var st = {
      ready: true, mode: 'local',
      me: {
        key: ME, nick: '나래', level: 'C조', discipline: '복식', bio: '소개',
        region: '경기', club: '나래울',
        theme: {
          theme: 'th_night', avatar: '🦋',
          gear: { racket: '아스트록스', tension: 26, strungAt: '2026-12-09', custom: customPatch || { frame: 'matte', unlocked: [] } }
        }
      },
      rows: BM.fixtures.demo(), data: BM.store.derive(BM.fixtures.demo(), ME),
      drafts: {}, routine: {}, locks: {}, stats: { writes: 0, blocked: 0, failed: 0 }
    };
    return st;
  }

  function countOf(text, needle) {
    return String(text).split(needle).length - 1;
  }

  function resetFold() {
    ['frame', 'string', 'grip', 'stencil', 'charm', 'effect'].forEach(function (s) {
      RC._partFilter(s, 'all');
      RC._partFold(s, false);
    });
  }

  /* ============================================================
   * ① 그립 탭도 프레임 탭과 같은 6종 접기 · 등급 칩 기준
   * ============================================================ */
  test('12-23 ① 그립 탭: 처음에는 6종만 접혀 있고 [그립 22종 모두 보기 · 16종 더 보기] 단추가 있다', function () {
    resetFold();
    var st = stateOf();
    var cells = RC.partCells(st, 'grip');
    eq(countOf(cells, 'data-rk-part='), 6, '접힌 그립 카드 6종');
    includes(cells, 'data-rk-more="grip"', '그립 접기/펼치기 단추');
    includes(cells, 'aria-expanded="false"', '접힘 상태');
    includes(cells, '그립 23종 모두 보기', '그립 전체 개수 안내');
    includes(cells, '17종 더 보기', '남은 개수 안내');
    excludes(cells, 'grip:cobalt_towel', '뒤쪽 그립은 접힘');
    var sheet = RC.sheetBody(st);
    var gripGroup = sheet.slice(sheet.indexOf('data-rk-group="grip"'), sheet.indexOf('data-rk-group="stencil"'));
    eq(countOf(gripGroup, 'data-rk-part='), 6, '시트 그립 탭도 6종');
    includes(gripGroup, 'data-rk-more="grip"', '시트에 그립 펼치기 단추');
    includes(gripGroup, 'data-rk-filter="grip"', '시트에 그립 등급 칩 줄');
    eq(RC._partFold('grip'), false, '접힘 상태 기억');
  });

  test('12-23 ① 그립 탭: 펼치면 22종 모두 보이고 [그립 접기 · 6종만 보기]로 다시 줄인다', function () {
    resetFold();
    RC._partFold('grip', true);
    var st = stateOf();
    var cells = RC.partCells(st, 'grip');
    eq(countOf(cells, 'data-rk-part='), 23, '펼친 그립 카드 23종');
    includes(cells, 'grip:cobalt_towel', '마지막 그립까지');
    includes(cells, 'aria-expanded="true"', '펼침 상태');
    includes(cells, '그립 접기', '접기 안내');
    includes(cells, '6종만 보기', '접으면 6종');
    RC._partFold('grip', false);
    eq(countOf(RC.partCells(st, 'grip'), 'data-rk-part='), 6, '다시 6종');
    eq(RC._partFold('grip'), false, '상태 되돌림');
  });

  test('12-23 ① 그립 탭: 지금 고른 그립이 뒤쪽이면 접힌 목록에도 함께 보인다', function () {
    resetFold();
    var st = stateOf({ grip: 'cobalt_towel', unlocked: ['grip:cobalt_towel'] });
    var cells = RC.partCells(st, 'grip');
    eq(countOf(cells, 'data-rk-part='), 6, '접혀도 6종');
    includes(cells, 'data-rk-part="grip:cobalt_towel"', '고른 그립은 보임');
    includes(cells, 'is-on', '지금 고르는 칸 표시');
    excludes(cells, 'grip:crimson_towel', '안 고른 뒤쪽 그립은 접힘');
  });

  test('12-23 ① 같은 기준: 파츠가 6종보다 많은 여섯 탭 모두 접기 단추 + 등급 칩이 있다', function () {
    resetFold();
    var st = stateOf();
    ['frame', 'string', 'grip', 'stencil', 'charm', 'effect'].forEach(function (slot) {
      var cells = RC.partCells(st, slot);
      eq(countOf(cells, 'data-rk-part='), 6, slot + ' 접힌 카드 6종');
      includes(cells, 'data-rk-more="' + slot + '"', slot + ' 접기 단추');
      var chips = RC.partsChipsHtml(slot);
      includes(chips, 'data-rk-filter="' + slot + '"', slot + ' 등급 칩 줄');
      includes(chips, 'data-rk-rarity-filter="legend"', slot + ' 레전드 칩');
    });
    includes(RC.partsChipsHtml('grip'), '전체<i>23</i>', '그립 전체 23종');
    includes(RC.partsChipsHtml('frame'), '전체<i>18</i>', '프레임 전체 18종');
  });

  test('12-23 ① 프레임 탭도 등급으로 거를 수 있고, 거른 결과가 6종 이하면 접기 단추가 없다', function () {
    resetFold();
    var st = stateOf();
    RC._partFilter('frame', 'legend');
    var only = RC.partCells(st, 'frame');
    var n = countOf(only, 'data-rk-part=');
    ok(n > 0 && n <= 6, '프레임 레전드 6종 이하: ' + n);
    eq(countOf(only, 'data-rk-rarity="legend"'), n, '레전드 카드만');
    excludes(only, 'data-rk-more', '거른 결과가 6종 이하면 접기 단추 없음');
    includes(RC.partsChipsHtml('frame'), 'aria-pressed="true"', '고른 칩 표시');
    RC._partFilter('frame', 'all');
    eq(countOf(RC.partCells(st, 'frame'), 'data-rk-part='), 6, '전체로 돌리면 다시 6종');
  });

  test('12-23 ① 등급을 거르면 접힘 상태가 초기화된다 (펼쳐 둔 그립도 다시 6종부터)', function () {
    resetFold();
    var st = stateOf();
    RC._partFold('grip', true);
    includes(RC.partCells(st, 'grip'), 'aria-expanded="true"', '펼친 상태');
    RC._partFilter('grip', 'rare');
    eq(RC._partFold('grip'), false, '거르면 접힘으로');
    var rare = RC.partCells(st, 'grip');
    ok(countOf(rare, 'data-rk-part=') <= 6, '거른 목록도 6종부터');
    eq(countOf(rare, 'data-rk-rarity="rare"'), countOf(rare, 'data-rk-part='), '레어만');
    RC._partFilter('grip', 'all');
    RC._partFold('grip', false);
  });

  test('12-23 ① CSS·코드: 접기 단추는 탭 이름을 쓰고, 기준 상수 하나(PART_FOLD_COUNT)를 쓴다', function () {
    if (!hasNode) return;
    var src = readRoot('js/racketcustom.js');
    includes(src, 'var PART_FOLD_COUNT = 6;', '접기 기준 6종');
    includes(src, 'var PART_FILTER_MIN = PART_FOLD_COUNT + 1;', '등급 칩도 같은 6종 기준');
    includes(src, 'data-rk-more="', '탭 공통 접기 단추 속성');
    excludes(src, 'data-rk-frame-more', '프레임 전용 속성 제거');
    includes(src, 'partAll[rslot] = false;', '거르면 접힘 초기화');
    includes(readRoot('styles.css'), '.rkparts .rkmore', '접기 단추 스타일 유지');
  });

  /* ============================================================
   * ② 그립 ✍️ 이니셜 각인 예시 문구 — 제작자 이름 제거
   * ============================================================ */
  test('12-23 ② 이니셜 각인 placeholder: 제작자 이름 대신 범용 예시', function () {
    resetFold();
    var st = stateOf();
    var html = RC.sheetBody(st);
    includes(html, 'placeholder="예: AB · ACE · 민턴"', '범용 예시 문구');
    excludes(html, 'SW · ACE · 승우', '제작자 이름 예시 없음');
    excludes(html, '승우', '시트 어디에도 승우 없음');
    includes(html, 'aria-label="그립에 새길 이니셜 · 최대 6자 · 비워 두면 각인 없음"', '입력칸 설명은 그대로');
  });

  test('12-23 ② 이니셜 각인: 저장값이 있으면 그대로 채워지고 글자 수가 맞다', function () {
    resetFold();
    var html = RC.sheetBody(stateOf({ initial: 'AB' }));
    includes(html, 'value="AB"', '저장값 채움');
    includes(html, '2/6', '글자 수');
  });

  /* ============================================================
   * ③ 튜토리얼 3묶음 용어 칩 — 누르면 바로 뜻
   * ============================================================ */
  test('12-23 ③ 튜토리얼 묶음 용어: 15개 모두 누를 수 있고 사전·덧풀이에서 찾힌다', function () {
    var labels = [];
    B.TUTORIAL.groups.forEach(function (g) { labels = labels.concat(B.splitGroupTerms(g)); });
    eq(labels.length, 15, '튜토리얼 용어 15개 (4 + 6 + 5)');
    labels.forEach(function (label) {
      var hit = B.termByName(label);
      ok(!!hit, '찾힘: ' + label);
      ok(!!hit && String(hit.text).length > 20, '설명 있음: ' + label);
    });
    /* 괄호 영문이 붙은 사전 이름에서도 괄호 앞 이름으로 찾는다 */
    eq(B.termByName('풋워크').name, '풋워크', '풋워크');
    includes(B.termByName('풋워크').text, '발을 움직이는 방법', '풋워크 설명');
    includes(B.termByName('스플릿 스텝').text, '가볍게 발을 띄우거나', '스플릿 스텝 설명');
    includes(B.termByName('헤어핀').text, '네트 바로 앞에서', '헤어핀 설명');
    /* 사전에 없는 '전술'은 튜토리얼 전용 덧풀이 */
    eq(B.termByName('전술').name, '전술', '전술');
    includes(B.termByName('전술').text, '경기 운영 방법', '전술 덧풀이');
    eq(B.termByName('없는용어'), null, '모르는 낱말은 null');
  });

  test('12-23 ③ 튜토리얼 화면: 묶음 용어가 칩 단추로 바뀌고 안내도 누르기 기준', function () {
    B._term('');
    var html = B.introBody();
    ['풋워크', '스플릿 스텝', '런지', '리커버리', '클리어', '드롭', '스매시', '푸시', '드라이브', '헤어핀',
      '서브', '리시브', '포메이션', '로테이션', '전술'].forEach(function (label) {
      includes(html, 'data-beg-term="' + label + '"', '용어 칩 ' + label);
    });
    excludes(html, 'is-plain', '누를 수 없는 용어는 없다');
    includes(html, '용어를 누르면 바로 뜻을 볼 수 있어요', '누르면 뜻이 열린다는 안내');
    includes(B.TUTORIAL.hint, '용어 사전 탭', '전체 목록은 용어 사전 탭 안내 유지');
    /* 묶음 원문 문자열은 그대로 (v125 보존) */
    eq(B.TUTORIAL.groups[0].terms, '풋워크 · 스플릿 스텝 · 런지 · 리커버리', '1묶음 원문');
    eq(B.TUTORIAL.groups[1].terms, '클리어 · 드롭 · 스매시 · 푸시 · 드라이브 · 헤어핀', '2묶음 원문');
    eq(B.TUTORIAL.groups[2].terms, '서브 · 리시브 · 포메이션 · 로테이션 · 전술', '3묶음 원문');
  });

  test('12-23 ③ 용어를 고르면 그 묶음 아래에 뜻이 펼쳐지고 다시 고르면 접힌다', function () {
    B._term('드롭');
    var html = B.introBody();
    includes(html, 'data-beg-def="드롭"', '뜻 상자');
    includes(html, 'data-beg-open="드롭"', '연 묶음 표시');
    includes(html, '네트 너머 상대 코트 앞쪽에 짧게 떨어뜨리는 타구', '용어 사전 설명 그대로');
    includes(html, 'class="bgx__chip is-on" data-beg-term="드롭" aria-expanded="true"', '고른 칩 켜짐 + 펼침 상태');
    eq(countOf(html, 'data-beg-def='), 1, '한 번에 한 용어만');
    /* 다른 묶음 용어를 고르면 그리로 옮겨 간다 */
    B._term('전술');
    var html2 = B.introBody();
    includes(html2, 'data-beg-def="전술"', '전술 뜻 상자');
    includes(html2, '경기 운영 방법', '전술 덧풀이');
    excludes(html2, 'data-beg-def="드롭"', '이전 뜻은 닫힘');
    B._term('');
    excludes(B.introBody(), 'data-beg-def=', '고른 용어가 없으면 뜻 상자 없음');
  });

  test('12-23 ③ 패널 조작·CSS: 칩 누르기 처리와 스타일이 있다', function () {
    if (!hasNode) return;
    var src = readRoot('js/beginner.js');
    includes(src, "ev.target.closest('[data-beg-term]')", '칩 누르기 처리');
    includes(src, 'panelState.term = panelState.term === word ? \'\' : word;', '다시 누르면 접기');
    includes(src, 'paint(true);', '뜻을 열 때 스크롤을 맨 위로 되돌리지 않음');
    includes(src, 'if (body && !keepScroll) body.scrollTop = 0;', 'keepScroll 일 때만 유지');
    includes(src, 'panelState.term = \'\';', '탭을 바꾸면 고른 용어 초기화');
    var css = readRoot('styles.css');
    ['.bgx__terms { display: flex; flex-wrap: wrap;', '.bgx__chip {', '.bgx__chip.is-on', '.bgx__chip.is-plain', '.bgx__def {', '.bgx__def p {'].forEach(function (sel) {
      includes(css, sel, 'CSS ' + sel);
    });
    includes(B.bodyHtml('intro', ''), 'bgx__terms', '튜토리얼 본문에 칩 줄');
    eq(B.bodyHtml('terms', '듀스').indexOf('data-beg-def='), -1, '용어 사전 탭은 그대로');
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
