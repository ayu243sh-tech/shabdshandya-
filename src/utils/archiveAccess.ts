import { Poem } from '../types/poetry';
import { GAON_SERIES_POEM_IDS } from '../data/gaonSeriesPoems';
import { SCHOOL_SERIES_POEM_IDS } from '../data/schoolSeriesPoems';
import { SANGAM_SERIES_POEM_IDS } from '../data/sangamSeriesPoems';
import { GHAT_SERIES_POEM_IDS } from '../data/ghatSeriesPoems';
import { isAyushPeedaPoem } from '../services/poetryService';

export const MAURYA_EARLIER_POEM_IDS = new Set<string>([
  'maurya-tarane-us-pe-likhta-hun',
  'maurya-chand-jaisa-pyaar',
  'maurya-gunahgar-hun-main-tumhara',
  'maurya-ho-sake-toh-maaf-karna',
  'maurya-begunah-thi-vo',
  'maurya-maaf-karna-ae-dil',
  'maurya-adhoori-neend-aur-poori-yaadein',
  'maurya-main-hun-paapi',
  'maurya-mirchi-hai-vo',
  'maurya-main-aur-meri-radha',
  'maurya-radha-hai-vo-meri',
  'maurya-main-aur-woh',
  'maurya-ek-akhiri-kavita',
  'maurya-main-aur-meri-tanhayi',
  'maurya-meri-dost-meri-kalam',
]);

export const LOVE_SERIES_POEM_IDS = new Set<string>([]);

const LOVE_KEYWORD_REGEX =
  /(प्यार|प्रेम|इश्क़|मोहब्बत|महबूब|आशिक़|सनम|दिलबर|राधा|इज़हार|बेवफ़ा|प्रेमिका|pyaar|pyar|love|ishq|mohabbat)/i;

export function isSeriesPoemId(poemId: string): boolean {
  return (
    GAON_SERIES_POEM_IDS.has(poemId) ||
    SCHOOL_SERIES_POEM_IDS.has(poemId) ||
    SANGAM_SERIES_POEM_IDS.has(poemId) ||
    GHAT_SERIES_POEM_IDS.has(poemId)
  );
}

export function isFounderNameMatch(name: string): boolean {
  const lower = name.trim().toLowerCase();
  return (
    lower.includes('maurya') ||
    lower.includes('मौर्या') ||
    lower.includes('मौरया') ||
    lower.includes('ashish') ||
    lower.includes('आशीष') ||
    lower.includes('ayush') ||
    lower.includes('आयुष')
  );
}

export function isLoveRelatedPoem(poem: Poem): boolean {
  if (LOVE_SERIES_POEM_IDS.has(poem.id)) return true;
  if (poem.id === 'classic-ghalib-dil-e-nadan') return true;
  if (
    MAURYA_EARLIER_POEM_IDS.has(poem.id) &&
    poem.id !== 'maurya-meri-dost-meri-kalam'
  ) {
    return true;
  }
  if (isSeriesPoemId(poem.id)) return false;

  if (poem.moods.includes('शृंगार')) return true;
  const text = `${poem.title} ${poem.lines.join(' ')}`;
  return LOVE_KEYWORD_REGEX.test(text);
}

export const PUBLIC_MAIN_PAGE_POEM_IDS = new Set<string>([
  'maurya-ek-din-ek-kitab-likhunga',
  'ek-ladka-mohabbat-ek-ladke-ki',
  'ek-ladka-fir-mile-toh-kaise-milenge',
  'maurya-duniyadari-ke-dono-pehlu',
  'maurya-school-me-mohabbat-naadan',
  'maurya-aakhiri-bench-ka-imtihan',
  'maurya-kitab-ke-peeche-chehra',
  'maurya-hothon-pe-hasi-aur-shikwa',
  'maurya-rukha-lehja-aur-chuppi',
]);

export function isMauryaFolderPoem(poem: Poem): boolean {
  if (PUBLIC_MAIN_PAGE_POEM_IDS.has(poem.id)) return false;
  if (MAURYA_EARLIER_POEM_IDS.has(poem.id)) return true;
  if (isAyushPeedaPoem(poem)) return true;
  if (isLoveRelatedPoem(poem)) return true;
  if (!isSeriesPoemId(poem.id) && isFounderNameMatch(poem.poetName)) return true;
  return false;
}

