import { SCENERY_PRESETS } from '../data/curatedPoems';
import {
  CuratedRecommendation,
  Poem,
  PoemForm,
  PoeticAnalysis,
  SceneryOption,
} from '../types/poetry';

interface SceneMatchDescriptor {
  key: string;
  keywords: string[];
  moods: string[];
  forms: PoemForm[];
  reasonTemplate: string;
}

const SCENE_DESCRIPTORS: SceneMatchDescriptor[] = [
  {
    key: 'solitude',
    keywords: [
      'peeda',
      'dard',
      'man',
      'marzi',
      'raag',
      'apne',
      'akela',
      'tanha',
      'tanhaa',
      'khamosh',
      'bheed',
      'adhe',
      'aadhe',
      'duje',
      'samjhe',
      'duniya',
      'shor',
      'मर्ज़ी',
      'पीड़ा',
      'दर्द',
      'मन',
      'राग',
      'अकेला',
      'तन्हा',
      'भीड़',
      'ख़ामोश',
      'आधे',
    ],
    moods: ['विरह', 'करुण', 'विद्रोह', 'शांत'],
    forms: ['नज़्म', 'मुक्तछंद', 'गीत'],
    reasonTemplate: 'मन के अकेलेपन, अनकही पीड़ा और अपने-अपने राग में चलती दुनिया के भाव से गहरा मेल।',
  },
  {
    key: 'studylamp',
    keywords: [
      'kalam',
      'likh',
      'kagaz',
      'kaagaz',
      'khat',
      'chitthi',
      'yaad',
      'lafz',
      'shabd',
      'diary',
      'soch',
      'man',
      'samjhe',
      'kaun',
      'क़लम',
      'लिख',
      'काग़ज़',
      'ख़त',
      'चिट्ठी',
      'शब्द',
      'लफ़्ज़',
      'याद',
      'सोच',
    ],
    moods: ['दर्शन', 'शांत', 'विरह'],
    forms: ['नज़्म', 'मुक्तछंद', 'ग़ज़ल'],
    reasonTemplate: 'काग़ज़, क़लम और एकांत में उतरते आंतरिक विचारों की संवेदना के अनुरूप दृश्य।',
  },
  {
    key: 'terrace',
    keywords: [
      'raat',
      'chand',
      'taare',
      'tara',
      'chhat',
      'andhera',
      'sapna',
      'neend',
      'khwab',
      'diya',
      'akela',
      'adhe',
      'रात',
      'चाँद',
      'तारे',
      'छत',
      'अँधेरा',
      'सपना',
      'ख़्वाब',
      'दीया',
    ],
    moods: ['शांत', 'विरह', 'दर्शन'],
    forms: ['ग़ज़ल', 'गीत', 'नज़्म'],
    reasonTemplate: 'अर्धरात्रि की छत और अकेले दीये की तरह यह दृश्य पंक्तियों के शांत अंतर्मन को दर्शाता है।',
  },
  {
    key: 'station',
    keywords: [
      'safar',
      'raah',
      'rasta',
      'door',
      'chhod',
      'bichhad',
      'intezaar',
      'station',
      'train',
      'alvida',
      'जाना',
      'सफ़र',
      'राह',
      'दूर',
      'बिछड़',
      'इंतज़ार',
      'अलविदा',
      'स्टेशन',
    ],
    moods: ['विरह', 'करुण'],
    forms: ['नज़्म', 'मुक्तछंद', 'गीत'],
    reasonTemplate: 'अधूरे सफ़र, दूरी और प्रतीक्षा की करुणा को उभारता धुँधलके से भरा पृष्ठभूमि दृश्य।',
  },
  {
    key: 'monsoon',
    keywords: [
      'barish',
      'barsaat',
      'sawan',
      'badal',
      'megh',
      'boond',
      'aansu',
      'bheeg',
      'nayan',
      'बारिश',
      'बरसात',
      'सावन',
      'बादल',
      'मेघ',
      'बूँद',
      'आँसू',
      'भीग',
    ],
    moods: ['विरह', 'करुण', 'प्रकृति', 'शृंगार'],
    forms: ['गीत', 'नज़्म', 'ग़ज़ल'],
    reasonTemplate: 'रिमझिम फुहारों और भीगी लालटेन की तरह भावों की नमी और टीस को साकार करता है।',
  },
  {
    key: 'candlelight',
    keywords: [
      'ishq',
      'pyaar',
      'pyar',
      'mohabbat',
      'dil',
      'mehfil',
      'shama',
      'ghazal',
      'wafa',
      'husn',
      'इश्क़',
      'प्यार',
      'मोहब्बत',
      'दिल',
      'महफ़िल',
      'शमा',
      'वफ़ा',
      'नज़र',
    ],
    moods: ['शृंगार', 'विरह', 'करुण'],
    forms: ['ग़ज़ल', 'नज़्म'],
    reasonTemplate: 'शमा-ए-महफ़िल और झरोखे की आभा रचना की ग़ज़लिया रवानी और नाज़ुक एहसास से जुड़ती है।',
  },
  {
    key: 'twilight',
    keywords: [
      'shaam',
      'sandhya',
      'ghat',
      'ganga',
      'nadi',
      'deep',
      'samay',
      'waqt',
      'bhakti',
      'prabhu',
      'शाम',
      'संध्या',
      'घाट',
      'गंगा',
      'दीप',
      'समय',
      'वक़्त',
      'प्रभु',
      'राम',
    ],
    moods: ['शांत', 'भक्ति', 'दर्शन'],
    forms: ['दोहा', 'गीत', 'नज़्म'],
    reasonTemplate: 'गोधूलि बेला और तैरते दीपों की शांत लय कविता के चिंतनशील स्वर को गहराती है।',
  },
  {
    key: 'autumn',
    keywords: [
      'patjhad',
      'patte',
      'udaas',
      'waqt',
      'yaadein',
      'chinar',
      'vidroh',
      'aandhi',
      'पतझड़',
      'पत्ते',
      'उदास',
      'यादें',
      'आँधी',
      'टूट',
    ],
    moods: ['करुण', 'विद्रोह', 'विरह', 'प्रकृति'],
    forms: ['मुक्तछंद', 'नज़्म'],
    reasonTemplate: 'झरते सुनहरे पत्तों की पगडंडी समय के बदलाव और एकाकी संघर्ष का बिंब रचती है।',
  },
  {
    key: 'riverboat',
    keywords: [
      'nadi',
      'naav',
      'kinara',
      'lahar',
      'sagar',
      'jeevan',
      'zindagi',
      'paani',
      'माँझी',
      'नदी',
      'नाव',
      'किनारा',
      'लहर',
      'जीवन',
      'ज़िंदगी',
    ],
    moods: ['शांत', 'दर्शन', 'प्रकृति'],
    forms: ['दोहा', 'मुक्तछंद', 'गीत'],
    reasonTemplate: 'कोहरे में बँधी शांत नाव जीवन की यात्रा और मौन स्वीकृति के भाव को प्रतिबिंबित करती है।',
  },
  {
    key: 'moonlight',
    keywords: [
      'chandni',
      'gaon',
      'khet',
      'bargad',
      'mitti',
      'dharti',
      'desh',
      'ghar',
      'चाँदनी',
      'गाँव',
      'खेत',
      'बरगद',
      'मिट्टी',
      'धरती',
      'घर',
    ],
    moods: ['प्रकृति', 'शांत', 'उल्लास'],
    forms: ['गीत', 'दोहा', 'नज़्म'],
    reasonTemplate: 'चाँदनी और खुले मैदान का विस्तार रचना की धरती-सी सहज संवेदना से मेल खाता है।',
  },
  {
    key: 'dawn',
    keywords: [
      'subah',
      'bhor',
      'pahaad',
      'parvat',
      'barf',
      'kohra',
      'aatma',
      'roshni',
      'umeed',
      'सुबह',
      'भोर',
      'पहाड़',
      'बर्फ़',
      'कोहरा',
      'आत्मा',
      'रोशनी',
      'उम्मीद',
    ],
    moods: ['शांत', 'दर्शन', 'प्रकृति', 'उल्लास'],
    forms: ['मुक्तछंद', 'गीत'],
    reasonTemplate: 'भोर की नीरवता और धुंध से झाँकती चोटियाँ आत्म-चिंतन और नई स्पष्टता का संकेत देती हैं।',
  },
  {
    key: 'spring',
    keywords: [
      'phool',
      'khushi',
      'muskan',
      'hasna',
      'basant',
      'gulmohar',
      'rang',
      'utsav',
      'naya',
      'फूल',
      'खुशी',
      'मुस्कान',
      'बसंत',
      'रंग',
      'उत्सव',
      'नया',
    ],
    moods: ['उल्लास', 'शृंगार', 'प्रकृति'],
    forms: ['गीत', 'ग़ज़ल'],
    reasonTemplate: 'खिलते गुलमोहर और सुनहरी धूप रचना के कोमल व उजले पक्ष को सुंदर ढंग से सँवारते हैं।',
  },
];

