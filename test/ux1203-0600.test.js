/* ============================================================
 * test/ux1203-0600.test.js — 12-03 06:00 사용성 점검 3건 (로컬 미리보기)
 *
 *  점검에서 나온 그대로:
 *   1) 인스타 공유 카드 — 미리보기 요약·카드 제목에 옛 앱 이름 '민턴일기' 잔존,
 *      '스티커 투명 · 스토리에 붙이기' 버튼 안에 의미 없는 숫자 '65' 노출
 *   2) 초보자 용어 사전 · 기초 가이드 → 튜토리얼 첫 문장의 옛 앱 이름 'COURT NOTE' 잔존
 *   3) MY → 하트 '영구 하트 부스트 · 꾸미기' 안내가 모호 — 무엇이 같이 열리는지 모름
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

  var ME = BM.seed.ME;
  var TODAY = U.ymd();

  function SC() { return BM.sharecard; }

  /* ---------- 1. 인스타 공유 카드 : 옛 앱 이름 · 숫자 65 ---------- */

  test('12-03 공유 카드: 옛 앱 이름 민턴일기는 프리셋·기본 문구·요약에 남지 않는다', function () {
    var sc = SC();
    var texts = sc.PHRASES.map(function (p) { return p.text; });
    excludes(texts.join('|'), '민턴일기', '프리셋에 옛 앱 이름 없음');
    eq(sc.DEFAULT_PHRASE, '셔틀릭스', '기본 카드 문구는 지금 앱 이름');
    eq(texts[0], '셔틀릭스', '첫 프리셋이 기본 문구');
    /* 지금 앱 이름으로 바뀌었으니 그대로 프리셋으로 남는다 */
    eq(sc.isPresetPhrase('셔틀릭스'), true, '셔틀릭스는 프리셋');
    eq(sc.isPresetPhrase('민턴일기'), false, '옛 이름은 프리셋이 아님');

    /* 오늘 운동 요약 — 미리보기 아래 한 줄 */
    var sum = sc.summaryOf({
      mode: 'today', title: '오늘 운동', phrase: sc.DEFAULT_PHRASE,
      big: { value: '90', unit: '분' }, stats: [{ value: '2승 1패' }],
      meta: '2일', design: 'magazine', ratio: 'feed', palette: 'night'
    });
    includes(sum, '셔틀릭스', '요약 첫머리에 앱 이름');
    excludes(sum, '민턴일기', '요약에 옛 앱 이름 없음');

    /* 시트의 오늘 운동 안내도 같은 이름 */
    eq(sc.MODES.filter(function (m) { return m.id === 'today'; })[0].note, '셔틀릭스 · 운동 기록', '모드 설명');
  });

  test('12-03 공유 카드: 내보내는 카드 그림에도 옛 앱 이름이 찍히지 않는다', function () {
    var sc = SC();
    var texts = [];
    var g = {
      fillStyle: '', strokeStyle: '', lineWidth: 1, font: '800 24px sans', textAlign: 'left',
      shadowColor: '', shadowBlur: 0, shadowOffsetX: 0, shadowOffsetY: 0, globalAlpha: 1, lineCap: '', lineJoin: '',
      clearRect: function () {}, fillRect: function () {}, strokeRect: function () {},
      beginPath: function () {}, moveTo: function () {}, lineTo: function () {}, closePath: function () {},
      arcTo: function () {}, arc: function () {}, fill: function () {}, stroke: function () {},
      clip: function () {}, save: function () {}, restore: function () {}, translate: function () {}, scale: function () {},
      createLinearGradient: function () { return { addColorStop: function () {} }; },
      createRadialGradient: function () { return { addColorStop: function () {} }; },
      measureText: function (s) { return { width: String(s).length * 12 }; },
      fillText: function (s) { texts.push(String(s)); },
      drawImage: function () {}
    };
    var canvas = { width: 0, height: 0, getContext: function () { return g; }, toBlob: function (cb) { cb({}); } };
    sc.draw(canvas, {
      mode: 'today', design: 'sticker', ratio: 'feed', shade: 'original', palette: 'night', photo: null,
      phrase: sc.DEFAULT_PHRASE, top: TODAY, kicker: '운동 시간',
      big: { value: '90', unit: '분' }, stats: [{ label: '경기', value: '2승 1패' }],
      meta: '', metaLine: '', label: '2승 1패', date: TODAY, comp: null
    });
    includes(texts.join('|'), '셔틀릭스', '카드 제목 줄');
    excludes(texts.join('|'), '민턴일기', '카드 그림에 옛 앱 이름 없음');
  });

  test('12-03 스티커 버튼: 그림에 숫자 65 같은 글자가 남아 있지 않다', function () {
    if (!hasNode) return;
    var css = readRoot('styles.css');
    includes(css, '.sc__design--sticker i::after', '스티커 그림 있음');
    excludes(css, "content: '65'", '의미 없는 숫자 65 제거');
    excludes(css, 'content: "65"', '따옴표 변형도 없음');
    /* 스티커 그림은 흰 스티커 한 장 — 내용 없는 도형만 씁니다 */
    var block = css.slice(css.indexOf('.sc__design--sticker i::after'), css.indexOf('.sc__design--sticker i::after') + 260);
    includes(block, "content: ''", '글자 없는 도형');
    includes(block, 'background: #fff', '흰 스티커');
  });

  test('12-03 MY 공유 카드 안내: 프리셋 이름도 지금 앱 이름으로', function () {
    var state = {
      data: { records: [] }, me: { key: ME, nick: '나래' },
      ui: {}, prefs: {}, queue: [], locks: {}, stats: {}
    };
    var panel = BM.views.my.sharePanel(state);
    includes(panel, '셔틀릭스', '안내 문구의 프리셋 이름');
    excludes(panel, '민턴일기', '옛 앱 이름 없음');
  });

  /* ---------- 2. 초보자 튜토리얼 : 옛 앱 이름 COURT NOTE ---------- */

  test('12-03 튜토리얼: 첫 문장이 셔틀릭스로 시작하고 COURT NOTE 가 없다', function () {
    var B = BM.beginner;
    eq(B.TUTORIAL.welcome, '셔틀릭스 초보자 튜토리얼에 온 걸 환영해요!', '첫 문장');
    excludes(B.TUTORIAL.welcome, 'COURT NOTE', '옛 앱 이름 없음');
    /* 화면에 나가는 다른 안내 문구에도 옛 이름이 섞이지 않는다 */
    excludes(B.TUTORIAL.intro + '|' + B.TUTORIAL.hint + '|' + B.TUTORIAL.guideIntro, 'COURT NOTE', '튜토리얼 안내');
    excludes(B.TUTORIAL.groups.map(function (g) { return g.title + g.desc; }).join('|'), 'COURT NOTE', '묶음 설명');
  });

  /* ---------- 3. 영구 하트 부스트 : 무엇이 같이 열리는지 ---------- */

  function heartsOf() {
    return D.heartStatus(D.index([]), ME, U.parseYmd(TODAY).getTime());
  }

  test('12-03 영구 하트 부스트: 출석·광고가 각각 +1 오르고 하루 최대 +12개', function () {
    var html = BM.views.my.heartCard(heartsOf());
    includes(html, '영구 하트 부스트 · 꾸미기', '이름은 그대로');
    includes(html, 'boostline__perks', '무엇이 오르는지 값으로 보여 줌');
    includes(html, '출석 +1→+2', '출석 보상');
    includes(html, '광고 +1→+2', '광고 보상');
    /* 2026-12-23 아침 점검 ③ — 하루 상한은 출석 2 + 광고 2×5 = 12개 */
    includes(html, '하루 최대 +12개', '하루 상한(출석 2 + 광고 2×5)');
    includes(html, '하트 3개로 열기', '여는 값은 버튼에');
  });

  test('12-03 영구 하트 부스트: 스티커 같은 다른 꾸미기는 따라오지 않는다고 밝힌다', function () {
    if (!hasNode) return;
    var src = readRoot('js/views/my.js');
    includes(src, '프레임·배지 같은 다른 꾸미기는 이 해금에 포함되지 않아요', '구매 안내 한 줄');
    /* 안내 숫자는 규칙값에서 계산 — 규칙을 바꾸면 문구도 같이 바뀐다 */
    includes(src, 'HEART_RULES', '규칙값을 읽어 계산');
    includes(src, 'boostline__perks', '같은 값을 꾸미기 시트에서도 보여 줌');
    eq(D.HEART_RULES.CHECKIN, 1, '출석 기본 1');
    eq(D.HEART_RULES.AD_REWARD, 1, '광고 기본 1');
    eq(D.HEART_RULES.AD_PER_DAY, 5, '광고 하루 5회');
  });

  test('12-03 영구 하트 부스트: 켠 뒤에는 그대로 적용 중으로 보인다', function () {
    var hearts = heartsOf();
    var on = BM.views.my.heartCard(Object.assign({}, hearts, {
      boost: { id: 'boost:heart', price: 3, owned: true, equipped: true, bonus: 1, checkinReward: 2, adReward: 2 },
      checkinReward: 2, adReward: 2
    }));
    includes(on, '적용 중(+1)', '적용 중 표시');
    includes(on, '끄기', '끄기 버튼');
    includes(on, 'boostline is-on', '켜짐 스타일');
    includes(on, '출석 +1→+2', '켠 뒤에도 같은 값');
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
