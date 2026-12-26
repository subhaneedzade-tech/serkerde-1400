export type RegionName =
  | 'Avropa'
  | 'Qafqaz'
  | 'Yaxın Şərq'
  | 'Asiya'
  | 'Afrika'
  | 'Şimali Amerika'
  | 'Cənubi Amerika'
  | 'Okeaniya'
  | 'Antarktida';

export interface CountryMeta {
  nameAz: string;
  region: RegionName;
  iso2: string;
  capital?: string;
  economy: number; // Treasury in gold florins / ducats (millions equivalent scale kept for UI balance)
  welfare: number; // Public welfare percentage (0-100)
  realmGroup?: string; // Historical 1400 AD empire/union grouping key
}

interface RawCountryMeta {
  nameAz: string;
  region: RegionName;
  iso2: string;
  capital?: string;
  economy?: number;
  welfare?: number;
  realmGroup?: string;
}

// 1400 AD Historical Realms mapped onto world-atlas polygons
const RAW_COUNTRIES_AZ: Record<string, RawCountryMeta> = {
  // === TEYMURİLƏR İMPERİYASI (Əmir Teymur) ===
  '860': { nameAz: 'Teymurilər İmperiyası', region: 'Asiya', iso2: 'uz', capital: 'Səmərqənd', economy: 145000, welfare: 71, realmGroup: 'timurid' },
  '762': { nameAz: 'Teymurilər (Bədəxşan)', region: 'Asiya', iso2: 'tj', capital: 'Bədəxşan', economy: 22000, welfare: 60, realmGroup: 'timurid' },
  '004': { nameAz: 'Teymurilər (Herat)', region: 'Asiya', iso2: 'af', capital: 'Herat', economy: 58000, welfare: 66, realmGroup: 'timurid' },
  '364': { nameAz: 'Teymurilər (Xorasən–İran)', region: 'Yaxın Şərq', iso2: 'ir', capital: 'Təbriz', economy: 96000, welfare: 63, realmGroup: 'timurid' },
  '795': { nameAz: 'Teymurilər (Xarəzm)', region: 'Asiya', iso2: 'tm', capital: 'Ürgənc', economy: 34000, welfare: 62, realmGroup: 'timurid' },
  '417': { nameAz: 'Moğolustan Xanlığı', region: 'Asiya', iso2: 'kg', capital: 'Almalıq', economy: 18000, welfare: 56 },

  // === OSMANLI İMPERİYASI (I Bəyazid) ===
  '792': { nameAz: 'Osmanlı İmperiyası', region: 'Yaxın Şərq', iso2: 'tr', capital: 'Bursa', economy: 138000, welfare: 73, realmGroup: 'ottoman' },
  '100': { nameAz: 'Bolqarıstan (Osmanlı vassalı)', region: 'Avropa', iso2: 'bg', capital: 'Ədirnə', economy: 42000, welfare: 64, realmGroup: 'ottoman' },
  '807': { nameAz: 'Osmanlı (Makedoniya)', region: 'Avropa', iso2: 'mk', capital: 'Üsküp', economy: 24000, welfare: 61, realmGroup: 'ottoman' },
  '070': { nameAz: 'Bosniya Krallığı', region: 'Avropa', iso2: 'ba', capital: 'Bobovats', economy: 19000, welfare: 59 },
  '688': { nameAz: 'Serbiya Despotluğu', region: 'Avropa', iso2: 'rs', capital: 'Belqrad', economy: 26000, welfare: 62, realmGroup: 'serbia' },
  '499': { nameAz: 'Zeta Knyazlığı', region: 'Avropa', iso2: 'me', capital: 'İşkodra', economy: 9500, welfare: 58 },
  '008': { nameAz: 'Albaniya Knyazlıqları', region: 'Avropa', iso2: 'al', capital: 'Kruya', economy: 12000, welfare: 57 },
  Kosovo: { nameAz: 'Serbiya (Kosovo)', region: 'Avropa', iso2: 'xk', capital: 'Prizren', economy: 11000, welfare: 58, realmGroup: 'serbia' },

  // === QAFQAZ ===
  '031': { nameAz: 'Şirvanşahlar Dövləti', region: 'Qafqaz', iso2: 'az', capital: 'Şamaxı', economy: 68000, welfare: 76 },
  '268': { nameAz: 'Gürcüstan Krallığı', region: 'Qafqaz', iso2: 'ge', capital: 'Tbilisi', economy: 34000, welfare: 65 },
  '051': { nameAz: 'Qara Qoyunlu (Aran–Van)', region: 'Qafqaz', iso2: 'am', capital: 'Ərciş', economy: 28000, welfare: 58, realmGroup: 'qaraqoyunlu' },

  // === İRAQ / YAXIN ŞƏRQ ===
  '368': { nameAz: 'Qara Qoyunlu və Cəlairilər', region: 'Yaxın Şərq', iso2: 'iq', capital: 'Bağdad', economy: 62000, welfare: 59, realmGroup: 'qaraqoyunlu' },
  '818': { nameAz: 'Məmlük Sultanlığı', region: 'Afrika', iso2: 'eg', capital: 'Qahirə', economy: 132000, welfare: 69, realmGroup: 'mamluk' },
  '760': { nameAz: 'Məmlük (Şam)', region: 'Yaxın Şərq', iso2: 'sy', capital: 'Dəməşq', economy: 54000, welfare: 61, realmGroup: 'mamluk' },
  '400': { nameAz: 'Məmlük (Kərək)', region: 'Yaxın Şərq', iso2: 'jo', capital: 'Kərək', economy: 18000, welfare: 56, realmGroup: 'mamluk' },
  '422': { nameAz: 'Məmlük (Beyrut)', region: 'Yaxın Şərq', iso2: 'lb', capital: 'Beyrut', economy: 21000, welfare: 63, realmGroup: 'mamluk' },
  '275': { nameAz: 'Məmlük (Qüds)', region: 'Yaxın Şərq', iso2: 'ps', capital: 'Qüds', economy: 22000, welfare: 58, realmGroup: 'mamluk' },
  '376': { nameAz: 'Məmlük (Əkka–Qəzzə)', region: 'Yaxın Şərq', iso2: 'il', capital: 'Qəzzə', economy: 20000, welfare: 58, realmGroup: 'mamluk' },
  '682': { nameAz: 'Hicaz Şərifliyi', region: 'Yaxın Şərq', iso2: 'sa', capital: 'Məkkə', economy: 48000, welfare: 66 },
  '887': { nameAz: 'Rəsuli Sultanlığı', region: 'Yaxın Şərq', iso2: 'ye', capital: 'Təiz', economy: 32000, welfare: 61 },
  '512': { nameAz: 'Hörmüz və Nəbhani', region: 'Yaxın Şərq', iso2: 'om', capital: 'Hörmüz', economy: 38000, welfare: 68, realmGroup: 'hormuz' },
  '784': { nameAz: 'Hörmüz Sahili', region: 'Yaxın Şərq', iso2: 'ae', capital: 'Cülfar', economy: 16000, welfare: 62, realmGroup: 'hormuz' },
  '634': { nameAz: 'Qətər Əmirliyi', region: 'Yaxın Şərq', iso2: 'qa', capital: 'Zübara', economy: 11000, welfare: 60 },
  '414': { nameAz: 'Bəni Xalid Qəbiləsi', region: 'Yaxın Şərq', iso2: 'kw', capital: 'Əl-Qərəyn', economy: 9500, welfare: 56 },
  '048': { nameAz: 'Cəbrilər (Bəhreyn)', region: 'Yaxın Şərq', iso2: 'bh', capital: 'Mənəm', economy: 15000, welfare: 66 },
  '196': { nameAz: 'Kipr Krallığı', region: 'Yaxın Şərq', iso2: 'cy', capital: 'Nikosiya', economy: 24000, welfare: 67, realmGroup: 'cyprus' },
  'N. Cyprus': { nameAz: 'Kipr (Kireniya)', region: 'Yaxın Şərq', iso2: 'cy', capital: 'Kireniya', economy: 8500, welfare: 64, realmGroup: 'cyprus' },

  // === ŞƏRQİ AVROPA VƏ ÇÖL ===
  '398': { nameAz: 'Qızıl Orda (Qərb)', region: 'Asiya', iso2: 'kz', capital: 'Saray-Bərkə', economy: 92000, welfare: 61, realmGroup: 'goldenhorde' },
  '643': { nameAz: 'Moskva Böyük Knyazlığı', region: 'Avropa', iso2: 'ru', capital: 'Moskva', economy: 86000, welfare: 62 },
  '804': { nameAz: 'Kiyev və Litva Cənubu', region: 'Avropa', iso2: 'ua', capital: 'Kiyev', economy: 48000, welfare: 60, realmGroup: 'polandlithuania' },
  '498': { nameAz: 'Moldaviya Knyazlığı', region: 'Avropa', iso2: 'md', capital: 'Suçava', economy: 24000, welfare: 61 },
  '642': { nameAz: 'Valaxiya Knyazlığı', region: 'Avropa', iso2: 'ro', capital: 'Kürtya-de-Arceş', economy: 32000, welfare: 62 },
  '616': { nameAz: 'Polşa–Litva İttifaqı', region: 'Avropa', iso2: 'pl', capital: 'Krakov', economy: 108000, welfare: 72, realmGroup: 'polandlithuania' },
  '440': { nameAz: 'Litva Böyük Knyazlığı', region: 'Avropa', iso2: 'lt', capital: 'Vilnüs', economy: 64000, welfare: 67, realmGroup: 'polandlithuania' },
  '112': { nameAz: 'Litva (Polotsk–Minsk)', region: 'Avropa', iso2: 'by', capital: 'Minsk', economy: 34000, welfare: 63, realmGroup: 'polandlithuania' },
  '428': { nameAz: 'Tevton–Livoniya Ordeni', region: 'Avropa', iso2: 'lv', capital: 'Riqa', economy: 36000, welfare: 66, realmGroup: 'teutonic' },
  '233': { nameAz: 'Livoniya Ordeni', region: 'Avropa', iso2: 'ee', capital: 'Revel', economy: 26000, welfare: 65, realmGroup: 'teutonic' },

  // === MƏRKƏZİ VƏ QƏRBİ AVROPA ===
  '300': { nameAz: 'Bizans İmperiyası', region: 'Avropa', iso2: 'gr', capital: 'Konstantinopol', economy: 64000, welfare: 68 },
  '380': { nameAz: 'Venesiya Respublikası', region: 'Avropa', iso2: 'it', capital: 'Venesiya', economy: 126000, welfare: 81 },
  '336': { nameAz: 'Papa Dövləti', region: 'Avropa', iso2: 'va', capital: 'Roma', economy: 38000, welfare: 74 },
  '674': { nameAz: 'San-Marino Respublikası', region: 'Avropa', iso2: 'sm', capital: 'San-Marino', economy: 5500, welfare: 78 },
  '470': { nameAz: 'Araqon (Malta)', region: 'Avropa', iso2: 'mt', capital: 'Mdina', economy: 11000, welfare: 68 },
  '348': { nameAz: 'Macarıstan Krallığı', region: 'Avropa', iso2: 'hu', capital: 'Buda', economy: 92000, welfare: 70, realmGroup: 'hungary' },
  '703': { nameAz: 'Macarıstan (Yuxarı)', region: 'Avropa', iso2: 'sk', capital: 'Preşpurk', economy: 32000, welfare: 67, realmGroup: 'hungary' },
  '191': { nameAz: 'Xorvatiya Banlığı', region: 'Avropa', iso2: 'hr', capital: 'Zaqreb', economy: 28000, welfare: 65, realmGroup: 'hungary' },
  '705': { nameAz: 'Karintiya–Krayna', region: 'Avropa', iso2: 'si', capital: 'Lyublyana', economy: 22000, welfare: 69, realmGroup: 'hre' },
  '276': { nameAz: 'Müqəddəs Roma İmperiyası', region: 'Avropa', iso2: 'de', capital: 'Nürnberq', economy: 142000, welfare: 74, realmGroup: 'hre' },
  '040': { nameAz: 'Avstriya Hersoqluğu', region: 'Avropa', iso2: 'at', capital: 'Vyana', economy: 68000, welfare: 75, realmGroup: 'hre' },
  '203': { nameAz: 'Bohemiya Krallığı', region: 'Avropa', iso2: 'cz', capital: 'Praqa', economy: 74000, welfare: 74, realmGroup: 'hre' },
  '756': { nameAz: 'İsveçrə İttifaqı', region: 'Avropa', iso2: 'ch', capital: 'Bern', economy: 48000, welfare: 79 },
  '528': { nameAz: 'Hollandiya–Burqundiya', region: 'Avropa', iso2: 'nl', capital: 'Brügge', economy: 76000, welfare: 78, realmGroup: 'burgundy' },
  '056': { nameAz: 'Flandriya və Brabant', region: 'Avropa', iso2: 'be', capital: 'Qent', economy: 68000, welfare: 77, realmGroup: 'burgundy' },
  '442': { nameAz: 'Lüksemburq Hersoqluğu', region: 'Avropa', iso2: 'lu', capital: 'Lüksemburq', economy: 22000, welfare: 74, realmGroup: 'hre' },
  '438': { nameAz: 'Vaduts Qraflığı', region: 'Avropa', iso2: 'li', capital: 'Vaduts', economy: 6500, welfare: 76, realmGroup: 'hre' },
  '250': { nameAz: 'Fransa Krallığı', region: 'Avropa', iso2: 'fr', capital: 'Paris', economy: 152000, welfare: 72 },
  '492': { nameAz: 'Monako Senyorluğu', region: 'Avropa', iso2: 'mc', capital: 'Monako', economy: 9000, welfare: 79 },
  '826': { nameAz: 'İngiltərə Krallığı', region: 'Avropa', iso2: 'gb', capital: 'London', economy: 136000, welfare: 74 },
  '372': { nameAz: 'İrlandiya Lordluğu', region: 'Avropa', iso2: 'ie', capital: 'Dublin', economy: 32000, welfare: 63 },
  '724': { nameAz: 'Kastiliya Krallığı', region: 'Avropa', iso2: 'es', capital: 'Toledo', economy: 118000, welfare: 71 },
  '620': { nameAz: 'Portuqaliya Krallığı', region: 'Avropa', iso2: 'pt', capital: 'Lissabon', economy: 78000, welfare: 73 },
  '020': { nameAz: 'Andorra Vadi Lordluğu', region: 'Avropa', iso2: 'ad', capital: 'Andorra', economy: 4500, welfare: 70 },

  // === KALMARİYA İTTİFAQI (I Marqareta) ===
  '208': { nameAz: 'Kalmariya İttifaqı', region: 'Avropa', iso2: 'dk', capital: 'Kopenhagen', economy: 96000, welfare: 78, realmGroup: 'kalmar' },
  '578': { nameAz: 'Norveç (Kalmariya)', region: 'Avropa', iso2: 'no', capital: 'Bergen', economy: 52000, welfare: 74, realmGroup: 'kalmar' },
  '752': { nameAz: 'İsveç (Kalmariya)', region: 'Avropa', iso2: 'se', capital: 'Stokholm', economy: 58000, welfare: 74, realmGroup: 'kalmar' },
  '246': { nameAz: 'Finlandiya (Kalmariya)', region: 'Avropa', iso2: 'fi', capital: 'Turku', economy: 28000, welfare: 70, realmGroup: 'kalmar' },
  '352': { nameAz: 'İslandiya (Kalmariya)', region: 'Avropa', iso2: 'is', capital: 'Tinqvellir', economy: 12000, welfare: 72, realmGroup: 'kalmar' },
  '234': { nameAz: 'Farer Adaları', region: 'Avropa', iso2: 'fo', capital: 'Torshavn', economy: 4000, welfare: 70, realmGroup: 'kalmar' },

  // === ŞƏRQİ VƏ CƏNUBİ ASİYA ===
  '156': { nameAz: 'Min İmperiyası', region: 'Asiya', iso2: 'cn', capital: 'Nankin', economy: 245000, welfare: 78, realmGroup: 'ming' },
  '158': { nameAz: 'Min (Formoza Sahili)', region: 'Asiya', iso2: 'tw', capital: 'Anpinq', economy: 18000, welfare: 62, realmGroup: 'ming' },
  '344': { nameAz: 'Min (Kanton Limanı)', region: 'Asiya', iso2: 'hk', capital: 'Kanton', economy: 28000, welfare: 72, realmGroup: 'ming' },
  '446': { nameAz: 'Min (Xəzər–Makao)', region: 'Asiya', iso2: 'mo', capital: 'Makao', economy: 16000, welfare: 70, realmGroup: 'ming' },
  '496': { nameAz: 'Şimali Yuan Xanlığı', region: 'Asiya', iso2: 'mn', capital: 'Qaraqorum', economy: 34000, welfare: 58 },
  '392': { nameAz: 'Aşikaga Şoqunluğu', region: 'Asiya', iso2: 'jp', capital: 'Kioto', economy: 112000, welfare: 76 },
  '410': { nameAz: 'Coson Krallığı', region: 'Asiya', iso2: 'kr', capital: 'Hanyanq', economy: 68000, welfare: 74, realmGroup: 'joseon' },
  '408': { nameAz: 'Coson (Şimal)', region: 'Asiya', iso2: 'kp', capital: 'Pxenyan', economy: 32000, welfare: 68, realmGroup: 'joseon' },
  '356': { nameAz: 'Dehli Sultanlığı', region: 'Asiya', iso2: 'in', capital: 'Dehli', economy: 168000, welfare: 67 },
  '586': { nameAz: 'Sind və Multan Sultanlığı', region: 'Asiya', iso2: 'pk', capital: 'Multan', economy: 52000, welfare: 61 },
  '050': { nameAz: 'Benqal Sultanlığı', region: 'Asiya', iso2: 'bd', capital: 'Pandua', economy: 76000, welfare: 72 },
  '524': { nameAz: 'Malla Krallığı (Nepal)', region: 'Asiya', iso2: 'np', capital: 'Katmandu', economy: 18000, welfare: 64 },
  '064': { nameAz: 'Butan Knyazlıqları', region: 'Asiya', iso2: 'bt', capital: 'Punaxa', economy: 7000, welfare: 66 },
  '144': { nameAz: 'Qampola Krallığı', region: 'Asiya', iso2: 'lk', capital: 'Qampola', economy: 26000, welfare: 67 },
  '462': { nameAz: 'Maldiv Sultanlığı', region: 'Asiya', iso2: 'mv', capital: 'Male', economy: 12000, welfare: 68 },
  '104': { nameAz: 'Ava Krallığı', region: 'Asiya', iso2: 'mm', capital: 'Ava', economy: 38000, welfare: 62 },
  '764': { nameAz: 'Ayutthaya Krallığı', region: 'Asiya', iso2: 'th', capital: 'Ayutthaya', economy: 68000, welfare: 71 },
  '418': { nameAz: 'Lan Sanq Krallığı', region: 'Asiya', iso2: 'la', capital: 'Luanq-Prabanq', economy: 22000, welfare: 62 },
  '116': { nameAz: 'Kxmer İmperiyası', region: 'Asiya', iso2: 'kh', capital: 'Anqkor', economy: 36000, welfare: 60 },
  '704': { nameAz: 'Dai Vyet (Ho sülaləsi)', region: 'Asiya', iso2: 'vn', capital: 'Tanh-Hoa', economy: 48000, welfare: 66 },
  '458': { nameAz: 'Malakka Sultanlığı', region: 'Asiya', iso2: 'my', capital: 'Malakka', economy: 58000, welfare: 74, realmGroup: 'malacca' },
  '702': { nameAz: 'Temasek (Malakka)', region: 'Asiya', iso2: 'sg', capital: 'Temasek', economy: 24000, welfare: 70, realmGroup: 'malacca' },
  '096': { nameAz: 'Bruney Sultanlığı', region: 'Asiya', iso2: 'bn', capital: 'Kota-Batu', economy: 26000, welfare: 69 },
  '360': { nameAz: 'Macapahit İmperiyası', region: 'Asiya', iso2: 'id', capital: 'Trovulan', economy: 94000, welfare: 72 },
  '626': { nameAz: 'Timor Krallıqları', region: 'Asiya', iso2: 'tl', capital: 'Veyale', economy: 7500, welfare: 56 },
  '608': { nameAz: 'Tondo və Sulu Sultanlığı', region: 'Asiya', iso2: 'ph', capital: 'Tondo', economy: 32000, welfare: 64 },

  // === AFRİKA ===
  '504': { nameAz: 'Mərinilər Sultanlığı', region: 'Afrika', iso2: 'ma', capital: 'Fəs', economy: 68000, welfare: 67, realmGroup: 'marinid' },
  '012': { nameAz: 'Zəyanilər Sultanlığı', region: 'Afrika', iso2: 'dz', capital: 'Tlemsen', economy: 46000, welfare: 62 },
  '788': { nameAz: 'Həfsilər Sultanlığı', region: 'Afrika', iso2: 'tn', capital: 'Tunis', economy: 52000, welfare: 65, realmGroup: 'hafsid' },
  '434': { nameAz: 'Həfsilər (Trablus)', region: 'Afrika', iso2: 'ly', capital: 'Trablus', economy: 26000, welfare: 59, realmGroup: 'hafsid' },
  '466': { nameAz: 'Mali İmperiyası', region: 'Afrika', iso2: 'ml', capital: 'Niani', economy: 88000, welfare: 72, realmGroup: 'mali' },
  '686': { nameAz: 'Colof İmperiyası', region: 'Afrika', iso2: 'sn', capital: 'Linquer', economy: 28000, welfare: 63, realmGroup: 'mali' },
  '324': { nameAz: 'Mali (Qvineya)', region: 'Afrika', iso2: 'gn', capital: 'Kankan', economy: 22000, welfare: 61, realmGroup: 'mali' },
  '270': { nameAz: 'Kaabu Krallığı', region: 'Afrika', iso2: 'gm', capital: 'Kansala', economy: 14000, welfare: 60, realmGroup: 'mali' },
  '624': { nameAz: 'Kaabu (Sahil)', region: 'Afrika', iso2: 'gw', capital: 'Kansala', economy: 12000, welfare: 59 },
  '478': { nameAz: 'Şinqid Əmirlikləri', region: 'Afrika', iso2: 'mr', capital: 'Şinqid', economy: 14000, welfare: 55 },
  '732': { nameAz: 'Sənhəcə Qəbilələri', region: 'Afrika', iso2: 'eh', capital: 'Uadan', economy: 5500, welfare: 52 },
  '562': { nameAz: 'Aqadez və Sonqay', region: 'Afrika', iso2: 'ne', capital: 'Qao', economy: 28000, welfare: 58 },
  '566': { nameAz: 'Benin və Oyo Krallığı', region: 'Afrika', iso2: 'ng', capital: 'İfe', economy: 62000, welfare: 64 },
  '204': { nameAz: 'Dahomey Qəbilələri', region: 'Afrika', iso2: 'bj', capital: 'Allada', economy: 15000, welfare: 57 },
  '768': { nameAz: 'Eve Krallıqları', region: 'Afrika', iso2: 'tg', capital: 'Notsye', economy: 11000, welfare: 56 },
  '288': { nameAz: 'Bono və Akan Dövləti', region: 'Afrika', iso2: 'gh', capital: 'Bono-Manso', economy: 34000, welfare: 64 },
  '384': { nameAz: 'Akan və Konq', region: 'Afrika', iso2: 'ci', capital: 'Konq', economy: 20000, welfare: 58 },
  '430': { nameAz: 'Kpa–Mende Qəbilələri', region: 'Afrika', iso2: 'lr', capital: 'Mano', economy: 9000, welfare: 54 },
  '694': { nameAz: 'Temne Qəbilələri', region: 'Afrika', iso2: 'sl', capital: 'Port-Loko', economy: 10000, welfare: 54 },
  '854': { nameAz: 'Mossi Krallıqları', region: 'Afrika', iso2: 'bf', capital: 'Tenkodoqo', economy: 24000, welfare: 60 },
  '148': { nameAz: 'Kanem–Bornu İmperiyası', region: 'Afrika', iso2: 'td', capital: 'Ncimi', economy: 38000, welfare: 61 },
  '120': { nameAz: 'Kotoko və Bamun', region: 'Afrika', iso2: 'cm', capital: 'Marua', economy: 18000, welfare: 56 },
  '140': { nameAz: 'Mərkəzi Savanna Qəbilələri', region: 'Afrika', iso2: 'cf', capital: 'Ubanqi', economy: 9500, welfare: 51 },
  '226': { nameAz: 'Bubi Qəbilələri', region: 'Afrika', iso2: 'gq', capital: 'Bioko', economy: 6000, welfare: 52 },
  '266': { nameAz: 'Myene Qəbilələri', region: 'Afrika', iso2: 'ga', capital: 'Oqove', economy: 9500, welfare: 53 },
  '178': { nameAz: 'Konqo Krallığı (Şimal)', region: 'Afrika', iso2: 'cg', capital: 'Mbanza', economy: 20000, welfare: 58 },
  '180': { nameAz: 'Konqo və Luba Krallığı', region: 'Afrika', iso2: 'cd', capital: 'Mbanza-Konqo', economy: 48000, welfare: 60 },
  '024': { nameAz: 'Ndongo Krallığı', region: 'Afrika', iso2: 'ao', capital: 'Kabasa', economy: 28000, welfare: 57 },
  '231': { nameAz: 'Efiopiya İmperiyası', region: 'Afrika', iso2: 'et', capital: 'Aksum–Gondər', economy: 76000, welfare: 68 },
  '232': { nameAz: 'Medri Bahri (Eritreya)', region: 'Afrika', iso2: 'er', capital: 'Debarva', economy: 16000, welfare: 59 },
  '262': { nameAz: 'İfat Sultanlığı', region: 'Afrika', iso2: 'dj', capital: 'Zeyla', economy: 14000, welfare: 60 },
  '706': { nameAz: 'Adal və Acəuran Sultanlığı', region: 'Afrika', iso2: 'so', capital: 'Moqadişo', economy: 34000, welfare: 63, realmGroup: 'adal' },
  Somaliland: { nameAz: 'Adal (Zeyla)', region: 'Afrika', iso2: 'so', capital: 'Zeyla', economy: 16000, welfare: 61, realmGroup: 'adal' },
  '729': { nameAz: 'Alodiya və Fənc', region: 'Afrika', iso2: 'sd', capital: 'Soba', economy: 26000, welfare: 56 },
  '728': { nameAz: 'Nil Qəbilələri', region: 'Afrika', iso2: 'ss', capital: 'Cənub Nil', economy: 9000, welfare: 49 },
  '404': { nameAz: 'Suahili Şəhərləri', region: 'Afrika', iso2: 'ke', capital: 'Mombasa', economy: 32000, welfare: 64 },
  '834': { nameAz: 'Kilva Sultanlığı', region: 'Afrika', iso2: 'tz', capital: 'Kilva', economy: 44000, welfare: 66 },
  '800': { nameAz: 'Kitara İmperiyası', region: 'Afrika', iso2: 'ug', capital: 'Bigo', economy: 26000, welfare: 59 },
  '646': { nameAz: 'Ruanda Krallığı', region: 'Afrika', iso2: 'rw', capital: 'Nyanza', economy: 14000, welfare: 58 },
  '108': { nameAz: 'Burundi Krallığı', region: 'Afrika', iso2: 'bi', capital: 'Kiteqa', economy: 11000, welfare: 56 },
  '454': { nameAz: 'Maravi Konfederasiyası', region: 'Afrika', iso2: 'mw', capital: 'Mankhamba', economy: 16000, welfare: 57 },
  '894': { nameAz: 'Lunda və Bemba', region: 'Afrika', iso2: 'zm', capital: 'Zambezi', economy: 18000, welfare: 56 },
  '716': { nameAz: 'Böyük Zimbabve Krallığı', region: 'Afrika', iso2: 'zw', capital: 'Böyük Zimbabve', economy: 52000, welfare: 66 },
  '508': { nameAz: 'Sofala və Mutapa', region: 'Afrika', iso2: 'mz', capital: 'Sofala', economy: 28000, welfare: 60 },
  '450': { nameAz: 'Merina Krallığı', region: 'Afrika', iso2: 'mg', capital: 'İmerina', economy: 20000, welfare: 57 },
  '072': { nameAz: 'Tsvana Qəbilələri', region: 'Afrika', iso2: 'bw', capital: 'Kalahari', economy: 11000, welfare: 54 },
  '516': { nameAz: 'Nama və Herero', region: 'Afrika', iso2: 'na', capital: 'Damara', economy: 9000, welfare: 52 },
  '710': { nameAz: 'Xosa və Zulu Qəbilələri', region: 'Afrika', iso2: 'za', capital: 'Keyp–Nquni', economy: 26000, welfare: 56 },
  '426': { nameAz: 'Suto Qəbilələri', region: 'Afrika', iso2: 'ls', capital: 'Maluti', economy: 6500, welfare: 55 },
  '748': { nameAz: 'Nquni (Svazi)', region: 'Afrika', iso2: 'sz', capital: 'Lubombo', economy: 6500, welfare: 55 },
  '132': { nameAz: 'Səyahətçilər Sərhədi', region: 'Afrika', iso2: 'cv', capital: 'Boş ada', economy: 2500, welfare: 50 },
  '174': { nameAz: 'Suahili (Komor)', region: 'Afrika', iso2: 'km', capital: 'Moroni', economy: 5000, welfare: 56 },
  '480': { nameAz: 'Mascarene Adası', region: 'Afrika', iso2: 'mu', capital: 'Məskunsuz', economy: 2000, welfare: 50 },
  '690': { nameAz: 'Hind Okeanı Adaları', region: 'Afrika', iso2: 'sc', capital: 'Məskunsuz', economy: 2000, welfare: 50 },

  // === ŞİMALİ VƏ MƏRKƏZİ AMERİKA ===
  '484': { nameAz: 'Aztek Dövləti', region: 'Şimali Amerika', iso2: 'mx', capital: 'Tenoçtitlan', economy: 86000, welfare: 72 },
  '320': { nameAz: 'Mayya Şəhər-Dövlətləri', region: 'Şimali Amerika', iso2: 'gt', capital: 'Mayapan', economy: 34000, welfare: 63 },
  '084': { nameAz: 'Mayya (Lamanay)', region: 'Şimali Amerika', iso2: 'bz', capital: 'Lamanay', economy: 11000, welfare: 60 },
  '340': { nameAz: 'Lenka Qəbilələri', region: 'Şimali Amerika', iso2: 'hn', capital: 'Kopan', economy: 12000, welfare: 57 },
  '222': { nameAz: 'Pipil Krallığı', region: 'Şimali Amerika', iso2: 'sv', capital: 'Kuskatlan', economy: 11000, welfare: 58 },
  '558': { nameAz: 'Nikarao Qəbilələri', region: 'Şimali Amerika', iso2: 'ni', capital: 'Ometepe', economy: 10000, welfare: 57 },
  '188': { nameAz: 'Çorotega Qəbilələri', region: 'Şimali Amerika', iso2: 'cr', capital: 'Qvanakaste', economy: 9500, welfare: 58 },
  '591': { nameAz: 'Kuna və Çibça', region: 'Şimali Amerika', iso2: 'pa', capital: 'Darien', economy: 11000, welfare: 58 },
  '840': { nameAz: 'İrokez və Missisipi Xalqları', region: 'Şimali Amerika', iso2: 'us', capital: 'Kahokiya', economy: 48000, welfare: 61 },
  '124': { nameAz: 'Huron və İnuit Qəbilələri', region: 'Şimali Amerika', iso2: 'ca', capital: 'Stadakona', economy: 28000, welfare: 59 },
  '304': { nameAz: 'İnuit və Norveç Koloniyası', region: 'Şimali Amerika', iso2: 'gl', capital: 'Qardər', economy: 7500, welfare: 58 },
  '192': { nameAz: 'Taino Qəbilələri (Kuba)', region: 'Şimali Amerika', iso2: 'cu', capital: 'Barakoa', economy: 12000, welfare: 60 },
  '214': { nameAz: 'Taino (Kiskeya)', region: 'Şimali Amerika', iso2: 'do', capital: 'Xaraqua', economy: 10000, welfare: 59 },
  '332': { nameAz: 'Taino (Ayiti)', region: 'Şimali Amerika', iso2: 'ht', capital: 'Marien', economy: 9000, welfare: 58 },
  '388': { nameAz: 'Taino (Yamayka)', region: 'Şimali Amerika', iso2: 'jm', capital: 'Xaymaka', economy: 7000, welfare: 58 },
  '630': { nameAz: 'Taino (Boriken)', region: 'Şimali Amerika', iso2: 'pr', capital: 'Boriken', economy: 7000, welfare: 58 },
  '044': { nameAz: 'Lukayan Qəbilələri', region: 'Şimali Amerika', iso2: 'bs', capital: 'Qvanaxani', economy: 5000, welfare: 57 },
  '052': { nameAz: 'Karib Qəbilələri', region: 'Şimali Amerika', iso2: 'bb', capital: 'İçiro', economy: 4000, welfare: 55 },
  '780': { nameAz: 'Aravak Qəbilələri', region: 'Şimali Amerika', iso2: 'tt', capital: 'Kairi', economy: 5000, welfare: 56 },

  // === CƏNUBİ AMERİKA ===
  '604': { nameAz: 'İnka Krallığı', region: 'Cənubi Amerika', iso2: 'pe', capital: 'Kusko', economy: 84000, welfare: 72, realmGroup: 'inca' },
  '218': { nameAz: 'Kitu Krallığı', region: 'Cənubi Amerika', iso2: 'ec', capital: 'Kito', economy: 28000, welfare: 63 },
  '068': { nameAz: 'Aymara və Tiuanaku', region: 'Cənubi Amerika', iso2: 'bo', capital: 'Kolla', economy: 26000, welfare: 60 },
  '152': { nameAz: 'Mapuçe Xalqları', region: 'Cənubi Amerika', iso2: 'cl', capital: 'Arauko', economy: 18000, welfare: 58 },
  '170': { nameAz: 'Muyska Konfederasiyası', region: 'Cənubi Amerika', iso2: 'co', capital: 'Bakata', economy: 34000, welfare: 64 },
  '862': { nameAz: 'Karib və Aravak', region: 'Cənubi Amerika', iso2: 've', capital: 'Orinoko', economy: 16000, welfare: 57 },
  '076': { nameAz: 'Tupi–Quarani Qəbilələri', region: 'Cənubi Amerika', iso2: 'br', capital: 'Marajo', economy: 34000, welfare: 58 },
  '032': { nameAz: 'Təuelçe və Quarani', region: 'Cənubi Amerika', iso2: 'ar', capital: 'Pampa', economy: 18000, welfare: 56 },
  '600': { nameAz: 'Quarani Qəbilələri', region: 'Cənubi Amerika', iso2: 'py', capital: 'İtaqua', economy: 12000, welfare: 57 },
  '858': { nameAz: 'Çarrua Qəbilələri', region: 'Cənubi Amerika', iso2: 'uy', capital: 'Uruquay', economy: 9000, welfare: 56 },
  '328': { nameAz: 'Aravak (Qayana)', region: 'Cənubi Amerika', iso2: 'gy', capital: 'Essekibo', economy: 7000, welfare: 55 },
  '740': { nameAz: 'Kalina Qəbilələri', region: 'Cənubi Amerika', iso2: 'sr', capital: 'Suriname', economy: 6500, welfare: 55 },
  '238': { nameAz: 'Cənub Adaları', region: 'Cənubi Amerika', iso2: 'fk', capital: 'Məskunsuz', economy: 1500, welfare: 50 },

  // === OKEANİYA & ANTARKTİDA ===
  '036': { nameAz: 'Aborigen Xalqları', region: 'Okeaniya', iso2: 'au', capital: 'Uluru', economy: 24000, welfare: 59 },
  '554': { nameAz: 'Maori İviləri', region: 'Okeaniya', iso2: 'nz', capital: 'Aotearoa', economy: 16000, welfare: 61 },
  '598': { nameAz: 'Papua Qəbilələri', region: 'Okeaniya', iso2: 'pg', capital: 'Kuk', economy: 11000, welfare: 55 },
  '242': { nameAz: 'Fici Krallıqları', region: 'Okeaniya', iso2: 'fj', capital: 'Bau', economy: 7000, welfare: 58 },
  '090': { nameAz: 'Melaneziya Qəbilələri', region: 'Okeaniya', iso2: 'sb', capital: 'Malaita', economy: 5000, welfare: 54 },
  '548': { nameAz: 'Vanuatu Qəbilələri', region: 'Okeaniya', iso2: 'vu', capital: 'Efate', economy: 4500, welfare: 54 },
  '540': { nameAz: 'Kanak Qəbilələri', region: 'Okeaniya', iso2: 'nc', capital: 'Qrand-Ter', economy: 5000, welfare: 55 },
  '010': { nameAz: 'Naməlum Cənub Torpağı', region: 'Antarktida', iso2: 'aq', economy: 500, welfare: 50 },
  '260': { nameAz: 'Cənub Buzlaqları', region: 'Antarktida', iso2: 'tf', economy: 500, welfare: 50 },

  // === 1400-cü il tarixi xəritə dövlətləri (world1400.json) ===
  karaman_1400: { nameAz: 'Karamanoğulları və Bəyliklər', region: 'Yaxın Şərq', iso2: 'tr', capital: 'Konya', economy: 54000, welfare: 66 },
  aydin_1400: { nameAz: 'Aydınoğulları Bəyliyi', region: 'Yaxın Şərq', iso2: 'tr', capital: 'İzmir', economy: 28000, welfare: 65 },
  trebizond_1400: { nameAz: 'Trabzon İmperiyası', region: 'Yaxın Şərq', iso2: 'gr', capital: 'Trabzon', economy: 34000, welfare: 69 },
  white_horde_1400: { nameAz: 'Qızıl Orda (Şərq — Ağ Orda)', region: 'Asiya', iso2: 'kz', capital: 'Sığnaq', economy: 68000, welfare: 58, realmGroup: 'goldenhorde' },
  novgorod_1400: { nameAz: 'Novqorod Respublikası', region: 'Avropa', iso2: 'ru', capital: 'Novqorod', economy: 78000, welfare: 71 },
  siberians_1400: { nameAz: 'Sibir Xanlığı və Qəbilələri', region: 'Asiya', iso2: 'ru', capital: 'Çinqi-Tura', economy: 24000, welfare: 52 },
  aragon_1400: { nameAz: 'Araqon Krallığı', region: 'Avropa', iso2: 'es', capital: 'Barselona', economy: 92000, welfare: 74 },
  granada_1400: { nameAz: 'Qranada Əmirliyi', region: 'Avropa', iso2: 'es', capital: 'Qranada', economy: 46000, welfare: 73 },
  navarre_1400: { nameAz: 'Navarra Krallığı', region: 'Avropa', iso2: 'es', capital: 'Pamplona', economy: 22000, welfare: 68 },
  brittany_1400: { nameAz: 'Bretan Hersoqluğu', region: 'Avropa', iso2: 'fr', capital: 'Nant', economy: 42000, welfare: 70 },
  scotland_1400: { nameAz: 'Şotlandiya Krallığı', region: 'Avropa', iso2: 'gb', capital: 'Edinburq', economy: 48000, welfare: 66 },
  corsica_1400: { nameAz: 'Korsika (Genuya)', region: 'Avropa', iso2: 'it', capital: 'Bastia', economy: 14000, welfare: 64 },
  sardinia_1400: { nameAz: 'Sardiniya Krallığı', region: 'Avropa', iso2: 'it', capital: 'Kalyari', economy: 22000, welfare: 66 },
  sicily_1400: { nameAz: 'Siciliya Krallığı', region: 'Avropa', iso2: 'it', capital: 'Palermo', economy: 38000, welfare: 68 },
  sami_1400: { nameAz: 'Saam (Laponiya) Qəbilələri', region: 'Avropa', iso2: 'fi', capital: 'İnari', economy: 9000, welfare: 56 },
  kanem_1400: { nameAz: 'Kanem–Bornu İmperiyası', region: 'Afrika', iso2: 'td', capital: 'Ncimi', economy: 46000, welfare: 61 },
  benin_1400: { nameAz: 'Benin İmperiyası', region: 'Afrika', iso2: 'ng', capital: 'Benin', economy: 42000, welfare: 64 },
  shoa_1400: { nameAz: 'Şoa Sultanlığı', region: 'Afrika', iso2: 'et', capital: 'Şoa', economy: 21000, welfare: 57 },
  alwa_1400: { nameAz: 'Alva Krallığı', region: 'Afrika', iso2: 'sd', capital: 'Soba', economy: 18000, welfare: 54 },
  makkura_1400: { nameAz: 'Makuriya Krallığı', region: 'Afrika', iso2: 'sd', capital: 'Donqola', economy: 19000, welfare: 55 },
  swahili_1400: { nameAz: 'Suahili Şəhər-Dövlətləri', region: 'Afrika', iso2: 'tz', capital: 'Kilva', economy: 48000, welfare: 68 },
  zimbabwe_1400: { nameAz: 'Böyük Zimbabve', region: 'Afrika', iso2: 'zw', capital: 'Böyük Zimbabve', economy: 44000, welfare: 64 },
  madagascar_1400: { nameAz: 'Merina Krallığı', region: 'Afrika', iso2: 'mg', capital: 'Antananarivu', economy: 24000, welfare: 58 },
  hadramaut_1400: { nameAz: 'Həzrəmut Əmirliyi', region: 'Yaxın Şərq', iso2: 'ye', capital: 'Şibam', economy: 19000, welfare: 60 },
  vijayanagara_1400: { nameAz: 'Vicayanaqara İmperiyası', region: 'Asiya', iso2: 'in', capital: 'Hampi', economy: 112000, welfare: 72 },
  pandya_1400: { nameAz: 'Pandya Krallığı', region: 'Asiya', iso2: 'in', capital: 'Maduray', economy: 42000, welfare: 67 },
  orissa_1400: { nameAz: 'Orissa (Qəncəpəti)', region: 'Asiya', iso2: 'in', capital: 'Kattak', economy: 52000, welfare: 66 },
  kashmir_1400: { nameAz: 'Kəşmir və Ladax Sultanlığı', region: 'Asiya', iso2: 'in', capital: 'Srinaqar', economy: 34000, welfare: 66 },
  tibet_1400: { nameAz: 'Tibet (Faqmodrupa)', region: 'Asiya', iso2: 'cn', capital: 'Lhasa', economy: 32000, welfare: 62 },
  ryukyu_1400: { nameAz: 'Ryukyu Krallığı', region: 'Asiya', iso2: 'jp', capital: 'Şuri', economy: 24000, welfare: 69 },
  ainu_1400: { nameAz: 'Aynu Qəbilələri', region: 'Asiya', iso2: 'jp', capital: 'Ezo', economy: 12000, welfare: 56 },
  champa_1400: { nameAz: 'Çampa Krallığı', region: 'Asiya', iso2: 'vn', capital: 'Vicaya', economy: 34000, welfare: 63 },
  aceh_1400: { nameAz: 'Samudra–Pasai (Açeh)', region: 'Asiya', iso2: 'id', capital: 'Pasai', economy: 38000, welfare: 66 },
  srivijaya_1400: { nameAz: 'Şrivicaya–Palembanq', region: 'Asiya', iso2: 'id', capital: 'Palembanq', economy: 42000, welfare: 64 },
  majapahit_1400: { nameAz: 'Macapahit İmperiyası', region: 'Asiya', iso2: 'id', capital: 'Trovulan', economy: 88000, welfare: 72 },
  maya_1400: { nameAz: 'Maya Şəhər-Dövlətləri', region: 'Şimali Amerika', iso2: 'gt', capital: 'Mayapan', economy: 38000, welfare: 63 },
  mixtec_1400: { nameAz: 'Mikstek Krallıqları', region: 'Şimali Amerika', iso2: 'mx', capital: 'Tilantonqo', economy: 29000, welfare: 62 },
  zapotec_1400: { nameAz: 'Zapotek Krallığı', region: 'Şimali Amerika', iso2: 'mx', capital: 'Zaçila', economy: 28000, welfare: 62 },
  aymara_1400: { nameAz: 'Aymara Krallıqları', region: 'Cənubi Amerika', iso2: 'bo', capital: 'Titikaka', economy: 31000, welfare: 60 },
  tonga_1400: { nameAz: 'Tui Tonqa İmperiyası', region: 'Okeaniya', iso2: 'to', capital: 'Mu‘a', economy: 14000, welfare: 65 },
};

