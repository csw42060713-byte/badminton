/* ============================================================
 * test/ux1130.test.js — 2026-11-30 화면 동선·사용감 점검 (미리보기 8건 · bm-v1.138.0)
 *
 *   1) 일지 저장 후 공유 바·배너 정리 — 배너는 AI 분석 카드 한 곳, 저장 바는 분석을 가리지 않음
 *   2) 코치 채팅방 — ✕ 한 번에 닫기 · 1:1 매칭 평가 카드 안 뜸
 *   3) 옛 이름(민턴일기) · 라켓 용어(테두리/프레임) 통일
 *   4) 컨디션 1~2점(회복 우선) 드릴 · 주간 약점 챌린지 보호
 *   5) 세트 완성까지 남은 총 하트 안내
 *   6) 게스트 모집 — 모집 급수 칩 · 겹친 '모집 일시' 칸 정리
 *   7) 1:1 매칭 — 안내 문구 일치 · 💛 응원 비용 표기
 *   8) 커뮤니티 — 말머리 구분(경기·용품 후기) · 빈 화면 중복 버튼 정리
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

  var ME = 'ux1130_me';
  var NOW = '2026-11-30';        /* 월요일 — 이번 주는 11/30(월)~12/6(일) */

  function rec(date, weak, done, cond) {
    return { date: date, weakness: weak || [], done: done || [], cond: cond == null ? null : cond };
  }

  /* ---------- 1) 저장 직후 공유 입구 ---------- */

  test('11-30 저장 직후: 자리 규칙 — 분석 카드 안 스트립 하나 + 저장 바가 분석을 비켜줌', function () {
    if (!hasNode) return;
    var css = readRoot('styles.css');
    includes(css, '.sharebar--now', 'AI 분석 카드 안 스트립');
    excludes(css, '.saveshare {', '화면 아래 중복 바 스타일은 걷어냄');
    includes(css, '.view[data-view="log"].savebar-away .submit-wrap.savebar { display: none; }',
      '입력 카드가 넘어가면 저장 바를 감춘다');
    var log = readRoot('js/views/log.js');
    includes(log, 'function watchSaveBar(', '스크롤을 따라 저장 바를 비켜 주는 감시');
    includes(log, "root.classList.toggle('savebar-away'", '뷰에만 붙는 클래스 (다른 화면 영향 없음)');
    includes(log, "'<section class=\"card card--ai\" data-region=\"analysis\">'", '분석 카드 안에 한 곳');
  });

  /* ---------- 2) 코치 채팅방 ---------- */

  function coachChatState() {
    var rows = [
      { type: '프로필', id: 'p1', userKey: ME, nick: '나래', level: 'C조', theme: { avatar: '🦋' }, createdAt: NOW + ' 09:00:00' },
      { type: '프로필', id: 'p2', userKey: 'ux_coach', nick: '네트앞여우', level: 'A조', theme: { avatar: '🦉' }, createdAt: NOW + ' 09:00:00' },
      { type: '코치신청', id: 'c1', userKey: 'ux_coach', nick: '네트앞여우', status: '승인', createdAt: NOW + ' 09:30:00' }
    ].map(function (e) { return D.toRow(e); });
    var idx = D.index(rows.map(D.fromRow));
    return {
      me: { key: ME, nick: '나래', level: 'C조', theme: { avatar: '🦋' } },
      data: { idx: idx, threads: [], rooms: [], matchProfiles: [], hearts: {} },
      ui: { chatRoom: D.coachRoomId(ME, 'ux_coach'), chatOther: 'ux_coach' }
    };
  }

  test('11-30 코치방: 방 행이 아직 없어도 코치 방으로 알아본다', function () {
    var html = BM.views.chat.roomHtml(coachChatState());
    includes(html, 'data-dm-close', '한 번에 채팅 닫기 버튼');
    includes(html, 'aria-label="채팅 닫기"', '무슨 버튼인지 읽어 줌');
    includes(html, 'data-dm-back', '대화 목록으로 가는 길은 그대로');
    includes(html, '코치', '방 이름표는 코치');
    excludes(html, '같이 친 경기 어땠어요?', '코치 방에는 매칭 평가 카드를 두지 않는다');
  });

  test('11-30 코치방: 매너 카드 자체도 코치 방이면 그리지 않는다', function () {
    var st = coachChatState();
    eq(BM.views.chat.mannerHtml(st, 'ux_coach', true, 'coach', []), '', '코치 방은 빈 값');
    /* 2026-12-09 12:00 점검 — 매너 카드는 대화가 오간 뒤에만 뜨므로 메시지 한 건을 넘깁니다
     * 2026-12-21 18:00 점검 — 상대가 남긴 말이 있어야 뜨므로 userKey 를 상대로 넘깁니다 */
    ok(BM.views.chat.mannerHtml(st, 'ux_coach', true, 'match', [{ text: '안녕하세요', userKey: 'ux_coach' }]).indexOf('같이 친 경기') >= 0, '매칭 방에는 그대로');
  });

  test('11-30 코치방: 12-21 18:00 점검부터 일반 1:1 방 헤더에도 ✕ 바로 닫기를 둔다', function () {
    var rows = [
      { type: '프로필', id: 'p1', userKey: ME, nick: '나래', level: 'C조', theme: { avatar: '🦋' }, createdAt: NOW + ' 09:00:00' },
      { type: '프로필', id: 'p2', userKey: 'ux_friend', nick: '콕집사', level: 'B조', theme: { avatar: '🐧' }, createdAt: NOW + ' 09:00:00' },
      { type: '친구수락', id: 'fr1', userKey: ME, target: 'ux_friend', createdAt: NOW + ' 10:00:00' },
      { type: '매칭채팅', id: 'm1', userKey: 'ux_friend', target: ME, team: 'fr1', text: '좋았어요', createdAt: NOW + ' 11:00:00' }
    ].map(function (e) { return D.toRow(e); });
    var idx = D.index(rows.map(D.fromRow));
    var st = {
      me: { key: ME, nick: '나래', level: 'C조', theme: { avatar: '🦋' } },
      data: { idx: idx, threads: D.chatRooms(idx, ME), rooms: [], matchProfiles: [], hearts: {} },
      ui: { chatRoom: 'fr1', chatOther: 'ux_friend' }
    };
    var html = BM.views.chat.roomHtml(st);
    /* 2026-12-21 18:00 점검 — 친구 방도 '대화 목록 → 채팅 닫기' 두 단계 없이 헤더 ✕로 바로 닫습니다 */
    eq((html.match(/data-dm-close/g) || []).length, 1, '헤더에 ✕ 닫기 버튼 하나');
    includes(html, 'aria-label="채팅 닫기"', '무슨 버튼인지 읽어 줌');
    includes(html, 'data-dm-back', '대화 목록으로 가는 길은 그대로');
    includes(html, '같이 친 경기 어땠어요?', '친구 방 매너 카드는 그대로');
  });

  /* ---------- 3) 옛 이름 · 라켓 용어 ---------- */

  test('11-30 이름표: MY 공유 배너는 셔틀릭스, 라켓 탭은 프레임 하나', function () {
    var my = BM.views.my.render({
      ready: true, me: { key: ME, nick: '나래', level: 'C조', theme: {} },
      data: { records: [], idx: { all: [], byType: {}, byId: {} }, stats: {}, hearts: {} },
      ui: { tab: 'my' }, drafts: {}, queue: [], stats: {}
    });
    excludes(my, '민턴일기', '옛 앱 이름은 MY 에 남지 않는다');
    includes(my, '셔틀릭스 · 대회 인증', '새 이름');
    if (!hasNode) return;
    var src = readRoot('js/racketcustom.js');
    includes(src, "FX_TAB = { frame: '프레임'", '탭 이름도 프레임');
    excludes(src, "frame: '테두리'", '테두리 표기는 없앴다');
  });

  /* ---------- 4) 회복 우선 드릴 · 주간 챌린지 보호 ---------- */

  function draft(cond, weak) {
    return {
      date: NOW, cond: cond, intensity: 6, minutes: 90, done: ['게임'],
      weakness: weak || [], games: [{ a: 21, b: 18 }], pain: [], note: '', level: 'C조', discipline: '복식'
    };
  }

  test('11-30 회복 우선: 컨디션 1~2점이면 고강도 드릴 대신 회복·가벼운 기술 점검', function () {
    var an = BM.ai.analyze({ draft: draft(2, ['풋워크']), records: [], level: 'C조', discipline: '복식', nick: '나래' });
    var names = an.drills.drills.map(function (d) { return d.name; }).join('|');
    includes(names, '가벼운 랠리 감각 깨우기', '가벼운 랠리');
    includes(names, '어깨·전완 가벼운 스트레칭', '스트레칭');
    includes(names, '호흡 정리 · 발목 가동성', '호흡·가동성');
    excludes(names, '육각', '고강도 풋워크는 빠진다');
    excludes(names, '풋워크 6방향', '고강도 풋워크(2)');
    includes(an.drills.note, '컨디션 1~2점', '왜 바꿨는지 한 줄');
    eq(an.drills.drills.length, 3, '드릴은 여전히 3개');
  });

  test('11-30 회복 우선: 컨디션 7~10점은 원래 드릴 그대로', function () {
    var an = BM.ai.analyze({ draft: draft(8, ['풋워크']), records: [], level: 'C조', discipline: '복식', nick: '나래' });
    var names = an.drills.drills.map(function (d) { return d.name; }).join('|');
    excludes(names, '가벼운 랠리 감각 깨우기', '회복 드릴로 바뀌지 않는다');
    excludes(an.drills.note, '회복 우선', '안내 문구도 없음');
  });

  test('11-30 챌린지 보호: 이번 주에 시작한 챌린지는 오늘 약점을 바꿔도 유지', function () {
    /* 이번 주 = 11/30(월)~12/6(일). 드라이브를 11/30·12/1 두 번 연습(2/3)한 상태에서
     * 오늘(12/2) 일지 약점을 '수비'로 바꿔 저장해도 드라이브가 그대로 남아야 합니다. */
    var records = [
      rec('2026-11-24', ['드라이브']),
      rec('2026-11-28', ['드라이브']),
      rec('2026-11-30', ['드라이브']),
      rec('2026-12-01', ['드라이브']),
      rec('2026-12-02', ['수비'])
    ];
    var ch = D.weekChallenge(records, { now: '2026-12-02' });
    eq(ch.weakness, '드라이브', '진행 중이던 드라이브를 지킨다');
    eq(ch.count, 2, '이번 주 도장 2개 그대로');
    eq(ch.left, 1, '한 번 남음');
    eq(ch.picks[0].name, '드라이브', '후보 1순위도 드라이브');
  });

  test('11-30 챌린지 보호: 이번 주에 아무 도장도 없으면 14일 빈도 순서 그대로', function () {
    var records = [
      rec('2026-11-24', ['수비']),
      rec('2026-11-25', ['수비']),
      rec('2026-12-01', ['스매시'])
    ];
    var ch = D.weekChallenge(records, { now: '2026-12-01' });
    eq(ch.weakness, '수비', '최근 2주 빈도가 높은 약점');
    eq(ch.count, 0, '이번 주 도장 없음');
  });

  /* ---------- 5) 세트 완성까지 남은 하트 ---------- */

  function stateWithCustom(custom) {
    var me = { key: ME, nick: '나래', level: 'C조', theme: { theme: 'th_night', gear: { custom: custom } } };
    return {
      ready: true, me: me,
      data: { records: [], idx: { all: [], byType: {}, byId: {} }, hearts: { balance: 10 }, matchProfiles: [] },
      ui: { tab: 'my' }, drafts: {}, stats: {}
    };
  }

  test('11-30 세트 하트: 미보유 파츠 가격을 자리마다 가장 싸게 더한다', function () {
    var RC = BM.racketcustom;
    var set = RC.SETS[0];
    var empty = RC.blankCustom();          /* 아무것도 안 열린 상태 */
    var hp = RC.setHeartsLeft(empty, set, false);
    ok(hp > 0, '완성까지 하트가 남아 있다 → ' + hp);
    /* 조건을 그대로 갖고 있으면 0 */
    var full = RC.blankCustom();
    set.need.forEach(function (n) {
      var ids = RC.needIds(n);
      full[n[0]] = ids[0];
      full.unlocked.push(n[0] + ':' + ids[0]);
    });
    eq(RC.setHeartsLeft(full, set, false), 0, '이미 다 갖고 있으면 0');
    eq(RC.setHeartsLeft(empty, set, true), 0, '관리자(전체 해금)는 0');
  });

  test('11-30 세트 하트: 도감 카드에 "완성까지 ❤ N개"가 보인다', function () {
    var st = stateWithCustom(null);
    var html = BM.racketcustom.setBonusHtml(st);
    includes(html, 'rkset__hp', '상단 배지의 하트 안내');
    includes(html, '세트 완성까지', '문구');
    includes(html, '❤ ', '하트 표시');
  });

  /* ---------- 6) 게스트 모집 — 모집 급수 · 일시 한 줄 ---------- */

  function communityState(patch) {
    var rows = BM.fixtures.demo().slice();
    rows.push({ type: '소셜', id: 'post1', userKey: BM.seed.ME, nick: '나래', text: '게스트 구해요', createdAt: NOW + ' 10:00:00',
      plan: { topic: '게스트 모집', meet: { when: '12/01(화) 19:00~21:00', place: '나래울체육관', cap: '4', level: 'C조' } } });
    var st = {
      ready: true, mode: 'local', rows: rows, me: { key: BM.seed.ME, nick: '나래', level: 'C조', theme: { avatar: '🦋' } },
      data: BM.store.derive(rows, BM.seed.ME),
      ui: { tab: 'community', composer: '', composerTopic: '자유', composerMeet: { when: '', place: '', cap: '', fee: '', level: '' }, composerGym: {} },
      drafts: { log: { date: NOW } }, stats: {}
    };
    if (patch) Object.keys(patch).forEach(function (k) { st.ui[k] = patch[k]; });
    return st;
  }

  test('11-30 모집 급수: 값은 칩 목록 안에서만, 무관은 빈 값', function () {
    eq(D.MEET.levelChips.join(','), '무관,초심,D조,C조,B조,A조 이상', '칩 순서');
    eq(D.normalizeMeet({ level: 'C조' }).level, 'C조', '정해진 급수는 그대로');
    eq(D.normalizeMeet({ level: '무관' }).level, '', '무관은 빈 값');
    eq(D.normalizeMeet({ level: '몰라' }).level, '', '모르는 값은 버린다');
    eq(D.meetFilled({ level: 'D조' }), true, '급수만 있어도 모집 글');
  });

  test('11-30 모집 급수: 작성 칸에 칩이 있고, 일시는 한 줄 안내로만 보인다', function () {
    var html = BM.views.community.render(communityState({ composerTopic: '게스트 모집', composerMeet: { when: '', place: '', cap: '', fee: '', level: 'C조' } }));
    includes(html, 'data-vitelevel', '모집 급수 칩 줄');
    includes(html, 'data-vitelevel-val="C조"', 'C조 칩');
    includes(html, 'class="chip chip--sm is-on" data-vitelevel-val="C조"', '지금 값이 켜짐');
    includes(html, '모집 급수', '칸 이름');
    includes(html, 'data-vitewhen-out', '일시 한 줄 안내');
    excludes(html, 'data-vitefield="when"', '겹쳐 있던 모집 일시 입력칸은 없앴다');
  });

  test('11-30 모집 급수: 카드에도 급수가 한 줄로 보인다', function () {
    var html = BM.views.community.render(communityState());
    includes(html, 'vite__row--level', '카드의 급수 줄');
    includes(html, '모집 급수', '이름표');
    includes(html, 'C조', '값');
    includes(html, '12/01(화) 19:00~21:00', '일시는 그대로');
  });

  test('11-30 모집 급수: 칩을 누르면 작성 칸에 담기고 다시 누르면 풀린다 (배선)', function () {
    if (!hasNode) return;
    var src = readRoot('js/views/community.js');
    includes(src, "closest('[data-vitelevel-val]')", '칩 클릭 처리');
    includes(src, "ctx.actions.setComposerMeet('level', lnext)", '상태에 저장');
    includes(src, 'syncLevelChips(root, lnext)', '칩 켜짐만 갱신');
    var store = readRoot('js/store.js');
    includes(store, "field !== 'level'", '입력칸 저장 허용 목록');
  });

  /* ---------- 7) 1:1 매칭 — 안내 문구 · 응원 비용 ---------- */

  function matchState() {
    var rows = [];
    /* 2026-12-14 — '활동 시각'을 NOW(11/30)로 박아 두면 14일이 지난 뒤에는 전원이 '휴식 중'으로
     * 숨겨져 목록·응원 버튼이 사라집니다(Day 11 — 고정 날짜 대신 오늘 기준). 주간 계산이 필요한
     * 다른 픽스처는 NOW 그대로 두고, 여기 활동 시각만 '어제'로 잡습니다. */
    var ACTIVE = U.ymd(U.addDays(new Date(), -1));
    var players = [
      { key: 'ux_a', nick: '같은동네C조', level: 'C조', region: '경기' },
      { key: 'ux_b', nick: '먼동네A조', level: 'A조', region: '서울' }
    ];
    rows.push({ type: '프로필', id: 'me', userKey: ME, nick: '나래', level: 'C조', theme: {}, createdAt: ACTIVE + ' 08:00:00' });
    players.forEach(function (p, i) {
      rows.push({ type: '프로필', id: 'pr' + i, userKey: p.key, nick: p.nick, level: p.level, theme: {}, createdAt: ACTIVE + ' 08:00:00' });
      rows.push({
        type: '매칭프로필', id: 'mp' + i, userKey: p.key, nick: p.nick, createdAt: ACTIVE + ' 09:00:00',
        payload: {
          region: p.region, level: p.level, discipline: '복식', club: '나래울', nick: p.nick,
          availability: '주말', experience: '2~5년', avatar: '🐧', gender: '남성',
          activityAt: ACTIVE + ' 10:00:00'
        }
      });
    });
    var list = rows.map(function (e) { return D.toRow(e); });
    var idx = D.index(list);
    var profiles = (idx.byType['매칭프로필'] || []).map(function (m) {
      var pl = m.payload || {};
      return {
        rowId: m.id, userKey: m.userKey, nick: m.nick, region: pl.region || '',
        level: D.normalizeGrade(pl.level), discipline: pl.discipline || '', club: pl.club || '',
        availability: pl.availability || '', experience: pl.experience || '', bio: pl.bio || '',
        avatar: pl.avatar || '🐧', gender: pl.gender || '', activityAt: pl.activityAt || m.createdAt || '',
        createdAt: m.createdAt || ''
      };
    });
    return {
      ready: true, me: { key: ME, nick: '나래', level: 'C조', region: '경기', theme: {} },
      data: { idx: idx, matchProfiles: profiles, requests: [], rooms: [], threads: [], records: [], hearts: { balance: 3 } },
      ui: { tab: 'matching', matchStarted: false, matchFilter: { level: '', gender: '', region: '', discipline: '', query: '' } },
      drafts: { log: { date: NOW } }, stats: {}
    };
  }

  test('11-30 매칭: 안내 문구가 실제 버튼 이름(전체 선수 보기)과 같다', function () {
    var html = BM.views.matching.render(matchState());
    includes(html, '‘전체 선수 보기’를 누르면', '버튼 이름 그대로');
    excludes(html, '‘전체’를 누르면 모든 선수', '옛 문구 없음');
  });

  test('11-30 매칭: 💛 응원이 하트를 쓰는 일임을 버튼에 표시', function () {
    var html = BM.views.matching.render(matchState());
    includes(html, 'cheerbtn__cost', '비용 배지');
    includes(html, '>-1<', '하트 1개 소모 표시');
    includes(html, '응원', '버튼 글자 그대로');
    if (!hasNode) return;
    includes(readRoot('styles.css'), '.cheerbtn__cost', '스타일도 함께');
  });

  /* ---------- 8) 커뮤니티 말머리 · 빈 화면 중복 ---------- */

  test('11-30 커뮤니티: 말머리는 경기 후기 / 용품 / 🏟️ 체육관 후기로 구분', function () {
    var html = BM.views.community.render(communityState());
    /* 2026-12-02 — '경기·용품 후기'가 옆의 '용품'과 겹쳐 헷갈리던 것을 '경기 후기'로 나눴습니다 */
    includes(html, '경기 후기', '경기 후기 이름표');
    includes(html, 'data-topic="용품"', '용품은 따로');
    includes(html, '🏟️ 체육관 후기', '체육관 후기는 그대로');
    includes(html, 'data-topic="후기"', '저장 값은 후기 그대로(예전 글 호환)');
    if (!hasNode) return;
    includes(readRoot('js/views/community.js'), "'후기': '경기 후기'", '이름표 한 곳에서 관리');
  });

  test('11-30 커뮤니티: 게스트 모집 칸이 열려 있으면 빈 화면 입구를 또 그리지 않는다', function () {
    /* 글이 하나도 없는 상태 — 빈 화면 안내가 나오는 자리 */
    var bare = communityState({ composerTopic: '자유' });
    bare.rows = bare.rows.filter(function (r) { var x = Array.isArray(r) ? D.fromRow(r) : r; return x.type !== '소셜'; });
    bare.data = BM.store.derive(bare.rows, BM.seed.ME);
    var closed = BM.views.community.render(bare);
    includes(closed, 'data-act="write-guest"', '자유일 때는 입구가 있다');
    var bareOpen = communityState({ composerTopic: '게스트 모집' });
    bareOpen.rows = bare.rows;
    bareOpen.data = BM.store.derive(bareOpen.rows, BM.seed.ME);
    var open = BM.views.community.render(bareOpen);
    excludes(open, 'data-act="write-guest"', '폼이 이미 열려 있으면 중복 없음');
    includes(open, 'data-viteform>', '폼 자체는 열려 있다');
  });

  /* ---------- 9) 버전 동기화 ---------- */

  test('v1.116 버전: sw · app · push · 3D rev · 스타일 캐시 · TWA · README · 테스트 목록', function () {
    if (!hasNode) return;
    includes(readRoot('sw.js'), "var VERSION = 'bm-v1.217.0'", 'sw 버전');
    includes(readRoot('app.js'), "version: 'v1.217.0'", 'app 버전');
    includes(readRoot('js/push.js'), "version: 'v1.217.0'", 'push 버전');
    includes(readRoot('js/racket3d.js'), "var REV = '1.217.0'", '3D 모듈');
    includes(readRoot('index.html'), 'styles.css?v=20261222-5', '스타일 캐시 키');
    var twa = JSON.parse(readRoot('twa-manifest.json'));
    eq(twa.appVersionName, '1.217.0', 'TWA 이름');
    eq(twa.appVersion, '1.217.0', 'TWA 버전');
    eq(twa.appVersionCode, 212, 'TWA 코드');
    includes(readRoot('README.md'), 'bm-v1.168.0', 'README 변경 이력');
    includes(readRoot('test/run.js'), 'test/ux1130.test.js', '테스트 목록');
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
