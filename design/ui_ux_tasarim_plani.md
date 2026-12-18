# Akrep — UI / UX Tasarım Spesifikasyonu

Bu belge, Figma dosyası (`FlKEZHWKX7zlecEKklfZur`) ve `design/akrep_tasarim_sistemi.md` dokümanının birleştirilmiş nihai tasarım referansıdır. Geliştirme aşamasında tüm ekranlar, bileşenler, renkler, tipografi ve akışlar bu spesifikasyona göre uygulanacaktır.

---

## 1. Tasarım Sistemi Özeti (Design Tokens)

### Renk Paleti (Açık Tema — Varsayılan)
- **Ana (Primary):** `#003773` (üzeri `#FFFFFF`) | Container: `#164E96`
- **İkincil (Secondary):** `#006A63` (üzeri `#FFFFFF`) | Container: `#D2F4EF` (üzeri `#00201D`)
- **Gelir / Başarı (Success):** `#146C2E` | Container: `#D3F2D8` (üzeri `#073B17`)
- **Gider / Hata / İptal (Error):** `#BA1A1A` | Container: `#FFDAD6` (üzeri `#410002`)
- **Uyarı (Warning):** `#8F4A00` | Container: `#FFDCBE` (üzeri `#2E1500`)
- **Zemin ve Yüzeyler:** `#FFFFFF` (background/surface), `#F3F3FA` (surface-container-low), `#EDEDF4` (surface-container), `#E2E2E9` (surface-container-high)
- **Metin ve Kenarlıklar:** `#191C20` (ana metin), `#2C303A` (ikincil metin), `#424751` (outline), `#8D909C` (ayırıcı/outline-variant)
- **Koyu Tema:** `akrep_tasarim_sistemi.md` içindeki `colors.dark` paleti eksiksiz tanımlanacaktır.

### Tipografi
- **Başlıklar:** `Lexend` (`display-lg-mobile: 30/38 Bold`, `headline-md: 24/32 Bold`, `title-lg: 20/28 SemiBold`)
- **Gövde ve Etiketler:** `Open Sans` (`body-lg: 18/28 Regular`, `body-md: 16/26 Regular`, `label-lg: 18/24 Bold`, `label-md: 15/20 Bold`)
- **Tutarlar:** `Fira Code` (`mono-lg: 22/28 Bold`, `tabular-nums`, `450,00 TL` biçimi)

### Geometri, Kenarlık ve Dokunma Hedefleri
- **Sayfa Kenar Boşluğu:** `20px`
- **Bölüm/Kart Aralıkları:** `16px`–`24px`
- **Köşe Yuvarlatma:** Kartlar/sohbet balonları `20px`, butonlar/liste öğeleri `16px`, rozetler `9999px`
- **Derinlik:** Bulanık gölge yok; `2px` net kenarlık ve etkileşimli butonlarda `4px` alt kenarlık (`borderBottomWidth: 4`)
- **Dokunma Yüksekliği:** Birincil butonlar `60px–68px`, ikincil butonlar `52px–56px`, alt menü öğeleri `56px`, üst bar butonları `48px`
- **Dil Kuralları:** Teknik terim (STT, LLM, UUID, senkronizasyon) yok; her simgenin yanında açık Türkçe etiket yer alır.

---

## 2. Figma Ekran Envanteri (5 Ekran + 1 Logo Varlığı)

### Ekran 1: Karşılama ve Başlangıç (`node-id: 1:2`)
- **Amaç:** İlk açılışta güven veren, şifresiz ve ses odaklı kullanımı 2 adımda tanıtan giriş ekranı.
- **Üst Bar:** Sol: Akrep logosu (`48×48`, `radius: 16`) + `Akrep` (`Lexend SemiBold 20px`). Sağ: `Şifresiz` rozeti (`#D2F4EF`, `2px #006A63`).
- **İçerik:**
  - Başlık: *"Hoş Geldiniz, Konuşarak Hesap Tutun"*
  - Açıklama: *"Üyelik veya şifre gerekmez. Sadece konuşarak harcamalarınızı yazdırabilir, paranızın nereye gittiğini kolayca öğrenebilirsiniz."*
  - Adım Kartı 1 (`#F3F3FA`, `2px #424751`): Mavi dairesel mikrofon ikonu + *"1. Düğmeye Basıp Söyleyin"* + `'"Markete 450 lira verdim" demeniz yeterlidir.'`
  - Adım Kartı 2 (`#F3F3FA`, `2px #424751`): Yeşil dairesel onay ikonu + *"2. Onaylayın ve Takip Edin"* + *"Yazılan tutarı kontrol edip tek dokunuşla kaydedin."*
  - Gizlilik Kutusu (`#D2F4EF`, `2px #006A63`, kalkan ikonu): *"Bilgileriniz yalnızca bu telefona özel olarak saklanır. İstediğiniz zaman silebilirsiniz."*