// Unified historical empire colors (1400 AD parchment & heraldic tones)
const REALM_GROUP_COLORS: Record<string, string> = {
  timurid: '#3f5f8f',       // Timurid lapis blue
  ottoman: '#9b3634',       // Ottoman crimson
  qaraqoyunlu: '#2e6f68',   // Qara Qoyunlu teal
  mamluk: '#b58d3c',        // Mamluk ochre gold
  goldenhorde: '#9c7838',   // Golden Horde amber
  polandlithuania: '#9c3e58', // Polish-Lithuanian ruby
  teutonic: '#707780',      // Teutonic steel slate
  hungary: '#4e7a4f',       // Hungarian forest green
  hre: '#a89143',           // Holy Roman gold-ochre
  burgundy: '#6e3d5e',      // Burgundian plum
  kalmar: '#a64d3e',        // Kalmar brick red
  ming: '#b54d32',          // Ming vermilion
  joseon: '#466a8f',        // Joseon celadon blue
  marinid: '#9e4742',       // Marinid terracotta
  mali: '#b0862c',          // Mali gold
  inca: '#a86538',          // Inca copper
  hafsid: '#9e5d4c',        // Hafsid terracotta
  cyprus: '#8a6b48',        // Cyprus sandstone
  adal: '#6d6e42',          // Adal olive
  serbia: '#7a484c',        // Serbia maroon
  hormuz: '#8c5353',        // Hormuz wine
  malacca: '#3a6c82',       // Malacca sea blue
};

