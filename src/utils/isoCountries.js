// Mapping from ISO 3166-1 alpha-2 to world-atlas countries-110m numeric IDs (zero-padded 3 digits)
export const ISO2_TO_NUM = {
  AE: '784',
  AR: '032',
  AT: '040',
  AU: '036',
  BE: '056',
  BO: '068',
  BR: '076',
  CA: '124',
  CH: '756',
  CL: '152',
  CN: '156',
  CO: '170',
  CR: '188',
  CU: '192',
  DE: '276',
  DO: '214',
  EC: '218',
  EG: '818',
  ES: '724',
  FR: '250',
  GB: '826',
  UK: '826',
  GT: '320',
  HN: '340',
  ID: '360',
  IE: '372',
  IL: '376',
  IN: '356',
  IT: '380',
  JP: '392',
  KR: '410',
  MX: '484',
  MY: '458',
  NI: '558',
  NL: '528',
  NO: '578',
  NZ: '554',
  PA: '591',
  PE: '604',
  PH: '608',
  PL: '616',
  PT: '620',
  PY: '600',
  RU: '643',
  SA: '682',
  SE: '752',
  SV: '222',
  TH: '764',
  TR: '792',
  TW: '158',
  UA: '804',
  US: '840',
  UY: '858',
  VE: '862',
  VN: '704',
  ZA: '710',
};

export const NUM_TO_ISO2 = Object.fromEntries(
  Object.entries(ISO2_TO_NUM)
    .filter(([k]) => k !== 'UK')
    .map(([iso2, num]) => [num, iso2])
);

// Explicit centroids for small countries or territories so hotspot dots sit accurately
export const FALLBACK_CENTROIDS = {
  PA: [-80.1, 8.5],
  CR: [-84.0, 9.9],
  SV: [-88.9, 13.8],
  DO: [-70.2, 18.8],
  HN: [-86.2, 14.8],
  NI: [-85.2, 12.8],
  GT: [-90.2, 15.6],
  CU: [-77.8, 21.6],
  PR: [-66.5, 18.2],
  SG: [103.8, 1.35],
  TW: [121.0, 23.7],
  AE: [54.3, 24.4],
  NL: [5.3, 52.1],
  CH: [8.2, 46.8],
  BE: [4.5, 50.8],
};

export function padIsoNum(id) {
  if (id === undefined || id === null) return '';
  return String(id).padStart(3, '0');
}
