import crypto from 'node:crypto';

const USER_AGENT =
  'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36 CPLF-Dashboard/2.0';

const CACHE_TTL_MS = 3 * 60 * 1000;
const FETCH_TIMEOUT_MS = 10_000;
const CVE_CACHE_TTL_MS = 15 * 60 * 1000;
const ogImageCache = new Map();

export const LATAM_COUNTRIES = {
  AR: { name: 'Argentina', flag: '🇦🇷' },
  BO: { name: 'Bolivia', flag: '🇧🇴' },
  BR: { name: 'Brasil', flag: '🇧🇷' },
  CL: { name: 'Chile', flag: '🇨🇱' },
  CO: { name: 'Colombia', flag: '🇨🇴' },
  CR: { name: 'Costa Rica', flag: '🇨🇷' },
  CU: { name: 'Cuba', flag: '🇨🇺' },
  DO: { name: 'Rep. Dominicana', flag: '🇩🇴' },
  EC: { name: 'Ecuador', flag: '🇪🇨' },
  GT: { name: 'Guatemala', flag: '🇬🇹' },
  HN: { name: 'Honduras', flag: '🇭🇳' },
  MX: { name: 'México', flag: '🇲🇽' },
  NI: { name: 'Nicaragua', flag: '🇳🇮' },
  PA: { name: 'Panamá', flag: '🇵🇦' },
  PE: { name: 'Perú', flag: '🇵🇪' },
  PY: { name: 'Paraguay', flag: '🇵🇾' },
  SV: { name: 'El Salvador', flag: '🇸🇻' },
  UY: { name: 'Uruguay', flag: '🇺🇾' },
  VE: { name: 'Venezuela', flag: '🇻🇪' },
};

const EXTRA_COUNTRIES = {
  US: { name: 'Estados Unidos', flag: '🇺🇸' },
  ES: { name: 'España', flag: '🇪🇸' },
  CA: { name: 'Canadá', flag: '🇨🇦' },
  GB: { name: 'Reino Unido', flag: '🇬🇧' },
  UK: { name: 'Reino Unido', flag: '🇬🇧' },
  DE: { name: 'Alemania', flag: '🇩🇪' },
  FR: { name: 'Francia', flag: '🇫🇷' },
  IT: { name: 'Italia', flag: '🇮🇹' },
  TW: { name: 'Taiwán', flag: '🇹🇼' },
  JP: { name: 'Japón', flag: '🇯🇵' },
  AU: { name: 'Australia', flag: '🇦🇺' },
  IN: { name: 'India', flag: '🇮🇳' },
  AT: { name: 'Austria', flag: '🇦🇹' },
  CH: { name: 'Suiza', flag: '🇨🇭' },
  NL: { name: 'Países Bajos', flag: '🇳🇱' },
  PT: { name: 'Portugal', flag: '🇵🇹' },
  SG: { name: 'Singapur', flag: '🇸🇬' },
  KR: { name: 'Corea del Sur', flag: '🇰🇷' },
  AE: { name: 'Emiratos Árabes', flag: '🇦🇪' },
  CN: { name: 'China', flag: '🇨🇳' },
  MY: { name: 'Malasia', flag: '🇲🇾' },
  PH: { name: 'Filipinas', flag: '🇵🇭' },
  RU: { name: 'Rusia', flag: '🇷🇺' },
  TH: { name: 'Tailandia', flag: '🇹🇭' },
  TR: { name: 'Turquía', flag: '🇹🇷' },
  BE: { name: 'Bélgica', flag: '🇧🇪' },
  SE: { name: 'Suecia', flag: '🇸🇪' },
  NO: { name: 'Noruega', flag: '🇳🇴' },
  PL: { name: 'Polonia', flag: '🇵🇱' },
  ZA: { name: 'Sudáfrica', flag: '🇿🇦' },
  IL: { name: 'Israel', flag: '🇮🇱' },
  IE: { name: 'Irlanda', flag: '🇮🇪' },
  NZ: { name: 'Nueva Zelanda', flag: '🇳🇿' },
  ID: { name: 'Indonesia', flag: '🇮🇩' },
  VN: { name: 'Vietnam', flag: '🇻🇳' },
  SA: { name: 'Arabia Saudita', flag: '🇸🇦' },
  EG: { name: 'Egipto', flag: '🇪🇬' },
  UA: { name: 'Ucrania', flag: '🇺🇦' },
  HK: { name: 'Hong Kong', flag: '🇭🇰' },
};

const RSS_FEEDS = [
  { id: 'bleepingcomputer', name: 'BleepingComputer', url: 'https://www.bleepingcomputer.com/feed/', lang: 'en' },
  { id: 'thehackernews', name: 'The Hacker News', url: 'https://feeds.feedburner.com/TheHackersNews', lang: 'en' },
  { id: 'krebs', name: 'Krebs on Security', url: 'https://krebsonsecurity.com/feed/', lang: 'en' },
  { id: 'darkreading', name: 'Dark Reading', url: 'https://www.darkreading.com/rss.xml', lang: 'en' },
  { id: 'cisa', name: 'CISA Advisories', url: 'https://www.cisa.gov/cybersecurity-advisories/all.xml', lang: 'en', defaultKind: 'alerta' },
];

const TECH_FEEDS = [
  { id: 'phoronix', name: 'Phoronix', url: 'https://www.phoronix.com/rss.php', defaultCat: 'linux' },
  { id: 'omgubuntu', name: 'OMG! Ubuntu', url: 'https://www.omgubuntu.co.uk/feed', defaultCat: 'linux' },
  { id: 'tomshardware', name: "Tom's Hardware", url: 'https://www.tomshardware.com/feeds/all', defaultCat: 'hardware' },
  { id: 'arstechnica', name: 'Ars Technica', url: 'https://feeds.arstechnica.com/arstechnica/index', defaultCat: 'general' },
  { id: 'theverge', name: 'The Verge', url: 'https://www.theverge.com/rss/index.xml', defaultCat: 'general' },
  { id: 'cnbctech', name: 'CNBC Tech', url: 'https://search.cnbc.com/rs/search/combinedcms/view.xml?partnerId=wrss01&id=19854910', defaultCat: 'markets' },
  { id: 'techcrunch', name: 'TechCrunch', url: 'https://techcrunch.com/feed/', defaultCat: 'markets' },
];

const PODCAST_FEEDS = [
  { id: 'wan', name: 'The WAN Show', url: 'https://feeds.megaphone.fm/LMG3928170156', category: 'tech', host: 'Linus Tech Tips' },
  { id: 'waveform', name: 'Waveform', url: 'https://feeds.megaphone.fm/STU4418364045', category: 'tech', host: 'MKBHD' },
  { id: 'vergecast', name: 'The Vergecast', url: 'https://feeds.megaphone.fm/vergecast', category: 'tech', host: 'The Verge' },
  { id: 'lup', name: 'Linux Unplugged', url: 'https://feeds.jupiterbroadcasting.com/lup', category: 'linux', host: 'Jupiter Broadcasting' },
  { id: 'risky', name: 'Risky Business', url: 'https://risky.biz/feeds/risky-business/', category: 'cyber', host: 'Patrick Gray' },
  { id: 'sn', name: 'Security Now', url: 'https://feeds.twit.tv/sn.xml', category: 'cyber', host: 'Steve Gibson' },
  { id: 'darknet', name: 'Darknet Diaries', url: 'https://podcast.darknetdiaries.com/', category: 'cyber', host: 'Jack Rhysider' },
];

const CIAC_ENDPOINTS = {
  vulnResumen: 'https://landing.ciac.lat/data/vulnerabilidades-resumen.json',
  nvd: 'https://landing.ciac.lat/data/nvd.json',
  ransomResumen: 'https://landing.ciac.lat/data/ransomware-resumen.json',
  ransomFull: 'https://landing.ciac.lat/data/ransomware.json',
  cisaKev:
    'https://raw.githubusercontent.com/cisagov/kev-data/main/known_exploited_vulnerabilities.json',
  telegram: 'https://t.me/s/ciberciac',
};

const NAMED_ENTITIES = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  nbsp: ' ',
  ndash: '–',
  mdash: '—',
  hellip: '…',
  laquo: '«',
  raquo: '»',
  lsquo: '‘',
  rsquo: '’',
  ldquo: '“',
  rdquo: '”',
  bull: '•',
  copy: '©',
  reg: '®',
  trade: '™',
};

