# 본당의 날 출석체크 (ParishDay)

본당 행사(본당의 날, 1년) 이벤트 프로그램 참여를 **신자 이름표 바코드**와 **프로그램별 QR**로 출석체크하고,
점수 합산 순위(개인·구역)·프로그램별 인원·모든 프로그램을 다 돈 사람 경품 추첨까지 보여 주는 웹앱.

## 폴더 지도
| 폴더 | 내용 |
|---|---|
| `web/` | 화면(정적 웹앱, GitHub Pages로 배포). `index.html` → `app.js`(화면) · `fbapi.js`(Firebase 저장·조회) · `logic.js`(순위·통계 계산, 체험 모드) · `demo.js`(체험 데이터) · `config.js`(Firebase 연결값) · `vendor/`(Firebase·QR·바코드·엑셀 라이브러리) |
| `firebase/` | `firestore.rules`(보안 규칙: 행사 코드·관리자 비밀번호·본인 확인·중복 방지) · `firebase.json`(배포·시험 서버 설정) |
| `tests/` | `e2e-firebase.js`(시험 서버에서 기능·보안 21개 확인) · `load-test.mjs`(동시 접속 부하 시험) |
| `docs/` | 설치·운영 방법 |

## 동작
- 저장: Google Firebase Firestore **무료(Spark) 요금제**. 결제 계정 연결 없음. 서버 프로그램 없이 보안 규칙이 권한을 검사.
- 출석 기록은 64개 묶음 문서에 나눠 저장해 수백 명이 동시에 찍어도 막히지 않음. 휴대폰 신호가 끊기면 폰에 보관했다가 자동 전송.
- 화면 주소 뒤 `#/scan` 봉사자 찍기 · `#/me?p=토큰` 참여자 본인 QR · `#/board` 현황판(실시간) · `#/tv` 큰 화면 · `#/admin` 관리자 · `#/print/qr` · `#/print/tags` · `#/setup` 처음 설정(한 번만).
- 봉사자·현황판은 **행사 코드**(6자리), 관리자 기능·추첨은 **관리자 비밀번호**. 참여자는 프로그램 QR + 개인번호·이름이 명단과 맞아야 출석(이름은 해시로만 비교, 공개 안 됨).
- 같은 사람·같은 프로그램은 1번만 기록(규칙이 막음). 점수를 바꾸면 이미 한 출석도 새 점수로 다시 계산.
- `config.js`의 `firebase`가 `null`이면 체험 모드(예시 120명·프로그램 20개, 브라우저에만 저장).

## 무료 한도 (Firestore Spark, 하루 기준)
쓰기 20,000 · 읽기 50,000 · 저장 1GiB. 출석 1건 = 쓰기 1 + 읽기 약 3~7, 켜 둔 현황판·TV 1대당 출석 1건마다 읽기 1.
현황판·TV 3대를 켜 두면 하루 출석 약 6,000건까지 무료. 700명×20개 = 1년 14,000건이라 1년 내내 한도 안.
넘으면 그날(태평양 시간 자정 = 한국 오후 5시)까지만 멈추고 돈은 나가지 않음.

## 시험 방법
```
cd firebase && npx firebase-tools@14 emulators:start --only firestore,auth --project demo-parish
# 다른 창: web 폴더를 http 서버로 열고 config.js를 시험 서버용으로 바꾼 뒤
node tests/e2e-firebase.js           # 기능·보안
node tests/load-test.mjs 700 12      # 700명 동시 출석
```
