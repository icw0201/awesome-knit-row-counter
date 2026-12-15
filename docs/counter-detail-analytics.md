# 카운터 상세 체류 시간 측정

별도 서버·DB 없이 Firebase 무료 플랜(Spark)과 Google Analytics(GA4)로 집계한다. 이 변경에는 광고 표시나 광고 끄기 UI가 포함되지 않는다.

## 무엇을 측정하나

- `CounterDetail`에 실제 카운터가 있고, 화면에 포커스가 있으며, 앱이 `active`인 시간만 더한다. Android에서 알림창 등으로 창 포커스를 잃은 시간도 제외된다. 터치가 없어도 이 조건을 충족하면 포함된다.
- 앱은 `counter_detail_dwell` 이벤트에 구간 길이 `duration_ms`(정수, 밀리초)와 해당 구간의 `ad_status`만 직접 넣는다. 프로젝트/카운터 이름·ID·단수·음성 명령은 보내지 않는다.
- 매 1분 및 화면 이탈·앱 비활성화 때 남은 시간을 기록한다. 강제 종료 등으로 마지막 미기록 구간이 누락될 수 있다. GA4 보고서에 표시되는 날짜는 이벤트가 기록된 시점 기준이다.
- 현재 상태는 `not_launched`(광고 출시 전)이다. 추후 실제 광고 설정과 연결하면 `enabled`/`disabled`(광고 켬/끔)로 기록하고 변경 시점에 구간을 나눈다. 출시 전 수치는 광고 켬 시간으로 합산하지 않는다.
- **체류 시간은 화면이 열려 있던 시간이지 광고 노출 횟수나 시청 시간이 아니다.** 이벤트 수 역시 1분 단위 구간 수이므로 방문 수로 해석하지 않는다.

## Firebase 연결과 앱 빌드

1. [Firebase 콘솔](https://console.firebase.google.com/)에서 프로젝트를 만들거나 기존 프로젝트를 선택하고 Google Analytics를 연결한다. Spark로 시작해도 된다. Android/iOS를 같은 프로젝트에 등록하면 하나의 GA4 속성에서 합산하거나 플랫폼으로 나눠 볼 수 있다.
2. Android 앱을 `com.simpleknitcounter`로 등록하고 `google-services.json`을 `android/app/`에 둔다.
3. iOS는 Xcode에서 **실제로 빌드·배포하는 Bundle Identifier**를 확인해 그대로 등록하고, `GoogleService-Info.plist`를 `ios/MiniKnitCounter/`에 둔다. 별도로 Xcode 리소스 목록에 추가할 필요는 없다. macOS에서 `cd ios && pod install` 후 `ios/MiniKnitCounter.xcworkspace`와 `MiniKnitCounter` 스킴으로 빌드한다.
4. 설정 파일은 Git에 포함되지 않으므로 로컬 개발 환경이나 빌드 환경에 각각 배치한다. 해당 플랫폼 설정 파일이 없으면 기존 카운터는 동작하지만 체류 이벤트는 수집되지 않는다. 파일을 추가한 후에는 네이티브 앱을 다시 빌드한다.
5. 배포 전에 실제 수집 항목과 목적을 개인정보처리방침 및 App Store 앱 개인정보 / Google Play 데이터 보안에 반영한다. 위 두 필드는 앱이 직접 추가하는 값이며, Firebase SDK는 앱 인스턴스 식별자와 기본 앱 사용 이벤트 등도 처리할 수 있다. 광고 ID 수집과 광고 개인화 신호는 기본 설정에서 끄고, 광고 네트워크는 연결하지 않는다.

## DebugView에서 확인

- Android: PowerShell에서 `adb shell setprop debug.firebase.analytics.app com.simpleknitcounter` 실행. 끝나면 `adb shell setprop debug.firebase.analytics.app .none.` 실행 후 앱 재시작.
- iOS: Xcode의 실행 인수에 `-FIRDebugEnabled` 추가. 끝나면 `-FIRDebugDisabled`로 한 번 실행해 해제.
- 테스트: 카운터 상세에서 약 5초 머물고 다른 화면으로 이동한다. Firebase 콘솔의 [DebugView](https://firebase.google.com/docs/analytics/debugview)에서 `counter_detail_dwell`에 `duration_ms`가 약 5000이고 `ad_status`가 `not_launched`인지 확인한다. 앱을 잠시 백그라운드에 두었다가 돌아오는 경우에는 백그라운드 시간이 포함되지 않아야 한다.

## GA4에서 주간·월간 통계 보기

1. GA4 **관리 → 맞춤 정의**에서 `duration_ms`를 [맞춤 측정항목](https://support.google.com/analytics/answer/14239619?hl=ko)으로 등록하고 단위를 **밀리초**로 선택한다. `ad_status`는 **이벤트 범위** 맞춤 측정기준으로 등록한다. 배포 전에 등록해 두면 초기 데이터부터 보고할 수 있다. 보고서 반영에 24~48시간이 걸릴 수 있다.
2. **탐색 → 자유 형식**에서 기간을 선택하고 이벤트 이름 `counter_detail_dwell`만 포함한다. 값에 체류 시간 맞춤 측정항목을 넣으면 구간의 합계가 나온다. 필요한 경우 `ad_status`로 분리하고, 광고 켬 시간만 보려면 `enabled`로 필터링한다. 밀리초를 시간으로 바꿀 때는 3,600,000으로 나눈다.
3. 장기 비교를 하려면 [데이터 보관 기간](https://support.google.com/analytics/answer/7667196?hl=ko)을 확인한다. 표준 GA4에서 탐색용 이벤트 데이터를 최대 14개월로 설정할 수 있다. 더 긴 기간을 비교하려면 보고서에서 월별 집계를 내보내 보관한다.

광고주 공유 시에는 기간, 카운터 상세 화면 총 체류 시간, 필요 시 광고 켬 상태의 체류 시간을 함께 표시한다. 실제 배너 노출 횟수는 광고 기능이 생긴 뒤 별도 지표로 수집한다.
