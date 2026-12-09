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
  maxHeightPercent: number;
}

const WinterGroundSnow: React.FC<WinterGroundSnowProps> = ({
  maxHeightPercent,
}) => {
  const { width: screenWidth } = useWindowDimensions();
  const [activityCount, setActivityCount] = useState(() =>
    getTodayWinterActivityCount(),
  );
  const imageHeight = useMemo(() => {
    const referenceWidth = Math.min(
      screenWidth,
      WINTER_SNOW_MAX_REFERENCE_WIDTH,
    );
    const assetScale =
      (referenceWidth / WINTER_SNOW_LAYOUT.groundWidth) * WINTER_SNOW_SCALE;

    return WINTER_SNOW_LAYOUT.height * assetScale;
  }, [screenWidth]);
  const snowHeightPercent = useMemo(() => {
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
      <AccumulatedSnow
        style={styles.snowEdge}
        width="100%"
        height={imageHeight}
        preserveAspectRatio="xMidYMid slice"
        accessible={false}
      />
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
