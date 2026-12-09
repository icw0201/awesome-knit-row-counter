import React, { useMemo } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import Svg, { Defs, Mask, Rect } from 'react-native-svg';
import AccumulatedSnow from '@assets/images/winter/accumulated-snow/accumulated-snow.svg';
import {
  WINTER_SNOW_LAYOUT,
  WINTER_SNOW_MAX_REFERENCE_WIDTH,
  WINTER_SNOW_SCALE,
} from '@constants/winterTheme';
import { appTheme } from '@styles/appTheme';

const SNOW_SHADOW_Y_OFFSET = 6;
const SNOW_SHADOW_X_PADDING = 8;
const SNOW_SHADOW_MASK_ID = 'winter-snow-shadow-mask';
const SNOW_RAISE_Y = 7;

const WinterSnowOverlay: React.FC = () => {
  const { width: screenWidth } = useWindowDimensions();
  const imageSize = useMemo(() => {
    const referenceWidth = Math.min(
      screenWidth,
      WINTER_SNOW_MAX_REFERENCE_WIDTH,
    );
    const assetScale =
      (referenceWidth / WINTER_SNOW_LAYOUT.groundWidth) * WINTER_SNOW_SCALE;
    const height = WINTER_SNOW_LAYOUT.height * assetScale;
    const width =
      height * (WINTER_SNOW_LAYOUT.svgWidth / WINTER_SNOW_LAYOUT.svgHeight);

    return {
      image: { width, height },
      shadowClip: {
        width: width + SNOW_SHADOW_X_PADDING,
        height: height + SNOW_SHADOW_Y_OFFSET,
      },
    };
  }, [screenWidth]);

  return (
    <>
      <View
        className="absolute right-2 top-0 z-0 overflow-hidden"
        style={[imageSize.shadowClip, styles.raised]}
        pointerEvents="none"
        accessible={false}
      >
        <View
          className="absolute right-0 top-[-9px]"
          style={[imageSize.image, styles.multiply]}
          accessible={false}
        >
          <Svg width="100%" height="100%">
            <Defs>
              <Mask id={SNOW_SHADOW_MASK_ID} maskType="alpha">
                <AccumulatedSnow
                  width="100%"
                  height="100%"
                  preserveAspectRatio="xMaxYMid meet"
                />
              </Mask>
            </Defs>
            <Rect
              width="100%"
              height="100%"
              fill={appTheme.colors.winterSnowShadow}
              mask={`url(#${SNOW_SHADOW_MASK_ID})`}
            />
          </Svg>
        </View>
      </View>

      <View
        className="absolute right-2 top-[-15px] z-[1] rounded-tr-2xl"
        style={[imageSize.image, styles.raised]}
        pointerEvents="none"
        accessible={false}
      >
        <AccumulatedSnow
          width="100%"
          height="100%"
          preserveAspectRatio="xMaxYMid meet"
          accessible={false}
        />
      </View>
    </>
  );
};

const styles = StyleSheet.create({
  multiply: {
    mixBlendMode: 'multiply',
  },
  raised: {
    transform: [{ translateY: -SNOW_RAISE_Y }],
  },
});

export default WinterSnowOverlay;
