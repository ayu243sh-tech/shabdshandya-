import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpenText,
  Camera,
  Feather,
  Heart,
} from 'lucide-react';
import { HindiStory, Poem } from '../types/poetry';
import { SceneryStage } from './SceneryStage';
import riyaKeepsakeUrl from '../assets/images/samishtha_riya_keepsake_1797167374820.jpg';
import driedRoseUrl from '../assets/images/dried_pressed_rose_1797180649507.jpg';
import driedPetalUrl from '../assets/images/dried_rose_petal_1797180649825.jpg';
import apologyPaintingUrl from '../assets/images/riya_ashish_school_apology_close_1797226003633.jpg';
import {
  SAMISHTHA_MEMORY_PHOTOS,
  SamishthaMemoryGallery,
} from './SamishthaMemoryGallery';
import { RiyaLovePortraitCard } from './RiyaLovePortrait';
import { RiyaAsciiEyesCard } from './RiyaAsciiEyes';
import { RiyaFlowerGardenCard } from './RiyaFlowerGardenPortrait';

interface SamishthaFolderViewProps {
  stories: HindiStory[];
  poems: Poem[];
  onOpenStory: (story: HindiStory) => void;
  onOpenPoem: (poem: Poem) => void;
  onBack: () => void;
}

const RIYA_KEEPSAKE_URL = riyaKeepsakeUrl;

const FLOATING_PETALS: Array<{
  id: number;
  left: string;
  size: number;
  duration: string;
  delay: string;
  sway: string;
  opacity: number;
}> = [
  { id: 1, left: '3%', size: 28, duration: '16s', delay: '-2s', sway: '30px', opacity: 0.52 },
  { id: 2, left: '7%', size: 22, duration: '20s', delay: '-11s', sway: '-24px', opacity: 0.44 },
  { id: 3, left: '11%', size: 32, duration: '18s', delay: '-6s', sway: '34px', opacity: 0.54 },
  { id: 4, left: '15%', size: 24, duration: '22s', delay: '-15s', sway: '-28px', opacity: 0.42 },
  { id: 5, left: '19%', size: 30, duration: '17s', delay: '-4s', sway: '22px', opacity: 0.5 },
  { id: 6, left: '24%', size: 26, duration: '21s', delay: '-13s', sway: '-32px', opacity: 0.48 },
  { id: 7, left: '28%', size: 34, duration: '15s', delay: '-8s', sway: '28px', opacity: 0.56 },
  { id: 8, left: '33%', size: 24, duration: '23s', delay: '-17s', sway: '-22px', opacity: 0.45 },
  { id: 9, left: '37%', size: 29, duration: '19s', delay: '-3s', sway: '26px', opacity: 0.52 },
  { id: 10, left: '41%', size: 25, duration: '17s', delay: '-10s', sway: '-30px', opacity: 0.48 },
  { id: 11, left: '46%', size: 33, duration: '21s', delay: '-14s', sway: '-20px', opacity: 0.46 },
  { id: 12, left: '50%', size: 24, duration: '24s', delay: '-19s', sway: '24px', opacity: 0.42 },
  { id: 13, left: '54%', size: 30, duration: '16s', delay: '-5s', sway: '-26px', opacity: 0.52 },
  { id: 14, left: '58%', size: 23, duration: '22s', delay: '-12s', sway: '32px', opacity: 0.45 },
  { id: 15, left: '63%', size: 35, duration: '18s', delay: '-7s', sway: '-24px', opacity: 0.54 },
  { id: 16, left: '67%', size: 27, duration: '20s', delay: '-16s', sway: '28px', opacity: 0.48 },
  { id: 17, left: '71%', size: 29, duration: '15s', delay: '-1s', sway: '-30px', opacity: 0.5 },
  { id: 18, left: '75%', size: 22, duration: '23s', delay: '-9s', sway: '22px', opacity: 0.44 },
  { id: 19, left: '79%', size: 31, duration: '17s', delay: '-18s', sway: '-26px', opacity: 0.52 },
  { id: 20, left: '83%', size: 25, duration: '21s', delay: '-4s', sway: '28px', opacity: 0.46 },
  { id: 21, left: '87%', size: 30, duration: '19s', delay: '-12s', sway: '-22px', opacity: 0.5 },
  { id: 22, left: '91%', size: 24, duration: '16s', delay: '-6s', sway: '24px', opacity: 0.45 },
  { id: 23, left: '94%', size: 32, duration: '22s', delay: '-14s', sway: '-28px', opacity: 0.52 },
  { id: 24, left: '97%', size: 23, duration: '24s', delay: '-20s', sway: '-18px', opacity: 0.44 },
];

