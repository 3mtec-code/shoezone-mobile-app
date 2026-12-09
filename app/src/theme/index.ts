import { colors } from './colors';
import { fontFamily, typography } from './typography';
import { radius, shadow, spacing } from './spacing';

export const theme = {
  colors,
  fontFamily,
  typography,
  spacing,
  radius,
  shadow,
} as const;

export type Theme = typeof theme;
export { colors, fontFamily, typography, spacing, radius, shadow };
