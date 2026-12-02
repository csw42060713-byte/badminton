/* ============================================================
 * test/ux1202-1800.test.js — 2026-12-02 18시 사용성 점검 미리보기 3건
 *
 *   1) 커뮤니티 › 🏟️ 체육관 후기 — 내 체육관·즐겨찾기 빠른 선택 + 120곳 자동완성
 *      (목록에 없는 체육관도 그대로 입력)
 *   2) 커뮤니티 분류 — '경기 후기' / '용품' / '🏟️ 체육관 후기'로 나눠 중복 혼동 정리
 *      (저장 값은 '후기'·'용품' 그대로 → 예전 글·필터 호환)
 *   3) 코트 점수판 — 복식 상대 팀 두 명(상대 1·상대 2) + 득점 시 필요한 부분만 갱신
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

  var NOW = '2026-12-02';

  /* 내 프로필 '주 체육관'이 나래울인 계정 — 커뮤니티는 이 값을 빠른 선택 칩으로 씁니다 */
  function state(opts) {
    opts = opts || {};
    var rows = [
      { type: '매칭프로필', id: 'mp_me', userKey: BM.seed.ME, nick: '나래', createdAt: NOW + ' 09:00:00',
        payload: { club: opts.club == null ? '나래울 배드민턴장' : opts.club, region: '경기', level: 'C조', discipline: '복식' } },
      { type: '소셜', id: 'p_review', userKey: 'other1', nick: '지호', text: '바닥 좋아요',
        createdAt: NOW + ' 10:00:00', plan: { topic: '체육관 후기', gym: { name: '광장동실내배드민턴장', floor: '좋아요' } } },
      { type: '소셜', id: 'p_gear', userKey: 'other1', nick: '지호', text: '스트링 새로 맸어요',
        createdAt: NOW + ' 10:05:00', plan: { topic: '용품' } }
    ].map(function (e) { return D.toRow(e); });
    var st = {
      ready: true, mode: 'local', rows: rows,
      me: { key: BM.seed.ME, nick: '나래', level: 'C조', theme: { avatar: '🦋' } },
      data: BM.store.derive(rows, BM.seed.ME),
      ui: { tab: 'community', composer: '', composerTopic: opts.topic || '체육관 후기',
        composerMeet: { when: '', place: '', cap: '', fee: '', level: '' }, composerGym: opts.gym || {} },
      drafts: { log: { date: NOW } }, stats: {}
    };
    return st;
  }

  /* =========================================================
   * 1) 체육관 후기 — 구장 빠른 선택 · 자동완성
   * ========================================================= */

  test('12-02 체육관 후기: 내 주 체육관이 빠른 선택 칩으로 나온다', function () {
    var st = state();
    var picks = BM.views.community._gymQuickPicks(st);
    eq(picks[0].kind, 'home', '첫 칩은 내 체육관');
    eq(picks[0].name, '나래울 배드민턴장', '프로필 주 체육관');
    var html = BM.views.community.render(st);
    includes(html, 'data-gymquick', '빠른 선택 줄');
    includes(html, 'data-gymquick-pick="나래울 배드민턴장"', '내 체육관 칩');
    includes(html, '<small>내 체육관</small>', '왜 이 칩인지 이름표');
  });

  test('12-02 체육관 후기: 주 체육관이 없으면 즐겨찾기·최근 후기한 곳으로 채운다', function () {
    var st = state({ club: '' });
    var picks = BM.views.community._gymQuickPicks(st);
    eq(picks.length > 0, true, '칩이 하나는 있다');
    eq(picks[0].kind, 'recent', '주 체육관이 없으면 최근 후기한 곳');
    eq(picks[0].name, '광장동실내배드민턴장', '최근 후기 체육관');
    /* 같은 곳이 두 번 들어가지 않는다 */
    var names = picks.map(function (p) { return p.name; });
    eq(names.length, names.filter(function (n, i) { return names.indexOf(n) === i; }).length, '중복 없음');
  });

  test('12-02 체육관 후기: 120곳 목록을 datalist·추천 줄로 같이 준다', function () {
    var html = BM.views.community.render(state());
    includes(html, '<datalist id="bm-gym-names"', 'datalist');
    eq((html.match(/<option value=/g) || []).length, BM.gyms.count(), '등록 체육관 수와 같음(120)');
    includes(html, 'data-gymsug', '추천 줄 자리');
    var sug = BM.views.community._gymSuggestHtml('나래울');
    includes(sug, 'data-gymsug-pick="나래울 배드민턴장"', '이름으로 찾아 준다');
    includes(sug, '그대로 쓰기', '목록에 없는 이름도 그대로 쓰기');
    eq(BM.views.community._gymSuggestHtml('').length, 0, '빈 글자에는 추천 없음');
  });

  test('12-02 체육관 후기: 목록에 없는 체육관도 직접 입력할 수 있다', function () {
    var html = BM.views.community.render(state({ gym: { name: '동네 배드민턴클럽' } }));
    includes(html, 'value="동네 배드민턴클럽"', '친 이름이 그대로 남는다');
    includes(html, '목록에 없는 체육관도 그대로 올라가요', '그대로 올라간다고 알려 준다');
    /* 등록 체육관이면 지도로 이어진다는 안내 */
    includes(BM.views.community._gymNameHint('나래울 배드민턴장'), '등록된 체육관', '등록 체육관 안내');
    includes(BM.views.community._gymNameHint('나래울'), '지도로', '짧게 적어도 이어지는 곳을 알려 준다');
    eq(D.GYM_REVIEW.nameMax, 30, '입력 상한은 그대로');
  });

  test('12-02 체육관 후기: 고른 이름은 저장 값(composerGym.name)으로 그대로 간다', function () {
    var st = state({ gym: { name: '나래울 배드민턴장', floor: '좋아요' } });
    var post = D.normalizeGymReview(st.ui.composerGym);
    eq(post.name, '나래울 배드민턴장', '이름 그대로');
    eq(D.gymReviewBody(post, '사람 적은 시간대예요'), '🏟️ 나래울 배드민턴장\n바닥 좋아요\n사람 적은 시간대예요', '본문 앞줄도 그대로');
    if (!hasNode) return;
    var src = readRoot('js/views/community.js');
    includes(src, 'data-gymquick-pick', '빠른 선택 배선');
    includes(src, 'data-gymsug-pick', '추천 선택 배선');
    includes(src, 'function syncGymName(', '화면 전체를 다시 그리지 않고 칸만 맞춤');
  });

  /* =========================================================
   * 2) 커뮤니티 분류 — 경기 후기 / 용품
   * ========================================================= */

  test('12-02 분류: 경기 후기·용품·체육관 후기가 서로 다른 말머리로 보인다', function () {
    var html = BM.views.community.render(state({ topic: '자유' }));
    includes(html, 'data-topic="후기"', '저장 값은 후기');
    includes(html, '>경기 후기<', '화면 이름표는 경기 후기');
    includes(html, 'data-topic="용품"', '용품은 따로');
    includes(html, 'data-topic="체육관 후기"', '체육관 후기 그대로');
    excludes(html, '경기·용품 후기', '겹치던 이름표는 없앤다');
  });

  test('12-02 분류: 글 목록의 말머리 표시도 같은 이름표를 쓴다', function () {
    var st = state({ topic: '자유' });
    st.data.posts = [{ id: 'x1', userKey: 'other1', nick: '지호', text: '오늘 3게임', topic: '후기', likes: 0, replies: [], createdAt: NOW + ' 11:00:00' },
      { id: 'x2', userKey: 'other1', nick: '지호', text: '그립 후기', topic: '용품', likes: 0, replies: [], createdAt: NOW + ' 11:05:00' }];
    var html = BM.views.community.render(st);
    includes(html, '>경기 후기</span>', '글 카드에도 경기 후기');
    includes(html, '>용품</span>', '글 카드에 용품');
  });

  test('12-02 분류: 저장 값·거르기는 예전 그대로 (호환)', function () {
    eq(D.normalizeTopic('후기'), '후기', "'후기' 저장 값 유지");
    eq(D.normalizeTopic('용품'), '용품', "'용품' 저장 값 유지");
    eq(D.POST_TOPICS.indexOf('후기') >= 0, true, '목록에 그대로');
    var st = state({ topic: '자유' });
    st.data.posts = [{ id: 'a', userKey: 'o', nick: '지호', text: '경기', topic: '후기', likes: 0, replies: [], createdAt: NOW + ' 11:00:00' },
      { id: 'b', userKey: 'o', nick: '지호', text: '용품', topic: '용품', likes: 0, replies: [], createdAt: NOW + ' 11:05:00' },
      { id: 'c', userKey: 'o', nick: '지호', text: '구장', topic: '체육관 후기', likes: 0, replies: [], createdAt: NOW + ' 11:10:00' }];
    eq(BM.views.community._visiblePosts(st).length, 3, '전체');
    BM.views.community._setTopicFilter('용품');
    eq(BM.views.community._visiblePosts(st).length, 1, '용품만');
    BM.views.community._setTopicFilter('후기');
    eq(BM.views.community._visiblePosts(st).length, 1, '경기 후기만');
    BM.views.community._setTopicFilter('전체');
  });

  test('12-02 분류: 말머리 아래 한 줄이 무엇을 고를지 알려 준다', function () {
    includes(BM.views.community._topicHint('후기'), '경기', '경기 후기 설명');
    includes(BM.views.community._topicHint('용품'), '라켓', '용품 설명');
    includes(BM.views.community._topicHint('체육관 후기'), '구장', '체육관 후기 설명');
    var html = BM.views.community.render(state({ topic: '용품' }));
    includes(html, 'data-topichint', '작성 칸 안내 한 줄');
    includes(html, '써 본 라켓·스트링·그립', '용품일 때 문구');
    eq(BM.views.community._topicHint('자유') !== BM.views.community._topicHint('후기'), true, '말머리마다 다름');
  });

  /* =========================================================
   * 3) 코트 점수판 — 복식 상대 2명 · 점수만 갱신
   * ========================================================= */

  function SB() { return BM.scoreboard; }

  test('12-02 점수판: 복식 상대 두 명을 각각 담고, 점수 계산은 그대로', function () {
    var st = SB().create({ type: '복식', partner: '민호', rival: '지호', rival2: '민수' });
    eq(st.rival, '지호', '상대 1');
    eq(st.rival2, '민수', '상대 2');
    eq(SB().rivalText(st), '지호·민수', '두 이름을 함께');
    eq(st.a, 0, '점수는 0에서');
    var next = SB().setName(st, 'rival2', '철수');
    eq(next.rival2, '철수', '상대 2 바꾸기');
    eq(st.rival2, '민수', '원래 상태는 그대로');
    var played = SB().nextSet(SB().point(SB().point(st, 'a'), 'b'));
    eq(played.rival2, '민수', '점수를 세도 이름 유지');
  });

  test('12-02 점수판: 단식이면 상대는 한 명만 (둘째 이름은 쓰지 않음)', function () {
    var single = SB().create({ type: '단식', rival: '지호', rival2: '민수' });
    eq(SB().rivalText(single), '지호', '단식은 한 명');
    var html = BM.views.log.scoreboardHtml(single, { picker: 'rival' });
    excludes(html, 'data-sb-name-input="rival2"', '단식에는 상대 2 칸 없음');
    var dbl = BM.views.log.scoreboardHtml(SB().create({ type: '복식' }), { picker: 'rival' });
    includes(dbl, 'data-sb-name-input="rival2"', '복식에는 상대 2 칸');
    includes(dbl, '>상대 2', '상대 2 이름표');
  });

  test('12-02 점수판: 상대 팀 두 이름이 카드·메모·일지 초안에 함께 남는다', function () {
    var st = SB().create({ type: '복식', partner: '민호', rival: '지호', rival2: '민수' });
    st.a = 21; st.b = 18; st.over = 'a';
    var html = BM.views.log.scoreboardHtml(st);
    includes(html, '상대 팀 · 지호·민수', '카드 위에 두 이름');
    includes(SB().memoText(st), '상대 지호·민수', '메모에 두 이름');
    var patch = SB().draftPatch(st, {});
    eq(patch.rival, '지호', "'팀' 칸 라이벌은 상대 1(전적 호환)");
    includes(patch.note, '지호·민수', '메모에 둘 다');
  });

  test('12-02 점수판: 상대 1을 비우고 상대 2만 적어도 일지에 남는다', function () {
    var st = SB().create({ type: '복식', rival: '', rival2: '민수' });
    st.a = 21; st.b = 15; st.over = 'a';
    var patch = SB().draftPatch(st, {});
    eq(patch.rival, '민수', '상대 2가 라이벌 칸으로');
  });

  test('12-02 점수판: 득점은 필요한 부분만 갱신하도록 표시가 붙어 있다', function () {
    var html = BM.views.log.scoreboardHtml(SB().create());
    includes(html, 'data-sb-num="a"', '내 점수 숫자 자리');
    includes(html, 'data-sb-num="b"', '상대 점수 숫자 자리');
    includes(html, 'data-sb-state', '안내 한 줄');
    includes(html, 'data-sb-set', '헤더 세트 스코어');
    includes(html, 'data-sb-sub', '헤더 세트 번호');
    includes(html, 'data-sb-setslot', '세트 목록 자리');
    includes(html, 'data-sb-foot', '아래 버튼 줄');
    if (!hasNode) return;
    var src = readRoot('js/views/log.js');
    includes(src, 'function paintScores(', '부분 갱신 함수');
    /* 득점·되돌리기·초기화는 부분 갱신만, 모양이 바뀔 때만 전체 다시 그리기 */
    ['data-sb-point]', 'data-sb-undo]', 'data-sb-reset]', 'data-sb-next]'].forEach(function (key) {
      var at = src.indexOf(key);
      ok(at > 0, key + ' 배선');
      var block = src.slice(at, at + 420);
      includes(block, 'paintScores(', key + ' → 부분 갱신');
      excludes(block, 'repaint();', key + ' → 전체 다시 그리지 않음');
    });
    includes(readRoot('styles.css'), '.sb__num.is-bump', '숫자만 살짝 튀는 표시');
  });

  test('12-02 점수판: 이름 고르기 칸 — 최근 상대 칩도 두 칸에 나뉘어 나온다', function () {
    var st = SB().create({ type: '복식', rival: '지호', rival2: '민수' });
    var html = BM.views.log.scoreboardHtml(st, { picker: 'rival', cands: { partner: [], rival: ['지호', '민수', '철수'], rec: { rival: '' } } });
    includes(html, 'data-sb-name="rival" data-sb-name-val="철수"', '상대 1 칸에 철수');
    includes(html, 'data-sb-name="rival2" data-sb-name-val="철수"', '상대 2 칸에도 철수');
    excludes(html, 'data-sb-name="rival" data-sb-name-val="민수"', '상대 2에 넣은 이름은 상대 1 칩에서 뺌');
    excludes(html, 'data-sb-name="rival2" data-sb-name-val="지호"', '상대 1에 넣은 이름은 상대 2 칩에서 뺌');
  });

  test('12-02 점수판: 복식·단식 전환에도 상대 이름 자리가 어긋나지 않는다', function () {
    var st = SB().create({ type: '복식', rival: '지호', rival2: '민수' });
    var single = SB().copy(st); single.type = '단식';
    eq(BM.views.log.scoreboardHtml(single).indexOf('NaN'), -1, 'NaN 없음');
    includes(BM.views.log.scoreboardHtml(single), '상대 · 지호', '단식 카드에는 상대 1만');
    includes(BM.views.log.scoreboardHtml(st), '상대 팀 · 지호·민수', '복식 카드에는 둘 다');
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
