# 📱 셔틀릭스 폰 바탕화면(안드로이드 라이브 배경화면) — 네이티브 소스

앱(`.aab`/`.apk`)을 다시 만들 때 이 폴더의 파일을 TWA(Bubblewrap) 프로젝트에 그대로 넣으면 됩니다.
웹앱 쪽은 `js/wallpaper.js` + `js/racketcustom.js` 의 `data-rk-wallpaper` · `data-rk-tap` ·
`data-rk-wallpaper-choose` 가 담당합니다.

> **bm-v1.133.0 로 웹 연동을 함께 배포** — 이 폴더의 v7 소스(모션·각인 전달, `WallpaperMotion` 동작 엔진,
> 프레임 루프 try/finally)는 웹앱 `bm-v1.133.0` 에 함께 올라갔습니다. APK 자체는 아래 v7(versionName 1.128.0)을
> 그대로 씁니다 — 다시 빌드하지 않았습니다.
>
> **APK v11 · 2026-12-04 — OS 서비스 미실행 원인 규명·수정 (versionCode 123 / 1.139.0).**
> 승우 님 v10 설치 뒤 제보: 삼성 One UI 배경화면 선택창에 점 4개(로딩)만 돌고, `배경화면 설정` 을 누르면 홈 화면이
> **완전 검정**(`downloads/v10_video_frames/f_0184.jpg` · `f_0739.jpg`). 앱 진입과 앱 안 미리보기는 정상.
>
> **진짜 원인은 v9 의 HandlerThread(전용 렌더 스레드)였습니다.** 버전별 1변수 대조 —
> v7(정상) = 메인 Looper + `lockHardwareCanvas` · **v9(깨짐) = 전용 `HandlerThread` + v7 과 같은 캔버스** ·
> v10(그대로 깨짐) = `HandlerThread` + `lockCanvas`. `WallpaperService` 의 표면은 엔진 콜백이 도는 **메인 스레드**가
> 만들고 그 스레드에서 lock/unlock 하는 것이 표준 경로라, 다른 스레드에서 게시하면 첫 프레임이 나가지 않습니다.
> (v10 이 캔버스를 바꾼 것은 헛다리였습니다. R8 문제도 아닙니다 — v10 `mapping.txt`·`usage.txt` 에 제거·변형된
> 클래스가 없고, `AndroidManifest.xml`·`shuttlix_wallpaper.xml`·`WallpaperStore` 는 v7 과 100% 동일합니다.)
>
> ① **그리기를 메인 스레드로 복귀** — v7 이 실기기에서 증명한 경로. v9 의 경량화(대기 50ms=20fps · 모션 16ms ·
>   최소 8ms 휴식 · 셰이더 캐시 · 잔상 1장)는 그대로 유지하고, 느린 프레임은 **걸린 시간만큼** 쉬어 점유를 50% 아래로 묶습니다.
> ② **절대 죽지 않는 방어막** — `onCreateEngine`·`onCreate`·`onDestroy`·`onVisibilityChanged`·`onSurface*`·
>   `onOffsetsChanged`·`onTouchEvent`·`onCommand`·`onSharedPreferenceChanged`·`ticker`·`draw` 전부 `try/catch(Throwable)`.
> ③ **첫 프레임 보장** — 표면이 만들어지면(`onSurfaceCreated`·`Changed`·`RedrawNeeded`) `visible` 과 무관하게 그 자리에서
>   한 장을 그리고 `unlockCanvasAndPost` 까지 끝냅니다. 실패하면 **60ms · 200ms · 600ms · 1.5s · 3s** 에 다시 시도합니다.
> ④ **캔버스 폴백** — `lockHardwareCanvas`(v7 검증) → 던지거나 null 이면 `lockCanvas`. 하드웨어 프레임이 45ms 넘게 세 번
>   걸리면 소프트웨어로 바꿔 CPU·GPU 를 아낍니다.
> ⑤ **간이 라켓 폴백** — `WallpaperArt`/`WallpaperMotion` 이 죽어도 어두운 스튜디오 배경 위에 셰이더·비트맵 없는
>   라켓 실루엣을 그립니다(완전 검정 금지). 게시 전에 바탕색 `#04060A` 를 먼저 칠합니다.
> ⑥ **R8** — 확인 결과 원인이 아니었지만, 서비스·화면·그림 클래스가 앞으로 조용히 사라지지 않도록 `proguard-rules.pro`
>   `-keep` 을 추가했습니다(기본 규칙 파일과 함께 넘겨 R8 동작은 그대로).
> ⑦ **검증** — `TestWallpaperConfig` 1,210/1,210 · `TestWallpaperMotion` 84/84 · **`TestWallpaperService` 24/24**
>   (JVM 에서 엔진 생명주기를 실제로 돌려 `unlockCanvasAndPost` 횟수를 셉니다: 미리보기 첫 프레임 · 20fps · 터치 ·
>   하드웨어 실패/null 폴백 · 그림 실패 폴백 · 쓰레기 값 · onDestroy 뒤 정지).
>   APK `downloads/shuttlix-wallpaper-v11.apk` (**2,845,054바이트 · md5 `0e0e25606e41ec2e5ebaaf677d947779`**).
>   실기기 미리보기·홈 화면은 아직 확인하지 못했습니다.

