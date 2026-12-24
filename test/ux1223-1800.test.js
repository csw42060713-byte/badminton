/* ============================================================
 * test/ux1223-1800.test.js — 2026-12-23 저녁 동호인 사용성 점검 4건 (bm-v1.221.0 기준 미리보기)
 *
 *   ① 1:1 매칭 비활동 배지 용어 통일
 *      기본 추천·전체 선수 보기·프로필 모달 모두 공통 라벨의 '휴식 중' 한 가지로 적는다
 *      (예전엔 기본 추천에 남은 친구·대화 중인 분만 '오래전'으로 달랐다). 이유는 title로만.
 *   ② 상대 프로필 모달의 '친구 코드 초대' → '내 친구 코드 복사'
 *      하는 일을 버튼 글자·aria-label·title·아래 한 줄에 적고, 복사 위임을 시트 안에도 묶는다.
 *   ③ '편지지로 요청 보내기' 시트의 중복 60자 한마디 입력칸 정리
 *      프로필에서 적은 한마디는 봉투에 그대로 담고(fromProfile) 입력칸을 한 번 더 두지 않는다.
 *      '이번만 편지지 없이 바로 보내기'는 전역 편지지 설정을 끄지 않는 1회성 발송이다.
 *   ④ 커뮤니티 '경기 후기'·'용품' 작성 틀 + 피드 거르기 '전체' pressed 유지
 *      작성 분류를 바꿔도 거르기 칩의 is-on·aria-pressed 를 현재 거르기 상태에서 다시 맞춘다.
 *
 *   실행: node test/run.js
 * ============================================================ */
