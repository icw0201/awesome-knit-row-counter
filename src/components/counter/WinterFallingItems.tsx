import React, { useEffect, useMemo, useState } from 'react';
import {
  AccessibilityInfo,
  Animated,
  Easing,
  Image,
  ImageSourcePropType,
  StyleSheet,
  useAnimatedValue,
  useWindowDimensions,
  View,
} from 'react-native';
import { winterFallingItemImages } from '@assets/images';
import { WINTER_FALLING_ITEM_THEME_CONFIG } from '@constants/winterTheme';
import { appTheme } from '@styles/appTheme';

// 모든 아이템이 화면 위에서 아래까지 내려가는 시간입니다.
const FALL_DURATION = 9000;

// 첫 진입과 반복 낙하 사이의 대기 시간을 매번 이 범위에서 무작위로 정합니다.
const INITIAL_DELAY_MAX = 9000;
const REPEAT_DELAY_MIN = 500;
const REPEAT_DELAY_MAX = 4500;

// 아이템의 왼쪽 아래로 떨어지는 그림자 거리와 모달 위 눈 장식 영역입니다.
const SHADOW_X_OFFSET = -18;
const SHADOW_Y_OFFSET = 20;
const MODAL_SNOW_OVERLAY_TOP_EXTENSION = 15;

// 모든 이미지의 긴 변을 이 크기로 통일하며 원본 가로·세로 비율은 유지합니다.
const BASE_ITEM_SIZE = 32;

// 테마 배율이 적용된 가장 큰 아이템도 화면 밖에서 생성되도록 사용합니다.
const MAX_ITEM_SIZE = BASE_ITEM_SIZE * Math.max(
  ...WINTER_FALLING_ITEM_THEME_CONFIG.map(({ sizeMultiplier }) => sizeMultiplier),
);

type FallingItemImage = {
  source: ImageSourcePropType;
  size: { width: number; height: number };
};

/** 낙하 아이템 한 개의 모양과 움직임을 결정하는 값입니다. */
type FallingItemConfig = {
  id: number;
  images: readonly FallingItemImage[];
  leftPercent: number; // 화면 왼쪽에서 얼마나 떨어진 위치에 내릴지(%)
  drift: number; // 좌우로 흔들리는 거리
  rotation: number; // 한 번 내려가는 동안 회전하는 각도
};

/**
 * 테마 설정의 count만큼 슬롯을 만들고, 각 슬롯에서 해당 테마의 전체 이미지를 사용합니다.
 * 현재는 눈 7개와 2배 크기의 크리스마스 2개이며, 설정은 constants/winterTheme.ts에서 합니다.
 * 슬롯마다 위치를 고르게 흩어 두고 매 렌더마다 바뀌지 않도록 모듈에서 한 번만 만듭니다.
 */
const fallingItems: FallingItemConfig[] = WINTER_FALLING_ITEM_THEME_CONFIG
  .flatMap(({ theme, count, sizeMultiplier }) => {
    const sources: readonly ImageSourcePropType[] = winterFallingItemImages[theme];
    // 원본 비율에 맞춘 크기는 테마별로 한 번만 계산해 슬롯이 공유합니다.
    const images = sources.map(source => {
      const { width, height } = Image.resolveAssetSource(source);
      const scale = (BASE_ITEM_SIZE * sizeMultiplier) / Math.max(width, height);
      return { source, size: { width: width * scale, height: height * scale } };
    });

    // 슬롯 수의 합이 동시에 화면에 존재할 수 있는 최대 개수입니다.
    return Array.from({ length: count }, () => images);
  })
  .map((images, id) => ({
    id,
    images,
    leftPercent: (id * 37 + 7) % 96,
    drift: 8 + ((id * 7) % 18),
    rotation: id % 2 === 0 ? 240 : -240,
  }));

interface FallingItemProps {
  config: FallingItemConfig;
  screenHeight: number;
  screenWidth: number;
  shadowClips: FallingItemShadowRegion[];
}

