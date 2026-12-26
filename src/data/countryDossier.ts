import type { RegionName } from './countriesAz';
import timurPortrait from '../assets/images/medieval_timur_1798215127263.jpg';
import bayezidPortrait from '../assets/images/medieval_bayezid_1798215126754.jpg';
import shirvanshahPortrait from '../assets/images/medieval_shirvanshah_1798215128889.jpg';
import europeKingPortrait from '../assets/images/medieval_europe_king_1798215128289.jpg';
import europeQueenPortrait from '../assets/images/medieval_europe_queen_1798215129894.jpg';
import mamlukPortrait from '../assets/images/medieval_mamluk_1798215128410.jpg';
import mingPortrait from '../assets/images/medieval_ming_1798215141697.jpg';
import samuraiPortrait from '../assets/images/medieval_samurai_1798215142380.jpg';
import rusPortrait from '../assets/images/medieval_rus_1798215142876.jpg';
import maliPortrait from '../assets/images/medieval_mali_1798215145350.jpg';
import delhiPortrait from '../assets/images/medieval_delhi_1798215145470.jpg';
import aztecPortrait from '../assets/images/medieval_aztec_1798215144007.jpg';

export interface DiplomaticAchievement {
  partnerKey?: string;
  partnerName: string;
  title: string;
  year: string;
}

export interface CountryDossier {
  president: string; // Authentic 1400 AD monarch / ruler
  regime: string;    // Medieval governance system
  portraitUrl: string;
  populationM: number; // Historical 1400 AD population in millions
  allyKeys: string[];
  achievements: DiplomaticAchievement[];
}

