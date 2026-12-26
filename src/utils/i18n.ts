export type Language = 'az' | 'tr' | 'en' | 'ru';

export const LANGUAGE_OPTIONS: Array<{ id: Language; label: string; native: string }> = [
  { id: 'az', label: 'AZ', native: 'Azərbaycan' },
  { id: 'tr', label: 'TR', native: 'Türkçe' },
  { id: 'en', label: 'EN', native: 'English' },
  { id: 'ru', label: 'RU', native: 'Русский' },
];

export interface UiTranslations {
  appTitle: string;
  selectRealmPrompt: string;
  confirmThroneQuestion: string;
  cancel: string;
  confirm: string;
  dayLabel: string;
  treasury: string;
  welfare: string;
  inflation: string;
  armyPower: string;
  population: string;
  coinValue: string;
  railDomestic: string;
  railForeign: string;
  railDefense: string;
  railNews: string;
  railSettings: string;
  presetWorld: string;
  presetEurope: string;
  presetCaucasus: string;
  muteAll: string;
  unmuteAll: string;
  newGame: string;
  zoomIn: string;
  zoomOut: string;
  focusRealm: string;
  settingsTitle: string;
  settingsLanguage: string;
  settingsMusic: string;
  settingsSfx: string;
  settingsTestSounds: string;
  testSword: string;
  testVictory: string;
  testCannon: string;
  on: string;
  off: string;
  close: string;
  controlledSuffix: string;
  transitTitle: string;
  transitAllow: string;
  transitDeny: string;
  warStartedBanner: string;
  victoryBanner: string;
  defeatBanner: string;
  peaceBanner: string;
  resetHint: string;
}

