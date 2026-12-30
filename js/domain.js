/* ============================================================
 * domain.js — 시트(26칸) ↔ 앱 객체 변환 + 계산 로직 (순수 함수)
 * 시트 '출력결과' 탭의 실제 열 순서를 그대로 사용합니다.
 * DOM/네트워크를 만지지 않으므로 테스트에서 그대로 돌려볼 수 있습니다.
 * ============================================================ */
(function (root) {
  'use strict';
  var BM = root.BM = root.BM || {};
  var U = BM.util;
  var LB = BM.labels || {};
  var ST = LB.status || {};

  /* 시트 열 순서 (A~Z, 26칸) — 절대 순서를 바꾸지 마세요 */
  var COLS = [
    'ID', '유형', '작성일시', '날짜', '닉네임', '실력', '주력종목', '훈련계획',
    '컨디션', '훈련강도', '운동시간(분)', '완료훈련', '게임점수', '승패', '아픈부위',
    '맞춤처방', '약점기술', '추천드릴', '소셜글', '좋아요', '사용자ID', '대상', '팀',
    '자기소개', '비밀번호', '꾸미기'
  ];
  var COL = {};
  COLS.forEach(function (c, i) { COL[c] = i; });

  /* 실제 시트에서 쓰이던 값들 그대로 */
  /* 급수(grade) — 실제 동호인/선수부에서 쓰는 구분. 강한 순서.
   * 예전 시트의 '초보용/일반부/상급' 값은 아래 별칭표로 자동 변환됩니다. */
  var GRADES = ['자강', '선수부', 'A조', 'B조', 'C조', 'D조', '초심'];
  var GRADE_ALIASES = {
    '자강': '자강', '자강부': '자강',
    '선수부': '선수부', '선수': '선수부', '선출': '선수부',
    'A조': 'A조', 'B조': 'B조', 'C조': 'C조', 'D조': 'D조', '초심': '초심',
    '상급': 'B조', '중급': 'C조', '초급': 'D조',
    '일반부': 'C조', '초보용': '초심', '초보': '초심'
  };

  function normalizeGrade(v) {
    var s = String(v == null ? '' : v).trim().replace(/\s+/g, '');
    if (!s) return '';
    if (GRADE_ALIASES[s]) return GRADE_ALIASES[s];
    var m = s.match(/^([ABCD])조$/i);
    if (m) return m[1].toUpperCase() + '조';
    if (s.indexOf('자강') >= 0) return '자강';
    if (s.indexOf('선수') >= 0) return '선수부';
    if (s.indexOf('초심') >= 0 || s.indexOf('초보') >= 0) return '초심';
    if (s.indexOf('상급') >= 0) return 'B조';
    if (s.indexOf('일반') >= 0) return 'C조';
    return '';
  }

  /* 성별 — 매칭 검색용. 모두에게 밝히고 싶지 않은 사람이 있으므로 '비공개'를 둡니다. */
  var GENDERS = ['남성', '여성', '비공개'];

  /* 플레이 스타일 — 프로필 꾸미기에서 고릅니다.
   * 시트 칸을 늘리지 않고 매칭프로필 JSON(소셜글)과 프로필 꾸미기 JSON 안에
   * style 로 들어갑니다(26칸 스키마 그대로). */
  var STYLES = ['공격형', '수비형', '네트 앞', '올라운드'];
  var STYLE_ALIASES = {
    '공격형': '공격형', '공격': '공격형', '어택': '공격형',
    '수비형': '수비형', '수비': '수비형', '디펜스': '수비형',
    '네트 앞': '네트 앞', '네트앞': '네트 앞', '전위': '네트 앞', '앞': '네트 앞',
    '올라운드': '올라운드', '올라운드형': '올라운드', '전천후': '올라운드'
  };

  function normalizeStyle(v) {
    var s = String(v == null ? '' : v).trim().replace(/\s+/g, ' ');
    if (!s) return '';
    if (STYLE_ALIASES[s]) return STYLE_ALIASES[s];
    var compact = s.replace(/\s+/g, '');
    for (var i = 0; i < STYLES.length; i++) {
      if (STYLES[i].replace(/\s+/g, '') === compact) return STYLES[i];
    }
    return '';
  }
  function normalizeGender(v) {
    var s = String(v == null ? '' : v).trim().replace(/\s+/g, '');
    if (!s) return '비공개';
    var low = s.toLowerCase();
    if (s === '남성' || s === '여성' || s === '비공개') return s;
    if (low === 'm' || low === 'male' || low === 'man' || s.indexOf('남자') >= 0 || s.indexOf('남') === 0) return '남성';
    if (low === 'f' || low === 'female' || low === 'woman' || s.indexOf('여자') >= 0 || s.indexOf('여') === 0) return '여성';
    return '비공개';
  }

  /* ============================================================
   * 사용자 유형 (bm-v1.40.0)
   *  처음 시작할 때 네 가지 중 하나를 고르고, MY에서 언제든 바꿉니다.
   *  · 초보  — 초보자 4주 루틴 ON · 용어 사전·기초 가이드를 먼저
   *  · 동호인 — 일반 일지·게스트 모집·1:1 매칭 중심 (4주 루틴 기본 OFF)
   *  · 선수  — 선수용 7대 훈련 기록 기본 ON (4주 루틴 숨김)
   *  · 코치  — 코치·피드백 흐름 중심
   *  저장은 새 칸 없이 프로필 JSON(꾸미기 칸) 안 role 하나로만 합니다(26칸 스키마 유지).
   * ============================================================ */
  var ROLES = [
    { id: 'beginner', label: '초보', answer: '처음 시작해요', desc: '4주 루틴 · 용어 사전', routine: true, pro: false },
    { id: 'club', label: '동호인', answer: '클럽·동호회에서 치고 있어요', desc: '일지 · 게스트 모집 · 1:1 매칭', routine: false, pro: false },
    { id: 'player', label: '선수', answer: '선수로 훈련하고 있어요', desc: '7대 훈련 기록 · 강도 조절', routine: false, pro: true },
    { id: 'coach', label: '코치', answer: '코치·지도자예요', desc: '선수 일지 · 피드백', routine: false, pro: false }
  ];
  var ROLE_ALIASES = {
    '초보': 'beginner', '초심': 'beginner', '입문': 'beginner', 'beginner': 'beginner', '초보자': 'beginner',
    '동호인': 'club', '동호회': 'club', '일반': 'club', 'club': 'club', 'amateur': 'club',
    '선수': 'player', '엘리트': 'player', 'player': 'player', '선수부': 'player', 'athlete': 'player',
    '코치': 'coach', '지도자': 'coach', 'coach': 'coach', '감독': 'coach'
  };

  function normalizeRole(v) {
    var s = String(v == null ? '' : v).trim();
    if (!s) return '';
    if (ROLE_ALIASES[s]) return ROLE_ALIASES[s];
    var low = s.toLowerCase();
    if (ROLE_ALIASES[low]) return ROLE_ALIASES[low];
    for (var i = 0; i < ROLES.length; i++) {
      if (ROLES[i].id === low) return ROLES[i].id;
      if (ROLES[i].label === s) return ROLES[i].id;
    }
    return '';
  }

  function roleById(id) {
    var key = normalizeRole(id);
    for (var i = 0; i < ROLES.length; i++) if (ROLES[i].id === key) return ROLES[i];
    return null;
  }

  /* 프로필에서 유형 꺼내기 — 새 구조(me.role)와 꾸미기 JSON(theme.role) 둘 다 읽습니다.
   * 예전 계정은 저장된 값이 없어 ''입니다(화면은 급수로 짐작해 안내만 합니다). */
  function roleOf(me) {
    if (!me) return '';
    var r = normalizeRole(me.role);
    if (r) return r;
    var t = me.theme || {};
    return normalizeRole(t.role || t.userRole || '');
  }

  /* 저장된 유형이 없을 때 급수로 짐작하는 값 (안내 문구에만 씁니다) */
  function roleGuess(level) {
    var g = normalizeGrade(level);
    if (g === '선수부') return 'player';
    if (g === '초심') return 'beginner';
    return '';
  }

  /* 일지 화면에 선수용 7대 훈련 블록을 보여 줄지
   *  proPref true → 항상 · false → 숨김 · null/undefined → 유형이 선수일 때만 */
  function proVisible(me, proPref) {
    if (proPref === true) return true;
    if (proPref === false) return false;
    return roleOf(me) === 'player';
  }

  /* 일지 화면에 초보자 4주 루틴 카드를 보여 줄지 (2026-12-22 아침 점검 ③)
   *  routinePref true → 항상 · false → 숨김 · null/undefined → 유형 기본값.
   *  유형이 있으면 그 유형의 기본값을 따릅니다(초보만 보임 · 동호인·선수·코치는 숨김).
   *  유형도 아직 고르지 않았으면 null — 화면은 '시작할까요?' 선택 카드를 보여 줍니다. */
  function routineVisible(me, routinePref) {
    if (routinePref === true) return true;
    if (routinePref === false) return false;
    var role = roleOf(me);
    if (!role) return null;
    var def = roleById(role);
    return !!(def && def.routine);
  }

  /* 선수용 7대 훈련 (bm-v1.40.0)
   *  체크한 항목은 일지 '완료훈련' 칸에, 어떤 걸 했는지는 '훈련계획' JSON 칸에 남습니다.
   *  plan.pro = { '스트록': '클리어 100개', '상체 근력운동': '풀업 4세트, 벤치 60kg' } */
  var PRO_ITEMS = [
    { id: 'stroke', name: '스트록', hint: '예: 클리어 100개, 드라이브 10분' },
    { id: 'wall', name: '벽치기', hint: '예: 10분 × 3세트' },
    { id: 'core', name: '코어', hint: '예: 플랭크 60초 × 3, 데드버그 10회 × 3' },
    { id: 'footwork', name: '풋워크', hint: '예: 사이드 스텝 10분 × 3세트' },
    { id: 'smash', name: '스매시', hint: '예: 점프 스매시 30개 × 4세트' },
    { id: 'upper', name: '상체 근력운동', hint: '예: 풀업 4세트, 벤치프레스 60kg' },
    { id: 'lower', name: '하체 근력운동', hint: '예: 스쿼트 80kg 5×5, 런지 20보' }
  ];
  var PRO_MAX = 120;            /* 한 항목에 적는 글자 수 상한 (시트 한 칸을 지킵니다) */

  /* 선수 모드에서도 함께 체크할 수 있는 '경기 · 체력' (2026-12-07 12시 점검)
   *  7대 훈련을 켜면 완료 훈련 8종이 사라지면서 연습 경기(게임)와 체력(런닝)을
   *  체크할 곳이 없어졌습니다. 7대 훈련 목록은 그대로 두고, 이 둘만 '완료 훈련'
   *  칸에 함께 담아 기록·AI 분석·시트 26칸이 예전과 똑같이 흘러가게 합니다. */
  var PRO_EXTRA = [
    { id: 'game', name: '게임', hint: '연습 경기' },
    { id: 'run', name: '런닝', hint: '체력' }
  ];
  function proExtraByName(name) {
    var s = String(name == null ? '' : name).trim();
    for (var i = 0; i < PRO_EXTRA.length; i++) if (PRO_EXTRA[i].name === s) return PRO_EXTRA[i];
    return null;
  }

  function proItemByName(name) {
    var s = String(name == null ? '' : name).trim();
    for (var i = 0; i < PRO_ITEMS.length; i++) if (PRO_ITEMS[i].name === s) return PRO_ITEMS[i];
    return null;
  }

  function proNames() {
    return PRO_ITEMS.map(function (p) { return p.name; });
  }

  function cleanProText(v) {
    return String(v == null ? '' : v).replace(/\s+/g, ' ').trim().slice(0, PRO_MAX);
  }

  /* 어떤 모양이 와도 { 항목이름: '적은 내용' } 만 남깁니다.
   *  체크만 하고 안 적은 항목은 빈 문자열로 남겨 '체크했다'를 기억합니다. */
  function normalizePro(v) {
    var out = {};
    if (!v) return out;
    if (typeof v === 'string') {
      /* '스트록,코어' 처럼 이름만 온 경우 (체크만) */
      String(v).split(',').forEach(function (n) {
        var it = proItemByName(n);
        if (it) out[it.name] = '';
      });
      return out;
    }
    if (typeof v !== 'object') return out;
    PRO_ITEMS.forEach(function (it) {
      if (!Object.prototype.hasOwnProperty.call(v, it.name)) return;
      if (v[it.name] === false || v[it.name] == null) return;
      out[it.name] = cleanProText(v[it.name]);
    });
    return out;
  }

  /* 일지 한 줄에서 7대 훈련 꺼내기 (훈련계획 JSON → pro) */
  function proOf(rec) {
    var plan = rec && rec.plan;
    if (typeof plan === 'string') plan = U.jsonParse(plan, null);
    if (!plan || typeof plan !== 'object') return {};
    return normalizePro(plan.pro);
  }

  /* 저장할 초안 → '훈련계획' 칸에 넣을 JSON (체크한 항목이 없으면 null) */
  function proPlan(v) {
    var pro = normalizePro(v);
    if (!Object.keys(pro).length) return null;
    return { pro: pro };
  }

  /* 체크한 항목만 이름 목록으로 (일지 '완료훈련' 칸에 함께 남깁니다) */
  function proCheckedNames(pro) {
    var p = normalizePro(pro);
    return PRO_ITEMS.filter(function (it) { return Object.prototype.hasOwnProperty.call(p, it.name); })
      .map(function (it) { return it.name; });
  }

  /* 최근 기록·상세에 보여 줄 한 줄 — '상체 근력운동 풀업 4세트 · 풋워크 10분 × 3'
   *  적은 내용이 있는 항목을 먼저, 체크만 한 항목은 뒤로 (최대 max개 + '외 N') */
  function proLine(pro, max) {
    var p = normalizePro(pro);
    var limit = max == null ? 2 : Math.max(1, max);
    var picked = PRO_ITEMS.filter(function (it) { return Object.prototype.hasOwnProperty.call(p, it.name); });
    picked.sort(function (a, b) {
      var ta = p[a.name] ? 1 : 0, tb = p[b.name] ? 1 : 0;
      if (ta !== tb) return tb - ta;                       /* 적은 내용이 있는 항목 먼저 */
      return PRO_ITEMS.indexOf(a) - PRO_ITEMS.indexOf(b);  /* 그다음은 정해진 순서 */
    });
    var parts = picked.map(function (it) { return it.name + (p[it.name] ? ' ' + p[it.name] : ''); });
    if (parts.length > limit) return parts.slice(0, limit).join(' · ') + ' 외 ' + (parts.length - limit);
    return parts.join(' · ');
  }

  /* 프로필 사진 꾸미기 — 프레임 / 배경 / 배지.
   * 실제 저장은 프로필 JSON(꾸미기 칸, 매칭프로필 payload) 안에
   * avatarPhoto·avatarFrame·avatarBg·avatarBadge 로 들어갑니다. */
  var AVATAR = {
    frames: [
      { id: 'basic', name: '기본', hint: '담백한 링' },
      { id: 'court', name: '코트그린', hint: '배드민턴 코트' },
      { id: 'gold', name: '골드', hint: '챔피언 링' },
      { id: 'royal', name: '로열블루', hint: '차분한 블루' },
      { id: 'sakura', name: '사쿠라', hint: '핑크 라이트' },
      { id: 'neon', name: '네온', hint: '야간 코트' }
    ],
    bgs: [
      { id: 'plain', name: '담백', hint: '테마 기본' },
      { id: 'mint', name: '민트', hint: '코트 그린' },
      { id: 'ocean', name: '오션', hint: '블루' },
      { id: 'sunset', name: '선셋', hint: '코랄' },
      { id: 'grape', name: '그레이프', hint: '퍼플' },
      { id: 'lime', name: '라임', hint: '셔틀콕 포인트' }
    ],
    badges: ['', '🏸', '🔥', '⭐', '🥇', '👑', '🦋', '🏆'],
    emojis: ['🏸', '🦋', '🐻', '🦊', '🐧', '🐰', '🦉', '🐯', '🐨', '🦌', '🔥', '🌟', '🥇', '⚡', '🐳', '🐍'],
    maxPhotoChars: 60000     /* 시트 한 칸·localStorage를 지키는 상한 (base64 글자 수) */
  };

  function pickId(list, value, fallback) {
    var v = String(value == null ? '' : value);
    for (var i = 0; i < list.length; i++) if (list[i].id === v) return v;
    return fallback;
  }

  function isPhoto(v) {
    return typeof v === 'string' && /^data:image\/(png|jpeg|jpg|webp);base64,/i.test(v);
  }

  /* 어떤 모양의 입력이 와도 화면이 바로 쓸 수 있는 형태로 정리합니다.
   *  입력: { photo|avatarPhoto, emoji|avatar, frame|avatarFrame, bg|avatarBg, badge|avatarBadge }
   *  출력: { photo, emoji, frame, bg, badge } */
  function normalizeAvatar(o) {
    o = o || {};
    var photo = o.photo != null ? o.photo : o.avatarPhoto;
    var emoji = o.emoji != null ? o.emoji : o.avatar;
    var em = String(emoji == null ? '' : emoji).trim();
    if (!em || em.length > 8) em = '🏸';
    var badge = String((o.badge != null ? o.badge : o.avatarBadge) || '').trim();
    if (AVATAR.badges.indexOf(badge) < 0) badge = '';
    return {
      photo: isPhoto(photo) && photo.length <= AVATAR.maxPhotoChars ? photo : '',
      emoji: em,
      frame: pickId(AVATAR.frames, o.frame != null ? o.frame : o.avatarFrame, 'basic'),
      bg: pickId(AVATAR.bgs, o.bg != null ? o.bg : o.avatarBg, 'plain'),
      badge: badge
    };
  }

  /* 프로필·매칭프로필·내 계정 어디서든 같은 모양으로 꺼냅니다 */
  function avatarOf(p) {
    p = p || {};
    var t = p.theme || {};
    return normalizeAvatar({
      avatarPhoto: p.avatarPhoto || p.photo || t.avatarPhoto,
      avatar: p.avatar || p.emoji || t.avatar,
      avatarFrame: p.avatarFrame || p.frame || t.avatarFrame,
      avatarBg: p.avatarBg || p.bg || t.avatarBg,
      avatarBadge: p.avatarBadge || p.badge || t.avatarBadge
    });
  }

  /* ---------- 꾸미기 해금 (하트 소모처) ----------
   * 프레임·배지 일부는 하트로 영구 해금합니다. 무료(0)는 지금처럼 바로 씁니다.
   * 해금 기록은 기존 '꾸미기구매' 행을 그대로 재사용하고, '대상' 칸에
   * frame:gold · badge:star 처럼 남깁니다(테마는 예전처럼 th_court 같은 테마 ID). */
  var DECO_PRICES = {
    'frame:court': 0, 'frame:royal': 1, 'frame:sakura': 1, 'frame:gold': 2, 'frame:neon': 2,
    'badge:racket': 0, 'badge:butterfly': 0, 'badge:fire': 1, 'badge:star': 1, 'badge:medal': 2, 'badge:crown': 2,
    /* bm-v1.64.0 — 하트 부스트: 한 번 열면 계속 쓰는 출석·광고 +1 (소유는 꾸미기구매 행) */
    'boost:heart': 3,
    /* bm-v1.64.0 — 인스타 대회 인증 카드의 챔피언 골드 프레임(하트 2개, 한 번 열면 계속) */
    'card:champ': 2,
    /* bm-v1.73.0 — 30일 연속 출석 챔피언 배지(연속 30일이면 무료 해금, 그 전에는 하트 3개) */
    'badge:champ': 3
  };
  var BADGE_IDS = { '': '', '🏸': 'racket', '🦋': 'butterfly', '🔥': 'fire', '⭐': 'star', '🥇': 'medal', '👑': 'crown', '🏆': 'champ' };
  var BADGE_BY_ID = { racket: '🏸', butterfly: '🦋', fire: '🔥', star: '⭐', medal: '🥇', crown: '👑', champ: '🏆' };

  /* 연속 출석으로 무료 해금되는 꾸미기 — 매일 돌아올 이유(하트를 쓰지 않아도 됨) */
  var STREAK_UNLOCKS = [
    { days: 3, id: 'badge:star', label: '3일 연속 출석 배지' },
    { days: 7, id: 'badge:medal', label: '7일 연속 출석 배지' },
    { days: 14, id: 'frame:gold', label: '14일 연속 금빛 프레임' },
    /* bm-v1.73.0 — 30일을 채운 사람에게만 열리는 챔피언 배지(🏆) */
    { days: 30, id: 'badge:champ', label: '30일 연속 출석 챔피언 배지' }
  ];

  function frameById(id) {
    return AVATAR.frames.filter(function (f) { return f.id === id; })[0] || null;
  }

  function frameName(id) {
    var f = frameById(id);
    return f ? f.name : '';
  }

  /* 화면 값(프레임 ID · 배지 이모지) → 저장·해금에 쓰는 꾸미기 ID */
  function decoId(kind, value) {
    if (kind === 'frame') return frameById(value) ? 'frame:' + value : '';
    if (kind === 'badge') {
      var id = BADGE_IDS[String(value == null ? '' : value)];
      return id ? 'badge:' + id : '';
    }
    /* bm-v1.64.0 — 하트 부스트(출석·광고 +1). value 는 'heart' 하나뿐입니다 */
    if (kind === 'boost') return String(value || 'heart') === 'heart' ? 'boost:heart' : '';
    /* bm-v1.64.0 — 대회 인증 카드 프레임(챔피언 골드). value 는 'champ' 하나뿐입니다 */
    if (kind === 'card') return String(value || 'champ') === 'champ' ? 'card:champ' : '';
    return '';
  }

  function decoPrice(id) {
    return DECO_PRICES[String(id || '')] || 0;
  }

  function badgeEmoji(id) {
    return BADGE_BY_ID[String(id || '')] || '';
  }

  function badgeLabel(id) {
    var names = { racket: '라켓', butterfly: '나비', fire: '불꽃', star: '별', medal: '메달', crown: '왕관', champ: '챔피언' };
    return names[String(id || '')] || '';
  }

  function decoName(id) {
    var s = String(id || '');
    if (s.indexOf('frame:') === 0) return '프레임 · ' + frameName(s.slice(6));
    if (s.indexOf('badge:') === 0) return '배지 · ' + badgeLabel(s.slice(6));
    if (s === 'boost:heart') return '하트 부스트';
    if (s === 'card:champ') return '대회 카드 · 챔피언 프레임';
    return s;
  }

  /* ---------- 커스텀 라켓 파츠 이름 (2026-12-19 12:00 점검 ①) ----------
   * '꾸미기구매' 행의 target 은 프로필 꾸미기(frame:gold · badge:star)와
   * 커스텀 라켓 파츠(slot:id — charm:wing_tag · frame:cobalt_carbon …)가 같은 칸을 씁니다.
   * 하트 내역에 '꾸미기 구매 · charm:wing_tag'처럼 내부 ID 가 그대로 보이던 것을
   * '꾸미기 구매 · 에메랄드 윙 참' 같은 한글 파츠 이름으로 읽게 바꿉니다.
   *  · 스매시 이펙트(effect:)는 기존 '스매시 이펙트 해금' 문구를 그대로 씁니다.
   *  · 'frame:gold'처럼 프로필 프레임과 이름이 겹치는 대상은 낸 하트 수(가격)로 가려냅니다. */
  var RACKET_SLOT_KO = {
    frame: '프레임', string: '거트', grip: '그립', stencil: '스텐실',
    charm: '참', effect: '효과', motion: '모션', body: '바디'
  };

  function racketPartTarget(target, row) {
    var s = String(target || '');
    var at = s.indexOf(':');
    if (at < 1) return null;
    var slot = s.slice(0, at), id = s.slice(at + 1);
    if (!id || !RACKET_SLOT_KO[slot] || slot === 'effect') return null;
    var RC = (typeof BM !== 'undefined' && BM && BM.racketcustom) ? BM.racketcustom : null;
    if (!RC || typeof RC.itemOf !== 'function') return null;
    var item = null;
    try { item = RC.itemOf(slot, id); } catch (e) { item = null; }
    if (!item) return null;
    /* 프로필 프레임과 라켓 프레임이 같은 'frame:gold' 를 씁니다 — 낸 하트로 구분 */
    if (slot === 'frame' && frameById(id)) {
      var deco = decoPrice(s);
      if (deco > 0) {
        var paid = Number(row && row.likes) || 0;
        var rkPrice = (typeof RC.priceOf === 'function' ? RC.priceOf('frame', id) : (item.heart || 0)) || 0;
        if (!(paid && rkPrice && paid === rkPrice && paid !== deco)) return null;
      }
    }
    return { slot: slot, id: id, name: String(item.name || ''), label: RACKET_SLOT_KO[slot] };
  }

  /* 하트 내역 한 줄에 붙일 파츠 이름 — '에메랄드 윙 참' */
  function racketPartName(part) {
    if (!part) return '';
    return part.name ? part.name + ' ' + part.label : part.label;
  }

  /* 연속 출석으로 무료 해금된 꾸미기 ID 목록 */
  function streakUnlocked(days) {
    var d = Math.max(0, Number(days) || 0);
    return STREAK_UNLOCKS.filter(function (m) { return d >= m.days; }).map(function (m) { return m.id; });
  }

  /* 꾸미기 소유 여부: 무료 · 이미 샀음 · 연속 출석 해금 */
  function ownsDeco(idx, userKey, id, streakDays) {
    var target = String(id || '');
    if (!target) return true;
    if (decoPrice(target) <= 0) return true;
    if (streakUnlocked(streakDays).indexOf(target) >= 0) return true;
    return listOf(idx, '꾸미기구매', userKey).some(function (h) { return String(h.target || '') === target; });
  }

  /* ---------- 하트 부스트 (bm-v1.64.0) ----------
   * 출석·광고로 하트를 받을 때마다 +1 더 쌓이는 꾸미기입니다.
   *  · 소유: '꾸미기구매' 행 target='boost:heart' (한 번 열면 계속)
   *  · 켜기/끄기: 프로필 꾸미기 JSON의 boost(1/0) — 새 칸을 만들지 않습니다
   *  · 보너스는 적립 행(likes)에 그대로 적히므로 원장·서버가 같은 숫자를 셉니다
   *    (나중에 부스트를 켜도 지난 출석·광고에 소급되지 않습니다). */
  var BOOST_ID = 'boost:heart';
  var BOOST_BONUS = 1;

  function heartBoost(idx, userKey, theme) {
    var owned = listOf(idx, '꾸미기구매', userKey).some(function (h) {
      return String(h.target || '') === BOOST_ID;
    });
    var th = theme || (userKey ? (profileOf(idx, userKey).theme || {}) : {}) || {};
    var equipped = !!(owned && th.boost);
    return {
      id: BOOST_ID,
      price: decoPrice(BOOST_ID),
      owned: owned,
      equipped: equipped,
      bonus: equipped ? BOOST_BONUS : 0,
      checkinReward: HEART_RULES.CHECKIN + (equipped ? BOOST_BONUS : 0),
      adReward: HEART_RULES.AD_REWARD + (equipped ? BOOST_BONUS : 0)
    };
  }

  /* 연속 출석 일수 — 오늘(또는 어제)까지 이어진 날 수 */
  function checkinStreak(idx, userKey, nowMs) {
    var days = U.uniq(listOf(idx, '출석하트', userKey).map(dateKeyOf)).sort().reverse();
    if (!days.length) return 0;
    var today = U.ymd(new Date(nowMs || Date.now()));
    var gap = Math.round((U.parseYmd(today) - U.parseYmd(days[0])) / 86400000);
    if (gap > 1) return 0;
    var n = 1;
    for (var i = 1; i < days.length; i++) {
      if (Math.round((U.parseYmd(days[i - 1]) - U.parseYmd(days[i])) / 86400000) === 1) n++;
      else break;
    }
    return n;
  }

  /* 다음 연속 출석 목표 — 하트 카드에 "3일까지 1일" 처럼 보여 줍니다 */
  function nextStreakMilestone(days) {
    var d = Math.max(0, Number(days) || 0);
    for (var i = 0; i < STREAK_UNLOCKS.length; i++) {
      if (d < STREAK_UNLOCKS[i].days) {
        return { days: STREAK_UNLOCKS[i].days, left: STREAK_UNLOCKS[i].days - d, label: STREAK_UNLOCKS[i].label };
      }
    }
    return null;
  }

  var VOCAB = {
    grades: GRADES,
    levels: GRADES,                 /* 예전 이름 호환 */
    genders: GENDERS,
    styles: STYLES,
    legacyLevels: ['초보용', '일반부', '상급', '선수부'],
    disciplines: ['복식', '단식', '혼합복식'],
    done: ['스트록', '벽치기', '런닝', '코어', '풋워크', '스매시', '게임', '웨이트'],
    gameModes: [11, 15, 21, 25],   /* 게임 점수 입력의 점수제 (2026-12-08 11·15점제 추가) */
    weakness: ['드라이브', '헤어핀', '드롭', '클리어', '스매시', '풋워크', '서브', '리시브', '수비'],
    pain: ['목', '어깨', '허리', '팔꿈치', '무릎', '손목', '아킬레스건', '발목'],
    regions: ['서울', '경기', '인천', '부산', '대구', '광주', '대전', '기타'],
    genderFilter: ['전체'].concat(GENDERS.slice(0, 2)),
    availability: ['평일 저녁', '주말', '평일 낮', '무관'],
    experience: ['1년 미만', '1~2년', '2~5년', '5년 이상']
  };

  /* ============================================================
   * 하트 경제 규칙 — 앱과 브리지(APPS_SCRIPT_BRIDGE.gs CONFIG)가 같은 값이어야 합니다.
   *  적립: 가입 기본 3 / 출석 1(하루 1회) / 광고 1(하루 5회, 30초 간격) /
   *        선물 받음 1 / 하트 합치기 N
   *  사용: 매칭 신청 2 / 하트 선물 1
   *  테마는 bm-v1.57.0부터 모두 무료입니다 — 하트로 여는 테마가 없습니다.
   *  (가격 칸은 예전 기기의 구매 기록·원장 계산을 그대로 읽으려고 0으로 남겨 둡니다.)
   * ============================================================ */
  var HEART_RULES = {
    BASE: 3,
    CHECKIN: 1,
    CHECKIN_PER_DAY: 1,
    /* 7일 연속 출석을 채운 날의 보너스 하트 (bm-v1.36.0) — 출석 보상 1개에 더해 2개 */
    STREAK_7_BONUS: 2,
    AD_REWARD: 1,
    AD_PER_DAY: 5,
    AD_COOLDOWN_SEC: 30,
    MATCH_COST: 2,
    GIFT_COST: 1,
    THEME_PRICES: { th_def: 0, th_night: 0, th_court: 0, th_sakura: 0 }
  };

  /* 오늘의 하트 부스트 (bm-v1.73.0) — 하루 첫 광고 한 편에 +1 (하루 1회)
   *  · 하트 부스트(영구 +1)와 달리 무료이고 매일 새로 생깁니다.
   *  · 중복 방지 키는 '그날' 하나: 그날 첫 광고 행에서만 원장이 한 줄을 더합니다. */
  var DAILY_BOOST = { amount: 1, label: '첫 광고 보너스' };

  function adDailyBoost(idx, userKey, nowMs) {
    var today = U.ymd(new Date(nowMs || Date.now()));
    var used = listOf(idx, '광고하트', userKey).some(function (h) { return dateKeyOf(h) === today; });
    return { amount: DAILY_BOOST.amount, label: DAILY_BOOST.label, usedToday: used, available: !used };
  }

  /* 연속 출석 보너스를 주는 주기(일) — 예전 7일 규칙(구버전 호환용 이름) */
  var STREAK_BONUS_DAYS = 7;

  /* 연속 출석 보너스 구간 (bm-v1.64.0)
   *  3일 +1 · 7일 +2 · 14일 +3, 그 뒤로는 14일마다 +3 (28·42…).
   *  · 지급은 원장(heartLedger)이 출석 날짜의 연속을 매번 다시 세어 한 번만 더합니다(멱등).
   *  · 같은 구간이 두 번 들어가지 않게 '그 보너스를 받은 날짜'를 키로 씁니다
   *    (streakClaimKey). 하루에 보너스는 한 번뿐이라 달력 날짜가 곧 중복 방지 키입니다. */
  /* 연속 출석 보너스 (bm-v1.73.0 — 3·7·14·30일, 그 뒤 14일마다 +3)
   *  · 30일은 하트 +5 — 한 달을 채운 사람에게 가장 큰 보상.
   *  · 30일 뒤로는 예전처럼 14일마다(42·56…) +3을 한 번씩 더 줍니다. */
  var STREAK_BONUSES = [
    { days: 3, amount: 1 },
    { days: 7, amount: 2 },
    { days: 14, amount: 3 },
    { days: 30, amount: 5 }
  ];
  var STREAK_BONUS_REPEAT_DAYS = 14;

  /* 14일마다 반복되는 보너스의 값 — 30일 칸이 생겨도 반복은 14일 값(+3) 그대로 */
  function streakRepeatAmount() {
    for (var i = 0; i < STREAK_BONUSES.length; i++) {
      if (STREAK_BONUSES[i].days === STREAK_BONUS_REPEAT_DAYS) return STREAK_BONUSES[i].amount;
    }
    return STREAK_BONUSES[0].amount;
  }

  /* bm-v1.57.0 — 테마 4종 모두 무료. 나이트·기본 코트·사쿠라·라임 코트를
   * 하트 없이 MY › 테마·시작 화면에서 바로 고릅니다. */
  var THEMES = [
    { id: 'th_def', name: '기본 코트', hint: '깔끔한 그린', price: 0 },
    { id: 'th_night', name: '나이트', hint: '어두운 네이비', price: 0 },
    { id: 'th_court', name: '라임 코트', hint: '형광 라임 포인트', price: 0 },
    { id: 'th_sakura', name: '사쿠라', hint: '핑크 라이트', price: 0 }
  ];

  /* ---------- 컨디션 5단계 (bm-v1.56.0) ----------
   * 저장은 예전처럼 1~10 숫자 그대로입니다(기존 일지·AI 계산·평균 컨디션 그대로).
   * 입력 화면만 5개 구간으로 접어, 엄지로 한 번에 고르게 했습니다.
   *   · 구간을 누르면 그 구간의 대표 점수(2·4·6·8·10)로 저장됩니다.
   *   · 예전에 1·3·5·7·9처럼 저장된 일지를 고치면, 그 숫자가 속한 구간이 켜집니다. */
  var CONDITION_BANDS = [
    { id: 'rest', min: 1, max: 2, score: 2, short: '회복', label: '오늘은 회복이 먼저', hint: '피로가 쌓였어요 · 충분히 쉬어요' },
    { id: 'light', min: 3, max: 4, score: 4, short: '가볍게', label: '가볍게 몸 풀기', hint: '무리하지 않고 가볍게' },
    { id: 'normal', min: 5, max: 6, score: 6, short: '무난', label: '무난한 컨디션', hint: '평소대로 적당한 강도' },
    { id: 'go', min: 7, max: 8, score: 8, short: '고강도', label: '오늘은 제대로 달리자', hint: '고강도 훈련 가능' },
    { id: 'best', min: 9, max: 10, score: 10, short: '최고', label: '컨디션 최고!', hint: '최고의 타이밍' }
  ];

  function condBandOf(score) {
    if (score == null || score === '') return null;
    var n = Number(score);
    if (!isFinite(n)) return null;
    n = Math.round(n);
    for (var i = 0; i < CONDITION_BANDS.length; i++) {
      if (n >= CONDITION_BANDS[i].min && n <= CONDITION_BANDS[i].max) return CONDITION_BANDS[i];
    }
    /* 0이나 11처럼 범위를 벗어난 옛 값도 가장 가까운 끝 구간으로 붙여 줍니다 */
    return n < CONDITION_BANDS[0].min ? CONDITION_BANDS[0] : CONDITION_BANDS[CONDITION_BANDS.length - 1];
  }

  function condBandById(id) {
    for (var i = 0; i < CONDITION_BANDS.length; i++) {
      if (CONDITION_BANDS[i].id === id) return CONDITION_BANDS[i];
    }
    return null;
  }

  /* 구간 → 저장 점수 (없는 id면 null) */
  function condScoreOf(id) {
    var b = condBandById(id);
    return b ? b.score : null;
  }

  /* 화면에 쓰는 구간 표기: 5~6점 */
  function condRangeText(score) {
    var b = condBandOf(score);
    return b ? b.min + '~' + b.max + '점' : '';
  }

  /* ---------- 시작 화면 앱 분위기 3종 (bm-v1.56.0) ----------
   * MY › 테마와 같은 저장(me.theme.theme)이라 고르는 즉시 화면 전체가 바뀝니다. */
  var ONB_THEMES = [
    { id: 'th_night', note: '다크 코트 · 눈이 편한 어두운 화면' },
    { id: 'th_def', note: '라이트 · 밝은 화이트 화면' },
    { id: 'th_sakura', note: '사쿠라 핑크 · 부드러운 핑크 화면' }
  ];

  function onbThemes() {
    return ONB_THEMES.map(function (t) {
      var def = themeById(t.id) || {};
      return {
        id: t.id, name: def.name || t.id, hint: def.hint || '',
        note: t.note, price: themePrice(t.id)
      };
    });
  }

  /* 여성이라고 골랐을 때만 사쿠라에 '추천' 배지를 답니다 — 강제 적용은 하지 않습니다. */
  function onbThemeRecommended(themeId, gender) {
    return themeId === 'th_sakura' && normalizeGender(gender) === '여성';
  }

  var BASE_HEARTS = HEART_RULES.BASE;            // 가입 축하 하트 (구버전 호환)
  var HEART_COST_MATCH = HEART_RULES.MATCH_COST; // 1:1 매칭 신청 비용

  var JSON_TYPES = { '매칭프로필': 1, '코치신청': 1, '멘토신청': 1, '매칭신청': 1, '코치피드백': 1, '계획': 1, '게스트신청': 1, '신고': 1 };

  /* 커뮤니티 말머리(주제 태그) — 시트 칸을 늘리지 않고 '훈련계획' 칸에
   * {"topic":"게스트 모집"} 로 적습니다(예전 글은 주제가 없으므로 아래에서 자동 판별).
   * 2026-11-21 (bm-v1.37.2): '번개'라는 이름을 사용자가 '게스트 모집'으로 바꿨습니다.
   * 2026-12-08 저녁 점검: '⚡ 번개'(당일 가볍게 한 게임 구하기)를 따로 더했습니다.
   *  · 저장 값은 '번개 모임'입니다 — 예전 '번개'(→ 게스트 모집)와 섞이지 않게 다른 값을 씁니다. */
  var POST_TOPICS = ['자유', '후기', '체육관 후기', '게스트 모집', '번개 모임', '용품', '일지'];

  /* '⚡ 번개' — 오늘 가볍게 칠 동호인을 구하는 짧은 글. 화면 이름표만 '⚡ 번개'입니다. */
  var BOLT = {
    topic: '번개 모임',
    label: '⚡ 번개',
    hint: '오늘 가볍게 칠 사람 구하기 · 시간·장소만 한 줄',
    placeholder: '오늘 저녁 7시 ○○체육관, 한 게임 하실 분?'
  };

  /* 2026-12-09 12:00 점검 — 급히 번개를 올릴 때 시간·체육관을 손으로 치지 않게 하는 빠른 칩.
   *  · 저장값은 지금처럼 본문 글자 하나입니다(새 시트 칸·Supabase 컬럼 없음).
   *    칩으로 고른 시간·체육관은 올릴 때 본문 앞머리에 '오늘 19시 · 나래울 배드민턴장 · …'으로 붙습니다.
   *  · 이미 지난 '오늘' 시간대는 화면에서 흐리게 막습니다(모집 일시 칩과 같은 규칙). */
  var BOLT_QUICK = {
    hours: [18, 19, 20, 21],   /* 오늘 이 시간들 */
    nextHours: [19],           /* 내일 이 시간들 */
    /* 2026-12-11 12:00 점검 — "번개 글쓰기에 시간·체육관 칩은 있는데 몇 명·어느 급수인지 고르는 칩이 없다"
     *  · 게스트 모집과 같은 값 이름(cap·level)을 썼지만 저장은 지금처럼 본문 글자 앞머리입니다
     *    (새 시트 칸·Supabase 컬럼 없음). */
    caps: ['2', '4', '6'],
    tail: '한 게임 하실 분?'
  };

  /* 빠른 선택 칩 목록 — 지금 시각을 받아 '오늘 N시'·'내일 N시'와 지남 여부를 만듭니다 */
  function boltQuickWhens(nowMs) {
    var now = (nowMs instanceof Date) ? nowMs : new Date(nowMs == null ? Date.now() : nowMs);
    if (isNaN(now.getTime())) now = new Date();
    var out = [];
    BOLT_QUICK.hours.forEach(function (h) {
      out.push({ label: '오늘 ' + h + '시', value: '오늘 ' + h + '시', past: h <= now.getHours() });
    });
    BOLT_QUICK.nextHours.forEach(function (h) {
      out.push({ label: '내일 ' + h + '시', value: '내일 ' + h + '시', past: false });
    });
    return out;
  }

  /* 번개 빠른 선택 값 — 비어 있어도 그냥 글이 됩니다 */
  function normalizeBolt(b) {
    b = b || {};
    var out = { when: tidyText(b.when, 20), place: tidyText(b.place, 30), cap: '', level: '' };
    /* 몇 명 — 게스트 모집과 같은 규칙(1~99) */
    var cap = String(b.cap == null ? '' : b.cap).replace(/[^0-9]/g, '').slice(0, 3);
    if (cap) out.cap = String(U.clamp(parseInt(cap, 10), 1, 99));
    /* 급수 — 정해 둔 칩 중 하나만, '무관'은 빈 값(=적지 않음) */
    var lv = tidyText(b.level, 10);
    out.level = (lv && lv !== '무관' && MEET.levelChips.indexOf(lv) >= 0) ? lv : '';
    return out;
  }

  function boltFilled(b) {
    var n = normalizeBolt(b);
    return !!(n.when || n.place || n.cap || n.level);
  }

  /* 고른 칩을 글 앞머리 한 줄로 — '오늘 19시 · 나래울 배드민턴장 · 4명 · 급수 C조' */
  function boltHead(b) {
    var n = normalizeBolt(b);
    return [n.when, n.place, n.cap ? n.cap + '명' : '', n.level ? '급수 ' + n.level : ''].filter(Boolean).join(' · ');
  }

  /* 본문 한 줄 — 고른 시간·체육관·인원·급수가 앞에 서고, 쓴 글이 뒤에 이어집니다.
   *  · 본문을 비워 두고 칩만 골라도 글이 됩니다(tail 한 줄이 붙습니다). */
  function boltBody(b, text) {
    var head = boltHead(b);
    var t = String(text == null ? '' : text).trim();
    if (!head) return t;
    return t ? head + ' · ' + t : head + ' · ' + BOLT_QUICK.tail;
  }

  /* 예전에 저장된 말머리·방 이름 — 새 이름('게스트 모집')으로 읽어 줍니다.
   * 이미 시트·Supabase에 '"topic":"번개"'로 들어간 글도 모집 카드·단체방이 그대로 뜨게 합니다. */
  var LEGACY_TOPICS = { '번개': '게스트 모집', '번개모집': '게스트 모집', '번개 모집': '게스트 모집' };

  /* 모집 글('게스트 모집' 말머리)에서 쓰는 이름표.
   * 나중에 말머리 이름을 바꾸면 이 한 곳만 고치면 화면 문구가 따라갑니다. */
  var MEET = {
    topic: '게스트 모집',
    cardLabel: '게스트 모집',
    roomLabel: '게스트 모집 단체방',
    /* v1.43.0 — '참여 문의'(바로 들어가기)는 '참여 신청'(수락제)으로 바뀌었습니다.
     * 예전 문구는 예전 글·옛 기기 화면과 섞이지 않게 남겨 둡니다. */
    joinLabel: '참여 신청',
    legacyJoinLabel: '참여 문의',
    openLabel: '단체방 열기',
    closedLabel: ST.closed || '마감',
    waitLabel: '대기 문의',
    waitTopic: '대기하고 싶어요!',
    /* 게스트비 (bm-v1.40.1) — 모집할 때 '얼마 받는지'를 한 칸에 적습니다.
     * 숫자·글자 그대로 적게 두고(없음·5천원·1만원 등), 빠르게 누르는 칩만 정해 둡니다. */
    feeLabel: '게스트비',
    feeNone: '없음',
    feeChips: ['없음', '5천원', '1만원'],
    /* 2026-11-30 — 모집 급수 (동호인 모임에서 가장 먼저 보는 조건)
     *  · 예전엔 급수를 적을 곳이 없어 초심·C조가 섞여 들어갔습니다.
     *  · '무관'은 빈 값으로 정리해 카드에 따로 쓰지 않습니다(기본). */
    levelLabel: '모집 급수',
    levelChips: ['무관', '초심', 'D조', 'C조', 'B조', 'A조 이상'],
    /* 2026-12-16 점심 점검 ③ — 동호회에서 자주 구하는 인접 급수 범위를 한 번에.
     *  · 저장은 지금처럼 meet.level 글자 하나입니다('초심~D조' — 새 칸·새 행 없음).
     *  · 낮은 급수 → 높은 급수 순서(초심 → A조 이상)로 적습니다. */
    levelRanges: ['초심~D조', 'D조~C조', 'C조~B조', 'B조~A조 이상'],
    /* v1.43.0 — 바로 들어가던 '참여 문의'를 '참여 신청 → 수락'으로 바꿉니다 */
    applyLabel: '참여 신청',
    pendingLabel: '신청 대기 중',
    /* bm-v1.48.0 — 글쓴이가 단체방을 통째로 지웁니다(글도 함께 내려감) */
    deleteLabel: '방 삭제',
    deleteNoLabel: '그대로 두기',
    /* 2026-12-10 12:00 점검 — 정원이 차기 전에도 글쓴이가 모집을 끝낼 수 있게(조기 마감) */
    closeLabel: '모집 마감하기',
    reopenLabel: '모집 다시 열기',
    /* 2026-12-11 12:00 점검 — 이미 지난 일시의 모집 글(참여 신청을 받지 않음) */
    endedLabel: ST.ended || '종료'
  };

  function normalizeTopic(v) {
    var s = String(v == null ? '' : v).trim();
    if (LEGACY_TOPICS[s]) return LEGACY_TOPICS[s];
    return POST_TOPICS.indexOf(s) >= 0 ? s : '자유';
  }

  /* 날짜와 본문이 붙은 글을 읽기 좋게 (2026-12-07 저녁 점검 → 2026-12-12 아침 점검 ③ → 2026-12-16 점심 점검 ②)
   *  옛 버전이 남긴 일지 공유 글은 '12/3컨디션 6/10 · 아픈 곳 무릎'처럼
   *  날짜·본문 사이가 붙어 저장됐습니다(새 글은 '12/3 컨디션 6/10 …'로 나갑니다).
   *  저장된 글자는 건드리지 않고, 화면에 그릴 때만 날짜 뒤에 한 칸을 띄웁니다.
   *  2026-12-12 — 날짜 앞에 이모지·기호가 짧게 붙은 글('🏸 12/3컨디션 …')도
   *  같은 규칙으로 띄웁니다.
   *  2026-12-16 — 날짜와 본문 사이를 구분점(' · ')이 아니라 자연스러운 띄어쓰기 한 칸으로
   *  바꿉니다('12/3 컨디션 6/10'). */
  /* 2026-12-14 아침 점검 ② — 옛 글에는 요일이 붙은 날짜('12/3(수)컨디션')도 있습니다.
   * 요일 괄호가 붙은 날짜를 먼저 보고, 괄호 없는 날짜는 '(' 를 앞에 두지 않게 합니다
   * (그래야 '12/3(수) 19:00' 의 날짜와 요일 사이를 건드리지 않음). */
  var DAY_GAP_HEAD_WD = /^(\d{1,2}\/\d{1,2}\s*\([일월화수목금토]\))(?=[^\s\d])/;
  var DAY_GAP_HEAD = /^(\d{1,2}\/\d{1,2})(?=[^\s\d(])/;
  var DAY_GAP_MARK_WD = /^([^\d\s가-힣A-Za-z]{1,3}\s*)(\d{1,2}\/\d{1,2}\s*\([일월화수목금토]\))(?=[^\s\d])/;
  var DAY_GAP_MARK = /^([^\d\s가-힣A-Za-z]{1,3}\s*)(\d{1,2}\/\d{1,2})(?=[^\s\d(])/;
  /* 2026-12-22 아침 점검 ① — 12/4 이전 일지 공유 글은 날짜 줄과 본문 줄이 줄바꿈으로
   * 나뉘어 저장됐습니다('12/3\n컨디션 6/10 · 아픈 곳 무릎').
   * 화면에서는 줄바꿈이 <br> 로 바뀌어 '12/3'과 '컨디션 …'이 서로 다른 줄로 갈렸고,
   * 글자만 읽으면 '12/3컨디션 6/10 · 아픈 곳 무릎'처럼 붙어 보였습니다.
   * 날짜만 있는 첫 줄이면 다음 줄을 한 칸 띄워 한 줄로 잇습니다('12/3 컨디션 6/10 · 아픈 곳 무릎'). */
  var DAY_NL_HEAD_WD = /^(\d{1,2}\/\d{1,2}\s*\([일월화수목금토]\))[ \t]*\r?\n\s*(?=[^\s])/;
  var DAY_NL_HEAD = /^(\d{1,2}\/\d{1,2})[ \t]*\r?\n\s*(?=[^\s])/;
  var DAY_NL_MARK_WD = /^([^\d\s가-힣A-Za-z]{1,3}\s*)(\d{1,2}\/\d{1,2}\s*\([일월화수목금토]\))[ \t]*\r?\n\s*(?=[^\s])/;
  var DAY_NL_MARK = /^([^\d\s가-힣A-Za-z]{1,3}\s*)(\d{1,2}\/\d{1,2})[ \t]*\r?\n\s*(?=[^\s])/;
  function tidyDayGap(text) {
    return String(text == null ? '' : text)
      .replace(DAY_NL_HEAD_WD, '$1 ')
      .replace(DAY_NL_HEAD, '$1 ')
      .replace(DAY_NL_MARK_WD, '$1$2 ')
      .replace(DAY_NL_MARK, '$1$2 ')
      .replace(DAY_GAP_HEAD_WD, '$1 ')
      .replace(DAY_GAP_HEAD, '$1 ')
      .replace(DAY_GAP_MARK_WD, '$1$2 ')
      .replace(DAY_GAP_MARK, '$1$2 ');
  }

  /* ---------- 커뮤니티 '체육관 후기' (bm-v1.79.0) ----------
   * 동호인이 가장 자주 묻는 것 — "여기 바닥 안 미끄럽나요? 주차 되나요?"를
   * 말머리 아래 네 칸으로 한 번에 남깁니다.
   *  · 말머리와 후기 값은 '훈련계획' 칸 JSON({"topic":"체육관 후기","gym":{...}})에 적어
   *    시트 26칸·Supabase 스키마를 늘리지 않습니다(게스트 모집과 같은 방식).
   *  · 바닥·조명·주차·샤워는 '좋아요 / 보통 / 아쉬워요' 셋 중 하나이고 비워도 됩니다.
   *  · 본문에도 같은 내용을 사람이 읽는 문장으로 넣어, 예전 앱·다른 기기에서도 그대로 보입니다. */
  var GYM_REVIEW = {
    topic: '체육관 후기',
    label: '체육관 후기',
    nameMax: 30,
    scale: ['좋아요', '보통', '아쉬워요'],
    fields: [
      { key: 'floor', label: '바닥' },
      { key: 'light', label: '조명' },
      { key: 'parking', label: '주차' },
      { key: 'shower', label: '샤워' }
    ]
  };

  function normalizeGymReview(g) {
    var out = { name: '' };
    GYM_REVIEW.fields.forEach(function (f) { out[f.key] = ''; });
    if (!g || typeof g !== 'object') return out;
    out.name = meetLine(g.name, GYM_REVIEW.nameMax);
    GYM_REVIEW.fields.forEach(function (f) {
      var v = String(g[f.key] == null ? '' : g[f.key]).trim();
      out[f.key] = GYM_REVIEW.scale.indexOf(v) >= 0 ? v : '';
    });
    return out;
  }

  /* 한 칸이라도 적었는지 — 체육관 이름만 적어도 후기로 올라갑니다 */
  function gymReviewFilled(g) {
    if (!g) return false;
    if (String(g.name || '').trim()) return true;
    return GYM_REVIEW.fields.some(function (f) { return !!String(g[f.key] || '').trim(); });
  }

  /* 글에서 후기 값 읽기 — 없으면 null (화면용 글은 gym, 저장 글은 plan.gym) */
  function gymReviewOf(post) {
    var g = (post && post.gym) || (post && post.plan && post.plan.gym);
    if (!g) return null;
    var out = normalizeGymReview(g);
    return gymReviewFilled(out) ? out : null;
  }

  /* 카드·글에 쓰는 한 줄 — '바닥 좋아요 · 조명 보통 · 주차 아쉬워요' */
  function gymReviewText(g) {
    var r = normalizeGymReview(g);
    return GYM_REVIEW.fields.filter(function (f) { return r[f.key]; })
      .map(function (f) { return f.label + ' ' + r[f.key]; }).join(' · ');
  }

  /* 글 본문 — 체육관 이름 · 네 칸 요약 · 사람이 쓴 한 줄 (본문 300자 안) */
  function gymReviewBody(g, text) {
    var r = normalizeGymReview(g);
    var lines = [];
    if (r.name) lines.push('🏟️ ' + r.name);
    var t = gymReviewText(r);
    if (t) lines.push(t);
    var body = String(text == null ? '' : text).trim();
    if (body) lines.push(body);
    return clampText(lines.join('\n'), 300).trim();
  }

  /* 커뮤니티 '게스트 모집' 모집 정보 — 언제 · 어디 · 몇 명(예전 '번개' 글 포함).
   * 말머리와 같이 '훈련계획' 칸의 {"topic":"게스트 모집","meet":{...}}로 적어 시트 26칸을 늘리지 않습니다.
   * 모두 비워 두면 일반 글과 똑같이 올라갑니다(선택 입력). */
  var MEET_MAX = 30;          /* 언제·어디 글자 수 */
  var MEET_FEE_MAX = 12;      /* 게스트비 글자 수 ('없음'·'1만원'·'10,000원' 정도) */

  function meetLine(v, max) {
    return String(v == null ? '' : v).replace(/\s+/g, ' ').trim().slice(0, max || MEET_MAX);
  }

  /* 모집 급수 값 — 단일 급수(초심·D조…) 또는 인접 급수 범위(초심~D조…)
   *  · '무관'·빈 값·모르는 값은 빈 문자열(적지 않음)로 정리합니다.
   *  · 범위는 낮은 급수부터(초심 → A조 이상) 차례로 맞춥니다('D조~초심' → '초심~D조'). */
  function meetLevelValue(v) {
    var s = meetLine(v, 14);
    if (!s || s === '무관') return '';
    if (MEET.levelChips.indexOf(s) >= 0) return s;
    var m = /^([^~]+?)\s*~\s*([^~]+)$/.exec(s);
    if (!m) return '';
    var a = m[1].trim(), b = m[2].trim();
    var ia = MEET.levelChips.indexOf(a), ib = MEET.levelChips.indexOf(b);
    if (ia <= 0 || ib <= 0 || ia === ib) return '';
    return ia < ib ? a + '~' + b : b + '~' + a;
  }

  function normalizeMeet(m) {
    var out = { when: '', place: '', cap: '', fee: '', level: '' };
    if (!m || typeof m !== 'object') return out;
    out.when = meetLine(m.when);
    out.place = meetLine(m.place);
    /* 게스트비는 적은 그대로 둡니다 ('없음'도 하나의 값) */
    out.fee = meetLine(m.fee, MEET_FEE_MAX);
    /* 모집 급수 — 정해 둔 단일 급수나 인접 급수 범위 하나, '무관'은 빈 값(=적지 않음) */
    out.level = meetLevelValue(m.level);
    /* '몇 명'은 cap으로 적습니다. 다른 이름(max)으로 들어온 글도 같이 읽습니다. */
    var rawCap = (m.cap == null || m.cap === '') ? m.max : m.cap;
    var cap = String(rawCap == null ? '' : rawCap).replace(/[^0-9]/g, '').slice(0, 3);
    if (cap) out.cap = String(U.clamp(parseInt(cap, 10), 1, 99));
    /* 2026-12-10 12:00 점검 — 글쓴이가 정원이 차기 전에 모집을 끝낸 '조기 마감'입니다.
     *  · 마감은 글의 모집 정보(meet.closed) 한 값으로만 남깁니다(새 칸·새 행 없음).
     *  · 다시 열면 이 값을 지워 예전 글이 하나도 바뀌지 않게 합니다(없으면 그대로). */
    if (m.closed) {
      out.closed = true;
      if (m.closedAt) out.closedAt = meetLine(m.closedAt, 20);
    }
    return out;
  }

  function meetFilled(m) {
    return !!(m && (m.when || m.place || m.cap || m.fee || m.level));
  }

  /* 카드에 쓰는 한 줄 이름 — 값이 있으면 '게스트비 1만원' (없으면 빈 값) */
  function meetFeeText(m) {
    var fee = m ? String(m.fee == null ? '' : m.fee).trim() : '';
    return fee ? MEET.feeLabel + ' ' + fee : '';
  }

  /* 글에서 모집 정보만 꺼냅니다 (없으면 null) */
  function meetOf(post) {
    if (!post || !post.plan || !post.plan.meet) return null;
    var m = normalizeMeet(post.plan.meet);
    return meetFilled(m) ? m : null;
  }

  /* 모집 정보 한 줄 — 채팅 미리 채우기·안내에 씁니다 */
  function meetText(m, sep) {
    if (!meetFilled(m)) return '';
    return [m.when, m.place, m.cap ? m.cap + '명' : '', m.level ? '급수 ' + m.level : '', meetFeeText(m)].filter(Boolean).join(sep || ' · ');
  }

  /* ---------- 모집 일시 고르기 (bm-v1.48.0) ----------
   * "게스트 모집 날짜 선택할수 있게해줘 시간이랑 일일이 치기 불편해"
   *  · 예전에는 '11/23(월) 19:00~21:00'을 손으로 쳤습니다. 이제 날짜·시간 칸과
   *    빠른 선택 칩이 같은 글자를 만들어 meet.when 에 넣습니다.
   *  · 저장은 지금 그대로 한 칸(글자)이라 모집 카드·지도·참여 신청·단체방이 그대로 읽습니다.
   *    (예전에 손으로 적은 글도 parse 로 다시 칸에 채워 고칠 수 있습니다) */
  var WHEN_QUICK_DATES = [
    { key: 'today', label: '오늘' },
    { key: 'tomorrow', label: '내일' },
    { key: 'weekend', label: '이번 주말' }
  ];
  /* 자주 치는 시간대 — 한 번 누르면 시작·끝이 함께 채워집니다 */
  var WHEN_QUICK_TIMES = ['19:00~21:00', '20:00~22:00', '14:00~16:00'];

  function pad2(n) { return n < 10 ? '0' + n : '' + n; }

  /* 'HH:MM' 만 통과 — '9:00' 도 '09:00' 으로 맞춥니다 */
  function whenTime(v) {
    var m = /^(\d{1,2}):(\d{2})$/.exec(String(v == null ? '' : v).trim());
    if (!m) return '';
    var h = +m[1], mi = +m[2];
    if (h > 23 || mi > 59) return '';
    return pad2(h) + ':' + pad2(mi);
  }

  /* 날짜 칸(YYYY-MM-DD) → '11/23(월)' — 앱의 다른 날짜 표기와 같은 모양
   * 2/31 처럼 달력에 없는 날짜는 빈 값으로 돌려줍니다(3/3 으로 굴러가지 않게) */
  function whenDateLabel(dateStr) {
    var key = String(dateStr == null ? '' : dateStr).trim();
    var d = U.parseYmd(key);
    if (!d || U.ymd(d) !== key) return '';
    return (d.getMonth() + 1) + '/' + d.getDate() + '(' + U.WEEK[d.getDay()] + ')';
  }

  /* 날짜·시간 → 저장 포맷 한 줄 ('11/23(월) 19:00~21:00' · '11/23(월) 19:00' · '11/23(월)') */
  function whenCompose(dateStr, start, end) {
    var date = whenDateLabel(dateStr);
    if (!date) return '';
    var s = whenTime(start), e = whenTime(end);
    if (s && e) return s === e ? date + ' ' + s : date + ' ' + s + '~' + e;
    return s ? date + ' ' + s : date;
  }

  /* 빠른 날짜 칩 — 오늘 · 내일 · 이번 주말(다가오는 토요일). 날짜가 겹치는 칩은 빼둡니다.
   *  bm-v1.52.2 (조환비 님 피드백) — 일요일에는 '이번 주말'이 오늘(11/22)과 같은 날이라
   *  '오늘 11/22(일)'·'이번 주말 11/22(일)'이 나란히 중복됐습니다. 토요일도 마찬가지입니다.
   *  · 이미 나온 날짜와 겹치는 칩은 돌려주지 않습니다(오늘을 먼저 두므로 주말 칩만 빠짐).
   *    앞날을 고를 때는 바로 아래 날짜 칸(달력)을 그대로 쓰면 됩니다. */
  function whenQuickDates(now) {
    var base = (now instanceof Date && !isNaN(now.getTime())) ? now : new Date();
    var today = new Date(base.getFullYear(), base.getMonth(), base.getDate());
    var wd = today.getDay();
    var sat = (wd === 0 || wd === 6) ? 0 : 6 - wd;
    var seen = {};
    var out = [];
    WHEN_QUICK_DATES.forEach(function (q) {
      var d = today;
      if (q.key === 'tomorrow') d = U.addDays(today, 1);
      if (q.key === 'weekend') d = U.addDays(today, sat);
      var key = U.ymd(d);
      if (seen[key]) return;           /* 같은 날짜는 한 번만 */
      seen[key] = 1;
      out.push({ key: q.key, label: q.label, date: key, day: whenDateLabel(key) });
    });
    return out;
  }

  /* 모집 일시가 이미 지난 때인지 (2026-12-06 저녁 점검)
   *  · '오늘'을 골라 놓고 18시가 넘었는데 14:00~16:00 을 그대로 골라 올리는 일을 막습니다.
   *  · 날짜가 앞날(내일 등)이면 언제나 false — 내일로 바꾸면 같은 시간이 다시 골라집니다.
   *  · 달력 칸은 오늘부터 고를 수 있어(min=오늘), 볼 것은 '오늘의 시작 시각'입니다.
   *    시작 시각이 지났으면 지난 시간으로 봅니다(끝이 조금 남아 있어도 모집을 시작할 때가 지남).
   *  · 시간을 아직 고르지 않았으면 날짜만 봅니다(오늘은 언제나 지나지 않음).
   *  · now 를 넘기면 그 시각 기준(테스트·기기 시계 보정), 없으면 지금. */
  function whenPast(dateStr, start, now) {
    var key = String(dateStr == null ? '' : dateStr).trim();
    var d = U.parseYmd(key);
    if (!d || U.ymd(d) !== key) return false;
    var base = (now instanceof Date && !isNaN(now.getTime())) ? now : new Date();
    var today = new Date(base.getFullYear(), base.getMonth(), base.getDate()).getTime();
    var day = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
    if (day !== today) return false;
    var s = whenTime(start);
    if (!s) return false;
    var hm = s.split(':');
    var at = new Date(base.getFullYear(), base.getMonth(), base.getDate(), +hm[0], +hm[1]).getTime();
    return at <= base.getTime();
  }

  /* 모집 일시가 이미 지나 끝났는지 (2026-12-11 12:00 점검)
   *  "12/10(목) 19:00~21:00 처럼 이미 지난 글도 진행 중인 글처럼 보인다"
   *  · 적힌 한 줄(meet.when)을 그대로 읽어 마지막 시각(끝 시간 → 없으면 시작 시간 → 없으면 그날 23:59)과 견줍니다.
   *  · 날짜를 읽지 못한 글('일시는 문의해서 정해요' 등)은 false — 지났다고 단정하지 않습니다.
   *  · 마감(정원·직접 마감)과는 다른 값입니다. 지난 글은 피드에 남기고 '종료'로 흐리게 보여 줍니다. */
  function meetEnded(m, now) {
    var when = m && m.when ? String(m.when) : '';
    if (!when) return false;
    var base = (now instanceof Date && !isNaN(now.getTime())) ? now : new Date();
    var p = whenParse(when, base);
    var d = U.parseYmd(p.date);
    if (!d || U.ymd(d) !== p.date) return false;
    var hm = String(p.end || p.start || '23:59').split(':');
    var at = new Date(d.getFullYear(), d.getMonth(), d.getDate(), +hm[0], +hm[1]).getTime();
    return at < base.getTime();
  }

  /* 적힌 글자에서 날짜·시간을 다시 꺼냅니다 (예전 자유 입력도 칸에 채워 고칠 수 있게)
   * '11/23(월) 19:00~21:00' → {date:'2026-11-23', start:'19:00', end:'21:00'} */
  function whenParse(text, now) {
    var out = { date: '', start: '', end: '' };
    var s = String(text == null ? '' : text);
    if (!s.trim()) return out;
    var base = (now instanceof Date && !isNaN(now.getTime())) ? now : new Date();
    var md = /(\d{1,2})\s*\/\s*(\d{1,2})/.exec(s);
    if (md) {
      var mo = +md[1], day = +md[2];
      if (mo >= 1 && mo <= 12 && day >= 1 && day <= 31) {
        var thisYear = new Date(base.getFullYear(), mo - 1, day);
        var y = base.getFullYear();
        /* 지난날이면 다음 해로 — 올리려는 모집은 앞날입니다(12/31 → 1/1 넘김 포함) */
        if (thisYear.getTime() < base.getTime() - 180 * 86400000) y += 1;
        var d = new Date(y, mo - 1, day);
        if (d.getMonth() === mo - 1) out.date = U.ymd(d);
      }
    }
    var range = /(\d{1,2}):(\d{2})\s*[~\-–]\s*(\d{1,2}):(\d{2})/.exec(s);
    if (range) {
      out.start = whenTime(range[1] + ':' + range[2]);
      out.end = whenTime(range[3] + ':' + range[4]);
    } else {
      var one = /(\d{1,2}):(\d{2})/.exec(s);
      if (one) out.start = whenTime(one[1] + ':' + one[2]);
    }
    return out;
  }

  /* 글의 말머리: 직접 고른 값이 먼저, 없으면 일지 공유 글(target=일지 ID)은 '일지', 나머지는 '자유'
   * bm-v1.79.0 — 화면에 그리는 글(postView)에는 plan 대신 topic이 담기므로 그것도 함께 읽습니다. */
  function topicOf(post) {
    if (!post) return '자유';
    var t = post.plan && post.plan.topic;
    if (t) return normalizeTopic(t);
    if (post.topic) return normalizeTopic(post.topic);
    return post.target ? '일지' : '자유';
  }

  /* ---------- 모집 정원 (2026-11-20, bm-v1.29.0) ----------
   * '몇 명'은 새 글에서 meet.cap, 예전 글·다른 이름(meet.max)도 함께 읽습니다.
   * 참여자는 따로 행을 만들지 않고 '글쓴이 + 단체방에 한마디 남긴 사람'으로 셉니다
   * (v1.12의 단체방 규칙 그대로 — 시트 26칸·Supabase 스키마를 늘리지 않습니다).
   * 정원은 방 인원 총원(글쓴이 포함)이라, 6명 글이면 6명이 모이면 마감입니다. */
  function meetCap(m) {
    var v = m ? (m.cap != null && m.cap !== '' ? m.cap : m.max) : '';
    var digits = String(v == null ? '' : v).replace(/[^0-9]/g, '');
    if (!digits) return 0;
    var n = parseInt(digits.slice(0, 3), 10);
    return isFinite(n) && n > 0 ? n : 0;
  }

  /* 참여자 = 글쓴이 + 이 글 단체방에 한마디 남긴 사람 (글쓴이가 먼저) */
  function meetMembers(idx, post, meKey) {
    if (!post || !post.id) return [];
    /* v1.43.0 — 글쓴이 + 수락된 게스트 + 예전 참여자(방에 말을 남긴 사람) */
    return guestRoster(idx, post, meKey).members;
  }

  /* ---------- 게스트 참여 신청 (2026-11-21, bm-v1.43.0) ----------
   * 정원이 있는 모집 글은 '바로 단체방에 들어가기' 대신 신청 편지지를 보내고,
   * 글쓴이가 수락해야 정원에 들어갑니다.
   *  · 새 칸·새 표 없이 '유형=게스트신청' 행 하나로 4가지를 남깁니다.
   *      신청  — 신청자가 남김 (사용자ID=신청자, 대상=글쓴이)
   *      수락·거절 — 글쓴이가 남김 (사용자ID=글쓴이, 대상=신청자)
   *      나가기 — 게스트가 남김 (사용자ID=게스트, 대상=글쓴이)
   *    '팀' 칸은 글 ID(단체방 번호와 같음), '소셜글' 칸은 {kind, note, …} JSON 입니다.
   *  · 화면은 이 행들을 시간 순서로 읽어 '지금 상태'만 계산합니다(행을 고치지 않음).
   *    그래서 두 기기에서 동시에 수락/나가기가 일어나도 마지막 한 줄이 이깁니다.
   *  · 서버(Supabase) 읽기 정책이 '내 행이거나 나에게 온 행'이라 당사자 둘만 봅니다. */
  var GUEST_TYPE = '게스트신청';
  var GUEST_NOTE_MAX = 80;      /* 신청 한마디 글자 수 */
  var GUEST = {
    type: GUEST_TYPE,
    noteMax: GUEST_NOTE_MAX,
    noteDefault: '같이 치고 싶어요!',
    applyLabel: MEET.applyLabel,
    pendingLabel: MEET.pendingLabel,
    rejectedLabel: '신청 거절됨',
    leaveLabel: '나가기',
    inboxTitle: '받은 게스트 신청',
    /* 행에 적는 값 */
    apply: '신청', accept: '수락', reject: '거절', leave: '나가기',
    pending: '대기'
  };

  function guestKind(r) {
    return String((r && r.payload && r.payload.kind) || '');
  }

  function guestKindOk(k) {
    return k === GUEST.apply || k === GUEST.accept || k === GUEST.reject || k === GUEST.leave;
  }

  /* 이 행이 '누구에 대한' 것인지 — 수락·거절은 받는 사람(대상)이 주인공입니다 */
  function guestWho(r) {
    var k = guestKind(r);
    return (k === GUEST.accept || k === GUEST.reject) ? String((r && r.target) || '') : String((r && r.userKey) || '');
  }

  /* 한 글의 신청 행들 (오래된 것부터) */
  function guestRows(idx, postId) {
    if (!postId) return [];
    return U.sortBy(((idx && idx.byType && idx.byType[GUEST_TYPE]) || []).filter(function (r) {
      return String((r && r.team) || '') === String(postId);
    }), function (r) { return (r && r.createdAt) || ''; });
  }

  /* 글 안에서 사람별 '지금 상태' — 대기 · 수락 · 거절 · 나가기 (없으면 '') */
  function guestStates(idx, postId) {
    var map = {};
    guestRows(idx, postId).forEach(function (r) {
      var k = guestKind(r);
      if (!guestKindOk(k)) return;
      var who = guestWho(r);
      if (!who) return;
      var st = map[who] || (map[who] = {
        key: who, status: '', at: '', note: '', applyId: '', applyAt: '', nick: '', level: '', style: ''
      });
      if (k === GUEST.apply) {
        st.status = GUEST.pending;
        st.note = String((r.payload && r.payload.note) || '');
        st.nick = String((r.payload && r.payload.nick) || r.nick || '');
        st.level = normalizeGrade((r.payload && r.payload.level) || r.level || '');
        st.style = normalizeStyle((r.payload && r.payload.style) || '');
        st.applyId = String(r.id || '');
        st.applyAt = r.createdAt || st.applyAt;
      } else {
        st.status = k;
      }
      st.at = r.createdAt || st.at;
    });
    return map;
  }

  /* 한 사람의 지금 상태 */
  function guestState(idx, postId, userKey) {
    if (!postId || !userKey) return { key: String(userKey || ''), status: '', at: '', note: '', applyId: '' };
    return guestStates(idx, postId)[String(userKey)] ||
      { key: String(userKey), status: '', at: '', note: '', applyId: '', applyAt: '', nick: '', level: '', style: '' };
  }

  /* 단체방에 한마디 남긴 사람 (예전 참여자 호환) */
  function guestSenders(idx, postId) {
    var set = {};
    ((idx && idx.byType && idx.byType['매칭채팅']) || []).forEach(function (m) {
      if (String((m && m.team) || '') !== String(postId)) return;
      if (m && m.userKey) set[String(m.userKey)] = 1;
    });
    return set;
  }

  /* 글 하나의 명단 — 글쓴이 + 수락된 게스트 + 예전 참여자, 대기/거절/나감 명단 */
  function guestRoster(idx, post, meKey) {
    var postId = String((post && post.id) || '');
    var author = String((post && post.userKey) || '');
    var me = String(meKey || '');
    var out = { postId: postId, author: author, members: [], pending: [], accepted: [], rejected: [], left: [] };
    if (!postId) return out;
    var states = guestStates(idx, postId);
    var seen = {};
    function addMember(key, nick) {
      if (!key || seen[key]) return;
      seen[key] = 1;
      out.members.push({ key: key, nick: nick || nickOf(idx, key) || '회원', me: key === me });
    }
    if (author) addMember(author, post.nick);
    Object.keys(states).forEach(function (key) {
      var st = states[key];
      var item = {
        key: key, status: st.status, at: st.at, note: st.note, applyId: st.applyId,
        applyAt: st.applyAt || st.at,
        nick: st.nick || nickOf(idx, key) || '회원',
        level: st.level || '', style: st.style || '', me: key === me
      };
      if (st.status === GUEST.accept) { out.accepted.push(item); addMember(key, item.nick); }
      else if (st.status === GUEST.pending) out.pending.push(item);
      else if (st.status === GUEST.reject) out.rejected.push(item);
      else if (st.status === GUEST.leave) out.left.push(item);
    });
    /* 신청 행이 없는데 방에 말을 남긴 사람은 v1.42까지의 참여자로 그대로 셉니다 */
    var senders = guestSenders(idx, postId);
    Object.keys(senders).forEach(function (key) {
      if (states[key]) return;
      addMember(key, '');
    });
    out.pending = U.sortBy(out.pending, function (x) { return x.applyAt || x.at || ''; }, true);
    out.accepted = U.sortBy(out.accepted, function (x) { return x.at || ''; });
    out.rejected = U.sortBy(out.rejected, function (x) { return x.at || ''; }, true);
    out.left = U.sortBy(out.left, function (x) { return x.at || ''; }, true);
    return out;
  }

  /* 이 사람이 이 글의 단체방 사람인가 — 글쓴이 · 수락된 게스트 · 예전 참여자 */
  function guestMember(idx, post, meKey) {
    if (!post || !meKey) return false;
    var postId = String(post.id || '');
    var me = String(meKey);
    if (String(post.userKey || '') === me) return true;
    var st = guestState(idx, postId, me);
    if (st.status === GUEST.accept) return true;
    if (st.status) return false;      /* 대기·거절·나가기 — 수락 전에는 방 사람이 아님 */
    if (guestSenders(idx, postId)[me]) return true;
    return (idx.byType['채팅읽음'] || []).some(function (r) {
      return r.userKey === me && String(r.team || r.target || '') === postId;
    });
  }

  /* 신청만 하고 수락 전인 사람(대기·거절·나감)은 방에 들어갈 수 없습니다 (v1.43.0) */
  function guestBlocked(idx, post, meKey) {
    if (!post || !meKey) return false;
    if (String(post.userKey || '') === String(meKey)) return false;
    var st = guestState(idx, post.id, meKey).status;
    return !!st && st !== GUEST.accept;
  }

  /* 정원이 차서 커뮤니티에서 내려간 글인가 (정원이 없으면 내려가지 않음)
   * 2026-12-10 12:00 점검 — 글쓴이가 직접 끝낸 조기 마감은 남에게만 내립니다.
   *  (글쓴이 화면에는 '마감' 표시로 남겨 두어야 명단에서 다시 열 수 있습니다) */
  function meetHidden(idx, post, meKey) {
    var st = meetStatus(idx, post, meKey);
    if (!st.closed) return false;
    if (st.full) return true;
    return !st.mine;
  }

  /* 글쓴이의 신청함 — 아직 답하지 않은 게스트 신청 (최근 것부터)
   * 2026-12-22 (Day 33) — 일시가 이미 지난('종료') 모집 글의 신청은 활성 신청함·대기 배지에서 뺍니다.
   *  (지난 기록은 글의 명단 시트에 그대로 남아 있어요) */
  function guestInbox(idx, meKey) {
    var me = String(meKey || '');
    if (!me) return [];
    var out = [];
    ((idx && idx.byType && idx.byType['소셜']) || []).forEach(function (post) {
      if (String(post.userKey || '') !== me) return;
      if (meetEnded(meetOf(post) || post.meet || null)) return;
      var roster = guestRoster(idx, post, me);
      roster.pending.forEach(function (it) {
        out.push({
          id: it.applyId, postId: roster.postId, post: post, userKey: it.key, nick: it.nick,
          level: it.level, style: it.style, note: it.note, at: it.applyAt || it.at
        });
      });
    });
    return U.sortBy(out, function (x) { return x.at || ''; }, true);
  }

  /* 내가 보낸 신청의 지금 상태 (글마다 마지막 것) */
  function guestMine(idx, meKey, postId) {
    var st = guestState(idx, postId, meKey);
    return { status: st.status, at: st.at, note: st.note, applyId: st.applyId };
  }

  /* 모집 글의 지금 상태 — 정원·참여자·마감 여부 (화면은 이 값만 그립니다) */
  function meetStatus(idx, post, meKey) {
    var m = (post && post.meet) || meetOf(post);
    var cap = meetCap(m);
    var roster = guestRoster(idx, post, meKey);
    var members = roster.members;
    var count = members.length;
    var author = (post && post.userKey) || '';
    var me = String(meKey || '');
    var mine = !!(me && author && String(author) === me);
    var st = (me && !mine) ? guestState(idx, roster.postId, me) : { status: '', at: '', note: '', applyId: '' };
    return {
      cap: cap,
      count: count,
      /* 글쓴이를 뺀 '참여 중인 게스트' 수 */
      guests: Math.max(0, count - (author ? 1 : 0)),
      members: members,
      pending: roster.pending,
      accepted: roster.accepted,
      rejected: roster.rejected,
      left: roster.left,
      mine: mine,
      /* 내 신청 상태 — ''(없음) · 대기 · 수락 · 거절 · 나가기 */
      me: { status: st.status || '', at: st.at || '', note: st.note || '', applyId: st.applyId || '' },
      /* 정원이 있고 그 수만큼 모이면 자동 마감 (커뮤니티 피드에서는 내려갑니다) */
      full: cap > 0 && count >= cap,
      /* 2026-12-10 12:00 점검 — 글쓴이가 정원 전에 직접 끝낸 조기 마감 */
      manual: !!(m && m.closed),
      closed: (cap > 0 && count >= cap) || !!(m && m.closed),
      /* 2026-12-11 12:00 점검 — 일시가 이미 지난 모집(참여 신청 대신 '종료') */
      ended: meetEnded(m)
    };
  }

  /* ---------- 매너 한 줄 태그 (2026-11-20, bm-v1.29.0) ----------
   * 매칭이 성사된 1:1 대화방에서 경기 후 한 줄 남깁니다. 정해진 4종만(자유 입력 없음).
   * 새 칸을 만들지 않고 '유형=매너 · 대상=받는 사람 키 · 팀=태그 코드 · 좋아요=1'로 적어
   * 시트 26칸·Supabase 스키마를 그대로 씁니다. 악용 방지로 같은 상대에게는 하루 1회.
   * 받은 태그 집계는 아래 mannerReceived(순수 함수)로만 계산합니다. */
  var MANNER_TYPE = '매너';
  var MANNER_TAGS = [
    { code: 'time', label: '시간 약속 정확' },
    { code: 'care', label: '배려 넘침' },
    { code: 'similar', label: '실력이 비슷해요' },
    { code: 'good', label: '매너 굿' }
  ];
  var MANNER_MAX_BADGES = 3;

  function mannerTag(code) {
    var s = String(code == null ? '' : code).trim();
    for (var i = 0; i < MANNER_TAGS.length; i++) {
      if (MANNER_TAGS[i].code === s) return MANNER_TAGS[i];
    }
    return null;
  }

  function mannerLabel(code) {
    var t = mannerTag(code);
    return t ? t.label : '';
  }

  /* 매너 행 고르기 — 보낸 사람(from) · 받는 사람(to) · 그날(day) */
  function mannerRows(idx, opts) {
    var list = (idx && idx.byType && idx.byType[MANNER_TYPE]) || [];
    return list.filter(function (r) {
      if (!opts) return true;
      if (opts.to != null && String(r.target || '') !== String(opts.to)) return false;
      if (opts.from != null && String(r.userKey || '') !== String(opts.from)) return false;
      if (opts.day != null && String(r.date || r.createdAt || '').slice(0, 10) !== String(opts.day)) return false;
      return true;
    });
  }

  function mannerDay(nowMs) {
    return U.ymd(nowMs ? new Date(nowMs) : new Date());
  }

  /* 오늘 이 상대에게 이미 남겼는지 (하루 1회 제한) */
  function mannerGivenToday(idx, fromKey, toKey, nowMs) {
    if (!fromKey || !toKey) return false;
    return mannerRows(idx, { from: fromKey, to: toKey, day: mannerDay(nowMs) }).length > 0;
  }

  /* 오늘 남긴 태그 — 있으면 { code, label, at }, 없으면 null */
  function mannerToday(idx, fromKey, toKey, nowMs) {
    if (!fromKey || !toKey) return null;
    var list = U.sortBy(mannerRows(idx, { from: fromKey, to: toKey, day: mannerDay(nowMs) }),
      function (r) { return r.createdAt || ''; });
    var last = list[list.length - 1];
    if (!last) return null;
    return { code: String(last.team || ''), label: mannerLabel(last.team), at: last.createdAt || '' };
  }

  /* ---------- 후기(매너) 카드를 띄울 때 (2026-12-09 12:00 점검 → 2026-12-21 18:00 점검) ----------
   * 매칭 요청을 막 수락해 아직 한 마디도 오가지 않은 방("첫 메시지를 보내 보세요")에서
   * 대화창 맨 위에 '같이 친 경기 어땠어요?'가 먼저 뜨면, 인사보다 후기를 먼저 하라는
   * 말처럼 보여 어색했습니다.
   * 12-09: 대화가 한 번이라도 오갔거나(약속 카드도 메시지라 함께 셈) 방이 열린 지 12시간이
   *        지났을 때만 띄웠습니다.
   * 12-21 18:00 점검: 내가 보낸 약속 카드·인사만 있고 상대 답장이 없는 방이나, 약속이
   *        성사되지 않은(답이 없거나 시간 조정만 제안된) 방에도 평가 바가 뜨던 문제를 고칩니다.
   *        이제 다음을 모두 만족할 때만 띄웁니다.
   *         · 아직 답을 받지 못한 코트 약속 카드가 없다(성사됐다면 상대 말이 없어도 띄웁니다)
   *         · 약속이 없으면 상대가 남긴 말(인사·메시지)이 한 번 이상 있다
   *        방이 열린 지 12시간이 지났다는 이유만으로는 띄우지 않습니다. */
  var MANNER_QUIET_HOURS = 12;            /* 12-09 규칙의 값 — 12-21부터는 12시간 경과만으로 띄우지 않습니다(참고용 상수) */

  function chatOpenedAt(idx, meKey, otherKey) {
    if (!idx || !meKey || !otherKey) return '';
    var at = '';
    var take = function (list, needStatus) {
      (list || []).forEach(function (r) {
        if (needStatus && r.status !== '수락') return;
        var pair = (r.userKey === meKey && r.target === otherKey) ||
          (r.userKey === otherKey && r.target === meKey);
        if (!pair) return;
        var c = String(r.createdAt || '');
        if (c && (!at || c < at)) at = c;
      });
    };
    take(idx.byType['매칭신청'], true);
    take(idx.byType['친구수락'], false);
    return at;
  }

  function mannerReady(idx, meKey, otherKey, messages, nowMs) {
    var list = messages || [];
    if (!list.length) return false;
    var other = String(otherKey || '');
    var cards = {}, settled = {}, replied = false;
    list.forEach(function (m) {
      var ap = apptParse(m && m.text);
      if (ap && ap.id) cards[ap.id] = 1;
    });
    list.forEach(function (m) {
      var text = m && m.text;
      var rp = apptReplyParse(text);
      if (rp) {
        if (rp.kind === 'ok') settled[rp.id] = 1;
        return;
      }
      if (apptParse(text)) return;          /* 약속 카드·응답은 '상대 답장'으로 세지 않습니다 */
      if (other && String((m && m.userKey) || '') === other) replied = true;
    });
    var cardIds = Object.keys(cards);
    /* 아직 답(좋아요)을 받지 못한 약속이 남아 있으면 평가 바를 두지 않습니다 */
    if (cardIds.some(function (id) { return !settled[id]; })) return false;
    if (cardIds.length) return true;        /* 모든 약속이 성사됨 */
    return replied;
  }

  /* 받은 매너 태그 집계 — 순수 함수(화면은 이 값만 그립니다).
   * 태그별 건수·마지막으로 받은 시각·준 사람 수를 세고, 많이 받은 순으로 정렬합니다.
   * 정해진 4종에 없는 코드(예전·깨진 값)는 세지 않습니다. */
  function mannerReceived(idx, userKey, limit) {
    var rows = mannerRows(idx, { to: userKey }).filter(function (r) { return !!mannerTag(r.team); });
    var by = {};
    rows.forEach(function (r) {
      var code = String(r.team);
      var b = by[code] || (by[code] = { code: code, label: mannerLabel(code), count: 0, lastAt: '', givers: {} });
      b.count += 1;
      var from = String(r.userKey || '');
      if (from && from !== String(userKey)) b.givers[from] = 1;
      var at = String(r.createdAt || '');
      if (at > b.lastAt) b.lastAt = at;
    });
    var tags = Object.keys(by).map(function (k) {
      var b = by[k];
      return {
        code: b.code, label: b.label, count: b.count, lastAt: b.lastAt,
        givers: Object.keys(b.givers).length
      };
    });
    tags.sort(function (a, b) {
      if (b.count !== a.count) return b.count - a.count;
      return (a.lastAt || '') < (b.lastAt || '') ? 1 : -1;
    });
    var givers = {};
    rows.forEach(function (r) { var k = String(r.userKey || ''); if (k && k !== String(userKey)) givers[k] = 1; });
    return {
      total: rows.length,
      givers: Object.keys(givers).length,
      tags: tags.slice(0, limit == null ? MANNER_MAX_BADGES : Math.max(0, limit)),
      all: tags
    };
  }

  /* ---------- 신고 · 차단 (2026-11-22, bm-v1.55.0) — 구글 Play UGC 심사 요건 ----------
   * 커뮤니티 글·답글·1:1 대화에서 다른 사람의 내용을 신고하거나 그 사람을 차단합니다.
   * 새 칸·새 DB 컬럼 없이 26칸을 그대로 씁니다.
   *  · 신고 = '유형=신고 · 대상=신고한 글/답글 ID(대화는 상대 키) · 소셜글=JSON'
   *    JSON에는 kind(글·답글·대화) · user(신고한 사람 키) · reason(사유 코드) ·
   *    detail(한 줄, 선택) · text(신고 당시 내용 앞부분)가 들어갑니다.
   *  · 차단 = '유형=차단 · 대상=차단한 사람 키' 한 줄. 내 행이라 RLS(내 것만 읽기·쓰기)를
   *    그대로 통과하고, 화면은 이 줄로 글·답글·매칭·1:1 대화를 걸러 냅니다.
   * ============================================================ */
  var BLOCK_TYPE = '차단';
  var REPORT_TYPE = '신고';
  var REPORT_REASONS = [
    { code: '욕설', label: '욕설·비방' },
    { code: '광고', label: '광고·도배' },
    { code: '만남', label: '부적절한 만남·내용' },
    { code: '기타', label: '기타' }
  ];
  var REPORT_KINDS = { post: '글', reply: '답글', chat: '1:1 대화', profile: '프로필' };
  var REPORT_NOTE_MAX = 100;      /* 사유 '기타'에 덧붙이는 한 줄 */
  var REPORT_TEXT_MAX = 200;      /* 신고할 때 함께 남기는 원문 앞부분 */

  function reportReason(code) {
    var s = String(code == null ? '' : code).trim();
    for (var i = 0; i < REPORT_REASONS.length; i++) {
      if (REPORT_REASONS[i].code === s) return REPORT_REASONS[i];
    }
    return null;
  }

  function reportLabel(code) {
    var r = reportReason(code);
    return r ? r.label : '';
  }

  function reportKindLabel(kind) {
    return REPORT_KINDS[String(kind || '')] || '내용';
  }

  /* 신고 한 줄의 JSON(소셜글 칸) — 사유 코드는 정해진 4종만, 글은 길이를 자릅니다 */
  function reportPayload(input) {
    input = input || {};
    var reason = reportReason(input.reason) || REPORT_REASONS[REPORT_REASONS.length - 1];
    var kind = REPORT_KINDS[String(input.kind || '')] ? String(input.kind) : 'post';
    return {
      kind: kind,
      user: String(input.user || ''),
      reason: reason.code,
      detail: String(input.detail == null ? '' : input.detail).slice(0, REPORT_NOTE_MAX),
      text: String(input.text == null ? '' : input.text).replace(/\s+/g, ' ').trim().slice(0, REPORT_TEXT_MAX),
      at: String(input.at || '')
    };
  }

  /* 신고 한 줄 → 화면에 보여 줄 요약(관리자·기록 확인용) */
  function reportLine(row) {
    var pl = (row && row.payload) || {};
    var who = (row && row.nick) || '';
    return [reportKindLabel(pl.kind), reportLabel(pl.reason), who].filter(Boolean).join(' · ');
  }

  /* 차단한 사람의 키 — 내가 남긴 '차단' 줄만 셉니다(남의 차단 목록은 보이지 않음) */
  function blockRows(idx, meKey) {
    if (!meKey) return [];
    return ((idx && idx.byType && idx.byType[BLOCK_TYPE]) || []).filter(function (r) {
      return String(r.userKey || '') === String(meKey) && !!String(r.target || '');
    });
  }

  /* { 사람키: 1 } — 화면·파생 데이터가 글·답글·사람 목록을 거를 때 씁니다 */
  function blockedKeys(idx, meKey) {
    var map = {};
    blockRows(idx, meKey).forEach(function (r) { map[String(r.target)] = 1; });
    return map;
  }

  function isBlocked(idx, meKey, userKey) {
    var key = String(userKey == null ? '' : userKey);
    if (!key || !meKey) return false;
    return !!blockedKeys(idx, meKey)[key];
  }

  /* 차단 목록 — 사람별 한 줄(가장 최근에 차단한 줄), 최근 차단 순. MY에서 해제에 씁니다. */
  function blockList(idx, meKey) {
    var by = {};
    U.sortBy(blockRows(idx, meKey), function (r) { return r.createdAt || ''; }).forEach(function (r) {
      by[String(r.target)] = r;
    });
    var out = Object.keys(by).map(function (k) {
      return { id: by[k].id, key: k, nick: displayName(idx, k), at: by[k].createdAt || by[k].date || '' };
    });
    out.sort(function (a, b) { return (a.at || '') < (b.at || '') ? 1 : (a.at || '') > (b.at || '') ? -1 : 0; });
    return out;
  }

  /* 멘토 심사는 관리자 계정만 할 수 있습니다.
   * 앱(화면)과 브리지(APPS_SCRIPT_BRIDGE.gs CONFIG.ADMIN_EMAILS)가 같은 값을 봅니다. */
  var ADMIN_EMAILS = ['csw42060713@gmail.com'];
  var ADMIN_TARGET = ADMIN_EMAILS[0];

  function asCells(row) {
    var out = [];
    for (var i = 0; i < COLS.length; i++) out.push(row && row[i] != null ? String(row[i]) : '');
    return out;
  }

  function splitList(v) {
    if (!v) return [];
    return U.uniq(String(v).split(/[,、\/]/).map(function (s) { return s.trim(); }));
  }

  function looksJson(v) {
    return typeof v === 'string' && /^\s*[\{\[]/.test(v);
  }

  function parseScore(v) {
    var m = String(v || '').match(/(\d{1,2})\s*[:：\-]\s*(\d{1,2})/);
    if (!m) return null;
    return { a: parseInt(m[1], 10), b: parseInt(m[2], 10) };
  }

  /* --- 게임 점수: 한 일지에 여러 게임을 남길 수 있습니다 ---
   * 시트에는 '게임점수' 한 칸에 "21:18, 18:21"처럼 적고, 25점제는 앞에
   * "25점제 "를 붙입니다. 예전 기록("21:18")은 그대로 21점제 한 경기로 읽힙니다.
   * (칸을 늘리지 않아 기존 시트·브리지와 그대로 호환됩니다.) */
  function parseGames(v) {
    var s = String(v == null ? '' : v);
    var mode = 21;
    if (/25\s*점/.test(s)) mode = 25;
    else if (/15\s*점/.test(s)) mode = 15;
    else if (/11\s*점/.test(s)) mode = 11;
    var out = [];
    var re = /(\d{1,2})\s*[:：\-]\s*(\d{1,2})/g;
    var m;
    while ((m = re.exec(s))) out.push({ a: parseInt(m[1], 10), b: parseInt(m[2], 10), mode: mode });
    return out;
  }

  /* 입력칸에서 온 값 정리 — 두 점수가 다 들어온 게임만 남깁니다 */
  function cleanGames(list) {
    var out = [];
    (list || []).forEach(function (g) {
      if (!g) return;
      if (g.a === '' || g.a == null || g.b === '' || g.b == null) return;
      var a = Number(g.a), b = Number(g.b);
      if (!isFinite(a) || !isFinite(b)) return;
      out.push({ a: U.clamp(Math.round(a), 0, 99), b: U.clamp(Math.round(b), 0, 99) });
    });
    return out;
  }

  /* 여러 게임의 승/패 요약 — 시트 '승패' 칸에는 이 결과 하나만 적습니다 */
  function gamesSummary(games) {
    var list = games || [];
    var wins = 0, losses = 0, draws = 0;
    list.forEach(function (g) {
      var r = resultFromScore(g);
      if (r === '승') wins++;
      else if (r === '패') losses++;
      else draws++;
    });
    var result = !list.length ? '' : wins > losses ? '승' : losses > wins ? '패' : '무';
    return {
      count: list.length, wins: wins, losses: losses, draws: draws, result: result,
      first: list.length ? { a: list[0].a, b: list[0].b } : null
    };
  }

  /* 여러 게임 → 시트 한 칸 (25점제는 앞에 표시) */
  function formatGames(games, mode) {
    var list = games || [];
    if (!list.length) return '';
    var body = list.map(function (g) { return g.a + ':' + g.b; }).join(', ');
    var m = Number(mode) || 21;
    return m === 21 ? body : m + '점제 ' + body;   /* 21점제는 예전 기록과 같은 모양 */
  }

  function resultFromScore(score, mine) {
    if (!score) return '';
    if (score.a === score.b) return '무';
    var win = score.a > score.b;
    if (mine === 'b') win = !win;
    return win ? '승' : '패';
  }

  /* ============================================================
   * 일지 부가 정보 — 복식 파트너 · 상대(라이벌) · 영상 링크 (bm-v1.32.0 · v1.54.0)
   *  · 시트 26칸·Supabase 컬럼을 늘리지 않고 '팀' 칸에 JSON 한 줄로 적습니다.
   *      팀 = {"partner":"민호","rival":"지호","video":{"url":"https://…","label":"스매시 폼"}}
   *    rival(상대·라이벌)은 v1.54.0에서 더한 칸이라, 예전 일지에는 없어도 그대로 읽힙니다.
   *    '기록'(일지) 행에서 '팀' 칸은 달리 쓰이지 않으므로 안전합니다.
   *  · 영상은 링크만 저장합니다(http/https). javascript:·data: 같은 주소는
   *    읽을 때도, 쓸 때도 걸러 내 화면에 href로 나가지 않습니다.
   * ============================================================ */
  var PARTNER_MAX = 20;         /* 파트너 이름 글자 수 */
  var RIVAL_MAX = 20;           /* 상대(라이벌) 이름 글자 수 */
  var VIDEO_URL_MAX = 500;      /* 링크 길이 상한 */
  var VIDEO_LABEL_MAX = 60;     /* 한 줄 체크 포인트 */

  function tidyText(v, max) {
    var s = String(v == null ? '' : v)
      .replace(/[\u0000-\u001f\u007f]+/g, ' ')   /* 줄바꿈·제어문자는 한 칸으로 */
      .replace(/\s+/g, ' ')
      .trim();
    if (max && s.length > max) s = s.slice(0, max).trim();
    return s;
  }

  function cleanPartner(v) {
    return tidyText(v, PARTNER_MAX);
  }

  function cleanRival(v) {
    return tidyText(v, RIVAL_MAX);
  }

  function cleanVideoLabel(v) {
    return tidyText(v, VIDEO_LABEL_MAX);
  }

  /* 화면에 src·href로 나가는 주소는 여기를 통과합니다 (bm-v1.41.1).
   *  · http/https 또는 앱이 직접 만드는 사진(data:image/png|jpeg|webp;base64)만 허용
   *  · javascript: · data:text/html · vbscript: · 파일 경로는 버립니다.
   *  · 공백·꺾쇠·따옴표·백틱이 섞인 주소는 속성을 깨뜨릴 수 있어 버립니다. */
  function safeLinkUrl(v, opts) {
    var o = opts || {};
    var s = String(v == null ? '' : v).trim();
    if (!s || s.length > (o.max || 2048)) return '';
    if (o.photo && /^data:image\/(png|jpe?g|webp);base64,[A-Za-z0-9+/=]+$/i.test(s)) return s;
    if (/[\s<>"'`]/.test(s)) return '';
    var m = s.match(/^(https?):\/\/([^\s\/?#]+)/i);
    if (!m) return '';
    var host = m[2].toLowerCase();
    if (host.indexOf('.') < 0) return '';          /* localhost·내부 주소는 링크가 아님 */
    return s;
  }

  /* 프로필 사진 — 구글 계정 사진 같은 https 주소나 앱이 자른 data:image 만 */
  function safeImageUrl(v) {
    return safeLinkUrl(v, { photo: true, max: 60000 });
  }

  /* 글자 수 상한 — 화면·DB에 아주 긴 글자가 들어오지 않게 쓸 때 자릅니다.
   * (maxlength 는 화면 입력칸에만 걸려 있어서, 다른 경로로 들어온 값을 여기서 막습니다.) */
  function clampText(v, max) {
    var s = String(v == null ? '' : v).replace(/\u0000/g, '');
    if (max && s.length > max) s = s.slice(0, max);
    return s;
  }

  /* 영상 링크 — http(s)만. 주소에 공백·꺾쇠·따옴표가 있으면 버립니다. */
  function safeVideoUrl(v) {
    var s = String(v == null ? '' : v).trim();
    if (!s || s.length > VIDEO_URL_MAX) return '';
    if (/[\s<>"'`]/.test(s)) return '';
    var m = s.match(/^([a-z][a-z0-9+.\-]*):\/\/([^\s\/?#]+)/i);
    if (!m) return '';
    var scheme = m[1].toLowerCase();
    if (scheme !== 'http' && scheme !== 'https') return '';   /* javascript: · data: · file: 차단 */
    var host = m[2].toLowerCase();
    if (host.indexOf('.') < 0) return '';                     /* localhost 같은 주소는 영상 링크가 아님 */
    return s;
  }

  function emptyMeta() { return { partner: '', rival: '', video: { url: '', label: '' } }; }

  /* 일지 한 줄(또는 '팀' 칸 문자열) → { partner, rival, video:{url,label} }
   * 예전에 '팀' 칸에 이름만 적힌 일지도 파트너로 읽습니다(값을 잃지 않게). */
  function logMeta(recOrTeam) {
    var out = emptyMeta();
    var raw = recOrTeam && typeof recOrTeam === 'object' ? recOrTeam.team : recOrTeam;
    if (raw == null || raw === '') return out;
    var text = String(raw).trim();
    var obj = looksJson(text) ? U.jsonParse(text, null) : null;
    if (obj && typeof obj === 'object' && !(obj instanceof Array)) {
      out.partner = cleanPartner(obj.partner);
      out.rival = cleanRival(obj.rival);
      var v = obj.video;
      if (typeof v === 'string') v = { url: v };
      if (v && typeof v === 'object') {
        out.video.url = safeVideoUrl(v.url);
        out.video.label = out.video.url ? cleanVideoLabel(v.label) : '';
      }
      return out;
    }
    out.partner = cleanPartner(text);
    return out;
  }

  /* { partner, rival, video } → '팀' 칸에 넣을 JSON 문자열 (모두 비면 '' — 칸을 비웁니다) */
  function logExtraJson(o) {
    o = o || {};
    var partner = cleanPartner(o.partner);
    var rival = cleanRival(o.rival);
    var video = o.video || {};
    var url = safeVideoUrl(video.url);
    var label = url ? cleanVideoLabel(video.label) : '';
    if (!partner && !rival && !url) return '';
    var out = {};
    if (partner) out.partner = partner;
    if (rival) out.rival = rival;
    if (url) out.video = { url: url, label: label };
    return JSON.stringify(out);
  }

  /* 파트너·상대(라이벌) 전적 — 일지에 그 이름을 적은 기록만 셉니다.
   *  · 한 일지에 여러 게임이 있으면 그 게임 수만큼 셉니다(승/패/무도 게임 단위).
   *  · 점수 없이 '승패'만 적힌 일지는 1경기로 셉니다.
   *  · 승률은 승+패로 나눕니다(무승부는 분모에서 뺌).
   *  · field 'partner'는 함께 뛴 사람, 'rival'은 맞선 상대입니다.
   *    어느 쪽이든 승/패는 내 팀 기준(o.a > o.b = 승)이라 라이벌은 '내가 이긴 경기'가 승입니다.
   *  정렬: 파트너는 승률 → 함께 친 경기 → 이름,
   *        라이벌은 맞붙은 경기 → 승률 → 이름(가장 자주 만난 상대가 위로). */
  function duelStats(records, opts) {
    opts = opts || {};
    var field = opts.field === 'rival' ? 'rival' : 'partner';
    var limit = Math.max(1, U.num(opts.limit, 5) || 5);
    var want = tidyText(opts.name || '').toLowerCase();
    var map = {}, order = [];
    (records || []).forEach(function (r) {
      if (!r) return;
      var meta = logMeta(r);
      var name = meta[field];
      if (!name) return;
      var games = (r.games && r.games.length) ? cleanGames(r.games) : (r.score ? cleanGames([r.score]) : []);
      var sum = gamesSummary(games);
      var count = sum.count, wins = sum.wins, losses = sum.losses, draws = sum.draws;
      if (!count) {
        var res = String(r.result || '');
        if (res === '승') { count = 1; wins = 1; }
        else if (res === '패') { count = 1; losses = 1; }
        else if (res === '무') { count = 1; draws = 1; }
      }
      if (!count) return;
      var e = map[name];
      if (!e) { e = map[name] = { name: name, games: 0, wins: 0, losses: 0, draws: 0, days: [], last: '', recent: '', recentKey: '' }; order.push(name); }
      e.games += count; e.wins += wins; e.losses += losses; e.draws += draws;
      var day = dayKey(r.date);
      if (day) {
        if (e.days.indexOf(day) < 0) e.days.push(day);
        if (day > e.last) e.last = day;
      }
      /* 최근 스코어 — 가장 최근 날 일지의 점수 한 줄 ('21:17, 19:21')
       *  · 같은 날짜 일지가 둘이면 작성일시(createdAt)가 늦은 쪽(나중에 쓴 일지)을 씁니다. */
      if (sum.count) {
        var txt = games.map(function (g) { return g.a + ':' + g.b; }).join(', ');
        var gm = (r.games && r.games[0] && Number(r.games[0].mode)) || 0;
        if (!gm) gm = /25\s*점/.test(String(r.scoreRaw || '')) ? 25 : 21;
        if (gm !== 21) txt = gm + '점제 ' + txt;
        var key = (day || String(r.date || '')) + '|' + String(r.createdAt || '');
        if (!e.recentKey || key > e.recentKey) { e.recent = txt; e.recentKey = key; }
      }
    });
    var list = order.map(function (name) {
      var e = map[name];
      var decided = e.wins + e.losses;
      e.rate = decided ? Math.round((e.wins / decided) * 100) : 0;
      e.line = e.games + '전 ' + e.wins + '승' + (e.draws ? ' ' + e.draws + '무' : '') + ' ' + e.losses + '패';
      return e;
    });
    list.sort(field === 'rival'
      ? function (a, b) {
        if (b.games !== a.games) return b.games - a.games;
        if (b.rate !== a.rate) return b.rate - a.rate;
        return a.name < b.name ? -1 : a.name > b.name ? 1 : 0;
      }
      : function (a, b) {
        if (b.rate !== a.rate) return b.rate - a.rate;
        if (b.games !== a.games) return b.games - a.games;
        return a.name < b.name ? -1 : a.name > b.name ? 1 : 0;
      });
    /* 이름 하나만 볼 때(일지 입력칸 아래 미리보기) */
    if (want) list = list.filter(function (e) { return e.name.toLowerCase() === want; });
    return list.slice(0, limit);
  }

  /* 파트너별 승률 — 함께 뛴 사람(기존 이름 그대로, bm-v1.32.0) */
  function partnerStats(records, opts) {
    var o = {};
    Object.keys(opts || {}).forEach(function (k) { o[k] = opts[k]; });
    o.field = 'partner';
    return duelStats(records, o);
  }

  /* 라이벌(상대) 맞대결 전적 — bm-v1.54.0
   *  · 총 경기 수·승/패·승률·최근 스코어까지 한 번에 셉니다. */
  function rivalStats(records, opts) {
    var o = {};
    Object.keys(opts || {}).forEach(function (k) { o[k] = opts[k]; });
    o.field = 'rival';
    return duelStats(records, o);
  }

  /* 파트너 한 명의 전적 — 일지 입력칸 아래 한 줄 미리보기 (bm-v1.36.0)
   *  · 일지에 한 번도 안 적은 이름·점수가 없는 이름은 null(줄을 그리지 않습니다).
   *  순수 함수. */
  function partnerStat(records, name) {
    var n = tidyText(name || '');
    if (!n) return null;
    return partnerStats(records, { name: n, limit: 1 })[0] || null;
  }

  /* 파트너 전적 한 줄 — '민호 · 4전 3승 1패 (75%)'
   *  무승부만 있으면 승률을 붙이지 않습니다(0%로 보이면 오해). */
  function partnerLineText(p) {
    if (!p) return '';
    var decided = (p.wins || 0) + (p.losses || 0);
    return p.name + ' · ' + p.line + (decided ? ' (' + p.rate + '%)' : '');
  }

  /* 라이벌 한 명의 전적 — 일지 입력칸·점수판 아래 한 줄 미리보기 (bm-v1.54.0) */
  function rivalStat(records, name) {
    var n = tidyText(name || '');
    if (!n) return null;
    return rivalStats(records, { name: n, limit: 1 })[0] || null;
  }

  /* 라이벌 전적 한 줄 — '지호 · 6전 4승 2패 (67%) · 최근 21:17'
   *  무승부만 있으면 승률을 붙이지 않습니다(파트너 줄과 같은 이유). */
  function rivalLineText(r) {
    if (!r) return '';
    var decided = (r.wins || 0) + (r.losses || 0);
    return r.name + ' · ' + r.line + (decided ? ' (' + r.rate + '%)' : '') +
      (r.recent ? ' · 최근 ' + r.recent : '');
  }

  /* 라이벌에게 몇 승 몇 패인지 — '라이벌 지호에게 4승 2패' (한눈에 보는 한 줄)
   *  아직 기록이 없으면 ''(처음 맞붙는 상대). */
  function rivalVersusText(r) {
    if (!r || !r.games) return '';
    var decided = (r.wins || 0) + (r.losses || 0);
    return r.name + '에게 ' + r.wins + '승 ' + (r.draws ? r.draws + '무 ' : '') + r.losses + '패' +
      (decided ? ' (' + r.rate + '%)' : '');
  }

  /* 파트너 이름 → 앱 회원 키 (bm-v1.34.0)
   *  · 일지 '팀' 칸에는 이름만 적히므로(회원 키 없음), 닉네임이 정확히 같은 회원이
   *    한 명뿐일 때만 그 사람 프로필로 잇습니다.
   *  · 같은 닉네임이 둘 이상이면 엉뚱한 사람에게 연결될 수 있어 잇지 않습니다(빈 문자열).
   *  · 나 자신은 제외하고, 프로필·매칭프로필 두 곳의 닉네임을 봅니다(회원마다 최신 줄).
   *  순수 함수 — 같은 입력이면 같은 결과. */
  function memberByName(idx, name, opts) {
    opts = opts || {};
    var want = tidyText(name).toLowerCase();
    if (!want) return '';
    var me = String(opts.meKey || '');
    var types = (idx && idx.byType) || {};
    var rows = (types['프로필'] || []).concat(types['매칭프로필'] || []);
    var byKey = {};
    rows.forEach(function (r) {
      if (!r || !r.userKey || r.userKey === me) return;
      var nick = tidyText(r.nick || (r.payload && r.payload.nick) || '');
      if (!nick) return;
      var at = String(r.createdAt || '');
      var cur = byKey[r.userKey];
      if (!cur || at >= cur.at) byKey[r.userKey] = { nick: nick, at: at };
    });
    var hits = Object.keys(byKey).filter(function (k) { return byKey[k].nick.toLowerCase() === want; });
    return hits.length === 1 ? hits[0] : '';
  }

  /* --- 시트 한 줄 → 앱 객체 --- */
  function fromRow(row) {
    var c = asCells(row);
    var type = c[COL['유형']];
    var social = c[COL['소셜글']];
    var payload = JSON_TYPES[type] && looksJson(social) ? U.jsonParse(social, null) : null;
    var e = {
      id: c[COL['ID']],
      type: type,
      createdAt: c[COL['작성일시']],
      date: c[COL['날짜']] || (c[COL['작성일시']] || '').slice(0, 10),
      nick: c[COL['닉네임']],
      level: normalizeGrade(c[COL['실력']]),
      discipline: c[COL['주력종목']],
      plan: U.jsonParse(c[COL['훈련계획']], null),
      cond: Cnum(c[COL['컨디션']]),
      intensity: Cnum(c[COL['훈련강도']]),
      minutes: Cnum(c[COL['운동시간(분)']]),
      done: splitList(c[COL['완료훈련']]),
      score: parseScore(c[COL['게임점수']]),
      scoreRaw: c[COL['게임점수']],
      games: parseGames(c[COL['게임점수']]),
      result: c[COL['승패']],
      pain: splitList(c[COL['아픈부위']]),
      prescription: U.jsonParse(c[COL['맞춤처방']], null),
      weakness: splitList(c[COL['약점기술']]),
      drills: U.jsonParse(c[COL['추천드릴']], null),
      text: payload ? '' : social,
      payload: payload,
      likes: Cnum(c[COL['좋아요']]),
      userKey: c[COL['사용자ID']],
      target: c[COL['대상']],
      team: c[COL['팀']],
      bio: c[COL['자기소개']],
      theme: U.jsonParse(c[COL['꾸미기']], null)
    };
    if (type === '매칭신청') e.status = c[COL['승패']] || (payload && payload.status) || '대기';
    if (type === '코치신청' || type === '멘토신청') e.status = (payload && payload.status) || c[COL['승패']] || '심사중';
    return e;
  }

  function Cnum(v) {
    var n = U.num(v, NaN);
    return isNaN(n) ? null : n;
  }

  /* --- 일지 수정: 저장된 한 줄 → 입력칸 초안 ---
   * '최근 기록'에서 수정을 누르면 이 함수가 기존 값을 그대로 입력칸 모양으로 돌려줍니다.
   * (화면은 순수 함수만 쓰고, 시트·저장소 사정은 몰라도 됩니다) */
  function recordDraft(rec) {
    rec = rec || {};
    var games = (rec.games && rec.games.length)
      ? rec.games.map(function (g) { return { a: g.a == null ? '' : String(g.a), b: g.b == null ? '' : String(g.b) }; })
      : (rec.score ? [{ a: String(rec.score.a), b: String(rec.score.b) }] : [{ a: '', b: '' }]);
    if (!games.length) games = [{ a: '', b: '' }];
    var mode = (rec.games && rec.games[0] && [11, 15, 21, 25].indexOf(Number(rec.games[0].mode)) >= 0)
      ? Number(rec.games[0].mode) : 21;
    var meta = logMeta(rec);
    return {
      date: rec.date || U.ymd(),
      cond: rec.cond == null ? null : rec.cond,
      intensity: rec.intensity == null ? null : rec.intensity,
      minutes: rec.minutes == null ? null : rec.minutes,
      done: (rec.done || []).slice(),
      gameMode: mode,
      games: games,
      score: rec.score || null,
      result: rec.result || '',
      pain: (rec.pain || []).slice(),
      weakness: (rec.weakness || []).slice(),
      partner: meta.partner,
      rival: meta.rival,
      video: meta.video.url,
      videoNote: meta.video.label,
      /* 선수용 7대 훈련 — 수정할 때 체크·적은 내용을 그대로 불러옵니다 */
      pro: proOf(rec),
      note: rec.text || ''
    };
  }

  /* --- 일지 수정: 바뀐 값만 시트 칸 이름으로 ---
   * 비운 입력은 빈 값('')으로 보내 칸을 비웁니다. 다른 칸(ID·사용자ID·닉네임)은
   * 건드리지 않으므로 26칸 스키마와 행 순서는 그대로입니다. */
  function logCells(e) {
    e = e || {};
    var cells = {
      '날짜': e.date ? String(e.date) : '',
      '컨디션': e.cond == null || e.cond === '' ? '' : String(e.cond),
      '훈련강도': e.intensity == null || e.intensity === '' ? '' : String(e.intensity),
      '운동시간(분)': e.minutes == null || e.minutes === '' ? '' : String(e.minutes),
      '완료훈련': (e.done && e.done.length) ? e.done.join(',') : '',
      '게임점수': e.scoreRaw ? String(e.scoreRaw) : '',
      '승패': e.result ? String(e.result) : '',
      '아픈부위': (e.pain && e.pain.length) ? e.pain.join(',') : '',
      '약점기술': (e.weakness && e.weakness.length) ? e.weakness.join(',') : '',
      '소셜글': e.text ? String(e.text) : '',
      /* 선수용 7대 훈련은 '훈련계획' JSON 칸으로 — 비우면 칸도 비웁니다 */
      '훈련계획': e.plan == null || e.plan === '' ? '' : (typeof e.plan === 'string' ? String(e.plan) : JSON.stringify(e.plan)),
      /* 파트너·영상은 '팀' 칸 JSON 한 줄로 — 비우면 칸도 비웁니다 */
      '팀': e.team == null ? '' : String(e.team)
    };
    if (e.prescription) cells['맞춤처방'] = JSON.stringify(e.prescription);
    if (e.drills) cells['추천드릴'] = JSON.stringify(e.drills);
    return cells;
  }

  /* --- 앱 객체 → 시트 한 줄 --- */
  function toRow(e) {
    var c = [];
    for (var i = 0; i < COLS.length; i++) c.push('');
    function set(name, val) { if (val !== undefined && val !== null) c[COL[name]] = String(val); }
    set('ID', e.id || U.uid());
    set('유형', e.type);
    set('작성일시', e.createdAt || U.stamp());
    set('날짜', e.date || U.ymd());
    set('닉네임', e.nick);
    set('실력', e.level);
    set('주력종목', e.discipline);
    if (e.plan) set('훈련계획', typeof e.plan === 'string' ? e.plan : JSON.stringify(e.plan));
    set('컨디션', e.cond);
    set('훈련강도', e.intensity);
    set('운동시간(분)', e.minutes);
    if (e.done && e.done.length) set('완료훈련', e.done.join(','));
    if (e.scoreRaw) set('게임점수', e.scoreRaw);
    else if (e.score) set('게임점수', e.score.a + ':' + e.score.b);
    else if (e.games && e.games.length) set('게임점수', formatGames(e.games, e.gameMode));
    set('승패', e.status && e.type === '매칭신청' ? e.status : e.result);
    if (e.pain && e.pain.length) set('아픈부위', e.pain.join(','));
    if (e.prescription) set('맞춤처방', JSON.stringify(e.prescription));
    if (e.weakness && e.weakness.length) set('약점기술', e.weakness.join(','));
    if (e.drills) set('추천드릴', JSON.stringify(e.drills));
    if (e.payload) set('소셜글', JSON.stringify(e.payload));
    else if (e.text) set('소셜글', e.text);
    set('좋아요', e.likes);
    set('사용자ID', e.userKey);
    set('대상', e.target);
    set('팀', e.team);
    set('자기소개', e.bio);
    /* 비밀번호(24번째)는 앱이 절대 채우지 않습니다. 브리지가 해시를 관리. */
    if (e.theme) set('꾸미기', typeof e.theme === 'string' ? e.theme : JSON.stringify(e.theme));
    return c;
  }

  /* --- 모음 --- */
  function index(rows) {
    var out = { all: [], byType: {}, byId: {} };
    for (var i = 0; i < rows.length; i++) {
      var e = rows[i].type ? rows[i] : fromRow(rows[i]);
      if (!e.id) continue;
      out.byId[e.id] = e;
      if (e.type === '삭제') continue;   /* 브리지에서 지운 행은 건너뜁니다 */
      out.all.push(e);
      (out.byType[e.type] = out.byType[e.type] || []).push(e);
    }
    return out;
  }

  function latestPerUser(profiles) {
    var map = {};
    var sorted = U.sortBy(profiles, function (p) { return p.createdAt || ''; });
    sorted.forEach(function (p) { if (p.userKey) map[p.userKey] = p; });
    return map;
  }

  /* 내 프로필 행 고르기 — bm-v1.84.0
   *  · 예전에는 createdAt 문자열만 비교하고 pop() 해서, 같은 초(second)에 저장된 두 행이면
   *    어느 것이 먼저인지 배열 순서에 맡겼습니다(state.rows 는 새 행을 앞에 넣습니다) →
   *    라켓·스트링을 저장한 뒤 곧바로 다른 꾸미기 저장이 겹치면 방금 쓴 행 대신 옛 행을
   *    골라, 다시 열 때 라켓·텐션이 빈 값으로 보이는 원인이 됐습니다.
   *  · 이제 (createdAt, id) 로 확실히 '가장 나중 행'을 고릅니다(id 는 시간+난수라 항상 큽니다). */
  function profileOf(idx, userKey) {
    var list = (idx.byType['프로필'] || []).filter(function (p) { return p.userKey === userKey; });
    if (!list.length) return { nick: '', level: '', discipline: '', bio: '', theme: null };
    /* 같은 시각(초)에 저장된 행은 배열 순서(= 저장된 순서: 기기 행은 뒤에 붙고, 서버 행은
     * created_at·id 오름차순)로 뒤에 있는 쪽이 더 새 행입니다. 그래서 '>=' 로 고릅니다. */
    var best = list[0];
    for (var i = 1; i < list.length; i++) {
      if (String(list[i].createdAt || '') >= String(best.createdAt || '')) best = list[i];
    }
    return best;
  }

  /* 최근 프로필 행 중 theme.gear(라켓·스트링 기록)를 가진 마지막 행 — bm-v1.84.0
   *  · 새 행이 gear 칸을 아예 담지 않았을 때(예전 버전이 쓴 행·다른 화면이 만든 행)
   *    마지막으로 저장된 라켓 기록을 이어받아 '저장한 값이 사라진' 일이 없게 합니다.
   *  · gear 칸을 빈 값으로 *명시*해 저장한 행이 있으면(사용자가 기록을 지운 경우)
   *    그 행에서는 이어받지 않습니다(지운 기록이 되살아나지 않게). */
  function gearCarryFrom(idx, userKey) {
    var list = (idx.byType['프로필'] || []).filter(function (p) { return p.userKey === userKey; });
    if (!list || !list.length) return null;
    var best = null;
    for (var i = 0; i < list.length; i++) {
      var p = list[i];
      var theme = p && p.theme;
      var g = theme && theme.gear;
      if (!g) continue;
      var filled = !!(String(g.racket || '').trim() || String(g.string || '').trim() ||
        Number(g.tension) || String(g.strungAt || '').trim());
      if (!filled) continue;                       /* 비어 있는 gear 칸은 '지운 기록'이라 이어받지 않음 */
      if (!best || String(p.createdAt || '') >= String(best.createdAt || '')) best = p;
    }
    return best ? best.theme.gear : null;
  }

  function displayName(idx, userKey) {
    var p = profileOf(idx, userKey);
    return p.nick || '이름없음';
  }

  /* --- 하트 경제 ---
   * 시트의 행이 곧 원장(ledger)입니다. 캐시 값이 아니라 행을 세어 계산합니다.
   *   적립: 출석하트 / 광고하트 / 선물하트(받음) / 하트합치기 / 후기하트(내 후기 좋아요)
   *   사용: 선물하트(보냄) / 내하트사용(매칭) / 꾸미기구매(테마)
   *
   * bm-v1.99.0 — '후기하트'는 **다른 사람이 내 체육관 후기에 ❤ 좋아요를 누를 때**
   * 좋아요를 누른 사람(userKey)이 남기는 행입니다. 후기 주인(target)의 원장만 +1로 셉니다.
   *   · 본인 글 + 본인 좋아요는 0 (행을 쓰지 않고, 설령 있어도 세지 않습니다)
   *   · 같은 사람이 같은 후기에 취소 후 다시 눌러도 1회 (사람+글 기준 1줄만 인정)
   *   · 하루 최대 3개 (KST 날짜 기준 — 4번째부터는 좋아요 수만 오르고 하트는 안 옵니다)
   *   · 서버(supabase/heart-rpc-v1.99-review-like.sql)가 같은 규칙으로 heart_balance 를 셉니다
   */
  var REVIEW_LIKE = { type: '후기하트', gain: 1, perDay: 3 };
  function dateKeyOf(row) {
    return row.date || (row.createdAt || '').slice(0, 10);
  }

  function atMsOf(row) {
    var t = Date.parse(String(row.createdAt || '').replace(' ', 'T'));
    return isNaN(t) ? 0 : t;
  }

  function nickOf(idx, key) {
    if (!key) return '';
    var p = profileOf(idx, key);
    return p.nick || '';
  }

  function listOf(idx, type, userKey) {
    return (idx.byType[type] || []).filter(function (r) { return r.userKey === userKey; });
  }

  /* 내 후기에 눌린 좋아요 중 '하트로 인정되는 줄'만 골라 돌려줍니다 (bm-v1.99.0)
   *  · ① 다른 사람이 누른 것만 (본인 글에 본인이 누른 것은 제외)
   *  · ② 같은 사람 × 같은 후기는 처음 한 번만 (취소 후 다시 눌러도 늘지 않음)
   *  · ③ 하루 3개까지 — 그날 네 번째부터는 인정하지 않습니다(좋아요 수는 그대로)
   */
  function reviewLikeCredits(idx, userKey) {
    var key = String(userKey || '');
    if (!key) return [];
    var rows = (idx.byType[REVIEW_LIKE.type] || []).filter(function (r) {
      if (String(r.target || '') !== key) return false;
      if (!r.userKey || String(r.userKey) === key) return false;
      return Number(r.likes == null ? REVIEW_LIKE.gain : r.likes) > 0;
    });
    var seen = {};
    var uniq = [];
    U.sortBy(rows, function (r) { return (r.createdAt || '') + '|' + (r.id || ''); }).forEach(function (r) {
      var k = String(r.userKey) + '|' + String(r.team || '');
      if (seen[k]) return;
      seen[k] = 1;
      uniq.push(r);
    });
    var perDay = {};
    return uniq.filter(function (r) {
      var day = dateKeyOf(r) || '';
      var n = perDay[day] = (perDay[day] || 0) + 1;
      return n <= REVIEW_LIKE.perDay;
    });
  }

  function heartLedger(idx, userKey) {
    var R = HEART_RULES;
    var earned = 0, spent = 0, history = [];

    function add(kind, label, delta, row, note, idSuffix) {
      if (delta > 0) earned += delta; else spent += -delta;
      history.push({
        id: (row.id || '') + (idSuffix || ''), at: row.createdAt, atMs: atMsOf(row), date: dateKeyOf(row),
        delta: delta, kind: kind, label: label, note: note || '', target: row.target || ''
      });
    }

    listOf(idx, '출석하트', userKey).forEach(function (h) {
      add('checkin', '출석 체크', h.likes || R.CHECKIN, h);
    });
    /* 연속 출석 보너스 (bm-v1.36.0 → bm-v1.64.0: 3·7·14일)
     *  · 출석 행을 날짜 순으로 훑어 연속 일수를 세고, 3·7·14일째(그 뒤 14일마다)에 보너스를 한 줄 더 남깁니다.
     *  · 보너스 행을 따로 저장하지 않고 기록에서 매번 세므로(멱등) 앱을 다시 열거나
     *    기기를 바꿔도 잔액이 같고, 지난 연속에도 소급해 한 번만 잡힙니다.
     *  · 중복 적립 방지 키 = 그 보너스를 받은 날짜(streakClaimKey) — 하루에 한 번만.
     *  · 서버(브리지)는 출석 행을 1개로만 세므로 행 값은 그대로 두고 원장에서만 더합니다. */
    var checkinByDay = {};
    listOf(idx, '출석하트', userKey).forEach(function (h) {
      var day = dateKeyOf(h);
      if (!day) return;
      var cur = checkinByDay[day];
      if (!cur || atMsOf(h) > atMsOf(cur)) checkinByDay[day] = h;
    });
    var checkinDays = Object.keys(checkinByDay).sort();
    var run = 0, prevDay = '', claimed = {};
    checkinDays.forEach(function (day) {
      var gap = prevDay ? Math.round((U.parseYmd(day) - U.parseYmd(prevDay)) / 86400000) : 0;
      run = gap === 1 ? run + 1 : 1;
      prevDay = day;
      var bonus = streakBonusFor(run);
      if (!bonus) return;
      var claim = streakClaimKey(day);
      if (!claim || claimed[claim]) return;          /* 같은 날 같은 보너스는 두 번 넣지 않습니다 */
      claimed[claim] = 1;
      add('streak', bonus.label, bonus.amount, checkinByDay[day], '보너스');
    });
    listOf(idx, '광고하트', userKey).forEach(function (h) {
      add('ad', '광고 보고 받기', h.likes || R.AD_REWARD, h);
    });
    /* 오늘의 하트 부스트 (bm-v1.73.0)
     *  · 하트 부스트(영구 +1)를 아직 열지 않은 사람도 광고를 볼 이유를 만들기 위해,
     *    **그날 첫 광고 한 편**에 하트 +1을 한 번 더 줍니다(하루 1회).
     *  · 보너스 행을 따로 저장하지 않고 '그날 첫 광고 행'에서 매번 세므로(멱등)
     *    앱을 다시 열거나 기기를 바꿔도 잔액이 같고, 같은 날 두 번 불지 않습니다.
     *  · 하트 부스트(영구 +1)와는 별개라 함께 받을 수 있습니다(첫 광고 = 1 + 부스트 1 + 오늘 부스트 1). */
    var adByDay = {};
    listOf(idx, '광고하트', userKey).forEach(function (h) {
      var day = dateKeyOf(h);
      if (!day) return;
      var cur = adByDay[day];
      if (!cur || atMsOf(h) < atMsOf(cur)) adByDay[day] = h;
    });
    Object.keys(adByDay).forEach(function (day) {
      add('ad-boost', DAILY_BOOST.label, DAILY_BOOST.amount, adByDay[day], '하루 1회', ':daily');
    });
    /* 2026-12-29 12:00 점검 ② — '하트합치기'는 지금 앱이 새로 만들지 않는 옛 기록 호환용 행입니다
     *  (README '기존 데이터 호환' · 이전에 모아 둔 하트를 새 원장에 합산해 옮겨 온 기록).
     *  '하트 합치기'만으로는 어떤 활동인지 알 수 없어, 이전 기록에서 넘어온 하트임을 바로 알게 씁니다. */
    listOf(idx, '하트합치기', userKey).forEach(function (h) {
      add('merge', '이전에 모은 하트', h.likes || 1, h, '기존 기록 합산');
    });
    /* 내 체육관 후기에 다른 사람이 누른 ❤ 좋아요 (bm-v1.99.0) — 사람·글당 1회, 하루 3개
     *  · 메모에는 누른 사람 닉네임(행에 적힌 값 → 프로필)을 붙여 누가 눌렀는지 보이게 합니다. */
    reviewLikeCredits(idx, userKey).forEach(function (h) {
      var who = String(h.nick || '').trim() || nickOf(idx, h.userKey);
      add('review-like', '내 후기 좋아요', REVIEW_LIKE.gain, h, who);
    });
    (idx.byType['선물하트'] || []).forEach(function (h) {
      var amount = h.likes || R.GIFT_COST;
      if (h.target === userKey) {
        add('gift-in', '하트 선물 받음', amount, h, nickOf(idx, h.userKey));
      } else if (h.userKey === userKey) {
        add('gift-out', '하트 선물 보냄', -amount, h, nickOf(idx, h.target));
      }
    });
    listOf(idx, '내하트사용', userKey).forEach(function (h) {
      add('match', '매칭 신청', -(h.likes || R.MATCH_COST), h, nickOf(idx, h.target));
    });
    /* 1:1 매칭 (v1.12.0~) — 보낼 때가 아니라 '상대가 수락할 때' 보낸 사람 하트를 뺍니다.
     * 요청 행 자체에 payOn:'accept' 를 적어 두므로, 상대 기기에서 수락해도
     * 보낸 사람의 원장(행을 세어 계산)에 바로 반영됩니다.
     * 예전 요청(payOn 없음)은 이미 '내하트사용' 행이 있어 두 번 차감되지 않게 건너뜁니다. */
    listOf(idx, '매칭신청', userKey).forEach(function (r) {
      var pl = r.payload || {};
      if (pl.payOn !== 'accept' || r.status !== '수락') return;
      var cost = Number(pl.heartCost) || R.MATCH_COST;
      var charged = pl.charged == null ? cost : Number(pl.charged);
      charged = Math.max(0, Math.min(cost, isFinite(charged) ? charged : cost));
      if (charged <= 0) return;
      add('match', '매칭 성사', -charged, r, nickOf(idx, r.target));
    });
    listOf(idx, '꾸미기구매', userKey).forEach(function (h) {
      var target = String(h.target || '');
      /* 2026-12-19 12:00 점검 ① — 커스텀 라켓 파츠는 내부 ID 대신 한글 파츠 이름으로 */
      var racketPart = racketPartTarget(target, h);
      var racketPrice = 0;
      if (racketPart && typeof BM !== 'undefined' && BM.racketcustom && BM.racketcustom.priceOf) {
        racketPrice = BM.racketcustom.priceOf(racketPart.slot, racketPart.id) || 0;
      }
      var price = Number(h.likes || 0) || racketPrice || decoPrice(target) || R.THEME_PRICES[target] || 0;
      if (price <= 0) return;                 /* 무료 테마·무료 꾸미기 구매 기록은 원장에서 제외 */
      if (racketPart) { add('deco-part', '꾸미기 구매', -price, h, racketPartName(racketPart)); return; }
      if (target.indexOf('frame:') === 0) { add('deco-frame', '프레임 해금', -price, h, frameName(target.slice(6))); return; }
      if (target.indexOf('badge:') === 0) { add('deco-badge', '배지 해금', -price, h, badgeLabel(target.slice(6))); return; }
      if (target === BOOST_ID) { add('deco-boost', '하트 부스트 해금', -price, h, '출석·광고 +1'); return; }
      if (target === 'card:champ') { add('deco-card', '챔피언 프레임 해금', -price, h, '대회 인증 카드'); return; }
      /* bm-v1.82.0 — 하트로 여는 스페셜 스매시 이펙트(불꽃 스매시·번개 셔틀) */
      if (target.indexOf('effect:') === 0) {
        var fxName = '스매시 이펙트';
        try {
          if (typeof BM !== 'undefined' && BM.racketcustom) {
            var fxIt = BM.racketcustom.itemOf('effect', target.slice(7));
            if (fxIt && fxIt.name) fxName = fxIt.name;
          }
        } catch (e) { /* 이름을 못 찾아도 금액은 그대로 셉니다 */ }
        add('deco-smash', '스매시 이펙트 해금', -price, h, fxName);
        return;
      }
      var theme = THEMES.filter(function (t) { return t.id === target; })[0];
      add('theme', '꾸미기 구매', -price, h, theme ? theme.name : target);
    });

    return {
      base: R.BASE,
      earned: earned,
      spent: spent,
      balance: R.BASE + earned - spent,
      history: U.sortBy(history, function (h) { return h.at || ''; }, true)
    };
  }

  /* 다음 연속 출석 보너스까지 남은 날 (3·7·14일 → 그 뒤 14일마다) */
  function streakBonusLeft(days) {
    return nextStreakBonus(days).left;
  }

  /* 광고 적립 거래 ID (bm-v1.36.0)
   *  · 보상형 광고 한 번에 ID 하나를 붙여, 같은 시청 건이 두 번 적립되는 것을 막습니다.
   *  · 앱이 ID를 주지 않으면 js/ads.js 가 시각 기반으로 만들어 넘깁니다.
   *  · ID는 '광고하트' 행의 메모(소셜글 칸)에 'tx:…' 로 남습니다(새 칸 없음). */
  var AD_TX_PREFIX = 'tx:';
  var AD_TX_MAX = 48;

  function cleanTxId(v) {
    var s = String(v == null ? '' : v).trim();
    if (!s || s.length > 200) return '';
    s = s.replace(/[^A-Za-z0-9._:-]/g, '');
    return s.slice(0, AD_TX_MAX);
  }

  function adTxNote(txId) {
    var id = cleanTxId(txId);
    return id ? AD_TX_PREFIX + id : '';
  }

  function adTxOf(row) {
    var t = String((row && (row.text || row.note)) || '').trim();
    if (t.indexOf(AD_TX_PREFIX) !== 0) return '';
    return cleanTxId(t.slice(AD_TX_PREFIX.length));
  }

  function adTxSeen(idx, userKey, txId) {
    var id = cleanTxId(txId);
    if (!id) return false;
    return listOf(idx, '광고하트', userKey).some(function (h) { return adTxOf(h) === id; });
  }

  /* 그 날짜에 받은 연속 보너스의 중복 방지 키 — 하루 한 번 */
  function streakClaimKey(day) {
    var d = String(day || '').slice(0, 10);
    return d ? 'streak:' + d : '';
  }

  /* 이번 연속(run일째)에 줄 보너스가 있는지 — { key, days, amount, label } 또는 null */
  function streakBonusFor(run) {
    var d = Math.max(0, Math.round(Number(run) || 0));
    if (!d) return null;
    for (var i = 0; i < STREAK_BONUSES.length; i++) {
      if (d === STREAK_BONUSES[i].days) {
        return { key: 'streak:' + d, days: d, amount: STREAK_BONUSES[i].amount, label: d + '일 연속 출석 보너스' };
      }
    }
    if (d > STREAK_BONUS_REPEAT_DAYS && d % STREAK_BONUS_REPEAT_DAYS === 0) {
      return {
        key: 'streak:' + d, days: d, amount: streakRepeatAmount(),
        label: d + '일 연속 출석 보너스'
      };
    }
    return null;
  }

  /* 다음 연속 출석 보너스까지 — { days, left, amount, label } */
  function nextStreakBonus(streak) {
    var d = Math.max(0, Math.round(Number(streak) || 0));
    for (var i = 0; i < STREAK_BONUSES.length; i++) {
      if (d < STREAK_BONUSES[i].days) {
        return {
          days: STREAK_BONUSES[i].days, left: STREAK_BONUSES[i].days - d,
          amount: STREAK_BONUSES[i].amount, label: STREAK_BONUSES[i].days + '일 연속 출석 보너스'
        };
      }
    }
    var n = (Math.floor(d / STREAK_BONUS_REPEAT_DAYS) + 1) * STREAK_BONUS_REPEAT_DAYS;
    return {
      days: n, left: n - d,
      amount: streakRepeatAmount(), label: n + '일 연속 출석 보너스'
    };
  }

  /* bm-v1.158.0 — 알림 배지를 한 곳에서 셉니다.
   *  · nav  = 안 읽은 메시지 + '나에게 온 대기 중 요청'      (하단 1:1 매칭 탭 배지)
   *  · chat = 안 읽은 메시지 + 친구 요청 + '나에게 온 대기 중 요청' (상단 채팅 배지)
   *  · 매칭 신청·취소·수락·거절은 요청 행의 상태만 바꾸므로, 상태가 바뀌면
   *    여기서 다시 세는 값이 그 자리에서 줄고(늘고) 화면 두 곳이 같은 숫자를 씁니다. */
  function chromeCounts(state) {
    var st = state || {};
    var data = st.data || {};
    var me = (st.me && st.me.key) || '';
    var pending = (data.requests || []).filter(function (r) {
      return r && r.target === me && r.status === '대기';
    }).length;
    var unread = Number(data.unread) || 0;
    var friendReq = (data.friendRequests || []).length;
    return {
      pending: pending, unread: unread, friendReq: friendReq,
      nav: unread + pending, chat: unread + friendReq + pending
    };
  }

  /* 화면용: 잔액 + 오늘 적립/광고 현황 + 출석 여부 */
  function heartStatus(idx, userKey, nowMs, theme) {    var R = HEART_RULES;
    var ledger = heartLedger(idx, userKey);
    var now = nowMs || Date.now();
    var today = U.ymd(new Date(now));

    var ads = listOf(idx, '광고하트', userKey);
    var adToday = ads.filter(function (h) { return dateKeyOf(h) === today; }).length;
    var lastAdAt = ads.reduce(function (max, h) { return Math.max(max, atMsOf(h)); }, 0);
    var nextAdAt = lastAdAt ? lastAdAt + R.AD_COOLDOWN_SEC * 1000 : 0;
    var nextAdInSec = Math.max(0, Math.ceil((nextAdAt - now) / 1000));

    var checkedInToday = listOf(idx, '출석하트', userKey).some(function (h) {
      return dateKeyOf(h) === today;
    });

    var todayEarned = 0, todaySpent = 0;
    ledger.history.forEach(function (h) {
      if (h.date !== today) return;
      if (h.delta > 0) todayEarned += h.delta; else todaySpent += -h.delta;
    });
    /* 오늘 후기 좋아요로 받은 하트 — 하루 3개 안내에 씁니다 (bm-v1.99.0) */
    var reviewToday = ledger.history.filter(function (h) {
      return h.kind === 'review-like' && h.date === today;
    }).length;

    var streak = checkinStreak(idx, userKey, now);
    var boost = heartBoost(idx, userKey, theme);
    var nextBonus = nextStreakBonus(streak);
    var dailyBoost = adDailyBoost(idx, userKey, now);

    return {
      base: ledger.base,
      earned: ledger.earned,
      spent: ledger.spent,
      balance: ledger.balance,
      history: ledger.history,

      checkinReward: R.CHECKIN + boost.bonus,
      checkedInToday: checkedInToday,
      canCheckIn: !checkedInToday,

      adReward: R.AD_REWARD + boost.bonus,
      /* 오늘의 하트 부스트 — 오늘 첫 광고에 +1 (하루 1회, 무료) */
      dailyBoost: dailyBoost,
      dailyBoostAmount: dailyBoost.amount,
      dailyBoostLeft: dailyBoost.available ? dailyBoost.amount : 0,
      adLimit: R.AD_PER_DAY,
      adUsedToday: adToday,
      adRemaining: Math.max(0, R.AD_PER_DAY - adToday),
      adCooldownSec: R.AD_COOLDOWN_SEC,
      nextAdInSec: nextAdInSec,
      /* 다음 광고까지 남은 시간의 기준점(ms). 파생 시각이 지나도
       * 화면이 1초마다 다시 계산할 수 있게 절대 시각을 함께 넘깁니다. */
      nextAdAt: nextAdAt,
      canWatchAd: adToday < R.AD_PER_DAY && nextAdInSec <= 0,

      matchCost: R.MATCH_COST,
      giftCost: R.GIFT_COST,

      checkinStreak: streak,
      streakNext: nextStreakMilestone(streak),
      streakUnlocks: streakUnlocked(streak),
      /* 연속 출석 보너스 안내 (bm-v1.64.0 — 3·7·14일) —
       * MY 하트 카드와 공용 하트 시트가 이 값을 씁니다 */
      streakBonus: nextBonus,
      streakBonusNext: nextBonus,
      streakBonuses: STREAK_BONUSES.map(function (b) { return { days: b.days, amount: b.amount }; }),
      /* 하트 부스트 상태 — MY 카드의 '부스트 적용 중(+1)' */
      boost: boost,

      todayEarned: todayEarned,
      todaySpent: todaySpent,

      /* 내 후기 좋아요 보상 (bm-v1.99.0) — MY 하트 카드·후기 카드가 함께 씁니다 */
      reviewLike: {
        today: reviewToday,
        perDay: REVIEW_LIKE.perDay,
        gain: REVIEW_LIKE.gain,
        remaining: Math.max(0, REVIEW_LIKE.perDay - reviewToday)
      }
    };
  }

  /* 테마 소유 여부: 무료 테마(지금은 4종 모두)는 항상 소유 */
  function ownsTheme(idx, userKey, themeId) {
    var price = HEART_RULES.THEME_PRICES[themeId];
    if (price === undefined) return false;
    if (price <= 0) return true;
    return listOf(idx, '꾸미기구매', userKey).some(function (h) { return h.target === themeId; });
  }

  function themeById(themeId) {
    return THEMES.filter(function (t) { return t.id === themeId; })[0] || null;
  }

  function themePrice(themeId) {
    var p = HEART_RULES.THEME_PRICES[themeId];
    if (p !== undefined) return p;
    var t = themeById(themeId);
    return t ? t.price : 0;
  }

  /* --- 통계 --- */
  function stats(idx, userKey) {
    var recs = (idx.byType['기록'] || []).filter(function (r) { return !userKey || r.userKey === userKey; });
    var games = (idx.byType['경기'] || []).filter(function (r) { return !userKey || r.userKey === userKey; });
    var all = recs.concat(games);
    var today = U.parseYmd(U.ymd());
    var monthKey = U.ymd().slice(0, 7);
    var thisMonth = all.filter(function (r) { return (r.date || '').slice(0, 7) === monthKey; });
    var withScore = all.filter(function (r) { return r.score; });
    var wins = withScore.filter(function (r) { return (r.result || resultFromScore(r.score)) === '승'; }).length;
    var losses = withScore.filter(function (r) { return (r.result || resultFromScore(r.score)) === '패'; }).length;

    var dates = U.uniq(all.map(function (r) { return r.date; })).sort().reverse();
    var streak = 0;
    if (dates.length) {
      var cursor = U.parseYmd(dates[0]);
      var todayDiff = Math.round((today - cursor) / 86400000);
      if (todayDiff > 1) streak = 0;
      else {
        streak = 1;
        for (var i = 1; i < dates.length; i++) {
          var prev = U.parseYmd(dates[i - 1]), cur = U.parseYmd(dates[i]);
          if (Math.round((prev - cur) / 86400000) === 1) streak++;
          else break;
        }
      }
    }

    var conds = all.filter(function (r) { return r.cond != null; });
    var last14 = all.filter(function (r) {
      var d = U.parseYmd(r.date);
      return d && (today - d) / 86400000 < 14;
    });

    return {
      count: all.length,
      recordCount: recs.length,
      gameCount: games.length,
      minutesTotal: U.sum(all, function (r) { return r.minutes || 0; }),
      minutesMonth: U.sum(thisMonth, function (r) { return r.minutes || 0; }),
      sessions14: last14.length,
      winRate: wins + losses ? Math.round((wins / (wins + losses)) * 100) : null,
      wins: wins, losses: losses,
      streak: streak,
      avgCond: conds.length ? Math.round((U.sum(conds, function (r) { return r.cond; }) / conds.length) * 10) / 10 : null,
      lastDate: dates[0] || null
    };
  }

  /* --- 매칭 점수 --- */
  function levelGap(a, b) {
    var A = GRADES.indexOf(normalizeGrade(a)), B = GRADES.indexOf(normalizeGrade(b));
    if (A < 0 || B < 0) return 9;
    return Math.abs(A - B);
  }

  function matchScore(me, other, myProfileRow) {
    me = me || {}; other = other || {};
    var score = 30, reasons = [];   /* 0~90 사이로 퍼지게 설계 */
    var gap = levelGap(me.level, other.level);
    if (gap === 0) { score += 24; reasons.push('같은 급수'); }
    else if (gap === 1) { score += 12; reasons.push('급수 한 단계 차이'); }
    else { score += 2; }
    if (me.region && me.region === other.region) { score += 16; reasons.push('같은 지역'); }
    else if (other.region) { score += 3; }
    if (me.discipline && me.discipline === other.discipline) { score += 6; reasons.push(other.discipline + ' 선호'); }
    if (me.availability && other.availability && (me.availability === other.availability || me.availability === '무관' || other.availability === '무관')) {
      score += 5; reasons.push('시간대가 맞음');
    }
    if (me.experience && other.experience) {
      var ex = VOCAB.experience.indexOf(me.experience), ox = VOCAB.experience.indexOf(other.experience);
      if (ex >= 0 && ox >= 0 && Math.abs(ex - ox) <= 1) score += 3;
    }
    if (myProfileRow && myProfileRow.club && other.club && myProfileRow.club === other.club) {
      score += 6; reasons.push('같은 클럽');
    }
    return { score: U.clamp(Math.round(score), 10, 92), reasons: reasons };
  }

  /* ============================================================
   * 함께 치기 좋은 때 — 요청 카드의 한 줄 궁합 힌트 (bm-v1.114.0)
   *  · 12계정 QA에서 '받은 요청'을 열어도 급수·종목밖에 없어 수락할지 망설여지는 점을 보고,
   *    두 사람의 운동 가능 시간대와 같은 체육관을 한 줄로 견줘 보여 줍니다.
   *  · 새 칸·새 표 없이 이미 있는 매칭프로필의 availability·club 만 씨서 계산합니다.
   *  · 문구는 짧게: '둘 다 주말 · 같은 나래울' / '시간대가 달라요 · 나 주말 / 상대 평일 저녁'
   * ============================================================ */
  var AVAIL_KEYS = ['평일 아침', '평일 낮', '평일 저녁', '주말'];
  function availabilitySlots(v) {
    var s = String(v == null ? '' : v);
    if (!s) return [];
    if (/무관|상시|언제든|아무때나/.test(s)) return AVAIL_KEYS.slice();
    var out = [];
    if (/주말|토·일|토일/.test(s)) out.push('주말');
    if (/평일/.test(s)) {
      if (/아침|오전/.test(s)) out.push('평일 아침');
      if (/낮|점심|오후/.test(s)) out.push('평일 낮');
      if (/저녁|밤|퇴근/.test(s)) out.push('평일 저녁');
      if (!/아침|오전|낮|점심|오후|저녁|밤|퇴근/.test(s)) out.push('평일 저녁');
    }
    if (!out.length && /아침/.test(s)) out.push('평일 아침');
    return out;
  }
  /* 두 사람의 시간대·체육관을 견줘 한 줄로 — 화면(요청 카드·편지지)이 그대로 씨습니다 */
  function matchOverlap(idx, meKey, otherKey, meProfile) {
    var mineP = meProfile || {};
    if (!mineP.availability) {
      var mpv = matchProfileOf(idx, meKey) || {};
      if (mpv.availability) mineP = { availability: mpv.availability, club: mineP.club || mpv.club };
    }
    var theirsP = matchProfileOf(idx, otherKey) || {};
    var mine = String(mineP.availability || '');
    var theirs = String(theirsP.availability || '');
    var ms = availabilitySlots(mine), ts = availabilitySlots(theirs);
    var shared = ms.filter(function (k) { return ts.indexOf(k) >= 0; });
    var sameClub = !!(mineP.club && theirsP.club && String(mineP.club) === String(theirsP.club));
    var sameRegion = !!(mineP.region && theirsP.region && String(mineP.region) === String(theirsP.region));
    var parts = [];
    if (shared.length === AVAIL_KEYS.length) parts.push('시간대 무관 · 언제든 좋아요');
    else if (shared.length) parts.push('둘 다 ' + shared.join('·'));
    else if (mine && theirs) parts.push('시간대가 달라요 · 나 ' + mine + ' / 상대 ' + theirs);
    if (sameClub) parts.push('같은 ' + mineP.club);
    return {
      mine: mine, theirs: theirs, shared: shared,
      sameClub: sameClub, sameRegion: sameRegion, club: mineP.club || '',
      tone: shared.length ? 'good' : (mine && theirs ? 'diff' : ''),
      text: parts.join(' · ')
    };
  }

  /* --- 채팅 --- */
  function chatRooms(idx, userKey) {
    var msgs = (idx.byType['매칭채팅'] || []).filter(function (m) {
      return m.userKey === userKey || m.target === userKey;
    });
    var reads = (idx.byType['채팅읽음'] || []).filter(function (r) { return r.userKey === userKey; });
    var readAt = {};
    reads.forEach(function (r) {
      var key = r.team || r.target;
      if (!readAt[key] || r.createdAt > readAt[key]) readAt[key] = r.createdAt;
    });
    var groups = U.groupBy(msgs, function (m) { return m.team || m.id; });
    return Object.keys(groups).map(function (roomId) {
      var list = U.sortBy(groups[roomId], function (m) { return m.createdAt || ''; });
      var last = list[list.length - 1] || {};
      var other = '';
      list.forEach(function (m) {
        var cand = m.userKey === userKey ? m.target : m.userKey;
        if (cand && cand !== userKey) other = cand;
      });
      var since = readAt[roomId] || readAt[other] || '';
      var unread = list.filter(function (m) {
        return m.userKey !== userKey && (!since || (m.createdAt || '') > since);
      }).length;
      return { roomId: roomId, other: other, messages: list, last: last, unread: unread, at: last.createdAt || '' };
    }).sort(function (a, b) { return a.at < b.at ? 1 : -1; });
  }

  /* --- 매칭 검색 · 필터 ---
   * 화면과 테스트가 같은 규칙을 쓰도록 순수 함수로 둡니다.
   *  검색어: 닉네임 · 지역 · 클럽 · 소개 · 급수 · 종목 · 성별 · 경력 · 가능 시간
   *  필터: 급수 / 성별 / 종목 / 지역 (값이 '전체'이거나 비어 있으면 통과) */
  function searchText(p) {
    p = p || {};
    return [p.nick, p.region, p.club, p.bio, p.level, p.discipline, p.gender,
      p.experience, p.availability, p.badge]
      .filter(function (v) { return v != null && v !== ''; }).join(' ').toLowerCase();
  }

  function queryTerms(query) {
    return String(query == null ? '' : query).toLowerCase().split(/[\s,]+/).filter(Boolean);
  }

  function matchesQuery(p, query) {
    var terms = queryTerms(query);
    if (!terms.length) return true;
    var hay = searchText(p);
    var compact = hay.replace(/\s+/g, '');
    for (var i = 0; i < terms.length; i++) {
      var term = terms[i].replace(/\s+/g, '');
      if (compact.indexOf(term) < 0) return false;
    }
    return true;
  }

  function filterPlayers(players, filter, opts) {
    filter = filter || {};
    opts = opts || {};
    var level = filter.level || '전체';
    var gender = filter.gender || '전체';
    var region = filter.region || '전체';
    var discipline = filter.discipline || '전체';
    var query = filter.query || '';
    return (players || []).filter(function (p) {
      if (!p) return false;
      if (opts.excludeKey && p.userKey === opts.excludeKey) return false;
      if (level !== '전체' && normalizeGrade(p.level) !== level) return false;
      if (region !== '전체' && p.region !== region) return false;
      if (discipline !== '전체' && p.discipline !== discipline) return false;
      if (gender !== '전체' && normalizeGender(p.gender) !== gender) return false;
      if (!matchesQuery(p, query)) return false;
      return true;
    });
  }

  /* 화면에 보여 줄 조건 요약 — 초기화 버튼을 보일지 판단할 때도 씁니다 */
  function activeFilters(filter) {
    filter = filter || {};
    var out = [];
    ['level', 'gender', 'discipline', 'region'].forEach(function (k) {
      var v = filter[k];
      if (v && v !== '전체') out.push({ key: k, value: v });
    });
    var q = String(filter.query == null ? '' : filter.query).trim();
    if (q) out.push({ key: 'query', value: q });
    return out;
  }

  /* 매칭 찾기 목록을 보여 줄 상태인지.
   *  - 처음 들어오면 아무 조건도 고르지 않은 '안내' 상태입니다(목록 없음).
   *  - 조건·검색어를 고르거나 '전체'를 누르면 목록을 보여 줍니다.
   *  - started 값이 없는 예전 화면 상태에서는 '전체'라도 적혀 있으면 보여 주는 것으로 봅니다. */
  function matchSearchActive(filter, started) {
    filter = filter || {};
    if (started === true) return true;
    if (started === false) return false;
    if (activeFilters(filter).length) return true;
    return ['level', 'gender', 'region', 'discipline'].some(function (k) {
      return filter[k] === '전체';
    });
  }

  /* --- 매칭 신청 상태 --- */
  function matchRequests(idx, userKey) {
    return (idx.byType['매칭신청'] || []).filter(function (m) {
      return m.userKey === userKey || m.target === userKey;
    });
  }

  /* ============================================================
   * 관리자 · 멘토 심사
   * ============================================================ */
  function normEmail(v) { return String(v == null ? '' : v).trim().toLowerCase(); }

  function isAdminEmail(email) {
    return ADMIN_EMAILS.indexOf(normEmail(email)) >= 0;
  }

  /* me.admin 은 브리지가(시트 모드) 내려 주는 서버 판정값입니다.
   * 체험/로컬 모드는 로그인 세션의 이메일로 판단합니다. */
  function isAdminMe(me) {
    me = me || {};
    if (me.admin === true) return true;
    if (isAdminEmail(me.email)) return true;
    return isAdminEmail(me.key);
  }

  function matchProfileOf(idx, userKey) {
    var list = (idx.byType['매칭프로필'] || []).filter(function (m) {
      return m.userKey === userKey && m.payload;
    });
    var last = U.sortBy(list, function (m) { return m.createdAt || ''; }).pop();
    return (last && last.payload) || {};
  }

  /* ============================================================
   * 멘토 유형 · 활동 소속 · 증명 (bm-v1.45.0)
   *  · 활동 유형은 '개인 멘토' · '체육관 코치' · '선수 코치' · '클럽 운영' 넷입니다.
   *    예전에 저장된 '선수 멘토' · '코치' · '동호인 멘토' 는 값을 바꾸지 않고
   *    그대로 읽어 그대로 보여 줍니다(이미 심사된 신청의 기록을 건드리지 않습니다).
   *  · '체육관 코치' · '선수 코치' 는 어디서 코치하는지(affiliation)와
   *    증명(proof 글 · proofUrl 링크 · proofPhoto 사진)을 함께 받습니다.
   *    링크는 safeLinkUrl, 사진은 safeImageUrl 을 지나야 화면·DB에 들어갑니다.
   * ============================================================ */
  var MENTOR_TYPES = ['개인 멘토', '체육관 코치', '선수 코치', '클럽 운영'];
  var MENTOR_NEED_PROOF = ['체육관 코치', '선수 코치'];   /* 소속·증명이 필요한 유형 */
  var MENTOR = {
    typeMax: 20,              /* 유형 이름 글자 수 */
    affiliationMax: 40,       /* '나래울 배드민턴장 · 매원고 배드민턴부' */
    proofMax: 60,             /* 증빙 메모(위촉 확인 번호 등) */
    proofUrlMax: 300,         /* 증빙 링크 */
    photoMax: 48000           /* 증빙 사진(data:image, base64) — 시트 한 칸(50,000자) 안 */
  };

  function mentorTypeOf(v) {
    var s = tidyText(v, MENTOR.typeMax);
    return s || '개인 멘토';
  }

  /* '체육관 코치' · '선수 코치' 인지 — 소속·증명을 받아야 하는 유형 */
  function mentorNeedsProof(type) {
    return MENTOR_NEED_PROOF.indexOf(mentorTypeOf(type)) >= 0;
  }

  function cleanAffiliation(v) { return tidyText(v, MENTOR.affiliationMax); }
  function cleanProofText(v) { return tidyText(v, MENTOR.proofMax); }
  function cleanProofUrl(v) { return safeLinkUrl(v, { max: MENTOR.proofUrlMax }); }
  function cleanProofPhoto(v) {
    var s = safeImageUrl(v);
    /* 증빙 사진은 앱이 직접 줄인 data:image/png|jpeg|webp 만 (외부 주소는 받지 않습니다) */
    return /^data:image\//i.test(s) && s.length <= MENTOR.photoMax ? s : '';
  }

  /* 신청 한 건의 증명 — 글·링크·사진 중 무엇이 있는지 */
  function mentorProofOf(pl) {
    pl = pl || {};
    var out = {
      text: cleanProofText(pl.proof),
      url: cleanProofUrl(pl.proofUrl),
      photo: cleanProofPhoto(pl.proofPhoto)
    };
    out.any = !!(out.text || out.url || out.photo);
    return out;
  }

  /* 신청 payload → 화면 배지에 쓰는 값 (구분 · 소속 · 증명 여부) */
  function mentorBadgeOf(pl) {
    pl = pl || {};
    return {
      type: mentorTypeOf(pl.type),
      affiliation: cleanAffiliation(pl.affiliation),
      proofed: mentorProofOf(pl).any
    };
  }

  /* 승인된 코치 줄 — '나래울 배드민턴장 · 활동 증명됨'
   *  · 승인 + 증명이 있을 때만 '활동 증명됨' 을 붙입니다(심사 전 신청에는 붙이지 않음). */
  function mentorAffiliationLine(a) {
    a = a || {};
    var out = [];
    var aff = cleanAffiliation(a.affiliation);
    if (aff) out.push(aff);
    if (a.status === '승인' && (a.proofed != null ? a.proofed : mentorProofOf(a.payload).any)) out.push('활동 증명됨');
    return out.join(' · ');
  }

  /* 체육관 이름 빠른 선택 — BM.gyms(전국 목록)에서 이름·동네·주소로 찾습니다.
   *  · 한 글자부터 찾고, 최대 limit 곳. 화면(멘토 신청)과 테스트가 같이 씁니다. */
  function gymNameSuggestions(q, limit) {
    var G = root.BM && root.BM.gyms;
    var list = (G && typeof G.all === 'function') ? G.all() : [];
    var s = String(q == null ? '' : q).replace(/\s+/g, '').toLowerCase();
    var n = limit || 5;
    var out = [];
    if (!s || !list.length) return out;
    list.forEach(function (v) {
      if (out.length >= n) return;
      var hay = [v.name, v.area, v.region, v.addr].join('').replace(/\s+/g, '').toLowerCase();
      if (hay.indexOf(s) >= 0) out.push({ id: v.id, name: v.name, area: v.area || '' });
    });
    return out;
  }

  /* 멘토 신청 목록 — 관리자는 전부, 일반 사용자는 내 신청만 봅니다. */
  function mentorApplications(idx, meKey, admin) {
    var rows = [];
    ['멘토신청', '코치신청'].forEach(function (t) {
      rows = rows.concat(idx.byType[t] || []);
    });
    if (!admin) rows = rows.filter(function (r) { return r.userKey === meKey; });
    return U.sortBy(rows, function (r) { return r.createdAt || ''; }, true).map(function (r) {
      var pl = r.payload || {};
      var p = profileOf(idx, r.userKey);
      var mp = matchProfileOf(idx, r.userKey);
      var status = r.status || pl.status || '심사중';
      var badge = mentorBadgeOf(pl);
      var proof = mentorProofOf(pl);
      return {
        id: r.id, type: r.type, userKey: r.userKey,
        nick: r.nick || p.nick || '신청자',
        status: status,
        payload: pl,
        createdAt: r.createdAt || '',
        submitted: pl.submitted || r.createdAt || '',
        level: pl.level || p.level || '',
        discipline: pl.discipline || p.discipline || '',
        gender: normalizeGender(pl.gender || mp.gender),
        region: pl.region || mp.region || '',
        club: pl.club || mp.club || '',
        experience: pl.experience || mp.experience || '',
        awards: pl.awards || '',
        reason: pl.reason || pl.intro || '',
        /* v1.45 — 구분 · 활동 소속 · 증명(글/링크/사진) */
        mentorType: badge.type,
        affiliation: badge.affiliation,
        proof: proof.text,
        proofUrl: proof.url,
        proofPhoto: proof.photo,
        proofed: proof.any,
        bio: p.bio || ''
      };
    });
  }

  function mentorPendingCount(idx, meKey, admin) {
    if (!admin) return 0;
    return mentorApplications(idx, meKey, true).filter(function (a) { return a.status === '심사중'; }).length;
  }

  /* 한 사람의 승인된 멘토 신청 — 구분·소속·증명 (코치 카드·프로필 시트 배지)
   *  · '멘토신청'·'코치신청' 둘 다 보고, 가장 최근 승인 한 건을 씁니다.
   *  · 승인 + 증명일 때 line 이 '나래울 배드민턴장 · 활동 증명됨' 이 됩니다. */
  function approvedMentorOf(idx, userKey) {
    if (!idx || !userKey) return null;
    var rows = (idx.byType['멘토신청'] || []).concat(idx.byType['코치신청'] || [])
      .filter(function (r) {
        return r.userKey === userKey && (r.status || (r.payload && r.payload.status)) === '승인';
      });
    var last = U.sortBy(rows, function (r) { return r.createdAt || ''; }).pop();
    if (!last) return null;
    var badge = mentorBadgeOf(last.payload || {});
    return {
      id: last.id,
      type: badge.type,
      affiliation: badge.affiliation,
      proofed: badge.proofed,
      line: mentorAffiliationLine({ status: '승인', affiliation: badge.affiliation, proofed: badge.proofed })
    };
  }

  /* 승인된 코치·멘토인지 (피드백을 보낼 수 있는 사람) */
  function isCoach(idx, meKey) {
    if (!meKey) return false;
    return (idx.byType['코치신청'] || []).concat(idx.byType['멘토신청'] || []).some(function (a) {
      return a.userKey === meKey && a.status === '승인';
    });
  }

  /* ============================================================
   * 친구(친추)
   *  시트에는 '친구요청'/'친구수락'/'친구거절'/'친구삭제' 행으로 남고,
   *  한 쌍의 관계는 그 행들을 시간순으로 접어서 계산합니다(순수 함수).
   *    none     → 관계 없음
   *    sent     → 내가 요청을 보냄 (상대 응답 대기)
   *    received → 상대가 요청을 보냄 (내가 수락/거절)
   *    friends  → 친구
   * ============================================================ */
  var FRIEND_TYPES = ['친구요청', '친구수락', '친구거절', '친구삭제'];

  function friendPairRows(idx, a, b) {
    var out = [];
    FRIEND_TYPES.forEach(function (type) {
      (idx.byType[type] || []).forEach(function (r) {
        if ((r.userKey === a && r.target === b) || (r.userKey === b && r.target === a)) out.push(r);
      });
    });
    return U.sortBy(out, function (r) { return r.createdAt || ''; });
  }

  function friendState(idx, meKey, otherKey) {
    var res = { state: 'none', requestId: '', acceptId: '', since: '', incomingId: '', outgoingId: '' };
    if (!meKey || !otherKey || meKey === otherKey) return res;
    var friends = false;
    friendPairRows(idx, meKey, otherKey).forEach(function (r) {
      var mine = r.userKey === meKey;
      if (r.type === '친구요청') {
        if (mine) res.outgoingId = r.id;
        else res.incomingId = r.id;
      } else if (r.type === '친구수락') {
        friends = true;
        res.acceptId = r.id;
        res.since = r.createdAt || '';
        res.incomingId = '';
        res.outgoingId = '';
      } else if (r.type === '친구거절') {
        friends = false;
        res.acceptId = '';
        /* 내가 거절했으면 받은 요청이, 상대가 거절했으면 보낸 요청이 사라집니다 */
        if (mine) res.incomingId = '';
        else res.outgoingId = '';
      } else if (r.type === '친구삭제') {
        friends = false;
        res.acceptId = '';
      }
    });
    if (friends) {
      res.state = 'friends';
    } else if (res.incomingId) {
      res.state = 'received';
      res.requestId = res.incomingId;
    } else if (res.outgoingId) {
      res.state = 'sent';
      res.requestId = res.outgoingId;
    }
    return res;
  }

  function friendKeysOf(idx, meKey) {
    var keys = {};
    if (!meKey) return [];
    FRIEND_TYPES.forEach(function (type) {
      (idx.byType[type] || []).forEach(function (r) {
        if (r.userKey === meKey && r.target) keys[r.target] = 1;
        if (r.target === meKey && r.userKey) keys[r.userKey] = 1;
      });
    });
    delete keys[meKey];
    return Object.keys(keys);
  }

  function friendsOf(idx, meKey) {
    return friendKeysOf(idx, meKey).map(function (key) {
      var st = friendState(idx, meKey, key);
      var p = profileOf(idx, key);
      return { key: key, since: st.since, roomId: st.acceptId, nick: p.nick, level: p.level };
    }).filter(function (f) { return !!f.roomId; });
  }

  function incomingFriendRequests(idx, meKey) {
    if (!meKey) return [];
    return friendKeysOf(idx, meKey).map(function (key) {
      var st = friendState(idx, meKey, key);
      if (st.state !== 'received') return null;
      var row = (idx.byType['친구요청'] || []).filter(function (r) { return r.id === st.incomingId; })[0] || {};
      var p = profileOf(idx, key);
      return {
        id: st.incomingId, key: key,
        nick: row.nick || p.nick || '회원',
        level: p.level || '', theme: p.theme || null,
        at: row.createdAt || ''
      };
    }).filter(Boolean);
  }

  /* ============================================================
   * 친구 코드(#XXXX) — 아는 사람만 친구 추가 (bm-v1.38.0)
   *
   *  · 4자리 영문 대문자 + 숫자. 눈으로 헷갈리는 I · O · 0 · 1 은 쓰지 않습니다(32자).
   *  · user_key 하나에 코드 하나가 나오는 결정적 함수입니다. 그래서
   *    기기·서버·시트 어디서 같은 규칙으로 계산해도 같은 코드가 나오고,
   *    app_users 컬럼을 새로 만들지 않아도 됩니다.
   *      (서버 조회: app_users.user_key → friendCodeOf(user_key))
   *  · 코드를 아는 사람만 그 회원을 찾아 친구 요청을 보낼 수 있습니다.
   *    닉네임 검색·프로필 화면에는 '친구 추가' 버튼을 두지 않습니다.
   * ============================================================ */
  var FRIEND_CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  var FRIEND_CODE_LEN = 4;
  var FRIEND_CODE_SALT = 'bm-friend-code-v1:';
  /* 헷갈리는 글자 — 코드에는 없으므로 입력에 있으면 잘못 친 것으로 봅니다 */
  var FRIEND_CODE_CONFUSED = 'O0I1';   /* O·0·I·1 */

  /* FNV-1a 32bit + 마무리 섞기(bit mixer)
   *  · 어느 언어로 옮겨도 같은 값이 나오는 작은 해시.
   *  · 마무리 섞기가 없으면 비슷한 user_key(u_0001…)끼리 낮은 비트가 몰려
   *    4자리 코드 충돌이 잦아집니다(5000명 중 1/4). 믹서를 거치면 기대값대로 떨어집니다. */
  function codeHash(text) {
    var s = String(text == null ? '' : text);
    var h = 0x811c9dc5;
    for (var i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = (h + ((h << 1) + (h << 4) + (h << 7) + (h << 8) + (h << 24))) >>> 0;
    }
    h ^= h >>> 16;
    h = mul32(h, 0x7feb352d);
    h ^= h >>> 15;
    h = mul32(h, 0x846ca68b);
    h ^= h >>> 16;
    return h >>> 0;
  }

  /* 32bit 곱셈 — Math.imul이 없는 환경(아주 오래된 브라우저)에서도 같은 값 */
  function mul32(h, k) {
    if (typeof Math !== 'undefined' && Math.imul) return Math.imul(h, k) >>> 0;
    var hi = (h >>> 16) * k;
    var lo = (h & 0xffff) * k;
    return ((lo + ((hi & 0xffff) << 16)) >>> 0);
  }

  /* 내 친구 코드 — user_key 가 같으면 언제나 같은 4자리 */
  function friendCodeOf(userKey) {
    var key = String(userKey == null ? '' : userKey).trim();
    if (!key) return '';
    var out = '';
    for (var i = 0; i < FRIEND_CODE_LEN; i++) {
      var h = codeHash(FRIEND_CODE_SALT + i + ':' + key);
      out += FRIEND_CODE_ALPHABET.charAt(h % FRIEND_CODE_ALPHABET.length);
    }
    return out;
  }

  /* 화면에 보여 줄 코드 — '#A7K2' */
  function friendCodeLabel(userKey) {
    var code = friendCodeOf(userKey);
    return code ? '#' + code : '';
  }

  /* 닉네임#A7K2 (복사·공유용). 같은 사람이 여러 번 저장해도 최신 닉네임 */
  function friendCodeWithNick(idx, userKey, nick) {
    var code = friendCodeOf(userKey);
    if (!code) return '';
    var name = String(nick || (idx ? displayName(idx, userKey) : '') || '').trim();
    return (name ? name + '#' : '#') + code;
  }

  /* 사람이 친 코드 → 'A7K2'. 못 읽으면 빈 글자.
   *  · '#a7k2', 'a7k2', '나래#A7K2', ' A7K2 ' 를 모두 받습니다.
   *  · 코드에 없는 O·0·I·1 이 섞이면 잘못 친 것으로 봅니다(조용히 다른 코드로 바꾸지 않음). */
  function friendCodeParse(input) {
    var s = String(input == null ? '' : input).toUpperCase();
    var hashAt = s.lastIndexOf('#');
    if (hashAt >= 0) s = s.slice(hashAt + 1);
    s = s.replace(/[\s\-_]/g, '');
    if (!s) return '';
    var out = '';
    for (var i = 0; i < s.length; i++) {
      var ch = s.charAt(i);
      if (FRIEND_CODE_CONFUSED.indexOf(ch) >= 0) return '';
      if (FRIEND_CODE_ALPHABET.indexOf(ch) < 0) return '';
      out += ch;
    }
    return out.length === FRIEND_CODE_LEN ? out : '';
  }

  /* 코드로 찾을 수 있는 사람들 — 프로필·매칭카드가 있는 회원 전부.
   * (친구 코드는 user_key 에서 나오므로 서버 표를 따로 읽지 않아도 됩니다) */
  function friendCodeDirectory(idx) {
    var byKey = {};
    function put(key, nick, level, theme, createdAt) {
      if (!key) return;
      var cur = byKey[key];
      if (cur && String(cur.createdAt || '') > String(createdAt || '')) return;
      byKey[key] = { key: key, nick: nick || (cur && cur.nick) || '', level: level || (cur && cur.level) || '', theme: theme || (cur && cur.theme) || null, createdAt: createdAt || '' };
    }
    (idx && idx.byType['프로필'] || []).forEach(function (p) {
      put(p.userKey, p.nick, p.level, p.theme, p.createdAt);
    });
    (idx && idx.byType['매칭프로필'] || []).forEach(function (m) {
      var pl = m.payload || {};
      put(m.userKey, m.nick || pl.nick, normalizeGrade(pl.level) || m.level, null, m.createdAt);
    });
    return Object.keys(byKey).map(function (k) {
      var u = byKey[k];
      u.code = friendCodeOf(u.key);
      return u;
    }).filter(function (u) { return !!u.code; });
  }

  /* 친 코드로 회원 찾기 — { code, matches } (같은 코드가 둘이면 둘 다 돌려줍니다) */
  function friendCodeFind(idx, input) {
    var typed = String(input == null ? '' : input).trim();
    var code = friendCodeParse(typed);
    if (!code) return { code: '', matches: [], invalid: !!typed };
    var matches = friendCodeDirectory(idx).filter(function (u) { return u.code === code; });
    return { code: code, matches: matches, invalid: false };
  }

  /* 두 사람 사이의 1:1 매칭 상태 */
  function matchBetween(idx, meKey, otherKey) {
    if (!meKey || !otherKey) return { accepted: false, requestId: '', pending: false };
    var reqs = (idx.byType['매칭신청'] || []).filter(function (r) {
      return (r.userKey === meKey && r.target === otherKey) ||
        (r.userKey === otherKey && r.target === meKey);
    });
    var accepted = null, last = null;
    U.sortBy(reqs, function (r) { return r.createdAt || ''; }).forEach(function (r) {
      last = r;
      if (r.status === '수락') accepted = r;
    });
    return {
      accepted: !!accepted,
      requestId: accepted ? accepted.id : '',
      pending: !!(last && last.status === '대기')
    };
  }

  /* 코치와의 1:1 대화방 — 두 사람 키를 정렬해 만든 고정 ID라서 양쪽 기기에서 같습니다.
   * (친구·매칭처럼 별도 행 없이 '매칭채팅' 행의 팀 칸에 이 ID를 씁니다.) */
  function coachRoomId(a, b) {
    var pair = [String(a == null ? '' : a), String(b == null ? '' : b)].sort();
    return 'coach_' + encodeURIComponent(pair[0]) + '__' + encodeURIComponent(pair[1]);
  }

  /* 코치 대화 허용:
   *  · 선수 → 승인된 코치: 바로 대화를 시작할 수 있습니다(피드백 요청용).
   *  · 코치 → 선수: 이미 대화가 시작된 방이 있을 때만 이어서 답합니다(모르는 회원에게 먼저 말 걸지 않음). */
  function coachChatAllowed(idx, meKey, otherKey) {
    var meCoach = isCoach(idx, meKey);
    var otherCoach = isCoach(idx, otherKey);
    if (!meCoach && !otherCoach) return false;
    if (otherCoach && !meCoach) return true;
    var room = coachRoomId(meKey, otherKey);
    return (idx.byType['매칭채팅'] || []).some(function (m) { return String(m.team || '') === room; });
  }

  /* 승인된 코치·멘토인가 — 코치 탭(coachesOf)과 같은 기준(멘토신청·코치신청 승인) */
  function isCoachPerson(idx, key) {
    if (!idx || !key) return false;
    return isCoach(idx, key) || !!approvedMentorOf(idx, key);
  }

  /* 코치에게 보내는 일지 피드백 요청 문구인가 — feedbackAskText 가 만드는
   * '코치님, 12/9 일지(…) 보고 한 줄 피드백 부탁드려요.' 꼴을 알아봅니다. */
  function isCoachAskText(text) {
    var s = String(text == null ? '' : text);
    return s.indexOf('코치님') >= 0 && (s.indexOf('피드백') >= 0 || s.indexOf('일지') >= 0);
  }

  /* 2026-12-27 18:00 점검 ② — 코치 피드백 대화방인지 구분합니다.
   *  · 방 ID가 코치 방 규칙(coach_…)이면 kind 가 'coach' 입니다.
   *  · 코치·멘토와 1:1 매칭이 성사돼 일반 매칭 방(kind 'match')이 됐더라도, 그 방에
   *    일지 피드백 요청이 오갔거나 그 코치가 남긴 코치피드백 기록이 있으면 코치 상담방으로 봅니다.
   *    (openCoachChat 이 이미 있는 매칭 방을 그대로 써서 피드백 요청을 보내는 흐름이 있어요.)
   *  · 그냥 매칭으로 친 코치와의 잡담 방은 피드백 문맥이 없으므로 일반 매칭방 그대로입니다. */
  function isCoachThread(idx, thread, meKey) {
    if (!thread) return false;
    if (thread.kind === 'coach') return true;
    var other = String(thread.other || '');
    if (!idx || !other || !isCoachPerson(idx, other)) return false;
    if ((thread.messages || []).some(function (m) { return m && isCoachAskText(m.text); })) return true;
    if (!meKey) return false;
    return (idx.byType['코치피드백'] || []).some(function (f) {
      return String(f.userKey || '') === other && String(f.target || '') === String(meKey);
    });
  }

  /* ---------- 모집 글 단체방 (참여 문의) ----------
   * 글마다 하나인 고정 방입니다. 방 ID는 글 ID를 그대로 씁니다.
   *  · '팀' 칸은 브리지가 레코드 ID만 그대로 내려주고 사람 키처럼 보이면
   *    공개 ID(u…)로 바꿔 버립니다(sanitizeRow_). 'group_post_' 같은 접두사를 붙이면
   *    다른 기기에서는 방 ID가 달라지므로, 이미 레코드 ID인 글 ID를 그대로 씁니다.
   *  · 글 ID와 매칭신청·친구수락 ID는 모두 무작위라 서로 겹치지 않습니다.
   *  · 참여자는 따로 행을 만들지 않고, 방에 남긴 사람들(그리고 글쓴이)로 셉니다.
   *    말을 걸면 그때부터 이 기기의 대화 목록에도 방이 남습니다. */
  function groupRoomId(postId) { return String(postId == null ? '' : postId); }

  function groupPostOf(idx, roomId) {
    if (!idx || !idx.byId || !roomId) return null;
    var p = idx.byId[String(roomId)];
    return p && p.type === '소셜' ? p : null;
  }

  function isGroupRoom(idx, roomId) { return !!groupPostOf(idx, roomId); }

  function groupTitle(post) {
    var t = (post && post.topic) ? normalizeTopic(post.topic) : topicOf(post);
    return (t === MEET.topic ? MEET.roomLabel : t + ' 단체방');
  }

  function groupNote(post) {
    var m = (post && post.meet) || meetOf(post);
    var txt = meetFilled(m) ? meetText(m, ' · ') : '';
    /* 2026-12-14 아침 점검 ② — 단체방 부제에도 옛 일지 글의 '12/3컨디션'이 붙어 보이지 않게 */
    if (!txt) txt = tidyDayGap(String((post && post.text) || '').replace(/\s+/g, ' ').trim());
    return U.truncate(txt, 60);
  }

  function groupMembers(idx, post, list, meKey) {
    /* v1.43.0 — 참여자 = 글쓴이 + 수락된 게스트 + 예전 참여자(방에 말을 남긴 사람).
     * 신청만 하고 수락 전인 사람은 방 사람으로 세지 않습니다. */
    if (post && post.id) return guestRoster(idx, post, meKey).members;
    var seen = {}, out = [];
    function add(key, nick) {
      if (!key || seen[key]) return;
      seen[key] = 1;
      out.push({ key: key, nick: nick || nickOf(idx, key) || '회원', me: key === meKey });
    }
    (list || []).forEach(function (m) { add(m.userKey, m.nick); });
    return out;
  }

  /* 단체방 하나의 모습 — 참여자·메시지·안 읽음
   * 2026-12-27 18:00 점검 ① — 대화 목록에서도 연결된 모집 글의 상태를 알 수 있게
   *  일시가 지난 모집(종료)인지 함께 담습니다(화면은 '종료' 배지·무채색 톤으로 구분). */
  function groupThread(idx, post, list, meKey, readAt) {
    var msgs = U.sortBy(list || [], function (m) { return m.createdAt || ''; });
    var last = msgs[msgs.length - 1] || null;
    var since = (readAt || {})[String((post && post.id) || '')] || '';
    var members = groupMembers(idx, post, msgs, meKey);
    var mst = post ? meetStatus(idx, post, meKey) : null;
    return {
      roomId: String((post && post.id) || ''), other: '', kind: 'group', postId: String((post && post.id) || ''),
      title: groupTitle(post), note: groupNote(post),
      members: members, memberCount: members.length,
      messages: msgs, last: last, at: (last && last.createdAt) || '',
      ended: !!(mst && mst.ended),
      unread: msgs.filter(function (m) {
        return m.userKey !== meKey && (!since || (m.createdAt || '') > since);
      }).length
    };
  }

  /* 대화 목록에 없더라도 방 하나를 그려 볼 수 있게 (참여 문의로 막 들어온 방) */
  function groupThreadById(idx, meKey, roomId) {
    var post = groupPostOf(idx, roomId);
    if (!post) return null;
    var list = (idx.byType['매칭채팅'] || []).filter(function (m) { return String(m.team) === String(roomId); });
    return groupThread(idx, post, list, meKey, chatReadMap(idx, meKey));
  }

  /* 친구이거나 매칭이 성사된 상대, 또는 승인된 코치와 1:1 대화를 할 수 있습니다.
   * (이미 대화가 시작된 방은 그대로 이어집니다.) */
  function canChatWith(idx, meKey, otherKey) {
    if (!meKey || !otherKey || meKey === otherKey) return false;
    if (friendState(idx, meKey, otherKey).state === 'friends') return true;
    if (matchBetween(idx, meKey, otherKey).accepted) return true;
    return coachChatAllowed(idx, meKey, otherKey);
  }

  /* 대화 목록: 메시지가 있는 방 + 친구 + 매칭 성사 상대(첫 대화 전 포함) */
  function chatReadMap(idx, meKey) {
    var map = {};
    (idx.byType['채팅읽음'] || []).forEach(function (r) {
      if (r.userKey !== meKey) return;
      var key = r.team || r.target;
      if (!key) return;
      if (!map[key] || (r.createdAt || '') > map[key]) map[key] = r.createdAt || '';
    });
    return map;
  }

  function threadOf(idx, roomId, list, meKey, readAt) {
    var sorted = U.sortBy(list, function (m) { return m.createdAt || ''; });
    var last = sorted[sorted.length - 1] || null;
    var other = '';
    sorted.forEach(function (m) {
      var cand = m.userKey === meKey ? m.target : m.userKey;
      if (cand && cand !== meKey) other = cand;
    });
    var since = readAt[roomId] || readAt[other] || '';
    var unread = sorted.filter(function (m) {
      return m.userKey !== meKey && (!since || (m.createdAt || '') > since);
    }).length;
    return {
      roomId: roomId, other: other, messages: sorted, last: last,
      unread: unread, at: (last && last.createdAt) || '', kind: ''
    };
  }

  function chatThreads(idx, meKey) {
    if (!meKey) return [];
    var readAt = chatReadMap(idx, meKey);
    var msgs = (idx.byType['매칭채팅'] || []).filter(function (m) {
      return m.userKey === meKey || m.target === meKey;
    });
    var groups = U.groupBy(msgs, function (m) { return m.team || m.id; });
    var map = {};
    Object.keys(groups).forEach(function (roomId) {
      map[roomId] = threadOf(idx, roomId, groups[roomId], meKey, readAt);
      if (String(roomId).indexOf('coach_') === 0) map[roomId].kind = 'coach';
    });

    /* 모집 글 단체방 — 글마다 하나인 고정 방(방 ID = 글 ID).
     * 이미 들어간 방(내가 한마디 했거나, 읽음 표시가 있거나, 내가 쓴 글)만 목록에 둡니다. */
    var groupMsgs = {};
    (idx.byType['매칭채팅'] || []).forEach(function (m) {
      if (!groupPostOf(idx, m.team)) return;
      (groupMsgs[m.team] = groupMsgs[m.team] || []).push(m);
    });
    Object.keys(groupMsgs).forEach(function (roomId) {
      var post = groupPostOf(idx, roomId);
      var list = U.sortBy(groupMsgs[roomId], function (m) { return m.createdAt || ''; });
      /* v1.43.0 — 방 사람만 목록에 둡니다 (글쓴이 · 수락된 게스트 · 예전 참여자).
       * 신청만 하고 아직 수락되지 않은 사람, 나간 사람은 목록에서 빠집니다. */
      if (!post || !guestMember(idx, post, meKey)) return;
      map[roomId] = groupThread(idx, post, list, meKey, readAt);
    });
    /* 문의 버튼으로 방을 열어 읽음 표시만 남은 방(아직 대화 없음)도 내 목록에 남깁니다 */
    Object.keys(readAt).forEach(function (roomId) {
      if (map[roomId]) return;
      var post = groupPostOf(idx, roomId);
      if (!post || !guestMember(idx, post, meKey)) return;
      map[roomId] = groupThread(idx, post, [], meKey, readAt);
    });
    /* v1.43.0 — 대화가 아직 없어도 방 사람(수락된 게스트·신청이 온 글의 글쓴이)에게는 방이 보입니다.
     * 수락 직후 '단체방 열기'로 들어가 바로 인사할 수 있게 하기 위해서입니다. */
    (idx.byType['소셜'] || []).forEach(function (post) {
      var roomId = String((post && post.id) || '');
      if (!roomId || map[roomId]) return;
      if (!guestMember(idx, post, meKey)) return;
      var roster = guestRoster(idx, post, meKey);
      if (!(roster.members.length > 1 || roster.pending.length > 0 || readAt[roomId])) return;
      map[roomId] = groupThread(idx, post, groupMsgs[roomId] || [], meKey, readAt);
    });

    /* 친구: 친구수락 행 ID가 곧 대화방 ID (양쪽 기기에서 같은 값) */
    friendsOf(idx, meKey).forEach(function (f) {
      if (!f.roomId) return;
      if (!map[f.roomId]) map[f.roomId] = threadOf(idx, f.roomId, [], meKey, readAt);
      if (!map[f.roomId].other) map[f.roomId].other = f.key;
      map[f.roomId].kind = 'friend';
    });

    /* 1:1 매칭 성사: 매칭신청 행 ID가 대화방 ID */
    (idx.byType['매칭신청'] || []).forEach(function (r) {
      if (r.status !== '수락') return;
      var mine = r.userKey === meKey, theirs = r.target === meKey;
      if (!mine && !theirs) return;
      var other = mine ? r.target : r.userKey;
      if (!other) return;
      if (!map[r.id]) {
        map[r.id] = threadOf(idx, r.id, [], meKey, readAt);
        map[r.id].other = other;
      }
      if (!map[r.id].kind) map[r.id].kind = 'match';
      if (!map[r.id].other) map[r.id].other = other;
    });

    return Object.keys(map).map(function (k) { return map[k]; })
      .filter(function (t) {
        if (t.kind === 'group') return true;   /* 단체방은 '상대 한 사람'이 없습니다 */
        return t.other && t.other !== meKey;
      })
      .sort(function (a, b) { return (a.at || '') < (b.at || '') ? 1 : -1; });
  }

  function chatUnread(idx, meKey) {
    return U.sum(chatThreads(idx, meKey), function (t) { return t.unread || 0; });
  }

  function threadById(idx, meKey, roomId) {
    var list = chatThreads(idx, meKey);
    for (var i = 0; i < list.length; i++) if (String(list[i].roomId) === String(roomId)) return list[i];
    return null;
  }

  /* ============================================================
   * v1.20 — 채팅 시각 · 활동 상태 · 새 메시지 감지 · 사용자 설정
   * 화면(DOM) 없이 계산만 합니다. 테스트에서 그대로 돌려볼 수 있습니다.
   * ============================================================ */

  /* ---------- 1) 보낸 시각 표기 ----------
   * 말풍선·방 목록 어디서든 같은 규칙을 씁니다.
   *  · 같은 날      : '오후 2:20'
   *  · 다른 날      : '11/18 14:20'
   *  · 방 목록     : 오늘이면 '오후 2:20', 어제면 '어제', 그 전이면 '11/18'
   *  · 날짜 구분선 : '오늘' / '어제' / '11월 18일 (화)' */
  function timeOf(ts) {
    if (!ts) return null;
    if (ts instanceof Date) return isNaN(ts.getTime()) ? null : ts;
    var d = new Date(String(ts).replace(' ', 'T'));
    return isNaN(d.getTime()) ? null : d;
  }

  function clock12(d) {
    var h = d.getHours(), m = d.getMinutes();
    return (h < 12 ? '오전 ' : '오후 ') + (h % 12 || 12) + ':' + (m < 10 ? '0' : '') + m;
  }

  function clock24(d) {
    return U.pad2(d.getHours()) + ':' + U.pad2(d.getMinutes());
  }

  function sameDay(a, b) {
    return !!a && !!b && U.ymd(a) === U.ymd(b);
  }

  function chatTime(ts) {
    var d = timeOf(ts);
    return d ? clock12(d) : '';
  }

  /* 말풍선 아래 시각 — 오늘이 아니면 날짜를 함께 적습니다 */
  function chatStamp(ts, nowMs) {
    var d = timeOf(ts);
    if (!d) return '';
    var now = nowMs ? new Date(nowMs) : new Date();
    return sameDay(d, now) ? clock12(d) : U.shortDay(U.ymd(d)) + ' ' + clock24(d);
  }

  /* 대화 목록 오른쪽 시각 */
  function chatListTime(ts, nowMs) {
    var d = timeOf(ts);
    if (!d) return '';
    var now = nowMs ? new Date(nowMs) : new Date();
    if (sameDay(d, now)) return clock12(d);
    if (sameDay(d, U.addDays(now, -1))) return '어제';
    if (d.getFullYear() === now.getFullYear()) return U.shortDay(U.ymd(d));
    return d.getFullYear() + '.' + U.shortDay(U.ymd(d));
  }

  function chatDayKey(ts) {
    var d = timeOf(ts);
    return d ? U.ymd(d) : '';
  }

  function chatDayLabel(ts, nowMs) {
    var d = timeOf(ts);
    if (!d) return '';
    var now = nowMs ? new Date(nowMs) : new Date();
    if (sameDay(d, now)) return '오늘';
    if (sameDay(d, U.addDays(now, -1))) return '어제';
    return U.dayLabel(U.ymd(d));
  }

  /* ---------- 코트 약속 카드 (bm-v1.73.0) ----------
   * 1:1 대화방에서 체육관·날짜·시간을 구조화해 보내고, 받는 사람이
   * `좋아요` / `시간 조정`을 한 번에 고릅니다.
   *  · 새 시트 칸·새 DB 컬럼 없이 기존 `매칭채팅` 행의 글(text)에만 표시를 남깁니다.
   *    `[[APT]]{…}` = 약속 제안, `[[APT-OK]]{…}` / `[[APT-ADJ]]{…}` = 상대의 1탭 응답.
   *  · JSON은 앱이 파싱해 카드로 그리고, 모르는 형식·깨진 값은 그대로 글자로 떨어뜨립니다. */
  var APPT = {
    card: '[[APT]]', ok: '[[APT-OK]]', adjust: '[[APT-ADJ]]',
    maxGym: 30, maxNote: 40, maxCards: 200
  };

  function apptSafe(v, max) {
    return String(v == null ? '' : v).replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, max || 40);
  }

  function apptDateOk(v) {
    return /^\d{4}-\d{2}-\d{2}$/.test(String(v || ''));
  }

  function apptTimeOk(v) {
    return /^\d{2}:\d{2}$/.test(String(v || ''));
  }

  /* 약속 제안 → 메시지 글 */
  function apptText(o) {
    o = o || {};
    var gym = apptSafe(o.gym, APPT.maxGym);
    var date = apptSafe(o.date, 10);
    var time = apptSafe(o.time, 5);
    if (!gym || !apptDateOk(date) || !apptTimeOk(time)) return '';
    return APPT.card + JSON.stringify({
      id: apptSafe(o.id, 40) || U.uid(), gym: gym, date: date, time: time, note: apptSafe(o.note, APPT.maxNote)
    });
  }

  /* 약속 제안 읽기 — 형식이 아니면 null */
  function apptParse(text) {
    var s = String(text || '');
    if (s.indexOf(APPT.card) !== 0) return null;
    var o;
    try { o = JSON.parse(s.slice(APPT.card.length)); } catch (e) { return null; }
    if (!o || typeof o !== 'object') return null;
    var gym = apptSafe(o.gym, APPT.maxGym), date = apptSafe(o.date, 10), time = apptSafe(o.time, 5);
    if (!gym || !apptDateOk(date) || !apptTimeOk(time)) return null;
    return { id: apptSafe(o.id, 40), gym: gym, date: date, time: time, note: apptSafe(o.note, APPT.maxNote) };
  }

  /* 1탭 응답 → 메시지 글 (kind: 'ok' | 'adjust') */
  function apptReplyText(cardId, kind) {
    var id = apptSafe(cardId, 40);
    if (!id) return '';
    return (kind === 'adjust' ? APPT.adjust : APPT.ok) + JSON.stringify({ id: id });
  }

  function apptReplyParse(text) {
    var s = String(text || '');
    var kind = s.indexOf(APPT.ok) === 0 ? 'ok' : (s.indexOf(APPT.adjust) === 0 ? 'adjust' : '');
    if (!kind) return null;
    var o;
    try { o = JSON.parse(s.slice((kind === 'ok' ? APPT.ok : APPT.adjust).length)); } catch (e) { return null; }
    var id = apptSafe(o && o.id, 40);
    return id ? { id: id, kind: kind } : null;
  }

  /* 그 약속 카드에 온 마지막 응답 — { kind, by, at } 또는 null */
  function apptAnswer(messages, cardId) {
    var id = apptSafe(cardId, 40);
    if (!id) return null;
    var hit = null;
    (messages || []).forEach(function (m) {
      var r = apptReplyParse(m && m.text);
      if (r && r.id === id) hit = { kind: r.kind, by: m.userKey || '', at: m.createdAt || '' };
    });
    return hit;
  }

  /* 말풍선·목록에 보여 줄 사람 말 — 약속 카드는 긴 숫자 대신 한 줄로 */
  function chatTextPreview(text) {
    var a = apptParse(text);
    if (a) return '📅 코트 약속 · ' + a.gym + ' ' + apptWhen(a.date, a.time);
    var r = apptReplyParse(text);
    if (r) return r.kind === 'ok' ? '👍 약속 좋아요' : '🕗 약속 시간 조정';
    return String(text == null ? '' : text);
  }

  /* '11월 27일 (금) 19:00' — 약속 카드·말풍선 공통 표기 */
  function apptWhen(date, time) {
    var key = String(date || '').slice(0, 10);
    var label = key;
    if (/^\d{4}-\d{2}-\d{2}$/.test(key)) {
      var d = new Date(key + 'T00:00:00');
      var wd = ['일', '월', '화', '수', '목', '금', '토'][d.getDay()];
      label = (d.getMonth() + 1) + '월 ' + d.getDate() + '일 (' + wd + ')';
    }
    return label + (apptTimeOk(time) ? ' ' + String(time) : '');
  }

  /* 내가 보낸 약속이 아직 답이 없을 때 화면에 쓰는 한 줄 */
  function apptStatusLabel(kind) {
    if (kind === 'ok') return '약속 확정 · 상대가 좋아요를 눌렀어요';
    if (kind === 'adjust') return '상대가 시간 조정을 제안했어요';
    return '답을 기다리는 중';
  }

  /* 코트 약속이 이미 지났는지 (2026-12-22 · Day 33)
   *  · 적힌 날짜(YYYY-MM-DD)와 시간(HH:MM)을 견줍니다. 날짜·시간을 읽지 못하면 false — 지났다고 단정하지 않습니다.
   *  · 지난 약속 카드는 '좋아요 / 시간 조정' 버튼을 살려 두지 않고 '지난 약속'으로 구분합니다. */
  function apptPast(ap, now) {
    if (!ap) return false;
    var key = String(ap.date || '').slice(0, 10);
    var time = String(ap.time || '');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(key) || !/^\d{2}:\d{2}$/.test(time)) return false;
    var d = U.parseYmd(key);
    if (!d || U.ymd(d) !== key) return false;
    var hm = time.split(':');
    var base = (now instanceof Date && !isNaN(now.getTime())) ? now : new Date();
    var at = new Date(d.getFullYear(), d.getMonth(), d.getDate(), +hm[0], +hm[1]).getTime();
    return at < base.getTime();
  }

  /* ---------- 2) 활동 상태 ----------
   * 기준: 5분 이내 '활동 중' · 15분 이내 '방금 전 활동' · 1시간 이내 'N분 전 활동'
   *       오늘 '오늘 활동' · 7일 이내 'N일 전 활동' · 그 뒤 '오래전' · 기록 없음 '활동 정보 없음'
   * 활동 시각은 채팅·일지·출석·꾸미기·프로필 갱신 같은 '그 사람이 남긴 행'의
   * 최신 작성일시와 매칭프로필에 적어 둔 lastActiveAt 중 가장 늦은 값입니다. */
  var PRESENCE = { ACTIVE_MIN: 5, RECENT_MIN: 15, HOUR_MIN: 60, DAY_MIN: 1440, OLD_DAYS: 7 };

  var ACTIVITY_TYPES = [
    '매칭채팅', '채팅읽음', '기록', '경기', '출석하트', '광고하트', '하트', '내하트사용',
    '선물하트', '하트합치기', '꾸미기구매', '달력메모', '프로필', '매칭프로필',
    '소셜', '답글', '매칭신청', '친구요청', '친구수락', '코치피드백'
  ];

  function presenceFromAt(at, nowMs) {
    var out = { state: 'none', label: ST.activityNone || '활동 정보 없음', at: at || '', minutes: null, dot: false };
    var d = timeOf(at);
    if (!d) return out;
    var now = nowMs ? new Date(nowMs) : new Date();
    var mins = Math.floor((now.getTime() - d.getTime()) / 60000);
    if (mins < 0) mins = 0;
    out.minutes = mins;
    if (mins <= PRESENCE.ACTIVE_MIN) { out.state = 'on'; out.label = '활동 중'; }
    else if (mins <= PRESENCE.RECENT_MIN) { out.state = 'recent'; out.label = '방금 전 활동'; }
    else if (mins <= PRESENCE.HOUR_MIN) { out.state = 'minutes'; out.label = mins + '분 전 활동'; }
    else if (sameDay(d, now)) { out.state = 'today'; out.label = '오늘 활동'; }
    else if (sameDay(d, U.addDays(now, -1))) { out.state = 'yesterday'; out.label = '어제 활동'; }
    else if (mins <= PRESENCE.DAY_MIN * PRESENCE.OLD_DAYS) {
      out.state = 'days'; out.label = Math.max(1, Math.floor(mins / PRESENCE.DAY_MIN)) + '일 전 활동';
    } else { out.state = 'old'; out.label = ST.quiet || '오래전'; }
    out.dot = out.state === 'on';
    return out;
  }

  function lastActiveAt(idx, userKey) {
    if (!idx || !userKey) return '';
    var best = '';
    ACTIVITY_TYPES.forEach(function (type) {
      (idx.byType[type] || []).forEach(function (r) {
        if (!r || r.userKey !== userKey) return;
        var at = r.createdAt || '';
        if (at > best) best = at;
      });
    });
    var mp = matchProfileOf(idx, userKey) || {};
    if (mp.lastActiveAt && String(mp.lastActiveAt) > best) best = String(mp.lastActiveAt);
    return best;
  }

  /* 사람별 최근 활동 시각 한 번에 (행을 한 번만 훑습니다) — 매칭 카드의 activityAt */
  function activityTimes(idx) {
    var out = {};
    if (!idx) return out;
    (idx.all || []).forEach(function (r) {
      if (!r || !r.userKey || ACTIVITY_TYPES.indexOf(r.type) < 0) return;
      var at = r.createdAt || '';
      if (r.type === '매칭프로필' && r.payload && r.payload.lastActiveAt) {
        var la = String(r.payload.lastActiveAt);
        if (la > at) at = la;
      }
      if (at > (out[r.userKey] || '')) out[r.userKey] = at;
    });
    return out;
  }

  function presenceOf(idx, userKey, nowMs) {
    if (userKey && typeof userKey === 'object') return presenceFromAt(userKey.at, nowMs);
    return presenceFromAt(lastActiveAt(idx, userKey), nowMs);
  }

  /* ---------- 2) 대화방 상태 — 대화 목록·대화방 상단 (bm-v1.163.0) ----------
   * 12-10 06:00 점검 — 대화방 상단의 '매칭 오래전'은 그 사람이 남긴 기록·출석·프로필 갱신만
   * 보는 값이라, 방금 코트 약속 카드와 메시지를 주고받은 방에서도 '오래전'으로 굳어 있었습니다.
   * 방 안의 마지막 말풍선이 누구 것이고 언제인지를 함께 봐서, 지금 이 대화가 어디쯤인지
   * ('방금 보냄' · '어제 답장') 를 먼저 보여 줍니다. 상대가 지금 활동 중이면 그대로 활동 상태.
   *  · 답장을 약속하지 않습니다 — 보낸 쪽이면 '보냄', 받은 쪽이면 '답장'이라고만 적습니다.
   *    (체험 모드에서는 답장이 오지 않으므로 '기다리는 중' 같은 말은 쓰지 않습니다) */
  function chatPresenceOf(idx, otherKey, messages, meKey, nowMs) {
    var base = presenceOf(idx, otherKey, nowMs);
    /* 상대가 지금 활동 중이면 그대로 — 방 안 말풍선과 같은 사실을 두 번 말하지 않습니다 */
    if (base.state === 'on' || base.state === 'recent') return base;
    var last = null;
    (messages || []).forEach(function (m) {
      if (!m || !m.createdAt) return;
      if (!last || String(m.createdAt) > String(last.createdAt)) last = m;
    });
    var d = last ? timeOf(last.createdAt) : null;
    if (!d) return base;
    var now = nowMs ? new Date(nowMs) : new Date();
    var mins = Math.floor((now.getTime() - d.getTime()) / 60000);
    if (mins < 0) mins = 0;
    var mine = String(last.userKey || '') === String(meKey || '');
    var out = { state: mine ? 'sent' : 'recent', label: '', at: last.createdAt, minutes: mins, dot: false, mine: mine,
      /* 2026-12-24 18:00 점검 — OLD_DAYS(7일)를 넘겨 '휴식 중'으로 적는 대화인지
       * 표시용으로 함께 돌려줍니다(내가 마지막에 보냈으면 state 는 'sent' 로 남기 때문). */
      rest: mins > PRESENCE.DAY_MIN * PRESENCE.OLD_DAYS };
    var verb = mine ? '보냄' : '답장';
    if (mins <= PRESENCE.ACTIVE_MIN) out.label = '방금 ' + verb;
    else if (mins <= PRESENCE.HOUR_MIN) out.label = mins + '분 전 ' + verb;
    else if (sameDay(d, now)) out.label = '오늘 ' + verb;
    else if (sameDay(d, U.addDays(now, -1))) out.label = '어제 ' + verb;
    else if (mins <= PRESENCE.DAY_MIN * PRESENCE.OLD_DAYS) out.label = Math.max(1, Math.floor(mins / PRESENCE.DAY_MIN)) + '일 전 ' + verb;
    /* 2026-12-24 18:00 점검 — OLD_DAYS(7일)를 넘긴 조용한 대화를 '오래된 대화' 대신 매칭과 같은 말 '휴식 중'으로
     * 통일합니다(bm-v1.223.0). 옆에 놓인 날짜(12/10)와 같은 뜻을 두 번 말하던 자리도 함께 정리합니다(chat.js). */
    else out.label = (BM.labels && BM.labels.status && BM.labels.status.rest) || '휴식 중';
    /* 보낸 말풍선의 상태(점) — 방금 보낸 말은 살아 있는 점, 지난 말은 옅은 점 */
    if (!mine) {
      out.state = mins <= PRESENCE.ACTIVE_MIN ? 'recent'
        : mins <= PRESENCE.HOUR_MIN ? 'minutes'
          : sameDay(d, now) ? 'today'
            : sameDay(d, U.addDays(now, -1)) ? 'yesterday'
              : mins <= PRESENCE.DAY_MIN * PRESENCE.OLD_DAYS ? 'days' : 'old';
    }
    return out;
  }

  /* ---------- 2-b) 14일 미접속 계정 숨김 (bm-v1.59.0) ----------
   * 매칭 추천·탐색 목록(매칭 탭 · 동네 동호인)에는 최근 14일 안에 활동한 사람만 보여 줍니다.
   * 활동 시각 = 그 사람이 남긴 기록·채팅·출석·프로필 갱신·매칭프로필 lastActiveAt 중 가장 늦은 값.
   * 그런 흔적이 하나도 없는 레거시·시드 카드는 매칭프로필 생성일(프로필 갱신일)로 대신하고,
   * 그것도 14일을 넘으면 똑같이 숨깁니다. 계정·데이터는 지우지 않습니다 — 다시 앱을 열어
   * touchActivity()로 활동 시각이 오늘로 바뀌면 곧바로 목록에 돌아옵니다.
   * 본인과, 이미 친구이거나 1:1 대화방·진행 중인 매칭 신청이 있는 상대는 대화가 끊기지
   * 않도록 그대로 둡니다 — 숨김은 새로 찾는 추천·탐색 목록에서만 일어납니다. */
  var INACTIVE_HIDE_DAYS = 14;
  var INACTIVE_HIDE_MS = INACTIVE_HIDE_DAYS * 24 * 60 * 60 * 1000;

  /* 카드에 적힌 활동 시각 — 없으면 카드 생성일(프로필 갱신일) */
  function activityAtOf(person) {
    if (!person) return '';
    var pl = person.payload || {};
    return String(person.activityAt || person.lastActiveAt || pl.lastActiveAt ||
      person.createdAt || person.updatedAt || '');
  }

  /* 14일을 '초과'했으면 참. 정확히 14일은 아직 보입니다(13일 23시간 = 표시). */
  function isInactiveProfile(person, nowMs) {
    var d = timeOf(activityAtOf(person));
    if (!d) return false;                 /* 시각을 알 수 없는 카드는 숨기지 않습니다 */
    var now = nowMs ? new Date(nowMs) : new Date();
    return (now.getTime() - d.getTime()) > INACTIVE_HIDE_MS;
  }

  /* 친구 · 1:1 대화방 · 진행 중인(거절되지 않은) 매칭 신청이 있으면 목록에서 숨기지 않습니다 */
  function keepsInTouch(idx, meKey, userKey) {
    if (!idx || !userKey) return false;
    if (meKey && String(userKey) === String(meKey)) return true;
    var friends = (meKey && friendsOf(idx, meKey)) || [];
    if (friends.some(function (f) { return f && f.key === userKey; })) return true;
    var rooms = (meKey && chatRooms(idx, meKey)) || [];
    if (rooms.some(function (r) { return r && r.other === userKey; })) return true;
    var reqs = (meKey && matchRequests(idx, meKey)) || [];
    return reqs.some(function (r) {
      if (!r || r.status === '거절') return false;
      return r.userKey === userKey || r.target === userKey;
    });
  }

  /* 추천·탐색 목록에서 14일 넘게 조용한 카드를 뺍니다 (본인·대화 상대는 유지) */
  function withoutInactive(players, idx, meKey, nowMs) {
    return (players || []).filter(function (p) {
      if (!p) return false;
      if (meKey && p.userKey === meKey) return true;
      if (!isInactiveProfile(p, nowMs)) return true;
      return keepsInTouch(idx, meKey, p.userKey);
    });
  }

  /* 이번 목록에서 숨긴 사람 수 — 화면 안내 문구에 씁니다 */
  function inactiveHiddenCount(players, idx, meKey, nowMs) {
    var list = (players || []).filter(Boolean);
    return Math.max(0, list.length - withoutInactive(list, idx, meKey, nowMs).length);
  }

  /* ---------- 3) 새 메시지 · 새 요청 감지 ----------
   * since(작성일시 문자열) 이후에 들어온, '내가 보낸 것이 아닌' 메시지와 요청만 골라냅니다.
   * 처음 앱을 열 때는 since = 지금 시각이라 지난 메시지는 알리지 않습니다. */
  function joinedGroupRoom(idx, roomId, meKey) {
    if (!meKey) return false;
    var post = groupPostOf(idx, roomId);
    if (!post) return false;
    /* v1.43.0 — 글쓴이 or 수락된 게스트 or 예전 참여자. 신청만 한 사람은 아직 방 사람이 아닙니다 */
    return guestMember(idx, post, meKey);
  }

  function newIncoming(idx, meKey, since) {
    var out = { messages: [], requests: [], friendRequests: [], total: 0 };
    if (!idx || !meKey) return out;
    var after = String(since || '');
    function fresh(r) { return !!r && !!r.createdAt && r.createdAt > after; }

    (idx.byType['매칭채팅'] || []).forEach(function (m) {
      if (!fresh(m) || m.userKey === meKey) return;
      var roomId = String(m.team || m.id || '');
      if (!roomId) return;
      var group = isGroupRoom(idx, roomId);
      if (group) {
        if (!joinedGroupRoom(idx, roomId, meKey)) return;
      } else if (m.target !== meKey) return;
      out.messages.push({
        kind: 'message', roomId: roomId, from: m.userKey || '',
        nick: m.nick || nickOf(idx, m.userKey) || '회원',
        text: String(m.text || ''), at: m.createdAt, group: group
      });
    });

    (idx.byType['매칭신청'] || []).forEach(function (r) {
      if (!fresh(r) || r.userKey === meKey || r.target !== meKey) return;
      if ((r.status || '대기') !== '대기') return;
      out.requests.push({
        kind: 'match', id: r.id, from: r.userKey || '',
        nick: r.nick || nickOf(idx, r.userKey) || '회원',
        note: (r.payload && r.payload.note) || '', at: r.createdAt
      });
    });

    (idx.byType['친구요청'] || []).forEach(function (r) {
      if (!fresh(r) || r.userKey === meKey || r.target !== meKey) return;
      if (friendState(idx, meKey, r.userKey).state !== 'received') return;
      out.friendRequests.push({
        kind: 'friend', id: r.id, from: r.userKey || '',
        nick: r.nick || nickOf(idx, r.userKey) || '회원', at: r.createdAt
      });
    });

    /* v1.43.0 — 내 모집 글에 도착한 게스트 참여 신청 (글쓴이에게만) */
    (idx.byType[GUEST_TYPE] || []).forEach(function (r) {
      if (!fresh(r) || guestKind(r) !== GUEST.apply) return;
      if (String(r.target || '') !== String(meKey)) return;
      var postId = String(r.team || '');
      if (!groupPostOf(idx, postId)) return;
      if (guestState(idx, postId, r.userKey).status !== GUEST.pending) return;
      out.requests.push({
        kind: 'guest', id: r.id, from: String(r.userKey || ''), postId: postId,
        nick: (r.payload && r.payload.nick) || r.nick || nickOf(idx, r.userKey) || '회원',
        note: (r.payload && r.payload.note) || '', at: r.createdAt
      });
    });

    out.messages = U.sortBy(out.messages, function (m) { return m.at || ''; });
    out.requests = U.sortBy(out.requests, function (m) { return m.at || ''; });
    out.friendRequests = U.sortBy(out.friendRequests, function (m) { return m.at || ''; });
    out.total = out.messages.length + out.requests.length + out.friendRequests.length;
    return out;
  }

  /* ---------- 4) 사용자 설정 (알림 · 편지지) ----------
   * 기기에 저장합니다(계정과 무관). 기본은 둘 다 켜짐이고,
   * 저장된 값이 false일 때만 꺼집니다(예전 기기·깨진 값은 켜짐으로). */
  var PREFS_KEY = 'bm_prefs_v1';
  /* push — bm-v1.57.0 실시간 푸시 알림. Firebase 키가 붙기 전에는 기본 꺼짐이고,
   * 스위치를 켜 두면 키가 연결되는 순간 그대로 켜집니다. */
  var PREFS_DEFAULTS = { notify: true, letter: true, push: false };

  function normalizePrefs(o) {
    o = o || {};
    return {
      notify: o.notify === false ? false : true,
      letter: o.letter === false ? false : true,
      push: o.push === true
    };
  }

  /* ---------- 주간 약점 극복 3회 챌린지 (bm-v1.31.0) ----------
   * ideas.md 2026-11-19 3번 후보 — '이번 주 ○○ 3회 연습하기' 작은 스탬프 챌린지.
   *  · 최근 2주(오늘 포함 14일) 일지의 '약점기술'에서 가장 자주 나온 약점 1개를 고릅니다.
   *    동률이면 최근에 남긴 쪽 → 사전(VOCAB.weakness) 순서로 정해 항상 같은 결과가 나옵니다.
   *  · 스탬프는 그 약점이 '약점기술' 또는 '완료훈련'에 찍힌 일지를 저장하면 자동으로 채워집니다.
   *    같은 날 일지를 두 번 남겨도 '연습한 날' 1회로 셉니다(날짜 기준).
   *  · 3회를 채우면 done — 화면은 축하 배지와 '다음 주에 새 약점으로 교체' 안내를 보여 줍니다.
   *  · 계산만 하므로 새로 저장하는 칸이 없습니다(시트 26칸 · Supabase 스키마 그대로).
   *  · 같은 입력이면 항상 같은 결과(순수 함수). opts.now로 날짜를 고정할 수 있습니다. */
  var CHALLENGE_GOAL = 3;
  var CHALLENGE_DAYS = 14;          /* 최근 2주 */

  /* 날짜 문자열('2026-11-20' · '2026.11.20' · '2026/11/20')을 YYYY-MM-DD로 */
  function dayKey(v) {
    var s = String(v == null ? '' : v).trim().slice(0, 10).replace(/[.\/]/g, '-');
    var m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
    if (!m) return '';
    return m[1] + '-' + (m[2].length < 2 ? '0' + m[2] : m[2]) + '-' + (m[3].length < 2 ? '0' + m[3] : m[3]);
  }

  /* 그 주의 월요일 00:00 (배드민턴 주간은 월~일) */
  function weekStartOf(d) {
    var x = new Date(d.getFullYear(), d.getMonth(), d.getDate());
    x.setDate(x.getDate() - ((x.getDay() + 6) % 7));
    return x;
  }

  function hasTag(list, name) {
    for (var i = 0; i < (list || []).length; i++) if (String(list[i]) === name) return true;
    return false;
  }

  /* weekChallenge(records, {now, goal}) →
   *   { active, reason, weakness, goal, count, done, left, days,
   *     weekStart, weekEnd, weekLabel, next, picks, recent }
   *   reason: 'ok' | 'no_records'(최근 2주 일지 없음) | 'no_weakness'(약점 태그 없음) */
  function weekChallenge(records, opts) {
    opts = opts || {};
    var goal = Math.max(1, U.num(opts.goal, CHALLENGE_GOAL) || CHALLENGE_GOAL);
    var now = opts.now
      ? (opts.now instanceof Date ? opts.now : (U.parseYmd(dayKey(opts.now)) || new Date()))
      : new Date();
    var today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    var ws = weekStartOf(today);
    var we = U.addDays(ws, 6);
    var from = U.addDays(today, -(CHALLENGE_DAYS - 1));
    var wsKey = U.ymd(ws), weKey = U.ymd(we), fromKey = U.ymd(from), todayKey = U.ymd(today);

    /* 최근 2주 일지만 (날짜가 없는 행은 세지 않습니다) */
    var recent = [];
    (records || []).forEach(function (r) {
      if (!r) return;
      var k = dayKey(r.date);
      if (!k || k < fromKey || k > todayKey) return;
      recent.push({ key: k, weakness: r.weakness || [], done: r.done || [] });
    });

    var base = {
      active: false, reason: 'no_records', weakness: '', goal: goal, count: 0, done: false, left: goal,
      days: [], weekStart: wsKey, weekEnd: weKey, weekLabel: U.shortDay(wsKey) + '~' + U.shortDay(weKey),
      next: '', picks: [], recent: recent.length
    };
    if (!recent.length) return base;

    /* 약점 세기 — 한 일지에 같은 약점이 두 번 있어도 1회 */
    var counts = {}, lastAt = {};
    recent.forEach(function (r) {
      var seen = {};
      r.weakness.forEach(function (w) {
        var name = String(w == null ? '' : w).trim();
        if (!name || seen[name]) return;
        seen[name] = 1;
        counts[name] = (counts[name] || 0) + 1;
        if (!lastAt[name] || r.key > lastAt[name]) lastAt[name] = r.key;
      });
    });
    var order = {};
    (VOCAB.weakness || []).forEach(function (w, i) { order[w] = i; });
    var picks = Object.keys(counts).map(function (name) {
      return { name: name, n: counts[name], last: lastAt[name] || '' };
    }).sort(function (a, b) {
      if (b.n !== a.n) return b.n - a.n;
      if (a.last !== b.last) return a.last < b.last ? 1 : -1;
      var oa = order[a.name] == null ? 99 : order[a.name];
      var ob = order[b.name] == null ? 99 : order[b.name];
      return oa - ob || (a.name < b.name ? -1 : 1);
    });
    if (!picks.length) {
      base.reason = 'no_weakness';
      return base;
    }

    /* 이번 주(월~일) 스탬프를 약점별로 먼저 셉니다 (2026-11-30)
     *  · 지적: '이번 주 드라이브 3번 연습하기 (1/3)' 진행 중에 오늘 일지의 약점을
     *    '수비'로 바꿔 저장하면 챌린지가 곰바로 '수비'로 덮여쓰여 한 주 목표가 끊겼습니다.
     *  · 이제는 **이번 주에 이미 도장이 찍힌 약점(오늘 이전)** 을 먼저 고릅니다.
     *    → 오늘 약점을 바꿔도 이어가던 챌린지는 그대로, 진짜 새 목표는 다음 주로 넘어갑니다. */
    var weekDays = {};   /* 약점 → 이번 주에 그 약점을 연 날짜들 */
    recent.forEach(function (r) {
      if (r.key < wsKey || r.key > weKey) return;
      var seen = {};
      r.weakness.concat(r.done).forEach(function (w) {
        var name = String(w == null ? '' : w).trim();
        if (!name || seen[name]) return;
        seen[name] = 1;
        var arr = weekDays[name] || (weekDays[name] = []);
        if (arr.indexOf(r.key) < 0) arr.push(r.key);
      });
    });
    function stampedBeforeToday(name) {
      var arr = weekDays[name] || [], n = 0;
      for (var i = 0; i < arr.length; i++) if (arr[i] < todayKey) n++;
      return n;
    }
    function weekStamps(name) { return (weekDays[name] || []).length; }
    picks.sort(function (a, b) {
      /* 1) 이번 주에 이미 시작한 챌린지가 있으면 그 약점을 지킨다 */
      var ba = stampedBeforeToday(a.name), bb = stampedBeforeToday(b.name);
      if (ba !== bb) return bb - ba;
      /* 2) 최근 2주 빈도 → 3) 이번 주 도장 수 → 4) 최근 날짜 → 5) 사전 순서 */
      if (b.n !== a.n) return b.n - a.n;
      var wa = weekStamps(a.name), wb = weekStamps(b.name);
      if (wa !== wb) return wb - wa;
      if (a.last !== b.last) return a.last < b.last ? 1 : -1;
      var oa = order[a.name] == null ? 99 : order[a.name];
      var ob = order[b.name] == null ? 99 : order[b.name];
      return oa - ob || (a.name < b.name ? -1 : 1);
    });

    var pick = picks[0].name;

    /* 이번 주(월~일) 스탬프 — 약점기술 또는 완료훈련에 그 약점이 찍힌 '날' */
    var days = (weekDays[pick] || []).slice();
    days.sort();

    var count = days.length;
    return {
      active: true, reason: 'ok', weakness: pick, goal: goal,
      count: count, done: count >= goal, left: Math.max(0, goal - count),
      days: days, weekStart: wsKey, weekEnd: weKey,
      weekLabel: U.shortDay(wsKey) + '~' + U.shortDay(weKey),
      next: picks.length > 1 ? picks[1].name : '',
      picks: picks.slice(0, 3),
      recent: recent.length
    };
  }

  /* 연속 주간 챌린지 달성 배지 (bm-v1.34.0)
   *  · 이번 주부터 최대 STREAK_WEEKS주를 거슬러 올라가며 goal을 채운 주가 몇 주 연속인지 셉니다.
   *  · 한 주의 달성 판정은 그 주 마지막 날(일요일) 기준 weekChallenge — 지난 주 결과는
   *    뒤에 바뀌지 않고, 이번 주는 오늘까지만 셉니다.
   *  · 이번 주가 아직 진행 중이면(미달) 연속을 끊지 않고 지난주까지 셉니다.
   *  · 일지가 없던 주는 달성으로 세지 않습니다(없는 기록을 성과로 만들지 않음).
   *  순수 함수. opts.now·opts.weeks·opts.goal로 날짜와 기간을 고정할 수 있습니다.
   *  → { weeks, goal, best, inProgress, current, list:[{weekStart, weekEnd, label, done, count, weakness}] } */
  var STREAK_WEEKS = 8;

  function challengeStreak(records, opts) {
    opts = opts || {};
    var goal = Math.max(1, U.num(opts.goal, CHALLENGE_GOAL) || CHALLENGE_GOAL);
    var now = opts.now
      ? (opts.now instanceof Date ? opts.now : (U.parseYmd(dayKey(opts.now)) || new Date()))
      : new Date();
    var today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    var span = Math.min(26, Math.max(1, U.num(opts.weeks, STREAK_WEEKS) || STREAK_WEEKS));
    var ws = weekStartOf(today);
    var list = [];
    for (var i = 0; i < span; i++) {
      var start = U.addDays(ws, -7 * i);
      var end = U.addDays(start, 6);
      /* 이번 주는 오늘까지만 (아직 오지 않은 날은 셀 수 없습니다) */
      var at = end.getTime() > today.getTime() ? today : end;
      var ch = weekChallenge(records, { now: at, goal: goal });
      list.push({
        weekStart: U.ymd(start), weekEnd: U.ymd(end),
        label: U.shortDay(U.ymd(start)) + '~' + U.shortDay(U.ymd(end)),
        done: !!ch.done, count: ch.count || 0, weakness: ch.weakness || '',
        reason: ch.reason, current: i === 0
      });
    }
    /* 이번 주가 미달이면(진행 중) 지난주부터 셉니다 — 이번 주는 아직 실패가 아닙니다 */
    var weeks = 0;
    var from = (list[0] && list[0].done) ? 0 : 1;
    for (var j = from; j < list.length; j++) {
      if (!list[j].done) break;
      weeks++;
    }
    var best = 0, run = 0;
    list.forEach(function (w) {
      if (w.done) { run++; best = Math.max(best, run); } else run = 0;
    });
    return {
      weeks: weeks, goal: goal, best: best,
      inProgress: !(list[0] && list[0].done),
      current: list[0], list: list
    };
  }

  /* 챌린지 자랑 문구 — 3회를 채운 카드에서 커뮤니티 글로 그대로 들어갑니다.
   *  예) '이번 주 헤어핀 3회 연습 달성! 🎉'
   *  · 이번 주(또는 오늘) 기록에 함께 친 파트너·전적이 있으면 괄호로 자연스럽게 붙입니다 (bm-v1.36.0).
   *    예) '이번 주 헤어핀 3회 연습 달성! (민호와 2경기 2승) 🎉'
   *  · opts.records 를 안 주면 예전과 같은 문구입니다. */
  function challengeShareText(ch, opts) {
    opts = opts || {};
    var w = String((ch && ch.weakness) || '').trim();
    if (!w) return '';
    var goal = Math.max(1, U.num(ch && ch.goal, CHALLENGE_GOAL) || CHALLENGE_GOAL);
    var tail = challengePartnerTail(challengePartner(opts.records, ch, opts));
    return '이번 주 ' + w + ' ' + goal + '회 연습 달성!' + (tail ? ' (' + tail + ')' : '') + ' 🎉';
  }

  /* '민수와' / '민호와' / '김철수와' — 받침에 따라 '와/과'를 고릅니다 */
  function withAnd(name) {
    var s = String(name == null ? '' : name).trim();
    if (!s) return '와';
    var c = s.charCodeAt(s.length - 1);
    if (c < 0xac00 || c > 0xd7a3) return '와';
    return ((c - 0xac00) % 28) > 0 ? '과' : '와';
  }

  /* 자랑 문구에 붙일 파트너 한 명 (bm-v1.36.0)
   *  · 이번 주 챌린지 스탬프가 찍힌 날(ch.days)의 일지에서 '가장 많이 함께 친' 파트너.
   *  · 이번 주 기록이 아직 없으면 오늘 일지에서 봅니다.
   *  · 점수·승패가 적힌 경기가 있어야 고릅니다(이름만 있고 경기가 없으면 붙이지 않음).
   *  → { name, games, wins, losses, draws, line, rate } 또는 null. 순수 함수. */
  function challengePartner(records, ch, opts) {
    opts = opts || {};
    var days = (ch && ch.days && ch.days.length) ? ch.days.slice() : [];
    if (!days.length) {
      var today = opts.now ? dayKey(opts.now) : U.ymd();
      if (today) days = [today];
    }
    if (!days.length) return null;
    var picked = (records || []).filter(function (r) {
      return r && days.indexOf(dayKey(r.date)) >= 0;
    });
    var list = partnerStats(picked, { limit: 99 });
    if (!list.length) return null;
    list.sort(function (a, b) {
      if (b.games !== a.games) return b.games - a.games;
      if (b.wins !== a.wins) return b.wins - a.wins;
      return a.name < b.name ? -1 : a.name > b.name ? 1 : 0;
    });
    return list[0];
  }

  /* '민호와 2경기 2승' — 자랑 문구 괄호 안에 들어가는 한 마디 */
  function challengePartnerTail(p) {
    if (!p || !p.games) return '';
    var rec = [];
    if (p.wins) rec.push(p.wins + '승');
    if (p.draws) rec.push(p.draws + '무');
    if (p.losses) rec.push(p.losses + '패');
    if (!rec.length) return '';
    return p.name + withAnd(p.name) + ' ' + p.games + '경기 ' + rec.join(' ');
  }

  /* 채팅 말풍선의 http(s) 주소만 눌러지게 (bm-v1.34.0)
   *  · 글자를 먼저 이스케이프한 뒤 http/https 주소만 <a>로 감쌉니다
   *    (javascript:·data: 같은 주소는 글자 그대로 남습니다).
   *  · 문장 끝의 마침표·쉼표·괄호는 주소에서 떼어 냅니다. 줄바꿈은 <br>.
   *  코치가 받은 '영상 링크'를 그 자리에서 누를 수 있게 하는 용도입니다. */
  function linkify(text) {
    var s = String(text == null ? '' : text);
    var re = /https?:\/\/[^\s<>"'`]+/gi;
    var out = '', last = 0, m;
    while ((m = re.exec(s))) {
      out += U.esc(s.slice(last, m.index));
      var whole = m[0], url = whole, trail = '';
      var tm = whole.match(/[),.!?;:]+$/);
      if (tm) { trail = tm[0]; url = whole.slice(0, whole.length - trail.length); }
      if (url.length > 7) {
        out += '<a class="dlink" href="' + U.esc(url) + '" target="_blank" rel="noopener noreferrer">' + U.esc(url) + '</a>';
      } else {
        out += U.esc(whole);
        trail = '';
      }
      out += U.esc(trail);
      last = m.index + whole.length;
    }
    out += U.esc(s.slice(last));
    return out.replace(/\n/g, '<br>');
  }

  function readPrefs() {
    return normalizePrefs(U.readJSON(PREFS_KEY, null) || {});
  }

  function writePrefs(p) {
    var n = normalizePrefs(p);
    U.writeJSON(PREFS_KEY, n);
    return n;
  }

  function setPref(list, key, value) {
    var p = normalizePrefs(list || readPrefs());
    if (!Object.prototype.hasOwnProperty.call(PREFS_DEFAULTS, key)) return p;
    p[key] = value !== false;
    return writePrefs(p);
  }

  BM.domain = {
    COLS: COLS, COL: COL, VOCAB: VOCAB, GRADES: GRADES, GENDERS: GENDERS, THEMES: THEMES, AVATAR: AVATAR, PRESENCE: PRESENCE, PREFS_DEFAULTS: PREFS_DEFAULTS,
    normalizeGrade: normalizeGrade, normalizeGender: normalizeGender, normalizeStyle: normalizeStyle,
    STYLES: STYLES,
    /* v1.40 — 시작 4유형 선택 · 선수용 7대 훈련 */
    ROLES: ROLES, normalizeRole: normalizeRole, roleById: roleById, roleOf: roleOf, roleGuess: roleGuess, proVisible: proVisible, routineVisible: routineVisible,
    PRO_ITEMS: PRO_ITEMS, PRO_MAX: PRO_MAX, proNames: proNames, proItemByName: proItemByName,
    PRO_EXTRA: PRO_EXTRA, proExtraByName: proExtraByName,
    normalizePro: normalizePro, proOf: proOf, proPlan: proPlan, proCheckedNames: proCheckedNames, proLine: proLine,
    normalizeAvatar: normalizeAvatar, avatarOf: avatarOf,
    DECO_PRICES: DECO_PRICES, STREAK_UNLOCKS: STREAK_UNLOCKS,
    decoId: decoId, decoPrice: decoPrice, decoName: decoName, ownsDeco: ownsDeco,
    racketPartTarget: racketPartTarget, racketPartName: racketPartName,
    frameById: frameById, frameName: frameName, badgeEmoji: badgeEmoji, badgeLabel: badgeLabel,
    streakUnlocked: streakUnlocked, checkinStreak: checkinStreak, nextStreakMilestone: nextStreakMilestone, streakBonusLeft: streakBonusLeft,
    /* bm-v1.64.0 — 연속 출석 보너스(3·7·14일) · 하트 부스트 */
    STREAK_BONUSES: STREAK_BONUSES, STREAK_BONUS_REPEAT_DAYS: STREAK_BONUS_REPEAT_DAYS,
    streakBonusFor: streakBonusFor, nextStreakBonus: nextStreakBonus, streakClaimKey: streakClaimKey,
    BOOST_ID: BOOST_ID, BOOST_BONUS: BOOST_BONUS, heartBoost: heartBoost,
    /* bm-v1.73.0 — 오늘의 하트 부스트(하루 첫 광고 +1) */
    DAILY_BOOST: DAILY_BOOST, adDailyBoost: adDailyBoost,
    searchText: searchText, matchesQuery: matchesQuery, filterPlayers: filterPlayers, activeFilters: activeFilters,
    matchSearchActive: matchSearchActive,
    HEART_RULES: HEART_RULES,
    BASE_HEARTS: BASE_HEARTS, HEART_COST_MATCH: HEART_COST_MATCH,
    JSON_TYPES: JSON_TYPES,
    fromRow: fromRow, toRow: toRow, asCells: asCells,
    recordDraft: recordDraft, logCells: logCells,
    logMeta: logMeta, logExtraJson: logExtraJson,
    partnerStats: partnerStats, partnerStat: partnerStat, partnerLineText: partnerLineText,
    rivalStats: rivalStats, rivalStat: rivalStat, rivalLineText: rivalLineText, rivalVersusText: rivalVersusText,
    duelStats: duelStats, memberByName: memberByName,
    linkify: linkify,
    cleanPartner: cleanPartner, safeVideoUrl: safeVideoUrl, cleanVideoLabel: cleanVideoLabel,
    safeLinkUrl: safeLinkUrl, safeImageUrl: safeImageUrl, clampText: clampText,
    PARTNER_MAX: PARTNER_MAX, RIVAL_MAX: RIVAL_MAX, VIDEO_URL_MAX: VIDEO_URL_MAX, VIDEO_LABEL_MAX: VIDEO_LABEL_MAX,
    parseScore: parseScore, parseGames: parseGames, cleanGames: cleanGames,
    gamesSummary: gamesSummary, formatGames: formatGames,
    resultFromScore: resultFromScore, splitList: splitList,
    index: index, profileOf: profileOf, gearCarryFrom: gearCarryFrom, displayName: displayName, latestPerUser: latestPerUser,
    heartLedger: heartLedger, heartStatus: heartStatus,
    /* bm-v1.99.0 — 체육관 후기 좋아요 → 후기 주인 하트 +1 (사람·글당 1회, 하루 3개) */
    REVIEW_LIKE: REVIEW_LIKE, reviewLikeCredits: reviewLikeCredits,
    ownsTheme: ownsTheme, themeById: themeById, themePrice: themePrice,
    /* v1.56 — 컨디션 5단계 · 시작 화면 앱 분위기 3종 */
    CONDITION_BANDS: CONDITION_BANDS, condBandOf: condBandOf, condBandById: condBandById,
    condScoreOf: condScoreOf, condRangeText: condRangeText,
    ONB_THEMES: ONB_THEMES, onbThemes: onbThemes, onbThemeRecommended: onbThemeRecommended,
    stats: stats, matchScore: matchScore, levelGap: levelGap,
    /* bm-v1.114.0 — 요청 카드의 '함께 치기 좋은 때' 한 줄 */
    availabilitySlots: availabilitySlots, matchOverlap: matchOverlap,
    chatRooms: chatRooms, matchRequests: matchRequests,
    ADMIN_EMAILS: ADMIN_EMAILS, ADMIN_TARGET: ADMIN_TARGET,
    isAdminEmail: isAdminEmail, isAdminMe: isAdminMe, isCoach: isCoach,
    mentorApplications: mentorApplications, mentorPendingCount: mentorPendingCount,
    /* v1.45.0 — 멘토 구분 · 활동 소속 · 증명(링크/사진) */
    MENTOR: MENTOR, MENTOR_TYPES: MENTOR_TYPES, MENTOR_NEED_PROOF: MENTOR_NEED_PROOF,
    mentorTypeOf: mentorTypeOf, mentorNeedsProof: mentorNeedsProof, approvedMentorOf: approvedMentorOf,
    cleanAffiliation: cleanAffiliation, cleanProofText: cleanProofText,
    cleanProofUrl: cleanProofUrl, cleanProofPhoto: cleanProofPhoto,
    mentorProofOf: mentorProofOf, mentorBadgeOf: mentorBadgeOf, mentorAffiliationLine: mentorAffiliationLine,
    gymNameSuggestions: gymNameSuggestions,
    FRIEND_TYPES: FRIEND_TYPES,
    friendState: friendState, friendsOf: friendsOf, incomingFriendRequests: incomingFriendRequests,
    /* v1.38 — 친구 코드(#XXXX) */
    FRIEND_CODE_ALPHABET: FRIEND_CODE_ALPHABET, FRIEND_CODE_LEN: FRIEND_CODE_LEN,
    friendCodeOf: friendCodeOf, friendCodeLabel: friendCodeLabel, friendCodeWithNick: friendCodeWithNick,
    friendCodeParse: friendCodeParse, friendCodeDirectory: friendCodeDirectory, friendCodeFind: friendCodeFind,
    matchBetween: matchBetween, canChatWith: canChatWith,
    coachRoomId: coachRoomId, coachChatAllowed: coachChatAllowed,
    /* 2026-12-27 18:00 점검 ② — 코치 피드백 대화방 구분 */
    isCoachPerson: isCoachPerson, isCoachAskText: isCoachAskText, isCoachThread: isCoachThread,
    POST_TOPICS: POST_TOPICS, MEET: MEET, BOLT: BOLT, LEGACY_TOPICS: LEGACY_TOPICS, normalizeTopic: normalizeTopic, topicOf: topicOf,
    /* 2026-12-09 12:00 점검 — ⚡ 번개 글쓰기 빠른 선택 (시간·내 체육관) */
    BOLT_QUICK: BOLT_QUICK, boltQuickWhens: boltQuickWhens, normalizeBolt: normalizeBolt,
    boltFilled: boltFilled, boltHead: boltHead, boltBody: boltBody,
    tidyDayGap: tidyDayGap,
    /* v1.79 — 커뮤니티 '체육관 후기'(바닥·조명·주차·샤워) */
    GYM_REVIEW: GYM_REVIEW, normalizeGymReview: normalizeGymReview, gymReviewFilled: gymReviewFilled,
    gymReviewOf: gymReviewOf, gymReviewText: gymReviewText, gymReviewBody: gymReviewBody,
    normalizeMeet: normalizeMeet, meetFilled: meetFilled, meetOf: meetOf, meetText: meetText, meetFeeText: meetFeeText,
    meetLevelValue: meetLevelValue,
    meetCap: meetCap, meetMembers: meetMembers, meetStatus: meetStatus, meetEnded: meetEnded,
    /* 모집 일시 고르기 (bm-v1.48.0) */
    meetWhen: {
      parse: whenParse, compose: whenCompose, dateLabel: whenDateLabel,
      quickDates: whenQuickDates, quickTimes: WHEN_QUICK_TIMES, time: whenTime,
      past: whenPast
    },
    WHEN_QUICK_TIMES: WHEN_QUICK_TIMES,
    /* v1.43.0 — 게스트 참여 신청 · 수락/거절 · 나가기 · 마감 숨김 */
    GUEST_TYPE: GUEST_TYPE, GUEST: GUEST, GUEST_NOTE_MAX: GUEST_NOTE_MAX,
    guestKind: guestKind, guestRows: guestRows, guestStates: guestStates, guestState: guestState,
    guestRoster: guestRoster, guestMember: guestMember, guestInbox: guestInbox, guestMine: guestMine,
    guestBlocked: guestBlocked,
    meetHidden: meetHidden,
    /* v1.29 */
    MANNER_TYPE: MANNER_TYPE, MANNER_TAGS: MANNER_TAGS, MANNER_MAX_BADGES: MANNER_MAX_BADGES,
    mannerTag: mannerTag, mannerLabel: mannerLabel, mannerRows: mannerRows,
    mannerGivenToday: mannerGivenToday, mannerToday: mannerToday, mannerReceived: mannerReceived,
    /* 2026-12-09 12:00 점검 — 대화가 오가기 전에는 후기 카드를 띄우지 않는다 */
    MANNER_QUIET_HOURS: MANNER_QUIET_HOURS, chatOpenedAt: chatOpenedAt, mannerReady: mannerReady,
    /* v1.55 — 신고 · 차단 (구글 Play UGC 심사 요건) */
    BLOCK_TYPE: BLOCK_TYPE, REPORT_TYPE: REPORT_TYPE, REPORT_REASONS: REPORT_REASONS,
    REPORT_KINDS: REPORT_KINDS, REPORT_NOTE_MAX: REPORT_NOTE_MAX, REPORT_TEXT_MAX: REPORT_TEXT_MAX,
    reportReason: reportReason, reportLabel: reportLabel, reportKindLabel: reportKindLabel,
    reportPayload: reportPayload, reportLine: reportLine,
    blockRows: blockRows, blockedKeys: blockedKeys, isBlocked: isBlocked, blockList: blockList,
    groupRoomId: groupRoomId, groupPostOf: groupPostOf, isGroupRoom: isGroupRoom,
    groupTitle: groupTitle, groupNote: groupNote, groupMembers: groupMembers,
    groupThread: groupThread, groupThreadById: groupThreadById,
    chatThreads: chatThreads, threadById: threadById, chatUnread: chatUnread,
    matchProfileOf: matchProfileOf,
    /* v1.20 */
    chatTime: chatTime, chatStamp: chatStamp, chatListTime: chatListTime,
    chatDayKey: chatDayKey, chatDayLabel: chatDayLabel,
    /* bm-v1.73.0 — 코트 약속 카드 */
    APPT: APPT, apptText: apptText, apptParse: apptParse, apptReplyText: apptReplyText,
    apptReplyParse: apptReplyParse, apptAnswer: apptAnswer, apptWhen: apptWhen,
    apptStatusLabel: apptStatusLabel, apptPast: apptPast, chatTextPreview: chatTextPreview,
    presenceFromAt: presenceFromAt, lastActiveAt: lastActiveAt, presenceOf: presenceOf,
    chatPresenceOf: chatPresenceOf,
    INACTIVE_HIDE_DAYS: INACTIVE_HIDE_DAYS, INACTIVE_HIDE_MS: INACTIVE_HIDE_MS,
    activityAtOf: activityAtOf, isInactiveProfile: isInactiveProfile, activityTimes: activityTimes,
    keepsInTouch: keepsInTouch, withoutInactive: withoutInactive,
    inactiveHiddenCount: inactiveHiddenCount,
    newIncoming: newIncoming, joinedGroupRoom: joinedGroupRoom,
    PREFS_KEY: PREFS_KEY, normalizePrefs: normalizePrefs, readPrefs: readPrefs, writePrefs: writePrefs, setPref: setPref,
    /* v1.31 */
    CHALLENGE_GOAL: CHALLENGE_GOAL, CHALLENGE_DAYS: CHALLENGE_DAYS, STREAK_WEEKS: STREAK_WEEKS,
    weekChallenge: weekChallenge, weekStartOf: weekStartOf, dayKey: dayKey,
    challengeShareText: challengeShareText, challengeStreak: challengeStreak,
    challengePartner: challengePartner, challengePartnerTail: challengePartnerTail,
    cleanTxId: cleanTxId, adTxNote: adTxNote, adTxOf: adTxOf, adTxSeen: adTxSeen,
    /* bm-v1.158.0 — 상단 채팅·하단 매칭 탭 배지 숫자를 한 곳에서 */
    chromeCounts: chromeCounts
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
