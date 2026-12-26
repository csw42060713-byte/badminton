/* ============================================================
 * test/ux1219-1800.test.js — 2026-12-19 18:00 동호인 사용성 점검 3건
 *
 *   ① 커뮤니티 → ⚡ 번개 '어디서' — 내 체육관 칩 하나만 있던 자리에
 *      직접 입력칸(다른 체육관·장소)과 [다른 체육관 찾기](체육관 지도 고르기)를 더한다.
 *      · 칩 · 입력칸 · 지도 고르기가 같은 composerBolt.place 하나를 고치고,
 *        직접 쓴 장소도 '오늘 19시 · 동탄 호수공원 · 한 게임 하실 분?'으로 올라간다.
 *   ② 일지 상세 모달 → 저장된 처방 — 오늘 아픈 부위를 발목만 골랐는데
 *      최근 30일 반복 통증(painList)의 허리·무릎·아킬레스건 처방까지 섞이던 문제.
 *      · 오늘 통증을 골랐으면 저장된 처방(회복·스트레칭)은 그 부위 위주로만 만든다.
 *      · 지난 일지의 반복 통증 안내(진단·자세히 보기 카드)는 그대로 남는다.
 *      · 오늘 통증이 없는 날은 예전처럼 반복 통증 부위 처방을 유지한다.
 *   ③ 1:1 매칭 → 대화 — 대화 목록의 마지막 메시지 시간(12/10)과 배지 툴팁(11/17)의
 *      기준이 달랐습니다. 1:1 서랍·대화방 상단과 같은 chatPresenceOf 로 맞춥니다.
 *
 *   실행: node test/run.js
 * ============================================================ */
