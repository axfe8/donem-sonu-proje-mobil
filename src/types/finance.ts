// Uygulama genelinde kullanilan finansal veri modelleri ve tipler.

// Bir islemin gelir mi yoksa harcama (gider) mi oldugunu belirtir.
export type TransactionType = 'income' | 'expense';

// Islemin uygulamaya hangi yontemle eklendigini tutar.
export type TransactionSource = 'voice' | 'manual' | 'ai';

// Gelir Ekleme ekranindaki 3 temel gelir turu.
export type IncomeKind = 'Emekli' | 'Maaş' | 'Ek Gelir';

// Harcama ve gelir kategorileri icin sabit kimlikler.
export type CategoryId =
  | 'mutfak'
  | 'faturalar'
  | 'saglik'
  | 'ulasim'
  | 'ev'
  | 'diger'
  | 'emekli'
  | 'maas'
  | 'ek_gelir';

// Firestore uzerinde saklanan tek bir gelir veya gider kaydi.
export interface Transaction {
  id: string;
  title: string; // Ornek: "Market Alisverisi"
  amount: number; // TL cinsinden pozitif tutar
  type: TransactionType;
  categoryId: CategoryId;
  categoryLabel: string; // Ekranda gosterilen Turkce bolum adi
  date: string; // YYYY-MM-DD biciminde tarih
  spokenText?: string; // Kullanici sesle eklediyse soyledigi ham cumle
  source: TransactionSource;
  createdAt: number; // Milisaniye cinsinden olusturma zamani
}

// Onay ekraninda kullanicinin kontrol edip duzenleyebilecegi taslak kayit.
export interface TransactionDraft {
  title: string;
  amount: number;
  type: TransactionType;
  categoryId: CategoryId;
  categoryLabel: string;
  date: string;
  spokenText: string;
  source: TransactionSource;
}

// Sohbet ekranindaki tek bir mesaj kaydi.
export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  createdAt: number;
  // Eger bu mesajdan bir finansal islem cikarildiysa bilgi notu gosterilir.
  redirectedToConfirm?: boolean;
}

// Kullanicinin Yardim ve Ayarlar ekranindan degistirebilecegi tercihler.
export interface UserPreferences {
  darkMode: boolean; // Koyu / acik tema
  largeText: boolean; // Buyuk yazi modu (yaslilar icin ekstra punto)
  readAloud: boolean; // Asistan yanitlarini sesli okuma (TTS)
  hasCompletedOnboarding: boolean; // Karsilama ekrani gecildi mi
}

// Gemini modelinin ses veya metin analizinden dondurdugu yapilandirilmis sonuc.
export interface GeminiAnalysisResult {
  // Kullanicinin soyledigi (veya yazdigi) anlasilan cumle.
  transcript: string;
  // Konusma bir gelir/gider kaydi mi yoksa genel soru/sohbet mi?
  intent: 'transaction' | 'question' | 'unclear';
  // intent === 'transaction' ise dolu gelen islem taslagi.
  transaction?: {
    title: string;
    amount: number;
    type: TransactionType;
    categoryId: CategoryId;
    date: string;
  };
  // intent === 'question' veya 'unclear' ise asistandan donecek sade Turkce yanit.
  replyText: string;
}

// Aylik ozet ekraninda gosterilen kategori bazli toplam harcama bilgisi.
export interface CategorySummary {
  categoryId: CategoryId;
  categoryLabel: string;
  totalAmount: number;
  count: number;
}

// Aylik finansal ozet hesaplamasinin tum sonuclari.
export interface MonthlySummary {
  monthKey: string; // Ornek: "2026-12"
  monthLabel: string; // Ornek: "Aralik 2026"
  rangeLabel: string; // Ornek: "1–18 Aralik"
  totalIncome: number;
  totalExpense: number;
  remaining: number;
  incomeBreakdown: CategorySummary[];
  categoryBreakdown: CategorySummary[];
  transactions: Transaction[];
}
