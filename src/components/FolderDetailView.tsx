import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  BookOpenText,
  Feather,
  FolderHeart,
  FolderOpen,
  Lock,
  Sprout,
} from 'lucide-react';
import { HindiStory, Poem } from '../types/poetry';
import { GAON_SERIES_CHAPTERS } from '../data/gaonSeriesPoems';
import {
  SCHOOL_SERIES_CHAPTERS,
  SeriesChapterMeta,
} from '../data/schoolSeriesPoems';
import { SANGAM_SERIES_CHAPTERS } from '../data/sangamSeriesPoems';
import { GHAT_SERIES_CHAPTERS } from '../data/ghatSeriesPoems';
import {
  getAyushFolderPoems,
  getMauryaFolderPoems,
  getSamishthaFolderPoems,
  isFounderNameMatch,
} from '../utils/archiveAccess';
import { ApnaGaonMap } from './ApnaGaonMap';
import { SceneryStage } from './SceneryStage';
import { SamishthaFolderView } from './SamishthaFolderView';
import { AyushFolderView } from './AyushFolderView';

export type FolderId =
  | 'founder'
  | 'samishtha'
  | 'ayush'
  | 'gaon'
  | 'school'
  | 'sangam'
  | 'ghat';

interface FolderDetailViewProps {
  folderId: FolderId;
  poems: Poem[];
  stories: HindiStory[];
  isFounderUnlocked?: boolean;
  isAyushUnlocked?: boolean;
  onLockFounder?: () => void;
  onLockAyush?: () => void;
  onOpenSubFolder?: (subFolderId: 'samishtha' | 'ayush') => void;
  onBackToFounder?: () => void;
  onOpenPoem: (poem: Poem) => void;
  onOpenStory: (story: HindiStory) => void;
  onBack: () => void;
}

const FOUNDER_STORY_IDS = new Set([
  'story-dhai-aksar-pyaar-ke',
  'story-dhai-aksar-pyaar-ke-part-2',
  'story-bas-ek-bar-tumse-kehna-hai',
]);

const FOLDER_HEADERS: Record<
  Exclude<FolderId, 'samishtha' | 'ayush'>,
  { subtitle: string; title: string; sectionTitle: string }
> = {
  founder: {
    subtitle: 'सुरक्षित निजी संकलन · मौर्या साहब की कविताएँ, प्रेम-काव्य व कहानियाँ',
    title: 'मौर्या साहब — निजी संकलन',
    sectionTitle: 'मौर्या साहब एवं प्रेम-संबंधी कविताएँ',
  },
  gaon: {
    subtitle: 'सुल्तानपुर से प्रयागराज अंचल · अवधी-हिंदी ग्राम्य काव्य शृंखला व नक़्शा',
    title: 'अवध गँवई शृंखला — अपना गाँव',
    sectionTitle: 'अपना गाँव — मानचित्र व अध्याय 01 से 10',
  },
  school: {
    subtitle: 'यूपी के कस्बों-शहरों का बचपन (2000–2019) · आधुनिक हिंदी काव्य शृंखला',
    title: 'स्कूल और बचपन — साइकिल, पेप्सी व आख़िरी बेंच',
    sectionTitle: 'अध्याय 01 से 10 तक — स्कूल के दिन',
  },
  sangam: {
    subtitle: 'प्रयागराज, लखनऊ व काशी के दिन · ट्रेन का सफ़र, लॉज व कुल्हड़ की चाय',
    title: 'संगम, हॉस्टल और शहर का सफ़र',
    sectionTitle: 'अध्याय 01 से 10 तक — सफ़र और छात्र जीवन',
  },
  ghat: {
    subtitle: 'गंगा व सरयू के पावन तट · संध्या आरती, भक्ति व आत्मिक शांति',
    title: 'पवित्र घाट और सुकून — गंगा-सरयू किनारे अध्यात्म',
    sectionTitle: 'अध्याय 01 से 08 तक — घाट पर आध्यात्मिक ठहराव',
  },
};

