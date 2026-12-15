import { useFocusEffect } from '@react-navigation/native';
import { useCallback } from 'react';
import { AppState, Platform } from 'react-native';
import {
  logCounterDetailDwell,
  type CounterDetailAdStatus,
} from '../features/analytics/counterDetailAnalytics';

const REPORT_INTERVAL_MS = 60_000;
// React Native 0.81는 단조 시계를 제공하지만 이 프로젝트의 전역 타입에는 없다.
const clock = () =>
  (globalThis as typeof globalThis & { performance: { now(): number } }).performance.now();

export function useCounterDetailDwell(
  hasCounter: boolean,
  adStatus: CounterDetailAdStatus,
) {
  useFocusEffect(
    useCallback(() => {
      if (!hasCounter) {
        return;
      }

      let isAppActive = AppState.currentState === 'active';
      let hasWindowFocus = true;
      let startedAt: number | undefined;
      let reportInterval: ReturnType<typeof setInterval> | undefined;

      const report = () => {
        if (startedAt === undefined) {
          return;
        }

        const now = clock();
        const durationMs = Math.floor(now - startedAt);
        if (durationMs > 0) {
          startedAt += durationMs;
          logCounterDetailDwell(durationMs, adStatus);
        }
      };

      const stop = () => {
        if (reportInterval !== undefined) {
          clearInterval(reportInterval);
          reportInterval = undefined;
        }
        report();
        startedAt = undefined;
      };

      const update = () => {
        if (!isAppActive || !hasWindowFocus) {
          stop();
        } else if (startedAt === undefined) {
          startedAt = clock();
          // 상세 화면을 켜 둔 채 앱이 종료되어도 긴 체류 전체를 잃지 않도록 나누어 기록한다.
          reportInterval = setInterval(report, REPORT_INTERVAL_MS);
        }
      };

      const subscriptions = [
        AppState.addEventListener('change', state => {
          isAppActive = state === 'active';
          update();
        }),
      ];

      if (Platform.OS === 'android') {
        // 알림창 등이 화면을 덮어도 Android에서는 AppState가 active일 수 있다.
        subscriptions.push(
          AppState.addEventListener('blur', () => {
            hasWindowFocus = false;
            update();
          }),
          AppState.addEventListener('focus', () => {
            hasWindowFocus = true;
            update();
          }),
        );
      }

      update();

      return () => {
        subscriptions.forEach(subscription => subscription.remove());
        stop();
      };
    }, [hasCounter, adStatus]),
  );
}
