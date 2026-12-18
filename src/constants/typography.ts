// Akrep Tasarim Sistemi tipografi sabitleri.
// Gorsel tutarlilik ve az goren/yasli kullanicilar icin yuksek okunabilirlik amaciyla
// tum uygulamada tek font ailesi olarak Atkinson Hyperlegible kullanilir.

export const FONT_FAMILY = {
  // Basliklar, vurgulu etiketler ve parasal tutarlar icin kalin agirlik
  lexendBold: 'AtkinsonHyperlegible_700Bold',
  lexendSemiBold: 'AtkinsonHyperlegible_700Bold',
  openSansBold: 'AtkinsonHyperlegible_700Bold',
  firaCodeBold: 'AtkinsonHyperlegible_700Bold',
  // Govde metinleri ve aciklamalar icin normal agirlik
  openSansRegular: 'AtkinsonHyperlegible_400Regular',
} as const;

// Buyuk yazi modu aciksa tum punto degerlerini okunakli bir oranda buyutur.
export function getFontScale(largeText: boolean): number {
  return largeText ? 1.15 : 1;
}

// Verilen temel puntoyu buyuk yazi tercihine gore olcekler.
export function scaledSize(baseSize: number, largeText: boolean): number {
  return Math.round(baseSize * getFontScale(largeText));
}
