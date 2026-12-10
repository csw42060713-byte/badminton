# 📱 셔틀릭스 폰 바탕화면(안드로이드 라이브 배경화면) — 네이티브 소스

앱(`.aab`/`.apk`)을 다시 만들 때 이 폴더의 파일을 TWA(Bubblewrap) 프로젝트에 그대로 넣으면 됩니다.
웹앱 쪽은 `js/wallpaper.js` + `js/racketcustom.js` 의 `data-rk-wallpaper` · `data-rk-tap` ·
`data-rk-wallpaper-choose` 가 담당합니다.

> **bm-v1.167.0 · 2026-12-10 — 각오 배경 제거**
> 세로 사자성어 각오 배경(`bg`)·매일 할 운동(`daily`)을 웹과 함께 걷어냈습니다.
> · `WallpaperConfig`: `bg`·`daily` 필드, `bgOf`·`presetHan`·`presetKo`·`dailyOf`, `toJson` 의 두 키 제거.
>   예전 웹·예전 APK 가 그 키를 보내도 `flat()` 이 모르는 키로 조용히 건너뜁니다.
> · `WallpaperArt`: `drawPoster`·`hasPoster` 제거 — 바탕화면은 3D 라켓과 코트만 그립니다.
> · 호출 두 곳(`ShuttlixWallpaperService`·`WallpaperSettingsActivity`)의 `art.drawPoster(...)` 도 제거.
> · 검증: `TestPosterConfig` 9/9(제거·옛 키 무시·왕복), `TestWallpaperConfig` 1,012/1,012,
>   `TestWallpaperMotion` 47/47, `TestWallpaperRenderGuard` 53/53.

> **APK v13 · 2026-12-07 — 검은 화면 원인 진단 + '무조건 그리기' (versionCode 125 / 1.151.0)**
> 승우 님 재설치(v7, versionCode 119) 후에도 **"설치는 됐는데 검은 화면·로딩만 뜸"**.
> **v12 의 "v7 은 실기기에서 정상" 은 사실이 아니었습니다** — 12-04 에 승우 님이 보낸 화면 녹화
> (`attachments/2026-12-04/*.mp4`, 1080×2340)를 프레임으로 뽑아 보니 **v7·v8·v9·v10·v11·v12 가 모두
> 똑같이 검정**이었습니다. 삼성 라이브 배경화면 상세 화면은 검정 + 4점 로딩 인디케이터에서 멈추고,
> 적용한 홈 화면도 검정이었습니다.
>
> **① 진짜 원인 — '한 장도 게시되지 않아도 아무도 몰랐다'**
> 여섯 벌은 그리는 방식이 서로 달랐는데 결과가 같았습니다. 공통점은 **첫 프레임의 전제조건**과
> **조용한 예외 삼키기**였습니다.
> · `ticker` 가 `if (visible)` 안에서만 그렸습니다. `visible` 은 `onVisibilityChanged` 에서만 true —
>   프리뷰/일부 OS 에서 이 콜백이 오지 않으면 **예외 없이 0프레임**(검정 + 로딩 점)입니다.
> · `draw()` 가 `w<=0 || h<=0` 이면 **조용히 return** — w·h 는 `onSurfaceChanged` 에서만 채워집니다.
> · `lockHardwareCanvas()` 를 먼저 잡았습니다. 벽지 서피스의 하드웨어 캔버스는 기기·드라이버에 따라
>   '성공한 것처럼 보이지만 합성되지 않는' 경우가 있습니다.
> · 위 실패가 전부 `catch (Throwable ignored)` 로 덮여 **로그도 화면도 남기지 않았습니다.**
>   → 그래서 매번 같은 처방(스레드·콜back·첫 프레임 사다리)이 같은 결과로 끝났습니다.
>
> **② v13 이 바꾼 것 — 전제조건 제거 + 자기 확인**
> · **가시성 게이트 제거** — 표면만 있으면 그립니다(안 보이면 4fps, 보이면 16/50ms). 가시성은 '속도'만 정합니다.
> · **크기 3단계** — `onSurfaceChanged` → `getSurfaceFrame()` → **`Canvas.getWidth/getHeight()`**.
> · **소프트웨어 캔버스 우선** — `lockCanvas()` 먼저, 실패할 때만 `lockHardwareCanvas()`.
> · **첫 프레임 watchdog** — 표면이 잡힌 뒤 1.2초 안에 게시 0장이면 화면에 상태를 직접 그립니다.
> · **예외를 절대 삼키지 않음** — 그 프레임에 노란 글씨로 `[단계] 클래스: 메시지` + 스택 3줄 +
>   `화면 1080x2340 · 보임=… · 시도 n · 게시 n · 잠금실패 n · 그리기실패 n` 을 그려 게시합니다.
>   진단 글씨는 8초 뒤 사라지고, 정상 프레임 3장이면 자동 소거 / watchdog 에서 회복하면 아래쪽 띠만 남깁니다.
> · **엔진 생성 실패까지 표시** — `onCreateEngine` 이 터지면 진단만 그리는 엔진으로 대체합니다.
> · 판단·기록은 `WallpaperRenderGuard`(안드로이드 API 0개 → PC javac 시험), 글씨는 `WallpaperDiag`.
>
> **③ 검증** — `TestWallpaperConfig` **942/942** · `TestWallpaperMotion` **47/47** ·
> `TestWallpaperRenderGuard` **53/53**(콜백 순서 11가지: 가시성 없음·surfaceChanged 없음·캔버스 실패·watchdog·회복).
> 진단 화면 PC 렌더 `downloads/wp-art-v13/diag-01~03`. APK `apksigner verify`(CN=Shuttlix · `EB:05:FE…F0`),
> `aapt2` versionCode **125** / 1.151.0, `dexdump` 로 진단 문자열·`onSurfaceRedrawNeeded` 포함 확인.
> APK: `downloads/shuttlix-wallpaper-v13.apk` (2,836,862바이트 · md5 `691c47f602658a4ad7b4d2957b2dbc6f`).
> **실기기 확인은 아직입니다** — 검정이면 이제 노란 진단 글씨가 뜨므로, 그 화면 캡처 한 장이면 원인을 알 수 있습니다.

