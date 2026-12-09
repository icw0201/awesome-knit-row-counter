import React, { useMemo } from 'react';
import { Image, useWindowDimensions, View } from 'react-native';
import { winterImages } from '@assets/images';
import {
  WINTER_SNOW_MAX_REFERENCE_WIDTH,
  WINTER_SNOW_SCALE,
} from '@constants/winterTheme';
import { appTheme } from '@styles/appTheme';

const SNOW_SHADOW_Y_OFFSET = 6;
const groundSnowAsset = Image.resolveAssetSource(winterImages.groundSnow);
const snowOverlayAsset = Image.resolveAssetSource(winterImages.snowOverlay);

const WinterSnowOverlay: React.FC = () => {
  const { width: screenWidth } = useWindowDimensions();
  const imageSize = useMemo(() => {
    const referenceWidth = Math.min(
      screenWidth,
      WINTER_SNOW_MAX_REFERENCE_WIDTH,
    );
    const assetScale =
      (referenceWidth / groundSnowAsset.width) * WINTER_SNOW_SCALE;
    const width = snowOverlayAsset.width * assetScale;
    const height = snowOverlayAsset.height * assetScale;

    return {
      image: { width, height },
      shadowClip: {
        width,
        height: height + SNOW_SHADOW_Y_OFFSET,
      },
    };
  }, [screenWidth]);

  return (
    <>
      <View
        className="absolute right-2 top-0 z-0 overflow-hidden"
        style={imageSize.shadowClip}
        pointerEvents="none"
        accessible={false}
      >
        <Image
          source={winterImages.snowOverlay}
          className="absolute right-0 top-[-9px] opacity-50"
          style={imageSize.image}
          resizeMode="contain"
          tintColor={appTheme.colors.winterSnowShadow}
          accessible={false}
        />
      </View>

      <View
        className="absolute right-2 top-[-15px] z-[1] rounded-tr-2xl"
        style={imageSize.image}
        pointerEvents="none"
        accessible={false}
      >
        <Image
          source={winterImages.snowOverlay}
          className="h-full w-full"
          resizeMode="contain"
          accessible={false}
        />
      </View>
    </>
  );
};

export default WinterSnowOverlay;
