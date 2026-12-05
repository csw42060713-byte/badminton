/* ============================================================
 * test/v1124.test.js — 2026-12-02 출시 전 기능 4건 축소 정리
 *
 *  플레이 스토어 비공개 테스트 전에 핵심 4가지(일지·점수판·1:1 매칭·게스트 모집)에
 *  집중하려고 줄인 4건입니다. 지운 함수·데이터는 없고 화면만 정리했습니다.
 *
 *  ① MY → 하트: 출석·광고·부스트 한 줄만 기본, 세부 적립 안내는 접기
 *  ② 인스타 공유 카드: 디자인 3종만 바로, 필름·글씨 위치·사진 밝기는 세부 옵션 접기
 *  ③ 내 커스텀 라켓: 웹에서는 바탕화면 단추 1개(또는 안내 1줄) · 공유 단추 하나
 *  ④ 1:1 매칭의 응원 하트 · 코치의 멘토 신청은 화면에서 숨김
 *
 * 실행: node test/run.js
 * ============================================================ */
(function (root) {
  'use strict';
  var BM = root.BM;
  var U = BM.util, D = BM.domain;
  var t = BM.test, test = t.test, eq = t.eq, ok = t.ok, includes = t.includes, excludes = t.excludes;

  var hasNode = false;
  try { hasNode = typeof require === 'function' && typeof root.__REPO_ROOT__ === 'string'; } catch (e) { hasNode = false; }

  function readRoot(file) {
    var fs = require('fs'), path = require('path');
    return fs.readFileSync(path.join(root.__REPO_ROOT__, file), 'utf8');
  }

  var ME = 'u_1202_me';
  var TODAY = U.ymd();

  function hearts(o) {
    return Object.assign({
      balance: 3, earned: 0, spent: 0, todayEarned: 0,
      adUsedToday: 0, adLimit: 5, adRemaining: 5, nextAdInSec: 0, canWatchAd: true,
      checkedInToday: false, canCheckIn: true, checkinReward: 1,
      checkinStreak: 3, streakNext: { days: 7, left: 4, label: '프레임' },
      streakBonus: { amount: 1, days: 3, left: 3 },
      reviewLike: { today: 0, perDay: 3 },
      freeHeartsLeft: 7,
      boost: { price: 3, owned: false, equipped: false, bonus: 1 },
      adCooldownSec: 30, matchCost: 2, giftCost: 1, history: []
    }, o || {});
  }

  /* ============================================================
   * ① MY → 하트 — 첫 화면은 핵심만, 나머지는 접기
   * ============================================================ */

  test('v1.124 하트: 세부 적립 안내는 접기(details) 안에 있고 기본은 닫힘', function () {
    var html = BM.views.my.heartCard(hearts());
    includes(html, '<details class="heartmore"', '접기 블록');
    excludes(html, '<details class="heartmore" open', '기본은 닫힘');
    includes(html, '출석 보너스 · 무료 하트 안내', '접기 제목');
    var more = html.indexOf('<details class="heartmore"');
    var end = html.indexOf('</details>', more);
    ['streakline', 'streakbonus', 'reviewline', 'data-free', 'data-ad-can'].forEach(function (k) {
      var i = html.indexOf(k);
      ok(i > more && i < end, k + ' 는 접기 안');
    });
  });

  test('v1.124 하트: 첫 화면에는 출석·광고·부스트 한 줄만 남는다', function () {
    var html = BM.views.my.heartCard(hearts());
    includes(html, 'data-act="checkin"', '출석 체크');
    includes(html, 'data-act="ad"', '광고 보고 받기');
    includes(html, '영구 하트 부스트 · 꾸미기', '부스트 한 줄');
    var more = html.indexOf('<details class="heartmore"');
    ok(html.indexOf('data-region="boost"') < more, '부스트 줄은 접기보다 위');
    ok(html.indexOf('data-act="checkin"') < more, '출석은 접기보다 위');
    ok(html.indexOf('data-act="ad"') < more, '광고는 접기보다 위');
  });

  test('v1.124 하트: 접기 안 문구·값은 예전 그대로다(기능 회귀 없음)', function () {
    var html = BM.views.my.heartCard(hearts());
    includes(html, '연속 출석 중', '연속 출석 안내');
    includes(readRoot('js/views/my.js'), 'dailyBoostLine(hearts)', '오늘의 부스트 줄 함수는 그대로');
    includes(html, '3일 더 하면 보너스 하트 +1', '보너스 줄');
    includes(html, '내 체육관 후기', '후기 좋아요 줄');
    /* 펼친 상태의 값도 그대로 — 하트 3개로 여는 부스트 안내 */
    includes(html, '하트 3개로 한 번 열면 매일 출석·광고 적립이 +1', '부스트 잠김 안내');
  });

  /* ============================================================
   * ② 인스타 공유 카드 — 디자인 3종 · 세부 옵션 접기
   * ============================================================ */

  function stateOf() {
    var rows = [D.toRow({
      id: U.uid(), type: '기록', createdAt: TODAY + ' 19:05:00', date: TODAY,
      nick: '나래', level: 'C조', discipline: '복식', userKey: ME,
      cond: 6, intensity: 7, minutes: 65, done: ['스트록', '풋워크'],
      score: { a: 21, b: 17 }, result: '승', pain: [], weakness: []
    })];
    var st = {
      ready: true, mode: 'local', rows: rows,
      me: { key: ME, nick: '나래', level: 'C조', discipline: '복식', club: '나래울' },
      data: BM.store.derive(rows, ME), drafts: { log: { date: TODAY, cond: null } },
      ui: { tab: 'log' }, stats: { writes: 0, blocked: 0, failed: 0 }
    };
    return { store: { state: st } };
  }

  function sheetHtml(design) {
    var sc = BM.sharecard;
    var ctx = stateOf();
    sc._setState(sc._initialState(ctx, { mode: 'today', record: ctx.store.state.data.records[0] }));
    if (design) sc._state().design = design;
    return sc._sheetBody(ctx);
  }

  test('v1.124 공유 카드: 바로 보이는 디자인은 매거진·영수증·스티커 3종', function () {
    var html = sheetHtml('magazine');
    var core = html.slice(html.indexOf('sc__designs--core'), html.indexOf('</div></div>', html.indexOf('sc__designs--core')));
    ['magazine', 'receipt', 'sticker'].forEach(function (id) {
      includes(core, 'data-sc-design="' + id + '"', id + ' 칩은 바로');
    });
    excludes(core, 'data-sc-design="film"', '필름은 바로 보이지 않음');
    includes(html, 'sc__designs--core', '3칸짜리 줄');
  });

  test('v1.124 공유 카드: 필름·글씨 위치·사진 밝기는 세부 옵션 접기 안', function () {
    var html = sheetHtml('magazine');
    var more = html.indexOf('<details class="sc__more">');
    var end = html.indexOf('</details>', more);
    ok(more > 0 && end > more, '접기 블록');
    ['data-sc-design="film"', 'sc__textposbox', 'sc__shadebox'].forEach(function (k) {
      var i = html.indexOf(k);
      ok(i > more && i < end, k + ' 는 접기 안');
    });
    includes(html, '세부 옵션 · 문구 · 색 바꾸기', '접기 제목');
    excludes(html, '<details class="sc__more" open', '기본은 닫힘');
  });

  test('v1.124 공유 카드: 내부 호환은 유지 — 디자인 4종·저장/그리기 그대로', function () {
    var sc = BM.sharecard;
    eq(sc.DESIGNS.map(function (d) { return d.id; }).join(','), 'magazine,receipt,film,sticker', '디자인 데이터 4종 그대로');
    includes(readRoot('js/sharecard.js'), 'LEGACY_DESIGNS', '레거시 디자인 보호');
    var html = sheetHtml('film');
    includes(html, 'sc__design--film is-on', '예전에 고른 필름도 선택 표시가 남는다');
    var html2 = sheetHtml('magazine');
    eq((html2.match(/data-sc-design="/g) || []).length, 4, '칸은 4개(필름 포함) 그대로 있다');
  });

  /* ============================================================
   * ③ 내 커스텀 라켓 — 웹에서는 바탕화면 단추 하나(또는 안내 한 줄)
   * ============================================================ */

  function emptyState() {
    return { me: { key: ME, nick: '나래', level: 'C조' }, data: { records: [], idx: {}, hearts: hearts() }, ui: {} };
  }

  test('v1.124 라켓: 웹에서는 잠금·홈 다시 고르기·터치 칩·앱 설정 열기를 숨긴다', function () {
    var html = BM.racketcustom.sheetBody(emptyState());
    includes(html, 'data-rk-wallpaper="1"', '설정 단추는 남는다');
    includes(html, 'class="rkwp__re" hidden', '다시 고르기는 숨김');
    includes(html, 'class="rkwp__taps" role="group" aria-label="바탕화면을 터치하면" hidden', '터치 칩 줄은 숨김');
    includes(html, 'class="rkwp__link" hidden', '앱 설정 열기도 숨김');
    includes(html, 'data-rk-wallpaper-choose="1"', '되살릴 수 있게 id는 그대로');
  });

  test('v1.124 라켓: 앱(APK·TWA) 안에서는 예전처럼 전부 보인다', function () {
    var W = BM.wallpaper;
    var old = W.appEnv;
    W.appEnv = function () { return true; };
    try {
      var html = BM.racketcustom.sheetBody(emptyState());
      excludes(html, 'class="rkwp__re" hidden', '다시 고르기 보임');
      excludes(html, 'class="rkwp__taps" role="group" aria-label="바탕화면을 터치하면" hidden', '터치 칩 보임');
      excludes(html, 'class="rkwp__link" hidden', '설정 열기 보임');
    } finally { W.appEnv = old; }
  });

  test('v1.124 라켓: 공유 단추는 자랑하기 한 곳으로 (중복 단추는 화면에서 숨김)', function () {
    var html = BM.racketcustom.sheetBody(emptyState());
    includes(html, 'data-rk-brag="1"', '자랑하기는 그대로');
    includes(html, 'class="rkactions" hidden', '공유 카드에 넣기는 숨김');
    includes(html, 'data-rk-share="1"', 'id 보존(되살리기 쉬움)');
    includes(readRoot('js/wallpaper.js'), 'function appEnv(', '웹/앱 구분 함수');
  });

  /* ============================================================
   * ④ 1:1 매칭 응원 하트 · 코치 멘토 신청 — 화면에서 숨김
   * ============================================================ */

  function rows() {
    return BM.fixtures.demo();
  }

  test('v1.124 매칭: 카드의 응원 하트 버튼은 화면에서 숨긴다', function () {
    var state = { ready: true, rows: rows(), me: { key: BM.fixtures.ME, nick: '나래', level: 'C조', role: '동호인' } };
    state.data = BM.store.derive(state.rows, state.me.key);
    state.ui = { tab: 'matching', matchingFilter: { level: '', gender: '', region: '', discipline: '', query: '' } };
    var html = BM.views.matching.render(state);
    includes(html, 'hidden data-cheer="', '응원 버튼은 hidden');
    /* 보내기 함수·원장은 그대로 */
    includes(readRoot('js/views/matching.js'), 'function cheerSend(', '응원 보내기 함수 유지');
    includes(readRoot('js/views/matching.js'), 'giftHeart', '하트 통로 유지');
  });

  test('v1.124 매칭: 프로필·구경 시트의 응원도 숨기고 요청/대화는 그대로', function () {
    var js = readRoot('js/views/matching.js');
    includes(js, 'hidden data-cheer-sheet="', '프로필 시트 응원 숨김');
    includes(js, 'hidden data-peek-cheer="', '구경 시트 응원 숨김');
    includes(js, 'data-peek-chat="', '1:1 대화는 그대로');
    includes(js, 'data-peek-match="', '1:1 매칭 신청은 그대로');
    excludes(js, '응원 하트 1개</span>', '친구 초대 줄에서 응원 문구 제거');
  });

  test('v1.124 코치: 멘토 신청 입구(탭·보조 줄)를 숨긴다', function () {
    var state = { ready: true, rows: rows(), me: { key: BM.fixtures.ME, nick: '나래', level: 'C조', role: '선수' } };
    state.data = BM.store.derive(state.rows, state.me.key);
    state.ui = { tab: 'coach', coachTab: 'feedback' };
    var html = BM.views.coach.render(state);
    includes(html, 'hidden data-coachtab="apply"', '멘토 신청 탭은 hidden');
    includes(readRoot('js/views/coach.js'), 'class="coachmentor" data-coachmentor hidden', '아래 보조 줄도 hidden');
    includes(html, '코치에게 피드백 받기', '피드백 요청은 그대로');
    excludes(html, '멘토 신청에서 내가 먼저 신청할 수 있어요', '빈 화면 안내 문구 정리');
    /* 신청·심사 함수와 관리자 심사는 그대로 */
    includes(readRoot('js/views/coach.js'), 'data-act="apply-mentor"', '신청 함수 유지');
    includes(readRoot('js/views/coach.js'), '멘토 심사', '관리자 심사 탭 유지');
  });

  /* ============================================================
   * 5. 버전 · 캐시 · 금지 사항
   * ============================================================ */

  test('v1.124 버전: sw · app · push · 3D rev · 스타일 캐시 · TWA · README · 테스트 목록', function () {
    if (!hasNode) return;
    includes(readRoot('sw.js'), "var VERSION = 'bm-v1.143.0'", 'sw 버전');
    includes(readRoot('app.js'), "version: 'v1.143.0'", 'app 버전');
    includes(readRoot('js/push.js'), "version: 'v1.143.0'", 'push 버전');
    includes(readRoot('js/racket3d.js'), "var REV = '1.143.0'", '3D rev');
    includes(readRoot('index.html'), 'styles.css?v=20261205-2', '스타일 캐시');
    var twa = JSON.parse(readRoot('twa-manifest.json'));
    eq(twa.appVersionName, '1.143.0', 'TWA 이름');
    eq(twa.appVersion, '1.143.0', 'TWA appVersion');
    eq(twa.appVersionCode, 137, 'TWA 코드 +1');
    includes(readRoot('README.md'), 'bm-v1.143.0', 'README 변경 이력');
    includes(readRoot('sw.js'), 'bm-v1.143.0', 'sw 변경 이력');
    includes(readRoot('test/run.js'), 'test/v1124.test.js', '테스트 목록');
  });

  test('v1.124 보호: 새 코드·문구에 실존 선수 이름이 없다', function () {
    if (!hasNode) return;
    var banned = ['김' + '원호', '안' + '세영', '서' + '승재', '조' + '환비'];
    ['js/views/my.js', 'js/sharecard.js', 'js/racketcustom.js', 'js/wallpaper.js', 'js/views/matching.js']
      .forEach(function (f) {
        var src = readRoot(f);
        banned.forEach(function (n) { excludes(src, n, f + ' 실존 선수 이름'); });
      });
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