const FLOATING_ROSES: Array<{
  id: number;
  left: string;
  size: number;
  duration: string;
  delay: string;
  sway: string;
  opacity: number;
}> = [
  { id: 1, left: '8%', size: 52, duration: '23s', delay: '-5s', sway: '26px', opacity: 0.52 },
  { id: 2, left: '27%', size: 46, duration: '27s', delay: '-16s', sway: '-24px', opacity: 0.46 },
  { id: 3, left: '48%', size: 58, duration: '22s', delay: '-9s', sway: '22px', opacity: 0.5 },
  { id: 4, left: '68%', size: 48, duration: '26s', delay: '-19s', sway: '-28px', opacity: 0.47 },
  { id: 5, left: '85%', size: 54, duration: '24s', delay: '-3s', sway: '24px', opacity: 0.54 },
  { id: 6, left: '93%', size: 44, duration: '29s', delay: '-12s', sway: '-20px', opacity: 0.44 },
];

const DRIED_ROSE_MASK: React.CSSProperties = {
  maskImage: 'radial-gradient(ellipse 66% 72% at 52% 48%, black 52%, transparent 82%)',
  WebkitMaskImage:
    'radial-gradient(ellipse 66% 72% at 52% 48%, black 52%, transparent 82%)',
};

const DriedRose: React.FC<{ className?: string }> = ({ className = 'w-16 h-16' }) => (
  <div className={`${className} overflow-hidden select-none pointer-events-none`} style={DRIED_ROSE_MASK}>
    <img
      src={driedRoseUrl}
      alt=""
      referrerPolicy="no-referrer"
      className="w-full h-full object-contain mix-blend-multiply brightness-[1.06] contrast-[1.08] saturate-[0.88] opacity-90"
    />
  </div>
);

const DriedPetal: React.FC<{ className?: string }> = ({ className = 'w-6 h-6' }) => (
  <img
    src={driedPetalUrl}
    alt=""
    referrerPolicy="no-referrer"
    className={`${className} object-contain mix-blend-multiply brightness-[1.08] contrast-[1.08] saturate-[0.9] select-none pointer-events-none`}
  />
);