> **APK v10 · 2026-12-04 — OS 미리보기 첫 프레임 즉시 렌더 (versionCode 122 / 1.139.0).**
> 승우 님 녹화 영상(삼성 One UI 배경화면 선택창에서 '배경화면 설정' 버튼은 뜨는데 가운데 점 4개만 계속 도는 문제)과
> `"또 검은 화면이야"`(앱 안 미리보기는 정상, 바탕화면 서비스만 검정) 반영.
> ① **표면이 준비되면 바로 한 장** — `onSurfaceCreated` · `onSurfaceChanged` · `onSurfaceRedrawNeeded` 에서
>   `visible` 과 무관하게 `draw()` → `paintBackground` + `paintScene` + `unlockCanvasAndPost` 를 끝냅니다.
>   v9은 `onVisibilityChanged(true)` 가 와야만 그려서, 삼성 미리보기에서 그 신호가 늦거나 없으면 영원히 로딩만 돌았습니다.
> ② **캔버스는 `lockCanvas()` 하나** — 삼성 `WallpaperService` Surface 에서 `lockHardwareCanvas()` 가 검게 남는 사례가 있어
>   (앱 안 미리보기는 하드웨어 View 캔버스라 정상) 소프트웨어 경로로 통일. 프레임이 22ms 넘게 걸리면 걸린 시간의 절반을
>   더 쉬어 CPU 점유를 낮춥니다(`FRAME_SLOW_MS`).
> ③ **순서·재시도** — 배경 굽기 → 장면 → 게시 순서 고정. 락 실패 시 80ms 간격 최대 4회, 미리보기(비표시)면 0.3초·1.2초에
>   한 장씩 더. `onSurfaceChanged` 를 안 보내는 기기를 위해 **캔버스 크기로 보정**해서 그립니다.
> ④ **중복 예약 방지** — `tickerQueued` 로 같은 루프가 두 번 돌지 않게. `adb logcat -s ShuttlixWallpaper` 로
>   `첫 프레임 게시 … (미리보기|표시 중)` 을 확인할 수 있습니다.
> ⑤ **검증** — `TestWallpaperConfig` 1,210/1,210 · `TestWallpaperMotion` 84/84 · 웹 **2,637/2,637**(신규 `test/v1142.test.js` 6건)
>   · APK `downloads/shuttlix-wallpaper-v10.apk` (2,840,958바이트 · md5 `8e654011f38d4ae0efb7ecd890cd15e8`).
>   실기기 미리보기·홈 화면은 아직 확인하지 못했습니다.
>
> **APK v9 · 2026-12-04 — 렌더 스레드 분리 + 발열·터치 먹통 수정 (versionCode 121 / 1.139.0).**
> 승우 님 제보 `"갑자기 앱이 안들어가져"` · `"바탕화면도 검정색되고"` · `"핸드폰 터치도 잘안되 지금"` · `"뜨거워졌어"` 반영.
> ① **렌더링을 전용 스레드로** — v8은 `ticker`가 메인 Looper에서 돌아, 16ms를 넘긴 한 프레임이 `delay<=0`으로
>   계속 재예약되며 앱 UI 스레드를 마비시켰습니다(바탕화면 검게 죽음 + LauncherActivity 진입 불가).
>   `HandlerThread("ShuttlixWallpaper", THREAD_PRIORITY_DISPLAY)`에서만 `draw()`를 돌리고,
>   터치·설정 리스너·화면 크기 변경도 모두 이 스레드로 post 합니다(모션 상태를 한 스레드만 접근, `cfg`는 volatile).
> ② **발열** — idle **50ms(20fps)** · 모션 16ms · **최소 8ms** 대기. '가만히 있어도 움직이기'는 **1.8초 뒤 · 그 뒤 15초마다**.
> ③ **매 프레임 Shader 0개** — 오라 빛줄기는 셰이더 없는 4단 알파 삼각형으로 바꾸고, 모든 Linear/Radial/Sweep
>   셰이더를 모양·색 기준 **캐시**(192칸)로 재사용합니다. 실측: 가만히 300프레임(15초)에 새 Shader **0개**.
> ④ **잔상 1장** — 스매시 `saveLayerAlpha`를 2장 → 1장. alpha<=0·영역 0·NaN이면 레이어를 열지 않습니다.
> ⑤ **검은 화면 방지** — 프레임마다 배경을 먼저 칠하고 장면은 그 위에 따로 그립니다(장면이 예외로 죽어도 배경 유지).
>   RadialGradient 반지름 0·NaN, LinearGradient 시작=끝 좌표를 가드합니다(`Math.max(1f, NaN)`은 NaN이라 무력).
> ⑥ **검증** — `TestWallpaperConfig` 1,210/1,210 · `TestWallpaperMotion` **84/84** · 웹 2,631/2,631 ·
>   렌더 `downloads/wp-art-v9/` · APK `downloads/shuttlix-wallpaper-v9.apk` (versionCode 121 / 1.139.0).
>   실기기 발열·터치는 아직 확인하지 못했습니다.
>
> **APK v8 · bm-v1.140.0 (2026-12-04) — 승우 님 "돌리기 모션도 다르고 오라 스매시 임팩트가 안되는거 같아" 반영.**
> ① **돌리기 = 앱 motionPose 그대로** — 예전 세로축 자전(`scale(cosθ,1)`)을 버리고, `js/racketcustom.js` 의
>    네 모션(twist·showcase·flip·prismspin) 자세 값(roll·yaw·pitch·dy·sq)을 같은 식으로 계산합니다.
>    회전 수·길이·이징·회전 중 살짝 작아지는 원근·라켓 가운데 축 회전·자전 앞뒤 밝기까지 앱과 같습니다.
> ② **스매시 = 앱 타임라인** — 젖히기 0.25s → 스윙 0.096s → 히트스톱 0.03s → 정타 0.346s → 폭발 0.52s.
>    정타에 화면 흔들림 · 충격파 링 3겹 · 방사형 빛줄기 14 · 섬광 · 헤드 잔상 · 셔틀콕 꼬리가 함께 터집니다.
> ③ **효과별 임팩트** — 앱 스매시 팔레트 13종을 그대로 옮겨 색·파티클 모양(불티·얼음 조각·번개 줄기·물결·꽃잎)이 다릅니다.
> ④ **오라** — 세 겹 호흡 글로우 + 빛줄기 10 + 빛가루 20, 효과별 전용 오라, 셀레스티얼 마법진·왕관·날개 강화.
> ⑤ **파츠 100% 동기화** — `titanium`(티타늄 그레이) 거트 추가 + PARTS 자동 전수 대조 테스트.
> ⑥ **오류** — 효과 변경 시 다른 파츠 초기화 방지(`WallpaperConfig.applyPart`), 깨진 딥링크로 저장값 덮어쓰기 방지,
>    이중 인코딩·`#` 파라미터 파싱, autoShow 0.9초 뒤 첫 시연·그 뒤 9초.
> ⑦ **검증** — `TestWallpaperConfig` 1,210/1,210 · `TestWallpaperMotion` 71/71 · 웹 2,595/2,595 ·
>    렌더 `downloads/wp-art-v8/` · APK `downloads/shuttlix-wallpaper-v8.apk` (versionCode 120 / 1.139.0).
>
> **bm-v1.128.0 (APK v7, 2026-12-03) — 승우 님 "앱 그대로 넣어줘" · "바탕화면에서도 안 되고,
> 오라·임팩트·셔틀·돌아가는 것도 안 된다" 반영.**
> ① **모든 증상의 공통 원인**: `draw()` 밖(배경 굽기·펜트 준비)에서 예외가 한 번 나면 ticker 가
> 다시 예약되지 않아 **화면이 얼고 그 뒤 터치가 전부 죽었습니다.** ticker 전체를 try/finally 로
> 감싸 어떤 예외에도 다음 프레임을 예약합니다.
> ② **동작을 `WallpaperMotion` 한 파일로** — 바탕화면 서비스와 설정창 미리보기가 같은 코드로
> 스매시·자전·임팩트·셔틀콕을 냅니다(미리보기는 이제 터치도 받습니다).
> ③ **돌리기 = 제자리 세로축 자전**(예전엔 헤드 축 + 음수 이징으로 그립이 크게 휘둘렀습니다).
> ④ **스매시는 화면 폭의 36%까지만** 휘둘러 헤드가 화면 밖으로 나가지 않습니다.
> ⑤ **오라**는 효과가 none 이어도 늘 보이고 효과 색을 따라갑니다. **셔틀콕**은 21dp + 빛무리.
> ⑥ 앱에서 마지막으로 고른 **모션**·**그립 각인**을 그대로 받아 그립니다.
> ⑦ 런처가 터치를 안 넘기는 기기를 위해 **18초에 한 번 스스로 움직입니다**(`autoShow`, 설정에서 끔).
>
> bm-v1.122.0 — 웹앱은 **누른 그 순간(동기)** `intent://wallpaper?c=…` (패키지·스킴·
> `S.browser_fallback_url` 포함)를 `<a href>` 클릭으로 먼저 엽니다. `setTimeout` 안에서 부르면
> 크롬·삼성 인터넷이 사용자 제스처가 없다고 보고 막기 때문입니다. 커스텀 스킴은 화면이 그대로일 때만
> 1.2초 뒤 한 번 더 시도합니다.
>
> bm-v1.125.0 — 승우 님 실기기 제보("눌러도 바탕화면이 안 바뀌어" · "설정창이 안 들어가져") 반영.
> **① `<queries>` 필수** — targetSdk 36 에서 이 블록이 없으면 `resolveActivity` 가 항상 null 이라
> OS 배경화면 선택창을 시도조차 하지 못합니다. 이제 `WallpaperSetupActivity`·
> `WallpaperSettingsActivity` 는 resolveActivity 로 거르지 않고 **직접 열어 보고**
> `CHANGE_LIVE_WALLPAPER → LIVE_WALLPAPER_CHOOSER → SET_WALLPAPER → 앱 안 설정 화면` 순으로 물러납니다.
> **② 설정창 열기** — `res/xml/shuttlix_wallpaper.xml` 의 `android:settingsActivity`(폰 설정 미리보기의
> '설정' 버튼), `shortcuts.xml` 의 `shortcut_wallpaper` 는 `action=MAIN` + 명시적 컴포넌트(삼성 One UI),
> `shuttlix://settings` 필터, `launchMode=singleTop` + `onNewIntent` 새로 고침.
> **③ 창이 뜨자마자 닫히지 않게** — 깨진 저장값은 기본값으로, 화면 생성 예외는 '되살림 화면'으로,
> 미리보기 계산의 무한대·NaN·null 가드, 엣지투엣지 인셋 여백.
> **④ 앱 안(TWA)에서 웹앱은 `intent://` 대신 `shuttlix://` 를 먼저 부릅니다**(자기 패키지 intent 는
> 커스텀 탭이 막습니다). 보내는 JSON 은 `v`·`name`·빈 색을 뺀 압축본입니다.
>
> bm-v1.126.0 — 승우 님 제보("바탕화면 바뀌었다고만 뜨는데 바뀌지도 않아") 반영. **토스트만 띄우고
> 닫히던 막다른 길을 없앴습니다.** 이미 셔틀릭스 라이브 배경화면이 떠 있는 기기(`isAlreadyWallpaper()`
> 참)에서 `choose` 없이 불리면 예전에는 토스트 한 줄 + `finish()` 로 끝나, 잠금 화면에만 걸어 둔
> 기기는 홈 화면을 바꿀 길이 없었습니다. 이제 그 경우에도 **`WallpaperSettingsActivity` 를 바로 열어**
> 방금 저장된 라켓 미리보기와 `홈 화면 · 잠금 화면 적용하기` 버튼을 보여 주고, `choose=1` 에서 OS
> 선택창이 막혀도 토스트로 끝내지 않고 설정 화면으로 물러납니다. APK 는 `versionCode 117` ·
> `versionName 1.126.0` (`shuttlix-wallpaper-v5.apk`).

