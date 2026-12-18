// Google Gemini API ile ses anlama, harcama/gelir ayristirma ve finansal sohbet servisi.
// Varsayilan model .env dosyasindaki EXPO_PUBLIC_GEMINI_MODEL degerinden (gemini-3.5-flash-lite) okunur.

import { ALL_CATEGORIES, DEBT_CATEGORIES } from '@/constants/categories';
import {
  CategoryId,
  ChatMessage,
  Debt,
  DebtCategoryId,
  GeminiAnalysisResult,
  MonthlySummary,
  Transaction,
} from '@/types/finance';
import { formatCurrency, formatTurkishDate, getTodayIsoDate } from '@/utils/formatters';

const GEMINI_API_BASE = 'https://generativelanguage.googleapis.com/v1beta/models';

// Ortam degiskenlerinden API anahtari, ana model ve istege bagli STT model adini okur.
function getGeminiConfig(): { apiKey: string; model: string; sttModel: string } {
  const apiKey = process.env.EXPO_PUBLIC_GEMINI_API_KEY?.trim() || '';
  const model = process.env.EXPO_PUBLIC_GEMINI_MODEL?.trim() || 'gemini-3.5-flash-lite';
  const sttModel = process.env.EXPO_PUBLIC_GEMINI_STT_MODEL?.trim() || model;

  if (!apiKey) {
    throw new Error('Yapay zeka anahtarı eksik. Lütfen .env dosyasını kontrol edin.');
  }
  return { apiKey, model, sttModel };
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

// Kullanicinin gercek finansal verilerini (mevcut ay + son 12 ay + acik borclar + tarihli kayitlar) hazirlar.
function buildFinancialContextText(
  summary: MonthlySummary,
  allTransactions: Transaction[],
  openDebts: Debt[]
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

  const openDebtLines =
    openDebts.length > 0
      ? openDebts
          .map(
            (d) =>
              `- [ID: ${d.id}] ${d.title} (${d.categoryLabel}) | Kalan: ${formatCurrency(d.remainingAmount)} | Başlangıç: ${formatCurrency(d.totalAmount)} | Son Ödeme: ${d.dueDate ? formatTurkishDate(d.dueDate) : 'Belirtilmedi'}`
          )
          .join('\n')
      : '- Açık borç kaydı yok.';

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
    'Açık Borçlarım (borç ödemelerinde doğru ID eşleştirmek için kullan):',
    openDebtLines,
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
  openDebts: Debt[],
  recentHistory: ChatMessage[]
): string {
  const allowedCategories = ALL_CATEGORIES.map((c) => `${c.id} (${c.label})`).join(', ');
  const allowedDebtCategories = DEBT_CATEGORIES.map((c) => `${c.id} (${c.label})`).join(', ');
  const historyText = recentHistory
    .slice(-6)
    .map((m) => `${m.role === 'user' ? 'Kullanıcı' : 'Asistan'}: ${m.text}`)
    .join('\n');

  return `
Sen "Akrep" mobil uygulamasının sabırlı, saygılı ve sade Türkçe konuşan Yardımcı Asistanısın.
Kullanıcılar çoğunlukla yaşlı veya teknolojiye uzak kişiler olabilir. Yöresel şive, yavaş konuşma, duraklama veya günlük para ifadeleri ("verdim", "ödedim", "aldım", "yattı", "harcadım", "maaşım geldi", "borcum var", "borcumun yarısını ödedim") kullanabilirler.
Teknik kelimeler asla kullanma. Kısa, sıcak ve anlaşılır "Siz" diliyle yanıt ver.

KULLANICININ GÜNCEL VE GEÇMİŞ FİNANSAL VERİLERİ:
${buildFinancialContextText(summary, allTransactions, openDebts)}

SON SOHBET GEÇMİŞİ:
${historyText || 'Yok'}

GEÇERLİ HARCAMA/GELİR KATEGORİLERİ (categoryId):
${allowedCategories}

GEÇERLİ BORÇ KATEGORİLERİ (debtAdd.categoryId):
${allowedDebtCategories}

GÖREVİN:
Kullanıcının sesini (veya metnini) analiz et ve SADECE aşağıdaki yapıda geçerli bir JSON döndür:
{
  "transcript": "Kullanıcının söylediği veya yazdığı cümlenin temiz Türkçe metni",
  "intent": "transaction" | "debt_add" | "debt_payment" | "question" | "unclear",
  "transaction": {
    "title": "Kısa anlaşılır başlık (örnek: Market Alışverişi, Elektrik Faturası, Emekli Maaşı)",
    "amount": 450,
    "type": "expense" | "income",
    "categoryId": "mutfak",
    "date": "${getTodayIsoDate()}"
  },
  "debtAdd": {
    "title": "Borç adı (örnek: Kredi Kartı, Ziraat Kredi Kartı, Bakkal Borcu)",
    "categoryId": "kredi_karti",
    "amount": 30000,
    "dueDate": "2026-12-25",
    "date": "${getTodayIsoDate()}"
  },
  "debtPayment": {
    "amount": 15000,
    "matchedDebtId": "Açık borç listesindeki tam [ID: ...] değeri veya belirsizse null",
    "isAmbiguous": false,
    "debtQuery": "Kullanıcının bahsettiği borç adı (örnek: Kredi Kartı)",
    "date": "${getTodayIsoDate()}"
  },
  "replyText": "Kullanıcıya gösterilecek 1-3 cümlelik sade Türkçe yanıt"
}

KURALLAR:
1. YENİ BORÇ EKLEME (SON ÖDEME TARİHİ ZORUNLU):
   - Kullanıcı yeni bir borcu olduğunu söylüyorsa ("15.000 TL kredi kartı borcum var") ancak SON ÖDEME TARİHİNİ söylemediyse, hemen "debt_add" YAPMA! Bunun yerine "intent": "question" yap ve "replyText" içinde nazikçe son ödeme tarihini sor (örnek: "15.000 TL kredi kartı borcunuzu not ediyorum. Bu borcun son ödeme tarihi nedir? Örneğin 25 Aralık veya 15 Ocak gibi söyleyebilirsiniz.").
   - Kullanıcı son ödeme tarihini ilk cümlede söylediyse VEYA senin soruna cevap olarak sonraki mesajda söylediyse ("25 Aralık", "ayın 15'i", "10 Ocak" gibi — tutar ve borç adını sohbet geçmişinden birleştirerek), "intent": "debt_add" yap ve "debtAdd" nesnesini eksiksiz doldur (categoryId: kredi_karti, banka_kredi, fatura_taksit, kisi_borcu, diger_borc; dueDate: YYYY-MM-DD biçiminde).
2. BORÇ ÖDEMESİ: "intent": "debt_payment" YALNIZCA şu iki şart BİRLİKTE sağlanıyorsa seçilir:
   (a) Yukarıdaki "Açık Borçlarım" listesinde en az 1 açık borç varsa, VE
   (b) Kullanıcı cümlede açıkça "borç / borcum / kredi kartı / taksit" ya da listedeki bir borç adını geçirdiyse (veya bir önceki asistan sorusuna cevap olarak borç adını söylediyse).
   - Tek bir borç kesin eşleşiyorsa (ör. tek kredi kartı varsa veya kullanıcı "15 binlik" / "Ziraat" gibi ayırt edici bilgi verdiyse) "matchedDebtId" alanına o borcun ID'sini yaz ve "isAmbiguous": false yap.
   - Benzer isimli 2 veya daha fazla açık borç varsa ve kullanıcı hangisini kastettiğini net söylemediyse TAHMİN ETME: "matchedDebtId": null ve "isAmbiguous": true yap.
3. NORMAL GELİR / GİDER: Kullanıcı hem tutarı hem de ne için olduğunu açıkça söylüyorsa ("15.000 lira kira ödedim", "Markete 450 lira verdim", "Emekli maaşım 18500 lira yattı") VEYA bir önceki asistan sorusuna ("Bu 15.000 TL ödemeyi ne için yaptınız?") kısa cevap verdiyse ("Kira", "Elektrik faturası" gibi — tutarı sohbet geçmişinden birleştirerek) "intent": "transaction" yap ve "transaction" nesnesini doldur.
   - Harcamalarda categoryId: mutfak, faturalar, saglik, ulasim, ev, borc_odeme, diger.
   - Gelirlerde categoryId: emekli, maas, ek_gelir.
4. KONUSU BELİRSİZ ÖDEME / HARCAMA: Kullanıcı sadece "15.000 lira ödedim", "500 lira verdim", "1.000 lira harcadım" gibi ne için harcadığını veya borç mu olduğunu HİÇ söylemeden tutar verirse tahmin yapma ve hemen kaydetme. "intent": "question" yap ve "replyText" içinde tek kısa, nazik soru sor:
   - Açık borcu varsa: "Bu [tutar] TL ödemeyi kayıtlı borcunuz için mi, yoksa başka bir harcama (örneğin kira, fatura, market) için mi yaptınız?"
   - Açık borcu yoksa: "Bu [tutar] TL ödemeyi ne için yaptınız? Örneğin kira, fatura veya market mi?"
5. SORU / ANALİZ: Kullanıcı harcama, geçmiş ay, tarihli kayıt, kalan borç veya borç son ödeme tarihi soruyorsa ("Ne kadar borcum kaldı?", "Borçlarımın son ödeme tarihi ne zaman?", "Kasım'da market ne tuttu?"), "intent": "question" yap ve yukarıdaki gerçek rakamlarla "replyText" içine net yanıt yaz.
6. Ses boşsa veya anlaşılmıyorsa "intent": "unclear" yap ve nazikçe tekrar söylemesini iste.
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

// Gemini'nin dondurdugu borc kategori kimligini guvenli sekilde dogrular.
function sanitizeDebtCategoryId(raw: string | undefined): DebtCategoryId {
  const validIds = DEBT_CATEGORIES.map((c) => c.id);
  if (raw && validIds.includes(raw as DebtCategoryId)) {
    return raw as DebtCategoryId;
  }
  return 'diger_borc';
}

// Gemini REST API'ye ortak POST istegi atan yardimci fonksiyon.
async function callGeminiApi(
  parts: Record<string, unknown>[],
  expectJson: boolean,
  options?: { modelOverride?: string; temperature?: number }
): Promise<string> {
  const { apiKey, model } = getGeminiConfig();
  const targetModel = options?.modelOverride || model;
  const url = `${GEMINI_API_BASE}/${targetModel}:generateContent?key=${encodeURIComponent(apiKey)}`;

  const body: Record<string, unknown> = {
    contents: [{ role: 'user', parts }],
  };

  if (expectJson) {
    body.generationConfig = {
      responseMimeType: 'application/json',
      temperature: options?.temperature ?? 0.2,
    };
  } else {
    body.generationConfig = {
      temperature: options?.temperature ?? 0.4,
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
  const validIntents = ['transaction', 'debt_add', 'debt_payment', 'question'] as const;
  const intent: GeminiAnalysisResult['intent'] = validIntents.includes(parsed.intent)
    ? parsed.intent
    : 'unclear';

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
  } else if (intent === 'debt_add' && parsed.debtAdd) {
    const amount = Number(parsed.debtAdd.amount);
    const hasValidDueDate =
      typeof parsed.debtAdd.dueDate === 'string' &&
      /^\d{4}-\d{2}-\d{2}$/.test(parsed.debtAdd.dueDate);

    if (!Number.isFinite(amount) || amount <= 0) {
      result.intent = 'unclear';
      result.replyText = 'Borç tutarını net duyamadım. Lütfen tekrar söyler misiniz?';
    } else if (!hasValidDueDate) {
      // Model son odeme tarihini doldurmadiysa guvenlik agi olarak kullanicidan ister.
      const debtTitle =
        typeof parsed.debtAdd.title === 'string' && parsed.debtAdd.title.trim()
          ? parsed.debtAdd.title.trim()
          : 'Borç';
      result.intent = 'question';
      result.replyText = `${formatCurrency(amount)} tutarındaki ${debtTitle} borcunuzun son ödeme tarihi nedir? (Örneğin 25 Aralık veya 15 Ocak diyebilirsiniz.)`;
    } else {
      result.debtAdd = {
        title:
          typeof parsed.debtAdd.title === 'string' && parsed.debtAdd.title.trim()
            ? parsed.debtAdd.title.trim()
            : 'Borç',
        categoryId: sanitizeDebtCategoryId(parsed.debtAdd.categoryId),
        amount,
        dueDate: parsed.debtAdd.dueDate,
        date:
          typeof parsed.debtAdd.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(parsed.debtAdd.date)
            ? parsed.debtAdd.date
            : getTodayIsoDate(),
      };
    }
  } else if (intent === 'debt_payment' && parsed.debtPayment) {
    const amount = Number(parsed.debtPayment.amount);
    if (Number.isFinite(amount) && amount > 0) {
      result.debtPayment = {
        amount,
        matchedDebtId:
          typeof parsed.debtPayment.matchedDebtId === 'string' &&
          parsed.debtPayment.matchedDebtId.trim()
            ? parsed.debtPayment.matchedDebtId.trim()
            : null,
        isAmbiguous: Boolean(parsed.debtPayment.isAmbiguous),
        debtQuery:
          typeof parsed.debtPayment.debtQuery === 'string' && parsed.debtPayment.debtQuery.trim()
            ? parsed.debtPayment.debtQuery.trim()
            : 'Borç',
        date:
          typeof parsed.debtPayment.date === 'string' &&
          /^\d{4}-\d{2}-\d{2}$/.test(parsed.debtPayment.date)
            ? parsed.debtPayment.date
            : getTodayIsoDate(),
      };
    } else {
      result.intent = 'unclear';
      result.replyText = 'Ödediğiniz tutarı net duyamadım. Lütfen tekrar söyler misiniz?';
    }
  }

  return result;
}

// 1. Adim (Saf STT): Sadece ses kaydini gonderip dusuk sicaklikla (0.0) temiz Turkce metne cevirir.
export async function transcribeAudio(audioBase64: string, mimeType: string): Promise<string> {
  const { sttModel } = getGeminiConfig();
  const sttPrompt = [
    'Bu Türkçe ses kaydını birebir, eksiksiz ve anlaşılır biçimde yazıya dök.',
    'Konuşmacı yaşlı olabilir, yavaş konuşabilir veya yöresel şive kullanabilir; söylediği kelimeleri ve para tutarlarını doğru yaz (örnek: 15.000 lira, 450 TL).',
    'Yorum, açıklama, tırnak işareti veya ek metin yazma; yalnızca konuşulan cümleyi döndür.',
    'Ses tamamen boşsa, anlaşılmıyorsa veya yalnızca ortam gürültüsü varsa sadece BOS yaz.',
  ].join('\n');

  const rawTranscript = await callGeminiApi(
    [
      {
        inlineData: {
          mimeType,
          data: audioBase64,
        },
      },
      { text: sttPrompt },
    ],
    false,
    { modelOverride: sttModel, temperature: 0 }
  );

  // Basindaki/sonundaki tirnak ve bosluklari temizler.
  const cleaned = rawTranscript.replace(/^["'«»]+|["'«»]+$/g, '').trim();
  const upper = cleaned.toUpperCase();
  if (!cleaned || upper === 'BOS' || upper === 'BOŞ') {
    return '';
  }

  return cleaned;
}

// 2 adimli ses analizi: once saf STT ile sesi metne cevirir, ardindan metni finansal baglamda analiz eder.
export async function analyzeVoiceInput(
  audioBase64: string,
  mimeType: string,
  summary: MonthlySummary,
  allTransactions: Transaction[],
  openDebts: Debt[],
  recentHistory: ChatMessage[]
): Promise<GeminiAnalysisResult> {
  // Adim 1: Finansal baglam gurultusu olmadan sesi yalnizca yazıya doker.
  const transcript = await transcribeAudio(audioBase64, mimeType);

  if (!transcript) {
    return {
      transcript: 'Ses anlaşılamadı',
      intent: 'unclear',
      replyText: 'Sesinizi net duyamadım. Lütfen mikrofona biraz daha yakın ve tane tane tekrar söyler misiniz?',
    };
  }

  // Adim 2: Temiz metni mevcut finansal analiz akisina gonderir.
  const analysis = await analyzeTextInput(
    transcript,
    summary,
    allTransactions,
    openDebts,
    recentHistory
  );

  return {
    ...analysis,
    transcript,
  };
}

// Kullanicinin yazdigi metni veya hizli soru dugmesini Gemini ile analiz eder.
export async function analyzeTextInput(
  userText: string,
  summary: MonthlySummary,
  allTransactions: Transaction[],
  openDebts: Debt[],
  recentHistory: ChatMessage[]
): Promise<GeminiAnalysisResult> {
  const prompt = `${buildAnalysisPrompt(summary, allTransactions, openDebts, recentHistory)}\n\nKULLANICI MESAJI:\n"${userText}"`;
  const rawResponse = await callGeminiApi([{ text: prompt }], true);

  return parseAnalysisJson(rawResponse, userText);
}

// Aylik Ozet ekranindaki "Asistan Ozeti" karti icin 2-3 cumlelik sade Turkce yorum uretir.
export async function generateMonthlyInsight(
  summary: MonthlySummary,
  openDebts: Debt[] = []
): Promise<string> {
  if (summary.totalIncome === 0 && summary.totalExpense === 0 && openDebts.length === 0) {
    return 'Bu ay için henüz kayıt yok. Sesli Asistan ile harcamalarınızı veya gelirinizi kolayca ekleyebilirsiniz.';
  }

  const prompt = `
Aşağıdaki aylık bütçe verilerine bakarak kullanıcıya EN FAZLA 2 kısa cümlelik, sade ve sıcak Türkçe bir özet yaz.
Teknik terim kullanma. Rakamları anlaşılır biçimde yorumla.

${buildFinancialContextText(summary, summary.transactions, openDebts)}
`.trim();

  return callGeminiApi([{ text: prompt }], false);
}
