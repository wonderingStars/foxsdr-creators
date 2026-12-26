# Broken Antenna OBS 패키지

방송용 화면, 오버레이, 장면 전환, 배너가 들어 있습니다.
Google Chrome에서 확인했습니다. OBS 안에서는 **확인하지 못했습니다**.

**배경의 비행기와 레이더는 장식입니다. 실제 항공 데이터가 아닙니다.**

먼저 ZIP 전체를 풀어 주세요. 모든 파일을 한 폴더에 함께 두어야 합니다.

아래의 OBS 항목 이름(Local file, Width 등)은 영어 OBS 기준입니다.
한국어 OBS에서는 같은 항목이 한국어로 표시됩니다.

## 파일

| 파일 | 용도 |
|---|---|
| `starting-soon.html` | 전체 화면: "Starting soon" (곧 시작합니다). 움직입니다. |
| `be-right-back.html` | 전체 화면: "Be right back" (잠시 후 돌아옵니다). 움직입니다. |
| `stream-ending.html` | 전체 화면: "Thanks for watching" (시청해 주셔서 감사합니다). 움직입니다. |
| `background.html` | 제목이 없는 움직이는 배경. 채널 이름만 나옵니다. 다른 소스를 위에 올려 쓰세요. |
| `overlay-bar.html` | 화면 아래쪽의 바. 바 위쪽은 투명합니다. |
| `overlay-corner.html` | 화면 구석에 놓는 작은 로고 배지. |
| `overlay-lower-third.html` | 왼쪽 아래의 제목 띠 ("LIVE ATC"). |
| `overlay-ticker.html` | 화면 아래쪽에서 흐르는 글자. |
| `overlay-frame.html` | 화면 둘레의 얇은 청록색 테두리. |
| `png/` | 위 페이지들의 정지 이미지. 오버레이 이미지는 투명합니다. |
| `transition/stinger.webm` | 장면 전환 영상 (로고가 나오는 청록색 와이프), 1.2초. |
| `banners/broken-antenna-banner-transparent-1920x480.png` | 흰색 글자 배너. 어두운 화면용. |
| `banners/broken-antenna-banner-transparent-dark-text-1920x480.png` | 어두운 글자 배너. 밝은 화면용. |
| `banners/broken-antenna-logo-circle-1024.png` | 원형 채널 이미지. |
| `config.js` | 모든 문구와 설정. 이 파일을 고치면 됩니다. |
| `app.js`, `core.js`, `backdrop.js`, `shapes.js`, `style.css` | 페이지가 동작하는 데 필요한 파일. 고치지 마세요. |
| `assets/` | 글꼴, 글꼴 라이선스, 로고 이미지. |
| `README.md` | 영어 설명서. |

## OBS에서 페이지 보여 주기 (움직이는 화면)

1. 소스 목록에서 브라우저(Browser) 소스를 추가합니다.
2. **Local file** 항목을 켜고 `.html` 파일을 고릅니다.
3. **Width**를 `1920`, **Height**를 `1080`으로 설정합니다.

오버레이는 투명합니다. 라디오나 지도 소스보다 위에 놓으세요.

아래쪽 바, 흐르는 글자, 아래쪽 구석의 배지는 같은 자리를 씁니다. 아래쪽에는 한 번에 하나만 쓰세요.

## 정지 이미지 보여 주기

이미지(Image) 소스를 추가하고 `png/` 폴더의 파일을 고릅니다. 정지 이미지는 움직이지 않습니다.
정지 이미지의 문구는 처음 그대로입니다. `config.js`를 고치면 `.html` 페이지만 바뀝니다.

## 장면 전환 쓰기

1. **Scene Transitions** 패널에서 **+** 버튼(Add Configurable Transition)을 누르고 **Stinger**를 고릅니다.
2. 이름을 정합니다.
3. **Video File**에서 `transition/stinger.webm`을 고릅니다.
4. **Transition Point Type**을 **Time**으로 설정합니다.
5. **Transition Point**를 `600`(밀리초)으로 설정합니다.

이 이름들은 OBS 프로그램 파일에서 가져온 것입니다. OBS 버전에 따라 조금 다르게 보일 수 있습니다.

## 문구 바꾸기

1. 메모장으로 `config.js`를 엽니다.
2. 따옴표 `" "` 안의 글자만 바꿉니다. 쉼표는 그대로 두세요.
3. 파일을 저장합니다.
4. OBS에서 브라우저 소스를 새로 고칩니다 (또는 OBS를 껐다 켭니다).

한국어로 써도 됩니다. 파일은 **UTF-8**로 저장하세요.
긴 제목은 자동으로 작아져서 화면에 맞습니다.
고친 뒤 페이지에 아무것도 안 보이면, 따옴표나 쉼표가 빠졌을 가능성이 큽니다.

자주 쓰는 설정:

- `barText`: 아래쪽 바 가운데의 글자. 예: 주파수.
- `cornerPosition`: `top-left`(왼쪽 위), `top-right`(오른쪽 위), `bottom-left`(왼쪽 아래), `bottom-right`(오른쪽 아래).
- `cornerBacking`: `true` 또는 `false` (배지 뒤의 어두운 바탕).
- `lowerThird.hideAfterSeconds`: `0`이면 제목 띠가 계속 보입니다.
- `ticker.messages`, `ticker.pixelsPerSecond`: 흐르는 글자와 그 속도.

## 크레딧

- 글꼴: **Nunito**, SIL Open Font License. `assets/OFL-Nunito.txt`를 보세요.
- **FoxSDR** (foxsdr.com)로 수신.
