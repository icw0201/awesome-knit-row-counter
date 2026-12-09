import React, { useEffect, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  Animated,
  Easing,
  Image,
  ImageSourcePropType,
  StyleSheet,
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

// 아이템의 오른쪽 아래로 떨어지는 그림자 거리와 모달 위 눈 장식 영역입니다.
const SHADOW_X_OFFSET = -18;
const SHADOW_Y_OFFSET = 20;
const MODAL_SNOW_OVERLAY_TOP_EXTENSION = 15;

// 모든 이미지의 긴 변을 이 크기로 통일하며 원본 가로·세로 비율은 유지합니다.
const BASE_ITEM_SIZE = 32;

// 테마 설정의 count만큼 낙하 슬롯을 만들고, 각 슬롯에서 해당 테마의 전체 이미지를 사용합니다.
// 현재는 눈 7개와 2배 크기의 크리스마스 2개이며, 설정은 constants/winterTheme.ts에서 합니다.
const fallingItemDefinitions =
  WINTER_FALLING_ITEM_THEME_CONFIG.flatMap(({
    theme,
    count,
    sizeMultiplier,
  }) => {
    const themeSources = winterFallingItemImages[theme];

    return Array.from({ length: count }, () => ({
      sources: themeSources as readonly ImageSourcePropType[],
      sizeMultiplier,
    }));
  });

// 이 값은 테마 설정의 count 합계와 같으며 화면에 동시에 존재할 수 있는 최대 개수입니다.
const PARTICLE_COUNT = fallingItemDefinitions.length;

// 테마 배율이 적용된 가장 큰 아이템도 화면 밖에서 생성되도록 사용합니다.
const MAX_ITEM_SIZE = BASE_ITEM_SIZE * Math.max(
  ...WINTER_FALLING_ITEM_THEME_CONFIG.map(({ sizeMultiplier }) => (
    sizeMultiplier
  )),
);

/** 낙하 아이템 한 개의 모양과 움직임을 결정하는 값입니다. */
type FallingItemConfig = {
  id: number;
  sources: readonly ImageSourcePropType[];
  sizeMultiplier: number; // 기준 크기에 적용할 테마별 배율
  leftPercent: number; // 화면 왼쪽에서 얼마나 떨어진 위치에 내릴지(%)
  drift: number; // 좌우로 흔들리는 거리
  rotation: number; // 한 번 내려가는 동안 회전하는 각도
};

/**
 * 매 렌더마다 위치가 바뀌지 않도록 설정을 컴포넌트 밖에서 한 번만 만듭니다.
 * 서로 다른 곱셈값과 나머지 연산으로 위치를 고르게 흩어 놓습니다.
 */
const fallingItems: FallingItemConfig[] = Array.from(
  { length: PARTICLE_COUNT },
  (_, index) => {
    const definition = fallingItemDefinitions[index];

    return {
      id: index,
      // 위에서 만든 비율(현재 눈 7 : 크리스마스 2)을 그대로 사용합니다.
      sources: definition.sources,
      sizeMultiplier: definition.sizeMultiplier,
      leftPercent: (index * 37 + 7) % 96,
      drift: 8 + ((index * 7) % 18),
      rotation: index % 2 === 0 ? 240 : -240,
    };
  },
);

interface FallingItemProps {
  config: FallingItemConfig;
  screenHeight: number;
  screenWidth: number;
  shadowRegions: FallingItemShadowRegion[];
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
  shadowRegions,
}) => {
  // fallProgress: 위→아래 이동과 회전(0~1), swayProgress: 좌우 흔들림(0~1)
  const fallProgress = useRef(new Animated.Value(0)).current;
  const swayProgress = useRef(new Animated.Value(0)).current;
  const [sourceIndex, setSourceIndex] = useState(
    () => Math.floor(Math.random() * config.sources.length),
  );
  const source = config.sources[sourceIndex];
  const resolvedSource = Image.resolveAssetSource(source);
  const sourceMaxSize = Math.max(resolvedSource.width, resolvedSource.height);
  const itemScale = (BASE_ITEM_SIZE / sourceMaxSize) * config.sizeMultiplier;
  const itemWidth = resolvedSource.width * itemScale;
  const itemHeight = resolvedSource.height * itemScale;

  useEffect(() => {
    let stopped = false;
    let fallAnimation: Animated.CompositeAnimation | null = null;
    let swayAnimation: Animated.CompositeAnimation | null = null;

    /**
     * 낙하가 끝날 때마다 새로운 대기 시간을 뽑아 다음 낙하를 시작합니다.
     * 각 아이템의 반복 주기가 계속 달라지므로 일정한 줄이나 고정 패턴이 생기지 않습니다.
     */
    const startFall = (isFirstFall: boolean) => {
      if (stopped) {
        return;
      }

      // 이전 진행값을 초기화해 대기 후 항상 화면 맨 위에서 나타나게 합니다.
      fallProgress.setValue(0);
      swayProgress.setValue(0);

      // 낙하할 때마다 해당 테마 폴더의 전체 이미지 중 하나를 무작위로 고릅니다.
      // 바로 전에 나온 이미지가 연속으로 반복되는 것만 피합니다.
      if (!isFirstFall) {
        setSourceIndex(currentIndex => {
          if (config.sources.length <= 1) {
            return 0;
          }

          const nextOffset =
            1 + Math.floor(Math.random() * (config.sources.length - 1));
          return (currentIndex + nextOffset) % config.sources.length;
        });
      }

      const delay = isFirstFall
        ? Math.random() * INITIAL_DELAY_MAX
        : REPEAT_DELAY_MIN
          + Math.random() * (REPEAT_DELAY_MAX - REPEAT_DELAY_MIN);

      fallAnimation = Animated.sequence([
        Animated.delay(delay),
        Animated.timing(fallProgress, {
          toValue: 1,
          duration: FALL_DURATION,
          easing: Easing.linear,
          // 레이아웃 계산 없이 네이티브 UI 스레드에서 애니메이션을 처리합니다.
          useNativeDriver: true,
        }),
      ]);

      swayAnimation = Animated.sequence([
        Animated.delay(delay),
        Animated.loop(
          Animated.sequence([
            Animated.timing(swayProgress, {
              toValue: 1,
              duration: 1800 + config.id * 45,
              easing: Easing.inOut(Easing.sin),
              useNativeDriver: true,
            }),
            Animated.timing(swayProgress, {
              toValue: 0,
              duration: 1800 + config.id * 45,
              easing: Easing.inOut(Easing.sin),
              useNativeDriver: true,
            }),
          ]),
        ),
      ]);

      swayAnimation.start();
      fallAnimation.start(({ finished }) => {
        swayAnimation?.stop();

        if (finished && !stopped) {
          startFall(false);
        }
      });
    };

    startFall(true);

    return () => {
      stopped = true;
      fallAnimation?.stop();
      swayAnimation?.stop();
      fallProgress.setValue(0);
      swayProgress.setValue(0);
    };
  }, [config, fallProgress, swayProgress]);

  // 이미지 전체가 화면 밖에서 시작해 화면 하단보다 더 내려간 뒤 처음으로 돌아갑니다.
  const translateY = fallProgress.interpolate({
    inputRange: [0, 1],
    outputRange: [-MAX_ITEM_SIZE, screenHeight + MAX_ITEM_SIZE],
  });
  const shadowTranslateY = Animated.add(translateY, SHADOW_Y_OFFSET);
  // 좌우 이동은 별도의 진행도를 왕복시켜 눈이 흔들리는 느낌을 냅니다.
  const translateX = swayProgress.interpolate({
    inputRange: [0, 1],
    outputRange: [-config.drift, config.drift],
  });
  const shadowTranslateX = Animated.add(translateX, SHADOW_X_OFFSET);
  const rotate = fallProgress.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', `${config.rotation}deg`],
  });
  // 위에서 나타날 때와 바닥 아래로 사라질 때 갑자기 보이지 않도록 투명도를 조절합니다.
  const opacity = fallProgress.interpolate({
    inputRange: [0, 0.06, 0.93, 1],
    outputRange: [0, 1, 1, 0],
  });
  // 원본과 같은 등장·소멸 구간을 사용하되 최대 투명도는 요청한 50%로 제한합니다.
  const shadowOpacity = fallProgress.interpolate({
    inputRange: [0, 0.06, 0.93, 1],
    outputRange: [0, 0.5, 0.5, 0],
  });

  return (
    <>
      {shadowRegions.map(region => {
        const clipTop = region.top - MODAL_SNOW_OVERLAY_TOP_EXTENSION;

        return (
          <View
            key={region.key}
            pointerEvents="none"
            style={[
              styles.shadowClip,
              {
                top: clipTop,
                width: region.width,
                height: region.height + MODAL_SNOW_OVERLAY_TOP_EXTENSION,
              },
            ]}
          >
            <Animated.Image
              source={source}
              resizeMode="contain"
              tintColor={appTheme.colors.winterSnowShadow}
              accessible={false}
              style={[
                styles.item,
                {
                  left: screenWidth * (config.leftPercent / 100),
                  top: -clipTop,
                  width: itemWidth,
                  height: itemHeight,
                  opacity: shadowOpacity,
                  transform: [
                    { translateX: shadowTranslateX },
                    { translateY: shadowTranslateY },
                    { rotate },
                  ],
                },
              ]}
            />
          </View>
        );
      })}

      <Animated.Image
        source={source}
        resizeMode="contain"
        accessible={false}
        style={[
          styles.item,
          {
            left: `${config.leftPercent}%`,
            width: itemWidth,
            height: itemHeight,
            opacity,
            transform: [{ translateX }, { translateY }, { rotate }],
          },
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
          shadowRegions={shadowRegions}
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