const KNOWN_DOSSIERS: Record<string, CountryDossier> = {
  '031': {
    president: 'Şirvanşah I İbrahim',
    regime: 'Şirvanşahlar monarxiyası',
    portraitUrl: shirvanshahPortrait,
    populationM: 1.6,
    allyKeys: ['860', '268', '398', '792'],
    achievements: [
      { partnerKey: '860', partnerName: 'Teymurilər İmperiyası', title: 'Səmərqənd sarayı ilə dostluq və ticarət sazişi', year: '1395' },
      { partnerKey: '268', partnerName: 'Gürcüstan Krallığı', title: 'Kür çayı və Qafqaz keçidləri barədə razılaşma', year: '1398' },
      { partnerKey: '398', partnerName: 'Qızıl Orda Xanlığı', title: 'Dərbənd və Xəzər karvan yolu müqaviləsi', year: '1399' },
    ],
  },
  '860': {
    president: 'Əmir Teymur (Teymurləng)',
    regime: 'İmperatorluq sultanlığı',
    portraitUrl: timurPortrait,
    populationM: 14.5,
    allyKeys: ['031', '795', '004', '364'],
    achievements: [
      { partnerKey: '031', partnerName: 'Şirvanşahlar Dövləti', title: 'I İbrahim ilə strateji ittifaq fərmanı', year: '1395' },
      { partnerKey: '364', partnerName: 'Teymurilər (Xorasən–İran)', title: 'İpək Yolu karvan təhlükəsizliyi nizamnaməsi', year: '1399' },
    ],
  },
  '364': {
    president: 'Miranşah / Şahrux (Teymurilər)',
    regime: 'İmperiya naibliyi',
    portraitUrl: timurPortrait,
    populationM: 5.2,
    allyKeys: ['860', '031', '004'],
    achievements: [
      { partnerKey: '860', partnerName: 'Teymurilər İmperiyası', title: 'Xorasən və İraq-i Əcəm idarəçilik fərmanı', year: '1397' },
    ],
  },
  '004': {
    president: 'Şahrux Mirzə',
    regime: 'İmperiya naibliyi',
    portraitUrl: timurPortrait,
    populationM: 3.8,
    allyKeys: ['860', '364', '762'],
    achievements: [
      { partnerKey: '860', partnerName: 'Teymurilər İmperiyası', title: 'Herat elm və sənət mərkəzi fərmanı', year: '1399' },
    ],
  },
  '792': {
    president: 'Sultan I Bəyazid (İldırım)',
    regime: 'Osmanlı sultanlığı',
    portraitUrl: bayezidPortrait,
    populationM: 8.6,
    allyKeys: ['100', '807', '688', '818'],
    achievements: [
      { partnerKey: '688', partnerName: 'Serbiya Despotluğu', title: 'Stefan Lazareviç ilə vassal ittifaq sazişi', year: '1390' },
      { partnerKey: '818', partnerName: 'Məmlük Sultanlığı', title: 'Aralıq dənizi və Şam ticarət razılaşması', year: '1398' },
    ],
  },
  '100': {
    president: 'Sultan I Bəyazid (Rumeli)',
    regime: 'Osmanlı bəylərbəyiliyi',
    portraitUrl: bayezidPortrait,
    populationM: 2.1,
    allyKeys: ['792', '807', '688'],
    achievements: [
      { partnerKey: '792', partnerName: 'Osmanlı İmperiyası', title: 'Ədirnə sarayı və Balkan qarnizonları', year: '1396' },
    ],
  },
  '268': {
    president: 'Kral VII Georgi',
    regime: 'Feodal krallıq',
    portraitUrl: shirvanshahPortrait,
    populationM: 1.9,
    allyKeys: ['031', '300', '643'],
    achievements: [
      { partnerKey: '031', partnerName: 'Şirvanşahlar Dövləti', title: 'Qafqaz sülh və qonşuluq məktubu', year: '1398' },
      { partnerKey: '300', partnerName: 'Bizans İmperiyası', title: 'Trabzon–Konstantinopol dəniz ticarəti', year: '1394' },
    ],
  },
  '368': {
    president: 'Qara Yusif / Sultan Əhməd',
    regime: 'Türkmən bəyliyi və sultanlıq',
    portraitUrl: bayezidPortrait,
    populationM: 2.4,
    allyKeys: ['051', '818', '792'],
    achievements: [
      { partnerKey: '818', partnerName: 'Məmlük Sultanlığı', title: 'Qahirə ilə müttəfiqlik və sığınacaq sazişi', year: '1399' },
    ],
  },
  '051': {
    president: 'Qara Yusif (Qara Qoyunlu)',
    regime: 'Türkmən tayfa ittifaqı',
    portraitUrl: shirvanshahPortrait,
    populationM: 1.1,
    allyKeys: ['368', '792'],
    achievements: [
      { partnerKey: '368', partnerName: 'Qara Qoyunlu və Cəlairilər', title: 'Şərqi Anadolu və Bağdad ittifaqı', year: '1398' },
    ],
  },
  '818': {
    president: 'Sultan Fərəc ibn Bərquq',
    regime: 'Məmlük sultanlığı',
    portraitUrl: mamlukPortrait,
    populationM: 7.4,
    allyKeys: ['760', '682', '792', '504'],
    achievements: [
      { partnerKey: '682', partnerName: 'Hicaz Şərifliyi', title: 'Məkkə və Mədinə himayə fərmanı', year: '1399' },
      { partnerKey: '380', partnerName: 'Venesiya Respublikası', title: 'İsgəndəriyyə ədviyyat ticarət sazişi', year: '1397' },
    ],
  },
  '760': {
    president: 'Sultan Fərəc ibn Bərquq (Şam)',
    regime: 'Məmlük naibliyi',
    portraitUrl: mamlukPortrait,
    populationM: 2.6,
    allyKeys: ['818', '422', '275'],
    achievements: [
      { partnerKey: '818', partnerName: 'Məmlük Sultanlığı', title: 'Dəməşq ticarət və müdafiə razılaşması', year: '1398' },
    ],
  },
  '398': {
    president: 'Şadibəy xan (Əmir Edigey)',
    regime: 'Xanlıq (Ulus)',
    portraitUrl: rusPortrait,
    populationM: 6.2,
    allyKeys: ['031', '496', '804'],
    achievements: [
      { partnerKey: '031', partnerName: 'Şirvanşahlar Dövləti', title: 'Volqa–Xəzər karvan təminatı', year: '1399' },
    ],
  },
  '643': {
    president: 'Böyük Knyaz I Vasili',
    regime: 'Böyük knyazlıq',
    portraitUrl: rusPortrait,
    populationM: 5.8,
    allyKeys: ['440', '268', '300'],
    achievements: [
      { partnerKey: '440', partnerName: 'Litva Böyük Knyazlığı', title: 'Sülh və qohumluq ittifaqı (Sofiya Vitovtovna)', year: '1391' },
      { partnerKey: '300', partnerName: 'Bizans İmperiyası', title: 'Kilsə və ticarət əlaqələri', year: '1396' },
    ],
  },
  '250': {
    president: 'Kral VI Karl',
    regime: 'Feodal monarxiya',
    portraitUrl: europeKingPortrait,
    populationM: 16.5,
    allyKeys: ['724', '372', '336'],
    achievements: [
      { partnerKey: '724', partnerName: 'Kastiliya və Araqon', title: 'Donanma və ticarət əməkdaşlığı', year: '1395' },
      { partnerKey: '826', partnerName: 'İngiltərə Krallığı', title: 'Müvəqqəti sülh razılaşması', year: '1396' },
    ],
  },
  '826': {
    president: 'Kral IV Henri',
    regime: 'Feodal krallıq',
    portraitUrl: europeKingPortrait,
    populationM: 3.1,
    allyKeys: ['620', '528', '276'],
    achievements: [
      { partnerKey: '620', partnerName: 'Portuqaliya Krallığı', title: 'Vindzor Əbədi İttifaq Müqaviləsi', year: '1386' },
    ],
  },
  '724': {
    president: 'Kral III Enrike',
    regime: 'Katolik krallıq',
    portraitUrl: europeKingPortrait,
    populationM: 6.4,
    allyKeys: ['250', '336', '620'],
    achievements: [
      { partnerKey: '250', partnerName: 'Fransa Krallığı', title: 'Biskay körfəzi ticarət razılaşması', year: '1394' },
    ],
  },
  '620': {
    president: 'Kral I Juan (Avis)',
    regime: 'Dənizçi krallıq',
    portraitUrl: europeKingPortrait,
    populationM: 1.2,
    allyKeys: ['826', '724', '336'],
    achievements: [
      { partnerKey: '826', partnerName: 'İngiltərə Krallığı', title: 'Vindzor Müqaviləsi və dəniz ticarəti', year: '1386' },
    ],
  },
  '276': {
    president: 'Kral Ruppert (Pfals)',
    regime: 'İmperatorluq (Seçkili monarxiya)',
    portraitUrl: europeKingPortrait,
    populationM: 11.4,
    allyKeys: ['040', '203', '348', '380'],
    achievements: [
      { partnerKey: '040', partnerName: 'Avstriya Hersoqluğu', title: 'İmperiya knyazları razılaşması', year: '1400' },
      { partnerKey: '380', partnerName: 'Venesiya Respublikası', title: 'Alp keçidləri ticarət zəmanəti', year: '1398' },
    ],
  },
  '040': {
    president: 'Hersoq IV Albrecht',
    regime: 'Habsburq hersoqluğu',
    portraitUrl: europeKingPortrait,
    populationM: 2.3,
    allyKeys: ['276', '348', '203'],
    achievements: [
      { partnerKey: '348', partnerName: 'Macarıstan Krallığı', title: 'Dunay ticarət və qoruma paktı', year: '1397' },
    ],
  },
  '203': {
    president: 'Kral IV Vatslav',
    regime: 'Bohemiya krallığı',
    portraitUrl: europeKingPortrait,
    populationM: 2.8,
    allyKeys: ['276', '616', '348'],
    achievements: [
      { partnerKey: '616', partnerName: 'Polşa–Litva İttifaqı', title: 'Praqa–Krakov karvan sazişi', year: '1395' },
    ],
  },
  '616': {
    president: 'Kral II Vladislav Yaqello',
    regime: 'Polşa–Litva krallığı',
    portraitUrl: europeKingPortrait,
    populationM: 5.4,
    allyKeys: ['440', '112', '348'],
    achievements: [
      { partnerKey: '440', partnerName: 'Litva Böyük Knyazlığı', title: 'Krevo İttifaqı', year: '1385' },
    ],
  },
  '440': {
    president: 'Böyük Knyaz Vitovt',
    regime: 'Böyük knyazlıq',
    portraitUrl: rusPortrait,
    populationM: 3.6,
    allyKeys: ['616', '112', '643'],
    achievements: [
      { partnerKey: '616', partnerName: 'Polşa–Litva İttifaqı', title: 'Birgə hərbi ittifaq fərmanı', year: '1398' },
    ],
  },
  '348': {
    president: 'Kral Sigizmund Lüksemburq',
    regime: 'Krallıq',
    portraitUrl: europeKingPortrait,
    populationM: 3.9,
    allyKeys: ['276', '616', '191', '040'],
    achievements: [
      { partnerKey: '276', partnerName: 'Müqəddəs Roma İmperiyası', title: 'Mərkəzi Avropa sərhəd sazişi', year: '1396' },
    ],
  },
  '208': {
    president: 'Kraliça I Marqareta',
    regime: 'Kalmariya ittifaqı monarxiyası',
    portraitUrl: europeQueenPortrait,
    populationM: 2.2,
    allyKeys: ['578', '752', '246', '352'],
    achievements: [
      { partnerKey: '752', partnerName: 'İsveç (Kalmariya)', title: 'Kalmariya Birlik Sazişi', year: '1397' },
      { partnerKey: '578', partnerName: 'Norveç (Kalmariya)', title: 'Skandinaviya dəniz qoruma paktı', year: '1397' },
    ],
  },
  '578': {
    president: 'Kraliça I Marqareta',
    regime: 'Kalmariya ittifaqı krallığı',
    portraitUrl: europeQueenPortrait,
    populationM: 0.7,
    allyKeys: ['208', '752', '352'],
    achievements: [
      { partnerKey: '208', partnerName: 'Kalmariya İttifaqı', title: 'Kalmariya Birlik Sazişi', year: '1397' },
    ],
  },
  '752': {
    president: 'Kraliça I Marqareta',
    regime: 'Kalmariya ittifaqı krallığı',
    portraitUrl: europeQueenPortrait,
    populationM: 0.9,
    allyKeys: ['208', '578', '246'],
    achievements: [
      { partnerKey: '208', partnerName: 'Kalmariya İttifaqı', title: 'Baltik dəniz ticarəti razılaşması', year: '1397' },
    ],
  },
  '300': {
    president: 'İmperator II Manuel Paleoloq',
    regime: 'Bizans imperiyası',
    portraitUrl: rusPortrait,
    populationM: 1.5,
    allyKeys: ['380', '268', '643'],
    achievements: [
      { partnerKey: '380', partnerName: 'Venesiya Respublikası', title: 'Boğazlardan gəmi keçidi və müdafiə razılaşması', year: '1399' },
    ],
  },
  '380': {
    president: 'Doc Mikele Steno',
    regime: 'Dəniz ticarət respublikası',
    portraitUrl: europeKingPortrait,
    populationM: 4.8,
    allyKeys: ['300', '818', '276', '336'],
    achievements: [
      { partnerKey: '818', partnerName: 'Məmlük Sultanlığı', title: 'Şərq ədviyyat və ipək ticarət sazişi', year: '1397' },
      { partnerKey: '300', partnerName: 'Bizans İmperiyası', title: 'Egey və Boğazlar donanma sazişi', year: '1399' },
    ],
  },
  '156': {
    president: 'İmperator Tszyanven (Cu Yunven)',
    regime: 'Səmavi İmperiya (Min sülaləsi)',
    portraitUrl: mingPortrait,
    populationM: 72.0,
    allyKeys: ['410', '458', '704', '392'],
    achievements: [
      { partnerKey: '410', partnerName: 'Coson Krallığı', title: 'Xərac və kitab mübadiləsi razılaşması', year: '1398' },
      { partnerKey: '458', partnerName: 'Malakka Sultanlığı', title: 'Cənub dənizləri ticarət zəmanəti', year: '1400' },
    ],
  },
  '392': {
    president: 'Şoqun Aşikaga Yoşimitsu',
    regime: 'Şoqunluq (Muromaçi)',
    portraitUrl: samuraiPortrait,
    populationM: 12.2,
    allyKeys: ['156', '410'],
    achievements: [
      { partnerKey: '156', partnerName: 'Min İmperiyası', title: 'Gümüş və ipək dəniz ticarəti', year: '1399' },
    ],
  },
  '410': {
    president: 'Kral Çonqconq (Yi Banq-qva)',
    regime: 'Konfusian krallıq',
    portraitUrl: mingPortrait,
    populationM: 5.5,
    allyKeys: ['156', '392'],
    achievements: [
      { partnerKey: '156', partnerName: 'Min İmperiyası', title: 'Böyük səfirlik və ticarət sazişi', year: '1398' },
    ],
  },
  '356': {
    president: 'Sultan Nəsirəddin Mahmud Şah',
    regime: 'Tuğluq sultanlığı',
    portraitUrl: delhiPortrait,
    populationM: 58.0,
    allyKeys: ['050', '586', '144'],
    achievements: [
      { partnerKey: '050', partnerName: 'Benqal Sultanlığı', title: 'Qanq vadisi ticarət razılaşması', year: '1399' },
    ],
  },
  '050': {
    president: 'Sultan Qiyasəddin Əzəm Şah',
    regime: 'Sultanlıq',
    portraitUrl: delhiPortrait,
    populationM: 18.0,
    allyKeys: ['156', '356', '458'],
    achievements: [
      { partnerKey: '156', partnerName: 'Min İmperiyası', title: 'Nankin sarayına səfirlik göndərildi', year: '1399' },
    ],
  },
  '586': {
    president: 'Xızır xan (Multan hakimi)',
    regime: 'Əmirlik',
    portraitUrl: delhiPortrait,
    populationM: 9.5,
    allyKeys: ['860', '356'],
    achievements: [
      { partnerKey: '860', partnerName: 'Teymurilər İmperiyası', title: 'Hind çayı vadisi idarəçilik sazişi', year: '1399' },
    ],
  },
  '466': {
    president: 'Mansa Mahmud I',
    regime: 'Qərbi Afrika imperiyası',
    portraitUrl: maliPortrait,
    populationM: 11.0,
    allyKeys: ['686', '324', '504'],
    achievements: [
      { partnerKey: '504', partnerName: 'Mərinilər Sultanlığı', title: 'Səhra qızıl və duz karvan yolu', year: '1394' },
    ],
  },
  '504': {
    president: 'Sultan II Əbu Səid Osman',
    regime: 'Mərinilər sultanlığı',
    portraitUrl: mamlukPortrait,
    populationM: 4.2,
    allyKeys: ['012', '788', '466', '818'],
    achievements: [
      { partnerKey: '466', partnerName: 'Mali İmperiyası', title: 'Səhra qızıl ticarəti müqaviləsi', year: '1398' },
    ],
  },
  '231': {
    president: 'İmperator I Davit',
    regime: 'Xristian imperiya',
    portraitUrl: maliPortrait,
    populationM: 6.4,
    allyKeys: ['232', '818', '300'],
    achievements: [
      { partnerKey: '818', partnerName: 'Məmlük Sultanlığı', title: 'Nil vadisi və həcc yolu sazişi', year: '1395' },
    ],
  },
  '484': {
    president: 'Tlatoani Uitsiliuitl',
    regime: 'Meşika şəhər-dövləti',
    portraitUrl: aztecPortrait,
    populationM: 4.6,
    allyKeys: ['320'],
    achievements: [
      { partnerKey: '320', partnerName: 'Mayya Şəhər-Dövlətləri', title: 'Obsidian və kakao ticarət yolu', year: '1397' },
    ],
  },
  '604': {
    president: 'Sapa İnka Yauar Uakak',
    regime: 'And krallığı',
    portraitUrl: aztecPortrait,
    populationM: 6.2,
    allyKeys: ['aymara_1400'],
    achievements: [
      { partnerKey: 'aymara_1400', partnerName: 'Aymara Krallıqları', title: 'Dağ yolları və qarğıdalı anbarları sazişi', year: '1398' },
    ],
  },
  karaman_1400: {
    president: 'II Mehmed bəy (Karamanoğlu)',
    regime: 'Anadolu bəyliyi',
    portraitUrl: bayezidPortrait,
    populationM: 2.1,
    allyKeys: ['818', 'aydin_1400'],
    achievements: [
      { partnerKey: '818', partnerName: 'Məmlük Sultanlığı', title: 'Kilikiya və Toros keçidi müttəfiqliyi', year: '1398' },
    ],
  },
  aydin_1400: {
    president: 'İsa bəy (Aydınoğlu)',
    regime: 'Egey dəniz bəyliyi',
    portraitUrl: bayezidPortrait,
    populationM: 0.9,
    allyKeys: ['karaman_1400', '792'],
    achievements: [
      { partnerKey: '380', partnerName: 'Venesiya Respublikası', title: 'İzmir və Ayasuluq liman ticarəti', year: '1396' },
    ],
  },
  trebizond_1400: {
    president: 'III Manuel Komnenos',
    regime: 'Qara dəniz imperiyası',
    portraitUrl: europeKingPortrait,
    populationM: 0.8,
    allyKeys: ['268', '300'],
    achievements: [
      { partnerKey: '268', partnerName: 'Gürcüstan Krallığı', title: 'Qara dəniz ticarət və evlilik ittifaqı', year: '1395' },
    ],
  },
  aragon_1400: {
    president: 'I Martin (İnsansevər)',
    regime: 'Araqon tacı',
    portraitUrl: europeKingPortrait,
    populationM: 3.1,
    allyKeys: ['sicily_1400', 'sardinia_1400', '336'],
    achievements: [
      { partnerKey: 'sicily_1400', partnerName: 'Siciliya Krallığı', title: 'Aralıq dənizi ticarət donanması', year: '1399' },
    ],
  },
  granada_1400: {
    president: 'VII Məhəmməd (Nəsri)',
    regime: 'Əndəlüs əmirliyi',
    portraitUrl: mamlukPortrait,
    populationM: 1.4,
    allyKeys: ['504', '788'],
    achievements: [
      { partnerKey: '504', partnerName: 'Mərakeş (Mərinilər)', title: 'Cəbəllütariq boğazı sülh və ticarət sazişi', year: '1397' },
    ],
  },
  scotland_1400: {
    president: 'III Robert (Stüart)',
    regime: 'Şotlandiya krallığı',
    portraitUrl: europeKingPortrait,
    populationM: 0.9,
    allyKeys: ['250', '208'],
    achievements: [
      { partnerKey: '250', partnerName: 'Fransa Krallığı', title: 'Qədim İttifaq (Auld Alliance) yenilənməsi', year: '1398' },
    ],
  },
  novgorod_1400: {
    president: 'Posadnik İvan Lukiniç',
    regime: 'Veçe ticarət respublikası',
    portraitUrl: rusPortrait,
    populationM: 1.8,
    allyKeys: ['643', '616'],
    achievements: [
      { partnerKey: '428', partnerName: 'Tevton–Livoniya Ordeni', title: 'Baltik kürk və mum ticarət müqaviləsi', year: '1396' },
    ],
  },
  white_horde_1400: {
    president: 'Əmir Edigey və Timur Qutluq',
    regime: 'Köçəri xanlıq',
    portraitUrl: timurPortrait,
    populationM: 2.9,
    allyKeys: ['398', '860'],
    achievements: [
      { partnerKey: '398', partnerName: 'Qızıl Orda (Qərb)', title: 'Volqa–İrtış çöl birliyi', year: '1399' },
    ],
  },
  brittany_1400: {
    president: 'V Jan (Monfor)',
    regime: 'Müstəqil hersoqluq',
    portraitUrl: europeKingPortrait,
    populationM: 1.3,
    allyKeys: ['826', '250'],
    achievements: [
      { partnerKey: '250', partnerName: 'Fransa Krallığı', title: 'Nant duz və dəniz ticarəti razılaşması', year: '1399' },
    ],
  },
  vijayanagara_1400: {
    president: 'II Harihara (Sanqama)',
    regime: 'Cənubi Hindistan imperiyası',
    portraitUrl: delhiPortrait,
    populationM: 14.5,
    allyKeys: ['orissa_1400', '144'],
    achievements: [
      { partnerKey: '512', partnerName: 'Hörmüz Əmirliyi', title: 'Ərəb atları və ədviyyat liman mübadiləsi', year: '1397' },
    ],
  },
  majapahit_1400: {
    president: 'Vikramavardhana',
    regime: 'Nusantara dəniz imperiyası',
    portraitUrl: mingPortrait,
    populationM: 9.8,
    allyKeys: ['srivijaya_1400', 'champa_1400', '156'],
    achievements: [
      { partnerKey: '156', partnerName: 'Min İmperiyası', title: 'Ədviyyat adaları və Nankin elçiliyi', year: '1398' },
    ],
  },
  tibet_1400: {
    president: 'Qonqma Draqpa Gyaltsen',
    regime: 'Faqmodrupa monastır hökuməti',
    portraitUrl: mingPortrait,
    populationM: 2.2,
    allyKeys: ['156', 'kashmir_1400'],
    achievements: [
      { partnerKey: '156', partnerName: 'Min İmperiyası', title: 'Çay–at ticarət yolu fərmanı', year: '1399' },
    ],
  },
};

