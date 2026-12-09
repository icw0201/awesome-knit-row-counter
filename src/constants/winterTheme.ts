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

/**
 * 낙하 오브젝트 세트별 생성 가중치, 표시 배율, 낙하 시간(ms).
 * 크리스마스 기간이 끝나면 해당 항목을 빼거나 새 이미지 세트로 교체합니다.
 */
export const WINTER_FALLING_ITEM_THEME_CONFIG = [
  { theme: 'snow', spawnWeight: 5, sizeMultiplier: 1, fallDuration: 15000 },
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
