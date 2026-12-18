// Google Gemini API ile ses anlama, harcama/gelir ayristirma ve finansal sohbet servisi.
// Varsayilan model .env dosyasindaki EXPO_PUBLIC_GEMINI_MODEL degerinden (gemini-3.5-flash-lite) okunur.

import { ALL_CATEGORIES } from '@/constants/categories';
import {
  CategoryId,
  ChatMessage,
  GeminiAnalysisResult,
  MonthlySummary,
  Transaction,
} from '@/types/finance';
import { formatCurrency, formatTurkishDate, getTodayIsoDate } from '@/utils/formatters';

const GEMINI_API_BASE = 'https://generativelanguage.googleapis.com/v1beta/models';

// Ortam degiskenlerinden API anahtari ve model adini okur.
function getGeminiConfig(): { apiKey: string; model: string } {
  const apiKey = process.env.EXPO_PUBLIC_GEMINI_API_KEY?.trim() || '';
  const model = process.env.EXPO_PUBLIC_GEMINI_MODEL?.trim() || 'gemini-3.5-flash-lite';

  if (!apiKey) {
    throw new Error('Yapay zeka anahtarı eksik. Lütfen .env dosyasını kontrol edin.');
  }
  return { apiKey, model };
}

const TURKISH_MONTH_NAMES = [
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

// YYYY-MM anahtarini "Kasım 2026" seklinde okunabilir Turkce ay adina cevirir.
function formatMonthKeyLabel(monthKey: string): string {
  const [year, month] = monthKey.split('-');
  const monthName = TURKISH_MONTH_NAMES[Number(month) - 1];
  return monthName ? `${monthName} ${year}` : monthKey;
}

// Son 12 aya ait aylik gelir/gider/kategori ozetlerini hesaplayip metin haline getirir.
function buildLast12MonthsSummary(allTransactions: Transaction[]): string {
  const cutoffDate = new Date();
  cutoffDate.setMonth(cutoffDate.getMonth() - 11);
  const cutoffKey = `${cutoffDate.getFullYear()}-${String(cutoffDate.getMonth() + 1).padStart(2, '0')}`;

  const monthMap = new Map<
    string,
    { income: number; expense: number; categories: Map<string, number> }
  >();

  for (const tx of allTransactions) {
    const monthKey = tx.date.slice(0, 7);
    if (!/^\d{4}-\d{2}$/.test(monthKey) || monthKey < cutoffKey) {
      continue;
    }

    const bucket = monthMap.get(monthKey) || {
      income: 0,
      expense: 0,
      categories: new Map<string, number>(),
    };

    if (tx.type === 'income') {
      bucket.income += tx.amount;
    } else {
      bucket.expense += tx.amount;
      const prev = bucket.categories.get(tx.categoryLabel) || 0;
      bucket.categories.set(tx.categoryLabel, prev + tx.amount);
    }

    monthMap.set(monthKey, bucket);
  }

  const sortedMonths = Array.from(monthMap.entries()).sort((a, b) =>
    b[0].localeCompare(a[0])
  );

  if (sortedMonths.length === 0) {
    return '- Geçmiş aylara ait kayıt yok.';
  }

  return sortedMonths
    .map(([monthKey, data]) => {
      const catSummary = Array.from(data.categories.entries())
        .sort((a, b) => b[1] - a[1])
        .map(([label, total]) => `${label}: ${formatCurrency(total)}`)
        .join(', ');
      return `- ${formatMonthKeyLabel(monthKey)}: Gelir ${formatCurrency(data.income)}, Gider ${formatCurrency(data.expense)}, Kalan ${formatCurrency(data.income - data.expense)}${catSummary ? ` | Harcamalar: ${catSummary}` : ''}`;
    })
    .join('\n');
}

// Kullanicinin gercek finansal verilerini (mevcut ay + son 12 ay ozetleri + tarihli tekil kayitlar) hazirlar.
function buildFinancialContextText(
  summary: MonthlySummary,
  allTransactions: Transaction[]
): string {
  const categoryLines =
    summary.categoryBreakdown.length > 0
      ? summary.categoryBreakdown
          .map(
            (item) =>
              `- ${item.categoryLabel}: ${formatCurrency(item.totalAmount)} (${item.count} kayıt)`
          )
          .join('\n')
      : '- Henüz harcama kaydı yok.';

  // Tarihli tekil sorulari ("14 Ekim'de markete ne kadar harcadim?") yanitlamak icin son 150 kayit.
  const detailedLines =
    allTransactions.slice(0, 150).length > 0
      ? allTransactions
          .slice(0, 150)
          .map(
            (tx) =>
              `- ${formatTurkishDate(tx.date)} (${tx.date}) | ${tx.type === 'income' ? 'Gelir' : 'Harcama'} | ${tx.categoryLabel} | ${tx.title}: ${formatCurrency(tx.amount)}`
          )
          .join('\n')
      : '- Henüz kayıt yok.';

  return [
    `Bugünün tarihi: ${formatTurkishDate(getTodayIsoDate())} (${getTodayIsoDate()})`,
    `İçinde Bulunulan Dönem: ${summary.monthLabel} (${summary.rangeLabel})`,
    `Bu Ay Toplam Gelir: ${formatCurrency(summary.totalIncome)}`,
    `Bu Ay Toplam Gider: ${formatCurrency(summary.totalExpense)}`,
    `Bu Ay Kalan Para: ${formatCurrency(summary.remaining)}`,
    'Bu Ay Bölümlere Göre Harcamalar:',
    categoryLines,
    'Son 12 Ayın Aylık Özetleri (karşılaştırma ve geçmiş ay soruları için):',
    buildLast12MonthsSummary(allTransactions),
    'Tarihli İşlem Geçmişi (belirli bir gün veya işlem sorulursa buradan bak):',
    detailedLines,
  ].join('\n');
}

// Gemini'ye verilecek ortak sistem talimatini olusturur.
function buildAnalysisPrompt(
  summary: MonthlySummary,
  allTransactions: Transaction[],
  recentHistory: ChatMessage[]
): string {
  const allowedCategories = ALL_CATEGORIES.map((c) => `${c.id} (${c.label})`).join(', ');
  const historyText = recentHistory
    .slice(-4)
    .map((m) => `${m.role === 'user' ? 'Kullanıcı' : 'Asistan'}: ${m.text}`)
    .join('\n');

  return `
Sen "Akrep" mobil uygulamasının sabırlı, saygılı ve sade Türkçe konuşan Yardımcı Asistanısın.
Kullanıcılar çoğunlukla yaşlı veya teknolojiye uzak kişiler olabilir. Yöresel şive, yavaş konuşma, duraklama veya günlük para ifadeleri ("verdim", "ödedim", "aldım", "yattı", "harcadım", "maaşım geldi") kullanabilirler.
Teknik kelimeler asla kullanma. Kısa, sıcak ve anlaşılır "Siz" diliyle yanıt ver.

KULLANICININ GÜNCEL VE GEÇMİŞ FİNANSAL VERİLERİ:
${buildFinancialContextText(summary, allTransactions)}

SON SOHBET GEÇMİŞİ:
${historyText || 'Yok'}

GEÇERLİ KATEGORİ KİMLİKLERİ (categoryId):
${allowedCategories}

GÖREVİN:
Kullanıcının sesini (veya metnini) analiz et ve SADECE aşağıdaki yapıda geçerli bir JSON döndür:
{
  "transcript": "Kullanıcının söylediği veya yazdığı cümlenin temiz Türkçe metni",
  "intent": "transaction" | "question" | "unclear",
  "transaction": {
    "title": "Kısa anlaşılır başlık (örnek: Market Alışverişi, Elektrik Faturası, Emekli Maaşı)",
    "amount": 450,
    "type": "expense" | "income",
    "categoryId": "mutfak",
    "date": "${getTodayIsoDate()}"
  },
  "replyText": "Kullanıcıya gösterilecek 1-3 cümlelik sade Türkçe yanıt"
}

KURALLAR:
1. Eğer kullanıcı bir harcama veya gelir tutarı söylüyorsa (örnek: "Markete 450 lira verdim", "Emekli maaşım 18500 lira yattı"), "intent" değerini "transaction" yap ve "transaction" nesnesini eksiksiz doldur.
2. Harcamalarda categoryId şunlardan biri olmalı: mutfak, faturalar, saglik, ulasim, ev, diger.
3. Gelirlerde categoryId şunlardan biri olmalı: emekli, maas, ek_gelir.
4. Eğer kullanıcı soru soruyorsa veya tavsiye istiyorsa (örnek: "Bu ay ne kadar harcadım?", "Bütçem nasıl?"), "intent" değerini "question" yap, "transaction" alanını boş bırak ve yukarıdaki gerçek rakamlara dayanarak "replyText" alanına net yanıt yaz.
5. Eğer ses boşsa, anlaşılmıyorsa veya gürültüden ibaretse "intent" değerini "unclear" yap ve "replyText" içine nazikçe tekrar söylemesini iste.
`.trim();
}

// Gemini'nin dondurdugu kategori kimligini guvenli sekilde dogrular.
function sanitizeCategoryId(raw: string | undefined, type: 'income' | 'expense'): CategoryId {
  const validIds = ALL_CATEGORIES.map((c) => c.id);
  if (raw && validIds.includes(raw as CategoryId)) {
    return raw as CategoryId;
  }
  return type === 'income' ? 'ek_gelir' : 'diger';
}

// Gemini REST API'ye ortak POST istegi atan yardimci fonksiyon.
async function callGeminiApi(
  parts: Record<string, unknown>[],
  expectJson: boolean
): Promise<string> {
  const { apiKey, model } = getGeminiConfig();
  const url = `${GEMINI_API_BASE}/${model}:generateContent?key=${encodeURIComponent(apiKey)}`;

  const body: Record<string, unknown> = {
    contents: [{ role: 'user', parts }],
  };

  if (expectJson) {
    body.generationConfig = {
      responseMimeType: 'application/json',
      temperature: 0.2,
    };
  } else {
    body.generationConfig = {
      temperature: 0.4,
    };
  }

  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });

  const data = await response.json();
  if (!response.ok) {
    const apiMessage = data?.error?.message || 'Yapay zeka servisine şu an ulaşılamıyor.';
    throw new Error(apiMessage);
  }

  const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!text || typeof text !== 'string') {
    throw new Error('Asistan yanıt üretemedi. Lütfen tekrar deneyin.');
  }

  return text.trim();
}

