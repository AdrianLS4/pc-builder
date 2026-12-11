export type BottomSheetSnap = 'half' | 'full';
export type BottomSheetSnapAction = 'half' | 'full' | 'close';

export const HALF_SHEET_RATIO = 0.58;
export const FULL_SHEET_RATIO = 1;
export const SHEET_MAX_BORDER_RADIUS = 26;

export interface DragHeightInput {
  startHeight: number;
  deltaY: number;
  viewportHeight: number;
}

export const getSnapHeightPx = (
  snap: BottomSheetSnap,
  viewportHeight: number,
): number => {
  if (viewportHeight <= 0) return 0;
  return Math.round(
    viewportHeight * (snap === 'full' ? FULL_SHEET_RATIO : HALF_SHEET_RATIO),
  );
};

export const computeDraggedSheetHeight = ({
  startHeight,
  deltaY,
  viewportHeight,
}: DragHeightInput): number => {
  if (viewportHeight <= 0) return 0;
  // deltaY < 0 means dragging upward (increasing height); deltaY > 0 means dragging downward
  const rawHeight = startHeight - deltaY;
  return Math.max(0, Math.min(viewportHeight, rawHeight));
};

export const computeSheetBorderRadius = (
  currentHeight: number,
  viewportHeight: number,
): number => {
  if (viewportHeight <= 0) return SHEET_MAX_BORDER_RADIUS;
  const halfHeight = viewportHeight * HALF_SHEET_RATIO;
  if (currentHeight <= halfHeight) return SHEET_MAX_BORDER_RADIUS;
  if (currentHeight >= viewportHeight) return 0;

  const progress = (currentHeight - halfHeight) / (viewportHeight - halfHeight);
  return Math.round(SHEET_MAX_BORDER_RADIUS * (1 - progress));
};

export interface ResolveSnapInput {
  currentSnap: BottomSheetSnap;
  currentHeight: number;
  viewportHeight: number;
  deltaY: number;
  velocityY: number; // px per ms; negative = upward, positive = downward
}

export const resolveSheetSnapAction = ({
  currentSnap,
  currentHeight,
  viewportHeight,
  deltaY,
  velocityY,
}: ResolveSnapInput): BottomSheetSnapAction => {
  if (viewportHeight <= 0) return 'close';

  const ratio = currentHeight / viewportHeight;

  // Fast upward flick always expands to full screen
  if (velocityY < -0.35 && deltaY < -20) {
    return 'full';
  }

  // Fast downward flick
  if (velocityY > 0.45 && deltaY > 20) {
    if (currentSnap === 'full' && velocityY < 1.15 && ratio > 0.45) {
      return 'half';
    }
    return 'close';
  }

  if (currentSnap === 'half') {
    if (ratio >= 0.72) return 'full';
    if (ratio <= 0.40) return 'close';
    return 'half';
  }

  // currentSnap === 'full'
  if (ratio <= 0.36) return 'close';
  if (ratio <= 0.84) return 'half';
  return 'full';
};
