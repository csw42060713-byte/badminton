/* ============================================================
 * test/ux1227-1800.test.js — 2026-12-27 18:00 동호인 사용성 점검 3건 (로컬 미리보기)
 *
 *   ① 대화 목록 내 종료된 게스트 모집 단체방 표시
 *      · 연결된 모집 글이 일시가 지난 '종료' 상태면 1:1 채팅 서랍과 1:1 매칭 '대화' 탭
 *        모두에서 '종료' 배지(.chatend) · 무채색 톤(.dmroom--ended · .room--ended)으로 구분.
 *      · 대화가 없는 종료 방은 '대화를 시작해 보세요' 대신 '종료된 모집 방이에요'로 안내.
 *      · 진행 중(예정) 모집 단체방과 대화가 오간 종료 방의 미리보기는 그대로입니다.
 *
 *   ② 코치 피드백 대화방 배지 구분 (매칭 → 코치)
 *      · 코치·멘토와 1:1 매칭이 성사돼 일반 매칭 방(kind 'match')으로 열렸더라도,
 *        일지 피드백 요청('코치님, … 일지 … 피드백 …')이 오갔거나 코치피드백 기록이 있으면
 *        대화 목록 배지를 '매칭' 대신 '코치'(pill--ok)로 보여 줍니다.
 *      · 방을 열면 같은 기준으로 '코치 피드백' 헤더·안내가 붙습니다(data-coach-room).
 *      · 그냥 매칭으로 친 코치와의 잡담 방, 일반 매칭 방은 '매칭' 그대로입니다.
 *
 *   ③ 1:1 매칭 '찾기' 탭 '대화 중' 안내 3중 중복 정리
 *      · 상단 안내에서 '친구·대화 중인 분은 활동이 오래돼도 함께 보여요' 문장은
 *        바로 아래 '친구 · 대화 중인 분' 구역 제목·설명과 겹치므로 덜어 냅니다.
 *      · 그 묶음 안 카드에서는 '대화 중' 이유 배지를 빼고 '휴식 중'만 남깁니다.
 *      · '전체 선수 보기'·조건 검색 결과·프로필 모달의 '대화 중' 배지와
 *        묶음 밖 '받은 요청' 등 다른 이유 배지는 그대로입니다(정보 손실 없음).
 *
 *   실행: node test/run.js
 * ============================================================ */
