// Akrep Tasarim Sistemi tipografi sabitleri.
// Basliklarda Lexend, govdede Open Sans, tutarlarda Fira Code kullanilir.

export const FONT_FAMILY = {
  lexendBold: 'Lexend_700Bold',
  lexendSemiBold: 'Lexend_600SemiBold',
  openSansRegular: 'OpenSans_400Regular',
  openSansBold: 'OpenSans_700Bold',
  firaCodeBold: 'FiraCode_700Bold',
} as const;

// Buyuk yazi modu aciksa tum punto degerlerini okunakli bir oranda buyutur.
export function getFontScale(largeText: boolean): number {
  return largeText ? 1.15 : 1;
}

// Verilen temel puntoyu buyuk yazi tercihine gore olcekler.
export function scaledSize(baseSize: number, largeText: boolean): number {
  return Math.round(baseSize * getFontScale(largeText));
}