> **APK v12 · 2026-12-05 — v7 기준 원인 규명 및 복구 (versionCode 124 / 1.142.0)**
> 승우 님: v7 은 실기기에서 정상, **v8~v11 은 모두 실기기에서 검정**("지금 몇번째야…").
> v8~v11 소스를 고쳐 쓰지 않고, **v7(`e16b9b6`)의 서비스·설정창·설치창을 원본 그대로 되돌린 뒤**
> 화면 계산만 새로 얹었습니다.
>
> **① 왜 v8~v11 이 안 됐나 (코드·APK 대조로 확인한 것)**
> · `AndroidManifest.xml`·`res/xml/shuttlix_wallpaper.xml`·리소스 테이블은 **v7 과 완전히 동일**했습니다
>   (`aapt2 dump` diff — versionCode/versionName 두 줄 말고 차이 0). 매니페스트·`<queries>`·R8 누락 문제가 아닙니다.
> · v12 APK 의 `classes.dex` 클래스 구성은 **v7 과 같은 모양**입니다(`ShuttlixWallpaperService$a`·`$b`·`$b$a`·`$b$b` + 난독화된 그림 클래스).
> · v7 과 v8~v11 의 결정적 차이는 **프레임을 그리는 자리**였습니다.
>   ㉠ v9·v10 은 메인 Looper 가 아닌 **전용 `HandlerThread`** 에서 `lockCanvas`/`unlockCanvasAndPost` 를 했습니다 → 화면이 게시되지 않음.
>   ㉡ v10·v11 은 **`onSurfaceCreated`·`onSurfaceRedrawNeeded` 안에서 곧바로 한 장을 게시**했습니다. 표면이 아직
>      프레임워크에서 구성 중인 시점이라 그 버퍼가 버려질 수 있는데, v11 의 "첫 프레임 사다리"는 `unlockCanvasAndPost`
>      가 예외 없이 끝나면 **성공으로 보고 재시도를 멈춥니다**. 미리보기에서는 `visible` 이 false 라 이후 프레임도
>      예약되지 않아 → **삼성 선택창 로딩 점 + 홈 화면 검정**이 그대로 남습니다.
>   ㉢ v7 은 `onSurfaceChanged` 로 실제 표면 크기를 받은 뒤, `visible` 일 때만 메인 스레드에서 그립니다. v12 는 이 순서입니다.
>
> **② v12 에서 바뀐 것 (v7 대비)**
> · **스피드 윙 스텐실**(bm-v1.142.0) — 헤드 양옆으로 뻗는 두 깃. 앱 미니 라켓과 같은 `WING_FEATHERS` 좌표를 쓰고,
>   `Path` 두 장 + 선 두 개뿐이라 셰이더·비트맵을 만들지 않습니다. 날개 끝까지 잘리지 않게 `halfWidth()` 에 포함.
> · **돌리기 = 앱과 같은 화면 안 회전(roll)** — v7 의 세로축 자전(`scale(cosθ,1)`)을 버리고
>   `js/racketcustom.js` 의 `motionPose`(twist·showcase·flip·prismspin·flare)를 그대로 옮겼습니다(회전 수·길이·스냅 가속·
>   착지 반동 동일). 길이도 앱 `MOTION_MS`(1.7·1.8·2.0·2.1초)와 같습니다. 회전 중에는 90°·270° 에서만 28% 작아져
>   헤드가 화면을 벗어나지 않고, 0°·180°·360° 에서는 정확히 원래 크기로 돌아옵니다. 회전 잔상(라켓 여러 자루)은
>   앱과 같이 **그리지 않습니다**.
> · **회전 광택도 셰이더 0개** — 예전 `drawSpinGlow` 는 프레임마다 `RadialGradient` 를 새로 만들었습니다. 이제 옅은 원 세 겹.
> · **가만히 있을 때 20fps(50ms)** — 루프 구조는 v7 그대로, 동작 중에만 60fps. (v8 발열 제보 대응)
> · **단계별 try/catch** — `onCreate`·`onDestroy`·`onVisibilityChanged`·`onSurfaceChanged/Destroyed`·`onTouchEvent`·
>   `onCommand`·`onOffsetsChanged`. 성공 경로의 호출 순서는 v7 과 같습니다.
>
> **③ 검증** — `TestWallpaperConfig` **928/928** · `TestWallpaperMotion` **45/45** · 렌더 시트 `downloads/wp-art-v12/`
> (`RenderWallpaperArt` 77파츠·빈 파츠 0, `RenderWallpaperMotion` 5장). APK 매니페스트는 v7 과 versionCode/Name 외 동일,
> `apksigner verify` 통과(CN=Shuttlix · SHA-256 `EB:05:FE…F0`), `dexdump` 로 `HandlerThread` 0회·`onSurfaceCreated` 0회·
> `lockHardwareCanvas` 1회를 확인했습니다.
> APK: `downloads/shuttlix-wallpaper-v12.apk` (versionCode **124** / 1.142.0).
> **실기기 확인은 아직입니다** — 설치 후 ① 배경화면 선택창 미리보기 ② `배경화면 설정` ③ 홈 화면을 봐 주세요.

