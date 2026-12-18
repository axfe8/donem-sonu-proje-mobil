// Para birimi, tarih ve saat bicimlendirme yardimci fonksiyonlari.

const TURKISH_MONTHS = [
  'Ocak',
  'Şubat',
  'Mart',
  'Nisan',
  'Mayıs',
  'Haziran',
  'Temmuz',
  'Ağustos',
  'Eylül',
  'Ekim',
  'Kasım',
  'Aralık',
];

// Sayisal tutari "450,00 TL" veya "18.500,00 TL" biciminde dondurur.
export function formatCurrency(amount: number): string {
  const safeValue = Number.isFinite(amount) ? amount : 0;
  const fixed = Math.abs(safeValue).toFixed(2);
  const [integerPart, decimalPart] = fixed.split('.');
  // Binlik ayirici olarak nokta ekler.
  const formattedInt = integerPart.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  const sign = safeValue < 0 ? '-' : '';
  return `${sign}${formattedInt},${decimalPart} TL`;
}

// Bugunun tarihini YYYY-MM-DD biciminde dondurur.
export function getTodayIsoDate(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

// YYYY-MM-DD bicimindeki tarihi "18 Aralık 2026" sekline cevirir.
export function formatTurkishDate(isoDate: string): string {
  const parts = isoDate.split('-');
  if (parts.length !== 3) {
    return isoDate;
  }
  const year = Number(parts[0]);
  const monthIndex = Number(parts[1]) - 1;
  const day = Number(parts[2]);
  const monthName = TURKISH_MONTHS[monthIndex];

  if (!monthName || Number.isNaN(day) || Number.isNaN(year)) {
    return isoDate;
  }
  return `${day} ${monthName} ${year}`;
}

// Gecerli ay icin "2026-12" anahtari, "Aralık 2026" ve "1–18 Aralık" etiketlerini uretir.
export function getCurrentMonthMeta(): {
  monthKey: string;
  monthLabel: string;
  rangeLabel: string;
} {
  const now = new Date();
  const year = now.getFullYear();
  const monthIndex = now.getMonth();
  const day = now.getDate();
  const monthName = TURKISH_MONTHS[monthIndex];
  const monthKey = `${year}-${String(monthIndex + 1).padStart(2, '0')}`;

  return {
    monthKey,
    monthLabel: `${monthName} ${year}`,
    rangeLabel: day === 1 ? `1 ${monthName}` : `1–${day} ${monthName}`,
  };
}

// Zaman damgasini sohbet balonlari icin "14:10" bicimine cevirir.
export function formatTime(timestamp: number): string {
  const date = new Date(timestamp);
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  return `${hours}:${minutes}`;
}

// Kullanicinin klavyeden girdigi tutar metnini (ornek: "18.500,50" veya "450") sayiya cevirir.
export function parseAmountInput(raw: string): number {
  const cleaned = raw.trim().replace(/\s+/g, '');
  if (!cleaned) {
    return 0;
  }

  // Hem nokta hem virgul varsa noktayi binlik ayirici, virgulu ondalik kabul eder.
  let normalized = cleaned;
  if (cleaned.includes('.') && cleaned.includes(',')) {
    normalized = cleaned.replace(/\./g, '').replace(',', '.');
  } else if (cleaned.includes(',')) {
    normalized = cleaned.replace(',', '.');
  }

  const parsed = Number(normalized);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
}
