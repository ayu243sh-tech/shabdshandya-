import { CURATED_STORIES } from './curatedStories';
import { CURATED_POEMS } from './curatedPoems';

import bookCoverUrl from '../assets/images/dhai_akshar_cover_white_diverge_1797823536806.jpg';
import poemFirMileUrl from '../assets/images/poem_fir_mile_strangers_1797789513933.jpg';
import scribbleDayUrl from '../assets/images/book_scribble_day_1797789512922.jpg';
import dec31EndingUrl from '../assets/images/book_dec_31_ending_1797789513122.jpg';
import bluePenLetterUrl from '../assets/images/book_blue_pen_letter_1797789513329.jpg';

import driedRoseUrl from '../assets/images/dried_pressed_rose_1797180649507.jpg';
import agedLettersRoseUrl from '../assets/images/scenery_aged_letters_rose_1796575879306.jpg';
import vintageMirrorDiyaUrl from '../assets/images/scenery_vintage_mirror_diya_1796575878278.jpg';
import winterFogBenchUrl from '../assets/images/scenery_winter_fog_bench_1796575907749.jpg';
import schoolLastBenchUrl from '../assets/images/school_last_bench_1796998371240.jpg';
import schoolStationeryUrl from '../assets/images/school_stationery_desk_1796998374257.jpg';
import schoolFarewellShirtUrl from '../assets/images/school_farewell_shirt_1796998988854.jpg';
import samishthaKeepsakeUrl from '../assets/images/samishtha_riya_keepsake_1797167374820.jpg';
import apologyCloseUrl from '../assets/images/riya_ashish_school_apology_close_1797226003633.jpg';
import monsoonCourtyardUrl from '../assets/images/scenery_monsoon_courtyard_1796484368416.jpg';
import studyLampUrl from '../assets/images/scenery_study_lamp_1796558922823.jpg';
import starlitTerraceUrl from '../assets/images/scenery_starlit_terrace_1796558920917.jpg';
import solitudeDuskUrl from '../assets/images/scenery_solitude_dusk_1796558920336.jpg';
import candlelitMushairaUrl from '../assets/images/scenery_candlelit_mushaira_1796484369254.jpg';
import jasmineNightUrl from '../assets/images/scenery_jasmine_night_1796575936194.jpg';
import lanternAlleyUrl from '../assets/images/scenery_lantern_alley_1796575907608.jpg';
import mistyCrossroadsUrl from '../assets/images/scenery_misty_crossroads_1796575877291.jpg';
import sunsetBirdsUrl from '../assets/images/scenery_sunset_birds_sky_1796575878774.jpg';
import p1SilentGlancesUrl from '../assets/images/poem_p1_silent_glances_1796745113105.jpg';
import p2UnsentLetterUrl from '../assets/images/poem_p2_unsent_letter_answer_1796745112076.jpg';
import p3LastMonthsUrl from '../assets/images/poem_p3_last_school_months_1796745115814.jpg';
import p4DivergingPathsUrl from '../assets/images/poem_p4_diverging_twilight_paths_1796745114928.jpg';
import p5ClosedDiaryUrl from '../assets/images/poem_p5_closed_diary_moonlight_1796745115331.jpg';

import sceneKgUrl from '../assets/images/story_mem_kg_indian_1796544640120.jpg';
import sceneCorridorUrl from '../assets/images/story_mem_s2_corridor_1796545609714.jpg';
import sceneSectionsUrl from '../assets/images/story_mem_s3_sections_1796545609987.jpg';
import sceneLakshmibaiUrl from '../assets/images/story_mem_annual_lakshmibai_1796633660925.jpg';
import sceneTeachersDayUrl from '../assets/images/story_mem_s4_teachers_day_1796545611237.jpg';
import sceneFarewellUrl from '../assets/images/story_mem_s5_farewell_1796545611805.jpg';
import sceneAugustBlockUrl from '../assets/images/story_mem_s6_august_block_1796545612667.jpg';
import sceneReturnGlancesUrl from '../assets/images/story_mem_s7_return_glances_1796545613176.jpg';
import scenePenGroundUrl from '../assets/images/story_p2_s1_pen_ground_1796661194600.jpg';
import sceneExamResultUrl from '../assets/images/story_p2_s2_exam_result_1796661194831.jpg';
import sceneCopyReturnUrl from '../assets/images/story_p2_s3_copy_return_1796661195726.jpg';
import sceneNavratriDuskUrl from '../assets/images/story_p2_s4_navratri_dusk_1796661194964.jpg';

export const DHAI_AKSHAR_COVER_URL = bookCoverUrl;
export const DHAI_AKSHAR_DRIED_ROSE_URL = driedRoseUrl;