export type FallingItemShadowRegion = {
  key: string;
  top: number;
  width: number;
  height: number;
};

const FallingItem: React.FC<FallingItemProps> = ({
  config,
  screenHeight,
  screenWidth,
  shadowClips,
}) => {
  // fallProgress: 위→아래 이동과 회전(0~1), swayProgress: 좌우 흔들림(0~1)
  const fallProgress = useAnimatedValue(0);
  const swayProgress = useAnimatedValue(0);
  const imageCount = config.images.length;
  const [sourceIndex, setSourceIndex] = useState(
    () => Math.floor(Math.random() * imageCount),
  );
  const { source, size } = config.images[sourceIndex];

  useEffect(() => {
    let stopped = false;
    let delayTimer: ReturnType<typeof setTimeout>;
    let fallAnimation: Animated.CompositeAnimation | null = null;
    let swayAnimation: Animated.CompositeAnimation | null = null;

    const swayTo = (toValue: number) => Animated.timing(swayProgress, {
      toValue,
      duration: 1800 + config.id * 45,
      easing: Easing.inOut(Easing.sin),
      useNativeDriver: true,
    });

    /**
     * 낙하가 끝날 때마다 새로운 대기 시간을 뽑아 다음 낙하를 시작합니다.
     * 반복 주기를 섞어 고정 패턴을 피하고, 한 타이머로 낙하와 흔들림을 함께 시작합니다.
     */
    const scheduleFall = (delay: number) => {
      // 이전 진행값을 초기화해 대기 후 항상 화면 맨 위에서 나타나게 합니다.
      fallProgress.setValue(0);
      swayProgress.setValue(0);

      delayTimer = setTimeout(() => {
        const sway = Animated.loop(Animated.sequence([swayTo(1), swayTo(0)]));
        swayAnimation = sway;
        fallAnimation = Animated.timing(fallProgress, {
          toValue: 1,
          duration: FALL_DURATION,
          easing: Easing.linear,
          // 레이아웃 계산 없이 네이티브 UI 스레드에서 애니메이션을 처리합니다.
          useNativeDriver: true,
        });

        sway.start();
        fallAnimation.start(({ finished }) => {
          sway.stop();
          if (!finished || stopped) {
            return;
          }

          // 테마의 전체 이미지 중에서 직전에 나온 이미지만 빼고 무작위로 고릅니다.
          if (imageCount > 1) {
            const offset = 1 + Math.floor(Math.random() * (imageCount - 1));
            setSourceIndex(index => (index + offset) % imageCount);
          }
          const delayUntilNextFall = REPEAT_DELAY_MIN
            + Math.random() * (REPEAT_DELAY_MAX - REPEAT_DELAY_MIN);
          scheduleFall(delayUntilNextFall);
        });
      }, delay);
    };

    scheduleFall(Math.random() * INITIAL_DELAY_MAX);

    return () => {
      stopped = true;
      clearTimeout(delayTimer);
      fallAnimation?.stop();
      swayAnimation?.stop();
      fallProgress.setValue(0);
      swayProgress.setValue(0);
    };
  }, [config.id, imageCount, fallProgress, swayProgress]);

  const { motion, shadowOpacity } = useMemo(() => {
    // 이미지 전체가 화면 밖에서 출발해 하단보다 더 내려갑니다.
    const translateY = fallProgress.interpolate({
      inputRange: [0, 1],
      outputRange: [-MAX_ITEM_SIZE, screenHeight + MAX_ITEM_SIZE],
    });
    // 별도의 진행도를 왕복시켜 좌우로 흔들리게 합니다.
    const translateX = swayProgress.interpolate({
      inputRange: [0, 1],
      outputRange: [-config.drift, config.drift],
    });
    const rotate = fallProgress.interpolate({
      inputRange: [0, 1],
      outputRange: ['0deg', `${config.rotation}deg`],
    });
    // 위에서 나타날 때와 아래로 사라질 때 투명도를 서서히 조절합니다.
    const opacity = fallProgress.interpolate({
      inputRange: [0, 0.06, 0.93, 1],
      outputRange: [0, 1, 1, 0],
    });
    return {
      motion: { opacity, transform: [{ translateX }, { translateY }, { rotate }] },
      // 그림자도 같은 등장·소멸 구간을 따르며 최대 불투명도는 50%입니다.
      shadowOpacity: Animated.multiply(opacity, 0.5),
    };
  }, [config.drift, config.rotation, fallProgress, swayProgress, screenHeight]);

  const shadowLeft = screenWidth * (config.leftPercent / 100) + SHADOW_X_OFFSET;

  return (
    <>
      {shadowClips.map(({ key, ...clip }) => (
        <View key={key} pointerEvents="none" style={[styles.shadowClip, clip]}>
          <Animated.Image
            source={source}
            resizeMode="contain"
            tintColor={appTheme.colors.winterSnowShadow}
            accessible={false}
            style={[
              styles.item,
              size,
              motion,
              {
                left: shadowLeft,
                // 클립 안에서도 원본과 같은 화면 좌표를 기준으로 움직이게 맞춥니다.
                top: SHADOW_Y_OFFSET - clip.top,
                opacity: shadowOpacity,
              },
            ]}
          />
        </View>
      ))}

      <Animated.Image
        source={source}
        resizeMode="contain"
        accessible={false}
        style={[
          styles.item,
          size,
          motion,
          { left: `${config.leftPercent}%` },
        ]}
      />
    </>
  );
};

