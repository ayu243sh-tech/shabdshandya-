import { SCENERY_PRESETS } from '../data/curatedPoems';
import {
  CuratedRecommendation,
  EveningReflectionResult,
  MusicalArrangementPlan,
  Poem,
  PoemForm,
  PoeticAnalysis,
  RagaKey,
  SacredPrayer,
  SceneryOption,
} from '../types/poetry';
import { RAGA_PRESETS, TAAL_LABELS } from '../data/ragaPresets';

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
      'duze',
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
    key: 'crossroads',
    keywords: [
      'raah',
      'rasta',
      'bheed',
      'man',
      'marzi',
      'apne',
      'kaun',
      'adhe',
      'aadhe',
      'chauraha',
      'shehar',
      'राह',
      'रास्ता',
      'भीड़',
      'शहर',
      'मंज़िल',
      'दिशा',
    ],
    moods: ['विद्रोह', 'दर्शन', 'करुण', 'शांत'],
    forms: ['नज़्म', 'मुक्तछंद', 'ग़ज़ल'],
    reasonTemplate: 'धुँधलके के चौराहे पर अपनी-अपनी राह चलते लोग और अकेले खड़े मन का सशक्त बिंब।',
  },
  {
    key: 'mirror',
    keywords: [
      'aaina',
      'aina',
      'chehra',
      'sach',
      'apne',
      'man',
      'dil',
      'dil',
      'khud',
      'rooh',
      'आईना',
      'चेहरा',
      'सच',
      'अंतर्मन',
      'ख़ुद',
      'दीया',
    ],
    moods: ['दर्शन', 'विरह', 'करुण', 'शांत'],
    forms: ['ग़ज़ल', 'नज़्म', 'दोहा'],
    reasonTemplate: 'पुराने आईने और झिलमिलाते दीये में झाँकती आत्म-चिंतन और अनकही सच्चाई की झलक।',
  },
  {
    key: 'letters',
    keywords: [
      'khat',
      'chitthi',
      'yaad',
      'gulab',
      'lafz',
      'baat',
      'wada',
      'pyar',
      'ishq',
      'ख़त',
      'चिट्ठी',
      'याद',
      'गुलाब',
      'वादा',
      'बात',
    ],
    moods: ['विरह', 'शृंगार', 'करुण'],
    forms: ['ग़ज़ल', 'नज़्म', 'गीत'],
    reasonTemplate: 'पुरानी चिट्ठियों और सूखे गुलाब की स्मृति पंक्तियों की आत्मीय पीड़ा को जीवंत करती है।',
  },
  {
    key: 'birds',
    keywords: [
      'parinde',
      'panchi',
      'aasman',
      'aakash',
      'udna',
      'pankh',
      'shaam',
      'ghar',
      'azadi',
      'परिंदे',
      'पक्षी',
      'आकाश',
      'उड़ान',
      'पंख',
      'शाम',
      'घर',
    ],
    moods: ['प्रकृति', 'उल्लास', 'शांत', 'विद्रोह'],
    forms: ['गीत', 'मुक्तछंद', 'नज़्म'],
    reasonTemplate: 'साँझ के आकाश में उड़ते परिंदे मन की मुक्ति, उड़ान और घर लौटने की आकांक्षा दिखाते हैं।',
  },
  {
    key: 'trainrain',
    keywords: [
      'safar',
      'rail',
      'train',
      'khidki',
      'barish',
      'boond',
      'door',
      'yaad',
      'सफ़र',
      'रेल',
      'खिड़की',
      'बारिश',
      'बूँद',
      'दूर',
    ],
    moods: ['विरह', 'प्रकृति', 'करुण'],
    forms: ['नज़्म', 'गीत', 'मुक्तछंद'],
    reasonTemplate: 'भीगी रेल-खिड़की से पीछे छूटता संसार सफ़र, स्मृति और समय के प्रवाह का प्रतीक है।',
  },
  {
    key: 'fogbench',
    keywords: [
      'intezaar',
      'akela',
      'khali',
      'kohra',
      'subah',
      'thand',
      'maun',
      'waqt',
      'इंतज़ार',
      'खाली',
      'कोहरा',
      'सुबह',
      'मौन',
      'वक़्त',
    ],
    moods: ['शांत', 'विरह', 'करुण', 'दर्शन'],
    forms: ['मुक्तछंद', 'नज़्म'],
    reasonTemplate: 'कोहरे में खड़ी खाली बेंच प्रतीक्षा, मौन और ठहरे हुए समय की मार्मिक अनुभूति कराती है।',
  },
  {
    key: 'lanternalley',
    keywords: [
      'gali',
      'raat',
      'shehar',
      'raah',
      'musafir',
      'akela',
      'bheed',
      'sabne',
      'गली',
      'शहर',
      'मुसाफ़िर',
      'अकेला',
      'राह',
    ],
    moods: ['विरह', 'करुण', 'विद्रोह', 'शांत'],
    forms: ['ग़ज़ल', 'नज़्म'],
    reasonTemplate: 'भीगी गली में मद्धिम लालटेनों के बीच आगे बढ़ता एकाकी राही कविता के स्वर से जुड़ता है।',
  },
  {
    key: 'sitar',
    keywords: [
      'raag',
      'rag',
      'geet',
      'sangeet',
      'sur',
      'saaz',
      'sitar',
      'kamal',
      'राग',
      'गीत',
      'संगीत',
      'सुर',
      'साज़',
      'सितार',
      'कमल',
    ],
    moods: ['शांत', 'शृंगार', 'उल्लास', 'दर्शन'],
    forms: ['गीत', 'ग़ज़ल', 'नज़्म'],
    reasonTemplate: 'साँझ के दालान में रखा सितार और कमल सरोवर कविता के “अपने-अपने राग” और लय से मिलता है।',
  },
  {
    key: 'jasmine',
    keywords: [
      'chand',
      'raat',
      'khushboo',
      'phool',
      'pyar',
      'ishq',
      'chandni',
      'चाँद',
      'रात',
      'ख़ुशबू',
      'फूल',
      'प्यार',
      'इश्क़',
    ],
    moods: ['शृंगार', 'शांत', 'प्रकृति'],
    forms: ['ग़ज़ल', 'गीत'],
    reasonTemplate: 'चाँदनी रात में खिली रातरानी और खुली खिड़की की रोशनी कोमल भावनाओं को निखारती है।',
  },
  {
    key: 'dunes',
    keywords: [
      'safar',
      'dharti',
      'ret',
      'karwan',
      'manzil',
      'duniya',
      'zindagi',
      'सफ़र',
      'रेत',
      'कारवाँ',
      'मंज़िल',
      'दुनिया',
      'ज़िंदगी',
    ],
    moods: ['दर्शन', 'विरह', 'विद्रोह'],
    forms: ['मुक्तछंद', 'नज़्म', 'दोहा'],
    reasonTemplate: 'विशाल मरुस्थल और दूर जाता काफ़िला जीवन की अनंत यात्रा और अस्तित्वगत सोच को उभारता है।',
  },
  {
    key: 'teastall',
    keywords: [
      'subah',
      'chai',
      'gaon',
      'log',
      'duniya',
      'garam',
      'miti',
      'सुबह',
      'चाय',
      'गाँव',
      'लोग',
      'दुनिया',
      'मिट्टी',
    ],
    moods: ['शांत', 'उल्लास', 'दर्शन'],
    forms: ['मुक्तछंद', 'नज़्म', 'दोहा'],
    reasonTemplate: 'भोर के कोहरे में कुल्हड़ की गर्माहट सहज मानवीय जीवन और यथार्थ से कविता को जोड़ती है।',
  },
  {
    key: 'banyanbells',
    keywords: [
      'mandir',
      'ghanti',
      'prabhu',
      'bhakti',
      'isha',
      'ram',
      'bargad',
      'dhoop',
      'मंदिर',
      'घंटी',
      'प्रभु',
      'भक्ति',
      'ईश्वर',
      'राम',
      'बरगद',
    ],
    moods: ['शांत', 'दर्शन', 'करुण'],
    forms: ['दोहा', 'गीत', 'नज़्म'],
    reasonTemplate: 'बरगद पर टँगी घंटियों और सांध्य धूप की आभा में गहरी आध्यात्मिक शांति झलकती है।',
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
    moods: ['शांत', 'दर्शन'],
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
  excludeKeys?: string[];
  variationSeed?: number;
}): {
  options: SceneryOption[];
  sceneryCaption: string;
  sceneryMood: string;
  sceneryUrl: string;
} {
  const combinedText = `${params.title} ${params.lines.join(' ')}`.toLowerCase();
  const moodSet = new Set(params.moods);
  const excludeSet = new Set(params.excludeKeys || []);
  const seed = params.variationSeed || 0;

  let candidateDescs = SCENE_DESCRIPTORS.filter((d) => !excludeSet.has(d.key));
  if (candidateDescs.length < 4) {
    const recentFour = new Set((params.excludeKeys || []).slice(-4));
    const fallbackPool = SCENE_DESCRIPTORS.filter(
      (d) => !recentFour.has(d.key) && excludeSet.has(d.key)
    );
    candidateDescs = [...candidateDescs, ...fallbackPool];
  }

  const ranked = candidateDescs
    .map((desc, idx) => {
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
      // Subtle rotation on repeated requests so ties always surface fresh designs
      const rotationBoost = ((idx + seed * 5) % candidateDescs.length) * 0.15;
      return {
        desc,
        score: score * 10 + rotationBoost,
      };
    })
    .sort((a, b) => b.score - a.score);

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

// --- Hinglish / Roman Hindi -> Pure Devanagari Local Transliterator ---
const HINGLISH_SMS_NORMALIZATIONS: Array<[RegExp, string]> = [
  [/\bwhi\b/gi, 'wahi'],
  [/\bnhi\b/gi, 'nahi'],
  [/\bnaahi\b/gi, 'nahi'],
  [/\bduze\b/gi, 'dooje'],
  [/\bduje\b/gi, 'dooje'],
  [/\baallape\b/gi, 'alaape'],
  [/\ballape\b/gi, 'alaape'],
  [/\badhe\b/gi, 'aadhe'],
  [/\bkam\b/gi, 'kaam'],
  [/\bkuchh\b/gi, 'kuch'],
  [/\bkyu\b/gi, 'kyon'],
  [/\bjb\b/gi, 'jab'],
  [/\btb\b/gi, 'tab'],
  [/\bsb\b/gi, 'sab'],
  [/\bhr\b/gi, 'har'],
  [/\bphr\b/gi, 'phir'],
  [/\bkhin\b/gi, 'kahin'],
  [/\bmein\b/gi, 'mein'],
  [/\bhain\b/gi, 'hain'],
  [/\bpeeda\b/gi, 'peeda'],
];

const CURATED_WORD_DICTIONARY: Record<string, string> = {
  sabne: 'सबने',
  apni: 'अपनी',
  apne: 'अपने',
  apna: 'अपना',
  marzi: 'मर्ज़ी',
  thopi: 'थोपी',
  hi: 'ही',
  raag: 'राग',
  rag: 'राग',
  alaape: 'अलापे',
  alape: 'अलापे',
  hai: 'है',
  hain: 'हैं',
  jiske: 'जिसके',
  jiski: 'जिसकी',
  jiska: 'जिसका',
  man: 'मन',
  mein: 'में',
  me: 'में',
  jo: 'जो',
  aaya: 'आया',
  wahi: 'वही',
  kaam: 'काम',
  kaje: 'काजे',
  kaaje: 'काजे',
  dooje: 'दूजे',
  ki: 'की',
  ke: 'के',
  ka: 'का',
  ko: 'को',
  se: 'से',
  peeda: 'पीड़ा',
  kaun: 'कौन',
  jane: 'जाने',
  jaane: 'जाने',
  samjhe: 'समझे',
  sab: 'सब',
  aadhe: 'आधे',
  dil: 'दिल',
  dard: 'दर्द',
  ishq: 'इश्क़',
  pyar: 'प्यार',
  pyaar: 'प्यार',
  mohabbat: 'मोहब्बत',
  raat: 'रात',
  chand: 'चाँद',
  subah: 'सुबह',
  shaam: 'शाम',
  zindagi: 'ज़िंदगी',
  waqt: 'वक़्त',
  khushi: 'ख़ुशी',
  aansu: 'आँसू',
  khamosh: 'ख़ामोश',
  tanhai: 'तन्हाई',
  yaad: 'याद',
  yaadein: 'यादें',
  safar: 'सफ़र',
  raah: 'राह',
  duniya: 'दुनिया',
  tum: 'तुम',
  hum: 'हम',
  main: 'मैं',
  aur: 'और',
  par: 'पर',
  kya: 'क्या',
  kyon: 'क्यों',
  nahi: 'नहीं',
  phir: 'फिर',
  bhi: 'भी',
  kuch: 'कुछ',
};

function normalizeRomanLineForDevanagari(text: string): string {
  let out = text;
  for (const [pattern, replacement] of HINGLISH_SMS_NORMALIZATIONS) {
    out = out.replace(pattern, replacement);
  }
  return out;
}

function isAlreadyDevanagari(text: string): boolean {
  const devanagariMatches = text.match(/[\u0900-\u097F]/g) || [];
  const latinMatches = text.match(/[a-zA-Z]/g) || [];
  return devanagariMatches.length > 0 && latinMatches.length === 0;
}

async function googleInputToolsTransliterateLine(rawLine: string): Promise<string | null> {
  const trimmed = rawLine.trim();
  if (!trimmed || isAlreadyDevanagari(trimmed)) return rawLine;

  const normalized = normalizeRomanLineForDevanagari(trimmed);
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 4500);
    const url = `https://inputtools.google.com/request?text=${encodeURIComponent(
      normalized
    )}&itc=hi-t-i0-und&num=1&cp=0&cs=1&ie=utf-8&oe=utf-8`;
    const res = await fetch(url, { signal: controller.signal });
    clearTimeout(timer);
    if (!res.ok) return null;

    const json = (await res.json()) as unknown;
    if (
      Array.isArray(json) &&
      json[0] === 'SUCCESS' &&
      Array.isArray(json[1]) &&
      Array.isArray(json[1][0]) &&
      Array.isArray(json[1][0][1]) &&
      typeof json[1][0][1][0] === 'string'
    ) {
      return json[1][0][1][0];
    }
    return null;
  } catch {
    return null;
  }
}

