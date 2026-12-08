/** 겨울 눈 에셋의 공통 표시 배율 */
export const WINTER_SNOW_SCALE = 4;

/**
 * 동시에 사용할 낙하 오브젝트 세트와 화면에 배치할 개수.
 * 크리스마스 기간이 끝나면 해당 항목을 빼거나 새 이미지 세트로 교체합니다.
 */
export const WINTER_FALLING_ITEM_THEME_CONFIG = [
  { theme: 'snow', count: 7, sizeMultiplier: 1 },
  { theme: 'christmas', count: 2, sizeMultiplier: 2 },
] as const;
