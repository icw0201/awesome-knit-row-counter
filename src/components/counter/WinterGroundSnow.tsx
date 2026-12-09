import React, { useMemo } from 'react';
import { useWindowDimensions, View } from 'react-native';
import AccumulatedSnow from '@assets/images/winter/accumulated-snow/accumulated-snow.svg';
import {
  WINTER_SNOW_LAYOUT,
  WINTER_SNOW_MAX_REFERENCE_WIDTH,
  WINTER_SNOW_SCALE,
} from '@constants/winterTheme';

const WinterGroundSnow: React.FC = () => {
  const { width: screenWidth } = useWindowDimensions();
  const imageHeight = useMemo(() => {
    const referenceWidth = Math.min(
      screenWidth,
      WINTER_SNOW_MAX_REFERENCE_WIDTH,
    );
    const assetScale =
      (referenceWidth / WINTER_SNOW_LAYOUT.groundWidth) * WINTER_SNOW_SCALE;

    return WINTER_SNOW_LAYOUT.height * assetScale;
  }, [screenWidth]);

  return (
    <View
      className="absolute inset-x-0 bottom-0 items-center overflow-hidden"
      style={{ height: imageHeight }}
      pointerEvents="none"
      accessible={false}
    >
      <View
        className="absolute inset-x-0 bottom-0 h-4 bg-winter-snow"
        pointerEvents="none"
        accessible={false}
      />
      <AccumulatedSnow
        width="100%"
        height={imageHeight}
        preserveAspectRatio="xMidYMid slice"
        accessible={false}
      />
    </View>
  );
};

export default WinterGroundSnow;