- **Alt Alan:** `Hemen Başla` birincil butonu (`#003773`, `min-h: 64px`, `border-b-4`) + *"Devam etmek için yukarıdaki mavi kutuya dokunun."* notu.
- **UX Davranışı:** İlk açılışta gösterilir; `Hemen Başla` ile otomatik Firebase Anonymous Auth tamamlanır ve **Sesli Asistan** sekmesine geçilir.

### Ekran 2: Sesli Asistan ve Sohbet (`node-id: 1:48`)
- **Amaç:** Sesle veya yazarak gelir/gider söyleme ve finansal sorular sorma ana ekranı.
- **Paylaşılan Üst Bar:** Akrep logosu (`44×44`) + `Sesli Asistan` + sağda `Yardım` butonu (`min-h: 48px`, `2px #003773`).
- **Sohbet Alanı:**
  - Asistan Balonu (sol): Üstte `Yardımcı Asistan — HH:MM` (`#006A63`), kutu `#F3F3FA`, `2px #424751`, `radius: 20px`.
  - Kullanıcı Balonu (sağ): Üstte `Sizin Sesiniz — HH:MM` (`#003773`), kutu `#003773`, beyaz metin, `radius: 20px`.
  - Durum / Yönlendirme Kartı (`#D2F4EF`, `2px #006A63`): İşlem algılandığında *"Sesiniz anlaşıldı, doğrudan Onay Ekranına yönlendiriliyorsunuz..."*
- **Dokunarak Hemen Sorun:** İki büyük etkileşimli kart (`border-b-4`, `2px #424751`, sağ ok ikonu):
  - *"Bu ay toplam ne kadar harcadım?"*
  - *"Aylık gelirimi eklemek istiyorum"*
- **Alt Sesli Giriş Bölümü:**
  - `Konuşmak İçin Dokunun` butonu (`#003773`, `min-h: 68px`, `border-b-4`). Kayıt aktifken kırmızı/uyarı tonuna ve `"Dinliyorum... Bitirmek İçin Dokunun"` etiketine geçer.
  - Altında durum satırı: *"Durum: Dinlemeye hazır. Yukarıdaki mavi düğmeye dokunun."*
  - Ek olarak metinle yazmak isteyenler için sade bir metin giriş satırı/butonu (sesi ana odak olarak koruyarak).
- **Alt Menü (3 Sekme):** `Asistan` (aktif), `Özet`, `Onay`.

### Ekran 3: Sesli İşlem Onayı (`node-id: 1:118`)
- **Amaç:** Sesle veya metinle algılanan harcama/gelir kaydını veritabanına yazmadan önce kullanıcının netçe görüp onaylaması.
- **Bağlamsal Üst Bar (Alt menü yok):** Solda `Geri Dön` (`min-h: 52px`, `2px #003773`, `border-b-4`), sağda `Kaydı Onayla`.
- **İçerik:**
  - `Sizin Söylediğiniz:` kutusu (`#F3F3FA`, `2px #424751`) — transkript cümlesi.
  - İşlem Özet Kartı (`#FFFFFF`, `2px #003773`, `radius: 20px`, `padding: 26px`):
    - `İşlem Türü` + başlık (ör. `Market Alışverişi`) + rozet (`Harcama` kırmızı veya `Gelir` yeşil).
    - `Tutar:` (`Fira Code Bold 22px`, `450,00 TL`)
    - `Tarih:` (`18 Aralık 2026`)
    - `Bölüm:` (`Mutfak ve Gıda`)
- **Alt Butonlar:**
  - Tam genişlik birincil buton (`#003773`, `min-h: 64px`): `Onayla ve Kaydet`
  - Altında yan yana 2 buton (`min-h: 56px`): `Değiştir` (tutar, başlık, kategori, tarih düzenleme formu açar) ve `İptal Et` (`#FFDAD6`, `#BA1A1A`).
- **Onay Sekmesi Boş Durumu:** Kullanıcı alt menüden doğrudan `Onay` sekmesine geçtiğinde bekleyen sesli işlem yoksa, *"Onay bekleyen yeni bir kaydınız yok"* mesajı ve *"Sesle Kayıt Ekle"* / *"Manuel Kayıt Ekle"* butonları gösterilir.