const KNOWN_PRODUCTS = [
  ['Ubiquiti UniFi OS', /\bunifi\s*os\b/i],
  ['Ubiquiti UniFi', /\bunifi\b|\bubiquiti\b/i],
  ['Dream Machines', /\bdream\s+machine/i],
  ['Apache Syncope', /\bapache\s+syncope\b/i],
  ['Apache Tomcat', /\bapache\s+tomcat\b/i],
  ['Apache Struts', /\bapache\s+struts\b/i],
  ['Apache HTTP Server', /\bapache\s+http/i],
  ['Apache Software', /\bapache\b/i],
  ['Citrix NetScaler', /\bcitrix\s+netscaler\b|\bnetscaler\b/i],
  ['Citrix', /\bcitrix\b/i],
  ['Ansible Galaxy', /\bansible\s+galaxy\b/i],
  ['Ansible', /\bansible\b/i],
  ['Google Gemini', /\bgemini\b/i],
  ['Google Chrome', /\bchrome\b/i],
  ['Google', /\bgoogle\b/i],
  ['Microsoft Exchange', /\bexchange\s+server\b|\bmicrosoft\s+exchange\b/i],
  ['Microsoft SharePoint', /\bsharepoint\b/i],
  ['Microsoft Windows', /\bwindows\s+(?:10|11|server)\b|\bwindows\b/i],
  ['Microsoft 365', /\bmicrosoft\s*365\b|\boffice\s*365\b/i],
  ['Microsoft', /\bmicrosoft\b/i],
  ['Linux Kernel', /\blinux\s+kernel\b/i],
  ['Linux', /\blinux\b/i],
  ['Fortinet FortiOS', /\bfortios\b|\bfortigate\b|\bfortinet\b/i],
  ['Cisco IOS XE', /\bcisco\s+ios\s*xe\b/i],
  ['Cisco', /\bcisco\b/i],
  ['VMware ESXi', /\besxi\b|\bvcenter\b|\bvmware\b/i],
  ['Palo Alto PAN-OS', /\bpan-os\b|\bpalo\s+alto\b/i],
  ['Ivanti Connect', /\bivanti\b/i],
  ['SonicWall', /\bsonicwall\b/i],
  ['WordPress', /\bwordpress\b/i],
  ['OpenSSL', /\bopenssl\b/i],
  ['OpenSSH', /\bopenssh\b/i],
  ['GitHub', /\bgithub\b/i],
  ['GitLab', /\bgitlab\b/i],
  ['Docker', /\bdocker\b/i],
  ['Kubernetes', /\bkubernetes\b|\bk8s\b/i],
  ['React Server', /\breact\b/i],
  ['SAP', /\bsap\b/i],
  ['Oracle', /\boracle\b/i],
  ['Android', /\bandroid\b/i],
  ['Apple iOS', /\bios\b/i],
  ['macOS', /\bmacos\b/i],
  ['Apple', /\bapple\b/i],
  ['NVIDIA', /\bnvidia\b/i],
  ['GLPI', /\bglpi\b/i],
  ['TRENDnet', /\btrendnet\b/i],
  ['Netis', /\bnetis\b/i],
  ['QNAP', /\bqnap\b/i],
  ['Synology', /\bsynology\b/i],
  ['MikroTik', /\bmikrotik\b/i],
  ['Zyxel', /\bzyxel\b/i],
  ['TP-Link', /\btp-?link\b/i],
  ['D-Link', /\bd-?link\b/i],
  ['ASUS', /\basus\b/i],
  ['Dell', /\bdell\b/i],
  ['BCP Perú', /\bbcp\b.*per[uú]|banco de cr[eé]dito del per[uú]/i],
  ['Fonasa Chile', /\bfonasa\b/i],
  ['Samsung', /\bsamsung\b/i],
  ['Sony', /\bsony\b/i],
  ['Cloudflare', /\bcloudflare\b/i],
  ['OpenAI', /\bopenai\b|\bchatgpt\b/i],
  ['Firefox', /\bfirefox\b|\bmozilla\b/i],
  ['Zoom', /\bzoom\b/i],
  ['Atlassian', /\batlassian\b|\bconfluence\b|\bjira\b/i],
  ['Salesforce', /\bsalesforce\b/i],
  ['Snowflake', /\bsnowflake\b/i],
];

const STOP_TITLE_WORDS = new Set([
  'the', 'a', 'an', 'la', 'el', 'los', 'las', 'un', 'una', 'de', 'del', 'in', 'on', 'for', 'to', 'of', 'new', 'how', 'why', 'what', 'fake', 'hacker', 'hackers', 'attackers',
]);

let dashboardCache = { data: null, ts: 0, promise: null };
let kevMapCache = new Map();
const cveCache = new Map();

function countryMeta(code) {
  const c = String(code || '').toUpperCase();
  if (LATAM_COUNTRIES[c]) return { code: c, ...LATAM_COUNTRIES[c], isLatam: true };
  if (EXTRA_COUNTRIES[c]) return { code: c, ...EXTRA_COUNTRIES[c], isLatam: false };
  const flag =
    /^[A-Z]{2}$/.test(c)
      ? String.fromCodePoint(...[...c].map((ch) => 127397 + ch.charCodeAt(0)))
      : '🌐';
  return { code: c || '??', name: c || 'Desconocido', flag, isLatam: false };
}

export function decodeHtml(input) {
  if (!input) return '';
  return String(input)
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) => {
      const code = parseInt(hex, 16);
      return Number.isFinite(code) ? String.fromCodePoint(code) : '';
    })
    .replace(/&#(\d+);/g, (_, dec) => {
      const code = parseInt(dec, 10);
      return Number.isFinite(code) ? String.fromCodePoint(code) : '';
    })
    .replace(/&([a-zA-Z]+);/g, (m, name) => NAMED_ENTITIES[name.toLowerCase()] ?? m);
}

function stripTagsToText(html, preserveNewlines = false) {
  if (!html) return '';
  let s = String(html);
  s = s.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1');
  s = s.replace(/<script[\s\S]*?<\/script>/gi, ' ');
  s = s.replace(/<style[\s\S]*?<\/style>/gi, ' ');
  if (preserveNewlines) {
    s = s.replace(/<br\s*\/?>/gi, '\n');
    s = s.replace(/<\/(p|div|li|h[1-6])>/gi, '\n');
  } else {
    s = s.replace(/<(br|\/p|\/div|\/li)\s*\/?>/gi, ' ');
  }
  s = s.replace(/<[^>]+>/g, '');
  s = decodeHtml(s);
  if (preserveNewlines) {
    return s
      .split('\n')
      .map((line) => line.replace(/[ \t\r\f\v]+/g, ' ').trim())
      .join('\n')
      .replace(/\n{3,}/g, '\n\n')
      .trim();
  }
  return s.replace(/\s+/g, ' ').trim();
}

function extractBalancedDivInner(html, startIndex) {
  const openTagEnd = html.indexOf('>', startIndex);
  if (openTagEnd === -1) return null;
  let depth = 1;
  let i = openTagEnd + 1;
  while (i < html.length && depth > 0) {
    const nextOpen = html.indexOf('<div', i);
    const nextClose = html.indexOf('</div>', i);
    if (nextClose === -1) break;
    if (nextOpen !== -1 && nextOpen < nextClose) {
      depth += 1;
      i = nextOpen + 4;
    } else {
      depth -= 1;
      if (depth === 0) {
        return { inner: html.slice(openTagEnd + 1, nextClose), end: nextClose + 6 };
      }
      i = nextClose + 6;
    }
  }
  return null;
}

function extractCves(text) {
  const matches = String(text || '').match(/CVE-\d{4}-\d{4,7}/gi) || [];
  return [...new Set(matches.map((m) => m.toUpperCase()))];
}