## 파일

| 파일 | 하는 일 |
| --- | --- |
| `WallpaperMotion.java` | **bm-v1.140.0 — 동작 엔진(바탕화면·설정창 공용 · 앱 motionPose·앱 타임라인)**. 스매시 스윙 · 라켓 돌리기(제자리 세로축 자전 `scale(cosθ,1)`) · 임팩트 파티클 · 충격 링 · 셔틀콕 · 잔상 · 스윙 궤적을 모두 맡습니다. 두 화면이 이 파일 하나만 부르므로 동작이 1:1로 같습니다. 스윙은 화면 폭의 36%까지만 휘두르도록 스스로 줄입니다(헤드가 화면 밖으로 나가지 않게). |
| `ShuttlixWallpaperService.java` | 라이브 배경화면. **bm-v1.143.0(APK v11) — 그리기를 메인 스레드로 되돌렸습니다**(v9 의 `HandlerThread` 가 실기기 검정 화면의 원인). 표면이 준비되면 `visible` 과 무관하게 첫 프레임을 그리고(`requestFirstFrame` → `prime` → `draw` → `unlockCanvasAndPost`, 실패 시 60ms·200ms·600ms·1.5s·3s 재시도), `lockHardwareCanvas` 우선 + `lockCanvas` 폴백, 모든 생명주기 콜백 `try/catch(Throwable)`, 그림이 죽으면 간이 라켓. idle 50ms(20fps) · 모션 16ms · 최소 8ms 대기. 터치는 `onTouchEvent`(DOWN·POINTER_DOWN·UP)와 `onCommand("android.wallpaper.tap")` 및 이름이 tap/longPress 인 런처 명령까지 받습니다. |
| `WallpaperConfig.java` | 웹앱이 넘긴 JSON 한 줄을 읽어 색·바디 비율·터치 동작(`tapAction`)을 정합니다(안드로이드 API 없음 → javac 로 단독 검증 가능). |
| `WallpaperStore.java` | `SharedPreferences`(`shuttlix_wallpaper`) 한 칸에 설정을 **commit() 동기 저장**합니다. |
| `WallpaperSetupActivity.java` | `intent://wallpaper?c=<JSON>&tap=spin&choose=1#Intent;scheme=shuttlix;package=…` 로 **먼저** 불립니다(웹앱이 클릭과 같은 순간에 엽니다 · 커스텀 스킴 `shuttlix://wallpaper?c=…` 은 두 번째 길). 받은 설정을 저장하고 `WallpaperManager.ACTION_CHANGE_LIVE_WALLPAPER` 선택창을 엽니다. `choose=1` 이면 이미 켜져 있어도 홈/잠금 선택창을 다시 엽니다. bm-v1.126.0 — 이미 켜져 있는 기기에서도 토스트만 띄우고 닫지 않고 설정 화면을 엽니다(잠금만 설정한 기기에서 홈 화면을 고를 길). |
| `WallpaperSettingsActivity.java` | bm-v1.128.0 — 미리보기(`RacketPreview`)가 **터치로 스매시·돌리기를 직접 냅니다**(`onTouchEvent` + 스크롤 가로채기 방지, 동작 중 60fps·대기 15fps). `⚡ 스매시 보기`·`🌀 돌리기 보기` 버튼과 '가만히 있어도 움직이기' 칩도 있습니다. bm-v1.117.0 — 앱 안 설정 화면(아이콘 길게 누르기 → `바탕화면 설정`, `shuttlix://settings`). 지금 색 고르기 · 터치 동작 칩 · `홈 화면 · 잠금 화면 적용하기`. 딥링크가 막히는 런처를 위한 확실한 길입니다. bm-v1.125.0 — 창이 뜨자마자 닫히지 않도록 null·예외·무한대 가드와 엣지투엣지 여백, `singleTop` + `onNewIntent` 새로 고침. |
| `res/xml/shuttlix_wallpaper.xml` | 배경화면 정보(설명·썸네일·제작자) + **`android:settingsActivity`**(폰 설정 미리보기의 '설정' 버튼이 이 액티비티를 엽니다). |
| `proguard-rules.pro` | **APK v11** — TWA 프로젝트 `app/proguard-rules.pro` 에 넣는 R8 `-keep` 규칙. 서비스·엔진 콜백·화가·동작·설정 클래스가 앞으로의 R8 설정 변화로 조용히 사라지지 않게 못을 박습니다(빌드에서는 `getDefaultProguardFile('proguard-android.txt')` 와 함께 넘깁니다). |
| `test/TestWallpaperConfig.java` | 설정 파싱 단독 테스트(**1,210건** — 파츠 목록↔팔레트 전수 + `js/racketcustom.js` PARTS 자동 대조 + 참·weave·finish·여백·applyPart). |
| `test/RenderWallpaperArt.java` + `test/shim/android/graphics/` | 안드로이드 없이 **그림을 직접 그려** 파츠 76종이 빈 화면이 아니고 서로 다른지 확인(AWT 대역). |

