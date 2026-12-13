export type Language = 'tr' | 'en';

export interface SiteTranslations {
  nav: {
    analysis: string;
    howItWorks: string;
    sources: string;
    faq: string;
    contact: string;
    themeToDark: string;
    themeToLight: string;
    openMenu: string;
    closeMenu: string;
  };
  hero: {
    headlinePrefix: string;
    headlineRest: string;
    leadBeforeSkyWord: string;
    skyWord: string;
    leadAfterSkyWord: string;
    ctaAnalyze: string;
    sampleTitle: string;
    sampleSubtitle: string;
    sampleOpenLink: string;
    installedPower: string;
    annualProduction: string;
    estPayback: string;
    estRevenue: string;
    yearsUnit: string;
    perYearUnit: string;
    windSpeedLabel: string;
  };
  howItWorks: {
    eyebrow: string;
    leftStatement: string;
    leftSubcopy: string;
    steps: {
      number: string;
      title: string;
      description: string;
      detail: string;
      isReport?: boolean;
    }[];
    reportCta: string;
  };
  unifiedModel: {
    eyebrow: string;
    heading: string;
    description: string;
    ctaParcel: string;
    pillars: {
      number: string;
      title: string;
      description: string;
    }[];
    sourcesHeading: string;
    sourcesList: {
      name: string;
      scope: string;
    }[];
  };
  faq: {
    heading: string;
    subtitle: string;
    items: {
      question: string;
      answer: string;
    }[];
  };
  footer: {
    tagline: string;
    contactLabel: string;
    copyEmail: string;
    copied: string;
    reopenAi: string;
    copyright: string;
  };
  analysisPage: {
    backHome: string;
    title: string;
    subtitle: string;
    mapHint: string;
    presetCorridors: string;
    coordinatesLabel: string;
    latLabel: string;
    lngLabel: string;
    applyCoords: string;
    coordErrorEmpty: string;
    coordErrorRange: string;
    parametersHeading: string;
    turbineModel: string;
    turbineCount: string;
    hubHeight: string;
    terrainClass: string;
    tariffLabel: string;
    resultsHeading: string;
    windAtHub: string;
    capacityFactor: string;
    annualProduction: string;
    installedCapacity: string;
    estCapex: string;
    annualNetIncome: string;
    paybackPeriod: string;
    co2Offset: string;
    monthlyProfileTitle: string;
    monthsShort: string[];
    aiReportTitle: string;
    aiReportDesc: string;
    generateAiReport: string;
    generatingAiReport: string;
    strengthsLabel: string;
    considerationsLabel: string;
    nextStepLabel: string;
    exportJson: string;
    resetDefaults: string;
    gradeLabels: {
      A: string;
      B: string;
      C: string;
    };
  };
  aiChat: {
    title: string;
    subtitle: string;
    placeholder: string;
    send: string;
    minimize: string;
    close: string;
    welcomeMessage: string;
    quickPrompts: string[];
    thinking: string;
    launcherLabel: string;
  };
}