function extractHashtags(text) {
  const matches = String(text || '').match(/#[A-Za-zÀ-ÿ0-9_]{2,32}/g) || [];
  return [...new Set(matches.map((m) => m.slice(1)))].slice(0, 8);
}

function detectTopics(text, extraTags = []) {
  const hay = `${text || ''} ${extraTags.join(' ')}`.toLowerCase();
  const topics = new Set();
  if (/ransomware|extorsi[oó]n|lockbit|qilin|akira|rhysida|play\s|thegentlemen|cl0p|clop|ransom/.test(hay)) {
    topics.add('ransomware');
  }
  if (/cve-\d{4}-\d{4,7}|vulnerabilid|vulnerabilit|patch|parche|rce|bypass|flaw|exploit/.test(hay)) {
    topics.add('cve');
  }
  if (/zero[- ]?day|0[- ]?day|desconocida hasta entonces|actively exploited|explotada activamente|en explotaci[oó]n/.test(hay)) {
    topics.add('zero-day');
  }
  if (/breach|filtraci[oó]n|leak|base de datos|stolen|robo de datos|exposed|comprometid|unauthorized access|acceso no autorizado|hacke/.test(hay)) {
    topics.add('breach');
  }
  if (/malware|trojan|troyano|stealer|infostealer|phishing|botnet|backdoor|apt|spyware|\brat\b/.test(hay)) {
    topics.add('malware');
  }
  if (/latam|panam[aá]|m[eé]xico|mexico|brasil|brazil|argentina|chile|colombia|per[uú]|peru|costa rica|ecuador|uruguay|dominicana|guatemala|venezuela|bolivia|paraguay|honduras|el salvador|nicaragua|cuba|buenos aires|fonasa|bcp/.test(hay)) {
    topics.add('latam');
  }
  if (/cloud|aws|azure|gcp|kubernetes|docker|saas|github|microsoft 365|entra id|google|workspace|ci\/cd/.test(hay)) {
    topics.add('cloud');
  }
  return [...topics];
}

function detectLatamCountries(text) {
  const hay = String(text || '').toLowerCase();
  const found = [];
  const rules = [
    ['PA', /\bpanam[aá]\b/],
    ['AR', /\bargentina\b|\bbuenos aires\b/],
    ['BR', /\bbrasil\b|\bbrazil\b/],
    ['CL', /\bchile\b|\bfonasa\b/],
    ['CO', /\bcolombia\b|\bbogot[aá]\b/],
    ['CR', /\bcosta rica\b/],
    ['EC', /\becuador\b/],
    ['GT', /\bguatemala\b/],
    ['HN', /\bhonduras\b/],
    ['MX', /\bm[eé]xico\b|\bmexico\b/],
    ['PE', /\bper[uú]\b|\bperu\b|\bbcp\b/],
    ['DO', /\brep\.?\s*dominicana\b|\brep[uú]blica dominicana\b/],
    ['UY', /\buruguay\b/],
    ['PY', /\bparaguay\b/],
    ['BO', /\bbolivia\b/],
    ['SV', /\bel salvador\b/],
    ['NI', /\bnicaragua\b/],
    ['VE', /\bvenezuela\b/],
    ['CU', /\bcuba\b/],
  ];
  for (const [code, rx] of rules) {
    if (rx.test(hay)) found.push(countryMeta(code));
  }
  return found.slice(0, 3);
}

function extractAffectedProducts(text, cves = []) {
  const found = [];
  const seen = new Set();

  // Prefer official CISA KEV affected vendor/product first
  for (const cveId of cves) {
    const kev = kevMapCache.get(cveId);
    if (kev) {
      const label = `${kev.vendorProject || ''} ${kev.product || ''}`.trim();
      if (label && !seen.has(label.toLowerCase())) {
        seen.add(label.toLowerCase());
        found.push(label);
      }
    }
  }

  const hay = String(text || '');
  for (const [label, rx] of KNOWN_PRODUCTS) {
    if (rx.test(hay)) {
      const low = label.toLowerCase();
      const firstWord = low.split(/\s+/)[0];
      const hasMoreSpecific = [...seen].some(
        (existing) =>
          existing.includes(low) ||
          low.includes(existing) ||
          (existing.startsWith(firstWord + ' ') && low.endsWith('software'))
      );
      if (!hasMoreSpecific && !seen.has(low)) {
        seen.add(low);
        found.push(label);
      }
    }
    if (found.length >= 4) break;
  }

  return found;
}

function extractSolution(text, cves = [], kind = '') {
  // Prefer CISA KEV official required action
  for (const cveId of cves) {
    const kev = kevMapCache.get(cveId);
    if (kev?.requiredAction) {
      return kev.requiredAction;
    }
  }

  const sentences = String(text || '')
    .replace(/\n+/g, '. ')
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter((s) => s.length >= 24 && s.length <= 240);

  const rxSolution =
    /publicado actualizaciones|actualizaciones de seguridad|actualiz(a|ar|e)|parche(s|ar|o)|mitigaci[oó]n|recomendaci[oó]n|remediaci[oó]n|patches?\s|patched|security update|upgrade to|update to|released (?:a |security )?(?:fix|patch|update)|mitigation|workaround|apply fixes|fixed in/i;

  const hit = sentences.find((s) => rxSolution.test(s));
  if (hit) return hit;

  if (kind === 'alerta' && cves.length > 0) {
    return 'Verifica si usas el producto afectado y aplica la última actualización del fabricante.';
  }
  return null;
}

function scoreCyberSeverity(itemText, kind, topics, cves = []) {
  const hay = String(itemText || '').toLowerCase();
  const inKev = cves.some((id) => kevMapCache.has(id));
  const kevRansom = cves.some(
    (id) => String(kevMapCache.get(id)?.knownRansomwareCampaignUse || '').toLowerCase() === 'known'
  );

  if (
    inKev ||
    kevRansom ||
    topics.includes('zero-day') ||
    /actively exploited|explotada activamente|cvss\s*(?:9|10)|cr[ií]tica|critical\s+(?:flaw|vuln|auth|rce|bypass)|login bypass|authentication bypass|unauthenticated rce|remote code execution|desconocida hasta entonces/.test(
      hay
    )
  ) {
    return 'critical';
  }
  if (
    topics.includes('ransomware') ||
    topics.includes('breach') ||
    /acceso no autorizado|unauthorized access|data leak|filtraci[oó]n|base de datos|stolen|robo de datos|hackeado|high[- ]severity/.test(
      hay
    )
  ) {
    return 'high';
  }
  if (kind === 'alerta' || topics.includes('cve') || topics.includes('malware')) {
    return 'medium';
  }
  return 'info';
}

function distillEventNoun(text, topics, kind) {
  const hay = String(text || '').toLowerCase();
  if (topics.includes('zero-day') || /desconocida hasta entonces|zero[- ]?day|0[- ]?day/.test(hay)) {
    return 'Zero-Day';
  }
  if (topics.includes('ransomware')) return 'Ransomware';
  if (/data leak|base de datos|filtraci[oó]n|leaked|57,694/.test(hay)) return 'Data Leak';
  if (/desconfiguraci[oó]n|defac/.test(hay)) return 'Defacement';
  if (topics.includes('cve') || /vulnerabilid|vulnerabilit|flaw|bypass|rce|patch|parche/.test(hay)) {
    return 'Vulnerability';
  }
  if (/acceso no autorizado|unauthorized access|breach|hackeado|hacked|intrusi[oó]n|intruso|se llev[oó] c[oó]digo/.test(hay)) {
    return 'Breach';
  }
  if (/phishing|smishing|social engineering|fake it support/.test(hay)) return 'Phishing Campaign';
  if (/stealer|infostealer|malware|trojan|troyano|backdoor|botnet|spyware/.test(hay)) return 'Malware';
  if (/ddos/.test(hay)) return 'DDoS Attack';
  if (kind === 'articulo') return 'Analysis';
  return 'Alert';
}

function truncate(text, max = 120) {
  const clean = String(text || '').replace(/\s+/g, ' ').trim();
  if (clean.length <= max) return clean;
  const sliced = clean.slice(0, max);
  const lastSpace = sliced.lastIndexOf(' ');
  return `${(lastSpace > max * 0.6 ? sliced.slice(0, lastSpace) : sliced).replace(/[,:;.\-–—]+$/, '')}…`;
}

function distillCyberHeadline({ title, body, topics, kind, affected }) {
  const full = `${title || ''} ${body || ''}`;
  const event = distillEventNoun(full, topics, kind);
  let shortTitle = '';

  if (affected.length > 0 && kind !== 'articulo') {
    const primary = affected[0].replace(/\s+OS$/i, '').trim();
    // Avoid doubling words like "Ransomware Ransomware"
    if (primary.toLowerCase().includes(event.toLowerCase())) {
      shortTitle = primary;
    } else {
      shortTitle = `${primary} ${event}`;
    }
  } else if (kind === 'articulo') {
    const beforeColon = String(title || '').split(':')[0].trim();
    shortTitle = truncate(beforeColon || title, 48);
  } else {
    const cleaned = String(title || '')
      .replace(/^(?:[^\w\s]+\s*)+/, '')
      .replace(/[—–|:]\s.*$/, '')
      .trim();
    shortTitle = truncate(cleaned || title, 44);
  }

  // First clean plain-language sentence for the compact card description
  const cleanSource = String(title || body || '')
    .replace(/\n+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  const firstSentence = cleanSource.match(/^(.{25,140}?[.!?])(?:\s+|$)/)?.[1] || cleanSource;
  const shortDesc = truncate(firstSentence, 118);

  return { shortTitle, shortDesc };
}

function distillTechHeadline(title, desc) {
  const cleaned = String(title || '')
    .replace(/\s*[|–—-]\s*(?:Tom's Hardware|Ars Technica|The Verge|CNBC|TechCrunch|Phoronix|9to5Linux).*$/i, '')
    .replace(/:\s+.*$/, (m) => (m.length > 28 ? '' : m))
    .trim();
  const shortTitle = truncate(cleaned || title, 48);
  const shortDesc = truncate(String(desc || '').replace(/\s+/g, ' '), 105);
  return { shortTitle, shortDesc };
}

function classifyTechCategory(title, desc, defaultCat = 'general') {
  const hay = `${title || ''} ${desc || ''}`.toLowerCase();
  if (/\blinux\b|\bkernel\b|\bubuntu\b|\bfedora\b|\barch linux\b|\bdebian\b|\bmesa\b|\bwayland\b|\bgnome\b|\bkde\b|\bsteamos\b|\barmbian\b|\bproton\b|\bdistro\b|\bflatpak\b/.test(hay)) {
    return 'linux';
  }
  if (/\bstock|\bshares\b|\bnasdaq\b|\bwall street\b|\bearnings\b|\bipo\b|\bbillion\b|\bmarket\b|\bvaluation\b|\bfunding\b|\binvest|\bbroadcom\b|\brevenue\b|\bacquir/.test(hay)) {
    return 'markets';
  }
  if (/\bwindows\s*(?:10|11|12|server)\b|\bmacos\b|\bios\s*\d|\bipados\b|\bandroid\s*\d|\bchromeos\b|\bone\s*ui\b|\boperating system\b/.test(hay)) {
    return 'os';
  }
  if (/\bgpu\b|\bcpu\b|\brtx\b|\bradeon\b|\bryzen\b|\bintel\b|\bamd\b|\bnvidia\b|\bchip\b|\bssd\b|\bthunderbolt\b|\bdock\b|\blaptop\b|\bmonitor\b|\bkeyboard\b|\bmemory\b|\bram\b|\bhardware\b|\brouter\b|\bheadphone\b|\bphone\b|\bsmartphone\b|\boura\b|\bwearable\b/.test(hay)) {
    return 'hardware';
  }
  return defaultCat || 'general';
}

function formatDuration(raw) {
  if (!raw) return null;
  const s = String(raw).trim();
  if (/^\d+$/.test(s)) {
    const totalSec = Number(s);
    const hrs = Math.floor(totalSec / 3600);
    const mins = Math.floor((totalSec % 3600) / 60);
    if (hrs > 0) return `${hrs}h ${mins}m`;
    return `${mins}m`;
  }
  const parts = s.split(':').map((n) => Number(n));
  if (parts.length === 3 && parts.every(Number.isFinite)) {
    const [h, m] = parts;
    return h > 0 ? `${h}h ${m}m` : `${m}m`;
  }
  if (parts.length === 2 && parts.every(Number.isFinite)) {
    return `${parts[0]}m`;
  }
  return s;
}

const AD_NOISE_RX =
  /sponsor|merch|lttstore|floatplane|discord|patreon|promo|code\s+[A-Z0-9]|ad choices|megaphone\.fm|check out\s|get an affordable|play\s+war\s+thunder|brought to you|thanks to|subscribe|follow us|use code|sign up|free trial|offer ends|discount|squarespace|shopify|nordvpn|expressvpn|brilliant\.org|motiongrey|dbrand|head over to|visit\s+/i;

function extractPodcastHighlights(rawHtmlOrText) {
  const text = stripTagsToText(rawHtmlOrText, true);
  if (!text) return [];
  const lines = text.split('\n').map((l) => l.trim()).filter(Boolean);
  const picks = [];

  for (const line of lines) {
    const ts = line.match(/^(?:\[?\(?\d{1,2}:\d{2}(?::\d{2})?\)?\]?)\s*[-–—:]?\s*(.{6,85})$/);
    if (ts) {
      const clean = ts[1].replace(/https?:\/\/\S+/g, '').trim();
      if (clean.length >= 6 && !AD_NOISE_RX.test(clean)) {
        picks.push(truncate(clean, 56));
      }
    }
    if (picks.length >= 3) break;
  }

  if (picks.length < 2) {
    for (const line of lines) {
      const b = line.match(/^[-•*▪]\s*(.{8,90})$/);
      if (b) {
        const clean = b[1].replace(/https?:\/\/\S+/g, '').trim();
        if (clean.length >= 8 && !AD_NOISE_RX.test(clean)) {
          picks.push(truncate(clean, 56));
        }
      }
      if (picks.length >= 3) break;
    }
  }

  if (picks.length === 0) {
    const sents = text
      .replace(/https?:\/\/\S+/g, '')
      .split(/(?<=[.!?])\s+/)
      .map((s) => s.trim())
      .filter((s) => s.length >= 22 && s.length <= 135 && !AD_NOISE_RX.test(s));
    for (const s of sents.slice(0, 2)) {
      picks.push(truncate(s, 62));
    }
  }

  return [...new Set(picks)].slice(0, 3);
}

function pctDelta(curr, prev) {
  const c = Number(curr);
  const p = Number(prev);
  if (!Number.isFinite(c) || !Number.isFinite(p) || p <= 0) return null;
  return Math.round(((c - p) / p) * 100);
}

function splitHeadlineAndBody(rawText) {
  const text = String(rawText || '').trim();
  if (!text) return { title: 'Actualización de CIAC', summary: '', body: '' };

  const lines = text.split('\n').map((l) => l.trim()).filter(Boolean);
  let title = lines[0] || text;
  let rest = lines.slice(1).join('\n\n').trim();

  if (title.length > 140) {
    const sentMatch = title.match(/^(.{35,145}?[.!?])(?:\s+|$)([\s\S]*)$/);
    if (sentMatch) {
      title = sentMatch[1].trim();
      const tail = sentMatch[2].trim();
      rest = tail ? (rest ? `${tail}\n\n${rest}` : tail) : rest;
    } else {
      const cut = title.slice(0, 128);
      const sp = cut.lastIndexOf(' ');
      const splitIdx = sp > 60 ? sp : 120;
      const headPart = title.slice(0, splitIdx).replace(/[,:;.\-–—]+$/, '').trim();
      const tailPart = title.slice(splitIdx).trim();
      title = `${headPart}…`;
      rest = tailPart ? (rest ? `…${tailPart}\n\n${rest}` : `…${tailPart}`) : rest;
    }
  } else if (!rest && lines.length === 1) {
    rest = '';
  }

  title = title.replace(/^[-–—•\s]+/, '').trim();
  const summary = truncate(rest.replace(/\n+/g, ' '), 210);
  return { title: title || 'Actualización de CIAC', summary, body: text };
}

function parseTelegramHtml(html) {
  const posts = [];
  const wraps = html.split(/<div class="tgme_widget_message_wrap\b/i).slice(1);

  for (const chunk of wraps) {
    const postMatch = chunk.match(/data-post="ciberciac\/(\d+)"/i);
    if (!postMatch) continue;
    const postId = Number(postMatch[1]);
    if (!Number.isFinite(postId)) continue;

    const timeMatch = chunk.match(/<time[^>]*datetime="([^"]+)"/i);
    const publishedAt = timeMatch ? timeMatch[1] : null;
    const viewsMatch = chunk.match(/class="tgme_widget_message_views"[^>]*>([^<]+)</i);
    const views = viewsMatch ? viewsMatch[1].trim() : null;

    const textMarker = chunk.match(/<div class="tgme_widget_message_text\b[^"]*"[^>]*>/i);
    let rawTextHtml = '';
    if (textMarker) {
      const divRes = extractBalancedDivInner(chunk, textMarker.index);
      if (divRes) rawTextHtml = divRes.inner;
    }

    const linkMatches = [...rawTextHtml.matchAll(/<a[^>]*href="(https?:\/\/[^"]+)"[^>]*>/gi)].map(
      (m) => decodeHtml(m[1])
    );

    const previewMatch = chunk.match(
      /<a class="tgme_widget_message_link_preview"[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/i
    );
    let linkPreview = null;
    if (previewMatch) {
      const pUrl = decodeHtml(previewMatch[1]);
      const pInner = previewMatch[2];
      const pTitle = pInner.match(/class="link_preview_title"[^>]*>([\s\S]*?)<\/div>/i);
      const pDesc = pInner.match(/class="link_preview_description"[^>]*>([\s\S]*?)<\/div>/i);
      const pSite = pInner.match(/class="link_preview_site_name"[^>]*>([\s\S]*?)<\/div>/i);
      linkPreview = {
        url: pUrl,
        title: pTitle ? stripTagsToText(pTitle[1]) : '',
        description: pDesc ? stripTagsToText(pDesc[1]) : '',
        siteName: pSite ? stripTagsToText(pSite[1]) : '',
      };
    }

    const photoMatch = chunk.match(
      /tgme_widget_message_photo_wrap[^>]*style="[^"]*background-image:url\('([^']+)'\)/i
    );
    const previewImgMatch = chunk.match(
      /link_preview_(?:image|right_image)[^>]*style="[^"]*background-image:url\('([^']+)'\)/i
    );
    const imageUrl = photoMatch
      ? decodeHtml(photoMatch[1])
      : previewImgMatch
        ? decodeHtml(previewImgMatch[1])
        : null;

    let cleanText = stripTagsToText(rawTextHtml, true);
    if (!cleanText && linkPreview?.title) {
      cleanText = `${linkPreview.title}\n${linkPreview.description || ''}`.trim();
    }
    if (!cleanText) continue;

    let kind = 'comunidad';
    let strippedText = cleanText;
    const alertRx = /^(?:[^\w\s]*\s*)*CIAC\s+Alerta\s*:?\s*/i;
    const shareRx = /^(?:[^\w\s]*\s*)*CIAC\s+comparte\s*:?\s*/i;
    if (alertRx.test(cleanText)) {
      kind = 'alerta';
      strippedText = cleanText.replace(alertRx, '').trim();
    } else if (shareRx.test(cleanText)) {
      kind = 'articulo';
      strippedText = cleanText.replace(shareRx, '').trim();
    } else if (/alerta/i.test(cleanText.slice(0, 28))) {
      kind = 'alerta';
    }

    const { title, summary, body } = splitHeadlineAndBody(strippedText);
    const cves = extractCves(`${strippedText} ${linkPreview?.title || ''} ${linkPreview?.description || ''}`);
    const hashtags = extractHashtags(strippedText);
    const topics = detectTopics(`${title} ${body} ${linkPreview?.title || ''}`, hashtags);
    const countries = detectLatamCountries(`${title} ${body} ${hashtags.join(' ')}`);
    const affected = extractAffectedProducts(`${title} ${body} ${linkPreview?.title || ''}`, cves);
    const solution = extractSolution(`${body} ${linkPreview?.description || ''}`, cves, kind);
    const severity = scoreCyberSeverity(`${title} ${body}`, kind, topics, cves);
    const { shortTitle, shortDesc } = distillCyberHeadline({ title, body, topics, kind, affected });
    const region = countries.length > 0 || topics.includes('latam') ? 'latam' : 'global';

    const externalUrl =
      linkPreview?.url ||
      linkMatches.find((u) => !u.includes('t.me/') && !u.includes('whatsapp.com/')) ||
      null;

    posts.push({
      id: `ciac-${postId}`,
      postId,
      source: 'ciac',
      sourceName: 'CIAC',
      sourceGroup: 'ciac',
      region,
      kind,
      lang: 'es',
      title,
      shortTitle,
      shortDesc,
      summary: summary || truncate(linkPreview?.description || '', 200),
      body,
      url: `https://t.me/ciberciac/${postId}`,
      externalUrl,
      linkPreview,
      imageUrl,
      publishedAt: publishedAt || new Date().toISOString(),
      views,
      cves,
      hashtags,
      topics,
      countries,
      affected,
      solution,
      hasSolution: Boolean(solution),
      severity,
    });
  }

  return posts;
}

