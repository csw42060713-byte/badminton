# 📱 셔틀릭스 폰 바탕화면(안드로이드 라이브 배경화면) — 네이티브 소스

앱(`.aab`/`.apk`)을 다시 만들 때 이 폴더의 파일을 TWA(Bubblewrap) 프로젝트에 그대로 넣으면 됩니다.
웹앱 쪽은 `js/wallpaper.js` + `js/racketcustom.js` 의 `data-rk-wallpaper` · `data-rk-tap` ·
`data-rk-wallpaper-choose` 가 담당합니다.

> bm-v1.122.0 — 웹앱은 **누른 그 순간(동기)** `intent://wallpaper?c=…` (패키지·스킴·
> `S.browser_fallback_url` 포함)를 `<a href>` 클릭으로 먼저 엽니다. `setTimeout` 안에서 부르면
> 크롬·삼성 인터넷이 사용자 제스처가 없다고 보고 막기 때문입니다. 커스텀 스킴은 화면이 그대로일 때만
> 1.2초 뒤 한 번 더 시도합니다.

## 파일

| 파일 | 하는 일 |
| --- | --- |
| `ShuttlixWallpaperService.java` | 라이브 배경화면. 어두운 스튜디오 위에 커스텀 라켓이 떠 있고, 터치하면 고른 동작(스매시 스윙 / 라켓 돌리기)이 60fps(16ms 루프)로 나갑니다. 터치는 `onTouchEvent` 와 `onCommand("android.wallpaper.tap")` 두 길로 받습니다. |
| `WallpaperConfig.java` | 웹앱이 넘긴 JSON 한 줄을 읽어 색·바디 비율·터치 동작(`tapAction`)을 정합니다(안드로이드 API 없음 → javac 로 단독 검증 가능). |
| `WallpaperStore.java` | `SharedPreferences`(`shuttlix_wallpaper`) 한 칸에 설정을 **commit() 동기 저장**합니다. |
| `WallpaperSetupActivity.java` | `intent://wallpaper?c=<JSON>&tap=spin&choose=1#Intent;scheme=shuttlix;package=…` 로 **먼저** 불립니다(웹앱이 클릭과 같은 순간에 엽니다 · 커스텀 스킴 `shuttlix://wallpaper?c=…` 은 두 번째 길). 받은 설정을 저장하고 `WallpaperManager.ACTION_CHANGE_LIVE_WALLPAPER` 선택창을 엽니다. `choose=1` 이면 이미 켜져 있어도 홈/잠금 선택창을 다시 엽니다. |
| `WallpaperSettingsActivity.java` | bm-v1.117.0 — 앱 안 설정 화면(아이콘 길게 누르기 → `바탕화면 설정`). 지금 색 3동그라미 · 터치 동작 칩 · `홈 화면 · 잠금 화면 다시 고르기`. 딥링크가 막히는 런처를 위한 확실한 길입니다. |
| `res/xml/shuttlix_wallpaper.xml` | 배경화면 정보(설명·썸네일·제작자). |
| `test/TestWallpaperConfig.java` | 설정 파싱 단독 테스트(66건). |

## TWA 프로젝트에 넣는 순서

1. Java 5개 → `app/src/main/java/<패키지 경로>/`
2. `res/xml/shuttlix_wallpaper.xml` → `app/src/main/res/xml/`
3. `res/values/strings.xml` 에 `wallpaper_description` · `wallpaper_author` 추가
   (+ 아이콘 길게 누르기 단축어를 쓰려면 `shortcut_wallpaper_short` · `shortcut_wallpaper_long`)
4. `AndroidManifest.xml` 에 `android-wallpaper/AndroidManifest.snippet.xml` 내용 추가
   (`<uses-feature android:software.live_wallpaper required=false>` · 서비스 · 액티비티 2개)
5. `./gradlew bundleRelease` → `jarsigner`(업로드 키) → `bundletool validate`
   테스트 APK는 `apksigner` 로 같은 키에 서명

빌드가 메모리 제한에 걸리면 `--no-daemon --max-workers=1` 과
`-Dorg.gradle.jvmargs="-Xmx1024m -XX:MaxMetaspaceSize=320m"` 로 낮춰 돌립니다.

## 웹앱과의 약속(JSON 키)

```
v(=2) · body · name · frame · frameColor · string · stringColor ·
grip · gripColor · gripColor2 · stencil · stencilColor · effect · effectColor · tapAction
```

`tapAction` 은 `smash` · `spin` · `both` 셋뿐입니다(모르는 값은 `smash`).
색은 `#rrggbb` 또는 `#aarrggbb`. 앱은 색이 비어 있거나 깨져도 파츠 이름으로 기본 팔레트를 찾아
그리므로(프레임 15 · 거트 13 · 그립 18 · 스텐실 7 · 효과 17종) 웹앱이 새 파츠를 넣어도
배경화면이 검게 깨지지 않습니다.

## 검증

```
javac -encoding UTF-8 -d out WallpaperConfig.java test/TestWallpaperConfig.java
java -cp out TestWallpaperConfig     # 66/66 통과
```

APK 를 만든 뒤에는 안에 실제로 들어갔는지 확인합니다.

```
apksigner verify --print-certs out.apk
aapt2 dump badging out.apk | head -3                     # versionCode / versionName
aapt2 dump xmltree --file AndroidManifest.xml out.apk | grep -E "Wallpaper(Service|Setup|Settings)"
```
