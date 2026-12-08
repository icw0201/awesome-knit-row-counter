import React from 'react';
import { Image, View } from 'react-native';
import { winterImages } from '@assets/images';
import { WINTER_SNOW_SCALE } from '@constants/winterTheme';

const groundSnowAsset = Image.resolveAssetSource(winterImages.groundSnow);
const groundSnowAspectRatio = groundSnowAsset.width / groundSnowAsset.height;
const containerStyle = {
  aspectRatio: groundSnowAspectRatio / WINTER_SNOW_SCALE,
};
const imageStyle = {
  width: `${WINTER_SNOW_SCALE * 100}%` as `${number}%`,
};

const WinterGroundSnow: React.FC = () => (
  <View
    className="absolute inset-x-0 bottom-0 items-center overflow-hidden"
    style={containerStyle}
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
      className="h-full"
      style={imageStyle}
      resizeMode="contain"
      accessible={false}
    />
  </View>
);

export default WinterGroundSnow;