const PRESET_MAP = new Map(SCENERY_PRESETS.map((p) => [p.key, p]));

export function buildLocalSceneryOptions(params: {
  title: string;
  form: PoemForm;
  moods: string[];
  lines: string[];
}): {
  options: SceneryOption[];
  sceneryCaption: string;
  sceneryMood: string;
  sceneryUrl: string;
} {
  const combinedText = `${params.title} ${params.lines.join(' ')}`.toLowerCase();
  const moodSet = new Set(params.moods);

  const ranked = SCENE_DESCRIPTORS.map((desc, idx) => {
    let score = 0;
    for (const kw of desc.keywords) {
      if (combinedText.includes(kw.toLowerCase())) {
        score += 4;
      }
    }
    for (const mood of desc.moods) {
      if (moodSet.has(mood)) {
        score += 3;
      }
    }
    if (desc.forms.includes(params.form)) {
      score += 2;
    }
    // Slight deterministic tie-breaker so varied verses still get balanced choices
    const tieBreaker = (combinedText.length + idx * 7) % 3;
    return {
      desc,
      score: score * 10 + (score > 0 ? tieBreaker : 0) - idx * 0.1,
    };
  }).sort((a, b) => b.score - a.score);

  const selectedFour = ranked.slice(0, 4);
  const options: SceneryOption[] = selectedFour.map(({ desc }) => {
    const preset = PRESET_MAP.get(desc.key) ?? SCENERY_PRESETS[0];
    return {
      key: preset.key,
      title: preset.label,
      sceneryCaption: preset.caption,
      sceneryUrl: preset.url,
      reason: desc.reasonTemplate,
    };
  });

  const primary = options[0];
  return {
    options,
    sceneryCaption: primary.sceneryCaption,
    sceneryMood: primary.key,
    sceneryUrl: primary.sceneryUrl,
  };
}

