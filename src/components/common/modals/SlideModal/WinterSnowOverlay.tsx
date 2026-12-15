import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  StyleSheet,
  useAnimatedValue,
  useWindowDimensions,
  View,
} from 'react-native';
import Svg, { Defs, Mask, Rect } from 'react-native-svg';
import AccumulatedSnow from '@assets/images/winter/accumulated-snow/accumulated-snow.svg';
import {
  WINTER_SNOW_ACTIVITY_COUNT_AT_MIN,
  WINTER_SNOW_LAYOUT,
  WINTER_SNOW_MAX_REFERENCE_WIDTH,
  WINTER_SNOW_SCALE,
} from '@constants/winterTheme';
import { appTheme } from '@styles/appTheme';
import {
  getTodayWinterActivityCount,
  subscribeWinterActivity,
} from '@storage/winterActivity';

// 눈 그림자가 잘리지 않도록 실제 이미지보다 아래와 좌우에 여유 공간을 둡니다.
const SNOW_SHADOW_Y_OFFSET = 6;
const SNOW_SHADOW_X_PADDING = 8;
const SNOW_SHADOW_MASK_ID = 'winter-snow-shadow-mask';
// 모달 상단 경계 위로 눈이 쌓여 보이게 전체 장식을 위로 올립니다.
const SNOW_RAISE_Y = 7;
const SNOW_FADE_DURATION = 3000;

const WinterSnowOverlay: React.FC = () => {
  const { width: screenWidth } = useWindowDimensions();
  const [activityCount, setActivityCount] = useState(() =>
    getTodayWinterActivityCount(),
  );
  const snowOpacity = useAnimatedValue(
    activityCount >= WINTER_SNOW_ACTIVITY_COUNT_AT_MIN ? 1 : 0,
  );
  const wasSnowVisible = useRef(
    activityCount >= WINTER_SNOW_ACTIVITY_COUNT_AT_MIN,
  );
  const imageSize = useMemo(() => {
    // 화면이 넓어져도 눈의 두께는 모바일 기준 크기 이상으로 커지지 않게 제한합니다.
    const referenceWidth = Math.min(
      screenWidth,
      WINTER_SNOW_MAX_REFERENCE_WIDTH,
    );
    const assetScale =
      (referenceWidth / WINTER_SNOW_LAYOUT.groundWidth) * WINTER_SNOW_SCALE;
    const height = WINTER_SNOW_LAYOUT.height * assetScale;
    const width =
      height * (WINTER_SNOW_LAYOUT.svgWidth / WINTER_SNOW_LAYOUT.svgHeight);

    return {
      image: { width, height },
      shadowClip: {
        width: width + SNOW_SHADOW_X_PADDING,
        height: height + SNOW_SHADOW_Y_OFFSET,
      },
    };
  }, [screenWidth]);

  useEffect(() => {
    // 활동 기록 변경을 즉시 반영합니다.
    const unsubscribe = subscribeWinterActivity(setActivityCount);

    return () => {
      unsubscribe();
    };
  }, []);

  useEffect(() => {
    const isSnowVisible =
      activityCount >= WINTER_SNOW_ACTIVITY_COUNT_AT_MIN;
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

    // 미리 렌더링해 둔 눈 장식을 최초 활성화할 때 부드럽게 드러냅니다.
    snowOpacity.setValue(0);
    const animation = Animated.timing(snowOpacity, {
      toValue: 1,
      duration: SNOW_FADE_DURATION,
      easing: Easing.in(Easing.cubic),
      useNativeDriver: true,
    });
    animation.start();

    return () => animation.stop();
  }, [activityCount, snowOpacity]);

  return (
    <>
      {/* 원본 눈 모양을 마스크로 사용해 모달 위에 곱하기 방식의 그림자를 만듭니다. */}
      <Animated.View
        className="absolute right-2 top-0 z-0 overflow-hidden"
        style={[imageSize.shadowClip, styles.raised, { opacity: snowOpacity }]}
        pointerEvents="none"
        accessible={false}
      >
        <View
          className="absolute right-0 top-[-9px]"
          style={[imageSize.image, styles.multiply]}
          accessible={false}
        >
          <Svg width="100%" height="100%">
            <Defs>
              <Mask id={SNOW_SHADOW_MASK_ID} maskType="alpha">
                <AccumulatedSnow
                  width="100%"
                  height="100%"
                  preserveAspectRatio="xMaxYMid meet"
                />
              </Mask>
            </Defs>
            <Rect
              width="100%"
              height="100%"
              fill={appTheme.colors.winterSnowShadow}
              mask={`url(#${SNOW_SHADOW_MASK_ID})`}
            />
          </Svg>
        </View>
      </Animated.View>

      {/* 그림자 위에 실제 눈 이미지를 겹쳐 쌓인 눈의 밝은 표면을 표시합니다. */}
      <Animated.View
        className="absolute right-2 top-[-15px] z-[1] rounded-tr-2xl"
        style={[imageSize.image, styles.raised, { opacity: snowOpacity }]}
        pointerEvents="none"
        accessible={false}
      >
        <AccumulatedSnow
          width="100%"
          height="100%"
          preserveAspectRatio="xMaxYMid meet"
          accessible={false}
        />
      </Animated.View>
    </>
  );
};

const styles = StyleSheet.create({
  multiply: {
    mixBlendMode: 'multiply',
  },
  raised: {
    transform: [{ translateY: -SNOW_RAISE_Y }],
  },
});

export default WinterSnowOverlay;
