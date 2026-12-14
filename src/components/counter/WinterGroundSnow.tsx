import React, { useEffect, useMemo, useState } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import AccumulatedSnow from '@assets/images/winter/accumulated-snow/accumulated-snow.svg';
import {
  WINTER_SNOW_ACTIVITY_COUNT_AT_MAX,
  WINTER_SNOW_LAYOUT,
  WINTER_SNOW_MAX_REFERENCE_WIDTH,
  WINTER_SNOW_MIN_HEIGHT_PERCENT,
  WINTER_SNOW_SCALE,
} from '@constants/winterTheme';
import {
  getTodayWinterActivityCount,
  subscribeWinterActivity,
} from '@storage/winterActivity';

interface WinterGroundSnowProps {
  /** 활동량이 최대일 때 바닥 눈이 차지할 화면 높이 비율 */
  maxHeightPercent: number;
}

const WinterGroundSnow: React.FC<WinterGroundSnowProps> = ({
  maxHeightPercent,
}) => {
  const { width: screenWidth } = useWindowDimensions();
  // 오늘 발생한 카운터 활동 횟수에 맞춰 눈의 누적 높이를 갱신합니다.
  const [activityCount, setActivityCount] = useState(() =>
    getTodayWinterActivityCount(),
  );
  const imageHeight = useMemo(() => {
    // 넓은 화면에서도 눈 가장자리의 두께가 모바일 기준 이상 커지지 않게 제한합니다.
    const referenceWidth = Math.min(
      screenWidth,
      WINTER_SNOW_MAX_REFERENCE_WIDTH,
    );
    const assetScale =
      (referenceWidth / WINTER_SNOW_LAYOUT.groundWidth) * WINTER_SNOW_SCALE;

    return WINTER_SNOW_LAYOUT.height * assetScale;
  }, [screenWidth]);
  const snowHeightPercent = useMemo(() => {
    // 최소 높이부터 화면별 최대 높이까지 활동량에 비례해 눈을 쌓습니다.
    const safeMaxHeightPercent = Math.max(
      WINTER_SNOW_MIN_HEIGHT_PERCENT,
      maxHeightPercent,
    );
    const progress = Math.min(
      activityCount / WINTER_SNOW_ACTIVITY_COUNT_AT_MAX,
      1,
    );

    return (
      WINTER_SNOW_MIN_HEIGHT_PERCENT +
      (safeMaxHeightPercent - WINTER_SNOW_MIN_HEIGHT_PERCENT) * progress
    );
  }, [activityCount, maxHeightPercent]);

  useEffect(() => {
    // 활동 기록 변경을 즉시 반영하고 날짜가 바뀌면 오늘의 누적값으로 초기화합니다.
    const unsubscribe = subscribeWinterActivity(setActivityCount);
    let midnightTimeout: ReturnType<typeof setTimeout>;

    const scheduleMidnightReset = () => {
      const now = new Date();
      const nextMidnight = new Date(
        now.getFullYear(),
        now.getMonth(),
        now.getDate() + 1,
      );

      midnightTimeout = setTimeout(() => {
        setActivityCount(getTodayWinterActivityCount());
        scheduleMidnightReset();
      }, nextMidnight.getTime() - now.getTime() + 100);
    };

    scheduleMidnightReset();

    return () => {
      unsubscribe();
      clearTimeout(midnightTimeout);
    };
  }, []);

  return (
    <View
      className="absolute inset-x-0 bottom-0 overflow-hidden"
      style={{ height: `${snowHeightPercent}%` as `${number}%` }}
      pointerEvents="none"
      accessible={false}
    >
      {/* SVG로 쌓인 눈의 불규칙한 윗면을 표시합니다. */}
      <AccumulatedSnow
        style={styles.snowEdge}
        width="100%"
        height={imageHeight}
        preserveAspectRatio="xMidYMid slice"
        accessible={false}
      />
      {/* SVG 아래 영역을 같은 색으로 채워 눈 높이가 늘어나도 빈틈이 생기지 않게 합니다. */}
      <View
        className="absolute inset-x-0 bottom-0 bg-winter-snow"
        style={{ top: imageHeight * 0.55 }}
        pointerEvents="none"
        accessible={false}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  snowEdge: {
    position: 'absolute',
    top: 0,
  },
});

export default WinterGroundSnow;
