import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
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
import { getWinterFallingItemScale, ScreenSize } from '@constants/screenSizeConfig';
import {
  isChristmasFallingItemsActive,
  WINTER_FALLING_ITEM_THEME_CONFIG,
  WINTER_SNOW_ACTIVITY_COUNT_AT_MIN,
  WINTER_SMALL_SNOW_CONFIG,
} from '@constants/winterTheme';
import {
  getTodayWinterActivityCount,
  subscribeWinterActivity,
} from '@storage/winterActivity';
import { appTheme } from '@styles/appTheme';

// 전경 낙하물은 한 번에 하나씩 이 범위의 무작위 간격으로 생성합니다.
const SPAWN_DELAY_MIN = 500;
const SPAWN_DELAY_MAX = 1700;

// 전경과 배경 모두 낙하 시간은 유지하고 생성 간격만 더 늘려 동시에 보이는 양을 줄입니다.
const FALL_DURATION_MULTIPLIER = 1.5;
const SPAWN_DELAY_MULTIPLIER = 2.5;

// 아이템의 왼쪽 아래로 떨어지는 그림자 거리와 모달 위 눈 장식 영역입니다.
const SHADOW_X_OFFSET = -18;
const SHADOW_Y_OFFSET = 20;
const MODAL_SNOW_OVERLAY_TOP_EXTENSION = 21;

// 모든 이미지의 긴 변을 이 크기로 통일하며 원본 가로·세로 비율은 유지합니다.
const BASE_ITEM_SIZE = 32;

// 테마 배율이 적용된 가장 큰 아이템도 화면 밖에서 생성되도록 사용합니다.
const MAX_ITEM_SIZE = BASE_ITEM_SIZE * Math.max(
  WINTER_SMALL_SNOW_CONFIG.sizeMultiplier,
  ...WINTER_FALLING_ITEM_THEME_CONFIG.map(({ sizeMultiplier }) => sizeMultiplier),
);

type FallingItemImage = {
  source: ImageSourcePropType;
  size: { width: number; height: number };
};

/** 낙하 아이템 한 개의 모양과 움직임을 결정하는 값입니다. */
type FallingItemConfig = {
  id: number;
  image: FallingItemImage;
  fallDuration: number; // 화면 위에서 아래까지 내려가는 시간(ms)
  leftPercent: number; // 화면 왼쪽에서 얼마나 떨어진 위치에 내릴지(%)
  drift: number; // 좌우로 흔들리는 거리
  swayDuration: number; // 좌우 흔들림의 한쪽 방향 이동 시간(ms)
  rotation: number; // 한 번 내려가는 동안 회전하는 각도
};

type FallingThemeConfig = {
  theme: keyof typeof winterFallingItemImages;
  spawnWeight: number;
  sizeMultiplier: number;
  fallDuration: number;
};

/** 레이어별 테마 가중치·배율·낙하 시간을 바탕으로 전체 이미지 목록을 준비합니다. */
const createLayerConfig = (
  themeConfig: readonly FallingThemeConfig[],
  spawnDelayMin: number,
  spawnDelayMax: number,
) => {
  const themes = themeConfig.map(({ theme, spawnWeight, sizeMultiplier, fallDuration }) => {
    const sources: readonly ImageSourcePropType[] = winterFallingItemImages[theme];
    return {
      theme,
      spawnWeight,
      fallDuration: fallDuration * FALL_DURATION_MULTIPLIER,
      // 원본 비율에 맞춘 크기는 테마별로 한 번만 계산합니다.
      images: sources.map(source => {
        const { width, height } = Image.resolveAssetSource(source);
        const scale = (BASE_ITEM_SIZE * sizeMultiplier) / Math.max(width, height);
        return { source, size: { width: width * scale, height: height * scale } };
      }),
    };
  }).filter(({ images, spawnWeight }) => images.length > 0 && spawnWeight > 0);

  return {
    themes,
    totalSpawnWeight: themes.reduce((sum, { spawnWeight }) => sum + spawnWeight, 0),
    spawnDelayMin: spawnDelayMin * SPAWN_DELAY_MULTIPLIER,
    spawnDelayMax: spawnDelayMax * SPAWN_DELAY_MULTIPLIER,
  };
};

const activeForegroundThemeConfig = isChristmasFallingItemsActive()
  ? WINTER_FALLING_ITEM_THEME_CONFIG
  : WINTER_FALLING_ITEM_THEME_CONFIG.filter(({ theme }) => theme !== 'christmas');

const foregroundConfig = createLayerConfig(
  activeForegroundThemeConfig,
  SPAWN_DELAY_MIN,
  SPAWN_DELAY_MAX,
);
const smallSnowConfig = createLayerConfig(
  [WINTER_SMALL_SNOW_CONFIG],
  WINTER_SMALL_SNOW_CONFIG.spawnDelayMin,
  WINTER_SMALL_SNOW_CONFIG.spawnDelayMax,
);