const REGION_ALLIES_POOL: Record<RegionName, string[]> = {
  Avropa: ['276', '250', '380', '724', '616', '826'],
  Qafqaz: ['031', '792', '268', '860'],
  'Yaxın Şərq': ['792', '818', '860', '368', '682'],
  Asiya: ['156', '356', '392', '410', '860'],
  Afrika: ['818', '504', '466', '231', '834'],
  'Şimali Amerika': ['484', '320', '840'],
  'Cənubi Amerika': ['604', '170', '218', '076'],
  Okeaniya: ['036', '554', '360'],
  Antarktida: ['032', '036'],
};

const ACHIEVEMENT_TEMPLATES = [
  'Karvan ticarəti və gömrük güzəşti sazişi',
  'Sərhəd qalaları barədə sülh məktubu',
  'Dəniz limanları və gəmiçilik razılaşması',
  'Qarşılıqlı müdafiə və elçilik mübadiləsi',
  'Ədviyyat, duz və parça ticarəti fərmanı',
];

function hashKey(key: string): number {
  let h = 0;
  for (let i = 0; i < key.length; i += 1) {
    h = (h * 33 + key.charCodeAt(i)) | 0;
  }
  return Math.abs(h);
}

const REGION_PORTRAITS: Record<RegionName, string[]> = {
  Avropa: [europeKingPortrait, europeQueenPortrait, rusPortrait],
  Qafqaz: [shirvanshahPortrait, timurPortrait, bayezidPortrait],
  'Yaxın Şərq': [bayezidPortrait, mamlukPortrait, shirvanshahPortrait],
  Asiya: [mingPortrait, delhiPortrait, timurPortrait, samuraiPortrait],
  Afrika: [maliPortrait, mamlukPortrait],
  'Şimali Amerika': [aztecPortrait],
  'Cənubi Amerika': [aztecPortrait],
  Okeaniya: [aztecPortrait, mingPortrait],
  Antarktida: [europeKingPortrait],
};

