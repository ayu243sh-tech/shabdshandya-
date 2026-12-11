import React, { useMemo, useState } from 'react';
import { ArrowRight, Compass, MapPin } from 'lucide-react';
import { Poem } from '../types/poetry';

interface ApnaGaonMapProps {
  poems: Poem[];
  onOpenPoem: (poem: Poem) => void;
}

interface VillageLandmark {
  poemId: string;
  chapterNumber: string;
  placeName: string;
  shortHint: string;
  xPercent: number;
  yPercent: number;
  accentTone: 'terracotta' | 'forest' | 'river';
}

const VILLAGE_LANDMARKS: VillageLandmark[] = [
  {
    poemId: 'maurya-chamkat-shahar-ma-ganvai-ke-mati',
    chapterNumber: '01',
    placeName: 'शहर की पक्की सड़क',
    shortHint: 'गाँव की सीमा और सोंधी माटी की याद',
    xPercent: 13,
    yPercent: 22,
    accentTone: 'terracotta',
  },
  {
    poemId: 'maurya-gaon-ke-duar',
    chapterNumber: '02',
    placeName: 'घर का दुआर',
    shortHint: 'नीम की छाँव, चारपाई व आतिथ्य',
    xPercent: 34,
    yPercent: 30,
    accentTone: 'terracotta',
  },
  {
    poemId: 'maurya-baba-ke-lathi-amma-dadi-ke-kissa',
    chapterNumber: '05',
    placeName: 'बाबा-दादी की ओसारी',
    shortHint: 'दालान में किस्से व अपनापन',
    xPercent: 23,
    yPercent: 48,
    accentTone: 'terracotta',
  },
  {
    poemId: 'maurya-garmi-ke-chutti-amwa-ke-bagiya',
    chapterNumber: '03',
    placeName: 'अमवा की बगिया',
    shortHint: 'साइकिल, कंचे और भोरहरी के आम',
    xPercent: 56,
    yPercent: 22,
    accentTone: 'forest',
  },
  {
    poemId: 'maurya-sawan-ki-kajari-jhoola-bagiya',
    chapterNumber: '07',
    placeName: 'सावन का झूला',
    shortHint: 'पेंगें, कजरी गीत व मेहँदी',
    xPercent: 72,
    yPercent: 28,
    accentTone: 'forest',
  },
  {
    poemId: 'maurya-gaon-ki-barat-chaupal-pangat',
    chapterNumber: '08',
    placeName: 'चौपाल व पंगत',
    shortHint: 'बरगद तले बारात व पत्तल-भोज',
    xPercent: 49,
    yPercent: 47,
    accentTone: 'terracotta',
  },
  {
    poemId: 'maurya-phagun-holi-ganvai-ka-mela',
    chapterNumber: '09',
    placeName: 'गँवई का मेला',
    shortHint: 'फगुआ, ढोलक व गुलाल-मिठाई',
    xPercent: 79,
    yPercent: 46,
    accentTone: 'terracotta',
  },
  {
    poemId: 'maurya-asadha-ke-badri-khet-khalihan',
    chapterNumber: '06',
    placeName: 'खेत व खलिहान',
    shortHint: 'आषाढ़ की बदरी और हरियाली मेड़',
    xPercent: 63,
    yPercent: 66,
    accentTone: 'forest',
  },
  {
    poemId: 'maurya-patang-kagaz-ki-nav-taal',
    chapterNumber: '04',
    placeName: 'गाँव का ताल',
    shortHint: 'काग़ज़ की नाव, पतंग व बचपन',
    xPercent: 34,
    yPercent: 69,
    accentTone: 'river',
  },
  {
    poemId: 'maurya-nadiya-ke-teer-sanjh-ke-sukoon',
    chapterNumber: '10',
    placeName: 'नदिया के तीर',
    shortHint: 'गोधूलि की शांति और बहता जल',
    xPercent: 52,
    yPercent: 86,
    accentTone: 'river',
  },
];