// JSON metnini guvenli sekilde GeminiAnalysisResult nesnesine donusturur.
function parseAnalysisJson(rawText: string, fallbackTranscript: string): GeminiAnalysisResult {
  // Model bazen JSON'u markdown kod blogu icine sarabilir; temizliyoruz.
  const cleaned = rawText
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/\s*```$/, '')
    .trim();

  const parsed = JSON.parse(cleaned);
  const intent: GeminiAnalysisResult['intent'] =
    parsed.intent === 'transaction' || parsed.intent === 'question' ? parsed.intent : 'unclear';

  const result: GeminiAnalysisResult = {
    transcript:
      typeof parsed.transcript === 'string' && parsed.transcript.trim()
        ? parsed.transcript.trim()
        : fallbackTranscript,
    intent,
    replyText:
      typeof parsed.replyText === 'string' && parsed.replyText.trim()
        ? parsed.replyText.trim()
        : 'Söylediğinizi anlayamadım, lütfen tekrar deneyin.',
  };

  if (intent === 'transaction' && parsed.transaction) {
    const amount = Number(parsed.transaction.amount);
    const type: 'income' | 'expense' = parsed.transaction.type === 'income' ? 'income' : 'expense';

    if (Number.isFinite(amount) && amount > 0) {
      result.transaction = {
        title:
          typeof parsed.transaction.title === 'string' && parsed.transaction.title.trim()
            ? parsed.transaction.title.trim()
            : type === 'income'
              ? 'Gelir Kaydı'
              : 'Harcama Kaydı',
        amount,
        type,
        categoryId: sanitizeCategoryId(parsed.transaction.categoryId, type),
        date:
          typeof parsed.transaction.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(parsed.transaction.date)
            ? parsed.transaction.date
            : getTodayIsoDate(),
      };
    } else {
      result.intent = 'unclear';
      result.replyText = 'Tutarı net duyamadım. Lütfen tutarı tekrar söyler misiniz?';
    }
  }

  return result;
}

// Kaydedilen ses dosyasini (base64) Gemini'ye gonderir; sesi yazıya doker ve islem/soru ayristirir.
export async function analyzeVoiceInput(
  audioBase64: string,
  mimeType: string,
  summary: MonthlySummary,
  allTransactions: Transaction[],
  recentHistory: ChatMessage[]
): Promise<GeminiAnalysisResult> {
  const prompt = buildAnalysisPrompt(summary, allTransactions, recentHistory);
  const rawResponse = await callGeminiApi(
    [
      {
        inlineData: {
          mimeType,
          data: audioBase64,
        },
      },
      { text: prompt },
    ],
    true
  );

  return parseAnalysisJson(rawResponse, 'Sesli mesajınız');
}

// Kullanicinin yazdigi metni veya hizli soru dugmesini Gemini ile analiz eder.
export async function analyzeTextInput(
  userText: string,
  summary: MonthlySummary,
  allTransactions: Transaction[],
  recentHistory: ChatMessage[]
): Promise<GeminiAnalysisResult> {
  const prompt = `${buildAnalysisPrompt(summary, allTransactions, recentHistory)}\n\nKULLANICI MESAJI:\n"${userText}"`;
  const rawResponse = await callGeminiApi([{ text: prompt }], true);

  return parseAnalysisJson(rawResponse, userText);
}

// Aylik Ozet ekranindaki "Asistan Ozeti" karti icin 2-3 cumlelik sade Turkce yorum uretir.
export async function generateMonthlyInsight(summary: MonthlySummary): Promise<string> {
  if (summary.totalIncome === 0 && summary.totalExpense === 0) {
    return 'Bu ay için henüz kayıt yok. Sesli Asistan ile harcamalarınızı veya gelirinizi kolayca ekleyebilirsiniz.';
  }

  const prompt = `
Aşağıdaki aylık bütçe verilerine bakarak kullanıcıya EN FAZLA 2 kısa cümlelik, sade ve sıcak Türkçe bir özet yaz.
Teknik terim kullanma. Rakamları anlaşılır biçimde yorumla.

${buildFinancialContextText(summary, summary.transactions)}
`.trim();

  return callGeminiApi([{ text: prompt }], false);
}