## TWA 프로젝트에 넣는 순서

1. Java 5개 → `app/src/main/java/<패키지 경로>/`
2. `res/xml/shuttlix_wallpaper.xml` → `app/src/main/res/xml/`
3. `res/values/strings.xml` 에 `wallpaper_description` · `wallpaper_author` 추가
   (+ 아이콘 길게 누르기 단축어를 쓰려면 `shortcut_wallpaper_short` · `shortcut_wallpaper_long`)
4. `AndroidManifest.xml` 에 `android-wallpaper/AndroidManifest.snippet.xml` 내용 추가
   (`<queries>` 3종 · `<uses-feature android:software.live_wallpaper required=false>` · 서비스 · 액티비티 2개)
   — **`<queries>` 를 빼면 Android 11+ 에서 배경화면 선택창이 아예 열리지 않습니다.**
4-1. 아이콘 길게 누르기 단축어는 `res/xml/shortcuts.xml` 에서
   `shortcut_wallpaper` 의 `<intent android:action="android.intent.action.MAIN"` +
   `targetClass=…WallpaperSettingsActivity` 로 두고 **`<categories>` 를 달지 마세요**(삼성 One UI).
5. `./gradlew bundleRelease` → `jarsigner`(업로드 키) → `bundletool validate`
   테스트 APK는 `apksigner` 로 같은 키에 서명

