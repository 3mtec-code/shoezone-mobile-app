import { useWindowDimensions } from 'react-native';

/**
 * Responsive layout hook so every screen scales gracefully
 * across compact phones (360px), standard phones (390-430px), and tablets.
 */
export function useResponsive() {
  const { width, height } = useWindowDimensions();

  const isSmallPhone = width < 375;
  const isTablet = width >= 768;
  const contentWidth = isTablet ? Math.min(width, 720) : width;
  const horizontalPadding = isSmallPhone ? 14 : isTablet ? 24 : 20;

  // Grid columns: 2 on phones, 3 on tablets
  const numColumns = isTablet ? 3 : 2;
  const gridGap = isSmallPhone ? 10 : 14;
  const gridCardWidth =
    (contentWidth - horizontalPadding * 2 - gridGap * (numColumns - 1)) / numColumns;

  // Home horizontal product card width scales proportionally
  const homeCardWidth = isSmallPhone
    ? Math.round(width * 0.43)
    : isTablet
      ? 200
      : Math.round(Math.min(width * 0.42, 178));

  const heroHeight = isSmallPhone ? 168 : isTablet ? 210 : 184;

  const scale = (size: number): number => {
    const ratio = Math.min(Math.max(width / 390, 0.88), 1.18);
    return Math.round(size * ratio);
  };

  return {
    width,
    height,
    isSmallPhone,
    isTablet,
    contentWidth,
    horizontalPadding,
    numColumns,
    gridGap,
    gridCardWidth,
    homeCardWidth,
    heroHeight,
    scale,
  };
}