export const FolderDetailView: React.FC<FolderDetailViewProps> = ({
  folderId,
  poems,
  stories,
  isFounderUnlocked = true,
  isAyushUnlocked = false,
  onLockFounder,
  onLockAyush,
  onOpenSubFolder,
  onBackToFounder,
  onOpenPoem,
  onOpenStory,
  onBack,
}) => {
  const [gaonTab, setGaonTab] = useState<'map' | 'chapters'>('map');
  const headerInfo =
    folderId === 'samishtha' || folderId === 'ayush'
      ? FOLDER_HEADERS.founder
      : FOLDER_HEADERS[folderId];

  const founderStories = useMemo(() => {
    const matched = stories.filter(
      (s) => FOUNDER_STORY_IDS.has(s.id) || isFounderNameMatch(s.authorName)
    );
    const order = [
      'story-dhai-aksar-pyaar-ke',
      'story-dhai-aksar-pyaar-ke-part-2',
      'story-bas-ek-bar-tumse-kehna-hai',
    ];
    return matched.sort((a, b) => {
      const ia = order.indexOf(a.id);
      const ib = order.indexOf(b.id);
      if (ia !== -1 && ib !== -1) return ia - ib;
      if (ia !== -1) return -1;
      if (ib !== -1) return 1;
      return (b.createdAtMs || 0) - (a.createdAtMs || 0);
    });
  }, [stories]);

  const founderPoems = useMemo(() => {
    return getMauryaFolderPoems(poems);
  }, [poems]);

  const samishthaPoems = useMemo(() => {
    return getSamishthaFolderPoems(poems);
  }, [poems]);

  const ayushPoems = useMemo(() => {
    return getAyushFolderPoems(poems);
  }, [poems]);

  const chapterItems = useMemo(() => {
    const chaptersMap: Record<
      Exclude<FolderId, 'founder' | 'samishtha' | 'ayush'>,
      SeriesChapterMeta[]
    > = {
      gaon: GAON_SERIES_CHAPTERS,
      school: SCHOOL_SERIES_CHAPTERS,
      sangam: SANGAM_SERIES_CHAPTERS,
      ghat: GHAT_SERIES_CHAPTERS,
    };
    if (folderId === 'founder' || folderId === 'samishtha' || folderId === 'ayush') {
      return [];
    }

    const byId = new Map<string, Poem>();
    for (const p of poems) {
      byId.set(p.id, p);
    }

    return chaptersMap[folderId]
      .map((meta) => ({
        meta,
        poem: byId.get(meta.poemId),
      }))
      .filter((item): item is { meta: SeriesChapterMeta; poem: Poem } =>
        Boolean(item.poem)
      );
  }, [folderId, poems]);

  if (folderId === 'samishtha' && isFounderUnlocked) {
    return (
      <SamishthaFolderView
        stories={founderStories}
        poems={samishthaPoems}
        onOpenStory={onOpenStory}
        onOpenPoem={onOpenPoem}
        onBack={onBackToFounder ?? onBack}
      />
    );
  }

  if (folderId === 'ayush' && isFounderUnlocked && isAyushUnlocked) {
    return (
      <AyushFolderView
        poems={ayushPoems}
        onOpenPoem={onOpenPoem}
        onLockAyush={onLockAyush}
        onBack={onBackToFounder ?? onBack}
      />
    );
  }

  return (
    <div className="max-w-[1320px] mx-auto px-4 sm:px-8 py-8 sm:py-10 space-y-8">
      {/* Top Return Navigation */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#F5EFE4] hover:bg-[#EFE6D6] text-[#1C1917] border border-[#D6C7B2] text-sm font-ui-hi font-medium transition-colors whitespace-nowrap shrink-0"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>मुख्य संग्रह पर लौटें</span>
        </button>

        <div className="flex items-center gap-3">
          <span className="text-xs font-ui-hi text-[#78716C] tabular-nums">
            {folderId === 'founder'
              ? `${founderStories.length} कहानियाँ · ${founderPoems.length} कविताएँ`
              : `${chapterItems.length} कविताएँ`}
          </span>

          {folderId === 'founder' && onLockFounder && (
            <button
              type="button"
              onClick={onLockFounder}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#F5EFE4] hover:bg-[#EFE6D6] text-[#9A3412] border border-[#D6C7B2] text-xs font-ui-hi font-medium transition-colors whitespace-nowrap shrink-0"
            >
              <Lock className="w-3.5 h-3.5" aria-hidden="true" />
              <span>लॉक करें</span>
            </button>
          )}
        </div>
      </div>

      {/* Dedicated Folder Header Banner */}
      <header className="bg-[#F5EFE4] border border-[#D6C7B2] rounded-2xl px-6 sm:px-10 py-7 sm:py-8 space-y-2">
        <p className="text-xs font-ui-hi text-[#9A3412]">{headerInfo.subtitle}</p>
        <h1 className="font-brush-calligraphy font-bold text-3xl sm:text-5xl text-[#1C1917] leading-tight text-balance">
          {headerInfo.title}
        </h1>
      </header>

      {/* Founder Folder Content: Subfolders (Samishtha & Ayush) + Stories + Poems */}
      {folderId === 'founder' && isFounderUnlocked && (
        <div className="space-y-10">
          {/* Dedicated Two Subfolders Inside Maurya Sahab */}
          <section aria-label="मौर्या साहब के विशेष फ़ोल्डर" className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#DDD3C2]">
              <h2 className="font-display-hi text-xl sm:text-2xl text-[#1C1917]">
                विशेष संकलन फ़ोल्डर
              </h2>
              <span className="text-xs font-ui-hi text-[#78716C]">
                प्रत्येक फ़ोल्डर अपने अलग पृष्ठ व वातावरण में खुलता है
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Samishtha Subfolder Card (Slightly Pinkish & Love Theme for Riya) */}
              <button
                type="button"
                onClick={() => onOpenSubFolder?.('samishtha')}
                className="group text-left rounded-2xl border border-[#EBCAD5] bg-gradient-to-br from-[#FDF1F4] via-[#FCEEF2] to-[#FFF8FA] p-6 sm:p-7 hover:border-[#D99BB0] transition-colors flex flex-col justify-between gap-5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9D174D]"
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="space-y-2">
                    <p className="text-xs font-ui-hi text-[#9D174D]">
                      गुलाबी प्रेम संकलन · कहानी की रिया
                    </p>
                    <h3 className="font-brush-calligraphy font-bold text-3xl sm:text-4xl text-[#50142A] group-hover:text-[#9D174D] transition-colors leading-tight">
                      Samishtha
                    </h3>
                    <p className="font-prose-hi text-sm text-[#5C2639] leading-relaxed">
                      कहानी की सादगी भरी नायिका रिया का विशेष गुलाबी कक्ष—KG के पहले वादे से 12वीं की नवरात्रि संध्या तक की यादें, कहानियाँ और प्रेम-काव्य।
                    </p>
                  </div>
                  <div className="w-12 h-12 rounded-xl bg-[#FCE7ED] border border-[#EBCAD5] flex items-center justify-center shrink-0">
                    <FolderHeart className="w-5 h-5 text-[#9D174D]" aria-hidden="true" />
                  </div>
                </div>

                <div className="pt-4 border-t border-[#EBCAD5] flex items-center justify-between gap-3 text-xs font-ui-hi">
                  <span className="text-[#7F3F57] tabular-nums">
                    {founderStories.length} कहानियाँ · {samishthaPoems.length} प्रेम कविताएँ
                  </span>
                  <span className="inline-flex items-center gap-1.5 font-medium text-[#9D174D] whitespace-nowrap">
                    <span>Samishtha खोलें</span>
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </span>
                </div>
              </button>

              {/* Ayush Subfolder Card (Password Protected with Samishtha) */}
              <button
                type="button"
                onClick={() => onOpenSubFolder?.('ayush')}
                className="group text-left rounded-2xl border border-[#383129] bg-[#1E1B18] text-[#FBF7F0] p-6 sm:p-7 hover:border-[#9A3412] transition-colors flex flex-col justify-between gap-5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F59E0B]"
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="space-y-2">
                    <p className="text-xs font-ui-hi text-[#F59E0B]">
                      {isAyushUnlocked
                        ? 'अनलॉक किया हुआ निजी कक्ष · आयुष की डायरी'
                        : 'पासवर्ड द्वारा सुरक्षित कक्ष'}
                    </p>
                    <h3 className="font-brush-calligraphy font-bold text-3xl sm:text-4xl text-[#FBF7F0] group-hover:text-[#FCD34D] transition-colors leading-tight">
                      Ayush
                    </h3>
                    <p className="font-prose-hi text-sm text-[#D6CFC2] leading-relaxed">
                      आयुष की आत्मकथात्मक नज़्में, पश्चात्ताप, अधूरी नींद, तन्हाई और क़लम से जुड़ी मर्मस्पर्शी रचनाओं का एकांत कक्ष।
                    </p>
                  </div>
                  <div className="w-12 h-12 rounded-xl bg-[#2A2520] border border-[#383129] flex items-center justify-center shrink-0">
                    {isAyushUnlocked ? (
                      <FolderOpen className="w-5 h-5 text-[#F59E0B]" aria-hidden="true" />
                    ) : (
                      <Lock className="w-5 h-5 text-[#F59E0B]" aria-hidden="true" />
                    )}
                  </div>
                </div>

                <div className="pt-4 border-t border-[#383129] flex items-center justify-between gap-3 text-xs font-ui-hi">
                  <span className="text-[#A8A29E] tabular-nums">
                    {ayushPoems.length} रचनाएँ · {isAyushUnlocked ? 'खुला हुआ' : 'पासवर्ड आवश्यक'}
                  </span>
                  <span className="inline-flex items-center gap-1.5 font-medium text-[#FCD34D] whitespace-nowrap">
                    {!isAyushUnlocked && <Lock className="w-3.5 h-3.5" aria-hidden="true" />}
                    <span>{isAyushUnlocked ? 'Ayush खोलें' : 'पासवर्ड से खोलें'}</span>
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </span>
                </div>
              </button>
            </div>
          </section>

          {founderStories.length > 0 && (
            <section className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#DDD3C2]">
                <div className="flex items-center gap-2">
                  <BookOpenText className="w-4 h-4 text-[#9A3412]" aria-hidden="true" />
                  <h2 className="font-display-hi text-xl sm:text-2xl text-[#1C1917]">
                    मौर्या साहब की कहानियाँ व काव्य-कथाएँ
                  </h2>
                </div>
                <span className="text-xs font-ui-hi text-[#78716C] tabular-nums">
                  {founderStories.length} रचनाएँ
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {founderStories.map((story) => (
                  <article
                    key={story.id}
                    className="group bg-[#F5EFE4] border border-[#DDD3C2] rounded-xl overflow-hidden flex flex-col justify-between hover:border-[#C7B8A1] transition-colors"
                  >
                    <div>
                      <button
                        type="button"
                        onClick={() => onOpenStory(story)}
                        className="relative aspect-[16/9] w-full overflow-hidden block text-left"
                      >
                        <SceneryStage
                          sceneryUrl={story.coverImageUrl}
                          scenerySvg={story.scenes[0]?.sceneSvg}
                          sceneryCaption={story.title}
                          title={story.title}
                          variant="card"
                          preferSvg={Boolean(!story.coverImageUrl && story.scenes[0]?.sceneSvg)}
                          className="w-full h-full group-hover:scale-[1.03] transition-transform duration-500"
                        />
                        <div className="absolute bottom-2.5 left-3.5 right-3.5 flex items-center justify-between text-xs font-ui-hi text-[#FBF7F0]">
                          <span className="tabular-nums">{story.scenes.length} दृश्य</span>
                          <span>{story.statusText}</span>
                        </div>
                      </button>

                      <div className="p-5">
                        <div className="flex items-center gap-2 text-xs font-ui-hi text-[#78716C] mb-1.5">
                          <span>{story.genre}</span>
                          <span aria-hidden="true">·</span>
                          <span>{story.moods.join(' / ')}</span>
                        </div>

                        <button
                          type="button"
                          onClick={() => onOpenStory(story)}
                          className="text-left block w-full"
                        >
                          <h3 className="font-display-hi text-xl text-[#1C1917] group-hover:text-[#9A3412] transition-colors leading-snug">
                            {story.title}
                          </h3>
                        </button>

                        <p className="font-prose-hi text-xs text-[#9A3412] mt-1 mb-2.5">
                          {story.authorName}
                        </p>

                        <p className="font-prose-hi text-sm text-[#57534E] leading-relaxed line-clamp-3">
                          {story.summary}
                        </p>
                      </div>
                    </div>

                    <div className="px-5 py-3 border-t border-[#DDD3C2] flex items-center justify-between text-xs font-ui-hi">
                      <button
                        type="button"
                        onClick={() => onOpenStory(story)}
                        className="inline-flex items-center gap-1.5 font-medium text-[#9A3412] hover:underline whitespace-nowrap"
                      >
                        <span>पूरी कहानी पढ़ें</span>
                        <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                      <span className="text-[#78716C]">{story.statusText}</span>
                    </div>
                  </article>
                ))}
              </div>
            </section>
          )}

          <section className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#DDD3C2]">
              <div className="flex items-center gap-2">
                <Feather className="w-4 h-4 text-[#9A3412]" aria-hidden="true" />
                <h2 className="font-display-hi text-xl sm:text-2xl text-[#1C1917]">
                  {headerInfo.sectionTitle}
                </h2>
              </div>
              <span className="text-xs font-ui-hi text-[#78716C] tabular-nums">
                {founderPoems.length} कविताएँ
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {founderPoems.map((poem) => (
                <article
                  key={poem.id}
                  className="group bg-[#F5EFE4] border border-[#DDD3C2] rounded-xl overflow-hidden flex flex-col justify-between hover:border-[#C7B8A1] transition-colors"
                >
                  <div>
                    <button
                      type="button"
                      onClick={() => onOpenPoem(poem)}
                      className="relative aspect-[16/10] w-full overflow-hidden block text-left"
                    >
                      <SceneryStage
                        sceneryUrl={poem.sceneryUrl}
                        scenerySvg={poem.scenerySvg}
                        preferSvg={Boolean(poem.scenerySvg)}
                        sceneryCaption={poem.sceneryCaption}
                        title={poem.title}
                        variant="card"
                        className="w-full h-full group-hover:scale-[1.03] transition-transform duration-500"
                      />
                    </button>
                    <div className="p-5">
                      <button
                        type="button"
                        onClick={() => onOpenPoem(poem)}
                        className="text-left block w-full"
                      >
                        <h3 className="font-display-hi text-xl text-[#1C1917] group-hover:text-[#9A3412] transition-colors leading-snug">
                          {poem.title}
                        </h3>
                      </button>
                      <p className="font-prose-hi text-xs text-[#9A3412] mt-1 mb-2">
                        {poem.poetName}
                      </p>
                      <p className="font-prose-hi text-sm text-[#57534E] leading-relaxed line-clamp-2">
                        {poem.lines.slice(0, 2).join('\n')}
                      </p>
                    </div>
                  </div>
                  <div className="px-5 py-3 border-t border-[#DDD3C2] flex items-center justify-between text-xs font-ui-hi">
                    <button
                      type="button"
                      onClick={() => onOpenPoem(poem)}
                      className="inline-flex items-center gap-1.5 font-medium text-[#9A3412] hover:underline whitespace-nowrap"
                    >
                      <span>कविता पढ़ें</span>
                      <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                    <span className="text-[#78716C] tabular-nums">{poem.lines.length} पंक्तियाँ</span>
                  </div>
                </article>
              ))}
            </div>
          </section>
        </div>
      )}

      {/* Series Folder Content (Gaon / School / Sangam / Ghat) */}
      {folderId !== 'founder' && (
        <section className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#DDD3C2]">
            <div className="flex items-center gap-2">
              {folderId === 'gaon' ? (
                <Sprout className="w-4 h-4 text-[#9A3412]" aria-hidden="true" />
              ) : (
                <BookOpen className="w-4 h-4 text-[#9A3412]" aria-hidden="true" />
              )}
              <h2 className="font-display-hi text-xl sm:text-2xl text-[#1C1917]">
                {headerInfo.sectionTitle}
              </h2>
            </div>

            {folderId === 'gaon' ? (
              <div className="flex items-center gap-1 p-1 bg-[#EFE6D6] rounded-lg">
                <button
                  type="button"
                  onClick={() => setGaonTab('map')}
                  className={`px-3 py-1.5 text-xs font-ui-hi font-medium rounded-md transition-colors whitespace-nowrap ${
                    gaonTab === 'map'
                      ? 'bg-[#FBF7F0] text-[#1C1917] shadow-sm'
                      : 'text-[#57534E] hover:text-[#1C1917]'
                  }`}
                >
                  गाँव का नक़्शा
                </button>
                <button
                  type="button"
                  onClick={() => setGaonTab('chapters')}
                  className={`px-3 py-1.5 text-xs font-ui-hi font-medium rounded-md transition-colors whitespace-nowrap ${
                    gaonTab === 'chapters'
                      ? 'bg-[#FBF7F0] text-[#1C1917] shadow-sm'
                      : 'text-[#57534E] hover:text-[#1C1917]'
                  }`}
                >
                  सभी 10 अध्याय
                </button>
              </div>
            ) : (
              <span className="text-xs font-ui-hi text-[#78716C] tabular-nums">
                {chapterItems.length} रचनाएँ
              </span>
            )}
          </div>

          {folderId === 'gaon' && gaonTab === 'map' ? (
            <ApnaGaonMap
              poems={chapterItems.map((item) => item.poem)}
              onOpenPoem={onOpenPoem}
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {chapterItems.map(({ meta, poem }) => (
                <article
                  key={poem.id}
                  className="group bg-[#F5EFE4] border border-[#DDD3C2] rounded-xl overflow-hidden flex flex-col justify-between hover:border-[#C7B8A1] transition-colors"
                >
                  <div>
                    <button
                      type="button"
                      onClick={() => onOpenPoem(poem)}
                      className="relative aspect-[16/10] w-full overflow-hidden block text-left"
                    >
                      <SceneryStage
                        sceneryUrl={poem.sceneryUrl}
                        scenerySvg={poem.scenerySvg}
                        preferSvg={Boolean(poem.scenerySvg)}
                        sceneryCaption={poem.sceneryCaption}
                        title={poem.title}
                        variant="card"
                        className="w-full h-full group-hover:scale-[1.03] transition-transform duration-500"
                      />
                    </button>

                    <div className="p-5">
                      <div className="flex flex-wrap items-center gap-2 text-xs font-ui-hi text-[#78716C] mb-1.5">
                        <span className="tabular-nums font-medium text-[#9A3412]">
                          अध्याय {meta.chapterNumber}
                        </span>
                        {poem.moods.length > 0 && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>{poem.moods.join(' / ')}</span>
                          </>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => onOpenPoem(poem)}
                        className="text-left block w-full"
                      >
                        <h3 className="font-display-hi text-xl text-[#1C1917] group-hover:text-[#9A3412] transition-colors leading-snug text-balance">
                          {poem.title}
                        </h3>
                      </button>

                      <p className="font-ui-hi text-xs text-[#78716C] mt-1 mb-2.5">
                        {meta.themeLabel}
                      </p>

                      <p className="font-prose-hi text-sm text-[#57534E] leading-relaxed line-clamp-2">
                        {poem.lines.slice(0, 2).join('\n')}
                      </p>
                    </div>
                  </div>

                  <div className="px-5 py-3 border-t border-[#DDD3C2] flex items-center justify-between text-xs font-ui-hi">
                    <button
                      type="button"
                      onClick={() => onOpenPoem(poem)}
                      className="inline-flex items-center gap-1.5 font-medium text-[#9A3412] hover:underline whitespace-nowrap"
                    >
                      <span>
                        {folderId === 'gaon'
                          ? 'कविता व हिंदी अर्थ पढ़ें'
                          : 'पूरी कविता पढ़ें'}
                      </span>
                      <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                    <span className="text-[#78716C] tabular-nums">{poem.lines.length} पंक्तियाँ</span>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
};