빌드가 메모리 제한에 걸리면 `--no-daemon --max-workers=1` 과
`-Dorg.gradle.jvmargs="-Xmx1024m -XX:MaxMetaspaceSize=320m"` 로 낮춰 돌립니다.

## 웹앱과의 약속(JSON 키)

```
v(=2) · body · name · frame · frameColor · string · stringColor ·
grip · gripColor · gripColor2 · stencil · stencilColor · charm · charmColor ·
effect · effectColor · tapAction · motion · initial · autoShow
```

`motion` 은 앱 3D 라켓에서 마지막으로 재생한 모션(`twist`·`showcase`·`flip`·`prismspin`)으로,
돌리기의 회전 수·속도를 그대로 정합니다. `initial` 은 ✍️ 그립 이니셜 각인(최대 6자),
`autoShow` 는 '가만히 있어도 움직이기'(기본 1)입니다.

`tapAction` 은 `smash` · `spin` · `both` 셋뿐입니다(모르는 값은 `smash`).
색은 `#rrggbb` 또는 `#aarrggbb`. 앱은 색이 비어 있거나 깨져도 파츠 이름으로 기본 팔레트를 찾아
그리므로(프레임 15 · 거트 13 · 그립 18 · 스텐실 7 · 효과 17종) 웹앱이 새 파츠를 넣어도
배경화면이 검게 깨지지 않습니다.

