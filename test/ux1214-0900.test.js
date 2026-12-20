/* ============================================================
 * test/ux1214-0900.test.js — bm-v1.186.0 · 2026-12-14 오전 9시 정기 수정
 *
 *   ① Day 25 '한곳 관리' × 체육관 검색 0건 빈 상태 일원화
 *      · 전: 검색 결과 0건이면 검색창 아래 후보 상자('찾은 체육관이 없어요' + [검색 지우기])와
 *            목록의 UI.emptyState('검색 결과가 없어요' + [검색·필터 초기화])가 두 겹으로 떴습니다.
 *      · 후: 결과 0건이면 후보 상자는 접히고, 이유·초기화 단추는 목록 UI.emptyState 한곳에서만.
 *            (후기로만 남은 곳이 있으면 후보 상자는 예전처럼 그대로)
 *      · 검색어·필터를 푸는 일(검색어·후기 이름·후보 상자·권역·들여다보던 체육관·검색칸 글자)은
 *        clearSearchFilters 함수 하나 — × 버튼은 검색어만, [검색·필터 초기화]는 전부.
 *   ② 버전 동기화 (sw · app · push · 3D rev · TWA · README · 테스트 목록)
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

  function count(hay, needle) {
    var n = 0, i = 0;
    while ((i = String(hay).indexOf(needle, i)) >= 0) { n += 1; i += needle.length; }
    return n;
  }

  var NOW = '2026-12-14 09:00:00';

  /* 후기에만 적힌 체육관(지도 목록 120곳에 없는 이름) — v1.132 픽스처와 같은 모양 */
  function reviewPost(id, who, gymName, text, fields) {
    var g = { name: gymName };
    fields.forEach(function (f) { g[f] = '좋아요'; });
    return {
      type: '소셜', id: id, userKey: who, nick: who, text: '🏟️ ' + gymName + '\n' + text,
      createdAt: NOW, plan: { topic: '체육관 후기', gym: g }
    };
  }
  var POSTS = [reviewPost('p2', '지호', '올림픽공원 배드민턴장', '코트가 넓고 조명이 밝아요', ['floor']),
    reviewPost('p3', '나래', '올림픽공원 배드민턴장', '역에서 가까워요', ['floor'])];

  /* =========================================================
   * 1. 검색 결과 0건 — 빈 상태는 한 겹만
   * ========================================================= */

  test('v1.183 체육관: 검색 0건이면 후보 상자는 닫히고 목록 빈 상태 한 곳만 남는다', function () {
    var html = BM.views.gyms.render({
      scope: 'demo_me', query: '없는체육관zzz', suggestOpen: true, radiusAll: true, posts: []
    });
    excludes(html, 'gymsug__none', '후보 상자의 중복 빈 안내 없음');
    excludes(html, 'data-gymsug="', '후보 줄 없음');
    excludes(html, 'class="gymsug__more"', '후보 상자의 [검색 지우기] 없음');
    eq(count(html, '검색 결과가 없어요'), 1, '이유 한 줄이 한 번만');
    eq(count(html, 'data-gym-reset="1"'), 1, '초기화 단추 한 번만');
    eq(count(html, '검색·필터 초기화'), 1, '단추 글자 한 번만');
    includes(html, '없는체육관zzz', '무엇으로 찾았는지 함께');
    includes(html, 'data-gym-search', '검색칸은 그대로');
    includes(html, 'data-gym-search-clear', '검색칸 × 버튼은 그대로');
    includes(html, 'data-gymsuggest', '후보 상자 자리 자체는 남아 있다(다시 치면 열림)');
    excludes(html, 'data-gym-card=', '카드 없음');
  });

  test('v1.183 체육관: 후기로만 남은 곳이 있으면 후보 상자는 예전처럼 그대로', function () {
    var html = BM.views.gyms.render({
      scope: 'demo_me', query: '올림픽', suggestOpen: true, radiusAll: true, posts: POSTS
    });
    includes(html, 'data-gym-review-pick="올림픽공원 배드민턴장"', '후기 후보는 남는다');
    includes(html, '후기로 남은 곳', '구분 줄');
    excludes(html, 'gymsug__none', '빈 안내는 여전히 없다');
  });

  /* =========================================================
   * 2. 한곳 관리 — clearSearchFilters 하나
   * ========================================================= */

  test('v1.183 체육관: 검색어·필터 풀기는 clearSearchFilters 한 함수', function () {
    ok(typeof BM.views.gyms.clearSearchFilters === 'function', '함수가 열려 있다(테스트가 같은 함수를 부름)');
    /* 전부 풀기 — 검색어·후기 이름·후보 상자·권역·들여다보던 체육관 */
    var all = { query: '수원', reviewName: '올림픽공원 배드민턴장', suggestOpen: true, region: '경기', focus: 'x1' };
    BM.views.gyms.clearSearchFilters(all);
    eq(all.query, '', '검색어');
    eq(all.reviewName, '', '후기 이름');
    eq(all.suggestOpen, false, '후보 상자');
    eq(all.region, 'all', '권역');
    eq(all.focus, '', '들여다보던 체육관');
    /* × 버튼 — 검색어만 지우고 보던 권역·체육관은 그대로(예전 동작 그대로) */
    var only = { query: '수원', reviewName: '', suggestOpen: true, region: '경기', focus: 'x1' };
    BM.views.gyms.clearSearchFilters(only, { region: false, focus: false });
    eq(only.query, '', '검색어는 지운다');
    eq(only.suggestOpen, false, '후보 상자는 접는다');
    eq(only.region, '경기', '권역은 그대로');
    eq(only.focus, 'x1', '체육관은 그대로');
    /* 풀면 목록이 돌아온다 */
    var m = { scope: 'demo_me', onlyFav: false, query: '없는체육관zzz', region: 'all' };
    eq(BM.views.gyms.visible(m).length, 0, '먼저 0건');
    BM.views.gyms.clearSearchFilters(m);
    ok(BM.views.gyms.visible(m).length > 50, '풀면 목록이 돌아온다');
  });

  test('v1.183 체육관: 지우는 코드가 두 벌로 갈라져 있지 않다', function () {
    if (!hasNode) return;
    var src = readRoot('js/views/gyms.js');
    eq(count(src, 'function clearSearchFilters('), 1, '정의는 한 곳');
    includes(src, 'clearSearchFilters(model);', '[검색·필터 초기화]가 같은 함수를 부름');
    includes(src, 'clearSearchFilters(model, { region: false, focus: false });', '× 버튼도 같은 함수를 부름');
    excludes(src, 'gymsug__none', '후보 상자의 중복 빈 안내는 걷어냈다');
  });

  /* =========================================================
   * 3. 버전 동기화
   * ========================================================= */

  test('v1.183 버전: sw · app · push · 3D rev · TWA 가 함께 올라갔다', function () {
    if (!hasNode) return;
    includes(readRoot('sw.js'), "var VERSION = 'bm-v1.207.0'", 'sw.js');
    includes(readRoot('app.js'), "version: 'v1.207.0'", 'app.js');
    includes(readRoot('js/push.js'), "version: 'v1.207.0'", 'push.js');
    includes(readRoot('js/racket3d.js'), "var REV = '1.207.0'", 'racket3d REV');
    var twa = JSON.parse(readRoot('twa-manifest.json'));
    eq(twa.appVersionName, '1.207.0', 'TWA 이름');
    eq(twa.appVersion, '1.207.0', 'TWA appVersion');
    eq(twa.appVersionCode, 203, 'TWA 코드(직전 178 + 1)');
    includes(readRoot('index.html'), 'styles.css?v=20261221-1', 'CSS 는 그대로(이번엔 js 만)');
    includes(readRoot('test/run.js'), 'test/ux1214-0900.test.js', '테스트 목록');
    includes(readRoot('README.md'), 'bm-v1.189.0', 'README 기록');
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
