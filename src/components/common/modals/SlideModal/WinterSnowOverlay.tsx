import React, { useMemo } from 'react';
import { Image, StyleSheet, useWindowDimensions, View } from 'react-native';
import { winterImages } from '@assets/images';
import { WINTER_SNOW_SCALE } from '@constants/winterTheme';

const SNOW_OVERLAY_TOP_OFFSET = -15;
const SNOW_OVERLAY_RIGHT_OFFSET = 8;
const groundSnowAsset = Image.resolveAssetSource(winterImages.groundSnow);
const snowOverlayAsset = Image.resolveAssetSource(winterImages.snowOverlay);

const WinterSnowOverlay: React.FC = () => {
  const { width: screenWidth } = useWindowDimensions();
  const imageSize = useMemo(() => {
    const assetScale =
      (screenWidth / groundSnowAsset.width) * WINTER_SNOW_SCALE;

    return {
      width: snowOverlayAsset.width * assetScale,
      height: snowOverlayAsset.height * assetScale,
    };
  }, [screenWidth]);

  return (
    <View
      style={[styles.container, imageSize]}
      pointerEvents="none"
      accessible={false}
    >
      <Image
        source={winterImages.snowOverlay}
        style={styles.image}
        resizeMode="contain"
        accessible={false}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    top: SNOW_OVERLAY_TOP_OFFSET,
    right: SNOW_OVERLAY_RIGHT_OFFSET,
    zIndex: 1,
    borderTopRightRadius: 16,
  },
  image: {
    width: '100%',
    height: '100%',
  },
});

export default WinterSnowOverlay;