const TRANSLATIONS: Record<Language, UiTranslations> = {
  az: {
    appTitle: 'Sərkərdə 1400',
    selectRealmPrompt: 'İdarə edəcəyin dövləti seç (1400-cü il)',
    confirmThroneQuestion: 'Bu taxta çıxmağı təsdiqləyirsən?',
    cancel: 'Ləğv et',
    confirm: 'Taxta çıx',
    dayLabel: 'Gün',
    treasury: 'Xəzinə',
    welfare: 'Rifah',
    inflation: 'Bahalaşma',
    armyPower: 'Ordu gücü',
    population: 'Əhali',
    coinValue: 'Qızıl dəyəri',
    railDomestic: 'Daxili siyasət',
    railForeign: 'Xarici siyasət',
    railDefense: 'Qoşun və müdafiə',
    railNews: 'Xronika',
    railSettings: 'Ayarlar',
    presetWorld: 'Dünya',
    presetEurope: 'Avropa',
    presetCaucasus: 'Qafqaz',
    muteAll: 'Səsi bağla',
    unmuteAll: 'Səsi aç',
    newGame: 'Yeni oyun',
    zoomIn: 'Yaxınlaşdır',
    zoomOut: 'Uzaqlaşdır',
    focusRealm: 'Dövlətə yaxınlaş',
    settingsTitle: 'Ayarlar',
    settingsLanguage: 'Dil seçimi',
    settingsMusic: 'Orta əsr musiqisi',
    settingsSfx: 'Səs effektləri və animasiya səsi',
    settingsTestSounds: 'Səsləri yoxla',
    testSword: 'Qılınc',
    testVictory: 'Qələbə',
    testCannon: 'Top',
    on: 'Açıq',
    off: 'Bağlı',
    close: 'Bağla',
    controlledSuffix: 'Kontrolunda',
    transitTitle: 'Qoşun keçidi icazəsi',
    transitAllow: 'İcazə ver (+1%)',
    transitDeny: 'Rədd et',
    warStartedBanner: 'Qılınclar çəkildi! Müharibə başladı',
    victoryBanner: 'Zəfər! Sülh müqaviləsi qazanıldı',
    defeatBanner: 'Məğlubiyyət · Torpaq güzəşti',
    peaceBanner: 'Sülh imzalandı',
    resetHint: '1400-cü ilə sıfırdan başla',
  },
  tr: {
    appTitle: 'Sərkərdə 1400',
    selectRealmPrompt: 'Yöneteceğin devleti seç (1400 yılı)',
    confirmThroneQuestion: 'Bu tahta çıkmayı onaylıyor musun?',
    cancel: 'İptal',
    confirm: 'Tahta çık',
    dayLabel: 'Gün',
    treasury: 'Hazine',
    welfare: 'Refah',
    inflation: 'Enflasyon',
    armyPower: 'Ordu gücü',
    population: 'Nüfus',
    coinValue: 'Altın değeri',
    railDomestic: 'İç politika',
    railForeign: 'Dış politika',
    railDefense: 'Ordu ve savunma',
    railNews: 'Vakayiname',
    railSettings: 'Ayarlar',
    presetWorld: 'Dünya',
    presetEurope: 'Avrupa',
    presetCaucasus: 'Kafkasya',
    muteAll: 'Sesi kapat',
    unmuteAll: 'Sesi aç',
    newGame: 'Yeni oyun',
    zoomIn: 'Yakınlaştır',
    zoomOut: 'Uzaklaştır',
    focusRealm: 'Devlete odaklan',
    settingsTitle: 'Ayarlar',
    settingsLanguage: 'Dil seçimi',
    settingsMusic: 'Orta çağ müziği',
    settingsSfx: 'Ses efektleri ve animasyon sesi',
    settingsTestSounds: 'Sesleri dene',
    testSword: 'Kılıç',
    testVictory: 'Zafer',
    testCannon: 'Top',
    on: 'Açık',
    off: 'Kapalı',
    close: 'Kapat',
    controlledSuffix: 'Kontrolünde',
    transitTitle: 'Ordu geçiş izni',
    transitAllow: 'İzin ver (+1%)',
    transitDeny: 'Reddet',
    warStartedBanner: 'Kılıçlar çekildi! Savaş başladı',
    victoryBanner: 'Zafer! Barış kazanıldı',
    defeatBanner: 'Yenilgi · Toprak kaybı',
    peaceBanner: 'Barış imzalandı',
    resetHint: '1400 yılından baştan başla',
  },
  en: {
    appTitle: 'Commander 1400',
    selectRealmPrompt: 'Choose your realm (Year 1400)',
    confirmThroneQuestion: 'Ascend to this throne?',
    cancel: 'Cancel',
    confirm: 'Take the throne',
    dayLabel: 'Day',
    treasury: 'Treasury',
    welfare: 'Welfare',
    inflation: 'Inflation',
    armyPower: 'Army',
    population: 'Population',
    coinValue: 'Gold value',
    railDomestic: 'Domestic',
    railForeign: 'Diplomacy & War',
    railDefense: 'Army & Defense',
    railNews: 'Chronicle',
    railSettings: 'Settings',
    presetWorld: 'World',
    presetEurope: 'Europe',
    presetCaucasus: 'Caucasus',
    muteAll: 'Mute audio',
    unmuteAll: 'Unmute audio',
    newGame: 'New game',
    zoomIn: 'Zoom in',
    zoomOut: 'Zoom out',
    focusRealm: 'Focus realm',
    settingsTitle: 'Settings',
    settingsLanguage: 'Language',
    settingsMusic: 'Medieval music',
    settingsSfx: 'Sound effects & animations',
    settingsTestSounds: 'Test sounds',
    testSword: 'Sword',
    testVictory: 'Victory',
    testCannon: 'Cannon',
    on: 'On',
    off: 'Off',
    close: 'Close',
    controlledSuffix: 'Your realm',
    transitTitle: 'Army passage request',
    transitAllow: 'Grant (+1%)',
    transitDeny: 'Refuse',
    warStartedBanner: 'Swords drawn! War declared',
    victoryBanner: 'Victory! Peace won',
    defeatBanner: 'Defeat · Land ceded',
    peaceBanner: 'Peace treaty signed',
    resetHint: 'Restart in the year 1400',
  },
  ru: {
    appTitle: 'Полководец 1400',
    selectRealmPrompt: 'Выберите державу (1400 год)',
    confirmThroneQuestion: 'Взойти на этот престол?',
    cancel: 'Отмена',
    confirm: 'Взойти на трон',
    dayLabel: 'День',
    treasury: 'Казна',
    welfare: 'Достаток',
    inflation: 'Инфляция',
    armyPower: 'Армия',
    population: 'Население',
    coinValue: 'Курс золота',
    railDomestic: 'Внутренняя',
    railForeign: 'Внешняя политика',
    railDefense: 'Войско и оборона',
    railNews: 'Летопись',
    railSettings: 'Настройки',
    presetWorld: 'Мир',
    presetEurope: 'Европа',
    presetCaucasus: 'Кавказ',
    muteAll: 'Выключить звук',
    unmuteAll: 'Включить звук',
    newGame: 'Новая игра',
    zoomIn: 'Приблизить',
    zoomOut: 'Отдалить',
    focusRealm: 'К державе',
    settingsTitle: 'Настройки',
    settingsLanguage: 'Язык',
    settingsMusic: 'Средневековая музыка',
    settingsSfx: 'Звуковые эффекты',
    settingsTestSounds: 'Проверка звуков',
    testSword: 'Меч',
    testVictory: 'Победа',
    testCannon: 'Пушка',
    on: 'Вкл',
    off: 'Выкл',
    close: 'Закрыть',
    controlledSuffix: 'Под контролем',
    transitTitle: 'Проход войска',
    transitAllow: 'Разрешить (+1%)',
    transitDeny: 'Отказать',
    warStartedBanner: 'Мечи обнажены! Началась война',
    victoryBanner: 'Победа! Мир заключён',
    defeatBanner: 'Поражение · Уступка земель',
    peaceBanner: 'Мир подписан',
    resetHint: 'Начать заново в 1400 году',
  },
};

export function getTranslations(lang: Language): UiTranslations {
  return TRANSLATIONS[lang] ?? TRANSLATIONS.az;
}
