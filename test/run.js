#!/usr/bin/env node
/* ============================================================
 * test/run.js — node로 로직 테스트 실행
 *   node test/run.js
 * 브라우저가 없어도 도메인·AI·저장소 로직을 그대로 검증합니다.
 * (localStorage는 메모리 저장소로 대체됩니다)
 * ============================================================ */
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const root = path.join(__dirname, '..');
const files = [
  'js/util.js', 'js/labels.js', 'js/domain.js', 'js/routine.js', 'js/beginner.js', 'js/ai.js', 'js/seed.js', 'js/api.js',
  'js/auth.js', 'js/tabhash.js', 'js/store.js', 'js/ui.js', 'js/smashsound.js', 'js/racket3d.js', 'js/racketcustom.js', 'js/wallpaper.js', 'js/gear.js', 'js/push.js', 'js/sharecard.js', 'js/sharevideo.js', 'js/gyms.js', 'js/nearby.js', 'js/art.js', 'js/ads.js', 'js/scoreboard.js', 'js/timer.js', 'js/report.js', 'js/safety.js', 'js/log-logic.js', 'js/views/profile.js', 'js/views/friends.js', 'js/views/chat.js', 'js/views/gyms.js', 'js/views/log.js', 'js/views/matching.js', 'js/views/letterfly.js',
  'js/views/community.js', 'js/views/coach.js', 'js/my-logic.js', 'js/views/my.js', 'js/views/start.js',
  'test/harness.js', 'test/fixtures.js', 'test/logic.test.js', 'test/account.test.js', 'test/release.test.js', 'test/usability.test.js',
  'test/routine.test.js', 'test/routine-choice.test.js', 'test/meet.test.js', 'test/matchrules.test.js', 'test/v113.test.js', 'test/v114.test.js', 'test/v115.test.js', 'test/v116.test.js', 'test/v117.test.js', 'test/v118.test.js', 'test/v119.test.js', 'test/v120.test.js', 'test/v122.test.js', 'test/v123.test.js', 'test/v124.test.js', 'test/v125.test.js', 'test/v126.test.js', 'test/v127.test.js', 'test/v128.test.js', 'test/v129.test.js', 'test/v130.test.js', 'test/v131.test.js', 'test/v132.test.js', 'test/v133.test.js', 'test/v134.test.js', 'test/v135.test.js', 'test/v136.test.js', 'test/v137.test.js', 'test/v137_2.test.js', 'test/v138.test.js', 'test/v138_1.test.js', 'test/v139.test.js', 'test/v139_1.test.js', 'test/v140.test.js', 'test/v140_1.test.js', 'test/v141.test.js', 'test/gyms.test.js', 'test/map5km.test.js', 'test/v142_1.test.js', 'test/v143.test.js', 'test/v144.test.js', 'test/v145.test.js', 'test/v146.test.js', 'test/v147.test.js', 'test/v148.test.js', 'test/v149.test.js', 'test/ux-polish.test.js',  'test/v154.test.js', 'test/v155.test.js', 'test/v156.test.js', 'test/v157.test.js', 'test/v158.test.js', 'test/v159.test.js', 'test/v160.test.js', 'test/v161.test.js', 'test/v162.test.js', 'test/v163.test.js', 'test/v164.test.js', 'test/v165.test.js', 'test/v166.test.js', 'test/v167.test.js', 'test/v168.test.js', 'test/v169.test.js', 'test/v170.test.js', 'test/v171.test.js', 'test/morning-ux.test.js', 'test/v173.test.js', 'test/v174.test.js', 'test/v175.test.js', 'test/v176.test.js', 'test/v177.test.js', 'test/v178.test.js', 'test/v179.test.js', 'test/v180.test.js', 'test/v181.test.js', 'test/v182.test.js', 'test/v183.test.js', 'test/ux1125.test.js', 'test/twa.test.js', 'test/v185.test.js', 'test/v186.test.js', 'test/v187.test.js', 'test/v188.test.js',
  'test/v189.test.js',
  'test/v1189.test.js',
  'test/v190.test.js',
  'test/v191.test.js',
  'test/v192.test.js',
  'test/v193.test.js',
  'test/v194.test.js',
  'test/v195.test.js',
  'test/v196.test.js',
  'test/v197.test.js',
  'test/v198.test.js',
  'test/v199.test.js',
  'test/v1100.test.js',
  'test/v1101.test.js',
  'test/v1102.test.js',
  'test/v1103.test.js',
  'test/v1188.test.js',
  'test/v1105.test.js',
  'test/v1106.test.js',
  'test/v1107.test.js',
  'test/v1108.test.js',
  'test/v1109.test.js',
  'test/v1110.test.js',
  'test/v1111.test.js',
  'test/v1112.test.js',
  'test/v1113.test.js',
  'test/qa12.test.js',
  'test/v1114.test.js',
  'test/v1115.test.js',
  'test/ux1130.test.js',
  'test/wallpaper117.test.js',
  'test/v1118.test.js',
  'test/v1119.test.js',
  'test/v1120.test.js',
  'test/v1121.test.js',
  'test/v1122.test.js',
  'test/v1123.test.js',
  'test/v1124.test.js',
  'test/v1125.test.js',
  'test/v1126.test.js',
  'test/v1127.test.js',
  'test/ux1202.test.js',
  'test/v1129.test.js',
  'test/ux1202-1800.test.js',
  'test/v1131.test.js',
  'test/v1132.test.js',
  'test/v1133.test.js',
  'test/v1134.test.js',
  'test/ux1203.test.js',
  'test/ux1203-0600.test.js',
  'test/ux1203-1800.test.js',
  'test/ux1204-0600.test.js',
  'test/ux1204-1200.test.js',
  'test/ux1204-1800.test.js',
  'test/v1139.test.js',
  'test/ux1204-pwa.test.js',
  'test/v1140.test.js',
  'test/v1141.test.js',
  'test/v1142.test.js',
  'test/v1143.test.js',
  'test/v1144.test.js',
  'test/v1145.test.js',
  'test/v1146.test.js',
  'test/ux1206-0600.test.js',
  'test/ux1206-1200.test.js',
  'test/ux1206-1800.test.js',
  'test/v1147.test.js',
  'test/v1149.test.js',
  'test/v1151.test.js',
  'test/v1152.test.js',
  'test/ux1207-0600.test.js',
  'test/ux1207-1200.test.js',
  'test/ux1207-1800.test.js',
  'test/v1154.test.js',
  'test/v1156.test.js',
  'test/ux1208-0600.test.js',
  'test/ux1208-1200.test.js',
  'test/ux1208-1800.test.js',
  'test/v1158.test.js',
  'test/v1159.test.js',
  'test/v1160.test.js', 'test/v1161.test.js', 'test/v1162.test.js',
  'test/ux1209-0600.test.js', 'test/ux1209-1200.test.js', 'test/ux1209-1800.test.js',
  'test/ux1211-1200.test.js',
  'test/v1163.test.js', 'test/v1165.test.js',
  'test/v1168.test.js',
  'test/v1169.test.js',
  'test/v1170.test.js',
  'test/v1171.test.js',
  'test/ux1210-1200.test.js',
  'test/ux1211-0600.test.js',
  'test/ux1211-1800.test.js',
  'test/ux1212-0900.test.js',
  'test/ux1212-1600.test.js',
  'test/ux1212-0600.test.js',
  'test/ux1212-1200.test.js',
  'test/ux1213-0900.test.js',
  'test/ux1212-1800.test.js',
  'test/ux1213-1600.test.js',
  'test/ux1213-1900.test.js',
  'test/ux1214-0900.test.js',
  'test/ux1214-1600.test.js',
  'test/v1186.test.js',
  'test/ux1214-0600.test.js',
  'test/ux1213-0600.test.js',
  'test/ux1213-1800.test.js',
  'test/ux1214-1900.test.js',
  'test/ux1214-1200.test.js',
  'test/ux1215-0600.test.js',
  'test/ux1216-0900.test.js',
  'test/ux1216-0600.test.js',
  'test/ux1216-1600.test.js',
  'test/ux1216-1200.test.js',
  'test/ux1217-0900.test.js',
  'test/ux1217-1600.test.js',
  'test/v1198.test.js',
  'test/v1199.test.js',
  'test/ux1218-1600.test.js',
  'test/ux1218-1800.test.js',
  'test/ux1219-0900.test.js',
  'test/ux1219-1600.test.js',
  'test/ux1219-1200.test.js',
  'test/ux1219-1800.test.js',
  'test/ux1220-0600.test.js',
  'test/ux1220-0900.test.js',
  'test/ux1220-1600.test.js',
  'test/ux1220-1800.test.js',
  'test/ux1221-0900.test.js',
  'test/ux1221-0600.test.js',
  'test/ux1221-1600.test.js',
  'test/ux1221-2300.test.js',
  'test/ux1222-0000.test.js',
  'test/ux1222-0900.test.js',
  'test/ux1222-1600.test.js',
  'test/ux1221-1200.test.js',
  'test/ux1221-1800.test.js',
  'test/ux1222-0600.test.js',
  'test/ux1222-1200.test.js',
  'test/ux1222-1800.test.js',
  'test/ux1223-0900.test.js',
  'test/ux1223-1600.test.js',
  'test/ux1223-2000.test.js',
  'test/ux1224-0900.test.js',
  'test/ux1223-0600.test.js',
  'test/ux1223-1200.test.js',
  'test/ux1223-1800.test.js',
  'test/ux1224-0600.test.js',
  'test/ux1224-1200.test.js',
  'test/ux1224-1600.test.js',
  'test/ux1225-0900.test.js',
  'test/ux1225-1200.test.js',
  'test/ux1225-1600.test.js',
  'test/ux1226-0900.test.js',
  'test/ux1226-1600.test.js',
  'test/ux1224-1800.test.js',
  'test/ux1226-0600.test.js',
  'test/ux1226-1200.test.js',
  'test/ux1227-1200.test.js',
  'test/ux1227-1800.test.js',
  'test/ux1228-1200.test.js',
  'test/ux1229-0600.test.js',
  'test/ux1229-1200.test.js',
  'test/ux1229-1800.test.js',
  'test/ux1230-0600.test.js',
  'test/ux1230-1200.test.js'
];