(function (root) {
  'use strict';
  var BM = root.BM;
  var U = BM.util, D = BM.domain;
  var t = BM.test, test = t.test, eq = t.eq, ok = t.ok, includes = t.includes, excludes = t.excludes;
  var M = BM.views.matching, C = BM.views.chat;

  var hasNode = false;
  try { hasNode = typeof require === 'function' && typeof root.__REPO_ROOT__ === 'string'; } catch (e) { hasNode = false; }
  function readRoot(file) {
    var fs = require('fs'), path = require('path');
    return fs.readFileSync(path.join(root.__REPO_ROOT__, file), 'utf8');
  }
  function countOf(text, needle) { return String(text || '').split(needle).length - 1; }
  function visibleText(html) {
    return String(html || '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
  }

  var DAY = 24 * 60 * 60 * 1000;
  var ME = 'u_1800_me';

  function ago(days, h) {
    var d = new Date(Date.now() - days * DAY);
    return U.ymd(d) + ' ' + U.pad2(h || 10) + ':00:00';
  }
  function dayYmd(offset) { return U.ymd(new Date(Date.now() + offset * DAY)); }
  function whenStr(offset, hh) {
    var d = new Date(Date.now() + offset * DAY);
    var wd = ['일', '월', '화', '수', '목', '금', '토'][d.getDay()];
    return (d.getMonth() + 1) + '/' + d.getDate() + '(' + wd + ') ' + (hh || '19:00') + '~21:00';
  }

  function liAt(html, roomId) {
    var marker = html.indexOf('data-open-chat="' + roomId + '"') >= 0
      ? 'data-open-chat="' + roomId + '"' : 'data-thread="' + roomId + '"';
    var at = html.indexOf(marker);
    if (at < 0) return '';
    var start = html.lastIndexOf('<li', at);
    var end = html.indexOf('</li>', at);
    return html.slice(start < 0 ? at : start, end < 0 ? at + 2500 : end + 5);
  }
  function cardOf(html, key) {
    var start = String(html).indexOf('data-player="' + key + '"');
    if (start < 0) return '';
    var open = String(html).lastIndexOf('<article', start);
    var end = String(html).indexOf('</article>', start);
    return String(html).slice(open < 0 ? start : open, end < 0 ? undefined : end + 10);
  }

  function stateOf(rows, uiPatch) {
    var all = rows.map(function (r) { return r.type ? D.toRow(r) : r; });
    var st = {
      ready: true, mode: 'local', rows: all,
      me: { key: ME, nick: '조환비', level: 'C조', discipline: '복식', region: '경기', club: '나래울 배드민턴장',
        theme: { theme: 'th_def', avatar: '🦋' } },
      data: BM.store.derive(all, ME),
      drafts: { log: {} }, prefs: D.normalizePrefs({}),
      inbox: { messages: [], requests: [], friendRequests: [], total: 0, at: '' },
      ui: { tab: 'matching', matchTab: 'chat', matchFilterOpen: '',
        matchFilter: { level: '', gender: '', region: '', discipline: '', query: '' },
        matchStarted: false, matchSort: 'score', matchShowRest: false,
        chatRoom: null, chatOther: '', chatOpen: false, chatDraft: '', chatCoach: '' },
      analysis: null, queue: [], locks: {}, syncState: 'idle', syncError: null, lastSync: '',
      stats: { writes: 0, blocked: 0, failed: 0 }
    };
    Object.keys(uiPatch || {}).forEach(function (k) { st.ui[k] = uiPatch[k]; });
    return st;
  }

  function meProfile() {
    return { id: 'pf_me_1800', type: '프로필', createdAt: ago(40, 9), userKey: ME, nick: '조환비',
      level: 'C조', discipline: '복식', theme: { theme: 'th_def', avatar: '🦋' } };
  }
  function personRows(key, nick, agoDays, extra) {
    var rows = [
      { id: 'p_' + key, type: '프로필', createdAt: ago(agoDays, 9), userKey: key, nick: nick,
        level: 'C조', discipline: '복식', theme: { theme: 'th_def', avatar: '🏸' } },
      { id: 'mp_' + key, type: '매칭프로필', createdAt: ago(agoDays, 10), userKey: key, nick: nick,
        payload: { region: '경기', level: 'C조', discipline: '복식', club: '나래울',
          availability: '주말', experience: '1~2년', bio: '같이 쳐요', avatar: '🏸', gender: '남성' } }
    ];
    return rows.concat(extra || []);
  }

  /* =========================================================
   * ① 대화 목록 — 종료된 게스트 모집 단체방
   * ========================================================= */
  function groupRows() {
    var rows = [meProfile()];
    /* 종료된 모집(3일 전) — 내가 수락된 게스트, 대화는 아직 없음 */
    rows.push({ id: 'post_1800_ended', type: '소셜', createdAt: ago(8, 10), date: dayYmd(-8),
      userKey: 'u_1800_host', nick: '셔틀버스', topic: '게스트 모집', text: '목요일 저녁 게스트 한 분 모셔요',
      plan: { topic: '게스트 모집', meet: { when: whenStr(-3, '19:00'), place: '나래울 배드민턴장', cap: '4', level: 'C조', fee: '' } } });
    rows.push({ id: 'gs_1800_apply', type: '게스트신청', createdAt: ago(7, 10), date: dayYmd(-7),
      userKey: ME, target: 'u_1800_host', team: 'post_1800_ended', nick: '조환비', payload: { kind: '신청', note: '' } });
    rows.push({ id: 'gs_1800_accept', type: '게스트신청', createdAt: ago(7, 11), date: dayYmd(-7),
      userKey: 'u_1800_host', target: ME, team: 'post_1800_ended', nick: '셔틀버스', payload: { kind: '수락', app: 'gs_1800_apply', nick: '조환비' } });
    /* 진행 중(4일 뒤) 모집 — 같은 사람이 연 예정 모집, 대화 없음 */
    rows.push({ id: 'post_1800_live', type: '소셜', createdAt: ago(1, 10), date: dayYmd(-1),
      userKey: 'u_1800_host', nick: '셔틀버스', topic: '게스트 모집', text: '주말 게스트 구해요',
      plan: { topic: '게스트 모집', meet: { when: whenStr(4, '19:00'), place: '나래울 배드민턴장', cap: '4', level: 'C조', fee: '' } } });
    rows.push({ id: 'gs_1800_apply2', type: '게스트신청', createdAt: ago(1, 12), date: dayYmd(-1),
      userKey: ME, target: 'u_1800_host', team: 'post_1800_live', nick: '조환비', payload: { kind: '신청', note: '' } });
    rows.push({ id: 'gs_1800_accept2', type: '게스트신청', createdAt: ago(1, 13), date: dayYmd(-1),
      userKey: 'u_1800_host', target: ME, team: 'post_1800_live', nick: '셔틀버스', payload: { kind: '수락', app: 'gs_1800_apply2', nick: '조환비' } });
    /* 종료된 모집인데 대화가 오간 방(미리보기 유지 확인) — 남이 연 모집, 내가 게스트 */
    rows.push({ id: 'post_1800_talk', type: '소셜', createdAt: ago(10, 10), date: dayYmd(-10),
      userKey: 'u_1800_host2', nick: '콕집사', topic: '게스트 모집', text: '지난주 모집',
      plan: { topic: '게스트 모집', meet: { when: whenStr(-5, '19:00'), place: '나래울 배드민턴장', cap: '4', level: 'C조', fee: '' } } });
    rows.push({ id: 'gs_1800_apply3', type: '게스트신청', createdAt: ago(9, 10), date: dayYmd(-9),
      userKey: ME, target: 'u_1800_host2', team: 'post_1800_talk', nick: '조환비', payload: { kind: '신청', note: '' } });
    rows.push({ id: 'gs_1800_accept3', type: '게스트신청', createdAt: ago(9, 11), date: dayYmd(-9),
      userKey: 'u_1800_host2', target: ME, team: 'post_1800_talk', nick: '콕집사', payload: { kind: '수락', app: 'gs_1800_apply3', nick: '조환비' } });
    rows.push({ id: 'msg_1800_talk', type: '매칭채팅', createdAt: ago(5, 20), nick: '콕집사',
      userKey: 'u_1800_host2', target: '', team: 'post_1800_talk', text: '어제 너무 즐거웠어요! 다음에 또 봐요' });
    return rows;
  }

  test('12-27 ① 종료된 모집 단체방: 연결된 모집 상태(ended)를 대화방 데이터가 함께 담는다', function () {
    var st = stateOf(groupRows());
    var ended = st.data.threads.filter(function (x) { return x.roomId === 'post_1800_ended'; })[0];
    var live = st.data.threads.filter(function (x) { return x.roomId === 'post_1800_live'; })[0];
    ok(ended && live, '두 단체방이 목록에 있다');
    eq(ended.kind, 'group', '단체방 유지');
    eq(ended.ended, true, '지난 모집 방은 종료');
    eq(live.ended, false, '예정 모집 방은 종료 아님');
    eq(D.MEET.endedLabel, '종료', '종료 라벨');
  });

  test('12-27 ① 채팅 서랍: 종료된 모집 단체방은 종료 배지·무채색 톤·종료 안내로 구분된다', function () {
    var st = stateOf(groupRows());
    var html = C.listHtml(st);
    var ended = liAt(html, 'post_1800_ended');
    ok(ended, '종료된 단체방 행');
    includes(ended, 'dmroom--group', '단체방 행');
    includes(ended, 'dmroom--ended', '종료 톤 클래스');
    includes(ended, 'dmroom__group">단체<', '단체 배지 유지');
    includes(ended, 'pill pill--ended chatend', '종료 배지');
    includes(ended, '>종료<', '종료 글자');
    includes(ended, 'title="종료된 모집 방이에요 · 대화 내역만 볼 수 있어요"', '행 말풍선');
    includes(ended, '종료된 모집 방이에요', '대화 없을 때 안내');
    excludes(ended, '대화를 시작해 보세요', '끝난 방에 대화 시작을 권하지 않는다');
    eq(countOf(ended, 'chatend'), 1, '종료 배지는 한 번');

    var live = liAt(html, 'post_1800_live');
    ok(live, '예정 모집 단체방 행');
    excludes(live, 'dmroom--ended', '예정 모집은 종료 톤 아님');
    excludes(live, 'chatend', '예정 모집은 종료 배지 없음');
    includes(live, '대화를 시작해 보세요', '예정 모집은 대화 시작 안내 그대로');

    var talk = liAt(html, 'post_1800_talk');
    ok(talk, '대화가 오간 종료 단체방 행');
    includes(talk, 'dmroom--ended', '종료 톤');
    includes(talk, '>종료<', '종료 배지');
    includes(talk, '콕집사: 어제 너무 즐거웠어요', '마지막 대화 미리보기는 그대로');
  });

  test('12-27 ① 1:1 매칭 대화 탭: 서랍과 같은 종료 배지·톤·안내를 보여 준다', function () {
    var st = stateOf(groupRows(), { matchTab: 'chat' });
    var html = M.render(st);
    var ended = liAt(html, 'post_1800_ended');
    ok(ended, '매칭 대화 탭의 종료된 단체방 행');
    includes(ended, 'room--ended', '종료 톤 클래스');
    includes(ended, 'dmroom__group">단체<', '단체 배지');
    includes(ended, 'pill pill--ended chatend', '종료 배지');
    includes(ended, '종료된 모집 방이에요', '종료 안내');
    includes(ended, 'title="종료된 모집 방이에요 · 대화 내역만 볼 수 있어요"', '행 말풍선');
    excludes(ended, '대화를 시작해 보세요', '대화 시작 안내 없음');

    var live = liAt(html, 'post_1800_live');
    excludes(live, 'room--ended', '예정 모집은 종료 톤 아님');
    excludes(live, 'chatend', '예정 모집은 종료 배지 없음');
    includes(live, '대화를 시작해 보세요', '예정 모집 안내 유지');

    var drawer = liAt(C.listHtml(st), 'post_1800_ended');
    includes(drawer, 'dmroom--ended', '서랍과 같은 기준');
    eq(countOf(html, 'chatend'), 2, '종료된 두 단체방에만 배지');
  });

  test('12-27 ① 보호: 종료 톤·종료 배지 스타일과 두 목록의 같은 규칙', function () {
    if (!hasNode) return;
    var css = readRoot('styles.css');
    includes(css, '.pill--ended.chatend', '종료 배지 스타일');
    includes(css, '.dmroom--ended .dmroom__top strong', '서랍 종료 톤');
    includes(css, '.room--ended .room__mid strong', '매칭 대화 탭 종료 톤');
    includes(css, '.dmroom--ended .dmgroupav', '종료 방 아이콘 무채색');
    var chat = readRoot('js/views/chat.js');
    includes(chat, 'D.MEET.endedLabel', '종료 라벨은 공통 이름표');
    includes(chat, 'endedGroup ? \' dmroom--ended\' : \'\'', '서랍 클래스');
    var match = readRoot('js/views/matching.js');
    includes(match, '(endedGroup ? \' room--ended\' : \'\')', '매칭 대화 탭 클래스');
  });

  /* =========================================================
   * ② 코치 피드백 대화방 배지 — 매칭 대신 코치
   * ========================================================= */
  var COACH = 'u_1800_net';
  var COACH2 = 'u_1800_owl';
  function coachRows() {
    var rows = [meProfile()];
    /* 승인된 코치(멘토) — 이 사람과 1:1 매칭이 성사돼 일반 매칭 방이 됨 */
    rows.push({ id: 'p_' + COACH, type: '프로필', createdAt: ago(30, 9), userKey: COACH, nick: '네트앞여우',
      level: '선수부', discipline: '혼합복식', theme: { theme: 'th_def', avatar: '🦉' } });
    rows.push({ id: 'mentor_1800_net', type: '멘토신청', createdAt: ago(25, 9), date: dayYmd(-25), nick: '네트앞여우',
      userKey: COACH, target: D.ADMIN_TARGET, status: '승인',
      payload: { type: '체육관 코치', affiliation: '나래울 배드민턴장', status: '승인', level: '선수부', discipline: '혼합복식' } });
    rows.push({ id: 'mt_1800_coach', type: '매칭신청', createdAt: ago(5, 11), date: dayYmd(-5), nick: '조환비',
      userKey: ME, target: COACH, status: '수락', payload: { status: '수락' } });
    rows.push({ id: 'msg_1800_ask', type: '매칭채팅', createdAt: ago(4, 20), nick: '조환비',
      userKey: ME, target: COACH, team: 'mt_1800_coach',
      text: '코치님, 12/9 일지(약점 리시브 · 아픈 곳 어깨) 보고 한 줄 피드백 부탁드려요.' });

    /* 승인된 코치와 매칭으로 엮였지만 피드백 문맥이 없는 잡담 방 */
    rows.push({ id: 'p_' + COACH2, type: '프로필', createdAt: ago(30, 9), userKey: COACH2, nick: '코트부엉이',
      level: 'A조', discipline: '복식', theme: { theme: 'th_def', avatar: '🦅' } });
    rows.push({ id: 'mentor_1800_owl', type: '멘토신청', createdAt: ago(25, 9), date: dayYmd(-25), nick: '코트부엉이',
      userKey: COACH2, target: D.ADMIN_TARGET, status: '승인', payload: { type: '동호인 멘토', status: '승인' } });
    rows.push({ id: 'mt_1800_casual', type: '매칭신청', createdAt: ago(6, 11), date: dayYmd(-6), nick: '조환비',
      userKey: ME, target: COACH2, status: '수락', payload: { status: '수락' } });
    rows.push({ id: 'msg_1800_casual', type: '매칭채팅', createdAt: ago(3, 20), nick: '코트부엉이',
      userKey: COACH2, target: ME, team: 'mt_1800_casual', text: '토요일 9시 나래울에서 봐요!' });

    /* 코치 방 ID 규칙(coach_…)으로 열린 방 — 원래부터 kind 'coach' */
    rows.push({ id: 'p_1800_other', type: '프로필', createdAt: ago(30, 9), userKey: 'u_1800_plain', nick: '셔틀버스',
      level: 'C조', discipline: '복식', theme: { theme: 'th_def', avatar: '🦊' } });
    rows.push({ id: 'mt_1800_plain', type: '매칭신청', createdAt: ago(6, 11), date: dayYmd(-6), nick: '셔틀버스',
      userKey: 'u_1800_plain', target: ME, status: '수락', payload: { status: '수락' } });
    rows.push({ id: 'msg_1800_plain', type: '매칭채팅', createdAt: ago(3, 21), nick: '셔틀버스',
      userKey: 'u_1800_plain', target: ME, team: 'mt_1800_plain', text: '주말에 같이 쳐요' });
    return rows;
  }

  test('12-27 ② 데이터: 매칭 방으로 열린 코치 피드백 방만 코치 대화방으로 알아본다', function () {
    var st = stateOf(coachRows());
    function th(id) { return st.data.threads.filter(function (x) { return x.roomId === id; })[0]; }
    var c = th('mt_1800_coach'), casual = th('mt_1800_casual'), plain = th('mt_1800_plain');
    ok(c && casual && plain, '세 방이 목록에 있다');
    eq(c.kind, 'match', '코치 방도 데이터 kind 는 매칭 그대로(방 재사용 규칙 보존)');
    eq(D.isCoachThread(st.data.idx, c, ME), true, '피드백 요청이 오간 코치 매칭 방');
    eq(D.isCoachThread(st.data.idx, casual, ME), false, '코치와의 일반 잡담 매칭 방');
    eq(D.isCoachThread(st.data.idx, plain, ME), false, '일반 매칭 방');
    eq(D.isCoachAskText('코치님, 12/9 일지(약점 리시브) 보고 한 줄 피드백 부탁드려요.'), true, '피드백 요청 문구');
    eq(D.isCoachAskText('토요일 9시 나래울에서 봐요!'), false, '일반 대화 문구');
    ok(D.isCoachPerson(st.data.idx, COACH), '승인된 코치');
    ok(!D.isCoachPerson(st.data.idx, 'u_1800_plain'), '일반 회원은 코치 아님');
  });

  test('12-27 ② 채팅 서랍: 코치 피드백 방은 매칭 대신 코치 배지로 구분한다', function () {
    var st = stateOf(coachRows());
    var html = C.listHtml(st);
    var coachLi = liAt(html, 'mt_1800_coach');
    ok(coachLi, '코치 피드백 방 행');
    includes(coachLi, 'pill pill--ok">코치<', '코치 배지');
    excludes(coachLi, 'pill--ghost">매칭<', '매칭 배지 없음');
    includes(coachLi, '나: 코치님, 12/9 일지(약점 리시브 · 아픈 곳 어깨)', '피드백 요청 미리보기 유지');

    var casualLi = liAt(html, 'mt_1800_casual');
    includes(casualLi, 'pill pill--ghost">매칭<', '코치와의 잡담 방은 매칭 그대로');
    excludes(casualLi, '>코치<', '잡담 방에는 코치 배지 없음');

    var plainLi = liAt(html, 'mt_1800_plain');
    includes(plainLi, 'pill pill--ghost">매칭<', '일반 매칭 방은 매칭 그대로');
    excludes(plainLi, '>코치<', '일반 매칭 방에는 코치 배지 없음');
    eq(countOf(html, '>코치<'), 1, '코치 배지는 코치 피드백 방 하나에만');
  });

  test('12-27 ② 1:1 매칭 대화 탭: 서랍과 같은 코치 배지 규칙을 쓴다', function () {
    var st = stateOf(coachRows(), { matchTab: 'chat' });
    var html = M.render(st);
    var coachLi = liAt(html, 'mt_1800_coach');
    ok(coachLi, '매칭 대화 탭 코치 피드백 방');
    includes(coachLi, 'pill pill--ok">코치<', '코치 배지');
    excludes(coachLi, 'pill--ghost">매칭<', '매칭 배지 없음');
    includes(liAt(html, 'mt_1800_casual'), 'pill pill--ghost">매칭<', '잡담 방은 매칭');
    includes(liAt(html, 'mt_1800_plain'), 'pill pill--ghost">매칭<', '일반 방은 매칭');
    eq(countOf(html, '>코치<'), 1, '코치 배지 한 곳');
    includes(html, ':c', '목록 서명에 코치 여부 포함');
  });

  test('12-27 ② 코치 피드백 방을 열면 매칭 방이어도 코치 피드백 헤더·안내가 붙는다', function () {
    var st = stateOf(coachRows(), { chatRoom: 'mt_1800_coach', chatOther: COACH, chatOpen: true });
    var html = C.roomHtml(st);
    includes(html, 'data-coach-room="1"', '코치 피드백 방 표시');
    includes(html, '코치 피드백', '코치 피드백 이름');
    includes(html, 'data-coach-note', '헤더 아래 한 줄 안내');
    excludes(html, 'data-manner', '매칭 후기 카드 없음');
    excludes(html, 'presence--head', '매칭 활동 상태 없음');

    var casual = stateOf(coachRows(), { chatRoom: 'mt_1800_casual', chatOther: COACH2, chatOpen: true });
    excludes(C.roomHtml(casual), 'data-coach-room', '잡담 방은 코치 피드백 방 아님');
    var plain = stateOf(coachRows(), { chatRoom: 'mt_1800_plain', chatOther: 'u_1800_plain', chatOpen: true });
    excludes(C.roomHtml(plain), 'data-coach-room', '일반 매칭 방은 그대로');
  });

  test('12-27 ② 보호: 코치 방(coach_…)·코치피드백 기록·친구 방 기준', function () {
    var rows = coachRows();
    var rows2 = rows.concat([
      { id: 'msg_1800_coachroom', type: '매칭채팅', createdAt: ago(2, 20), nick: '조환비', userKey: ME, target: COACH,
        team: D.coachRoomId(ME, COACH), text: '코치님, 오늘 연습 기록도 봐 주세요' }
    ]);
    var st = stateOf(rows2);
    var room = st.data.threads.filter(function (x) { return x.roomId === D.coachRoomId(ME, COACH); })[0];
    ok(room, '코치 방 ID 방이 목록에 있다');
    eq(room.kind, 'coach', '코치 방 kind');
    eq(D.isCoachThread(st.data.idx, room, ME), true, '코치 방은 문맥 없이도 코치 대화방');
    var html = C.listHtml(st);
    includes(liAt(html, D.coachRoomId(ME, COACH)), 'pill pill--ok">코치<', '코치 방도 코치 배지(기존 그대로)');
    eq(countOf(html, '>코치<'), 2, '피드백 매칭 방 + 코치 방');

    /* 코치피드백 기록만 있는 매칭 방도 코치 대화방으로 */
    var rows3 = coachRows().concat([
      { id: 'fb_1800', type: '코치피드백', createdAt: ago(3, 21), date: dayYmd(-3), nick: '코트부엉이', userKey: COACH2,
        target: ME, payload: { feedback: '리시브 자세를 낮춰 보세요', rating: 4, drills: [] } }
    ]);
    var st3 = stateOf(rows3);
    var casual = st3.data.threads.filter(function (x) { return x.roomId === 'mt_1800_casual'; })[0];
    eq(D.isCoachThread(st3.data.idx, casual, ME), true, '코치피드백 기록이 있으면 코치 대화방');
  });

  /* =========================================================
   * ③ 1:1 매칭 찾기 탭 — '대화 중' 안내 3중 중복 정리
   * ========================================================= */
  function findRows(opts) {
    opts = opts || {};
    var rows = [meProfile()];
    personRows('u_1800_net', '네트앞여우', 40, [
      { id: 'c_1800_net', type: '매칭채팅', createdAt: ago(22, 19), userKey: 'u_1800_net', target: ME,
        team: 'room_1800_net', nick: '네트앞여우', text: '다음에 또 쳐요!' }
    ]).forEach(function (r) { rows.push(r); });
    personRows('u_1800_bus', '셔틀버스', 35, [
      { id: 'fr_1800_bus', type: '친구수락', createdAt: ago(30, 9), userKey: ME, target: 'u_1800_bus', nick: '조환비' }
    ]).forEach(function (r) { rows.push(r); });
    if (opts.fresh) {
      personRows('u_1800_fresh', '새벽러너', 1).forEach(function (r) { rows.push(r); });
    }
    if (opts.incoming) {
      personRows('u_1800_wait', '기다린다', 20, [
        { id: 'mr_1800_in', type: '매칭신청', createdAt: ago(16, 11), date: dayYmd(-16), nick: '기다린다',
          userKey: 'u_1800_wait', target: ME, status: '대기', payload: { note: '같이 쳐요' } }
      ]).forEach(function (r) { rows.push(r); });
    }
    return rows;
  }

  test('12-27 ③ 찾기 기본 추천: 같은 안내를 세 번 반복하지 않는다 (상단 + 구역 제목 + 카드 배지)', function () {
    var st = stateOf(findRows({ fresh: true }));
    var html = M.resultsHtml(st);
    var vis = visibleText(html);
    /* 1) 상단 안내: 최근 활동 기준만, '친구·대화 중인 분은…' 문장은 넣지 않는다 */
    includes(html, '최근 14일 안에 활동한 분들만 보여 드려요', '기준 안내 유지');
    excludes(html, '친구·대화 중인 분은 활동이 오래돼도 함께 보여요', '상단 안내에 묶음 설명 반복 없음');
    eq(countOf(vis, '활동이 오래돼도 함께 보여요'), 1, '함께 보여 주는 이유는 구역 제목 한 곳에서만');
    /* 2) 구역 제목·설명은 그대로 (정보 유지) */
    includes(html, 'data-rec-group="kept"', '묶음 제목');
    includes(html, '<b>친구 · 대화 중인 분</b>', '묶음 제목 글자');
    /* 3) 묶음 안 카드: '대화 중' 배지를 겹쳐 붙이지 않고 '휴식 중'만 */
    var net = cardOf(html, 'u_1800_net');
    var bus = cardOf(html, 'u_1800_bus');
    includes(net, '>휴식 중</span>', '대화 상대 휴식 중 배지');
    excludes(net, 'pill--keep', '대화 중 이유 배지 겹침 없음');
    excludes(net, '>대화 중</span>', '카드에 대화 중 배지 없음');
    includes(bus, '>휴식 중</span>', '친구 휴식 중 배지');
    includes(bus, 'pill--friend', '친구 배지 유지');
    eq(countOf(vis, '대화 중'), 1, '화면에 대화 중 글자는 구역 제목 한 번');
    ok(html.indexOf('data-rec-group="kept"') < html.indexOf('data-player="u_1800_net"'), '대화 상대는 묶음 안');
    ok(html.indexOf('data-player="u_1800_fresh"') < html.indexOf('data-rec-group="kept"'), '최근 활동 추천이 먼저');
  });

  test('12-27 ③ 찾기 기본 추천: 남은 추천이 모두 오래전 친구·대화 중이어도 상단은 기준만 짧게', function () {
    var st = stateOf(findRows({}));
    var html = M.resultsHtml(st);
    includes(html, 'data-rec-note="kept"', '추천 전용 안내');
    includes(html, '최근 14일 안에 새로 활동한 추천 선수는 없어요', '기준 안내');
    excludes(html, '친구·대화 중인 분은 활동이 오래돼도 함께 보여요', '상단 안내에 묶음 설명 반복 없음');
    includes(html, 'data-rec-group="kept"', '묶음 제목');
    excludes(html, 'pill--keep', '묶음 안 카드에 대화 중 배지 없음');
  });

  test('12-27 ③ 정보 보존: 전체 선수 보기·조건 검색 결과에는 두 배지가 그대로 보인다', function () {
    var stAll = stateOf(findRows({ fresh: true }), { matchStarted: true, matchShowRest: true });
    var all = M.resultsHtml(stAll);
    var netAll = cardOf(all, 'u_1800_net');
    includes(netAll, 'pill--rest', '전체 보기 휴식 중');
    includes(netAll, 'pill--keep', '전체 보기 대화 중 이유 배지 유지');
    includes(netAll, '>대화 중</span>', '전체 보기 대화 중 글자');
    ok(netAll.indexOf('pill--rest') < netAll.indexOf('pill--keep'), '휴식 중 다음 대화 중');

    /* 조건을 골라 걸러진 결과에도 이유 배지는 그대로 (구역 제목이 없는 화면) */
    var stQ = stateOf(findRows({ fresh: true }), { matchStarted: true, matchShowRest: false });
    var res = M.resultsHtml(stQ);
    excludes(res, 'data-rec-group="kept"', '검색 결과에는 묶음 제목 없음');
    includes(cardOf(res, 'u_1800_net'), 'pill--keep', '걸러진 목록의 대화 중 이유 배지 유지');

    /* 프로필 모달도 그대로 */
    var p = stQ.data.matchProfiles.filter(function (x) { return x.userKey === 'u_1800_net'; })[0];
    var body = M.profileBody(stQ, p);
    includes(body, '>휴식 중</span>', '프로필 휴식 중');
    includes(body, '>대화 중</span>', '프로필 대화 중');
  });

  test('12-27 ③ 정보 보존: 묶음 안이라도 받은 요청 배지와 묶음 밖 안내 문장은 남는다', function () {
    var st = stateOf(findRows({ incoming: true }));
    var html = M.resultsHtml(st);
    var wait = cardOf(html, 'u_1800_wait');
    ok(wait, '받은 요청이 있는 쉬는 선수 카드');
    includes(wait, '>받은 요청</span>', '제목에 없는 이유 배지는 그대로');
    includes(wait, '>휴식 중</span>', '휴식 중 배지 유지');

    /* 오래된 사람이 없으면 묶음 제목이 없으므로 상단 안내에 예외 문장을 그대로 둔다 */
    var onlyFresh = [meProfile()].concat(personRows('u_1800_fresh', '새벽러너', 1));
    var none = M.resultsHtml(stateOf(onlyFresh));
    excludes(none, 'data-rec-group="kept"', '묶음 없음');
    includes(none, '친구·대화 중인 분은 활동이 오래돼도 함께 보여요', '묶음이 없을 때는 상단 안내가 설명');
  });

  test('12-27 ③ 보호: 오늘의 변경이 추천 카드 판단 규칙 밖으로 새지 않는다', function () {
    var st = stateOf(findRows({}));
    var html = M.resultsHtml(st);
    /* 휴식 중 배지의 말풍선 이유는 그대로 남는다 */
    includes(html, '14일 넘게 새 활동이 없지만 친구·대화 중이라 함께 보여요', '휴식 중 배지 말풍선 이유 유지');
    if (!hasNode) return;
    var src = readRoot('js/views/matching.js');
    includes(src, 'opts && opts.keptGroup', '묶음 안 카드에서만 배지를 뺀다');
    includes(src, "playerCard(p, state, { keptGroup: true })", '묶음 안 카드에만 keptGroup');
    includes(src, 'hasKept ? \'\' : \' · \' + U.esc(LB.keptNote)', '묶음이 보일 때만 상단 문장을 뺀다');
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
