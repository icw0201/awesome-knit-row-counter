type AnnualDate = {
  month: number;
  day: number;
};

/** 겨울 테마와 크리스마스 낙하물의 매년 반복 노출 일정입니다. */
export const WINTER_THEME_SCHEDULE = {
  start: { month: 12, day: 1 },
  end: { month: 2, day: 9 }, //27년 설 마지막 날, 다른 해에는 변동 가능성 있음
  christmasStart: { month: 12, day: 1 },
  christmasEnd: { month: 12, day: 31 },
} as const;

const toMonthDayNumber = ({ month, day }: AnnualDate) => month * 100 + day;

/** 연말을 걸치는 기간을 포함해 매년 반복되는 일정 안에 있는지 확인합니다. */
const isInAnnualDateRange = (
  date: Date,
  start: AnnualDate,
  end: AnnualDate,
) => {
  const current = toMonthDayNumber({
    month: date.getMonth() + 1,
    day: date.getDate(),
  });
  const startValue = toMonthDayNumber(start);
  const endValue = toMonthDayNumber(end);

  return startValue <= endValue
    ? current >= startValue && current <= endValue
    : current >= startValue || current <= endValue;
};

/** 기기 현지 날짜를 기준으로 겨울 테마 노출 기간인지 확인합니다. */
export const isWinterThemeActive = (date = new Date()) =>
  isInAnnualDateRange(
    date,
    WINTER_THEME_SCHEDULE.start,
    WINTER_THEME_SCHEDULE.end,
  );

/** 기기 현지 날짜를 기준으로 크리스마스 낙하물 노출 기간인지 확인합니다. */
export const isChristmasFallingItemsActive = (date = new Date()) =>
  isInAnnualDateRange(
    date,
    WINTER_THEME_SCHEDULE.christmasStart,
    WINTER_THEME_SCHEDULE.christmasEnd,
  );

/** 겨울 눈 에셋의 공통 표시 배율 */
export const WINTER_SNOW_SCALE = 4;

/** 태블릿에서도 누적 눈의 두께를 모바일 화면과 동일하게 유지하는 기준 너비 */
export const WINTER_SNOW_MAX_REFERENCE_WIDTH = 400;

/** 누적 눈의 기존 표시 크기를 유지하기 위한 레이아웃 기준값 */
export const WINTER_SNOW_LAYOUT = {
  groundWidth: 3887,
  height: 88,
  svgWidth: 4265.51,
  svgHeight: 83.82,
} as const;

/** 바닥 눈과 모달 눈 장식을 처음 표시하는 일일 활동 횟수 */
export const WINTER_SNOW_ACTIVITY_COUNT_AT_MIN = 11;

/** 눈 장식을 처음 표시할 때의 바닥 눈 최소 높이(화면 높이 대비 %) */
export const WINTER_SNOW_MIN_HEIGHT_PERCENT = 5;

/** 이 횟수만큼 본/보조 카운터를 증가시키면 바닥 눈이 최대 높이에 도달합니다. */
export const WINTER_SNOW_ACTIVITY_COUNT_AT_MAX = 100;

/**
 * 낙하 오브젝트 세트별 생성 가중치, 표시 배율, 낙하 시간(ms).
 * 크리스마스 항목은 WINTER_THEME_SCHEDULE 기간에 따라 자동으로 제외됩니다.
 */
export const WINTER_FALLING_ITEM_THEME_CONFIG = [
  { theme: 'snow', spawnWeight: 7, sizeMultiplier: 1, fallDuration: 15000 },
  { theme: 'christmas', spawnWeight: 1, sizeMultiplier: 2, fallDuration: 20000 },
] as const;

/** 배경의 작은 눈은 기존 낙하물과 별도의 간격으로 생성합니다. */
export const WINTER_SMALL_SNOW_CONFIG = {
  theme: 'smallSnow',
  spawnWeight: 1,
  sizeMultiplier: 0.375,
  fallDuration: 28000,
  spawnDelayMin: 2000,
  spawnDelayMax: 3200,
} as const;
