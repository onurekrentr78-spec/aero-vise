export type TechnicalTermId =
  | 'hub_height'
  | 'motor_generator'
  | 'custom_turbine'
  | 'rotor_diameter'
  | 'weibull'
  | 'hellmann'
  | 'power_density'
  | 'air_density'
  | 'capacity_factor'
  | 'net_aep'
  | 'hourly_net_metering'
  | 'two_x_limit'
  | 'teias_capacity'
  | 'bess'
  | 'capex_opex'
  | 'irr_npv'
  | 'skdm_cbam'
  | 'ipard'
  | 'parcel_polygon'
  | 'tapu_deed';

export interface TechnicalTermEntry {
  id: TechnicalTermId;
  titleTr: string;
  titleEn: string;
  shortTr: string;
  shortEn: string;
}

export const TECHNICAL_TERMS: Record<TechnicalTermId, TechnicalTermEntry> = {
  hub_height: {
    id: 'hub_height',
    titleTr: 'Kule Yüksekliği (Hub Height)',
    titleEn: 'Hub Height',
    shortTr:
      'Türbin kanatlarının bağlandığı rotor merkezinin yerden yüksekliğidir. Yükseklik arttıkça zemin sürtünmesi azalır, rüzgar hızı ve yıllık elektrik üretimi yükselir.',
    shortEn:
      'Distance from ground level to the center of the turbine rotor. Taller towers escape ground friction, capturing stronger, steadier winds and higher annual yield.',
  },
  motor_generator: {
    id: 'motor_generator',
    titleTr: 'Motor / Jeneratör Tipi (PMSG, DFIG, EESG, SCIG)',
    titleEn: 'Generator / Drivetrain Type (PMSG, DFIG, EESG, SCIG)',
    shortTr:
      'Rüzgarın mekanik dönüşünü elektriğe çeviren aktarma ve jeneratör mimarisidir. PMSG dişlisiz ve düşük rüzgarlarda yüksek verimlidir; DFIG sanayi standardı maliyet dengesi sunar.',
    shortEn:
      'The electromechanical drivetrain converting shaft rotation to electricity. PMSG is gearless with strong partial-load efficiency; DFIG is the cost-balanced commercial standard.',
  },
  custom_turbine: {
    id: 'custom_turbine',
    titleTr: 'Özelleştirilebilir Türbin & Motor',
    titleEn: 'Customizable Turbine & Motor',
    shortTr:
      'Standart katalog modelleri dışında elinizdeki tedarikçi teklifine göre anma gücü (kW), rotor çapı (m), cut-in/rated rüzgar hızı, motor tipi ve CAPEX değerlerini serbestçe simüle etmenizi sağlar.',
    shortEn:
      'Lets you model a vendor-specific quote by freely setting rated power (kW), rotor diameter (m), cut-in/rated speeds, generator type, and CAPEX per kW.',
  },
  rotor_diameter: {
    id: 'rotor_diameter',
    titleTr: 'Rotor Çapı (Rotor Ø) ve Süpürme Alanı',
    titleEn: 'Rotor Diameter & Swept Area',
    shortTr:
      'Kanat uçlarının döndüğünde çizdiği dairenin çapıdır. Yakalanan rüzgar enerjisi rotor çapının karesiyle doğru orantılı artar; düşük rüzgarlı sahalarda büyük rotor avantaj sağlar.',
    shortEn:
      'Diameter of the circle swept by the rotating blades. Captured wind energy scales with the square of rotor diameter, making larger rotors valuable at moderate-wind sites.',
  },
  weibull: {
    id: 'weibull',
    titleTr: 'Weibull Dağılımı (k ve A)',
    titleEn: 'Weibull Distribution (k & A)',
    shortTr:
      'Bir sahadaki rüzgar hızlarının yıl boyu hangi sıklıkta estiğini gösteren istatistiksel eğridir. A ölçek parametresi ortalama gücü, k şekil parametresi ise rüzgarın kararlılığını ifade eder.',
    shortEn:
      'Statistical distribution describing how frequently each wind speed occurs over a year. Scale parameter A reflects strength, while shape parameter k reflects steadiness.',
  },
  hellmann: {
    id: 'hellmann',
    titleTr: 'Hellmann Rüzgar Kayma Katsayısı (α)',
    titleEn: 'Hellmann Wind Shear Exponent (α)',
    shortTr:
      'Yerden yükseldikçe rüzgar hızının ne kadar arttığını belirleyen arazi pürüzlülük katsayısıdır. Açık alanlarda ~0,14, ormanlık/engebeli arazilerde 0,20+ değerler alır.',
    shortEn:
      'Terrain roughness exponent governing how rapidly wind speed increases with height. Typically ~0.14 over open plains and 0.20+ over forested or complex terrain.',
  },
  power_density: {
    id: 'power_density',
    titleTr: 'Rüzgar Güç Yoğunluğu (W/m²)',
    titleEn: 'Wind Power Density (W/m²)',
    shortTr:
      'Rotor süpürme alanının her bir metrekaresinden geçen rüzgar enerjisi yoğunluğudur. Rüzgar hızının küpüyle artar; 300 W/m² üzeri sahalar ticari ölçekte güçlü kabul edilir.',
    shortEn:
      'Available wind power passing through each square meter of swept rotor area. It scales with the cube of wind speed; sites above 300 W/m² are generally strong.',
  },
  air_density: {
    id: 'air_density',
    titleTr: 'Hava Yoğunluğu (kg/m³)',
    titleEn: 'Air Density (kg/m³)',
    shortTr:
      'Birim hacimdeki havanın kütlesidir (deniz seviyesinde 1,225 kg/m³). Rakım ve sıcaklık arttıkça hava yoğunluğu düşer ve aynı rüzgar hızında üretilen güç orantılı olarak azalır.',
    shortEn:
      'Mass of air per cubic meter (1.225 kg/m³ at sea level). Higher elevation or warmer air lowers density, proportionally reducing turbine output at the same wind speed.',
  },
  capacity_factor: {
    id: 'capacity_factor',
    titleTr: 'Kapasite Faktörü (%)',
    titleEn: 'Capacity Factor (%)',
    shortTr:
      'Santralin bir yılda ürettiği gerçek enerjinin, yılın 8.760 saatinde tam güç çalışsaydı üreteceği teorik enerjiye oranıdır. Kara tipi RES projelerinde %25–%45 arası tipiktir.',
    shortEn:
      'Ratio of actual annual energy produced to the theoretical maximum at full rated power for 8,760 hours. Onshore wind farms typically achieve 25%–45%.',
  },
  net_aep: {
    id: 'net_aep',
    titleTr: 'Yıllık Net Enerji Üretimi (Net AEP)',
    titleEn: 'Net Annual Energy Production (Net AEP)',
    shortTr:
      'Türbin iz (wake) kaybı, elektrik/trafo kayıpları ve bakım duruşları düşüldükten sonra şebekeye veya tesisinize aktarılan yıllık net elektrik miktarıdır (MWh/yıl).',
    shortEn:
      'Annual electricity delivered after subtracting wake interference, electrical/transformer losses, and scheduled availability downtime (MWh/year).',
  },
  hourly_net_metering: {
    id: 'hourly_net_metering',
    titleTr: 'Saatlik Mahsuplaşma (5.1.h)',
    titleEn: 'Hourly Net-Metering (5.1.h)',
    shortTr:
      'Üretilen elektriğin aynı saat içindeki tesis tüketiminizden doğrudan düşülmesidir. Saatlik üretim tüketimi aşarsa fazlası şebekeye satılır veya 2× sınırına göre değerlendirilir.',
    shortEn:
      'Matching turbine output against facility demand hour-by-hour. Direct self-consumption offsets retail tariff immediately, while hourly surplus follows grid export rules.',
  },
  two_x_limit: {
    id: 'two_x_limit',
    titleTr: 'Lisanssız 2× Tüketim Limiti',
    titleEn: 'Unlicensed 2× Consumption Cap',
    shortTr:
      'Türkiye 5.1.h lisanssız elektrik mevzuatında yıllık toplam üretimin tesisin yıllık elektrik tüketiminin 2 katını aşması durumunda aşan kısmın YEKDEM’e bedelsiz katkı sayılması kuralıdır.',
    shortEn:
      'Under Turkish 5.1.h unlicensed rules, annual generation exceeding twice the facility’s annual consumption cannot earn export revenue and transfers to the grid without payment.',
  },
  teias_capacity: {
    id: 'teias_capacity',
    titleTr: 'TEİAŞ Trafo Merkezi Kapasitesi',
    titleEn: 'TEİAŞ Substation Grid Capacity',
    shortTr:
      'Santralin bağlanacağı bölgesel trafo merkezinde şebekeye elektrik verebilmek için ayrılmış boş bağlantı kapasitesidir. Kapasite doluysa sıfır ihracat + batarya (BESS) gerekir.',
    shortEn:
      'Available hosting capacity at the nearest regional substation. When substations are congested, zero-export control paired with BESS may be required.',
  },
  bess: {
    id: 'bess',
    titleTr: 'Sıfır İhracat + Batarya (BESS)',
    titleEn: 'Zero-Export + Battery Storage (BESS)',
    shortTr:
      'Şebekeye elektrik basmadan (0 ihracat) üretim fazlasını batarya sisteminde depolayıp tesis tüketiminin yüksek olduğu saatlerde kullanma stratejisidir.',
    shortEn:
      'Storing surplus wind generation in a battery bank without exporting power to the grid, then discharging it during high-demand hours to maximize self-consumption.',
  },
  capex_opex: {
    id: 'capex_opex',
    titleTr: 'CAPEX ve OPEX',
    titleEn: 'CAPEX & OPEX',
    shortTr:
      'CAPEX türbin, kule, temel, nakliye ve şebeke bağlantısını kapsayan tek seferlik ilk yatırım maliyetidir. OPEX ise yıllık bakım, sigorta ve işletme giderleridir.',
    shortEn:
      'CAPEX is the upfront capital cost (turbine, tower, foundation, grid hookup). OPEX is the recurring annual cost for maintenance, insurance, and operations.',
  },
  irr_npv: {
    id: 'irr_npv',
    titleTr: 'IRR (İç Verim Oranı) ve NPV (Net Bugünkü Değer)',
    titleEn: 'IRR & NPV',
    shortTr:
      'IRR projenin 20 yıl boyunca sağladığı yıllık bileşik getiri oranıdır. NPV ise gelecekteki tüm nakit akışlarının iskonto edilerek bugünkü para değerine indirgenmiş net kazancıdır.',
    shortEn:
      'IRR is the annualized compound return of the project over its 20-year life. NPV is the present value of all future net cash flows minus initial CAPEX.',
  },
  skdm_cbam: {
    id: 'skdm_cbam',
    titleTr: 'SKDM / CBAM (Sınırda Karbon Düzenlemesi)',
    titleEn: 'CBAM (Carbon Border Adjustment Mechanism)',
    shortTr:
      'Avrupa Birliği’ne ihracat yapan sanayi tesislerinin gömülü karbon emisyonları için ödeyeceği sınırda karbon vergisidir. Kendi rüzgar elektriğini üretmek bu maliyeti düşürür.',
    shortEn:
      'The EU border carbon tariff on embedded emissions in exported industrial goods. Generating clean on-site wind electricity directly lowers CBAM exposure.',
  },
  ipard: {
    id: 'ipard',
    titleTr: 'IPARD III / Bölgesel Yatırım Teşvikleri',
    titleEn: 'IPARD III & Regional Investment Incentives',
    shortTr:
      'Kırsal kalkınma (IPARD III) ve Sanayi Bakanlığı teşvik paketleri kapsamında yenilenebilir enerji yatırımlarına sağlanan KDV istisnası, gümrük muafiyeti ve hibe destekleridir.',
    shortEn:
      'Grant programs and tax incentives (VAT exemption, customs relief, rural IPARD III grants) that reduce upfront CAPEX and shorten payback periods.',
  },
  parcel_polygon: {
    id: 'parcel_polygon',
    titleTr: 'Haritadan Alan (Poligon) Seçimi',
    titleEn: 'Map Polygon Area Selection',
    shortTr:
      'Harita üzerinde parsel köşelerini tıklayarak saha sınırını çizmenizi sağlar. Alan (m² / dönüm), çevre ve ağırlık merkezi otomatik hesaplanır; önerilen maksimum türbin adedi tahmin edilir.',
    shortEn:
      'Lets you click parcel corners on the map to trace your land boundary. Geodesic area (m² / decares), perimeter, centroid, and safe turbine spacing capacity are computed live.',
  },
  tapu_deed: {
    id: 'tapu_deed',
    titleTr: 'Tapu (Sahiplik) Belgesi Yükleme',
    titleEn: 'Title Deed (Tapu) Document Upload',
    shortTr:
      'Sahiplik belgenizi (PDF veya görsel) yükleyerek il, ilçe, ada, parsel ve yüzölçümü bilgilerini rapora ekleyebilir veya yapay zeka ile belgeden otomatik okuyabilirsiniz.',
    shortEn:
      'Attach your ownership deed (PDF or image) to record province, district, block, parcel, and land area into your analysis, or extract fields automatically using AI.',
  },
};