function offlinePhoneticWordToDevanagari(word: string): string {
  const lower = word.toLowerCase();
  if (CURATED_WORD_DICTIONARY[lower]) {
    return CURATED_WORD_DICTIONARY[lower];
  }

  // Fallback simple syllable transliterator for offline edge cases
  const consonants: Array<[string, string]> = [
    ['ksh', 'क्ष'],
    ['gya', 'ज्ञ'],
    ['kh', 'ख'],
    ['gh', 'घ'],
    ['chh', 'छ'],
    ['ch', 'च'],
    ['jh', 'झ'],
    ['th', 'थ'],
    ['dh', 'ध'],
    ['ph', 'फ'],
    ['bh', 'भ'],
    ['sh', 'श'],
    ['k', 'क'],
    ['g', 'ग'],
    ['j', 'ज'],
    ['t', 'त'],
    ['d', 'द'],
    ['n', 'न'],
    ['p', 'प'],
    ['f', 'फ़'],
    ['b', 'ब'],
    ['m', 'म'],
    ['y', 'य'],
    ['r', 'र'],
    ['l', 'ल'],
    ['v', 'व'],
    ['w', 'व'],
    ['s', 'स'],
    ['h', 'ह'],
    ['z', 'ज़'],
  ];
  const vowelsStart: Array<[string, string]> = [
    ['aa', 'आ'],
    ['ai', 'ऐ'],
    ['au', 'औ'],
    ['ee', 'ई'],
    ['oo', 'ऊ'],
    ['a', 'अ'],
    ['i', 'इ'],
    ['u', 'उ'],
    ['e', 'ए'],
    ['o', 'ओ'],
  ];
  const matras: Array<[string, string]> = [
    ['aa', 'ा'],
    ['ai', 'ै'],
    ['au', 'ौ'],
    ['ee', 'ी'],
    ['oo', 'ू'],
    ['a', ''],
    ['i', 'ि'],
    ['u', 'ु'],
    ['e', 'े'],
    ['o', 'ो'],
  ];

  let idx = 0;
  let result = '';
  let lastWasConsonant = false;

  while (idx < lower.length) {
    if (!/[a-z]/.test(lower[idx])) {
      result += lower[idx];
      idx++;
      lastWasConsonant = false;
      continue;
    }

    if (lastWasConsonant) {
      const m = matras.find(([k]) => lower.startsWith(k, idx));
      if (m) {
        result += m[1];
        idx += m[0].length;
        lastWasConsonant = false;
        continue;
      }
    } else {
      const v = vowelsStart.find(([k]) => lower.startsWith(k, idx));
      if (v) {
        result += v[1];
        idx += v[0].length;
        lastWasConsonant = false;
        continue;
      }
    }

    const c = consonants.find(([k]) => lower.startsWith(k, idx));
    if (c) {
      if (lastWasConsonant) {
        result += '्';
      }
      result += c[1];
      idx += c[0].length;
      lastWasConsonant = true;
      continue;
    }

    result += lower[idx];
    idx++;
    lastWasConsonant = false;
  }

  return result;
}