> **bm-v1.133.0 로 웹 연동을 함께 배포** — 이 폴더의 v7 소스(모션·각인 전달, `WallpaperMotion` 동작 엔진,
> 프레임 루프 try/finally)는 웹앱 `bm-v1.133.0` 에 함께 올라갔습니다. APK 자체는 아래 v7(versionName 1.128.0)을
> 그대로 씁니다 — 다시 빌드하지 않았습니다.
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
| `WallpaperMotion.java` | **bm-v1.144.0(APK v12) — 동작 엔진(바탕화면·설정창 공용)**. 스매시 스윙 · 라켓 돌리기(**앱 motionPose 그대로 — 화면 안 roll 회전 + 원근**) · 임팩트 파티클 · 충격 링 · 셔틀콕 · 잔상 · 스윙 궤적을 모두 맡습니다. 두 화면이 이 파일 하나만 부르므로 동작이 1:1로 같습니다. 스윙은 화면 폭의 36%까지만 휘두르도록 스스로 줄입니다(헤드가 화면 밖으로 나가지 않게). |
| `ShuttlixWallpaperService.java` | 라이브 배경화면. 어두운 스튜디오 위에 커스텀 라켓이 떠 있고, 터치하면 고른 동작(스매시 / 라켓 돌리기 / 번갈아)이 60fps(16ms 루프)로 나갑니다. 터치는 `onTouchEvent`(DOWN·POINTER_DOWN·UP)와 `onCommand("android.wallpaper.tap")` 및 이름이 tap/longPress 인 런처 명령까지 받습니다. **bm-v1.128.0 — ticker 전체를 try/catch/finally 로 감싸 어떤 예외에도 프레임 루프가 멈추지 않습니다**(예전에는 펜트·배경 준비에서 한 번 실패하면 화면이 얼고 터치가 죽은 것처럼 보였습니다). 가만히 있어도 18초에 한 번 스매시/돌리기를 해 봅니다(`autoShow`). |
| `WallpaperConfig.java` | 웹앱이 넘긴 JSON 한 줄을 읽어 색·바디 비율·터치 동작(`tapAction`)을 정합니다(안드로이드 API 없음 → javac 로 단독 검증 가능). |
| `WallpaperStore.java` | `SharedPreferences`(`shuttlix_wallpaper`) 한 칸에 설정을 **commit() 동기 저장**합니다. |
| `WallpaperSetupActivity.java` | `intent://wallpaper?c=<JSON>&tap=spin&choose=1#Intent;scheme=shuttlix;package=…` 로 **먼저** 불립니다(웹앱이 클릭과 같은 순간에 엽니다 · 커스텀 스킴 `shuttlix://wallpaper?c=…` 은 두 번째 길). 받은 설정을 저장하고 `WallpaperManager.ACTION_CHANGE_LIVE_WALLPAPER` 선택창을 엽니다. `choose=1` 이면 이미 켜져 있어도 홈/잠금 선택창을 다시 엽니다. bm-v1.126.0 — 이미 켜져 있는 기기에서도 토스트만 띄우고 닫지 않고 설정 화면을 엽니다(잠금만 설정한 기기에서 홈 화면을 고를 길). |
| `WallpaperSettingsActivity.java` | bm-v1.128.0 — 미리보기(`RacketPreview`)가 **터치로 스매시·돌리기를 직접 냅니다**(`onTouchEvent` + 스크롤 가로채기 방지, 동작 중 60fps·대기 15fps). `⚡ 스매시 보기`·`🌀 돌리기 보기` 버튼과 '가만히 있어도 움직이기' 칩도 있습니다. bm-v1.117.0 — 앱 안 설정 화면(아이콘 길게 누르기 → `바탕화면 설정`, `shuttlix://settings`). 지금 색 고르기 · 터치 동작 칩 · `홈 화면 · 잠금 화면 적용하기`. 딥링크가 막히는 런처를 위한 확실한 길입니다. bm-v1.125.0 — 창이 뜨자마자 닫히지 않도록 null·예외·무한대 가드와 엣지투엣지 여백, `singleTop` + `onNewIntent` 새로 고침. |
| `res/xml/shuttlix_wallpaper.xml` | 배경화면 정보(설명·썸네일·제작자) + **`android:settingsActivity`**(폰 설정 미리보기의 '설정' 버튼이 이 액티비티를 엽니다). |
| `WallpaperRenderGuard.java` | **APK v13 — 렌더 감시자(안드로이드 API 0개)**. 표면 준비·크기·게시 수·잠금 실패·예외를 세고, 1.2초 안에 게시가 0장이면 watchdog 을 켭니다. '가시성 콜백이 오지 않아도 그릴 수 있는가'를 서비스가 아니라 이 클래스가 판단하므로 PC 에서 그대로 시험됩니다. |
| `WallpaperDiag.java` | **APK v13 — 진단 화면 화가**. 어두운 배경 + 노란 제목 + 흰 본문(스택 3줄·상태 한 줄). 서비스·엔진 생성 실패·PC 렌더 시험이 모두 이 한 곳을 씁니다. |
| `test/TestWallpaperConfig.java` | 설정 파싱 단독 테스트(**897건** — 파츠 목록↔팔레트 전수 + 참·weave·finish·여백). |
| `test/TestWallpaperRenderGuard.java` | **APK v13 — 감시자 단독 시험(53건)**. 가시성 없음·surfaceChanged 없음·캔버스 크기 채택·잠금 실패·watchdog·회복 등 11가지 콜백 순서. |
| `test/RenderWallpaperDiag.java` | **APK v13 — 진단 화면을 PNG 로**(`downloads/wp-art-v13/diag-0*.png`). |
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