const REGION_REGIMES: Record<RegionName, string[]> = {
  Avropa: ['Feodal krallıq', 'Hersoqluq', 'Ticarət respublikası'],
  Qafqaz: ['Şahlıq', 'Feodal krallıq', 'Bəylik'],
  'Yaxın Şərq': ['Sultanlıq', 'Əmirlik', 'Xəlifəlik himayəsi'],
  Asiya: ['İmperiya', 'Sultanlıq', 'Xanlıq', 'Krallıq'],
  Afrika: ['Sultanlıq', 'İmperiya', 'Qəbilə ittifaqı'],
  'Şimali Amerika': ['Şəhər-dövlət', 'Qəbilə konfederasiyası'],
  'Cənubi Amerika': ['Krallıq', 'Qəbilə birliyi'],
  Okeaniya: ['Qəbilə krallığı', 'Ada başçılığı'],
  Antarktida: ['Kəşf edilməmiş ərazi'],
};

const REGION_TITLES: Record<RegionName, string> = {
  Avropa: 'Kral',
  Qafqaz: 'Şah',
  'Yaxın Şərq': 'Sultan',
  Asiya: 'Xan',
  Afrika: 'Əmir',
  'Şimali Amerika': 'Başçı',
  'Cənubi Amerika': 'İnka / Başçı',
  Okeaniya: 'Başçı',
  Antarktida: 'Naməlum',
};