const sandbox = {
  console,
  require,                      // 계정 삭제 테스트가 파일·vm·crypto를 씁니다
  __REPO_ROOT__: root,
  setTimeout: () => 0,          // 테스트에서는 타이머를 쓰지 않습니다
  clearTimeout: () => {},
  Date, Math, JSON, Promise, Error, String, Number, Object, Array, RegExp
};
sandbox.globalThis = sandbox;
sandbox.window = sandbox;
const context = vm.createContext(sandbox);

files.forEach((f) => {
  const code = fs.readFileSync(path.join(root, f), 'utf8');
  try {
    vm.runInContext(code, context, { filename: f });
  } catch (err) {
    console.error('로드 실패: ' + f + '\n  ' + err.message);
    process.exit(1);
  }
});

vm.runInContext('BM.test.run()', context)
  .then((sum) => {
    sum.results.forEach((r) => {
      console.log((r.ok ? '  ✓ ' : '  ✗ ') + r.name + (r.error ? '\n      ' + r.error : ''));
    });
    console.log('\n' + sum.passed + '/' + sum.total + ' 통과' + (sum.failed ? ' · 실패 ' + sum.failed : ''));
    process.exitCode = sum.failed ? 1 : 0;
  })
  .catch((err) => {
    console.error('테스트 실행 오류:', err);
    process.exitCode = 1;
  });