const RIYA_MILESTONES: Array<{
  num: string;
  shortTag: string;
  label: string;
  title: string;
  detail: string;
}> = [
  {
    num: '01',
    shortTag: 'KG · पहला वादा',
    label: 'KG क्लासरूम · PTM की सुबह',
    title: 'छोटे हाथों का वह पहला वादा',
    detail:
      'पापा की डाँट पर बेंच पर सिर रखकर रोते हुए आशीष का हाथ थामकर उसने कहा था—“अब रोना बंद करो और मन लगाकर पढ़ोगे।”',
  },
  {
    num: '02',
    shortTag: '10th · लाल साड़ी',
    label: '10th Annual Function · मंच',
    title: 'लाल रेशमी साड़ी में रानी लक्ष्मीबाई',
    detail:
      'दक्षिण भारतीय शैली में पहनी गहरी लाल रेशमी साड़ी, सुनहले ज़री की चमक और माथे पर अर्धचंद्र बिंदी में वह भीड़ से बिल्कुल अलग, शांत और तेजस्वी दिखी।',
  },
  {
    num: '03',
    shortTag: '11th · Farewell',
    label: '11th C · सजावट व 28 जनवरी Farewell',
    title: 'कम शब्दों में गरिमा और मुस्कान',
    detail:
      'लड़कों से दूर रहने का आत्म-संयम, Teacher’s Day की सजावट में चुपचाप सिर हिलाना और Farewell के मंच पर सहज सलीक़ा।',
  },
  {
    num: '04',
    shortTag: 'नीला पेन',
    label: '8 सितंबर · English Practical',
    title: 'मेज़ पर छूटा नीला पेन',
    detail:
      'क्लास में छूटा उसका नीला पेन दो दिनों तक अनकही धड़कनों का बहाना बना रहा—जहाँ बिना बोले ही एक नया सिलसिला शुरू हुआ।',
  },
  {
    num: '05',
    shortTag: 'नवरात्रि · कॉपी',
    label: '13–14 अक्टूबर · नवरात्रि की संध्या',
    title: 'P.H.E. की कॉपी और पहली बातचीत',
    detail:
      'घबराई आवाज़ में “तुम्हारी handwriting बहुत अच्छी है” से शुरू होकर बगल की सीट, माँगे हुए रजिस्टर और गेंदे के दीयों के बीच मौन विराम तक।',
  },
  {
    num: '06',
    shortTag: '16 Dec 2026',
    label: '16 December 2026 · आख़िरी मुलाक़ात',
    title: 'The Story Ends Here — दास्तान का आख़िरी पन्ना',
    detail:
      '16 December 2026 को आशीष और रिया की आख़िरी मुलाक़ात हुई और कहानी आखिरकार यहीं ख़त्म होती है—रिया न पहले कभी आशीष से बात करने आई थी और न फिर कभी आएगी, और न ही आशीष अब उससे कभी बात करने गया। ऐसे ही यह छोटी-सी प्यारी-सी दास्तान ख़त्म हो गई और ज़िंदगी का एक incident या mistake बनकर रह गई।',
  },
  {
    num: '07',
    shortTag: 'आख़िरी बात',
    label: '',
    title: 'बस आख़िरी बार एक बात',
    detail:
      'Main nhi janta tum ye msg kbhi padh bhi paogi but phir bhi likh rha hun. Ab kuch khne ko bacha nhi hai, main bhi thak chuka hun ab roz roz ye sb krte krte, isliye bs akhiri bar ek bat keh rha hun. Us din jb insta pe hmari bat ho rhi thi toh tumne Sorry likha aur uske niche "Mera koi intention nhi tha ki main tumhe cheat kru"—aur ye line tumne fr delete kr di thi pr sorry nhi delete kiya tha. Maine isliye pucha bhi tha ki sorry kisliye kha, pr tumne kuch bola nhi isliye maine bhi phir kuch nhi kha. Koi bat hai agr jo tum bta nhi pa rhi ho, tumhe lg rha ho ki mujhe bura lge, toh please bta dena—mujhe bura nhi lgega, agr aesi koi bat ho toh bta dena. Aur agr ye meri sirf misunderstanding hai toh maaf krna mujhe pr sacchi main ab kbhi nhi aaunga na hmari kbhi bat hogi tumne upar dekh hi liya hoga ki main apni story i means meri story 16 ko hi end kr chuka hun. Now Ayush Maurya is completely dead for you. Bye hope koi mere jaisa preshan krne wale fr na mile 😅\nख़ामोशी चाहे जितनी गहरी हो, टूटा हर लम्हा फिर से जोड़ा जा सकता है,\nबस एक बार मुड़कर देखो, तुम्हारा आशिक़ तुमको दिख सकता है।',
  },
];

