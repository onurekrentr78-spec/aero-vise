# AeroVise — Yapay Zeka Destekli Rüzgar Enerjisi Fizibilite Platformu

**AeroVise**, bireysel yatırımcılar, sanayi tesisleri ve enerji geliştiricileri için geliştirilmiş, harita ve canlı veri destekli rüzgar enerjisi ön fizibilite ve karar destek platformudur.

## Özellikler

- **Fizik ve Üretim Motoru (`windPhysics.ts`):** Seçilen koordinat veya parsel için rüzgar hızı, yükseklik düzeltmesi, Weibull dağılımı ve özel türbin güç eğrileriyle yıllık üretim (AEP) tahmini.
- **2026 Türkiye Finans ve EPİAŞ Entegrasyonu:** Piyasa takas fiyatı, teşvik/mahsuplaşma senaryoları, nakit akışı, geri ödeme süresi ve duyarlılık analizleri.
- **Yakındaki Aktif Santraller (`NearbyWindFarmsPanel` & `globalWindFarms.ts`):** Global Wind Farms veri seti üzerinden belirli yarıçaptaki (50 km – Tüm Türkiye) mevcut santrallerin harita ve üretim karşılaştırması.
- **Site Hunter (Saha Avcısı):** Bölgedeki en yüksek rüzgar potansiyeline sahip noktaları otomatik tarama.
- **Tapu / Parsel Geometrisi:** Parsel verisi yükleme ve harita (Leaflet / Türkiye haritası) üzerinde saha analizi.
- **Lite & Pro Arayüz + Karşılaştırma:** Hızlı özet görünümü (Lite) ve detaylı mühendislik/grafik çalışma alanı (Pro), çoklu analiz karşılaştırma ve bulut geçmişi (Firebase).
- **Yapay Zeka Danışmanı & PDF Raporu:** Teknik terim açıklamaları, bağlamsal AI sohbet asistanı (`FloatingAiChat`) ve indirilebilir Türkçe PDF fizibilite raporu.

## Teknolojiler

- **Frontend:** React, TypeScript, Vite, Tailwind CSS, Leaflet
- **Backend / Sunucu:** TypeScript (`server.ts`), Node.js / Bun
- **Veri & Altyapı:** Open-Meteo, EPİAŞ Şeffaflık Platformu verileri, Global Wind Farms veri seti, Firebase Auth & Firestore

## Kurulum ve Çalıştırma

Projeyi bilgisayarınızda yerel olarak çalıştırmak için **Node.js (v18+)** ve **npm** kurulu olmalıdır.

1. **Depoyu klonlayın ve proje klasörüne girin:**
   ```bash
   git clone https://github.com/onurekrentr78-spec/aero-vise.git
   cd aero-vise
   ```

2. **Bağımlılıkları yükleyin:**
   ```bash
   npm install
   ```

3. **Ortam değişkenlerini ayarlayın:**
   Proje kök dizinindeki `.env.example` dosyasını `.env` olarak kopyalayın ve gerekli API anahtarlarını doldurun.

4. **Geliştirme sunucusunu başlatın:**
   ```bash
   npm run dev
   ```

5. **Uygulamayı açın:**
   Tarayıcınızdan `http://localhost:3000` adresine giderek uygulamayı kullanmaya başlayabilirsiniz.

*(İsteğe bağlı: Bun kullanıyorsanız `bun install` ve `bun run dev` komutlarını da kullanabilirsiniz.)*

## Takım

- **Onur Ekren**
- **Emirhan Ünal**
- **Mert Yılmaz Yıldırım**
- **Ayşe Sıla Akyavuz**

> **Hackathon 2053** — Karabük Üniversitesi Yapay Zeka Kulübü