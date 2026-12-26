import { getCountryBaseColor, getCountryMeta } from '../data/countriesAz';

interface MedievalBannerProps {
  countryKey: string;
  className?: string;
  title?: string;
}

function hashStr(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i += 1) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h >>> 0);
}

/** Returns authentic Year 1400 AD heraldic SVG markup (viewBox="0 0 36 24") */
export function getMedievalBannerInnerSvg(countryKey: string): string {
  const meta = getCountryMeta(countryKey, countryKey);
  const group = meta.realmGroup;
  const key = countryKey;
  const base = getCountryBaseColor(countryKey, meta.region);

  // Ottoman Empire — crimson silk banner with three gold crescents
  if (group === 'ottoman' || key === '792') {
    return `
      <rect width="36" height="24" fill="#8b1f22"/>
      <rect x="0.7" y="0.7" width="34.6" height="22.6" fill="none" stroke="#e4c06e" stroke-width="1.1"/>
      <circle cx="13" cy="8.5" r="3.2" fill="#f1d07a"/><circle cx="14.4" cy="8.5" r="2.7" fill="#8b1f22"/>
      <circle cx="13" cy="15.8" r="3.2" fill="#f1d07a"/><circle cx="14.4" cy="15.8" r="2.7" fill="#8b1f22"/>
      <circle cx="22.8" cy="12" r="3.8" fill="#f1d07a"/><circle cx="24.5" cy="12" r="3.2" fill="#8b1f22"/>
      <polygon points="25.2,12 26.2,11.6 25.9,10.5 26.7,11.2 27.6,10.7 27.2,11.7 28,12.3 26.9,12.3 26.5,13.2 26.2,12.2" fill="#f1d07a"/>
    `;
  }

  // Timurid Empire — royal lapis cobalt banner with classic triple-sphere Tamga in gold
  if (group === 'timurid' || key === '860') {
    return `
      <rect width="36" height="24" fill="#23406d"/>
      <rect x="0.8" y="0.8" width="34.4" height="22.4" fill="none" stroke="#e4be64" stroke-width="1.2"/>
      <circle cx="18" cy="8.2" r="3.4" fill="#f0ca6e"/>
      <circle cx="13.8" cy="15.2" r="3.4" fill="#f0ca6e"/>
      <circle cx="22.2" cy="15.2" r="3.4" fill="#f0ca6e"/>
      <circle cx="18" cy="8.2" r="1.4" fill="#23406d"/>
      <circle cx="13.8" cy="15.2" r="1.4" fill="#23406d"/>
      <circle cx="22.2" cy="15.2" r="1.4" fill="#23406d"/>
    `;
  }

  // Shirvanshahs — Caspian azure with double white sea waves & golden royal sun-crown
  if (key === '031') {
    return `
      <rect width="36" height="24" fill="#1e6685"/>
      <path d="M0 16.5 Q4.5 14.5 9 16.5 T18 16.5 T27 16.5 T36 16.5 V24 H0 Z" fill="#12455c"/>
      <path d="M0 16.5 Q4.5 14.5 9 16.5 T18 16.5 T27 16.5 T36 16.5" fill="none" stroke="#e9e2cf" stroke-width="1.2"/>
      <path d="M0 20 Q4.5 18.2 9 20 T18 20 T27 20 T36 20" fill="none" stroke="#e9e2cf" stroke-width="0.9" opacity="0.7"/>
      <circle cx="18" cy="9.2" r="4.1" fill="#f0ca6e"/>
      <polygon points="18,2.6 19.1,5 16.9,5" fill="#f0ca6e"/>
      <polygon points="18,15.8 19.1,13.4 16.9,13.4" fill="#f0ca6e"/>
      <polygon points="11.2,9.2 13.7,8.1 13.7,10.3" fill="#f0ca6e"/>
      <polygon points="24.8,9.2 22.3,8.1 22.3,10.3" fill="#f0ca6e"/>
      <rect x="0.6" y="0.6" width="34.8" height="22.8" fill="none" stroke="#e4be64" stroke-width="0.9"/>
    `;
  }

  // Kingdom of Georgia — ivory with five crimson Bolnisi crosses
  if (key === '268') {
    const cross = (cx: number, cy: number, s: number) =>
      `<path d="M${cx - s * 0.3} ${cy - s} H${cx + s * 0.3} V${cy - s * 0.3} H${cx + s} V${cy + s * 0.3} H${cx + s * 0.3} V${cy + s} H${cx - s * 0.3} V${cy + s * 0.3} H${cx - s} V${cy - s * 0.3} H${cx - s * 0.3} Z" fill="#9e242a"/>`;
    return `
      <rect width="36" height="24" fill="#f3ebd6"/>
      <rect x="15.8" y="0" width="4.4" height="24" fill="#9e242a"/>
      <rect x="0" y="9.8" width="36" height="4.4" fill="#9e242a"/>
      ${cross(8, 5, 2.2)}${cross(28, 5, 2.2)}${cross(8, 19, 2.2)}${cross(28, 19, 2.2)}
      <rect x="0.5" y="0.5" width="35" height="23" fill="none" stroke="#80694a" stroke-width="0.8"/>
    `;
  }

  // Qara Qoyunlu — deep teal & black sheep/ram banner
  if (group === 'qaraqoyunlu') {
    return `
      <rect width="36" height="24" fill="#1d4f4c"/>
      <rect x="0" y="17" width="36" height="7" fill="#141819"/>
      <path d="M12 11 C12 7.5 16 6.5 18 9 C20 6.5 24 7.5 24 11 C24 13.5 21.5 15 18 15 C14.5 15 12 13.5 12 11 Z" fill="#e8c26c"/>
      <path d="M10.5 9.5 C9 8 10 5.5 12.2 6.8" fill="none" stroke="#e8c26c" stroke-width="1.3" stroke-linecap="round"/>
      <path d="M25.5 9.5 C27 8 26 5.5 23.8 6.8" fill="none" stroke="#e8c26c" stroke-width="1.3" stroke-linecap="round"/>
      <rect x="0.6" y="0.6" width="34.8" height="22.8" fill="none" stroke="#d8b25a" stroke-width="0.9"/>
    `;
  }

  // Mamluk Sultanate — saffron gold silk with dark crimson band & crescent
  if (group === 'mamluk') {
    return `
      <rect width="36" height="24" fill="#d1a036"/>
      <rect x="0" y="0" width="36" height="4.5" fill="#7c2020"/>
      <rect x="0" y="19.5" width="36" height="4.5" fill="#7c2020"/>
      <circle cx="18" cy="12" r="5" fill="#5e1717"/>
      <circle cx="19.8" cy="11.2" r="4.1" fill="#d1a036"/>
      <polygon points="16.5,11.6 17.8,10.9 18.2,9.5 18.9,10.8 20.3,11 19.2,11.9 19.5,13.2 18.2,12.5 17,13.2 17.4,11.9" fill="#5e1717"/>
    `;
  }

  // Golden Horde — amber field with bold dark Tamga trident
  if (group === 'goldenhorde') {
    return `
      <rect width="36" height="24" fill="#b88d3a"/>
      <rect x="0.7" y="0.7" width="34.6" height="22.6" fill="none" stroke="#422a14" stroke-width="1.2"/>
      <path d="M18 5 V19 M11 9.5 Q18 14.5 25 9.5 M11 9.5 V6.2 M25 9.5 V6.2" fill="none" stroke="#361f0e" stroke-width="2" stroke-linecap="round"/>
      <circle cx="18" cy="19.2" r="1.4" fill="#361f0e"/>
    `;
  }

  // Grand Duchy of Moscow — crimson banner with golden shield cross
  if (key === '643') {
    return `
      <rect width="36" height="24" fill="#7e2323"/>
      <rect x="0.7" y="0.7" width="34.6" height="22.6" fill="none" stroke="#e4be64" stroke-width="1"/>
      <path d="M18 4.2 L23.5 6.8 V12.5 C23.5 16.4 18 19.8 18 19.8 C18 19.8 12.5 16.4 12.5 12.5 V6.8 Z" fill="#c79e43" stroke="#f6e09e" stroke-width="0.7"/>
      <rect x="17" y="7" width="2" height="9.2" fill="#7e2323"/>
      <rect x="14.2" y="9.8" width="7.6" height="1.9" fill="#7e2323"/>
    `;
  }

  // Polish-Lithuanian Union — ruby & ivory divided heraldic crown banner
  if (group === 'polandlithuania') {
    return `
      <rect width="36" height="12" fill="#efe6d2"/>
      <rect y="12" width="36" height="12" fill="#9c2432"/>
      <polygon points="12,14 14,8.5 16.5,11.5 18,7 19.5,11.5 22,8.5 24,14" fill="#e6ba54" stroke="#634014" stroke-width="0.6"/>
      <rect x="12" y="14" width="12" height="2" fill="#e6ba54"/>
    `;
  }

  // Teutonic–Livonian Order — ivory with black cross pattee
  if (group === 'teutonic') {
    return `
      <rect width="36" height="24" fill="#efeae0"/>
      <path d="M14.5 0 H21.5 L20.2 9.8 L36 8.5 V15.5 L20.2 14.2 L21.5 24 H14.5 L15.8 14.2 L0 15.5 V8.5 L15.8 9.8 Z" fill="#1e2226"/>
      <rect x="0.5" y="0.5" width="35" height="23" fill="none" stroke="#857b6d" stroke-width="0.8"/>
    `;
  }

  // Kingdom of Hungary — Arpad red/white stripes & green/cross coat
  if (group === 'hungary') {
    return `
      <rect width="36" height="24" fill="#f0e7d4"/>
      <rect y="0" width="36" height="4" fill="#9a2626"/>
      <rect y="8" width="36" height="4" fill="#9a2626"/>
      <rect y="16" width="36" height="4" fill="#9a2626"/>
      <rect width="15" height="24" fill="#325b39"/>
      <rect x="6.5" y="5" width="2" height="14" fill="#f0e7d4"/>
      <rect x="3.8" y="8" width="7.4" height="1.8" fill="#f0e7d4"/>
      <rect x="4.8" y="12.2" width="5.4" height="1.8" fill="#f0e7d4"/>
    `;
  }

  // Holy Roman Empire — imperial gold with black double-headed eagle
  if (group === 'hre') {
    return `
      <rect width="36" height="24" fill="#e2b949"/>
      <path d="M18 6 L13.5 4 L12 6.8 L15.5 8 L10 9.5 L8.5 14.5 L13.5 13 L15 17.5 L18 19.5 L21 17.5 L22.5 13 L27.5 14.5 L26 9.5 L20.5 8 L24 6.8 L22.5 4 Z" fill="#1c1917"/>
      <circle cx="15" cy="6" r="1" fill="#e2b949"/><circle cx="21" cy="6" r="1" fill="#e2b949"/>
      <rect x="0.6" y="0.6" width="34.8" height="22.8" fill="none" stroke="#855a14" stroke-width="0.9"/>
    `;
  }

  // Burgundy & Flanders — plum with gold saltire cross
  if (group === 'burgundy') {
    return `
      <rect width="36" height="24" fill="#5b2c4b"/>
      <path d="M2 2 L34 22 M34 2 L2 22" stroke="#e4bc5c" stroke-width="3.6"/>
      <path d="M2 2 L34 22 M34 2 L2 22" stroke="#9e242a" stroke-width="1.4"/>
      <rect x="0.6" y="0.6" width="34.8" height="22.8" fill="none" stroke="#e4bc5c" stroke-width="0.9"/>
    `;
  }

  // Kingdom of France — royal blue with three gold fleurs-de-lis
  if (key === '250') {
    const fleur = (cx: number, cy: number) =>
      `<path d="M${cx} ${cy - 3.6} C${cx + 1.2} ${cy - 1.2} ${cx + 1} ${cy + 1.2} ${cx} ${cy + 2.8} C${cx - 1} ${cy + 1.2} ${cx - 1.2} ${cy - 1.2} ${cx} ${cy - 3.6} Z M${cx - 2.6} ${cy + 0.3} C${cx - 1.4} ${cy - 1.4} ${cx - 0.4} ${cy} ${cx} ${cy + 1.4} C${cx + 0.4} ${cy} ${cx + 1.4} ${cy - 1.4} ${cx + 2.6} ${cy + 0.3} C${cx + 1.6} ${cy + 1.3} ${cx + 0.4} ${cy + 1.6} ${cx} ${cy + 1.8} C${cx - 0.4} ${cy + 1.6} ${cx - 1.6} ${cy + 1.3} ${cx - 2.6} ${cy + 0.3} Z" fill="#f1cb60"/>`;
    return `
      <rect width="36" height="24" fill="#1e3d78"/>
      ${fleur(12, 8)}${fleur(24, 8)}${fleur(18, 16)}
      <rect x="0.6" y="0.6" width="34.8" height="22.8" fill="none" stroke="#d8b050" stroke-width="0.8"/>
    `;
  }

  // Kingdom of England — quartered Plantagenet crimson & royal blue
  if (key === '826') {
    return `
      <rect width="18" height="12" fill="#1e3d78"/>
      <rect x="18" width="18" height="12" fill="#9a2124"/>
      <rect y="12" width="18" height="12" fill="#9a2124"/>
      <rect x="18" y="12" width="18" height="12" fill="#1e3d78"/>
      <circle cx="9" cy="6" r="2.2" fill="#f1cb60"/>
      <circle cx="27" cy="18" r="2.2" fill="#f1cb60"/>
      <rect x="21" y="3.5" width="12" height="1.6" fill="#f1cb60"/>
      <rect x="21" y="6.8" width="12" height="1.6" fill="#f1cb60"/>
      <rect x="3" y="15.5" width="12" height="1.6" fill="#f1cb60"/>
      <rect x="3" y="18.8" width="12" height="1.6" fill="#f1cb60"/>
    `;
  }

  // Castile & Aragon — crimson/gold quartered castles & bars
  if (key === '724') {
    return `
      <rect width="18" height="12" fill="#9c2125"/>
      <rect x="18" width="18" height="12" fill="#e5b842"/>
      <rect y="12" width="18" height="12" fill="#e5b842"/>
      <rect x="18" y="12" width="18" height="12" fill="#9c2125"/>
      <rect x="5" y="4" width="8" height="5.5" fill="#e5b842"/>
      <rect x="5" y="2.5" width="2" height="1.5" fill="#e5b842"/><rect x="8" y="2.5" width="2" height="1.5" fill="#e5b842"/><rect x="11" y="2.5" width="2" height="1.5" fill="#e5b842"/>
      <rect x="23" y="16" width="8" height="5.5" fill="#e5b842"/>
      <rect x="23" y="14.5" width="2" height="1.5" fill="#e5b842"/><rect x="26" y="14.5" width="2" height="1.5" fill="#e5b842"/><rect x="29" y="14.5" width="2" height="1.5" fill="#e5b842"/>
      <rect x="21" y="0" width="2.2" height="12" fill="#9c2125"/><rect x="26" y="0" width="2.2" height="12" fill="#9c2125"/><rect x="31" y="0" width="2.2" height="12" fill="#9c2125"/>
      <rect x="3" y="12" width="2.2" height="12" fill="#9c2125"/><rect x="8" y="12" width="2.2" height="12" fill="#9c2125"/><rect x="13" y="12" width="2.2" height="12" fill="#9c2125"/>
    `;
  }

  // Portugal — ivory with crimson border & five blue quinas shields
  if (key === '620') {
    const q = (cx: number, cy: number) => `<rect x="${cx - 1.4}" y="${cy - 1.8}" width="2.8" height="3.6" rx="0.8" fill="#1d4482"/>`;
    return `
      <rect width="36" height="24" fill="#9e2226"/>
      <rect x="3.5" y="3" width="29" height="18" fill="#f2ebda"/>
      ${q(18, 12)}${q(18, 6.8)}${q(18, 17.2)}${q(12.2, 12)}${q(23.8, 12)}
    `;
  }

  // Crown of Aragon — four crimson bars on gold (Senyera)
  if (key === 'aragon_1400') {
    return `
      <rect width="36" height="24" fill="#e6b942"/>
      <rect y="2.8" width="36" height="2.6" fill="#9c2125"/>
      <rect y="8.1" width="36" height="2.6" fill="#9c2125"/>
      <rect y="13.4" width="36" height="2.6" fill="#9c2125"/>
      <rect y="18.7" width="36" height="2.6" fill="#9c2125"/>
    `;
  }

  // Emirate of Granada — Nasrid crimson silk with gold border & shield band
  if (key === 'granada_1400') {
    return `
      <rect width="36" height="24" fill="#942428"/>
      <rect x="1.2" y="1.2" width="33.6" height="21.6" fill="none" stroke="#e4c06e" stroke-width="1"/>
      <path d="M18 4.8 L23.5 7.4 V12.8 C23.5 16.3 18 19.4 18 19.4 C18 19.4 12.5 16.3 12.5 12.8 V7.4 Z" fill="#c99f3f" stroke="#f5dfa0" stroke-width="0.7"/>
      <path d="M13 15 L23 9" stroke="#245234" stroke-width="2.2"/>
    `;
  }

  // Karamanids — ivory banner with royal blue Seal of Solomon
  if (key === 'karaman_1400') {
    return `
      <rect width="36" height="24" fill="#f0e8d4"/>
      <rect x="0.8" y="0.8" width="34.4" height="22.4" fill="none" stroke="#23577d" stroke-width="1.2"/>
      <polygon points="18,4.6 24.4,15.8 11.6,15.8" fill="none" stroke="#23577d" stroke-width="1.8"/>
      <polygon points="18,19.4 24.4,8.2 11.6,8.2" fill="none" stroke="#23577d" stroke-width="1.8"/>
    `;
  }

  // Beylik of Aydin — turquoise-amber banner with crescent
  if (key === 'aydin_1400') {
    return `
      <rect width="36" height="24" fill="#944d2a"/>
      <rect x="0.8" y="0.8" width="34.4" height="22.4" fill="none" stroke="#e6c372" stroke-width="1"/>
      <circle cx="17.5" cy="12" r="5.5" fill="#f0cb72"/><circle cx="19.5" cy="11.2" r="4.6" fill="#944d2a"/>
    `;
  }

  // Empire of Trebizond — imperial purple & gold single-headed Komnenos eagle
  if (key === 'trebizond_1400') {
    return `
      <rect width="36" height="24" fill="#5e2a4a"/>
      <rect x="0.8" y="0.8" width="34.4" height="22.4" fill="none" stroke="#e6c064" stroke-width="1.1"/>
      <path d="M18 5 L22 9 L26 8 L23 13 L25 18 L18 15 L11 18 L13 13 L10 8 L14 9 Z" fill="#e6c064"/>
    `;
  }

  // Kingdom of Scotland — royal blue saltire (St Andrew's cross)
  if (key === 'scotland_1400') {
    return `
      <rect width="36" height="24" fill="#1e4980"/>
      <path d="M0 0 L36 24 M36 0 L0 24" stroke="#f2ede2" stroke-width="4.2"/>
    `;
  }

  // Novgorod Republic — deep slate-blue with silver cross & gold band
  if (key === 'novgorod_1400') {
    return `
      <rect width="36" height="24" fill="#2c5957"/>
      <rect y="18.5" width="36" height="5.5" fill="#e2be64"/>
      <rect x="16.5" y="4.5" width="3" height="11" fill="#f0e8d4"/>
      <rect x="12.5" y="8" width="11" height="2.8" fill="#f0e8d4"/>
    `;
  }

  // Byzantine Empire — imperial purple with Palaiologos gold cross & four firesteels
  if (key === '300') {
    return `
      <rect width="36" height="24" fill="#5e2442"/>
      <rect x="15.8" y="0" width="4.4" height="24" fill="#e4bc54"/>
      <rect x="0" y="9.8" width="36" height="4.4" fill="#e4bc54"/>
      <text x="8" y="7.5" fill="#e4bc54" font-size="7" font-family="serif" font-weight="bold" text-anchor="middle">B</text>
      <text x="28" y="7.5" fill="#e4bc54" font-size="7" font-family="serif" font-weight="bold" text-anchor="middle">B</text>
      <text x="8" y="21" fill="#e4bc54" font-size="7" font-family="serif" font-weight="bold" text-anchor="middle">B</text>
      <text x="28" y="21" fill="#e4bc54" font-size="7" font-family="serif" font-weight="bold" text-anchor="middle">B</text>
    `;
  }

  // Republic of Venice — Venetian crimson with golden bordered emblem
  if (key === '380') {
    return `
      <rect width="36" height="24" fill="#8b1d24"/>
      <rect x="2" y="2" width="32" height="20" fill="none" stroke="#e8be56" stroke-width="1.4"/>
      <rect x="4" y="4" width="28" height="16" fill="none" stroke="#e8be56" stroke-width="0.6" stroke-dasharray="2 1.5"/>
      <path d="M11 16 L13 10 L18 9 L23 11 L25 8 L25 14 L21 16 Z" fill="#e8be56"/>
      <circle cx="13" cy="8.8" r="2.2" fill="#e8be56"/>
    `;
  }

  // Kalmar Union — golden field with bold crimson Nordic cross
  if (group === 'kalmar') {
    return `
      <rect width="36" height="24" fill="#e5bc4d"/>
      <rect x="10.5" y="0" width="5.2" height="24" fill="#9c2226"/>
      <rect x="0" y="9.4" width="36" height="5.2" fill="#9c2226"/>
      <rect x="0.5" y="0.5" width="35" height="23" fill="none" stroke="#7c5618" stroke-width="0.8"/>
    `;
  }

  // Papal States — yellow & white with gold crossed-key hint
  if (key === '336') {
    return `
      <rect width="18" height="24" fill="#e8be4a"/>
      <rect x="18" width="18" height="24" fill="#f3ede0"/>
      <path d="M23 17 L31 7 M31 17 L23 7" stroke="#c8962e" stroke-width="1.8" stroke-linecap="round"/>
      <circle cx="27" cy="6.2" r="2.2" fill="#c8962e"/>
    `;
  }

  // Ming Empire — imperial vermilion with blazing gold sun/cloud disc
  if (group === 'ming') {
    return `
      <rect width="36" height="24" fill="#a82f22"/>
      <rect x="1" y="1" width="34" height="22" fill="none" stroke="#f2c95c" stroke-width="1.4"/>
      <circle cx="18" cy="12" r="6" fill="#f2c95c"/>
      <circle cx="18" cy="12" r="3.6" fill="#a82f22"/>
      <circle cx="18" cy="12" r="1.8" fill="#f2c95c"/>
    `;
  }

  // Joseon Kingdom — royal indigo with crimson/blue Taegeuk crest
  if (group === 'joseon') {
    return `
      <rect width="36" height="24" fill="#294870"/>
      <rect x="1" y="1" width="34" height="22" fill="none" stroke="#e4be64" stroke-width="1.1"/>
      <circle cx="18" cy="12" r="5.6" fill="#b82b2e"/>
      <path d="M18 6.4 A5.6 5.6 0 0 1 18 17.6 A2.8 2.8 0 0 1 18 12 A2.8 2.8 0 0 0 18 6.4 Z" fill="#f1cb60"/>
    `;
  }

  // Ashikaga Shogunate — indigo with double-bar mon circle
  if (key === '392') {
    return `
      <rect width="36" height="24" fill="#24314f"/>
      <circle cx="18" cy="12" r="7.5" fill="none" stroke="#f0e5c9" stroke-width="1.6"/>
      <rect x="11.2" y="9" width="13.6" height="2.1" fill="#f0e5c9"/>
      <rect x="11.2" y="13" width="13.6" height="2.1" fill="#f0e5c9"/>
    `;
  }

  // Delhi Sultanate — forest green with gold band & crescent
  if (key === '356') {
    return `
      <rect width="36" height="24" fill="#245c36"/>
      <rect x="14" width="8" height="24" fill="#d9b24c"/>
      <circle cx="18" cy="12" r="3.4" fill="#245c36"/>
      <circle cx="19.2" cy="11.4" r="2.7" fill="#d9b24c"/>
      <rect x="0.6" y="0.6" width="34.8" height="22.8" fill="none" stroke="#d9b24c" stroke-width="0.9"/>
    `;
  }

  // Mali Empire — rich ochre gold & terracotta diamond wealth banner
  if (group === 'mali') {
    return `
      <rect width="36" height="24" fill="#c99528"/>
      <polygon points="18,3 31,12 18,21 5,12" fill="#8d2d24" stroke="#f5dfa0" stroke-width="1.1"/>
      <polygon points="18,7.5 24,12 18,16.5 12,12" fill="#f1c856"/>
    `;
  }

  // Marinids — crimson with gold octagonal seal
  if (group === 'marinid') {
    return `
      <rect width="36" height="24" fill="#8a2626"/>
      <rect x="12.5" y="6.5" width="11" height="11" fill="none" stroke="#f0c960" stroke-width="1.4"/>
      <rect x="12.5" y="6.5" width="11" height="11" fill="none" stroke="#f0c960" stroke-width="1.4" transform="rotate(45 18 12)"/>
      <circle cx="18" cy="12" r="2.2" fill="#f0c960"/>
    `;
  }

  // Hafsids — terracotta with ivory band & crescent
  if (group === 'hafsid') {
    return `
      <rect width="36" height="24" fill="#8f3b2e"/>
      <rect x="0" y="7" width="36" height="10" fill="#efe6d2"/>
      <circle cx="18" cy="12" r="3.2" fill="#8f3b2e"/>
      <circle cx="19.3" cy="12" r="2.5" fill="#efe6d2"/>
    `;
  }

  // Ethiopia — green, gold, crimson horizontal bands with gold cross
  if (key === '231') {
    return `
      <rect width="36" height="8" fill="#2c6b3d"/>
      <rect y="8" width="36" height="8" fill="#e0b542"/>
      <rect y="16" width="36" height="8" fill="#9a2626"/>
      <rect x="16.8" y="6" width="2.4" height="12" fill="#2a1f12"/>
      <rect x="12.5" y="10.8" width="11" height="2.4" fill="#2a1f12"/>
    `;
  }

  // Aztec State — jade & crimson stepped motif
  if (key === '484') {
    return `
      <rect width="36" height="24" fill="#2d6e59"/>
      <rect x="0" y="0" width="36" height="3.5" fill="#9c2a24"/>
      <rect x="0" y="20.5" width="36" height="3.5" fill="#9c2a24"/>
      <circle cx="18" cy="12" r="5.5" fill="#e8ba4c"/>
      <polygon points="18,4.8 19.6,8 16.4,8" fill="#e8ba4c"/>
      <polygon points="18,19.2 19.6,16 16.4,16" fill="#e8ba4c"/>
      <circle cx="18" cy="12" r="2.8" fill="#2d6e59"/>
    `;
  }

  // Inca Kingdom — woven Andean royal bands
  if (group === 'inca' || key === '604') {
    return `
      <rect width="36" height="4.8" fill="#9c2624"/>
      <rect y="4.8" width="36" height="4.8" fill="#d99429"/>
      <rect y="9.6" width="36" height="4.8" fill="#e8cf58"/>
      <rect y="14.4" width="36" height="4.8" fill="#3a6b48"/>
      <rect y="19.2" width="36" height="4.8" fill="#2b4d7c"/>
    `;
  }

  // Swiss Confederacy
  if (key === '756') {
    return `
      <rect width="36" height="24" fill="#9c2226"/>
      <rect x="15.5" y="4.5" width="5" height="15" fill="#f3efe5"/>
      <rect x="10.5" y="9.5" width="15" height="5" fill="#f3efe5"/>
    `;
  }

  // Generic deterministic medieval heraldic banner (no modern flags!)
  const h = hashStr(key);
  const pattern = h % 5;
  const accent = h % 2 === 0 ? '#ecc86c' : '#efe7d4';
  const stripe = h % 3 === 0 ? '#1b140d' : '#7f2424';

  let body = `<rect width="36" height="24" fill="${base}"/>`;
  if (pattern === 0) {
    body += `<rect x="0" y="9" width="36" height="6" fill="${stripe}" opacity="0.72"/>`;
    body += `<circle cx="18" cy="12" r="4" fill="${accent}"/>`;
  } else if (pattern === 1) {
    body += `<polygon points="0,0 18,12 0,24" fill="${stripe}" opacity="0.65"/>`;
    body += `<polygon points="18,6 22,12 18,18 14,12" fill="${accent}"/>`;
  } else if (pattern === 2) {
    body += `<path d="M0 18 L18 6 L36 18 V24 H0 Z" fill="${stripe}" opacity="0.58"/>`;
    body += `<circle cx="18" cy="14" r="3.2" fill="${accent}"/>`;
  } else if (pattern === 3) {
    body += `<rect x="15.5" y="0" width="5" height="24" fill="${accent}" opacity="0.88"/>`;
    body += `<rect x="0" y="9.5" width="36" height="5" fill="${accent}" opacity="0.88"/>`;
  } else {
    body += `<path d="M4 20 L32 4" stroke="${accent}" stroke-width="4" opacity="0.82"/>`;
    body += `<circle cx="18" cy="12" r="3.5" fill="${stripe}" stroke="${accent}" stroke-width="1"/>`;
  }
  body += `<rect x="0.6" y="0.6" width="34.8" height="22.8" fill="none" stroke="${accent}" stroke-width="0.9" opacity="0.75"/>`;
  return body;
}

const dataUrlCache = new Map<string, string>();

/** Returns cached SVG data URL for zero-rerender DOM hover tooltips */
export function getMedievalBannerDataUrl(countryKey: string): string {
  const existing = dataUrlCache.get(countryKey);
  if (existing) return existing;
  const inner = getMedievalBannerInnerSvg(countryKey).replace(/\s+/g, ' ').trim();
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 36 24">${inner}</svg>`;
  const url = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  dataUrlCache.set(countryKey, url);
  return url;
}

export function MedievalBanner({ countryKey, className = 'h-4 w-6', title }: MedievalBannerProps) {
  const src = getMedievalBannerDataUrl(countryKey);
  return (
    <img
      src={src}
      alt={title ?? ''}
      aria-hidden={title ? undefined : true}
      className={`inline-block shrink-0 rounded-[2px] border border-amber-200/35 object-cover shadow-sm ${className}`}
      draggable={false}
    />
  );
}
