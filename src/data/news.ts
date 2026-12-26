export type NewsSeverity = 'info' | 'positive' | 'warning' | 'critical';
export type NewsCategory = 'unrest' | 'economy' | 'politics' | 'global' | 'war';

export interface NewsItem {
  id: string;
  headline: string;
  body: string;
  severity: NewsSeverity;
  category: NewsCategory;
  timeLabel: string;
  focusCountryKey?: string;
}

interface NewsContext {
  countryName: string;
  capital: string;
  taxName: string;
  newRate: number;
  welfare: number;
  totalTaxSum: number;
}

function nowTimeLabel(): string {
  const d = new Date();
  const h = String(d.getHours()).padStart(2, '0');
  const m = String(d.getMinutes()).padStart(2, '0');
  return `${h}:${m}`;
}

function pick<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function makeId(): string {
  return `news_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
}

export function createWelcomeNews(countryName: string, capital?: string): NewsItem {
  const city = capital || countryName;
  return {
    id: makeId(),
    headline: `1400-cü il: ${countryName} taxtında yeni dövr başladı`,
    body: `${city} qalasının divarları üzərində bayraqlar dalğalanır. Əyanlar və xalq yeni fərmanları gözləyir.`,
    severity: 'info',
    category: 'politics',
    timeLabel: nowTimeLabel(),
  };
}

export function createTaxChangeNews(
  ctx: NewsContext,
  direction: 'up' | 'down' | 'added' | 'removed'
): NewsItem {
  const city = ctx.capital || ctx.countryName;
  const isSevere = ctx.welfare <= 45 || ctx.totalTaxSum >= 62;
  const isHigh = ctx.welfare <= 62 || ctx.totalTaxSum >= 46;

  if (direction === 'removed') {
    return {
      id: makeId(),
      headline: `"${ctx.taxName}" ləğv edildi — rəiyyət məmnundur`,
      body: `${city} əhalisi və tacirlər ${ctx.countryName} sarayının bu fərmanını alqışladı.`,
      severity: 'positive',
      category: 'economy',
      timeLabel: nowTimeLabel(),
    };
  }

  if (direction === 'down') {
    const templates = [
      {
        headline: `${ctx.taxName} ${ctx.newRate}% səviyyəsinə endirildi`,
        body: `${city} bazarlarında canlanma başladı. Rəiyyət və sənətkarlar bu güzəşti razılıqla qarşıladı.`,
      },
      {
        headline: `${ctx.countryName} üzrə vergi yumşalması sevinc doğurdu`,
        body: `${ctx.taxName} yükü azaldıqdan sonra kəndlərdə sakitlik bərpa olundu.`,
      },
    ];
    const t = pick(templates);
    return {
      id: makeId(),
      headline: t.headline,
      body: t.body,
      severity: 'positive',
      category: 'economy',
      timeLabel: nowTimeLabel(),
    };
  }

  if (isSevere) {
    const severeTemplates = [
      {
        headline: `TƏCİLİ: ${ctx.countryName} kəndliləri üsyana qalxdı!`,
        body: `${ctx.taxName} (${ctx.newRate}%) fərmanından sonra ${city} qapıları qarşısında qəzəbli xalq məşəllərlə yığışıb!`,
      },
      {
        headline: `${city} meydanında qiyam: vergi yığanlar qovuldu`,
        body: `Əsəbiləşmiş sənətkarlar və kəndlilər bazar meydanında ocaqlar qalayaraq darvazaları bağlayıb.`,
      },
      {
        headline: `Üsyan böyüyür — "${ctx.taxName}" fərmanına etiraz!`,
        body: `Rifahın ${ctx.welfare}%-ə düşməsi səbri daşırdı. Qoşunlar qala divarlarında hazır vəziyyətə gətirilib.`,
      },
    ];
    const t = pick(severeTemplates);
    return {
      id: makeId(),
      headline: t.headline,
      body: t.body,
      severity: 'critical',
      category: 'unrest',
      timeLabel: nowTimeLabel(),
    };
  }

  if (isHigh) {
    const highTemplates = [
      {
        headline: `${city} sakinləri ${ctx.taxName} artımına görə narazıdır`,
        body: `Yeni ${ctx.newRate}% dərəcə tacirlər və kəndlilər arasında ciddi qəzəb yaradıb.`,
      },
      {
        headline: `Gərginlik artır: bazarlarda ticarət ləngiyir`,
        body: `"${ctx.taxName}" rüsumu əhalini sıxır. Dükan sahibləri şikayət məktubu göndərdi.`,
      },
    ];
    const t = pick(highTemplates);
    return {
      id: makeId(),
      headline: t.headline,
      body: t.body,
      severity: 'warning',
      category: 'unrest',
      timeLabel: nowTimeLabel(),
    };
  }

  const mildTemplates =
    direction === 'added'
      ? [
          {
            headline: `Yeni vergi tətbiq olundu: ${ctx.taxName} (${ctx.newRate}%)`,
            body: `${city} divanı xəzinəni doldurmaq üçün "${ctx.taxName}" bacını elan etdi.`,
          },
          {
            headline: `${ctx.countryName} sarayı "${ctx.taxName}" fərmanı verdi`,
            body: `Xəzinə gəliri artsa da, bəzi ailələr taxıl və parça xərcindən şikayətlənir.`,
          },
        ]
      : [
          {
            headline: `${ctx.taxName} ${ctx.newRate}% səviyyəsinə qaldırıldı`,
            body: `${city} sakinləri qiymət artımından narahatdır. Xalq rifahı hazırda ${ctx.welfare}%-dir.`,
          },
        ];

  const t = pick(mildTemplates);
  return {
    id: makeId(),
    headline: t.headline,
    body: t.body,
    severity: 'warning',
    category: 'economy',
    timeLabel: nowTimeLabel(),
  };
}

export function createFacilityNews(
  countryName: string,
  capital: string | undefined,
  facilityName: string,
  stage: 'started' | 'completed',
  unemploymentDrop?: number,
  welfareGain?: number
): NewsItem {
  const city = capital || countryName;
  if (stage === 'started') {
    return {
      id: makeId(),
      headline: `Yeni ${facilityName} tikintisinə başlanıldı`,
      body: `${city} yaxınlığında ustalar işə başladı. Xəzinədən qızıl ayrıldı, tamamlananda ticarət və rifah artacaq.`,
      severity: 'info',
      category: 'economy',
      timeLabel: nowTimeLabel(),
    };
  }
  return {
    id: makeId(),
    headline: `${facilityName} tikilib istifadəyə verildi!`,
    body: `${countryName} üzrə yeni işlər açıldı: işsizlik −${(unemploymentDrop ?? 0).toFixed(1)}% azaldı, rifah +${welfareGain ?? 0}% yüksəldi.`,
    severity: 'positive',
    category: 'economy',
    timeLabel: nowTimeLabel(),
  };
}

export function createInflationNews(
  countryName: string,
  capital: string | undefined,
  inflation: number,
  reason: 'spending' | 'low-treasury'
): NewsItem {
  const city = capital || countryName;
  const pct = inflation.toFixed(1);

  if (inflation >= 22) {
    return {
      id: makeId(),
      headline: `TƏCİLİ: ${countryName} bahalaşma böhranında (${pct}%)!`,
      body: `${city} bazarlarında sikkə dəyərini itirir, taxıl və çörək kəskin bahalaşıb.`,
      severity: 'critical',
      category: 'unrest',
      timeLabel: nowTimeLabel(),
    };
  }

  return {
    id: makeId(),
    headline: `Bazarlarda bahalaşma: ${pct}%`,
    body:
      reason === 'spending'
        ? `Xəzinədən böyük qızıl xərcindən sonra ${city} bazarlarında qiymətlər qalxdı.`
        : `Xəzinə zəiflədikcə ${countryName} üzrə sikkənin dəyəri azalır.`,
    severity: 'warning',
    category: 'economy',
    timeLabel: nowTimeLabel(),
  };
}

export function createMilitaryNews(
  countryName: string,
  capital: string | undefined,
  actionTitle: string,
  powerGainText: string
): NewsItem {
  const city = capital || countryName;
  return {
    id: makeId(),
    headline: `${countryName} qoşununu gücləndirir: ${actionTitle}`,
    body: `${city} sərkərdəliyi yeni əsgər və silah tədarükü fərmanını təsdiqlədi (${powerGainText}).`,
    severity: 'info',
    category: 'politics',
    timeLabel: nowTimeLabel(),
  };
}

export function createGlobalDiplomacyNews(
  headline: string,
  body: string,
  focusCountryKey?: string
): NewsItem {
  return {
    id: makeId(),
    headline,
    body,
    severity: 'info',
    category: 'global',
    timeLabel: nowTimeLabel(),
    focusCountryKey,
  };
}

export function createWarDeclarationNews(
  attackerName: string,
  defenderName: string,
  attackerKey: string,
  isNeighbor = false
): NewsItem {
  return {
    id: makeId(),
    headline: `TƏCİLİ: ${attackerName} ${defenderName}-ə müharibə elan etdi!`,
    body: isNeighbor
      ? `Sərhəd qalalarında təbil çalındı — ${attackerName} və ${defenderName} süvari və piyada döyüşlərinə başlayıb.`
      : `Səfər elan olundu — ${attackerName} ordusu ${defenderName} istiqamətinə mancanaq və dəniz yürüşünə çıxıb.`,
    severity: 'critical',
    category: 'war',
    timeLabel: nowTimeLabel(),
    focusCountryKey: attackerKey,
  };
}

export function createWarEndedNews(
  attackerName: string,
  defenderName: string,
  focusCountryKey: string
): NewsItem {
  return {
    id: makeId(),
    headline: `${attackerName} və ${defenderName} arasında atəşkəs imzalandı`,
    body: `Şiddətli döyüşlərdən sonra tərəflər qılıncları qınına qoyub sülh danışıqlarına razılaşdı.`,
    severity: 'positive',
    category: 'global',
    timeLabel: nowTimeLabel(),
    focusCountryKey,
  };
}

export function createWarPeaceTreatyNews(
  winnerName: string,
  loserName: string,
  focusCountryKey: string,
  capturedPct: number
): NewsItem {
  const detail =
    capturedPct >= 10
      ? `${winnerName} sərhəd bölgələrinin ${capturedPct}%-ni ələ keçirərək rəsmi sülh fərmanı imzaladı.`
      : `${winnerName} və ${loserName} elçiləri razılığa gələrək müharibəni bitirdi.`;
  return {
    id: makeId(),
    headline: `SÜLH SAZİŞİ: ${winnerName} və ${loserName} müharibəni bitirdi`,
    body: detail,
    severity: 'positive',
    category: 'global',
    timeLabel: nowTimeLabel(),
    focusCountryKey,
  };
}

export function createOverflightNews(
  requesterName: string,
  targetName: string,
  granted: boolean
): NewsItem {
  if (granted) {
    return {
      id: makeId(),
      headline: `${requesterName} qoşunlarına torpaqlarımızdan keçid açıldı`,
      body: `${targetName} səfəri üçün karvan və ordu yoluna icazə verildi. Münasibət +1% yaxınlaşdı.`,
      severity: 'positive',
      category: 'global',
      timeLabel: nowTimeLabel(),
    };
  }
  return {
    id: makeId(),
    headline: `${requesterName} qoşunlarının keçid tələbi rədd edildi`,
    body: `Ölkə sərhədləri bağlı saxlanıldı, əcnəbi qoşunlar dolama yolla yönəldi.`,
    severity: 'warning',
    category: 'global',
    timeLabel: nowTimeLabel(),
  };
}

export function createTerritoryCaptureNews(
  winnerName: string,
  loserName: string,
  percent: number,
  focusCountryKey: string
): NewsItem {
  return {
    id: makeId(),
    headline: `${winnerName} ${loserName} torpaqlarında ${percent}% irəlilədi`,
    body: `Cəbhədə qalib gələn ${winnerName} qoşunları yeni qala və sərhəd kəndlərini nəzarətə aldı.`,
    severity: 'warning',
    category: 'war',
    timeLabel: nowTimeLabel(),
    focusCountryKey,
  };
}

export function createWarVictoryNews(
  winnerName: string,
  loserName: string,
  focusCountryKey: string
): NewsItem {
  return {
    id: makeId(),
    headline: `SÜLH SAZİŞİ: ${winnerName} ${loserName} üzərində üstünlük qazandı`,
    body: `Tərəflər sülh fərmanı imzalayıb hərbi əməliyyatları dayandırdı.`,
    severity: 'positive',
    category: 'global',
    timeLabel: nowTimeLabel(),
    focusCountryKey,
  };
}

export function createWarAidNews(
  countryName: string,
  targetName: string,
  aidLabel: string,
  relationGain: number
): NewsItem {
  return {
    id: makeId(),
    headline: `${targetName} dövlətinə ${aidLabel.toLowerCase()} göndərildi`,
    body: `${countryName} döyüşən ${targetName} tərəfinə dəstək verdi. Yaxınlıq +${relationGain}% artdı.`,
    severity: 'positive',
    category: 'global',
    timeLabel: nowTimeLabel(),
  };
}

export function createRelationPactNews(
  countryName: string,
  targetName: string,
  pactLabel: string,
  relationGain: number
): NewsItem {
  return {
    id: makeId(),
    headline: `${targetName} ilə yeni saziş: ${pactLabel}`,
    body: `${countryName} və ${targetName} arasında "${pactLabel}" quruldu. Münasibət +${relationGain}% möhkəmləndi.`,
    severity: 'positive',
    category: 'global',
    timeLabel: nowTimeLabel(),
  };
}

export function createWarAttackNews(
  attackerName: string,
  targetName: string,
  methodLabel: string,
  pushPct: number
): NewsItem {
  return {
    id: makeId(),
    headline: `${targetName} cəbhəsinə hücum: ${methodLabel}`,
    body: `${attackerName} qoşunu "${methodLabel}" ilə cəbhədə +${pushPct}% irəlilədi.`,
    severity: 'warning',
    category: 'war',
    timeLabel: nowTimeLabel(),
  };
}

export function createAllyAidReceivedNews(
  allyCount: number,
  topAllyName: string,
  soldiersAdded: number,
  economyAddedM: number
): NewsItem {
  return {
    id: makeId(),
    headline: `Müttəfiqlərdən kömək gəldi! (${allyCount} dövlət)`,
    body: `Başda ${topAllyName} olmaqla dost saraylar +${soldiersAdded.toLocaleString('en-US')} piyada və ${economyAddedM} qızıl göndərdi.`,
    severity: 'positive',
    category: 'war',
    timeLabel: nowTimeLabel(),
  };
}

export function createCeasefireNews(
  countryName: string,
  targetName: string
): NewsItem {
  return {
    id: makeId(),
    headline: `${countryName} və ${targetName} atəşkəs imzaladı`,
    body: `Döyüş dayandırıldı. Xəzinə, bazarlar və əhali sabitləşməyə başlayır.`,
    severity: 'positive',
    category: 'global',
    timeLabel: nowTimeLabel(),
  };
}

export function createTradeRouteNews(
  partnerName: string,
  accepted: boolean,
  rawGain: number
): NewsItem {
  if (accepted) {
    return {
      id: makeId(),
      headline: `${partnerName} ilə yeni karvan yolu açıldı!`,
      body: `Təklif qəbul edildi: xammal axını (+${rawGain}/dövr), qızıl gəliri və sikkə dəyəri yüksələcək.`,
      severity: 'positive',
      category: 'economy',
      timeLabel: nowTimeLabel(),
    };
  }
  return {
    id: makeId(),
    headline: `${partnerName} karvan yolu təklifini rədd etdi`,
    body: `Əvvəlcə bu dövlətlə elçilik və yaxınlıq əlaqəsini artırmaq faydalı olar.`,
    severity: 'warning',
    category: 'economy',
    timeLabel: nowTimeLabel(),
  };
}

export function createAllyJoinedWarNews(
  allyName: string,
  enemyName: string,
  allyKey: string
): NewsItem {
  return {
    id: makeId(),
    headline: `${allyName} sənin tərəfindən savaşa qoşuldu!`,
    body: `Müttəfiqin ${allyName} ${enemyName} cəbhəsinə süvari və mancanaq dəstəyi göndərdi.`,
    severity: 'positive',
    category: 'war',
    timeLabel: nowTimeLabel(),
    focusCountryKey: allyKey,
  };
}

export function createAllyRefusedWarNews(allyName: string): NewsItem {
  return {
    id: makeId(),
    headline: `${allyName} səfərə qoşulmaqdan imtina etdi`,
    body: `Müttəfiq hökmdar hazırda qoşunlarını uzaq səfərə çıxara bilməyəcəyini bildirdi.`,
    severity: 'warning',
    category: 'global',
    timeLabel: nowTimeLabel(),
  };
}

export function createEnemyAllyJoinedNews(
  enemyName: string,
  enemyAllyName: string,
  enemyAllyKey: string
): NewsItem {
  return {
    id: makeId(),
    headline: `TƏCİLİ: ${enemyAllyName} ${enemyName} tərəfindən savaşa qoşuldu!`,
    body: `Düşmənin müttəfiqi sənə qarşı cəbhə açdı. Savaşda güc balansı dəyişir.`,
    severity: 'critical',
    category: 'war',
    timeLabel: nowTimeLabel(),
    focusCountryKey: enemyAllyKey,
  };
}

export function createEnemyCounterStrikeNews(
  enemyName: string,
  strikeType: 'ground' | 'air' | 'missile' | 'naval',
  pushPct: number,
  enemyKey: string
): NewsItem {
  const strikeLabel =
    strikeType === 'naval'
      ? 'dənizdən qalera və top basqını'
      : strikeType === 'missile'
        ? 'barıt topu atəşi'
        : strikeType === 'air'
          ? 'mancanaq mühasirəsi'
          : 'güclü süvari və piyada hücumu';
  return {
    id: makeId(),
    headline: `${enemyName} əks-hücuma keçdi: ${strikeLabel}!`,
    body: `Düşmən qoşunu torpaqlarında −${Number.isInteger(pushPct) ? pushPct : pushPct.toFixed(1)}% irəlilədi, xəzinə və orduya ziyan dəydi.`,
    severity: 'critical',
    category: 'war',
    timeLabel: nowTimeLabel(),
    focusCountryKey: enemyKey,
  };
}

export function createPeaceSummitSignedNews(
  summitCity: string,
  playerName: string,
  enemyName: string,
  moneyM: number,
  landPct: number
): NewsItem {
  const parts: string[] = [];
  if (landPct > 0) parts.push(`${landPct}% torpaq ${playerName}-ə birləşdirildi`);
  else if (landPct < 0) parts.push(`${Math.abs(landPct)}% torpaq ${enemyName}-ə verildi`);
  if (moneyM > 0) parts.push(`${moneyM} qızıl təzminat alındı`);
  else if (moneyM < 0) parts.push(`${Math.abs(moneyM)} qızıl təzminat ödənildi`);
  const summary = parts.length > 0 ? parts.join(', ') : 'sərhədlər olduğu kimi qaldı';
  return {
    id: makeId(),
    headline: `${summitCity} Sülh Fərmanı imzalandı!`,
    body: `${playerName} və ${enemyName} arasında müharibə bitdi: ${summary}.`,
    severity: 'positive',
    category: 'global',
    timeLabel: nowTimeLabel(),
  };
}

export function createAllyStrikeNews(
  allyName: string,
  enemyName: string,
  pushPct: number,
  allyKey: string
): NewsItem {
  return {
    id: makeId(),
    headline: `Müttəfiqin ${allyName} ${enemyName}-ə zərbə endirdi!`,
    body: `${allyName} qüvvələri mühasirə və süvari dəstəyi ilə cəbhədə +${pushPct.toFixed(1)}% irəliləməyə kömək etdi.`,
    severity: 'positive',
    category: 'war',
    timeLabel: nowTimeLabel(),
    focusCountryKey: allyKey,
  };
}

export function createEnemyAllyStrikeNews(
  enemyAllyName: string,
  pushPct: number,
  enemyAllyKey: string
): NewsItem {
  return {
    id: makeId(),
    headline: `TƏCİLİ: ${enemyAllyName} qalalarımıza zərbə endirdi!`,
    body: `Düşmən müttəfiqi mühasirəyə qoşularaq mövqelərimizi vurdu (−${pushPct.toFixed(1)}%).`,
    severity: 'critical',
    category: 'war',
    timeLabel: nowTimeLabel(),
    focusCountryKey: enemyAllyKey,
  };
}
