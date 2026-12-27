import { useIsFocused } from '@react-navigation/native';
import { useSyncExternalStore } from 'react';
import { AppState } from 'react-native';

const subscribeToAppState = (onChange: () => void) => {
  const subscription = AppState.addEventListener('change', onChange);
  return () => subscription.remove();
};

const getIsAppActive = () => AppState.currentState === 'active';

/** 현재 화면이 선택되어 있고 앱이 포그라운드에서 활성 상태인지 확인합니다. */
export const useIsScreenActive = () => {
  const isFocused = useIsFocused();
  const isAppActive = useSyncExternalStore(subscribeToAppState, getIsAppActive);

  return isFocused && isAppActive;
};