### Ekran 4: Aylık Özet ve Analiz (`node-id: 1:176`)
- **Amaç:** Aylık toplam gelir, gider, kalan bakiye, yapay zeka özeti ve kategori bazlı harcama kırılımı.
- **Paylaşılan Üst Bar:** Akrep logosu + `Aylık Özet` + `Yardım`.
- **Dönem Satırı:** `Aralık 2026` + `1–18 Aralık`.
- **3 Özet Kartı:**
  1. `Toplam Gelir` (`#D3F2D8`, `2px #146C2E`) + içinde `Gelir Ekle veya Düzenle` butonu (Ekran 5'e yönlendirir).
  2. `Toplam Gider` (`#FFDAD6`, `2px #BA1A1A`).
  3. `Kalan` (`#F3F3FA`, `2px #003773`, kumbara ikonu).
- **Asistan Özeti Kartı (`#F3F3FA`, `2px #424751`):** Ampul ikonu + Gemini'nin mevcut ay verilerinden oluşturduğu sade Türkçe özet.
- **Nereye Harcandı? Listesi:** Kategori kartları (`#FFFFFF`, `2px #424751`, `radius: 16px`), kayıt sayısı ve toplam tutar. Bir kategoriye dokunulduğunda o kategorideki harcamalar listelenip düzenlenebilir veya silinebilir.
- **Alt Alan:** `Sesle Soru Sor` butonu (Asistan sekmesine yönlendirir) + **3 Sekmeli Alt Menü** (`Asistan`, `Özet` aktif, `Onay`).

### Ekran 5: Gelir Ekleme (`node-id: 1:274`)
- **Amaç:** Aylık geliri sesle veya 2 basit adımda elle kaydetme.
- **Bağlamsal Üst Bar (Alt menü yok):** `Geri Dön` + `Gelir Ekle`.
- **İçerik:**
  - Açıklama metni.
  - `Sesle Söyle (Örn: Maaşım 18.500 TL)` butonu (`#D2F4EF`, `2px #006A63`, `border-b-4`, `min-h: 60px`).
  - Form Kartı (`#FFFFFF`, `2px #003773`, `radius: 20px`, `padding: 26px`):
    - `1. Gelir Türünü Seçin`: `Emekli`, `Maaş`, `Ek Gelir` (3 büyük seçim butonu).
    - `2. Aylık Tutar (TL)`: Büyük sayısal giriş alanı (`#F3F3FA`, `2px #424751`, `min-h: 64px`, `Fira Code Bold 22px` + `TL`).
- **Alt Buton:** `Geliri Kaydet` (`#003773`, `min-h: 64px`, `border-b-4`).

### Destekleyici Ekran: Yardım ve Ayarlar (Üst bardaki `Yardım` butonundan açılır)
Figma'daki 3 sekmeli sade alt menüyü bozmadan aşağıdaki işlevleri barındırır:
- Kullanım ipuçları (sesle harcama ve soru örnekleri)
- Erişilebilirlik tercihleri: **Sesli Yanıt Okuma (TTS)** aç/kapa, **Büyük Yazı Modu**, **Koyu / Açık Tema**
- **Hibrit Hesap Yönetimi:** Cihazdaki otomatik anonim hesabı isteğe bağlı **E-posta ve Şifre ile Yedekleme** (`linkWithCredential`) veya mevcut yedekli hesaba giriş yapma
- **Tüm Verilerimi Sil** (çift onaylı güvenli temizleme — Karşılama ekranındaki *"İstediğiniz zaman silebilirsiniz"* sözünü karşılar)

---

## 3. Paylaşılan Bileşen Listesi (`src/components/`)
- `AkrepHeader.tsx` — Logo + ekran başlığı + `Yardım` butonu (veya bağlamsal `Geri Dön` + başlık)
- `BottomTabBar.tsx` — Figma'ya birebir uyumlu 3 sekmeli (`Asistan`, `Özet`, `Onay`) çerçeveli alt menü
- `PrimaryButton.tsx` — `2px` çerçeveli, `4px` alt kenarlıklı dokunsal buton (`primary`, `secondary`, `teal`, `danger` varyantları)
- `InfoCard.tsx` — `2px` çerçeveli yüksek kontrastlı kart (`surface`, `teal`, `success`, `error`, `primaryOutline`)
- `ChatBubble.tsx` — Asistan ve kullanıcı sohbet balonları + zaman etiketi
- `SummaryMetricCard.tsx` — Gelir, Gider ve Kalan özet kartları
- `CategorySpendRow.tsx` — "Nereye Harcandı?" kategori satırı

## 4. Görsel Varlıklar
- `assets/images/akrep-logo.png`: Figma `1:326` (`akrep_uygulama_logosu_seffaf_77124f`) geliştirme başlangıcında projeye indirilecek ve hem uygulama ikonu hem de üst bar logosu olarak kullanılacaktır.
- İkonlar: Figma'daki çizgisel ikonlara birebir karşılık gelen erişilebilir vektör ikonları (`@expo/vector-icons` veya indirilen Figma SVG'leri) kullanılacaktır.
