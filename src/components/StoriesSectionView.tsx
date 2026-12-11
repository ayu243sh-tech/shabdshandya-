import React, { useMemo, useState } from 'react';
import { ArrowRight, BookOpenText, Feather, Lock } from 'lucide-react';
import { ALL_STORY_GENRES, HindiStory, StoryGenre } from '../types/poetry';
import { SceneryStage } from './SceneryStage';

interface StoriesSectionViewProps {
  stories: HindiStory[];
  onOpenStory: (story: HindiStory) => void;
  onStartComposeStory: () => void;
  onLockStories?: () => void;
}

export const StoriesSectionView: React.FC<StoriesSectionViewProps> = ({
  stories,
  onOpenStory,
  onStartComposeStory,
  onLockStories,
}) => {
  const [genreFilter, setGenreFilter] = useState<'सभी' | StoryGenre>('सभी');

  const filteredStories = useMemo(() => {
    if (genreFilter === 'सभी') return stories;
    return stories.filter((s) => s.genre === genreFilter);
  }, [stories, genreFilter]);

  const leadStory = stories[0];

  return (
    <section className="max-w-[1320px] mx-auto px-4 sm:px-8 py-10 sm:py-12 space-y-12">
      {/* Editorial Header & Featured Illustrated Story */}
      <header className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch pb-10 border-b border-[#DDD3C2]">
        <div className="lg:col-span-6 flex flex-col justify-center space-y-5">
          <p className="text-xs font-ui-hi text-[#9A3412]">
            चित्रित हिंदी कथा संसार · दृश्य-दर-दृश्य पठन
          </p>
          <h1 className="font-display-hi text-4xl sm:text-5xl text-[#1C1917] leading-[1.2] text-balance">
            कहानियाँ जो हर मोड़ पर एक जीवंत दृश्य दिखाती हैं
          </h1>
          <p className="font-prose-hi text-lg text-[#57534E] leading-relaxed max-w-xl">
            साहित्यिक पुस्तकों की तरह, यहाँ प्रत्येक कहानी के हर भाग के साथ उस पल को दर्शाता एक विशेष दृश्य जुड़ा है—ताकि आप शब्दों के साथ-साथ उस पूरे वातावरण को भी महसूस कर सकें।
          </p>

          <div className="pt-2 flex flex-wrap items-center gap-4">
            {leadStory && (
              <button
                type="button"
                onClick={() => onOpenStory(leadStory)}
                className="inline-flex items-center gap-2 px-6 py-3 text-sm font-ui-hi font-medium bg-[#9A3412] text-[#FBF7F0] rounded-lg hover:bg-[#7C2D12] transition-colors whitespace-nowrap"
              >
                <BookOpenText className="w-4 h-4" aria-hidden="true" />
                <span>“{leadStory.title}” पढ़ें</span>
              </button>
            )}
            <button
              type="button"
              onClick={onStartComposeStory}
              className="inline-flex items-center gap-2 px-5 py-3 text-sm font-ui-hi font-medium text-[#1C1917] border border-[#DDD3C2] bg-[#F5EFE4] hover:bg-[#EFE6D6] rounded-lg transition-colors whitespace-nowrap"
            >
              <Feather className="w-4 h-4 text-[#9A3412]" aria-hidden="true" />
              <span>नई चित्रित कहानी लिखें</span>
            </button>
            {onLockStories && (
              <button
                type="button"
                onClick={onLockStories}
                className="inline-flex items-center gap-1.5 px-4 py-3 text-sm font-ui-hi font-medium text-[#9A3412] border border-[#DDD3C2] bg-[#FBF7F0] hover:bg-[#EFE6D6] rounded-lg transition-colors whitespace-nowrap"
              >
                <Lock className="w-4 h-4" aria-hidden="true" />
                <span>पृष्ठ लॉक करें</span>
              </button>
            )}
          </div>
        </div>

        {leadStory && (
          <div className="lg:col-span-6">
            <button
              type="button"
              onClick={() => onOpenStory(leadStory)}
              className="group relative w-full h-full min-h-[300px] sm:min-h-[360px] rounded-2xl overflow-hidden border border-[#DDD3C2] text-left block"
            >
              <SceneryStage
                sceneryUrl={leadStory.coverImageUrl}
                sceneryCaption={leadStory.scenes[0]?.sceneSetting || leadStory.summary}
                title={leadStory.title}
                variant="card"
                className="w-full h-full group-hover:scale-[1.02] transition-transform duration-700"
              />
              <div className="absolute bottom-0 inset-x-0 p-6 sm:p-8 text-[#FBF7F0]">
                <p className="text-xs font-ui-hi opacity-85 mb-1.5">
                  प्रमुख कथा · {leadStory.genre} · {leadStory.scenes.length} चित्रित दृश्य
                </p>
                <h2 className="font-display-hi text-2xl sm:text-3xl leading-snug mb-2">
                  {leadStory.title}
                </h2>
                <p className="font-prose-hi text-sm opacity-90 line-clamp-2 max-w-lg">
                  {leadStory.summary}
                </p>
              </div>
            </button>
          </div>
        )}
      </header>

      {/* Genre Filter Row */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-1 p-1 bg-[#EFE6D6] rounded-lg overflow-x-auto">
          {(['सभी', ...ALL_STORY_GENRES] as const).map((genre) => (
            <button
              key={genre}
              type="button"
              onClick={() => setGenreFilter(genre)}
              className={`px-3.5 py-1.5 text-xs font-ui-hi font-medium rounded-md transition-colors whitespace-nowrap ${
                genreFilter === genre
                  ? 'bg-[#FBF7F0] text-[#1C1917] shadow-sm'
                  : 'text-[#57534E] hover:text-[#1C1917]'
              }`}
            >
              {genre}
            </button>
          ))}
        </div>

        <span className="text-xs font-ui-hi text-[#78716C] tabular-nums">
          {filteredStories.length} कहानियाँ
        </span>
      </div>

      {/* Stories Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {filteredStories.map((story) => (
          <article
            key={story.id}
            className="group bg-[#F5EFE4] border border-[#DDD3C2] rounded-2xl overflow-hidden flex flex-col justify-between transition-colors hover:border-[#C7B8A1]"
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
                <div className="absolute bottom-3 left-4 right-4 text-[#FBF7F0] flex items-center justify-between text-xs font-ui-hi">
                  <span>{story.scenes.length} चित्रित दृश्य</span>
                  <span>{story.statusText}</span>
                </div>
              </button>

              <div className="p-6 sm:p-7">
                <div className="flex items-center gap-2 text-xs font-ui-hi text-[#78716C] mb-2">
                  <span>{story.genre}</span>
                  <span aria-hidden="true">·</span>
                  <span>{story.moods.join(' / ')}</span>
                </div>

                <button
                  type="button"
                  onClick={() => onOpenStory(story)}
                  className="text-left block w-full"
                >
                  <h3 className="font-display-hi text-2xl sm:text-3xl text-[#1C1917] group-hover:text-[#9A3412] transition-colors leading-snug">
                    {story.title}
                  </h3>
                </button>

                <p className="font-prose-hi text-sm text-[#9A3412] mt-1 mb-3">
                  {story.authorName}
                </p>

                <p className="font-prose-hi text-base text-[#57534E] leading-relaxed line-clamp-3">
                  {story.summary}
                </p>

                {/* Miniature scene strip preview */}
                <div className="mt-5 pt-4 border-t border-[#DDD3C2]">
                  <p className="text-xs font-ui-hi text-[#78716C] mb-2.5">प्रमुख दृश्य अध्याय</p>
                  <div className="grid grid-cols-4 sm:grid-cols-7 gap-2">
                    {story.scenes.slice(0, 7).map((sc) => (
                      <div
                        key={sc.sceneNumber}
                        title={sc.sceneTitle}
                        className="aspect-[16/10] rounded-md overflow-hidden border border-[#DDD3C2]"
                      >
                        <SceneryStage
                          sceneryUrl={sc.sceneImageUrl}
                          scenerySvg={sc.sceneSvg}
                          sceneryCaption={sc.sceneTitle}
                          title={sc.sceneTitle}
                          variant="preview"
                          preferSvg={Boolean(!sc.sceneImageUrl && sc.sceneSvg)}
                          className="w-full h-full"
                        />
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            <div className="px-6 sm:px-7 py-4 border-t border-[#DDD3C2] flex items-center justify-between text-xs font-ui-hi">
              <button
                type="button"
                onClick={() => onOpenStory(story)}
                className="inline-flex items-center gap-1.5 font-medium text-[#9A3412] hover:underline"
              >
                <span>सचित्र कहानी पढ़ें</span>
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
              <span className="text-[#78716C]">{story.statusText}</span>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
};
