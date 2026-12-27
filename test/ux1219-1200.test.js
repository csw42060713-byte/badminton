/* ============================================================
 * test/ux1219-1200.test.js — 2026-12-19 12:00 동호인 사용성 점검 3건 (로컬 미리보기)
 *
 *   ① MY → 하트 내역에 내부 영어 코드 그대로 노출
 *      '꾸미기 구매 · charm:wing_tag' → '꾸미기 구매 · 에메랄드 윙 참'
 *      · 커스텀 라켓 파츠(slot:id)를 한글 파츠 이름으로 읽는다
 *      · 프로필 프레임(frame:gold)과 라켓 프레임(frame:gold)은 낸 하트 수로 구분
 *      · 스매시 이펙트 해금·프로필 프레임 해금 문구는 그대로
 *   ② 1:1 매칭 → 체육관 지도 내 집 기본값 불일치
 *      · 내 집을 따로 정하지 않으면 프로필 주 체육관·동네 기준으로 연다
 *        ('경기 화성 동탄 · 나래울 배드민턴장' → 동탄 나래울, 망원동 예시 아님)
 *      · 저장한 내 집이 있으면 그대로 그 기준 · 프로필도 없으면 망원동 예시
 *      · 지도 화면 '내 집' 줄·정렬 안내·반경 5km 목록이 같은 기준점을 쓴다
 *      · 매칭 입구 '반경 5km' 요약도 내 매칭 카드의 주 체육관 기준
 *   ③ 1:1 매칭 추천 목록 안내와 '오래전' 배지 혼선
 *      · 오래전이지만 친구·대화 중이라 남은 분은 '친구 · 대화 중인 분'으로 따로 묶는다
 *      · 남은 추천이 모두 그분들일 때는 '최근 14일 안에 활동한 분들만' 대신 이유를 먼저 적는다
 *      · 대화 중인 카드에는 '대화 중' 이유 배지, 친구는 기존 '친구' 배지 그대로
 *
 *   실행: node test/run.js
 * ============================================================ */
