/* ============================================================
 * test/ux1221-1600.test.js — bm-v1.214.0 (2026-12-21 16:00)
 *
 *   ① 배드민턴 AI › '스매시 수비 · 블로킹 & 리프트'(SMASH_DEFENSE / smashDefenseGuide)
 *      · 약점·메모·훈련계획에 수비·리시브·블로킹·블록·리프트·스매시 키워드가 있으면 weak/note/plan,
 *        없어도 오늘 일지 기본 접힘 카드(base)로 열람 가능
 *      · 급수 3단계(초심~D조 낮은 스탠스+라켓 가슴 높이 앞 고정 정면 블로킹 /
 *        C~B조 백핸드 그립 전환+짧은 블로킹·긴 리프트, 10구 중 8구 리턴 /
 *        A조~자강·선수부 40ms 조기 큐+직선·대각 방향 전환) × 단식(깊은 리프트) / 복식(짧은 블로킹·플랫 드라이브)
 *      · 컨디션 4 이하·어깨/팔꿈치/손목/무릎/발목 통증이면 강한 드라이브 반격·깊은 런지 수비 대신
 *        제자리 가벼운 블로킹(강도 60%)으로 가드(guarded)
 *      · 근거: Kim, Kim & Lee 2014 (DOI 10.51979/kssls.2014.08.57.913) · El-Gizawy & Akl 2015
 *        (DOI 10.18488/journal.90/2014.1.3/90.3.49.56) · Phomsoupha & Laffaye 2015 (PMID 25549780)
 *   ② 배드민턴 AI › '고관절 · 내전근 런지 보호'(HIP_GROIN_ADDUCTOR / hipGroinAdductorGuide)
 *      · prevent: 주 2~3회 8분 예방 루틴 — 무릎 사이 볼 등척성 스쿼즈·사이드 플랭크·코펜하겐·스텝인 런지
 *      · detail: 고관절·사타구니·내전근·서혜부·허벅지 안쪽·가랑이 키워드 → 4단계 상세 루틴
 *      · pain(guarded): 통증·뻐근·당김 → 깊은 전위·대각 런지·사이드 셔틀 과신전 제한, 통증 없는 등척성 스쿼즈 위주
 *      · acute(guarded): ‘뚝’·찢어짐·갑작스러운 날카로운 통증·붓기·멍·걷기 불편 → 즉시 중단·냉찜질·압박·거상·정형외과 진료
 *      · 근거: Quintana-Cepedal et al. 2024 BJSM (DOI 10.1136/bjsports-2024-108836, PMID 39532315) ·
 *        Pengked et al. 2025 (DOI 10.29333/ejgm/15917) · Short et al. 2021 (PMC7872466) · Charlton et al. 2017 (PMID 28497284)
 *   ③ 화면 — 두 카드가 '자세히 보기' 안 무릎 슬개건 바로 뒤에 기본 접힘으로 서고, 제목 숫자 = 실제 카드 수
 *   ④ 진단 — base·prevent 기본 카드는 진단 줄을 늘리지 않고 카드로만, 키워드·통증·급성은 진단 줄
 *   ⑤ 보존 — bm-v1.209.0~bm-v1.208.0 기능(친구 코드 초대 줄·모달 Esc 가드·109품목·heart-rpc-v1.229-all.sql) 유지
 *   ⑥ 근거·안전 — DOI·PMID 명시, 실존 선수 이름·시트 ID 없음, 화면에 통계 기호 없음, 같은 입력이면 같은 결과
 *   ⑦ 버전 — sw bm-v1.214.0 · app/push v1.214.0 · 3D REV 1.214.0 · styles.css?v=20261222-3 ·
 *      TWA 1.214.0(205) · README · 테스트 목록 · verify-v1210.py
 *
 *   실행: node test/run.js
 * ============================================================ */
