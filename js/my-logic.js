/* ============================================================
 * js/my-logic.js — MY 화면의 '계산·요약'만 모은 곳 (bm-v1.191.0)
 *
 *   조환비 님 Day 27 코딩 팁 — '파일·역할 분리(Modularize)'
 *     · 화면 그리기(HTML/DOM)는 js/views/my.js 에 그대로 두고,
 *       값만 받아 값만 돌려주는 순수 계산·요약 규칙을 이 파일로 옮겼습니다.
 *     · 여기에는 화면(DOM)·브라우저 저장소·네트워크·광고 상태 같은 '바깥'을 만지지 않습니다.
 *       (지금 볼 수 있는지는 서버 상태를 아는 js/ads.js 가 정하고, 이 파일은 규칙값만 셉니다.)
 *
 *   옮겨 온 것
 *     ① 하트 한도 — 오늘 광고 N/5 · 게이지 % · 남은 횟수 · 다음 광고까지 남은 초
 *     ② 하트 원장 — 적립/소모 내역 정리(쓸 수 있는 줄만) · 합계 요약(얻음·쓴·순)
 *     ③ 영구 하트 부스트 — 출석·광고 적립이 얼마에서 얼마로, 하루 최대 몇 개
 *     ④ 연속 출석 · 내 후기 좋아요 안내 문구 규칙
 *     ⑤ 매칭에 아직 비어 있는 항목 목록
 *     ⑥ 커스텀 라켓 보유/해금 집계 — 파츠 몇 개 중 몇 개, 남은 하트
 *     ⑦ 하트로 열 수 있는지 — 지금 잔액 · 모자란 만큼
 *
 *   화면 문구(HTML)와 저장은 예전 그대로 js/views/my.js 가 맡습니다 —
 *   이 파일을 지워도 값이 달라지지 않고, 이 파일만 바꾸면 MY·하트 시트가 함께 따라갑니다.
 * ============================================================ */
