import { Platform } from 'react-native';

export const FONT_ASSETS = {
  'Satoshi-Regular': require('@/assets/fonts/Satoshi-Regular.ttf'),
  'Satoshi-Medium': require('@/assets/fonts/Satoshi-Medium.ttf'),
  'Satoshi-Bold': require('@/assets/fonts/Satoshi-Bold.ttf'),
  'CabinetGrotesk-Bold': require('@/assets/fonts/CabinetGrotesk-Bold.ttf'),
};

const withFallback = (name) =>
  Platform.OS === 'web' ? `${name}, system-ui, -apple-system, sans-serif` : name;

export const FONTS = {
  regular: withFallback('Satoshi-Regular'),
  medium: withFallback('Satoshi-Medium'),
  bold: withFallback('Satoshi-Bold'),
  // Headings and large amounts
  display: withFallback('CabinetGrotesk-Bold'),
};