(function (root) {
  'use strict';
  var BM = root.BM;
  var U = BM.util;
  var AI = BM.ai;
  var t = BM.test, test = t.test, eq = t.eq, ok = t.ok, includes = t.includes, excludes = t.excludes;

  var hasNode = false;
  try { hasNode = typeof require === 'function' && typeof root.__REPO_ROOT__ === 'string'; } catch (e) { hasNode = false; }

  function readRoot(file) {
    var fs = require('fs'), path = require('path');
    return fs.readFileSync(path.join(root.__REPO_ROOT__, file), 'utf8');
  }
  function exists(file) {
    var fs = require('fs'), path = require('path');
    return fs.existsSync(path.join(root.__REPO_ROOT__, file));
  }
  function plain(html) { return String(html).replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' '); }

  var TODAY = U.ymd();
  function analyze(draft, opts) {
    var o = opts || {};
    var d = Object.assign({ date: TODAY, note: '', weakness: [], pain: [], done: [] }, draft || {});
    return AI.analyze({
      draft: d, records: o.records || [], level: o.level || 'C조',
      discipline: o.discipline || '단식', nick: '나래'
    });
  }
  function logState(an, draft, opts) {
    var o = opts || {};
    return {
      ready: true, mode: 'local',
      me: { key: 'u_1221_me', nick: '나래', level: o.level || 'C조',
        discipline: o.discipline || '단식', theme: { theme: 'th_def' } },
      rows: [],
      data: { records: o.records || [], idx: {}, hearts: { balance: 0 } },
      drafts: { log: Object.assign({ date: TODAY, cond: 6, intensity: 6, minutes: 60,
        done: [], pain: [], weakness: [], note: '' }, draft || {}) },
      ui: { tab: 'log' },
      analysis: an, stats: {}
    };
  }
  function detailSummary(html) {
    var at = html.indexOf('data-fold="ai-detail"');
    if (at < 0) return '';
    var m = html.slice(at, at + 2400).match(/<small>([\s\S]*?)<\/small>/);
    return m ? plain(m[1]) : '';
  }
  function cardCount(html) {
    return (html.match(/<div class="planbox mt8" data-(?:pause|smash-point|landing|pushoff|serve-return|deception|backhand|split-step|lunge|rotation|net-grip|drive-backhand|backhand-elbow|serve-third-shot|ankle-balance|drop-clear|knee-patellar|smash-defense|hip-groin|hamstring|serve-return-press|elbow-lateral|net-play-transition|wrist-tfcc|drop-shot-disguise|plantar-fascia|doubles-rotation|lumbar-core|gaze-anticipation)=/g) || []).length;
  }
  function guideEntry(extra) {
    return Object.assign({ weakness: [], note: '', plan: '', done: [], cond: 7, intensity: 5, pain: [], todayPains: [] }, extra || {});
  }
  function cardSeg(html, attr, val) {
    var at = attr === 'fold' ? html.indexOf('data-fold="' + val + '"') : html.indexOf('data-' + attr + '="' + val + '"');
    if (at < 0) return '';
    var end = html.indexOf('</details></div>', at);
    return plain(html.slice(at, end < 0 ? undefined : end + 14));
  }

  /* =========================================================
   * 0. 배선
   * ========================================================= */

  test('12-21 16시 배선: ai.js 가 두 가이드를 내보내고 화면이 카드로 부른다', function () {
    eq(typeof AI.smashDefenseGuide, 'function', 'smashDefenseGuide');
    eq(typeof AI.hipGroinAdductorGuide, 'function', 'hipGroinAdductorGuide');
    ok(!!AI.SMASH_DEFENSE && !!AI.SMASH_DEFENSE_STATS, 'SMASH_DEFENSE 상수·stats');
    ok(!!AI.HIP_GROIN_ADDUCTOR && !!AI.HIP_GROIN_ADDUCTOR_STATS, 'HIP_GROIN_ADDUCTOR 상수·stats');
    eq(typeof AI.smashDefenseTierOf, 'function', 'smashDefenseTierOf');
    eq(typeof AI.smashDefenseModeOf, 'function', 'smashDefenseModeOf');
    if (!hasNode) return;
    var view = readRoot('js/views/log.js');
    includes(view, "addCard('스매시 수비', smashDefenseBlock(", '카드 목록에 스매시 수비');
    includes(view, "addCard('고관절·내전근', hipGroinBlock(", '카드 목록에 고관절·내전근');
    includes(view, 'data-fold="smash-defense"', '스매시 수비 접기');
    includes(view, 'data-fold="hip-groin"', '고관절·내전근 접기');
    includes(view, 'an.smashDefense', '분석 결과에서 스매시 수비 카드를 읽는다');
    includes(view, 'an.hipGroinAdductor', '분석 결과에서 고관절·내전근 카드를 읽는다');
    var ai = readRoot('js/ai.js');
    includes(ai, 'var smashDefense = smashDefenseGuide(', 'analyze 가 스매시 수비를 계산');
    includes(ai, 'var hipGroinAdductor = hipGroinAdductorGuide(', 'analyze 가 고관절·내전근을 계산');
    includes(ai, 'smashDefense: smashDefense', '결과에 담는다(스매시 수비)');
    includes(ai, 'hipGroinAdductor: hipGroinAdductor', '결과에 담는다(고관절·내전근)');
    includes(readRoot('test/run.js'), 'test/ux1221-1600.test.js', '이 시험이 실행 목록에 있다');
  });

  /* =========================================================
   * 1. 스매시 수비 · 블로킹 & 리프트
   * ========================================================= */

  test('스매시 수비: 키워드가 없어도 base 단계 기본 접힘 카드로 켜진다', function () {
    var g = AI.smashDefenseGuide(guideEntry({ weakness: ['헤어핀'], note: '가벼운 스트록', done: ['코어'] }),
      { level: 'C조', discipline: '복식' });
    eq(g.on, true, '기본 카드로 켜짐');
    eq(g.level, 'base', 'base 단계');
    eq(g.guarded, false, '가드 아님');
    eq(g.title, '스매시 수비 · 블로킹 & 리프트', '제목');
    eq(g.tier, 'mid', 'C조 = mid');
    eq(g.mode, 'doubles', '복식 = doubles');
    eq(g.minutes, 8, '복식 8분');
    eq(g.drills.length, 2, '기본 드릴 2개');
    eq(g.why.length, 0, 'base 이유 없음');
    includes(g.reason, '기본 수비 가이드', 'base 안내 문장');
    includes(g.label, '약 8분', '이름표에 시간');
    includes(g.brief, '스매시 수비', '요약');
    var off = AI.analyze({ draft: { date: TODAY, cond: 7, intensity: 5, weakness: ['헤어핀'], note: '가벼운 스트록', done: [], pain: [] },
      records: [], level: 'C조', discipline: '복식', nick: '나래' });
    eq(off.insights.map(function (i) { return i.label; }).indexOf('스매시 수비 · 블로킹 & 리프트'), -1,
      'base 카드는 진단 줄을 늘리지 않는다');
    ok(!off.care.rehab.some(function (s) { return String(s).indexOf('스매시 수비 —') === 0; }), '회복 처방도 늘리지 않는다');
  });

  test('스매시 수비: 약점 키워드 6종이 weak 단계로 켜고, 메모·훈련계획은 note·plan 단계다', function () {
    ['수비', '리시브', '블로킹', '블록', '리프트', '스매시'].forEach(function (w) {
      var g = AI.smashDefenseGuide(guideEntry({ weakness: [w] }), { level: 'C조', discipline: '복식' });
      eq(g.on, true, w + ' 약점이면 켜짐');
      eq(g.level, 'weak', w + ' = weak');
      eq(g.guarded, false, w + ' 통증·저컨디션 없으면 가드 아님');
      includes(g.why.join(' '), '약점', w + ' why 약점');
      eq(g.drills.length, 2, w + ' 드릴 2개');
    });
    var note = AI.smashDefenseGuide(guideEntry({ note: '스매시 수비가 자꾸 뒤로 밀려요' }), { level: 'C조', discipline: '단식' });
    eq(note.on, true, '메모로 켜짐');
    eq(note.level, 'note', 'note 단계');
    includes(note.why.join(' '), '메모', 'note why');
    var plan = AI.smashDefenseGuide(guideEntry({ plan: '풋워크 후 리프트 연습 10분' }), { level: 'C조', discipline: '단식' });
    eq(plan.on, true, '훈련계획으로 켜짐');
    eq(plan.level, 'plan', 'plan 단계');
    includes(plan.why.join(' '), '훈련계획', 'plan why');
    var anPlan = analyze({ cond: 7, intensity: 5, weakness: [], note: '', pain: [], pro: { '풋워크': '수비 리프트 연습' } },
      { level: 'C조', discipline: '복식' });
    eq(anPlan.smashDefense.level, 'plan', 'analyze 가 draft.pro 훈련계획 키워드를 읽는다');
    eq(anPlan.smashDefense.tier, 'mid', '급수 유지');
  });

  test('스매시 수비: 급수 3분기 × 단식/복식 분기(세트·드릴·문구)', function () {
    var lowD = AI.smashDefenseGuide(guideEntry({ weakness: ['수비'] }), { level: '초심', discipline: '복식' });
    eq(lowD.tier, 'low', '초심 = low');
    eq(lowD.tierLabel, '초심~D조', '초심 라벨');
    eq(lowD.mode, 'doubles', '복식 = doubles');
    eq(lowD.minutes, 8, '복식 8분');
    eq(lowD.drills[0].sets, '8개 × 2세트', '초심 복식 8개 × 2세트');
    var lowDtxt = lowD.cue.join(' ') + ' ' + lowD.line + ' ' + lowD.drills.map(function (x) { return x.name + ' ' + x.how; }).join(' ');
    includes(lowDtxt, '낮은 스탠스', '초심 복식 낮은 스탠스');
    includes(lowDtxt, '가슴 높이 앞', '초심 복식 라켓 가슴 높이 앞 고정');
    includes(lowDtxt, '정면', '초심 복식 정면 블로킹');
    var lowS = AI.smashDefenseGuide(guideEntry({ weakness: ['수비'] }), { level: 'D조', discipline: '단식' });
    eq(lowS.tier, 'low', 'D조 = low');
    eq(lowS.mode, 'singles', '단식 = singles');
    eq(lowS.minutes, 10, '단식 10분');
    eq(lowS.drills[0].sets, '10개 × 2세트', '초심 단식 10개 × 2세트');

    var midD = AI.smashDefenseGuide(guideEntry({ weakness: ['리시브'] }), { level: 'B조', discipline: '복식' });
    eq(midD.tier, 'mid', 'B조 = mid');
    eq(midD.drills[0].sets, '10개 × 3세트', 'C~B조 복식 10개 × 3세트');
    var midDtxt = midD.line + ' ' + midD.cue.join(' ') + ' ' + midD.drills.map(function (x) { return x.name + ' ' + x.how; }).join(' ');
    includes(midDtxt, '백핸드 그립', 'C~B조 백핸드 그립 전환');
    includes(midDtxt, '짧은 블로킹', 'C~B조 짧은 블로킹');
    includes(midDtxt, '긴 리프트', 'C~B조 긴 리프트');
    includes(midDtxt, '10구 중 8구 리턴', 'C~B조 10구 중 8구 리턴 목표');
    includes(midDtxt, '플랫 드라이브', '복식 플랫 드라이브 반격');
    var midS = AI.smashDefenseGuide(guideEntry({ weakness: ['리시브'] }), { level: 'C조', discipline: '단식' });
    eq(midS.mode, 'singles', 'C조 단식 = singles');
    eq(midS.drills[0].sets, '12개 × 3세트', 'C~B조 단식 12개 × 3세트');
    includes(midS.line + ' ' + midS.cue.join(' '), '깊은 리프트', '단식 깊은 리프트로 시간 벌기');

    var highD = AI.smashDefenseGuide(guideEntry({ weakness: ['스매시'] }), { level: 'A조', discipline: '복식' });
    eq(highD.tier, 'high', 'A조 = high');
    eq(highD.tierLabel, 'A조~자강·선수부', '고급 라벨');
    eq(highD.drills[0].sets, '12구 × 3세트', 'A조~선수부 복식 12구 × 3세트');
    var highDtxt = highD.line + ' ' + highD.cue.join(' ') + ' ' + highD.drills.map(function (x) { return x.name + ' ' + x.how; }).join(' ');
    includes(highDtxt, '40ms', 'A조 이상 40ms 조기 큐');
    includes(highDtxt, '라켓면', '라켓면 읽기');
    includes(highDtxt, '몸통', '몸통 읽기');
    includes(highDtxt, '직선/대각', '직선/대각 방향 전환');
    var highS = AI.smashDefenseGuide(guideEntry({ weakness: ['스매시'] }), { level: '선수부', discipline: '단식' });
    eq(highS.tier, 'high', '선수부 = high');
    eq(highS.drills[0].sets, '12구 × 3세트', 'A조~선수부 단식 12구 × 3세트');
    eq(AI.smashDefenseGuide(guideEntry({ weakness: ['수비'] }), { level: '자강', discipline: '단식' }).tier, 'high', '자강 = high');
    eq(AI.smashDefenseGuide(guideEntry({ weakness: ['수비'] }), { level: 'C조', discipline: '혼합복식' }).mode, 'doubles', '혼합복식 = doubles');
    eq(AI.smashDefenseGuide(guideEntry({ weakness: ['수비'] }), { level: 'C조', discipline: 'doubles' }).mode, 'doubles', '영문 doubles');
    eq(AI.smashDefenseGuide(guideEntry({ weakness: ['수비'] }), { level: 'C조', discipline: 'singles' }).mode, 'singles', '영문 singles');
  });

  test('스매시 수비: 컨디션 4 이하·어깨/팔꿈치/손목/무릎/발목 통증이면 제자리 가벼운 블로킹 60% 가드', function () {
    var c4 = AI.smashDefenseGuide(guideEntry({ weakness: ['수비'], cond: 4 }), { level: 'C조', discipline: '복식' });
    eq(c4.guarded, true, '컨디션 4 = 가드');
    eq(c4.drills.length, 1, '가드 드릴 1개');
    includes(c4.drills[0].name, '제자리 가벼운 블로킹', '제자리 가벼운 블로킹');
    includes(c4.drills[0].name, '60%', '강도 60%');
    includes(c4.drills[0].name, '이동 없음', '이동 없음');
    eq(c4.minutes, 5, '복식 가드 5분');
    eq(c4.drills[0].sets, '8개 × 1세트', 'mid 가드 8개 × 1세트');
    includes(c4.guardLine, '컨디션 4', '가드 줄에 컨디션');
    includes(c4.guardLine, '강한 드라이브 반격', '강한 드라이브 반격 제한');
    includes(c4.guardLine, '깊은 런지 수비', '깊은 런지 수비 제한');
    includes(c4.guardLine, '60%', '가드 줄 60%');
    includes(c4.advice, '제자리 가벼운 블로킹', '오늘 이렇게 가드 안내');
    includes(c4.line, '가벼운 블로킹', '가드 본문 줄');
    excludes(c4.line, '10개 × 3세트', '가드 본문에 원래 세트 수 없음');
    ['어깨', '팔꿈치', '손목', '무릎', '발목'].forEach(function (p) {
      var g = AI.smashDefenseGuide(guideEntry({ weakness: ['수비'], pain: [p] }), { level: 'C조', discipline: '단식' });
      eq(g.guarded, true, p + ' 통증 = 가드');
      includes(g.guardLine, p, p + ' 가드 줄');
      eq(g.minutes, 6, p + ' 단식 가드 6분');
      includes(g.drills[0].name, '제자리 가벼운 블로킹', p + ' 가드 드릴');
      includes(g.cue.join(' '), p, p + ' 코치 포인트 가드');
    });
    var memoPain = AI.smashDefenseGuide(guideEntry({ weakness: ['수비'], note: '무릎이 아파요' }), { level: 'C조', discipline: '복식' });
    eq(memoPain.guarded, true, '메모 무릎 통증도 가드');
    eq(AI.smashDefenseGuide(guideEntry({ weakness: ['수비'], cond: 4 }), { level: '초심', discipline: '복식' }).drills[0].sets, '6개 × 1세트', 'low 가드 6개 × 1세트');
    eq(AI.smashDefenseGuide(guideEntry({ weakness: ['수비'], cond: 4 }), { level: '선수부', discipline: '복식' }).drills[0].sets, '10개 × 1세트', 'high 가드 10개 × 1세트');
    var notGuard = AI.smashDefenseGuide(guideEntry({ weakness: ['수비'], cond: 5, pain: ['허리'] }), { level: 'C조', discipline: '복식' });
    eq(notGuard.guarded, false, '컨디션 5·허리 통증은 가드 아님');
    eq(notGuard.drills.length, 2, '가드 아닐 때 드릴 2개');
  });

  test('스매시 수비: 근거에 DOI 2편·PMID 1편과 수치가 적혀 있다', function () {
    ['10.51979/kssls.2014.08.57.913', '10.18488/journal.90/2014.1.3/90.3.49.56'].forEach(function (d) {
      includes(AI.SMASH_DEFENSE.source, d, 'DOI ' + d);
    });
    includes(AI.SMASH_DEFENSE.source, '25549780', 'PMID 25549780');
    var st = AI.SMASH_DEFENSE_STATS;
    eq(st.timeSavedSec, 0.11, '0.11초 단축');
    eq(st.elbowVelRatio, 2, '팔꿈치 각속도 2배');
    eq(st.trunkSkilledDeg, 9.03, '몸통 숙임 9.03°');
    eq(st.trunkNoviceDeg, 5.2, '비숙련자 5.2°');
    eq(st.normalMs, 115.16, '일반 115.16ms');
    eq(st.armDeceiveMs, 174.29, '팔 기만 174.29ms');
    eq(st.compoundDeceiveMs, 281.16, '복합 기만 281.16ms');
    eq(st.smashesAnalyzed, 230, '스매시 230개');
    eq(st.cueLeadMs, 40, '40ms 조기 큐');
    eq(st.returnGoal, 8, '10구 중 8구 리턴');
    eq(st.minutesSingles, 10, '단식 10분');
    eq(st.minutesDoubles, 8, '복식 8분');
    eq(st.guardSpeedPct, 60, '가드 60%');
    eq(st.condGuardMax, 4, '컨디션 가드 4');
    eq(st.doiCount, 2, 'DOI 2편');
    eq(st.pmidCount, 1, 'PMID 1편');
    var g = AI.smashDefenseGuide(guideEntry({ weakness: ['수비'] }), { level: 'C조', discipline: '복식' });
    var evidence = g.line + ' ' + g.reason;
    includes(evidence, '0.11초', '본문 0.11초');
    includes(evidence, '2배', '본문 팔꿈치 2배');
    includes(evidence, '9.03° vs 5.2°', '본문 몸통 숙임');
    includes(evidence, '115.16ms', '본문 일반 스매시');
    includes(evidence, '174.29ms', '본문 팔 기만');
    includes(evidence, '281.16ms', '본문 복합 기만');
    includes(evidence, '230개', '본문 230개');
    includes(g.sourceShort, '참고 논문', '참고 논문 한 줄');
    includes(g.sourceShort, 'Kim, Kim & Lee 2014', 'Kim 2014 표기');
    includes(g.sourceShort, 'El-Gizawy & Akl 2015', 'El-Gizawy 2015 표기');
  });

  /* =========================================================
   * 2. 고관절 · 내전근 런지 보호
   * ========================================================= */

  test('고관절·내전근: 일반 상태는 주 2~3회 8분 예방 루틴(prevent) 카드가 선다', function () {
    var g = AI.hipGroinAdductorGuide(guideEntry({ weakness: ['드라이브'], note: '가벼운 스트록', done: ['코어'] }), 'C조');
    eq(g.on, true, '일반 상태에도 켜짐');
    eq(g.level, 'prevent', 'prevent 단계');
    eq(g.guarded, false, '가드 아님');
    eq(g.minutes, 8, '8분');
    eq(g.steps.length, 4, '예방 루틴 4단계');
    eq(g.label, '예방 루틴 · 주 2~3회 8분', '이름표');
    eq(g.title, '고관절 · 내전근 런지 보호', '제목');
    eq(g.why.length, 0, 'prevent 이유 없음');
    var names = g.steps.map(function (s) { return s.name; }).join(' ');
    includes(names, '무릎 사이 볼·쿠션 등척성 스쿼즈', '1단계 등척성 스쿼즈');
    includes(names, '사이드 플랭크', '2단계 사이드 플랭크');
    includes(names, '코펜하겐', '3단계 코펜하겐');
    includes(names, '스텝인 런지 정렬', '4단계 스텝인 런지 정렬');
    includes(g.advice, '주 2~3회', '한 줄 처방 주 2~3회');
    includes(g.brief, '주 2~3회', '요약 주 2~3회');
    var an = analyze({ cond: 7, intensity: 5, minutes: 50, weakness: ['헤어핀'], note: '가벼운 스트록', pain: [] });
    eq(an.hipGroinAdductor.level, 'prevent', 'analyze prevent');
    eq(an.insights.map(function (i) { return i.label; }).indexOf('고관절 · 내전근 런지 보호'), -1,
      'prevent 카드는 진단 줄을 늘리지 않는다');
    ok(!an.care.rehab.some(function (s) { return String(s).indexOf('고관절·내전근 —') === 0; }), '회복 처방도 늘리지 않는다');
  });

  test('고관절·내전근: 고관절·사타구니·내전근·서혜부·허벅지 안쪽·가랑이 키워드는 4단계 상세(detail)', function () {
    ['고관절', '사타구니', '내전근', '서혜부', '허벅지 안쪽', '허벅지안쪽', '가랑이'].forEach(function (w) {
      var g = AI.hipGroinAdductorGuide(guideEntry({ note: w + ' 루틴 알려줘' }), 'C조');
      eq(g.on, true, w + ' 켜짐');
      eq(g.level, 'detail', w + ' = detail');
      eq(g.guarded, false, w + ' 가드 아님');
      eq(g.steps.length, 4, w + ' 상세 4단계');
      includes(g.steps[0].name, '10초 × 12회 × 2세트', w + ' 상세 1단계 스쿼즈 12회');
      includes(g.advice, '상세 루틴 4단계', w + ' 상세 처방');
      includes(g.label, '상세 안내', w + ' 상세 이름표');
    });
    var past = AI.hipGroinAdductorGuide(guideEntry({ pain: ['고관절'], todayPains: [] }), 'C조');
    eq(past.level, 'detail', '지난 일지 고관절 통증(오늘 아님) = detail');
    includes(past.why.join(' '), '최근 일지', '최근 일지 why');
    var names = AI.hipGroinAdductorGuide(guideEntry({ note: '내전근 루틴' }), 'C조')
      .steps.map(function (s) { return s.name; }).join(' ');
    includes(names, '90/90 전환', '상세 4단계 고관절 가동성');
    includes(names, '스텝인 런지 정렬 10회', '상세 스텝인 런지 10회');
  });

  test('고관절·내전근: 통증·뻐근·당김은 pain(guarded) — 깊은 런지·과신전 제한, 통증 없는 등척성 스쿼즈 위주', function () {
    [
      { note: '사타구니가 뻐근해요' },
      { note: '고관절이 아파요' },
      { note: '내전근 당김이 있어요' },
      { note: '허벅지 안쪽 통증' },
      { pain: ['고관절'], todayPains: ['고관절'] },
      { pain: ['사타구니'], todayPains: ['사타구니'] }
    ].forEach(function (c, i) {
      var g = AI.hipGroinAdductorGuide(guideEntry(Object.assign({ cond: 7, intensity: 5 }, c)), 'C조');
      eq(g.on, true, '통증 케이스 ' + i + ' 켜짐');
      eq(g.level, 'pain', '통증 케이스 ' + i + ' = pain');
      eq(g.guarded, true, '통증 케이스 ' + i + ' 가드');
      eq(g.minutes, 6, '통증 케이스 ' + i + ' 6분');
      eq(g.steps.length, 4, '통증 케이스 ' + i + ' 4단계');
      includes(g.label, '통증 — 등척성 스쿼즈 위주', '통증 케이스 ' + i + ' 이름표');
      var txt = g.guardLine + ' ' + g.steps.map(function (s) { return s.name + ' ' + s.how; }).join(' ');
      includes(txt, '깊은 전위', '통증 케이스 ' + i + ' 깊은 전위 제한');
      includes(txt, '대각 런지', '통증 케이스 ' + i + ' 대각 런지 제한');
      includes(txt, '사이드 셔틀', '통증 케이스 ' + i + ' 사이드 셔틀 과신전 제한');
      includes(txt, '과신전', '통증 케이스 ' + i + ' 과신전 제한');
      includes(txt, '등척성 스쿼즈', '통증 케이스 ' + i + ' 등척성 스쿼즈 위주');
      includes(g.brief, '고관절·내전근 통증', '통증 케이스 ' + i + ' 요약');
    });
  });

  test('고관절·내전근: 급성 파열 의심(‘뚝’·찢어짐·날카로운 통증·붓기·멍·걷기 불편)은 acute(guarded)', function () {
    [
      '사타구니에서 뚝 소리가 났어요',
      '허벅지 안쪽이 찢어지는 느낌이에요',
      '사타구니가 갑자기 날카로운 통증이 있어요',
      '고관절에 붓기가 있어요',
      '사타구니에 멍이 들었어요',
      '가랑이가 걷기 불편해요'
    ].forEach(function (note, i) {
      var g = AI.hipGroinAdductorGuide(guideEntry({ note: note, cond: 7, intensity: 5 }), 'C조');
      eq(g.on, true, '급성 케이스 ' + i + ' 켜짐');
      eq(g.level, 'acute', '급성 케이스 ' + i + ' = acute');
      eq(g.guarded, true, '급성 케이스 ' + i + ' 가드');
      eq(g.minutes, 0, '급성 케이스 ' + i + ' 운동 시간 0');
      eq(g.steps.length, 4, '급성 케이스 ' + i + ' 4단계');
      includes(g.label, '급성', '급성 케이스 ' + i + ' 이름표');
      includes(g.brief, '고관절 급성', '급성 케이스 ' + i + ' 요약');
      var txt = g.steps.map(function (s) { return s.name + ' ' + s.how; }).join(' ') + ' ' + g.advice;
      includes(txt, '즉시 중단', '급성 케이스 ' + i + ' 즉시 중단');
      includes(txt, '냉찜질', '급성 케이스 ' + i + ' 냉찜질');
      includes(txt, '압박', '급성 케이스 ' + i + ' 압박');
      includes(txt, '거상', '급성 케이스 ' + i + ' 거상');
      includes(txt, '정형외과', '급성 케이스 ' + i + ' 정형외과 진료');
    });
    var knee = AI.hipGroinAdductorGuide(guideEntry({ note: '무릎이 붓고 잠겨요', cond: 7, intensity: 5 }), 'C조');
    eq(knee.level, 'prevent', '고관절과 상관없는 붓기는 급성이 아님');
    eq(knee.guarded, false, '고관절과 상관없는 붓기로 가드되지 않음');
  });

  test('고관절·내전근: 근거에 DOI 2편·PMID 2편·PMC 1편과 수치가 적혀 있다', function () {
    ['10.1136/bjsports-2024-108836', '10.29333/ejgm/15917'].forEach(function (d) {
      includes(AI.HIP_GROIN_ADDUCTOR.source, d, 'DOI ' + d);
    });
    ['39532315', '28497284', 'PMC7872466'].forEach(function (p) {
      includes(AI.HIP_GROIN_ADDUCTOR.source, p, 'PMID/PMC ' + p);
    });
    var st = AI.HIP_GROIN_ADDUCTOR_STATS;
    eq(st.smdPain, -0.50, 'SMD 사타구니 통증 -0.50');
    eq(st.smdInjury, -0.68, 'SMD 훈련 결장 부상 -0.68');
    eq(st.cohorts, 13, '13개 전향적 코호트');
    eq(st.minutes, 8, '8분');
    eq(st.painMinutes, 6, '통증 6분');
    eq(st.perWeekMin, 2, '주 2회');
    eq(st.perWeekMax, 3, '주 3회');
    eq(st.painSafeMax, 3, '통증 기준 3/10');
    eq(st.steps, 4, '예방 4단계');
    eq(st.detailSteps, 4, '상세 4단계');
    eq(st.painSteps, 4, '통증 4단계');
    eq(st.acuteSteps, 4, '급성 4단계');
    eq(st.doiCount, 2, 'DOI 2편');
    eq(st.pmidCount, 2, 'PMID 2편');
    eq(st.pmcCount, 1, 'PMC 1편');
    var g = AI.hipGroinAdductorGuide(guideEntry({}), 'C조');
    includes(g.line, 'SMD=-0.50', '본문 SMD 통증');
    includes(g.line, 'SMD=-0.68', '본문 SMD 부상');
    includes(g.line, '13개 전향적 코호트', '본문 코호트 13개');
    includes(g.line, '스텝인 런지', '본문 스텝인 런지');
    includes(g.line, '운동치료', '본문 운동치료');
    includes(g.sourceShort, '참고 논문', '참고 논문 한 줄');
    includes(g.sourceShort, 'Quintana-Cepedal 2024', 'Quintana-Cepedal 표기');
    includes(g.sourceShort, 'Pengked 2025', 'Pengked 표기');
  });

  /* =========================================================
   * 3. 직접 호출 · 순수성
   * ========================================================= */

  test('12-21 16시 직접 호출: 급수 문자열 하나·entry.discipline·순수성', function () {
    var s = AI.smashDefenseGuide({ weakness: ['수비'], cond: 7 }, 'A조');
    eq(s.tier, 'high', '급수 문자열 하나도 받는다');
    var byEntry = AI.smashDefenseGuide({ weakness: ['수비'], cond: 7, discipline: '복식' }, { level: 'C조' });
    eq(byEntry.mode, 'doubles', 'entry.discipline 으로도 복식 분기');
    var h = AI.hipGroinAdductorGuide({ note: '사타구니가 뻐근해요' }, 'C조');
    eq(h.level, 'pain', '고관절 급수 문자열 하나도 받는다');

    var entry = { weakness: ['수비', '고관절'], note: '사타구니가 뻐근해요', done: ['풋워크'], cond: 4, intensity: 7,
      pain: ['어깨'], todayPains: ['어깨'], plan: '리프트 연습', discipline: '복식' };
    var profile = { level: 'C조', discipline: '복식' };
    var snapshot = JSON.stringify(entry) + JSON.stringify(profile);
    var d1 = AI.smashDefenseGuide(entry, profile), d2 = AI.smashDefenseGuide(entry, profile);
    var h1 = AI.hipGroinAdductorGuide(entry, profile), h2 = AI.hipGroinAdductorGuide(entry, profile);
    eq(JSON.stringify(entry) + JSON.stringify(profile), snapshot, '입력 그대로');
    eq(JSON.stringify(d1), JSON.stringify(d2), '스매시 수비 같은 결과');
    eq(JSON.stringify(h1), JSON.stringify(h2), '고관절·내전근 같은 결과');
  });

  /* =========================================================
   * 4. 화면 — 두 카드가 접혀 서고, 제목 숫자와 실제 카드 수가 같다
   * ========================================================= */

  test('12-21 16시 화면: 두 카드가 무릎 슬개건 뒤에 기본 접힘으로 서고, 카드 수 제목과 맞다', function () {
    var draft = { cond: 7, intensity: 5, minutes: 60, weakness: ['헤어핀'], done: [], pain: [], note: '' };
    var an = analyze(draft, { level: 'C조', discipline: '복식' });
    ok(an.smashDefense.on && an.smashDefense.level === 'base', '스매시 수비 base');
    ok(an.hipGroinAdductor.on && an.hipGroinAdductor.level === 'prevent', '고관절·내전근 prevent');
    var html = BM.views.log.render(logState(an, draft, { level: 'C조', discipline: '복식' }));
    var kpAt = html.indexOf('data-knee-patellar=');
    var sdAt = html.indexOf('data-smash-defense=');
    var hgAt = html.indexOf('data-hip-groin=');
    ok(kpAt >= 0 && sdAt > kpAt, '스매시 수비 카드는 무릎 슬개건 뒤');
    ok(hgAt > sdAt, '고관절·내전근 카드는 스매시 수비 뒤');
    includes(html, 'data-fold="smash-defense"', '스매시 수비 접기');
    includes(html, 'data-fold="hip-groin"', '고관절·내전근 접기');
    includes(html, 'data-smash-defense="base"', '스매시 수비 base 속성');
    includes(html, 'data-smash-defense-mode="doubles"', '스매시 수비 종목 속성');
    includes(html, 'data-hip-groin="prevent"', '고관절·내전근 prevent 속성');
    includes(html, '스매시 수비 기본', '스매시 수비 접기 요약');
    includes(html, 'C~B조 · 복식 · 드릴 2개', '스매시 수비 접기 요약 급수·종목·드릴');
    includes(html, '주 2~3회 예방 루틴', '고관절·내전근 접기 요약');
    includes(html, '주 2~3회 8분 · 단계 4개', '고관절·내전근 접기 요약 시간·단계');
    ok(!/<details class="fold fold--smash" data-fold="smash-defense" open>/.test(html), '스매시 수비는 기본 접힘');
    ok(!/<details class="fold fold--smash" data-fold="hip-groin" open>/.test(html), '고관절·내전근은 기본 접힘');
    includes(html, '무릎 사이 볼·쿠션 등척성 스쿼즈', '고관절 예방 1단계가 화면에');
    includes(html, '코펜하겐 사이드 플랭크', '고관절 예방 3단계가 화면에');
    includes(html, '115.16ms', '스매시 수비 근거 수치가 화면에');
    ok(html.indexOf('undefined') < 0, 'undefined 없음');
    ok(html.indexOf('NaN') < 0, 'NaN 없음');
    var sum = detailSummary(html);
    var m = sum.match(/동작·드릴 (\d+)/);
    ok(m, '제목에 동작·드릴 수: ' + sum);
    eq(Number(m[1]), cardCount(html), '제목 숫자 = 실제 카드 수');
  });

  test('12-21 16시 화면: 급수·종목·가드·고관절 단계에 따라 카드 본문이 갈린다', function () {
    var d1 = { cond: 7, intensity: 5, weakness: ['수비'], note: '', pain: [] };
    var an1 = analyze(d1, { level: '초심', discipline: '복식' });
    var html1 = BM.views.log.render(logState(an1, d1, { level: '초심', discipline: '복식' }));
    includes(html1, 'data-smash-defense="weak"', '스매시 수비 weak 속성');
    includes(html1, '초심~D조', '초심 급수 라벨');
    includes(html1, '낮은 스탠스', '초심 낮은 스탠스');
    includes(html1, '정면', '초심 정면 블로킹');
    includes(html1, '8개 × 2세트', '초심 복식 8개 × 2세트');
    ok(!/<details class="fold fold--smash" data-fold="smash-defense" open>/.test(html1), '스매시 수비 카드 기본 접힘');

    var d2 = { cond: 4, intensity: 5, weakness: ['스매시'], note: '', pain: ['어깨'] };
    var an2 = analyze(d2, { level: '선수부', discipline: '단식' });
    var html2 = BM.views.log.render(logState(an2, d2, { level: '선수부', discipline: '단식' }));
    includes(html2, 'data-smash-defense-guard="on"', '가드 속성');
    includes(html2, 'data-smash-defense-mode="singles"', '단식 속성');
    var text2 = plain(html2);
    includes(text2, '가드 — 제자리 가벼운 블로킹', '가드 접기 요약');
    includes(text2, '제자리 가벼운 블로킹', '가드 드릴');
    includes(text2, '강도 60%', '가드 강도');
    includes(text2, '강한 드라이브 반격', '드라이브 반격 제한');
    includes(text2, '깊은 런지 수비', '깊은 런지 수비 제한');
    includes(text2, '어깨 통증', '어깨 통증 가드 줄');

    var d3 = { cond: 7, intensity: 5, weakness: ['수비'], note: '스매시 수비 자세를 봐 주세요', pain: [] };
    var an3 = analyze(d3, { level: 'C조', discipline: '단식' });
    var html3 = BM.views.log.render(logState(an3, d3, { level: 'C조', discipline: '단식' }));
    includes(html3, 'data-smash-defense="weak"', '약점 weak 우선');
    includes(html3, 'C~B조', 'C~B조 라벨');
    includes(html3, '긴 리프트', '단식 긴 리프트');
    includes(html3, '12개 × 3세트', '단식 12개 × 3세트');
    includes(html3, '깊은 리프트로 시간 벌기', '단식 이름표');

    var d4 = { cond: 7, intensity: 5, weakness: [], note: '고관절·내전근 루틴을 짜고 싶어요', pain: [] };
    var an4 = analyze(d4, { level: 'C조', discipline: '복식' });
    var html4 = BM.views.log.render(logState(an4, d4, { level: 'C조', discipline: '복식' }));
    includes(html4, 'data-hip-groin="detail"', '고관절 detail 속성');
    var text4 = plain(html4);
    includes(text4, '상세 안내', '고관절 상세 접기 요약');
    includes(text4, '상세 루틴', '고관절 상세 루틴 제목');
    includes(text4, '10초 × 12회 × 2세트', '고관절 상세 1단계');
    includes(text4, '90/90 전환', '고관절 상세 4단계');

    var d5 = { cond: 7, intensity: 5, weakness: [], note: '사타구니가 뻐근해요', pain: [] };
    var an5 = analyze(d5, { level: 'C조', discipline: '복식' });
    var html5 = BM.views.log.render(logState(an5, d5, { level: 'C조', discipline: '복식' }));
    includes(html5, 'data-hip-groin="pain"', '고관절 pain 속성');
    includes(html5, 'data-hip-groin-guard="on"', '고관절 pain 가드 속성');
    var text5 = plain(html5);
    includes(text5, '통증 — 등척성 스쿼즈 위주', '고관절 pain 접기 요약');
    includes(text5, '깊은 전위', '고관절 pain 깊은 전위 제한');
    includes(text5, '등척성 스쿼즈', '고관절 pain 등척성 스쿼즈');

    var d6 = { cond: 7, intensity: 5, weakness: [], note: '사타구니에서 뚝 소리가 났어요', pain: [] };
    var an6 = analyze(d6, { level: 'C조', discipline: '복식' });
    var html6 = BM.views.log.render(logState(an6, d6, { level: 'C조', discipline: '복식' }));
    includes(html6, 'data-hip-groin="acute"', '고관절 acute 속성');
    includes(html6, 'data-hip-groin-guard="on"', '고관절 acute 가드 속성');
    var text6 = plain(html6);
    includes(text6, '급성 사타구니 보호', '고관절 acute 접기 요약');
    includes(text6, '즉시 중단', '고관절 acute 즉시 중단');
    includes(text6, '냉찜질', '고관절 acute 냉찜질');
    includes(text6, '압박', '고관절 acute 압박');
    includes(text6, '거상', '고관절 acute 거상');
    includes(text6, '정형외과 진료', '고관절 acute 정형외과');
  });

  test('12-21 16시 진단: 키워드·통증·급성은 진단 줄을 서고, 여섯 줄을 넘지 않는다', function () {
    var anW = analyze({ cond: 7, intensity: 5, minutes: 60, weakness: ['리시브'], note: '', pain: [] }, { discipline: '복식' });
    var labelsW = anW.insights.map(function (i) { return i.label; });
    ok(labelsW.indexOf('스매시 수비 · 블로킹 & 리프트') >= 0, '스매시 수비 약점 줄: ' + labelsW.join(' | '));
    ok(anW.insights.length <= 6, '여섯 줄 이하: ' + anW.insights.length);
    includes(anW.smashDefense.rehabLine, '스매시 수비', '회복 처방 한 줄');

    var anH = analyze({ cond: 7, intensity: 5, minutes: 50, weakness: [], note: '사타구니가 뻐근해요', pain: [] }, { discipline: '복식' });
    var labelsH = anH.insights.map(function (i) { return i.label; });
    ok(labelsH.indexOf('고관절 · 내전근 런지 보호') >= 0, '고관절 통증 줄: ' + labelsH.join(' | '));
    ok(anH.insights.length <= 6, '여섯 줄 이하: ' + anH.insights.length);

    var anA = analyze({ cond: 5, intensity: 7, minutes: 60, weakness: [], note: '사타구니에서 뚝 소리가 났어요', pain: [] }, { discipline: '복식' });
    var labelsA = anA.insights.map(function (i) { return i.label; });
    ok(labelsA.indexOf('고관절 · 내전근 런지 보호') >= 0, '고관절 급성 줄: ' + labelsA.join(' | '));
    var acuteRow = anA.insights.filter(function (i) { return i.label === '고관절 · 내전근 런지 보호'; })[0];
    eq(acuteRow && acuteRow.icon, 'alert', '급성 줄 아이콘 alert');
    includes(acuteRow ? acuteRow.detail : '', '고관절 급성', '급성 줄 요약');
    ok(anA.insights.length <= 6, '여섯 줄 이하: ' + anA.insights.length);
  });

  /* =========================================================
   * 5. 근거 · 안전 · 보존
   * ========================================================= */

  test('12-21 16시 안전: 새 카드 문구·근거에 실존 선수 이름과 시트 ID가 없다', function () {
    if (!hasNode) return;
    var names = ['김원호', '안세영', '서승재', '박주봉', '김동문', '나경민', '조환비'];
    var src = readRoot('js/ai.js');
    var at = src.indexOf('스매시 수비 · 블로킹 & 리프트 — 급수 3단계');
    var end = src.indexOf('점프 착지 발 각도 — 아킬레스건 부하', at);
    ok(at > 0 && end > at, '새 두 구간 찾음');
    var block = src.slice(at, end);
    names.forEach(function (n) { excludes(block, n, '새 근거에 ' + n + ' 없음'); });
    excludes(block, '1sqxAM6esk', '시트 ID 없음');
    includes(block, 'SMASH_DEFENSE', '구간이 맞다(스매시 수비)');
    includes(block, 'HIP_GROIN_ADDUCTOR', '구간이 맞다(고관절·내전근)');
    var view = readRoot('js/views/log.js');
    var vAt = view.indexOf('function smashDefenseBlock(');
    var vEnd = view.indexOf('function girdBlock(', vAt);
    ok(vAt > 0 && vEnd > vAt, '카드 화면 구간 찾음');
    var vBlock = view.slice(vAt, vEnd);
    names.forEach(function (n) { excludes(vBlock, n, '카드 화면에 ' + n + ' 없음'); });
    includes(vBlock, 'data-smash-defense', '스매시 수비 카드');
    includes(vBlock, 'data-hip-groin', '고관절·내전근 카드');
    includes(vBlock, '.map(function', '단계·드릴은 map 으로 그린다');
    var draft = { cond: 4, intensity: 7, weakness: ['수비', '스매시'], pain: ['어깨'], note: '사타구니가 뻐근해요', done: [] };
    var an = analyze(draft, { discipline: '복식' });
    var html = BM.views.log.render(logState(an, draft, { discipline: '복식' }));
    var text = plain(html);
    names.forEach(function (n) { excludes(text, n, '화면에 ' + n + ' 없음'); });
    ['DOI', 'p=', 'p<', '°/s', 'N/cm²', '원심성', '모멘트', '생체역학', '신경근'].forEach(function (w) {
      excludes(text, w, '화면에 ' + w + ' 없음');
    });
    var srcText = AI.SMASH_DEFENSE.source + ' ' + AI.HIP_GROIN_ADDUCTOR.source;
    excludes(srcText, '1sqxAM6esk', '출처에 시트 ID 없음');
  });

  test('12-21 16시 보존: 기존 AI 카드와 bm-v1.209.0·v1.208.0 기능은 그대로다', function () {
    if (!hasNode) return;
    var draft = { cond: 6, intensity: 6, minutes: 60, weakness: ['헤어핀', '드라이브', '서브'], pain: [], note: '' };
    var an = analyze(draft, { discipline: '복식' });
    ok(an.netGrip.on, '네트 그립 그대로');
    ok(an.driveBackhand.on, '드라이브·백핸드 그대로');
    ok(an.serveThirdShot.on, '서브·3구 주도권 그대로');
    eq(an.dropClearDisguise.on, false, '드롭·클리어 키워드가 없으면 꺼짐');
    eq(an.ankleBalance.on, false, '발목 키워드·저컨디션이 없으면 꺼짐');
    eq(an.kneePatellar.level, 'prevent', '무릎은 일반 예방 루틴');
    eq(an.smashDefense.level, 'base', '스매시 수비는 base 기본 카드');
    eq(an.hipGroinAdductor.level, 'prevent', '고관절·내전근은 prevent 기본 카드');
    var html = BM.views.log.render(logState(an, draft, { discipline: '복식' }));
    includes(html, 'data-net-grip=', '네트 그립 카드 그대로');
    includes(html, 'data-drive-backhand=', '드라이브 카드 그대로');
    includes(html, 'data-serve-third-shot=', '서브·3구 카드 그대로');
    includes(html, 'data-knee-patellar="prevent"', '무릎 예방 카드 그대로');
    includes(html, 'data-smash-defense="base"', '스매시 수비 기본 카드');
    includes(html, 'data-hip-groin="prevent"', '고관절·내전근 예방 카드');

    /* v1.209.0 친구 코드 초대 줄 · v1.208.0 모달 Esc 가드 · 109품목 · heart-rpc-v1.229-all.sql 보존 */
    includes(readRoot('js/views/matching.js'), 'invitebar', 'v1.209.0 친구 코드 초대 줄 보존');
    includes(readRoot('js/ui.js'), 'Escape', 'v1.208.0 모달 Esc 가드 보존');
    var RC = BM.racketcustom;
    var parts = 0;
    Object.keys(RC.PARTS).forEach(function (s) { parts += RC.itemsOf(s).length; });
    eq(parts, 105, '파츠 100 보존');
    eq(parts + Object.keys(RC.BODIES).length, 109, '전체 109품목 보존');
    ok(exists('supabase/heart-rpc-v1.229-all.sql'), 'heart-rpc-v1.229-all.sql 보존');
    includes(readRoot('supabase/heart-rpc-v1.229-all.sql'), '109품목', '서버 가격표 109품목 보존');
    includes(readRoot('supabase/heart-rpc-v1.229-all.sql'), "when 'stencil:crimson_crest' then 2", '크림슨 크레스트 2❤ 보존');
  });

  /* =========================================================
   * 6. 실브라우저 점검 스크립트 · 버전
   * ========================================================= */

  test('12-21 16시 실브라우저 점검: verify-v1210.py 가 두 카드·320·390·CSP·캡처를 담는다', function () {
    if (!hasNode) return;
    ok(exists('test/verify-v1210.py'), '스크립트 있음');
    var py = readRoot('test/verify-v1210.py');
    includes(py, '(390, 844)', '390×844');
    includes(py, '(320, 568)', '320×568');
    includes(py, 'def overlap', '겹침 계산');
    includes(py, 'def overflow', '가로 넘침 계산');
    includes(py, 'data-smash-defense', '스매시 수비 카드');
    includes(py, 'data-hip-groin', '고관절·내전근 카드');
    includes(py, 'SAMPLES', '시나리오 묶음');
    includes(py, 'save-log', '기존 핵심 버튼(일지 저장)');
    includes(py, 'data-tab=', '기존 핵심 버튼(탭 이동)');
    includes(py, 'securitypolicyviolation', 'CSP 위반 감시');
    includes(py, 'defense-open', '스매시 수비 카드 펼침 캡처');
    includes(py, 'hip-open', '고관절 카드 펼침 캡처');
    includes(py, 'live-1221-210', '라이브 캡처 접두어');
    includes(py, 'nocache=210', '라이브 캐시 키');
  });

  test('v1.214.0 버전: sw · app · push · 3D REV · 스타일 캐시 · TWA · README · 테스트 목록', function () {
    if (!hasNode) return;
    includes(readRoot('sw.js'), "var VERSION = 'bm-v1.230.0'", '서비스워커');
    includes(readRoot('app.js'), "version: 'v1.230.0'", '앱');
    includes(readRoot('js/push.js'), "version: 'v1.230.0'", '푸시');
    includes(readRoot('js/racket3d.js'), "var REV = '1.230.0'", '3D 모듈');
    var styles = readRoot('index.html').match(/styles\.css\?v=([0-9-]+)/g) || [];
    eq(styles.length, 1, '스타일 캐시 키는 한 곳');
    eq(styles[0], 'styles.css?v=20261226-1', '스타일 캐시 키');
    var twa = JSON.parse(readRoot('twa-manifest.json'));
    eq(twa.appVersionName, '1.230.0', 'TWA 이름');
    eq(twa.appVersion, '1.230.0', 'TWA 버전');
    eq(twa.appVersionCode, 227, 'TWA 코드(205 유지)');
    includes(readRoot('README.md'), 'bm-v1.230.0', 'README');
    includes(readRoot('test/run.js'), 'test/ux1221-1600.test.js', '테스트 목록');
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
