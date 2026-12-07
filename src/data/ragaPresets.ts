import { MusicalInstrument, RagaKey, TaalPattern } from '../types/poetry';

export interface RagaPreset {
  key: RagaKey;
  nameHi: string;
  thaatHi: string;
  moodSummaryHi: string;
  tonicHz: number;
  droneFifthRatio: number;
  defaultTempoBpm: number;
  defaultTaal: TaalPattern;
  defaultInstrument: MusicalInstrument;
  scaleTokens: string[];
  defaultBandish: string[];
}

// Microtonally warm Indian Just Intonation ratios relative to Tonic (Sa = 1.0)
export const SWARA_RATIO_MAP: Record<string, number> = {
  'P_': 0.75,
  'd_': 0.8,
  'D_': 0.8333,
  'n_': 0.8889,
  'N_': 0.9375,
  S: 1.0,
  r: 1.0667,
  R: 1.125,
  g: 1.2,
  G: 1.25,
  m: 1.3333,
  M: 1.4063,
  P: 1.5,
  d: 1.6,
  D: 1.6667,
  n: 1.7778,
  N: 1.875,
  "S'": 2.0,
  "r'": 2.1333,
  "R'": 2.25,
  "g'": 2.4,
  "G'": 2.5,
};

export const SWARA_LABEL_HI: Record<string, string> = {
  'P_': 'प़',
  'd_': 'ध़(को)',
  'D_': 'ध़',
  'n_': 'नि़(को)',
  'N_': 'नि़',
  S: 'सा',
  r: 'रे(को)',
  R: 'रे',
  g: 'ग(को)',
  G: 'ग',
  m: 'म',
  M: 'म(ती)',
  P: 'प',
  d: 'ध(को)',
  D: 'ध',
  n: 'नि(को)',
  N: 'नि',
  "S'": 'सां',
  "r'": 'रें(को)',
  "R'": 'रें',
  "g'": 'गं(को)',
  "G'": 'गं',
};

