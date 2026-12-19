/* ============================================================
 * ads.js — 보상형 광고 어댑터 (BM.ads) + 공용 하트 충전 시트
 *
 * 원칙
 *  1) 실제 보상은 광고를 끝까지 본 신호(verified)로만 지급합니다.
 *     (지급 자체는 store.actions.watchAd 가 한도·간격·중복을 다시 검사)
 *     한 번 재생할 때마다 거래 ID(txId)를 붙여, 같은 시청 건이 두 번 적립되지 않게 합니다.
 *     (bm-v1.36.0 — 광고 SDK 콜백이 중복으로 와도 한 번만 들어갑니다)
 *  2) 앱(안드로이드 WebView / iOS)이 광고 SDK를 들고 있으면 그쪽에 맡깁니다.
 *     네이티브는 다 본 뒤 window.BM.app.onRewardAdResult(true, 광고ID)로 알려 줍니다.
 *  3) 웹·PWA에서는 같은 흐름을 3초짜리 미리보기 시트로 재현합니다.
 *     실제 광고가 아니라는 점을 화면에 그대로 적고, 중간에 닫으면 지급하지 않습니다.
 *  4) 한 번에 하나만 — 광고 시트가 떠 있거나 네이티브 응답을 기다리는 동안
 *     다시 부르면 새 창을 띄우지 않고 busy 결과를 돌려줍니다(연타로 창이 겹치지 않게).
 *  5) 하트가 모자란 모든 자리(매칭 신청·하트 선물·유료 테마·프레임/배지 해금)는
 *     openHeartSheet 하나로 모읍니다. 시트 안에서 출석·광고를 바로 받고,
 *     필요 하트를 채우면 원래 하려던 동작으로 이어집니다.
 *
 * AdMob 연결(출시 시 — bm-v1.64.0 브리지 훅 정리)
 *  - 안드로이드 래퍼(TWA·WebView)는 아래 둘 중 하나만 있으면 됩니다:
 *      window.BadmintonBridge.showRewardedAd(adUnit)   (또는 window.AndroidBridge · AndroidAdMob · BadmintonNative)
 *    광고를 끝까지 본 뒤 다음 중 하나로 결과를 알려 주세요(어느 쪽이든 동작):
 *      window.BadmintonAdMob.reward(true, 'heart_reward', txId)
 *      window.BM.app.onRewardAdResult(true, 'heart_reward', txId)
 *    txId(광고 SDK의 거래 ID)를 주면 같은 시청 건이 두 번 적립되지 않습니다.
 *  - 광고 단위 ID는 BM.ads.setUnits({ heart_reward: 'ca-app-pub-…/…' }) 로 넣습니다.
 *    하트 부스트·주간 리포트 자리는 단위 ID만 미리 등록해 둡니다.
 *    window.BadmintonAdMob.setUnits({…}) 로도 같은 일을 할 수 있습니다.
 *
 * 하트 부스트 (bm-v1.64.0)
 *  - 꾸미기에서 'boost:heart'를 열고 켜 두면 출석·광고 적립이 +1 (store.checkIn · watchAd).
 *  - 미리보기 화면도 그 순간의 보상 값(하트 상태의 adReward)을 그대로 보여 줍니다.
 *
 * 다중 슬롯 (bm-v1.47.0)
 *  - 광고 자리는 SLOTS 에 이름으로 모여 있습니다. 지금 실제로 쓰는 것은 heart_reward 이고,
 *    heart_boost(하트 2배 시간)·report_detail(주간·월간 상세 리포트)은 단위 ID만 미리
 *    등록해 둘 수 있는 자리입니다 — setUnits({ heart_boost: 'ca-app-pub-…/…' }).
 *  - 하루 5회·30초 간격은 슬롯을 합쳐서 셉니다(하트 지급 규칙은 그대로). 어느 자리에서 봤는지는
 *    적립 행의 target(광고 단위 이름)에 남습니다.
 *  - 등록하지 않은 자리는 heart_reward 단위로 재생합니다(unitOf 의 기본값).
 *
 * 실시간 표시 · 1탭 충전 (bm-v1.47.0)
 *  - adMeterText: '남은 3/5회 · 다음 광고까지 12초' — MY 하트 카드·충전 시트가 1초마다 다시 씁니다.
 *  - watchForHeart: 하트가 모자란 자리에서 '광고 보고 +1' 한 번으로 재생→적립까지 끝냅니다.
 * ============================================================ */