interface FallingItemProps {
  config: FallingItemConfig;
  screenHeight: number;
  layerWidth: number;
  itemScale: number;
  shadowClips: FallingItemShadowRegion[];
  onFinish: (id: number) => void;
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
  layerWidth,
  itemScale,
  shadowClips,
  onFinish,
}) => {
  // fallProgress: 위→아래 이동과 회전(0~1), swayProgress: 좌우 흔들림(0~1)
  const fallProgress = useAnimatedValue(0);
  const swayProgress = useAnimatedValue(0);
  const { source, size } = config.image;
  const hasShadows = shadowClips.length > 0;
  const scaledSize = useMemo(() => ({
    width: size.width * itemScale,
    height: size.height * itemScale,
  }), [itemScale, size.height, size.width]);

  useEffect(() => {
    // 항상 화면 위에서 시작하며, 낙하와 흔들림을 함께 시작합니다.
    fallProgress.setValue(0);
    swayProgress.setValue(0);

    const swayTo = (toValue: number) => Animated.timing(swayProgress, {
      toValue,
      duration: config.swayDuration,
      easing: Easing.inOut(Easing.sin),
      useNativeDriver: true,
    });

    const sway = Animated.loop(Animated.sequence([swayTo(1), swayTo(0)]));
    const fall = Animated.timing(fallProgress, {
      toValue: 1,
      duration: config.fallDuration,
      easing: Easing.linear,
      // 레이아웃 계산 없이 네이티브 UI 스레드에서 애니메이션을 처리합니다.
      useNativeDriver: true,
    });

    let active = true;
    sway.start();
    fall.start(({ finished }) => {
      if (active && finished) {
        sway.stop();
        onFinish(config.id);
      }
    });
    return () => {
      active = false;
      fall.stop();
      sway.stop();
    };
  }, [config, fallProgress, swayProgress, onFinish]);

  const { motion, shadowOpacity } = useMemo(() => {
    // 이미지 전체가 화면 밖에서 출발해 하단보다 더 내려갑니다.
    const translateY = fallProgress.interpolate({
      inputRange: [0, 1],
      outputRange: [-MAX_ITEM_SIZE * itemScale, screenHeight + MAX_ITEM_SIZE * itemScale],
    });
    // 별도의 진행도를 왕복시켜 좌우로 흔들리게 합니다.
    const translateX = swayProgress.interpolate({
      inputRange: [0, 1],
      outputRange: [-config.drift * itemScale, config.drift * itemScale],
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
      // 그림자도 같은 등장·소멸 구간을 따르며 완전히 나타났을 때는 불투명도 100%입니다.
      shadowOpacity: hasShadows ? opacity : undefined,
    };
  }, [
    config.drift,
    config.rotation,
    fallProgress,
    swayProgress,
    screenHeight,
    hasShadows,
    itemScale,
  ]);

  const shadowLeft =
    layerWidth * (config.leftPercent / 100) + SHADOW_X_OFFSET * itemScale;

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
              scaledSize,
              motion,
              {
                left: shadowLeft,
                // 클립 안에서도 원본과 같은 화면 좌표를 기준으로 움직이게 맞춥니다.
                top: SHADOW_Y_OFFSET * itemScale - clip.top,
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
          scaledSize,
          motion,
          { left: `${config.leftPercent}%` },
        ]}
      />
    </>
  );
};

interface WinterFallingItemsProps {
  resolvedWidth: number;
  screenSize: ScreenSize;
  shadowRegions?: FallingItemShadowRegion[];
}

interface FallingItemsLayerProps {
  config: ReturnType<typeof createLayerConfig>;
  screenSize: ScreenSize;
  foreground?: boolean;
  resolvedWidth?: number;
  shadowRegions?: FallingItemShadowRegion[];
  snowOverlayActive?: boolean;
}