export function getCountryDossier(
  key: string,
  countryName: string,
  region: RegionName,
  economy: number,
  getNameByKey: (k: string) => string
): CountryDossier {
  if (KNOWN_DOSSIERS[key]) {
    return KNOWN_DOSSIERS[key];
  }

  const h = hashKey(key);
  const popBase = Math.max(0.2, Math.min(28, (economy / 28000) * (0.9 + (h % 25) / 10)));
  const pool = (REGION_ALLIES_POOL[region] ?? ['276', '860', '156']).filter((k) => k !== key);
  const allyCount = Math.min(pool.length, 2 + (h % 2));
  const allyKeys = pool.slice(0, allyCount);

  const portraits = REGION_PORTRAITS[region] ?? [europeKingPortrait];
  const portraitUrl = portraits[h % portraits.length];

  const regimes = REGION_REGIMES[region] ?? ['Feodal krallıq'];
  const regime = regimes[h % regimes.length];

  const title = REGION_TITLES[region] ?? 'Hökmdar';
  const achievements: DiplomaticAchievement[] = allyKeys.map((allyKey, idx) => ({
    partnerKey: allyKey,
    partnerName: getNameByKey(allyKey),
    title: ACHIEVEMENT_TEMPLATES[(h + idx) % ACHIEVEMENT_TEMPLATES.length],
    year: String(1390 + ((h + idx) % 10)),
  }));

  return {
    president: `${countryName} — ${title}`,
    regime,
    portraitUrl,
    populationM: Math.round(popBase * 10) / 10,
    allyKeys,
    achievements,
  };
}
