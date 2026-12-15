// App.tsx (루트 최상위 파일)
import React, { useEffect } from 'react';
import { View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import AppNavigator from './src/navigation/AppNavigator';
import { useScreenAwakeSync } from './src/hooks/useScreenAwakeSync';
import { useAppThemeSync } from './src/hooks/useAppThemeSync';
import StoreUpdatePrompt from '@features/update/StoreUpdatePrompt';
import { IapProvider } from '@provider/IapProvider';
import { getTodayWinterActivityCount } from '@storage/winterActivity';

export default function App() {
  useScreenAwakeSync();
  useAppThemeSync();

  useEffect(() => {
    // 이벤트 종료 후 남아 있는 임시 일일 활동 데이터는 앱 시작 시 제거합니다.
    getTodayWinterActivityCount();
  }, []);

  return (
    <SafeAreaProvider>
      <View style={{ flex: 1 }}>
        <IapProvider>
          <StoreUpdatePrompt />
          <AppNavigator />
        </IapProvider>
      </View>
    </SafeAreaProvider>
  );
}