(function (root) {
  'use strict';
  var BM = root.BM = root.BM || {};
  var U = BM.util || {};

  var PREVIEW_SEC = 3;                 /* 웹 미리보기 길이 */
  var NATIVE_TIMEOUT_MS = 90 * 1000;   /* 광고가 안 돌아올 때 화면이 잠기지 않게 */

  /* 광고 슬롯 이름 — 출시하며 광고 단위를 늘릴 자리 (bm-v1.47.0) */
  var SLOTS = ['heart_reward', 'heart_boost', 'report_detail'];
  var units = { heart_reward: 'heart_reward' };

  /* 진행 중인 보상형 광고 요청의 Promise (중복 실행 잠금) */
  var inFlight = null;

  function bridge() {
    if (typeof root === 'undefined' || !root) return null;
    var cands = [root.BadmintonBridge, root.AndroidBridge, root.AndroidAdMob, root.BadmintonNative];
    for (var i = 0; i < cands.length; i++) {
      var b = cands[i];
      if (b && typeof b.showRewardedAd === 'function') return b;
    }
    return null;
  }

  function available() {
    return { native: !!bridge(), preview: true };
  }

  /* 광고 단위 ID 등록 — { heart_reward: 'ca-app-pub-…/…', heart_boost: '…' }
   *  빈 값(''·null)은 '등록을 지운다'는 뜻으로, 그 슬롯은 heart_reward 단위로 들아갑니다. */
  function setUnits(map) {
    Object.keys(map || {}).forEach(function (k) {
      var v = map[k];
      var key = String(k);
      if (SLOTS.indexOf(key) < 0) return;      /* 오타 난 슬롯은 조용히 버립니다 */
      if (v === '' || v == null) {
        if (key !== 'heart_reward') delete units[key];
        return;
      }
      units[key] = String(v);
    });
    return units;
  }

  /* 이 슬롯에 따로 등록한 단위 ID가 있는지 (없으면 heart_reward 로 재생) */
  function hasUnit(name) {
    var k = String(name || '');
    return !!units[k] && units[k] !== units.heart_reward;
  }

  function unitOf(name) {
    return units[name] || units.heart_reward;
  }

  function slotNames() { return SLOTS.slice(); }

  function rules() {
    return (BM.domain && BM.domain.HEART_RULES) || {
      CHECKIN: 1, AD_REWARD: 1, AD_PER_DAY: 5, AD_COOLDOWN_SEC: 30, MATCH_COST: 2
    };
  }

  /* ---------- 하트 적립·소모처 목록 한곳 관리 (bm-v1.199.0 · Day 29 Data-Driven UI) ----------
   *  · 충전 시트(openHeartSheet)의 적립 줄과 '하트를 쓰는 곳' 목록을 데이터 배열 하나로 모았습니다.
   *    예전에는 줄마다 HTML 을 손으로 붙여, 수치·문구가 화면과 안내 곳곳에 흩어져 있었습니다.
   *  · 이제 문구·순서·바로가기는 EARN_ROWS · SPEND_ROWS 만 고치면 시트와 MY 하트 카드가 함께 바뀝니다.
   *  · 수치(하트 개수)는 규칙(HEART_RULES)·지금 상태·라켓 가격표에서 그때그때 읽으므로,
   *    가격표를 바꿔도 화면 숫자가 따로 놀지 않습니다. */
  var EARN_ROWS = [
    { k: 'checkin', t: '출석 체크', done: '오늘 완료', todo: '하루 1회' },
    { k: 'ad', t: '광고 보고 받기' }
  ];
  var SPEND_ROWS = [
    { k: 'match', t: '1:1 매칭 수락', d: '편지지로 온 매칭을 수락할 때', cost: 'match', go: 'matching', link: '매칭' },
    { k: 'gift', t: '하트 선물', d: '매칭에서 마음에 드는 사람에게 보낼 때', cost: 'gift', go: 'matching', link: '매칭' },
    { k: 'racket', t: '커스텀 라켓 해금', d: '프레임·거트·그립·스텐실 파츠를 열 때', cost: 'racket', go: 'racket', link: '꾸미기' }
  ];

  function numVal(v, dflt) {
    var n = Number(v);
    return isFinite(n) ? n : dflt;
  }

  function escText(v) {
    if (U && typeof U.esc === 'function') return U.esc(String(v == null ? '' : v));
    return String(v == null ? '' : v);
  }

  /* ---------- 광고 거래 ID (bm-v1.36.0) ----------
   *  한 번의 광고 시청 = ID 하나. 광고 SDK 콜백이 두 번 오거나 사용자가 연달아 눌러도
   *  store.actions.watchAd 가 같은 ID를 두 번째로 받으면 duplicate 로 막습니다.
   *  앱이 ID를 안 주면 시각+난수로 만듭니다(같은 밀리초에 두 번 만들어도 겹치지 않게). */
  var txSeq = 0;
  function newTxId() {
    txSeq = (txSeq + 1) % 100000;
    return 'tx-' + Date.now().toString(36) + '-' + txSeq.toString(36) + '-' +
      Math.random().toString(36).slice(2, 6);
  }

  function cleanTxId(v) {
    if (BM.domain && typeof BM.domain.cleanTxId === 'function') return BM.domain.cleanTxId(v);
    return String(v == null ? '' : v).trim();
  }

  /* ---------- 실시간 하트 상태 (시트·MY 카드 공용) ----------
   * domain.heartStatus 는 화면을 그린 순간의 값이라, 쿨타임이 지나도 숫자가 멈춰 있습니다.
   * getStatus 는 nextAdAt(절대 시각)을 now와 비교해 매초 다시 계산합니다. */
  function getStatus(heartStatus, nowMs) {
    var h = heartStatus || {};
    var R = rules();
    var now = numVal(nowMs, Date.now());

    var limit = Math.max(0, numVal(h.adLimit, R.AD_PER_DAY));
    var used = Math.max(0, numVal(h.adUsedToday, 0));
    var remaining = Math.max(0, limit - used);

    var nextAt = numVal(h.nextAdAt, 0);
    var left = nextAt > 0
      ? Math.max(0, Math.ceil((nextAt - now) / 1000))
      : Math.max(0, Math.ceil(numVal(h.nextAdInSec, 0)));

    var checkinReward = numVal(h.checkinReward, R.CHECKIN);
    var adReward = numVal(h.adReward, R.AD_REWARD);
    var canCheckIn = !!h.canCheckIn;
    /* 오늘의 하트 부스트 — 오늘 광고가 한 번도 남지 않았으면 오늘은 받을 수 없습니다 */
    var dailyBoostAmount = numVal(h.dailyBoostAmount, 0);
    var dailyBoostLeft = (remaining > 0 && !(h.dailyBoost && h.dailyBoost.usedToday)) ? numVal(h.dailyBoostLeft, 0) : 0;

    return {
      balance: numVal(h.balance, 0),

      checkinReward: checkinReward,
      checkedInToday: !!h.checkedInToday,
      canCheckIn: canCheckIn,

      adReward: adReward,
      adLimit: limit,
      adUsedToday: used,
      adRemaining: remaining,
      adCooldownSec: numVal(h.adCooldownSec, R.AD_COOLDOWN_SEC),
      nextAdInSec: left,
      canWatchAd: remaining > 0 && left <= 0,

      /* 오늘 아직 받을 수 있는 무료 하트·받을 수 있는 횟수 (출석 + 광고) */
      freeHeartsLeft: (canCheckIn ? checkinReward : 0) + remaining * adReward + dailyBoostLeft,
      freeChancesLeft: (canCheckIn ? 1 : 0) + remaining,

      /* 오늘의 하트 부스트 — 오늘 첫 광고 한 편에 +1 (bm-v1.73.0) */
      dailyBoost: h.dailyBoost || null,
      dailyBoostAmount: dailyBoostAmount,
      dailyBoostLeft: dailyBoostLeft,

      /* 연속 출석 보너스 안내 (bm-v1.36.0 → v1.64: 3·7·14일) — MY 하트 카드와 같은 문구를 씁니다 */
      streak: Math.max(0, numVal(h.checkinStreak, 0)),
      streakBonus: h.streakBonus || null,

      /* 하트 부스트 상태 (bm-v1.64.0) */
      boost: h.boost || null,

      /* bm-v1.146.0 — 내 체육관 후기 좋아요(하루 3개까지 하트 +1) — 광고 한도가 끝났을 때
       *  대체 적립 경로로 안내하기 위해 지금 상태를 그대로 넘깁니다. */
      reviewLike: h.reviewLike || null
    };
  }

  /* ---------- 하트 상태 요약 — 한곳에서만 세기 (bm-v1.201.0 · Day 30 Single Source of Truth) ----------
   *  · bm-v1.199.0 의 getStatus 는 '지금 시각' 기준 값을 계산했지만, 잔액·매칭 비용·남은 광고 횟수·
   *    출석 가능 여부는 매칭 탭(hearts.balance 7곳)·MY 하트 카드·충전 시트가 각자 세고 있었습니다.
   *    화면마다 '몇 개 부족'을 따로 계산해, 같은 하트를 두 화면이 다르게 말할 수 있었습니다.
   *  · 이제 화면은 이 함수 하나만 읽습니다. store(또는 state, 또는 hearts 객체)를 넣으면
   *      balance         지금 잔액
   *      matchCost       1:1 매칭 수락 비용(HEART_RULES.MATCH_COST)
   *      giftCost        하트 선물 비용(HEART_RULES.GIFT_COST)
   *      adRemaining     오늘 남은 광고 적립 횟수
   *      canCheckIn      오늘 출석을 아직 안 했는지
   *      freeChancesLeft 오늘 무료 적립 남은 횟수(출석+광고)
   *      freeHeartsLeft  오늘 무료로 더 받을 수 있는 하트
   *      canWatchAd      지금 광고를 볼 수 있는지(한도·쿨타임 모두)
   *      cooldownLeft    다음 광고까지 남은 초(nextAdInSec 과 같은 값)
   *      canAfford(n)    하트 n개를 지금 낼 수 있는지
   *      shortOf(n)      n개까지 몇 개 모자란지
   *    를 한 벌로 돌려줍니다(getStatus 의 값도 그대로 함께 들어 있습니다).
   *  · nowMs 를 넣으면 그 시각 기준으로 계산합니다 — 시험이 시계에 기대지 않게.
   *  · 저장·DOM·네트워크를 만지지 않는 순수 계산입니다. */
  function heartsOf(src) {
    if (!src || typeof src !== 'object') return {};
    if (src.state && src.state.data && src.state.data.hearts) return src.state.data.hearts;
    if (src.data && src.data.hearts) return src.data.hearts;
    return src;
  }

  function heartSummary(src, nowMs) {
    var h = heartsOf(src);
    var st = getStatus(h, nowMs);
    var R = rules();
    var matchCost = Math.max(1, Math.round(numVal(h.matchCost, R.MATCH_COST)));
    var giftCost = Math.max(1, Math.round(numVal(h.giftCost, numVal(R.GIFT_COST, 1))));

    var out = {};
    Object.keys(st).forEach(function (k) { out[k] = st[k]; });
    out.balance = st.balance;
    out.matchCost = matchCost;
    out.giftCost = giftCost;
    out.adRemaining = st.adRemaining;
    out.canCheckIn = st.canCheckIn;
    out.freeChancesLeft = st.freeChancesLeft;
    out.freeHeartsLeft = st.freeHeartsLeft;
    out.canWatchAd = st.canWatchAd;
    out.cooldownLeft = st.nextAdInSec;
    out.canAfford = function (cost) {
      var need = Math.max(0, numVal(cost, matchCost));
      return st.balance >= need;
    };
    out.shortOf = function (cost) {
      var need = Math.max(0, numVal(cost, matchCost));
      return Math.max(0, need - st.balance);
    };
    return out;
  }

  /* ---------- 오늘 광고 5회를 다 봤을 때의 대체 적립 경로 (bm-v1.146.0) ----------
   *  · 승우 님 지적: 하트 충전 시트에서 '일일 광고 5회'를 다 쓰면 광고 줄만 잠겨 막막해집니다.
   *  · 실제로 하트가 들어오는 길만 적습니다 — 출석 체크, 다른 사람이 내 체육관 후기에 누른
   *    ❤ 좋아요(하루 3개), 연속 출석 보너스. (지인 코드는 친구만 추가되고 하트는 지급되지 않아 적지 않습니다.)
   *  · 광고가 아직 남아 있으면 이 블록은 나오지 않습니다(있을 때만). */
  function altEarnRows(s) {
    if (!s || numVal(s.adRemaining, 0) > 0) return [];
    var rows = [];
    rows.push({
      k: 'checkin', t: '출석 체크', n: '+' + numVal(s.checkinReward, 1),
      d: s.canCheckIn ? '아직 안 했어요 · 위 출석 체크 줄에서 바로 받기' : '오늘 완료 · 내일 다시 +' + numVal(s.checkinReward, 1)
    });
    var r = s.reviewLike || { today: 0, perDay: 3, gain: 1 };
    var per = Math.max(1, numVal(r.perDay, 3));
    var today = Math.max(0, numVal(r.today, 0));
    var left = Math.max(0, per - today);
    rows.push({
      k: 'review', t: '내 체육관 후기 ❤', n: '+' + numVal(r.gain, 1),
      d: left > 0
        ? '다른 사람이 내 후기에 좋아요를 누르면 +1 · 오늘 ' + today + '/' + per + ' (최대 ' + left + '개 더)'
        : '오늘 ' + per + '개를 다 받았어요 · 내일 또 +1'
    });
    var b = s.streakBonus || null;
    if (b && numVal(b.amount, 0) > 0) {
      rows.push({
        k: 'streak', t: '연속 출석 보너스', n: '+' + numVal(b.amount, 0),
        d: (s.streak > 0 ? s.streak + '일 연속 · ' : '') + Math.max(1, numVal(b.left, 3)) + '일 더 하면 보너스'
      });
    }
    return rows;
  }

  /* 대체 적립 경로 블록 — 시트 본문에 붙입니다 (광고가 남아 있으면 빈 글자) */
  function altEarnHtml(s) {
    var rows = altEarnRows(s);
    if (!rows.length) return '';
    return '<div class="altcharge" data-alt-earn>' +
      '<p class="altcharge__h">오늘 광고 ' + Math.max(0, numVal(s.adLimit, 0)) + '/' +
      Math.max(0, numVal(s.adLimit, 0)) + '회를 다 봤어요 · 이렇게 더 모아요</p>' +
      '<ul class="altcharge__list">' +
      rows.map(function (row) {
        return '<li class="altcharge__row" data-alt="' + row.k + '">' +
          '<span class="altcharge__t">' + escText(row.t) + '</span>' +
          '<span class="altcharge__d">' + escText(row.d) + '</span>' +
          '<b class="altcharge__n">' + escText(row.n) + '</b></li>';
      }).join('') +
      '</ul>' +
      '<p class="altcharge__f">하트가 급하면 내일 0시 이후 광고 5회가 다시 채워져요.</p>' +
      '</div>';
  }

  /* 한 줄 요약 — MY 하트 카드·시트가 같은 말을 씁니다 */
  function altEarnText(s) {
    if (!s || numVal(s.adRemaining, 0) > 0) return '';
    return '오늘 광고 ' + Math.max(0, numVal(s.adLimit, 0)) + '회를 다 봤어요 · 출석·후기 좋아요로 더 모아요';
  }

  /* 하트 부스트 안내 한 줄 — MY 카드·충전 시트 공용 (bm-v1.64.0)
   *  · bm-v1.84.0 — '오늘의 하트 부스트'(무료·광고 1회)와 헷갈리지 않게
   *    꾸미기로 여는 쪽은 '꾸미기'라고 밝히고 무엇이 계속 +1 되는지 한 줄로 적습니다.
   *  · bm-v1.123.0 — 하트로 한 번 열면 계속인 쪽은 '영구 하트 부스트'로 부릅니다. */
  function boostText(s) {
    var b = (s && s.boost) || null;
    if (!b || !b.equipped) return '';
    return '영구 하트 부스트 적용 중(+' + Math.max(0, numVal(b.bonus, 1)) + ') · 출석·광고 적립에 계속 붙어요';
  }

  /* 3·7·14일 연속 보너스 안내 한 줄 — MY 하트 카드·충전 시트 공용 */
  function streakText(s) {
    var b = (s && s.streakBonus) || null;
    var amount = b ? numVal(b.amount, 0) : 0;
    if (!(amount > 0)) return '';
    var left = Math.max(1, numVal(b.left, 3));
    var run = Math.max(0, numVal(s.streak, 0));
    var head = run > 0 ? run + '일 연속 출석 중 · ' : '';
    return head + left + '일 더 하면 보너스 하트 +' + amount;
  }

  /* 오늘 첫 광고 보너스 안내 한 줄 — MY 하트 카드·충전 시트 공용 (bm-v1.73.0)
   *  · 하트 부스트(영구 +1)를 열지 않은 사람도 광고를 볼 이유가 되도록,
   *    그날 첫 광고에 +1을 더 줍니다.
   *  · 2026-12-06 점심 점검 — '영구 하트 부스트'와 이름이 겹쳐 같은 건지 헷갈렸습니다.
   *    이제 무료로 하루 한 번 주는 쪽은 '첫 광고 보너스'라고만 부릅니다. */
  function dailyBoostText(s) {
    var amount = Math.max(0, numVal(s && s.dailyBoostAmount, 0));
    if (!(amount > 0)) return '';
    if (numVal(s.dailyBoostLeft, 0) > 0) return '오늘 첫 광고 보너스(무료) +' + amount + ' · 하루 1회';
    if (s && s.dailyBoost && s.dailyBoost.usedToday) return '오늘 첫 광고 보너스 받음 · 내일 첫 광고에 +' + amount;
    return '내일 첫 광고 보너스 +' + amount + ' (무료 · 하루 1회)';
  }

  /* 광고 줄에 쓰는 한 줄 — 남은 초가 있으면 1초마다 이 문구가 바뀝니다 */
  function adText(s) {
    if (!s || !s.adRemaining) return '오늘 모두 받았어요';
    if (s.nextAdInSec > 0) return '다음 광고까지 ' + s.nextAdInSec + '초';
    return '남은 ' + s.adRemaining + '회';
  }

  /* 오늘 남은 횟수(N/5회)와 쿨타임을 한 줄에 (bm-v1.47.0)
   *  · MY 하트 카드·충전 시트가 1초마다 다시 그려 '지금 눌러도 되는지'가 바로 보입니다.
   *  · 남은 횟수를 먼저, 그다음 쿨타임 초를 둡니다.
   *  · bm-v1.84.0 — 받을 하트가 '광고 1 + 오늘 첫 광고 보너스 1'처럼 나뉠 때
   *    합계만 보이면 위의 무료 하트 합계와 안 맞아 보이므로, 나뉨을 괄호로 함께 적습니다. */
  function adMeterText(s) {
    if (!s) return '';
    var limit = Math.max(0, numVal(s.adLimit, 0));
    var leftCount = Math.max(0, numVal(s.adRemaining, 0));
    if (limit <= 0) return '오늘 광고 없음';
    var head = '남은 ' + leftCount + '/' + limit + '회';
    if (leftCount <= 0) return head + ' · 오늘 모두 받았어요';
    if (numVal(s.nextAdInSec, 0) > 0) return head + ' · 다음 광고까지 ' + numVal(s.nextAdInSec, 0) + '초';
    var base = numVal(s.adReward, 1);
    var extra = numVal(s.dailyBoostLeft, 0);
    return head + ' · 지금 바로 +' + (base + extra) +
      (extra > 0 ? ' (광고 ' + base + ' + 첫 광고 보너스 ' + extra + ')' : '');
  }

  /* 오늘 남은 광고 시청 횟수 한 줄 — '오늘 N/5회 남음' (bm-v1.87.0)
   *  · MY 하트 지갑 · 꾸미기 시트 하트 지갑 · 공용 충전 시트가 같은 말을 씁니다.
   *  · 광고가 아예 꺼진 환경(단위 ID 없음)에서는 '오늘 볼 수 있는 광고가 없어요'. */
  function adLeftText(s) {
    if (!s) return '';
    var limit = Math.max(0, numVal(s.adLimit, 0));
    if (limit <= 0) return '오늘 볼 수 있는 광고가 없어요';
    return '오늘 ' + Math.max(0, numVal(s.adRemaining, 0)) + '/' + limit + '회 남음';
  }

  /* ---------- 하트가 모자랄 때 '광고 몇 번이면 열리는지' (bm-v1.112.0) ----------
   *  · 파츠·모션을 눌렀는데 하트가 모자라면, 예전에는 '♥ N개 부족'만 보여
   *    '그래서 뭘 하면 되는데?' 가 남았습니다.
   *  · 광고 한 번에 adReward(보통 1) 하트이므로, 필요한 횟수를 올림으로 계산해
   *    '하트 N개 부족 · 광고 M번 보면 바로 해금 (오늘 K/5회 남음)' 한 줄로 안내합니다.
   *  · 남은 횟수가 모자라면 오늘 다 본 것인지, 아직 남았는지를 사실대로 적습니다.
   *  · 광고가 꺼진 환경(단위 ID 없음)에서는 횟수를 약속하지 않습니다. */
  function adShortText(s, missing) {
    var need = Math.max(0, Math.round(numVal(missing, 0)));
    if (!s || need <= 0) return '';
    var reward = Math.max(1, Math.round(numVal(s.adReward, 1)));
    var times = Math.max(1, Math.ceil(need / reward));
    var limit = Math.max(0, Math.round(numVal(s.adLimit, 0)));
    var left = Math.max(0, Math.round(numVal(s.adRemaining, 0)));
    if (limit <= 0) return '하트 ' + need + '개 부족 · 지금은 볼 수 있는 광고가 없어요';
    var head = '하트 ' + need + '개 부족 · 광고 ' + times + '번 보면 바로 해금';
    /* bm-v1.146.0 — 오늘 광고를 다 봤으면 '광고 N번이면 해금'은 오해를 부릅니다.
     *  사실대로 '오늘 5/5회 다 봤어요'를 말하고, 바로 아래 대체 적립 블록으로 안내합니다. */
    if (left <= 0) return '하트 ' + need + '개 부족 · 오늘 ' + limit + '/' + limit + '회 다 봤어요(내일 다시) · 아래 다른 방법도 봐 주세요';
    return head + ' (오늘 ' + left + '/' + limit + '회 남음)';
  }

  /* 칸 안에 들어가는 아주 짧은 말 — 파츠 카드·모션 칩 (bm-v1.112.0)
   *  · 바로 위 가격 줄이 이미 '♥ N개 부족'을 말하므로, 이 줄은 '무엇을 하면 열리는지'만 적습니다. */
  function adShortChip(s, missing) {
    var need = Math.max(0, Math.round(numVal(missing, 0)));
    if (!s || need <= 0) return '';
    var reward = Math.max(1, Math.round(numVal(s.adReward, 1)));
    var times = Math.max(1, Math.ceil(need / reward));
    var left = Math.max(0, Math.round(numVal(s.adRemaining, 0)));
    if (Math.max(0, Math.round(numVal(s.adLimit, 0))) <= 0) return '지금은 광고가 없어요';
    if (left <= 0) return '내일 광고로 열기';
    return '광고 ' + times + '번이면 열기';
  }

  /* 오늘 광고로 더 모을 수 있는 하트 — MY 하트 카드의 작은 안내 줄 (bm-v1.112.0) */
  function adCanEarnText(s) {
    if (!s) return '';
    var left = Math.max(0, Math.round(numVal(s.adRemaining, 0)));
    if (left <= 0) return '오늘 광고로 모을 수 있는 하트를 모두 모았어요';
    var reward = Math.max(1, Math.round(numVal(s.adReward, 1)));
    return '오늘 광고로 하트 +' + (left * reward + Math.max(0, numVal(s.dailyBoostLeft, 0))) + '개까지 모을 수 있어요';
  }

  /* bm-v1.105.0 — 서버가 세는 잔액과 화면 잔액이 다를 때만 한 줄
   *  · 1:1 매칭 수락은 상대 기기에서 일어나 내 화면 원장에 몇 초 늦게 닿습니다.
   *    그동안은 서버 잔액이 2하트 적을 수 있어, 그 숫자를 같이 보여 줍니다.
   *  · 같으면 빈 글자 — 평소에는 이 즐이 보이지 않습니다. */
  function syncText(store) {
    var sync = store && store.state && store.state.ui && store.state.ui.heartsSync;
    if (!sync || sync.server == null) return '';
    var app = (store.state.data && store.state.data.hearts) ? (Number(store.state.data.hearts.balance) || 0) : 0;
    var server = Math.round(Number(sync.server));
    if (!isFinite(server)) return '';
    var drift = app - server;
    if (!drift) return '';
    return '서버 확인 잔액 ❤ ' + server + '개 · 화면과 ' + Math.abs(drift) + '개 차이를 맞추는 중';
  }

  function freeText(s) {
    if (!s) return '';
    if (s.freeHeartsLeft <= 0) return '오늘 무료 하트를 모두 받았어요';
    return '오늘 받을 수 있는 무료 하트 ' + s.freeHeartsLeft + '개 남음';
  }

  /* 아래 괄호 안은 '하트 개수'로 적어 합계와 바로 맞아떨어지게 (bm-v1.84.0)
   *  예: (출석 1 + 광고 5 + 첫 광고 보너스 1 = 7개) — 각 항의 합이 앞의 7개가 됩니다. */
  function freeDetail(s) {
    if (!s) return '';
    var parts = [
      s.canCheckIn ? '출석 ' + s.checkinReward : '출석 완료'
    ];
    var adHearts = Math.max(0, numVal(s.adRemaining, 0)) * Math.max(0, numVal(s.adReward, 0));
    if (s.adRemaining > 0) parts.push('광고 ' + adHearts);
    else if (s.adLimit > 0) parts.push('광고 완료');
    if (numVal(s.dailyBoostLeft, 0) > 0) parts.push('첫 광고 보너스 ' + numVal(s.dailyBoostLeft, 0));
    if (s.freeHeartsLeft > 0) return '(' + parts.join(' + ') + ' = ' + s.freeHeartsLeft + '개)';
    return '(' + parts.join(' · ') + ')';
  }

  /* ---------- 적립 줄 (데이터 배열 → 화면) ----------
   *  earnAmount: 줄마다 '지금 받으면 몇 개인지'를 한 곳에서 셉니다.
   *  · 출석은 상태의 checkinReward(영구 부스트가 붙은 값), 광고는 adReward + 첫 광고 보너스입니다. */
  function earnAmount(row, s) {
    if (!row || !s) return 0;
    var R = rules();
    if (row.k === 'checkin') return Math.max(0, numVal(s.checkinReward, numVal(R.CHECKIN, 1)));
    if (row.k === 'ad') return Math.max(0, numVal(s.adReward, numVal(R.AD_REWARD, 1)) + numVal(s.dailyBoostLeft, 0));
    return 0;
  }

  /* 적립 줄 데이터 — 화면·시험·MY 카드가 같은 배열을 봅니다 */
  function earnRows(s) {
    return EARN_ROWS.map(function (row) {
      var r = { k: row.k, t: row.t, n: '+' + earnAmount(row, s), d: '', off: false };
      if (row.k === 'checkin') {
        r.d = (s && s.checkedInToday) ? row.done : row.todo;
        r.off = !(s && s.canCheckIn);
      } else if (row.k === 'ad') {
        r.d = adMeterText(s);
        r.off = !(s && s.canWatchAd);
      }
      return r;
    });
  }

  /* 적립 줄 HTML — 시트 본문의 두 줄(출석·광고)을 map 하나로 그립니다 */
  function earnRowsHtml(s) {
    return earnRows(s).map(function (r) {
      var sub = r.k === 'checkin' ? ' data-checkin-sub' : ' data-ad-sub';
      return '<button type="button" class="charge__row" data-earn="' + r.k + '" data-charge="' + r.k + '"' +
        (r.k === 'ad' ? ' data-ad-row' : '') + (r.off ? ' disabled' : '') + '>' +
        '<span class="charge__t">' + escText(r.t) + '</span>' +
        '<span class="charge__d"' + sub + '>' + escText(r.d) + '</span>' +
        '<b class="charge__n">' + escText(r.n) + '</b></button>';
    }).join('');
  }

  /* ---------- 소모처 (데이터 배열 → 화면) ----------
   *  · 커스텀 라켓 가격은 파츠마다 달라서(가격표 HEART_PRICE) 가장 싼 값~가장 비싼 값을 함께 적습니다.
   *  · 가격표가 바뀌면 이 숫자도 저절로 따라갑니다. */
  function racketHeartRange() {
    var RC = BM.racketcustom;
    var mn = Infinity, mx = 0;
    if (RC && RC.PARTS) {
      Object.keys(RC.PARTS).forEach(function (slot) {
        var items = (RC.PARTS[slot] && RC.PARTS[slot].items) || [];
        items.forEach(function (it) {
          var h = numVal(it && it.heart, 0);
          if (!(h > 0)) return;
          if (h < mn) mn = h;
          if (h > mx) mx = h;
        });
      });
    }
    if (!isFinite(mn) || mx <= 0) return { min: 1, max: 7 };
    return { min: mn, max: mx };
  }

  /* 소모처 한 곳의 하트 값 — '2' 또는 '1~7' */
  function spendHeartsText(kind, s) {
    var R = rules();
    if (kind === 'match') return String(Math.max(0, numVal(s && s.matchCost, numVal(R.MATCH_COST, 2))));
    if (kind === 'gift') return String(Math.max(0, numVal(s && s.giftCost, numVal(R.GIFT_COST, 1))));
    if (kind === 'racket') {
      var r = racketHeartRange();
      return r.min === r.max ? String(r.min) : r.min + '~' + r.max;
    }
    return '';
  }

  /* 소모처 데이터 — 화면·시험·MY 카드가 같은 배열을 봅니다 */
  function spendRows(s) {
    return SPEND_ROWS.map(function (row) {
      return {
        k: row.k, t: row.t, d: row.d, go: row.go, link: row.link,
        hearts: spendHeartsText(row.cost, s)
      };
    });
  }

  /* 소모처 목록 HTML — 줄마다 [이름 + 하트 값] 한 줄, [설명 + 바로가기] 한 줄.
   *  320px 폭에서도 이름·하트 값이 찌그러지지 않게 설명만 줄바꿈합니다(flex·min-width:0). */
  function spendRowsHtml(s) {
    var rows = spendRows(s);
    if (!rows.length) return '';
    return '<div class="spendlist" data-spend-list>' +
      '<p class="spendlist__h">하트를 쓰는 곳</p>' +
      '<ul class="spendlist__list">' +
      rows.map(function (r) {
        return '<li class="spendlist__li"><button type="button" class="spendrow" data-spend="' + r.k +
          '" data-charge="go" data-go="' + r.go + '">' +
          '<span class="spendrow__body">' +
          '<span class="spendrow__t">' + escText(r.t) +
          ' <b class="spendrow__n">' + escText(r.hearts) + '❤</b></span>' +
          '<span class="spendrow__d">' + escText(r.d) + '</span>' +
          '</span>' +
          '<span class="spendrow__go">' + escText(r.link) + ' ›</span></button></li>';
      }).join('') +
      '</ul></div>';
  }

  /* 소모처 한 줄 요약 — MY 하트 카드 아래 안내가 시트와 같은 숫자를 씁니다
   *  · withTheme: MY 카드에서는 테마가 모두 무료라는 예전 안내까지 같은 줄에 잇습니다(문구 한 곳 관리). */
  function spendLineText(s, withTheme) {
    var rows = spendRows(s);
    var parts = rows.map(function (r) { return r.t + ' ' + r.hearts + '❤'; });
    var cool = Math.max(0, numVal(s && s.adCooldownSec, numVal(rules().AD_COOLDOWN_SEC, 30)));
    return '광고는 ' + cool + '초 간격 · ' + parts.join(' · ') + (withTheme ? ' · 테마는 모두 무료예요' : '');
  }

  /* 오늘 남은 무료 적립 '횟수' 한 줄 — 출석·광고를 합친 남은 기회와 쿨타임을 함께 (bm-v1.199.0)
   *  · 하트 '개수'는 freeText 가, '몇 번 더 받을 수 있는지'는 이 줄이 맡습니다.
   *  · AdMob 을 붙이기 전(미리보기)에도 같은 문구라, 연동 뒤 숫자만 그대로 이어집니다. */
  function chanceMeterText(s) {
    if (!s) return '';
    var left = Math.max(0, numVal(s.freeChancesLeft, 0));
    var limit = Math.max(0, numVal(s.adLimit, 0));
    if (limit <= 0 && !s.canCheckIn) return '오늘은 무료 적립이 없어요';
    if (left <= 0) return '오늘 무료 적립을 모두 받았어요 · 내일 0시 이후 다시 열려요';
    var parts = ['오늘 남은 무료 적립 ' + left + '회'];
    parts.push(s.canCheckIn ? '출석 1' : '출석 완료');
    var ads = Math.max(0, numVal(s.adRemaining, 0));
    if (ads > 0) parts.push('광고 ' + ads);
    else parts.push('광고 완료');
    var tail = ads <= 0
      ? ''
      : (numVal(s.nextAdInSec, 0) > 0
        ? ' · 다음 광고까지 ' + numVal(s.nextAdInSec, 0) + '초'
        : ' · 지금 바로 볼 수 있어요');
    return parts.join(' · ') + tail;
  }

  /* ---------- 보상형 광고 재생 ---------- */

  /* 네이티브 광고: app.js 의 onRewardAdResult 로 결과가 돌아옵니다 */
  function playNative(b, adUnit, txId) {
    return new Promise(function (resolve) {
      var done = false;
      var timer = null;
      function finish(res) {
        if (done) return;
        done = true;
        if (timer && typeof clearTimeout === 'function') clearTimeout(timer);
        if (BM.app && BM.app.pendingRewardAd === finish) BM.app.pendingRewardAd = null;
        if (res && !res.txId) res.txId = txId;
        resolve(res);
      }
      BM.app = BM.app || {};
      BM.app.pendingRewardAd = finish;
      timer = setTimeout(function () {
        finish({ rewarded: false, adUnit: adUnit, source: 'native', reason: 'timeout', txId: txId });
      }, NATIVE_TIMEOUT_MS);
      try {
        b.showRewardedAd(adUnit);
      } catch (e) {
        finish({ rewarded: false, adUnit: adUnit, source: 'native', reason: 'error', txId: txId });
      }
    });
  }

  /* 화면이 있는 환경인지 — ui.js의 hasDom은 값(true/false)이고, 함수로 내보내는 경우도 받아 줍니다. */
  function uiReady() {
    var UI = BM.ui;
    if (!UI || typeof UI.openSheet !== 'function') return false;
    return (typeof UI.hasDom === 'function') ? !!UI.hasDom() : !!UI.hasDom;
  }

  /* 지금 이 기기에서 광고를 보면 받을 하트 수 — 하트 부스트가 켜져 있으면 2 (bm-v1.64.0) */
  function rewardNow() {
    try {
      var store = BM.app && BM.app.ctx && BM.app.ctx.store;
      var h = store && store.state && store.state.data && store.state.data.hearts;
      if (h && numVal(h.adReward, 0) > 0) {
        /* 오늘의 하트 부스트가 남아 있으면 그날 첫 광고 보상에 함께 붙습니다 (bm-v1.73.0) */
        return numVal(h.adReward, 1) + numVal(h.dailyBoostLeft, 0);
      }
    } catch (e) { /* 화면이 없는 환경(테스트)에서는 기본값 */ }
    return (BM.domain && BM.domain.HEART_RULES.AD_REWARD) || 1;
  }

  /* 웹 미리보기: 3초 · 중간에 닫으면 지급하지 않습니다 */
  function playPreview(adUnit, txId) {
    return new Promise(function (resolve) {
      var UI = BM.ui;
      if (!uiReady()) {
        /* 화면이 없는 환경(테스트)에서는 재생할 수 없습니다 */
        resolve({ rewarded: false, adUnit: adUnit, source: 'preview', reason: 'no_dom', txId: txId });
        return;
      }
      var left = PREVIEW_SEC;
      var closed = false;
      var timer = null;
      var wrap = null;
      function settle(res) {
        if (closed) return;
        closed = true;
        if (timer) clearInterval(timer);
        if (typeof UI.closeSheet === 'function') UI.closeSheet();
        if (res && !res.txId) res.txId = txId;
        resolve(res);
      }
      try {
        wrap = UI.openSheet({
          title: '광고 보고 하트 받기',
          body: '<div class="ad-sim">' +
            '<div class="ad-sim__badge">AD</div>' +
            '<p class="ad-sim__t">광고를 보는 중이에요</p>' +
            '<p class="ad-sim__s">끝까지 보면 하트 <b>' + rewardNow() + '개</b> · <b data-ad-count>' + PREVIEW_SEC + '</b>초</p>' +
            '<div class="adbar adbar--lg"><i data-ad-progress style="width:0%"></i></div>' +
            '<button type="button" class="btn btn--ghost btn--big mt16" data-ad-cancel>그만 보기</button>' +
            '<p class="hint">웹에서는 광고 미리보기예요. 앱(스토어)에서는 이 자리에 실제 광고가 나옵니다.</p></div>'
        });
      } catch (e) {
        resolve({ rewarded: false, adUnit: adUnit, source: 'preview', reason: 'error', txId: txId });
        return;
      }
      if (!wrap) {
        /* 시트를 띄우지 못하면 보상도 없습니다 (버튼이 잠긴 채 남지 않게) */
        resolve({ rewarded: false, adUnit: adUnit, source: 'preview', reason: 'no_sheet', txId: txId });
        return;
      }
      /* 닫기(X·배경)로 나가면 지급하지 않습니다 */
      wrap.addEventListener('click', function (ev) {
        if (ev.target.closest('[data-ad-cancel]')) { ev.preventDefault(); settle({ rewarded: false, adUnit: adUnit, source: 'preview', reason: 'cancel' }); return; }
        if (ev.target.closest('[data-close]')) settle({ rewarded: false, adUnit: adUnit, source: 'preview', reason: 'cancel' });
      });
      timer = setInterval(function () {
        left -= 1;
        var c = wrap.querySelector('[data-ad-count]');
        var p = wrap.querySelector('[data-ad-progress]');
        if (c) c.textContent = String(Math.max(0, left));
        if (p) p.style.width = Math.round(((PREVIEW_SEC - left) / PREVIEW_SEC) * 100) + '%';
        if (left <= 0) settle({ rewarded: true, adUnit: adUnit, source: 'preview' });
      }, 1000);
    });
  }

  /* 진행 중인 광고가 있는지 — 화면이 버튼을 잠그는 데 씁니다 */
  function busy() { return !!inFlight; }

  /* 하트가 모자란 자리의 1탭 충전 (bm-v1.47.0)
   *  '광고 보고 하트 +1' 버튼이 이걸 부릅니다 — 재생이 끝나면 바로 적립까지 하고,
   *  결과 이유(limit·cooldown·duplicate·cancel·busy)를 화면이 그대로 안내합니다.
   *  opts: { unit, silent(토스트 생략) } */
  function watchForHeart(ctx, opts) {
    opts = opts || {};
    var store = (ctx && ctx.store) || (BM.app && BM.app.ctx && BM.app.ctx.store) || null;
    var actions = (ctx && ctx.actions) || (store && store.actions) || null;
    var unit = opts.unit || 'heart_reward';
    if (!actions || typeof actions.watchAd !== 'function') {
      return Promise.resolve({ ok: false, reason: 'no_store' });
    }
    return showRewarded({ unit: unit }).then(function (r) {
      if (!r || !r.rewarded) {
        var why = !r ? 'error' : (r.busy ? 'busy' : (r.reason || 'not_rewarded'));
        return { ok: false, reason: why, ad: r };
      }
      var res = null;
      try { res = actions.watchAd({ verified: true, adUnit: r.adUnit, txId: r.txId }); }
      catch (e) { res = { ok: false, reason: 'error' }; }
      /* bm-v1.75.0 — Supabase 모드에서는 적립 결과가 서버 응답(Promise)으로 옵니다 */
      return Promise.resolve(res).then(function (res) {
        res = res || { ok: false, reason: 'error' };
        var out = {
          ok: !!res.ok,
          reason: res.reason,
          gained: res.gained,
          remaining: res.remaining,
          balance: res.balance,
          dailyBoost: res.dailyBoost,
          retryAfter: res.retryAfter,
          message: res.message,
          ad: r
        };
        if (out.ok && !opts.silent && BM.ui) {
          if (BM.ui.toast) BM.ui.toast('하트 +' + out.gained + (out.dailyBoost ? ' (첫 광고 보너스 +' + out.dailyBoost + ' 포함)' : '') +
            ' · 오늘 ' + out.remaining + '회 남음');
          if (BM.ui.haptic) BM.ui.haptic(16);
        }
        return out;
      });
    }, function () { return { ok: false, reason: 'error' }; });
  }

  /* 보상형 광고 한 번 재생 — { rewarded, adUnit, source, reason }
   *  이미 다른 광고가 진행 중이면 { rewarded:false, source:'lock', reason:'in_flight', busy:true } */
  function showRewarded(opts) {
    opts = opts || {};
    var name = opts.unit || 'heart_reward';
    var adUnit = unitOf(name);
    /* 이번 시청 건의 거래 ID — 네이티브가 자기 ID를 주면 그쪽을 씁니다 */
    var txId = cleanTxId(opts.txId) || newTxId();

    if (inFlight) {
      return Promise.resolve({ rewarded: false, adUnit: adUnit, source: 'lock', reason: 'in_flight', busy: true, txId: txId });
    }

    var run;
    try {
      var b = bridge();
      run = b ? playNative(b, adUnit, txId) : playPreview(adUnit, txId);
    } catch (e) {
      return Promise.resolve({ rewarded: false, adUnit: adUnit, source: 'none', reason: 'error', txId: txId });
    }

    var tracked = run.then(function (res) {
      if (inFlight === tracked) inFlight = null;
      return res;
    }, function (err) {
      if (inFlight === tracked) inFlight = null;
      throw err;
    });
    inFlight = tracked;
    return tracked;
  }

  /* 보상형 광고 결과 훅 (모바일 앱 WebView → JS)
   *  window.BM.app.onRewardAdResult(ok, adUnit, txId)
   *  · 기다리는 재생(playNative)이 있으면 그Promise로 결과를 넘겨 보냅니다.
   *  · 기다리는 화면이 없으면(앱이 먼저 알려 준 경우) 바로 지급합니다.
   *  · txId가 없으면 시각 기반 ID를 만들어 적립에 남기고, 같은 ID의 두 번째 적립은
   *    store.actions.watchAd 가 duplicate 로 막습니다 (bm-v1.36.0).
   *  → { rewarded, adUnit, source:'native', txId, apply? } */
  function onRewardAdResult(ok, adUnit, txId) {
    var unit = adUnit || 'heart_reward';
    var id = cleanTxId(txId) || newTxId();
    var res = { rewarded: !!ok, adUnit: unit, source: 'native', txId: id };

    var pending = BM.app && BM.app.pendingRewardAd;
    if (BM.app) BM.app.pendingRewardAd = null;
    if (typeof pending === 'function') {
      pending(res);
      return res;
    }
    if (!ok) return res;

    var store = (BM.app && BM.app.ctx && BM.app.ctx.store) || null;
    var actions = (store && store.actions) || null;
    if (actions && typeof actions.watchAd === 'function') {
      try { res.apply = actions.watchAd({ verified: true, adUnit: unit, txId: id }); }
      catch (e) { res.apply = { ok: false, reason: 'error' }; }
    }
    return res;
  }

  /* ---------- 충전 시트 공용 잠금 (bm-v1.170.0 · Day 22) ----------
   *  · 누르자마자 disabled + 진행 문구('확인 중…')로 바꿔 연타 중복 요청을 막고,
   *    성공·실패·예외 어느 쪽이든 돌려받은 release() 가 한 번만 원래 상태로 되돌립니다.
   *  · DOM 이 없는 단위 테스트에서도 같은 규칙을 돌려볼 수 있게 BM.ads.pressRow 로 엽니다. */
  function pressRow(btn, label, subSel) {
    if (!btn) return function () {};
    var wasDisabled = !!btn.disabled;
    var sub = (subSel && btn.querySelector) ? btn.querySelector(subSel) : null;
    var prevHtml = btn.innerHTML;
    var prevSub = sub ? sub.innerHTML : '';
    if (btn.classList && btn.classList.add) btn.classList.add('is-busy');
    if (btn.setAttribute) btn.setAttribute('aria-busy', 'true');
    btn.disabled = true;
    if (sub) sub.textContent = label;
    else if (btn.textContent != null) btn.textContent = label;
    var released = false;
    return function () {
      if (released) return;
      released = true;
      if (btn.classList && btn.classList.remove) btn.classList.remove('is-busy');
      if (btn.removeAttribute) btn.removeAttribute('aria-busy');
      if (btn.isConnected === false) return;   /* 이미 새 시트로 바뀐 경우 그대로 둡니다 */
      btn.disabled = wasDisabled;
      if (sub) { if (sub.isConnected !== false) sub.innerHTML = prevSub; }
      else if (btn.textContent != null) btn.innerHTML = prevHtml;
    };
  }

  /* ---------- 공용 하트 충전 시트 ----------
   * openHeartSheet(ctx, { need, intro, continueLabel, onContinue, allowMy, title })
   *  · ctx.store.state.data.hearts 로 지금 상태를 읽고, 1초마다 쿨타임을 다시 계산합니다.
   *  · 시트를 닫으면(뒤로 가기 포함) 타이머를 반드시 끕니다.
   *  · 필요 하트를 채우면 onContinue 로 원래 하려던 동작을 이어 갑니다. */
  function openHeartSheet(ctx, opts) {
    opts = opts || {};
    var UI = BM.ui;
    if (!UI || typeof UI.openSheet !== 'function') return null;
    var store = (ctx && ctx.store) || null;
    if (!store || !store.state || !store.state.data) return null;
    var actions = (ctx && ctx.actions) || store.actions || {};
    var R = rules();
    var need = Math.max(1, Math.round(numVal(opts.need, R.MATCH_COST)));
    /* 2026-12-09 12:00 점검 — 부른 쪽이 '이어서 무엇을 하는지'를 버튼과 함께 알려 줄 수 있게
     *  준비 완료 안내도 바꿔 쓸 수 있습니다(라켓 꾸미기 하트 시트 등). 기본 문구는 그대로. */
    var READY_TEXT = String(opts.readyText || '하트가 모였어요 · 아래 버튼을 누르면 바로 이어져요.');
    var allowMy = opts.allowMy !== false;
    var stopTicker = null;
    var syncOnce = false;   /* 서버 잔액 확인은 시트 한 번 열 때 한 번만 (bm-v1.105.0) */
    /* bm-v1.119.0 — 광고를 보고 하트가 모자란 만큼이 채워지면, 다시 열린 시트에서
     *  '이어서 하기' 버튼을 맨 눈에 띄게 + 화면에 보이게 끌어올립니다.
     *  filledNow 는 그 시트 한 번에만 참 — 1초 타이머가 안내 줄을 덮어써도
     *  같은 말('하트가 모였어요')이 유지됩니다. */
    var filledNow = false;

    /* bm-v1.201.0 — 시트 안에서도 숫자를 따로 세지 않고 heartSummary 한 벌만 읽습니다 */
    function hearts() { return heartsOf(store); }
    function live() { return heartSummary(hearts()); }

    function stop() {
      if (stopTicker) { stopTicker(); stopTicker = null; }
    }

    function introHtml(s) {
      /* 함수로 받으면 시트를 다시 열 때마다 그 순간의 잔액으로 문장을 새로 만듭니다 */
      if (typeof opts.intro === 'function') {
        try { return String(opts.intro(s) || ''); } catch (e) { return ''; }
      }
      if (opts.intro) return String(opts.intro);
      var short = Math.max(0, need - s.balance);
      return '<p class="sheet__text">이번엔 <b>하트 ' + need + '개</b>가 필요해요. 지금 <b>' + s.balance + '개</b> 있어요.' +
        (short ? ' <span class="warn">' + short + '개 부족</span>' : '') + '</p>';
    }

    function hintText(s) {
      var short = need - s.balance;
      if (short <= 0) return '지금 바로 이어서 할 수 있어요.';
      if (s.freeHeartsLeft <= 0) return '오늘 무료 하트를 모두 받았어요. 내일 다시 채울 수 있어요.';
      /* bm-v1.112.0 — '광고 몇 번이면 채워지는지'를 같은 줄에 (남은 횟수와 함께) */
      if (s.freeHeartsLeft >= short) {
        var pay = Math.max(1, Math.round(numVal(s.adReward, 1)));
        var ads = Math.ceil(short / pay);
        var tail = s.adRemaining >= ads ? ' · 광고 ' + ads + '번이면 바로 돼요' : '';
        return '오늘 무료 하트 ' + s.freeHeartsLeft + '개로 ' + short + '개를 채울 수 있어요.' + tail;
      }
      return '오늘 무료로 더 받을 수 있는 하트는 ' + s.freeHeartsLeft + '개예요. ' + short + '개 중 그만큼만 채워져요.';
    }

    /* bm-v1.199.0 (Day 29) — 출석·광고 두 줄은 EARN_ROWS 데이터 배열 하나를 map 으로 그립니다
     *  (예전에는 줄마다 HTML 을 손으로 붙여 수치·문구를 두 번 적었습니다). */
    function rowsHtml(s) {
      return earnRowsHtml(s);
    }

    function bodyHtml(s) {
      var short = Math.max(0, need - s.balance);
      var pct = Math.min(100, Math.round((s.balance / need) * 100));
      var enough = short <= 0;
      return introHtml(s) +
        /* bm-v1.87.0 — 오늘 남은 광고 시청 횟수를 한 줄로 또렷하게 */
        '<p class="adleft" data-ad-left>' + UI.icon('spark') +
        '<span data-ad-left-t>' + escText(adLeftText(s)) + '</span></p>' +
        /* bm-v1.105.0 — 서버 확인 잔액이 화면 잔액과 다를 때만 (매칭 수락 직후 등) */
        (syncText(store)
          ? '<p class="adleft adleft--sync" data-heart-sync>' + UI.icon('spark') +
            '<span>' + escText(syncText(store)) + '</span></p>'
          : '') +
        '<div class="chargemeter"><i style="width:' + pct + '%"></i></div>' +
        /* bm-v1.112.0 — 하트가 모자란 시트는 '광고 몇 번이면 바로 해금'을 한 줄 더
         *  (제목이 이미 같은 말을 하면 두 번 쓰지 않습니다) */
        (short > 0 && typeof s.adReward === 'number' && adShortText(s, short) &&
          String(opts.title || '').indexOf('부족 · 광고') < 0
          ? '<p class="warnline" data-ad-short>' + escText(adShortText(s, short)) + '</p>'
          : '') +
        '<p class="freeline" data-free-line>' + UI.icon('spark') +
        '<span data-free>' + escText(freeText(s)) + '</span>' +
        '<span class="freeline__d" data-free-d>' + escText(freeDetail(s)) + '</span></p>' +
        /* bm-v1.199.0 — 오늘 몇 번 더 받을 수 있는지(출석+광고)와 쿨타임을 한 줄로 또렷하게 */
        '<p class="chanceline" data-chance>' + UI.icon('check') +
        '<span data-chance-t>' + escText(chanceMeterText(s)) + '</span></p>' +
        '<div class="charge">' + rowsHtml(s) + '</div>' +
        /* bm-v1.146.0 — 오늘 광고 5회를 다 봤으면 대체 적립 경로(출석·후기 좋아요·연속 보너스)를 바로 아래에 */
        altEarnHtml(s) +
        /* bm-v1.199.0 (Day 29) — 하트를 쓰는 곳 3곳도 SPEND_ROWS 데이터 배열 하나로 그립니다.
         *  줄을 누르면 그 자리(매칭 탭 · 라켓 꾸미기)로 바로 갑니다. */
        spendRowsHtml(s) +
        (streakText(s) ? '<p class="hint" data-streak-bonus>' + escText(streakText(s)) + '</p>' : '') +
        (dailyBoostText(s) ? '<p class="hint dailyline" data-daily-boost>' + escText(dailyBoostText(s)) + '</p>' : '') +
        (boostText(s) ? '<p class="hint" data-boost-line>' + escText(boostText(s)) + '</p>' : '') +
        (short > 0 && s.canWatchAd
          ? '<button type="button" class="btn btn--primary btn--big mt8" data-charge="ad-fill" data-ad-fill>' +
            '광고 보고 +' + (numVal(s.adReward, 1) + numVal(s.dailyBoostLeft, 0)) + ' 받기</button>'
          : '') +
        '<p class="hint" data-hint>' + escText(filledNow ? READY_TEXT : hintText(s)) + '</p>' +
        (enough
          ? '<button type="button" class="btn btn--primary btn--big mt8' + (filledNow ? ' is-ready' : '') + '" data-charge="continue">' +
            escText(opts.continueLabel || (typeof opts.onContinue === 'function' ? '이어서 하기' : '닫기')) + '</button>' +
            (allowMy ? '<button type="button" class="linkbtn mt8" data-charge="my">MY 하트 카드 보기</button>' : '')
          : '<button type="button" class="btn btn--ghost btn--big mt8" data-charge="my"' + (allowMy ? '' : ' disabled') + '>MY에서 잔액 보기</button>');
    }

    /* 1초마다 쿨타임·무료 하트 줄을 다시 계산합니다 (닫히면 멈춤) */
    function startTicker(wrap) {
      var si = root && root.setInterval;
      if (typeof si !== 'function') return;
      var ci = root.clearInterval;
      var id = si.call(root, function () {
        if (!wrap) { stop(); return; }
        if (typeof wrap.isConnected === 'boolean' && !wrap.isConnected) { stop(); return; }
        if (typeof document !== 'undefined' && document && document.body &&
          wrap.parentNode && !document.body.contains(wrap)) { stop(); return; }
        var s = live();
        /* 남은 횟수(N/5)와 쿨타임 초를 1초마다 다시 — '지금 눌러도 되는지'가 바로 보입니다 */
        var sub = wrap.querySelector('[data-ad-sub]');
        if (sub) sub.textContent = adMeterText(s);
        var alt = wrap.querySelector('[data-ad-left-t]');
        if (alt) alt.textContent = adLeftText(s);
        /* bm-v1.199.0 — 남은 무료 적립 '횟수'와 쿨타임도 1초마다 다시 */
        var chance = wrap.querySelector('[data-chance-t]');
        if (chance) chance.textContent = chanceMeterText(s);
        var chanceRow = wrap.querySelector('[data-chance]');
        if (chanceRow && chanceRow.classList) chanceRow.classList.toggle('is-done', s.freeChancesLeft <= 0);
        /* bm-v1.119.0 — '하트 K개 부족 · 광고 M번'과 맨 아래 안내 말도 초·횟수가 바뀔 때 함께 다시 쓴다
         *  (쿨타임이 줄어도 '광고 2번'처럼 지난 숫자가 남아 있지 않게) */
        var shortRow = wrap.querySelector('[data-ad-short]');
        if (shortRow) {
          var shortTxt = adShortText(s, Math.max(0, need - s.balance));
          if (shortTxt) shortRow.textContent = shortTxt;
        }
        var hintRow = wrap.querySelector('[data-hint]');
        if (hintRow) hintRow.textContent = filledNow ? READY_TEXT : hintText(s);
        var row = wrap.querySelector('[data-ad-row]');
        /* bm-v1.170.0 — 광고를 보는 중(is-busy)에는 1초 타이머가 단추를 다시 열지 않습니다 */
        if (row && !row.classList.contains('is-busy')) row.disabled = !s.canWatchAd;
        var free = wrap.querySelector('[data-free]');
        if (free) free.textContent = freeText(s);
        var fd = wrap.querySelector('[data-free-d]');
        if (fd) fd.textContent = freeDetail(s);
        var dl = wrap.querySelector('[data-daily-boost]');
        if (dl) dl.textContent = dailyBoostText(s);
        var af = wrap.querySelector('[data-ad-fill]');
        if (af) {
          if (!af.classList.contains('is-busy')) af.disabled = !s.canWatchAd;
          af.textContent = '광고 보고 +' + (numVal(s.adReward, 1) + numVal(s.dailyBoostLeft, 0)) + ' 받기';
        }
        /* bm-v1.146.0 — 마지막 광고를 보고 한도가 차면, 다시 열지 않아도 그 자리에서 대체 경로 블록이 나타납니다 */
        var oldAlt = wrap.querySelector('[data-alt-earn]');
        var altHtml = altEarnHtml(s);
        if (!altHtml && oldAlt && oldAlt.parentNode) oldAlt.parentNode.removeChild(oldAlt);
        else if (altHtml && !oldAlt) {
          var charge = wrap.querySelector('.charge');
          if (charge && charge.insertAdjacentHTML) charge.insertAdjacentHTML('afterend', altHtml);
        }
        if (s.nextAdInSec <= 0) stop();
      }, 1000);
      stopTicker = function () { if (typeof ci === 'function') ci.call(root, id); };
    }

    function reopen(filled) {
      stop();
      UI.closeSheet();
      open(filled);
    }

    function onClick(ev) {
      var b = ev.target.closest('[data-charge]');
      if (!b) return;
      ev.preventDefault();
      if (b.disabled) return;
      var kind = b.getAttribute('data-charge');

      if (kind === 'my') {
        stop();
        UI.closeSheet();
        if (actions.setTab) actions.setTab('my');
        if (ctx && typeof ctx.refresh === 'function') ctx.refresh();
        UI.toast('MY 하트 카드에서도 충전할 수 있어요');
        return;
      }

      /* bm-v1.199.0 — 소모처 바로가기: 하트를 쓰는 자리로 이동합니다(결제·지출 없음).
       *  · 시트를 닫으면 겹침 기록의 history.back 이 조금 뒤에 옛 hash(#/my 등)로 되돌립니다.
       *    그 back 이 끝난 다음에 탭을 옮겨야, 잠깐 뒤 원래 탭으로 돌아가는 일이 없습니다
       *    (서랍 바로가기(drawerTab)와 같은 이유 — 320ms 뒤에 적용). */
      if (kind === 'go') {
        var go = b.getAttribute('data-go');
        stop();
        UI.closeSheet();
        var goLater = root && root.setTimeout;
        var goRun = function () {
          if (go === 'racket') {
            if (actions.setTab) actions.setTab('my');
            if (BM.racketcustom && typeof BM.racketcustom.openSheet === 'function') {
              try { BM.racketcustom.openSheet(ctx); } catch (e) { /* MY 탭으로 */ }
            }
            if (UI.toast) UI.toast('라켓 꾸미기에서 파츠를 골라 보세요');
          } else {
            if (actions.setTab) actions.setTab('matching');
            if (ctx && typeof ctx.refresh === 'function') ctx.refresh();
            if (UI.toast) UI.toast('매칭 탭에서 편지지를 열어 보세요');
          }
        };
        if (typeof goLater === 'function') goLater.call(root, goRun, 320);
        else goRun();
        return;
      }

      if (kind === 'continue') {
        stop();
        UI.closeSheet();
        if (typeof opts.onContinue === 'function') {
          try { opts.onContinue(); } catch (e) { if (UI.toast) UI.toast('이어서 하지 못했어요', 'error'); }
        }
        return;
      }

      if (kind === 'checkin') {
        /* bm-v1.75.0 — Supabase 모드에서는 출석 결과가 서버 응답(Promise)으로 옵니다
         * bm-v1.170.0 (Day 22) — 누르자마자 '확인 중…'으로 잠그고, 성공·실패·예외
         *  어느 쪽이든 finally 자리에서 단추와 원래 문구를 되돌립니다(연타 중복 요청도 막힘). */
        if (b.classList.contains('is-busy')) return;
        var crelease = pressRow(b, '확인 중…', '[data-checkin-sub]');
        Promise.resolve(actions.checkIn ? actions.checkIn() : null)
          .then(function (ci) {
            ci = ci || { ok: false, reason: 'error' };
            if (ci.ok) {
              UI.toast(ci.bonus
                ? ci.streak + '일 연속 출석! 하트 +' + ci.gained + ' (보너스 +' + ci.bonus + ')'
                : '출석 체크 완료 · 하트 +' + ci.gained);
              UI.haptic(12);
              reopen();
            } else if (ci.reason === 'done') {
              UI.toast('오늘은 이미 출석했어요');
              reopen();
            } else if (ci.reason === 'locked') {
              UI.toast('잠시만요, 처리 중이에요');
            } else if (ci.reason === 'offline' || ci.reason === 'login') {
              UI.toast(ci.message || '인터넷에 연결되면 출석할 수 있어요', 'error');
            } else {
              UI.toast('출석 체크를 하지 못했어요', 'error');
            }
          })
          .catch(function () {
            UI.toast('출석 체크를 하지 못했어요 · 잠시 뒤 다시 시도해 주세요', 'error');
          })
          .then(crelease, crelease);
        return;
      }

      if (kind === 'ad' || kind === 'ad-fill') {
        /* bm-v1.158.0 (Day 12) — 광고 버튼을 누르면 결과가 올 때까지 잠그고 '광고 준비 중…'으로 바꿉니다.
         *  · is-busy 는 동기로 먼저 붙으므로 연타해도 두 번째 누름은 아래에서 바로 돌아갑니다.
         *  · 화면이 다시 그려지지 않는 실패(잠금·준비 중)에서도 단추가 잠긴 채 남지 않게
         *    끝나면 반드시 원래 문구·상태로 되돌립니다. */
        if (b.classList.contains('is-busy')) return;
        var busyHtml = b.innerHTML;
        var busySub = b.querySelector('[data-ad-sub]');
        var busySubHtml = busySub ? busySub.innerHTML : '';
        var busyWasDisabled = b.disabled;   /* bm-v1.170.0 — 쿨타임으로 잠겨 있던 상태까지 그대로 되돌립니다 */
        b.classList.add('is-busy');
        b.setAttribute('aria-busy', 'true');
        b.disabled = true;
        if (b.hasAttribute('data-ad-fill')) b.textContent = '광고 준비 중…';
        else if (busySub) busySub.textContent = '광고 준비 중…';
        var releaseBusy = function () {
          b.classList.remove('is-busy');
          b.removeAttribute('aria-busy');
          if (b.isConnected === false) return;   /* 이미 새 시트로 바뀐 경우 그대로 둡니다 */
          b.disabled = busyWasDisabled;
          if (b.hasAttribute('data-ad-fill')) b.innerHTML = busyHtml;
          else if (busySub && busySub.isConnected !== false) busySub.innerHTML = busySubHtml;
        };
        watchForHeart(ctx, { unit: 'heart_reward', silent: true }).then(function (res) {
          releaseBusy();
          if (res && res.ok) {
            UI.toast('하트 +' + res.gained + (res.dailyBoost ? ' (첫 광고 보너스 +' + res.dailyBoost + ' 포함)' : '') +
              ' · 오늘 ' + res.remaining + '회 남음');
            UI.haptic(16);
            /* bm-v1.119.0 — 광고 한 번으로 필요 하트가 다 모였으면, 다시 열린 시트에서
             *  '원래 하려던 일' 버튼을 띄워 화면에 보이게 끌어올립니다(자동 결제 없음 —
             *  마지막 한 번은 사람이 누름). */
            reopen(live().balance >= need);
          } else if (res && (res.reason === 'limit')) {
            UI.toast('오늘 몫을 모두 받았어요. 내일 다시 만나요!');
            reopen();
          } else if (res && res.reason === 'cooldown') {
            UI.toast(res.retryAfter + '초 뒤에 다시 시도해 주세요');
            reopen();
          } else if (res && res.reason === 'duplicate') {
            UI.toast('이미 받은 광고예요');
            reopen();
          } else if (res && res.reason === 'locked') {
            UI.toast('잠시만요, 처리 중이에요');
          } else if (res && res.reason === 'busy') {
            UI.toast('광고를 준비하고 있어요. 잠시만요');
          } else if (res && res.reason === 'cancel') {
            UI.toast('광고를 끝까지 봐야 하트를 받을 수 있어요');
          } else if (res && (res.reason === 'not_rewarded' || res.reason === 'no_dom')) {
            UI.toast('지금은 광고를 볼 수 없어요 · 잠시 뒤 다시 시도해 주세요');
          } else if (res && res.reason === 'no_store') {
            UI.toast('지금은 하트를 받을 수 없어요 · 아래 출석·후기 좋아요로 받아 보세요', 'error');
          } else if (res && res.message) {
            /* bm-v1.154.0 (Day 19) — 서버가 이유를 알려 줬으면 그 말 그대로(오프라인·로그인) */
            UI.toast(res.message, 'error');
          } else {
            /* bm-v1.154.0 (Day 19) — 네트워크·알 수 없는 실패도 '다음에 무엇을 하면 되는지'까지 */
            UI.toast('하트를 받지 못했어요 · 잠시 뒤 다시 시도하거나 아래 출석으로 받아 보세요', 'error');
          }
        }, function () {
          /* bm-v1.158.0 — 예상 밖 예외가 나도 단추는 풀리고 화면은 멈추지 않습니다 */
          releaseBusy();
          UI.toast('하트를 받지 못했어요 · 잠시 뒤 다시 시도해 주세요', 'error');
        });
      }
    }

    function open(filled) {
      stop();
      filledNow = !!filled;
      var s = live();
      var wrap = UI.openSheet({
        title: opts.title || '하트 충전',
        body: bodyHtml(s),
        onMount: function (w) {
          w.addEventListener('click', onClick);
          if (s.nextAdInSec > 0) startTicker(w);
          /* 방금 광고로 하트가 모였으면, 이어서 할 버튼을 화면에 보이게 끌어올립니다 */
          if (filledNow) {
            var go = w.querySelector('[data-charge="continue"]');
            if (go && typeof go.scrollIntoView === 'function') {
              try { go.scrollIntoView({ block: 'center' }); } catch (e) { /* 무시 */ }
            }
            /* 토스트는 띄우지 않습니다 — 버튼을 덮어 오히려 누르기 어려워집니다.
             *  대신 버튼을 강조(is-ready)하고, 바로 위 안내 줄이 같은 말을 합니다. */
          }
        }
      });
      /* 시트가 닫히거나 다른 시트로 바뀌면 타이머를 끕니다 (누수 방지) */
      if (wrap && typeof UI.onSheetClose === 'function') UI.onSheetClose(stop);
      /* bm-v1.105.0 — 서버가 세는 잔액과 화면 잔액을 한 번 맞춰 보고,
       *  2하트처럼 차이가 있으면 서버 숫자를 한 줄 더해 다시 그립니다(한 번만). */
      if (!syncOnce && typeof actions.syncHearts === 'function') {
        syncOnce = true;
        Promise.resolve(actions.syncHearts()).then(function (r) {
          if (!r || !r.ok || !r.drift) return;
          if (!wrap || (typeof wrap.isConnected === 'boolean' && !wrap.isConnected)) return;
          reopen();
        }, function () { /* 확인 실패는 조용히 넘어갑니다 */ });
      }
      return wrap;
    }

    return open();
  }

  BM.ads = {
    UNITS: units,
    SLOTS: SLOTS,
    PREVIEW_SEC: PREVIEW_SEC,
    bridge: bridge,
    available: available,
    setUnits: setUnits,
    hasUnit: hasUnit,
    slotNames: slotNames,
    unitOf: unitOf,
    showRewarded: showRewarded,
    watchForHeart: watchForHeart,
    onRewardAdResult: onRewardAdResult,
    newTxId: newTxId,
    busy: busy,
    getStatus: getStatus,
    heartsOf: heartsOf,
    heartSummary: heartSummary,
    summary: heartSummary,
    pressRow: pressRow,
    adText: adText,
    adMeterText: adMeterText,
    adLeftText: adLeftText,
    adShortText: adShortText,
    adShortChip: adShortChip,
    adCanEarnText: adCanEarnText,
    altEarnRows: altEarnRows,
    altEarnHtml: altEarnHtml,
    altEarnText: altEarnText,
    EARN_ROWS: EARN_ROWS,
    SPEND_ROWS: SPEND_ROWS,
    earnRows: earnRows,
    earnRowsHtml: earnRowsHtml,
    spendRows: spendRows,
    spendRowsHtml: spendRowsHtml,
    spendHeartsText: spendHeartsText,
    spendLineText: spendLineText,
    racketHeartRange: racketHeartRange,
    chanceMeterText: chanceMeterText,
    syncText: syncText,
    freeText: freeText,
    freeDetail: freeDetail,
    streakText: streakText,
    dailyBoostText: dailyBoostText,
    boostText: boostText,
    rewardNow: rewardNow,
    openHeartSheet: openHeartSheet
  };

  /* ---------- 래퍼(안드로이드)와의 약속 ----------
   * 조환비 님 쪽 TWA/WebView 가 광고를 재생한 뒤 아래 둘 중 하나를 부르면 동작합니다.
   *   window.BadmintonAdMob.reward(true, 'heart_reward', txId)
   *   window.BM.app.onRewardAdResult(true, 'heart_reward', txId)
   * 단위 ID 등록과 상태 확인도 같은 자리에서 됩니다(setUnits · ready). */
  root.BadmintonAdMob = {
    reward: function (ok, adUnit, txId) { return onRewardAdResult(ok, adUnit, txId); },
    setUnits: function (map) { return setUnits(map || {}); },
    units: function () { return units; },
    ready: function () { return available(); },
    showRewarded: function (slot) { return showRewarded({ unit: slot || 'heart_reward' }); }
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
