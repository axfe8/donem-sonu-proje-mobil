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
  | 'borc_odeme'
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

// Borc kategorileri icin sabit kimlikler.
export type DebtCategoryId =
  | 'kredi_karti'
  | 'banka_kredi'
  | 'fatura_taksit'
  | 'kisi_borcu'
  | 'diger_borc';

// Firestore uzerinde saklanan tek bir borc kaydi.
export interface Debt {
  id: string;
  title: string; // Ornek: "Kredi Karti", "Ziraat Kredi Karti"
  categoryId: DebtCategoryId;
  categoryLabel: string; // Ekranda gosterilen Turkce borc bolumu
  totalAmount: number; // Baslangic toplam borc tutari
  remainingAmount: number; // Odemelerden sonra kalan borc tutari
  dueDate: string; // YYYY-MM-DD biciminde son odeme tarihi
  date: string; // YYYY-MM-DD biciminde eklenme tarihi
  createdAt: number;
  updatedAt: number;
}

// Onay ekraninda kullanicinin onaylayabilecegi 3 islem turu:
// normal gelir/gider, yeni borc ekleme veya mevcut borctan odeme dusme.
export type PendingAction =
  | {
      kind: 'transaction';
      draft: TransactionDraft;
    }
  | {
      kind: 'debt_add';
      title: string;
      categoryId: DebtCategoryId;
      categoryLabel: string;
      amount: number;
      dueDate: string;
      date: string;
      spokenText: string;
    }
  | {
      kind: 'debt_payment';
      amount: number;
      matchedDebtId: string | null;
      isAmbiguous: boolean;
      debtQuery: string;
      date: string;
      spokenText: string;
    };

// Gemini modelinin ses veya metin analizinden dondurdugu yapilandirilmis sonuc.
export interface GeminiAnalysisResult {
  // Kullanicinin soyledigi (veya yazdigi) anlasilan cumle.
  transcript: string;
  // Konusmanin amaci: gelir/gider, borc ekleme, borc odeme, soru veya belirsiz.
  intent: 'transaction' | 'debt_add' | 'debt_payment' | 'question' | 'unclear';
  // intent === 'transaction' ise dolu gelen islem taslagi.
  transaction?: {
    title: string;
    amount: number;
    type: TransactionType;
    categoryId: CategoryId;
    date: string;
  };
  // intent === 'debt_add' ise dolu gelen yeni borc bilgisi.
  debtAdd?: {
    title: string;
    categoryId: DebtCategoryId;
    amount: number;
    dueDate: string;
    date: string;
  };
  // intent === 'debt_payment' ise dolu gelen borc odeme bilgisi.
  debtPayment?: {
    amount: number;
    matchedDebtId: string | null;
    isAmbiguous: boolean;
    debtQuery: string;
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
