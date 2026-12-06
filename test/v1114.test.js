/* ============================================================
 * test/v1114.test.js — bm-v1.138.0
 *   1) 기본 테마는 흰색(th_def) — 저장된 테마가 있으면 그대로 존중
 *   2) 3D 정타 임팩트의 새 층(빛무리·프리즘 링·메아리·별섬광 두 겹·별가루)
 *   3) 보낸 요청 취소 · 궁합 한 줄 계약
 *   4) 버전 — sw · app · push · 3D rev · 스타일 캐시 · TWA · README · 테스트 목록
 * 실행: node test/run.js
 * ============================================================ */
(function (root) {
  'use strict';
  var BM = root.BM;
  var D = BM.domain;
  var t = BM.test, test = t.test, eq = t.eq, ok = t.ok, includes = t.includes, excludes = t.excludes;

  function readRoot(file) {
    return require('fs').readFileSync(require('path').join(root.__REPO_ROOT__, file), 'utf8');
  }
  function fakeApi(meTheme) {
    return {
      mode: 'local',
      bootstrap: function () {
        return Promise.resolve({
          me: { key: 'v1114_me', nick: '흰코트', level: 'C조', discipline: '복식', theme: meTheme },
          rows: [], syncedAt: '2026-11-30 14:00'
        });
      },
      login: function () { return Promise.resolve({ token: 'x' }); },
      logout: function () { return Promise.resolve(); },
      append: function () { return Promise.resolve({ id: 'x' }); },
      update: function () { return Promise.resolve({ id: 'x' }); },
      remove: function () { return Promise.resolve({ id: 'x' }); }
    };
  }

  /* ---------- 1. 기본 테마 ---------- */
  test('v1.114 기본 테마: 저장된 테마가 없으면 흰색(th_def)으로 시작한다', function () {
    var U = BM.util;
    var key = 'v1114_me';
    var rowsKey = 'bm_rows_v1114';
    U.storage.removeItem(rowsKey);
    /* 저장된 프로필이 없는 새 계정 — 첫 진입 */
    var api = BM.api.createLocal({ me: { nick: '흰코트', level: 'C조', discipline: '복식' }, meKey: key, rowsKey: rowsKey, latency: 0 });
    return BM.store.createStore({ api: api }).actions.init().then(function (state) {
      eq(state.me.theme.theme, 'th_def', '처음 진입은 흰색(라이트)');
      /* 직접 고른 다크 테마가 저장된 계정 */
      U.storage.removeItem(rowsKey);
      var rows = [D.toRow({
        id: 'p_v1114', type: '프로필', userKey: key, nick: '흰코트', level: 'C조',
        date: '2026-11-30', createdAt: '2026-11-30 09:00:00',
        theme: { theme: 'th_night', avatar: '🦋' }
      })];
      U.writeJSON(rowsKey, rows);
      var api2 = BM.api.createLocal({ me: { nick: '흰코트', level: 'C조' }, meKey: key, rowsKey: rowsKey, latency: 0 });
      return BM.store.createStore({ api: api2 }).actions.init();
    }).then(function (state) {
      eq(state.me.theme.theme, 'th_night', '직접 고른 다크 테마는 그대로 존중합니다');
    });
  });

  test('v1.114 기본 테마: 코드의 기본값도 th_def 이고, 라이트 배경 대비가 확보된다', function () {
    var store = readRoot('js/store.js');
    var api = readRoot('js/api.js');
    var app = readRoot('app.js');
    var html = readRoot('index.html');
    includes(store, "|| 'th_def'", 'store 기본 테마');
    excludes(store, "|| 'th_night'", 'store 에 th_night 기본값이 남지 않음');
    includes(api, "{ theme: 'th_def' }", 'api 기본 테마');
    excludes(api, "{ theme: 'th_night' }", 'api 에 th_night 기본값이 남지 않음');
    includes(app, "|| 'th_def'", '헤더 크롬 기본 테마');
    includes(html, 'data-theme="th_def"', '첫 페인트 테마');
    includes(html, "var theme = 'th_def';", '첫 페인트 기본값');
    var css = readRoot('styles.css');
    includes(css, '--good: #0d7f52;', '라이트 코트 상태색 대비');
    includes(css, '--warn: #9a6a00;', '라이트 코트 주의색 대비');
  });

  /* ---------- 2. 3D 임팩트 새 층 ---------- */
  test('v1.114 임팩트: 빛무리·프리즘 링·메아리·별섬광 두 겹·별가루가 정타마다 함께 터진다', function () {
    var js = readRoot('js/racket3d.js');
    includes(js, 'var bloom = new T.Sprite', '겹겹 빛무리');
    includes(js, 'var star2 = new T.Sprite', '반대로 도는 별섬광');
    includes(js, 'var shock3 = new T.Mesh', '프리즘 테두리 링');
    includes(js, 'var echoRing = new T.Mesh', '메아리 링');
    includes(js, 'var glitterA = pointCloud', '별가루 A');
    includes(js, 'var glitterB = pointCloud', '별가루 B');
    includes(js, 'function spawnGlitterCloud', '별가루 뿌리기');
    includes(js, 'function stepGlitter', '별가루 중력');
    includes(js, 'rays.rotation.z = after * 0.0011', '빛살이 아주 천천히 돕니다');
    includes(js, 'new T.TorusGeometry(1, 0.030', '얇아진 충격파 링');
    includes(js, 'softRingTexture(\'impact_ring\'', '큰 섬광은 고리 파동');
    includes(js, "impactGlow.material.color = new T.Color(cMid);", '섬광이 효과 색을 띱니다');
    /* 정타마다 새 텍스처를 굽지 않습니다(셰이더·메모리 안정) */
    excludes(js, "haloTexture('impact_bloom_' +", '스매시마다 텍스처를 만들지 않음');
    includes(js, "haloTexture('impact_bloom', '255,255,255')", '빛무리 텍스처는 한 번만');
  });

  /* ---------- 3. 요청 취소 · 궁합 ---------- */
  test('v1.114 요청: 보낸 요청 취소가 매칭·친구에 있고, 궁합 한 줄이 화면에 붙는다', function () {
    var store = readRoot('js/store.js');
    var matching = readRoot('js/views/matching.js');
    var friends = readRoot('js/views/friends.js');
    var domain = readRoot('js/domain.js');
    includes(store, 'cancelMatch: function', '매칭 요청 취소 액션');
    includes(store, "payload.status = '취소'", '취소 상태 기록');
    includes(store, 'cancelFriendRequest: function', '친구 요청 취소 액션');
    includes(store, "r.status !== '거절' && r.status !== '취소'", '취소 뒤 다시 요청 가능');
    includes(matching, 'data-cancel-match', '보낸 요청 취소 버튼');
    includes(friends, 'data-code-cancel', '보낸 친구 요청 취소 버튼');
    includes(matching, 'function overlapLine', '궁합 한 줄');
    includes(domain, 'function matchOverlap', '궁합 계산');
    includes(readRoot('styles.css'), '.rq__fit', '궁합 한 줄 스타일');
    var idx = D.index([]);
    var ov = D.matchOverlap(idx, 'a', 'b', { availability: '주말', club: '나래울' });
    eq(ov.text, '', '상대 정보가 없으면 빈 줄');
  });

  /* ---------- 4. 버전 ---------- */
  test('v1.114 버전: sw · app · push · 3D rev · 스타일 캐시 · TWA · README · 테스트 목록', function () {
    includes(readRoot('sw.js'), "var VERSION = 'bm-v1.148.0'", 'sw 버전');
    includes(readRoot('app.js'), "version: 'v1.148.0'", 'app 버전');
    includes(readRoot('js/push.js'), "version: 'v1.148.0'", 'push 버전');
    includes(readRoot('js/racket3d.js'), "var REV = '1.148.0'", '3D 모듈');
    includes(readRoot('index.html'), 'styles.css?v=20261206-5', '스타일 캐시 키');
    var twa = JSON.parse(readRoot('twa-manifest.json'));
    eq(twa.appVersionName, '1.148.0', 'TWA 이름');
    eq(twa.appVersion, '1.148.0', 'TWA 버전');
    eq(twa.appVersionCode, 142, 'TWA 코드');
    includes(readRoot('README.md'), 'bm-v1.148.0', 'README 변경 이력');
    includes(readRoot('test/run.js'), 'test/v1114.test.js', '테스트 목록');
    includes(readRoot('test/run.js'), 'test/qa12.test.js', '12계정 QA 테스트 목록');
    includes(readRoot('sw.js'), 'bm-v1.148.0', 'sw 캐시 설명');
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