const FallingItemsLayer: React.FC<FallingItemsLayerProps> = ({
  config,
  screenSize,
  foreground,
  resolvedWidth,
  shadowRegions = [],
  snowOverlayActive = false,
}) => {
  const { height: screenHeight, width: screenWidth } = useWindowDimensions();
  const layerWidth = resolvedWidth ?? screenWidth;
  const itemScale = getWinterFallingItemScale(screenSize);
  const [fallingItems, setFallingItems] = useState<FallingItemConfig[]>([]);
  const nextId = useRef(0);
  const removeItem = useCallback((id: number) => {
    setFallingItems(items => items.filter(item => item.id !== id));
  }, []);

  useEffect(() => {
    const { totalSpawnWeight, themes, spawnDelayMin, spawnDelayMax } = config;
    if (totalSpawnWeight === 0) {
      setFallingItems([]);
      return;
    }

    let timer: ReturnType<typeof setTimeout>;
    const lastImageIndexes = new Map<string, number>();
    let previousTheme: FallingThemeConfig['theme'] | undefined;

    // 레이어마다 독립적으로, 아이템 수나 낙하 완료와 관계없이 하나씩 생성합니다.
    const spawn = () => {
      // 크리스마스 오브젝트 다음에는 크리스마스 테마를 후보에서 제외합니다.
      const selectableThemes = previousTheme === 'christmas'
        ? themes.filter(({ theme }) => theme !== 'christmas')
        : themes;
      const selectableTotalWeight = previousTheme === 'christmas'
        ? selectableThemes.reduce((sum, { spawnWeight }) => sum + spawnWeight, 0)
        : totalSpawnWeight;
      let roll = Math.random() * selectableTotalWeight;
      const selected = selectableThemes.find(({ spawnWeight }) => {
        roll -= spawnWeight;
        return roll < 0;
      });
      if (!selected) {
        return;
      }

      const { theme, images, fallDuration } = selected;
      previousTheme = theme;
      const previousIndex = lastImageIndexes.get(theme);
      // 같은 테마에서 직전에 나온 이미지만 피합니다.
      const imageIndex = previousIndex === undefined || images.length === 1
        ? Math.floor(Math.random() * images.length)
        : (previousIndex + 1 + Math.floor(Math.random() * (images.length - 1))) % images.length;
      lastImageIndexes.set(theme, imageIndex);

      const id = nextId.current++;
      const item: FallingItemConfig = {
        id,
        image: images[imageIndex],
        fallDuration,
        // 생성될 때 위치를 분산시키고 낙하 중에는 바꾸지 않습니다.
        leftPercent: (id * 37 + 7) % 96,
        drift: 8 + ((id * 7) % 18),
        swayDuration: 1800 + Math.random() * 360,
        rotation: id % 2 === 0 ? 240 : -240,
      };
      setFallingItems(items => [...items, item]);

      const delay = spawnDelayMin + Math.random() * (spawnDelayMax - spawnDelayMin);
      timer = setTimeout(spawn, delay);
    };

    timer = setTimeout(spawn, Math.random() * spawnDelayMax);
    return () => clearTimeout(timer);
  }, [config]);

  // 눈 장식이 표시될 때만 모달 위쪽 장식 범위까지 그림자 클립을 확장합니다.
  const shadowTopExtension = snowOverlayActive
    ? MODAL_SNOW_OVERLAY_TOP_EXTENSION
    : 0;
  const shadowClips = shadowRegions.map(region => ({
    ...region,
    top: region.top - shadowTopExtension,
    height: region.height + shadowTopExtension,
  }));

  return (
    <View
      style={[styles.container, foreground && styles.foreground]}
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
          layerWidth={layerWidth}
          itemScale={itemScale}
          shadowClips={shadowClips}
          onFinish={removeItem}
        />
      ))}
    </View>
  );
};

const WinterFallingItems: React.FC<WinterFallingItemsProps> = props => {
  const [activityCount, setActivityCount] = useState(() =>
    getTodayWinterActivityCount(),
  );

  useEffect(() => {
    // 활동 기록 변경을 즉시 반영합니다.
    const unsubscribe = subscribeWinterActivity(setActivityCount);

    return () => {
      unsubscribe();
    };
  }, []);

  return (
    <FallingItemsLayer
      {...props}
      config={foregroundConfig}
      foreground
      snowOverlayActive={
        activityCount >= WINTER_SNOW_ACTIVITY_COUNT_AT_MIN
      }
    />
  );
};

export const WinterSmallSnow: React.FC<{ screenSize: ScreenSize }> = ({ screenSize }) => (
  <FallingItemsLayer config={smallSnowConfig} screenSize={screenSize} />
);

const styles = StyleSheet.create({
  container: {
    ...StyleSheet.absoluteFillObject,
    // 화면 아래까지 내려간 이미지는 컨테이너 밖에서 보이지 않게 자릅니다.
    overflow: 'hidden',
  },
  foreground: {
    // SlideModal의 zIndex가 50이므로 눈은 그보다 위에서 보이게 합니다.
    zIndex: 60,
    elevation: 60,
  },
  item: {
    position: 'absolute',
    top: 0,
  },
  shadowClip: {
    position: 'absolute',
    left: 0,
    overflow: 'hidden',
    mixBlendMode: 'multiply',
    borderTopRightRadius: 16,
    borderBottomRightRadius: 16,
  },
});

export default WinterFallingItems;
