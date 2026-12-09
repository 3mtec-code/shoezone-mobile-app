/**
 * ShoeZone Design System Colors
 * Matches the mint-green athletic storefront aesthetic.
 */
export const colors = {
  // Soft mint background gradient
  mintTop: '#EAF8F0',
  mintMiddle: '#DFF4E8',
  mintBottom: '#D3EFE0',

  // Hero card green gradient
  heroStart: '#0B3E2E',
  heroMiddle: '#166B4F',
  heroEnd: '#32BD8B',

  // Surfaces
  white: '#FFFFFF',
  surfaceSoft: '#F3FBF7',
  surfaceMintCard: '#E5F5EC',
  surfaceMuted: '#EDF5F1',

  // Brand greens
  primary: '#0F4D3A',
  primaryDark: '#0A3729',
  accent: '#34C38F',
  accentSoft: '#BCECD8',
  navBar: '#0E2A24',
  navInactive: '#9BB5AC',

  // Text
  text: '#0B1F1A',
  textSecondary: '#6B7C76',
  textMuted: '#8FA19A',
  textOnDark: '#FFFFFF',

  // Borders & overlays
  border: '#D7EAE0',
  borderStrong: '#0F4D3A',
  overlay: 'rgba(11, 31, 26, 0.45)',

  // Semantic
  danger: '#E04F5F',
  dangerSoft: '#FCE8EB',
  warning: '#E59A23',
  warningSoft: '#FDF3E1',
  info: '#2D8CE0',
  infoSoft: '#E6F2FC',
  success: '#24A16B',
  successSoft: '#E3F7EE',

  // Order status badge colors
  status: {
    pending: { bg: '#FDF3E1', text: '#B87209', border: '#F5D8A3' },
    confirmed: { bg: '#E6F2FC', text: '#1C6DB8', border: '#B9DAF7' },
    shipped: { bg: '#EFE9FD', text: '#6938C7', border: '#D4C2FA' },
    delivered: { bg: '#E3F7EE', text: '#0F4D3A', border: '#AEE4CB' },
    cancelled: { bg: '#FCE8EB', text: '#C53042', border: '#F5BCC3' },
  },
} as const;