export function isProtectedPoem(poem: Poem): boolean {
  return isMauryaFolderPoem(poem);
}

export function isTodayMainPagePoem(poem: Poem): boolean {
  if (PUBLIC_MAIN_PAGE_POEM_IDS.has(poem.id)) return true;
  if (isProtectedPoem(poem)) return false;
  if (poem.id === 'classic-ghalib-dil-e-nadan') return false;
  if (isSeriesPoemId(poem.id)) return false;
  return !poem.isCanonical;
}

export function getTodayMainPagePoems(poems: Poem[]): Poem[] {
  const filtered = poems.filter(isTodayMainPagePoem);
  const rank = (p: Poem): number => {
    if (p.id === 'ek-ladka-mohabbat-ek-ladke-ki') return 0;
    if (p.id === 'maurya-ek-din-ek-kitab-likhunga') return 1;
    if (PUBLIC_MAIN_PAGE_POEM_IDS.has(p.id)) return 2;
    if (SCHOOL_SERIES_POEM_IDS.has(p.id)) return 3;
    if (GAON_SERIES_POEM_IDS.has(p.id)) return 4;
    if (SANGAM_SERIES_POEM_IDS.has(p.id)) return 5;
    if (GHAT_SERIES_POEM_IDS.has(p.id)) return 6;
    return 7;
  };
  return filtered.slice().sort((a, b) => rank(a) - rank(b));
}

export function getMauryaFolderPoems(poems: Poem[]): Poem[] {
  return poems.filter(isMauryaFolderPoem);
}

export const SAMISHTHA_POEM_IDS = new Set<string>([
  'maurya-tarane-us-pe-likhta-hun',
  'maurya-chand-jaisa-pyaar',
  'maurya-mirchi-hai-vo',
  'maurya-main-aur-meri-radha',
  'maurya-radha-hai-vo-meri',
  'maurya-main-aur-woh',
  'maurya-ek-akhiri-kavita',
  'maurya-begunah-thi-vo',
  'maurya-gunahgar-hun-main-tumhara',
  'maurya-main-hun-paapi',
]);

export const AYUSH_POEM_IDS = new Set<string>([
  'maurya-ho-sake-toh-maaf-karna',
  'maurya-maaf-karna-ae-dil',
  'maurya-adhoori-neend-aur-poori-yaadein',
  'maurya-main-aur-meri-tanhayi',
  'maurya-meri-dost-meri-kalam',
  'classic-ghalib-dil-e-nadan',
]);

const SAMISHTHA_POEM_ORDER: Record<string, number> = {
  'maurya-gunahgar-hun-main-tumhara': 0,
  'maurya-begunah-thi-vo': 1,
  'maurya-ek-akhiri-kavita': 2,
  'maurya-main-hun-paapi': 3,
  'maurya-mirchi-hai-vo': 4,
  'maurya-main-aur-meri-radha': 5,
  'maurya-radha-hai-vo-meri': 6,
  'maurya-main-aur-woh': 7,
  'maurya-tarane-us-pe-likhta-hun': 99,
  'maurya-chand-jaisa-pyaar': 100,
};

export function getSamishthaFolderPoems(poems: Poem[]): Poem[] {
  return getMauryaFolderPoems(poems)
    .filter(
      (p) =>
        SAMISHTHA_POEM_IDS.has(p.id) ||
        (!AYUSH_POEM_IDS.has(p.id) && !isAyushPeedaPoem(p) && isLoveRelatedPoem(p))
    )
    .slice()
    .sort((a, b) => {
      const rankA = SAMISHTHA_POEM_ORDER[a.id] ?? 20;
      const rankB = SAMISHTHA_POEM_ORDER[b.id] ?? 20;
      return rankA - rankB;
    });
}

export function getAyushFolderPoems(poems: Poem[]): Poem[] {
  return getMauryaFolderPoems(poems).filter(
    (p) =>
      AYUSH_POEM_IDS.has(p.id) ||
      isAyushPeedaPoem(p) ||
      (!SAMISHTHA_POEM_IDS.has(p.id) && !isLoveRelatedPoem(p))
  );
}
