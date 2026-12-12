export type BottomSheetSnap = 'half' | 'full';

const HALF_RATIO = 0.58;
const FULL_RATIO = 0.96;

export const getSnapHeightPx = (snap: BottomSheetSnap, viewportHeight: number): number =>
  Math.round(viewportHeight * (snap === 'full' ? FULL_RATIO : HALF_RATIO));

export const computeDraggedSheetHeight = ({
  startHeight,
  deltaY,
  viewportHeight,
}: {
  startHeight: number;
  deltaY: number;
  viewportHeight: number;
}): number =>
  Math.min(
    getSnapHeightPx('full', viewportHeight),
    Math.max(Math.round(viewportHeight * 0.22), startHeight - deltaY),
  );

export const computeSheetBorderRadius = (height: number, viewportHeight: number): number =>
  height > viewportHeight * 0.85 ? 16 : 24;

export const resolveSheetSnapAction = ({
  currentSnap,
  currentHeight,
  viewportHeight,
  deltaY,
  velocityY,
}: {
  currentSnap: BottomSheetSnap;
  currentHeight: number;
  viewportHeight: number;
  deltaY: number;
  velocityY: number;
}): BottomSheetSnap | 'close' => {
  if (currentSnap === 'half') {
    if (deltaY > 100 || (deltaY > 35 && velocityY > 0.65) || currentHeight < viewportHeight * 0.4) {
      return 'close';
    }
    if (deltaY < -65 || (deltaY < -25 && velocityY < -0.55)) return 'full';
    return 'half';
  }

  if (deltaY > 75 || (deltaY > 25 && velocityY > 0.55)) return 'half';
  return 'full';
};