(function (root) {
  'use strict';
  var BM = root.BM;
  var U = BM.util, D = BM.domain;
  var t = BM.test, test = t.test, eq = t.eq, ok = t.ok, includes = t.includes, excludes = t.excludes;
  var M = BM.views.matching, C = BM.views.community;

  var hasNode = false;
  try { hasNode = typeof require === 'function' && typeof root.__REPO_ROOT__ === 'string'; } catch (e) { hasNode = false; }
  function readRoot(file) {
    var fs = require('fs'), path = require('path');
    return fs.readFileSync(path.join(root.__REPO_ROOT__, file), 'utf8');
  }
  function countOf(text, needle) { return String(text).split(needle).length - 1; }

  var DAY = 24 * 60 * 60 * 1000;
  var ME = 'u_1223_me';
  function ago(days, h) {
    var d = new Date(Date.now() - days * DAY);
    return U.ymd(d) + ' ' + U.pad2(h || 10) + ':00:00';
  }

  /* ---------- 상태 만들기 ---------- */
  function person(key, nick, agoDays, extra) {
    var rows = [
      D.toRow({ id: 'p_' + key, type: '프로필', createdAt: ago(agoDays, 9), userKey: key, nick: nick,
        level: 'C조', discipline: '복식', theme: { theme: 'th_def', avatar: '🏸' } }),
      D.toRow({ id: 'mp_' + key, type: '매칭프로필', createdAt: ago(agoDays, 10), userKey: key, nick: nick,
        payload: { region: '경기', level: 'C조', discipline: '복식', club: '나래울',
          availability: '주말', experience: '1~2년', bio: '같이 쳐요', avatar: '🏸', gender: '남성' } })
    ];
    return rows.concat(extra || []);
  }

  function baseRows() {
    var rows = [];
    rows.push(D.toRow({ id: 'p_me', type: '프로필', createdAt: ago(40, 9), userKey: ME, nick: '조환비',
      level: 'C조', discipline: '복식', theme: { theme: 'th_def', avatar: '🦋' } }));
    rows.push(D.toRow({ id: 'mp_me', type: '매칭프로필', createdAt: ago(1, 10), userKey: ME, nick: '조환비',
      payload: { region: '경기', level: 'C조', discipline: '복식', club: '나래울', availability: '주말',
        experience: '1~2년', bio: '주말 저녁', avatar: '🦋', gender: '남성' } }));
    /* 오래전이지만 친구라 기본 추천에 남는 사람 */
    person('u1223_bus', '셔틀버스', 35, [
      D.toRow({ id: 'fr_bus', type: '친구수락', createdAt: ago(30, 9), userKey: ME, target: 'u1223_bus', nick: '조환비' })
    ]).forEach(function (r) { rows.push(r); });
    /* 오래전이지만 1:1 대화방이 있어 남는 사람 */
    person('u1223_net', '네트앞여우', 40, [
      D.toRow({ id: 'c_net', type: '매칭채팅', createdAt: ago(22, 19), userKey: 'u1223_net', target: ME,
        team: 'room_net', nick: '네트앞여우', text: '다음에 또 쳐요!' })
    ]).forEach(function (r) { rows.push(r); });
    /* 관계없이 오래 쉬는 사람 — 전체 선수 보기에서만 보임 */
    person('u1223_kok', '콕집사', 50).forEach(function (r) { rows.push(r); });
    /* 최근 활동한 사람 */
    person('u1223_drive', '드라이브요정', 1).forEach(function (r) { rows.push(r); });
    return rows;
  }

  function matchState(uiPatch) {
    var rows = baseRows();
    var st = {
      ready: true, mode: 'local', rows: rows,
      me: { key: ME, nick: '조환비', level: 'C조', discipline: '복식', region: '경기', club: '나래울',
        theme: { theme: 'th_def', avatar: '🦋' } },
      data: BM.store.derive(rows, ME),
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

  function profileOf(st, key) {
    return (st.data.matchProfiles || []).filter(function (p) { return p.userKey === key; })[0];
  }

  function commState(uiPatch) {
    var rows = [];
    var st = {
      ready: true, mode: 'local', rows: rows,
      me: { key: ME, nick: '조환비', level: 'C조', theme: { avatar: '🦋' } },
      data: BM.store.derive(rows, ME),
      ui: {
        tab: 'community', composer: '', composerTopic: '자유',
        composerMeet: { when: '', place: '', cap: '', fee: '', level: '' }, composerGym: {}, composerBolt: {}
      },
      drafts: { log: { date: '' } }, stats: {}
    };
    Object.keys(uiPatch || {}).forEach(function (k) { st.ui[k] = uiPatch[k]; });
    return st;
  }

  /* =========================================================
   * ① 1:1 매칭 비활동 배지 — '휴식 중' 한 가지 용어
   * ========================================================= */
  test("12-23 저녁 ① 배지: 기본 추천에서도 전체 선수 보기에서도 '휴식 중' 하나로 적는다", function () {
    var st = matchState();
    var html = M.resultsHtml(st);
    var bus = M.playerCard(profileOf(st, 'u1223_bus'), st);
    var net = M.playerCard(profileOf(st, 'u1223_net'), st);
    includes(bus, '>휴식 중</span>', '친구 카드: 휴식 중');
    includes(net, '>휴식 중</span>', '대화 중 상대 카드: 휴식 중');
    includes(bus, 'pill--rest', '친구 카드도 같은 배지 클래스');
    includes(net, 'pill--rest', '대화 중 상대도 같은 배지 클래스');
    excludes(bus, '>오래전</span>', '친구 카드에 오래전 없음');
    excludes(net, '>오래전</span>', '대화 중 상대에 오래전 없음');
    eq(countOf(html, 'pill--quiet'), 0, '기본 추천에 옛 배지 클래스 없음');
    /* 왜 목록에 남았는지는 말풍선(title)으로 */
    includes(bus, '14일 넘게 새 활동이 없지만 친구·대화 중이라 함께 보여요', '남은 이유 말풍선');
    /* 전체 선수 보기에서도 같은 글자 */
    var all = M.resultsHtml(matchState({ matchShowRest: true }));
    includes(all, '>휴식 중</span>', '전체 보기: 휴식 중');
    eq(countOf(all, '>오래전</span>'), 0, '전체 보기에 오래전 없음');
    includes(all, '최근 14일 넘게 새 활동이 없어요', '전체 보기 말풍선');
  });

  test("12-23 저녁 ① 배지: 프로필 모달도 같은 '휴식 중' 배지이고 공통 라벨을 읽는다", function () {
    var st = matchState();
    var body = M.profileBody(st, profileOf(st, 'u1223_kok'));
    includes(body, '>휴식 중</span>', '프로필 모달 배지');
    includes(body, 'pill--rest', '프로필 모달 배지 클래스');
    excludes(body, '>오래전</span>', '프로필 모달에 오래전 없음');
    eq(BM.labels.status.rest, '휴식 중', '공통 라벨의 휴식 중');
    includes(BM.labels.keptNote, '활동이 오래돼도', '함께 보여 주는 안내 문구');
    excludes(BM.labels.keptNote, '오래전', '안내 문구에 옛 배지 이름 없음');
    if (hasNode) {
      var src = readRoot('js/views/matching.js');
      includes(src, "var title = keptReason ? LB.quietTitle(D.INACTIVE_HIDE_DAYS) : LB.restTitle(D.INACTIVE_HIDE_DAYS);", '이유 말풍선은 공통 라벨');
      includes(src, "LB.status.rest + '</span>'", '배지 글자는 공통 라벨 rest 하나');
      excludes(src, 'LB.status.quiet', '배지에 옛 라벨 quiet 를 쓰지 않는다');
    }
  });

  /* =========================================================
   * ② 프로필 모달 친구 코드 버튼 — '내 친구 코드 복사'
   * ========================================================= */
  test('12-23 저녁 ② 친구 코드: 버튼 글자·설명이 하는 일을 그대로 말한다', function () {
    var st = matchState({ matchShowRest: true });
    var body = M.profileBody(st, profileOf(st, 'u1223_kok'));
    includes(body, '>내 친구 코드 복사</button>', '버튼 글자');
    excludes(body, '>친구 코드 초대</button>', '모호하던 옛 버튼 글자 없음');
    includes(body, 'data-code-copy=', '복사할 내 코드가 붙어 있다');
    includes(body, 'aria-label="내 친구 코드 복사', '화면 낭독기 이름');
    includes(body, 'data-invite-hint', '아래 설명 한 줄');
    includes(body, '복사한 코드를 콕집사님에게 보내면 서로 친구로 연결돼요', '누구에게 무엇을 하는지');
    excludes(body, '내 프로필이에요. 친구·채팅 버튼은 다른 사람 프로필에서 보여요. 친구 코드 초대', '다른 사람 프로필에만 붙는다');
    if (hasNode) {
      var src = readRoot('js/views/matching.js');
      includes(src, 'friends.bindCopy(wrap)', '시트(body에 붙음) 안에서도 복사 위임');
      includes(src, '내 친구 코드 복사</button>', '버튼 글자');
    }
  });

  /* =========================================================
   * ③ 편지지로 요청 보내기 — 중복 입력칸 정리 · 1회성 바로 보내기
   * ========================================================= */
  test('12-23 저녁 ③ 편지지: 프로필에서 온 경우 60자 입력칸을 한 번 더 두지 않는다', function () {
    var st = matchState();
    var p = profileOf(st, 'u1223_kok');
    var note = '토요일 오전 어떠세요?';
    var prof = M.profileBody(st, p);
    includes(prof, '한마디 남기기', '프로필에 한마디 입력칸');
    includes(prof, 'data-note-count', '프로필 글자 수 안내');

    var fromProf = M.letterComposeBody(st, p, note, { fromProfile: true });
    includes(fromProf, 'data-env', '봉투 미리보기');
    includes(fromProf, note, '적어 둔 한마디가 봉투에 그대로');
    excludes(fromProf, '<input', '입력칸 없음');
    excludes(fromProf, 'data-note-count', '글자 수 칸 없음');
    includes(fromProf, 'data-env-from', '프로필에서 온 한마디 안내');
    includes(fromProf, 'data-letter-editnote', '한마디 고치기');
    includes(fromProf, 'data-letter-send="' + p.userKey + '"', '편지 보내기');
    includes(fromProf, '이번만 편지지 없이 바로 보내기', '1회성 바로 보내기');
    excludes(fromProf, '편지지 형식 끄기', '전역 설정을 끄는 문구 없음');

    /* 라켓 구경처럼 적을 칸이 없던 곳에서 열 때는 여전히 여기서 한마디를 적는다 */
    var peek = M.letterComposeBody(st, p, '', {});
    includes(peek, 'data-note', '다른 경로에서는 한마디 입력칸 유지');
    includes(peek, 'data-note-count', '글자 수 안내 유지');

    /* 60자를 넘으면 두 길 모두 잠긴다 */
    var s61 = new Array(62).join('가');
    var long = M.letterComposeBody(st, p, s61, { fromProfile: true });
    ok(/data-letter-send="[^"]*"[^>]* disabled/.test(long), '편지 보내기 잠금');
    ok(/data-letter-off="[^"]*"[^>]* disabled/.test(long), '이번만 바로 보내기도 잠금');
  });

  test('12-23 저녁 ③ 편지지: 바로 보내기는 전역 편지지 설정을 끄지 않는다', function () {
    var st = matchState();
    var p = profileOf(st, 'u1223_kok');
    var fromProf = M.letterComposeBody(st, p, '한마디', { fromProfile: true });
    includes(fromProf, 'data-letter-offhint', '설정은 그대로라는 한 줄');
    includes(fromProf, '편지지 형식 설정은 그대로 두고', '안내 문구');
    if (hasNode) {
      var src = readRoot('js/views/matching.js');
      excludes(src, "ctx.actions.setPref('letter', false)", '전역 설정을 끄지 않는다');
      includes(src, 'oneOff: true', '1회성 발송 표시');
      includes(src, "openLetterCompose(ctx, p, { fromProfile: true })", '프로필에서 편지지로 갈 때 표시');
      includes(src, "data-letter-offhint", '한 줄 안내');
    }
  });

  /* =========================================================
   * ④ 커뮤니티 — 경기 후기·용품 작성 틀 · 피드 거르기 '전체' pressed 유지
   * ========================================================= */
  test('12-23 저녁 ④ 커뮤니티: 경기 후기·용품을 고르면 짧은 작성 틀이 뜬다', function () {
    var rev = C.render(commState({ composerTopic: '후기' }));
    includes(rev, 'data-topicguide="후기"', '후기 작성 틀');
    includes(rev, '경기 후기 틀', '후기 틀 제목');
    includes(rev, '결과</b> 승·패', '결과 항목');
    includes(rev, '점수</b> 21:18', '점수 예시');
    includes(rev, '예: 오늘 C조 21:18 승', '예시 한 줄');
    var gear = C.render(commState({ composerTopic: '용품' }));
    includes(gear, 'data-topicguide="용품"', '용품 작성 틀');
    includes(gear, '종류</b> 라켓·스트링·그립', '용품 종류');
    includes(gear, '스펙</b> 무게·장력', '용품 스펙');
    var free = C.render(commState({ composerTopic: '자유' }));
    excludes(free, 'data-topicguide="', '자유에는 작성 틀 없음');
    if (hasNode) {
      var src = readRoot('js/views/community.js');
      includes(src, 'function topicGuide(picked)', '작성 틀 함수');
      includes(src, 'paintTopicGuide(root, tag)', '분류를 바꿀 때 바로 반영');
      includes(src, 'paintTopicGuide(root, pickTag)', '다시 그릴 때도 반영');
    }
  });

  test('12-23 저녁 ④ 커뮤니티: 작성 분류를 바꿔도 피드 거르기 전체의 pressed 표시가 남는다', function () {
    var html = C.render(commState({ composerTopic: '후기' }));
    includes(html, 'class="chip chip--sm chip--all is-on" data-topicfilter="전체" aria-pressed="true"', '전체 칩이 눌린 채');
    eq(countOf(html, 'data-topicfilter="전체"'), 1, '전체 칩 하나');
    if (hasNode) {
      var src = readRoot('js/views/community.js');
      excludes(src, 'var group = pick.parentNode;', '다시 그려져 떨어져 나간 노드의 parentNode 에 기대지 않는다');
      includes(src, "var pickHost0 = pick.closest('[data-topics]');", '다시 그리기 전에 묶음을 찾아 둔다');
      includes(src, "var filterNow = root.querySelector('[data-topicfilterbar]');", '거르기 칩 묶음을 찾는다');
      includes(src, "syncPressedChips(filterNow, 'data-topicfilter', topicFilter);", '현재 거르기 상태에서 다시 맞춘다');
      var css = readRoot('styles.css');
      includes(css, '.topicguide {', '작성 틀 스타일');
      includes(css, '.pp__invitehint {', '친구 코드 설명 스타일');
      includes(css, '.env__from {', '한마디 안내 스타일');
    }
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
