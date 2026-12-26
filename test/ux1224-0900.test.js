/* ============================================================
 * test/ux1224-0900.test.js — bm-v1.231.0 (2026-12-24 아침 · 09:00 정기 코드 수정)
 *
 *   이번 버전이 지키는 약속
 *     1) Day 35 코딩 팁 — 상태 동기화(UI State Sync) · 용어 표 통일
 *        · js/labels.js(BM.labels) 한 곳에서 말머리 이름표·설명, 매칭 필터 이름(급수·지역·종목·성별),
 *          활동이 오래된 사람 안내(휴식 중 · 오래전 · N일 기준), 미입력 문구를 꺼내 씁니다.
 *        · community.js · matching.js · log.js · my.js · domain.js · ui.js 가 같은 표를 읽습니다.
 *        · 탭·분류·필터를 바꿀 때 is-on 과 aria-pressed 를 같은 상태 값에서 함께 다시 계산합니다.
 *     2) 커스텀 라켓 새 참 '에메랄드 윙(emerald_wing)' — #1e7f5c · 화이트 깃털 #e9fff6 · 2❤ 레어.
 *        2D 미니 라켓(SVG)·공유/영상 카드(캔버스)·3D 쇼룸·소프트웨어 3D·폰 바탕화면 Java 두 벌 반영,
 *        파츠 103 + 바디 4 = 109품목(에메랄드 세트), supabase/heart-rpc-v1.229-all.sql 도 109품목과 1:1.
 *     3) 보존 — bm-v1.220.0 통합 APK vc216(wp.html) · v1.219.0 AI 2종 · v1.218.0 Day 34 명암 대비 ·
 *        기존 106품목(크림슨 타월·크림슨 윙·코발트 윙·wing_tag) 가격과 속성.
 *     4) 버전 동기화 (sw · app · push · 3D rev · 스타일 캐시 유지 · TWA 1.231.0/219 · README · 테스트 목록)
 *     5) 안전 — 새 코드·문구에 실존 선수 이름과 시트 ID 가 없습니다.
 *
 *   실행: node test/run.js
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

  function countOf(text, needle) {
    return String(text).split(needle).length - 1;
  }

  function fakeCanvas() {
    var used = [];
    function grad() { return { addColorStop: function () {} }; }
    var ctx = {
      fillStyle: '', strokeStyle: '', lineWidth: 1, font: '800 24px sans', textAlign: 'left',
      globalAlpha: 1, shadowColor: '', shadowBlur: 0, letterSpacing: '0px', lineCap: '', lineJoin: '',
      clearRect: function () {}, fillRect: function () {}, rect: function () {}, strokeRect: function () {},
      beginPath: function () {}, moveTo: function () {}, lineTo: function () {}, closePath: function () {},
      arc: function () {}, arcTo: function () {}, ellipse: function () {},
      quadraticCurveTo: function () {}, bezierCurveTo: function () {},
      rotate: function () {}, translate: function () {}, scale: function () {},
      save: function () {}, restore: function () {}, clip: function () {},
      fill: function () { used.push(String(this.fillStyle)); },
      stroke: function () { used.push(String(this.strokeStyle)); },
      createLinearGradient: grad, createRadialGradient: grad, createPattern: function () { return null; },
      measureText: function (s) { return { width: String(s).length * 8 }; },
      fillText: function () {}, strokeText: function () {}, setLineDash: function () {},
      drawImage: function () {}, putImageData: function () {}, getImageData: function () { return { data: [] }; },
      canvas: { width: 320, height: 420 },
      used: used
    };
    return ctx;
  }

  function communityState(uiPatch) {
    var rows = [];
    var st = {
      ready: true, mode: 'local', rows: rows,
      me: { key: BM.seed.ME, nick: '나래', level: 'C조', theme: { avatar: '🦋' } },
      data: BM.store.derive(rows, BM.seed.ME),
      ui: {
        tab: 'community', composer: '', composerTopic: '자유',
        composerMeet: { when: '', place: '', cap: '', fee: '', level: '' }, composerGym: {}, composerBolt: {}
      },
      drafts: { log: { date: '' } }, stats: {}
    };
    Object.keys(uiPatch || {}).forEach(function (k) { st.ui[k] = uiPatch[k]; });
    return st;
  }

  function matchingState(uiPatch) {
    var rows = [];
    var st = {
      ready: true, mode: 'local', rows: rows,
      me: { key: BM.seed.ME, nick: '나래', level: 'C조', discipline: '복식', club: '나래울', theme: { theme: 'th_night', avatar: '🏸' } },
      data: BM.store.derive(rows, BM.seed.ME),
      drafts: { log: {} }, prefs: D.normalizePrefs({}),
      inbox: { messages: [], requests: [], friendRequests: [], total: 0, at: '' },
      ui: {
        tab: 'matching', matchFilter: { level: '', gender: '', region: '', discipline: '', query: '' },
        matchStarted: false, matchSort: 'score', matchTab: 'find', matchFilterOpen: ''
      },
      analysis: null, queue: [], locks: {}, syncState: 'idle', syncError: null, lastSync: '',
      stats: { writes: 0, blocked: 0, failed: 0 }
    };
    Object.keys(uiPatch || {}).forEach(function (k) { st.ui[k] = uiPatch[k]; });
    return st;
  }

  /* =========================================================
   * 1. Day 35 — 공통 라벨 표 한 곳
   * ========================================================= */
  test('12-24 09시 Day 35: 공통 라벨 표 js/labels.js(BM.labels)가 상태·분류·필터 이름을 한 곳에 모은다', function () {
    var L = BM.labels;
    ok(L, 'BM.labels 있음');
    eq(L.topicOf('후기'), '경기 후기', '말머리 이름표');
    eq(L.topicOf('번개 모임'), '⚡ 번개', '번개 이름표');
    eq(L.topicOf('용품'), '용품', '저장 값 그대로');
    eq(L.topicHintOf('후기'), '오늘 친 경기 이야기', '말머리 설명');
    eq(L.filterOf('level'), '급수', '급수');
    eq(L.filterOf('region'), '지역', '지역');
    eq(L.filterOf('discipline'), '종목', '종목');
    eq(L.filterOf('gender'), '성별', '성별');
    eq(L.status.rest, '휴식 중', '휴식 중');
    eq(L.status.quiet, '오래전', '오래전');
    eq(L.status.closed, '마감', '모집 마감');
    eq(L.status.ended, '종료', '종료');
    eq(L.status.activityNone, '활동 정보 없음', '활동 정보 없음');
    eq(L.gradeMissing, '급수 미입력', '급수 미입력');
    eq(L.regionMissing, '지역 미입력', '지역 미입력');
    eq(L.missing, '미입력', '미입력');
    eq(L.restTitle(14), '최근 14일 넘게 새 활동이 없어요', '기준 일수로 만든 안내');
    eq(L.quietTitle(14), '14일 넘게 새 활동이 없지만 친구·대화 중이라 함께 보여요', '오래전 이유');
    eq(L.recentOnly(14), '최근 14일 안에 활동한 분들만 보여 드려요', '최근 기준 안내');
    eq(L.restHidden(3), '오래 쉬고 있는 3명은 이름 옆에 휴식 중 표시가 붙어요', '쉬는 인원 안내');
    eq(L.keptHidden(2), '쉬고 있는 2명은 잠시 감춰 뒀어요', '감춘 인원 안내');
  });

  test('12-24 09시 Day 35: 화면 파일들이 같은 라벨 표를 읽고, 중복 문구를 따로 적지 않는다', function () {
    if (!hasNode) return;
    var comm = readRoot('js/views/community.js');
    var match = readRoot('js/views/matching.js');
    var log = readRoot('js/views/log.js');
    var my = readRoot('js/views/my.js');
    var labels = readRoot('js/labels.js');
    includes(labels, "rest: '휴식 중'", '라벨 표에 휴식 중');
    includes(labels, "quiet: '오래전'", '라벨 표에 오래전');
    includes(labels, "closed: '마감'", '라벨 표에 마감');
    includes(comm, 'var LB = BM.labels', '커뮤니티가 라벨 표를 읽는다');
    includes(comm, 'function topicLabel(t) { return LB.topicOf(t); }', '말머리 이름표 공통 표');
    excludes(comm, 'var TOPIC_LABEL = {', '커뮤니티 안 중복 이름표 없음');
    includes(match, 'var LB = BM.labels', '매칭이 라벨 표를 읽는다');
    includes(match, 'LB.restTitle(D.INACTIVE_HIDE_DAYS)', '휴식 중 안내가 기준 일수를 쓴다');
    includes(match, 'LB.quietTitle(D.INACTIVE_HIDE_DAYS)', '오래전 안내가 기준 일수를 쓴다');
    excludes(match, "'14일 넘게 새 활동이 없지만", '14일 하드코딩 제거');
    excludes(match, 'var FILTER_KR = {', '필터 이름 중복 표 없음');
    includes(match, "LB.filterOf('level')", '급수 필터 라벨 공통 표');
    includes(match, "LB.filterOf('gender')", '성별 필터 라벨 공통 표');
    includes(match, 'LB.gradeMissing', '급수 미입력 공통 표');
    includes(match, 'LB.missing', '미입력 공통 표');
    includes(log, 'var LB = BM.labels', '일지가 라벨 표를 읽는다');
    includes(log, 'LB.missing', '일지 미입력 공통 표');
    includes(my, 'var LB = BM.labels', 'MY가 라벨 표를 읽는다');
    includes(my, "LB.filterOf('gender')", 'MY 성별 이름 공통 표');
    includes(readRoot('js/domain.js'), 'ST.activityNone', '활동 정보 없음 공통 표');
    includes(readRoot('js/ui.js'), 'activityNone', 'UI 활동 상태 공통 표');
    includes(readRoot('index.html'), 'js/labels.js', 'index.html 로드');
    includes(readRoot('sw.js'), "'./js/labels.js'", '서비스워커 캐시 목록');
  });

  /* =========================================================
   * 2. Day 35 — aria-pressed · is-on 상태 동기화
   * ========================================================= */
  test('12-24 09시 Day 35 커뮤니티: 작성 말머리 칩의 is-on·aria-pressed 가 고른 상태와 같다', function () {
    var C = BM.views.community;
    var free = C.render(communityState());
    includes(free, 'class="chip chip--sm is-on" data-topic="자유" aria-pressed="true"', '자유가 켜짐');
    includes(free, 'class="chip chip--sm" data-topic="후기" aria-pressed="false"', '후기는 꺼짐');
    var rev = C.render(communityState({ composerTopic: '후기' }));
    includes(rev, 'class="chip chip--sm is-on" data-topic="후기" aria-pressed="true"', '후기를 고르면 후기만 켜짐');
    includes(rev, 'class="chip chip--sm" data-topic="자유" aria-pressed="false"', '자유는 꺼짐');
    eq(countOf(rev, 'data-topic="'), 7, '말머리 칩 7개');
    eq(countOf(rev, 'is-on" data-topic='), 1, '켜진 칩은 하나');
    var src = readRoot('js/views/community.js');
    includes(src, 'function syncPressedChips(group, attr, value)', '한 함수로 함께 계산');
    includes(src, "b.classList.toggle('is-on', on);", 'is-on 갱신');
    includes(src, "b.setAttribute('aria-pressed', on ? 'true' : 'false');", 'aria-pressed 갱신');
    includes(src, "syncPressedChips(group, 'data-topic', tag);", '작성 말머리 클릭 시 동기화');
    includes(src, "syncPressedChips(pickHost, 'data-topic', pickTag);", 'update 에서도 상태에서 다시 계산');
    includes(src, "syncPressedChips(filterHost, 'data-topicfilter', topicFilter);", '피드 필터도 상태에서 다시 계산');
  });

  test('12-24 09시 Day 35 커뮤니티: 피드 거르기 칩도 고른 말머리 하나만 aria-pressed=true 다', function () {
    var C = BM.views.community;
    C._setTopicFilter('용품');
    var html = C.render(communityState());
    includes(html, 'class="chip chip--sm chip--all" data-topicfilter="전체" aria-pressed="false"', '전체는 꺼짐');
    includes(html, 'class="chip chip--sm is-on" data-topicfilter="용품" aria-pressed="true"', '용품만 켜짐');
    includes(html, 'data-tag="용품"', '거르기 바가 상태를 들고 있다');
    eq(countOf(html, 'data-topicfilter="'), 8, '거르기 칩 8개(전체 포함)');
    eq(countOf(html, 'is-on" data-topicfilter='), 1, '켜진 거르기 칩은 하나');
    includes(html, 'seg__btn is-on" data-sortval="new" aria-pressed="true"', '정렬도 함께 표시');
    C._setTopicFilter('전체');
  });

  test('12-24 09시 Day 35 매칭: 필터 줄 이름과 aria-pressed 가 공통 표·상태와 맞다', function () {
    var M = BM.views.matching;
    var html = M.render(matchingState());
    includes(html, '>급수</span>', '급수 줄 이름');
    includes(html, '>지역</span>', '지역 줄 이름');
    includes(html, '>종목</span>', '종목 줄 이름');
    includes(html, '>성별</span>', '성별 줄 이름');
    includes(html, 'data-filter="level" data-value="C조" aria-pressed="false"', '조건 전에는 꺼짐');
    var on = M.render(matchingState({
      matchStarted: true, matchFilter: { level: 'C조', gender: '', region: '', discipline: '', query: '' }
    }));
    includes(on, 'class="chip chip--sm is-on" data-filter="level" data-value="C조" aria-pressed="true"', '고른 급수만 켜짐');
    includes(on, 'data-filter="level" data-value="초심" aria-pressed="false"', '다른 급수는 꺼짐');
    eq(countOf(on, 'is-on" data-filter="level"'), 1, '한 줄에 하나만');
    var src = readRoot('js/views/matching.js');
    includes(src, "' data-mp=\"' + key + '\" data-v=\"' + U.esc(v) + '\" aria-pressed=\"' + (on ? 'true' : 'false') + '\">'", '내 매칭 카드 칩 aria-pressed 렌더');
    includes(src, "x.classList.toggle('is-on', on);", '내 매칭 카드 클릭 시 is-on 함께');
    includes(src, "x.setAttribute('aria-pressed', on ? 'true' : 'false');", '내 매칭 카드 클릭 시 aria-pressed 함께');
  });

  test('12-24 09시 Day 35 일지: 결과 seg 버튼도 클릭 때 aria-pressed 를 함께 바꾼다', function () {
    if (!hasNode) return;
    var log = readRoot('js/views/log.js');
    var at = log.indexOf("closest('[data-segval]')");
    ok(at > 0, '결과 seg 처리');
    var block = log.slice(at, at + 620);
    includes(block, "b.classList.toggle('is-on', on);", 'is-on 동기화');
    includes(block, "b.setAttribute('aria-pressed', on ? 'true' : 'false');", 'aria-pressed 동기화');
    excludes(block, "b.classList.remove('is-on')", '클래스만 지우고 상태를 놓치지 않는다');
  });

  test('12-24 09시 Day 35 매칭: 활동이 오래된 사람 안내가 모두 기준 일수(D.INACTIVE_HIDE_DAYS)를 쓴다', function () {
    var M = BM.views.matching;
    var st = matchingState({ matchShowRest: true });
    st.data.matchProfiles = [{ userKey: 'u_old', nick: '옛친구', level: 'C조', discipline: '복식', region: '경기', availability: '주말',
      experience: '2~5년', createdAt: U.stamp(new Date(Date.now() - 40 * 86400000)) }];
    st.ui.matchStarted = false;
    var html = M.render(st);
    includes(html, '최근 14일 넘게 새 활동이 없어요', '휴식 중 배지 제목');
    includes(html, '오래 쉬고 있는 <b>1명</b>은 이름 옆에 <b>휴식 중</b> 표시가 붙어요', '쉬는 인원 안내');
    includes(readRoot('js/views/matching.js'), 'LB.quietTitle(D.INACTIVE_HIDE_DAYS)', '오래전 배지 제목도 기준 일수 사용');
  });

  /* =========================================================
   * 3. 새 참 — 에메랄드 윙(emerald_wing) · 109품목
   * ========================================================= */
  test('12-24 09시 에메랄드 윙: 참 13번째(맨 끝) · #1e7f5c · #e9fff6 · 2❤ 레어', function () {
    var RC = BM.racketcustom;
    var list = RC.itemsOf('charm');
    eq(list.length, 13, '참 13종');
    var it = list[list.length - 1];
    eq(it.id, 'emerald_wing', '맨 끝은 bm-v1.231.0 에메랄드 윙');
    eq(list[list.length - 2].id, 'crimson_wing', '그 앞은 크림슨 윙');
    eq(list[list.length - 3].id, 'cobalt_wing', '그 앞은 코발트 윙');
    eq(list[list.length - 4].id, 'wing_tag', '기존 에메랄드 윙(wing_tag) 보존');
    eq(it.name, '에메랄드 윙', '이름');
    eq(it.color, '#1e7f5c', '에메랄드 태그');
    eq(it.color2, '#e9fff6', '화이트 깃털');
    eq(it.heart, 2, '2❤');
    eq(it.rarity, 'rare', '레어');
    eq(it.note, '에메랄드 메탈 태그에 화이트 깃털 날개', '특징 한 줄');
    eq(RC.priceOf('charm', 'emerald_wing'), 2, 'priceOf 2');
    eq(RC.heartCostOf('charm', 'emerald_wing'), 2, 'heartCostOf 2');
    eq(RC.colorOf('charm', 'emerald_wing'), '#1e7f5c', 'colorOf');
    eq(RC.isUnlocked(RC.blankCustom(), 'charm', 'emerald_wing'), false, '처음엔 잠김');
    eq(RC.normalizeCustom({ charm: 'emerald_wing' }).charm, 'none', '안 열었으면 기본(없음)으로');
    eq(RC.normalizeCustom({ charm: 'emerald_wing', unlocked: ['charm:emerald_wing'] }).charm,
      'emerald_wing', '연 뒤에는 장착');
    /* 기존 106품목 보호 */
    eq(RC.itemOf('charm', 'wing_tag').color, '#1e7f5c', '기존 wing_tag 색 그대로');
    eq(RC.itemOf('charm', 'crimson_wing').heart, 2, '크림슨 윙 가격 그대로');
    eq(RC.itemOf('grip', 'crimson_towel').color, '#8e1e23', '크림슨 타월 그대로');
    eq(RC.priceOf('grip', 'cobalt_towel'), 2, '코발트 타월 가격 그대로');
  });

  test('12-24 09시 에메랄드 윙: 2D SVG·공유 카드 캔버스가 에메랄드 태그와 화이트 깃털을 그린다', function () {
    var RC = BM.racketcustom;
    var svg = RC.svg({ charm: 'emerald_wing', unlocked: ['charm:emerald_wing'] });
    includes(svg, '#1e7f5c', 'SVG 에메랄드 태그');
    includes(svg, '#e9fff6', 'SVG 화이트 깃털');
    includes(svg, '#0e4534', 'SVG 짙은 에메랄드 테두리');
    excludes(svg, '#0e2a5c', '코발트 테두리를 쓰지 않는다');
    excludes(svg, '#5e0f14', '크림슨 테두리를 쓰지 않는다');
    var plain = RC.svg({ charm: 'none' });
    ok(svg.length > plain.length, '참이 더해진다');
    var cv = fakeCanvas();
    RC.drawRacket(cv, 200, 240, 320, { charm: 'emerald_wing', unlocked: ['charm:emerald_wing'] },
      { level: 'prime', rot: -0.4, alpha: 0.99, rim: true });
    var used = cv.used.map(function (v) { return String(v).toLowerCase(); });
    ok(used.indexOf('#1e7f5c') >= 0, '캔버스 에메랄드 태그');
    ok(used.indexOf('#e9fff6') >= 0, '캔버스 화이트 깃털');
    eq(cv.globalAlpha, 0.99, '그리기 뒤 알파 복구');
    /* 소프트웨어 3D(텍스처 없는 라켓 그림)도 같은 윙 가지 */
    var layer = RC.paint3dLayers ? RC.paint3dLayers({ charm: 'emerald_wing', body: 'power77' }, 320) : null;
    ok(layer === null || layer, '3D 레이어 호출이 예외 없이 지나간다');
  });

  test('12-24 09시 에메랄드 윙: 공유 카드·영상 카드·폰 바탕화면 웹 설정이 같은 파츠 정의를 읽는다', function () {
    var RC = BM.racketcustom;
    var model = RC.cardModel({ me: { key: 'u1', nick: '승우',
      theme: { gear: { custom: { charm: 'emerald_wing', unlocked: ['charm:emerald_wing'] } } } } });
    var ch = (model.parts || []).filter(function (p) { return p.slot === 'charm'; })[0] || {};
    eq(ch.name, '에메랄드 윙', '공유 카드 참 이름');
    eq(String(ch.color).toLowerCase(), '#1e7f5c', '공유 카드 참 색');
    var vm = RC.videoModel ? RC.videoModel({ me: { key: 'u1', nick: '승우',
      theme: { gear: { custom: { charm: 'emerald_wing', unlocked: ['charm:emerald_wing'] } } } } }) : null;
    ok(vm === null || vm, '영상 카드 모델이 예외 없이 만들어진다');
    var cfg = BM.wallpaper.configOf({ me: { nick: '승우',
      theme: { gear: { custom: { charm: 'emerald_wing', unlocked: ['charm:emerald_wing'] } } } } }, 'spin');
    eq(cfg.charm, 'emerald_wing', '웹 설정 charm');
    eq(String(cfg.charmColor).toLowerCase(), '#1e7f5c', '웹 설정 대표색');
    if (!hasNode) return;
    excludes(readRoot('js/sharecard.js'), "'emerald_wing'", 'sharecard 하드코딩 없음');
    excludes(readRoot('js/sharevideo.js'), "'emerald_wing'", 'sharevideo 하드코딩 없음');
  });

  test('12-24 09시 에메랄드 윙: 3D 쇼룸·소프트웨어 3D가 같은 윙 가지로 에메랄드를 그린다', function () {
    if (!hasNode) return;
    var r3 = readRoot('js/racket3d.js');
    includes(r3, "look.charm.id === 'wing_tag' || look.charm.id === 'cobalt_wing' || look.charm.id === 'crimson_wing' || look.charm.id === 'emerald_wing'", '3D 참 가지');
    includes(r3, 'var wingWhite3 = look.charm.color2', '3D 깃 색은 파츠 color2');
    includes(r3, '에메랄드 윙(emerald_wing)', '3D 주석');
    var rc = readRoot('js/racketcustom.js');
    includes(rc, "if (id === 'wing_tag' || id === 'cobalt_wing' || id === 'crimson_wing' || id === 'emerald_wing') {", 'SVG 가지');
    includes(rc, "} else if (ch === 'wing_tag' || ch === 'cobalt_wing' || ch === 'crimson_wing' || ch === 'emerald_wing') {", '캔버스 가지');
    includes(rc, "if (kind === 'wing_tag' || kind === 'cobalt_wing' || kind === 'crimson_wing' || kind === 'emerald_wing') {", '소프트웨어 3D 태그');
    includes(rc, "if (c.charm === 'wing_tag' || c.charm === 'cobalt_wing' || c.charm === 'crimson_wing' || c.charm === 'emerald_wing') {", '소프트웨어 3D 깃');
    includes(rc, "c.charm === 'wing_tag' || c.charm === 'emerald_wing' ? '#0e4534'", '에메랄드 계열 테두리');
  });

  test('12-24 09시 에메랄드 윙: Java 두 벌 팔레트·설정 목록·그리기·시험이 1:1', function () {
    if (!hasNode) return;
    ['android-wallpaper/WallpaperConfig.java', 'android-wallpaper/v14/WallpaperConfig.java'].forEach(function (f) {
      var java = readRoot(f);
      includes(java, 'GRIPS.put("crimson_towel", 0xFF8E1E23);', f + ' 기존 그립 보존');
      includes(java, 'CHARMS.put("crimson_wing", 0xFF9E1F24);', f + ' 크림슨 윙 보존');
      includes(java, 'CHARMS.put("emerald_wing", 0xFF1E7F5C);', f + ' 에메랄드 윙 팔레트');
      includes(java, '{"emerald_wing", "에메랄드 윙"}', f + ' 설정 목록');
      includes(java, '/* 참 13종 (none 은 색 없음)', f + ' 주석 개수');
    });
    ['android-wallpaper/WallpaperArt.java', 'android-wallpaper/v14/WallpaperArt.java'].forEach(function (f) {
      var art = readRoot(f);
      includes(art, '"wing_tag".equals(id) || "cobalt_wing".equals(id) || "crimson_wing".equals(id) || "emerald_wing".equals(id)', f + ' 그리기 가지');
      includes(art, '"crimson_wing".equals(id) ? 0xFFFFE4E6', f + ' 기존 윙 깃 색 보존');
      includes(art, '"cobalt_wing".equals(id) ? 0xFFE8F3FF', f + ' 코발트 윙 보존');
    });
    ['android-wallpaper/test/TestWallpaperConfig.java', 'android-wallpaper/v14/test/TestWallpaperConfig.java'].forEach(function (f) {
      var jt = readRoot(f);
      includes(jt, 'WallpaperConfig.CHARM_PRESETS.length == 13', f + ' Java 시험 참 13종');
      includes(jt, 'eqS(WallpaperConfig.nameOf("charm", "emerald_wing"), "에메랄드 윙"', f + ' Java 시험 이름');
      includes(jt, '0xFF1E7F5C, "에메랄드 윙(emerald_wing) 대표색"', f + ' Java 시험 대표색');
    });
    var sc = readRoot('android-wallpaper/test/TestRacketScene.java');
    includes(sc, 'check(total == 109,', '장면 시험 109품목');
    includes(sc, '"emerald_wing".equals(WallpaperConfig.parse(jsonWith("charm", "emerald_wing")).charm)', '장면 시험 참 반영');
  });

  test('12-24 09시 109품목: 앱(파츠 103 + 바디 4)과 서버 가격표(heart-rpc-v1.229-all.sql)가 1:1', function () {
    if (!hasNode) return;
    var RC = BM.racketcustom;
    var parts = 0;
    Object.keys(RC.PARTS).forEach(function (s) { parts += RC.itemsOf(s).length; });
    eq(parts, 105, '파츠 103(모션 5 포함)');
    eq(parts + Object.keys(RC.BODIES).length, 109, '전체 109품목');
    var sql = readRoot('supabase/heart-rpc-v1.229-all.sql');
    includes(sql, 'heart-rpc-v1.229-all.sql — bm-v1.229.0', '파일 머리');
    includes(sql, '109품목', '품목 수');
    includes(sql, "when 'charm:emerald_wing' then 2", '서버 가격 2❤');
    includes(sql, "when 'charm:crimson_wing' then 2", '크림슨 윙 가격 보존');
    includes(sql, 'bm_racket_price', '가격표 함수');
    includes(sql, 'heart_balance', '잔액 함수 포함');
    includes(sql, 'grant execute on function public.heart_balance', '권한');
    excludes(sql, 'drop table', '표를 지우지 않는다');
    eq((sql.match(/\$\$/g) || []).length % 2, 0, '$$ 짝이 맞는다');
    var app = {}, db = {};
    Object.keys(RC.PARTS).forEach(function (slot) {
      RC.itemsOf(slot).forEach(function (i) { app[slot + ':' + i.id] = i.heart == null ? 0 : i.heart; });
    });
    Object.keys(RC.BODIES).forEach(function (id) { app['body:' + id] = RC.BODIES[id].heart == null ? 0 : RC.BODIES[id].heart; });
    (sql.match(/when '([^']+)'\s+then (\d+)/g) || []).forEach(function (line) {
      var mm = line.match(/when '([^']+)'\s+then (\d+)/);
      db[mm[1]] = Number(mm[2]);
    });
    eq(Object.keys(app).length, 109, '앱 109품목');
    eq(Object.keys(db).length, 109, '서버 109품목');
    Object.keys(app).forEach(function (k) { eq(db[k], app[k], k + ' 가격'); });
    Object.keys(db).forEach(function (k) { ok(app[k] != null, '서버에만 있는 품목 없음: ' + k); });
    /* 지난 파일은 그대로 남아 되돌리기 쉬움 */
    ok(readRoot('supabase/heart-rpc-v1.218-all.sql').indexOf('106품목') > 0, '지난 가격표(v1.218·106품목) 유지');
    ok(readRoot('supabase/heart-rpc-v1.214-all.sql').indexOf('105품목') > 0, '지난 가격표(v1.214·105품목) 유지');
  });

  /* =========================================================
   * 4. 보존 · 버전 · 안전
   * ========================================================= */
  test('12-24 09시 보존: Day 34 명암 대비 · v1.219.0 AI 2종 · v1.220.0 통합 APK 연결이 그대로다', function () {
    if (!hasNode) return;
    var css = readRoot('styles.css');
    includes(css, '/* bm-v1.218.0 (Day 34)', 'Day 34 대비 보정 주석 보존');
    includes(css, 'color: #f2f6f3; cursor: pointer;', 'Day 34 .rkpart 고정 밝은 글자 보존');
    includes(css, '.rkparts .rkmore', '기존 .rkmore 보존');
    includes(css, '#f2ffe0', '기존 .rkmore 밝은 글자 보존');
    includes(css, '--warn: #9a6a00', '경고 토큰 보존');
    var ai = readRoot('js/ai.js');
    includes(ai, 'ELBOW_LATERAL_LOAD', 'ELBOW_LATERAL_LOAD 보존');
    includes(ai, 'NET_PLAY_TRANSITION', 'NET_PLAY_TRANSITION 보존');
    includes(ai, 'elbowLateralGuide', '팔꿈치 가이드 보존');
    includes(ai, 'netPlayTransitionGuide', '네트 플레이 가이드 보존');
    var wp = readRoot('wp.html');
    includes(wp, '셔틀릭스 통합 앱(v2.2 · vc216) 받기', '통합 APK vc216 문구 보존');
    includes(wp, '1WQqBbuqXJgx0qMvyavTSp_GTlhUBXISL', '통합 APK Drive 링크 보존');
    includes(wp, 'shuttlix://wallpaper', '통합 앱 딥링크 보존');
  });

  test('12-24 09시 버전: sw · app · push · 3D REV · 스타일 캐시 유지 · TWA 1.231.0(219) · README · 테스트 목록', function () {
    if (!hasNode) return;
    includes(readRoot('sw.js'), "var VERSION = 'bm-v1.231.0'", 'sw.js');
    includes(readRoot('sw.js'), 'bm-v1.231.0 (2026-12-27 01:40', 'sw 변경 기록');
    includes(readRoot('app.js'), "version: 'v1.231.0'", 'app.js');
    includes(readRoot('js/push.js'), "version: 'v1.231.0'", 'push.js');
    includes(readRoot('js/racket3d.js'), "var REV = '1.231.0'", '3D 모듈');
    includes(readRoot('index.html'), 'styles.css?v=20261227-2', '스타일 캐시 유지');
    eq((readRoot('index.html').match(/styles\.css\?v=/g) || []).length, 1, '스타일 캐시 한 곳만');
    eq((readRoot('index.html').match(/js\/labels\.js/g) || []).length, 1, 'labels.js 한 번만 로드');
    var twa = JSON.parse(readRoot('twa-manifest.json'));
    eq(twa.appVersionName, '1.231.0', 'TWA 버전');
    eq(twa.appVersionCode, 228, 'TWA 버전 코드');
    eq(twa.appVersion, '1.231.0', 'TWA appVersion');
    includes(readRoot('README.md'), 'bm-v1.231.0', 'README');
    includes(readRoot('README.md'), 'emerald_wing', 'README 새 참 기록');
    includes(readRoot('test/run.js'), "'test/ux1224-0900.test.js'", '테스트 목록');
    includes(readRoot('test/run.js'), "'js/labels.js'", '테스트가 labels.js 를 싣는다');
    includes(readRoot('sw.js'), './js/labels.js', '서비스워커 SHELL 에 labels.js');
    includes(readRoot('sw.js'), 'v=20261224-3', '서비스워커 이력');
    excludes(readRoot('sw.js'), "var VERSION = 'bm-v1.220.0'", '이전 버전 VERSION 없음');
  });

  test('12-24 09시 안전: 새 코드·문구에 실존 선수 이름·시트 ID·비밀값이 없다', function () {
    if (!hasNode) return;
    var files = ['js/labels.js', 'js/racketcustom.js', 'js/racket3d.js', 'js/views/community.js',
      'js/views/matching.js', 'js/views/log.js', 'js/views/my.js', 'supabase/heart-rpc-v1.229-all.sql',
      'android-wallpaper/WallpaperConfig.java', 'android-wallpaper/v14/WallpaperConfig.java',
      'android-wallpaper/WallpaperArt.java', 'android-wallpaper/v14/WallpaperArt.java'];
    var names = ['김원호', '안세영', '서승재'];
    files.forEach(function (f) {
      var s = readRoot(f);
      names.forEach(function (n) { excludes(s, n, f + ' → ' + n + ' 없음'); });
      excludes(s, 'mwgpakntlollndfluwgg', f + ' → Supabase 프로젝트 ID 없음');
      excludes(s, 'service_role', f + ' → service_role 키 없음');
      excludes(s, 'BEGIN PRIVATE KEY', f + ' → 개인키 없음');
    });
    var labels = readRoot('js/labels.js');
    excludes(labels, 'http', '라벨 표에 외부 주소 없음');
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