interface WinterFallingItemsProps {
  shadowRegions?: FallingItemShadowRegion[];
}

const WinterFallingItems: React.FC<WinterFallingItemsProps> = ({
  shadowRegions = [],
}) => {
  const { height: screenHeight, width: screenWidth } = useWindowDimensions();
  const [reduceMotionEnabled, setReduceMotionEnabled] = useState(false);

  useEffect(() => {
    // OS의 '동작 줄이기' 설정이 켜지거나 실행 중 변경되면 애니메이션을 숨깁니다.
    AccessibilityInfo.isReduceMotionEnabled().then(setReduceMotionEnabled);
    const subscription = AccessibilityInfo.addEventListener(
      'reduceMotionChanged',
      setReduceMotionEnabled,
    );

    return () => subscription.remove();
  }, []);

  if (reduceMotionEnabled) {
    return null;
  }

  // 모달 영역에 위쪽 눈 장식 범위를 더한 클립을 모든 슬롯이 공유합니다.
  const shadowClips = shadowRegions.map(region => ({
    ...region,
    top: region.top - MODAL_SNOW_OVERLAY_TOP_EXTENSION,
    height: region.height + MODAL_SNOW_OVERLAY_TOP_EXTENSION,
  }));

  return (
    <View
      style={styles.container}
      // 장식 레이어가 카운터와 슬라이드 모달의 터치를 가로채지 않게 합니다.
      pointerEvents="none"
      accessible={false}
      importantForAccessibility="no-hide-descendants"
    >
      {fallingItems.map(item => (
        <FallingItem
          key={item.id}
          config={item}
          screenHeight={screenHeight}
          screenWidth={screenWidth}
          shadowClips={shadowClips}
        />
      ))}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    ...StyleSheet.absoluteFillObject,
    // SlideModal의 zIndex가 50이므로 눈은 그보다 위에서 보이게 합니다.
    zIndex: 60,
    elevation: 60,
    // 화면 아래까지 내려간 이미지는 컨테이너 밖에서 보이지 않게 자릅니다.
    overflow: 'hidden',
  },
  item: {
    position: 'absolute',
    top: 0,
  },
  shadowClip: {
    position: 'absolute',
    left: 0,
    overflow: 'hidden',
    borderTopRightRadius: 16,
    borderBottomRightRadius: 16,
  },
});

export default WinterFallingItems;
