import React, { useEffect, useState } from 'react';
import { Feather } from 'lucide-react';

interface SceneryStageProps {
  sceneryUrl: string;
  scenerySvg?: string;
  sceneryCaption: string;
  title: string;
  className?: string;
  variant?: 'card' | 'immersive' | 'preview';
  preferSvg?: boolean;
}

export const SceneryStage: React.FC<SceneryStageProps> = ({
  sceneryUrl,
  scenerySvg,
  sceneryCaption,
  title,
  className = '',
  variant = 'card',
  preferSvg = false,
}) => {
  const [imgFailed, setImgFailed] = useState(false);

  const svgDataUri =
    scenerySvg && scenerySvg.trim().startsWith('<svg')
      ? `data:image/svg+xml;charset=utf-8,${encodeURIComponent(scenerySvg)}`
      : null;

  const activeSrc = preferSvg && svgDataUri ? svgDataUri : sceneryUrl || svgDataUri;

  useEffect(() => {
    setImgFailed(false);
  }, [activeSrc]);

  return (
    <div className={`relative overflow-hidden bg-[#E9E0D0] ${className}`}>
      {activeSrc && !imgFailed ? (
        <img
          src={activeSrc}
          alt={`${title} — ${sceneryCaption}`}
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="w-full h-full object-cover object-center transition-transform duration-700 ease-editorial"
        />
      ) : (
        <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center bg-gradient-to-br from-[#EFE7D8] via-[#E5D8C3] to-[#D6C5AB] text-[#57534E]">
          <Feather className="w-6 h-6 mb-2 text-[#9A3412] opacity-75" aria-hidden="true" />
          <p className="text-xs font-ui-hi max-w-xs leading-relaxed">{sceneryCaption || title}</p>
        </div>
      )}

      {variant === 'card' && (
        <div
          className="absolute inset-0 pointer-events-none bg-gradient-to-t from-[#1C1917]/65 via-[#1C1917]/15 to-transparent"
          aria-hidden="true"
        />
      )}

      {variant === 'immersive' && (
        <div
          className="absolute inset-0 pointer-events-none bg-gradient-to-b from-[#1C1917]/35 via-[#1C1917]/20 to-[#1C1917]/60"
          aria-hidden="true"
        />
      )}
    </div>
  );
};
