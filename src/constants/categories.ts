import { CategoryId, DebtCategoryId, IncomeKind, TransactionType } from '@/types/finance';

// Kategori tanim modeli: her kategorinin kimligi, sade Turkce adi ve turu bulunur.
export interface CategoryDefinition {
  id: CategoryId;
  label: string;
  type: TransactionType;
}

// Harcama (gider) kategorileri.
export const EXPENSE_CATEGORIES: CategoryDefinition[] = [
  { id: 'mutfak', label: 'Mutfak ve Market', type: 'expense' },
  { id: 'faturalar', label: 'Faturalar', type: 'expense' },
  { id: 'saglik', label: 'Sağlık ve İlaç', type: 'expense' },
  { id: 'ulasim', label: 'Ulaşım', type: 'expense' },
  { id: 'ev', label: 'Ev ve Kira', type: 'expense' },
  { id: 'borc_odeme', label: 'Borç Ödemesi', type: 'expense' },
  { id: 'diger', label: 'Diğer Harcamalar', type: 'expense' },
];

// Gelir kategorileri (Gelir Ekle ekranindaki 3 secenekle birebir uyumlu).
export const INCOME_CATEGORIES: CategoryDefinition[] = [
  { id: 'emekli', label: 'Emekli', type: 'income' },
  { id: 'maas', label: 'Maaş', type: 'income' },
  { id: 'ek_gelir', label: 'Ek Gelir', type: 'income' },
];

// Tum kategorilerin birlesik listesi.
export const ALL_CATEGORIES: CategoryDefinition[] = [
  ...EXPENSE_CATEGORIES,
  ...INCOME_CATEGORIES,
];

// Gelir Ekle ekranindaki 3 hizli secim dugmesinin eslesmesi.
export const INCOME_KIND_TO_CATEGORY: Record<IncomeKind, CategoryId> = {
  Emekli: 'emekli',
  Maaş: 'maas',
  'Ek Gelir': 'ek_gelir',
};

// Borc kategorileri (Ozet ekranindaki Borclarim bolumu icin).
export const DEBT_CATEGORIES: { id: DebtCategoryId; label: string }[] = [
  { id: 'kredi_karti', label: 'Kredi Kartı' },
  { id: 'banka_kredi', label: 'Banka ve Kredi' },
  { id: 'fatura_taksit', label: 'Fatura ve Taksit' },
  { id: 'kisi_borcu', label: 'Eş Dost Borcu' },
  { id: 'diger_borc', label: 'Diğer Borçlar' },
];

// Kategori kimligine gore ekranda gosterilecek Turkce adi dondurur.
export function getCategoryLabel(categoryId: CategoryId): string {
  const found = ALL_CATEGORIES.find((item) => item.id === categoryId);
  return found ? found.label : 'Diğer Harcamalar';
}

// Borc kategori kimligine gore ekranda gosterilecek Turkce borc bolumu adini dondurur.
export function getDebtCategoryLabel(categoryId: DebtCategoryId): string {
  const found = DEBT_CATEGORIES.find((item) => item.id === categoryId);
  return found ? found.label : 'Diğer Borçlar';
}