export function buildLocalPoeticAnalysis(poem: Poem): PoeticAnalysis {
  const moodsLabel = poem.moods.length > 0 ? poem.moods.join(', ') : 'शांत व चिंतनशील';
  const openingLine = poem.lines[0] || poem.title;
  const closingLine = poem.lines[poem.lines.length - 1] || openingLine;

  return {
    bhavarth: `“${poem.title}” रचना में ${poem.poetName || 'कवि'} ने “${openingLine}” से लेकर “${closingLine}” तक मानवीय संवेदना और अंतर्मन की अनुभूति को सहज शब्दों में पिरोया है। पूरी रचना में ${moodsLabel} का स्वर पाठक को सीधे अपने भाव-संसार से जोड़ता है।`,
    ras: `${moodsLabel} रस`,
    chhandCraft: `यह ${poem.language} भाषा की ${poem.form} विधा में रचित रचना है, जिसमें पंक्तियों की स्वाभाविक लय, सधी हुई गति और आत्मीय प्रवाह भाव को प्रभावी ढंग से आगे बढ़ाता है।`,
    alankar: [
      {
        name: 'बिंब-विधान',
        explanation: 'रचना के शब्द मन के भीतर एक सजीव दृश्य और भावात्मक वातावरण निर्मित करते हैं।',
      },
      {
        name: 'अनुप्रास व नाद-सौंदर्य',
        explanation: 'समान ध्वनियों और लयात्मक शब्दों के दोहराव से पंक्तियों में संगीतात्मक आकर्षण बनता है।',
      },
    ],
    farhang: [
      { word: poem.form, meaning: 'काव्य रचना की विशिष्ट शैली व परंपरागत रूप' },
      { word: 'संवेदना', meaning: 'मन के भीतर उपजने वाली गहरी अनुभूति व सहानुभूति' },
    ],
  };
}

export function buildLocalRecommendations(
  preferredMoods: string[],
  preferredForms: PoemForm[],
  poems: Poem[]
): CuratedRecommendation[] {
  const moodSet = new Set(preferredMoods);
  const formSet = new Set(preferredForms);

  const scored = poems.map((poem) => {
    const matchedMoods = poem.moods.filter((m) => moodSet.has(m));
    const formMatched = formSet.has(poem.form);
    const score = matchedMoods.length * 3 + (formMatched ? 2 : 0);
    return { poem, matchedMoods, formMatched, score };
  });

  scored.sort((a, b) => b.score - a.score);

  return scored.slice(0, 4).map(({ poem, matchedMoods, formMatched }) => {
    let reason = 'आपकी साहित्यिक रुचि के अनुरूप इस रचना की संवेदना और शिल्प पठनीय हैं।';
    if (matchedMoods.length > 0 && formMatched) {
      reason = `यह ${poem.form} आपकी पसंदीदा “${matchedMoods.join(', ')}” मनःस्थिति से गहराई से जुड़ती है।`;
    } else if (matchedMoods.length > 0) {
      reason = `इसमें “${matchedMoods.join(', ')}” भाव का सुंदर निर्वाह हुआ है।`;
    } else if (formMatched) {
      reason = `यह आपकी चुनी हुई ${poem.form} विधा की एक विशिष्ट रचना है।`;
    }
    return {
      poemId: poem.id,
      reason,
    };
  });
}

export function formatReadableAppError(err: unknown, fallback: string): string {
  if (!(err instanceof Error)) return fallback;
  const msg = err.message.trim();
  if (!msg) return fallback;

  if (msg.startsWith('{') && msg.includes('"operationType"')) {
    try {
      const parsed = JSON.parse(msg) as { error?: string };
      const inner = (parsed.error || '').toLowerCase();
      if (inner.includes('permission')) {
        return 'डेटाबेस अनुमति पूरी नहीं हुई। कृपया पुनः लॉगिन करके प्रयास करें।';
      }
      if (inner.includes('offline') || inner.includes('network')) {
        return 'इंटरनेट या सर्वर संपर्क उपलब्ध नहीं है। कृपया नेटवर्क जाँचकर पुनः प्रयास करें।';
      }
      return fallback;
    } catch {
      return fallback;
    }
  }

  if (msg.includes('not valid JSON') || msg.includes('Unexpected token')) {
    return fallback;
  }
  return msg;
}