export const REALM_GROUP_LABELS: Record<string, string> = {
  timurid: 'Teymurilər İmperiyası',
  ottoman: 'Osmanlı İmperiyası',
  qaraqoyunlu: 'Qara Qoyunlu',
  mamluk: 'Məmlük Sultanlığı',
  goldenhorde: 'Qızıl Orda',
  polandlithuania: 'Polşa–Litva İttifaqı',
  teutonic: 'Tevton Ordeni',
  hungary: 'Macarıstan Krallığı',
  hre: 'Müqəddəs Roma İmp.',
  burgundy: 'Burqundiya–Flandriya',
  kalmar: 'Kalmariya İttifaqı',
  ming: 'Min İmperiyası',
  joseon: 'Coson Krallığı',
  marinid: 'Mərinilər',
  mali: 'Mali İmperiyası',
  inca: 'İnka Krallığı',
  hafsid: 'Həfsilər Sultanlığı',
  cyprus: 'Kipr Krallığı',
  adal: 'Adal Sultanlığı',
  serbia: 'Serbiya Despotluğu',
  hormuz: 'Hörmüz Əmirliyi',
  malacca: 'Malakka Sultanlığı',
};

const ICONIC_COLORS: Record<string, string> = {
  '031': '#2d82a3', // Şirvanşahlar (Caspian azure)
  '268': '#8c4454', // Gürcüstan
  '643': '#4d704c', // Moskva Böyük Knyazlığı
  '300': '#6b427a', // Bizans (Imperial purple)
  '380': '#3c7a5c', // Venesiya
  '336': '#c4a64b', // Papa Dövləti
  '250': '#365696', // Fransa (Royal fleur-de-lis blue)
  '826': '#9e3838', // İngiltərə (Tudor/Lancaster crimson)
  '724': '#bd8333', // Kastiliya (Castile amber)
  '620': '#466f53', // Portuqaliya
  '756': '#a84440', // İsveçrə
  '496': '#7c6242', // Şimali Yuan
  '392': '#a85a68', // Aşikaga Şoqunluğu
  '356': '#5d8049', // Dehli Sultanlığı
  '050': '#3c785c', // Benqal
  '360': '#9c5240', // Macapahit
  '764': '#6e5c8f', // Ayutthaya
  '458': '#3a6c82', // Malakka
  '231': '#4c7a49', // Efiopiya
  '484': '#4a8068', // Aztek (jade)
  '012': '#4b7858', // Zəyanilər
  '788': '#9e5d4c', // Həfsilər
  '434': '#8c694a',
  '682': '#38704d', // Hicaz
  '887': '#7a4b44', // Rəsuli
  '512': '#8c5353', // Hörmüz
  '716': '#9c6e3b', // Böyük Zimbabve
  '840': '#6e7c58', // Şimali Amerika yerliləri
  '124': '#5d7362',
  '076': '#4e7c4c',
  '036': '#9c784c',
  '304': '#8c9da8',
  '010': '#a2b0ba',
  '260': '#94a2ac',
  // 1400 AD historical polities
  karaman_1400: '#3c7a82',
  aydin_1400: '#a86538',
  trebizond_1400: '#6e527d',
  novgorod_1400: '#49736b',
  siberians_1400: '#6e7366',
  aragon_1400: '#a64d36',
  granada_1400: '#557d4a',
  navarre_1400: '#8a4a5e',
  brittany_1400: '#5e6b82',
  scotland_1400: '#3b648f',
  corsica_1400: '#8c7a5c',
  sardinia_1400: '#9e6844',
  sicily_1400: '#b0783c',
  sami_1400: '#6c7c7a',
  kanem_1400: '#9a7038',
  benin_1400: '#8f4f38',
  shoa_1400: '#6d7a46',
  alwa_1400: '#9e844c',
  makkura_1400: '#8f6d42',
  swahili_1400: '#3d786b',
  zimbabwe_1400: '#9c6e3b',
  madagascar_1400: '#78624a',
  hadramaut_1400: '#8f6f4a',
  vijayanagara_1400: '#b07d32',
  pandya_1400: '#8c4b4b',
  orissa_1400: '#4d7a66',
  kashmir_1400: '#5f6f8f',
  tibet_1400: '#9e5d40',
  ryukyu_1400: '#5a7d8a',
  ainu_1400: '#6a7866',
  champa_1400: '#8f525c',
  aceh_1400: '#3f735c',
  srivijaya_1400: '#4e6f80',
  majapahit_1400: '#9c5240',
  maya_1400: '#427a62',
  mixtec_1400: '#8f623c',
  zapotec_1400: '#5c784e',
  aymara_1400: '#9e6b44',
  tonga_1400: '#547a7a',
};