export type ImagePlacement = 'right' | 'left' | 'center' | 'bottom' | 'top';

export type BookPageKind =
  | 'title'
  | 'dedication'
  | 'toc'
  | 'part-opener'
  | 'story'
  | 'epilogue-plate'
  | 'closing-poem'
  | 'back-leaf';

export interface BookTocEntry {
  part: 1 | 2;
  chapterLabel: string;
  title: string;
  pageNumber: number; // 1-indexed
}

export interface BookPage {
  pageNumber: number; // 1-indexed
  kind: BookPageKind;
  partLabel?: string;
  chapterLabel?: string;
  chapterTitle?: string;
  sceneSetting?: string;
  isChapterStart?: boolean;
  paragraphs?: string[];
  imageUrl?: string;
  imageCaption?: string;
  imagePlacement?: ImagePlacement;
  poemTitle?: string;
  poemAuthor?: string;
  poemLines?: string[];
  tocEntries?: BookTocEntry[];
}

const SCENE_GALLERY_MAP: Record<string, string[]> = {
  // Part 1
  '1-1': [sceneKgUrl, schoolLastBenchUrl, driedRoseUrl],
  '1-2': [sceneCorridorUrl, p1SilentGlancesUrl, samishthaKeepsakeUrl, schoolStationeryUrl, sunsetBirdsUrl],
  '1-3': [sceneSectionsUrl, p4DivergingPathsUrl, winterFogBenchUrl],
  '1-4': [sceneLakshmibaiUrl, candlelitMushairaUrl, vintageMirrorDiyaUrl, agedLettersRoseUrl, jasmineNightUrl],
  '1-5': [sceneTeachersDayUrl, schoolStationeryUrl, lanternAlleyUrl, p3LastMonthsUrl, studyLampUrl],
  '1-6': [sceneFarewellUrl, schoolFarewellShirtUrl, starlitTerraceUrl],
  '1-7': [sceneAugustBlockUrl, monsoonCourtyardUrl, p2UnsentLetterUrl, agedLettersRoseUrl],
  '1-8': [sceneReturnGlancesUrl, p1SilentGlancesUrl, schoolLastBenchUrl, solitudeDuskUrl, p5ClosedDiaryUrl],
  // Part 2
  '2-1': [sceneTeachersDayUrl, lanternAlleyUrl, winterFogBenchUrl],
  '2-2': [scenePenGroundUrl, bluePenLetterUrl, schoolStationeryUrl, p1SilentGlancesUrl, schoolLastBenchUrl, solitudeDuskUrl, driedRoseUrl],
  '2-3': [sceneExamResultUrl, studyLampUrl, p3LastMonthsUrl, sunsetBirdsUrl],
  '2-4': [sceneCopyReturnUrl, bluePenLetterUrl, scribbleDayUrl, schoolLastBenchUrl, samishthaKeepsakeUrl],
  '2-5': [sceneNavratriDuskUrl, lanternAlleyUrl, jasmineNightUrl, candlelitMushairaUrl, starlitTerraceUrl],
  '2-6': [mistyCrossroadsUrl, p4DivergingPathsUrl, apologyCloseUrl, p5ClosedDiaryUrl],
};

const PLACEMENT_ROTATION: ImagePlacement[] = [
  'top',
  'right',
  'bottom',
  'left',
  'center',
];

