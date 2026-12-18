---
name: "Akrep Tasarım Sistemi"
description: "Yaşlılar ve teknolojiye uzak kullanıcılar başta olmak üzere herkes için yüksek kontrastlı, ses odaklı ve sade finansal takip arayüzü tasarım sistemi."
---

## Overview

**Akrep**, konuşarak gelir-gider takibi ve harcama analizi yapılmasını sağlayan, erişilebilirliği en üst düzeyde tutan bir mobil uygulama tasarım sistemidir.

- **Hedef Kitle ve Duygu:** Başta yaşlılar ve akıllı telefon kullanımına yabancı kişiler olmak üzere herkes için güven veren, sakin, sabırlı ve hata yapmaktan korkutmayan bir deneyim sunar.
- **Tasarım Dili:** **Yüksek Kontrastlı ve Dokunsal (High-Contrast & Tactile)**. Bulanık cam efektleri, düşük kontrastlı gri yazılar, karmaşık grafikler veya gizli kaydırma hareketleri kesinlikle kullanılmaz. Her buton ve sohbet kutusu kalın çerçevelerle (`2px`), net gölge-altı kenarlarla ve açık etiketlerle dokunulabilir olduğunu belli eder.
- **Dil ve Netlik:** Teknik terimler (STT, LLM, UUID, senkronizasyon vb.) arayüzde asla yer almaz. Her simgenin yanında mutlaka sade Türkçe bir metin etiketi bulunur.

## Brand & Logo

**Akrep** logosu (`uploads/akrep_uygulama_logosu_seffaf-77124f.png`), *"cebinde akrep mi var?"* deyimine atıfla cepten çıkan sevimli bir akrebi, altın parayı ve yükselen finansal grafiği birleştirir. Karşılama ekranında ve üst marka alanında yüksek kontrastlı koyu kobalt çerçeveyle kullanılır.

![Akrep Uygulama Logosu](uploads/akrep_uygulama_logosu_seffaf-77124f.png)

## Colors

Saf beyaz zemin (`#FFFFFF`) üzerinde derin kobalt mavisi (`#003773` / `#164E96`) ana eylem rengi ve derin deniz yeşili (`#006A63`) yardımcı vurgu rengi kullanılır. Tüm metin ve simge eşleşmeleri en az 4.5:1 (ana metinlerde 7.0:1+) kontrast oranını sağlar.

- **Primary:** Ana eylem butonları (Konuşmaya Başla, Onayla ve Kaydet) ve aktif durumlar için kullanılır.
- **Secondary:** Yardımcı eylemler, sesli asistan yanıt kutuları ve bilgi vurguları için kullanılır.
- **Success / Error:** Gelir/onay durumları için koyu yeşil (`#146C2E`), gider/iptal/uyarı durumları için koyu kırmızı (`#BA1A1A`) kullanılır; renk hiçbir zaman tek başına sinyal değildir, her zaman simge ve metinle desteklenir.

```yaml
colors:
  success: "#146C2E"
  on-success: "#FFFFFF"
  success-container: "#D3F2D8"
  on-success-container: "#073B17"
  warning: "#8F4A00"
  on-warning: "#FFFFFF"
  warning-container: "#FFDCBE"
  on-warning-container: "#2E1500"
  light:
    primary: "#003773"
    on-primary: "#FFFFFF"
    primary-container: "#164E96"
    on-primary-container: "#FFFFFF"
    secondary: "#006A63"
    on-secondary: "#FFFFFF"
    secondary-container: "#D2F4EF"
    on-secondary-container: "#00201D"
    tertiary: "#5E2900"
    on-tertiary: "#FFFFFF"
    tertiary-container: "#FFDBC8"
    on-tertiary-container: "#321300"
    error: "#BA1A1A"
    on-error: "#FFFFFF"
    error-container: "#FFDAD6"
    on-error-container: "#410002"
    background: "#FFFFFF"
    on-background: "#191C20"
    surface: "#FFFFFF"
    surface-container-lowest: "#FFFFFF"
    surface-container-low: "#F3F3FA"
    surface-container: "#EDEDF4"
    surface-container-high: "#E2E2E9"
    on-surface: "#191C20"
    on-surface-variant: "#2C303A"
    outline: "#424751"
    outline-variant: "#8D909C"
  dark:
    primary: "#AAC7FF"
    on-primary: "#002F65"
    primary-container: "#164E96"
    on-primary-container: "#FFFFFF"
    secondary: "#80D5CB"
    on-secondary: "#003733"
    secondary-container: "#00504A"
    on-secondary-container: "#B2FFF5"
    tertiary: "#FFB68A"
    on-tertiary: "#522300"
    tertiary-container: "#743500"
    on-tertiary-container: "#FFEDE5"
    error: "#FFB4AB"
    on-error: "#690005"
    error-container: "#93000A"
    on-error-container: "#FFDAD6"
    background: "#111318"
    on-background: "#E2E2E9"
    surface: "#111318"
    surface-container-lowest: "#0C0E13"
    surface-container-low: "#191C20"
    surface-container: "#1E2024"
    surface-container-high: "#282A2F"
    on-surface: "#E2E2E9"
    on-surface-variant: "#C3C6D2"
    outline: "#AAABB1"
    outline-variant: "#5A5E69"
```

## Typography

Başlıklarda okuma akıcılığı yüksek **Lexend**, gövde metinlerinde ve rakamlarda açık harf boşluklarına sahip **Open Sans**, teknik olmayan sabit genişlikli tutar hizalamalarında **Fira Code** kullanılır. Gövde metinleri en az `18px` ve `1.6` satır aralığı ile sola hizalı olarak yazılır; asla iki yana yaslanmaz.

