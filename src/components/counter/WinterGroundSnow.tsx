import React, { useMemo } from 'react';
import { Image, useWindowDimensions, View } from 'react-native';
import { winterImages } from '@assets/images';
import {
  WINTER_SNOW_MAX_REFERENCE_WIDTH,
  WINTER_SNOW_SCALE,
} from '@constants/winterTheme';

const groundSnowAsset = Image.resolveAssetSource(winterImages.groundSnow);

const WinterGroundSnow: React.FC = () => {
  const { width: screenWidth } = useWindowDimensions();
  const imageSize = useMemo(() => {
    const referenceWidth = Math.min(
      screenWidth,
      WINTER_SNOW_MAX_REFERENCE_WIDTH,
    );
    const assetScale =
      (referenceWidth / groundSnowAsset.width) * WINTER_SNOW_SCALE;

    return {
      width: groundSnowAsset.width * assetScale,
      height: groundSnowAsset.height * assetScale,
    };
  }, [screenWidth]);

  return (
    <View
      className="absolute inset-x-0 bottom-0 items-center overflow-hidden"
      style={{ height: imageSize.height }}
      pointerEvents="none"
      accessible={false}
    >
      <View
        className="absolute inset-x-0 bottom-0 h-4 bg-winter-snow"
        pointerEvents="none"
        accessible={false}
      />
      <Image
        source={winterImages.groundSnow}
        style={imageSize}
        resizeMode="contain"
        accessible={false}
      />
    </View>
  );
};

export default WinterGroundSnow;