(function (root) {
  'use strict';
  var BM = root.BM;
  var U = BM.util, D = BM.domain;
  var t = BM.test, test = t.test, eq = t.eq, ok = t.ok, includes = t.includes, excludes = t.excludes;
  var N = BM.nearby, G = BM.gyms, M = BM.views.matching, GV = BM.views.gyms;

  var hasNode = false;
  try { hasNode = typeof require === 'function' && typeof root.__REPO_ROOT__ === 'string'; } catch (e) { hasNode = false; }
  function readRoot(file) {
    var fs = require('fs'), path = require('path');
    return fs.readFileSync(path.join(root.__REPO_ROOT__, file), 'utf8');
  }

  var DAY = 24 * 60 * 60 * 1000;
  var ME = 'u_1219_me';
  function ago(days, h) {
    var d = new Date(Date.now() - days * DAY);
    return U.ymd(d) + ' ' + U.pad2(h || 10) + ':00:00';
  }
  function clearHome(scope) {
    U.storage.removeItem(N.homeKey(scope));
  }

  /* =========================================================
   * ① 하트 내역 — 커스텀 라켓 파츠를 한글 이름으로
   * ========================================================= */
  function ledgerOf(buys) {
    var rows = [];
    buys.forEach(function (b, i) {
      rows.push(D.toRow({
        id: 'buy_' + i, type: '꾸미기구매', createdAt: ago(30 - i, 9), date: U.ymd(new Date(Date.now() - (30 - i) * DAY)),
        nick: '나래', userKey: ME, target: b.target, likes: b.likes
      }));
    });
    var led = D.heartLedger(D.index(rows), ME);
    return led.history;
  }
  function rowFor(list, target) {
    return list.filter(function (h) { return h.target === target; })[0] || null;
  }

  test('12-19 12시 하트 내역: charm:wing_tag 는 에메랄드 윙 참으로 읽힌다', function () {
    var list = ledgerOf([{ target: 'charm:wing_tag', likes: 2 }]);
    var r = rowFor(list, 'charm:wing_tag');
    ok(r, '구매 기록이 있다');
    eq(r.kind, 'deco-part', '커스텀 라켓 파츠 구매 종류');
    eq(r.label, '꾸미기 구매', '기존 문구 유지');
    eq(r.note, '에메랄드 윙 참', '한글 파츠 이름');
    excludes(r.note, 'charm:', '내부 ID 가 남지 않는다');
    excludes(r.label + ' · ' + r.note, 'wing_tag', 'wing_tag 없음');
  });

  test('12-19 12시 하트 내역: 프레임·그립·거트·스텐실·모션·바디도 한글 이름', function () {
    var list = ledgerOf([
      { target: 'frame:cobalt_carbon', likes: 3 },
      { target: 'grip:cobalt_towel', likes: 2 },
      { target: 'string:emerald_nano', likes: 2 },
      { target: 'stencil:emerald_crest', likes: 2 },
      { target: 'motion:flare', likes: 2 },
      { target: 'body:aero', likes: 2 }
    ]);
    eq(rowFor(list, 'frame:cobalt_carbon').note, '코발트 카본 프레임', '라켓 프레임');
    eq(rowFor(list, 'grip:cobalt_towel').note, '코발트 타월 그립', '그립');
    eq(rowFor(list, 'string:emerald_nano').note, '에메랄드 나노 거트', '거트');
    eq(rowFor(list, 'stencil:emerald_crest').note, '에메랄드 크레스트 스텐실', '스텐실');
    eq(rowFor(list, 'motion:flare').note, '플레어 백스핀 모션', '모션');
    eq(rowFor(list, 'body:aero').note, '스피드 에어로 바디', '바디');
    list.forEach(function (r) {
      eq(r.label, '꾸미기 구매', '모두 꾸미기 구매 줄');
      ok(!/[a-z]+:[a-z_]+/.test(r.note), '내부 ID 없음: ' + r.note);
    });
  });

  test('12-19 12시 하트 내역: 프로필 프레임·스매시 이펙트·테마 문구는 그대로', function () {
    var list = ledgerOf([
      { target: 'frame:gold', likes: 2 },       /* 프로필 프레임 골드 2❤ */
      { target: 'frame:gold', likes: 4 },       /* 라켓 프레임 챔피언 골드 4❤ */
      { target: 'effect:fire', likes: 2 },
      { target: 'badge:champ', likes: 3 }
    ]);
    var all = list;
    var avatar = all.filter(function (h) { return h.target === 'frame:gold' && h.delta === -2; })[0];
    var racket = all.filter(function (h) { return h.target === 'frame:gold' && h.delta === -4; })[0];
    eq(avatar.label, '프레임 해금', '프로필 프레임 문구 유지');
    eq(avatar.note, '골드', '프로필 프레임 이름');
    eq(racket.label, '꾸미기 구매', '라켓 프레임은 꾸미기 구매');
    eq(racket.note, '챔피언 골드 프레임', '가격으로 가린 라켓 프레임 이름');
    var fx = all.filter(function (h) { return h.kind === 'deco-smash'; })[0];
    ok(fx, '스매시 이펙트 해금 줄 유지');
    eq(fx.label, '스매시 이펙트 해금', '이펙트 문구 유지');
    eq(fx.note, '불꽃 스매시', '이펙트 이름');
    var badge = all.filter(function (h) { return h.kind === 'deco-badge'; })[0];
    eq(badge.label, '배지 해금', '배지 문구 유지');
    eq(badge.note, '챔피언', '배지 이름');
  });

  test('12-19 12시 하트 내역: 알 수 없는 대상은 예전처럼 그대로 (억지 변환 없음)', function () {
    var list = ledgerOf([{ target: 'charm:없는파츠', likes: 2 }]);
    var r = rowFor(list, 'charm:없는파츠');
    ok(r, '기록은 남는다');
    eq(r.kind, 'theme', '알 수 없는 대상은 기존 자리');
    eq(r.note, 'charm:없는파츠', '바꿀 이름이 없으면 그대로');
    eq(typeof D.racketPartTarget, 'function', '규칙 함수 공개');
  });

  /* =========================================================
   * ② 체육관 지도 — 내 집 미설정 시 프로필 주 체육관·동네 기준
   * ========================================================= */
  test('12-19 12시 내 집: 프로필 주 체육관이 있으면 그 체육관 동네가 기준점', function () {
    clearHome('t1219_a');
    var h = N.home('t1219_a', { club: '나래울 배드민턴장', region: '경기 화성 동탄' });
    eq(h.demo, false, '예시 기준점이 아니다');
    eq(h.basis, 'club', '주 체육관 기준');
    eq(h.label, '경기 화성 동탄', '동네 이름');
    eq(h.venueName, '나래울 배드민턴장', '주 체육관 이름');
    eq(h.lat, 37.20582, '나래울 위도');
    eq(h.lng, 127.05158, '나래울 경도');
  });

  test('12-19 12시 내 집: 주 체육관이 없으면 프로필 지역 이름으로 찾는다', function () {
    clearHome('t1219_b');
    var h = N.home('t1219_b', { club: '', region: '경기 화성 동탄' });
    eq(h.demo, false, '예시 아님');
    eq(h.basis, 'region', '지역 기준');
    ok(h.lat && h.lng, '좌표 있음');
    ok(G.distanceKm(G.get('naraeul'), h) < 5, '동탄 안 좌표');
  });

  test('12-19 12시 내 집: 저장한 내 집이 있으면 프로필보다 사람이 고른 기준이 먼저', function () {
    clearHome('t1219_c');
    N.saveHome('t1219_c', { lat: 37.5215, lng: 126.9245, label: '여의도' });
    var h = N.home('t1219_c', { club: '나래울 배드민턴장', region: '경기 화성 동탄' });
    eq(h.label, '여의도', '저장한 내 집');
    eq(h.basis, 'saved', '저장 기준');
    eq(h.demo, false, '예시 아님');
    clearHome('t1219_c');
  });

  test('12-19 12시 내 집: 프로필도 없으면 예전처럼 망원동 예시 기준', function () {
    clearHome('t1219_d');
    var h = N.home('t1219_d', null);
    eq(h.label, '망원동', '기본 동네');
    eq(h.demo, true, '예시 기준점');
  });

  test('12-19 12시 지도 화면: 내 집 줄·정렬 안내가 프로필 기준을 밝힌다', function () {
    clearHome('t1219_e');
    var profile = { club: '나래울 배드민턴장', region: '경기 화성 동탄' };
    var html = GV.render({ scope: 't1219_e', now: new Date(2026, 11, 19, 12, 0), profile: profile });
    includes(html, '내 집 · 경기 화성 동탄', '내 집 줄에 프로필 동네');
    includes(html, 'gymhome__auto', '프로필 기준 배지');
    includes(html, '주 체육관 기준', '배지 문구');
    includes(html, '주 체육관 <b>나래울 배드민턴장</b> 근처', '주 체육관 이름');
    excludes(html, '망원동', '망원동 예시가 남지 않는다');
    includes(html, '내 집(경기 화성 동탄) 반경 5km 이내', '목록 정렬 안내도 같은 기준');
    var ids = (html.match(/data-gym-card="([^"]+)"/g) || []).map(function (s) {
      return s.replace(/^data-gym-card="/, '').replace(/"$/, '');
    });
    ok(ids.length > 0, '반경 5km 목록이 비지 않는다');
    var close = G.nearby(G.all(), N.home('t1219_e', profile)).slice(0, ids.length).map(function (v) { return v.id; });
    eq(ids.join(','), close.join(','), '동탄 기준 가까운 순');
    ok(G.distanceKm(G.get(ids[0]), G.get('naraeul')) < 5, '첫 카드는 나래울 근처: ' + ids[0]);
  });

  test('12-19 12시 지도 화면: 프로필도 저장한 내 집도 없으면 망원동 예시 그대로', function () {
    clearHome('t1219_f');
    var html = GV.render({ scope: 't1219_f', now: new Date(2026, 11, 19, 12, 0) });
    includes(html, '내 집 · 망원동', '기본 예시');
    includes(html, '망원동 <span class="gymhome__demo">예시</span>', '예시 배지');
    includes(html, '예시 내 집(망원동) 반경 5km 이내', '예시 기준 정렬 안내');
    excludes(html, 'gymhome__auto', '프로필 기준 배지 없음');
  });

  test('12-19 12시 매칭 입구 요약: 내 매칭 카드의 주 체육관·동네를 기준으로 센다', function () {
    clearHome('u1219_g');
    var card = { userKey: 'u1219_g', club: '나래울 배드민턴장', region: '경기 화성 동탄' };
    var pack = N.summary({ me: { key: 'u1219_g' }, data: { matchProfiles: [card] } }, new Date(2026, 11, 19, 20, 0));
    eq(pack.home.label, '경기 화성 동탄', '요약 기준점도 동탄');
    eq(pack.home.basis, 'club', '주 체육관 기준');
    /* 데모 동호인은 서울 마포 기준이라 동탄에서는 5km 밖으로 세어집니다 */
    eq(pack.people.length, 0, '반경 안 데모 동호인 없음');
    ok(pack.outside > 0, '5km 밖 인원은 센다');
    /* 카드가 없으면 예전처럼 망원동 예시 기준 */
    var old = N.summary({ me: { key: 'u1219_g' }, data: { matchProfiles: [] } }, new Date(2026, 11, 19, 20, 0));
    eq(old.home.label, '망원동', '카드 없으면 망원동 예시');
    eq(old.people.length, 7, '데모 반경 7명');
  });

  /* =========================================================
   * ③ 1:1 매칭 추천 — '오래전' 배지와 14일 안내 기준 맞추기
   * ========================================================= */
  function personRows(key, nick, agoDays, extra) {
    var rows = [
      D.toRow({ id: 'p_' + key, type: '프로필', createdAt: ago(agoDays, 9), userKey: key, nick: nick,
        level: 'C조', discipline: '복식', theme: { theme: 'th_def', avatar: '🏸' } }),
      D.toRow({ id: 'mp_' + key, type: '매칭프로필', createdAt: ago(agoDays, 10), userKey: key, nick: nick,
        payload: { region: '경기', level: 'C조', discipline: '복식', club: '나래울',
          availability: '주말', experience: '1~2년', bio: '같이 쳐요', avatar: '🏸', gender: '남성' } })
    ];
    return rows.concat(extra || []).map(function (r) { return r.type ? D.toRow(r) : r; });
  }

  function matchState(rows, uiPatch) {
    var all = rows.slice();
    var st = {
      ready: true, mode: 'local', rows: all,
      me: { key: ME, nick: '조환비', level: 'C조', discipline: '복식', region: '경기', club: '나래울 배드민턴장',
        theme: { theme: 'th_def', avatar: '🦋' } },
      data: BM.store.derive(all, ME),
      drafts: { log: {} }, prefs: D.normalizePrefs({}),
      inbox: { messages: [], requests: [], friendRequests: [], total: 0, at: '' },
      ui: { tab: 'matching', matchTab: 'find', matchFilterOpen: '',
        matchFilter: { level: '', gender: '', region: '', discipline: '', query: '' },
        matchStarted: false, matchSort: 'score', matchShowRest: false },
      analysis: null, queue: [], locks: {}, syncState: 'idle', syncError: null, lastSync: '',
      stats: { writes: 0, blocked: 0, failed: 0 }
    };
    Object.keys(uiPatch || {}).forEach(function (k) { st.ui[k] = uiPatch[k]; });
    return st;
  }

  function basePeople() {
    var rows = [];
    rows.push(D.toRow({ id: 'p_me', type: '프로필', createdAt: ago(40, 9), userKey: ME, nick: '조환비',
      level: 'C조', discipline: '복식', theme: { theme: 'th_def', avatar: '🦋' } }));
    rows.push(D.toRow({ id: 'mp_me', type: '매칭프로필', createdAt: ago(20, 10), userKey: ME, nick: '조환비',
      payload: { region: '경기', level: 'C조', discipline: '복식', club: '나래울', availability: '주말',
        experience: '1~2년', bio: '주말 저녁', avatar: '🦋', gender: '남성' } }));
    /* 오래전 활동이지만 친구라 남는 사람 */
    personRows('u1219_bus', '셔틀버스', 35, [
      D.toRow({ id: 'fr_bus', type: '친구수락', createdAt: ago(30, 9), userKey: ME, target: 'u1219_bus', nick: '조환비' })
    ]).forEach(function (r) { rows.push(r); });
    /* 오래전 활동이지만 1:1 대화방이 있어 남는 사람 */
    personRows('u1219_net', '네트앞여우', 40, [
      D.toRow({ id: 'c_net', type: '매칭채팅', createdAt: ago(22, 19), userKey: 'u1219_net', target: ME,
        team: 'room_net', nick: '네트앞여우', text: '다음에 또 쳐요!' })
    ]).forEach(function (r) { rows.push(r); });
    return rows;
  }

  test('12-19 12시 추천: 남은 추천이 모두 오래전 친구·대화 중이면 14일 안내 대신 이유를 먼저 적는다', function () {
    var st = matchState(basePeople());
    var html = M.resultsHtml(st);
    ok(html.indexOf('최근 14일 안에 활동한 분들만 보여 드려요') < 0, '어긋나 보이던 첫 문장이 사라진다');
    includes(html, 'data-rec-note="kept"', '추천 전용 안내');
    includes(html, '최근 14일 안에 새로 활동한 추천 선수는 없어요', '이유를 먼저 적는다');
    /* 2026-12-27 저녁 점검 ③ — 같은 문장이 상단 안내와 구역 제목·설명에 거듭되지 않게
     * 상단 안내에서는 빼고, 아래 '친구 · 대화 중인 분' 묶음 제목·설명 한 곳에서만 알립니다. */
    excludes(html, '친구·대화 중인 분은 활동이 오래돼도 함께 보여요', '상단 안내에 같은 문장 반복 없음');
    includes(html, 'data-rec-group="kept"', '친구·대화 중인 분 묶음 제목');
    includes(html, '<b>친구 · 대화 중인 분</b>', '묶음 제목 글자');
    includes(html, '활동이 오래돼도 함께 보여요', '묶음 설명');
    eq((html.match(/pill--rest/g) || []).length, 2, '두 분 모두 휴식 중 배지');
    includes(html, '>휴식 중</span>', '배지 문구 유지');
    /* 친구는 '친구' 배지, 대화 상대는 묶음 제목이 '대화 중인 분'이라 카드 배지를 겹쳐 붙이지 않는다 */
    includes(html, 'pill--friend', '친구 배지');
    excludes(html, 'pill--keep', '묶음 안 카드에는 대화 중 이유 배지를 겹쳐 붙이지 않는다');
    excludes(html, '대화 중</span>', '카드에 대화 중 배지 없음');
    /* 두 카드 모두 묶음 제목 뒤에 */
    ok(html.indexOf('data-rec-group="kept"') < html.indexOf('data-player="u1219_bus"'), '셔틀버스 카드가 묶음 안');
    ok(html.indexOf('data-rec-group="kept"') < html.indexOf('data-player="u1219_net"'), '네트앞여우 카드가 묶음 안');
  });

  test('12-19 12시 추천: 최근 활동한 추천이 있으면 기존 안내 그대로 + 오래된 분만 아래 묶음', function () {
    var rows = basePeople();
    personRows('u1219_fresh', '새벽러너', 1).forEach(function (r) { rows.push(r); });
    var st = matchState(rows);
    var html = M.resultsHtml(st);
    includes(html, '최근 14일 안에 활동한 분들만 보여 드려요', '기준 안내 유지');
    /* 2026-12-27 저녁 점검 ③ — 아래 묶음 제목·설명이 같은 말을 해 주므로 상단 안내에선 뺍니다 */
    excludes(html, '친구·대화 중인 분은 활동이 오래돼도 함께 보여요', '상단 안내에 같은 문장 반복 없음');
    includes(html, '활동이 오래돼도 함께 보여요', '묶음 설명에서 함께 보여 주는 기준');
    excludes(html, 'data-rec-note="kept"', '전용 안내로 바뀌지 않는다');
    includes(html, 'data-rec-group="kept"', '오래된 분 묶음');
    excludes(html, 'pill--keep', '묶음 안 카드에 대화 중 배지 반복 없음');
    /* 최근 활동한 추천이 먼저, 오래전 친구·대화 중인 분은 묶음 제목 뒤 */
    ok(html.indexOf('data-player="u1219_fresh"') < html.indexOf('data-rec-group="kept"'), '최근 활동 추천이 먼저');
    ok(html.indexOf('data-rec-group="kept"') < html.indexOf('data-player="u1219_bus"'), '셔틀버스는 묶음 안');
  });

  test('12-19 12시 추천: 전체 선수 보기 안내는 그대로다', function () {
    var st = matchState(basePeople(), { matchShowRest: true });
    var html = M.resultsHtml(st);
    includes(html, 'data-rest-note', '전체 보기 안내 유지');
    includes(html, '휴식 중', '휴식 중 배지 유지');
    includes(html, '전체 선수를 보여 드려요', '전체 보기 문구');
  });

  test('12-19 12시 보호: 스타일·배선 — 새 배지 클래스와 원장 색이 있다', function () {
    if (!hasNode) { ok(true, 'node 환경에서만'); return; }
    var css = readRoot('styles.css');
    includes(css, '.pcardgroup', '묶음 제목 스타일');
    includes(css, '.pill--keep', '이유 배지 스타일');
    includes(css, '.gymhome__auto', '프로필 기준 배지 스타일');
    includes(css, '.ledger__k--deco-part', '하트 내역 파츠 색');
    var near = readRoot('js/nearby.js');
    includes(near, 'homeFromProfile', '프로필 기준점 규칙');
    var gyms = readRoot('js/views/gyms.js');
    includes(gyms, 'homeProfileOf', '지도가 프로필 기준점을 읽는다');
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