## 검증

```
javac -encoding UTF-8 -d out WallpaperConfig.java WallpaperArt.java WallpaperMotion.java \
      test/shim/android/graphics/*.java test/TestWallpaperConfig.java test/TestWallpaperMotion.java
java -cp out TestWallpaperConfig     # 1,210/1,210 통과 (PARTS 자동 대조 포함)
java -cp out TestWallpaperMotion     # 84/84 통과 — 앱 타임라인·앱 모션·임팩트·셔틀콕·픽셀·발열(셰이더 0개)

# 배경화면 서비스 — 엔진 생명주기를 JVM 에서 실제로 돌려 첫 프레임 게시를 셉니다 (APK v11)
javac -encoding UTF-8 -d out WallpaperConfig.java WallpaperArt.java WallpaperMotion.java \
      WallpaperStore.java ShuttlixWallpaperService.java \
      $(find test/shim -name '*.java') test/TestWallpaperService.java
java -Djava.awt.headless=true -cp out TestWallpaperService   # 24/24 통과

# 그림 확인(안드로이드 불필요) — 파츠 77종 + 동작·오라 프레임을 downloads/wp-art-v9/ 에 저장
javac -encoding UTF-8 -d out WallpaperConfig.java WallpaperArt.java WallpaperMotion.java \
      test/shim/android/graphics/*.java test/RenderWallpaperArt.java test/RenderWallpaperMotion.java
java -Djava.awt.headless=true -cp out RenderWallpaperArt downloads/wp-art-v9
java -Djava.awt.headless=true -cp out RenderWallpaperMotion downloads/wp-art-v10
```

APK 를 만든 뒤에는 안에 실제로 들어갔는지 확인합니다.

```
apksigner verify --print-certs out.apk
aapt2 dump badging out.apk | head -3                     # versionCode / versionName
aapt2 dump xmltree --file AndroidManifest.xml out.apk | grep -E "Wallpaper(Service|Setup|Settings)"
```