(function (root) {
  'use strict';
  var BM = root.BM;
  var U = BM.util, D = BM.domain, AI = BM.ai;
  var COM = BM.views.community, MATCH = BM.views.matching, CHAT = BM.views.chat;
  var t = BM.test, test = t.test, eq = t.eq, ok = t.ok, includes = t.includes, excludes = t.excludes;

  var hasNode = false;
  try { hasNode = typeof require === 'function' && typeof root.__REPO_ROOT__ === 'string'; } catch (e) { hasNode = false; }
  function readRoot(file) {
    var fs = require('fs'), path = require('path');
    return fs.readFileSync(path.join(root.__REPO_ROOT__, file), 'utf8');
  }
  function plain(html) { return String(html).replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' '); }

  var ME = 'u_1219_me';
  var OTHER = 'u_1219_bus';
  var TODAY = U.ymd();

  function rec(off, extra) {
    var date = U.ymd(U.addDays(new Date(), off));
    return Object.assign({
      id: 'r1219_' + off, type: '기록', date: date, createdAt: date + ' 19:00:00',
      nick: '나래', level: 'C조', discipline: '복식', userKey: ME,
      cond: 6, intensity: 6, minutes: 45, done: [], weakness: [], pain: [], games: []
    }, extra || {});
  }
  function analyze(draft, opts) {
    var o = opts || {};
    var d = Object.assign({ date: TODAY, note: '', done: [], weakness: [], pain: [], games: [] }, draft || {});
    return AI.analyze({
      draft: d, records: o.records || [], level: o.level || 'C조',
      discipline: o.discipline || '복식', nick: '나래'
    });
  }

  /* =========================================================
   * ① ⚡ 번개 '어디서' — 직접 입력 · 다른 체육관 찾기
   * ========================================================= */

  function communityState(patch) {
    var p = patch || {};
    return {
      me: { key: ME, nick: '나래', level: 'C조', club: '나래울 배드민턴장', theme: { avatar: '🦋' } },
      data: {
        idx: D.index([]), posts: [], records: [], matchProfiles: [], threads: [],
        friendRequests: [], requests: [], hearts: {}, blocks: [], isAdmin: false
      },
      ui: Object.assign({
        composer: '', composerTopic: D.BOLT.topic, composerMeet: {}, composerGym: {},
        composerBolt: { when: '', place: '', cap: '', level: '' }
      }, p.ui || {}),
      prefs: {}, mode: 'local', queue: []
    };
  }

  test('12-19 18시 번개: ‘어디서’에 직접 입력칸과 다른 체육관 찾기 버튼이 함께 선다', function () {
    var html = COM.render(communityState(), { now: new Date(2026, 11, 19, 18, 30) });
    includes(html, 'data-boltplace', '직접 입력칸');
    includes(html, 'placeholder="다른 체육관·장소 직접 입력"', '입력칸 안내');
    includes(html, 'data-act="pick-bolt-gym"', '다른 체육관 찾기 버튼');
    includes(html, '다른 체육관 찾기', '버튼 이름표');
    includes(html, 'data-boltgym-val="나래울 배드민턴장"', '기존 내 체육관 원터치 칩은 그대로');
    includes(html, 'list="bm-gym-names"', '등록 체육관 이름 추천 목록');
    /* 다른 말머리에서는 번개 칸 전체가 그대로 접혀 있습니다 */
    var other = communityState({ ui: { composerTopic: '자유' } });
    includes(COM.render(other, { now: new Date(2026, 11, 19, 18, 30) }), 'data-boltform hidden', '다른 말머리는 접힘');
  });

  test('12-19 18시 번개: 직접 쓴 다른 체육관이 입력칸·미리보기·올린 글 앞머리에 그대로 담긴다', function () {
    var st = communityState({ ui: { composerBolt: { when: '오늘 19시', place: '동탄 호수공원 배드민턴장', cap: '4', level: 'C조' } } });
    var html = COM.render(st, { now: new Date(2026, 11, 19, 18, 30) });
    includes(html, 'value="동탄 호수공원 배드민턴장"', '입력칸에 고른 장소');
    includes(plain(html), '오늘 19시 · 동탄 호수공원 배드민턴장 · 4명 · 급수 C조', '미리보기 한 줄');
    /* 칩을 고른 상태가 아니어도(직접 입력) 내 체육관 칩은 켜지지 않습니다 */
    var chipOn = html.indexOf('data-boltgym-val="나래울 배드민턴장" aria-pressed="true"');
    eq(chipOn < 0, true, '다른 장소를 넣으면 내 체육관 칩은 꺼짐');
    eq(D.boltBody({ when: '오늘 19시', place: '동탄 호수공원 배드민턴장' }, ''),
      '오늘 19시 · 동탄 호수공원 배드민턴장 · 한 게임 하실 분?', '본문 앞머리');
    /* 직접 입력한 장소도 30자까지만 담깁니다(normalizeBolt) */
    eq(D.normalizeBolt({ place: '가'.repeat(40) }).place.length, 30, '장소 30자 제한');
  });

  test('12-19 18시 번개: 기본 체육관 밖에 직접 친 체육관도 글로 올라간다', function () {
    var KEYS = ['bm_rows_v1', 'bm_queue_v1', 'bm_dedupe_v1', 'bm_cache_v1', 'bm_seen_v1', 'bm_me_v1', 'bm_mode_v1', 'bm_draft_v1'];
    KEYS.forEach(function (k) { U.storage.removeItem(k); });
    U.writeJSON('bm_rows_v1', BM.fixtures.demo());
    var api = BM.api.createLocal({ latency: 0 });
    var store = BM.store.createStore({ api: api });
    return store.actions.init().then(function () {
      store.state.me = { key: BM.seed.ME, nick: '나래', level: 'C조', theme: { avatar: '🦋' }, club: '나래울 배드민턴장' };
      store.state.ui.composerTopic = D.BOLT.topic;
      store.state.locks = {};
      store.actions.setComposerBolt('when', '오늘 19시');
      store.actions.setComposerBolt('place', '동탄 호반체육관');
      eq(store.state.ui.composerBolt.place, '동탄 호반체육관', '직접 입력 장소가 상태에 담긴다');
      var res = store.actions.createPost('', D.BOLT.topic, null, null, store.state.ui.composerBolt);
      eq(res.ok, true, '본문 없이 장소만으로 올라간다');
      includes(res.text, '오늘 19시 · 동탄 호반체육관', '올린 글 앞머리에 직접 입력 장소');
      eq(store.state.ui.composerBolt.place, '', '올리면 칸을 비운다');
      return store.flush();
    });
  });

  test('12-19 18시 번개: 직접 입력·지도 고르기 배선과 스타일이 연결돼 있다', function () {
    if (!hasNode) return;
    var js = readRoot('js/views/community.js');
    includes(js, "var bpInp = ev.target.closest('[data-boltplace]');", '직접 입력 이벤트');
    includes(js, "if (ev.target.closest('[data-act=\"pick-bolt-gym\"]'))", '다른 체육관 찾기 클릭');
    includes(js, 'function openBoltGymPicker(ctx, root)', '체육관 고르기 열기');
    includes(js, "ctx.actions.setComposerBolt('place', v.name);", '지도에서 고른 곳을 번개 장소에');
    includes(js, "var placeInp = root.querySelector('[data-boltplace]');", '입력칸·칩 동기화');
    includes(readRoot('styles.css'), '.boltform__place {', '입력칸 줄 스타일');
    includes(readRoot('styles.css'), '.boltform__pick {', '다른 체육관 찾기 버튼 스타일');
    includes(readRoot('test/run.js'), 'test/ux1219-1800.test.js', '이 시험이 실행 목록에 있다');
  });

  /* =========================================================
   * ② 저장된 처방 — 오늘 고른 부위 위주로
   * ========================================================= */

  /* 예전 기록에 허리·무릎·아킬레스건이 최근 30일 안에 3번씩 (painList에 반복 통증으로 잡힘) */
  function chronicHistory() {
    return [
      rec(-2, { pain: ['허리'] }), rec(-4, { pain: ['무릎'] }), rec(-6, { pain: ['아킬레스건'] }),
      rec(-8, { pain: ['허리'] }), rec(-10, { pain: ['무릎'] }), rec(-12, { pain: ['아킬레스건'] }),
      rec(-14, { pain: ['허리'] }), rec(-16, { pain: ['무릎'] }), rec(-18, { pain: ['아킬레스건'] })
    ];
  }

  test('12-19 18시 처방: 발목만 고른 날 — 지난 기록의 허리·무릎·아킬레스건 처방이 저장된 처방에 섞이지 않는다', function () {
    var an = analyze({ cond: 6, intensity: null, minutes: null, pain: ['발목'], weakness: ['서브'] }, { records: chronicHistory() });
    var rehab = an.care.rehab.join(' | ');
    var stretch = an.care.stretch.join(' | ');
    includes(rehab, '한 발 서기 30초', '오늘 발목 회복 처방');
    includes(stretch, '발목 앞뒤로 굽히기', '오늘 발목 스트레칭');
    includes(rehab, '바로 코트를 멈추고', '통증 중단 기준은 맨 앞');
    /* 오늘 발목을 고른 날의 쿨다운 한 줄은 '발목은 주당 …'으로 적고, 지난 기록의 아킬레스건 이름을 끌어오지 않는다 */
    includes(rehab, '발목은 주당 훈련 시간이 많을수록', '발목 기준 쿨다운 안내');
    excludes(rehab, '아킬레스건', '지난 기록의 아킬레스건 이름이 섞이지 않음');
    excludes(rehab, '점프·계단·깊은 런지', '지난 기록의 무릎 처방 없음');
    excludes(stretch, '허벅지 앞 스트레칭', '지난 기록의 무릎 스트레칭 없음');
    excludes(stretch, '허리 보호', '지난 기록의 허리 보호 스트레칭 없음');
    excludes(rehab, '최근에 아팠던 허리예요', '지난 기록의 허리 회복 처방 없음');
    excludes(stretch, '허벅지 뒤 스트레칭 30초 × 좌우 2 + 사이드 플랭크', '지난 기록의 무릎·허리 연쇄 스트레칭 없음');
    /* 지난 일지의 반복 통증 안내(카드)는 그대로 남습니다 — 처방만 오늘 부위 위주로 */
    ok(an.trunk && an.trunk.on, '허리(지난 일지) 몸통 코어 카드는 그대로 켜짐');
    eq(an.trunk.level, 'past', '지난 통증 단계는 그대로');
    /* 저장된 일지 상세 모달에서도 같은 처방이 보입니다 */
    var recSaved = { id: 'saved_1219', date: TODAY, cond: 6, intensity: null, minutes: null,
      pain: ['발목'], weakness: ['서브'], prescription: an.care, drills: an.drills };
    var detail = plain(BM.views.log.recordDetail(recSaved));
    includes(detail, '저장된 처방', '처방 제목');
    includes(detail, '한 발 서기 30초', '발목 처방');
    excludes(detail, '점프·계단·깊은 런지', '무릎 처방 없음');
    excludes(detail, '허리 보호 — 뒤로 젖히는', '허리 스트레칭 없음');
    excludes(detail, '허벅지 앞 스트레칭', '무릎 스트레칭 없음');
    excludes(detail, '아킬레스건', '지난 기록의 아킬레스건 처방 없음');
  });

  test('12-19 18시 처방: 아킬레스건을 고른 날은 기존 쿨다운 문구 그대로, 다른 부위(팔꿈치) 날은 쿨다운 줄이 빠진다', function () {
    var ach = analyze({ cond: 6, intensity: 6, minutes: 50, pain: ['아킬레스건'], weakness: ['서브'] }, { records: chronicHistory() });
    includes(ach.care.rehab.join(' '), '아킬레스건은 주당 훈련 시간이 많을수록', '아킬레스건 고른 날 기존 문구');
    var elbow = analyze({ cond: 6, intensity: 6, minutes: 50, pain: ['팔꿈치'], weakness: ['드라이브'] }, { records: chronicHistory() });
    excludes(elbow.care.rehab.join(' '), '아킬레스건', '팔꿈치 날 지난 기록 아킬레스건 쿨다운 줄 없음');
    excludes(elbow.care.stretch.join(' '), '종아리 스트레칭(무릎 펴고', '팔꿈치 날 종아리 쿨다운 스트레칭 없음');
  });

  test('12-19 18시 처방: 오늘 통증이 없는 날은 지난 반복 통증 부위 처방을 예전처럼 유지한다', function () {
    var an = analyze({ cond: 6, intensity: 5, minutes: 45, pain: [], weakness: ['서브'] }, { records: chronicHistory() });
    var rehab = an.care.rehab.join(' | ');
    var stretch = an.care.stretch.join(' | ');
    includes(rehab, '점프·계단·깊은 런지', '지난 반복 통증(무릎) 처방 유지');
    includes(rehab, '최근에 아팠던 허리예요', '지난 반복 통증(허리) 처방 유지');
    includes(stretch, '허리 보호 — 뒤로 젖히는 스트레칭 대신', '지난 반복 통증(허리) 스트레칭 유지');
    /* 오늘 통증이 없으면 오늘 부위로 좁히지 않습니다 */
    includes(stretch, '허벅지 뒤 스트레칭 30초 × 좌우 2 + 사이드 플랭크', '지난 반복 통증 연쇄 스트레칭 유지');
  });

  test('12-19 18시 처방: 오늘 고른 부위가 발목뿐이면 두 번째 부위(무릎 등) 처방은 오늘 기록에서 나온 것만 넣는다', function () {
    /* 오늘 발목 + 무릎을 같이 골랐으면 두 부위 처방 모두 들어갑니다 */
    var two = analyze({ cond: 6, intensity: 6, minutes: 50, pain: ['발목', '무릎'], weakness: ['서브'] }, { records: chronicHistory() });
    var twoRehab = two.care.rehab.join(' | ');
    includes(twoRehab, '한 발 서기 30초', '발목 처방');
    includes(twoRehab, '점프·계단·깊은 런지', '오늘 무릎 처방');
    /* 오늘 통증이 없는데 지난 일지에 팔꿈치만 반복된 날 → 오늘 부위가 없어 처방도 지난 기록 기준 */
    var past = analyze({ cond: 6, intensity: 6, minutes: 50, pain: [], weakness: ['서브'] }, { records: chronicHistory() });
    ok(past.care.rehab.length > 0, '오늘 통증 없으면 처방 비지 않음');
  });

  test('12-19 18시 처방: 다른 부위 통증(팔꿈치)을 골랐으면 허리·무릎 처방이 섞이지 않는다', function () {
    var an = analyze({ cond: 6, intensity: 6, minutes: 50, pain: ['팔꿈치'], weakness: ['드라이브'] }, { records: chronicHistory() });
    var all = an.care.rehab.concat(an.care.stretch).join(' | ');
    includes(all, '테니스 엘보 밴드', '오늘 팔꿈치 처방');
    excludes(all, '점프·계단·깊은 런지', '지난 무릎 처방 없음');
    excludes(all, '허리 보호', '지난 허리 스트레칭 없음');
    excludes(all, '최근에 아팠던 허리예요', '지난 허리 회복 처방 없음');
  });

  /* =========================================================
   * ③ 1:1 매칭 → 대화 — 시간·활동 배지 기준 일치
   * ========================================================= */

  function stampAt(base, minsAgo) {
    var d = new Date(base.getTime() - minsAgo * 60000);
    var p2 = function (n) { return String(n).padStart(2, '0'); };
    return d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate()) + ' ' +
      p2(d.getHours()) + ':' + p2(d.getMinutes()) + ':00';
  }

  /* 마지막 말풍선은 내가 10일 전(12/10)에 보냈고, 상대의 마지막 활동은 33일 전(11/17) */
  function chatState() {
    var base = new Date();
    var msgAt = stampAt(base, 60 * 24 * 10);           /* 12/10 21:00 (10일 전) */
    var actAt = stampAt(base, 60 * 24 * 33);           /* 11/17 무렵 (33일 전) */
    var rows = [
      D.toRow({ id: 'pf_me_1219', type: '프로필', createdAt: stampAt(base, 60 * 24 * 60), nick: '나래', userKey: ME,
        level: 'C조', discipline: '복식', theme: { theme: 'th_def', avatar: '🦋' } }),
      D.toRow({ id: 'pf_bus_1219', type: '프로필', createdAt: stampAt(base, 60 * 24 * 60), nick: '셔틀버스', userKey: OTHER,
        level: 'C조', discipline: '복식', theme: { theme: 'th_def', avatar: '🚌' } }),
      D.toRow({ id: 'mt_bus_1219', type: '매칭신청', createdAt: stampAt(base, 60 * 24 * 45), nick: '셔틀버스',
        userKey: OTHER, target: ME, status: '수락', payload: { status: '수락' } }),
      D.toRow({ id: 'msg_1219_1', type: '매칭채팅', createdAt: msgAt, nick: '나래', userKey: ME, target: OTHER,
        team: 'mt_bus_1219', text: '토요일에 한 게임해요!' }),
      D.toRow({ id: 'act_1219_1', type: '기록', createdAt: actAt, userKey: OTHER, nick: '셔틀버스',
        date: actAt.slice(0, 10), cond: 6, intensity: 6, minutes: 60 })
    ];
    var data = BM.store.derive(rows, ME);
    return {
      base: base, msgAt: msgAt, actAt: actAt, rows: rows,
      state: {
        ready: true, mode: 'local', rows: rows, data: data,
        me: { key: ME, nick: '나래', level: 'C조', discipline: '복식', theme: { theme: 'th_def' } },
        drafts: {}, queue: [], locks: {}, syncState: 'idle', syncError: null, lastSync: '',
        stats: { writes: 0, blocked: 0, failed: 0 }, prefs: {},
        ui: { tab: 'matching', matchTab: 'chat', matchFilter: { level: '전체', region: '전체', discipline: '전체' } }
      }
    };
  }

  test('12-19 18시 대화: 목록 배지 툴팁이 활동 시각(11/17)이 아니라 마지막 메시지 시각(12/10)을 가리킨다', function () {
    var c = chatState();
    var th = (c.state.data.threads || []).filter(function (x) { return String(x.other) === OTHER; })[0];
    ok(!!th, '대화방이 목록에 있다');
    eq(th.unread, 0, '안 읽은 메시지 없음(내가 보낸 말)');
    /* 예전 기준: 사람의 최근 활동 시각만 봐서 '오래전' + 11/17 */
    var oldPres = D.presenceOf(c.state.data.idx, OTHER);
    eq(oldPres.label, '오래전', '예전 기준(활동 시각)은 오래전');
    eq(oldPres.at !== c.msgAt, true, '예전 기준 툴팁은 마지막 메시지 시각과 다르다');
    /* 새 기준: 1:1 서랍·대화방 상단과 같은 chatPresenceOf */
    var newPres = D.chatPresenceOf(c.state.data.idx, OTHER, th.messages, ME);
    eq(newPres.label, '휴식 중', '마지막 말풍선이 10일 전이면 휴식 중 (매칭과 같은 말)');
    eq(newPres.at, c.msgAt, '툴팁 시각 = 마지막 메시지 시각');
    var html = MATCH.render(c.state);
    var msgTime = D.chatListTime(c.msgAt);
    includes(html, '<time>' + msgTime + '</time>', '오른쪽 마지막 메시지 시간');
    includes(html, 'title="' + c.msgAt + '"', '배지 툴팁 = 마지막 메시지 시각');
    includes(html, '휴식 중', '대화 목록 배지 문구');
    excludes(html, '오래된 대화', '오래된 대화 배지 없음');
    excludes(html, 'title="' + c.actAt + '"', '활동 시각(11/17)을 툴팁으로 보여 주지 않음');
    excludes(html, '>오래전<', '오래전 배지 없음');
    /* 1:1 채팅 서랍 목록도 같은 문구·시각 — 두 목록이 일치합니다 */
    var chatHtml = CHAT.listHtml(c.state);
    includes(chatHtml, 'title="' + c.msgAt + '"', '서랍 목록도 같은 툴팁');
    includes(chatHtml, '휴식 중', '서랍 목록도 같은 문구');
    excludes(chatHtml, '오래된 대화', '서랍 목록에 옛 문구 없음');
    excludes(chatHtml, 'presence--row', '서랍 목록 휴식 중은 날짜 옆 줄에 겹치지 않는다');
  });

  test('12-19 18시 대화: 지금 활동 중인 상대는 활동 상태를 그대로 보여 준다', function () {
    var base = new Date();
    var rows = [
      D.toRow({ id: 'pf_me_1219', type: '프로필', createdAt: stampAt(base, 60 * 24 * 60), nick: '나래', userKey: ME, level: 'C조' }),
      D.toRow({ id: 'pf_bus_1219', type: '프로필', createdAt: stampAt(base, 60 * 24 * 60), nick: '셔틀버스', userKey: OTHER, level: 'C조' }),
      D.toRow({ id: 'mt_bus_1219', type: '매칭신청', createdAt: stampAt(base, 60 * 24 * 45), nick: '셔틀버스',
        userKey: OTHER, target: ME, status: '수락', payload: { status: '수락' } }),
      D.toRow({ id: 'msg_1219_1', type: '매칭채팅', createdAt: stampAt(base, 60 * 24 * 10), nick: '나래', userKey: ME,
        target: OTHER, team: 'mt_bus_1219', text: '토요일에 한 게임해요!' }),
      D.toRow({ id: 'act_1219_1', type: '기록', createdAt: stampAt(base, 2), userKey: OTHER, nick: '셔틀버스',
        date: TODAY, cond: 6, intensity: 6, minutes: 60 })
    ];
    var data = BM.store.derive(rows, ME);
    var st = {
      ready: true, mode: 'local', rows: rows, data: data,
      me: { key: ME, nick: '나래', level: 'C조', theme: { theme: 'th_def' } },
      ui: { tab: 'matching', matchTab: 'chat', matchFilter: { level: '전체', region: '전체', discipline: '전체' } }
    };
    var html = MATCH.render(st);
    includes(html, '활동 중', '2분 전 활동한 상대는 활동 상태 그대로');
    excludes(html, '오래된 대화', '활동 중이면 대화 배지로 덮지 않음');
  });

  test('12-19 18시 대화: 매칭 대화 목록이 chatPresenceOf 를 쓴다(배선)', function () {
    if (!hasNode) return;
    var js = readRoot('js/views/matching.js');
    includes(js, 'D.chatPresenceOf(state.data.idx, r.other, r.messages, meKey(state))', '대화 목록 배지 = chatPresenceOf');
    excludes(js, 'UI.presence(D.presenceOf(state.data.idx, r.other)', '활동 시각만 보던 예전 배지 없음');
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
