import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  StyleSheet,
  useAnimatedValue,
  useWindowDimensions,
  View,
} from 'react-native';
import AccumulatedSnow from '@assets/images/winter/accumulated-snow/accumulated-snow.svg';
import {
  WINTER_SNOW_ACTIVITY_COUNT_AT_MIN,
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

const SNOW_FADE_DURATION = 3000;
const SNOW_GROWTH_DURATION = 3000;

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
  const isSnowVisible = activityCount >= WINTER_SNOW_ACTIVITY_COUNT_AT_MIN;
  const snowOpacity = useAnimatedValue(isSnowVisible ? 1 : 0);
  const wasSnowVisible = useRef(isSnowVisible);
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
    // 첫 표시 횟수의 최소 높이부터 화면별 최대 높이까지 활동량에 비례해 눈을 쌓습니다.
    const safeMaxHeightPercent = Math.max(
      WINTER_SNOW_MIN_HEIGHT_PERCENT,
      maxHeightPercent,
    );
    const progress = Math.min(
      Math.max(activityCount - WINTER_SNOW_ACTIVITY_COUNT_AT_MIN, 0) /
        (WINTER_SNOW_ACTIVITY_COUNT_AT_MAX -
          WINTER_SNOW_ACTIVITY_COUNT_AT_MIN),
      1,
    );

    return (
      WINTER_SNOW_MIN_HEIGHT_PERCENT +
      (safeMaxHeightPercent - WINTER_SNOW_MIN_HEIGHT_PERCENT) * progress
    );
  }, [activityCount, maxHeightPercent]);
  const animatedSnowHeight = useAnimatedValue(snowHeightPercent);
  const previousSnowHeightPercent = useRef(snowHeightPercent);

  useEffect(() => {
    // 활동 기록 변경을 즉시 반영합니다.
    const unsubscribe = subscribeWinterActivity(setActivityCount);

    return () => {
      unsubscribe();
    };
  }, []);

  useEffect(() => {
    const shouldFadeIn = isSnowVisible && !wasSnowVisible.current;
    wasSnowVisible.current = isSnowVisible;

    snowOpacity.stopAnimation();

    if (!isSnowVisible) {
      snowOpacity.setValue(0);
      return;
    }

    if (!shouldFadeIn) {
      snowOpacity.setValue(1);
      return;
    }

    // 최초 표시에서만 눈 전체를 부드럽게 드러냅니다.
    snowOpacity.setValue(0);
    const animation = Animated.timing(snowOpacity, {
      toValue: 1,
      duration: SNOW_FADE_DURATION,
      easing: Easing.in(Easing.cubic),
      // 같은 View의 height 애니메이션과 드라이버를 통일합니다.
      useNativeDriver: false,
    });
    animation.start();

    return () => animation.stop();
  }, [isSnowVisible, snowOpacity]);

  useEffect(() => {
    const heightChanged = previousSnowHeightPercent.current !== snowHeightPercent;
    previousSnowHeightPercent.current = snowHeightPercent;

    if (!isSnowVisible) {
      animatedSnowHeight.setValue(snowHeightPercent);
      return;
    }

    // 최초 표시나 최대 높이 도달 후처럼 목표 높이가 같으면 높이 애니메이션을 시작하지 않습니다.
    if (!heightChanged) {
      return;
    }

    // 이미 쌓인 눈은 유지하면서 높이만 부드럽게 올립니다.
    const animation = Animated.timing(animatedSnowHeight, {
      toValue: snowHeightPercent,
      duration: SNOW_GROWTH_DURATION,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    });
    animation.start();

    return () => animation.stop();
  }, [animatedSnowHeight, isSnowVisible, snowHeightPercent]);

  return (
    <Animated.View
      className="absolute inset-x-0 bottom-0 overflow-hidden"
      style={{
        height: animatedSnowHeight.interpolate({
          inputRange: [0, 100],
          outputRange: ['0%', '100%'],
        }),
        opacity: snowOpacity,
      }}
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
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  snowEdge: {
    position: 'absolute',
    top: 0,
  },
});

export default WinterGroundSnow;
