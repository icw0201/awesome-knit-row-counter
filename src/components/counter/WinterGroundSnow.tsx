import React from 'react';
import { Image, StyleSheet, View } from 'react-native';
import { winterImages } from '@assets/images';
import { WINTER_SNOW_SCALE } from '@constants/winterTheme';
import { appTheme } from '@styles/appTheme';

const SNOW_BASE_HEIGHT = 16;
const groundSnowAsset = Image.resolveAssetSource(winterImages.groundSnow);
const groundSnowAspectRatio = groundSnowAsset.width / groundSnowAsset.height;

const WinterGroundSnow: React.FC = () => (
  <View
    style={styles.container}
    pointerEvents="none"
    accessible={false}
  >
    <View
      style={styles.snowBase}
      pointerEvents="none"
      accessible={false}
    />
    <Image
      source={winterImages.groundSnow}
      style={styles.image}
      resizeMode="contain"
      accessible={false}
    />
  </View>
);

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    right: 0,
    bottom: 0,
    left: 0,
    aspectRatio: groundSnowAspectRatio / WINTER_SNOW_SCALE,
    alignItems: 'center',
    overflow: 'hidden',
  },
  snowBase: {
    position: 'absolute',
    right: 0,
    bottom: 0,
    left: 0,
    height: SNOW_BASE_HEIGHT,
    backgroundColor: appTheme.colors.winterSnowBase,
  },
  image: {
    width: `${WINTER_SNOW_SCALE * 100}%`,
    height: '100%',
  },
});

export default WinterGroundSnow;