function hashKey(key: string): number {
  let hash = 2166136261;
  for (let i = 0; i < key.length; i += 1) {
    hash ^= key.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return Math.abs(hash >>> 0);
}

function hslToHex(h: number, s: number, l: number): string {
  const sNorm = s / 100;
  const lNorm = l / 100;
  const c = (1 - Math.abs(2 * lNorm - 1)) * sNorm;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = lNorm - c / 2;
  let r = 0;
  let g = 0;
  let b = 0;

  if (h < 60) [r, g, b] = [c, x, 0];
  else if (h < 120) [r, g, b] = [x, c, 0];
  else if (h < 180) [r, g, b] = [0, c, x];
  else if (h < 240) [r, g, b] = [0, x, c];
  else if (h < 300) [r, g, b] = [x, 0, c];
  else [r, g, b] = [c, 0, x];

  const toHex = (n: number) =>
    Math.round((n + m) * 255)
      .toString(16)
      .padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

export function getCountryBaseColor(key: string, region?: RegionName): string {
  const raw = RAW_COUNTRIES_AZ[key];
  if (raw?.realmGroup && REALM_GROUP_COLORS[raw.realmGroup]) {
    return REALM_GROUP_COLORS[raw.realmGroup];
  }
  if (ICONIC_COLORS[key]) {
    return ICONIC_COLORS[key];
  }
  if (region === 'Antarktida') {
    return '#94a2ac';
  }
  const hHash = hashKey(key);
  const hue = (hHash * 137.508) % 360;
  // Muted antique cartography saturation & lightness
  const saturation = 28 + (hHash % 18); // 28% - 45%
  const lightness = 38 + ((hHash >> 4) % 12); // 38% - 49%
  return hslToHex(hue, saturation, lightness);
}

export function getCountryMeta(key: string, fallbackName: string): CountryMeta {
  const raw = RAW_COUNTRIES_AZ[key];
  if (!raw) {
    const h = hashKey(key);
    return {
      nameAz: fallbackName ? `${fallbackName} Qəbilələri` : 'Yerli Knyazlıq',
      region: 'Asiya',
      iso2: '',
      economy: 8000 + (h % 26000),
      welfare: 48 + (h % 24),
    };
  }
  const h = hashKey(key);
  return {
    nameAz: raw.nameAz,
    region: raw.region,
    iso2: raw.iso2,
    capital: raw.capital,
    economy: raw.economy ?? 12000 + (h % 35000),
    welfare: raw.welfare ?? 52 + (h % 22),
    realmGroup: raw.realmGroup,
  };
}

export function formatEconomy(value: number): string {
  const abs = Math.abs(value);
  const sign = value < 0 ? '−' : '';
  if (abs >= 1_000_000) {
    return `${sign}${(abs / 1_000_000).toFixed(2)}M qızıl`;
  }
  if (abs >= 1_000) {
    return `${sign}${(abs / 1_000).toFixed(1)}K qızıl`;
  }
  return `${sign}${Math.round(abs)} qızıl`;
}

export function adjustHexColor(hex: string, amount: number): string {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return hex;
  const num = parseInt(clean, 16);
  const r = Math.max(0, Math.min(255, ((num >> 16) & 255) + amount));
  const g = Math.max(0, Math.min(255, ((num >> 8) & 255) + amount));
  const b = Math.max(0, Math.min(255, (num & 255) + amount));
  return `rgb(${r}, ${g}, ${b})`;
}