`motion` 은 앱 3D 라켓에서 마지막으로 재생한 모션(`twist`·`showcase`·`flip`·`prismspin`·`flare`)으로,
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
java -cp out TestWallpaperConfig     # 942/942 통과 (스피드 윙·번개 태그 포함)
java -cp out TestWallpaperRenderGuard # 53/53 통과 (v13 감시자 — 콜백 순서 11가지)
java -cp out TestWallpaperMotion     # 45/45 통과 — 스매시·앱 roll 자전·임팩트·셔틀콕·픽셀

# 그림 확인(안드로이드 불필요) — 파츠 77종 + 동작 프레임을 downloads/wp-art-v12/ 에 저장
javac -encoding UTF-8 -d out WallpaperConfig.java WallpaperArt.java WallpaperMotion.java \
      test/shim/android/graphics/*.java test/RenderWallpaperArt.java test/RenderWallpaperMotion.java
java -Djava.awt.headless=true -cp out RenderWallpaperArt downloads/wp-art-v12
java -Djava.awt.headless=true -cp out RenderWallpaperMotion downloads/wp-art-v12
# v13 진단 화면 (렌더 예외 · watchdog · 회복 띠)
java -Djava.awt.headless=true -cp out RenderWallpaperDiag downloads/wp-art-v13
```

APK 를 만든 뒤에는 안에 실제로 들어갔는지 확인합니다.

```
apksigner verify --print-certs out.apk
aapt2 dump badging out.apk | head -3                     # versionCode / versionName
aapt2 dump xmltree --file AndroidManifest.xml out.apk | grep -E "Wallpaper(Service|Setup|Settings)"
```