function getXmlTag(block, tagNames) {
  for (const tag of tagNames) {
    const rx = new RegExp(`<${tag}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/${tag}>`, 'i');
    const m = block.match(rx);
    if (m) return m[1];
  }
  return '';
}

function getXmlLink(block) {
  const atomAlt = block.match(/<link[^>]*rel=["']alternate["'][^>]*href=["']([^"']+)["'][^>]*\/?>/i);
  if (atomAlt) return decodeHtml(atomAlt[1]);
  const atomHref = block.match(/<link[^>]*href=["']([^"']+)["'][^>]*\/?>/i);
  if (atomHref) return decodeHtml(atomHref[1]);
  const rssLink = getXmlTag(block, ['link', 'guid']);
  const decoded = stripTagsToText(rssLink);
  return /^https?:\/\//i.test(decoded) ? decoded : '';
}

function getRssImage(block) {
  const media = block.match(/<(?:media:content|media:thumbnail)[^>]*url=["']([^"']+)["'][^>]*>/i);
  if (media && /^https?:\/\//i.test(media[1])) {
    return decodeHtml(media[1]);
  }
  const encImg = block.match(/<enclosure[^>]*type=["']image\/[^"']+["'][^>]*url=["']([^"']+)["']/i)
    || block.match(/<enclosure[^>]*url=["']([^"']+)["'][^>]*type=["']image\/[^"']+["']/i);
  if (encImg && /^https?:\/\//i.test(encImg[1])) {
    return decodeHtml(encImg[1]);
  }
  const itunes = block.match(/<itunes:image[^>]*href=["']([^"']+)["']/i);
  if (itunes) return decodeHtml(itunes[1]);
  const imgTag = block.match(/<img[^>]*src=["'](https?:\/\/[^"']+)["']/i);
  if (imgTag && !/1x1|pixel|spacer|tracker|feedburner/i.test(imgTag[1])) {
    return decodeHtml(imgTag[1]);
  }
  return null;
}

async function fetchOgImage(pageUrl) {
  if (!pageUrl || !/^https?:\/\//i.test(pageUrl)) return null;
  if (/t\.me\/ciberciac/i.test(pageUrl)) return null;
  if (ogImageCache.has(pageUrl)) return ogImageCache.get(pageUrl);

  try {
    const res = await fetch(pageUrl, {
      headers: {
        'User-Agent': USER_AGENT,
        Accept: 'text/html,application/xhtml+xml;q=0.9,*/*;q=0.5',
      },
      redirect: 'follow',
      signal: AbortSignal.timeout(4000),
    });
    if (!res.ok) {
      ogImageCache.set(pageUrl, null);
      return null;
    }
    const ct = res.headers.get('content-type') || '';
    if (!ct.includes('html')) {
      ogImageCache.set(pageUrl, null);
      return null;
    }
    const html = (await res.text()).slice(0, 90000);
    const match =
      html.match(/<meta[^>]+(?:property|name)=["'](?:og:image|og:image:secure_url|twitter:image|twitter:image:src)["'][^>]+content=["']([^"']+)["']/i) ||
      html.match(/<meta[^>]+content=["']([^"']+)["'][^>]+(?:property|name)=["'](?:og:image|og:image:secure_url|twitter:image|twitter:image:src)["']/i) ||
      html.match(/"image"\s*:\s*\{\s*"@type"\s*:\s*"ImageObject"\s*,\s*"url"\s*:\s*"([^"]+)"/i);

    let resolved = null;
    if (match?.[1]) {
      const candidate = decodeHtml(match[1]).trim();
      if (!/favicon|logo-only|1x1|pixel|spacer|default-avatar/i.test(candidate)) {
        try {
          const u = new URL(candidate, pageUrl).href;
          if (/^https?:\/\//i.test(u)) resolved = u;
        } catch {
          resolved = null;
        }
      }
    }
    ogImageCache.set(pageUrl, resolved);
    return resolved;
  } catch {
    ogImageCache.set(pageUrl, null);
    return null;
  }
}

async function enrichMissingImages(items, maxFetch = 16) {
  const candidates = items
    .filter((i) => !i.imageUrl && (i.externalUrl || i.url) && !/t\.me\/ciberciac/i.test(i.externalUrl || i.url))
    .slice(0, maxFetch);
  if (!candidates.length) return;
  await Promise.allSettled(
    candidates.map(async (item) => {
      const url = item.externalUrl || item.url;
      const og = await fetchOgImage(url);
      if (og) item.imageUrl = og;
    })
  );
}

function extractFirstNBlocks(xml, tagName, maxCount) {
  const rx = new RegExp(`<${tagName}[\\s>][\\s\\S]*?<\\/${tagName}>`, 'gi');
  const out = [];
  let match;
  while ((match = rx.exec(xml)) !== null && out.length < maxCount) {
    out.push(match[0]);
  }
  return out;
}

function parseCyberRssXml(xml, feedCfg) {
  const items = [];
  const isAtom = /<entry[\s>]/i.test(xml);
  const blocks = extractFirstNBlocks(xml, isAtom ? 'entry' : 'item', 10);

  for (const block of blocks) {
    const title = stripTagsToText(getXmlTag(block, ['title']));
    const url = getXmlLink(block);
    if (!title || !url) continue;

    const descRaw = getXmlTag(block, ['description', 'summary', 'content:encoded', 'content']);
    const cleanDesc = stripTagsToText(descRaw, false);
    const bodyText = stripTagsToText(descRaw, true);

    const dateRaw = stripTagsToText(getXmlTag(block, ['pubDate', 'published', 'updated', 'dc:date']));
    const parsedDate = dateRaw ? new Date(dateRaw) : new Date();
    const publishedAt = Number.isNaN(parsedDate.getTime())
      ? new Date().toISOString()
      : parsedDate.toISOString();

    const cats = [...block.matchAll(/<category[^>]*>([\s\S]*?)<\/category>/gi)].map((m) =>
      stripTagsToText(m[1])
    );

    const cves = extractCves(`${title} ${cleanDesc}`);
    const topics = detectTopics(`${title} ${cleanDesc}`, cats);
    const countries = detectLatamCountries(`${title} ${cleanDesc}`);
    const kind =
      feedCfg.defaultKind ||
      (/alert|advisory|zero-day|actively exploited|ransomware|critical/i.test(`${title} ${cats.join(' ')}`)
        ? 'alerta'
        : 'noticia');
    const affected = extractAffectedProducts(`${title} ${cleanDesc}`, cves);
    const solution = extractSolution(`${title}. ${cleanDesc}`, cves, kind);
    const severity = scoreCyberSeverity(`${title} ${cleanDesc}`, kind, topics, cves);
    const { shortTitle, shortDesc } = distillCyberHeadline({ title, body: cleanDesc, topics, kind, affected });
    const region = countries.length > 0 || topics.includes('latam') ? 'latam' : 'global';

    items.push({
      id: `${feedCfg.id}-${crypto.createHash('sha1').update(url).digest('hex').slice(0, 12)}`,
      source: feedCfg.id,
      sourceName: feedCfg.name,
      sourceGroup: 'global',
      region,
      kind,
      lang: feedCfg.lang || 'en',
      title,
      shortTitle,
      shortDesc,
      summary: truncate(cleanDesc, 210),
      body: truncate(bodyText, 1200),
      url,
      externalUrl: url,
      linkPreview: null,
      imageUrl: getRssImage(block),
      publishedAt,
      views: null,
      cves,
      hashtags: cats.filter((c) => c && c.length <= 24).slice(0, 5),
      topics,
      countries,
      affected,
      solution,
      hasSolution: Boolean(solution),
      severity,
    });
  }

  return items;
}

function parseTechRssXml(xml, feedCfg) {
  const items = [];
  const isAtom = /<entry[\s>]/i.test(xml);
  const blocks = extractFirstNBlocks(xml, isAtom ? 'entry' : 'item', 6);

  for (const block of blocks) {
    const title = stripTagsToText(getXmlTag(block, ['title']));
    const url = getXmlLink(block);
    if (!title || !url) continue;

    const descRaw = getXmlTag(block, ['description', 'summary', 'content:encoded', 'content']);
    const cleanDesc = stripTagsToText(descRaw, false);
    const bodyText = stripTagsToText(descRaw, true);

    const dateRaw = stripTagsToText(getXmlTag(block, ['pubDate', 'published', 'updated', 'dc:date']));
    const parsedDate = dateRaw ? new Date(dateRaw) : new Date();
    const publishedAt = Number.isNaN(parsedDate.getTime())
      ? new Date().toISOString()
      : parsedDate.toISOString();

    const category = classifyTechCategory(title, cleanDesc, feedCfg.defaultCat);
    const { shortTitle, shortDesc } = distillTechHeadline(title, cleanDesc);

    items.push({
      id: `tech-${feedCfg.id}-${crypto.createHash('sha1').update(url).digest('hex').slice(0, 12)}`,
      source: feedCfg.id,
      sourceName: feedCfg.name,
      category,
      title,
      shortTitle,
      shortDesc,
      summary: truncate(cleanDesc, 200),
      body: truncate(bodyText, 1200),
      url,
      externalUrl: url,
      imageUrl: getRssImage(block),
      publishedAt,
      cves: [],
      hashtags: [],
      affected: [],
      solution: null,
      severity: 'info',
    });
  }

  return items;
}

function parsePodcastXml(xml, feedCfg) {
  const episodes = [];
  // Extract channel-level artwork & link before slicing items
  const headerSlice = xml.slice(0, Math.max(0, xml.search(/<item[\s>]/i)));
  const channelArtMatch = headerSlice.match(/<itunes:image[^>]*href=["']([^"']+)["']/i);
  const channelImg = channelArtMatch
    ? decodeHtml(channelArtMatch[1])
    : (headerSlice.match(/<image>[\s\S]*?<url>([\s\S]*?)<\/url>/i)?.[1]
      ? decodeHtml(stripTagsToText(headerSlice.match(/<image>[\s\S]*?<url>([\s\S]*?)<\/url>/i)[1]))
      : null);

  const blocks = extractFirstNBlocks(xml, 'item', 3);

  for (const block of blocks) {
    const title = stripTagsToText(getXmlTag(block, ['title']));
    if (!title) continue;

    const epArt = block.match(/<itunes:image[^>]*href=["']([^"']+)["']/i);
    const artworkUrl = epArt ? decodeHtml(epArt[1]) : channelImg;

    const encMatch = block.match(/<enclosure[^>]*url=["']([^"']+)["']/i);
    const audioUrl = encMatch ? decodeHtml(encMatch[1]) : null;
    const url = getXmlLink(block) || audioUrl;
    if (!url) continue;

    const descRaw = getXmlTag(block, ['content:encoded', 'description', 'itunes:summary']);
    const cleanSummary = stripTagsToText(descRaw, false);
    const highlights = extractPodcastHighlights(descRaw);
    const duration = formatDuration(stripTagsToText(getXmlTag(block, ['itunes:duration'])));

    const dateRaw = stripTagsToText(getXmlTag(block, ['pubDate', 'published', 'updated']));
    const parsedDate = dateRaw ? new Date(dateRaw) : new Date();
    const publishedAt = Number.isNaN(parsedDate.getTime())
      ? new Date().toISOString()
      : parsedDate.toISOString();

    episodes.push({
      id: `pod-${feedCfg.id}-${crypto.createHash('sha1').update(title).digest('hex').slice(0, 12)}`,
      showId: feedCfg.id,
      showName: feedCfg.name,
      host: feedCfg.host,
      category: feedCfg.category,
      title: truncate(title, 86),
      fullTitle: title,
      publishedAt,
      duration,
      artworkUrl,
      audioUrl,
      url,
      summary: truncate(cleanSummary.replace(/https?:\/\/\S+/g, ''), 160),
      highlights,
    });
  }

  return episodes;
}

async function fetchText(url, timeoutMs = FETCH_TIMEOUT_MS) {
  const res = await fetch(url, {
    headers: { 'User-Agent': USER_AGENT, Accept: 'text/html,application/xml,application/json,*/*' },
    signal: AbortSignal.timeout(timeoutMs),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
  return res.text();
}

async function fetchJson(url, timeoutMs = FETCH_TIMEOUT_MS) {
  const res = await fetch(url, {
    headers: { 'User-Agent': USER_AGENT, Accept: 'application/json' },
    signal: AbortSignal.timeout(timeoutMs),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
  return res.json();
}

async function fetchCiacTelegram() {
  const page1Html = await fetchText(CIAC_ENDPOINTS.telegram);
  const page1Posts = parseTelegramHtml(page1Html);
  let allPosts = [...page1Posts];

  if (page1Posts.length > 0) {
    const oldestId = Math.min(...page1Posts.map((p) => p.postId));
    if (Number.isFinite(oldestId) && oldestId > 1) {
      try {
        const page2Html = await fetchText(`${CIAC_ENDPOINTS.telegram}?before=${oldestId}`);
        const page2Posts = parseTelegramHtml(page2Html);
        const seen = new Set(allPosts.map((p) => p.postId));
        for (const p of page2Posts) {
          if (!seen.has(p.postId)) allPosts.push(p);
        }
      } catch {
        // Keep page 1
      }
    }
  }

  allPosts.sort((a, b) => new Date(b.publishedAt) - new Date(a.publishedAt));
  return allPosts;
}

function buildMonthlySeries(meses = [], serie = [], take = 12) {
  const len = Math.min(meses.length, serie.length);
  const start = Math.max(0, len - take);
  const monthNames = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];
  const out = [];
  for (let i = start; i < len; i += 1) {
    const ym = String(meses[i] || '');
    const [y, m] = ym.split('-');
    const idx = Number(m) - 1;
    out.push({
      month: ym,
      label: idx >= 0 && idx < 12 ? monthNames[idx] : ym,
      year: y || '',
      count: Number(serie[i] || 0),
    });
  }
  return out;
}

function normalizeRansomCountries(list = [], total30d = 0) {
  return list
    .map((item) => {
      const meta = countryMeta(item.c);
      const n30 = Number(item.n30 ?? item.n ?? 0);
      const nPrev30 = Number(item.nPrev30 ?? 0);
      return {
        ...meta,
        n30,
        nPrev30,
        n12m: Number(item.n12m ?? 0),
        deltaPct: pctDelta(n30, nPrev30),
        sharePct: total30d > 0 ? Math.round((n30 / total30d) * 1000) / 10 : 0,
      };
    })
    .filter((c) => c.n30 > 0 || c.n12m > 0)
    .sort((a, b) => b.n30 - a.n30 || b.n12m - a.n12m);
}

function normalizeRansomGroups(list = []) {
  return list
    .map((item) => {
      const n30 = Number(item.n30 ?? item.n ?? 0);
      const nPrev30 = Number(item.nPrev30 ?? 0);
      return {
        name: String(item.g || 'Desconocido'),
        n30,
        nPrev30,
        n12m: Number(item.n12m ?? 0),
        deltaPct: pctDelta(n30, nPrev30),
        isNew: Boolean(item.nuevo),
      };
    })
    .filter((g) => g.n30 > 0 || g.n12m > 0)
    .sort((a, b) => b.n30 - a.n30 || b.n12m - a.n12m);
}

function normalizeSectors(list = []) {
  return list
    .map((item) => ({
      name: String(item.s || item.nombre || item.sector || 'Otro'),
      n30: Number(item.n30 ?? item.n ?? 0),
      n12m: Number(item.n12m ?? 0),
    }))
    .filter((s) => s.name && (s.n30 > 0 || s.n12m > 0))
    .sort((a, b) => b.n30 - a.n30 || b.n12m - a.n12m)
    .slice(0, 8);
}

function buildEpssTiers(bandas = []) {
  if (!Array.isArray(bandas) || bandas.length < 4) return [];
  const total = bandas.reduce((acc, v) => acc + Number(v || 0), 0);
  const defs = [
    { id: 'critical', label: '≥ 50%', nameEs: 'Muy alta', nameEn: 'Very high', color: 'danger', descEs: 'Prioridad inmediata.', descEn: 'Immediate priority.' },
    { id: 'high', label: '10% – 50%', nameEs: 'Alta', nameEn: 'High', color: 'warn', descEs: 'Parchear pronto.', descEn: 'Patch soon.' },
    { id: 'medium', label: '1% – 10%', nameEs: 'Media', nameEn: 'Moderate', color: 'accent', descEs: 'Evaluar exposición.', descEn: 'Check exposure.' },
    { id: 'low', label: '< 1%', nameEs: 'Baja', nameEn: 'Low', color: 'muted', descEs: 'Sin señal activa.', descEn: 'Low signal.' },
  ];
  const orderedCounts = [bandas[3], bandas[2], bandas[1], bandas[0]].map((n) => Number(n || 0));
  return defs.map((def, idx) => {
    const count = orderedCounts[idx];
    const pct = total > 0 ? Math.round((count / total) * 10000) / 100 : 0;
    return { ...def, count, pct };
  });
}

async function fetchDashboardFresh() {
  const startedAt = Date.now();
  const status = {};

  // Warm CISA KEV first so Telegram/RSS parsers can enrich CVEs with official solutions!
  let kevData = null;
  try {
    kevData = await fetchJson(CIAC_ENDPOINTS.cisaKev, 12_000);
    status.cisaKev = { ok: true, count: kevData?.vulnerabilities?.length || 0 };
  } catch (err) {
    status.cisaKev = { ok: false, error: err.message };
  }

  let kevRecent = [];
  let kevTotalCount = 0;
  let kevRansomwareCount = 0;
  let kev2026Count = 0;

  if (kevData && Array.isArray(kevData.vulnerabilities)) {
    const newKevMap = new Map();
    const vulns = kevData.vulnerabilities;
    kevTotalCount = vulns.length;
    for (const v of vulns) {
      if (v.cveID) newKevMap.set(v.cveID.toUpperCase(), v);
      if (String(v.knownRansomwareCampaignUse).toLowerCase() === 'known') kevRansomwareCount += 1;
      if (String(v.dateAdded || '').startsWith('2026-')) kev2026Count += 1;
    }
    kevMapCache = newKevMap;
    kevRecent = [...vulns]
      .sort((a, b) => String(b.dateAdded || '').localeCompare(String(a.dateAdded || '')))
      .slice(0, 30)
      .map((v) => ({
        cveId: v.cveID,
        vendor: v.vendorProject,
        product: v.product,
        name: v.vulnerabilityName,
        description: v.shortDescription,
        requiredAction: v.requiredAction,
        dateAdded: v.dateAdded,
        dueDate: v.dueDate,
        ransomwareKnown: String(v.knownRansomwareCampaignUse).toLowerCase() === 'known',
      }));
  }

  const tasks = {
    telegram: fetchCiacTelegram(),
    vulnResumen: fetchJson(CIAC_ENDPOINTS.vulnResumen),
    nvd: fetchJson(CIAC_ENDPOINTS.nvd),
    ransomResumen: fetchJson(CIAC_ENDPOINTS.ransomResumen),
    ransomFull: fetchJson(CIAC_ENDPOINTS.ransomFull),
    ...Object.fromEntries(
      RSS_FEEDS.map((f) => [`rss_${f.id}`, fetchText(f.url).then((xml) => parseCyberRssXml(xml, f))])
    ),
    ...Object.fromEntries(
      TECH_FEEDS.map((f) => [`tech_${f.id}`, fetchText(f.url).then((xml) => parseTechRssXml(xml, f))])
    ),
    ...Object.fromEntries(
      PODCAST_FEEDS.map((f) => [`pod_${f.id}`, fetchText(f.url, 12_000).then((xml) => parsePodcastXml(xml, f))])
    ),
  };

  const keys = Object.keys(tasks);
  const results = await Promise.allSettled(keys.map((k) => tasks[k]));
  const data = {};

  keys.forEach((key, idx) => {
    const res = results[idx];
    if (res.status === 'fulfilled') {
      data[key] = res.value;
      status[key] = { ok: true, count: Array.isArray(res.value) ? res.value.length : 1 };
    } else {
      data[key] = null;
      status[key] = { ok: false, error: res.reason?.message || 'Fetch failed' };
    }
  });

  // Merge cyber news (Global default, LATAM filterable) and deduplicate identical items
  const ciacNews = Array.isArray(data.telegram) ? data.telegram : [];
  const globalNews = RSS_FEEDS.flatMap((f) => (Array.isArray(data[`rss_${f.id}`]) ? data[`rss_${f.id}`] : []));
  const seenNews = new Set();
  const allNews = [...globalNews, ...ciacNews]
    .sort((a, b) => new Date(b.publishedAt) - new Date(a.publishedAt))
    .filter((item) => {
      const key = `${item.sourceName}|${String(item.title || '').toLowerCase().trim()}`;
      if (seenNews.has(key)) return false;
      seenNews.add(key);
      return true;
    });

  // Merge tech news (Linux, Hardware, OS, Markets, General)
  const techNews = TECH_FEEDS.flatMap((f) => (Array.isArray(data[`tech_${f.id}`]) ? data[`tech_${f.id}`] : []))
    .sort((a, b) => new Date(b.publishedAt) - new Date(a.publishedAt));

  // Best-effort OG image enrichment for recent cyber & tech cards without thumbnails
  await Promise.allSettled([
    enrichMissingImages(allNews, 18),
    enrichMissingImages(techNews, 16),
  ]);

  // Merge podcasts (WAN Show + similar shows)
  const podcasts = PODCAST_FEEDS.flatMap((f) => (Array.isArray(data[`pod_${f.id}`]) ? data[`pod_${f.id}`] : []))
    .sort((a, b) => new Date(b.publishedAt) - new Date(a.publishedAt));

  // NVD & EPSS
  const nvd = data.nvd;
  const vulnResumen = data.vulnResumen;
  const epssTiers = buildEpssTiers(nvd?.epss?.bandas);
  const epssTop = Array.isArray(nvd?.epss?.top)
    ? nvd.epss.top.slice(0, 18).map((e) => {
        const kev = kevMapCache.get(String(e.id || '').toUpperCase());
        return {
          cveId: e.id,
          epss: Number(e.e || 0),
          percentile: Number(e.p || 0),
          inKev: Boolean(e.kev || kev),
          product: kev ? `${kev.vendorProject} ${kev.product}`.trim() : null,
          name: kev?.vulnerabilityName || null,
          requiredAction: kev?.requiredAction || null,
          ransomwareKnown: kev
            ? String(kev.knownRansomwareCampaignUse).toLowerCase() === 'known'
            : false,
        };
      })
    : [];

  const epssHighCount =
    Number(nvd?.epss?.bandas?.[2] || 0) + Number(nvd?.epss?.bandas?.[3] || 0);

  const critical24h = Array.isArray(vulnResumen?.diario?.top)
    ? vulnResumen.diario.top.map((item) => {
        const kev = kevMapCache.get(String(item.id || '').toUpperCase());
        return {
          cveId: item.id,
          cvss: item.cvss ?? null,
          epss: item.epss ?? null,
          inKev: Boolean(item.kev || kev),
          product: String(item.prod || '').trim(),
          requiredAction: kev?.requiredAction || null,
        };
      })
    : [];

  // Ransomware
  const rf = data.ransomFull;
  const rr = data.ransomResumen;
  const meses = rf?.meses || [];
  const latamKpiRaw = rf?.latam?.kpi || {};
  const mundoKpiRaw = rf?.mundo?.kpi || {};

  const latamCountries = normalizeRansomCountries(rf?.latam?.paises || [], Number(latamKpiRaw.ult30d || 0));
  const globalCountries = normalizeRansomCountries(rf?.mundo?.paises || [], Number(mundoKpiRaw.ult30d || 0)).slice(0, 30);

  const globeMap = new Map();
  for (const c of globalCountries) globeMap.set(c.code, c);
  for (const c of latamCountries) {
    const existing = globeMap.get(c.code);
    if (!existing || c.n30 >= existing.n30) globeMap.set(c.code, c);
  }
  const globeCountries = [...globeMap.values()].sort((a, b) => b.n30 - a.n30 || b.n12m - a.n12m);

  const ransomware = {
    updatedAt: rf?.generado || rr?.generado || null,
    totalRecords: Number(rf?.registros || 0),
    globeCountries,
    latam: {
      kpi: {
        last24h: Number(latamKpiRaw.ult24h ?? rr?.diario?.latam ?? 0),
        last7d: Number(latamKpiRaw.ult7d ?? rr?.semanal?.latam ?? 0),
        last30d: Number(latamKpiRaw.ult30d ?? 0),
        prev30d: Number(latamKpiRaw.prev30d ?? 0),
        delta30dPct: pctDelta(latamKpiRaw.ult30d, latamKpiRaw.prev30d),
        ytd: Number(latamKpiRaw.ytd ?? 0),
        ytdPrev: Number(latamKpiRaw.ytdPrevio ?? 0),
        groups30d: Number(latamKpiRaw.grupos30d ?? 0),
        countries30d: Number(latamKpiRaw.paises30d ?? 0),
        shareOfGlobalPct:
          mundoKpiRaw.ult30d > 0
            ? Math.round((Number(latamKpiRaw.ult30d || 0) / Number(mundoKpiRaw.ult30d)) * 1000) / 10
            : 0,
      },
      monthly: buildMonthlySeries(meses, rf?.latam?.serie || [], 12),
      countries: latamCountries,
      groups: normalizeRansomGroups(rf?.latam?.grupos || []).slice(0, 10),
      sectors: normalizeSectors(rf?.latam?.sectores || []),
    },
    global: {
      kpi: {
        last24h: Number(mundoKpiRaw.ult24h ?? rr?.diario?.total ?? 0),
        last7d: Number(mundoKpiRaw.ult7d ?? rr?.semanal?.total ?? 0),
        last30d: Number(mundoKpiRaw.ult30d ?? 0),
        prev30d: Number(mundoKpiRaw.prev30d ?? 0),
        delta30dPct: pctDelta(mundoKpiRaw.ult30d, mundoKpiRaw.prev30d),
        ytd: Number(mundoKpiRaw.ytd ?? 0),
        ytdPrev: Number(mundoKpiRaw.ytdPrevio ?? 0),
        groups30d: Number(mundoKpiRaw.grupos30d ?? 0),
        countries30d: Number(mundoKpiRaw.paises30d ?? 0),
      },
      monthly: buildMonthlySeries(meses, rf?.mundo?.serie || [], 12),
      countries: globalCountries,
      groups: normalizeRansomGroups(rf?.mundo?.grupos || []).slice(0, 10),
      sectors: normalizeSectors(rf?.mundo?.sectores || []),
    },
    recentLatamVictims: Array.isArray(rf?.ultimasLatam)
      ? rf.ultimasLatam.slice(0, 40).map((item) => ({
          victim: item.v || 'Organización sin nombre',
          group: item.g || 'Desconocido',
          sector: item.s || 'No especificado',
          date: item.f || '',
          country: countryMeta(item.c),
        }))
      : [],
  };

  return {
    generatedAt: new Date().toISOString(),
    fetchDurationMs: Date.now() - startedAt,
    sources: status,
    summary: {
      cves24h: Number(vulnResumen?.diario?.publicadas || 0),
      critical24h: Number(vulnResumen?.diario?.criticas || 0),
      newKev7d: Number(vulnResumen?.semanal?.nuevasKev || 0),
      kevTotal: kevTotalCount,
      kevRansomware: kevRansomwareCount,
      epssHighCount,
      ciacAlertsCount: ciacNews.filter((n) => n.kind === 'alerta').length,
      criticalNewsCount: allNews.filter((n) => n.severity === 'critical').length,
      totalNewsCount: allNews.length,
      techNewsCount: techNews.length,
      podcastsCount: podcasts.length,
      intelUpdatedAt: vulnResumen?.generado || nvd?.generado || null,
    },
    news: allNews,
    techNews,
    podcasts,
    vulnerabilities: {
      updatedAt: vulnResumen?.generado || nvd?.generado || null,
      kevCatalogUpdatedAt: kevData?.dateReleased || null,
      kevRecent,
      critical24h,
      epssTiers,
      epssTop,
    },
    ransomware,
  };
}

export async function getDashboardData({ refresh = false } = {}) {
  const now = Date.now();
  if (!refresh && dashboardCache.data && now - dashboardCache.ts < CACHE_TTL_MS) {
    return { ...dashboardCache.data, cached: true };
  }
  if (dashboardCache.promise) {
    const data = await dashboardCache.promise;
    return { ...data, cached: false };
  }
  dashboardCache.promise = fetchDashboardFresh()
    .then((fresh) => {
      dashboardCache = { data: fresh, ts: Date.now(), promise: null };
      return fresh;
    })
    .catch((err) => {
      dashboardCache.promise = null;
      if (dashboardCache.data) {
        return { ...dashboardCache.data, stale: true, staleError: err.message };
      }
      throw err;
    });
  const data = await dashboardCache.promise;
  return { ...data, cached: false };
}

export async function fetchCveDetails(rawId) {
  const cveId = String(rawId || '').trim().toUpperCase();
  if (!/^CVE-\d{4}-\d{4,7}$/.test(cveId)) {
    const err = new Error('Formato de CVE inválido. Usa por ejemplo CVE-2026-31431.');
    err.statusCode = 400;
    throw err;
  }

  const cached = cveCache.get(cveId);
  if (cached && Date.now() - cached.ts < CVE_CACHE_TTL_MS) {
    return { ...cached.data, cached: true };
  }

  if (kevMapCache.size === 0 && !dashboardCache.data) {
    try {
      await getDashboardData();
    } catch {
      // Non-fatal
    }
  }

  const [epssRes, nvdRes] = await Promise.allSettled([
    fetchJson(`https://api.first.org/data/v1/epss?cve=${encodeURIComponent(cveId)}`, 8_000),
    fetchJson(`https://services.nvd.nist.gov/rest/json/cves/2.0?cveId=${encodeURIComponent(cveId)}`, 10_000),
  ]);

  let epss = null;
  let epssPercentile = null;
  if (epssRes.status === 'fulfilled' && epssRes.value?.data?.[0]) {
    epss = Number(epssRes.value.data[0].epss);
    epssPercentile = Number(epssRes.value.data[0].percentile);
  }

  let description = null;
  let cvssScore = null;
  let cvssSeverity = null;
  let references = [];

  if (nvdRes.status === 'fulfilled' && nvdRes.value?.vulnerabilities?.[0]?.cve) {
    const cve = nvdRes.value.vulnerabilities[0].cve;
    const descs = cve.descriptions || [];
    description = (descs.find((d) => d.lang === 'es') || descs.find((d) => d.lang === 'en'))?.value || null;
    const metrics = cve.metrics || {};
    const m =
      metrics.cvssMetricV40?.[0]?.cvssData ||
      metrics.cvssMetricV31?.[0]?.cvssData ||
      metrics.cvssMetricV30?.[0]?.cvssData ||
      metrics.cvssMetricV2?.[0]?.cvssData ||
      null;
    if (m) {
      cvssScore = m.baseScore ?? null;
      cvssSeverity = m.baseSeverity || metrics.cvssMetricV2?.[0]?.baseSeverity || null;
    }
    references = (cve.references || [])
      .slice(0, 6)
      .map((r) => ({ url: r.url, source: r.source || '', tags: r.tags || [] }))
      .filter((r) => r.url);
  }

  const kevRaw = kevMapCache.get(cveId) || null;
  const kev = kevRaw
    ? {
        vendor: kevRaw.vendorProject,
        product: kevRaw.product,
        name: kevRaw.vulnerabilityName,
        dateAdded: kevRaw.dateAdded,
        dueDate: kevRaw.dueDate,
        shortDescription: kevRaw.shortDescription,
        requiredAction: kevRaw.requiredAction,
        ransomwareKnown: String(kevRaw.knownRansomwareCampaignUse).toLowerCase() === 'known',
      }
    : null;

  const affected = extractAffectedProducts(`${kev?.vendor || ''} ${kev?.product || ''} ${description || ''}`, [cveId]);
  const patchRef = references.find((r) =>
    (r.tags || []).some((tag) => /patch|vendor advisory|mitigation/i.test(tag))
  );
  const solution =
    kev?.requiredAction ||
    extractSolution(description || '', [cveId], 'alerta') ||
    (patchRef ? `Revisa el aviso oficial del fabricante: ${patchRef.url}` : null);

  let verdict = 'monitor';
  if (kev || (epss !== null && epss >= 0.5) || (cvssScore !== null && cvssScore >= 9)) {
    verdict = 'patch_now';
  } else if ((epss !== null && epss >= 0.1) || (cvssScore !== null && cvssScore >= 7)) {
    verdict = 'high';
  }

  const payload = {
    cveId,
    verdict,
    inKev: Boolean(kev),
    kev,
    affected,
    solution,
    patchUrl: patchRef?.url || null,
    epss,
    epssPercentile,
    cvssScore,
    cvssSeverity,
    description: description || kev?.shortDescription || null,
    references,
    nvdUrl: `https://nvd.nist.gov/vuln/detail/${cveId}`,
    ciacUrl: `https://landing.ciac.lat/vulnerabilidades#consulta`,
  };

  cveCache.set(cveId, { data: payload, ts: Date.now() });
  return payload;
}

export function getHealthInfo() {
  return {
    ok: true,
    service: 'CPLF API',
    cacheAgeMs: dashboardCache.ts ? Date.now() - dashboardCache.ts : null,
    hasCachedDashboard: Boolean(dashboardCache.data),
    kevIndexedCount: kevMapCache.size,
  };
}