(function (root) {
  'use strict';
  var BM = root.BM = root.BM || {};
  var D = BM.domain;

  /* ---------- ① 하트 한도 (일일 출석 · 광고 보상) ----------
   * hearts 는 js/domain.js heartStatus() 가 만들어 주는 그대로입니다.
   *  · adPct 는 예전 하트 카드의 게이지 계산 그대로 — adLimit 이 없으면 0%.
   *  · canWatchAd/checkedInToday 는 서버 상태를 아는 liveHearts 값이 화면에서 우선합니다. */
  function heartLimits(hearts) {
    hearts = hearts || {};
    var limitRaw = hearts.adLimit;
    var used = hearts.adUsedToday;
    var limit = Math.max(0, Number(limitRaw) || 0);
    var use = Math.max(0, Number(used) || 0);
    return {
      adUsed: used,
      adLimit: limitRaw,
      /* 하트 카드의 가로 게이지 — 예전과 같은 식 */
      adPct: limitRaw ? Math.round((used / limitRaw) * 100) : 0,
      adLeft: Math.max(0, limit - use),
      adDone: limit <= use,
      /* '3/5' 처럼 그대로 읽는 칸 */
      adStat: used + '/' + limitRaw,
      nextAdInSec: Math.max(0, Math.ceil(Number(hearts.nextAdInSec) || 0)),
      checkedInToday: !!hearts.checkedInToday,
      canCheckIn: !!hearts.canCheckIn,
      checkinReward: Math.max(0, Number(hearts.checkinReward) || 0),
      adReward: Math.max(0, Number(hearts.adReward) || 0)
    };
  }

  /* ---------- ② 하트 원장 (적립/소모 내역) ---------- */
  /* 화면에 그릴 수 있는 줄만 골라 최신 순서 그대로 limit 개까지 —
   *  · 표·서버가 비워 둔 자리(null)나 글자가 아닌 값이 섞여 와도 화면은 멈추지 않습니다. */
  function ledgerRows(history, limit) {
    var list = Array.isArray(history) ? history : [];
    var out = [];
    for (var i = 0; i < list.length; i++) {
      if (limit != null && out.length >= limit) break;
      var h = list[i];
      if (!h || typeof h !== 'object') continue;
      out.push(h);
    }
    return out;
  }

  /* 내역 전체 요약 — 얼마를 얻고 얼마를 썼는지, 몇 건인지.
   *  delta 가 0 이면 적립도 소모도 아닌 줄(안내용)이라 어느 쪽에도 세지 않습니다. */
  function ledgerSummary(history) {
    var rows = ledgerRows(history);
    var sum = { count: rows.length, earned: 0, spent: 0, net: 0, earnCount: 0, spendCount: 0 };
    rows.forEach(function (h) {
      var d = Number(h.delta) || 0;
      if (d > 0) { sum.earned += d; sum.earnCount += 1; }
      else if (d < 0) { sum.spent += -d; sum.spendCount += 1; }
    });
    sum.net = sum.earned - sum.spent;
    return sum;
  }

  /* ---------- ③ 영구 하트 부스트 ----------
   * 하트로 한 번 열면 출석·광고 적립이 +bonus. 숫자는 규칙값(HEART_RULES)에서 계산합니다:
   *  출석 1→2 · 광고 1→2 · 하루 최대 +12(출석 2 + 광고 2×5).
   *  2026-12-23 아침 점검 ③ — 예전 cap 은 '부스트로 더 받는 몫'(up×(1+하루 광고 횟수)=6)만
   *  세어서, 바로 위 '출석 +1→+2 · 광고 +1→+2'와 합쳐 읽으면 하루 상한이 6개인 것처럼
   *  보였습니다. 이제 cap 은 부스트를 켰을 때의 실제 하루 상한
   *  (출석 한 번 + 하루 광고 한도 × 광고 한 번)입니다. */
  function boostGain(hearts) {
    var R = (D && D.HEART_RULES) || {};
    var b = (hearts && hearts.boost) || {};
    var up = Math.max(1, Number(b.bonus) || Number(D && D.BOOST_BONUS) || 1);
    var ck = Math.max(1, Number(R.CHECKIN) || 1);
    var ad = Math.max(1, Number(R.AD_REWARD) || 1);
    var perDay = Math.max(1, Number(R.AD_PER_DAY) || 5);
    var checkinTo = ck + up, adTo = ad + up;
    return {
      up: up, checkin: ck, checkinTo: checkinTo, ad: ad, adTo: adTo, perDay: perDay,
      /* 하루 상한 = 출석 한 번(부스트 포함) + 하루 광고 한도 × 광고 한 번(부스트 포함) */
      cap: checkinTo + adTo * perDay,
      /* 부스트로 더 받는 몫 (하루 출석 1회 + 광고 한도) — 참고용 */
      extra: up * (1 + perDay)
    };
  }

  /* 한 줄 문구용 — '출석 +1→+2 · 광고 +1→+2 · 하루 최대 +12개' */
  function boostGainText(hearts) {
    var g = boostGain(hearts);
    return '출석 +' + g.checkin + '→+' + g.checkinTo + ' · 광고 +' + g.ad + '→+' + g.adTo + ' · 하루 최대 +' + g.cap + '개';
  }

  /* ---------- ④ 연속 출석 · 후기 좋아요 안내 ----------
   * 왼쪽 줄: 꾸미기 무료 해금(3·7·14일 + 30일 챔피언 배지)까지
   * 아래 줄: 하트 보너스(3·7·14·30일)까지 */
  function streakText(hearts) {
    hearts = hearts || {};
    var days = hearts.checkinStreak || 0;
    var next = hearts.streakNext;
    if (!days) return '출석을 이어 가면 3·7·14일 꾸미기와 30일 챔피언 배지가 무료로 열려요';
    if (!next) return days + '일 연속 출석 중 · 열 수 있는 꾸미기를 모두 받았어요';
    var gift = /배지/.test(next.label || '') ? '배지' : '프레임';
    return days + '일 연속 출석 중 · ' + next.days + '일까지 ' + next.left + '일 (' + gift + ' 무료)';
  }

  /* 내 체육관 후기 ❤️ 좋아요 — 하루 3개까지 (bm-v1.99.0)
   *  · hearts.reviewLike 가 없으면(예전 상태 객체) 0/3 으로 봅니다. */
  function reviewLikeText(hearts) {
    var r = (hearts && hearts.reviewLike) || { today: 0, perDay: 3 };
    var per = r.perDay || 3;
    var today = r.today || 0;
    if (today >= per) return '내 후기 ❤️ 좋아요로 받은 하트가 오늘 ' + per + '개로 다 찼어요 · 내일 또 받아요';
    return '내 체육관 후기 ❤️ 좋아요 = 하트 +1 · 오늘 ' + today + '/' + per;
  }

  /* ---------- ⑤ 매칭에 아직 비어 있는 항목 ----------
   * 값(급수·종목·성별·스타일·지역·체육관)을 이미 골라 낸 뒤의 판단만 합니다. */
  function missingFields(p) {
    p = p || {};
    var out = [];
    if (!p.level) out.push('실력');
    if (!p.discipline) out.push('종목');
    if (D.normalizeGender(p.gender) === '비공개') out.push('성별');
    if (!p.style) out.push('플레이 스타일');
    if (!p.region) out.push('활동 지역');
    if (!p.club) out.push('체육관');
    return out;
  }

  /* ---------- ⑥ 커스텀 라켓 보유/해금 집계 ----------
   * 파츠 6칸 + 모션 + 바디 전체를 세어, 지금 몇 개를 쓸 수 있는지와
   * 남은 것을 다 열려면 하트가 몇 개 필요한지 셉니다(가격은 js/racketcustom.js 규칙 그대로). */
  function racketCollection(custom, RC) {
    RC = RC || (BM && BM.racketcustom);
    if (!RC || !RC.PARTS || typeof RC.itemsOf !== 'function') return null;
    var c = custom || { unlocked: [] };
    var slots = (RC.SLOTS || []).concat(['motion', 'body']);
    var out = { total: 0, owned: 0, locked: 0, hearts: 0, bySlot: {} };
    slots.forEach(function (slot) {
      var list = RC.itemsOf(slot) || [];
      var row = { key: slot, total: list.length, owned: 0, locked: 0, hearts: 0 };
      list.forEach(function (it) {
        if (!it || !it.id) return;
        var free = !!it.free;
        /* 2026-12-24 12:00 점검 ① — 보유 수는 저장된 열림 목록 그대로 셀니다.
         * (에메랄드 윙 wing_tag ↔ emerald_wing 별칭을 여기서 펼치면 107품목 안에서 같은 참을
         *  두 번 세어 ‘14/107’처럼 보이므로, 별칭은 화면 고르기(isUnlocked)에서만 잇습니다.) */
        var bought = free || ((c && c.unlocked) || []).indexOf(slot + ':' + it.id) >= 0;
        out.total += 1;
        if (bought) { row.owned += 1; out.owned += 1; return; }
        var price = (!free && typeof RC.priceOf === 'function') ? Math.max(0, Number(RC.priceOf(slot, it.id)) || 0) : 0;
        row.locked += 1; row.hearts += price;
        out.locked += 1; out.hearts += price;
      });
      out.bySlot[slot] = row;
    });
    out.pct = out.total ? Math.round((out.owned / out.total) * 100) : 0;
    return out;
  }

  /* ---------- ⑦ 하트로 열 수 있는지 ---------- */
  function afford(balance, price) {
    var have = Math.max(0, Number(balance) || 0);
    var need = Math.max(0, Number(price) || 0);
    return { have: have, price: need, short: Math.max(0, need - have), ok: have >= need };
  }

  BM.myLogic = {
    heartLimits: heartLimits,
    ledgerRows: ledgerRows,
    ledgerSummary: ledgerSummary,
    boostGain: boostGain,
    boostGainText: boostGainText,
    streakText: streakText,
    reviewLikeText: reviewLikeText,
    missingFields: missingFields,
    racketCollection: racketCollection,
    afford: afford
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
