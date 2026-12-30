/* ============================================================
 * views/log.js — 일지 & AI
 * ============================================================ */
(function (root) {
  'use strict';
  var BM = root.BM = root.BM || {};
  var U = BM.util, D = BM.domain;
  var L = BM.logLogic;   /* bm-v1.196.0 — 계산·요약은 js/log-logic.js 가 맡습니다 */
  var LB = BM.labels;
  var UI = BM.ui;
  /* bm-v1.178.0 — Day 24 빈 상태: '아직 기록이 없어요' 한 줄 아래 바로 일지 입력칸으로 가는 단추 1개
   *  · 최근 기록은 today 입력 카드보다 아래에 있어서, 처음 온 사람은 무엇을 눌러야 할지 알기 어렵습니다.
   *  · 누르면 입력 카드로 부드럽게 스크롤하고 첫 칸(운동 시간)에 커서를 둡니다. */
  function recentEmptyHtml() {
    return UI.emptyState('log', '아직 기록이 없어요', '오늘 일지를 저장하면 여기에 쌓입니다.',
      '<button type="button" class="btn btn--primary btn--sm mt8" data-act="log-start">' +
      UI.icon('edit') + '첫 일지 쓰기</button>');
  }

  BM.views = BM.views || {};

  function fillOf(v) {
    return Math.round((U.clamp(v == null ? 5 : v, 1, 10) - 1) / 9 * 100);
  }

  /* ============================================================
   * 입력값 사전 검증 (bm-v1.149.0 · Day 18 코딩 팁)
   *  · 지나간 날짜가 아니라 **오늘 이후 날짜**, 0·음수·300분 초과 운동 시간,
   *    너무 긴 메모(300자), 아무것도 안 적은 빈 일지는 저장 전에 막습니다.
   *  · 막힌 이유는 그 칸 아래(날짜·시간·메모)와 저장 버튼 아래에 한 줄로 적고,
   *    저장 버튼은 disabled 로 잠급니다 — 눌러 놓고 실패 토스트를 보지 않게.
   *  · 지난 날짜는 그대로 허용합니다(지난 일지 남기기·수정이 정상 흐름입니다).
   *  · 상수·함수를 그대로 내보내( view.logIssues ) 테스트가 경계값을 직접 넣어 봅니다.
   * ============================================================ */
  var LOG_MINUTES_MAX = 300;
  var LOG_NOTE_MAX = 300;
  var LOG_INPUT_KEYS = ['cond', 'intensity', 'minutes', 'done', 'result', 'pain', 'weakness',
    'note', 'partner', 'rival', 'video', 'videoNote', 'pro'];

  function noteLen(v) {
    /* 앞뒤 공백은 세지 않습니다(저장할 때도 정리됨) */
    return String(v == null ? '' : v).replace(/^\s+|\s+$/g, '').length;
  }

  function hasLogInput(v) {
    if (v == null) return false;
    if (typeof v === 'string') return v.trim() !== '';
    if (typeof v === 'number') return isFinite(v);
    if (typeof v === 'boolean') return v;
    if (Array.isArray(v)) return v.some(hasLogInput);
    if (typeof v === 'object') return Object.keys(v).some(function (k) { return hasLogInput(v[k]); });
    return false;
  }

  function logIssues(draft, today) {
    var d = draft || {};
    var tdy = today || U.ymd();
    var out = { blocking: [], date: '', minutes: '', note: '', hint: '' };

    /* ① 날짜 — 오늘 이후(내일·먼 날)는 고를 수 없습니다 */
    var date = String(d.date || '');
    if (/^\d{4}-\d{2}-\d{2}$/.test(date) && date > tdy) {
      out.date = '오늘 이후 날짜는 남길 수 없어요';
      out.blocking.push({ key: 'date', text: out.date });
    }

    /* ② 운동 시간 — 5~300분만 (0·음수·초과는 막힘) */
    if (d.minutes !== '' && d.minutes != null) {
      var mv = Number(d.minutes);
      if (!isFinite(mv) || mv < 0) {
        out.minutes = '운동 시간은 0분보다 커야 해요';
      } else if (mv === 0) {
        out.minutes = '운동 시간은 5분부터 적을 수 있어요';
      } else if (mv > LOG_MINUTES_MAX) {
        out.minutes = '운동 시간은 ' + LOG_MINUTES_MAX + '분까지예요';
      }
      if (out.minutes) out.blocking.push({ key: 'minutes', text: out.minutes });
    }

    /* ③ 메모 길이 — 300자를 넘으면 저장하지 않습니다 */
    if (noteLen(d.note) > LOG_NOTE_MAX) {
      out.note = '메모는 ' + LOG_NOTE_MAX + '자까지 적을 수 있어요 (지금 ' + noteLen(d.note) + '자)';
      out.blocking.push({ key: 'note', text: out.note });
    }

    /* ④ 빈 일지 — 운동 시간·컨디션·완료 훈련·점수 등 하나도 없으면 저장하지 않습니다
     * 2026-12-29 06:00 점검 ① — 실제로는 '선수 7대 훈련'(스트록 등)·메모·아픈 부위처럼
     *  LOG_INPUT_KEYS 의 값 하나만 있어도 저장이 열리는데, 안내는 '운동 시간·컨디션'만 말해
     *  빈 폼에서 무엇이면 저장되는지 어긋났습니다. 실제 조건(LOG_INPUT_KEYS·게임 점수)에 맞춰
     *  훈련·메모도 함께 적습니다. */
    var any = LOG_INPUT_KEYS.some(function (k) { return hasLogInput(d[k]); });
    if (!any) {
      var games = (d.games || []).some(function (g) { return g && (hasLogInput(g.a) || hasLogInput(g.b)); });
      if (!games) {
        var t = '운동 시간·컨디션·훈련·메모 중 하나는 남겨 주세요';
        out.blocking.push({ key: 'blank', text: t });
      }
    }

    out.hint = out.blocking.map(function (b) { return b.text; }).join(' · ');
    return out;
  }

  /* ---------- 입력하는 즉시 저장 버튼·안내를 따라오게 (bm-v1.149.0 · Day 14 부분 갱신) ----------
   * 일지 화면은 입력 중 커서·키보드가 끊기지 않게 화면 전체를 다시 그리지 않습니다(update 없음).
   * 그래서 검증 결과는 이 함수가 지금 화면의 버튼·안내만 콕 집어 바꿉니다. */
  function syncLogGuard(form, st) {
    if (!form || !st || !st.drafts || !st.drafts.log) return;
    var iss = logIssues(st.drafts.log);
    var locked = iss.blocking.length > 0;
    var editing = !!(st.ui && st.ui.editLogId);

    var btn = form.querySelector('[data-act="save-log"]');
    if (btn) {
      btn.disabled = locked;
      btn.setAttribute('aria-disabled', locked ? 'true' : 'false');
    }
    var need = form.querySelector('[data-log-need]');
    if (need) {
      need.textContent = locked ? iss.hint
        : (editing ? '바뀐 칸만 새로 계산해 이 일지에 반영합니다' : '비워 둔 항목은 저장하지 않아요');
      need.classList.toggle('is-warn', locked);
    }

    /* 걸린 칸 아래 한 줄 — 있으면 고치고, 풀리면 지웁니다 */
    if (typeof document !== 'undefined') {
      var mIn = form.querySelector('[data-field="minutes"]');
      fieldNote(form, 'minutes', iss.minutes, mIn && mIn.closest ? mIn.closest('.stepper') : null);
      if (mIn) mIn.setAttribute('aria-invalid', iss.minutes ? 'true' : 'false');
      var dIn = form.querySelector('[data-field="date"]');
      fieldNote(form, 'date', iss.date, dIn && dIn.closest ? dIn.closest('.datepick') : null);
      if (dIn) dIn.setAttribute('aria-invalid', iss.date ? 'true' : 'false');
      var nIn = form.querySelector('[data-field="note"]');
      if (nIn) nIn.setAttribute('aria-invalid', iss.note ? 'true' : 'false');
      var nc = form.querySelector('[data-note-count]');
      if (nc) {
        var nl = noteLen(st.drafts.log.note);
        nc.textContent = nl > LOG_NOTE_MAX
          ? ('메모는 ' + LOG_NOTE_MAX + '자까지 적을 수 있어요 (지금 ' + nl + '자)')
          : (nl + ' / ' + LOG_NOTE_MAX + '자');
        nc.classList.toggle('is-warn', nl > LOG_NOTE_MAX);
      }
    }
  }

  function fieldNote(form, key, text, anchor) {
    var el = form.querySelector('[data-log-bad="' + key + '"]');
    if (!text) {
      if (el && el.parentNode) el.parentNode.removeChild(el);
      return;
    }
    if (!el) {
      el = document.createElement('p');
      el.className = 'field__hint is-warn';
      el.setAttribute('data-log-bad', key);
      if (anchor && anchor.parentNode) anchor.parentNode.insertBefore(el, anchor.nextSibling);
      else return;
    }
    el.textContent = text;
  }

  /* ---------- 오늘 일지로 바로 건너가기 (2026-12-07 12시 점검) ----------
   * 루틴을 펼치면 `주간 약점 챌린지`·`초보자 용어 사전`까지 세로로 쌓여 일지 입력칸이
   * 한참 아래로 밀렸습니다. 루틴 안의 버튼 한 번으로 일지 카드를 화면 위로 올리고,
   * 잠깐 테두리를 밝혀 '여기로 왔다'를 보여 줍니다. */
  var jumpTimer = null;
  /* 일지 입력 카드 — 방금 화면을 다시 그렸으면 root 가 화면에서 떨어져 있으므로
   *  실제 문서에서 다시 찾습니다(2026-12-16 06:00 점검에서 루틴→일지 채우며 추가). */
  function logFormEl(root) {
    var form = root && root.querySelector ? root.querySelector('[data-form="log"]') : null;
    if ((!form || form.isConnected === false) && typeof document !== 'undefined') {
      form = document.querySelector('[data-form="log"]') || form;
    }
    return form;
  }

  function jumpToLogForm(root) {
    var form = logFormEl(root);
    if (!form) return false;
    try { form.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
    catch (e) { try { form.scrollIntoView(); } catch (e2) { /* 아주 옛 웹뷰 */ } }
    form.classList.remove('is-jump');
    form.classList.add('is-jump');
    if (jumpTimer) { window.clearTimeout(jumpTimer); jumpTimer = null; }
    jumpTimer = window.setTimeout(function () {
      form.classList.remove('is-jump');
      jumpTimer = null;
    }, 1400);
    UI.haptic(8);
    return true;
  }

  /* ---------- 초보자 4주 루틴 → 오늘 일지 채우기 (2026-12-16 06:00 점검) ----------
   *  루틴 카드의 [오늘 일지 바로 쓰기]가 예전에는 일지 카드로 스크롤만 했습니다. 루틴을
   *  체크하고 눌러도 일지는 빈 채라 무엇을 했다고 적어야 할지 매번 다시 생각해야 했죠.
   *  이제 이번 주에 체크해 둔 항목(아직 없으면 그 주에서 다음에 할 첫 항목)과 그 예상
   *  시간을 오늘 일지의 메모·운동 시간 칸에 채워 두고, 저장 단추만 누르면 되게 합니다.
   *   · 이미 적어 둔 메모·운동 시간은 지우지 않습니다 — 빈 칸만 채우고, 메모는 뒤에 한 줄 붙임
   *   · 시트 26칸·새 칸은 그대로, 기존 초안(drafts.log)만 채웁니다(체크 상태도 그대로). */
  var ROUTINE_NOTE_TAG = '초보자 4주 루틴';

  function routineFillPlan(state) {
    var R = BM.routine;
    if (!R) return null;
    /* 지난 일지를 고치는 중이면 채우지 않습니다 — 오늘 루틴을 옛 기록 위에 던지지 않게 */
    if (state && state.ui && state.ui.editLogId) return null;
    var map = R.normalize((state && state.routine) || {});
    var picked = (state && state.ui && state.ui.routineWeek) || 0;
    var week = R.weekOf(picked || R.currentWeek(map));
    var list = week.items.filter(function (it) { return !!map[it.id]; });
    var basis = 'checked';
    if (!list.length) {
      /* 아직 하나도 체크하지 않았으면 '다음에 할 한 가지'를 채워 둡니다 */
      var next = null;
      for (var i = 0; i < week.items.length && !next; i++) {
        if (!map[week.items[i].id]) next = week.items[i];
      }
      if (!next) next = R.nextItem(map);
      if (!next) return null;
      list = [{ id: next.id, name: next.name, min: next.min }];
      basis = 'next';
    }
    var minutes = 0;
    list.forEach(function (it) { minutes += Number(it.min) || 0; });
    minutes = Math.max(1, Math.min(minutes, LOG_MINUTES_MAX));
    var names = list.map(function (it) { return it.name; });
    var nameTxt = names.slice(0, 3).join(' · ') + (names.length > 3 ? ' 외 ' + (names.length - 3) + '개' : '');
    return {
      basis: basis, week: week.no, count: names.length, minutes: minutes, names: names,
      note: ROUTINE_NOTE_TAG + ' ' + week.no + '주차 · ' + nameTxt + ' (약 ' + minutes + '분)'
    };
  }

  /* 채울 값 — 초안에 이미 있는 값은 건드리지 않습니다 */
  function routineFillPatch(state) {
    var plan = routineFillPlan(state);
    if (!plan) return null;
    var d = (state && state.drafts && state.drafts.log) || {};
    var patch = {};
    var note = String(d.note == null ? '' : d.note).trim();
    if (!note) patch.note = plan.note;
    else if (note.indexOf(ROUTINE_NOTE_TAG) < 0) {
      var merged = note + ' · ' + plan.note;
      if (merged.length <= LOG_NOTE_MAX) patch.note = merged;
    }
    var hasMinutes = !(d.minutes == null || d.minutes === '');
    if (!hasMinutes) patch.minutes = plan.minutes;
    return { plan: plan, patch: patch, keptNote: !patch.note, keptMinutes: hasMinutes };
  }

  /* 채운 뒤 한 줄 — 무엇이 채워졌고 무엇을 그대로 뒀는지 */
  function routineFillToast(fill) {
    var p = fill.plan, head = ROUTINE_NOTE_TAG + ' ' + p.week + '주차';
    var wroteNote = !!fill.patch.note;
    var wroteMin = !!fill.patch.minutes;
    if (wroteNote && wroteMin) return head + ' · ' + p.minutes + '분을 오늘 일지에 채웠어요 · 저장만 누르면 돼요';
    if (wroteNote) return head + ' 내용을 오늘 일지에 채웠어요 · 적어 둔 운동 시간은 그대로 뒀어요';
    if (wroteMin) return head + ' 예상 시간 ' + p.minutes + '분을 오늘 일지에 채웠어요';
    if (fill.keptNote || fill.keptMinutes) return '오늘 일지에 이미 채워져 있어요 · 저장만 누르면 돼요';
    return '오늘 일지로 왔어요';
  }

  /* ---------- 저장 바가 AI 분석을 가리지 않게 (2026-11-30) ----------
   * '저장하고 AI 분석' 바는 화면 아래에 떠 있어서, 저장 뒤 분석 카드까지 내려오면
   * 접힘 메뉴('심화 · 선수 루틴 더 보기' 등)를 가렸습니다.
   *  · 일지 입력 카드가 화면 위로 완전히 넘어가면 이 뷰에 savebar-away 를 붙여 잠시 감추고,
   *    입력 카드가 다시 보이면 그대로 되돌립니다(값은 그대로, 동작도 그대로).
   *  · 화면을 다시 그려도 살아 있게 매 mount 에서 이전 감시를 해제하고 새로 겁니다. */
  var savebarWatch = null;
  function watchSaveBar(root) {
    if (savebarWatch) { window.removeEventListener('scroll', savebarWatch, true); savebarWatch = null; }
    if (!root.querySelector('.submit-wrap.savebar')) return;
    var tick = function () {
      /* 화면이 부분적으로 다시 그려져도 살아 있도록 매번 지금 DOM 에서 찾습니다 */
      var b = root.querySelector('.submit-wrap.savebar');
      var sec = b && b.closest('section');
      if (!b || !sec) { root.classList.remove('savebar-away'); return; }
      root.classList.toggle('savebar-away', sec.getBoundingClientRect().bottom < 90);
    };
    savebarWatch = tick;
    window.addEventListener('scroll', tick, true);
    tick();
  }

  /* ---------- 컨디션 5단계 구간 (bm-v1.56.0) ----------
   * 세로 화면에서 엄지로 바로 닿는 5줄 카드입니다. 한 줄에 구간(점수 범위)·한 줄 기준·
   * 그날의 훈련 방향이 같이 보여서, 숫자를 고민하지 않고 "오늘 몸 상태"로 고를 수 있습니다.
   * 저장은 예전 그대로 1~10 숫자(구간 대표 2·4·6·8·10)이고, 옛 일지의 1·3·5·7·9도
   * condBandOf가 제 구간으로 붙여 주므로 수정할 때 그 구간이 켜집니다. */
  function condBands(d) {
    var now = D.condBandOf(d.cond);
    return '<div class="condbands" role="radiogroup" aria-label="오늘 컨디션 5단계">' +
      D.CONDITION_BANDS.map(function (b) {
        var on = !!(now && now.id === b.id);
        return '<button type="button" class="condband condband--' + b.id + (on ? ' is-on' : '') + '"' +
          ' data-cond-band="' + b.id + '" data-cond-val="' + b.score + '" role="radio"' +
          ' aria-checked="' + (on ? 'true' : 'false') + '">' +
          '<span class="condband__range" aria-hidden="true">' + b.min + '~' + b.max + '</span>' +
          '<span class="condband__txt"><b>' + U.esc(b.label) + '</b><small>' + U.esc(b.hint) + '</small></span>' +
          '<span class="condband__mark" aria-hidden="true">' + UI.icon('check') + '</span>' +
          '</button>';
      }).join('') + '</div>' +
      /* 저장·수정·자동 채움 연동이 칸 이름으로 값을 찾으므로 숨김 칸을 그대로 둡니다 */
      '<input type="hidden" data-field="cond" value="' + (d.cond == null ? '' : d.cond) + '">';
  }

  /* 영상 링크 입력칸 아래 한 줄 안내 — http(s)가 아니면 저장되지 않는다고 미리 알려 줍니다 */
  function videoHintOf(v) {
    var raw = String(v == null ? '' : v).trim();
    if (!raw) return { text: '링크만 저장해요 · 영상 파일은 앱에 올리지 않아요', bad: false };
    if (!D.safeVideoUrl(raw)) return { text: 'http:// 또는 https:// 주소만 열 수 있어요', bad: true };
    return { text: '저장한 일지에서 ‘영상 보기’로 새 창에 열려요', bad: false };
  }



  /* 프로필에서 유형에 맞는 안내를 고를 때 쓰는 헬퍼 (domain.proVisible) */

  function roleOf(state) {
    return D.roleOf((state && state.me) || {});
  }

  function roleLabel(state) {
    var r = D.roleById(roleOf(state));
    return r ? r.label : '';
  }

  /* ============================================================
   * 선수용 7대 훈련 (bm-v1.40.0)
   *  · 선수 유형이면 일지 첫머리 '완료 훈련' 칸 대신 이 블록이 보입니다.
   *  · 항목을 누르면 체크되면서 '어떤 걸 했는지' 적는 칸이 바로 열립니다.
   *  · 저장: 체크한 이름은 기존 '완료훈련' 칸으로, 적은 내용은 '훈련계획'
   *    JSON 칸(plan.pro)으로 들어갑니다 — 시트 26칸·Supabase 그대로.
   * ============================================================ */
  function proOn(state) {
    return D.proVisible ? D.proVisible(state && state.me, state && state.proPref) : roleOf(state) === 'player';
  }

  function proBlock(state, d) {
    var pro = D.normalizePro((d && d.pro) || {});
    var doneList = ((d && d.done) || []);
    return '<div class="field" data-pro-block>' +
      '<div class="field__label"><span>선수 7대 훈련</span><small>체크하면 적는 칸이 열려요</small></div>' +
      '<ul class="prolist">' + D.PRO_ITEMS.map(function (it) {
        var on = Object.prototype.hasOwnProperty.call(pro, it.name);
        var text = on ? String(pro[it.name] || '') : '';
        return '<li class="pro' + (on ? ' is-on' : '') + '" data-pro="' + U.esc(it.name) + '">' +
          '<button type="button" class="pro__top" data-pro-toggle="' + U.esc(it.name) + '" aria-pressed="' + (on ? 'true' : 'false') + '">' +
          '<span class="pro__box" aria-hidden="true">' + (on ? '✓' : '') + '</span>' +
          '<span class="pro__name">' + U.esc(it.name) + '</span>' +
          '<span class="pro__sum">' + U.esc(text) + '</span></button>' +
          '<input type="text" class="pro__note" maxlength="' + D.PRO_MAX + '" enterkeyhint="done" data-field="proNote" data-pro-note data-pro-name="' + U.esc(it.name) + '"' +
          ' value="' + U.esc(text) + '" placeholder="' + U.esc(it.hint) + '"' +
          ' aria-label="' + U.esc(it.name) + ' 어떤 걸 했는지"' + (on ? '' : ' hidden') + '>' +
          '</li>';
      }).join('') + '</ul>' +
      /* 2026-12-07 12시 점검 — 선수 모드에서도 연습 경기(게임)·체력(런닝)은
       * 훈련으로 체크할 수 있어야 합니다. 7대 훈련 목록을 늘리지 않고,
       * 같은 '완료 훈련' 칸에 이름만 넣고 빼므로 시트 26칸은 그대로입니다. */
      '<div class="pro__extra">' +
      '<span class="pro__extra-t">경기 · 체력도 함께</span>' +
      D.PRO_EXTRA.map(function (it) {
        var exOn = doneList.indexOf(it.name) >= 0;
        return '<button type="button" class="chip chip--sm pro__extra-chip' + (exOn ? ' is-on' : '') + '"' +
          ' data-pro-extra="' + U.esc(it.name) + '" aria-pressed="' + (exOn ? 'true' : 'false') + '">' +
          '<span class="pro__extra-mark" aria-hidden="true">' + (exOn ? '✓' : '') + '</span>' +
          U.esc(it.name) + '<small>' + U.esc(it.hint) + '</small></button>';
      }).join('') +
      '</div>' +
      '<p class="pro__foot">체크한 항목은 완료 훈련으로, 적은 내용은 일지에 그대로 쌓여요. ' +
      '경기 · 체력도 함께 체크할 수 있어요.</p>' +
      '</div>';
  }

  /* 완료 훈련 칩 — 지난 기록을 고칠 때 7대 훈련 이름이 초안에 남아 있으면
   * 칩 목록에 없어 사라지지 않도록 뒤에 붙여 줍니다. */
  function doneOptions(d) {
    var base = D.VOCAB.done.slice();
    ((d && d.done) || []).forEach(function (v) {
      var name = String(v == null ? '' : v).trim();
      if (name && base.indexOf(name) < 0) base.push(name);
    });
    return base;
  }

  function doneField(d) {
    return '<div class="field"><div class="field__label"><span>완료 훈련</span><small>여러 개 선택</small></div>' +
      UI.chips('done', doneOptions(d), d.done, { scroll: true }) + '</div>';
  }

  /* 코치 유형 안내 — 피드백 흐름으로 바로 이어지게 (bm-v1.40.0)
   *  다른 유형에게는 아무것도 그리지 않아 첫 화면이 짧습니다. */
  function roleHint(state) {
    if (roleOf(state) !== 'coach') return '';
    return '<section class="card card--rolehint" data-region="rolehint" data-sig="coach">' +
      '<div class="rolehint">' +
      '<p class="rolehint__t">' + roleLabel(state) + ' 유형으로 시작했어요</p>' +
      '<p class="rolehint__s">코치 탭에서 선수 일지를 모아 보고 한 줄 피드백을 남길 수 있어요.</p>' +
      '<button type="button" class="btn btn--ghost btn--sm mt8" data-act="go-coach">코치 탭 열기</button>' +
      '</div></section>';
  }

  function gameRowHtml(g, i, total) {
    var a = g && g.a != null ? g.a : '';
    var b = g && g.b != null ? g.b : '';
    return '<div class="gamerow" data-game="' + i + '">' +
      '<span class="gamerow__n">' + (total > 1 ? (i + 1) + '게임' : '게임') + '</span>' +
      '<input type="number" inputmode="numeric" min="0" max="30" step="1" data-field="gameA" data-gi="' + i + '" ' +
        'value="' + U.esc(a) + '" placeholder="나" aria-label="' + (i + 1) + '게임 내 점수">' +
      '<span class="colon">:</span>' +
      '<input type="number" inputmode="numeric" min="0" max="30" step="1" data-field="gameB" data-gi="' + i + '" ' +
        'value="' + U.esc(b) + '" placeholder="상대" aria-label="' + (i + 1) + '게임 상대 점수">' +
      (total > 1
        ? '<button type="button" class="gamerow__del" data-act="remove-game" data-gi="' + i + '" aria-label="' + (i + 1) + '게임 지우기">−</button>'
        : '') +
    '</div>';
  }

  function gamesRows(games) {
    return games.map(function (g, i) { return gameRowHtml(g, i, games.length); }).join('');
  }



  /* 입력칸 아래 칩 한 줄 — 지금 적힌 이름은 켜진 모양(aria-pressed)입니다 */
  function duelChips(state, d, field) {
    var rival = field === 'rival';
    var names = rival ? L.recentRivalNames(state, 4) : L.recentPartnerNames(state, 4);
    if (!names.length) return '';
    var cur = String((d && d[field]) || '').replace(/\s+/g, ' ').trim();
    var attr = rival ? 'data-rvl-chip' : 'data-ptn-chip';
    return '<div class="' + (rival ? 'ptnchips ptnchips--rvl' : 'ptnchips') + '" data-' + (rival ? 'rvlchips' : 'ptnchips') + '>' +
      '<span class="ptnchips__lab">' + (rival ? '자주 만난 라이벌' : '자주 친 파트너') + '</span>' +
      names.map(function (n) {
        var on = n === cur;
        return '<button type="button" class="' + (rival ? 'ptnchip ptnchip--rvl' : 'ptnchip') + (on ? ' is-on' : '') + '" ' + attr + '="' + U.esc(n) + '"' +
          ' aria-pressed="' + (on ? 'true' : 'false') + '">' + U.esc(n) + '</button>';
      }).join('') +
      '</div>';
  }

  function partnerChips(state, d) { return duelChips(state, d, 'partner'); }
  function rivalChips(state, d) { return duelChips(state, d, 'rival'); }

  /* 저장하거나 이름을 적는 동안 칩 줄과 전적 한 줄만 새로 그립니다 (폼을 다시 그리지 않아 커서가 안 끊깁니다).
   *  · 방금 저장한 라이벌·파트너가 바로 '자주 만난 상대' 칩으로 나와 다음 경기에 1탭.
   *  · 전적 한 줄도 저장하면서 늘어난 경기 수로 바로 바뀝니다(v1.54).
   *  · 칩이 하나도 없으면 줄을 지우고, 처음 생기면 전적 줄 아래에 끼워 넣습니다. */
  function paintDuelChips(root, state) {
    if (!root || !root.querySelector) return;
    var d = (state && state.drafts && state.drafts.log) || {};
    ['partner', 'rival'].forEach(function (field) {
      var rival = field === 'rival';
      var html = duelChips(state, d, field);
      var host = root.querySelector(rival ? '[data-rvlchips]' : '[data-ptnchips]');
      if (host) {
        if (!html) host.remove();
        else if (host.outerHTML !== html) host.outerHTML = html;
      } else if (html) {
        var anchor = root.querySelector(rival ? '[data-rvl-now]' : '[data-ptn-now]') ||
          root.querySelector(rival ? '[data-rival-field]' : '[data-partner-field]');
        if (anchor) anchor.insertAdjacentHTML('afterend', html);
      }
      /* 이름 칸 아래 전적 한 줄 — 저장하면 늘어난 전적으로 바로 */
      var now = root.querySelector(rival ? '[data-rvl-now]' : '[data-ptn-now]');
      if (now) {
        var txt = rival ? rivalNowText(state, d.rival) : partnerNowText(state, d.partner);
        now.hidden = !txt;
        var span = now.querySelector('span');
        if (span) span.textContent = txt;
      }
    });
  }

  /* 입력칸 아래 한 줄 — 지금 적힌 파트너의 전적 (bm-v1.36.0)
   *  · 예) 민호 · 4전 3승 1패 (75%)
   *  · '파트너별 승률' 카드를 펼치지 않아도 바로 보입니다. 기록이 없는 이름이면 숨김. */
  function partnerNowText(state, name) {
    var n = String(name == null ? '' : name).replace(/\s+/g, ' ').trim();
    if (!n) return '';
    var p = D.partnerStat(((state && state.data && state.data.records) || []), n);
    return p ? D.partnerLineText(p) : '';
  }

  function partnerNow(state, name) {
    var txt = partnerNowText(state, name);
    return '<p class="ptnnow" data-ptn-now' + (txt ? '' : ' hidden') + '>' +
      UI.icon('chart') + '<span>' + U.esc(txt) + '</span></p>';
  }

  /* 라이벌 전적 한 줄 — '지호 · 6전 4승 2패 (67%) · 최근 21:17' (bm-v1.54.0) */
  function rivalNowText(state, name) {
    var n = String(name == null ? '' : name).replace(/\s+/g, ' ').trim();
    if (!n) return '';
    var r = D.rivalStat(((state && state.data && state.data.records) || []), n);
    return r ? D.rivalLineText(r) : '';
  }

  function rivalNow(state, name) {
    var txt = rivalNowText(state, name);
    return '<p class="ptnnow ptnnow--rvl" data-rvl-now' + (txt ? '' : ' hidden') + '>' +
      UI.icon('chart') + '<span>' + U.esc(txt) + '</span></p>';
  }

  /* 입력 중에 전적 줄만 다시 칠합니다 — 폼을 다시 그리지 않아 커서가 끊기지 않습니다 */
  function paintPartnerNow(ctx, form, name) {
    if (!form) return;
    var host = form.querySelector('[data-ptn-now]');
    if (!host) return;
    var state = (ctx && ctx.store && ctx.store.state) || null;
    var txt = partnerNowText(state, name);
    host.hidden = !txt;
    var span = host.querySelector('span');
    if (span) span.textContent = txt;
  }

  function paintRivalNow(ctx, form, name) {
    if (!form) return;
    var host = form.querySelector('[data-rvl-now]');
    if (!host) return;
    var state = (ctx && ctx.store && ctx.store.state) || null;
    var txt = rivalNowText(state, name);
    host.hidden = !txt;
    var span = host.querySelector('span');
    if (span) span.textContent = txt;
  }

  function gamesField(d, state) {
    var games = L.draftGames(d);
    var gm = Number(d.gameMode);
    var modes = (BM.scoreboard && BM.scoreboard.MODES) ? BM.scoreboard.MODES : [11, 15, 21, 25];
    var mode = modes.indexOf(gm) >= 0 ? gm : 21;
    return '<div class="field" data-games>' +
      '<div class="field__label"><span>게임 점수</span><small>모르면 비워두세요</small></div>' +
      '<div class="seg seg--four seg--mode" data-gamemode>' +
      modes.map(function (m) {
        return '<button type="button" class="seg__btn' + (mode === m ? ' is-on' : '') + '" data-gamemode-val="' + m + '" aria-pressed="' + (mode === m ? 'true' : 'false') + '">' + m + '점제</button>';
      }).join('') + '</div>' +
      '<div class="gamelist" data-gamelist>' + gamesRows(games) + '</div>' +
      '<button type="button" class="addgame" data-act="add-game">' + UI.icon('plus') + '게임 추가</button>' +
      '<p class="gamesum" data-gamesum>' + L.gamesSummaryText(games) + '</p>' +
      /* 복식 파트너 — 선택 입력. 새 칸 없이 '팀' 칸 JSON으로 저장하고
       * 일지 & AI의 '파트너별 승률'이 이 이름으로 집계합니다. (bm-v1.32.0) */
      '<div class="ptnfield" data-partner-field>' +
      '<label class="ptnfield__lab" for="log-partner">복식 파트너</label>' +
      '<input id="log-partner" type="text" maxlength="' + D.PARTNER_MAX + '" enterkeyhint="done" data-field="partner" ' +
        'value="' + U.esc((d && d.partner) || '') + '" placeholder="함께 친 사람 (선택)" aria-label="복식 파트너 이름">' +
      '</div>' +
      partnerNow(state, d && d.partner) +
      partnerChips(state, d) +
      /* 상대(라이벌) — 맞선 상대 이름. 비워 두면 그냥 점수만 쌓입니다 (bm-v1.54.0) */
      '<div class="ptnfield ptnfield--rvl" data-rival-field>' +
      '<label class="ptnfield__lab" for="log-rival">상대(라이벌)</label>' +
      '<input id="log-rival" type="text" maxlength="' + D.RIVAL_MAX + '" enterkeyhint="done" data-field="rival" ' +
        'value="' + U.esc((d && d.rival) || '') + '" placeholder="맞선 상대 이름 (선택)" aria-label="상대(라이벌) 이름">' +
      '</div>' +
      rivalNow(state, d && d.rival) +
      rivalChips(state, d) +
      '</div>';
  }

  /* 게임 점수는 '선택' 입력 — 기본은 접어 두고, 점수가 있으면 펼칩니다
   * 2026-12-29 06:00 점검 ③ — '게임 연습 경기'(완료 훈련 '게임')를 체크해도 접기가 저절로 펼쳐집니다.
   *  선수 7대 훈련 항목처럼 누르자마자 적을 칸이 열려야 하는데, 예전에는 한 번 더 눌러야 했습니다. */
  function hasGames(d) {
    var games = (d && d.games) || [];
    return games.some(function (g) { return (g && g.a !== '' && g.a != null) || (g && g.b !== '' && g.b != null); });
  }

  /* 완료 훈련에 '게임'이 체크돼 있는지 (7대 훈련의 '게임 · 연습 경기' 칩과 동호인의 완료 훈련 칩 둘 다) */
  function gameChecked(d) {
    return ((d && d.done) || []).indexOf('게임') >= 0;
  }

  function gamesShouldOpen(d) {
    return hasGames(d) || gameChecked(d);
  }

  /* '게임 연습 경기'를 켠 순간 경기 점수 선택 접기를 바로 펼칩니다 */
  function openGamesFold(scope) {
    var el = scope && scope.querySelector ? scope.querySelector('[data-fold="games"]') : null;
    if (!el || el.open) return false;
    el.open = true;
    return true;
  }

  function gamesFold(d, state) {
    var open = gamesShouldOpen(d);
    var sum = D.gamesSummary(D.cleanGames(L.draftGames(d)));
    var val = sum.count ? sum.count + '경기 ' + sum.wins + '승 ' + sum.losses + '패' : '';
    return '<details class="fold" data-fold="games"' + (open ? ' open' : '') + '>' +
      '<summary class="fold__sum"><span>경기 점수 <small>선택</small></span>' +
      '<i class="fold__val">' + U.esc(val) + '</i>' + UI.icon('arrow', 'fold__car') + '</summary>' +
      '<div class="fold__body">' + gamesField(d, state) + '</div></details>';
  }

  /* ---------- 세부 기록(메모·영상) 접기 (bm-v1.55.0) ----------
   * 컨디션·시간·게임 점수만 남기고, 가끔 쓰는 메모·영상 링크는 기본은 접어 둡니다.
   * 값이 있으면(지난 일지 수정·점수판이 채운 값) 저절로 펼쳐
   * 쓰던 흐름이 끊기지 않습니다. 칸 이름(data-field)은 그대로라 저장·자동 채움 연동도 그대로입니다. */
  var detailOpen = null;    /* null = 값에 따라 · true/false = 사용자가 접었다 편 상태 */
  var detailSig = '';       /* 마지막으로 본 메모·영상 값 — 새 값이 들어오면 접기를 저절로 엽니다 */

  function hasDetails(d) {
    return !!(String((d && d.note) || '').trim() || String((d && d.video) || '').trim());
  }


  function detailFields(d) {
    return '<div class="field"><div class="field__label"><span>메모</span><small>선택 · 한 줄이면 충분해요</small></div>' +
        '<textarea rows="2" maxlength="' + LOG_NOTE_MAX + '" data-field="note" aria-invalid="' + (noteLen(d.note) > LOG_NOTE_MAX ? 'true' : 'false') + '" placeholder="오늘 느낀 점 한 줄">' + U.esc(d.note || '') + '</textarea>' +
        /* bm-v1.149.0 — Day 18: 메모도 300자까지만(넘으면 저장 버튼 잠금 + 한 줄 안내) */
        '<p class="field__hint' + (noteLen(d.note) > LOG_NOTE_MAX ? ' is-warn' : '') + '" data-note-count>' +
        (noteLen(d.note) > LOG_NOTE_MAX
          ? '메모는 ' + LOG_NOTE_MAX + '자까지 적을 수 있어요 (지금 ' + noteLen(d.note) + '자)'
          : noteLen(d.note) + ' / ' + LOG_NOTE_MAX + '자') + '</p></div>' +

        /* 스윙·경기 영상 — 링크만 저장합니다(앱에 올리지 않음). http(https)만 허용. */
        '<div class="field" data-video-field>' +
        '<div class="field__label"><span>영상 링크</span><small>유튜브·드라이브 · 선택</small></div>' +
        '<input type="url" inputmode="url" maxlength="' + D.VIDEO_URL_MAX + '" data-field="video" ' +
          'value="' + U.esc(d.video || '') + '" placeholder="https://youtu.be/…" aria-label="영상 링크">' +
        '<p class="field__hint' + (videoHintOf(d.video).bad ? ' is-warn' : '') + '" data-video-hint>' + U.esc(videoHintOf(d.video).text) + '</p>' +
        '<input type="text" maxlength="' + D.VIDEO_LABEL_MAX + '" class="mt8" data-field="videoNote" ' +
          'value="' + U.esc(d.videoNote || '') + '" placeholder="영상에서 볼 한 줄 (예: 스매시 손목 각도)" aria-label="영상 체크 포인트">' +
        '</div>';
  }

  function detailFold(d) {
    var has = hasDetails(d);
    var open = detailOpen === true || (detailOpen === null && has);
    detailSig = String((d && d.note) || '') + '\u0000' + String((d && d.video) || '');
    return '<details class="fold fold--detail" data-fold="detail"' + (open ? ' open' : '') + '>' +
      '<summary class="fold__sum"><span>메모 · 영상 <small>선택</small></span>' +
      '<i class="fold__val">' + U.esc(L.detailSummary(d)) + '</i>' + UI.icon('arrow', 'fold__car') + '</summary>' +
      '<div class="fold__body">' + detailFields(d) + '</div></details>';
  }

  function scoreRing(score) {
    var tone = score >= 75 ? 'good' : score >= 50 ? 'mid' : 'low';
    return '<div class="ring ring--' + tone + '" style="--p:' + score + '">' +
      '<span class="ring__num">' + score + '</span><span class="ring__unit">점</span></div>';
  }

  function insightRow(it) {
    var ic = it.icon === 'alert' ? 'alert' : it.icon === 'score' ? 'chart' : it.icon === 'fire' ? 'fire'
      : it.icon === 'clock' ? 'clock' : 'spark';
    return '<li class="insight"><span class="insight__i">' + UI.icon(ic) + '</span>' +
      '<div><p class="insight__l">' + U.esc(it.label) + '</p><p class="insight__d">' + U.esc(it.detail) + '</p></div></li>';
  }

  function bulletList(items) {
    return '<ul class="bullets">' + (items || []).map(function (t) {
      return '<li>' + U.esc(t) + '</li>';
    }).join('') + '</ul>';
  }

  /* 경기 흐름 한 줄 — 점수만 보고 셀 수 있는 값만 */
  function flowLine(flow) {
    if (!flow || !flow.count) return '';
    var parts = [flow.count + '경기 ' + flow.wins + '승 ' + flow.losses + '패' + (flow.count - flow.wins - flow.losses > 0 ? ' ' + (flow.count - flow.wins - flow.losses) + '무' : '')];
    parts.push('평균 ' + flow.avgMargin + '점차');
    /* 모든 경기가 접전이면 전체 전적과 숫자가 겹쳐 군더더기가 됩니다(v1.39.0) */
    if (flow.clutch && flow.clutch.games >= 2 && flow.clutch.games < flow.count) parts.push('접전(3점차 이내) ' + flow.clutch.games + '경기 ' + flow.clutch.wins + '승 ' + flow.clutch.losses + '패');
    else if (flow.deuce) parts.push('끝까지 간 경기 ' + flow.deuce);
    else if (flow.close) parts.push('3점차 이내 ' + flow.close);
    if (flow.fade) parts.push('마지막 경기 점수차 확대');
    return parts.join(' · ');
  }

  function loadLine(load) {
    if (!load || !load.zone) return '';
    /* 2026-12-18 18:00 점검 — 운동 시간(분)이 비어 계산할 수 없을 때는 '0배 · 적음' 대신 '시간 미입력' */
    if (load.zone === 'missing') return '최근 7일 부하 · 시간 미입력';
    var zone = load.zone === 'spike' ? '급증' : load.zone === 'watch' ? '조금 높음' : load.zone === 'low' ? '적음' : '적정';
    return '최근 7일 부하 ' + load.ratio + '배 · ' + zone;
  }

  /* 한 줄 지표 — 진단 목록의 첫 3개를 칩으로. 상세 문장은 접힌 '자세히 보기'에 있습니다. */
  function metricStrip(an) {
    var labels = (an.insights || []).map(function (it) { return it.label; }).slice(0, 3);
    if (!labels.length) return '';
    return '<div class="ai-metrics">' + labels.map(function (t) {
      return '<span class="ai-metric">' + U.esc(t) + '</span>';
    }).join('') + '</div>';
  }

  /* 진단 · 경기 흐름 · 부하 점검을 한 접기로 (저장 직후 화면이 길어지지 않게)
   *  2026-12-13 18:00 점검 — 제목의 숫자와 실제 펼쳐지는 상세 문단 수가 어긋났습니다.
   *   · 예전:'6개 진단'인데 카드(착지·스플릿·백핸드…)가 따로 서서 펼친 문단이 7개를 넘겼습니다.
   *   → 진단 줄(insights)과 동작·드릴 카드를 한 목록으로 모아, 제목에는 **두 숫자를 따로**
   *     적습니다(진단 N · 동작·드릴 M). 카드 앞에도 같은 이름의 소제목을 두어 세어 볼 수 있게 했습니다. */
  function analysisDetails(an, partners) {
    var drills = (an.drills && an.drills.drills) || [];
    var rows = (an.insights || []);
    /* 동작·드릴 카드 — 실제로 그려지는 것만 목록에 담습니다(제목 숫자와 같은 곳에서 셈).
     * guide 는 그 카드를 켠 판단 결과(why·level)로, 오늘 선택과 맞닿은 카드를 앞에 세우는 데 씁니다. */
    var cards = [];
    function addCard(name, html, guide) { if (html) cards.push({ name: name, html: html, guide: guide || null }); }
    addCard('하체 드릴 쉼', pauseBlock(an && an.pause), an && an.pause);
    addCard('스매시 타점', smashPointBlock(an && an.smashPoint), an && an.smashPoint);
    addCard('착지 발끝', landingBlock(an && an.landing), an && an.landing);
    /* 스플릿 스텝 — 2026-12-13 18:00 점검: '반대발 0.3초 밀기(약 8분)'와 '스플릿 타이밍(약 7분)'이
     *  카드 두 장·드릴 두 개로 나란해 어느 것을 해야 할지 혼동됐습니다.
     *  두 카드가 같이 켜지는 날은 한 장으로 합치고, 실전 드릴은 하나만 남깁니다. */
    var push = an && an.pushOff;
    var split = an && an.splitStep;
    var bothSplit = !!(push && push.on && !push.paused && split && split.on && !split.paused);
    /* 자리는 예전 '반대발 0.3초 밀기' 카드 자리(착지 → 첫발 순서)입니다 */
    if (bothSplit) addCard('스플릿 스텝', splitStepBlock(split, push), split);
    else addCard('스플릿 스텝', pushOffBlock(push), push);
    addCard('리시브 첫발', serveReturnBlock(an && an.serveReturn), an && an.serveReturn);
    addCard('기만', deceptionBlock(an && an.deception), an && an.deception);
    addCard('백핸드', backhandBlock(an && an.backhand), an && an.backhand);
    if (!bothSplit) addCard('스플릿 타이밍', splitStepBlock(split), split);
    /* 전위 런지 착지 — bm-v1.184.0 카드. 스플릿 카드 바로 뒤(마지막 스플릿 카드 다음)에 그대로 둡니다 */
    addCard('런지 착지', lungeBlock(an && an.lunge), an && an.lunge);
    /* 랠리-휴식 1:2 인터벌 페이스 — bm-v1.194.0 카드. 런지 착지 바로 뒤 */
    addCard('인터벌 페이스', intervalBlock(an && an.interval), an && an.interval);
    /* 복귀 위치 · 로테이션 / 네트 헤어핀 · 그립 전환 — bm-v1.197.0 카드. 인터벌 페이스 바로 뒤 */
    addCard('복귀·로테이션', rotationBlock(an && an.recoveryRotation), an && an.recoveryRotation);
    addCard('네트 그립', netGripBlock(an && an.netGrip), an && an.netGrip);
    /* 드라이브·백핸드 전환 / 백핸드 엘보·어깨 보호 — bm-v1.200.0 카드. 네트 그립 바로 뒤 */
    addCard('드라이브·백핸드', driveBackhandBlock(an && an.driveBackhand), an && an.driveBackhand);
    addCard('백핸드 엘보', backhandElbowBlock(an && an.backhandElbow), an && an.backhandElbow);
    /* 서브·3구 주도권 / 발목 염좌 예방·균형 훈련 — bm-v1.203.0 카드. 백핸드 엘보 바로 뒤 */
    addCard('서브·3구 주도권', serveThirdShotBlock(an && an.serveThirdShot), an && an.serveThirdShot);
    addCard('발목 균형', ankleBalanceBlock(an && an.ankleBalance), an && an.ankleBalance);
    /* 드롭·클리어 위장 / 무릎 슬개건 · 착지 부하 관리 — bm-v1.205.0 카드. 발목 균형 바로 뒤 */
    addCard('드롭·클리어 위장', dropClearDisguiseBlock(an && an.dropClearDisguise), an && an.dropClearDisguise);
    addCard('무릎 슬개건', kneePatellarBlock(an && an.kneePatellar), an && an.kneePatellar);
    /* 스매시 수비 · 블로킹 & 리프트 / 고관절 · 내전근 런지 보호 — bm-v1.210.0 카드. 무릎 슬개건 바로 뒤 */
    addCard('스매시 수비', smashDefenseBlock(an && an.smashDefense), an && an.smashDefense);
    addCard('고관절·내전근', hipGroinBlock(an && an.hipGroinAdductor), an && an.hipGroinAdductor);
    /* 햄스트링 보호 · 노르딕 편심 / 서브 리시브 · 4구 압박 & 전환점 — bm-v1.215.0 카드. 고관절·내전근 바로 뒤 */
    addCard('햄스트링 보호', hamstringNordicBlock(an && an.hamstringNordic), an && an.hamstringNordic);
    addCard('서브 리시브', serveReturnPressBlock(an && an.serveReturnPress), an && an.serveReturnPress);
    /* 팔꿈치 외측 보호 · 테니스 엘보 & 전완 신장성 강화 / 네트 헤어핀 · 리프트 전환 & 전위 압박 — bm-v1.219.0 카드. 서브 리시브 바로 뒤 */
    addCard('팔꿈치 외측', elbowLateralBlock(an && an.elbowLateral), an && an.elbowLateral);
    addCard('네트 플레이', netPlayTransitionBlock(an && an.netPlayTransition), an && an.netPlayTransition);
    /* 손목·TFCC 보호 / 드롭샷·리버스 슬라이스 위장 — bm-v1.225.0 카드. 네트 플레이 바로 뒤 */
    addCard('손목·TFCC', wristTfccBlock(an && an.wristTfcc), an && an.wristTfcc);
    addCard('드롭샷 위장', dropShotDisguiseBlock(an && an.dropShotDisguise), an && an.dropShotDisguise);
    /* 발바닥·족저근막 보호 / 복식 로테이션 전환 — bm-v1.228.0 카드. 드롭샷 위장 바로 뒤 */
    addCard('족저근막', plantarFasciaBlock(an && an.plantarFascia), an && an.plantarFascia);
    addCard('복식 로테이션', doublesRotationBlock(an && an.doublesRotation), an && an.doublesRotation);
    /* 허리·요추 과부하 보호·코어 안정화 / 상대 시선·타구음 예측 — bm-v1.230.0 카드. 복식 로테이션 바로 뒤 */
    addCard('허리·코어', lumbarCoreBlock(an && an.lumbarCore), an && an.lumbarCore);
    addCard('시선·타구음 예측', gazeAnticipationBlock(an && an.gazeAnticipation), an && an.gazeAnticipation);

    /* 2026-12-18 18:00 점검(팔꿈치 통증 날 두 카드가 맨 아래) → 2026-12-20 18:00 점검에서
     * 오늘 통증 카드(why[0]이 '오늘 …')가 있는 날은 오늘 고른 약점 이름이 제목인 카드까지 함께 앞으로 올립니다.
     * 무릎 + 드롭·클리어처럼 오늘 고른 코칭(무릎 슬개건·드롭·클리어 위장)이 지난 기록 카드 뒤 맨 끝
     * (10~11번째)에 묻혔습니다.
     * 2026-12-21 18:00 점검 — 오늘 통증이 없는 날에도 오늘 고른 약점(예: 수비 → 스매시 수비 · 블로킹 & 리프트)이
     * 동작·드릴 점검 맨 아래(14번째)에 묻혔습니다. 오늘 약점 이름이 제목인 카드는 통증 유무와 상관없이 앞으로 올립니다.
     *   순서: 하체 드릴 쉼 → 오늘 통증이 첫 이유인 안전 카드(무릎 슬개건·백핸드 엘보 …)
     *        → 오늘 고른 약점 이름이 제목인 카드(스매시 수비·드롭·클리어 위장·드라이브·백핸드 …) → 나머지(원래 순서) */
    var todayWeak = (an && an.todayWeak) || [];
    function whyTodayPain(c) {
      var why = (c && c.guide && c.guide.why) || [];
      return why.length > 0 && String(why[0]).indexOf('오늘 ') === 0;
    }
    function todayWeakCard(c) {
      var g = (c && c.guide) || {};
      var why = (g.why || []).map(String);
      var title = String(c.name || '') + ' ' + String(g.title || '');
      return todayWeak.some(function (t) { return t && title.indexOf(t) >= 0; }) &&
        why.some(function (w) { return todayWeak.some(function (t) { return t && w.indexOf(t) >= 0 && w.indexOf('약점') >= 0; }); });
    }
    /* 2026-12-26 06:00 점검 — 메모 키워드로 매칭된 신규 AI 카드(발바닥·족저근막 보호, 복식 로테이션)는
     * '자세히 보기' 목록 상단에 서게 합니다. 오늘 통증 안전 카드(1) 바로 뒤, 오늘 고른 약점 카드보다 앞(2). */
    function noteGuardCard(c) {
      if (!c || (c.name !== '족저근막' && c.name !== '복식 로테이션')) return false;
      var g = c.guide || {};
      if (!g.on || g.level === 'prevent' || g.level === 'base') return false;
      return (g.why || []).some(function (w) { return String(w).indexOf('메모 ') === 0; });
    }
    function frontRank(c) {
      if (c.name === '하체 드릴 쉼') return 0;
      if (whyTodayPain(c)) return 1;
      if (noteGuardCard(c)) return 2;
      return 3; /* 오늘 고른 약점 카드 */
    }
    if (cards.length && (cards.some(function (c) { return whyTodayPain(c) || todayWeakCard(c); }) ||
        cards.some(function (c) { return noteGuardCard(c); }))) {
      var frontCards = [], restCards = [];
      cards.forEach(function (c) {
        if (c.name === '하체 드릴 쉼' || whyTodayPain(c) || todayWeakCard(c) || noteGuardCard(c)) frontCards.push(c);
        else restCards.push(c);
      });
      /* 오늘 약점 이름이 제목인 카드가 여러 장이면 오늘 약점을 더 많이 담은 제목(드롭·클리어 위장)을 먼저 */
      function weakTitleHits(c) {
        var g = (c && c.guide) || {};
        var title = String(c.name || '') + ' ' + String(g.title || '');
        var n = 0;
        todayWeak.forEach(function (t) { if (t && title.indexOf(t) >= 0) n++; });
        return n;
      }
      frontCards.sort(function (a, b) {
        var ra = frontRank(a), rb = frontRank(b);
        if (ra !== rb) return ra - rb;
        if (ra === 3) return weakTitleHits(b) - weakTitleHits(a);
        return 0;
      });
      cards = frontCards.concat(restCards);
    }

    /* 제목 한 줄 — 지금 접힌 화면과 같은 재료로 셈.
     * 2026-12-20 18:00 점검 — 카드가 많으면 이름을 11개까지 줄줄이 붙이지 않고 앞 3개 + '외 N개'로 줄입니다. */
    var bits = [];
    if (rows.length) bits.push('진단 ' + rows.length);
    if (cards.length) {
      bits.push('동작·드릴 ' + cards.length);
      var topNames = cards.slice(0, 3).map(function (c) { return c.name; }).join(' · ');
      bits.push(topNames + (cards.length > 3 ? ' 외 ' + (cards.length - 3) + '개' : ''));
    }
    if (!bits.length) bits.push('오늘 기록');

    var body = '';
    body += rows.length ? '<ul class="insights">' + rows.map(insightRow).join('') + '</ul>' : '';
    if (cards.length) {
      body += '<h3 class="sec-title" data-diag-cards>' + UI.icon('check') + '동작·드릴 점검 ' + cards.length + '개</h3>';
    }
    body += cards.map(function (c) { return c.html; }).join('');
    body += ((an.risk || []).length
        ? '<div class="care__col mt8"><h4>점검</h4>' + bulletList(an.risk.map(function (r) { return r.text; })) + '</div>' : '');
    body += (an.flow && an.flow.count && an.flow.tips && an.flow.tips.length
        ? '<h3 class="sec-title">' + UI.icon('chart') + '경기 흐름 · ' + U.esc(an.flow.mode + '점제') + '</h3>' +
          '<div class="planbox"><p class="planbox__t">' + U.esc(flowLine(an.flow)) + '</p>' +
          bulletList(an.flow.tips) + '</div>' : '');
    body += (an.load && an.load.zone
        ? '<h3 class="sec-title">' + UI.icon('clock') + '부하 점검</h3>' +
          '<div class="planbox"><p class="planbox__t">' + U.esc(loadLine(an.load)) + '</p>' +
          (an.load.zone === 'missing'
            ? '<p class="planbox__v">운동 시간(분)을 적으면 최근 7일 부하를 직전 4주 평균과 비교해 계산해 드려요. 지금은 운동 시간이 비어 있어 부하를 계산하지 않았어요.</p>'
            : '<p class="planbox__v">운동 시간 × 강도로 계산한 내부 부하예요. 직전 4주 평균과 비교합니다.</p>') +
          bulletList(an.load.tips) + '</div>' : '');
    body += (an.rhythm && an.rhythm.on
        ? '<div class="planbox mt8"><p class="planbox__t">주간 부하 리듬 · 단조로움</p>' +
          '<p class="planbox__v">' + U.esc(an.rhythm.text) + '</p>' +
          '<p class="planbox__v">세게 친 날과 쉬는 날이 얼마큼 번갈아 있는지 보는 값이에요. 진단이 아니라 쉬는 날을 넣었는지 보는 참고값입니다.</p>' +
          bulletList(an.rhythm.tips) +
          '<p class="planbox__src">' + U.esc(an.rhythm.sourceShort) + '</p></div>' : '');
    body += (drills.some(function (d) { return d.point; })
        ? '<div class="care__col mt8"><h4>드릴 포인트</h4>' + bulletList(drills.filter(function (d) {
            return d.point;
          }).map(function (d) { return d.name + ' — ' + d.point; })) + '</div>' : '');
    if (partners && partners.length) {
      body += '<div class="care__col mt8" data-partner-lines><h4>파트너별 승률</h4><ul class="ptnlist">' +
        partners.map(function (p) { return partnerRow(p, false); }).join('') + '</ul></div>';
      bits.push('파트너 승률');
    }
    return '<details class="fold fold--ai" data-fold="ai-detail">' +
      '<summary class="fold__sum"><span>자세히 보기 <small>' + U.esc(bits.join(' · ')) + '</small></span>' +
      UI.icon('arrow', 'fold__car') + '</summary>' +
      '<div class="fold__body">' + body + '</div></details>';
  }

  /* 다리 통증 날 — 하체 드릴 쉼 한 장 (2026-12-11 18:00 점검)
   *  · 위 '추천 드릴'은 상체·스트레칭·회복으로 바뀌어 있는데, 아래 상세 카드에
   *    3단계 착지 교정(8개×2세트)·스플릿 스텝·리시브 첫발(10개×3세트)이 그대로 펼쳐져
   *    통증 부위와 부딪혔습니다.
   *  · 카드마다 '쉬어요'를 세 번 쓰지 않고, 이 한 장에서 무엇을 왜 쉬고
   *    언제 어떻게 다시 넣는지를 한 번에 알려 줍니다. */
  function pauseBlock(p) {
    if (!p || !p.on) return '';
    var areas = (p.areas || []).join('·');
    var cards = (p.cards || []).join(' · ');
    return '<div class="planbox mt8" data-pause="leg">' +
      '<p class="planbox__t">오늘은 하체 드릴을 쉬어요</p>' +
      '<p class="planbox__v">' + U.esc(areas) + ' 통증이 있어 오늘은 ' + U.esc(cards) + ' 드릴을 넣지 않아요. ' +
        '위 추천 드릴처럼 다리를 쓰지 않는 상체 스트록·통증 부위 스트레칭·냉온 찜질로 회복하세요.</p>' +
      (p.landing
        ? '<p class="planbox__v">통증이 3/10 이하로 내려오면 ① 제자리 착지 → ② 낮은 토스 착지 → ③ 실전 연결 순서로 한 단계씩 다시 넣으세요.</p>'
        : '<p class="planbox__v">통증이 가라앉으면 한 가지씩만 다시 넣고, 다음 날 아침에 그 부위가 어떤지 먼저 보세요.</p>') +
      '</div>';
  }

  /* 근거 기반 예방 워밍업 + 종목별 부하 기준 — 한 접기, 짧은 4줄 안으로 */
  function preventFold(an) {
    var pv = an && an.prevent;
    var lg = an && an.loadGuide;
    var cool = an && an.cool;
    var coolHtml = coolBlock(cool);
    /* 워밍업 항목이 없는 경우에도 쿨다운만 따로 보여 줍니다 */
    if (!pv || !pv.items || !pv.items.length) {
      return coolHtml
        ? '<details class="fold fold--ai" data-fold="prevent"><summary class="fold__sum"><span>부상 예방 · 종목 부하' +
          ' <small>마무리 ' + U.esc(cool.label) + '</small></span><i class="fold__val">쿨다운</i>' +
          UI.icon('arrow', 'fold__car') + '</summary><div class="fold__body">' + coolHtml + '</div></details>'
        : '';
    }
    var areas = (pv.areas && pv.areas.length ? pv.areas.join('·') : '전신');
    var items = pv.items.map(function (it, i) {
      return '<li class="warm"><span class="warm__text"><b>' + U.esc(it.name) + '</b> — ' + U.esc(it.how) + '</span>' +
        timerWidget('warm:' + i, it.name) + '</li>';
    }).join('');
    return '<details class="fold fold--ai" data-fold="prevent">' +
      '<summary class="fold__sum"><span>부상 예방 · 종목 부하 <small>코트 전 ' + U.esc(pv.label) + ' · ' + U.esc(areas) +
      (coolHtml ? ' · 마무리 ' + U.esc(cool.label) : '') + '</small></span>' +
      '<i class="fold__val">' + pv.items.length + '가지</i>' + UI.icon('arrow', 'fold__car') + '</summary>' +
      '<div class="fold__body">' +
      '<div class="planbox"><p class="planbox__t">' + U.esc(pv.title) + ' · ' + U.esc(pv.label) + '</p>' +
      '<ul class="bullets">' + items + '</ul>' +
      '<p class="planbox__v">' + U.esc(pv.reason) + '</p>' +
      '<p class="planbox__v">근거 · ' + U.esc(pv.sourceShort || pv.source) + '</p></div>' +
      (lg
        ? '<div class="planbox mt8"><p class="planbox__t">' + U.esc(lg.discipline) + ' · 랠리 ' + U.esc(lg.rally) + '</p>' +
          '<p class="planbox__v">' + U.esc(lg.workRest) + '</p>' +
          '<p class="planbox__v">' + U.esc(lg.drill + ' · ' + lg.reps) + '</p>' +
          '<p class="planbox__v">' + U.esc(lg.heart + ' · ' + lg.steps) + '</p>' +
          bulletList(lg.tips) +
          '<p class="planbox__v">' + U.esc(lg.levelNote) + '</p>' +
          '<p class="planbox__v">근거 · ' + U.esc(lg.sourceShort || lg.source) + '</p></div>'
        : '') +
      coolHtml +
      '</div></details>';
  }

  /* 운동 후 5분 종아리·아킬레스 쿨다운 (bm-v1.91.0)
   *   발목·종아리·아킬레스 통증이 있거나, 60분 이상·강도 8 이상으로 친 날에만 나옵니다.
   *   코트 전 워밍업과 같은 '부상 예방' 접기 안에 두어 — 준비 → 마무리 순서로 읽힙니다.
   *   (새 접기를 하나 더 만들지 않아 첫 화면 접기 수는 그대로입니다.) */
  function coolBlock(c) {
    if (!c || !c.on) return '';
    var items = (c.items || []).map(function (it, i) {
      return '<li class="warm"><span class="warm__text"><b>' + U.esc(it.name) + '</b> — ' + U.esc(it.how) + '</span>' +
        timerWidget('cool:' + i, it.name) + '</li>';
    }).join('');
    return '<div class="planbox mt8" data-cool="' + U.esc(c.level) + '">' +
      '<p class="planbox__t">' + U.esc(c.title) + ' · ' + U.esc(c.label) + '</p>' +
      '<p class="planbox__v">' + U.esc(c.reason) + '</p>' +
      (items ? '<ul class="bullets">' + items + '</ul>' : '') +
      (c.advice ? '<p class="planbox__t mt8">오늘 강도</p><p class="planbox__v">' + U.esc(c.advice) + '</p>' : '') +
      (c.note ? '<p class="planbox__v">' + U.esc(c.note) + '</p>' : '') +
      '<p class="planbox__src">' + U.esc(c.sourceShort || c.source) + '</p></div>';
  }

  /* 스매시가 뜨거나 네트에 걸리는 날 — 타점 → 다리 점프 힘 2단계 점검 (bm-v1.144.0)
   *   새 접기를 만들지 않고 '자세히 보기' 안, 진단 목록 바로 아래에 붙입니다.
   *   2026-12-06 06시 점검 — 겉면에 이유 3문장 + 점검 2개 전문 + 드릴 3개가 통째로 펼쳐져 있어
   *   스크롤이 길고, 위 진단 줄·추천 드릴 1번과 같은 말이 겹쳤습니다.
   *   → 코트에서 바로 쓸 '오늘 이렇게' 한 줄만 남기고, 점검 순서·드릴·근거는 한 접기에 담습니다. */
  /* '오늘 이렇게 — 오늘은 …'처럼 같은 말이 붙지 않게 앞의 '오늘은'만 덜어 냅니다 */
  function smashAdviceLine(text) {
    return String(text || '').replace(/^오늘은\s+/, '').replace(/^오늘\s+/, '');
  }

  function smashPointBlock(s) {
    if (!s || !s.on) return '';
    var items = (s.items || []).map(function (it) {
      return '<li><b>' + U.esc(it.name) + '</b> — ' + U.esc(it.how) + '</li>';
    }).join('');
    var drills = (s.drills || []).map(function (d) {
      return '<li><b>' + U.esc(d.name) + '</b> · ' + U.esc(d.sets) + ' — ' + U.esc(d.how) + '</li>';
    }).join('');
    var nDrill = (s.drills || []).length;
    return '<div class="planbox mt8" data-smash-point="' + U.esc(s.level) + '">' +
      '<p class="planbox__t">' + U.esc(s.title) + ' · ' + U.esc(s.label) + '</p>' +
      (s.advice ? '<p class="planbox__v" data-smash-advice>오늘 이렇게 — ' + U.esc(smashAdviceLine(s.advice)) + '</p>' : '') +
      '<details class="fold fold--smash" data-fold="smash-point">' +
      '<summary class="fold__sum"><span>코트에서 이 순서로 점검 <small>① 타점 → ② 점프 힘' +
      (nDrill ? ' · 드릴 ' + nDrill + '개' : '') + '</small></span>' +
      UI.icon('arrow', 'fold__car') + '</summary>' +
      '<div class="fold__body">' +
      (items ? '<ul class="bullets">' + items + '</ul>' : '') +
      (drills ? '<p class="planbox__t mt8">타점 되찾기 드릴</p><ul class="bullets">' + drills + '</ul>' : '') +
      (s.reason ? '<p class="planbox__v mt8">왜 이 순서인가 — ' + U.esc(s.reason) + '</p>' : '') +
      (s.note ? '<p class="planbox__v">' + U.esc(s.note) + '</p>' : '') +
      '<p class="planbox__src">' + U.esc(s.sourceShort || s.source) + '</p></div></details></div>';
  }

  /* 관절 보호 체크 — 어깨·무릎/발목을 쉬운 코트 말투로 점검하는 접기
   * 제목·설명은 일상어, 논문 수치는 맨 아래 작은 '참고 논문' 한 줄에만 */
  function guardBlock(b) {
    var thresholds = (b.thresholds || []).map(function (t) {
      return '<li>' + U.esc(t) + '</li>';
    }).join('');
    var checks = (b.checks || []).map(function (c) {
      return '<li><b>' + U.esc(c.name) + '</b> — ' + U.esc(c.how) + '</li>';
    }).join('');
    var guides = (b.guides || []).map(function (c) {
      return '<li><b>' + U.esc(c.name) + '</b> — ' + U.esc(c.how) + '</li>';
    }).join('');
    return '<div class="planbox mt8"><p class="planbox__t">' + U.esc(b.title) + '</p>' +
      '<p class="planbox__v">' + U.esc(b.reason) + '</p>' +
      (b.window ? '<p class="planbox__v">' + U.esc(b.window) + '</p>' : '') +
      /* 어깨 브레이크 — 왜 이 두 동작인지 한 단락 + 내 급수에 맞춘 세트 (bm-v1.115.0) */
      (b.brakeWhy
        ? '<p class="planbox__t mt8">' + U.esc(b.brakeTitle || '어깨 브레이크') + '</p>' +
          '<p class="planbox__v">' + U.esc(b.brakeWhy) + '</p>' +
          (b.levelLine ? '<p class="planbox__v">' + U.esc(b.levelLine) + '</p>' : '')
        : '') +
      /* 오늘 어깨 브레이크 — 통증·메모·머리 위 샷·강도/시간에 켜지는 그날 세 동작 (bm-v1.143.0) */
      (b.brakeToday && b.brakeToday.on ? brakeTodayBlock(b.brakeToday) : '') +
      '<p class="planbox__t mt8">' + U.esc(b.thresholdTitle || '기준') + '</p><ul class="bullets">' + thresholds + '</ul>' +
      '<p class="planbox__t mt8">' + U.esc(b.checkTitle || '자가 체크') + '</p><ul class="bullets">' + checks + '</ul>' +
      '<p class="planbox__t mt8">' + U.esc(b.guideTitle || '오늘 할 것') + '</p><ul class="bullets">' + guides + '</ul>' +
      '<p class="planbox__src">' + U.esc(b.sourceShort || b.source) + '</p></div>';
  }

  /* 선수 7대 훈련 밸런스 — 지난 2주에 안 한 항목만 1~2개로 (bm-v1.49.0)
   * 숫자는 작게, 이유와 '이번 주에 하나만 더'를 쉬운 말로 */
  function balanceFold(an) {
    var b = an && an.balance;
    if (!b || !b.on) return '';
    var rows = (b.counts || []).map(function (c) {
      return '<li><b>' + U.esc(c.name) + '</b> ' + (c.n ? c.n + '번' : '아직 없음') +
        (c.last ? ' · 마지막 ' + U.esc(String(c.last).slice(5).replace('-', '.')) : '') + '</li>';
    }).join('');
    var adds = (b.add || []).map(function (a) {
      return '<li><b>' + U.esc(a.name) + '</b> — ' + U.esc(a.how) + '<br>' + U.esc(a.why) + '</li>';
    }).join('');
    return '<details class="fold fold--ai" data-fold="balance">' +
      '<summary class="fold__sum"><span>선수 7대 훈련 균형 <small>지난 ' + b.windowDays + '일 · ' + b.sessions + '번 기록</small></span>' +
      '<i class="fold__val">' + U.esc(b.label) + '</i>' + UI.icon('arrow', 'fold__car') + '</summary>' +
      '<div class="fold__body">' +
      '<div class="planbox"><p class="planbox__t">' + U.esc(b.text) + '</p>' +
      '<p class="planbox__v">' + U.esc(b.pattern) + '</p>' +
      '<ul class="bullets">' + rows + '</ul></div>' +
      (adds
        ? '<div class="planbox mt8"><p class="planbox__t">이번 주에 하나만 더</p><ul class="bullets">' + adds + '</ul></div>'
        : '') +
      '<p class="planbox__v">7가지 전부 하는 게 목표가 아니에요. 지금 비어 있는 곳 하나만 채워도 다음 주 몸이 달라집니다.</p>' +
      '<p class="planbox__src">' + U.esc(b.sourceShort) + '</p>' +
      '</div></details>';
  }

  /* 시합 당일 준비 (bm-v1.70.0 → bm-v1.103.0)
   *   시합 직전 3단계(가볍게 조깅 → 스트레칭으로 관절 풀기 → 코트에서 시합),
   *   복식 수비 → 공격 전환(세게 한 번 밀어낸 뒤 코스 틀기·짧게 놓기),
   *   수비 타이밍, 강한 스매시는 낮게·뒤로 끌어 받기, 체력 떨어질 때의 템포 정리를 한 접기에 담습니다.
   *   (새 접기를 더 만들면 저장 뒤 접힘 메뉴가 다시 길어져서, 시합 운영 블록으로 묶었습니다.) */
  function matchFold(an) {
    var m = an && an.match;
    if (!m || !m.steps || !m.steps.length) return '';
    var steps = m.steps.map(function (s) {
      return '<li><b>' + U.esc(s.name) + '</b>' +
        (s.min > 0 ? ' (' + s.min + '분)' : '') + ' — ' + U.esc(s.how) + '</li>';
    }).join('');
    var sw = m.switchBlock;
    var swSteps = (sw && sw.steps && sw.steps.length)
      ? '<ul class="bullets">' + sw.steps.map(function (s) {
        return '<li><b>' + U.esc(s.name) + '</b> — ' + U.esc(s.how) + '</li>';
      }).join('') + '</ul>'
      : '';
    var df = m.defenseBlock;
    var dfSteps = (df && df.steps && df.steps.length)
      ? '<ul class="bullets">' + df.steps.map(function (s) {
        return '<li><b>' + U.esc(s.name) + '</b> — ' + U.esc(s.how) + '</li>';
      }).join('') + '</ul>'
      : '';
    /* 강한 스매시 수비 (bm-v1.103.0) — 낮게 · 뒤로 끌어 흡수 · 높게 넘기기 */
    var hv = m.heavyBlock;
    var hvSteps = (hv && hv.steps && hv.steps.length)
      ? '<ul class="bullets">' + hv.steps.map(function (s) {
        return '<li><b>' + U.esc(s.name) + '</b> — ' + U.esc(s.how) + '</li>';
      }).join('') + '</ul>'
      : '';
    /* 체력 저하 시 템포 정리 (bm-v1.103.0) — 점 사이 시간 벌기 · 숨 정리 · 낮은 템포 */
    var tp = m.tempoBlock;
    var tpSteps = (tp && tp.steps && tp.steps.length)
      ? '<ul class="bullets">' + tp.steps.map(function (s) {
        return '<li><b>' + U.esc(s.name) + '</b> — ' + U.esc(s.how) + '</li>';
      }).join('') + '</ul>'
      : '';
    return '<details class="fold fold--ai" data-fold="match">' +
      '<summary class="fold__sum"><span>' + U.esc(m.title) + ' <small>조깅 → 스트레칭 → 코트</small></span>' +
      '<i class="fold__val">' + m.steps.length + '단계</i>' + UI.icon('arrow', 'fold__car') + '</summary>' +
      '<div class="fold__body">' +
      '<p class="planbox__v">' + U.esc(m.note) + '</p>' +
      '<div class="planbox mt8"><p class="planbox__t">시합 직전 워밍업</p>' +
      '<p class="planbox__v">' + U.esc(m.order) + '</p>' +
      '<ul class="bullets">' + steps + '</ul></div>' +
      (sw
        ? '<div class="planbox mt8"><p class="planbox__t">' + U.esc(sw.title) + '</p>' +
          '<p class="planbox__v">' + U.esc(sw.note) + '</p>' + swSteps +
          (sw.partner ? '<p class="planbox__v">' + U.esc(sw.partner) + '</p>' : '') + '</div>'
        : '') +
      (df
        ? '<div class="planbox mt8"><p class="planbox__t">' + U.esc(df.title) + '</p>' +
          '<p class="planbox__v">' + U.esc(df.note) + '</p>' + dfSteps + '</div>'
        : '') +
      (hv && hvSteps
        ? '<div class="planbox mt8" data-heavy-smash="1"><p class="planbox__t">' + U.esc(hv.title) + '</p>' +
          '<p class="planbox__v">' + U.esc(hv.note) + '</p>' + hvSteps +
          (hv.drill ? '<p class="planbox__v">연습은 이렇게 — ' + U.esc(hv.drill) + '</p>' : '') +
          '<p class="planbox__src">' + U.esc(hv.source || '') + '</p></div>'
        : '') +
      (tp && tpSteps
        ? '<div class="planbox mt8" data-tempo="1"><p class="planbox__t">' + U.esc(tp.title) + '</p>' +
          '<p class="planbox__v">' + U.esc(tp.note) + '</p>' + tpSteps +
          '<p class="planbox__src">' + U.esc(tp.source || '') + '</p></div>'
        : '') +
      '<p class="planbox__src">' + U.esc(m.source) + '</p>' +
      '</div></details>';
  }

  /* ---------- bm-v1.135.0 — 통증·회복 우선 날의 접힘 정리 ----------
   * 무릎·발목 통증으로 상체·스트레칭·회복 드릴만 추천한 날에도 기술 드릴 · 선수 루틴 ·
   * 이번 주 플랜 · 급수 플랜까지 8줄이 나란히 붙어 무엇부터 볼지 알기 어려웠습니다
   * (2026-12-03 18시 점검). 그런 날은 '자세히 보기 · 관절 보호 체크 · 맞춤 처방' 세 줄만
   * 남기고, 나머지는 '더 보기' 한 접기 안에 조용히 모아 둡니다. */
  function recoveryModeOf(an) {
    var mode = an && an.drills && an.drills.mode;
    return mode === 'pain' || mode === 'rest';
  }

  function moreFold(map) {
    var inner = '', labels = [];
    (map || []).forEach(function (pair) {
      if (!pair || !pair[0]) return;
      inner += pair[0];
      if (pair[1]) labels.push(pair[1]);
    });
    if (!inner) return '';
    return '<details class="fold fold--ai fold--more" data-fold="more">' +
      '<summary class="fold__sum"><span>더 보기 <small>' + U.esc(labels.join(' · ')) + '</small></span>' +
      '<i class="fold__val">' + labels.length + '가지</i>' + UI.icon('arrow', 'fold__car') + '</summary>' +
      '<div class="fold__body fold__body--nested">' + inner + '</div></details>';
  }

  function weekFold(an) {
    return '<details class="fold fold--ai" data-fold="week">' +
      '<summary class="fold__sum"><span>이번 주 루틴 <small>다음 훈련 · 실전</small></span>' +
      '<i class="fold__val">' + an.week.length + '회차</i>' + UI.icon('arrow', 'fold__car') + '</summary>' +
      '<div class="fold__body"><div class="week">' + an.week.map(function (w) {
        return '<div class="week__row"><span class="week__day">' + U.esc(w.day) + '</span>' +
          '<span class="week__focus">' + U.esc(w.focus) + '</span><span class="week__menu">' + U.esc(w.menu) + '</span></div>';
      }).join('') + '</div></div></details>';
  }

  function careFold(an) {
    return '<details class="fold fold--ai" data-fold="care">' +
      '<summary class="fold__sum"><span>맞춤 처방 <small>웜업 · 회복 · 스트레칭</small></span>' + UI.icon('arrow', 'fold__car') + '</summary>' +
      '<div class="fold__body"><div class="care">' +
      (an.care.warmup && an.care.warmup.length
        ? '<div class="care__col"><h4>웜업</h4>' + bulletList(an.care.warmup) + '</div>' : '') +
      '<div class="care__col"><h4>회복</h4>' + bulletList(an.care.rehab) + '</div>' +
      '<div class="care__col"><h4>스트레칭</h4>' + bulletList(an.care.stretch) + '</div>' +
      '<div class="care__col"><h4>마음</h4>' + bulletList(an.care.mental) + '</div>' +
      '</div></div></details>';
  }

  function extraFold(gp, pb, nested) {
    if (!(gp || (pb && pb.tips && pb.tips.length))) return '';
    return '<details class="fold fold--ai" data-fold="extra">' +
      '<summary class="fold__sum"><span>' +
        (nested ? '급수 플랜 <small>전술 노트</small>' : '더 보기 <small>급수 플랜 · 전술 노트</small>') + '</span>' +
      UI.icon('arrow', 'fold__car') + '</summary>' +
      '<div class="fold__body">' +
      (gp ? '<div class="planbox"><p class="planbox__t">' + U.esc(gp.grade) + ' 플랜 · ' + U.esc(gp.focus) + '</p>' +
        '<p class="planbox__v">' + U.esc(gp.volume) + '</p>' + bulletList(gp.rules) + '</div>' : '') +
      (pb && pb.tips && pb.tips.length
        ? '<div class="care__col mt8"><h4>전술 노트 · ' + U.esc(pb.discipline) + '</h4>' + bulletList(pb.tips) + '</div>' : '') +
      '</div></details>';
  }

  /* 심화 · 선수 루틴 묶음 (bm-v1.72.0)
   * 저장 뒤 접힘 메뉴가 9개씩 이어지면 동호인은 무엇부터 봐야 할지 모릅니다(2026-11-25 06시 점검).
   * 선수 7대 훈련 균형 · 오프코트 · 실전 감각연습 · 시합 당일 준비는 이 한 접기 안에 묶습니다. */
  function proFold(an) {
    var parts = [];
    var bal = an && an.balance;
    if (bal && bal.on) parts.push('7대 훈련 균형');
    var oc = an && an.offcourt;
    if (oc && oc.days && oc.days.length) parts.push('오프코트');
    var sn = an && an.sense;
    if (sn && sn.court && sn.court.blocks && sn.court.blocks.length) parts.push('실전 감각연습');
    var mt = an && an.match;
    if (mt && mt.steps && mt.steps.length) parts.push('시합 준비');
    var inner = balanceFold(an) + offcourtFold(an) + senseFold(an) + matchFold(an);
    if (!inner) return '';
    return '<details class="fold fold--ai fold--pro" data-fold="pro">' +
      '<summary class="fold__sum"><span>심화 · 선수 루틴 더 보기 <small>' + U.esc(parts.join(' · ')) + '</small></span>' +
      '<i class="fold__val">' + parts.length + '가지</i>' + UI.icon('arrow', 'fold__car') + '</summary>' +
      '<div class="fold__body">' + inner + '</div></details>';
  }

  /* 스매시·클리어 전완 회내 교정 (bm-v1.107.0)
   *   약점에 스매시·클리어가 있거나 통증에 팔꿈치·손목이 있으면 관절 보호 체크 안에 함께 펼쳐집니다.
   *   수치는 쉬운 말(초속 21m/34m · 1초에 2,430도)로만 쓰고, 정확한 출처는 맨 아래 한 줄에 담습니다. */
  function pronationBlock(p) {
    if (!p || !p.on) return '';
    var cue = (p.cue || []).map(function (c) { return '<li>' + U.esc(c) + '</li>'; }).join('');
    var drills = (p.drills || []).map(function (d) {
      return '<li><b>' + U.esc(d.name) + '</b> · ' + U.esc(d.sets) + ' — ' + U.esc(d.how) + '</li>';
    }).join('');
    return '<div class="planbox mt8" data-pronation="' + U.esc(p.level) + '">' +
      '<p class="planbox__t">' + U.esc(p.title) + ' · ' + U.esc(p.tierLabel) + '</p>' +
      '<p class="planbox__v">' + U.esc(p.reason) + '</p>' +
      (p.statLine ? '<p class="planbox__v">' + U.esc(p.statLine) + '</p>' : '') +
      (cue ? '<p class="planbox__t mt8">실천 포인트</p><ul class="bullets">' + cue + '</ul>' : '') +
      (drills ? '<p class="planbox__t mt8">오늘 할 교정 드릴</p><ul class="bullets">' + drills + '</ul>' : '') +
      (p.levelNote ? '<p class="planbox__v">' + U.esc(p.levelNote) + '</p>' : '') +
      '<p class="planbox__src">' + U.esc(p.sourceShort || p.source) + '</p></div>';
  }

  /* 오늘 어깨 브레이크 — 어깨 블록 안에 붙는 그날의 세 동작 (bm-v1.143.0)
   *   새 접기를 만들지 않고 관절 보호 카드 안에만 붙여, 첫 화면 접기 수는 그대로입니다. */
  function brakeTodayBlock(s) {
    if (!s || !s.on) return '';
    var items = (s.items || []).map(function (it) {
      return '<li><b>' + U.esc(it.name) + '</b> — ' + U.esc(it.how) + '</li>';
    }).join('');
    return '<div class="planbox mt8" data-shoulder-brake="' + U.esc(s.level) + '">' +
      '<p class="planbox__t">오늘 ' + U.esc(s.title) + ' · ' + U.esc(s.label) + '</p>' +
      '<p class="planbox__v">' + U.esc(s.reason) + '</p>' +
      (items ? '<ul class="bullets">' + items + '</ul>' : '') +
      (s.advice ? '<p class="planbox__t mt8">오늘 강도</p><p class="planbox__v">' + U.esc(s.advice) + '</p>' : '') +
      (s.note ? '<p class="planbox__v">' + U.esc(s.note) + '</p>' : '') +
      '<p class="planbox__src">' + U.esc(s.sourceShort || s.source) + '</p></div>';
  }

  /* 스플릿 스텝 반대발 밀기 (bm-v1.156.0)
   *   급수·약점(풋워크/수비/헤어핀/드롭)·무릎 통증에 따라 코치 포인트와 실전 드릴을 줍니다.
   *   '자세히 보기' 안, 스매시 타점 카드 바로 뒤에 붙어 기술 문제 → 출발 순서로 읽힙니다.
   *   겉면은 제목 + 오늘 한 줄, 코치 포인트·드릴·근거는 한 접기에 담습니다(스매시 카드와 같은 모양). */
  /* 점프 착지 발 각도 · 아킬레스건 보호 (bm-v1.171.0)
   *   점프/스매시 훈련·아킬레스건/발목/종아리 통증·스매시/풋워크 약점·메모(점프·착지·시저스)에 켜지고,
   *   '자세히 보기' 안 스매시 카드 바로 뒤(타점 → 착지 → 첫발)에 붙습니다.
   *   겉면은 제목 + 오늘 이렇게, 3단계 드릴·코치 포인트·근거는 한 접기(스매시 카드와 같은 모양).
   *   논문 수치(N/kg·p값·DOI)는 화면 본문에 없고 맨 아래 참고 논문 한 줄에만 둡니다. */
  function landingBlock(l) {
    if (!l || !l.on || l.paused) return '';
    var steps = (l.steps || []).map(function (s) {
      return '<li><b>' + U.esc(s.name) + '</b>' +
        (s.sets ? ' · ' + U.esc(s.sets) : '') + ' — ' + U.esc(s.how) + '</li>';
    }).join('');
    var cue = (l.cue || []).map(function (c) { return '<li>' + U.esc(c) + '</li>'; }).join('');
    return '<div class="planbox mt8" data-landing="' + U.esc(l.level) + '">' +
      '<p class="planbox__t">' + U.esc(l.title) + ' · ' + U.esc(l.label) + '</p>' +
      (l.advice ? '<p class="planbox__v" data-landing-advice>오늘 이렇게 — ' + U.esc(smashAdviceLine(l.advice)) + '</p>' : '') +
      '<details class="fold fold--smash" data-fold="landing">' +
      '<summary class="fold__sum"><span>3단계 착지 교정 <small>제자리 착지 → 토스 착지 → 실전 연결' +
      (steps ? ' · ' + (l.steps || []).length + '단계' : '') + '</small></span>' +
      UI.icon('arrow', 'fold__car') + '</summary>' +
      '<div class="fold__body">' +
      (l.reason ? '<p class="planbox__v">' + U.esc(l.reason) + '</p>' : '') +
      (steps ? '<p class="planbox__t mt8">' + U.esc(l.tierLabel || '') + ' 순서</p><ul class="bullets">' + steps + '</ul>' : '') +
      (l.line ? '<p class="planbox__v">' + U.esc(l.line) + '</p>' : '') +
      (cue ? '<p class="planbox__t mt8">코치 포인트</p><ul class="bullets">' + cue + '</ul>' : '') +
      (l.note ? '<p class="planbox__v mt8">' + U.esc(l.note) + '</p>' : '') +
      '<p class="planbox__src">' + U.esc(l.sourceShort || l.source) + '</p></div></details></div>';
  }

  function pushOffBlock(p) {
    if (!p || !p.on || p.paused) return '';
    var cue = (p.cue || []).map(function (c) { return '<li>' + U.esc(c) + '</li>'; }).join('');
    var drills = (p.drills || []).map(function (d) {
      return '<li><b>' + U.esc(d.name) + '</b> · ' + U.esc(d.sets) + ' — ' + U.esc(d.how) + '</li>';
    }).join('');
    var nDrill = (p.drills || []).length;
    return '<div class="planbox mt8" data-pushoff="' + U.esc(p.level) + '">' +
      '<p class="planbox__t">' + U.esc(p.title) + ' · ' + U.esc(p.label) + '</p>' +
      (p.advice ? '<p class="planbox__v" data-pushoff-advice>오늘 이렇게 — ' + U.esc(smashAdviceLine(p.advice)) + '</p>' : '') +
      '<details class="fold fold--smash" data-fold="pushoff">' +
      '<summary class="fold__sum"><span>코치 포인트 · 실전 드릴 <small>스플릿 → 반대발 밀기 → 첫발' +
      (nDrill ? ' · 드릴 ' + nDrill + '개' : '') + '</small></span>' +
      UI.icon('arrow', 'fold__car') + '</summary>' +
      '<div class="fold__body">' +
      (cue ? '<ul class="bullets">' + cue + '</ul>' : '') +
      (drills ? '<p class="planbox__t mt8">' + U.esc(p.tierLabel || '') + ' 드릴</p><ul class="bullets">' + drills + '</ul>' : '') +
      (p.reason ? '<p class="planbox__v mt8">왜 이렇게 — ' + U.esc(p.reason) + '</p>' : '') +
      (p.note ? '<p class="planbox__v">' + U.esc(p.note) + '</p>' : '') +
      '<p class="planbox__src">' + U.esc(p.sourceShort || p.source) + '</p></div></details></div>';
  }

  /* 몸통 코어 · 허리 보호 (bm-v1.156.0)
   *   허리 통증·후위/스매시 약점·센 날/긴 날에만 관절 보호 접기 안에 붙습니다.
   *   '허리를 뒤로 젖히는 스트레칭은 건너뛰기'를 목록보다 먼저 읽히게 두고,
   *   논문 수치는 맨 아래 '참고 논문' 한 줄에만 둡니다. */
  function trunkBlock(t) {
    if (!t || !t.on) return '';
    var items = (t.items || []).map(function (it) {
      return '<li><b>' + U.esc(it.name) + '</b> — ' + U.esc(it.how) + '</li>';
    }).join('');
    return '<div class="planbox mt8" data-trunk="' + U.esc(t.level) + '">' +
      '<p class="planbox__t">' + U.esc(t.title) + ' · ' + U.esc(t.label) + '</p>' +
      '<p class="planbox__v">' + U.esc(t.reason) + '</p>' +
      (items ? '<p class="planbox__t mt8">허리를 젖히지 말고 이렇게</p><ul class="bullets">' + items + '</ul>' : '') +
      (t.line ? '<p class="planbox__v">' + U.esc(t.line) + '</p>' : '') +
      (t.advice ? '<p class="planbox__t mt8">오늘 강도</p><p class="planbox__v">' + U.esc(t.advice) + '</p>' : '') +
      (t.note ? '<p class="planbox__v">' + U.esc(t.note) + '</p>' : '') +
      '<p class="planbox__src">' + U.esc(t.sourceShort || t.source) + '</p></div>';
  }

  /* 리시브 첫발 0.18초 (bm-v1.162.0)
   *   서브·리시브·드라이브 약점이나 최근 경기 흐름이 좋지 않은 날, '자세히 보기' 안에 붙습니다.
   *   겉면은 제목 + 오늘 한 줄, 코치 포인트·드릴·근거는 한 접기에 담습니다(스매시 카드와 같은 모양). */
  function serveReturnBlock(s) {
    if (!s || !s.on || s.paused) return '';
    var cue = (s.cue || []).map(function (c) { return '<li>' + U.esc(c) + '</li>'; }).join('');
    var drills = (s.drills || []).map(function (d) {
      return '<li><b>' + U.esc(d.name) + '</b> · ' + U.esc(d.sets) + ' — ' + U.esc(d.how) + '</li>';
    }).join('');
    var nDrill = (s.drills || []).length;
    return '<div class="planbox mt8" data-serve-return="' + U.esc(s.level) + '">' +
      '<p class="planbox__t">' + U.esc(s.title) + ' · ' + U.esc(s.label) + '</p>' +
      (s.advice ? '<p class="planbox__v" data-serve-advice>오늘 이렇게 — ' + U.esc(smashAdviceLine(s.advice)) + '</p>' : '') +
      '<details class="fold fold--smash" data-fold="serve-return">' +
      '<summary class="fold__sum"><span>코치 포인트 · 실전 드릴 <small>라켓 보기 → 첫 발 → 방향 읽기' +
      (nDrill ? ' · 드릴 ' + nDrill + '개' : '') + '</small></span>' +
      UI.icon('arrow', 'fold__car') + '</summary>' +
      '<div class="fold__body">' +
      (cue ? '<ul class="bullets">' + cue + '</ul>' : '') +
      (drills ? '<p class="planbox__t mt8">' + U.esc(s.tierLabel || '') + ' 드릴</p><ul class="bullets">' + drills + '</ul>' : '') +
      (s.reason ? '<p class="planbox__v mt8">왜 이렇게 — ' + U.esc(s.reason) + '</p>' : '') +
      (s.note ? '<p class="planbox__v">' + U.esc(s.note) + '</p>' : '') +
      '<p class="planbox__src">' + U.esc(s.sourceShort || s.source) + '</p></div></details></div>';
  }

  /* 같은 자세, 다른 타구 — 기만 읽기·쓰기 (bm-v1.169.0)
   *   드롭·클리어 약점이나 메모(기만·속임)에 켜지고, '자세히 보기' 안 리시브 카드 뒤에 붙습니다.
   *   겉면은 제목 + 오늘 한 줄, 코치 포인트·드릴·근거는 한 접기에 답습니다(스템시 카드와 같은 모양). */
  function deceptionBlock(d) {
    if (!d || !d.on) return '';
    var cue = (d.cue || []).map(function (c) { return '<li>' + U.esc(c) + '</li>'; }).join('');
    var drills = (d.drills || []).map(function (x) {
      return '<li><b>' + U.esc(x.name) + '</b> · ' + U.esc(x.sets) + ' — ' + U.esc(x.how) + '</li>';
    }).join('');
    var nDrill = (d.drills || []).length;
    return '<div class="planbox mt8" data-deception="' + U.esc(d.level) + '">' +
      '<p class="planbox__t">' + U.esc(d.title) + ' · ' + U.esc(d.label) + '</p>' +
      (d.advice ? '<p class="planbox__v" data-deception-advice>오늘 이렇게 — ' + U.esc(smashAdviceLine(d.advice)) + '</p>' : '') +
      '<details class="fold fold--smash" data-fold="deception">' +
      '<summary class="fold__sum"><span>코치 포인트 · 상대 보기 <small>같은 백스윙 → 라켓면 → 첫발' +
      (nDrill ? ' · 드릴 ' + nDrill + '개' : '') + '</small></span>' +
      UI.icon('arrow', 'fold__car') + '</summary>' +
      '<div class="fold__body">' +
      (cue ? '<ul class="bullets">' + cue + '</ul>' : '') +
      (drills ? '<p class="planbox__t mt8">' + U.esc(d.tierLabel || '') + ' 드릴</p><ul class="bullets">' + drills + '</ul>' : '') +
      (d.reason ? '<p class="planbox__v mt8">왜 이렇게 — ' + U.esc(d.reason) + '</p>' : '') +
      (d.note ? '<p class="planbox__v">' + U.esc(d.note) + '</p>' : '') +
      '<p class="planbox__src">' + U.esc(d.sourceShort || d.source) + '</p></div></details></div>';
  }

  /* 백핸드 하이클리어 — 어깨 회전 · 짧은 끊어치기 (bm-v1.175.0)
   *   약점(클리어·백핸드·하이클리어·드롭·수비)이나 메모(백핸드·백클리어·하이클리어)에 켜지고,
   *   '자세히 보기' 안 기만 카드 바로 뒤에 붙습니다.
   *   겉면은 제목 + 오늘 이렇게, 코치 포인트 3개(① 어깨 회전 → ② 전완·손목 → ③ 짧은 팔로스루)·
   *   급수별 드릴·근거는 한 접기(스매시 카드와 같은 모양)에 담습니다.
   *   손목·팔꿈치·어깨가 아픈 날은 강한 드릴 대신 가벼운 폼·감각 안내(guardLine)가 접기 맨 위에 섭니다. */
  function backhandBlock(b) {
    if (!b || !b.on) return '';
    var cue = (b.cue || []).map(function (c) { return '<li>' + U.esc(c) + '</li>'; }).join('');
    var drills = (b.drills || []).map(function (x) {
      return '<li><b>' + U.esc(x.name) + '</b> · ' + U.esc(x.sets) + ' — ' + U.esc(x.how) + '</li>';
    }).join('');
    var nDrill = (b.drills || []).length;
    return '<div class="planbox mt8" data-backhand="' + U.esc(b.level) + '"' +
      (b.guarded ? ' data-backhand-guard="on"' : '') + '>' +
      '<p class="planbox__t">' + U.esc(b.title) + ' · ' + U.esc(b.label) + '</p>' +
      (b.advice ? '<p class="planbox__v" data-backhand-advice>오늘 이렇게 — ' + U.esc(smashAdviceLine(b.advice)) + '</p>' : '') +
      '<details class="fold fold--smash" data-fold="backhand">' +
      '<summary class="fold__sum"><span>어깨 회전 · 짧은 끊어치기 <small>어깨·골반 → 팔꿈치 → 전완·손목 → 짧은 팔로스루' +
      (nDrill ? ' · 드릴 ' + nDrill + '개' : '') + '</small></span>' +
      UI.icon('arrow', 'fold__car') + '</summary>' +
      '<div class="fold__body">' +
      (b.guardLine ? '<p class="planbox__v" data-backhand-guard-line>' + U.esc(b.guardLine) + '</p>' : '') +
      (cue ? '<p class="planbox__t mt8">코치 포인트</p><ul class="bullets">' + cue + '</ul>' : '') +
      (drills ? '<p class="planbox__t mt8">' + U.esc(b.tierLabel || '') + ' 드릴</p><ul class="bullets">' + drills + '</ul>' : '') +
      (b.line ? '<p class="planbox__v">' + U.esc(b.line) + '</p>' : '') +
      (b.reason ? '<p class="planbox__v mt8">왜 이렇게 — ' + U.esc(b.reason) + '</p>' : '') +
      (b.note ? '<p class="planbox__v">' + U.esc(b.note) + '</p>' : '') +
      '<p class="planbox__src">' + U.esc(b.sourceShort || b.source) + '</p></div></details></div>';
  }

  /* 스플릿 스텝 타이밍 · 첫 발 출발 (bm-v1.180.0)
   *   약점(풋워크·스텝·스플릿·발놀림·출발·반응·수비·리시브·런지·늦)이나 메모에 같은 말이 있을 때,
   *   최근 무릎·발목·아킬레스건·발바닥·종아리·정강이 통증이 있을 때(낮은 스플릿), 오늘 풋워크를 센·긴 날에
   *   '자세히 보기' 안 백핸드 카드 바로 뒤에 붙습니다.
   *   2026-12-13 18:00 점검 — 기존 '스플릿 스텝 · 반대발 0.3초 밀기(약 8분)' 카드와 이 카드가
   *   같은 날 나란히 서면 드릴이 둘(8분·7분)이라 어느 것을 해야 할지 헷갈렸습니다.
   *   → 두 카드가 같이 켜지는 날은 **한 장으로 합치고**, 드릴은 실전 드릴 하나만 둡니다.
   *     (두 번째 드릴 대신 '타이밍은 그 드릴을 하면서 폰으로 확인'이라고 한 줄로 잇습니다) */
  function splitStepBlock(s, p) {
    var merged = !!(p && p.on && !p.paused);
    if (!s || !s.on || s.paused) return merged ? pushOffBlock(p) : '';
    var iconS = UI.icon('arrow', 'fold__car');
    if (merged) {
      /* 드릴은 한 벌만 — 통증 기록이 있던 날(guarded)은 낮은 스플릿 드릴을, 아닌 날은 실전 드릴을 씁니다 */
      var drillSrc = s.guarded ? s : p;
      var pcue = (p.cue || []).map(function (c) { return '<li>' + U.esc(c) + '</li>'; }).join('');
      var pdrill = (drillSrc.drills || []).map(function (d) {
        return '<li><b>' + U.esc(d.name) + '</b> · ' + U.esc(d.sets) + ' — ' + U.esc(d.how) + '</li>';
      }).join('');
      var scue = (s.cue || []).map(function (c) { return '<li>' + U.esc(c) + '</li>'; }).join('');
      return '<div class="planbox mt8" data-pushoff="' + U.esc(p.level) + '" data-split-step="' + U.esc(s.level) + '"' +
        (s.guarded ? ' data-split-step-guard="on"' : '') + '>' +
        '<p class="planbox__t">스플릿 스텝 · 반대발 0.3초 밀기와 타이밍 · 실전 드릴 · 약 ' +
          U.esc(String(drillSrc.minutes || p.minutes || 8)) + '분</p>' +
        '<p class="planbox__v" data-pushoff-advice data-split-step-advice>오늘 이렇게 — ' +
          U.esc(smashAdviceLine(s.advice || p.advice)) + '</p>' +
        '<details class="fold fold--smash" data-fold="pushoff">' +
        '<summary class="fold__sum"><span>코치 포인트 · 실전 드릴 <small>스플릿 → 반대발 밀기 → 첫발' +
        ((drillSrc.drills || []).length ? ' · 드릴 ' + (drillSrc.drills || []).length + '개' : '') + '</small></span>' + iconS + '</summary>' +
        '<div class="fold__body">' +
        (pcue ? '<ul class="bullets">' + pcue + '</ul>' : '') +
        (pdrill ? '<p class="planbox__t mt8">' + U.esc(drillSrc.tierLabel || '') + ' 드릴</p><ul class="bullets">' + pdrill + '</ul>' : '') +
        (p.reason ? '<p class="planbox__v mt8">왜 이렇게 — ' + U.esc(p.reason) + '</p>' : '') +
        (p.note && !s.guarded ? '<p class="planbox__v">' + U.esc(p.note) + '</p>' : '') +
        '</div></details>' +
        '<details class="fold fold--smash" data-fold="split-step">' +
        '<summary class="fold__sum"><span>타이밍 · 첫 발 <small>임팩트 박자 → 조용한 착지 → 반대발 첫 발</small></span>' + iconS + '</summary>' +
        '<div class="fold__body">' +
        (s.guardLine ? '<p class="planbox__v" data-split-step-guard-line>' + U.esc(s.guardLine) + '</p>' : '') +
        '<p class="planbox__v" data-split-step-link>반대발로 밀어 나가는 힘은 위 ‘스플릿 스텝 · 반대발 0.3초 밀기’ 드릴 하나로 같이 익혀요. 타이밍은 그 드릴을 하면서 폰으로 옆에서 찍어 확인하면 되고, 따로 두 번째 드릴을 잡지 않습니다.</p>' +
        (scue ? '<p class="planbox__t mt8">코치 포인트</p><ul class="bullets">' + scue + '</ul>' : '') +
        (s.note ? '<p class="planbox__v">' + U.esc(s.note) + '</p>' : '') +
        (s.sourceShort ? '<p class="planbox__src">' + U.esc(s.sourceShort) + '</p>' : '') +
        '</div></details></div>';
    }
    var cue = (s.cue || []).map(function (c) { return '<li>' + U.esc(c) + '</li>'; }).join('');
    var drills = (s.drills || []).map(function (x) {
      return '<li><b>' + U.esc(x.name) + '</b> · ' + U.esc(x.sets) + ' — ' + U.esc(x.how) + '</li>';
    }).join('');
    var nDrill = (s.drills || []).length;
    return '<div class="planbox mt8" data-split-step="' + U.esc(s.level) + '"' +
      (s.guarded ? ' data-split-step-guard="on"' : '') + '>' +
      '<p class="planbox__t">' + U.esc(s.title) + ' · ' + U.esc(s.label) + '</p>' +
      (s.advice ? '<p class="planbox__v" data-split-step-advice>오늘 이렇게 — ' + U.esc(smashAdviceLine(s.advice)) + '</p>' : '') +
      '<details class="fold fold--smash" data-fold="split-step">' +
      '<summary class="fold__sum"><span>타이밍 · 첫 발 <small>임팩트 박자 → 조용한 착지 → 반대발 첫 발' +
      (nDrill ? ' · 드릴 ' + nDrill + '개' : '') + '</small></span>' +
      UI.icon('arrow', 'fold__car') + '</summary>' +
      '<div class="fold__body">' +
      (s.guardLine ? '<p class="planbox__v" data-split-step-guard-line>' + U.esc(s.guardLine) + '</p>' : '') +
      (s.linkLine ? '<p class="planbox__v" data-split-step-link>' + U.esc(s.linkLine) + '</p>' : '') +
      (cue ? '<p class="planbox__t mt8">코치 포인트</p><ul class="bullets">' + cue + '</ul>' : '') +
      (drills ? '<p class="planbox__t mt8">' + U.esc(s.tierLabel || '') + ' 드릴</p><ul class="bullets">' + drills + '</ul>' : '') +
      (s.line ? '<p class="planbox__v">' + U.esc(s.line) + '</p>' : '') +
      (s.reason ? '<p class="planbox__v mt8">왜 이렇게 — ' + U.esc(s.reason) + '</p>' : '') +
      (s.note ? '<p class="planbox__v">' + U.esc(s.note) + '</p>' : '') +
      '<p class="planbox__src">' + U.esc(s.sourceShort || s.source) + '</p></div></details></div>';
  }

  /* 전위 런지 착지 · 무릎·발목 부상 예방 (bm-v1.184.0)
   *   약점(런지·전위·헤어핀·드롭)·메모(런지·앞으로 나가)·최근 무릎/발목/아킬레스건/발바닥 통증·
   *   고강도+5일 연속 훈련에 켜지고, '자세히 보기' 안 스플릿 스텝 카드 바로 뒤에 붙습니다.
   *   기존 스플릿 카드가 '뜨는 타이밍'을 맡으므로 이 카드는 '들어가 멈추는 1초'만 봅니다
   *   — 보폭 → 무릎 정렬 → 발바닥 순서 → 2단 복귀.
   *   통증·피로가 있으면 낮춘 동작(보폭 70%·뒤꿈치 롤링·2단 복귀) 안내가 접기 맨 위에 섭니다. */
  function lungeBlock(l) {
    if (!l || !l.on || l.paused) return '';
    var cue = (l.cue || []).map(function (c) { return '<li>' + U.esc(c) + '</li>'; }).join('');
    var drills = (l.drills || []).map(function (x) {
      return '<li><b>' + U.esc(x.name) + '</b> · ' + U.esc(x.sets) + ' — ' + U.esc(x.how) + '</li>';
    }).join('');
    var nDrill = (l.drills || []).length;
    return '<div class="planbox mt8" data-lunge="' + U.esc(l.level) + '"' +
      (l.guarded ? ' data-lunge-guard="on"' : '') + '>' +
      '<p class="planbox__t">' + U.esc(l.title) + ' · ' + U.esc(l.label) + '</p>' +
      (l.advice ? '<p class="planbox__v" data-lunge-advice>오늘 이렇게 — ' + U.esc(smashAdviceLine(l.advice)) + '</p>' : '') +
      '<details class="fold fold--smash" data-fold="lunge">' +
      '<summary class="fold__sum"><span>런지 감속 <small>보폭 → 무릎 정렬 → 뒤꿈치 바깥→앞꿈치 안쪽 → 2단 복귀' +
      (nDrill ? ' · 드릴 ' + nDrill + '개' : '') + '</small></span>' +
      UI.icon('arrow', 'fold__car') + '</summary>' +
      '<div class="fold__body">' +
      (l.guardLine ? '<p class="planbox__v" data-lunge-guard-line>' + U.esc(l.guardLine) + '</p>' : '') +
      (cue ? '<p class="planbox__t mt8">코치 포인트</p><ul class="bullets">' + cue + '</ul>' : '') +
      (drills ? '<p class="planbox__t mt8">' + U.esc(l.tierLabel || '') + ' 드릴</p><ul class="bullets">' + drills + '</ul>' : '') +
      (l.line ? '<p class="planbox__v">' + U.esc(l.line) + '</p>' : '') +
      (l.reason ? '<p class="planbox__v mt8">왜 이렇게 — ' + U.esc(l.reason) + '</p>' : '') +
      (l.note ? '<p class="planbox__v">' + U.esc(l.note) + '</p>' : '') +
      '<p class="planbox__src">' + U.esc(l.sourceShort || l.source) + '</p></div></details></div>';
  }

  /* 랠리-휴식 1:2 인터벌 페이스 (bm-v1.194.0)
   *   컨디션 4 이하·메모(체력·숨·지구력·인터벌)·고부하(강도 8+와 90분+, 또는 5일 연속)에 켜지고
   *   '자세히 보기' 안 마지막 카드(런지 착지 바로 뒤)로 붙습니다.
   *   겉면은 제목·부제와 '오늘 이렇게 —' 한 줄, 접기(fold--smash) 안에
   *   가드 안내·코치 포인트·급수별 드릴·안내문·왜 이렇게·참고 논문이 섭니다.
   *   컨디션 낮음·고부하 날은 랠리 수를 줄이고 휴식을 20~30초로 늘려 안내합니다. */
  function intervalBlock(iv) {
    if (!iv || !iv.on || iv.paused) return '';
    var st = iv.stats || {};
    var work = st.workSec || 10;
    var rest = st.restSec || 20;
    var restMax = st.restGuardSec || 30;
    var setMin = st.setRestMin || 5;
    var pace = iv.guarded ? (work + '초 랠리 → 휴식 ' + rest + '~' + restMax + '초') : (work + '초 랠리 → ' + rest + '초 휴식');
    var cue = (iv.cue || []).map(function (c) { return '<li>' + U.esc(c) + '</li>'; }).join('');
    var drills = (iv.drills || []).map(function (x) {
      return '<li><b>' + U.esc(x.name) + '</b> · ' + U.esc(x.sets) + ' — ' + U.esc(x.how) + '</li>';
    }).join('');
    var nDrill = (iv.drills || []).length;
    return '<div class="planbox mt8" data-interval="' + U.esc(iv.level) + '"' +
      (iv.guarded ? ' data-interval-guard="on"' : '') + '>' +
      '<p class="planbox__t">' + U.esc(iv.title) + ' · ' + U.esc(iv.label) + '</p>' +
      (iv.advice ? '<p class="planbox__v" data-interval-advice>오늘 이렇게 — ' + U.esc(smashAdviceLine(iv.advice)) + '</p>' : '') +
      '<details class="fold fold--smash" data-fold="interval">' +
      '<summary class="fold__sum"><span>인터벌 페이스 <small>' + U.esc(pace) + ' → 세트 사이 ' + U.esc(String(setMin)) + '분' +
      (nDrill ? ' · 드릴 ' + nDrill + '개' : '') + '</small></span>' +
      UI.icon('arrow', 'fold__car') + '</summary>' +
      '<div class="fold__body">' +
      (iv.guardLine ? '<p class="planbox__v" data-interval-guard-line>' + U.esc(iv.guardLine) + '</p>' : '') +
      (cue ? '<p class="planbox__t mt8">코치 포인트</p><ul class="bullets">' + cue + '</ul>' : '') +
      (drills ? '<p class="planbox__t mt8">' + U.esc(iv.tierLabel || '') + ' 드릴</p><ul class="bullets">' + drills + '</ul>' : '') +
      (iv.line ? '<p class="planbox__v">' + U.esc(iv.line) + '</p>' : '') +
      (iv.reason ? '<p class="planbox__v mt8">왜 이렇게 — ' + U.esc(iv.reason) + '</p>' : '') +
      (iv.note ? '<p class="planbox__v">' + U.esc(iv.note) + '</p>' : '') +
      '<p class="planbox__src">' + U.esc(iv.sourceShort || iv.source) + '</p></div></details></div>';
  }

  /* 복귀 위치 · 로테이션 (bm-v1.197.0)
   *   단식은 '중앙 복귀', 복식은 '전후(공격)↔좌우(수비)' 전환으로 드릴이 갈립니다.
   *   카드 한 장에 코트에서 바로 쓸 한 줄(오늘 이렇게)만 펼치고, 순서·드릴·근거는 한 접기에 담습니다. */
  function rotationBlock(r) {
    if (!r || !r.on || r.paused) return '';
    var cue = (r.cue || []).map(function (c) { return '<li>' + U.esc(c) + '</li>'; }).join('');
    var drills = (r.drills || []).map(function (x) {
      return '<li><b>' + U.esc(x.name) + '</b> · ' + U.esc(x.sets) + ' — ' + U.esc(x.how) + '</li>';
    }).join('');
    var nDrill = (r.drills || []).length;
    var head = r.mode === '단식' ? '타구 뒤 센터 복귀' : '들어올리면 좌우 · 내려 치면 전후';
    return '<div class="planbox mt8" data-rotation="' + U.esc(r.mode) + '"' +
      (r.guarded ? ' data-rotation-guard="on"' : '') + '>' +
      '<p class="planbox__t">' + U.esc(r.title) + ' · ' + U.esc(r.label) + '</p>' +
      (r.advice ? '<p class="planbox__v" data-rotation-advice>오늘 이렇게 — ' + U.esc(smashAdviceLine(r.advice)) + '</p>' : '') +
      '<details class="fold fold--smash" data-fold="rotation">' +
      '<summary class="fold__sum"><span>' + U.esc(head) + ' <small>' + U.esc(r.tierLabel || '') +
      (nDrill ? ' · 드릴 ' + nDrill + '개' : '') + '</small></span>' +
      UI.icon('arrow', 'fold__car') + '</summary>' +
      '<div class="fold__body">' +
      (r.guardLine ? '<p class="planbox__v" data-rotation-guard-line>' + U.esc(r.guardLine) + '</p>' : '') +
      (cue ? '<p class="planbox__t mt8">코트에서 이 순서로</p><ul class="bullets">' + cue + '</ul>' : '') +
      (drills ? '<p class="planbox__t mt8">' + U.esc(r.tierLabel || '') + ' 드릴</p><ul class="bullets">' + drills + '</ul>' : '') +
      (r.line ? '<p class="planbox__v">' + U.esc(r.line) + '</p>' : '') +
      (r.reason ? '<p class="planbox__v mt8">왜 이렇게 — ' + U.esc(r.reason) + '</p>' : '') +
      (r.note ? '<p class="planbox__v">' + U.esc(r.note) + '</p>' : '') +
      '<p class="planbox__src">' + U.esc(r.sourceShort || r.source) + '</p></div></details></div>';
  }

  /* 네트 헤어핀 · 그립 전환 (bm-v1.197.0)
   *   힘 빼기(스매시의 40%) → 라켓 헤드 세우기 → 뒤꿈치 닿는 순간 임팩트 순서만 담습니다.
   *   손목·팔꿈치 통증이 있으면 그립을 더 빼고 짧은 푸시로 바뀍니다(guarded). */
  function netGripBlock(g) {
    if (!g || !g.on) return '';
    var cue = (g.cue || []).map(function (c) { return '<li>' + U.esc(c) + '</li>'; }).join('');
    var drills = (g.drills || []).map(function (x) {
      return '<li><b>' + U.esc(x.name) + '</b> · ' + U.esc(x.sets) + ' — ' + U.esc(x.how) + '</li>';
    }).join('');
    var nDrill = (g.drills || []).length;
    return '<div class="planbox mt8" data-net-grip="' + U.esc(g.level) + '"' +
      (g.guarded ? ' data-net-grip-guard="on"' : '') + '>' +
      '<p class="planbox__t">' + U.esc(g.title) + ' · ' + U.esc(g.label) + '</p>' +
      (g.advice ? '<p class="planbox__v" data-net-grip-advice>오늘 이렇게 — ' + U.esc(smashAdviceLine(g.advice)) + '</p>' : '') +
      '<details class="fold fold--smash" data-fold="net-grip">' +
      '<summary class="fold__sum"><span>그립 힘 · 라켓 헤드 <small>' + U.esc(g.tierLabel || '') +
      (nDrill ? ' · 드릴 ' + nDrill + '개' : '') + '</small></span>' +
      UI.icon('arrow', 'fold__car') + '</summary>' +
      '<div class="fold__body">' +
      (g.guardLine ? '<p class="planbox__v" data-net-grip-guard-line>' + U.esc(g.guardLine) + '</p>' : '') +
      (cue ? '<p class="planbox__t mt8">코치 포인트</p><ul class="bullets">' + cue + '</ul>' : '') +
      (drills ? '<p class="planbox__t mt8">' + U.esc(g.tierLabel || '') + ' 드릴</p><ul class="bullets">' + drills + '</ul>' : '') +
      (g.line ? '<p class="planbox__v">' + U.esc(g.line) + '</p>' : '') +
      (g.reason ? '<p class="planbox__v mt8">왜 이렇게 — ' + U.esc(g.reason) + '</p>' : '') +
      (g.note ? '<p class="planbox__v">' + U.esc(g.note) + '</p>' : '') +
      '<p class="planbox__src">' + U.esc(g.sourceShort || g.source) + '</p></div></details></div>';
  }

  /* 드라이브 · 백핸드 전환 (bm-v1.200.0)
   *   엄지 그립 → 어깨→팔꿈치→손목 순서 → 회내→회외 → 팔로우스루 0.3초.
   *   컨디션 4 이하·팔꿈치·손목·어깨 통증이면 세트·속도를 낮춥니다(guarded). */
  function driveBackhandBlock(g) {
    if (!g || !g.on) return '';
    var cue = (g.cue || []).map(function (c) { return '<li>' + U.esc(c) + '</li>'; }).join('');
    var drills = (g.drills || []).map(function (x) {
      return '<li><b>' + U.esc(x.name) + '</b> · ' + U.esc(x.sets) + ' — ' + U.esc(x.how) + '</li>';
    }).join('');
    var nDrill = (g.drills || []).length;
    return '<div class="planbox mt8" data-drive-backhand="' + U.esc(g.level) + '"' +
      (g.guarded ? ' data-drive-backhand-guard="on"' : '') + '>' +
      '<p class="planbox__t">' + U.esc(g.title) + ' · ' + U.esc(g.label) + '</p>' +
      (g.advice ? '<p class="planbox__v" data-drive-backhand-advice>오늘 이렇게 — ' + U.esc(smashAdviceLine(g.advice)) + '</p>' : '') +
      '<details class="fold fold--smash" data-fold="drive-backhand">' +
      '<summary class="fold__sum"><span>그립 · 분절 순서 · 회내→회외 <small>' + U.esc(g.tierLabel || '') +
      (nDrill ? ' · 드릴 ' + nDrill + '개' : '') + '</small></span>' +
      UI.icon('arrow', 'fold__car') + '</summary>' +
      '<div class="fold__body">' +
      (g.guardLine ? '<p class="planbox__v" data-drive-backhand-guard-line>' + U.esc(g.guardLine) + '</p>' : '') +
      (cue ? '<p class="planbox__t mt8">코치 포인트</p><ul class="bullets">' + cue + '</ul>' : '') +
      (drills ? '<p class="planbox__t mt8">' + U.esc(g.tierLabel || '') + ' 드릴</p><ul class="bullets">' + drills + '</ul>' : '') +
      (g.line ? '<p class="planbox__v">' + U.esc(g.line) + '</p>' : '') +
      (g.reason ? '<p class="planbox__v mt8">왜 이렇게 — ' + U.esc(g.reason) + '</p>' : '') +
      (g.note ? '<p class="planbox__v">' + U.esc(g.note) + '</p>' : '') +
      '<p class="planbox__src">' + U.esc(g.sourceShort || g.source) + '</p></div></details></div>';
  }

  /* 백핸드 엘보 · 어깨 보호 (bm-v1.200.0)
   *   오늘 백핸드 하이클리어·스매시 제한 + 대체(라운드 더 헤드·백핸드 푸시/드라이브)
   *   + 리버스 손목컬·전완 스트레칭 루틴. */
  function backhandElbowBlock(e) {
    if (!e || !e.on) return '';
    var rules = (e.rules || []).map(function (r) { return '<li>' + U.esc(r) + '</li>'; }).join('');
    var routine = (e.routine || []).map(function (x) {
      return '<li><b>' + U.esc(x.name) + '</b> · ' + U.esc(x.sets) + ' — ' + U.esc(x.how) + '</li>';
    }).join('');
    var nRule = (e.rules || []).length;
    return '<div class="planbox mt8" data-backhand-elbow="' + U.esc(e.level) + '"' +
      (e.guarded ? ' data-backhand-elbow-guard="on"' : '') + '>' +
      '<p class="planbox__t">' + U.esc(e.title) + ' · ' + U.esc(e.label) + '</p>' +
      (e.advice ? '<p class="planbox__v" data-backhand-elbow-advice>오늘 이렇게 — ' + U.esc(smashAdviceLine(e.advice)) + '</p>' : '') +
      '<details class="fold fold--smash" data-fold="backhand-elbow">' +
      '<summary class="fold__sum"><span>백핸드 제한 · 대체 · 스트레칭 <small>' +
      (nRule ? '제한 ' + nRule + '가지' : '') + (e.routine && e.routine.length ? ' · 루틴 ' + e.routine.length + '개' : '') +
      '</small></span>' + UI.icon('arrow', 'fold__car') + '</summary>' +
      '<div class="fold__body">' +
      (e.guardLine ? '<p class="planbox__v" data-backhand-elbow-guard-line>' + U.esc(e.guardLine) + '</p>' : '') +
      (rules ? '<p class="planbox__t mt8">오늘 훈련에서 이렇게</p><ul class="bullets">' + rules + '</ul>' : '') +
      (routine ? '<p class="planbox__t mt8">보호 루틴</p><ul class="bullets">' + routine + '</ul>' : '') +
      (e.line ? '<p class="planbox__v">' + U.esc(e.line) + '</p>' : '') +
      (e.reason ? '<p class="planbox__v mt8">왜 이렇게 — ' + U.esc(e.reason) + '</p>' : '') +
      (e.note ? '<p class="planbox__v">' + U.esc(e.note) + '</p>' : '') +
      '<p class="planbox__src">' + U.esc(e.sourceShort || e.source) + '</p></div></details></div>';
  }

  /* 서브 · 3구 주도권 (bm-v1.203.0)
   *   복식은 T라인(SI)·중앙(SC) 숏 백핸드 서브 + 전위 3구 압박, 단식은 숏·롱 서브 섞기 + 리시브 후 중앙 복귀.
   *   컨디션 4 이하·어깨·손목·무릎 통증이면 세트·강도(60%) 폼 체크로 자동 하향(guarded). */
  function serveThirdShotBlock(g) {
    if (!g || !g.on) return '';
    var cue = (g.cue || []).map(function (c) { return '<li>' + U.esc(c) + '</li>'; }).join('');
    var drills = (g.drills || []).map(function (x) {
      return '<li><b>' + U.esc(x.name) + '</b> · ' + U.esc(x.sets) + ' — ' + U.esc(x.how) + '</li>';
    }).join('');
    var nDrill = (g.drills || []).length;
    return '<div class="planbox mt8" data-serve-third-shot="' + U.esc(g.level) + '"' +
      (g.guarded ? ' data-serve-third-shot-guard="on"' : '') +
      ' data-serve-third-shot-mode="' + U.esc(g.mode || '') + '">' +
      '<p class="planbox__t">' + U.esc(g.title) + ' · ' + U.esc(g.label) + '</p>' +
      (g.advice ? '<p class="planbox__v" data-serve-third-shot-advice>오늘 이렇게 — ' + U.esc(smashAdviceLine(g.advice)) + '</p>' : '') +
      '<details class="fold fold--smash" data-fold="serve-third-shot">' +
      '<summary class="fold__sum"><span>서브 위치 · 3구 패턴 <small>' + U.esc(g.tierLabel || '') +
      (g.disciplineLabel ? ' · ' + U.esc(g.disciplineLabel) : '') + (nDrill ? ' · 드릴 ' + nDrill + '개' : '') +
      '</small></span>' + UI.icon('arrow', 'fold__car') + '</summary>' +
      '<div class="fold__body">' +
      (g.guardLine ? '<p class="planbox__v" data-serve-third-shot-guard-line>' + U.esc(g.guardLine) + '</p>' : '') +
      (cue ? '<p class="planbox__t mt8">코치 포인트</p><ul class="bullets">' + cue + '</ul>' : '') +
      (drills ? '<p class="planbox__t mt8">' + U.esc(g.tierLabel || '') + ' · ' + U.esc(g.disciplineLabel || '') +
        ' 드릴</p><ul class="bullets">' + drills + '</ul>' : '') +
      (g.line ? '<p class="planbox__v">' + U.esc(g.line) + '</p>' : '') +
      (g.reason ? '<p class="planbox__v mt8">왜 이렇게 — ' + U.esc(g.reason) + '</p>' : '') +
      (g.note ? '<p class="planbox__v">' + U.esc(g.note) + '</p>' : '') +
      '<p class="planbox__src">' + U.esc(g.sourceShort || g.source) + '</p></div></details></div>';
  }

  /* 발목 염좌 예방 · 균형 훈련 (bm-v1.203.0)
   *   급성(오늘 발목·아킬레스 통증, 붓기·접질림 직후)은 점프·외발 균형 중단 + 냉찜질·거상·진료 안내,
   *   평소에는 주 3회 5~10분 균형 루틴을 단계 배열로 map 렌더링합니다. */
  function ankleBalanceBlock(g) {
    if (!g || !g.on) return '';
    var steps = (g.steps || []).map(function (x, i) {
      return '<li><b>' + (i + 1) + '. ' + U.esc(x.name) + '</b> — ' + U.esc(x.how) + '</li>';
    }).join('');
    var nStep = (g.steps || []).length;
    return '<div class="planbox mt8" data-ankle-balance="' + U.esc(g.level) + '"' +
      (g.guarded ? ' data-ankle-balance-guard="on"' : '') + '>' +
      '<p class="planbox__t">' + U.esc(g.title) + ' · ' + U.esc(g.label) + '</p>' +
      (g.advice ? '<p class="planbox__v" data-ankle-balance-advice>오늘 이렇게 — ' + U.esc(smashAdviceLine(g.advice)) + '</p>' : '') +
      '<details class="fold fold--smash" data-fold="ankle-balance">' +
      '<summary class="fold__sum"><span>' + (g.guarded ? '급성 발목 보호' : '균형 루틴') +
      ' <small>' + (g.guarded ? '점프·외발 균형 중단' : '주 3회 · 5~10분') +
      (nStep ? ' · 단계 ' + nStep + '개' : '') + '</small></span>' +
      UI.icon('arrow', 'fold__car') + '</summary>' +
      '<div class="fold__body">' +
      (g.guardLine ? '<p class="planbox__v" data-ankle-balance-guard-line>' + U.esc(g.guardLine) + '</p>' : '') +
      (steps ? '<p class="planbox__t mt8">' + (g.guarded ? '지금 이렇게' : '단계별 루틴') +
        '</p><ul class="bullets">' + steps + '</ul>' : '') +
      (g.line ? '<p class="planbox__v">' + U.esc(g.line) + '</p>' : '') +
      (g.reason ? '<p class="planbox__v mt8">왜 이렇게 — ' + U.esc(g.reason) + '</p>' : '') +
      (g.note ? '<p class="planbox__v">' + U.esc(g.note) + '</p>' : '') +
      '<p class="planbox__src">' + U.esc(g.sourceShort || g.source) + '</p></div></details></div>';
  }

  /* 드롭 · 클리어 위장 (bm-v1.205.0)
   *   같은 백스윙에서 임팩트 순간에만 힘·각도로 구분 — 복식은 패스트드롭·어택클리어 전위 압박,
   *   단식은 하이클리어·슬로우드롭 깊이로 앞뒤 이동 강요. 컨디션 4 이하·어깨·팔꿈치·손목 통증은
   *   풀파워 클리어·오버헤드 스윙 횟수를 줄인 폼 체크(강도 60%)로 자동 하향(guarded). */
  function dropClearDisguiseBlock(g) {
    if (!g || !g.on) return '';
    var cue = (g.cue || []).map(function (c) { return '<li>' + U.esc(c) + '</li>'; }).join('');
    var drills = (g.drills || []).map(function (x) {
      return '<li><b>' + U.esc(x.name) + '</b> · ' + U.esc(x.sets) + ' — ' + U.esc(x.how) + '</li>';
    }).join('');
    var nDrill = (g.drills || []).length;
    return '<div class="planbox mt8" data-drop-clear="' + U.esc(g.level) + '"' +
      (g.guarded ? ' data-drop-clear-guard="on"' : '') +
      ' data-drop-clear-mode="' + U.esc(g.mode || '') + '">' +
      '<p class="planbox__t">' + U.esc(g.title) + ' · ' + U.esc(g.label) + '</p>' +
      (g.advice ? '<p class="planbox__v" data-drop-clear-advice>오늘 이렇게 — ' + U.esc(smashAdviceLine(g.advice)) + '</p>' : '') +
      '<details class="fold fold--smash" data-fold="drop-clear">' +
      '<summary class="fold__sum"><span>같은 폼 드릴 <small>' + U.esc(g.tierLabel || '') +
      (g.disciplineLabel ? ' · ' + U.esc(g.disciplineLabel) : '') + (nDrill ? ' · 드릴 ' + nDrill + '개' : '') +
      '</small></span>' + UI.icon('arrow', 'fold__car') + '</summary>' +
      '<div class="fold__body">' +
      (g.guardLine ? '<p class="planbox__v" data-drop-clear-guard-line>' + U.esc(g.guardLine) + '</p>' : '') +
      (cue ? '<p class="planbox__t mt8">코치 포인트</p><ul class="bullets">' + cue + '</ul>' : '') +
      (drills ? '<p class="planbox__t mt8">' + U.esc(g.tierLabel || '') + ' · ' + U.esc(g.disciplineLabel || '') +
        ' 드릴</p><ul class="bullets">' + drills + '</ul>' : '') +
      (g.line ? '<p class="planbox__v">' + U.esc(g.line) + '</p>' : '') +
      (g.reason ? '<p class="planbox__v mt8">왜 이렇게 — ' + U.esc(g.reason) + '</p>' : '') +
      (g.note ? '<p class="planbox__v">' + U.esc(g.note) + '</p>' : '') +
      '<p class="planbox__src">' + U.esc(g.sourceShort || g.source) + '</p></div></details></div>';
  }

  /* 무릎 슬개건 · 착지 부하 관리 (bm-v1.205.0)
   *   일반 상태는 주 2~3회 예방 루틴, 무릎·슬개건·대퇴사두·착지·런지 키워드나 무릎 통증은 상세 안내,
   *   급성 붓기·열감·잠김·갑작스러운 극심한 통증은 점프 스매시·깊은 런지 중단 + 냉찜질·거상·진료 안내. */
  function kneePatellarBlock(g) {
    if (!g || !g.on) return '';
    var steps = (g.steps || []).map(function (x, i) {
      return '<li><b>' + (i + 1) + '. ' + U.esc(x.name) + '</b> — ' + U.esc(x.how) + '</li>';
    }).join('');
    var nStep = (g.steps || []).length;
    var head = g.guarded ? '급성 무릎 보호'
      : (g.level === 'prevent' ? '주 2~3회 예방 루틴'
        : (g.inSeason ? '시즌 중 등척성 우선' : '상세 안내'));
    var sub = g.guarded ? '점프 스매시·깊은 런지 중단'
      : (g.inSeason ? '등척성 통증 완화 우선' : '주 2~3회 · 8분');
    var listTitle = g.guarded ? '지금 이렇게' : (g.level === 'prevent' ? '예방 루틴' : '상세 루틴');
    return '<div class="planbox mt8" data-knee-patellar="' + U.esc(g.level) + '"' +
      (g.guarded ? ' data-knee-patellar-guard="on"' : '') + '>' +
      '<p class="planbox__t">' + U.esc(g.title) + ' · ' + U.esc(g.label) + '</p>' +
      (g.advice ? '<p class="planbox__v" data-knee-patellar-advice>오늘 이렇게 — ' + U.esc(smashAdviceLine(g.advice)) + '</p>' : '') +
      '<details class="fold fold--smash" data-fold="knee-patellar">' +
      '<summary class="fold__sum"><span>' + head +
      ' <small>' + sub + (nStep ? ' · 단계 ' + nStep + '개' : '') + '</small></span>' +
      UI.icon('arrow', 'fold__car') + '</summary>' +
      '<div class="fold__body">' +
      (g.guardLine ? '<p class="planbox__v" data-knee-patellar-guard-line>' + U.esc(g.guardLine) + '</p>' : '') +
      (steps ? '<p class="planbox__t mt8">' + listTitle + '</p><ul class="bullets">' + steps + '</ul>' : '') +
      (g.line ? '<p class="planbox__v">' + U.esc(g.line) + '</p>' : '') +
      (g.reason ? '<p class="planbox__v mt8">왜 이렇게 — ' + U.esc(g.reason) + '</p>' : '') +
      (g.note ? '<p class="planbox__v">' + U.esc(g.note) + '</p>' : '') +
      '<p class="planbox__src">' + U.esc(g.sourceShort || g.source) + '</p></div></details></div>';
  }

  /* 스매시 수비 · 블로킹 & 리프트 (bm-v1.210.0)
   *   급수 3단계(초심~D조 낮은 스탠스+라켓 가슴 높이 앞 고정 정면 블로킹 / C~B조 백핸드 그립 전환·
   *   짧은 블로킹·긴 리프트 / A조~자강·선수부 40ms 조기 큐·직선·대각 전환) × 단식(깊은 리프트) /
   *   복식(짧은 블로킹·플랫 드라이브 반격). 컨디션 4 이하·어깨/팔꿈치/손목/무릎/발목 통증이면
   *   제자리 가벼운 블로킹(강도 60%)으로 자동 하향(guarded). */
  function smashDefenseBlock(g) {
    if (!g || !g.on) return '';
    var cue = (g.cue || []).map(function (c) { return '<li>' + U.esc(c) + '</li>'; }).join('');
    var drills = (g.drills || []).map(function (x) {
      return '<li><b>' + U.esc(x.name) + '</b> · ' + U.esc(x.sets) + ' — ' + U.esc(x.how) + '</li>';
    }).join('');
    var nDrill = (g.drills || []).length;
    var head = g.guarded ? '가드 — 제자리 가벼운 블로킹' : (g.level === 'base' ? '스매시 수비 기본' : '블로킹 & 리프트');
    return '<div class="planbox mt8" data-smash-defense="' + U.esc(g.level) + '"' +
      (g.guarded ? ' data-smash-defense-guard="on"' : '') +
      ' data-smash-defense-mode="' + U.esc(g.mode || '') + '">' +
      '<p class="planbox__t">' + U.esc(g.title) + ' · ' + U.esc(g.label) + '</p>' +
      (g.advice ? '<p class="planbox__v" data-smash-defense-advice>오늘 이렇게 — ' + U.esc(smashAdviceLine(g.advice)) + '</p>' : '') +
      '<details class="fold fold--smash" data-fold="smash-defense">' +
      '<summary class="fold__sum"><span>' + head + ' <small>' + U.esc(g.tierLabel || '') +
      (g.disciplineLabel ? ' · ' + U.esc(g.disciplineLabel) : '') + (nDrill ? ' · 드릴 ' + nDrill + '개' : '') +
      '</small></span>' + UI.icon('arrow', 'fold__car') + '</summary>' +
      '<div class="fold__body">' +
      (g.guardLine ? '<p class="planbox__v" data-smash-defense-guard-line>' + U.esc(g.guardLine) + '</p>' : '') +
      (cue ? '<p class="planbox__t mt8">코치 포인트</p><ul class="bullets">' + cue + '</ul>' : '') +
      (drills ? '<p class="planbox__t mt8">' + U.esc(g.tierLabel || '') + ' · ' + U.esc(g.disciplineLabel || '') +
        ' 드릴</p><ul class="bullets">' + drills + '</ul>' : '') +
      (g.line ? '<p class="planbox__v">' + U.esc(g.line) + '</p>' : '') +
      (g.reason ? '<p class="planbox__v mt8">왜 이렇게 — ' + U.esc(g.reason) + '</p>' : '') +
      (g.note ? '<p class="planbox__v">' + U.esc(g.note) + '</p>' : '') +
      '<p class="planbox__src">' + U.esc(g.sourceShort || g.source) + '</p></div></details></div>';
  }

  /* 고관절 · 내전근 런지 보호 (bm-v1.210.0)
   *   prevent — 주 2~3회 8분 예방 루틴(무릎 사이 볼 등척성 스쿼즈·사이드 플랭크·코펜하겐·스텝인 런지).
   *   detail — 고관절·사타구니·내전근·서혜부·허벅지 안쪽·가랑이 키워드 4단계 상세 루틴.
   *   pain(guarded) — 깊은 전위·대각 런지·사이드 셔틀 과신전 제한, 통증 없는 등척성 스쿼즈 위주.
   *   acute(guarded) — 급성 파열 의심 시 즉시 중단·냉찜질·압박·거상·정형외과 진료. */
  function hipGroinBlock(g) {
    if (!g || !g.on) return '';
    var steps = (g.steps || []).map(function (x, i) {
      return '<li><b>' + (i + 1) + '. ' + U.esc(x.name) + '</b> — ' + U.esc(x.how) + '</li>';
    }).join('');
    var nStep = (g.steps || []).length;
    var head = g.guarded
      ? (g.level === 'acute' ? '급성 사타구니 보호' : '통증 — 등척성 스쿼즈 위주')
      : (g.level === 'detail' ? '상세 안내' : '주 2~3회 예방 루틴');
    var sub = g.guarded
      ? (g.level === 'acute' ? '즉시 중단 · 냉찜질·압박·거상' : '깊은 전위·대각 런지·사이드 셔틀 제한')
      : (g.level === 'detail' ? '고관절·내전근 4단계' : '주 2~3회 8분');
    var listTitle = g.guarded ? '지금 이렇게' : (g.level === 'detail' ? '상세 루틴' : '예방 루틴');
    return '<div class="planbox mt8" data-hip-groin="' + U.esc(g.level) + '"' +
      (g.guarded ? ' data-hip-groin-guard="on"' : '') + '>' +
      '<p class="planbox__t">' + U.esc(g.title) + ' · ' + U.esc(g.label) + '</p>' +
      (g.advice ? '<p class="planbox__v" data-hip-groin-advice>오늘 이렇게 — ' + U.esc(smashAdviceLine(g.advice)) + '</p>' : '') +
      '<details class="fold fold--smash" data-fold="hip-groin">' +
      '<summary class="fold__sum"><span>' + head + ' <small>' + sub +
      (nStep ? ' · 단계 ' + nStep + '개' : '') + '</small></span>' +
      UI.icon('arrow', 'fold__car') + '</summary>' +
      '<div class="fold__body">' +
      (g.guardLine ? '<p class="planbox__v" data-hip-groin-guard-line>' + U.esc(g.guardLine) + '</p>' : '') +
      (steps ? '<p class="planbox__t mt8">' + listTitle + '</p><ul class="bullets">' + steps + '</ul>' : '') +
      (g.line ? '<p class="planbox__v">' + U.esc(g.line) + '</p>' : '') +
      (g.reason ? '<p class="planbox__v mt8">왜 이렇게 — ' + U.esc(g.reason) + '</p>' : '') +
      (g.note ? '<p class="planbox__v">' + U.esc(g.note) + '</p>' : '') +
      '<p class="planbox__src">' + U.esc(g.sourceShort || g.source) + '</p></div></details></div>';
  }

  /* 햄스트링 보호 · 노르딕 편심 (bm-v1.215.0)
   *   prevent — 주 2회 10~12분 예방 루틴(노르딕 햄스트링 편심·엉덩이 브리지 아이소메트릭·스트레칭·스프린트).
   *   detail — 햄스트링·허벅지 뒤·엉덩이·좌상 키워드 4단계 상세 루틴.
   *   pain(guarded) — 고강도 스프린트·풀 노르딕 제외, 가벼운 브리지 아이소메트릭·스트레칭 위주.
   *   acute(guarded) — 급성 의심 시 즉시 중단·냉찜질·압박·거상·정형외과 진료.
   *   컨디션 4 이하도 guarded — 고강도 스프린트·풀 노르딕 제외, 가벼운 브리지·스트레칭 전환. */
  function hamstringNordicBlock(g) {
    if (!g || !g.on) return '';
    var steps = (g.steps || []).map(function (x, i) {
      return '<li><b>' + (i + 1) + '. ' + U.esc(x.name) + '</b> — ' + U.esc(x.how) + '</li>';
    }).join('');
    var cue = (g.cue || []).map(function (c) { return '<li>' + U.esc(c) + '</li>'; }).join('');
    var nStep = (g.steps || []).length;
    var head = g.guarded
      ? (g.level === 'acute' ? '급성 햄스트링 보호' : (g.level === 'pain' ? '통증 — 브리지·스트레칭 위주' : '가드 — 가벼운 브리지·스트레칭'))
      : (g.level === 'detail' ? '상세 안내' : '주 2회 예방 루틴');
    var sub = g.guarded
      ? (g.level === 'acute' ? '즉시 중단 · 냉찜질·압박·거상' : '고강도 스프린트·풀 노르딕 제외')
      : (g.level === 'detail' ? '주 2회 · 10~12분 상세' : '주 2회 · 10~12분');
    var listTitle = g.guarded ? '지금 이렇게' : (g.level === 'detail' ? '상세 루틴' : '예방 루틴');
    return '<div class="planbox mt8" data-hamstring="' + U.esc(g.level) + '"' +
      (g.guarded ? ' data-hamstring-guard="on"' : '') +
      ' data-hamstring-tier="' + U.esc(g.tier || '') + '">' +
      '<p class="planbox__t">' + U.esc(g.title) + ' · ' + U.esc(g.label) + '</p>' +
      (g.advice ? '<p class="planbox__v" data-hamstring-advice>오늘 이렇게 — ' + U.esc(smashAdviceLine(g.advice)) + '</p>' : '') +
      '<details class="fold fold--smash" data-fold="hamstring-nordic">' +
      '<summary class="fold__sum"><span>' + head + ' <small>' + sub +
      (g.tierLabel ? ' · ' + U.esc(g.tierLabel) : '') + (nStep ? ' · 단계 ' + nStep + '개' : '') +
      '</small></span>' + UI.icon('arrow', 'fold__car') + '</summary>' +
      '<div class="fold__body">' +
      (g.guardLine ? '<p class="planbox__v" data-hamstring-guard-line>' + U.esc(g.guardLine) + '</p>' : '') +
      (steps ? '<p class="planbox__t mt8">' + listTitle + '</p><ul class="bullets">' + steps + '</ul>' : '') +
      (cue ? '<p class="planbox__t mt8">코치 포인트</p><ul class="bullets">' + cue + '</ul>' : '') +
      (g.line ? '<p class="planbox__v">' + U.esc(g.line) + '</p>' : '') +
      (g.reason ? '<p class="planbox__v mt8">왜 이렇게 — ' + U.esc(g.reason) + '</p>' : '') +
      (g.note ? '<p class="planbox__v">' + U.esc(g.note) + '</p>' : '') +
      '<p class="planbox__src">' + U.esc(g.sourceShort || g.source) + '</p></div></details></div>';
  }

  /* 서브 리시브 · 4구 압박 & 전환점 (bm-v1.215.0)
   *   급수 3단계(초심~D조 / C~B조 / A조~자강·선수부) × 단식/복식.
   *   짧은 서브를 습관적으로 띄우지 않고 네트 앞 샷·푸시·플랫 드라이브로 먼저 압박 —
   *   단식은 네트 앞 긍정적 전환→상대 띄움 유도, 복식은 높은 타점 직선 리시브→4구 후위 공격 연결.
   *   컨디션 4 이하·관절 통증이면 제자리 안정된 네트 리시브(강도 60%)로 자동 하향(guarded). */
  function serveReturnPressBlock(g) {
    if (!g || !g.on) return '';
    var cue = (g.cue || []).map(function (c) { return '<li>' + U.esc(c) + '</li>'; }).join('');
    var drills = (g.drills || []).map(function (x) {
      return '<li><b>' + U.esc(x.name) + '</b> · ' + U.esc(x.sets) + ' — ' + U.esc(x.how) + '</li>';
    }).join('');
    var nDrill = (g.drills || []).length;
    var head = g.guarded ? '가드 — 제자리 네트 리시브' : (g.level === 'base' ? '서브 리시브 · 4구 기본' : '4구 압박 & 전환점');
    return '<div class="planbox mt8" data-serve-return-press="' + U.esc(g.level) + '"' +
      (g.guarded ? ' data-serve-return-press-guard="on"' : '') +
      ' data-serve-return-press-mode="' + U.esc(g.mode || '') + '"' +
      ' data-serve-return-press-tier="' + U.esc(g.tier || '') + '">' +
      '<p class="planbox__t">' + U.esc(g.title) + ' · ' + U.esc(g.label) + '</p>' +
      (g.advice ? '<p class="planbox__v" data-serve-return-press-advice>오늘 이렇게 — ' + U.esc(smashAdviceLine(g.advice)) + '</p>' : '') +
      '<details class="fold fold--smash" data-fold="serve-return-press">' +
      '<summary class="fold__sum"><span>' + head + ' <small>' + U.esc(g.tierLabel || '') +
      (g.disciplineLabel ? ' · ' + U.esc(g.disciplineLabel) : '') + (nDrill ? ' · 드릴 ' + nDrill + '개' : '') +
      '</small></span>' + UI.icon('arrow', 'fold__car') + '</summary>' +
      '<div class="fold__body">' +
      (g.guardLine ? '<p class="planbox__v" data-serve-return-press-guard-line>' + U.esc(g.guardLine) + '</p>' : '') +
      (cue ? '<p class="planbox__t mt8">코치 포인트</p><ul class="bullets">' + cue + '</ul>' : '') +
      (drills ? '<p class="planbox__t mt8">' + U.esc(g.tierLabel || '') + ' · ' + U.esc(g.disciplineLabel || '') +
        ' 드릴</p><ul class="bullets">' + drills + '</ul>' : '') +
      (g.line ? '<p class="planbox__v">' + U.esc(g.line) + '</p>' : '') +
      (g.reason ? '<p class="planbox__v mt8">왜 이렇게 — ' + U.esc(g.reason) + '</p>' : '') +
      (g.note ? '<p class="planbox__v">' + U.esc(g.note) + '</p>' : '') +
      '<p class="planbox__src">' + U.esc(g.sourceShort || g.source) + '</p></div></details></div>';
  }

  /* 팔꿈치 외측 보호 · 테니스 엘보 & 전완 신장성 강화 (bm-v1.219.0)
   *   prevent — 6주 코스 매일 약 8분 예방 루틴(신장성 손목 신전·전완 스트레칭·그립 두께·밴드).
   *   detail — 팔꿈치·외측·테니스 엘보·전완·손목 신전·악력 키워드 상세 루틴.
   *   pain(guarded) — 강한 스매시·백핸드 강타·풀파워 드라이브 제외, 통증 3/10 이하 가벼운 신장성·스트레칭.
   *   acute(guarded) — 욱신거림·물건 들기·악력 통증 → 오늘 훈련 중단·정형외과 진료.
   *   컨디션 4 이하도 guarded — 강한 스윙·무거운 신장성 무게 제외, 가벼운 신장성·스트레칭(강도 60%). */
  function elbowLateralBlock(g) {
    if (!g || !g.on) return '';
    var steps = (g.steps || []).map(function (x, i) {
      return '<li><b>' + (i + 1) + '. ' + U.esc(x.name) + '</b> — ' + U.esc(x.how) + '</li>';
    }).join('');
    var cue = (g.cue || []).map(function (c) { return '<li>' + U.esc(c) + '</li>'; }).join('');
    var nStep = (g.steps || []).length;
    var head = g.guarded
      ? (g.level === 'acute' ? '급성 외측 팔꿈치 보호' : (g.level === 'pain' ? '통증 — 가벼운 신장성·스트레칭' : '가드 — 가벼운 신장성·스트레칭'))
      : (g.level === 'detail' ? '상세 안내' : '6주 코스 예방 루틴');
    var sub = g.guarded
      ? (g.level === 'acute' ? '오늘 훈련 중단 · 정형외과 진료' : '강한 스매시·드라이브 제외')
      : (g.level === 'detail' ? '6주 코스 · 상세' : '6주 코스 · 매일 약 8분');
    var listTitle = g.guarded ? '지금 이렇게' : (g.level === 'detail' ? '상세 루틴' : '예방 루틴');
    return '<div class="planbox mt8" data-elbow-lateral="' + U.esc(g.level) + '"' +
      (g.guarded ? ' data-elbow-lateral-guard="on"' : '') +
      ' data-elbow-lateral-tier="' + U.esc(g.tier || '') + '">' +
      '<p class="planbox__t">' + U.esc(g.title) + ' · ' + U.esc(g.label) + '</p>' +
      (g.advice ? '<p class="planbox__v" data-elbow-lateral-advice>오늘 이렇게 — ' + U.esc(smashAdviceLine(g.advice)) + '</p>' : '') +
      '<details class="fold fold--smash" data-fold="elbow-lateral">' +
      '<summary class="fold__sum"><span>' + head + ' <small>' + sub +
      (g.tierLabel ? ' · ' + U.esc(g.tierLabel) : '') + (nStep ? ' · 단계 ' + nStep + '개' : '') +
      '</small></span>' + UI.icon('arrow', 'fold__car') + '</summary>' +
      '<div class="fold__body">' +
      (g.guardLine ? '<p class="planbox__v" data-elbow-lateral-guard-line>' + U.esc(g.guardLine) + '</p>' : '') +
      (steps ? '<p class="planbox__t mt8">' + listTitle + '</p><ul class="bullets">' + steps + '</ul>' : '') +
      (cue ? '<p class="planbox__t mt8">코치 포인트</p><ul class="bullets">' + cue + '</ul>' : '') +
      (g.line ? '<p class="planbox__v">' + U.esc(g.line) + '</p>' : '') +
      (g.reason ? '<p class="planbox__v mt8">왜 이렇게 — ' + U.esc(g.reason) + '</p>' : '') +
      (g.note ? '<p class="planbox__v">' + U.esc(g.note) + '</p>' : '') +
      '<p class="planbox__src">' + U.esc(g.sourceShort || g.source) + '</p></div></details></div>';
  }

  /* 네트 헤어핀 · 리프트 전환 & 전위 압박 (bm-v1.219.0)
   *   급수 3단계(초심~D조 / C~B조 / A조~자강·선수부) × 단식/복식.
   *   전위 샷 3분류(능동·수동·전환) — 리프트 33.5%·타이트 드롭 20.0%·브러시 드롭 16.1%·푸시 14.7%·
   *   헤어핀/크로스 6.7%·네트 킬 4.6%, 미드코트 블록 59.3%·드라이브 17.2%·리프트 9.7%.
   *   컨디션 4 이하·무릎·발목·아킬레스건 통증이면 깊은 전위 런지·강한 네트 킬 대신 제자리·얕은 리프트(강도 60%). */
  function netPlayTransitionBlock(g) {
    if (!g || !g.on) return '';
    var cue = (g.cue || []).map(function (c) { return '<li>' + U.esc(c) + '</li>'; }).join('');
    var drills = (g.drills || []).map(function (x) {
      return '<li><b>' + U.esc(x.name) + '</b> · ' + U.esc(x.sets) + ' — ' + U.esc(x.how) + '</li>';
    }).join('');
    var nDrill = (g.drills || []).length;
    var head = g.guarded ? '가드 — 제자리 얕은 리프트' : (g.level === 'base' ? '네트 플레이 · 전위 전환 기본' : '전위 압박 & 리프트 전환');
    return '<div class="planbox mt8" data-net-play-transition="' + U.esc(g.level) + '"' +
      (g.guarded ? ' data-net-play-transition-guard="on"' : '') +
      ' data-net-play-transition-mode="' + U.esc(g.mode || '') + '"' +
      ' data-net-play-transition-tier="' + U.esc(g.tier || '') + '">' +
      '<p class="planbox__t">' + U.esc(g.title) + ' · ' + U.esc(g.label) + '</p>' +
      (g.advice ? '<p class="planbox__v" data-net-play-transition-advice>오늘 이렇게 — ' + U.esc(smashAdviceLine(g.advice)) + '</p>' : '') +
      '<details class="fold fold--smash" data-fold="net-play-transition">' +
      '<summary class="fold__sum"><span>' + head + ' <small>' + U.esc(g.tierLabel || '') +
      (g.disciplineLabel ? ' · ' + U.esc(g.disciplineLabel) : '') + (nDrill ? ' · 드릴 ' + nDrill + '개' : '') +
      '</small></span>' + UI.icon('arrow', 'fold__car') + '</summary>' +
      '<div class="fold__body">' +
      (g.guardLine ? '<p class="planbox__v" data-net-play-transition-guard-line>' + U.esc(g.guardLine) + '</p>' : '') +
      (cue ? '<p class="planbox__t mt8">코치 포인트</p><ul class="bullets">' + cue + '</ul>' : '') +
      (drills ? '<p class="planbox__t mt8">' + U.esc(g.tierLabel || '') + ' · ' + U.esc(g.disciplineLabel || '') +
        ' 드릴</p><ul class="bullets">' + drills + '</ul>' : '') +
      (g.line ? '<p class="planbox__v">' + U.esc(g.line) + '</p>' : '') +
      (g.reason ? '<p class="planbox__v mt8">왜 이렇게 — ' + U.esc(g.reason) + '</p>' : '') +
      (g.note ? '<p class="planbox__v">' + U.esc(g.note) + '</p>' : '') +
      '<p class="planbox__src">' + U.esc(g.sourceShort || g.source) + '</p></div></details></div>';
  }

  /* 손목·TFCC·척측 통증 보호 & 전완·손목 안정화 (bm-v1.225.0)
   *   prevent — 4주 지지 → 3~4주 DRUJ 동적 안정근 → 4주 신경근 재훈련 · 상지 유연성 루틴 4단계(약 10분).
   *   detail — 손목·손·TFCC·척측·손바닥·손등 키워드 상세 루틴(약 12분).
   *   pain(guarded) — 강한 스매시·백핸드 강타·손목 비틀기·무거운 그립 제외, 척측 지지·가벼운 안정근·유연성(약 8분).
   *   acute(guarded) — 욱신거림·붓기·비틀기/쥐기 불가 → 오늘 훈련 중단·척측 보조기 고정 준비·정형외과 진료.
   *   컨디션 4 이하도 guarded — 강한 스윙·무거운 그립 제외, 가벼운 안정근·유연성(강도 60%). */
  function wristTfccBlock(g) {
    if (!g || !g.on) return '';
    var steps = (g.steps || []).map(function (x, i) {
      return '<li><b>' + (i + 1) + '. ' + U.esc(x.name) + '</b> — ' + U.esc(x.how) + '</li>';
    }).join('');
    var cue = (g.cue || []).map(function (c) { return '<li>' + U.esc(c) + '</li>'; }).join('');
    var nStep = (g.steps || []).length;
    var head = g.guarded
      ? (g.level === 'acute' ? '급성 손목·TFCC 보호' : (g.level === 'pain' ? '통증 — 가벼운 안정근·유연성' : '가드 — 가벼운 안정근·유연성'))
      : (g.level === 'detail' ? '상세 안내' : '예방 루틴');
    var sub = g.guarded
      ? (g.level === 'acute' ? '오늘 훈련 중단 · 정형외과 진료' : '강한 스매시·손목 비틀기 제외')
      : (g.level === 'detail' ? '4주 지지 → 3~4주 안정화 → 4주 재훈련 · 상세' : '4주 지지 → 3~4주 안정화 → 4주 재훈련 · 약 10분');
    var listTitle = g.guarded ? '지금 이렇게' : (g.level === 'detail' ? '상세 루틴' : '예방 루틴');
    return '<div class="planbox mt8" data-wrist-tfcc="' + U.esc(g.level) + '"' +
      (g.guarded ? ' data-wrist-tfcc-guard="on"' : '') +
      ' data-wrist-tfcc-tier="' + U.esc(g.tier || '') + '">' +
      '<p class="planbox__t">' + U.esc(g.title) + ' · ' + U.esc(g.label) + '</p>' +
      (g.advice ? '<p class="planbox__v" data-wrist-tfcc-advice>오늘 이렇게 — ' + U.esc(smashAdviceLine(g.advice)) + '</p>' : '') +
      '<details class="fold fold--smash" data-fold="wrist-tfcc">' +
      '<summary class="fold__sum"><span>' + head + ' <small>' + sub +
      (g.tierLabel ? ' · ' + U.esc(g.tierLabel) : '') + (nStep ? ' · 단계 ' + nStep + '개' : '') +
      '</small></span>' + UI.icon('arrow', 'fold__car') + '</summary>' +
      '<div class="fold__body">' +
      (g.guardLine ? '<p class="planbox__v" data-wrist-tfcc-guard-line>' + U.esc(g.guardLine) + '</p>' : '') +
      (steps ? '<p class="planbox__t mt8">' + listTitle + '</p><ul class="bullets">' + steps + '</ul>' : '') +
      (cue ? '<p class="planbox__t mt8">코치 포인트</p><ul class="bullets">' + cue + '</ul>' : '') +
      (g.line ? '<p class="planbox__v">' + U.esc(g.line) + '</p>' : '') +
      (g.reason ? '<p class="planbox__v mt8">왜 이렇게 — ' + U.esc(g.reason) + '</p>' : '') +
      (g.note ? '<p class="planbox__v">' + U.esc(g.note) + '</p>' : '') +
      '<p class="planbox__src">' + U.esc(g.sourceShort || g.source) + '</p></div></details></div>';
  }

  /* 드롭샷·리버스 슬라이스 감각 & 클리어·스매시 준비 자세 통일 (bm-v1.225.0)
   *   급수 3단계(초심·D조 / C조·B조 / A조~자강·선수부) × 단식/복식.
   *   약점·메모·훈련계획에 드롭·슬라이스·커트·드롭샷·컷·페이크·속임수 → weak/note/plan, 없어도 base 기본 접힘 카드.
   *   컨디션 4 이하·어깨·팔꿈치·손목 통증이면 풀파워 스매시·오버헤드 스윙 대신 폼 체크(강도 60%). */
  function dropShotDisguiseBlock(g) {
    if (!g || !g.on) return '';
    var cue = (g.cue || []).map(function (c) { return '<li>' + U.esc(c) + '</li>'; }).join('');
    var drills = (g.drills || []).map(function (x) {
      return '<li><b>' + U.esc(x.name) + '</b> · ' + U.esc(x.sets) + ' — ' + U.esc(x.how) + '</li>';
    }).join('');
    var nDrill = (g.drills || []).length;
    var head = g.guarded ? '가드 — 폼 체크 60%'
      : (g.level === 'base' ? '드롭샷 위장 · 준비 자세 기본' : '드롭샷·리버스 슬라이스 위장');
    return '<div class="planbox mt8" data-drop-shot-disguise="' + U.esc(g.level) + '"' +
      (g.guarded ? ' data-drop-shot-disguise-guard="on"' : '') +
      ' data-drop-shot-disguise-mode="' + U.esc(g.mode || '') + '"' +
      ' data-drop-shot-disguise-tier="' + U.esc(g.tier || '') + '">' +
      '<p class="planbox__t">' + U.esc(g.title) + ' · ' + U.esc(g.label) + '</p>' +
      (g.advice ? '<p class="planbox__v" data-drop-shot-disguise-advice>오늘 이렇게 — ' + U.esc(smashAdviceLine(g.advice)) + '</p>' : '') +
      '<details class="fold fold--smash" data-fold="drop-shot-disguise">' +
      '<summary class="fold__sum"><span>' + head + ' <small>' + U.esc(g.tierLabel || '') +
      (g.disciplineLabel ? ' · ' + U.esc(g.disciplineLabel) : '') + (nDrill ? ' · 드릴 ' + nDrill + '개' : '') +
      '</small></span>' + UI.icon('arrow', 'fold__car') + '</summary>' +
      '<div class="fold__body">' +
      (g.guardLine ? '<p class="planbox__v" data-drop-shot-disguise-guard-line>' + U.esc(g.guardLine) + '</p>' : '') +
      (cue ? '<p class="planbox__t mt8">코치 포인트</p><ul class="bullets">' + cue + '</ul>' : '') +
      (drills ? '<p class="planbox__t mt8">' + U.esc(g.tierLabel || '') + ' · ' + U.esc(g.disciplineLabel || '') +
        ' 드릴</p><ul class="bullets">' + drills + '</ul>' : '') +
      (g.line ? '<p class="planbox__v">' + U.esc(g.line) + '</p>' : '') +
      (g.reason ? '<p class="planbox__v mt8">왜 이렇게 — ' + U.esc(g.reason) + '</p>' : '') +
      (g.note ? '<p class="planbox__v">' + U.esc(g.note) + '</p>' : '') +
      '<p class="planbox__src">' + U.esc(g.sourceShort || g.source) + '</p></div></details></div>';
  }

  /* 발바닥·족저근막 보호 & 발 아치·내재근 강화 (bm-v1.228.0)
   *   prevent — 4단계 예방 루틴(약 10분): 부하 조절 → 단족근(Short Foot)·발가락 들기 → 카프레이즈 → 마사지볼·종아리/발바닥 스트레칭.
   *   detail — 발바닥·족저·족저근막·아치·뒤꿈치·아침 첫발·아침 첫 걸음 키워드 상세 루틴(약 12분).
   *   pain(guarded) — 점프 스매시·깊은 런지·연속 스플릿 스텝 제외, 마사지볼·가벼운 단족근·스트레칭(약 8분).
   *   acute(guarded) — 욱신거림·붓기·보행 파행 → 오늘 훈련 중단·냉찜질·정형외과 진료.
   *   컨디션 4 이하도 guarded — 가벼운 단족근·마사지볼·스트레칭(강도 60%). */
  function plantarFasciaBlock(g) {
    if (!g || !g.on) return '';
    var steps = (g.steps || []).map(function (x, i) {
      return '<li><b>' + (i + 1) + '. ' + U.esc(x.name) + '</b> — ' + U.esc(x.how) + '</li>';
    }).join('');
    var cue = (g.cue || []).map(function (c) { return '<li>' + U.esc(c) + '</li>'; }).join('');
    var nStep = (g.steps || []).length;
    var head = g.guarded
      ? (g.level === 'acute' ? '급성 족저근막 보호' : (g.level === 'pain' ? '통증 — 가벼운 단족근·마사지볼' : '가드 — 가벼운 단족근·스트레칭'))
      : (g.level === 'detail' ? '상세 안내' : '4단계 예방 루틴');
    var sub = g.guarded
      ? (g.level === 'acute' ? '오늘 훈련 중단 · 정형외과 진료' : '점프 스매시·깊은 런지·연속 스플릿 스텝 제외')
      : (g.level === 'detail' ? '4주 단족근·아치 → 4주 카프레이즈·스트레칭 · 상세' : '4주 단족근·아치 → 4주 카프레이즈·스트레칭 · 약 10분');
    var listTitle = g.guarded ? '지금 이렇게' : (g.level === 'detail' ? '상세 루틴' : '예방 루틴');
    return '<div class="planbox mt8" data-plantar-fascia="' + U.esc(g.level) + '"' +
      (g.guarded ? ' data-plantar-fascia-guard="on"' : '') +
      ' data-plantar-fascia-tier="' + U.esc(g.tier || '') + '">' +
      '<p class="planbox__t">' + U.esc(g.title) + ' · ' + U.esc(g.label) + '</p>' +
      (g.advice ? '<p class="planbox__v" data-plantar-fascia-advice>오늘 이렇게 — ' + U.esc(smashAdviceLine(g.advice)) + '</p>' : '') +
      '<details class="fold fold--smash" data-fold="plantar-fascia">' +
      '<summary class="fold__sum"><span>' + head + ' <small>' + sub +
      (g.tierLabel ? ' · ' + U.esc(g.tierLabel) : '') + (nStep ? ' · 단계 ' + nStep + '개' : '') +
      '</small></span>' + UI.icon('arrow', 'fold__car') + '</summary>' +
      '<div class="fold__body">' +
      (g.guardLine ? '<p class="planbox__v" data-plantar-fascia-guard-line>' + U.esc(g.guardLine) + '</p>' : '') +
      (steps ? '<p class="planbox__t mt8">' + listTitle + '</p><ul class="bullets">' + steps + '</ul>' : '') +
      (cue ? '<p class="planbox__t mt8">코치 포인트</p><ul class="bullets">' + cue + '</ul>' : '') +
      (g.line ? '<p class="planbox__v">' + U.esc(g.line) + '</p>' : '') +
      (g.reason ? '<p class="planbox__v mt8">왜 이렇게 — ' + U.esc(g.reason) + '</p>' : '') +
      (g.note ? '<p class="planbox__v">' + U.esc(g.note) + '</p>' : '') +
      '<p class="planbox__src">' + U.esc(g.sourceShort || g.source) + '</p></div></details></div>';
  }

  /* 복식 로테이션 · 공수 전환 & 전·후위 포지셔닝 (bm-v1.228.0)
   *   급수 3단계(초심·D조 / C조·B조 / A조~자강·선수부) × 단식/복식.
   *   약점·메모·훈련계획에 복식·로테이션·사이드바이사이드·전위·후위·파트너·전후진·공수 전환 → weak/note/plan,
   *   없어도 base 기본 접힘 카드. 하향 샷→전·후위 공격 대형, 상향 샷→좌·우 수비 대형, 직선 이동 경로,
   *   서브·리시브 전술(숏 서브 중심 + 기습 롱 서브).
   *   컨디션 4 이하·무릎·발목·아킬레스건·발바닥·허리 통증이면 제자리 대형 확인(강도 60%). */
  function doublesRotationBlock(g) {
    if (!g || !g.on) return '';
    var cue = (g.cue || []).map(function (c) { return '<li>' + U.esc(c) + '</li>'; }).join('');
    var drills = (g.drills || []).map(function (x) {
      return '<li><b>' + U.esc(x.name) + '</b> · ' + U.esc(x.sets) + ' — ' + U.esc(x.how) + '</li>';
    }).join('');
    var nDrill = (g.drills || []).length;
    var head = g.guarded ? '가드 — 제자리 대형 확인 60%'
      : (g.level === 'base' ? '복식 로테이션 · 공수 전환 기본' : '공수 전환 & 전·후위 포지셔닝');
    return '<div class="planbox mt8" data-doubles-rotation="' + U.esc(g.level) + '"' +
      (g.guarded ? ' data-doubles-rotation-guard="on"' : '') +
      ' data-doubles-rotation-mode="' + U.esc(g.mode || '') + '"' +
      ' data-doubles-rotation-tier="' + U.esc(g.tier || '') + '">' +
      '<p class="planbox__t">' + U.esc(g.title) + ' · ' + U.esc(g.label) + '</p>' +
      (g.advice ? '<p class="planbox__v" data-doubles-rotation-advice>오늘 이렇게 — ' + U.esc(smashAdviceLine(g.advice)) + '</p>' : '') +
      '<details class="fold fold--smash" data-fold="doubles-rotation">' +
      '<summary class="fold__sum"><span>' + head + ' <small>' + U.esc(g.tierLabel || '') +
      (g.disciplineLabel ? ' · ' + U.esc(g.disciplineLabel) : '') + (nDrill ? ' · 드릴 ' + nDrill + '개' : '') +
      '</small></span>' + UI.icon('arrow', 'fold__car') + '</summary>' +
      '<div class="fold__body">' +
      (g.guardLine ? '<p class="planbox__v" data-doubles-rotation-guard-line>' + U.esc(g.guardLine) + '</p>' : '') +
      (cue ? '<p class="planbox__t mt8">코치 포인트</p><ul class="bullets">' + cue + '</ul>' : '') +
      (drills ? '<p class="planbox__t mt8">' + U.esc(g.tierLabel || '') + ' · ' + U.esc(g.disciplineLabel || '') +
        ' 드릴</p><ul class="bullets">' + drills + '</ul>' : '') +
      (g.line ? '<p class="planbox__v">' + U.esc(g.line) + '</p>' : '') +
      (g.reason ? '<p class="planbox__v mt8">왜 이렇게 — ' + U.esc(g.reason) + '</p>' : '') +
      (g.note ? '<p class="planbox__v">' + U.esc(g.note) + '</p>' : '') +
      '<p class="planbox__src">' + U.esc(g.sourceShort || g.source) + '</p></div></details></div>';
  }

  /* 허리·요추 과부하 보호 · 코어 안정화 & 회전 지구력 (bm-v1.230.0)
   *   prevent — 3단계 허리·코어 안정화 안내(급성 완화 → 코어 안정화·회전 균형 → 코트 복귀).
   *   detail — 허리·요통·요추·디스크·골반·척추·등허리 키워드 3단계 상세.
   *   load — 점프·스매시·과신전 고부하·편측 회전 불균형 신호: 2단계 코어 안정화 강조.
   *   pain(guarded) — 오늘 허리 통증·메모 통증: 급성 완화·가벼운 코어 안정화(약 12분).
   *   acute(guarded) — 다리 저림·방사통·수면 중 통증·전방 굴곡 시 급성 악화: 오늘 훈련 중단·병원 진료(0분). */
  function lumbarCoreBlock(g) {
    if (!g || !g.on) return '';
    var steps = (g.steps || []).map(function (x) {
      return '<li><b>' + U.esc(x.name) + '</b> — ' + U.esc(x.how) + '</li>';
    }).join('');
    var cue = (g.cue || []).map(function (c) { return '<li>' + U.esc(c) + '</li>'; }).join('');
    var nStep = (g.steps || []).length;
    var head = g.guarded
      ? (g.level === 'acute' ? '급성 허리 보호'
        : (g.level === 'pain' ? '통증 — 급성 완화·가벼운 코어 안정화' : '가드 — 가벼운 코어 안정화·스트레칭'))
      : (g.level === 'load' ? '부하 주의 · 코어 안정화·회전 균형'
        : (g.level === 'detail' ? '3단계 상세 안내' : '3단계 허리·코어 안정화'));
    var sub = g.guarded
      ? (g.level === 'acute' ? '오늘 훈련 중단 · 병원 진료'
        : (g.level === 'pain' ? '스매시·점프 스매시·과신전 제외' : '스매시·점프 스매시·과신전 제외 · 강도 60%'))
      : (g.level === 'load' ? '점프·스매시·과신전 부하 · 편측 회전 신호'
        : '급성 완화 → 코어 안정화·회전 균형 → 코트 복귀 · 주 3회 40분(6주)');
    var listTitle = g.guarded ? '지금 이렇게' : (g.level === 'detail' ? '3단계 상세 안내' : '3단계 루틴');
    return '<div class="planbox mt8" data-lumbar-core="' + U.esc(g.level) + '"' +
      (g.guarded ? ' data-lumbar-core-guard="on"' : '') +
      ' data-lumbar-core-tier="' + U.esc(g.tier || '') + '">' +
      '<p class="planbox__t">' + U.esc(g.title) + ' · ' + U.esc(g.label) + '</p>' +
      (g.advice ? '<p class="planbox__v" data-lumbar-core-advice>오늘 이렇게 — ' + U.esc(smashAdviceLine(g.advice)) + '</p>' : '') +
      '<details class="fold fold--smash" data-fold="lumbar-core">' +
      '<summary class="fold__sum"><span>' + head + ' <small>' + sub +
      (g.tierLabel ? ' · ' + U.esc(g.tierLabel) : '') + (nStep ? ' · 단계 ' + nStep + '개' : '') +
      '</small></span>' + UI.icon('arrow', 'fold__car') + '</summary>' +
      '<div class="fold__body">' +
      (g.guardLine ? '<p class="planbox__v" data-lumbar-core-guard-line>' + U.esc(g.guardLine) + '</p>' : '') +
      (steps ? '<p class="planbox__t mt8">' + listTitle + '</p><ul class="bullets">' + steps + '</ul>' : '') +
      (cue ? '<p class="planbox__t mt8">코치 포인트</p><ul class="bullets">' + cue + '</ul>' : '') +
      (g.line ? '<p class="planbox__v">' + U.esc(g.line) + '</p>' : '') +
      (g.reason ? '<p class="planbox__v mt8">왜 이렇게 — ' + U.esc(g.reason) + '</p>' : '') +
      (g.note ? '<p class="planbox__v">' + U.esc(g.note) + '</p>' : '') +
      '<p class="planbox__src">' + U.esc(g.sourceShort || g.source) + '</p></div></details></div>';
  }

  /* 상대 시선·타구음 예측 & 반응 속도 (bm-v1.230.0)
   *   급수 3단계(초심~D조 / C조~B조 / A조~자강·선수부) — 플레이 암(어깨·팔꿈치·손목)+라켓각 고정 주시(임팩트 100~200ms 전 단서),
   *   타구음 병행(반응은 약 0.3초 느리지만 방향·코스 판별 정확도를 높이는 보조 단서), 짧은 오클루전·랜덤 피딩.
   *   약점·메모·훈련계획에 반응·예측·시선·타이밍·늦음·페인트·속음·리시브·서브·눈·타구음·스타트 → weak/note/plan,
   *   없어도 base 기본 접힘 카드. 컨디션 4 이하·관절 통증이면 제자리 시선 고정·타구음 듣기(강도 60%). */
  function gazeAnticipationBlock(g) {
    if (!g || !g.on) return '';
    var cue = (g.cue || []).map(function (c) { return '<li>' + U.esc(c) + '</li>'; }).join('');
    var drills = (g.drills || []).map(function (x) {
      return '<li><b>' + U.esc(x.name) + '</b> · ' + U.esc(x.sets) + ' — ' + U.esc(x.how) + '</li>';
    }).join('');
    var nDrill = (g.drills || []).length;
    var head = g.guarded ? '가드 — 제자리 시선 고정·타구음 60%'
      : (g.level === 'base' ? '시선·타구음 예측 기본' : '플레이 암 고정 주시 + 타구음 병행');
    return '<div class="planbox mt8" data-gaze-anticipation="' + U.esc(g.level) + '"' +
      (g.guarded ? ' data-gaze-anticipation-guard="on"' : '') +
      ' data-gaze-anticipation-tier="' + U.esc(g.tier || '') + '">' +
      '<p class="planbox__t">' + U.esc(g.title) + ' · ' + U.esc(g.label) + '</p>' +
      (g.advice ? '<p class="planbox__v" data-gaze-anticipation-advice>오늘 이렇게 — ' + U.esc(smashAdviceLine(g.advice)) + '</p>' : '') +
      '<details class="fold fold--smash" data-fold="gaze-anticipation">' +
      '<summary class="fold__sum"><span>' + head + ' <small>' + U.esc(g.tierLabel || '') +
      (nDrill ? ' · 드릴 ' + nDrill + '개' : '') +
      '</small></span>' + UI.icon('arrow', 'fold__car') + '</summary>' +
      '<div class="fold__body">' +
      (g.guardLine ? '<p class="planbox__v" data-gaze-anticipation-guard-line>' + U.esc(g.guardLine) + '</p>' : '') +
      (cue ? '<p class="planbox__t mt8">코치 포인트</p><ul class="bullets">' + cue + '</ul>' : '') +
      (drills ? '<p class="planbox__t mt8">' + U.esc(g.tierLabel || '') + ' 드릴</p><ul class="bullets">' + drills + '</ul>' : '') +
      (g.line ? '<p class="planbox__v">' + U.esc(g.line) + '</p>' : '') +
      (g.reason ? '<p class="planbox__v mt8">왜 이렇게 — ' + U.esc(g.reason) + '</p>' : '') +
      (g.note ? '<p class="planbox__v">' + U.esc(g.note) + '</p>' : '') +
      '<p class="planbox__src">' + U.esc(g.sourceShort || g.source) + '</p></div></details></div>';
  }

  /* 어깨 안쪽 회전 & 감속 프로그램 (bm-v1.162.0)
   *   어깨 통증이나 머리 위 샷을 센·긴 날에 관절 보호 접기 안으로 붙습니다.
   *   오늘의 어깨 브레이크(3동작)와 달리 '각도 재기 → 감속 힘 4주 순서 → 다시 재기'만 담고,
   *   같은 스트레칭은 카드 안에서 '한 번만'이라고 밝힙니다. */
  function girdBlock(g) {
    if (!g || !g.on) return '';
    var items = (g.items || []).map(function (it) {
      return '<li><b>' + U.esc(it.name) + '</b> — ' + U.esc(it.how) + '</li>';
    }).join('');
    var weeks = (g.weeks || []).map(function (w) {
      return '<li><b>' + U.esc(w.week) + '</b> — ' + U.esc(w.dose) + '</li>';
    }).join('');
    var measure = (g.measure || []).map(function (m) { return '<li>' + U.esc(m) + '</li>'; }).join('');
    return '<div class="planbox mt8" data-gird="' + U.esc(g.level) + '">' +
      '<p class="planbox__t">' + U.esc(g.title) + ' · ' + U.esc(g.label) + '</p>' +
      '<p class="planbox__v">' + U.esc(g.reason) + '</p>' +
      (items ? '<p class="planbox__t mt8">각도 재고 이렇게</p><ul class="bullets">' + items + '</ul>' : '') +
      (weeks ? '<p class="planbox__t mt8">감속 힘 올리는 순서</p><ul class="bullets">' + weeks + '</ul>' : '') +
      (measure ? '<p class="planbox__t mt8">다시 재는 법</p><ul class="bullets">' + measure + '</ul>' : '') +
      (g.advice ? '<p class="planbox__t mt8">오늘 강도</p><p class="planbox__v">' + U.esc(g.advice) + '</p>' : '') +
      (g.note ? '<p class="planbox__v">' + U.esc(g.note) + '</p>' : '') +
      '<p class="planbox__src">' + U.esc(g.sourceShort || g.source) + '</p></div>';
  }

  /* 관절 보호 체크 (12/9 06:00 동호인 점검으로 정리)
   *  · 예전에는 오늘 '허리'를 남겨도 카드 6장이 모두 펼쳐진 채 몸통 코어가 5번째에 있어
   *    접기를 펼치면 5,000px 넘게 스크롤해야 했습니다.
   *  · 이제 오늘 고른 통증 부위 카드를 맨 위에 세우고, 지난 기록·보조 프로그램은
   *    '지난 기록 · 보조 프로그램 펼쳐 보기' 한 접기에 접어 둡니다(오늘 부위가 없으면 예전 그대로). */
  function guardFold(an) {
    var g = an && an.guard;
    if (!g) return '';
    var blocks = [g.shoulder, g.lower, g.chain, g.arm].filter(function (b) { return b && b.on; });
    /* bm-v1.153.0 — 최근 일지에서 가져온 통증 카드는 뒤로(rank +40), 오늘 고른 부위·오늘 조건은 앞에 */
    blocks.sort(function (a, b) {
      return (a.rank == null ? 99 : a.rank) - (b.rank == null ? 99 : b.rank);
    });
    var pr = an && an.pronation;
    var prHtml = pronationBlock(pr);
    var ak = an && an.ankle;
    var gd = an && an.gird;
    var akHtml = ankleBlock(ak);
    var trHtml = trunkBlock(an && an.trunk);
    var gdHtml = girdBlock(gd);
    if (!blocks.length && !prHtml && !akHtml && !trHtml && !gdHtml) return '';

    /* 카드마다 '오늘 고른 부위로 켜졌는지'를 함께 들고 다닙니다 (today) */
    var items = blocks.map(function (b) {
      return {
        html: guardBlock(b), block: b,
        short: b.label || (b.areas ? b.areas.join('·') : ''),
        today: !!(b.painToday && b.painToday.length)
      };
    });
    if (akHtml) {
      var akItem = { html: akHtml, short: '발목 균형', today: !!(ak && ak.level === 'pain') };
      var lowerAt = -1;
      items.forEach(function (it, i) { if (it.block === g.lower) lowerAt = i; });
      /* 발목 균형 카드는 같은 하체 카드 바로 아래에 붙입니다 — 오늘 발목 통증이면 맨 위로 */
      if (lowerAt >= 0) items.splice(lowerAt + 1, 0, akItem);
      else if (akItem.today) items.unshift(akItem);
      else items.push(akItem);
    }
    if (trHtml) items.push({ html: trHtml, short: '몸통 코어', today: !!(an.trunk && an.trunk.level === 'pain') });
    /* 어깨 프로그램 — 어깨 통증 날은 맨 위, 그 밖엔 맨 아래 (bm-v1.162.0) */
    if (gdHtml) {
      var gdItem = { html: gdHtml, short: '어깨 프로그램', today: !!(gd && gd.level === 'pain') };
      if (gdItem.today) items.unshift(gdItem);
      else items.push(gdItem);
    }

    var todayItems = items.filter(function (it) { return it.today; });
    var restItems = items.filter(function (it) { return !it.today; });
    /* 허리 통증 날은 '몸통 코어 · 허리 보호'를 오늘 카드 맨 앞으로 (연쇄 보호보다 먼저) */
    if (an.trunk && an.trunk.level === 'pain') {
      for (var ti = 0; ti < todayItems.length; ti++) {
        if (todayItems[ti].short === '몸통 코어') {
          if (ti > 0) todayItems.unshift(todayItems.splice(ti, 1)[0]);
          break;
        }
      }
    }
    var painNow = (g.painToday || []).filter(Boolean);
    /* 오늘 고른 부위가 있고 접어 둘 카드도 있으면 — 오늘 카드 먼저, 나머지는 한 접기 */
    var nested = todayItems.length && restItems.length;
    var body = '';
    if (nested) {
      var restNames = restItems.map(function (it) { return it.short || ''; }).filter(Boolean);
      if (prHtml) restNames.push('전완 회내');
      var restLabel = restNames.length > 2
        ? restNames.slice(0, 2).join(' · ') + ' 외 ' + (restNames.length - 2) + '개'
        : restNames.join(' · ');
      body = '<p class="hint guardnow" data-guard-today>' + UI.icon('check') + ' 오늘 고른 <b>' +
        U.esc(painNow.join('·') || todayItems[0].short || '부위') + '</b>부터 확인하세요.</p>' +
        todayItems.map(function (it) { return it.html; }).join('') +
        '<details class="fold fold--ai fold--more" data-fold="guard-more">' +
        '<summary class="fold__sum"><span>지난 기록 · 보조 프로그램 <small>' + U.esc(restLabel) + '</small></span>' +
        '<i class="fold__val">' + restNames.length + '개</i>' + UI.icon('arrow', 'fold__car') + '</summary>' +
        '<div class="fold__body fold__body--nested">' + restItems.map(function (it) { return it.html; }).join('') + prHtml + '</div></details>';
    } else {
      body = items.map(function (it) { return it.html; }).join('');
    }
    var small = [(painNow.length ? '오늘 ' + painNow.join('·') : ''), g.label, (pr && pr.on) ? pr.label : '',
      akHtml ? '발목 균형' : '', trHtml ? '몸통 코어' : '', gdHtml ? '어깨 프로그램' : ''].filter(Boolean).join(' · ');
    return '<details class="fold fold--ai" data-fold="guard">' +
      '<summary class="fold__sum"><span>관절 보호 체크 <small>' + U.esc(small || (pr && pr.title) || '') + '</small></span>' +
      '<i class="fold__val">' + (blocks.length ? blocks.length + '부위' : '교정') + '</i>' + UI.icon('arrow', 'fold__car') + '</summary>' +
      '<div class="fold__body">' + body + (nested ? '' : prHtml) + '</div></details>';
  }

  /* 발목 다시 접질리지 않게 — 균형 3단계 (bm-v1.151.0)
   *   발목·발 통증이나 메모에 접질 이야기가 있을 때만 관절 보호 접기 안에 붙습니다.
   *   논문 수치는 맨 아래 '참고 논문' 한 줄에만 두고, 화면은 동작·횟수만 씁니다. */
  function ankleBlock(a) {
    if (!a || !a.on) return '';
    var steps = (a.steps || []).map(function (s) {
      return '<li><b>' + U.esc(s.name) + '</b> — ' + U.esc(s.how) + '</li>';
    }).join('');
    return '<div class="planbox mt8" data-ankle="' + U.esc(a.level) + '">' +
      '<p class="planbox__t">' + U.esc(a.title) + ' · ' + U.esc(a.label) + '</p>' +
      '<p class="planbox__v">' + U.esc(a.reason) + '</p>' +
      (steps ? '<p class="planbox__t mt8">오늘부터 이 순서로</p><ul class="bullets">' + steps + '</ul>' : '') +
      (a.note ? '<p class="planbox__v">' + U.esc(a.note) + '</p>' : '') +
      '<p class="planbox__src">' + U.esc(a.sourceShort || a.source) + '</p></div>';
  }

  /* 피로가 쌓인 날의 점프 스매시 전환 (bm-v1.83.0)
   *   조건에 맞을 때만 나오는 접기 — 점프 높이↓·착지 충격↑을 쉬운 말로,
   *   바꿔 할 네트 앞·낮은 스텝 드릴을 같이 보여 줍니다. */
  function jumpFold(an) {
    var j = an && an.jump;
    if (!j || !j.on) return '';
    var drills = (j.drills || []).map(function (d) {
      return '<li><b>' + U.esc(d.name) + '</b> ' + U.esc(d.sets) + ' — ' + U.esc(d.method) + '</li>';
    }).join('');
    var guides = (j.guides || []).map(function (g) {
      return '<li><b>' + U.esc(g.name) + '</b> — ' + U.esc(g.how) + '</li>';
    }).join('');
    return '<details class="fold fold--ai" data-fold="jump">' +
      '<summary class="fold__sum"><span>' + U.esc(j.title) + ' <small>피로한 후반 전환</small></span>' +
      '<i class="fold__val">전환</i>' + UI.icon('arrow', 'fold__car') + '</summary>' +
      '<div class="fold__body"><div class="planbox">' +
      '<p class="planbox__v">' + U.esc(j.reason) + '</p>' +
      (drills ? '<p class="planbox__t mt8">오늘은 이렇게 바꿔 보세요</p><ul class="bullets">' + drills + '</ul>' : '') +
      (guides ? '<p class="planbox__t mt8">후반 전환 요령</p><ul class="bullets">' + guides + '</ul>' : '') +
      '<p class="planbox__src">' + U.esc(j.sourceShort || j.source) + '</p></div></div></details>';
  }

  /* 오늘 컨디션 케어 — 수분·체온 + 정신 피로 (bm-v1.101.0)
   *   땀으로 빠지는 만큼 쉬는 시간에 나눠 마시기(1L/시간)와, 머리가 지친 날의 반응 저하(약 7%)를
   *   한 접기에 담았습니다. 둘 다 그날그날 조건에 맞을 때만 나오고, 둘 다 없으면 이 접기는 아예 그리지 않습니다.
   *   (카드를 따로 만들면 접기가 두 칸 늘어나서, 조건이 맞는 날에도 한 칸으로 끝나게 묶었습니다.) */
  function hydrationBlock(h) {
    if (!h || !h.on) return '';
    var tips = (h.tips || []).map(function (t) { return '<li>' + U.esc(t) + '</li>'; }).join('');
    return '<div class="planbox" data-hydration="' + U.esc(h.level) + '">' +
      '<p class="planbox__t">' + U.esc(h.title) + ' · ' + U.esc(h.label) + '</p>' +
      '<p class="planbox__v">' + U.esc(h.reason) + '</p>' +
      (tips ? '<ul class="bullets">' + tips + '</ul>' : '') +
      (h.electrolyte ? '<p class="planbox__v">' + U.esc(h.electrolyte) + '</p>' : '') +
      '<p class="planbox__src">' + U.esc(h.sourceShort || h.source) + '</p></div>';
  }

  /* 경기 사이 회복·보충 (bm-v1.151.0)
   *   하루 2경기 이상 치른 날, 다음 경기까지 남는 시간을 다리 올리기·탄수화물·리워밍으로 쓰게 합니다.
   *   수분 카드 바로 뒤에 붙여 '마시는 것 → 먹는 것 → 다시 깨우기' 순서로 읽힙니다. */
  function betweenBlock(b) {
    if (!b || !b.on) return '';
    var steps = (b.steps || []).map(function (s) {
      return '<li><b>' + U.esc(s.name) + '</b>' +
        (s.min > 0 ? ' (' + s.min + '분)' : '') + ' — ' + U.esc(s.how) + '</li>';
    }).join('');
    return '<div class="planbox mt8" data-between="' + U.esc(b.level) + '">' +
      '<p class="planbox__t">' + U.esc(b.title) + ' · ' + U.esc(b.label) + '</p>' +
      '<p class="planbox__v">' + U.esc(b.reason) + '</p>' +
      (steps ? '<ul class="bullets">' + steps + '</ul>' : '') +
      (b.note ? '<p class="planbox__v">' + U.esc(b.note) + '</p>' : '') +
      '<p class="planbox__src">' + U.esc(b.sourceShort || b.source) + '</p></div>';
  }

  function mentalBlock(m) {
    if (!m || !m.on) return '';
    var steps = (m.steps || []).map(function (s) {
      return '<li><b>' + U.esc(s.name) + '</b> — ' + U.esc(s.how) + '</li>';
    }).join('');
    return '<div class="planbox mt8" data-mental="' + U.esc(m.level) + '">' +
      '<p class="planbox__t">' + U.esc(m.title) + ' · ' + U.esc(m.label) + '</p>' +
      '<p class="planbox__v">' + U.esc(m.reason) + '</p>' +
      (steps ? '<p class="planbox__t mt8">오늘 이렇게 해 보세요</p><ul class="bullets">' + steps + '</ul>' : '') +
      '<p class="planbox__src">' + U.esc(m.sourceShort || m.source) + '</p></div>';
  }

  function stateFold(an) {
    var hyHtml = hydrationBlock(an && an.hydration);
    var mfHtml = mentalBlock(an && an.mental);
    var btHtml = betweenBlock(an && an.between);
    if (!hyHtml && !mfHtml && !btHtml) return '';
    var parts = [];
    if (hyHtml) parts.push('수분');
    if (btHtml) parts.push('경기 사이');
    if (mfHtml) parts.push('머리 피로');
    return '<details class="fold fold--ai" data-fold="state">' +
      '<summary class="fold__sum"><span>오늘 컨디션 케어 <small>' + U.esc(parts.join(' · ')) + '</small></span>' +
      '<i class="fold__val">' + parts.length + '가지</i>' + UI.icon('arrow', 'fold__car') + '</summary>' +
      '<div class="fold__body">' + hyHtml + btHtml + mfHtml + '</div></details>';
  }

  /* 실전 선수 오프코트 루틴 — 코트 날 · 웨이트 날 순서 + 코어·허리 보강 3종 + 자전거 40분 */
  function offcourtFold(an) {
    var oc = an && an.offcourt;
    if (!oc || !oc.days || !oc.days.length) return '';
    var days = oc.days.map(function (d) {
      var steps = d.steps.map(function (s) {
        return '<li><b>' + U.esc(s.name) + '</b>' + (s.min > 0 ? ' (' + s.min + '분)' : '') +
          ' — ' + U.esc(s.how) + '</li>';
      }).join('');
      return '<div class="planbox mt8"><p class="planbox__t">' + U.esc(d.title) + '</p>' +
        '<p class="planbox__v">' + U.esc(d.order) + '</p>' +
        '<ul class="bullets">' + steps + '</ul></div>';
    }).join('');
    var core = oc.core && oc.core.items && oc.core.items.length
      ? '<div class="planbox mt8"><p class="planbox__t">' + U.esc(oc.core.title) + ' · ' + oc.core.items.length + '종</p>' +
        '<p class="planbox__v">' + U.esc(oc.core.when) + '</p>' +
        '<ul class="bullets">' + oc.core.items.map(function (it) {
          return '<li><b>' + U.esc(it.name) + '</b> ' + U.esc(it.sets) + ' — ' + U.esc(it.how) + '</li>';
        }).join('') + '</ul></div>'
      : '';
    var endurance = oc.endurance
      ? '<div class="planbox mt8"><p class="planbox__t">' + U.esc(oc.endurance.title) + ' · ' + oc.endurance.min + '분</p>' +
        '<p class="planbox__v">' + U.esc(oc.endurance.when) + '</p>' +
        '<p class="planbox__v">' + U.esc(oc.endurance.how) + '</p></div>'
      : '';
    return '<details class="fold fold--ai" data-fold="offcourt">' +
      '<summary class="fold__sum"><span>' + U.esc(oc.title) + ' <small>코트 날 · 웨이트 날 순서</small></span>' +
      '<i class="fold__val">' + (oc.days.length + (oc.core ? 1 : 0)) + '가지</i>' + UI.icon('arrow', 'fold__car') + '</summary>' +
      '<div class="fold__body">' +
      '<p class="planbox__v">' + U.esc(oc.note) + '</p>' +
      days + core + endurance +
      '<p class="planbox__v">' + U.esc(oc.disciplineNote) + '</p>' +
      '<p class="planbox__v">근거 · ' + U.esc(oc.source) + '</p>' +
      '</div></details>';
  }

  /* 실전 감각연습 + 오후 보강 웨이트 (bm-v1.68.0)
   *   오전 코트 3블록(몸풀기 5분 → 2대1 30분 → 뒷코트 10분) · 오후 웨이트 3묶음(코어·허리 → 하체 → 상체·팔)
   *   선수 용어는 쉬운 설명을 뒤에 붙여, 동호인·초보자도 한 눈에 알아보게 합니다. */
  function senseFold(an) {
    var s = an && an.sense;
    if (!s || !s.court || !s.court.blocks || !s.court.blocks.length) return '';
    var blocks = s.court.blocks.map(function (b) {
      var parts = (b.parts && b.parts.length)
        ? '<br>' + b.parts.map(function (p) { return '<b>' + U.esc(p.name) + '</b> — ' + U.esc(p.how); }).join('<br>')
        : '';
      var point = b.point ? '<br><span class="planbox__v">' + U.esc(b.point) + '</span>' : '';
      return '<li><b>' + U.esc(b.name) + '</b>' +
        (b.min > 0 ? ' (' + U.esc(b.sides || (b.min + '분')) + ')' : '') +
        ' — ' + U.esc(b.how) + parts + point + '</li>';
    }).join('');
    var groups = (s.weight && s.weight.groups ? s.weight.groups : []).map(function (g) {
      return '<p class="planbox__v mt8"><b>' + U.esc(g.name) + '</b></p>' +
        '<ul class="bullets">' + g.items.map(function (it) {
          return '<li><b>' + U.esc(it.name) + '</b>' +
            (it.load ? ' · ' + U.esc(it.load) : '') +
            (it.sets ? ' · ' + U.esc(it.sets) : '') +
            ' — ' + U.esc(it.how) + '</li>';
        }).join('') + '</ul>';
    }).join('');
    return '<details class="fold fold--ai" data-fold="sense">' +
      '<summary class="fold__sum"><span>' + U.esc(s.title) + ' <small>오전 코트 · 오후 웨이트</small></span>' +
      '<i class="fold__val">2가지</i>' + UI.icon('arrow', 'fold__car') + '</summary>' +
      '<div class="fold__body">' +
      '<p class="planbox__v">' + U.esc(s.note) + '</p>' +
      '<div class="planbox mt8"><p class="planbox__t">' + U.esc(s.court.title) + ' · ' + U.esc(s.court.total) + '</p>' +
      '<p class="planbox__v">' + U.esc(s.court.order) + '</p>' +
      '<ul class="bullets">' + blocks + '</ul></div>' +
      (groups
        ? '<div class="planbox mt8"><p class="planbox__t">' + U.esc(s.weight.title) + ' · ' + U.esc(s.weight.total) + '</p>' +
          '<p class="planbox__v">' + U.esc(s.weight.order) + '</p>' + groups + '</div>'
        : '') +
      (s.weight && s.weight.loadGuide ? '<p class="planbox__v">무게 안내 · ' + U.esc(s.weight.loadGuide) + '</p>' : '') +
      (s.weight && s.weight.stop ? '<p class="planbox__v">안전 · ' + U.esc(s.weight.stop) + '</p>' : '') +
      (s.focus ? '<p class="planbox__v">' + U.esc(s.focus.text) + '</p>' : '') +
      '<p class="planbox__v">' + U.esc(s.levelNote) + '</p>' +
      '<p class="planbox__v">' + U.esc(s.disciplineNote) + '</p>' +
      '<p class="planbox__v">근거 · ' + U.esc(s.source) + '</p>' +
      '</div></details>';
  }

  function analysisCard(an, state) {
    if (!an) return '';
    var drills = (an.drills && an.drills.drills) || [];
    var gp = an.gradePlan;
    var pb = an.playbook;
    var warn = (an.risk || []).filter(function (r) { return r.level !== 'ok'; })[0] || null;
    return '' +
      '<section class="card card--ai" data-region="analysis">' +
      '<header class="card__head">' +
      '<div class="ai-badge">' + UI.icon('spark') + '배드민턴 AI</div>' +
      '</header>' +
      '<div class="ai-top">' + scoreRing(an.score) +
      '<div class="ai-top__text"><p class="ai-headline">' + U.esc(an.headline) + '</p>' +
      '<p class="ai-sub">다음 목표 · <strong>' + U.esc(an.focus) + '</strong></p></div></div>' +
      metricStrip(an) +
      /* 2026-11-30 — 저장 직후 공유 초대는 AI 분석 카드 안 이 한 곳에만 둡니다.
       * (예전에는 화면 아래 띄운 바 + 이 카드 안 배너로 두 번 떴습니다) */
      (state && state.ui && state.ui.lastSavedLog
        ? shareNowHtml(state, state.ui.lastSavedLog)
        : '') +
      (warn ? '<div class="risk risk--' + warn.level + '">' + UI.icon('alert') +
        '<span>' + U.esc(warn.text) + '</span></div>' : '') +
      '<h3 class="sec-title">' + UI.icon('check') + '추천 드릴</h3>' +
      /* 통증 부위에 부담 큰 드릴을 바꿨으면 왜 바뀌었는지 먼저 한 줄 (bm-v1.72.0) */
      (an.drills && an.drills.note
        ? '<p class="hint drill__swap" data-drill-swap>' + UI.icon('alert') + ' ' + U.esc(an.drills.note) + '</p>' : '') +
      (recoveryModeOf(an) ? '' : easyGuide(an, drills)) +
      '<ol class="drills drills--core">' + drills.map(function (d, i) {
        return '<li class="drill drill--core"><div class="drill__no">' + (i + 1) + '</div><div class="drill__body">' +
          '<div class="drill__top"><strong>' + U.esc(d.name) + '</strong><span class="pill pill--ghost">' + U.esc(d.sets) + '</span></div>' +
          '<p class="drill__method">' + U.esc(d.method) + '</p>' +
          '<div class="drill__foot">' + timerWidget('drill:' + i, d.name) + '</div></div></li>';
      }).join('') + '</ol>' +
      (recoveryModeOf(an)
        /* 통증·회복 우선 날: 진단 → 관절 보호 → 맞춤 처방만 펼쳐 두고 나머지는 한 접기에 */
        ? analysisDetails(an, D.partnerStats(((state && state.data && state.data.records) || []), { limit: 3 })) +
          guardFold(an) + careFold(an) +
          moreFold([
            [preventFold(an), '예방 워밍업'],
            [stateFold(an), '컨디션 케어'],
            [weekFold(an), '이번 주 플랜'],
            [extraFold(gp, pb, true), '급수 플랜']
          ])
        : analysisDetails(an, D.partnerStats(((state && state.data && state.data.records) || []), { limit: 3 })) +
          preventFold(an) +
          jumpFold(an) +
          stateFold(an) +
          guardFold(an) +
          proFold(an) +
          weekFold(an) +
          careFold(an) +
          extraFold(gp, pb)) +
      '</section>';
  }

  /* 약점이 드라이브·헤어핀·스매시·클리어·언더와 맞물리면
   * 초보용 원문(쉬운 설명)을 먼저 펼쳐 두고, 그 아래에 논문 근거 드릴을 잇습니다.
   * (옛 약점 탭의 순서 그대로 — 왜 이렇게 하는지 → 어떻게 하는지) */
  function easyGuide(an, drills) {
    if (!BM.beginner) return '';
    /* bm-v1.135.0 — 무릎·발목 통증(또는 회복 우선 날)로 드릴이
     * 상체·스트레칭·회복으로 바뀐 날에는 기술 설명을 붙이지 않습니다.
     * 예전에는 '무릎 쉬기' 안내 바로 아래에 '"처음이라면 · 쉬운 설명 드라이브"'가
     * 함께 붙어 흐름을 끊었습니다(2026-12-03 18시 점검). */
    var names = (drills || []).map(function (d) { return d.name; });
    var todayWeak = (an.todayWeak || []).filter(Boolean);
    /* 2026-12-24 18:00 점검 — 오늘 고른 약점(예: 드롭)이 있으면 그것부터 쉬운 설명에 답니다.
     * 예전에는 지난 일지의 반복 약점(스매시)까지 붙어 '드롭' 대신 '스매시'만 보였습니다.
     * 오늘 고른 약점이 기술 가이드 5종에 없으면 용어 사전 원문(드롭 등)을 쉬운 설명으로 씁니다. */
    if (!recoveryModeOf(an)) names = names.concat(todayWeak.length ? todayWeak : (an.weakness || []));
    return BM.beginner.easyGuideHtml(names, { terms: true });
  }

  /* 공유 미리보기 — 일지에서 시간·훈련·전적만 담백하게 */
  function sharePreview(e) {
    var games = (e.games && e.games.length) ? e.games : (e.score ? [e.score] : []);
    var sum = D.gamesSummary(games);
    return [U.shortDay(e.date || U.ymd()), (e.minutes ? e.minutes + '분' : ''), ((e.done || []).join('·')),
      (sum.count ? sum.count + '경기 ' + sum.wins + '승 ' + sum.losses + '패' : '')].filter(Boolean).join(' · ');
  }


  /* 저장 직후 스트립 (bm-v1.80.0 → 2026-11-30 한 곳 → bm-v1.135.0 요약 문구)
   * 화면 아래 띄우던 중복 바를 걷어내고, 저장 직후 공유 입구는 이 카드 한 곳만 남겼습니다. */
  function shareNowHtml(state, rec) {
    var rc = BM.racketcustom;
    var gain = rc ? rc.pointsToday(state) : 0;
    var rkOn = !BM.sharecard || typeof BM.sharecard.racketOn !== 'function' ? true : BM.sharecard.racketOn();
    /* bm-v1.120.0 — 카드 안에 또 상자를 넣고 버튼 3개를 쌓던 자리를,
     *  담백한 한 덩어리로 바꿨습니다(위 구분선 하나 + 큰 버튼 하나 + 조용한 보조 줄).
     *  버튼·문구·data-act는 그대로이고 배치만 가볍게 했습니다. */
    return '<div class="sharebar sharebar--now" data-region="share">' +
      '<div class="sharebar__top">' +
        '<span class="sharebar__rk" aria-hidden="true">' + (rc ? rc.miniHtml(rc.customOf(state.me), { level: 'prime' }) : '') + '</span>' +
        '<div class="sharebar__hd"><p class="sharebar__t">📸 방금 쓴 오늘 운동 그대로 공유하기</p>' +
        '<p class="sharebar__s">' + U.esc(L.shareNowSummary(rec)) + (gain ? ' · +' + gain + 'P' : '') + '</p></div>' +
        '<button type="button" class="sharebar__x" data-act="dismiss-share" aria-label="이번 공유 카드 닫기">✕</button>' +
      '</div>' +
      '<div class="sharebar__acts">' +
        '<button type="button" class="btn btn--primary grow" data-act="share-card" data-sc-mode="today" data-sc-design="smash">' + UI.icon('camera') + '스매시 임팩트 공유 카드 열기</button></div>' +
      '<button type="button" class="sharebar__alt" data-act="share-log">' + UI.icon('community') + '커뮤니티에 오늘 운동 공유</button>' +
      /* bm-v1.112.0 — 카드를 열기 전에 '내 3D 라켓'을 넣을지 바로 고릅니다(설정은 기기에 기억) */
      '<button type="button" class="sharebar__rkbtn' + (rkOn ? ' is-on' : '') + '" data-act="toggle-racket"' +
        ' aria-pressed="' + (rkOn ? 'true' : 'false') + '"' +
        ' title="내 커스텀 라켓·세트 배지·그립 각인을 공유 카드에 함께 담아요">' +
        '<span aria-hidden="true">🏸</span>내 3D 라켓 함께 담기 <b>' + (rkOn ? '켜짐' : '꺼짐') + '</b></button>' +
      '<p class="sharebar__hint">' + (rkOn
        ? '누르면 공유 카드 미리보기가 열려요 · 내 라켓이 터지는 스매시 임팩트 카드'
        : '누르면 공유 카드 미리보기가 열려요 · 라켓 없이 기록만 담백하게') + '</p></div>';
  }






  function quickFillSig(state) {
    var rec = L.lastFillSource(state);
    var last = justSavedFillSource(state);
    /* 2026-12-09 — 저장 직후 '방금 저장한 오늘 기록' 줄이 그 자리에서 서도록,
     *  방금 저장한 일지도 서명에 넣습니다(예전엔 지난 운동만 보아 새 줄이 늦게 떴습니다).
     * 2026-12-22 — 폼에 채운 값이 생기고 사라질 때 '비우기' 버튼도 바로 따라오게 그 여부를 더합니다.
     * 2026-12-29 06:00 점검 ② — '비우기'는 채우기 버튼으로 채운 값이 그대로일 때만 보이므로 그 여부도 더합니다. */
    return (rec ? String(rec.id || '') + '|' + String(rec.date || '') : '') +
      '#' + (last ? String(last.id || '') : '') +
      '#' + (hasFillValues(state) ? '1' : '0') +
      '#' + (quickFilled(state) ? '1' : '0') +
      '#' + ((state && state.ui && state.ui.quickFill && state.ui.quickFill.from) || '') +
      /* 2026-12-30 12:00 점검 ② — 수정 모드로 들어가고 나올 때 그 자리에서 채우기 줄이 사라지고 돌아오게 */
      '#' + ((state && state.ui && state.ui.editLogId) ? String(state.ui.editLogId) : '');
  }

  /* 저장 직후에만 폼 맨 위에 남기는 한 줄 (bm-v1.135.0)
   * 칸이 비워진 것이 '저장이 안 됐다'로 보이지 않게, 방금 저장한 요약과 다음 할 일을 알려 줍니다.
   * 새 값을 하나라도 고르면 setDraft가 lastSavedLog를 지워 이 줄도 함께 사라집니다.
   * bm-v1.153.0 — 요약 끝 항목(예: '스트록')과 다음 안내가 '스트록아래'처럼 붙어 읽히지 않게
   *   요약을 한 문장으로 닫고(.), 다음 안내는 별도 줄(savednote__next)로 내렸습니다. */
  function savedNote(state) {
    var rec = state && state.ui && state.ui.lastSavedLog;
    if (!rec) return '';
    var sum = L.fillSummary(rec);
    return '<div class="savednote" data-log-saved role="status">' + UI.icon('check') +
      '<span><b>방금 저장했어요.</b>' + (sum ? ' <span class="savednote__sum">' + U.esc(sum) + '.</span>' : '') +
      '<span class="savednote__next">아래 칸은 새 일지용으로 비워 뒀어요 — 오늘 한 번 더 쳤다면 이어서 적어 주세요.</span></span></div>';
  }

  /* 2026-12-04 — 날이 바뀌어 되살린 초안 안내
   *  날짜 추천 메모가 어제로 남아 있으면 오늘 일지를 어제 날짜로 저장하기 쉽습니다.
   *  내용은 그대로 두고 날짜 칸만 오늘로 맞춘 뒤, 이 작은 줄로 사실을 알려 줍니다. */
  function draftCarryBlock(state) {
    var c = state && state.ui && state.ui.draftCarry;
    if (!c || !c.from || !c.to) return '';
    var when = U.relDay(c.from) || U.shortDay(c.from);
    return '<div data-draft-carry>' +
      '<div class="pp__note pp__note--info">' + UI.icon('clock') +
      '<span><b>' + U.esc(when + '(' + U.shortDay(c.from) + ')') + ' 쓰던 초안을 이어 왔어요.</b> ' +
      '날짜 칸은 오늘(' + U.esc(U.shortDay(c.to)) + ')로 맞춰 두었어요.</span></div>' +
      '<div class="row mt8 gap8">' +
      '<button type="button" class="linkbtn" data-act="draft-carry-back">' + U.esc(U.shortDay(c.from)) + ' 기록으로 남기기</button>' +
      '<button type="button" class="linkbtn" data-act="draft-carry-ok">확인</button>' +
      '</div></div>';
  }

  /* 자리(슬롯)는 늘 있고 내용만 바뀍니다 — 첫 일지를 저장하는 순간 그 자리에서 버튼이 나타나고,
   * 새 일지를 저장하면 안내하는 '지난 운동'도 그 일지로 바뀍니다(화면을 통째로 다시 그리지 않음). */
  function quickFillSlot(state) {
    return '<div data-quickfill-slot data-sig="' + U.esc(quickFillSig(state)) + '">' + quickFillBar(state) + '</div>';
  }

  /* 2026-12-22 저녁 점검 ② — 채우기로 채운 값을 한 번에 비우는 작은 버튼.
   *  · 2026-12-29 06:00 점검 ② — 이 버튼은 '지난 운동 그대로 채우기'(또는 '방금 저장한 오늘 기록 그대로
   *    채우기')로 채운 값이 그대로 남아 있을 때만 보입니다. 스트록 하나를 직접 눌러 적은 값까지
   *    '지난 운동에서 채운 값'처럼 보여 어디까지 지워지는지 헷갈리던 문제를 없앴습니다.
   *    → state.ui.quickFill = { from: 'last' | 'saved', snap: fillSnapOf(draft) } 를 채우기 버튼이 기록하고,
   *      지금 초안의 다섯 칸(완료 훈련·약점·시간·컨디션·강도) 지문이 그대로일 때만 '비우기'를 보입니다.
   *      하나라도 고치거나 지우면 지문이 달라져 버튼이 사라집니다.
   *  · 비울 때는 컨디션 5단계(라디오) 선택도 함께 풀립니다(cond = null → 구간 카드 다시 그리면 선택 없음).
   *  · 잘못 눌렀으면 토스트의 '되돌리기'로 비우기 전 값을 그대로 되살립니다. */
  function hasFillValues(state) {
    var d = (state && state.drafts && state.drafts.log) || {};
    return !!((d.done && d.done.length) || (d.weakness && d.weakness.length) ||
      (d.minutes != null && d.minutes !== '') || (d.cond != null && d.cond !== '') ||
      (d.intensity != null && d.intensity !== ''));
  }
  /* 채우기가 채우는 다섯 칸의 값 지문 — 값이 하나라도 바뀌면 달라집니다 */
  function fillSnapOf(d) {
    d = d || {};
    return JSON.stringify([
      (d.done || []).slice(), (d.weakness || []).slice(),
      d.minutes == null ? '' : d.minutes,
      d.cond == null ? '' : d.cond,
      d.intensity == null ? '' : d.intensity
    ]);
  }
  /* 채우기 버튼으로 채운 값이 아직 그대로 남아 있는지 (직접 입력한 값만 있으면 false) */
  function quickFilled(state) {
    var q = state && state.ui && state.ui.quickFill;
    if (!q || !q.snap || !hasFillValues(state)) return false;
    var d = (state && state.drafts && state.drafts.log) || {};
    return fillSnapOf(d) === q.snap;
  }
  function quickFillClearPatch() {
    return { cond: null, intensity: null, minutes: null, done: [], weakness: [] };
  }
  function quickClearBtn(from) {
    var label = from === 'saved' ? '방금 저장한 기록에서 채운 값 비우기' : '지난 운동에서 채운 값 비우기';
    return '<button type="button" class="quickfill__clear" data-act="quick-fill-clear"' +
      ' aria-label="' + label + '">비우기</button>';
  }

  /* 저장 직후 채우기 줄 (2026-12-11 18:00 → 2026-12-13 18:00 점검)
   *  · 12-11: 큰 단추를 한 개로 줄였지만, 저장 직후 큰 단추가 '오늘 일지' 입력칸 위를
   *    차지해 다음 일지를 적기 번잡했습니다(방금 저장한 내용을 바로 다시 채울 일은 드뭅니다).
   *  · 12-13: 저장 직후에는 **큰 단추를 아예 빼고**, 같은 카드 아래 작은 글씨 한 줄로만
   *    필요한 두 가지만 남깁니다(지난 운동 그대로 채우기 · 방금 저장한 기록 이어 쓰기).
   *    새 값을 하나라도 고르면 이 줄도 함께 사라집니다. */
  function quickFillBar(state) {
    /* 2026-12-30 12:00 점검 ② — 과거 일지를 고치는 중에는 '지난 운동 그대로 채우기'를 숨깁니다.
     *  수정 중인 기록 위에 다른 날짜의 값을 덮어쓰지 못하게, 채우기·비우기 줄 자체를 그리지 않습니다.
     *  새 일지 작성 모드(editLogId 없음)에서는 예전처럼 그대로 보입니다. */
    if (state && state.ui && state.ui.editLogId) return '';
    var rec = L.lastFillSource(state);
    var patch = rec ? L.fillPatchOf(rec) : null;
    var hasPrimary = !!(rec && patch && Object.keys(patch).length);
    var last = justSavedFillSource(state);
    if (last && rec && String(last.id) === String(rec.id)) last = null;
    var qFrom = (state && state.ui && state.ui.quickFill && state.ui.quickFill.from) || 'last';
    var hasClear = quickFilled(state);
    var clearBtn = hasClear ? quickClearBtn(qFrom) : '';
    if (!hasPrimary && !last && !hasClear) return '';
    /* 저장 직후 — 큰 단추 없이 작은 줄 하나(링크 두 개는 각각 한 덩어리로 묶어 줄바꿈) */
    if (state && state.ui && state.ui.lastSavedLog && (hasPrimary || last)) {
      var links = [];
      if (hasPrimary) {
        links.push('<span class="quickfill__link"><span class="quickfill__alti" aria-hidden="true">⚡</span>' +
          '<button type="button" class="linkbtn" data-act="quick-fill"' +
          ' aria-label="지난 운동 그대로 채우기">지난 운동 그대로 채우기 · ' +
          U.esc(U.shortDay(rec.date) + (rec.minutes ? ' · ' + rec.minutes + '분' : '')) + '</button></span>');
      }
      if (last) {
        links.push('<span class="quickfill__link"><span class="quickfill__alti" aria-hidden="true">📝</span>' +
          '<button type="button" class="linkbtn" data-act="quick-fill-last"' +
          ' aria-label="방금 저장한 오늘 기록 그대로 채우기">방금 저장한 오늘 기록 그대로 채우기</button></span>');
      }
      return '<div class="quickfill quickfill--saved" data-quickfill>' +
        '<p class="quickfill__alt">' + links.join('') + '</p>' +
        (clearBtn ? '<div class="quickfill__row quickfill__row--clear">' + clearBtn + '</div>' : '') + '</div>';
    }
    var prevBtn = hasPrimary
      ? '<button type="button" class="quickfill__btn" data-act="quick-fill"' +
        ' aria-label="지난 운동 그대로 채우기">' +
        '<span class="quickfill__ico" aria-hidden="true">⚡</span>' +
        '<span class="quickfill__t"><b>지난 운동 그대로 채우기</b>' +
        '<small>' + U.esc(L.fillSummary(rec)) + '</small></span>' +
        UI.icon('arrow', 'quickfill__car') + '</button>'
      : '';
    if (!prevBtn && last) {
      /* 오늘 첫 저장 뒤 — 지난 운동이 없으면 큰 단추 없이 작은 줄만 */
      return '<div class="quickfill quickfill--saved" data-quickfill>' +
        '<p class="quickfill__alt"><span class="quickfill__link">' +
        '<span class="quickfill__alti" aria-hidden="true">📝</span>' +
        '<button type="button" class="linkbtn" data-act="quick-fill-last"' +
        ' aria-label="방금 저장한 오늘 기록 그대로 채우기">방금 저장한 오늘 기록 그대로 채우기</button></span></p>' +
        (clearBtn ? '<div class="quickfill__row quickfill__row--clear">' + clearBtn + '</div>' : '') + '</div>';
    }
    if (!prevBtn) {
      /* 지난 운동 단추는 없지만 '방금 저장한 기록 그대로 채우기'로 채운 값이 남아 있을 때 — 비우기 버튼만 보여 줍니다 */
      return '<div class="quickfill quickfill--onlyclear" data-quickfill>' +
        '<div class="quickfill__row quickfill__row--end">' + clearBtn + '</div></div>';
    }
    return '<div class="quickfill" data-quickfill>' +
      '<div class="quickfill__row">' + prevBtn + clearBtn + '</div></div>';
  }

  /* 방금 저장한 오늘 일지 — 채울 값이 하나라도 있을 때면 "한 번 더" 칠 때 바로 이어 쓸 수 있게.
   *  · 새 값을 하나라도 고르면 store 가 lastSavedLog 를 지우므로, 이 줄도 함께 사라집니다. */
  function justSavedFillSource(state) {
    var rec = state && state.ui && state.ui.lastSavedLog;
    if (!rec || !rec.id) return null;
    return Object.keys(L.fillPatchOf(rec)).length ? rec : null;
  }

  function shareRecordOf(state, entry) {
    if (entry === 'log-hero') return L.latestRecord(state);
    return (state && state.ui && state.ui.lastSavedLog) || null;
  }

  /* ============================================================
   * 초보자 4주 루틴 체크리스트
   *  - 라켓을 처음 잡는 사람이 일지 화면 첫머리에서 바로 찾도록 히어로 카드 아래에 둡니다.
   *  - 기본은 한 줄 요약으로 접혀 있어서(2026-11-19) 일지 입력 폼이 첫 화면에 바로 보입니다.
   *    요약줄을 누르면 4주 체크리스트가 펼쳐지고, 펼친 상태는 화면을 다시 그려도 유지됩니다.
   *  - 체크는 계정별로 기기에 저장됩니다(store.routine).
   *  - 표시 선택(state.routinePref): null이면 '시작할까요?' 선택 카드, true면 체크리스트,
   *    false면 카드 자체를 숨깁니다. 무엇을 보여 줄지는 routineBlock()이 정합니다.
   * ============================================================ */
  var routineOpen = false;   /* 루틴 카드를 펼쳤는지 (탭을 옮겼다 와도 기억) */
  var rtnFocusTimer = null;

  /* 2026-12-30 06:00 점검 ① — '다음 연습'을 눌러 옮겨 온 항목으로 부드럽게 스크롤하고 잠시 강조합니다.
   *  · 주차 탭이 바뀌면 카드가 다시 그려진 뒤라 새 항목을 찾아야 하므로 다시 그린 다음에 부릅니다. */
  function focusRoutineItem(root, id) {
    if (!root || !id) return false;
    var safeId = String(id).replace(/[^a-zA-Z0-9_-]/g, '');
    var cb = root.querySelector('[data-rtn-item="' + safeId + '"]');
    if (!cb) return false;
    var li = cb.closest ? cb.closest('.rtn__item') : null;
    var target = li || cb;
    try { target.scrollIntoView({ behavior: 'smooth', block: 'center' }); }
    catch (e) { try { target.scrollIntoView(); } catch (e2) { /* 아주 옛 웹뷰 */ } }
    if (li) {
      li.classList.remove('is-target');
      li.classList.add('is-target');
    }
    try { cb.focus({ preventScroll: true }); }
    catch (e) { try { cb.focus(); } catch (e2) { /* 아주 옛 웹뷰 */ } }
    if (rtnFocusTimer && typeof window !== 'undefined') window.clearTimeout(rtnFocusTimer);
    if (typeof window !== 'undefined') {
      rtnFocusTimer = window.setTimeout(function () {
        var on = root.querySelector('.rtn__item.is-target');
        if (on) on.classList.remove('is-target');
        rtnFocusTimer = null;
      }, 2400);
    }
    return true;
  }

  /* '아직 안 고름' 상태에서 보여 주는 선택 카드
   *  v1.35: 첫 화면이 길어지지 않게 한 장을 160px쯤으로 줄였습니다 —
   *  큰 지표 상자 3개를 한 줄 메타 칩으로, 세로로 쌓인 두 버튼을 한 줄로.
   *  알려 주던 정보(4주·연습 13개·하루 15~25분·주 2~3회)는 그대로입니다. */
  function routineAskCard(state) {
    return '' +
      '<section class="card card--rtn-ask" data-region="routine" data-sig="' + U.esc(routineSig(state)) + '">' +
      '<div class="ask__head">' +
      '<span class="ask__eyebrow">' + UI.icon('spark') + '처음 시작하는 분께</span>' +
      '<h2 class="ask__t">초보자 4주 루틴, 같이 시작할까요?</h2>' +
      /* 2026-12-27 점심 점검 ③ — 상단 부제·주차 안내와 같은 시간 범위(하루 15~25분)로 맞춥니다 */
      '<p class="ask__s">라켓을 처음 잡아도 괜찮아요. 하루 15~25분이면 기본기를 하나씩 익힐 수 있어요.</p>' +
      '<div class="ask__meta">' +
      '<span><b>4주</b> 과정</span><span>연습 <b>13개</b></span><span>주 <b>2~3회</b></span>' +
      '</div>' +
      '</div>' +
      '<div class="ask__btns">' +
      '<button type="button" class="btn btn--primary" data-act="routine-start">초보자 루틴 시작하기</button>' +
      '<button type="button" class="btn btn--ghost" data-act="routine-skip">괜찮아요, 건너뛰기</button>' +
      '</div>' +
      '<p class="ask__note">나중에 MY에서 언제든 켜고 끌 수 있어요</p>' +
      '</section>';
  }

  /* 2026-12-22 아침 점검 ③ — 표시 선택이 비어 있으면(null) 유형 기본값을 따릅니다.
   *  · 초보 유형 → 체크리스트 / 동호인·선수·코치 유형 → 숨김
   *  · 유형도 아직 고르지 않았으면 '시작할까요?' 선택 카드
   *  · routinePref가 없는 예전 state(undefined)는 예전처럼 체크리스트 */
  function routineMode(state) {
    var pref = (state || {}).routinePref;
    if (pref === undefined) return 'on';
    var vis = (BM.domain && BM.domain.routineVisible)
      ? BM.domain.routineVisible(state && state.me, pref)
      : (pref === true ? true : pref === false ? false : null);
    if (vis === true) return 'on';
    if (vis === false) return 'off';
    return 'ask';
  }

  function routineSig(state) {
    var map = (state && state.routine) || {};
    var done = Object.keys(map).filter(function (k) { return map[k]; }).sort().join(',');
    return routineMode(state) + '|' + ((state.ui && state.ui.routineWeek) || 0) + '|' + done;
  }

  function routineCard(state) {
    var R = BM.routine;
    if (!R) return '';
    var map = (state && state.routine) || {};
    var st = R.stats(map);
    var picked = (state.ui && state.ui.routineWeek) || 0;
    var weekNo = picked ? picked : R.currentWeek(map);
    var week = R.weekOf(weekNo);
    var ws = R.weekStats(week, map);
    var next = R.nextItem(map);

    var weekChips = st.weeks.map(function (w) {
      var on = w.no === weekNo;
      return '<button type="button" class="rtn__wk' + (on ? ' is-on' : '') + (w.complete ? ' is-done' : '') + '"' +
        ' data-rtn-week="' + w.no + '" aria-pressed="' + (on ? 'true' : 'false') + '">' +
        w.no + '주차<i>' + w.done + '/' + w.total + '</i>' +
        (w.complete ? '<b aria-hidden="true">✓</b>' : '') + '</button>';
    }).join('');

    var items = week.items.map(function (it) {
      var done = !!map[it.id];
      return '<li class="rtn__item' + (done ? ' is-done' : '') + '">' +
        '<label class="rtn__lab">' +
        '<input type="checkbox" data-rtn-item="' + it.id + '"' + (done ? ' checked' : '') +
        ' aria-label="' + U.esc(it.name) + '">' +
        '<span class="rtn__text">' +
        '<span class="rtn__name">' + U.esc(it.name) + '<small>' + it.min + '분</small></span>' +
        '<span class="rtn__how">' + U.esc(it.how) + '</span>' +
        /* 2026-12-07 12시 점검 — 라벨과 본문이 붙어 읽히지 않게 배지로 떼어 둡니다 */
        '<span class="rtn__point"><b class="rtn__point-t">감 잡는 포인트</b>' +
        '<span class="rtn__point-b">' + U.esc(it.point) + '</span></span>' +
        '</span></label></li>';
    }).join('');

    /* 2026-12-30 06:00 점검 ① — '다음 연습' 줄을 눌러 바로 그 주차·항목으로 이동합니다.
     *  · 지금 보고 있는 주차와 다르면 그 주차 탭으로 먼저 옮기고, 같은 주차면 스크롤만 합니다. */
    var nextLine = st.complete
      ? '<p class="rtn__next is-done">' + UI.icon('check') + '13개 모두 완료했어요. 4주 동안 수고했어요!</p>'
      : '<button type="button" class="rtn__next rtn__next--go" data-act="rtn-goto-next"' +
        ' data-rtn-next-week="' + next.week + '" data-rtn-next-item="' + U.esc(next.id) + '"' +
        ' aria-label="다음 연습 ' + next.week + '주차 ' + U.esc(next.name) + '로 이동">' +
        UI.icon('arrow') + '<span>다음 연습 · ' + next.week + '주차 ' + U.esc(next.name) + '</span>' +
        UI.icon('arrow', 'rtn__next-car') + '</button>';

    /* 접힌 한 줄 요약 — 지금 상태와 다음에 할 한 가지만 */
    var sumNext = st.complete
      ? '4주 동안 수고했어요'
      : '다음 · ' + next.name;

    return '<section class="card card--rtn" data-region="routine" data-sig="' + U.esc(routineSig(state)) + '">' +
      '<details class="rtn" data-rtn' + (routineOpen ? ' open' : '') + '>' +
      '<summary class="rtn__sum">' +
      '<span class="rtn__sum-main">' +
      '<span class="rtn__sum-t">' + UI.icon('check') + '초보자 4주 루틴' +
      '<span class="pill pill--ghost">왕초보</span></span>' +
      '<span class="rtn__sum-s">' + U.esc(sumNext) + '</span></span>' +
      '<span class="rtn__sum-n"><b>' + st.done + '</b>/' + st.total + '</span>' +
      UI.icon('arrow', 'rtn__car') +
      '</summary>' +
      '<div class="rtn__body">' +
      '<p class="rtn__sub">' + U.esc(R.SUB) + '</p>' +
      /* 2026-12-07 12시 점검 — 루틴을 펼치면 오늘 일지가 한참 아래로 밀려서 펼친 첫 화면에서
       *  바로 일지로 건너갈 수 있게 했습니다.
       *  2026-12-12 18:00 점검 — 목록 끝에도 [오늘 일지 쓰러 가기]를 두어 같은 일을 하는 단추가
       *  위·아래로 두 번 나왔습니다. 펼치자마자 보이는 이 한 곳만 남깁니다. */
      '<div class="rtn__jump">' +
      '<button type="button" class="rtn__jump-btn" data-act="jump-log">' +
      UI.icon('arrow', 'rtn__jump-ico') +
      '<span>오늘 일지 바로 쓰기</span></button></div>' +
      '<div class="rtn__overall">' +
      '<div class="rtn__bar" role="progressbar" aria-label="4주 루틴 전체 달성률" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + st.pct + '">' +
      '<i style="width:' + st.pct + '%"></i></div>' +
      '<span class="rtn__num"><b>' + st.done + '</b>/' + st.total + ' · ' + st.pct + '%</span></div>' +
      '<div class="rtn__weeks">' + weekChips + '</div>' +
      '<div class="rtn__week">' +
      '<p class="rtn__goal"><b>' + week.no + '주차 · ' + U.esc(week.name) + '</b><span>' + U.esc(ws.pace) + '</span></p>' +
      '<p class="rtn__wkgoal">이번 주 목표 · ' + U.esc(week.goal) + '</p>' +
      '<ul class="rtn__list">' + items + '</ul>' +
      '</div>' +
      nextLine +
      '<div class="rtn__foot"><p>' + U.esc(R.GUARD) + '</p></div>' +
      '<p class="rtn__save">체크는 이 기기에 저장돼요 · 오늘은 한두 개만 해도 충분해요</p>' +
      /* 2026-12-27 점심 점검 ③ — '체크 지우기'가 체크리스트 바로 아래에 그대로 드러나
       * 실수로 누르기 쉬웠습니다. 체크한 항목이 있을 때만 '체크 관리' 접힌 영역 안에 두고,
       * 누르면 확인창 + [되돌리기] 토스트까지 한 단계 더 거칩니다. */
      (st.done
        ? '<details class="rtn__manage" data-rtn-manage>' +
          '<summary class="rtn__manage-sum"><span>체크 관리</span>' + UI.icon('arrow', 'rtn__manage-car') + '</summary>' +
          '<div class="rtn__manage-body">' +
          '<p>체크한 내용을 모두 지워요. 누르면 한 번 더 확인해요.</p>' +
          '<button type="button" class="rtn__reset" data-act="routine-reset">' + UI.icon('trash') + '<span>체크 지우기</span></button>' +
          '</div></details>'
        : '') +
      '</div></details>' +
      '</section>';
  }

  /* 표시 선택에 따라 일지 첫머리에 무엇을 그릴지 정합니다.
   *  false → 아무것도 그리지 않음 · null → (유형 있으면 유형 기본값, 없으면 선택 카드) · true → 체크리스트
   *  routinePref가 없는 예전 state(undefined)는 예전처럼 체크리스트입니다. */
  function routineBlock(state) {
    var mode = routineMode(state);
    if (mode === 'off') return '';
    if (mode === 'ask') return routineAskCard(state);
    return routineCard(state);
  }

  /* 처음이라면 — 용어 사전 & 기초 가이드 입구 (2026-11-20, bm-v1.25.0)
   *  · 초심 급수: 히어로·루틴 카드 바로 아래에 큰 카드로
   *  · 그 위 급수: 한 줄 보조 카드로만 두어 첫 화면을 어지럽히지 않습니다 (MY에서도 열림) */
  function beginnerBlock(state) {
    return BM.beginner ? BM.beginner.entryHtml(state) : '';
  }

  function beginnerSig(state) {
    var me = state && state.me;
    return 'beg|' + (BM.beginner && BM.beginner.isBeginnerGrade(me && me.level) ? '1' : '0');
  }

  function recentRow(r, state) {
    var games = (r.games && r.games.length) ? r.games : (r.score ? [r.score] : []);
    var win = (r.result || (games.length === 1 ? D.resultFromScore(games[0]) : ''));
    var scoreTxt = games.length
      ? (games.length > 1 ? games.length + '경기' : games[0].a + ':' + games[0].b)
      : '';
    /* 2026-12-20 18:00 점검 — 아픈 부위 + 약점을 합쳐 2개까지만 잘라 '무릎 · 드롭'처럼 뒤 약점(클리어)이
     * 가려졌습니다. 5개까지 보여 주고 넘으면 '+N'으로 남깁니다. */
    var allTags = [].concat(r.pain || [], r.weakness || []).filter(Boolean);
    var tagTxt = allTags.slice(0, 5).join(' · ') + (allTags.length > 5 ? ' +' + (allTags.length - 5) : '');
    var doneTxt = (r.done || []).slice(0, 3).join('·');
    var meta = D.logMeta(r);
    var sub = [meta.partner ? '함께 ' + meta.partner : '', meta.rival ? 'vs ' + meta.rival : '', tagTxt, doneTxt].filter(Boolean).join(' · ');
    var proTxt = D.proLine(D.proOf(r), 2);
    /* 2026-12-26 06:00 점검 — 일지 메모는 text 칸에 저장됩니다. 목록에서도 한 줄로 보여 줍니다. */
    var noteTxt = String(r.text || r.note || '').replace(/\s+/g, ' ').trim();
    /* 선수 7대 훈련에서 적은 내용을 최근 기록에서도 한 줄로 (bm-v1.40.0)
     *  2026-12-08 저녁 점검: 선수 모드가 꺼진 일반 동호인 화면에도 "7대 훈련 스트록"처럼
     *  선수용 이름표가 그대로 나왔습니다. 동호인에게는 '완료 훈련'으로 보여 줍니다. */
    var proName = proOn(state) ? '7대 훈련' : '완료 훈련';
    return '<li class="logrow" data-record="' + U.esc(r.id) + '">' +
      '<div class="logrow__date"><strong>' + U.shortDay(r.date) + '</strong><span>' + U.relDay(r.date) + '</span></div>' +
      '<div class="logrow__mid"><p class="logrow__title">' + (r.cond != null ? '컨디션 ' + r.cond : '훈련') +
      (r.minutes ? ' · ' + r.minutes + '분' : '') + '</p>' +
      /* 2026-12-26 06:00 점검 — 저장한 메모 한 줄을 '최근 기록'에서도 한 줄 미리보기로 보여 줍니다. */
      (noteTxt ? '<p class="logrow__note" data-log-note><span>메모</span> ' + U.esc(noteTxt) + '</p>' : '') +
      (sub ? '<p class="logrow__sub">' + U.esc(sub) + '</p>' : '') +
      /* 선수 7대 훈련에서 적은 내용을 최근 기록에서도 한 줄로 (bm-v1.40.0) */
      (proTxt ? '<p class="logrow__pro"><span>' + U.esc(proName) + '</span> ' + U.esc(proTxt) + '</p>' : '') +
      /* 영상 링크 — 한 번 누르면 새 창에서 바로 (rel="noopener noreferrer") */
      (meta.video.url
        ? '<a class="logrow__vid" data-video href="' + U.esc(meta.video.url) + '" target="_blank" rel="noopener noreferrer" ' +
          'aria-label="' + U.esc((meta.video.label || '오늘 영상') + ' 새 창에서 보기') + '">' + UI.icon('camera') +
          '<span>영상 보기 ↗</span></a>'
        : '') +
      '</div>' +
      (scoreTxt
        ? '<div class="logrow__score"><span class="score ' + (win === '승' ? 'is-win' : win === '패' ? 'is-loss' : '') + '">' + U.esc(scoreTxt) + '</span>' +
          (win ? '<span class="score__res">' + U.esc(win) + '</span>' : '') + '</div>'
        : '') + '</li>';
  }

  /* ============================================================
   * 코트 점수판 (bm-v1.30.0)
   *  · 일지 첫머리 `+ 코트 점수판` 버튼 → 21점/25점 · 듀스 자동 판정 시트
   *  · 끝난 세트는 '오늘 일지에 넣기'로 일지 입력칸(게임 점수·메모)에 바로 들어감
   *  · 계산은 js/scoreboard.js (순수 함수)에 두고 화면은 그리기만 합니다.
   * ============================================================ */
  var sbState = null;          /* 닫았다 다시 열어도 이어서 (일지에 넣으면 새로) */

  /* ============================================================
   * 주간 약점 3회 챌린지 (bm-v1.31.0)
   *  · ideas.md 2026-11-19 3번 — 최근 2주 일지에서 가장 자주 나온 약점 하나를 골라
   *    '이번 주 ○○ 3번 연습하기' 스탬프를 루틴 요약 아래에 조용히 둡니다.
   *  · 스탬프는 그 약점이 '약점기술'·'완료훈련'에 찍힌 일지를 저장하면 자동으로 채워집니다
   *    (수동 체크 없음 · 저장하면 바로 다시 그려집니다).
   *  · 3회를 채우면 축하 배지와 '다음 주에 새 약점으로 교체' 안내.
   *  · 초심이 4주 루틴 1주차를 아직 하는 중이면 첫 화면이 복잡해지지 않게 숨깁니다
   *    (루틴을 건너뛴 사람에게는 보여 줍니다 — 배울 것이 줄어든 만큼 이어서 볼 거리가 필요해요).
   * ============================================================ */
  function challengeOf(state) {
    var ui = (state && state.ui) || {};
    /* 화면은 항상 오늘 기준 — ui.challengeNow는 테스트에서 날짜를 고정할 때만 씁니다 */
    var opts = ui.challengeNow ? { now: ui.challengeNow } : {};
    return D.weekChallenge((state && state.data && state.data.records) || [], opts);
  }

  function challengeHidden(state) {
    if (((state || {}).routinePref) === false) return false;
    var lvl = state && state.me && state.me.level;
    if (!BM.beginner || !BM.beginner.isBeginnerGrade(lvl)) return false;
    if (!BM.routine) return false;
    var st = BM.routine.stats((state && state.routine) || {});
    return !(st.weeks[0] && st.weeks[0].complete);
  }

  function challengeSig(state) {
    var ch = challengeOf(state);
    return 'wkch|' + (challengeHidden(state) ? 'h' : 'v') + '|' + (ch.active ? ch.weakness : ch.reason) +
      '|' + ch.count + '/' + ch.goal + '|' + ch.weekStart;
  }

  function stampRow(ch) {
    var out = '';
    for (var i = 0; i < ch.goal; i++) {
      var on = i < ch.count;
      out += '<span class="wkch__stamp' + (on ? ' is-on' : '') + '" aria-hidden="true">' +
        (on ? '✓' : (i + 1)) + '</span>';
    }
    return '<div class="wkch__stamps" role="progressbar" aria-valuemin="0" aria-valuemax="' + ch.goal +
      '" aria-valuenow="' + Math.min(ch.count, ch.goal) + '" aria-label="이번 주 ' + U.esc(ch.weakness) +
      ' 연습 ' + Math.min(ch.count, ch.goal) + '회 / ' + ch.goal + '회">' + out + '</div>';
  }

  /* 오늘 일지에 그 약점이 아직 없으면 — 첫 스탬프를 어떻게 채우는지 한 줄로 */
  function withParticle(word) {
    /* 받침이 있으면 '을', 없으면 '를' — '헤어핀을' / '드라이브를' */
    var s = String(word || '');
    var c = s.charCodeAt(s.length - 1);
    if (!(c >= 0xac00 && c <= 0xd7a3)) return s + '을';
    return s + ((c - 0xac00) % 28 === 0 ? '를' : '을');
  }

  function challengeHint(state, ch) {
    var d = (state && state.drafts && state.drafts.log) || {};
    var ui = (state && state.ui) || {};
    var todayKey = ui.challengeNow ? String(ui.challengeNow).slice(0, 10) : U.ymd();
    /* 오늘 몫을 이미 채웠으면 같은 날 또 저장해도 늘지 않는다고 알려 줍니다 */
    if ((ch.days || []).indexOf(todayKey) >= 0) return '오늘 몫은 채웠어요 · 다음 연습 날 또 남겨 주세요';
    var todayTagged = (d.weakness || []).indexOf(ch.weakness) >= 0 || (d.done || []).indexOf(ch.weakness) >= 0;
    if (todayTagged) return '오늘 일지를 저장하면 스탬프가 채워져요';
    return '일지에 ' + withParticle(ch.weakness) + ' 남기면 자동으로 채워져요';
  }

  function challengeBlock(state) {
    if (challengeHidden(state)) return '';
    var ch = challengeOf(state);
    var sig = challengeSig(state);

    /* 최근 2주 일지가 아예 없으면 조용히 (첫 화면은 오늘 일지에 집중) */
    if (!ch.active && ch.reason === 'no_records') return '';

    /* 일지는 있는데 약점 태그가 없을 때 — 한 줄 초대 */
    if (!ch.active) {
      return '<section class="card card--wkch is-quiet" data-region="challenge" data-sig="' + U.esc(sig) + '">' +
        '<div class="wkch">' +
        '<div class="wkch__top"><span class="wkch__eyebrow">' + UI.icon('spark') + '주간 약점 챌린지</span>' +
        '<span class="wkch__week">' + U.esc(ch.weekLabel) + '</span></div>' +
        '<p class="wkch__quiet">일지에 <b>약점 기술</b>을 하나 남기면, 이번 주 3회 챌린지가 열려요.</p>' +
        '</div></section>';
    }

    var done = ch.done;
    var progress = done
      ? '🎉 3회 채웠어요! 다음 주 월요일에 새 약점으로 바뀌어요'
      : Math.min(ch.count, ch.goal) + '/' + ch.goal + ' · ' +
        (ch.left === 1 ? '한 번만 더 채우면 완성!' : (ch.goal - ch.count) + '번 더 남았어요');
    var hint = done
      ? (ch.next ? '다음 주 후보 · ' + ch.next : '')   /* 다음 주 후보가 없으면 윗줄과 같은 말을 되풀이하지 않습니다 (v1.35) */
      : challengeHint(state, ch);

    return '<section class="card card--wkch' + (done ? ' is-done' : '') + '" data-region="challenge" data-sig="' + U.esc(sig) + '">' +
      '<div class="wkch">' +
      '<div class="wkch__top"><span class="wkch__eyebrow">' + UI.icon(done ? 'check' : 'spark') + '주간 약점 챌린지</span>' +
      '<span class="wkch__week">' + U.esc(ch.weekLabel) + '</span></div>' +
      '<div class="wkch__mid">' +
      '<p class="wkch__t">이번 주 <b>' + U.esc(ch.weakness) + '</b> ' + ch.goal + '번 연습하기</p>' +
      stampRow(ch) +
      '</div>' +
      '<p class="wkch__note' + (done ? ' is-done' : '') + '">' + U.esc(progress) + '</p>' +
      (hint ? '<p class="wkch__hint">' + U.esc(hint) + '</p>' : '') +
      /* 3회를 채웠으면 — 커뮤니티 글쓰기로 한 번에 (문구만 채우고 올리기는 사람이) */
      (done
        ? '<div class="wkch__acts"><button type="button" class="btn btn--primary btn--sm" data-act="challenge-share">' +
          UI.icon('community') + '<span>커뮤니티에 자랑하기</span></button></div>'
        : '') +
      '</div></section>';
  }

  /* ============================================================
   * 복식 파트너별 승률 (bm-v1.32.0)
   *  · 일지에 파트너 이름을 적은 기록만 셉니다(집계는 D.partnerStats 순수 함수).
   *  · 파트너 이름이 한 번도 없으면 카드 자체를 그리지 않아 첫 화면이 짧습니다.
   *  · 요약줄에는 승률이 가장 높은 파트너 한 명만, 펼치면 최대 5명.
   * ============================================================ */
  function partnerStatsOf(state) {
    return D.partnerStats((state && state.data && state.data.records) || [], { limit: 5 });
  }

  function partnerSig(state) {
    return 'ptn|' + partnerStatsOf(state).map(function (p) {
      return p.name + ':' + p.games + ':' + p.wins + ':' + p.losses + ':' + p.draws;
    }).join('|');
  }

  /* 파트너 이름이 앱 회원 닉네임과 같으면 그 사람 프로필 시트로 잇습니다 (bm-v1.34.0)
   *  · 일지에는 이름만 적히므로(회원 키 없음) 정확히 같은 닉네임이 한 명일 때만 버튼으로.
   *  · 같은 이름이 둘이거나 회원이 아니면 그냥 글자 — 잘못된 사람에게 연결하지 않습니다. */
  function partnerRow(p, top, keys) {
    var key = (keys && keys[p.name]) || '';
    return '<li class="ptn__row">' +
      '<span class="ptn__name">' + (key
        ? '<button type="button" class="ptn__link" data-partner="' + U.esc(key) + '" ' +
          'aria-label="' + U.esc(p.name) + ' 프로필 열기">' + U.esc(p.name) + '</button>'
        : U.esc(p.name)) +
      (top && p.games >= 3 ? '<i class="pill pill--ok ptn__best">찰떡</i>' : '') + '</span>' +
      '<span class="ptn__rec">' + U.esc(p.line) + '</span>' +
      '<b class="ptn__rate">' + p.rate + '%</b></li>';
  }

  /* 이름→회원 키를 카드 한 번에 계산합니다 (줄마다 다시 훑지 않게) */
  function partnerKeys(state, list) {
    var keys = {};
    (function () {
      var idx = state && state.data && state.data.idx;
      var meKey = state && state.me && state.me.key;
      (list || []).forEach(function (p) { keys[p.name] = D.memberByName(idx, p.name, { meKey: meKey }); });
    })();
    return keys;
  }

  function partnerBlock(state) {
    var list = partnerStatsOf(state);
    if (!list.length) return '';
    var top = list[0];
    var keys = partnerKeys(state, list);
    return '<section class="card card--ptn" data-region="partner" data-sig="' + U.esc(partnerSig(state)) + '">' +
      '<details class="ptn" data-ptn>' +
      '<summary class="ptn__sum">' +
      '<span class="ptn__sum-main">' +
      '<span class="ptn__t">' + UI.icon('users') + '파트너별 승률<small>복식</small></span>' +
      '<span class="ptn__sum-s">' + U.esc(top.name + ' ' + top.line + ' · ' + top.rate + '%') + '</span></span>' +
      UI.icon('arrow', 'ptn__car') +
      '</summary>' +
      '<div class="ptn__body">' +
      '<ul class="ptn__list">' + list.map(function (p) { return partnerRow(p, p === top, keys); }).join('') + '</ul>' +
      '<p class="ptn__note">일지 게임 점수에 파트너 이름을 적으면 자동으로 쌓여요' +
      (list.some(function (p) { return !!keys[p.name]; }) ? ' · 이름을 누르면 프로필' : '') + '</p>' +
      '</div></details></section>';
  }

  function timerWidget(key, name) {
    return BM.timer ? BM.timer.widget(key, name) : '';
  }

  /* ============================================================
   * 라이벌(상대) 맞대결 전적 (bm-v1.54.0)
   *  · 일지에 상대(라이벌) 이름을 적은 기록만 셉니다(집계는 D.rivalStats 순수 함수).
   *  · 한 번도 맞붙은 적 없는 이름뿐이면 카드를 그리지 않습니다.
   *  · 줄마다 총 경기·승/패·승률과 최근 스코어를 함께 보여 줍니다.
   *  · 가장 많이 맞붙은 상대가 위로 옵니다 — '내 라이벌'은 자주 만나는 사람.
   * ============================================================ */
  function rivalStatsOf(state) {
    return D.rivalStats((state && state.data && state.data.records) || [], { limit: 5 });
  }

  function rivalSig(state) {
    return 'rvl|' + rivalStatsOf(state).map(function (r) {
      return r.name + ':' + r.games + ':' + r.wins + ':' + r.losses + ':' + r.draws + ':' + (r.recent || '');
    }).join('|');
  }

  function rivalRow(r, top) {
    return '<li class="ptn__row ptn__row--rvl">' +
      '<span class="ptn__name">' + U.esc(r.name) +
      (top && r.games >= 2 ? '<i class="pill pill--rvl ptn__best">라이벌</i>' : '') + '</span>' +
      '<span class="ptn__rec">' + U.esc(r.line) +
      (r.recent ? ' · 최근 ' + U.esc(r.recent) : '') + '</span>' +
      '<b class="ptn__rate">' + r.rate + '%</b></li>';
  }

  function rivalBlock(state) {
    var list = rivalStatsOf(state);
    if (!list.length) return '';
    var top = list[0];
    return '<section class="card card--ptn card--rvl" data-region="rival" data-sig="' + U.esc(rivalSig(state)) + '">' +
      '<details class="ptn" data-rvl>' +
      '<summary class="ptn__sum">' +
      '<span class="ptn__sum-main">' +
      '<span class="ptn__t">' + UI.icon('target') + '라이벌 맞대결<small>상대</small></span>' +
      '<span class="ptn__sum-s">' + U.esc(top.name + '에게 ' + top.wins + '승 ' + top.losses + '패 · ' + top.rate + '%') + '</span></span>' +
      UI.icon('arrow', 'ptn__car') +
      '</summary>' +
      '<div class="ptn__body">' +
      '<ul class="ptn__list">' + list.map(function (r) { return rivalRow(r, r === top); }).join('') + '</ul>' +
      '<p class="ptn__note">일지나 코트 점수판에 상대 이름을 적으면 맞대결 전적이 자동으로 쌓여요</p>' +
      '</div></details></section>';
  }

  function sbTeam(st, side) {
    /* 이름표(파트너·상대)를 고르면 카드 위 이름에 함께 붙습니다 — 코트에서 누구와
     * 치는지 한눈에 (bm-v1.54.0). 단식은 파트너가 없어 '나' 그대로.
     * 2026-12-02 — 복식 상대는 두 명까지 '지호·민수'로 함께 보입니다. */
    if (side === 'a') {
      var pn = st.type === '단식' ? '' : st.partner;
      if (pn) return '내 팀 · ' + pn;
      return st.type === '단식' ? '나' : '내 팀';
    }
    var rt = (BM.scoreboard && BM.scoreboard.rivalText) ? BM.scoreboard.rivalText(st) : String(st.rival || '');
    var base = st.type === '단식' ? '상대' : '상대 팀';
    return rt ? base + ' · ' + rt : base;
  }

  /* ---------- 파트너 · 상대 팀 이름 고르기 (bm-v1.54.0 · 2026-12-02) ----------
   *  · 점수판 위 가느다란 두 버튼으로 열리고, 칩 한 번이면 끝(2탭).
   *  · 칩이 없으면 바로 이름을 적을 수 있는 칸이 열려 있습니다.
   *  · 2026-12-02: 복식은 상대 팀 두 명(상대 1 · 상대 2)을 각각 지정 — 단식은 한 칸만.
   *  · 현재 이름의 전적 한 줄('4전 3승 1패')을 고르는 자리에서 보여 줍니다. */
  function sbTeamName(st, field) {
    if (field === 'rival') return (BM.scoreboard && BM.scoreboard.rivalText) ? BM.scoreboard.rivalText(st) : String(st.rival || '');
    return String(st.partner || '');
  }

  function sbTeamLabel(st, field) {
    if (field !== 'rival') return '파트너';
    return st.type === '단식' ? '상대' : '상대 팀';
  }

  function sbTeamBtn(st, field, picker) {
    var rival = field === 'rival';
    var name = sbTeamName(st, field);
    var lab = sbTeamLabel(st, field);
    var open = picker === field;
    return '<button type="button" class="sb__team' + (rival ? ' sb__team--rvl' : '') + (open ? ' is-open' : '') + '" ' +
      'data-sb-pick="' + field + '" aria-expanded="' + (open ? 'true' : 'false') + '" ' +
      'aria-label="' + U.esc(lab + ' 이름 ' + (name ? name + ' 바꾸기' : '고르기')) + '">' +
      '<span class="sb__team-l">' + U.esc(lab) + '</span>' +
      '<b class="sb__team-v' + (name ? '' : ' is-empty') + '">' + U.esc(name || '고르기') + '</b>' +
      '</button>';
  }

  function sbNameChips(field, list, cur) {
    if (!list || !list.length) return '';
    var rvl = field === 'rival' || field === 'rival2';
    return '<div class="sb__pick-chips">' + list.map(function (n) {
      var on = n === cur;
      return '<button type="button" class="ptnchip' + (rvl ? ' ptnchip--rvl' : '') + (on ? ' is-on' : '') + '" ' +
        'data-sb-name="' + field + '" data-sb-name-val="' + U.esc(n) + '" aria-pressed="' + (on ? 'true' : 'false') + '">' +
        U.esc(n) + '</button>';
    }).join('') + '</div>';
  }

  /* 이름 칸 + '적용' — 적는 동안에도 이름표에는 이미 반영되지만, 사람은 '언제 확정되는지'
   * 궁금해합니다(2026-12-04 18:00 점검). 눌러서 바로 닫히게 하고 Enter도 같은 일을 합니다. */
  function sbNameApplyLabel(field) {
    if (field === 'rival') return '상대 이름 적용';
    if (field === 'rival2') return '상대 2 이름 적용';
    return '파트너 이름 적용';
  }

  function sbNameInput(field, cur, label, ph) {
    return '<div class="sb__name-row">' +
      '<input type="text" data-sb-name-input="' + field + '" maxlength="' +
      ((BM.scoreboard && BM.scoreboard.NAME_MAX) || 20) + '" value="' + U.esc(cur) + '" ' +
      'placeholder="' + U.esc(ph || '이름 (비워도 돼요)') + '" aria-label="' + U.esc(label) + '" enterkeyhint="done">' +
      '<button type="button" class="sb__name-go" data-sb-name-apply="' + field + '"' +
      ' aria-label="' + U.esc(sbNameApplyLabel(field)) + '">적용</button></div>';
  }

  function sbPickClose(label) {
    return '<button type="button" class="sb__pick-x" data-sb-pick-close aria-label="' + U.esc(label) + ' 닫기">' + UI.icon('close') + '</button>';
  }

  function sbRecLine(rec) {
    return rec ? '<p class="sb__pick-rec">' + UI.icon('chart') + '<span>' + U.esc(rec) + '</span></p>' : '';
  }

  function sbPickerPanel(st, field, cands) {
    var rec = (cands && cands.rec && cands.rec[field]) || '';
    if (field === 'partner') {
      var pl = (cands && cands.partner) || [];
      return '<div class="sb__pick" data-sb-picker="partner">' +
        '<div class="sb__pick-row"><span class="sb__pick-l">파트너 이름</span>' + sbPickClose('파트너 이름 고르기') + '</div>' +
        (pl.length ? sbNameChips('partner', pl, st.partner)
          : (st.partner ? '' : '<span class="sb__pick-empty" data-sb-empty="partner">아직 함께 친 파트너가 없어요 — 아래에 이름을 적어 주세요</span>')) +
        sbNameInput('partner', st.partner, '파트너 이름 적기') +
        sbRecLine(rec) +
        '</div>';
    }

    var rl = (cands && cands.rival) || [];
    /* 단식 — 상대 한 명 */
    if (st.type === '단식') {
      return '<div class="sb__pick" data-sb-picker="rival">' +
        '<div class="sb__pick-row"><span class="sb__pick-l">상대 이름</span>' + sbPickClose('상대 이름 고르기') + '</div>' +
        (rl.length ? sbNameChips('rival', rl, st.rival)
          : (st.rival ? '' : '<span class="sb__pick-empty" data-sb-empty="rival">아직 맞붙은 상대가 없어요 — 이름을 적어 두면 다음부터 칩으로 나와요</span>')) +
        sbNameInput('rival', st.rival, '상대 이름 적기') +
        sbRecLine(rec) +
        '</div>';
    }

    /* 복식 — 상대 팀 두 명을 각각 (같은 이름이 두 칸에 들어가지 않게 칩에서 뺍니다) */
    var l1 = rl.filter(function (n) { return n !== st.rival2; });
    var l2 = rl.filter(function (n) { return n !== st.rival; });
    return '<div class="sb__pick sb__pick--duo" data-sb-picker="rival">' +
      '<div class="sb__pick-row"><span class="sb__pick-l">상대 팀 이름 <b>복식은 두 명까지</b></span>' + sbPickClose('상대 팀 이름 고르기') + '</div>' +
      '<div class="sb__pick-slot sb__pick-slot--1"><span class="sb__pick-slot-l">상대 1</span>' +
        (l1.length ? sbNameChips('rival', l1, st.rival)
          : (st.rival ? '' : '<span class="sb__pick-empty" data-sb-empty="rival">아직 맞붙은 상대가 없어요 — 아래에 이름을 적어 주세요</span>')) +
        sbNameInput('rival', st.rival, '상대 1 이름 적기', '상대 1 이름 (비워도 돼요)') + '</div>' +
      '<div class="sb__pick-slot sb__pick-slot--2"><span class="sb__pick-slot-l">상대 2 <small>모르면 비워 두세요</small></span>' +
        sbNameChips('rival2', l2, st.rival2) +
        sbNameInput('rival2', st.rival2, '상대 2 이름 적기', '상대 2 이름 (비워도 돼요)') + '</div>' +
      sbRecLine(rec) +
      '</div>';
  }

  function sbTeams(st, picker, cands) {
    var doubles = st.type !== '단식';
    return '<div class="sb__teams' + (doubles ? '' : ' is-solo') + '">' +
      (doubles ? sbTeamBtn(st, 'partner', picker) : '') +
      sbTeamBtn(st, 'rival', picker) +
      '</div>' + (picker ? sbPickerPanel(st, picker, cands) : '');
  }

  /* 점수제·종목 버튼 줄 — 네 칸(11·15·21·25점제)이면 한 줄에, 두 칸이면 반반으로 */
  function sbSeg(attr, values, cur, suffix) {
    var cls = 'seg ' + (values.length > 2 ? 'seg--four' : 'seg--wide');
    return '<div class="' + cls + '" data-sb-' + attr + '>' + values.map(function (v) {
      var on = String(cur) === String(v);
      return '<button type="button" class="seg__btn' + (on ? ' is-on' : '') + '" data-sb-' + attr + '-val="' + U.esc(v) + '"' +
        ' aria-pressed="' + (on ? 'true' : 'false') + '">' + U.esc(v) + (suffix || '') + '</button>';
    }).join('') + '</div>';
  }

  /* 끝내는 방식 — 2점 차(듀스) / 선취(듀스 없음) (2026-12-11 아침 점검)
   *  · 동호인 연습 경기는 '먼저 11점'으로 끝내는 경우가 많은데, 예전에는 11점제도
   *    10-10부터 2점 차가 날 때까지 계속돼 선취로 끝낼 수 없었습니다.
   *  · 점수제(11·15·21·25)와 따로 고르고, 고른 값은 일지 메모에도 '선취'로 남깁니다. */
  function sbRuleSeg(st) {
    var SB = BM.scoreboard;
    var sudden = !!(SB && SB.isSudden && SB.isSudden(st));
    var opts = [{ v: 'deuce', t: '듀스 · 2점 차' }, { v: 'sudden', t: '선취 · 듀스 없음' }];
    return '<div class="seg seg--wide sb__rule" data-sb-rule role="group" aria-label="세트 끝내는 방식">' +
      opts.map(function (o) {
        var on = (o.v === 'sudden') === sudden;
        return '<button type="button" class="seg__btn' + (on ? ' is-on' : '') + '" data-sb-rule-val="' + o.v + '"' +
          ' aria-pressed="' + (on ? 'true' : 'false') + '">' + U.esc(o.t) + '</button>';
      }).join('') + '</div>';
  }

  /* 헤더 아랫줄 — 몇 세트째 · 종목 · 점수제 (+ 선취면 '선취') */
  function sbSubText(st) {
    var SB = BM.scoreboard;
    var t = (SB && SB.target) ? SB.target(st) : Number(st.mode) || 21;
    return SB.setNo(st) + '세트 · ' + st.type + ' ' + t + '점제' +
      (SB.isSudden && SB.isSudden(st) ? ' · 선취' : '');
  }

  /* ============================================================
   * 코트 점수판 — 화면 전체를 쓰는 오버레이 (bm-v1.44.0)
   *  · 코트 옆에 폰을 세워 두고 한 손으로 바로 누르도록 상단(상대)·하단(내 팀)
   *    두 개의 큰 카드를 화면 높이에 맞춰 채웁니다. 카드 어디를 눌러도 +1.
   *  · 헤더: 닫기(×) · 세트 번호 · 점수제/종목 전환
   *  · 보조: −1 되돌리기 · 코트 교대(두 카드 자리 바꿈) · 세트 초기화
   *  · 세트가 끝나면 '다음 세트', 끝난 세트가 있으면 '오늘 일지에 넣기'(v1.30.0 그대로)
   *  · 화면이 넘치지 않도록 .sb--full 은 100dvh 안에서 flex 로만 나눕니다.
   * ============================================================ */
  var sbSwap = false;          /* 코트 교대 — 화면에서 두 카드의 자리만 바꿉니다(점수 기록은 그대로) */
  var sbPicker = '';           /* '' | 'partner' | 'rival' — 지금 열린 이름 고르기 (bm-v1.54.0) */
  /* 설정 접기 (2026-12-06 06시 점검)
   *  · ''(아직 고르지 않음) — 가로 보기에서는 자동으로 접고, 세로에서는 펼칩니다
   *  · 'fold' — 접힘 · 'open' — 펼침 (그 방향에서 고른 쪽이 기본값보다 우선)
   *  · 접으면 점수제·단식/복식·이름 고르기·규칙 안내 줄이 한 줄 요약으로 내려가
   *    점수 카드와 +1 터치 영역이 화면을 다 씁니다. */
  var sbFold = '';
  var sbFoldLand = null;       /* 어느 방향에서 접기/펴기를 골랐는지 (가로=true · 세로=false) */

  /* ---------- 가로 보기 (bm-v1.48.0) ----------
   * "그리고 점수판 가로로해야지" — 코트 옆에 폰을 눕혀 두고 쓰는 화면입니다.
   *  · sbOrient: ''(기기 방향을 따라감) · 'land'(가로 보기) · 'port'(세로 보기)
   *  · 기기를 돌리면 @media (orientation: landscape) 와 함께 자동으로 가로 배치가 됩니다.
   *  · 화면 회전 잠금을 켜 둔 기기도 쓸 수 있게, 세로 화면에서 '가로 보기'를 누르면
   *    screen.orientation.lock('landscape')을 한 번 시도하고, 안 되면 CSS 90도 회전(.is-qrot)으로
   *    화면을 꽉 채웁니다. */
  var sbOrient = '';

  function sbViewportLand() {
    try {
      if (typeof window !== 'undefined' && window.matchMedia) return window.matchMedia('(orientation: landscape)').matches;
    } catch (e) { /* 무시 */ }
    return false;
  }

  function sbIsLand() {
    if (sbOrient === 'land') return true;
    if (sbOrient === 'port') return false;
    return sbViewportLand();
  }

  /* 전체화면 틀(.sbfull)에 지금 방향을 표시합니다 — 세로 화면의 강제 가로는 90도 회전 */
  function sbApplyOrient(node) {
    if (!node) return false;
    var land = sbIsLand();
    node.classList.toggle('is-land', land);
    node.classList.toggle('is-port', !land);
    node.classList.toggle('is-qrot', land && !sbViewportLand());
    return land;
  }

  /* 브라우저가 허용하면 회전을 고정합니다 — 막히면 CSS 회전이 맡습니다(실패해도 그냥 진행) */
  function sbLockOrient(land) {
    try {
      var so = (typeof screen !== 'undefined') ? screen.orientation : null;
      if (!so || typeof so.lock !== 'function') return false;
      if (land) {
        var p = so.lock('landscape');
        if (p && p.catch) p.catch(function () { /* 미지원·거부 — CSS 회전으로 */ });
      } else if (typeof so.unlock === 'function') {
        so.unlock();
      }
      return true;
    } catch (e) { return false; }
  }

  /* 2026-12-28 점심 점검 ① — 단식은 '나'/'상대', 복식은 '내 팀'/'상대 팀' */
  function sbSideLabel(st, side) {
    if (side === 'a') return st.type === '단식' ? '나' : '내 팀';
    return st.type === '단식' ? '상대' : '상대 팀';
  }

  /* 서브권 — 지금 서브하는 쪽 ('a' | 'b'). 계산은 js/scoreboard.js */
  function sbServeSide(st) {
    var SB = BM.scoreboard;
    return (SB && SB.serveSide) ? SB.serveSide(st) : 'a';
  }

  /* 서비스 코트 — 서브하는 쪽 점수가 짝수면 오른쪽, 홀수면 왼쪽
   *  · 리시버는 대각선 반대 코트라 리시버 자신 기준으로도 같은 오른쪽/왼쪽입니다. */
  function sbCourtText(st) {
    var SB = BM.scoreboard;
    var court = (SB && SB.serveCourt) ? SB.serveCourt(st) : 'right';
    return court === 'left' ? '왼쪽 코트' : '오른쪽 코트';
  }

  /* 카드 위 서브권 · 코트 위치 한 줄 — 서브하는 쪽엔 '서브' 배지, 반대쪽엔 '리시브'.
   *  · 배지를 누르면 그 쪽으로 서브권을 바꿀 수 있습니다(data-sb-serve). */
  function sbMetaHtml(st, side) {
    var serve = sbServeSide(st) === side;
    return '<span class="sb__meta">' +
      '<span class="sb__' + (serve ? 'serve' : 'recv') + '" data-sb-serve="' + side + '">' + (serve ? '서브' : '리시브') + '</span>' +
      '<span class="sb__court">' + U.esc(sbCourtText(st)) + '</span></span>';
  }

  /* 점수 카드의 읽어 주기 이름 — 누가·서브/리시브·어느 코트에서 1점을 올리는지 */
  function sbCardAria(st, side, who) {
    var badge = sbSideLabel(st, side);
    var serve = sbServeSide(st) === side;
    var whoTxt = (!who || who === badge || who.indexOf(badge + ' · ') === 0) ? (who || badge) : who + ' · ' + badge;
    return whoTxt + ' · ' + (serve ? '서브' : '리시브') + ' · ' + sbCourtText(st) + ' · 1점 올리기';
  }

  function sbCard(st, side, land) {
    var mine = side === 'a';
    var who = land ? sbShort(st, side) : sbTeam(st, side);
    /* bm-v1.84.0 — 가로 보기에서는 어느 쪽이 내 점수인지 배지로 한 번 더 알립니다
     *  · 2026-12-28 점심 점검 ① — 단식에서는 '나'/'상대'로 바꿔 보여 줍니다 */
    var tag = land
      ? '<span class="sb__tag sb__tag--' + (mine ? 'mine' : 'rvl') + '">' + U.esc(sbSideLabel(st, side)) + '</span>'
      : '';
    return '<button type="button" class="sb__btn sb__side sb__card' + (mine ? ' sb__btn--a' : ' sb__btn--b sb__side--b') + '"' +
      ' data-sb-point="' + side + '" aria-label="' + U.esc(sbCardAria(st, side, who)) + '">' +
      tag +
      '<span class="sb__who">' + U.esc(who) + '</span>' +
      '<b class="sb__num" data-sb-num="' + side + '">' + (mine ? st.a : st.b) + '</b>' +
      sbMetaHtml(st, side) +
      '<span class="sb__plus">' + UI.icon('plus') + '1점</span>' +
      '</button>';
  }

  /* 가로 보기 카드 위 이름 — 팀 이름표(배지)가 역할을 맡고, 여기엔 이름만
   *  · 2026-12-28 점심 점검 ① — 배지가 '나'/'상대'로 바뀌면서 같은 글자가 두 번 나오지 않게,
   *    이름을 안 적었으면 비워 둡니다(.sb__who:empty 는 숨김). */
  function sbShort(st, side) {
    if (side === 'a') {
      var n = st.type === '단식' ? '' : st.partner;
      return n || '';
    }
    var rt = (BM.scoreboard && BM.scoreboard.rivalText) ? BM.scoreboard.rivalText(st) : String(st.rival || '');
    return rt || '';
  }

  /* 설정 접기 여부 — 사용자가 그 방향에서 고른 적이 없으면 가로 보기에서 자동으로 접습니다.
   *  (가로에서 접어 두고 세로로 돌리면 세로는 다시 펼친 채로 — 방향마다 기본값이 다릅니다) */
  function sbIsFold(land) {
    if (sbFold && sbFoldLand === !!land) return sbFold === 'fold';
    return !!land;
  }

  /* 두 카드의 자리 — 방향과 상관없이 내 팀이 먼저(가로=왼쪽 · 세로=위), 상대가 다음.
   *  2026-12-23 아침 점검 ① — 예전에는 세로가 상대(위)·내 팀(아래)이라 방향을 바꾸면
   *  ⇄ 코트 교대를 누르지 않아도 두 팀 자리가 뒤바뀌었습니다. 이제 순서는 코트 교대만
   *  바꿉니다(교대=false: 내 팀 → 상대 / 교대=true: 상대 → 내 팀). */
  function sbOrder(land, swap) {
    return swap ? ['b', 'a'] : ['a', 'b'];
  }

  /* 설정 한 줄 — 지금 설정을 보여 주고, 누르면 설정 패널을 여닫는 유일한 토글입니다.
   *  2026-12-08 저녁 점검: 예전에는 헤더의 ⌄ 아이콘(`.sbfull__fold`)과 이 줄이
   *  같은 패널을 여닫아 두 버튼이 겹쳐 보였습니다. 이제 이 한 줄만 설정 토글이고,
   *  헤더에는 닫기(×)·가로/세로 보기만 남깁니다. */
  function sbCfgSum(st, fold) {
    var t = (BM.scoreboard && BM.scoreboard.target) ? BM.scoreboard.target(st) : Number(st.mode) || 21;
    var sudden = !!(BM.scoreboard && BM.scoreboard.isSudden && BM.scoreboard.isSudden(st));
    var bits = [t + '점제' + (sudden ? ' 선취' : ''), st.type];
    if (st.type !== '단식' && st.partner) bits.push('파트너 ' + st.partner);
    var rt = (BM.scoreboard && BM.scoreboard.rivalText) ? BM.scoreboard.rivalText(st) : String(st.rival || '');
    if (rt) bits.push('상대 ' + rt);
    var label = fold ? '코트 점수판 설정 펴기' : '코트 점수판 설정 접기';
    return '<button type="button" class="sbfull__cfgsum" data-sb-fold aria-expanded="' + (fold ? 'false' : 'true') +
      '" aria-controls="sbfull-cfg" aria-label="' + U.esc(label) + '">' +
      '<span class="sbfull__cfgsum-t">' + U.esc(bits.join(' · ')) + '</span>' +
      '<span class="sbfull__cfgsum-b">' + (fold ? '설정' : '접기') + UI.icon('arrow') + '</span></button>';
  }

  /* 세트 목록 한 덩이 — 전체 다시 그리기와 점수만 갱신하기가 같은 html을 씁니다 */
  function sbSetsHtml(st) {
    var list = BM.scoreboard.games(st);
    if (!list.length) return '';
    return '<ul class="sb__sets">' + list.map(function (g, i) {
      var win = g.a > g.b ? '승' : g.a < g.b ? '패' : '무';
      return '<li class="sb__set"><span class="sb__setn">' + (i + 1) + '세트</span> <b>' + g.a + ':' + g.b + '</b>' +
        ' <i class="sb__res sb__res--' + (win === '승' ? 'w' : win === '패' ? 'l' : 'd') + '">' + win + '</i></li>';
    }).join('') + '</ul>';
  }

  /* 아래 버튼 줄 — 세트가 끝나면 '다음 세트', 끝난 세트가 있으면 '일지에 넣기' */
  function sbFootHtml(st) {
    var list = BM.scoreboard.games(st);
    return (st.over ? '<button type="button" class="btn btn--ghost" data-sb-next>다음 세트</button>' : '') +
      (list.length
        ? '<button type="button" class="btn btn--primary grow" data-sb-save>' + UI.icon('check') + '오늘 일지에 넣기</button>'
        : '<p class="sb__hint">한 세트를 마치면 오늘 일지에 바로 넣을 수 있어요</p>');
  }

  function scoreboardHtml(src, options) {
    var SB = BM.scoreboard;
    if (!SB) return '';
    var opts = options || {};
    var st = SB.copy(src);
    st.over = SB.winner(st);            /* 끝났는지는 점수에서 바로 나옵니다 */
    var stt = SB.stateText(st);
    var swap = typeof opts.swap === 'boolean' ? opts.swap : sbSwap;
    var ss = SB.setScore(st);
    var land = typeof opts.land === 'boolean' ? opts.land : sbIsLand();
    var picker = typeof opts.picker === 'string' ? opts.picker : sbPicker;
    var cands = opts.cands || {};
    var fold = typeof opts.fold === 'boolean' ? opts.fold : sbIsFold(land);
    /* 가로: 내 팀(왼쪽) → 상대(오른쪽) / 세로: 내 팀(위) → 상대(아래). 코트 교대는 그 자리를 바꿉니다 */
    var order = sbOrder(land, swap);
    var cards = sbCard(st, order[0], land) + sbCard(st, order[1], land);
    /* 2026-12-23 아침 점검 ② — 버튼에는 지금 상태가 아니라 누르면 될 모습을 적습니다 */
    var rotLabel = land ? '세로로 보기' : '가로로 보기';
    var mode = (SB.target ? SB.target(st) : Number(st.mode) || 21);
    return '<div class="sb sb--full' + (land ? ' is-land' : '') + (fold ? ' is-fold' : '') + '" data-sb data-sb-view="' + (land ? 'land' : 'port') + '">' +
      '<header class="sbfull__hdr">' +
        '<button type="button" class="iconbtn sbfull__x" data-sb-close aria-label="점수판 닫기">' + UI.icon('close') + '</button>' +
        '<div class="sbfull__t"><b>코트 점수판</b>' +
          '<span data-sb-sub>' + U.esc(sbSubText(st)) + '</span></div>' +
        '<button type="button" class="sbfull__rot' + (land ? ' is-on' : '') + '" data-sb-rotate' +
          ' aria-label="' + U.esc(rotLabel) + '" title="' + U.esc(rotLabel) + '">' +
          UI.icon('rotate') + '<span>' + U.esc(rotLabel) + '</span></button>' +
        '<span class="sbfull__set" data-sb-set aria-label="세트 스코어 ' + U.esc(ss.text) + '">' + U.esc(ss.text) + '</span>' +
      '</header>' +
      sbCfgSum(st, fold) +
      '<div class="sbfull__cfg" id="sbfull-cfg" data-sb-cfg>' +
        '<div class="sb__modes" data-sb-modes>' + sbSeg('mode', SB.MODES || [11, 15, 21, 25], mode, '점제') + sbSeg('type', ['복식', '단식'], st.type, '') + sbRuleSeg(st) + '</div>' +
        '<div data-sb-teams>' + sbTeams(st, picker, cands) + '</div>' +
        '<p class="sb__state sb__state--' + U.esc(stt.kind) + '" data-sb-state>' + U.esc(stt.text) + '</p>' +
      '</div>' +
      '<div class="sb__board" data-sb-board>' + cards + '</div>' +
      '<div class="sb__setslot" data-sb-setslot>' + sbSetsHtml(st) + '</div>' +
      '<div class="sb__tools">' +
        '<button type="button" class="sb__tool" data-sb-undo aria-label="1점 되돌리기">' +
          '<b>−1</b><span>되돌리기</span></button>' +
        '<button type="button" class="sb__tool" data-sb-swap aria-label="코트 교대, 두 팀 자리 바꾸기" aria-pressed="' +
          (swap ? 'true' : 'false') + '">' +
          '<b>⇄</b><span>코트 교대</span></button>' +
        '<button type="button" class="sb__tool" data-sb-reset aria-label="지금 세트 점수 초기화">' +
          '<b>↺</b><span>세트 초기화</span></button>' +
      '</div>' +
      '<div class="sb__foot" data-sb-foot>' + sbFootHtml(st) + '</div></div>';
  }

  /* 점수판 전체화면 — 화면 전체를 덮고, 뒤로 가기·× 로 닫힙니다.
   *  · 득점(+1)·되돌리기(−1)·세트 초기화·다음 세트는 숫자·세트 스코어·안내 한 줄만 그 자리에서.
   *  · 점수제·단식/복식은 버튼 켜짐 표시와 이름 칸만, 코트 교대는 카드 두 장의 자리만,
   *    가로/세로 보기는 틀 클래스와 카드 배치만 — 어느 것도 점수판 전체를 갈아끼우지 않습니다.
   *    (2026-12-02 숫자 부분 갱신 → 2026-12-06 06시 점검에서 나머지 버튼도 부분 갱신으로) */
  function scoreboardOpen(ctx) {
    var SB = BM.scoreboard;
    if (!SB) return null;
    if (typeof document === 'undefined') return null;
    if (!sbState) sbState = SB.create();
    var node = null;

    function sync() { sbState.over = SB.winner(sbState); }

    /* 이름 고르기 칩·전적 줄에 넣을 값 — 지금 저장된 일지에서 가벼지게 계산합니다 */
    function cands() {
      var state = (ctx.store && ctx.store.state) || null;
      return {
        partner: L.recentPartnerNames(state, 6),
        rival: L.recentRivalNames(state, 6),
        rec: {
          partner: sbState.partner ? partnerNowText(state, sbState.partner) : '',
          rival: sbState.rival ? rivalNowText(state, sbState.rival) : ''
        }
      };
    }

    function repaint() {
      if (!node) return;
      var host = node.querySelector('[data-sb]');
      if (host) host.outerHTML = scoreboardHtml(sbState, { swap: sbSwap, picker: sbPicker, cands: cands() });
    }

    /* ---------- 부분 갱신 (2026-12-06 06시 점검) ----------
     *  예전에는 25점제·단식/복식·가로 보기·이름 고르기를 누를 때마다 점수판 전체를
     *  새로 그려(outerHTML 교체) 연속 터치에서 화면이 깜박이고 반응이 끊겼습니다.
     *  지금은 바뀐 구역만 — 버튼 클래스는 노드를 그대로 두고 이름만 바꿉니다. */

    /* 점수제·종목 버튼의 켜짐 표시만 — 노드를 갈아끼우지 않아 타격 위치·포커스가 유지됩니다 */
    function paintSegs(host) {
      if (!host) return;
      [['mode', sbState.mode], ['type', sbState.type], ['rule', (BM.scoreboard.isSudden && BM.scoreboard.isSudden(sbState)) ? 'sudden' : 'deuce']].forEach(function (pair) {
        var btns = host.querySelectorAll('[data-sb-' + pair[0] + '-val]');
        Array.prototype.forEach.call(btns, function (b) {
          var on = String(b.getAttribute('data-sb-' + pair[0] + '-val')) === String(pair[1]);
          if (b.classList.contains('is-on') !== on) b.classList.toggle('is-on', on);
          var pressed = on ? 'true' : 'false';
          if (b.getAttribute('aria-pressed') !== pressed) b.setAttribute('aria-pressed', pressed);
        });
      });
    }

    /* 팀 이름 버튼·이름 고르기 칸만 다시 — 헤더·점수 카드는 그대로 */
    function paintTeams(host) {
      var box = host && host.querySelector('[data-sb-teams]');
      if (!box) return;
      box.innerHTML = sbTeams(sbState, sbPicker, cands());
      paintCfgSum(host);                 /* 이름을 적거나 고르면 요약 줄도 함께 */
    }

    /* 점수 카드 두 장만 다시 — 가로/세로 전환처럼 카드 모양이 바뀔 때 */
    function paintBoard(host) {
      var box = host && host.querySelector('[data-sb-board]');
      if (!box) return;
      var land = host.getAttribute('data-sb-view') === 'land';
      var order = sbOrder(land, sbSwap);
      box.innerHTML = sbCard(sbState, order[0], land) + sbCard(sbState, order[1], land);
    }

    /* 코트 교대 — 카드 두 장의 자리만 DOM 에서 맞바꿉니다(다시 그리지 않음) */
    function paintSwap(host) {
      var box = host && host.querySelector('[data-sb-board]');
      if (box) {
        var cards = box.querySelectorAll('.sb__side');
        if (cards.length === 2) box.insertBefore(cards[1], cards[0]);
      }
      var tool = host && host.querySelector('[data-sb-swap]');
      if (tool) tool.setAttribute('aria-pressed', sbSwap ? 'true' : 'false');
    }

    /* 설정 접기/펴기 — 클래스만 바꿔 위 설정 줄을 감추고, 설정 한 줄(토글)의
     * 이름·화살표·펼침 상태를 그 자리에서 맞춥니다(헤더 아이콘 버튼은 없앴습니다) */
    function paintFold(host, fold) {
      if (!host) return;
      host.classList.toggle('is-fold', fold);
      var sum = host.querySelector('.sbfull__cfgsum');
      if (sum) sum.outerHTML = sbCfgSum(sbState, fold);
    }

    /* 설정 줄(유일한 토글)의 요약 글자만 맞춥니다 — 점수제·종목·이름이 바뀔 때
     *  (2026-12-08 — 예전에는 이 줄이 접힌 때만 그려져, 11점제를 골라도
     *   '21점제 · 복식'이 그대로 남았습니다) */
    function paintCfgSum(host) {
      if (!host) return;
      var sum = host.querySelector('.sbfull__cfgsum');
      if (!sum) return;
      var next = sbCfgSum(sbState, host.classList.contains('is-fold'));
      if (sum.outerHTML !== next) sum.outerHTML = next;
    }

    /* 가로/세로 보기 전환 — 틀 클래스·헤더 글자·카드 배치만 맞춥니다 */
    function paintOrient(host) {
      if (!host) return;
      var land = sbIsLand();
      host.setAttribute('data-sb-view', land ? 'land' : 'port');
      host.classList.toggle('is-land', land);
      paintFold(host, sbIsFold(land));
      var rot = host.querySelector('[data-sb-rotate]');
      if (rot) {
        var label = land ? '세로로 보기' : '가로로 보기';
        rot.classList.toggle('is-on', land);
        rot.setAttribute('aria-label', label);
        rot.setAttribute('title', label);
        var tx = rot.querySelector('span');
        if (tx && tx.textContent !== label) tx.textContent = label;
      }
      paintBoard(host);
      paintScores('');
    }

    /* 점수만 그 자리에서 갱신 — 전체 다시 그리기 없이 필요한 부분만 바꿉니다.
     * flashSide: 방금 오른(또는 내린) 쪽 숫자에 살짝 튀는 표시를 줍니다. */
    function paintScores(flashSide) {
      if (!node) return;
      var host = node.querySelector('[data-sb]');
      if (!host) return;
      var st = sbState;
      var land = host.getAttribute('data-sb-view') === 'land';
      ['a', 'b'].forEach(function (side) {
        var num = host.querySelector('[data-sb-num="' + side + '"]');
        if (num) {
          var v = String(st[side]);
          if (num.textContent !== v) num.textContent = v;
        }
        var card = host.querySelector('[data-sb-point="' + side + '"]');
        if (card) {
          var who = land ? sbShort(st, side) : sbTeam(st, side);
          var lab = sbCardAria(st, side, who);
          if (card.getAttribute('aria-label') !== lab) card.setAttribute('aria-label', lab);
          var whoEl = card.querySelector('.sb__who');
          if (whoEl && whoEl.textContent !== who) whoEl.textContent = who;
          /* 서브권(서브/리시브)·코트 위치는 점수·서브권이 바뀔 때마다 그 자리에서 */
          var metaEl = card.querySelector('.sb__meta');
          var metaHtml = sbMetaHtml(st, side);
          if (metaEl && metaEl.outerHTML !== metaHtml) metaEl.outerHTML = metaHtml;
          /* 가로 보기의 작은 배지도 단식/복식에 맞춰 (paintScores 뒤에 오는 type 전환에서도) */
          var tagEl = card.querySelector('.sb__tag');
          if (tagEl) {
            var tagTxt = sbSideLabel(st, side);
            if (tagEl.textContent !== tagTxt) tagEl.textContent = tagTxt;
          }
        }
      });
      var stt = SB.stateText(st);
      var stateEl = host.querySelector('[data-sb-state]');
      if (stateEl) {
        if (stateEl.textContent !== stt.text) stateEl.textContent = stt.text;
        var cls = 'sb__state sb__state--' + stt.kind;
        if (stateEl.className !== cls) stateEl.className = cls;
      }
      var ss = SB.setScore(st);
      var setEl = host.querySelector('[data-sb-set]');
      if (setEl) {
        if (setEl.textContent !== ss.text) setEl.textContent = ss.text;
        setEl.setAttribute('aria-label', '세트 스코어 ' + ss.text);
      }
      var subEl = host.querySelector('[data-sb-sub]');
      if (subEl) subEl.textContent = sbSubText(st);
      var slot = host.querySelector('[data-sb-setslot]');
      if (slot) {
        var sh = sbSetsHtml(st);
        if (slot.innerHTML !== sh) slot.innerHTML = sh;
      }
      var foot = host.querySelector('[data-sb-foot]');
      if (foot) {
        var fh = sbFootHtml(st);
        if (foot.innerHTML !== fh) foot.innerHTML = fh;
      }
      if (flashSide) {
        var fl = host.querySelector('[data-sb-num="' + flashSide + '"]');
        if (fl) {
          fl.classList.remove('is-bump');
          if (fl.offsetWidth) { /* 레이아웃 한 번 읽어 애니메이션을 다시 시작 */ }
          fl.classList.add('is-bump');
        }
      }
      paintCfgSum(host);            /* 점수제·종목이 바뀌면 설정 줄 요약도 그 자리에서 */
    }
    function save() {
      sync();
      var draft = (ctx.store && ctx.store.state && ctx.store.state.drafts && ctx.store.state.drafts.log) || {};
      var patch = SB.draftPatch(sbState, draft);
      if (!patch) { UI.toast('한 세트를 마치면 넣을 수 있어요'); return; }
      var summary = SB.summary(sbState);
      var who = [];
      if (patch.partner && sbState.type !== '단식') who.push(patch.partner);
      if (patch.rival) who.push(patch.rival);
      sbClose();
      sbState = null;                       /* 넣었으니 다음엔 새 점수판으로 */
      ctx.actions.setDraft(patch);
      UI.haptic(16);
      if (ctx.repaint) ctx.repaint();
      UI.toast((summary.count > 1 ? summary.count + '세트 ' : '') + '점수를 일지에 넣었어요' +
        (who.length ? ' · ' + who.join(' vs ') : '') + ' · 저장을 누르면 AI 분석까지 이어져요');
      setTimeout(function () {
        var form = document.querySelector('[data-form="log"]');
        if (form && form.scrollIntoView) form.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 160);
    }

    function sbClose() {
      if (!node) return;
      var n = node;
      node = null;
      /* 2026-12-28 점심 점검 ② — 점수판을 닫으면 '세트를 초기화했어요 · 되돌리기' 토스트도 함께 정리.
       *  다른 화면(주간·월간 리포트 등)을 열었을 때 하단에 남아 가리지 않게 합니다. */
      if (UI.toastClearTag) UI.toastClearTag('sb-reset');
      window.removeEventListener('popstate', sbOnPop);
      window.removeEventListener('resize', sbOnResize);
      window.removeEventListener('orientationchange', sbOnResize);
      if (sbOrient === 'land') sbLockOrient(false);
      sbOrient = '';
      sbPicker = '';
      sbFold = '';                           /* 다음에 열 때는 기기 방향을 따라 접고 펐습니다 */
      sbFoldLand = null;
      n.classList.remove('is-on');
      document.body.classList.remove('no-scroll');
      setTimeout(function () { if (n.parentNode) n.parentNode.removeChild(n); }, 200);
      UI.overlay.close();
    }

    /* 기기를 돌리면(또는 창 크기가 바뀌면) 배치와 버튼 글자를 바로 맞춥니다 */
    function sbOnResize() {
      if (!node) return;
      sbApplyOrient(node);
      repaint();
    }

    function sbOnPop() {
      /* 뒤로 가기 — 앱을 나가지 않고 점수판만 닫습니다 */
      if (!node) return;
      var n = node;
      node = null;
      if (UI.toastClearTag) UI.toastClearTag('sb-reset');   /* 2026-12-28 점심 점검 ② */
      UI.overlay.reset();
      window.removeEventListener('popstate', sbOnPop);
      window.removeEventListener('resize', sbOnResize);
      window.removeEventListener('orientationchange', sbOnResize);
      if (sbOrient === 'land') sbLockOrient(false);
      sbOrient = '';
      sbPicker = '';
      sbFold = '';
      sbFoldLand = null;
      n.classList.remove('is-on');
      document.body.classList.remove('no-scroll');
      setTimeout(function () { if (n.parentNode) n.parentNode.removeChild(n); }, 200);
    }

    node = document.createElement('div');
    node.id = 'sbfull';
    node.className = 'sbfull';
    node.setAttribute('role', 'dialog');
    node.setAttribute('aria-modal', 'true');
    node.setAttribute('aria-label', '코트 점수판');
    node.innerHTML = scoreboardHtml(sbState, { swap: sbSwap, picker: sbPicker, cands: cands() });
    document.body.appendChild(node);
    document.body.classList.add('no-scroll');
    sbApplyOrient(node);                       /* 가로로 든 채면 바로 가로 배치로 */
    UI.overlay.open();
    window.addEventListener('popstate', sbOnPop);
    window.addEventListener('resize', sbOnResize);
    window.addEventListener('orientationchange', sbOnResize);
    requestAnimationFrame(function () { if (node) node.classList.add('is-on'); });

    /* 이름 고르기 칸에 적는 동안 — 화면을 다시 그리지 않아 키보드·커서가 끊기지 않습니다.
     * 이름표 버튼 글자와 전적 줄만 그 자리에서 고칩니다. */
    node.addEventListener('input', function (ev) {
      var el = ev.target;
      var field = el && el.getAttribute && el.getAttribute('data-sb-name-input');
      if (!field) return;
      sbState = SB.setName(sbState, field, el.value);
      /* 복식 상대는 두 칸이 한 버튼(상대 팀)에 함께 보입니다 */
      var btnField = field === 'rival2' ? 'rival' : field;
      var btnV = node.querySelector('[data-sb-pick="' + btnField + '"] .sb__team-v');
      if (btnV) {
        var shown = (field === 'rival' || field === 'rival2') ? SB.rivalText(sbState) : el.value;
        btnV.textContent = shown || '고르기';
        btnV.classList.toggle('is-empty', !shown);
      }
      /* 이름을 적기 시작하면 '아직 맞붙은 상대가 없어요' 안내는 접습니다 */
      var emptyEl = node.querySelector('[data-sb-empty="' + field + '"]');
      if (emptyEl) emptyEl.hidden = !!String(el.value || '').trim();
    });

    /* 이름 칸에서 Enter — 옆의 '적용' 버튼과 똑같이 이름을 확정하고 칸을 닫습니다.
     * (예전에는 Enter가 아무 일도 하지 않아 적은 이름이 확정됐는지 알 수 없었습니다) */
    node.addEventListener('keydown', function (ev) {
      if (ev.key !== 'Enter') return;
      var el = ev.target;
      var field = el && el.getAttribute && el.getAttribute('data-sb-name-input');
      if (!field) return;
      ev.preventDefault();
      sbState = SB.setName(sbState, field, el.value);
      if (typeof el.blur === 'function') el.blur();
      sbPicker = '';
      UI.haptic(6);
      repaint();
    });

    node.addEventListener('click', function (ev) {
      var el;
      if ((el = ev.target.closest('[data-sb-close]'))) {
        ev.preventDefault();
        sbClose();
        return;
      }
      if ((el = ev.target.closest('[data-sb-pick]'))) {
        ev.preventDefault();
        var pickField = el.getAttribute('data-sb-pick') === 'rival' ? 'rival' : 'partner';
        sbPicker = sbPicker === pickField ? '' : pickField;
        UI.haptic(6);
        paintTeams(node.querySelector('[data-sb]'));    /* 이름 칸만 열고 닫습니다 */
        return;
      }
      if ((el = ev.target.closest('[data-sb-name-apply]'))) {
        ev.preventDefault();
        var applyField = el.getAttribute('data-sb-name-apply');
        if (applyField !== 'partner' && applyField !== 'rival' && applyField !== 'rival2') applyField = 'partner';
        /* 화면에 지금 적혀 있는 글자를 그대로 확정합니다 (적는 중에도 이미 반영되고 있음) */
        var applyInp = node.querySelector('[data-sb-name-input="' + applyField + '"]');
        sbState = SB.setName(sbState, applyField, applyInp ? applyInp.value : '');
        sbPicker = '';
        UI.toast(sbState[applyField]
          ? (applyField === 'partner' ? '파트너 이름을 적용했어요' : '상대 이름을 적용했어요')
          : '이름을 비웠어요');
        UI.haptic(8);
        repaint();
        return;
      }
      if (ev.target.closest('[data-sb-pick-close]')) {
        ev.preventDefault();
        sbPicker = '';
        paintTeams(node.querySelector('[data-sb]'));
        return;
      }
      if ((el = ev.target.closest('[data-sb-name]'))) {
        ev.preventDefault();
        var nameField = el.getAttribute('data-sb-name');
        if (nameField !== 'partner' && nameField !== 'rival' && nameField !== 'rival2') nameField = 'partner';
        var picked = el.getAttribute('data-sb-name-val') || '';
        /* 같은 칩을 다시 누르면 이름을 지웁니다(일지 파트너 칩과 같은 규칙) */
        sbState = SB.setName(sbState, nameField, sbState[nameField] === picked ? '' : picked);
        /* 복식에서 상대 1만 골랐으면 상대 2를 고를 수 있게 칸을 열어 둡니다 */
        var duo = nameField === 'rival' && sbState.type !== '단식' && !sbState.rival2;
        if (!duo) sbPicker = '';
        UI.haptic(8);
        var nmHost = node.querySelector('[data-sb]');
        paintTeams(nmHost);
        paintScores('');
        return;
      }
      /* 서브권 배지(서브/리시브)를 누르면 그 쪽으로 서브권을 바꿉니다 — 점수는 그대로 */
      if ((el = ev.target.closest('[data-sb-serve]'))) {
        ev.preventDefault();
        sync();
        var serveTo = el.getAttribute('data-sb-serve') === 'b' ? 'b' : 'a';
        if (sbServeSide(sbState) !== serveTo) {
          sbState = SB.setServe(sbState, serveTo);
          UI.haptic(6);
          paintScores('');
        }
        return;
      }
      if ((el = ev.target.closest('[data-sb-point]'))) {
        ev.preventDefault();
        sync();
        var side = el.getAttribute('data-sb-point') === 'b' ? 'b' : 'a';
        sbState = SB.point(sbState, side);
        sync();
        UI.haptic(sbState.over ? 26 : 8);   /* 세트가 끝나면 조금 긴 진동 — 화면에 '세트 종료'가 이미 보임 */
        paintScores(side);                  /* 점수 숫자·세트 스코어만 부드럽게 갱신 */
        return;
      }
      if ((el = ev.target.closest('[data-sb-mode-val]'))) {
        ev.preventDefault();
        var mode = SB.normalMode(el.getAttribute('data-sb-mode-val'));   /* 11·15·21·25점제 */
        if (mode !== sbState.mode) {
          sbState = SB.copy(sbState);
          sbState.mode = mode;
          sync();
          UI.haptic(6);
          var modeHost = node.querySelector('[data-sb]');
          paintSegs(modeHost);              /* 버튼 켜짐 표시만 바꾸고 전체를 다시 그리지 않습니다 */
          paintScores('');
        }
        return;
      }
      if ((el = ev.target.closest('[data-sb-rule-val]'))) {
        ev.preventDefault();
        var sudden = el.getAttribute('data-sb-rule-val') === 'sudden';
        if (sudden !== !!(SB.isSudden && SB.isSudden(sbState))) {
          sbState = SB.setSudden(sbState, sudden);   /* 점수는 그대로, 규칙만 바뀜 */
          sync();
          UI.haptic(6);
          var ruleHost = node.querySelector('[data-sb]');
          paintSegs(ruleHost);
          paintScores('');              /* 규칙 줄·헤더 아랫줄·설정 요약·세트 종료 판정까지 그 자리에서 */
        }
        return;
      }
      if ((el = ev.target.closest('[data-sb-type-val]'))) {
        ev.preventDefault();
        var type = SB.normalType(el.getAttribute('data-sb-type-val'));
        if (type !== sbState.type) {
          sbState = SB.copy(sbState);
          sbState.type = type;
          sync();
          UI.haptic(6);
          var typeHost = node.querySelector('[data-sb]');
          paintSegs(typeHost);
          paintTeams(typeHost);             /* 복식↔단식은 이름 버튼 모양만 달라집니다 */
          paintScores('');
        }
        return;
      }
      if (ev.target.closest('[data-sb-undo]')) {
        ev.preventDefault();
        sync();
        var before = { a: sbState.a, b: sbState.b };
        sbState = SB.undo(sbState);
        var moved = sbState.a !== before.a ? 'a' : sbState.b !== before.b ? 'b' : '';
        UI.haptic(6);
        paintScores(moved);
        return;
      }
      if (ev.target.closest('[data-sb-swap]')) {
        ev.preventDefault();
        sbSwap = !sbSwap;
        UI.haptic(6);
        paintSwap(node.querySelector('[data-sb]'));      /* 카드 두 장의 자리만 맞바꿉니다 */
        return;
      }
      /* 설정 접기/펴기 — 접으면 점수 카드와 +1 터치 영역이 화면을 다 씁니다 */
      if (ev.target.closest('[data-sb-fold]')) {
        ev.preventDefault();
        var foldHost = node.querySelector('[data-sb]');
        var foldLand = foldHost && foldHost.getAttribute('data-sb-view') === 'land';
        sbFold = sbIsFold(foldLand) ? 'open' : 'fold';
        sbFoldLand = !!foldLand;
        UI.haptic(6);
        paintFold(foldHost, sbIsFold(foldLand));
        return;
      }
      /* 가로 ↔ 세로 보기 — 회전 잠금을 켜 둔 기기도 CSS 로 가로를 만듭니다 */
      if (ev.target.closest('[data-sb-rotate]')) {
        ev.preventDefault();
        var toLand = !sbIsLand();
        sbOrient = toLand ? 'land' : 'port';
        sbApplyOrient(node);
        sbLockOrient(toLand);
        UI.haptic(8);
        paintOrient(node.querySelector('[data-sb]'));
        return;
      }
      if (ev.target.closest('[data-sb-reset]')) {
        ev.preventDefault();
        sync();
        /* bm-v1.174.0 — Day 23(실수 방지): 지우기 직전 점수·세트 스코어를 잠시 들고 있다가
         *  토스트의 '되돌리기' 한 번으로 그대로 돌립니다(경기 중이라 확인창 대신 토스트). */
        var prevSet = SB.copy(sbState);
        var hadSet = !!(prevSet.a || prevSet.b || prevSet.over);
        sbState = SB.resetSet(sbState);
        UI.haptic(10);
        paintScores('');
        if (hadSet) {
          UI.toast('세트를 초기화했어요', 'info', {
            tag: 'sb-reset',
            action: {
              label: '되돌리기',
              onAct: function () {
                sbState = SB.copy(prevSet);
                paintScores('');
                UI.haptic(8);
                UI.toast('세트 점수를 되돌렸어요');
              }
            }
          });
        }
        return;
      }
      if (ev.target.closest('[data-sb-next]')) {
        ev.preventDefault();
        sync();
        sbState = SB.nextSet(sbState);
        UI.haptic(10);
        paintScores('');
        return;
      }
      if (ev.target.closest('[data-sb-save]')) {
        ev.preventDefault();
        save();
        return;
      }
    });
    return node;
  }

  /* 2026-12-22 저녁 점검 ② — 일지 삭제 직후 하단 저장 바가 사라지던 문제.
   *  삭제 확인 → repaint() 가 삭제 전 스크롤 위치를 되살리는데 목록이 짧아진 만큼 화면이
   *  아래(최근 기록 끝)로 밀려 내려가고, 입력 카드가 화면 위로 벗어나 watchSaveBar 가
   *  savebar-away 를 붙여 '저장하고 AI 분석' 바(와 안내 한 줄)가 display:none 이 됐습니다.
   *  삭제 뒤에는 일지 입력 카드로 돌아가 하단 저장 바가 바로 보이게 합니다. */
  function revealLogFormAfterDelete(root) {
    if (typeof document === 'undefined') return;
    var form = logFormEl(root);
    if (form) {
      try { form.scrollIntoView({ block: 'start' }); }
      catch (e) { try { form.scrollIntoView(); } catch (e2) { /* 아주 옛 웹뷰 */ } }
    }
    var view = document.querySelector('#main .view[data-view="log"]');
    if (view) view.classList.remove('savebar-away');
  }

  /* ---------- 첫 화면 히어로 요약 (bm-v1.64.0) ----------
   * '이번 달 N분 · 승률 · 최근 2주'는 일지 저장/수정/삭제로 바로 바뀌는데,
   * 예전에는 view.update 가 이 카드를 그리지 않아 탭을 다시 열기 전까지 옛 숫자가 남았습니다.
   *  · render 와 update 가 같은 heroBlock 을 쓰고, 값이 바뀌었을 때만 다시 그립니다.
   *  · 바뀐 숫자가 없으면 건드리지 않아 입력 중 화면이 흔들리지 않습니다. */
  function heroSig(state) {
    var st = (state && state.data && state.data.stats) || {};
    return [
      st.streak || 0, st.sessions14 || 0,
      st.winRate == null ? '-' : st.winRate,
      heroWinBasis(st),
      st.minutesMonth || 0, st.avgCond == null ? '-' : st.avgCond,
      (state && state.me && state.me.nick) || ''
    ].join('|');
  }

  /* 2026-12-30 06:00 점검 ② — 홈 요약의 승률은 기간을 따로 두지 않은 '지금까지 누적' 기준입니다.
   *  (승패가 남은 일지 기록 wins+losses 기준 · 월간 리포트의 '이번 달 전체 승률'과 기준이 달라요) */
  function heroWinBasis(st) {
    var w = Number(st && st.wins), l = Number(st && st.losses);
    if (!isFinite(w) || !isFinite(l)) return 0;
    return w + l;
  }

  function heroBlock(state) {
    var stats = (state.data && state.data.stats) || {};
    var winBasis = heroWinBasis(stats);
    var winTitle = '지금까지 승패가 남은 기록 ' + winBasis + '건 기준';
    return '' +
      '<section class="card card--hero" data-sig="' + U.esc(heroSig(state)) + '">' +
      '<div class="hero__top"><div><p class="hero__hi">' + U.esc((state.me && state.me.nick) || '회원') + '님, 오늘 어땠나요?</p>' +
      '<p class="hero__sub">' + (stats.streak >= 2 ? stats.streak + '일 연속 기록 중 🔥' : '한 줄만 남겨도 AI가 다음 훈련을 골라드려요') + '</p></div>' +
      /* 2026-12-16 06:00 점검 — 옆 칸(70% · 95분)처럼 숫자만 있으면 무엇의 수인지 헷갈려서
       *  '최근 2주' 숫자에 '회'를 붙입니다(9 → 9회). 숫자 자체·서명(heroSig)은 그대로입니다. */
      '<div class="hero__stat"><strong>' + (stats.sessions14 || 0) + '<i>회</i></strong><span>최근 2주</span></div></div>' +
      '<div class="stat-strip">' +
      '<div' + (winBasis ? ' title="' + U.esc(winTitle) + '"' : '') + '>' +
      '<span>' + (winBasis ? '누적 승률 · ' + winBasis + '건' : '누적 승률') + '</span>' +
      '<strong>' + (stats.winRate == null ? '—' : stats.winRate + '%') + '</strong></div>' +
      '<div><span>이번 달</span><strong>' + (stats.minutesMonth || 0) + '<i>분</i></strong></div>' +
      '<div><span>평균 컨디션</span><strong>' + (stats.avgCond == null ? '—' : stats.avgCond) + '</strong></div>' +
      '</div>' +
      /* bm-v1.62.0 — 인스타 공유 입구를 첫 화면에.
       *  요약 카드 안(스크롤 없이 보이는 자리)에서 1탭으로 시트가 열립니다.
       *  bm-v1.64.0 — 카드를 다시 그려도 이 버튼은 늘 최신 일지(state.data.records[0])로 열립니다. */
      '<button type="button" class="hero__share" data-act="share-card" data-sc-mode="today"' +
      ' data-share-entry="log-hero" aria-label="인스타 공유 카드 만들기">' +
      '<span class="hero__share-ico" aria-hidden="true">📸</span>' +
      '<span class="hero__share-t">인스타 공유</span>' +
      '<span class="hero__share-s">오늘 운동 · 대회 인증</span>' +
      UI.icon('arrow', 'hero__share-car') + '</button>' +
      /* 코트에서 바로 쓰는 도구 — 이제 '코트 점수판' 한 칸 (bm-v1.188.0 · 영상 자세 비교 제거) */
      '<div class="courttools">' +
      '<button type="button" class="courttool" data-act="open-scoreboard">' +
      UI.icon('plus') +
      '<span class="courttool__t">코트 점수판<small>11·15·21·25점 · 듀스 자동 · 끝나면 일지로</small></span>' +
      UI.icon('arrow', 'courttool__car') + '</button>' +
      '</div>' +
      '</section>';
  }

  /* 2026-12-20 06:00 점검 — 메인 '최근 기록'은 최신 8건만 보여 주고,
   *  상세 리포트는 기간 안 기록 전체를 셉니다. 건수가 달라 보이지 않게
   *  전체 건수가 더 있을 때는 '최신 8건 · 전체 N건'으로 함께 적습니다. */
  var RECENT_LIMIT = 8;
  function recentHeaderHtml(state) {
    var all = (state.data.records || []).length;
    var shown = Math.min(all, RECENT_LIMIT);
    var label = all > RECENT_LIMIT
      ? '최신 ' + shown + '건 · 전체 ' + all + '건'
      : shown + '건';
    return '<header class="card__head"><h2>최근 기록</h2><span class="muted">' + label + '</span></header>';
  }

  var view = {
    title: '일지 & AI',
    /* bm-v1.149.0 — 저장 전 검증(테스트가 경계값을 직접 넣어 봄) */
    logIssues: logIssues,
    LOG_MINUTES_MAX: LOG_MINUTES_MAX,
    LOG_NOTE_MAX: LOG_NOTE_MAX,
    render: function (state) {
      var d = state.drafts.log;
      var an = state.analysis;
      var editing = !!(state.ui && state.ui.editLogId);
      var iss = logIssues(d);          /* bm-v1.149.0 — 저장 전 검증(칸 안내·버튼 잠금) */
      var locked = iss.blocking.length > 0;
      var recent = (state.data.records || []).slice(0, RECENT_LIMIT);
      var stats = state.data.stats || {};
      return '' +
        heroBlock(state) +

        /* bm-v1.76.0 — 줄 교체 시기가 됐을 때만 일지 위에 조용한 안내 한 줄 */
        (BM.gear ? BM.gear.bannerHtml(state) : '') +

        routineBlock(state) +

        /* 코치 유형이면 피드백 흐름으로 이어지는 짧은 카드 */
        roleHint(state) +

        /* 주간 약점 3회 챌린지 — 루틴 요약 바로 아래(루틴을 건너뛰었거나 초심 1주차 전이면 숨김) */
        challengeBlock(state) +

        beginnerBlock(state) +

        /* v1.35: 파트너별 승률은 '저장 결과 요약'이라 오늘 일지 입력 아래로 내렸습니다
         *  (입력까지 76px 빨라지고, 저장하면 바로 아래에서 숫자가 바뀝니다) */
        '<section class="card" data-form="log">' +
        '<header class="card__head"><h2>' + (editing ? '지난 일지 수정' : '오늘 일지') + '</h2>' +
        '<label class="datepick"><input type="date" data-field="date" max="' + U.esc(U.ymd()) + '" aria-invalid="' + (iss.date ? 'true' : 'false') + '" value="' + U.esc(d.date) + '"></label></header>' +
        (iss.date ? '<p class="field__hint is-warn" data-log-bad="date" style="margin:-2px 0 8px">' + U.esc(iss.date) + '</p>' : '') +

        (editing
          ? '<div data-edit-banner>' +
            '<div class="pp__note pp__note--info">' + UI.icon('edit') +
            '<span><b>' + U.esc(U.dayLabel(d.date)) + ' 일지를 고치는 중이에요.</b> 저장하면 새 기록이 쌓이지 않고 이 일지만 바뀝니다.</span></div>' +
            '<div class="row mt8"><button type="button" class="linkbtn" data-act="cancel-edit">수정 취소</button></div></div>'
          : '') +

        /* bm-v1.135.0 — 저장 직후 한 줄(방금 저장했어요 · 아래 칸은 비워 뒀어요) */
        savedNote(state) +

        /* 2026-12-04 — 날이 바뀌어 어제 초안을 되살렸을 때의 작은 안내 */
        (!editing ? draftCarryBlock(state) : '') +

        /* bm-v1.79.0 — 입력 폼 맨 위 '⚡ 지난 운동 그대로 채우기' (오늘 이전 지난 일지가 있을 때만) */
        quickFillSlot(state) +

        /* v1.56 — 컨디션은 5단계 구간 카드(세로 5줄)로 고릅니다. 훈련강도는 그대로 슬라이더 */
        '<div class="field field--cond"><div class="field__label"><span>컨디션</span><b data-out="cond"' + (d.cond == null ? ' class="is-unset"' : '') + '>' + (d.cond == null ? LB.missing : D.condRangeText(d.cond)) + '</b></div>' +
        condBands(d) + '</div>' +

        '<div class="field field--intensity"><div class="field__label"><span>훈련강도</span><b data-out="intensity"' + (d.intensity == null ? ' class="is-unset"' : '') + '>' + (d.intensity == null ? LB.missing : d.intensity) + '</b></div>' +
        '<input type="range" min="1" max="10" step="1" value="' + (d.intensity == null ? 5 : d.intensity) + '" data-field="intensity" class="range" style="--fill:' + fillOf(d.intensity) + '%' + '" aria-label="훈련 강도 1에서 10">' +
        '<div class="range__ends"><span>가볍게</span><span>전력</span></div></div>' +

        '<div class="field"><div class="field__label"><span>운동 시간</span><b data-out="minutes"' + (d.minutes == null ? ' class="is-unset"' : '') + '>' + (d.minutes == null ? LB.missing : d.minutes + '분') + '</b></div>' +
        '<div class="stepper"><button type="button" class="step" data-step="-5" aria-label="5분 줄이기">−</button>' +
        '<input type="number" inputmode="numeric" min="0" max="' + LOG_MINUTES_MAX + '" step="5" value="' + (d.minutes == null ? '' : d.minutes) + '" placeholder="60" data-field="minutes" aria-label="운동 시간(분)" aria-invalid="' + (iss.minutes ? 'true' : 'false') + '">' +
        '<button type="button" class="step" data-step="5" aria-label="5분 늘리기">+</button></div>' +
        (iss.minutes ? '<p class="field__hint is-warn" data-log-bad="minutes">' + U.esc(iss.minutes) + '</p>' : '') + '</div>' +

        /* 선수 유형(또는 MY에서 켠 사람)은 7대 훈련 블록, 그 외에는 지금의 완료 훈련 칩 */
        (proOn(state) ? proBlock(state, d) : doneField(d)) +
        gamesFold(d, state) +

        '<div class="field"><div class="field__label"><span>아픈 부위</span><small>없으면 그대로</small></div>' +
        UI.chips('pain', D.VOCAB.pain, d.pain, { scroll: true }) + '</div>' +

        '<div class="field"><div class="field__label"><span>약점 기술</span><small>오늘 아쉬웠던 것</small></div>' +
        UI.chips('weakness', D.VOCAB.weakness, d.weakness, { scroll: true }) + '</div>' +

        /* v1.55 — 메모·영상 링크는 기본 접힘(가끔 쓰는 칸), 값이 있으면 펼쳐집니다 */
        detailFold(d) +

        '<div class="submit-wrap savebar">' +
        '<button class="btn btn--primary btn--big" data-act="save-log"' + (locked ? ' disabled aria-disabled="true"' : '') + '>' +
        UI.icon('check') + '<span>' + (editing ? '수정 저장' : '저장하고 AI 분석') + '</span></button>' +
        '<p class="hint' + (locked ? ' is-warn' : '') + '" data-log-need>' +
        (locked ? U.esc(iss.hint) : (editing ? '바뀐 칸만 새로 계산해 이 일지에 반영합니다' : '비워 둔 항목은 저장하지 않아요')) + '</p></div>' +
        '</section>' +

        analysisCard(an, state) +

        /* v1.41 — 주간·월간 상세 리포트 입구 (AI 카드 아래 한 줄) */
        (BM.report ? BM.report.entryHtml() : '') +

        /* 복식 파트너별 승률 — 파트너 이름을 적은 일지가 있을 때만 (일지 입력·분석 바로 아래) */
        partnerBlock(state) +

        /* 라이벌(상대) 맞대결 전적 — 상대 이름을 적은 일지가 있을 때만 (bm-v1.54.0) */
        rivalBlock(state) +

        '<section class="card" data-region="recent">' +
        recentHeaderHtml(state) +
        (recent.length ? '<ul class="loglist">' + recent.map(function (r) { return recentRow(r, state); }).join('') + '</ul>'
          : recentEmptyHtml()) +
        '</section>';
    },

    mount: function (root, ctx) {
      /* 저장 바가 분석 카드를 읽는 동안 가리지 않게 (2026-11-30) */
      watchSaveBar(root);

      /* 초보자 루틴: 펼침 상태 기억 — 카드가 다시 그려져도 접히지 않습니다 */
      root.addEventListener('toggle', function (ev) {
        var box = ev.target;
        if (box && box.matches && box.matches('[data-rtn]')) routineOpen = !!box.open;
        /* 세부 기록(메모·영상) 접기 — 사용자가 접었다 펜 상태를 기억합니다 */
        if (box && box.matches && box.matches('[data-fold="detail"]')) detailOpen = !!box.open;
      }, true);

      /* 초보자 루틴: 체크 · 주차 이동 · 체크 지우기 (카드가 다시 그려져도 살아 있게 위임) */
      root.addEventListener('change', function (ev) {
        var cb = ev.target.closest ? ev.target.closest('[data-rtn-item]') : null;
        if (!cb || !BM.routine) return;
        var id = cb.getAttribute('data-rtn-item');
        var item = null;
        for (var i = 0; i < BM.routine.ALL_ITEMS.length; i++) {
          if (BM.routine.ALL_ITEMS[i].id === id) { item = BM.routine.ALL_ITEMS[i]; break; }
        }
        if (!item) return;
        var before = BM.routine.stats(ctx.store.state.routine);
        ctx.actions.toggleRoutine(id);
        var after = BM.routine.stats(ctx.store.state.routine);
        var was = before.weeks[item.week - 1], now = after.weeks[item.week - 1];
        if (was && now && !was.complete && now.complete) {
          UI.haptic(14);
          if (now.no < 4) {
            UI.toast(now.no + '주차 완료! ' + (now.no + 1) + '주차로 넘어가요');
            ctx.actions.setRoutineWeek(now.no + 1);
          } else {
            UI.toast('4주 루틴 완주! 정말 수고했어요 🎉');
          }
        } else {
          UI.haptic(8);
        }
      });

      var form = root.querySelector('[data-form="log"]');
      if (!form) return;

      /* bm-v1.149.0 — Day 18: 입력·선택하는 즉시 저장 버튼 잠금과 안내를 따라오게
       *  · 기존 입력/클릭 처리가 끝난 뒤에 도는 별도 리스너라 동작은 하나도 안 바꿉니다.
       *  · 화면 전체를 다시 그리지 않고 버튼·안내 글자만 바꿉니다(Day 14). */
      form.addEventListener('input', function () { syncLogGuard(form, ctx.store.state); }, { passive: true });
      form.addEventListener('click', function () { syncLogGuard(form, ctx.store.state); });
      syncLogGuard(form, ctx.store.state);

      /* 게임 목록을 상태에서 다시 그립니다 (추가·삭제·점수제 변경) */
      function repaintGames(focusLast) {
        var host = form.querySelector('[data-gamelist]');
        if (!host) return;
        var draft = ctx.store.state.drafts.log;
        var games = L.draftGames(draft);
        host.innerHTML = gamesRows(games);
        var sum = form.querySelector('[data-gamesum]');
        if (sum) sum.innerHTML = L.gamesSummaryText(games);
        if (focusLast) {
          var inputs = host.querySelectorAll('[data-field="gameA"]');
          if (inputs.length && inputs[inputs.length - 1].focus) inputs[inputs.length - 1].focus();
        }
      }

      form.addEventListener('input', function (ev) {
        var el = ev.target;
        var f = el.getAttribute && el.getAttribute('data-field');
        if (!f) return;
        if (f === 'cond' || f === 'intensity') {
          var out = form.querySelector('[data-out="' + f + '"]');
          if (out) { out.textContent = el.value; out.classList.remove('is-unset'); }
          el.style.setProperty('--fill', fillOf(+el.value) + '%');
          var patch1 = {}; patch1[f] = +el.value; ctx.actions.setDraft(patch1);
        } else if (f === 'minutes') {
          var mo = form.querySelector('[data-out="minutes"]');
          var mv = el.value === '' ? null : U.clamp(+el.value || 0, 0, 300);
          if (mo) {
            mo.textContent = mv == null ? LB.missing : mv + '분';
            mo.classList.toggle('is-unset', mv == null);
          }
          ctx.actions.setDraft({ minutes: mv });
        } else if (f === 'gameA' || f === 'gameB') {
          var gi = +el.getAttribute('data-gi');
          var games = L.draftGames(ctx.store.state.drafts.log).slice();
          var g = { a: games[gi] ? games[gi].a : '', b: games[gi] ? games[gi].b : '' };
          g[f === 'gameA' ? 'a' : 'b'] = el.value;
          games[gi] = g;
          ctx.actions.setDraft({ games: games });
          var sum = form.querySelector('[data-gamesum]');
          if (sum) sum.innerHTML = L.gamesSummaryText(games);
        } else if (f === 'date') {
          ctx.actions.setDraft({ date: el.value });
        } else if (f === 'note') {
          ctx.actions.setDraft({ note: el.value });
          var nc = form.querySelector('[data-note-count]');
          if (nc) {
            var nl = noteLen(el.value);
            nc.textContent = nl > LOG_NOTE_MAX
              ? ('메모는 ' + LOG_NOTE_MAX + '자까지 적을 수 있어요 (지금 ' + nl + '자)')
              : (nl + ' / ' + LOG_NOTE_MAX + '자');
            nc.classList.toggle('is-warn', nl > LOG_NOTE_MAX);
          }
        } else if (f === 'partner') {
          /* 이름은 저장할 때 정리합니다(20자·줄바꿈 제거) — 입력 중 커서가 끊기지 않게 그대로 둡니다 */
          ctx.actions.setDraft({ partner: el.value });
          paintPartnerNow(ctx, form, el.value);
        } else if (f === 'rival') {
          ctx.actions.setDraft({ rival: el.value });
          paintRivalNow(ctx, form, el.value);
        } else if (f === 'video') {
          ctx.actions.setDraft({ video: el.value });
          var vh = form.querySelector('[data-video-hint]');
          if (vh) {
            var hint = videoHintOf(el.value);
            vh.textContent = hint.text;
            vh.classList.toggle('is-warn', hint.bad);
          }
        } else if (f === 'videoNote') {
          ctx.actions.setDraft({ videoNote: el.value });
        } else if (f === 'proNote') {
          /* 7대 훈련 — 적는 칸은 입력 중 커서가 끊기지 않게 그대로 두고 초안만 갱신합니다 */
          var pname = el.getAttribute('data-pro-name');
          var ppro = JSON.parse(JSON.stringify(ctx.store.state.drafts.log.pro || {}));
          ppro[pname] = el.value;
          ctx.actions.setDraft({ pro: ppro });
          var pli = el.closest('[data-pro]');
          var psum = pli && pli.querySelector('.pro__sum');
          if (psum) psum.textContent = el.value;
        }
      }, { passive: true });

      form.addEventListener('click', function (ev) {
        /* v1.56 — 컨디션 5단계: 누른 구간만 켜고, 그 구간의 대표 점수(2·4·6·8·10)를 저장합니다.
         * 다시 누르면 선택을 풀어 '미입력'으로 돌아갑니다(칸을 비워 저장하는 예전 방식 그대로). */
        var band = ev.target.closest('[data-cond-band]');
        if (band) {
          ev.preventDefault();
          var wasOn = band.classList.contains('is-on');
          var picked = wasOn ? null : Number(band.getAttribute('data-cond-val'));
          Array.prototype.forEach.call(form.querySelectorAll('[data-cond-band]'), function (b) {
            b.classList.remove('is-on');
            b.setAttribute('aria-checked', 'false');
          });
          if (!wasOn && isFinite(picked)) {
            band.classList.add('is-on');
            band.setAttribute('aria-checked', 'true');
          }
          var co = form.querySelector('[data-out="cond"]');
          if (co) {
            co.textContent = picked == null ? LB.missing : D.condRangeText(picked);
            co.classList.toggle('is-unset', picked == null);
          }
          var hidden = form.querySelector('input[data-field="cond"]');
          if (hidden) hidden.value = picked == null ? '' : picked;
          ctx.actions.setDraft({ cond: picked });
          UI.haptic(wasOn ? 4 : 8);
          return;
        }
        var step = ev.target.closest('[data-step]');
        if (step) {
          ev.preventDefault();
          var input = form.querySelector('[data-field="minutes"]');
          var next = U.clamp((+input.value || 0) + (+step.getAttribute('data-step')), 0, 300);
          input.value = next;
          var mo = form.querySelector('[data-out="minutes"]');
          if (mo) { mo.textContent = next + '분'; mo.classList.remove('is-unset'); }
          ctx.actions.setDraft({ minutes: next });
          UI.haptic(6);
          return;
        }
        var addGame = ev.target.closest('[data-act="add-game"]');
        if (addGame) {
          ev.preventDefault();
          var list = L.draftGames(ctx.store.state.drafts.log).slice();
          list.push({ a: '', b: '' });
          ctx.actions.setDraft({ games: list });
          repaintGames(true);
          UI.haptic(8);
          return;
        }
        var removeGame = ev.target.closest('[data-act="remove-game"]');
        if (removeGame) {
          ev.preventDefault();
          var at = +removeGame.getAttribute('data-gi');
          var left = L.draftGames(ctx.store.state.drafts.log).slice();
          left.splice(at, 1);
          if (!left.length) left = [{ a: '', b: '' }];
          ctx.actions.setDraft({ games: left });
          repaintGames(false);
          UI.haptic(6);
          return;
        }
        var modeBtn = ev.target.closest('[data-gamemode-val]');
        if (modeBtn) {
          ev.preventDefault();
          var mode = +modeBtn.getAttribute('data-gamemode-val');
          mode = (BM.scoreboard && BM.scoreboard.normalMode) ? BM.scoreboard.normalMode(mode) : (mode === 25 ? 25 : 21);
          ctx.actions.setDraft({ gameMode: mode });
          UI.$$('[data-gamemode-val]', form).forEach(function (b) {
            var on = +b.getAttribute('data-gamemode-val') === mode;
            b.classList.toggle('is-on', on);
            b.setAttribute('aria-pressed', on ? 'true' : 'false');
          });
          UI.haptic(6);
          return;
        }
        /* 최근 파트너 칩 — 1탭으로 이름을 넣고, 같은 칩을 다시 누르면 지웁니다 */
        var ptnChip = ev.target.closest('[data-ptn-chip]');
        if (ptnChip) {
          ev.preventDefault();
          var ptnInput = form.querySelector('[data-field="partner"]');
          var picked = ptnChip.getAttribute('data-ptn-chip') || '';
          /* 지금 값은 저장소 초안이 기준 — 저장한 뒤 폼에 남은 글자와 어긋나지 않게 (v1.54) */
          var now = String(((ctx.store.state.drafts.log || {}).partner) || '').replace(/\s+/g, ' ').trim();
          var next = now === picked ? '' : picked;
          if (ptnInput) ptnInput.value = next;
          ctx.actions.setDraft({ partner: next });
          paintPartnerNow(ctx, form, next);
          UI.$$('[data-ptn-chip]', form).forEach(function (b) {
            var on = next !== '' && b.getAttribute('data-ptn-chip') === next;
            b.classList.toggle('is-on', on);
            b.setAttribute('aria-pressed', on ? 'true' : 'false');
          });
          UI.haptic(8);
          return;
        }
        /* 최근 라이벌 칩 — 1탭으로 상대 이름을 넣고, 같은 칩을 다시 누르면 지웁니다 (bm-v1.54.0) */
        var rvlChip = ev.target.closest('[data-rvl-chip]');
        if (rvlChip) {
          ev.preventDefault();
          var rvlInput = form.querySelector('[data-field="rival"]');
          var rvlPicked = rvlChip.getAttribute('data-rvl-chip') || '';
          var rvlNow = String(((ctx.store.state.drafts.log || {}).rival) || '').replace(/\s+/g, ' ').trim();
          var rvlNext = rvlNow === rvlPicked ? '' : rvlPicked;
          if (rvlInput) rvlInput.value = rvlNext;
          ctx.actions.setDraft({ rival: rvlNext });
          paintRivalNow(ctx, form, rvlNext);
          UI.$$('[data-rvl-chip]', form).forEach(function (b) {
            var on = rvlNext !== '' && b.getAttribute('data-rvl-chip') === rvlNext;
            b.classList.toggle('is-on', on);
            b.setAttribute('aria-pressed', on ? 'true' : 'false');
          });
          UI.haptic(8);
          return;
        }
        /* 선수 7대 훈련 — 항목을 누르면 체크되면서 적는 칸이 열립니다 */
        var proBtn = ev.target.closest('[data-pro-toggle]');
        if (proBtn) {
          ev.preventDefault();
          var itemName = proBtn.getAttribute('data-pro-toggle') || '';
          var itemDef = D.proItemByName(itemName);
          if (!itemDef) return;
          var draft0 = ctx.store.state.drafts.log;
          var nextPro = JSON.parse(JSON.stringify(draft0.pro || {}));
          var nextDone = (draft0.done || []).slice();
          var wasOn = Object.prototype.hasOwnProperty.call(nextPro, itemName);
          var row = proBtn.closest('[data-pro]');
          var note = row ? row.querySelector('[data-pro-note]') : null;
          if (wasOn) {
            delete nextPro[itemName];
            nextDone = nextDone.filter(function (v) { return v !== itemName; });
          } else {
            nextPro[itemName] = note ? String(note.value || '') : '';
            if (nextDone.indexOf(itemName) < 0) nextDone.push(itemName);
          }
          ctx.actions.setDraft({ pro: nextPro, done: nextDone });
          if (row) row.classList.toggle('is-on', !wasOn);
          var box = proBtn.querySelector('.pro__box');
          if (box) box.textContent = wasOn ? '' : '✓';
          proBtn.setAttribute('aria-pressed', wasOn ? 'false' : 'true');
          var sumEl = row ? row.querySelector('.pro__sum') : null;
          if (sumEl) sumEl.textContent = wasOn ? '' : (nextPro[itemName] || '');
          if (note) {
            note.hidden = wasOn;
            if (!wasOn && note.focus) { try { note.focus(); } catch (e) { /* 무시 */ } }
          }
          UI.haptic(wasOn ? 4 : 8);
          return;
        }
        /* 선수 7대 훈련을 켜도 연습 경기(게임)·체력(런닝)은 함께 체크합니다.
         *  이름만 '완료 훈련' 칸에 넣고 빼므로 시트 26칸·7대 훈련 JSON은 그대로입니다. */
        var extraBtn = ev.target.closest('[data-pro-extra]');
        if (extraBtn) {
          ev.preventDefault();
          var extraName = extraBtn.getAttribute('data-pro-extra') || '';
          if (!extraName) return;
          var curDone = ((ctx.store.state.drafts.log || {}).done || []).slice();
          var at = curDone.indexOf(extraName);
          var extraWasOn = at >= 0;
          if (extraWasOn) curDone.splice(at, 1); else curDone.push(extraName);
          ctx.actions.setDraft({ done: curDone });
          extraBtn.classList.toggle('is-on', !extraWasOn);
          extraBtn.setAttribute('aria-pressed', extraWasOn ? 'false' : 'true');
          var extraMark = extraBtn.querySelector('.pro__extra-mark');
          if (extraMark) extraMark.textContent = extraWasOn ? '' : '✓';
          /* 2026-12-29 06:00 점검 ③ — '게임 연습 경기'를 체크하면 바로 아래 '경기 점수 선택' 접기를 저절로 펼칩니다 */
          if (!extraWasOn && extraName === '게임') openGamesFold(form);
          UI.haptic(extraWasOn ? 4 : 8);
          return;
        }
        var chip = ev.target.closest('[data-chip]');
        if (chip) {
          ev.preventDefault();
          UI.toggleChip(chip);
          var group = chip.closest('[data-chipgroup]');
          var name = group.getAttribute('data-chipgroup');
          var vals = UI.readChips(group);
          var patch = {}; patch[name] = vals;
          ctx.actions.setDraft(patch);
          /* 2026-12-29 06:00 점검 ③ — 완료 훈련(동호인)에서도 '게임'을 체크하면 경기 점수 선택 접기를 펼칩니다 */
          if (name === 'done' && vals.indexOf('게임') >= 0) openGamesFold(form);
          UI.haptic(6);
          return;
        }
        var seg = ev.target.closest('[data-segval]');
        if (seg) {
          ev.preventDefault();
          var segVal = seg.getAttribute('data-segval');
          UI.$$('.seg__btn', seg.parentNode).forEach(function (b) {
            var on = b.getAttribute('data-segval') === segVal;
            b.classList.toggle('is-on', on);
            b.setAttribute('aria-pressed', on ? 'true' : 'false');
          });
          ctx.actions.setDraft({ result: segVal });
          UI.haptic(6);
          return;
        }
        if (ev.target.closest('[data-act="quick-fill"]')) {
          ev.preventDefault();
          var fillRec = L.lastFillSource(ctx.store.state);
          var fillPatch = L.fillPatchOf(fillRec);
          if (!fillRec) { UI.toast('지난 일지가 아직 없어요'); return; }
          if (!Object.keys(fillPatch).length) { UI.toast('지난 일지에 채울 값이 없어요'); return; }
          ctx.actions.setDraft(fillPatch);
          /* 2026-12-29 06:00 점검 ② — 이 값들은 '채우기로 채운 값'이라고 표시해 둡니다(비우기 버튼은 이 표시가 있을 때만) */
          ctx.store.state.ui.quickFill = { from: 'last', snap: fillSnapOf(ctx.store.state.drafts.log) };
          if (ctx.repaint) ctx.repaint();   /* 폼 칸(컨디션 카드·슬라이더·칩)이 채워진 값으로 바로 바뀍니다 */
          UI.haptic(12);
          UI.toast('지난 운동 그대로 채웠어요 · 고치고 저장만 누르면 돼요');
          return;
        }
        /* 2026-12-22 저녁 점검 ② — '지난 운동 그대로 채우기'로 채운 값을 한 번에 비우기
         *  (컨디션 라디오 구간 선택 해제 포함). 잘못 눌렀으면 토스트 '되돌리기'로 되살립니다. */
        if (ev.target.closest('[data-act="quick-fill-clear"]')) {
          ev.preventDefault();
          var clearSt = ctx.store.state;
          if (!hasFillValues(clearSt)) { UI.toast('비울 값이 없어요'); return; }
          var beforeClear = JSON.parse(JSON.stringify(clearSt.drafts.log));
          var beforeQF = (clearSt.ui && clearSt.ui.quickFill) || null;
          ctx.actions.setDraft(quickFillClearPatch());
          if (ctx.repaint) ctx.repaint();
          UI.haptic(8);
          UI.toast('채운 값을 비웠어요', 'info', {
            action: {
              label: '되돌리기',
              onAct: function () {
                ctx.actions.setDraft(beforeClear);
                /* 2026-12-29 06:00 점검 ② — 되돌리면 '채운 값' 표시도 함께 돌려 비우기 버튼이 다시 보이게 */
                ctx.store.state.ui.quickFill = beforeQF;
                if (ctx.repaint) ctx.repaint();
                UI.haptic(8);
                UI.toast('비우기 전 값으로 되돌렸어요');
              }
            }
          });
          return;
        }
        /* 2026-12-09 18:00 점검 — 방금 저장한 오늘 기록 그대로 채우기(같은 날 한 번 더) */
        if (ev.target.closest('[data-act="quick-fill-last"]')) {
          ev.preventDefault();
          var savedRec = justSavedFillSource(ctx.store.state);
          var savedPatch = L.fillPatchOf(savedRec);
          if (!savedRec) { UI.toast('방금 저장한 기록이 없어요'); return; }
          if (!Object.keys(savedPatch).length) { UI.toast('방금 저장한 기록에 채울 값이 없어요'); return; }
          ctx.actions.setDraft(savedPatch);
          ctx.store.state.ui.quickFill = { from: 'saved', snap: fillSnapOf(ctx.store.state.drafts.log) };
          if (ctx.repaint) ctx.repaint();
          UI.haptic(12);
          UI.toast('방금 저장한 오늘 기록으로 채웠어요 · 고치고 저장만 누르면 돼요');
          return;
        }
        if (ev.target.closest('[data-act="save-log"]')) {
          ev.preventDefault();
          var saveRes = ctx.saveLog(ev.target.closest('[data-act="save-log"]'));
          /* 2026-12-18 18:00 점검 — 저장이 끝나면 펼쳐 둔 '메모 · 영상' 접기도 함께 접습니다.
           * 저장 후 초안이 비워지면 값이 있을 때만 접히던 예전 규칙 때문에, 메모가 비어 있는
           * 채로 펼쳐 두었던(또는 메모를 적었어도) 입력칸이 그대로 열려 AI 결과까지 스크롤이 길었습니다.
           * detailOpen=null 은 기본(값이 있으면 펼침 · 빈 초안은 닫힘) 상태입니다. */
          if (saveRes && saveRes.ok) {
            detailOpen = null;
            var savedFold = root.querySelector('[data-fold="detail"]');
            if (savedFold) savedFold.open = false;
          }
          return;
        }
      });

      root.addEventListener('click', function (ev) {
        /* bm-v1.76.0 — 내 라켓 · 스트링 편집 (위 배너에서 열기) */
        if (ev.target.closest('[data-act="gear-sheet"]')) {
          ev.preventDefault();
          UI.haptic(8);
          if (BM.gear) BM.gear.openSheet(ctx);
          return;
        }
        /* 코치 유형 안내 → 코치 탭 */
        if (ev.target.closest('[data-act="go-coach"]')) {
          ev.preventDefault();
          ctx.actions.setTab('coach');
          return;
        }
        /* v1.41 — 주간·월간 상세 리포트 */
        if (ev.target.closest('[data-act="open-report"]')) {
          ev.preventDefault();
          UI.haptic(8);
          if (BM.report) BM.report.openFrom(ctx);
          return;
        }
        /* 코트 점수판 — 11·15·21·25점 시트 */
        if (ev.target.closest('[data-act="open-scoreboard"]')) {
          ev.preventDefault();
          UI.haptic(8);
          scoreboardOpen(ctx);
          return;
        }
        /* 드릴 · 워밍업 옆 카운트다운 타이머 (한 번에 하나만) */
        var tStart = ev.target.closest('[data-timer-start]');
        if (tStart && BM.timer) {
          ev.preventDefault();
          var tHost = tStart.closest('[data-dtimer]');
          var tKey = tStart.getAttribute('data-timer-start');
          var tMin = +tStart.getAttribute('data-timer-min') || 3;
          var tName = tHost ? (tHost.getAttribute('data-dtimer-name') || '') : '';
          var res = BM.timer.start(tKey, tName, tMin);
          UI.haptic(10);
          UI.toast(tMin + '분 타이머를 시작했어요' + (res && res.replaced ? ' · 돌던 타이머는 멈췄어요' : ''));
          return;
        }
        if (ev.target.closest('[data-timer-toggle]') && BM.timer) {
          ev.preventDefault();
          BM.timer.toggle();
          UI.haptic(6);
          return;
        }
        if (ev.target.closest('[data-timer-reset]') && BM.timer) {
          ev.preventDefault();
          BM.timer.reset();
          UI.haptic(6);
          return;
        }
        /* 처음이라면 — 초보자 튜토리얼 · 용어 사전 · 기술 가이드 패널 */
        var begBtn = ev.target.closest('[data-act="beginner-open"]');
        if (begBtn) {
          ev.preventDefault();
          if (BM.beginner) {
            BM.beginner.open({
              tab: begBtn.getAttribute('data-beg-tab') || 'intro',
              skill: begBtn.getAttribute('data-beg-skill') || ''
            });
          }
          UI.haptic(8);
          return;
        }
        /* 선택 카드 — 시작하기 / 건너뛰기 */
        if (ev.target.closest('[data-act="jump-log"]')) {
          ev.preventDefault();
          /* 2026-12-16 06:00 점검 — 스크롤만 하던 버튼이 이제 오늘 일지를 미리 채웁니다.
           *  화면을 다시 그린 뒤에 건너가야 입력함이 채워진 채로 보입니다(점프 뒤에 그리면
           *  다시 그리기가 스크롤을 맨 위로 돌려놓기 때문). */
          var rtnFill = null;
          try { rtnFill = routineFillPatch(ctx.store && ctx.store.state); } catch (e) { rtnFill = null; }
          if (rtnFill && Object.keys(rtnFill.patch).length) {
            ctx.actions.setDraft(rtnFill.patch);
            if (ctx.repaint) ctx.repaint();
          }
          jumpToLogForm(root);
          if (rtnFill) UI.toast(routineFillToast(rtnFill));
          return;
        }
        /* bm-v1.178.0 — Day 24 빈 상태 [첫 일지 쓰기] — 입력 카드로 스크롤하고 첫 칸에 커서.
         *  · 촬영/키보드 때문에 화면이 튀지 않게 focus({ preventScroll: true }) 를 먼저 시도합니다. */
        if (ev.target.closest('[data-act="log-start"]')) {
          ev.preventDefault();
          var started = jumpToLogForm(root);
          if (started) {
            var first = form.querySelector('[data-field="minutes"]') || form.querySelector('[data-field="intensity"]');
            if (first && first.focus) {
              try { first.focus({ preventScroll: true }); }
              catch (e) { try { first.focus(); } catch (e2) { /* 아주 옛 웹뷰 */ } }
            }
            UI.toast('여기서 오늘 운동을 적으면 돼요');
          }
          return;
        }
        if (ev.target.closest('[data-act="routine-start"]')) {
          ev.preventDefault();
          routineOpen = true;                                  /* 시작했으니 체크리스트를 펼쳐서 */
          ctx.actions.setRoutinePref(true);
          UI.toast('4주 루틴을 켰어요 · 1주차부터 하나씩 해 봐요');
          UI.haptic(12);
          return;
        }
        if (ev.target.closest('[data-act="routine-skip"]')) {
          ev.preventDefault();
          ctx.actions.setRoutinePref(false);
          UI.toast('루틴을 숨겼어요 · MY에서 언제든 다시 켤 수 있어요');
          UI.haptic(8);
          return;
        }
        var wk = ev.target.closest('[data-rtn-week]');
        if (wk) {
          ev.preventDefault();
          ctx.actions.setRoutineWeek(+wk.getAttribute('data-rtn-week'));
          UI.haptic(6);
          return;
        }
        /* 2026-12-30 06:00 점검 ① — '다음 연습'을 누르면 그 항목이 있는 주차 탭으로 옮기고 스크롤·강조 */
        var rtnNext = ev.target.closest('[data-act="rtn-goto-next"]');
        if (rtnNext) {
          ev.preventDefault();
          var nextWeek = +rtnNext.getAttribute('data-rtn-next-week') || 0;
          var nextItemId = rtnNext.getAttribute('data-rtn-next-item') || '';
          var rtnState = ctx.store && ctx.store.state;
          var pickedWeek = (rtnState && rtnState.ui && rtnState.ui.routineWeek) || 0;
          var shownWeek = pickedWeek ? pickedWeek
            : ((BM.routine && rtnState) ? BM.routine.currentWeek(rtnState.routine || {}) : nextWeek);
          routineOpen = true;
          if (nextWeek && nextWeek !== shownWeek) {
            ctx.actions.setRoutineWeek(nextWeek);   /* 다른 주차면 그 주차 탭으로 먼저 (카드를 다시 그림) */
          }
          focusRoutineItem(root, nextItemId);
          UI.haptic(8);
          return;
        }
        /* 2026-12-04 — 어제 초안 안내: 그 날짜로 남기거나 안내만 닫기 */
        if (ev.target.closest('[data-act="draft-carry-back"]')) {
          ev.preventDefault();
          var carry = ctx.store.state.ui.draftCarry;
          var fromDate = carry && carry.from;
          if (fromDate) {
            ctx.actions.setDraft({ date: fromDate });
            UI.toast(U.shortDay(fromDate) + ' 기록으로 맞췄어요');
            UI.haptic(8);
          } else {
            ctx.actions.dismissDraftCarry();
          }
          if (ctx.repaint) ctx.repaint();
          return;
        }
        if (ev.target.closest('[data-act="draft-carry-ok"]')) {
          ev.preventDefault();
          ctx.actions.dismissDraftCarry();
          UI.haptic(6);
          if (ctx.repaint) ctx.repaint();
          return;
        }
        /* 수정 중인 일지를 그만 고치기 — 입력칸을 비우고 새 일지로 돌아갑니다 */
        if (ev.target.closest('[data-act="cancel-edit"]')) {
          ev.preventDefault();
          ctx.actions.cancelEditLog();
          /* 2026-12-30 12:00 점검 ① — 어색한 오타 문구를 자연스러운 '수정을 취소했어요'로 */
          UI.toast('수정을 취소했어요');
          UI.haptic(6);
          if (ctx.repaint) ctx.repaint();
          return;
        }
        if (ev.target.closest('[data-act="routine-reset"]')) {
          ev.preventDefault();
          UI.confirm('체크한 내용을 모두 지울까요?', '지우기').then(function (yes) {
            if (!yes) return;
            /* bm-v1.174.0 — Day 23: 지우기 직전 체크·주차를 들고 있다가 '되돌리기'로 되돌립니다. */
            var st = ctx.store.state;
            var prevMap = st.routine ? JSON.parse(JSON.stringify(st.routine)) : {};
            var prevWeek = st.ui ? st.ui.routineWeek : 0;
            ctx.actions.resetRoutine();
            ctx.actions.setRoutineWeek(1);
            UI.toast('체크를 지웠어요', 'info', {
              action: {
                label: '되돌리기',
                onAct: function () {
                  if (typeof ctx.actions.restoreRoutine === 'function') ctx.actions.restoreRoutine(prevMap, prevWeek);
                  else { ctx.actions.resetRoutine(); }
                  if (ctx.repaint) ctx.repaint();
                  UI.haptic(8);
                  UI.toast('체크를 되돌렸어요');
                }
              }
            });
          });
          return;
        }
        /* 인스타 공유 · 커뮤니티 공유 (첫 화면 칩 · 저장 직후 스트립 · 기록 상세) */
        if (ev.target.closest('[data-act="share-card"]')) {
          ev.preventDefault();
          if (!BM.sharecard) { UI.toast('공유 카드를 준비하고 있어요', 'error'); return; }
          UI.haptic(6);
          var scBtn = ev.target.closest('[data-act="share-card"]');
          BM.sharecard.open(ctx, {
            mode: scBtn.getAttribute('data-sc-mode') || 'today',
            design: scBtn.getAttribute('data-sc-design') || '',
            record: shareRecordOf(ctx.store.state, scBtn.getAttribute('data-share-entry'))
          });
          return;
        }
        if (ev.target.closest('[data-act="share-log"]')) {
          ev.preventDefault();
          var shared = ctx.actions.shareLogToCommunity();
          if (shared.ok) { UI.toast('커뮤니티에 올렸어요'); UI.haptic(10); }
          else if (shared.reason === 'already') UI.toast('이미 공유한 일지예요');
          else if (shared.reason === 'locked') UI.toast('잠시만요, 올리는 중이에요');
          else UI.toast('공유할 일지가 없어요', 'error');
          return;
        }
        if (ev.target.closest('[data-act="dismiss-share"]')) {
          ev.preventDefault();
          ctx.actions.dismissShare();
          return;
        }
        /* bm-v1.112.0 — 저장 직후 스트립에서 '내 3D 라켓 함께 담기' 켜기/끄기.
         *  · 설정은 기기(localStorage)에 저장되어 다음 카드에도 그대로 적용됩니다. */
        if (ev.target.closest('[data-act="toggle-racket"]')) {
          ev.preventDefault();
          if (!BM.sharecard || typeof BM.sharecard.setRacketOn !== 'function') return;
          var wasOn = typeof BM.sharecard.racketOn === 'function' ? BM.sharecard.racketOn() : true;
          var nextOn = BM.sharecard.setRacketOn(!wasOn);
          UI.haptic(6);
          var rkBtn = ev.target.closest('[data-act="toggle-racket"]');
          if (rkBtn) {
            rkBtn.classList.toggle('is-on', nextOn);
            rkBtn.setAttribute('aria-pressed', nextOn ? 'true' : 'false');
            var lab = rkBtn.querySelector('b');
            if (lab) lab.textContent = nextOn ? '켜짐' : '꺼짐';
          }
          var hintEl = rkBtn && rkBtn.parentNode ? rkBtn.parentNode.querySelector('.sharebar__hint') : null;
          if (hintEl) hintEl.textContent = nextOn
            ? '누르면 공유 카드 미리보기가 열려요 · 내 라켓이 터지는 스매시 임팩트 카드'
            : '누르면 공유 카드 미리보기가 열려요 · 라켓 없이 기록만 담백하게';
          UI.toast(nextOn ? '내 3D 라켓을 함께 담을게요' : '라켓 없이 기록만 담을게요');
          return;
        }
        /* 주간 약점 챌린지 3회 달성 → 커뮤니티 글쓰기(말머리 '일지')로 이동 */
        if (ev.target.closest('[data-act="challenge-share"]')) {
          ev.preventDefault();
          var chNow = challengeOf(ctx.store.state);
          if (!chNow.active || !chNow.done) { UI.toast('3회를 채우면 자랑할 수 있어요'); return; }
          /* 초안은 저장소가 만듭니다 — 이번 주 함께 친 파트너·전적까지 붙어서 (bm-v1.36.0) */
          var draft = ctx.actions.challengeShareDraft ? ctx.actions.challengeShareDraft() : null;
          var text = (draft && draft.ok) ? draft.text : D.challengeShareText(chNow);
          UI.haptic(12);
          if (ctx.actions.startChallengeShare) {
            ctx.actions.startChallengeShare(text, '일지');
            UI.toast('커뮤니티 글쓰기에 문구를 채웠어요 · 올리기만 누르면 돼요');
          } else {
            ctx.actions.setComposer(text);
            ctx.actions.setComposerTopic('일지');
            ctx.actions.setTab('community');
            UI.toast('커뮤니티 글쓰기로 옮겼어요');
          }
          return;
        }
        /* 파트너 이름 → 그 사람 프로필 시트(친구 상태·채팅 — 친구 추가는 친구 코드로만, v1.38). 같은 닉네임이 둘이면 글자로 남습니다 */
        var ptn = ev.target.closest('[data-partner]');
        if (ptn) {
          ev.preventDefault();
          if (BM.views.profile) BM.views.profile.open(ptn.getAttribute('data-partner'), ctx);
          UI.haptic(6);
          return;
        }
        /* 영상 링크는 브라우저가 새 창으로 열게 두고, 일지 상세 시트는 열지 않습니다 */
        if (ev.target.closest('a[data-video]')) return;
        var row = ev.target.closest('[data-record]');
        if (!row) return;
        var id = row.getAttribute('data-record');
        var rec = (ctx.store.state.data.records || []).filter(function (r) { return r.id === id; })[0];
        if (!rec) return;
        UI.openSheet({
          title: U.dayLabel(rec.date) + ' 기록',
          body: recordDetail(rec, ctx.store.state),
          onMount: function (node) {
            node.addEventListener('click', function (e2) {
              if (e2.target.closest('[data-act="share-card"]')) {
                e2.preventDefault();
                if (!BM.sharecard) { UI.toast('공유 카드를 준비하고 있어요', 'error'); return; }
                UI.closeSheet();
                UI.haptic(6);
                BM.sharecard.open(ctx, { mode: 'today', record: rec });
                return;
              }
              if (e2.target.closest('[data-act="edit-log"]')) {
                e2.preventDefault();
                /* 시트를 먼저 닫고 그 날 일지를 입력칸으로 불러옵니다 */
                UI.closeSheet();
                var res = ctx.actions.startEditLog(id);
                if (!res || !res.ok) { UI.toast(res && res.reason === 'not_mine' ? '내 일지만 수정할 수 있어요' : '일지를 불러오지 못했어요', 'error'); return; }
                UI.haptic(8);
                if (ctx.repaint) ctx.repaint();
                setTimeout(function () {
                  var form = document.querySelector('[data-form="log"]');
                  if (form && form.scrollIntoView) form.scrollIntoView({ behavior: 'smooth', block: 'start' });
                }, 90);
                UI.toast('기존 내용을 불러왔어요. 고친 뒤 수정 저장을 눌러 주세요');
                return;
              }
              if (e2.target.closest('[data-act="delete-log"]')) {
                e2.preventDefault();
                UI.closeSheet();
                UI.confirm(U.shortDay(rec.date) + ' 일지를 삭제할까요? 지우면 되돌릴 수 없어요.', '삭제')
                  .then(function (yes) {
                    if (!yes) return;
                    var res = ctx.actions.deleteLog(id);
                    if (res && res.ok) {
                      UI.toast('일지를 삭제했어요');
                      UI.haptic(12);
                      /* 지운 일지의 AI 카드·공유 카드가 화면에 남지 않게 다시 그립니다 */
                      if (ctx.repaint) ctx.repaint();
                      revealLogFormAfterDelete(root);
                      /* 확인 시트를 닫으면 겹침 기록 되돌리기(history.back)가 뒤따라 브라우저 스크롤
                       * 복원으로 삭제 직전 위치까지 다시 내려갈 수 있습니다 — 그 뒤에 한 번 더 맞춥니다. */
                      setTimeout(function () { revealLogFormAfterDelete(root); }, 140);
                    }
                    else if (res && res.reason === 'not_mine') UI.toast('내 일지만 삭제할 수 있어요', 'error');
                    else if (res && res.reason === 'locked') UI.toast('잠시만요, 처리 중이에요');
                    else UI.toast('일지를 찾지 못했어요', 'error');
                  });
                return;
              }
            });
          }
        });
      });
    },

    update: function (root, state) {
      /* bm-v1.64.0 — 저장·수정·삭제 직후 히어로 요약(이번 달 N분·승률·최근 2주)을 바로 갱신합니다.
       * 예전에는 이 카드가 다시 그려지지 않아 방금 저장한 숫자가 탭을 다시 열 때까지 남았습니다. */
      var heroEl = root.querySelector('.card--hero');
      if (heroEl && heroEl.getAttribute('data-sig') !== heroSig(state)) {
        heroEl.outerHTML = heroBlock(state);
      }
      /* bm-v1.79 — 첫 저장·새 저장으로 '지난 운동'이 바뀌면 그 자리에서 칸만 다시 그립니다 */
      var qHost = root.querySelector('[data-quickfill-slot]');
      if (qHost && qHost.getAttribute('data-sig') !== quickFillSig(state)) {
        qHost.innerHTML = quickFillBar(state);
        qHost.setAttribute('data-sig', quickFillSig(state));
      }
      /* v1.55 — 메모·영상: 값이 새로 채워지면 접힌 칸을 저절로 펼치고(점수판),
       * 입력 중이 아닌 칸의 글자는 상태에 맞춥니다(입력 중 커서는 건드리지 않음). */
      var dd = (state && state.drafts && state.drafts.log) || {};
      var dFold = root.querySelector('[data-fold="detail"]');
      var dSigNow = String(dd.note || '') + '\u0000' + String(dd.video || '');
      if (dFold) {
        var dHas = hasDetails(dd);
        var prevHas = String(detailSig || '').replace('\u0000', '').length > 0;
        /* 값이 새로 들어오면(점수판·지난 일지 수정) 접혀 있어도 펼칩니다 */
        if (dHas && dSigNow !== detailSig && !dFold.open) { dFold.open = true; detailOpen = true; }
        /* 값이 모두 지워지면(저장하고 초안이 비워짐) 다시 기본(닫힘)으로 */
        if (!dHas && prevHas) { detailOpen = null; dFold.open = false; }
        var dVal = dFold.querySelector('.fold__val');
        if (dVal) dVal.textContent = L.detailSummary(dd);
        var dNote = dFold.querySelector('[data-field="note"]');
        var activeEl = typeof document !== 'undefined' ? document.activeElement : null;
        if (dNote && activeEl !== dNote && dNote.value !== String(dd.note || '')) dNote.value = String(dd.note || '');
        var dVid = dFold.querySelector('[data-field="video"]');
        if (dVid && activeEl !== dVid && dVid.value !== String(dd.video || '')) {
          dVid.value = String(dd.video || '');
          var dHint = dFold.querySelector('[data-video-hint]');
          if (dHint) {
            var hv = videoHintOf(dd.video);
            dHint.textContent = hv.text;
            dHint.classList.toggle('is-warn', hv.bad);
          }
        }
      }
      /* 새로 저장한 파트너·라이벌이 바로 칩으로 (폼은 그대로 두고 칩 줄만) */
      paintDuelChips(root, state);
      /* 주간 약점 3회 챌린지 — 일지를 저장하면 스탬프가 스스로 채워집니다 */
      var chHost = root.querySelector('[data-region="challenge"]');
      var chHtml = challengeBlock(state);
      if (chHost) {
        if (!chHtml) chHost.remove();
        else if (chHost.getAttribute('data-sig') !== challengeSig(state)) chHost.outerHTML = chHtml;
      } else if (chHtml) {
        var chAnchor = root.querySelector('[data-region="routine"]') || root.querySelector('.card--hero');
        if (chAnchor) chAnchor.insertAdjacentHTML('afterend', chHtml);
      }
      /* 복식 파트너별 승률 — 일지를 저장하면 그 자리에서 숫자가 바뀝니다 */
      var ptnHost = root.querySelector('[data-region="partner"]');
      var ptnHtml = partnerBlock(state);
      if (ptnHost) {
        if (!ptnHtml) ptnHost.remove();
        else if (ptnHost.getAttribute('data-sig') !== partnerSig(state)) ptnHost.outerHTML = ptnHtml;
      } else if (ptnHtml) {
        /* 처음 생길 때는 render()와 같은 자리 — '최근 기록' 바로 위 (bm-v1.54) */
        var ptnAnchor = root.querySelector('[data-region="recent"]');
        if (ptnAnchor) ptnAnchor.insertAdjacentHTML('beforebegin', ptnHtml);
        else {
          var ptnFallback = root.querySelector('[data-region="analysis"]') || root.querySelector('[data-form="log"]') ||
            root.querySelector('[data-region="challenge"]') || root.querySelector('.card--hero');
          if (ptnFallback) ptnFallback.insertAdjacentHTML('afterend', ptnHtml);
        }
      }
      /* 라이벌 맞대결 전적 — 일지를 저장하면 그 자리에서 숫자가 바뀝니다 (bm-v1.54.0) */
      var rvlHost = root.querySelector('[data-region="rival"]');
      var rvlHtml = rivalBlock(state);
      if (rvlHost) {
        if (!rvlHtml) rvlHost.remove();
        else if (rvlHost.getAttribute('data-sig') !== rivalSig(state)) rvlHost.outerHTML = rvlHtml;
      } else if (rvlHtml) {
        /* 새로 생길 때는 '최근 기록' 바로 위(파트너 카드 다음 자리)에 */
        var rvlAnchor = root.querySelector('[data-region="recent"]');
        if (rvlAnchor) rvlAnchor.insertAdjacentHTML('beforebegin', rvlHtml);
        else {
          var rvlFallback = root.querySelector('[data-region="partner"]') || root.querySelector('[data-region="analysis"]') ||
            root.querySelector('[data-form="log"]') || root.querySelector('[data-region="challenge"]') ||
            root.querySelector('.card--hero');
          if (rvlFallback) rvlFallback.insertAdjacentHTML('afterend', rvlHtml);
        }
      }
      var rtn = root.querySelector('[data-region="routine"]');
      var rtnHtml = routineBlock(state);
      if (rtn) {
        if (!rtnHtml) rtn.remove();                                  /* 건너뛰기 → 카드 숨김 */
        else if (rtn.getAttribute('data-sig') !== routineSig(state)) rtn.outerHTML = rtnHtml;
      } else if (rtnHtml) {
        var hero = root.querySelector('.card--hero');
        if (hero) hero.insertAdjacentHTML('afterend', rtnHtml);       /* 다시 켜기 → 카드 복귀 */
      }
      var beg = root.querySelector('[data-region="beginner"]');
      var begHtml = beginnerBlock(state);
      if (beg) {
        if (begHtml && beg.getAttribute('data-sig') !== beginnerSig(state)) beg.outerHTML = begHtml;
      } else if (begHtml) {
        var begHost = root.querySelector('[data-region="routine"]') || root.querySelector('.card--hero');
        if (begHost) begHost.insertAdjacentHTML('afterend', begHtml);
      }
      var anRegion = root.querySelector('[data-region="analysis"]');
      var html = analysisCard(state.analysis, state);
      if (anRegion) {
        if (html) anRegion.outerHTML = html;
      } else if (html) {
        var form = root.querySelector('[data-form="log"]');
        if (form) form.insertAdjacentHTML('afterend', html);
      }
      var recent = root.querySelector('[data-region="recent"]');
      if (recent) {
        var list = (state.data.records || []).slice(0, RECENT_LIMIT);
        recent.innerHTML = recentHeaderHtml(state) +
          (list.length ? '<ul class="loglist">' + list.map(function (r) { return recentRow(r, state); }).join('') + '</ul>'
            : recentEmptyHtml());
      }
      /* bm-v1.149.0 — 저장·다른 화면에서 돌아온 뒤에도 버튼 잠금 상태를 지금 초안과 맞춥니다 */
      syncLogGuard(root.querySelector('[data-form="log"]'), state);
    }
  };

  function recordDetail(rec, state) {
    var games = (rec.games && rec.games.length) ? rec.games : (rec.score ? [rec.score] : []);
    var meta = D.logMeta(rec);
    var gameText = games.map(function (g, i) {
      var gm = Number(g.mode) || 21;
      return (games.length > 1 ? (i + 1) + '게임 ' : '') + (gm !== 21 ? gm + '점제 ' : '') + g.a + ':' + g.b;
    }).join(' / ');
    var rows = [
      ['컨디션', rec.cond], ['훈련강도', rec.intensity], ['운동시간', rec.minutes ? rec.minutes + '분' : ''],
      ['완료훈련', (rec.done || []).join(', ')], ['복식 파트너', meta.partner], ['상대(라이벌)', meta.rival],
      ['게임점수', gameText || rec.scoreRaw || ''], ['결과', rec.result],
      ['아픈부위', (rec.pain || []).join(', ')], ['약점기술', (rec.weakness || []).join(', ')]
    ].filter(function (r) { return r[1] !== '' && r[1] != null; });
    var care = rec.prescription || null;
    var pro = D.proOf(rec);
    var proRows = D.PRO_ITEMS.filter(function (it) { return Object.prototype.hasOwnProperty.call(pro, it.name); })
      .map(function (it) {
        return '<li><b>' + U.esc(it.name) + '</b>' + (pro[it.name] ? ' — ' + U.esc(pro[it.name]) : '') + '</li>';
      }).join('');
    /* 2026-12-26 06:00 점검 — 상세 창에도 저장한 메모를 보여 줘 나중에 왜 그날 처방이 바뀌었는지 알 수 있게 합니다. */
    var memo = String(rec.text || rec.note || '').trim();
    return '<dl class="kv">' + rows.map(function (r) {
      return '<dt>' + U.esc(r[0]) + '</dt><dd>' + U.esc(r[1]) + '</dd>';
    }).join('') + '</dl>' +
      (memo ? '<div class="logmemo" data-log-memo><b>메모</b><p>' + U.esc(memo) + '</p></div>' : '') +
      /* 선수 7대 훈련 상세 — 어떤 걸 했는지 (bm-v1.40.0)
       *  · 2026-12-08 — 동호인 모드에서는 '완료 훈련'으로 적습니다(최근 기록과 같은 이름표). */
      (proRows ? '<h3 class="sec-title">' + (proOn(state) ? '선수 7대 훈련' : '완료 훈련') + '</h3><ul class="bullets prodetail">' + proRows + '</ul>' : '') +
      /* 스윙·경기 영상 — 한 줄 체크 포인트 + 버튼 하나로 새 창 */
      (meta.video.url
        ? '<div class="vidbox" data-video-box>' +
          '<p class="vidbox__head">' + UI.icon('camera') + '영상 체크</p>' +
          (meta.video.label ? '<p class="vidbox__label">' + U.esc(meta.video.label) + '</p>' : '') +
          '<a class="btn btn--primary btn--sm vidbox__btn" data-video href="' + U.esc(meta.video.url) + '" ' +
            'target="_blank" rel="noopener noreferrer">영상 보기 ↗</a>' +
          '<p class="vidbox__url">' + U.esc(meta.video.url) + '</p></div>'
        : '') +
      (care ? '<h3 class="sec-title">저장된 처방</h3><div class="care">' +
        (care.warmup && care.warmup.length ? '<div class="care__col"><h4>웜업</h4>' + bulletList(care.warmup) + '</div>' : '') +
        '<div class="care__col"><h4>회복</h4>' + bulletList(care.rehab) + '</div>' +
        '<div class="care__col"><h4>스트레칭</h4>' + bulletList(care.stretch) + '</div>' +
        '</div>' : '') +
      (rec.drills && rec.drills.drills ? '<h3 class="sec-title">추천드릴</h3><ul class="bullets">' +
        rec.drills.drills.map(function (d) { return '<li><b>' + U.esc(d.name) + '</b> · ' + U.esc(d.sets) + '</li>'; }).join('') + '</ul>' : '') +
      /* 지난 일지 고치기 — 닫기(시트 상단 X) 말고 수정·삭제를 바로 둡니다.
       * v1.57 — 이 일지로 인스타 공유 카드를 만드는 버튼은 위에 크게 한 줄로 */
      '<button type="button" class="btn btn--primary btn--big mt16" data-act="share-card">' +
      UI.icon('camera') + '인스타 공유 카드 만들기</button>' +
      '<div class="row gap8 mt8" data-log-actions>' +
      '<button type="button" class="btn btn--ghost grow" data-act="edit-log">' + UI.icon('edit') + '수정</button>' +
      '<button type="button" class="btn btn--ghost grow" data-act="delete-log">' + UI.icon('trash') + '삭제</button>' +
      '</div>';
  }

  view.recordDetail = recordDetail;
  view.heroBlock = heroBlock;                   /* v1.64: 첫 화면 요약 카드(저장 직후 즉시 갱신) */
  view.heroSig = heroSig;
  view.latestRecord = L.latestRecord;             /* v1.62: 첫 화면 칩이 여는 최신 일지 */
  /* v1.79 — '지난 운동 그대로 채우기' (직전 일지의 시간·컨디션·강도·약점) */
  view.lastFillSource = L.lastFillSource;
  view.fillPatchOf = L.fillPatchOf;
  view.fillDoneOf = L.fillDoneOf;
  view.fillSummary = L.fillSummary;
  view.detailSummary = L.detailSummary;
  view.draftGames = L.draftGames;
  view.gamesSummaryText = L.gamesSummaryText;
  view.recentPartnerNames = L.recentPartnerNames;
  view.recentRivalNames = L.recentRivalNames;
  view.quickFillBar = quickFillBar;
  view.hasFillValues = hasFillValues;
  view.fillSnapOf = fillSnapOf;               /* 2026-12-29 아침: 채우기 값 지문 (테스트·재사용) */
  view.quickFilled = quickFilled;             /* 2026-12-29 아침: 채우기 버튼으로 채운 값이 그대로인지 */
  view.gameChecked = gameChecked;             /* 2026-12-29 아침: 완료 훈련에 '게임'이 있는지 */
  view.gamesShouldOpen = gamesShouldOpen;     /* 2026-12-29 아침: 경기 점수 접기 자동 펼침 조건 */
  view.openGamesFold = openGamesFold;
  view.quickFillClearPatch = quickFillClearPatch;
  view.revealLogFormAfterDelete = revealLogFormAfterDelete;
  view.justSavedFillSource = justSavedFillSource;   /* 2026-12-09: 방금 저장한 오늘 일지로 채우기 */
  view.quickFillSlot = quickFillSlot;
  view.quickFillSig = quickFillSig;
  view.shareRecordOf = shareRecordOf;           /* v1.62: 입구별로 열 일지 고르기 */
  view.shareNowHtml = shareNowHtml;             /* v1.80: 저장 직후 공유 스트립 */
  view.shareNowSummary = L.shareNowSummary;       /* v1.135: 방금 쓴 일지 한 줄 요약 */
  view.savedNote = savedNote;                   /* v1.135: 저장 직후 폼 위 한 줄 */
  view.recoveryModeOf = recoveryModeOf;         /* v1.135: 통증·회복 우선 날 */
  view.moreFold = moreFold;
  view.sharePreview = sharePreview;
  view.analysisCard = analysisCard;
  view.challengeBlock = challengeBlock;
  view.challengeHidden = challengeHidden;
  view.partnerBlock = partnerBlock;
  view.partnerStatsOf = partnerStatsOf;
  view.rivalBlock = rivalBlock;                 /* v1.54: 라이벌 맞대결 전적 카드 */
  view.rivalStatsOf = rivalStatsOf;
  view.recentRivals = L.recentRivalNames;         /* v1.54: 최근 라이벌 칩 후보 */
  view.rivalChips = rivalChips;
  view.rivalNow = rivalNow;                     /* v1.54: 입력칸 아래 라이벌 전적 한 줄 */
  view.rivalNowText = rivalNowText;
  view.recentPartners = L.recentPartnerNames;   /* v1.35: 최근 파트너 칩 후보 (테스트·재사용) */
  view.partnerChips = partnerChips;
  view.partnerNow = partnerNow;               /* v1.36: 입력칸 아래 파트너 전적 한 줄 */
  view.partnerNowText = partnerNowText;
  view.videoHintOf = videoHintOf;
  view.routineFillPlan = routineFillPlan;       /* 12-16 아침: 루틴 → 오늘 일지 채우기 */
  view.routineFillPatch = routineFillPatch;
  view.routineFillToast = routineFillToast;
  view.focusRoutineItem = focusRoutineItem;     /* 12-30 아침: 다음 연습 → 해당 항목 스크롤·강조 */
  view.heroWinBasis = heroWinBasis;             /* 12-30 아침: 홈 승률 계산 기준(기록 건수) */
  view.scoreboardHtml = scoreboardHtml;
  view.scoreboardOpen = scoreboardOpen;
  view._resetScoreboard = function () { sbState = null; };
  view._resetDetailFold = function () { detailOpen = null; };   /* v1.55: 세부 기록 접기 상태 초기화(테스트) */
  view.detailFold = detailFold;                                  /* v1.55: 메모·영상 접기 (테스트·재사용) */
  BM.views.log = view;
})(typeof globalThis !== 'undefined' ? globalThis : this);
