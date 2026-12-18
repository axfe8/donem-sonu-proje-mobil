// Akrep Tasarim Sistemi renk sabitleri (design/akrep_tasarim_sistemi.md ile birebir uyumlu).
// Tum renk eslesmeleri yuksek kontrast (WCAG AA/AAA) saglayacak sekilde belirlenmistir.

export interface AkrepColorPalette {
  primary: string;
  onPrimary: string;
  primaryContainer: string;
  onPrimaryContainer: string;
  secondary: string;
  onSecondary: string;
  secondaryContainer: string;
  onSecondaryContainer: string;
  success: string;
  onSuccess: string;
  successContainer: string;
  onSuccessContainer: string;
  warning: string;
  onWarning: string;
  warningContainer: string;
  onWarningContainer: string;
  error: string;
  onError: string;
  errorContainer: string;
  onErrorContainer: string;
  background: string;
  onBackground: string;
  surface: string;
  surfaceContainerLow: string;
  surfaceContainer: string;
  surfaceContainerHigh: string;
  onSurface: string;
  onSurfaceVariant: string;
  outline: string;
  outlineVariant: string;
}

// Varsayilan saf beyaz zeminli yuksek kontrastli acik tema paleti.
export const LIGHT_COLORS: AkrepColorPalette = {
  primary: '#003773',
  onPrimary: '#FFFFFF',
  primaryContainer: '#164E96',
  onPrimaryContainer: '#FFFFFF',
  secondary: '#006A63',
  onSecondary: '#FFFFFF',
  secondaryContainer: '#D2F4EF',
  onSecondaryContainer: '#00201D',
  success: '#146C2E',
  onSuccess: '#FFFFFF',
  successContainer: '#D3F2D8',
  onSuccessContainer: '#073B17',
  warning: '#8F4A00',
  onWarning: '#FFFFFF',
  warningContainer: '#FFDCBE',
  onWarningContainer: '#2E1500',
  error: '#BA1A1A',
  onError: '#FFFFFF',
  errorContainer: '#FFDAD6',
  onErrorContainer: '#410002',
  background: '#FFFFFF',
  onBackground: '#191C20',
  surface: '#FFFFFF',
  surfaceContainerLow: '#F3F3FA',
  surfaceContainer: '#EDEDF4',
  surfaceContainerHigh: '#E2E2E9',
  onSurface: '#191C20',
  onSurfaceVariant: '#2C303A',
  outline: '#424751',
  outlineVariant: '#8D909C',
};

// Koyu ortamlar icin yuksek kontrastli koyu tema paleti.
export const DARK_COLORS: AkrepColorPalette = {
  primary: '#AAC7FF',
  onPrimary: '#002F65',
  primaryContainer: '#164E96',
  onPrimaryContainer: '#FFFFFF',
  secondary: '#80D5CB',
  onSecondary: '#003733',
  secondaryContainer: '#00504A',
  onSecondaryContainer: '#B2FFF5',
  success: '#80DA8D',
  onSuccess: '#003911',
  successContainer: '#0C5220',
  onSuccessContainer: '#D3F2D8',
  warning: '#FFB871',
  onWarning: '#4B2800',
  warningContainer: '#6C3B00',
  onWarningContainer: '#FFDCBE',
  error: '#FFB4AB',
  onError: '#690005',
  errorContainer: '#93000A',
  onErrorContainer: '#FFDAD6',
  background: '#111318',
  onBackground: '#E2E2E9',
  surface: '#111318',
  surfaceContainerLow: '#191C20',
  surfaceContainer: '#1E2024',
  surfaceContainerHigh: '#282A2F',
  onSurface: '#E2E2E9',
  onSurfaceVariant: '#C3C6D2',
  outline: '#AAABB1',
  outlineVariant: '#5A5E69',
};

// Sayfa kenar bosluklari, kart aralikları ve kose yuvarlatma olculeri.
export const SPACING = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  page: 20,
} as const;

export const RADIUS = {
  sm: 8,
  md: 16,
  lg: 20,
  full: 9999,
} as const;
