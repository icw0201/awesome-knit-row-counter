import { getApps } from '@react-native-firebase/app';
import { getAnalytics, logEvent } from '@react-native-firebase/analytics';

export type CounterDetailAdStatus = 'not_launched' | 'enabled' | 'disabled';

export async function logCounterDetailDwell(
  durationMs: number,
  adStatus: CounterDetailAdStatus,
): Promise<void> {
  try {
    // Firebase 설정 파일 없이 만든 빌드에서도 카운터 사용에는 영향이 없어야 한다.
    if (!getApps().some(app => app.name === '[DEFAULT]')) {
      return;
    }

    await logEvent(getAnalytics(), 'counter_detail_dwell', {
      duration_ms: durationMs,
      ad_status: adStatus,
    });
  } catch (error) {
    if (__DEV__) {
      console.warn('카운터 상세 체류 이벤트 전송 실패:', error);
    }
  }
}