```yaml
typography:
  display-lg:
    fontFamily: "Lexend"
    fontSize: 36px
    fontWeight: 700
    lineHeight: 44px
    letterSpacing: -0.25px
  display-lg-mobile:
    fontFamily: "Lexend"
    fontSize: 30px
    fontWeight: 700
    lineHeight: 38px
    letterSpacing: -0.25px
  headline-lg:
    fontFamily: "Lexend"
    fontSize: 28px
    fontWeight: 700
    lineHeight: 36px
    letterSpacing: 0px
  headline-md:
    fontFamily: "Lexend"
    fontSize: 24px
    fontWeight: 700
    lineHeight: 32px
    letterSpacing: 0px
  title-lg:
    fontFamily: "Lexend"
    fontSize: 20px
    fontWeight: 600
    lineHeight: 28px
    letterSpacing: 0px
  body-lg:
    fontFamily: "Open Sans"
    fontSize: 18px
    fontWeight: 400
    lineHeight: 28px
    letterSpacing: 0px
  body-md:
    fontFamily: "Open Sans"
    fontSize: 16px
    fontWeight: 400
    lineHeight: 26px
    letterSpacing: 0px
  label-lg:
    fontFamily: "Open Sans"
    fontSize: 18px
    fontWeight: 700
    lineHeight: 24px
    letterSpacing: 0.1px
  label-md:
    fontFamily: "Open Sans"
    fontSize: 15px
    fontWeight: 700
    lineHeight: 20px
    letterSpacing: 0.1px
  mono-lg:
    fontFamily: "Fira Code"
    fontSize: 22px
    fontWeight: 700
    lineHeight: 28px
    letterSpacing: 0px
```

## Layout & Spacing

Mobil öncelikli (`390px`) tek sütunlu akış düzeni kullanılır. Yanlış dokunmaları önlemek için etkileşimli öğeler arasında en az `12px`–`16px` boşluk bırakılır; dokunma hedefleri en az `56px` yüksekliğindedir. `8px` tabanlı boşluk ölçeği uygulanır.

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 16px
  gutter-lg: 24px
  gutter-xl: 32px
  section: 40px
  page-margin: 20px
```

## Elevation & Depth

Derinlik için bulanık gölgeler veya yarı saydam cam katmanları yerine **Net Kenarlıklar (Crisp Borders)** ve **Tonal Yüzey Farkları** kullanılır. Sohbet kutuları, özet kartları ve tüm butonlar `2px` kalınlığında belirgin dış çizgi (`outline` veya `primary`) ile çevrelenir. Ana butonlarda fiziksel bir basma hissi veren alt kenar vurgusu tercih edilir.

## Shapes

Yumuşak ama sınırları keskin köşeler kullanılır: kartlar ve sohbet kutuları `16px`–`20px`, birincil butonlar `16px`, mikrofon gibi ana ses düğmeleri tam yuvarlak (`9999px`) formdadır.

```yaml
rounded:
  sm: 8px
  DEFAULT: 12px
  md: 16px
  lg: 20px
  xl: 24px
  full: 9999px
```

## Motion & Micro-interaction

Süsleme amaçlı sürekli dönen veya zıplayan animasyonlar kullanılmaz. Yalnızca kullanıcının dokunduğu veya ses kaydının aktif olduğu anlarda net, sakin ve hızlı durum geçişleri (`150ms`) uygulanır. Sesli geri bildirimler her zaman görsel durum etiketiyle desteklenir.

```yaml
motion:
  state-change:
    duration: 150ms
    delay: 0ms
    timingFunction: ease-out
  surface-enter:
    duration: 200ms
    delay: 0ms
    timingFunction: ease-out
```

## Voice & Content Strategy

- **Ton:** Saygılı, sıcak, sabırlı ve tamamen günlük konuşma dilinde ("Siz" dili veya sıcak samimi yönlendirme).
- **Kısaltma ve Jargon Yasağı:** "STT", "LLM", "UUID", "Senkronize et", "AI Analizi" gibi ifadeler kullanılmaz. Yerine "Sesinizi yazıya döküyoruz", "Yardımcı Asistan", "Cihazınıza özel güvenli başlangıç", "Aylık Harcama Özeti" denir.
- **Eylem Etiketleri:** Her buton ne yapacağını açıkça söyler: "Konuşmaya Başla", "Kaydet ve Onayla", "Tutarı Değiştir", "Geri Al".
- **Sayı ve Tarih Biçimi:** Tüm tutarlar `450,00 TL` biçiminde ve `tabular-nums` ile yazılır; tarihler `18 Aralık 2026` gibi açık ay adıyla gösterilir.

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **List** → `@components/list.html` — `list-single`, `list-two-line`, `list-leading-icon`, `list-trailing-action`, `list-interactive`, `list-interactive-2`
- **Typography** → `@components/typography.html` — `typography-display`, `typography-body`, `typography-label`

## Do's and Don'ts

- **Yap:** Her simgenin yanında mutlaka okunabilir Türkçe metin etiketi göster.
- **Yap:** Sohbet balonlarını kullanıcı (sağda, belirgin kenarlıklı) ve asistan (solda, yüksek kontrastlı yüzey) olarak net ayır.
- **Yapma:** Küçük kapatma çarpıları, gizli kaydırma menüleri, `14px` altı yazılar veya düşük kontrastlı gri alt yazılar kullanma.
- **Yapma:** Giriş/kayıt ekranı ekleme; uygulama cihaz kimliğiyle doğrudan karşılama ekranından başlar.