function splitParagraphIntoSentences(paragraph: string): string[] {
  const cleaned = paragraph.trim();
  if (!cleaned) return [];
  const raw = cleaned.match(/[^।?!…]+(?:[।?!…]+["”’']*)?/g);
  if (!raw) return [cleaned];
  return raw.map((s) => s.trim()).filter(Boolean);
}

interface Chunk {
  paragraphs: string[];
  placement: ImagePlacement;
}

function paginateSceneText(
  narrative: string,
  targetWordCountForImage: number,
  targetWordCountForFloat: number,
  startPlacementIdx: number
): Chunk[] {
  const rawParagraphs = narrative
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);

  const units: Array<{ text: string; isParagraphStart: boolean }> = [];
  for (const para of rawParagraphs) {
    const sentences = splitParagraphIntoSentences(para);
    sentences.forEach((sentence, sIdx) => {
      units.push({
        text: sentence,
        isParagraphStart: sIdx === 0,
      });
    });
  }

  const chunks: Chunk[] = [];
  let currentParas: string[] = [];
  let currentWords = 0;
  let placementIdx = startPlacementIdx;

  const getBudget = (idx: number) => {
    const placement = PLACEMENT_ROTATION[idx % PLACEMENT_ROTATION.length];
    return placement === 'right' || placement === 'left'
      ? targetWordCountForFloat
      : targetWordCountForImage;
  };

  for (let i = 0; i < units.length; i++) {
    const unit = units[i];
    const unitWords = unit.text.split(/\s+/).filter(Boolean).length;
    const budget = getBudget(placementIdx);

    if (currentWords > 0 && currentWords + unitWords > budget) {
      chunks.push({
        paragraphs: currentParas,
        placement: PLACEMENT_ROTATION[placementIdx % PLACEMENT_ROTATION.length],
      });
      placementIdx += 1;
      currentParas = [unit.text];
      currentWords = unitWords;
    } else {
      if (currentParas.length === 0 || unit.isParagraphStart) {
        currentParas.push(unit.text);
      } else {
        currentParas[currentParas.length - 1] += ' ' + unit.text;
      }
      currentWords += unitWords;
    }
  }

  if (currentParas.length > 0) {
    chunks.push({
      paragraphs: currentParas,
      placement: PLACEMENT_ROTATION[placementIdx % PLACEMENT_ROTATION.length],
    });
  }

  return chunks;
}

export function buildDhaiAksharBookPages(): {
  pages: BookPage[];
  toc: BookTocEntry[];
} {
  const part1 = CURATED_STORIES.find((s) => s.id === 'story-dhai-aksar-pyaar-ke');
  const part2 = CURATED_STORIES.find((s) => s.id === 'story-dhai-aksar-pyaar-ke-part-2');
  const closingPoem = CURATED_POEMS.find((p) => p.id === 'ek-ladka-fir-mile-toh-kaise-milenge');

  const pages: BookPage[] = [];
  const toc: BookTocEntry[] = [];

  // 1. Title Page
  pages.push({
    pageNumber: 1,
    kind: 'title',
    chapterTitle: 'Dhai Akshar Pyaar Ke',
    partLabel: 'आशीष और रिया की अनकही दास्तान',
    imageUrl: driedRoseUrl,
  });

  // 2. Dedication & Epigraph
  pages.push({
    pageNumber: 2,
    kind: 'dedication',
    chapterTitle: 'समर्पण',
    paragraphs: [
      'उन सभी अनकही बातों के नाम, जो लबों तक आकर चुप हो गईं।',
      'उस नीले पेन, उस अक्टूबर की शाम और उन अधूरे पन्नों के नाम—जहाँ कोई शोर नहीं था, बस एक ख़ामोश अपनापन हमेशा के लिए ठहर गया।',
    ],
    imageUrl: agedLettersRoseUrl,
    imageCaption: 'पुरानी यादों और अधूरे ख़तों के बीच सहेजा एक सूखा गुलाब',
  });

  // 3. Placeholder Table of Contents (filled after pagination)
  const tocPageIndex = pages.length;
  pages.push({
    pageNumber: 3,
    kind: 'toc',
    chapterTitle: 'विषय-सूची',
    tocEntries: [],
  });

  // 4. Part 1 Opening Plate
  pages.push({
    pageNumber: pages.length + 1,
    kind: 'part-opener',
    partLabel: 'भाग १',
    chapterTitle: 'अनकहा सिलसिला',
    sceneSetting: 'KG क्लास के पहले वादे से 12वीं के अगस्त तक',
    imageUrl: samishthaKeepsakeUrl,
    imageCaption: 'बचपन से जवानी तक फैली एक शांत, पाक दास्तान',
  });

  let globalPlacementCounter = 0;

  if (part1) {
    part1.scenes.forEach((scene, sIdx) => {
      const chapterLabel = `अध्याय ${scene.sceneNumber}`;
      const startPageNum = pages.length + 1;
      toc.push({
        part: 1,
        chapterLabel,
        title: scene.sceneTitle,
        pageNumber: startPageNum,
      });

      const chunks = paginateSceneText(
        scene.narrative,
        96,
        115,
        globalPlacementCounter
      );
      globalPlacementCounter += chunks.length;

      const gallery = SCENE_GALLERY_MAP[`1-${scene.sceneNumber}`] ?? [scene.sceneImageUrl];

      chunks.forEach((chunk, cIdx) => {
        const imageUrl = gallery[cIdx % gallery.length] ?? scene.sceneImageUrl;
        pages.push({
          pageNumber: pages.length + 1,
          kind: 'story',
          partLabel: 'भाग १ · ढाई अक्षर प्यार के',
          chapterLabel,
          chapterTitle: cIdx === 0 ? scene.sceneTitle : undefined,
          sceneSetting: cIdx === 0 ? scene.sceneSetting : undefined,
          isChapterStart: cIdx === 0,
          paragraphs: chunk.paragraphs,
          imageUrl,
          imageCaption: cIdx === 0 ? scene.sceneSetting : undefined,
          imagePlacement: cIdx === 0 ? (sIdx % 2 === 0 ? 'top' : 'right') : chunk.placement,
        });
      });
    });
  }

  // Part 2 Opening Plate
  pages.push({
    pageNumber: pages.length + 1,
    kind: 'part-opener',
    partLabel: 'भाग २',
    chapterTitle: 'नीले पेन से मौन विराम तक',
    sceneSetting: '5 सितंबर से नवरात्रि की संध्या और मौन समापन तक',
    imageUrl: bluePenLetterUrl,
    imageCaption: 'बेंच पर छूटा नीला पेन और फिर कभी न भेजा गया ख़त',
  });

  if (part2) {
    part2.scenes.forEach((scene, sIdx) => {
      const chapterLabel = `अध्याय ${scene.sceneNumber}`;
      const startPageNum = pages.length + 1;
      toc.push({
        part: 2,
        chapterLabel,
        title: scene.sceneTitle,
        pageNumber: startPageNum,
      });

      const chunks = paginateSceneText(
        scene.narrative,
        96,
        115,
        globalPlacementCounter
      );
      globalPlacementCounter += chunks.length;

      const gallery = SCENE_GALLERY_MAP[`2-${scene.sceneNumber}`] ?? [scene.sceneImageUrl];

      chunks.forEach((chunk, cIdx) => {
        const imageUrl = gallery[cIdx % gallery.length] ?? scene.sceneImageUrl;
        pages.push({
          pageNumber: pages.length + 1,
          kind: 'story',
          partLabel: 'भाग २ · ढाई अक्षर प्यार के',
          chapterLabel,
          chapterTitle: cIdx === 0 ? scene.sceneTitle : undefined,
          sceneSetting: cIdx === 0 ? scene.sceneSetting : undefined,
          isChapterStart: cIdx === 0,
          paragraphs: chunk.paragraphs,
          imageUrl,
          imageCaption: cIdx === 0 ? scene.sceneSetting : undefined,
          imagePlacement: cIdx === 0 ? (sIdx % 2 === 0 ? 'center' : 'left') : chunk.placement,
        });
      });
    });
  }

  // Epilogue Plate: 31 December Midnight
  const epiloguePageNum = pages.length + 1;
  toc.push({
    part: 2,
    chapterLabel: 'अंतिम संध्या',
    title: '31 दिसंबर की रात',
    pageNumber: epiloguePageNum,
  });
  pages.push({
    pageNumber: epiloguePageNum,
    kind: 'epilogue-plate',
    partLabel: 'अंतिम पन्ना',
    chapterTitle: '31 दिसंबर की रात',
    sceneSetting: 'नए साल से ठीक पहले एक ख़ामोश अलविदा',
    paragraphs: [
      'साल ढल रहा था और बाहर दूर कहीं नए साल की रोशनियाँ जगमगा रही थीं—पर खिड़की की चौखट पर रखी डायरी अब बंद हो चुकी थी।',
      'मोमबत्ती की लौ धीरे-धीरे शांत हुई, सूखे गुलाब के किनारों पर हल्की-सी याद बची रही और आशीष ने चुपचाप मान लिया—कुछ कहानियाँ कभी वापस शुरू नहीं होतीं।',
    ],
    imageUrl: dec31EndingUrl,
    imageCaption: '31 दिसंबर की आधी रात — बंद डायरी, ठंडी चाय और बुझती लौ',
  });

  // Closing Poem Page
  if (closingPoem) {
    const poemPageNum = pages.length + 1;
    toc.push({
      part: 2,
      chapterLabel: 'समापन कविता',
      title: closingPoem.title,
      pageNumber: poemPageNum,
    });
    pages.push({
      pageNumber: poemPageNum,
      kind: 'closing-poem',
      partLabel: 'समापन काव्य',
      poemTitle: closingPoem.title,
      poemAuthor: closingPoem.poetName,
      poemLines: closingPoem.lines,
      imageUrl: poemFirMileUrl,
      imageCaption: 'जनवरी की धुँध में अजनबी से गुज़रते दो चेहरे',
    });
  }

  // Back Leaf
  pages.push({
    pageNumber: pages.length + 1,
    kind: 'back-leaf',
    chapterTitle: '— समाप्त',
    paragraphs: [
      'हर कहानी काग़ज़ पर पूरी नहीं होती—कुछ बस दिल की किसी पुरानी डायरी में हमेशा के लिए ज़िंदा रहती हैं।',
    ],
    imageUrl: driedRoseUrl,
  });

  // Populate TOC page now that all page numbers are finalized
  pages[tocPageIndex] = {
    ...pages[tocPageIndex],
    tocEntries: toc,
  };

  return { pages, toc };
}

export const DHAI_AKSHAR_BOOK = buildDhaiAksharBookPages();