function offlineFallbackTransliterateLine(rawLine: string): string {
  const normalized = normalizeRomanLineForDevanagari(rawLine);
  return normalized.replace(/[a-zA-Z]+/g, (token) => offlinePhoneticWordToDevanagari(token));
}

export async function transliterateHinglishToHindiLocal(params: {
  title: string;
  lines: string[];
}): Promise<{ titleHindi: string; linesHindi: string[] }> {
  const convertOne = async (text: string): Promise<string> => {
    if (!text.trim() || isAlreadyDevanagari(text)) return text;
    const remote = await googleInputToolsTransliterateLine(text);
    if (remote) return remote;
    return offlineFallbackTransliterateLine(text);
  };

  const [titleHindi, linesHindi] = await Promise.all([
    convertOne(params.title),
    Promise.all(params.lines.map((l) => convertOne(l))),
  ]);

  return { titleHindi, linesHindi };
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

export function buildLocalMusicalPlan(poem: Poem): MusicalArrangementPlan {
  const joined = `${poem.title} ${poem.moods.join(' ')} ${poem.lines.join(' ')}`;
  let ragaKey: RagaKey = 'yaman';

  if (
    poem.moods.includes('विरह') ||
    poem.moods.includes('करुण') ||
    /दर्द|आँसू|याद|बिछड़|ख़त|इंतज़ार|अधूरा|पीड़ा/.test(joined)
  ) {
    ragaKey = 'bhairavi';
  } else if (
    poem.moods.includes('विद्रोह') ||
    /आग|क्रांति|जंग|तलवार|तूफ़ान|अँधेरा|ललकार/.test(joined)
  ) {
    ragaKey = 'malkauns';
  } else if (
    poem.moods.includes('प्रकृति') ||
    /नदी|पहाड़|बर्फ़|बरगद|सावन|बारिश|चाँद|भोर|सरसों/.test(joined)
  ) {
    ragaKey = 'pahadi';
  } else if (
    /कबीर|ईश्वर|साधु|भक्ति|दीया|घाट|स्वाँस|प्रार्थना/.test(joined)
  ) {
    ragaKey = 'bhairav';
  } else if (poem.moods.includes('दर्शन') || poem.moods.includes('शांत')) {
    ragaKey = 'darbari';
  } else if (poem.moods.includes('शृंगार') || poem.moods.includes('उल्लास')) {
    ragaKey = 'yaman';
  }

  const preset = RAGA_PRESETS[ragaKey];
  const taal = poem.form === 'ग़ज़ल' ? 'dadra' : poem.form === 'दोहा' ? 'rupak' : preset.defaultTaal;
  const taalInfo = TAAL_LABELS[taal];
  const voiceName = ragaKey === 'darbari' || ragaKey === 'malkauns' ? 'Charon' : 'Kore';

  const cadenceLines = poem.lines.map((line) => {
    const trimmed = line.trim();
    if (!trimmed) return trimmed;
    if (/[।,!?.—…]$/.test(trimmed)) return trimmed;
    return `${trimmed}…`;
  });

  return {
    ragaKey,
    ragaName: preset.nameHi,
    rasLabel: poem.moods.length > 0 ? `${poem.moods.slice(0, 2).join(' व ')} रस` : 'शांत काव्य रस',
    tempoBpm: preset.defaultTempoBpm,
    taal,
    taalName: taalInfo.nameHi,
    instrument: preset.defaultInstrument,
    voiceName,
    speechStyle:
      ragaKey === 'bhairavi' || ragaKey === 'darbari'
        ? 'Deeply soulful, unhurried Hindi-Urdu mushaira recitation in a tender, reflective mood with lingering pauses between couplets.'
        : 'Melodic, lyrical, warmly expressive Hindi poetry recitation with rhythmic cadence, gentle pitch contour, and graceful pauses.',
    poeticDirectionNote: `रचना के “${poem.moods.join(' / ') || 'शांत'}” भाव और ${poem.form} की लय के अनुसार ${preset.nameHi} (${preset.moodSummaryHi}) तथा ${taalInfo.nameHi} की संगत चुनी गई है।`,
    cadenceLines,
    sargamMelody: preset.defaultBandish,
    source: 'local',
  };
}

export function buildLocalEveningReflection(
  prayer: SacredPrayer,
  feelingNote?: string
): EveningReflectionResult {
  const notePart = feelingNote?.trim()
    ? `आपकी “${feelingNote.trim()}” की अनुभूति को कोमलता से स्वीकार करते हुए, `
    : '';
  return {
    reflectionHi: `${notePart}${prayer.traditionLabelHi} परंपरा की “${prayer.title}” हमें याद दिलाती है कि दिन भर की दौड़ के बाद रुकना और साँस लेना भी एक साधना है। इस संध्या वेला में हर चिंता को धीरे-धीरे ढलती रोशनी के साथ विदा करें।`,
    affirmationHi: 'हर श्वास के साथ मेरा मन हल्का, शांत और करुणामय हो रहा है।',
    suggestedBreathCycles: 4,
    source: 'local',
  };
}