export const ApnaGaonMap: React.FC<ApnaGaonMapProps> = ({ poems, onOpenPoem }) => {
  const poemById = useMemo(() => {
    const map = new Map<string, Poem>();
    for (const poem of poems) {
      map.set(poem.id, poem);
    }
    return map;
  }, [poems]);

  const [hoveredId, setHoveredId] = useState<string>(VILLAGE_LANDMARKS[1].poemId);

  const activeLandmark = useMemo(
    () =>
      VILLAGE_LANDMARKS.find((l) => l.poemId === hoveredId) || VILLAGE_LANDMARKS[0],
    [hoveredId]
  );
  const activePoem = poemById.get(activeLandmark.poemId);

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
        <div>
          <p className="text-xs font-ui-hi text-[#9A3412]">
            अवध का मानचित्र · अपना गाँव
          </p>
          <h3 className="font-display-hi text-2xl sm:text-3xl text-[#1C1917] leading-snug">
            जिस ठिकाने पर क्लिक करें, वहीं की अवधी कविता पढ़ें
          </h3>
        </div>
        <div className="inline-flex items-center gap-1.5 text-xs font-ui-hi text-[#78716C] shrink-0">
          <Compass className="w-3.5 h-3.5 text-[#9A3412]" aria-hidden="true" />
          <span>सुल्तानपुर–प्रयागराज अंचल · 10 ठिकाने</span>
        </div>
      </div>

      {/* Interactive Hand-Illustrated Village Map */}
      <div className="relative rounded-2xl border border-[#D6C7B2] bg-[#F7EFE0] overflow-hidden">
        <div className="relative w-full aspect-[16/10] sm:aspect-[16/8.6] min-h-[340px]">
          <svg
            viewBox="0 0 960 520"
            preserveAspectRatio="xMidYMid slice"
            className="w-full h-full block select-none"
            aria-hidden="true"
          >
            <defs>
              <linearGradient id="gaon-sky" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#EFE4CF" />
                <stop offset="55%" stopColor="#F8F1E3" />
                <stop offset="100%" stopColor="#F3E8D2" />
              </linearGradient>
              <linearGradient id="gaon-river" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#BFD9D6" />
                <stop offset="50%" stopColor="#A9CDC9" />
                <stop offset="100%" stopColor="#B8D5D1" />
              </linearGradient>
            </defs>

            {/* Parchment Terrain Base */}
            <rect width="960" height="520" fill="url(#gaon-sky)" />

            {/* Subtle Topographic Map Grid */}
            <g stroke="#D9CCB6" strokeWidth="0.7" strokeDasharray="4 6" opacity="0.7">
              <line x1="0" y1="130" x2="960" y2="130" />
              <line x1="0" y1="260" x2="960" y2="260" />
              <line x1="0" y1="390" x2="960" y2="390" />
              <line x1="240" y1="0" x2="240" y2="520" />
              <line x1="480" y1="0" x2="480" y2="520" />
              <line x1="720" y1="0" x2="720" y2="520" />
            </g>

            {/* Mango Orchard Foliage Zone (Top-Right) */}
            <ellipse cx="610" cy="135" rx="195" ry="92" fill="#DCE5C8" opacity="0.78" />
            <g fill="#7A9454" opacity="0.5">
              <circle cx="515" cy="112" r="24" />
              <circle cx="560" cy="96" r="28" />
              <circle cx="622" cy="115" r="26" />
              <circle cx="684" cy="134" r="30" />
              <circle cx="732" cy="122" r="22" />
              <circle cx="582" cy="152" r="22" />
            </g>

            {/* Farmland & Mustard/Paddy Grids (Mid-Right Lower) */}
            <g opacity="0.85">
              <rect x="520" y="295" width="110" height="62" rx="6" fill="#E3E6C3" stroke="#C7CCA3" />
              <rect x="642" y="295" width="128" height="62" rx="6" fill="#EDE4B8" stroke="#D1C695" />
              <rect x="545" y="366" width="135" height="46" rx="6" fill="#D9E2BF" stroke="#B7C599" />
              <line x1="528" y1="316" x2="622" y2="316" stroke="#B7C28D" strokeWidth="1.2" />
              <line x1="528" y1="336" x2="622" y2="336" stroke="#B7C28D" strokeWidth="1.2" />
              <line x1="652" y1="318" x2="758" y2="318" stroke="#C9BD84" strokeWidth="1.2" />
              <line x1="652" y1="338" x2="758" y2="338" stroke="#C9BD84" strokeWidth="1.2" />
            </g>

            {/* Village Pond / Taal (Mid-Left Lower) */}
            <path
              d="M235 352 C275 318, 378 320, 412 356 C432 378, 405 408, 342 406 C272 404, 212 378, 235 352 Z"
              fill="#C3DCD9"
              stroke="#8EB5B1"
              strokeWidth="2"
            />
            <path
              d="M285 362 Q315 354 345 362 M310 380 Q345 374 378 380"
              stroke="#FBF7F0"
              strokeWidth="1.4"
              strokeLinecap="round"
              fill="none"
              opacity="0.7"
            />

            {/* Winding Dirt Footpaths (पगडंडी) & City Road */}
            <path
              d="M65 92 C145 110, 230 142, 326 160 C410 176, 446 218, 472 246 C530 250, 668 242, 775 236"
              stroke="#DFCBB0"
              strokeWidth="18"
              strokeLinecap="round"
              fill="none"
            />
            <path
              d="M65 92 C145 110, 230 142, 326 160 C410 176, 446 218, 472 246 C530 250, 668 242, 775 236"
              stroke="#B89B78"
              strokeWidth="2"
              strokeDasharray="6 6"
              strokeLinecap="round"
              fill="none"
            />
            {/* Branch paths to Osari, Bagiya & Fields */}
            <path
              d="M326 160 C295 196, 250 225, 224 252"
              stroke="#DFCBB0"
              strokeWidth="12"
              strokeLinecap="round"
              fill="none"
            />
            <path
              d="M472 246 C495 190, 520 146, 545 118"
              stroke="#DFCBB0"
              strokeWidth="11"
              strokeLinecap="round"
              fill="none"
            />
            <path
              d="M472 246 C520 296, 576 322, 610 342"
              stroke="#DFCBB0"
              strokeWidth="11"
              strokeLinecap="round"
              fill="none"
            />

            {/* Village Houses / Courtyard / Chaupal Silhouettes */}
            {/* House 1: Ghar ka Duar */}
            <g transform="translate(292,135)">
              <rect x="0" y="16" width="54" height="30" fill="#FBF7F0" stroke="#785B45" strokeWidth="1.6" />
              <polygon points="-6,16 27,-4 60,16" fill="#C97E5C" stroke="#785B45" strokeWidth="1.6" />
              <rect x="21" y="27" width="12" height="19" fill="#9A3412" opacity="0.85" />
            </g>
            {/* House 2: Baba-Dadi Osari */}
            <g transform="translate(192,226)">
              <rect x="0" y="14" width="48" height="26" fill="#FBF7F0" stroke="#785B45" strokeWidth="1.5" />
              <polygon points="-5,14 24,-2 53,14" fill="#D49A79" stroke="#785B45" strokeWidth="1.5" />
            </g>
            {/* Banyan Chaupal */}
            <g transform="translate(454,214)">
              <ellipse cx="22" cy="12" rx="28" ry="18" fill="#6F8C4E" opacity="0.78" />
              <rect x="18" y="22" width="8" height="16" fill="#6D4C3D" />
              <rect x="2" y="36" width="40" height="7" rx="2" fill="#D6C7B2" stroke="#785B45" strokeWidth="1.2" />
            </g>
            {/* Mela Canopy Tent */}
            <g transform="translate(744,210)">
              <polygon points="0,24 22,2 44,24" fill="#E8B89A" stroke="#9A3412" strokeWidth="1.4" />
              <line x1="22" y1="2" x2="22" y2="-6" stroke="#9A3412" strokeWidth="1.5" />
              <polygon points="22,-6 32,-3 22,0" fill="#9A3412" />
            </g>

            {/* Winding Gomti-Ganga Tributary (नदिया) along Bottom */}
            <path
              d="M0 448 C180 418, 330 472, 515 446 C695 420, 825 466, 960 434 L960 520 L0 520 Z"
              fill="url(#gaon-river)"
            />
            <path
              d="M0 448 C180 418, 330 472, 515 446 C695 420, 825 466, 960 434"
              stroke="#7AA7A3"
              strokeWidth="2.5"
              fill="none"
            />
            <path
              d="M110 478 Q170 468 230 478 M440 468 Q510 458 585 468 M740 475 Q800 465 865 475"
              stroke="#FBF7F0"
              strokeWidth="1.6"
              strokeLinecap="round"
              fill="none"
              opacity="0.7"
            />

            {/* Small Wooden Boat on River */}
            <g transform="translate(490,456)">
              <path d="M-20,0 Q0,10 20,0 L14,-4 L-14,-4 Z" fill="#785B45" />
              <line x1="4" y1="-4" x2="12" y2="-13" stroke="#574333" strokeWidth="1.6" />
            </g>

            {/* Compass Rose (Top-Left Corner) */}
            <g transform="translate(900,48)" opacity="0.75">
              <circle cx="0" cy="0" r="18" fill="#FBF7F0" stroke="#B8A995" strokeWidth="1" />
              <polygon points="0,-13 3,-2 -3,-2" fill="#9A3412" />
              <polygon points="0,13 3,2 -3,2" fill="#78716C" />
              <text x="0" y="-21" textAnchor="middle" fontSize="9" fill="#57534E">
                उ
              </text>
            </g>
          </svg>

          {/* Interactive Clickable Landmarks Overlay */}
          {VILLAGE_LANDMARKS.map((spot) => {
            const poem = poemById.get(spot.poemId);
            if (!poem) return null;
            const isSelected = activeLandmark.poemId === spot.poemId;
            const badgeBg =
              spot.accentTone === 'river'
                ? 'bg-[#0F766E] text-[#FBF7F0]'
                : spot.accentTone === 'forest'
                ? 'bg-[#3F6212] text-[#FBF7F0]'
                : 'bg-[#9A3412] text-[#FBF7F0]';

            return (
              <button
                key={spot.poemId}
                type="button"
                onClick={() => onOpenPoem(poem)}
                onMouseEnter={() => setHoveredId(spot.poemId)}
                onFocus={() => setHoveredId(spot.poemId)}
                style={{ left: `${spot.xPercent}%`, top: `${spot.yPercent}%` }}
                aria-label={`अध्याय ${spot.chapterNumber}: ${spot.placeName} — ${poem.title} पढ़ें`}
                className={`-translate-x-1/2 -translate-y-1/2 absolute group z-10 flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-left transition-transform duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A3412] ${
                  isSelected
                    ? 'bg-[#FBF7F0] border-[#9A3412] shadow-md scale-[1.04] z-20'
                    : 'bg-[#FBF7F0]/95 border-[#CBBBA3] hover:border-[#9A3412] hover:scale-[1.04]'
                }`}
              >
                <span
                  className={`w-5 h-5 rounded-md flex items-center justify-center text-[10px] font-ui-hi font-semibold tabular-nums shrink-0 ${badgeBg}`}
                >
                  {spot.chapterNumber}
                </span>
                <span className="text-[11px] sm:text-xs font-ui-hi font-medium text-[#1C1917] group-hover:text-[#9A3412] whitespace-nowrap">
                  {spot.placeName}
                </span>
              </button>
            );
          })}
        </div>

        {/* Active Landmark Preview Footer */}
        {activePoem && (
          <div className="border-t border-[#D6C7B2] bg-[#FBF7F0] px-5 sm:px-6 py-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2 text-xs font-ui-hi text-[#78716C]">
                <MapPin className="w-3.5 h-3.5 text-[#9A3412]" aria-hidden="true" />
                <span className="font-medium text-[#9A3412] tabular-nums">
                  अध्याय {activeLandmark.chapterNumber} · {activeLandmark.placeName}
                </span>
                <span aria-hidden="true">·</span>
                <span>{activeLandmark.shortHint}</span>
              </div>
              <p className="font-display-hi text-xl text-[#1C1917] leading-snug">
                {activePoem.title}
              </p>
              <p className="font-prose-hi text-sm text-[#57534E] line-clamp-1">
                “{activePoem.lines[0]}”
              </p>
            </div>

            <button
              type="button"
              onClick={() => onOpenPoem(activePoem)}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#9A3412] text-[#FBF7F0] hover:bg-[#7C2D12] text-xs font-ui-hi font-medium transition-colors whitespace-nowrap shrink-0 self-start md:self-center"
            >
              <span>यहाँ की कविता पढ़ें</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
