import { isWinterThemeActive } from '@constants/winterTheme';
import { storage } from './settings';

const WINTER_ACTIVITY_KEY = 'event.winter.dailyActivity';

type WinterDailyActivity = {
  date: string;
  count: number;
};

type WinterActivityListener = (count: number) => void;

const listeners = new Set<WinterActivityListener>();

const getLocalDateKey = (date: Date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');

  return `${year}${month}${day}`;
};

const readStoredActivity = (): WinterDailyActivity | null => {
  const json = storage.getString(WINTER_ACTIVITY_KEY);
  if (!json) {
    return null;
  }

  try {
    const parsed = JSON.parse(json) as Partial<WinterDailyActivity>;
    if (
      typeof parsed.date !== 'string' ||
      typeof parsed.count !== 'number' ||
      !Number.isFinite(parsed.count) ||
      parsed.count < 0
    ) {
      storage.delete(WINTER_ACTIVITY_KEY);
      return null;
    }

    return {
      date: parsed.date,
      count: Math.floor(parsed.count),
    };
  } catch {
    storage.delete(WINTER_ACTIVITY_KEY);
    return null;
  }
};

const notifyListeners = (count: number) => {
  listeners.forEach((listener) => listener(count));
};

const deleteStoredActivity = () => {
  storage.delete(WINTER_ACTIVITY_KEY);
};

/** 이벤트 종료 후 또는 전체 데이터 초기화 시 임시 활동 데이터를 제거합니다. */
export const clearWinterActivity = () => {
  deleteStoredActivity();
  notifyListeners(0);
};

/** 기기 현지 날짜 기준 오늘의 전체 카운터 증가 활동 횟수를 반환합니다. */
export const getTodayWinterActivityCount = (date = new Date()) => {
  if (!isWinterThemeActive(date)) {
    deleteStoredActivity();
    return 0;
  }

  const stored = readStoredActivity();
  const today = getLocalDateKey(date);

  if (!stored || stored.date !== today) {
    if (stored) {
      deleteStoredActivity();
    }
    return 0;
  }

  return stored.count;
};

/** 본/보조 카운터의 성공한 증가 동작을 오늘의 겨울 활동에 합산합니다. */
export const recordWinterActivityIncrease = (date = new Date()) => {
  if (!isWinterThemeActive(date)) {
    clearWinterActivity();
    return 0;
  }

  const today = getLocalDateKey(date);
  const stored = readStoredActivity();
  const nextCount = stored?.date === today ? stored.count + 1 : 1;

  storage.set(
    WINTER_ACTIVITY_KEY,
    JSON.stringify({ date: today, count: nextCount } satisfies WinterDailyActivity),
  );
  notifyListeners(nextCount);

  return nextCount;
};

export const subscribeWinterActivity = (listener: WinterActivityListener) => {
  listeners.add(listener);

  return () => {
    listeners.delete(listener);
  };
};