export const RAGA_PRESETS: Record<RagaKey, RagaPreset> = {
  yaman: {
    key: 'yaman',
    nameHi: 'राग यमन',
    thaatHi: 'कल्याण थाट',
    moodSummaryHi: 'शृंगार, संध्या, कोमल प्रेम व उल्लास',
    tonicHz: 146.83, // D3 warm tanpura
    droneFifthRatio: 1.5,
    defaultTempoBpm: 72,
    defaultTaal: 'keherwa',
    defaultInstrument: 'santoor',
    scaleTokens: ['N_', 'R', 'G', 'M', 'P', 'D', 'N', "S'"],
    defaultBandish: ['N_', 'R', 'G', 'M', 'P', 'M', 'G', 'R', 'G', 'M', 'D', 'N', "S'", 'N', 'D', 'P'],
  },
  bhairavi: {
    key: 'bhairavi',
    nameHi: 'राग भैरवी',
    thaatHi: 'भैरवी थाट',
    moodSummaryHi: 'विरह, करुणा, गहन स्मृति व मार्मिकता',
    tonicHz: 138.59, // C#3 deep lyrical
    droneFifthRatio: 1.5,
    defaultTempoBpm: 60,
    defaultTaal: 'dadra',
    defaultInstrument: 'bansuri',
    scaleTokens: ['S', 'r', 'g', 'm', 'P', 'd', 'n', "S'"],
    defaultBandish: ['S', 'g', 'm', 'P', 'd', 'P', 'm', 'g', 'r', 'S', 'n_', 'S', 'g', 'm', 'g', 'r'],
  },
  pahadi: {
    key: 'pahadi',
    nameHi: 'राग पहाड़ी',
    thaatHi: 'बिलावल / लोक-स्वर',
    moodSummaryHi: 'प्रकृति, पर्वतीय भोर, आत्मीय शांति व नदी-घाट',
    tonicHz: 164.81, // E3 airy pastoral
    droneFifthRatio: 1.5,
    defaultTempoBpm: 74,
    defaultTaal: 'keherwa',
    defaultInstrument: 'bansuri',
    scaleTokens: ['P_', 'D_', 'S', 'R', 'G', 'P', 'D', "S'"],
    defaultBandish: ['S', 'R', 'G', 'P', 'D', 'P', 'G', 'R', 'S', 'D_', 'P_', 'D_', 'S', 'R', 'G', 'S'],
  },
  darbari: {
    key: 'darbari',
    nameHi: 'राग दरबारी कान्हड़ा',
    thaatHi: 'आसावरी थाट',
    moodSummaryHi: 'गंभीर दर्शन, गहन रात्रि, चिंतन व गरिमा',
    tonicHz: 130.81, // C3 profound meditative
    droneFifthRatio: 1.5,
    defaultTempoBpm: 56,
    defaultTaal: 'ektaal',
    defaultInstrument: 'sitar',
    scaleTokens: ['S', 'R', 'g', 'm', 'P', 'd', 'n', "S'"],
    defaultBandish: ['S', 'n_', 'd_', 'n_', 'S', 'R', 'g', 'm', 'P', 'd', 'n', 'P', 'm', 'g', 'R', 'S'],
  },
  bhairav: {
    key: 'bhairav',
    nameHi: 'राग भैरव',
    thaatHi: 'भैरव थाट',
    moodSummaryHi: 'भक्ति, प्रभात, आध्यात्मिक शांति व कबीर-भाव',
    tonicHz: 146.83, // D3 serene dawn
    droneFifthRatio: 1.5,
    defaultTempoBpm: 64,
    defaultTaal: 'rupak',
    defaultInstrument: 'sitar',
    scaleTokens: ['S', 'r', 'G', 'm', 'P', 'd', 'N', "S'"],
    defaultBandish: ['S', 'G', 'm', 'P', 'd', 'P', 'm', 'G', 'r', 'S', 'r', 'G', 'm', 'G', 'r', 'S'],
  },
  malkauns: {
    key: 'malkauns',
    nameHi: 'राग मालकौंस',
    thaatHi: 'भैरवी अंग (औड़व)',
    moodSummaryHi: 'विद्रोह, ओज, एकांत रात व दृढ़ संकल्प',
    tonicHz: 130.81, // C3 resonant bold
    droneFifthRatio: 1.3333, // Ma drone (classic Malkauns omits Pa)
    defaultTempoBpm: 68,
    defaultTaal: 'ektaal',
    defaultInstrument: 'sitar',
    scaleTokens: ['n_', 'S', 'g', 'm', 'd', 'n', "S'"],
    defaultBandish: ['n_', 'S', 'g', 'm', 'd', 'n', "S'", 'n', 'd', 'm', 'g', 'S', 'g', 'm', 'g', 'S'],
  },
};

export const ALL_RAGA_KEYS: RagaKey[] = [
  'yaman',
  'bhairavi',
  'pahadi',
  'darbari',
  'bhairav',
  'malkauns',
];

export const TAAL_LABELS: Record<TaalPattern, { nameHi: string; beats: number; accentBeats: number[] }> = {
  dadra: { nameHi: 'दादरा (६ मात्र)', beats: 6, accentBeats: [0, 3] },
  keherwa: { nameHi: 'कहरवा (८ मात्र)', beats: 8, accentBeats: [0, 4] },
  rupak: { nameHi: 'रूपक (७ मात्र)', beats: 7, accentBeats: [0, 3, 5] },
  ektaal: { nameHi: 'एकताल (१२ मात्र)', beats: 12, accentBeats: [0, 4, 8, 10] },
};

export const INSTRUMENT_LABELS: Record<MusicalInstrument, string> = {
  bansuri: 'बाँसुरी',
  santoor: 'संतूर',
  sitar: 'सितार',
  tanpura: 'केवल तानपूरा',
};