export const SamishthaFolderView: React.FC<SamishthaFolderViewProps> = ({
  stories,
  poems,
  onOpenStory,
  onOpenPoem,
  onBack,
}) => {
  const [activeMilestone, setActiveMilestone] = useState<string>('07');
  const [showGallery, setShowGallery] = useState<boolean>(false);
  const [signatureVisible, setSignatureVisible] = useState<boolean>(false);
  const [signatureRunKey, setSignatureRunKey] = useState<number>(0);
  const signatureBlockRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const target = signatureBlockRef.current;
    if (!target) return;
    if (typeof IntersectionObserver === 'undefined') {
      setSignatureVisible(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setSignatureVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.25 }
    );
    observer.observe(target);
    return () => observer.disconnect();
  }, []);

  const handleJumpToMilestone = (num: string) => {
    setActiveMilestone(num);
    const el = document.getElementById(`riya-timeline-${num}`);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  };

  return (
    <div className="relative min-h-screen bg-gradient-to-b from-[#FDF1F4] via-[#FCEEF2] to-[#FDF6F8] overflow-x-clip">
      {/* Subtle Drifting Rose Petals & Blooming Roses Backdrop */}
      <div
        className="fixed inset-0 pointer-events-none overflow-hidden z-0"
        aria-hidden="true"
      >
        {FLOATING_PETALS.map((petal) => (
          <span
            key={`petal-${petal.id}`}
            className="samishtha-petal absolute -top-12 block"
            style={
              {
                left: petal.left,
                width: `${petal.size}px`,
                height: `${petal.size}px`,
                animationDuration: petal.duration,
                animationDelay: petal.delay,
                '--petal-sway': petal.sway,
                '--petal-opacity': petal.opacity,
              } as React.CSSProperties
            }
          >
            <DriedPetal className="w-full h-full" />
          </span>
        ))}

        {FLOATING_ROSES.map((rose) => (
          <span
            key={`rose-${rose.id}`}
            className="samishtha-petal absolute -top-16 block"
            style={
              {
                left: rose.left,
                width: `${rose.size}px`,
                height: `${rose.size}px`,
                animationDuration: rose.duration,
                animationDelay: rose.delay,
                '--petal-sway': rose.sway,
                '--petal-opacity': rose.opacity,
              } as React.CSSProperties
            }
          >
            <DriedRose className="w-full h-full" />
          </span>
        ))}
      </div>

      <div className="relative z-10 max-w-[1320px] mx-auto px-4 sm:px-8 py-8 sm:py-10 space-y-10">
        {showGallery ? (
          <SamishthaMemoryGallery
            onBack={() => {
              setShowGallery(false);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        ) : (
          <>
        {/* Top Return Navigation */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#FFF8FA] hover:bg-[#FCE7ED] text-[#4A192C] border border-[#EBCAD5] text-sm font-ui-hi font-medium transition-colors whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="w-4 h-4 text-[#9D174D]" aria-hidden="true" />
            <span>मौर्या साहब फ़ोल्डर पर लौटें</span>
          </button>

          <div className="flex items-center gap-2 text-xs font-ui-hi text-[#7F3F57] tabular-nums">
            <Heart className="w-3.5 h-3.5 text-[#9D174D] fill-[#9D174D]" aria-hidden="true" />
            <span>{stories.length} कहानियाँ</span>
            <span aria-hidden="true">·</span>
            <span>{poems.length} प्रेम कविताएँ</span>
          </div>
        </div>

        {/* Top Featured Apology Showcase Box (Painting + Top-Corner Message) */}
        <section
          aria-label="हो सके तो माफ़ करना"
          className="bg-[#FFF8FA] border border-[#EBCAD5] rounded-2xl p-4 sm:p-6 lg:p-8 shadow-[0_14px_38px_-18px_rgba(157,23,77,0.18)] space-y-5"
        >
          <div className="relative w-full max-w-4xl mx-auto aspect-[4/3] rounded-xl overflow-hidden border border-[#EBCAD5] bg-[#FBE5EC]">
            <img
              src={apologyPaintingUrl}
              alt="स्कूल ड्रेस में हाथ बाँधे खड़ी रिया और उनके पैरों के पास घुटनों के बल झुककर माफ़ी माँगते आशीष का यथार्थवादी ब्रश-पेंट चित्र"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover object-center"
            />
            {/* Soft Top-Right & Bottom Scrims for Clear Text Contrast */}
            <div
              className="pointer-events-none absolute inset-x-0 top-0 h-32 bg-gradient-to-bl from-[#2B0C18]/75 via-[#2B0C18]/30 to-transparent"
              aria-hidden="true"
            />
            <div
              className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-[#2B0C18]/75 via-[#2B0C18]/20 to-transparent"
              aria-hidden="true"
            />

            {/* Top-Right Corner Calligraphic Message */}
            <p className="absolute top-4 right-5 sm:top-6 sm:right-7 text-right font-brush-calligraphy font-bold text-2xl sm:text-4xl text-[#FFF8FA] drop-shadow-[0_2px_10px_rgba(24,5,12,0.85)] leading-snug">
              हो सके तो माफ़ करना...
            </p>

            {/* Subtle Bottom Caption */}
            <div className="absolute bottom-0 inset-x-0 p-4 sm:p-6 text-[#FFF8FA]">
              <p className="font-display-hi text-base sm:text-lg leading-snug">
                बँधे हाथ, झुका सिर और पैरों के पास रखी अनकही माफ़ी
              </p>
            </div>
          </div>

          <div className="max-w-4xl mx-auto flex flex-wrap items-center justify-between gap-3 pt-1">
            <p className="text-xs font-ui-hi text-[#7F3F57]">
              समिष्ठा के नाम · ब्रश-पेंट दृश्य
            </p>
            <div className="flex flex-wrap items-center gap-3">
              {(() => {
                const targetPoem =
                  poems.find((p) => p.id === 'maurya-ek-akhiri-kavita') ??
                  poems[0];
                if (!targetPoem) return null;
                return (
                  <button
                    type="button"
                    onClick={() => onOpenPoem(targetPoem)}
                    className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-ui-hi font-medium bg-[#9D174D] text-[#FFF8FA] rounded-lg hover:bg-[#831843] transition-colors whitespace-nowrap shrink-0"
                  >
                    <span>{targetPoem.title} खोलें</span>
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </button>
                );
              })()}
              <button
                type="button"
                onClick={() => handleJumpToMilestone('07')}
                className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-ui-hi font-medium text-[#50142A] border border-[#EBCAD5] bg-[#FCEEF2] hover:bg-[#F9DDE6] rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                <span>आख़िरी संदेश पढ़ें</span>
              </button>
            </div>
          </div>
        </section>

        {/* Dedicated Slightly Pinkish Love Header & Riya Portrait Split */}
        <section className="bg-[#FFF8FA] border border-[#EBCAD5] rounded-2xl overflow-hidden">
          <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
            <div className="lg:col-span-7 p-6 sm:p-10 flex flex-col justify-between space-y-6">
              <div className="space-y-4">
                <div className="flex items-center gap-3">
                  <h1 className="font-brush-calligraphy font-bold text-4xl sm:text-5xl text-[#50142A] leading-tight text-balance">
                    Samishtha
                  </h1>
                  <DriedRose className="w-14 h-14 sm:w-16 sm:h-16 shrink-0 rotate-[10deg]" />
                </div>

                <p className="font-prose-hi text-base sm:text-lg text-[#5C2639] leading-relaxed max-w-2xl">
                  यह कक्ष <strong className="font-semibold text-[#831843]">रिया</strong> के नाम है—वही लड़की जो{' '}
                  <em>ढाई अक्षर प्यार के</em> की हर पंक्ति में सुबह की ओस जैसी भोली, शांत और भीड़ से बिल्कुल अलग होकर साँस लेती है। सुंदर, सुशील, संस्कारी और अपनी उम्र से कहीं ज़्यादा समझदार—जिसके चलने से स्कूल कॉरिडोर का शोर मानो धीमा पड़ जाता था और जिसकी ख़ामोशी में भी एक अनकहा अपनापन ठहरा रहता था।
                </p>
              </div>

              <blockquote className="py-4 border-y border-[#EBCAD5] font-prose-hi italic text-base sm:text-lg text-[#7A1D42] leading-relaxed">
                “वह न ज़्यादा बोलती थी, न दिखावा करती थी—बस उसकी सादगी, नीले पेन की याद और लाल रेशमी साड़ी की एक झलक ही पूरी कहानी की सबसे ख़ूबसूरत कविता बन गई।”
              </blockquote>
            </div>

            <div className="lg:col-span-5 relative min-h-[260px] lg:min-h-full bg-[#FBE5EC] border-t lg:border-t-0 lg:border-l border-[#EBCAD5]">
              <img
                src={RIYA_KEEPSAKE_URL}
                alt="गुलाबी झरोखे के पास खुली डायरी, नीला पेन, गुलाब और लाल रेशमी आँच"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-x-0 bottom-0 p-5 bg-gradient-to-t from-[#3F0E22]/85 via-[#3F0E22]/40 to-transparent text-[#FFF8FA]">
                <p className="font-display-hi text-lg leading-snug">
                  रिया — एक शांत, पाक और अनलिखी कविता
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Living Diary Timeline: KG to 16 December & Illuminated Block 07 */}
        <section aria-label="रिया के प्रमुख कथा प्रसंग" className="space-y-6">
          <div className="pb-3 border-b border-[#EBCAD5]">
            <h2 className="font-display-hi text-xl sm:text-2xl text-[#50142A]">
              KG से 16 December तक की जीवंत टाइमलाइन
            </h2>
          </div>

          {/* Interactive Chapter Jump Rail */}
          <div
            className="flex flex-wrap items-center gap-1.5 p-1.5 bg-[#F8E2EA]/80 border border-[#EBCAD5] rounded-xl"
            role="navigation"
            aria-label="टाइमलाइन पलों पर जाएँ"
          >
            {RIYA_MILESTONES.map((item) => {
              const isSelected = activeMilestone === item.num;
              return (
                <button
                  key={item.num}
                  type="button"
                  onClick={() => handleJumpToMilestone(item.num)}
                  className={`px-3 py-1.5 text-xs font-ui-hi font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 tabular-nums ${
                    isSelected
                      ? 'bg-[#9D174D] text-[#FFF8FA] shadow-sm'
                      : 'text-[#6D2440] hover:text-[#50142A] hover:bg-[#FFF8FA]/80'
                  }`}
                >
                  {item.num} · {item.shortTag}
                </button>
              );
            })}
          </div>

          {/* Connected Vertical Diary Spine */}
          <div className="relative pl-9 sm:pl-14 space-y-6">
            {/* Continuous vertical diary thread */}
            <div
              className="absolute left-[14px] sm:left-[20px] top-5 bottom-10 w-px bg-gradient-to-b from-[#EBCAD5] via-[#D99BB0] to-[#9D174D]"
              aria-hidden="true"
            />

            {RIYA_MILESTONES.map((item) => {
              const isClosingNote = item.num === '07';
              const isSelected = activeMilestone === item.num;
              const [englishPart, ...hindiLines] = item.detail.split('\n');

              return (
                <article
                  key={item.num}
                  id={`riya-timeline-${item.num}`}
                  onClick={() => setActiveMilestone(item.num)}
                  className="relative group cursor-pointer"
                >
                  {/* Timeline Node Marker on the Diary Thread */}
                  <div
                    className={`absolute -left-9 sm:-left-14 top-5 flex items-center justify-center rounded-full border font-ui-hi font-semibold tabular-nums transition-all duration-200 ${
                      isClosingNote
                        ? 'w-7 h-7 sm:w-10 sm:h-10 bg-[#9D174D] text-[#FFF8FA] border-[#9D174D] ring-4 ring-[#FBCFE8]/80 shadow-[0_0_20px_rgba(190,24,93,0.45)]'
                        : isSelected
                          ? 'w-7 h-7 sm:w-10 sm:h-10 bg-[#831843] text-[#FFF8FA] border-[#831843] text-xs sm:text-sm shadow-sm'
                          : 'w-7 h-7 sm:w-10 sm:h-10 bg-[#FFF8FA] text-[#9D174D] border-[#D99BB0] group-hover:border-[#9D174D] text-xs sm:text-sm'
                    }`}
                    aria-hidden="true"
                  >
                    {isClosingNote ? (
                      <Heart className="w-3.5 h-3.5 sm:w-4 sm:h-4 fill-current" />
                    ) : (
                      item.num
                    )}
                  </div>

                  {/* Diary Entry Card (Special Candlelit Glow on 07) */}
                  {isClosingNote ? (
                    <div className="relative overflow-hidden rounded-2xl border border-[#C87A97] bg-gradient-to-br from-[#FFF4F7] via-[#FCE7EF] to-[#F9D5E3] p-6 sm:p-8 shadow-[0_20px_50px_-14px_rgba(157,23,77,0.3)] space-y-5">
                      {/* Soft Warm Candlelight Radial Glow */}
                      <div
                        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(255,255,255,0.88),rgba(251,113,133,0.16)_45%,transparent_72%)]"
                        aria-hidden="true"
                      />

                      <div className="relative space-y-2">
                        <div className="flex items-center gap-2 text-xs font-ui-hi text-[#9D174D] tabular-nums">
                          <span className="font-semibold">{item.num}</span>
                          {item.label && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="text-[#7F3F57]">{item.label}</span>
                            </>
                          )}
                        </div>
                        <h3 className="font-display-hi text-2xl sm:text-3xl text-[#7A123B] leading-snug text-balance">
                          {item.title}
                        </h3>
                      </div>

                      <p className="relative font-prose-hi text-base sm:text-[17px] text-[#4A192C] leading-relaxed max-w-4xl">
                        {englishPart}
                      </p>

                      {hindiLines.length > 0 && (
                        <blockquote className="relative py-4 border-y border-[#E2ACC0] font-prose-hi italic text-base sm:text-lg text-[#6D1034] leading-relaxed whitespace-pre-line max-w-4xl">
                          {hindiLines.join('\n')}
                        </blockquote>
                      )}

                      <div
                        ref={signatureBlockRef}
                        className="relative pt-3 flex flex-wrap items-end justify-between gap-6"
                      >
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSignatureVisible(true);
                            setSignatureRunKey((k) => k + 1);
                          }}
                          className="text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]/40 rounded-lg p-1 -m-1"
                          aria-label="BYE, Khayal Rakhna"
                        >
                          <div
                            key={signatureRunKey}
                            className={`inline-block -rotate-[1.5deg] origin-left ${
                              signatureVisible ? 'samishtha-pen-text' : 'opacity-0'
                            }`}
                          >
                            <span className="font-handwritten-pen text-3xl sm:text-4xl font-bold text-[#1D4ED8] tracking-wide block leading-none">
                              - BYE, Khayal Rakhna
                            </span>
                            <svg
                              viewBox="0 0 270 22"
                              className="w-56 sm:w-64 h-5 mt-1 overflow-visible"
                              fill="none"
                              aria-hidden="true"
                            >
                              <path
                                d="M4 13C48 6 112 4 175 9C212 12 240 10 264 5C251 12 214 17 166 17"
                                stroke="#1D4ED8"
                                strokeWidth="2.3"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                className={signatureVisible ? 'samishtha-ink-stroke' : 'opacity-0'}
                              />
                            </svg>
                          </div>
                        </button>

                        <div className="flex items-center shrink-0">
                          <DriedRose className="w-28 h-28 sm:w-36 sm:h-36 rotate-[11deg]" />
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div
                      className={`rounded-xl p-5 sm:p-6 border transition-colors space-y-2.5 ${
                        isSelected
                          ? 'bg-[#FFF8FA] border-[#C87A97] shadow-[0_8px_24px_-12px_rgba(157,23,77,0.2)]'
                          : 'bg-[#FFF8FA]/95 border-[#EBCAD5] hover:border-[#D99BB0]'
                      }`}
                    >
                      <div className="flex flex-wrap items-center gap-2 text-xs font-ui-hi text-[#9D174D] tabular-nums">
                        <span className="font-semibold">{item.num}</span>
                        <span aria-hidden="true">·</span>
                        <span className="text-[#7F3F57]">{item.label}</span>
                      </div>
                      <h3 className="font-display-hi text-lg sm:text-xl text-[#50142A] leading-snug">
                        {item.title}
                      </h3>
                      <p className="font-prose-hi text-sm sm:text-base text-[#5C2639] leading-relaxed max-w-4xl">
                        {item.detail}
                      </p>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        </section>

        {/* Separate Dedicated Gallery Box */}
        <section aria-label="Gallery">
          <button
            type="button"
            onClick={() => {
              setShowGallery(true);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="group w-full text-left bg-[#FFF8FA] border border-[#EBCAD5] rounded-2xl p-6 sm:p-8 hover:border-[#C87A97] hover:shadow-[0_14px_34px_-18px_rgba(157,23,77,0.25)] transition-all flex flex-col lg:flex-row lg:items-center justify-between gap-6 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9D174D]"
          >
            <div className="space-y-3">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-xl bg-[#FCE7ED] border border-[#EBCAD5] flex items-center justify-center shrink-0">
                  <Camera className="w-5 h-5 text-[#9D174D]" aria-hidden="true" />
                </div>
                <div>
                  <h2 className="font-brush-calligraphy font-bold text-3xl sm:text-4xl text-[#50142A] group-hover:text-[#9D174D] transition-colors leading-tight">
                    Gallery
                  </h2>
                  <p className="text-xs font-ui-hi text-[#7F3F57] tabular-nums">
                    {SAMISHTHA_MEMORY_PHOTOS.length} Photos
                  </p>
                </div>
              </div>

              <span className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#9D174D] text-[#FFF8FA] group-hover:bg-[#831843] text-sm font-ui-hi font-medium transition-colors whitespace-nowrap shrink-0">
                <span>Gallery खोलें</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </span>
            </div>

            <div className="grid grid-cols-4 gap-2.5 sm:gap-3 w-full lg:w-auto lg:min-w-[340px] max-w-md">
              {[0, 1, 2, 3].map((idx) => {
                const preview = SAMISHTHA_MEMORY_PHOTOS[idx];
                if (!preview) return null;
                return (
                  <div
                    key={preview.id}
                    className="aspect-[3/4] rounded-lg overflow-hidden border border-[#EBCAD5] bg-[#FCEEF2]"
                  >
                    <img
                      src={preview.src}
                      alt=""
                      referrerPolicy="no-referrer"
                      className={`w-full h-full object-cover ${
                        preview.objectPosition ?? 'object-top'
                      } group-hover:scale-[1.04] transition-transform duration-500`}
                    />
                  </div>
                );
              })}
            </div>
          </button>
        </section>

        {/* Interactive 66-Language Typographic Portrait of Riya */}
        <RiyaLovePortraitCard />

        {/* Animated Monochrome ASCII Eyes & Eyebrows of Riya */}
        <RiyaAsciiEyesCard />

        {/* Heart Flower Garden & 7,857-Petal Floating Portrait of Riya */}
        <RiyaFlowerGardenCard />

        {/* Riya's Stories */}
        {stories.length > 0 && (
          <section className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#EBCAD5]">
              <div className="flex items-center gap-2">
                <BookOpenText className="w-4 h-4 text-[#9D174D]" aria-hidden="true" />
                <h2 className="font-display-hi text-xl sm:text-2xl text-[#50142A]">
                  रिया की कहानियाँ व काव्य-कथाएँ
                </h2>
              </div>
              <span className="text-xs font-ui-hi text-[#7F3F57] tabular-nums">
                {stories.length} रचनाएँ
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {stories.map((story) => (
                <article
                  key={story.id}
                  className="group bg-[#FFF8FA] border border-[#EBCAD5] rounded-xl overflow-hidden flex flex-col justify-between hover:border-[#D99BB0] transition-colors"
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
                      <div className="absolute bottom-2.5 left-3.5 right-3.5 flex items-center justify-between text-xs font-ui-hi text-[#FFF8FA]">
                        <span className="tabular-nums">{story.scenes.length} दृश्य</span>
                        <span>{story.statusText}</span>
                      </div>
                    </button>

                    <div className="p-5">
                      <div className="flex items-center gap-2 text-xs font-ui-hi text-[#7F3F57] mb-1.5">
                        <span>{story.genre}</span>
                        <span aria-hidden="true">·</span>
                        <span>{story.moods.join(' / ')}</span>
                      </div>

                      <button
                        type="button"
                        onClick={() => onOpenStory(story)}
                        className="text-left block w-full"
                      >
                        <h3 className="font-display-hi text-xl text-[#50142A] group-hover:text-[#9D174D] transition-colors leading-snug">
                          {story.title}
                        </h3>
                      </button>

                      <p className="font-prose-hi text-xs text-[#9D174D] mt-1 mb-2.5">
                        {story.authorName}
                      </p>

                      <p className="font-prose-hi text-sm text-[#5C2639] leading-relaxed line-clamp-3">
                        {story.summary}
                      </p>
                    </div>
                  </div>

                  <div className="px-5 py-3 border-t border-[#EBCAD5] flex items-center justify-between text-xs font-ui-hi">
                    <button
                      type="button"
                      onClick={() => onOpenStory(story)}
                      className="inline-flex items-center gap-1.5 font-medium text-[#9D174D] hover:underline whitespace-nowrap"
                    >
                      <span>पूरी कहानी पढ़ें</span>
                      <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                    <span className="text-[#7F3F57]">{story.statusText}</span>
                  </div>
                </article>
              ))}
            </div>
          </section>
        )}

        {/* Love & Riya Poems */}
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#EBCAD5]">
            <div className="flex items-center gap-2">
              <Feather className="w-4 h-4 text-[#9D174D]" aria-hidden="true" />
              <h2 className="font-display-hi text-xl sm:text-2xl text-[#50142A]">
                प्रेम, मिर्ची और राधा-स्मृति की कविताएँ
              </h2>
            </div>
            <span className="text-xs font-ui-hi text-[#7F3F57] tabular-nums">
              {poems.length} कविताएँ
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {poems.map((poem) => (
              <article
                key={poem.id}
                className="group bg-[#FFF8FA] border border-[#EBCAD5] rounded-xl overflow-hidden flex flex-col justify-between hover:border-[#D99BB0] transition-colors"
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
                      <h3 className="font-display-hi text-xl text-[#50142A] group-hover:text-[#9D174D] transition-colors leading-snug">
                        {poem.title}
                      </h3>
                    </button>
                    <p className="font-prose-hi text-xs text-[#9D174D] mt-1 mb-2">
                      {poem.poetName}
                    </p>
                    {poem.lines.length > 0 ? (
                      <p className="font-prose-hi text-sm text-[#5C2639] leading-relaxed line-clamp-2">
                        {poem.lines.slice(0, 2).join('\n')}
                      </p>
                    ) : poem.blankReason ? (
                      <p className="font-prose-hi italic text-sm text-[#6D2440] leading-relaxed">
                        {poem.blankReason}
                      </p>
                    ) : (
                      <p className="font-prose-hi text-sm text-[#5C2639] leading-relaxed line-clamp-2">
                        कोरा पृष्ठ — मन में बसी अनलिखी पंक्तियाँ।
                      </p>
                    )}
                  </div>
                </div>
                <div className="px-5 py-3 border-t border-[#EBCAD5] flex items-center justify-between text-xs font-ui-hi">
                  <button
                    type="button"
                    onClick={() => onOpenPoem(poem)}
                    className="inline-flex items-center gap-1.5 font-medium text-[#9D174D] hover:underline whitespace-nowrap"
                  >
                    <span>कविता पढ़ें</span>
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                  <span className="text-[#7F3F57] tabular-nums">
                    {poem.lines.length} पंक्तियाँ
                  </span>
                </div>
              </article>
            ))}
          </div>
        </section>
          </>
        )}
      </div>
    </div>
  );
};