export const TRANSLATIONS: Record<Language, SiteTranslations> = {
  tr: {
    nav: {
      analysis: 'Analiz',
      howItWorks: 'Nasıl çalışır',
      sources: 'Kaynak',
      faq: 'SSS',
      contact: 'İletişim',
      themeToDark: 'Gece moduna geç',
      themeToLight: 'Gündüz moduna geç',
      openMenu: 'Menüyü aç',
      closeMenu: 'Menüyü kapat',
    },
    hero: {
      headlinePrefix: 'Rüzgar',
      headlineRest: 'senin için essin',
      leadBeforeSkyWord:
        'Harita üzerinden konumunuzu işaretleyin; türbin kapasitesi, yıllık enerji üretimi ve tahmini amortisman süresini saniyeler içinde ',
      skyWord: 'hesaplayın',
      leadAfterSkyWord: '.',
      ctaAnalyze: 'Analiz Et',
      sampleTitle: 'Örnek Analiz',
      sampleSubtitle: 'Çeşme — Alaçatı Koridoru · 100m Hub',
      sampleOpenLink: 'Haritada aç',
      installedPower: 'Türbin Kapasitesi',
      annualProduction: 'Yıllık Üretim',
      estPayback: 'Tahmini Amortisman',
      estRevenue: 'Yıllık Net Gelir',
      yearsUnit: 'yıl',
      perYearUnit: '/ yıl',
      windSpeedLabel: 'Ort. Rüzgar Hızı',
    },
    howItWorks: {
      eyebrow: 'Nasıl çalışır',
      leftStatement: 'Tüm hesaplamalar, adım adım izlenebilen veri temellerine dayanır.',
      leftSubcopy:
        'Seçtiğiniz koordinatın rüzgar profili, topografik pürüzlülük ve güncel tarife varsayımları şeffaf bir akışta işlenir; karar öncesinde her aşamayı görebilirsiniz.',
      steps: [
        {
          number: '01',
          title: 'Konum İşaretleme',
          description: 'Harita üzerinden parselinizi veya koordinatınızı seçin; irtifa ve arazi sınıfı otomatik eşlenir.',
          detail: 'Enlem / Boylam · Yükseklik · Arazi Pürüzlülüğü',
        },
        {
          number: '02',
          title: 'Rüzgar Katmanı & Hub Profili',
          description: '80m–120m hub yüksekliğine göre dikey rüzgar kayması ve hava yoğunluğu düzeltmesi hesaplanır.',
          detail: 'Weibull Dağılımı · Dikey Kayma (α)',
        },
        {
          number: '03',
          title: 'Türbin & Enerji Modellemesi',
          description: 'Seçilen kurulu güç ve türbin adedi için kapasite faktörü, aylık ve yıllık MWh/GWh üretim çıkarılır.',
          detail: 'Kapasite Faktörü · Mevsimsel Üretim Eğrisi',
        },
        {
          number: '04',
          title: 'Finansal Geri Ödeme Analizi',
          description: 'Yatırım maliyeti (CAPEX), işletme gideri ve seçili para birimine göre tahmini amortisman süresi bulunur.',
          detail: '₺ / $ / € Tarife · Net Nakit Akışı',
        },
        {
          number: '05',
          title: 'Rapor',
          description: 'Tüm teknik ve ekonomik çıktılar, güçlü yönler ve dikkat edilmesi gereken sınırlarla açıklanabilir AI raporunda toplanır.',
          detail: 'Açıklanabilir AI Değerlendirmesi · JSON Özet',
          isReport: true,
        },
      ],
      reportCta: 'Kendi parselin için raporu oluştur',
    },
    unifiedModel: {
      eyebrow: 'Tek model, bütün resim',
      heading: 'Sadece rüzgarı değil, yatırımın bağlamını da gör.',
      description:
        'Bir parselin rüzgar alması tek başına yeterli değildir. AeroVise teknik, çevresel ve ekonomik sinyalleri aynı değerlendirmede buluşturur.',
      ctaParcel: 'Parselimi analiz et',
      pillars: [
        {
          number: '01',
          title: 'Arazi uygunluğu',
          description: 'Arazi niteliği, kullanılabilir alan, eğim ve çevresel katmanlar.',
        },
        {
          number: '02',
          title: 'Teknik potansiyel',
          description: 'Kurulu güç, yıllık üretim ve saha koşullarına göre kapasite tahmini.',
        },
        {
          number: '03',
          title: 'Ekonomik görünüm',
          description: 'Tüketim, tarife ve geri ödeme varsayımlarıyla karar desteği.',
        },
        {
          number: '04',
          title: 'Açıklanabilir rapor',
          description: 'Sonucun nedenlerini ve dikkat edilmesi gereken noktaları özetleyen AI değerlendirmesi.',
        },
      ],
      sourcesHeading: 'Veri ve Metodoloji Kaynakları',
      sourcesList: [
        {
          name: 'Rüzgar Reanaliz & Koridor Katmanları',
          scope: 'ERA5 ve Global Wind Atlas metodolojisi ile 80m–120m dikey rüzgar profili',
        },
        {
          name: 'Topografya & Arazi Örtüsü',
          scope: 'SRTM sayısal yükseklik modeli ve pürüzlülük sınıfı kayıp katsayıları',
        },
        {
          name: 'Tarife & Finansal Varsayımlar',
          scope: 'Kullanıcı tarafından düzenlenebilir kWh tarife, CAPEX/OPEX ve çoklu para birimi dönüşümü',
        },
      ],
    },
    faq: {
      heading: 'Sık sorulanlar',
      subtitle: 'AeroVise hızlı bir ilk değerlendirme sunar; sınırları baştan açık tutar.',
      items: [
        {
          question: 'AeroVise hesaplamaları resmi rüzgar ölçüm direği yerine geçer mi?',
          answer:
            'Hayır. AeroVise yatırım öncesi hızlı eleme ve ön fizibilite içindir. Nihai finansman ve lisanslama süreçleri için sahada en az 12 aylık kalibreli rüzgar ölçüm direği (met mast) veya LiDAR verisi gerekir.',
        },
        {
          question: 'Hesaplamalarda hangi fiziksel değişkenler dikkate alınıyor?',
          answer:
            'Koordinata bağlı referans rüzgar hızı, seçilen hub yüksekliğine göre güç yasası (power-law) dikey rüzgar kayması, irtifa kaynaklı hava yoğunluğu düzeltmesi ve arazi pürüzlülük kayıp katsayıları birlikte modellenir.',
        },
        {
          question: 'Para birimini değiştirdiğimde finansal değerler nasıl güncelleniyor?',
          answer:
            'Üst çubuktan ₺, $ veya € seçtiğinizde örnek analiz ve parsel analizindeki yatırım maliyeti, tarife ve yıllık net gelir değerleri anında seçili para birimine dönüştürülür.',
        },
        {
          question: 'Açıklanabilir AI raporu ne üretir ve özelleştirilebilir mi?',
          answer:
            'AI değerlendirmesi seçtiğiniz parselin koordinatlarını ve hesaplanan teknik/ekonomik metriklerini okuyarak güçlü yönleri, riskleri ve sonraki saha adımlarını özetler. Sağ alttaki AI asistanının prompt ayarlarını dilediğiniz gibi düzenleyebilirsiniz.',
        },
        {
          question: 'Kendi harita katmanlarımızı veya türbin verilerimizi sisteme ekleyebilir miyiz?',
          answer:
            'Evet. Navigasyon, ana sayfa, parsel analiz motoru ve AI asistanı ayrı modüller halinde kurgulandığı için yeni türbin eğrileri, harita sağlayıcıları veya tarife API’leri kolayca entegre edilebilir.',
        },
      ],
    },
    footer: {
      tagline: 'Rüzgar enerjisi yatırımları için şeffaf ön fizibilite ve karar desteği.',
      contactLabel: 'İletişim',
      copyEmail: 'Kopyala',
      copied: 'Kopyalandı',
      reopenAi: 'AI Asistanı Aç',
      copyright: '© 2026 AeroVise. Tüm hakları saklıdır.',
    },
    analysisPage: {
      backHome: 'Ana sayfaya dön',
      title: 'Parsel Rüzgar Analizi',
      subtitle: 'Haritada bir nokta seçin veya koordinat girin; kapasite, üretim ve amortisman anında hesaplansın.',
      mapHint: 'Konum seçmek için harita üzerine tıklayın veya hazır bir rüzgar koridoru seçin.',
      presetCorridors: 'Öne Çıkan Koridorlar',
      coordinatesLabel: 'Koordinat Girişi',
      latLabel: 'Enlem (Lat)',
      lngLabel: 'Boylam (Lng)',
      applyCoords: 'Uygula',
      coordErrorEmpty: 'Lütfen enlem ve boylam değerlerini girin.',
      coordErrorRange: 'Geçerli bir koordinat aralığı girin (Enlem -85..85, Boylam -180..180).',
      parametersHeading: 'Saha & Türbin Parametreleri',
      turbineModel: 'Türbin Sınıfı',
      turbineCount: 'Türbin Adedi',
      hubHeight: 'Hub Yüksekliği',
      terrainClass: 'Arazi Pürüzlülüğü',
      tariffLabel: 'Elektrik Satış Tarifesi (kWh)',
      resultsHeading: 'Ön Fizibilite Çıktısı',
      windAtHub: 'Hub Rüzgar Hızı',
      capacityFactor: 'Kapasite Faktörü',
      annualProduction: 'Yıllık Enerji Üretimi',
      installedCapacity: 'Kurulu Güç',
      estCapex: 'Tahmini Yatırım (CAPEX)',
      annualNetIncome: 'Yıllık Net Gelir',
      paybackPeriod: 'Tahmini Amortisman',
      co2Offset: 'Yıllık CO₂ Azaltımı',
      monthlyProfileTitle: 'Mevsimsel Aylık Üretim Profili (MWh)',
      monthsShort: ['Oca', 'Şub', 'Mar', 'Nis', 'May', 'Haz', 'Tem', 'Ağu', 'Eyl', 'Eki', 'Kas', 'Ara'],
      aiReportTitle: '04. Açıklanabilir AI Raporu',
      aiReportDesc: 'Seçili parsel verilerine göre saha güçlü yönleri, sınırlar ve sonraki adım önerisini üretin.',
      generateAiReport: 'AI Değerlendirmesi Oluştur',
      generatingAiReport: 'Değerlendiriliyor...',
      strengthsLabel: 'Güçlü Yönler',
      considerationsLabel: 'Dikkat Edilmesi Gerekenler',
      nextStepLabel: 'Önerilen Sonraki Adım',
      exportJson: 'Raporu İndir (JSON)',
      resetDefaults: 'Varsayılana Sıfırla',
      gradeLabels: {
        A: 'Yüksek Rüzgar Potansiyeli',
        B: 'Dengeli / Orta-Üst Potansiyel',
        C: 'Seçici / Detaylı Ölçüm Gerekli',
      },
    },
    aiChat: {
      title: 'AeroVise AI',
      subtitle: 'Rüzgar Enerjisi Asistanı',
      placeholder: 'Parsel, türbin veya amortisman hakkında sorun...',
      send: 'Gönder',
      minimize: 'Küçült',
      close: 'Kapat',
      welcomeMessage:
        'Merhaba! Ben AeroVise AI. Rüzgar hızı, türbin kapasitesi, tarife veya amortisman hesabıyla ilgili sorularınızı yanıtlayabilirim.',
      quickPrompts: [
        'Çeşme için 3.6 MW türbin mantıklı mı?',
        'Hub yüksekliği üretimi nasıl etkiler?',
        'Amortisman süresini kısaltan faktörler neler?',
      ],
      thinking: 'Yanıt hazırlanıyor...',
      launcherLabel: 'AeroVise AI Asistanı aç',
    },
  },
  en: {
    nav: {
      analysis: 'Analysis',
      howItWorks: 'How it works',
      sources: 'Sources',
      faq: 'FAQ',
      contact: 'Contact',
      themeToDark: 'Switch to night mode',
      themeToLight: 'Switch to day mode',
      openMenu: 'Open menu',
      closeMenu: 'Close menu',
    },
    hero: {
      headlinePrefix: 'Let the wind',
      headlineRest: 'blow for you',
      leadBeforeSkyWord:
        'Pin your location on the map; estimate turbine capacity, annual energy yield, and projected payback period ',
      skyWord: 'calculate',
      leadAfterSkyWord: ' in seconds.',
      ctaAnalyze: 'Start Analysis',
      sampleTitle: 'Sample Analysis',
      sampleSubtitle: 'Cesme — Alacati Corridor · 100m Hub',
      sampleOpenLink: 'Open on map',
      installedPower: 'Turbine Capacity',
      annualProduction: 'Annual Yield',
      estPayback: 'Est. Payback',
      estRevenue: 'Annual Net Cashflow',
      yearsUnit: 'yrs',
      perYearUnit: '/ yr',
      windSpeedLabel: 'Mean Wind Speed',
    },
    howItWorks: {
      eyebrow: 'How it works',
      leftStatement: 'Every calculation rests on transparent, step-by-step data foundations.',
      leftSubcopy:
        'From coordinate wind profiles and terrain roughness to tariff assumptions, every stage of the feasibility pipeline stays visible before you decide.',
      steps: [
        {
          number: '01',
          title: 'Pin Parcel Location',
          description: 'Select your parcel on the map or enter coordinates; elevation and surface roughness are mapped automatically.',
          detail: 'Lat / Lng · Elevation · Surface Roughness',
        },
        {
          number: '02',
          title: 'Wind Layer & Hub Shear',
          description: 'Vertical wind shear across 80m–120m hub heights and altitude air-density adjustments are applied.',
          detail: 'Weibull Profile · Shear Exponent (α)',
        },
        {
          number: '03',
          title: 'Turbine & Yield Modeling',
          description: 'Capacity factor plus monthly and annual MWh/GWh generation are computed for your rated turbine setup.',
          detail: 'Capacity Factor · Seasonal Generation Curve',
        },
        {
          number: '04',
          title: 'Financial Payback Outlook',
          description: 'CAPEX, annual OPEX, and electricity tariffs in your active currency yield a clear payback estimate.',
          detail: 'TRY / USD / EUR Tariff · Net Cashflow',
        },
        {
          number: '05',
          title: 'Report',
          description: 'Technical and financial metrics converge in an explainable AI assessment highlighting strengths and boundaries.',
          detail: 'Explainable AI Evaluation · JSON Export',
          isReport: true,
        },
      ],
      reportCta: 'Generate report for your parcel',
    },
    unifiedModel: {
      eyebrow: 'One model, the complete picture',
      heading: 'See not just the wind, but the context of your investment.',
      description:
        'High wind speed alone is never enough. AeroVise brings technical, environmental, and economic signals together in a single evaluation.',
      ctaParcel: 'Analyze my parcel',
      pillars: [
        {
          number: '01',
          title: 'Land suitability',
          description: 'Land characteristics, usable footprint, slope, and environmental layers.',
        },
        {
          number: '02',
          title: 'Technical potential',
          description: 'Installed capacity, annual yield, and site-specific capacity factor estimate.',
        },
        {
          number: '03',
          title: 'Economic outlook',
          description: 'Decision support grounded in consumption, tariff, and payback assumptions.',
        },
        {
          number: '04',
          title: 'Explainable report',
          description: 'AI evaluation summarizing the reasoning behind the result and key caveats.',
        },
      ],
      sourcesHeading: 'Data & Methodology Sources',
      sourcesList: [
        {
          name: 'Wind Reanalysis & Corridor Layers',
          scope: '80m–120m vertical wind profiles aligned with ERA5 and Global Wind Atlas methodology',
        },
        {
          name: 'Topography & Land Cover',
          scope: 'SRTM elevation density corrections and terrain roughness loss coefficients',
        },
        {
          name: 'Tariff & Financial Assumptions',
          scope: 'Editable kWh tariffs, CAPEX/OPEX benchmarks, and real-time multi-currency conversion',
        },
      ],
    },
    faq: {
      heading: 'Frequently asked questions',
      subtitle: 'AeroVise provides a rapid first assessment and keeps its boundaries transparent from the start.',
      items: [
        {
          question: 'Does AeroVise replace an on-site meteorological mast measurement?',
          answer:
            'No. AeroVise is designed for rapid early-stage screening and pre-feasibility. Bankable financing and permitting still require at least 12 months of calibrated on-site met mast or LiDAR measurement.',
        },
        {
          question: 'Which physical parameters are modeled in the calculation?',
          answer:
            'Coordinate-derived reference wind speed, power-law vertical wind shear to your chosen hub height, altitude air density adjustment, and terrain roughness loss factors are computed together.',
        },
        {
          question: 'How does switching currencies in the header work?',
          answer:
            'Selecting TRY (₺), USD ($), or EUR (€) immediately converts CAPEX, tariffs, and annual net revenue across both the landing sample and the full parcel analyzer.',
        },
        {
          question: 'What does the explainable AI report generate, and can it be customized?',
          answer:
            'The AI evaluation reads your selected coordinates and calculated engineering metrics to produce strengths, caveats, and concrete next steps. You can also edit the floating AI assistant prompt directly from its settings panel.',
        },
        {
          question: 'Can we extend AeroVise with custom GIS layers or turbine power curves later?',
          answer:
            'Yes. Navigation, landing sections, wind physics, map controls, and the AI assistant are built as separate modules so you can swap data providers or extend features independently.',
        },
      ],
    },
    footer: {
      tagline: 'Transparent pre-feasibility and decision support for wind energy investments.',
      contactLabel: 'Contact',
      copyEmail: 'Copy',
      copied: 'Copied',
      reopenAi: 'Open AI Assistant',
      copyright: '© 2026 AeroVise. All rights reserved.',
    },
    analysisPage: {
      backHome: 'Back to home',
      title: 'Parcel Wind Analysis',
      subtitle: 'Click anywhere on the map or enter coordinates to compute capacity, yield, and payback instantly.',
      mapHint: 'Click on the map to drop a pin or pick a benchmark wind corridor below.',
      presetCorridors: 'Benchmark Corridors',
      coordinatesLabel: 'Coordinate Input',
      latLabel: 'Latitude',
      lngLabel: 'Longitude',
      applyCoords: 'Apply',
      coordErrorEmpty: 'Please enter both latitude and longitude.',
      coordErrorRange: 'Enter valid coordinates (Lat -85..85, Lng -180..180).',
      parametersHeading: 'Site & Turbine Parameters',
      turbineModel: 'Turbine Class',
      turbineCount: 'Turbine Count',
      hubHeight: 'Hub Height',
      terrainClass: 'Terrain Roughness',
      tariffLabel: 'Electricity Tariff (kWh)',
      resultsHeading: 'Pre-Feasibility Output',
      windAtHub: 'Hub Wind Speed',
      capacityFactor: 'Capacity Factor',
      annualProduction: 'Annual Energy Yield',
      installedCapacity: 'Installed Capacity',
      estCapex: 'Estimated CAPEX',
      annualNetIncome: 'Annual Net Cashflow',
      paybackPeriod: 'Estimated Payback',
      co2Offset: 'Annual CO₂ Offset',
      monthlyProfileTitle: 'Seasonal Monthly Yield Profile (MWh)',
      monthsShort: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
      aiReportTitle: '04. Explainable AI Report',
      aiReportDesc: 'Generate an AI site evaluation covering strengths, caveats, and recommended next steps.',
      generateAiReport: 'Generate AI Evaluation',
      generatingAiReport: 'Evaluating...',
      strengthsLabel: 'Key Strengths',
      considerationsLabel: 'Key Considerations',
      nextStepLabel: 'Recommended Next Step',
      exportJson: 'Export Report (JSON)',
      resetDefaults: 'Reset Defaults',
      gradeLabels: {
        A: 'Strong Wind Potential',
        B: 'Balanced / Moderate-High Potential',
        C: 'Selective / On-Site Measurement Advised',
      },
    },
    aiChat: {
      title: 'AeroVise AI',
      subtitle: 'Wind Energy Assistant',
      placeholder: 'Ask about parcels, turbines, or payback...',
      send: 'Send',
      minimize: 'Minimize',
      close: 'Close',
      welcomeMessage:
        'Hello! I am AeroVise AI. Ask me anything about wind speed, turbine sizing, tariffs, or payback estimates.',
      quickPrompts: [
        'Is a 3.6 MW turbine viable in Cesme?',
        'How does hub height affect annual yield?',
        'What improves wind payback period fastest?',
      ],
      thinking: 'Thinking...',
      launcherLabel: 'Open AeroVise AI Assistant',
    },
  },
};
