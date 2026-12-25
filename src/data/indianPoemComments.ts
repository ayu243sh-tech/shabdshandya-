import { Critique, CritiqueAspect, Poem } from '../types/poetry';

interface ReaderPersona {
  name: string;
  city: string;
}

const INDIAN_READERS: ReaderPersona[] = [
  { name: 'आरव शर्मा', city: 'लखनऊ' },
  { name: 'प्रिया वर्मा', city: 'प्रयागराज' },
  { name: 'रोहन कुलकर्णी', city: 'पुणे' },
  { name: 'अनन्या अय्यर', city: 'चेन्नई' },
  { name: 'मोहम्मद तारिक़', city: 'अलीगढ़' },
  { name: 'नेहा राजपूत', city: 'जयपुर' },
  { name: 'सिद्धार्थ नायर', city: 'कोच्चि' },
  { name: 'कविता जोशी', city: 'देहरादून' },
  { name: 'देवांश तिवारी', city: 'वाराणसी' },
  { name: 'मीरा देशमुख', city: 'नागपुर' },
  { name: 'हर्षवर्धन सिंह', city: 'आगरा' },
  { name: 'स्नेहा चटर्जी', city: 'कोलकाता' },
  { name: 'कबीर मल्होत्रा', city: 'दिल्ली' },
  { name: 'पूजा मिश्रा', city: 'कानपुर' },
  { name: 'आदित्य सक्सेना', city: 'भोपाल' },
  { name: 'ऋतु बंसल', city: 'चंडीगढ़' },
  { name: 'निखिल दुबे', city: 'गोरखपुर' },
  { name: 'तन्वी गुप्ता', city: 'इंदौर' },
  { name: 'इमरान सिद्दीक़ी', city: 'हैदराबाद' },
  { name: 'श्रुति पांडेय', city: 'अयोध्या' },
  { name: 'अक्षत जैन', city: 'उदयपुर' },
  { name: 'दीपिका यादव', city: 'नोएडा' },
  { name: 'विवेक राठौर', city: 'ग्वालियर' },
  { name: 'साक्षी अग्रवाल', city: 'मेरठ' },
  { name: 'कार्तिक मेनन', city: 'बेंगलुरु' },
  { name: 'निधि त्रिपाठी', city: 'सुलतानपुर' },
  { name: 'फ़रहान अंसारी', city: 'रामपुर' },
  { name: 'गौरी पाटिल', city: 'मुंबई' },
  { name: 'मयंक शुक्ला', city: 'बरेली' },
  { name: 'अर्पिता सेन', city: 'सिलीगुड़ी' },
  { name: 'प्रणव भट्ट', city: 'अहमदाबाद' },
  { name: 'सुहानी चौधरी', city: 'रोहतक' },
  { name: 'यशवर्धन गोयल', city: 'गाज़ियाबाद' },
  { name: 'राधिका शर्मा', city: 'शिमला' },
  { name: 'अभिषेक मौर्य', city: 'जौनपुर' },
  { name: 'काजल सिंह', city: 'पटना' },
  { name: 'आयुषी श्रीवास्तव', city: 'झाँसी' },
  { name: 'ज़ोया ख़ान', city: 'भोपाल' },
  { name: 'राहुल कटियार', city: 'मथुरा' },
  { name: 'अनामिका मिश्रा', city: 'रायबरेली' },
  { name: 'शशांक द्विवेदी', city: 'रीवा' },
  { name: 'तनुश्री घोष', city: 'राँची' },
  { name: 'विक्रांत सोलंकी', city: 'जोधपुर' },
  { name: 'पलक निगम', city: 'फ़ैज़ाबाद' },
  { name: 'सौरभ कश्यप', city: 'हरिद्वार' },
  { name: 'ईशा भारद्वाज', city: 'गुरुग्राम' },
  { name: 'अमनदीप कौर', city: 'अमृतसर' },
  { name: 'तेजस पारेख', city: 'सूरत' },
];

interface SeedCommentSpec {
  readerIdx: number;
  aspect: CritiqueAspect;
  body: string;
  hoursAgo: number;
  lineIndex?: number;
}

const CUSTOM_COMMENTS_BY_POEM: Record<string, SeedCommentSpec[]> = {
  'ek-ladka-mohabbat-ek-ladke-ki': [
    {
      readerIdx: 12,
      aspect: 'भाव',
      body: '“ये दुनिया गुनगुनाएगी मोहब्बत एक लड़के की” — वाह भाई, क्या शुरुआत जोड़ी है! सच में पढ़ते वक़्त ग़ज़ब का सुकून और सच्चाई महसूस हुई।',
      hoursAgo: 2,
      lineIndex: 3,
    },
    {
      readerIdx: 1,
      aspect: 'शब्द-चयन',
      body: 'Bahut hi gehri aur dil ko chhoo lene wali nazm hai. Har ladke ki khamoshi ko itne khoobsurat alfaazon me piroya hai.',
      hoursAgo: 5,
      lineIndex: 0,
    },
    {
      readerIdx: 4,
      aspect: 'छंद-लय',
      body: 'रदीफ़ और क़ाफ़िए का सधाव कमाल का है। पहली चार पंक्तियों ने तो पूरी कविता का मिज़ाज ही और भी बुलंद कर दिया। दाद कुबूल करें!',
      hoursAgo: 11,
      lineIndex: 1,
    },
    {
      readerIdx: 19,
      aspect: 'विमर्श',
      body: 'अक्सर हम सिर्फ़ शिकायतें पढ़ते हैं, पर यहाँ आत्मसम्मान और एकतरफ़ा शिद्दत दोनों को बहुत शालीनता से रखा गया है। बार-बार पढ़ने लायक।',
      hoursAgo: 19,
    },
    {
      readerIdx: 27,
      aspect: 'बिंब',
      body: 'Padhte hi laga jaise koi raat ke sannate me apne dil ki baat kagaz pe utaar raha ho. Sachchi aur behtareen rachna.',
      hoursAgo: 28,
    },
  ],
  'ek-ladka-fir-mile-toh-kaise-milenge': [
    {
      readerIdx: 13,
      aspect: 'भाव',
      body: 'प्री-बोर्ड्स, स्क्रिबिल डे और फ़ेयरवेल वाला ज़िक्र पढ़कर पूरा स्कूल दौर आँखों के सामने आ गया… “जानकर भी अजनबी बन जाएँगे”, दिल भारी कर दिया।',
      hoursAgo: 1,
      lineIndex: 4,
    },
    {
      readerIdx: 8,
      aspect: 'विमर्श',
      body: 'Ye sach me har us insaan ki kahani hai jo saal badalne ke saath kisi khaas se door ho gaya ho aur roz samne aakar bhi chup rehna pade.',
      hoursAgo: 4,
    },
    {
      readerIdx: 17,
      aspect: 'बिंब',
      body: 'स्क्रिबिल डे की सफ़ेद शर्ट और अनकही ख़ामोशी वाला बिंब बहुत तगड़ा है। सर्दियों की इस शाम में बिल्कुल सही वक़्त पर पढ़ी ये कविता।',
      hoursAgo: 9,
    },
    {
      readerIdx: 22,
      aspect: 'छंद-लय',
      body: 'सरल भाषा होते हुए भी गहराई बिल्कुल कम नहीं हुई। आख़िरी पंक्तियों तक लय और दर्द एक साथ चलते हैं। बहुत खूब!',
      hoursAgo: 16,
    },
    {
      readerIdx: 35,
      aspect: 'भाव',
      body: 'Sach bolun toh aankhein nam ho gayin. Farewell pe aankhein churana sabse mushkil hota hai… bahut dil se likha hai.',
      hoursAgo: 26,
    },
  ],
  'classic-ghalib-dil-e-nadan': [
    {
      readerIdx: 18,
      aspect: 'शब्द-चयन',
      body: 'मिर्ज़ा ग़ालिब का यह कलाम जितनी बार पढ़िए, हर बार कोई नया मानी निकलकर आता है। “आख़िर इस दर्द की दवा क्या है” — लाजवाब।',
      hoursAgo: 3,
      lineIndex: 1,
    },
    {
      readerIdx: 11,
      aspect: 'विमर्श',
      body: 'Hindi arth ke saath padhna bahut aasaan aur khoobsurat lagta hai. Classic shayari ka yahi jaadu hai ki sadiyon baad bhi taazi rehti hai.',
      hoursAgo: 14,
    },
    {
      readerIdx: 3,
      aspect: 'छंद-लय',
      body: 'इस ग़ज़ल की रवानी और सादगी बेमिसाल है। नववर्ष की पूर्व संध्या पर ग़ालिब को पढ़ना किसी त्योहार से कम नहीं।',
      hoursAgo: 23,
    },
    {
      readerIdx: 26,
      aspect: 'भाव',
      body: 'मियाँ ग़ालिब जैसी बेबाकी फिर न हुई। हर मिसरा सीधे रूह तक उतरता है।',
      hoursAgo: 37,
    },
  ],
  'maurya-tarane-us-pe-likhta-hun': [
    {
      readerIdx: 5,
      aspect: 'भाव',
      body: 'मौर्या साहब, आपकी क़लम में जो अपनापन और नमी है वो बहुत कम पढ़ने को मिलती है। बहुत सुंदर तराना है।',
      hoursAgo: 6,
    },
    {
      readerIdx: 30,
      aspect: 'छंद-लय',
      body: 'Bahut pyaara likha hai, ekdum dil ki baat seedhe shabdon me. Laya aur bhav dono lajawab hain.',
      hoursAgo: 13,
    },
    {
      readerIdx: 21,
      aspect: 'शब्द-चयन',
      body: 'सहज हिंदुस्तानी शब्दों की महक है पूरी रचना में। पढ़कर मन खुश हो गया।',
      hoursAgo: 24,
    },
    {
      readerIdx: 34,
      aspect: 'बिंब',
      body: 'हर पंक्ति अपने साथ एक शांत सा दृश्य लेकर आती है। बहुत बढ़िया!',
      hoursAgo: 32,
    },
  ],
  'maurya-chand-jaisa-pyaar': [
    {
      readerIdx: 7,
      aspect: 'बिंब',
      body: 'चाँद की उपमा और प्रेम की सादगी इतनी कोमल है कि पढ़ते हुए चेहरे पर हल्की मुस्कान आ गई।',
      hoursAgo: 3,
    },
    {
      readerIdx: 16,
      aspect: 'भाव',
      body: '“चाँद जैसा प्यार” — titel hi itna khoobsurat hai, aur andar ke bhav usse bhi kahin zyada gehre.',
      hoursAgo: 10,
    },
    {
      readerIdx: 33,
      aspect: 'शब्द-चयन',
      body: 'न कहीं बनावट, न अतिरिक्त शोर। बिल्कुल साफ़ और सच्चे जज़्बात।',
      hoursAgo: 21,
    },
    {
      readerIdx: 42,
      aspect: 'छंद-लय',
      body: 'शाम के वक़्त इस कविता को गुनगुनाकर पढ़ने का अपना ही मज़ा है।',
      hoursAgo: 35,
    },
  ],
  'maurya-gunahgar-hun-main-tumhara': [
    {
      readerIdx: 9,
      aspect: 'विमर्श',
      body: 'अपनी ग़लती को इतनी ईमानदारी और कोमलता से स्वीकार करना ही सच्चे प्रेम की पहचान है। बहुत असरदार।',
      hoursAgo: 5,
    },
    {
      readerIdx: 28,
      aspect: 'भाव',
      body: 'Pachhtave aur wafadari ka itna sacha bayaan kam hi dekhne ko milta hai. Dil se daad.',
      hoursAgo: 15,
    },
    {
      readerIdx: 37,
      aspect: 'शब्द-चयन',
      body: 'शब्द कम हैं पर असर बेहद गहरा है। पढ़ते-पढ़ते कुछ देर ख़ामोश बैठने का मन कर गया।',
      hoursAgo: 27,
    },
    {
      readerIdx: 2,
      aspect: 'भाव',
      body: 'बहुत ही सच्ची भावनाएँ। ईश्वर करे हर अधूरा संवाद अपनी मंज़िल तक पहुँचे।',
      hoursAgo: 40,
    },
  ],
};

function hashString(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

const GENERIC_BY_MOOD: Record<string, string[]> = {
  विरह: [
    'पढ़कर दिल भारी हो गया… बहुत सच्ची और नमी से भरी हुई पंक्तियाँ हैं।',
    'Itni khamosh takleef ko itne seedhe lafzon me likhna aasan nahi hota. Wah!',
    'हर मिसरा किसी पुराने अधूरे ख़त की तरह लगता है। बहुत सुंदर लिखा है।',
    'यादों की टीस बहुत सलीक़े से उतरी है पूरी रचना में।',
    'Aaj ki thandi raat me ye kavita seedhe dil tak utar gayi.',
  ],
  शृंगार: [
    'बेहद कोमल और प्यारा अहसास है। पढ़कर चेहरे पर एक हल्की मुस्कान आ गई।',
    'Bahut hi nazuk aur khoobsurat khayal hai! Bar-bar padhne ka mann karta hai.',
    'शब्दों में गुलाब और चाँदनी जैसी ताज़गी है। शानदार रचना!',
    'इतनी सादगी में इतना गहरा प्रेम बहुत कम देखने को मिलता है।',
  ],
  करुण: [
    'आँखें नम कर दीं इन पंक्तियों ने। बिल्कुल दिल से निकली हुई बात लगती है।',
    'Sach me rula diya… har shabd me ek sachcha dard chhupa hai.',
    'संवेदनाओं का इतना सधा हुआ वर्णन काबिल-ए-तारीफ़ है।',
    'पूरी कविता एक लंबी ख़ामोशी छोड़ जाती है मन पर।',
  ],
  शांत: [
    'सुकून मिल गया इसे पढ़कर। जैसे किसी शांत घाट या आँगन में शाम गुज़ार दी हो।',
    'Itna shant aur sukoon bhara ehsaas… thakan si utar gayi padhte hi.',
    'बहुत ठहराव और गहराई है इस रचना की लय में।',
    'शब्दों की मिठास और वातावरण दोनों बिल्कुल लाजवाब हैं।',
  ],
  प्रकृति: [
    'आँखों के सामने पूरा दृश्य जी उठा! मौसम और मिट्टी की महक सी आ गई।',
    'Paintings aur kavita ka sangam ekdum kamaal lag raha hai.',
    'प्रकृति के इतने सूक्ष्म रंग इतने प्यारे शब्दों में कम मिलते हैं।',
    'पढ़ते ही अपने शहर और गाँव की सुबह-शाम याद आ गई।',
  ],
  दर्शन: [
    'गहरी सोच और जीवन के अनुभव की झलक है हर पंक्ति में। सोचने पर मजबूर कर दिया।',
    'Bahut gehri baat itne aasaan aur seedhe lafzon me keh di. Shandaar!',
    'इस कविता में सिर्फ़ भाव नहीं, ज़िंदगी को देखने का एक साफ़ नज़रिया भी है।',
    'बहुत दिनों बाद इतनी सार्थक और संजीदा रचना पढ़ने को मिली।',
  ],
  उल्लास: [
    'ज़िंदादिली और अपनापन छलकता है हर पंक्ति से! पढ़कर मन खिल गया।',
    'Kya mast aur taazi si feel hai is kavita me! Dil khush ho gaya.',
    'नववर्ष के इस मौसम में बिल्कुल सही उमंग जगाने वाली कविता है।',
    'मुस्कान और रौशनी से भरी बेहद खूबसूरत रचना।',
  ],
  विद्रोह: [
    'ज़बरदस्त तेवर और बेबाकी! सच्चाई कहने का हौसला हर पंक्ति में दिखता है।',
    'Aawaz me dum hai aur alfaaz seedhe nishane pe lagte hain. Salute!',
    'कड़क और असरदार रचना। समय की ज़रूरत को बखूबी बयां किया है।',
    'पढ़कर रोंगटे खड़े हो गए — बेहद ताक़तवर और ईमानदार कलम।',
  ],
};

const GENERAL_CLOSERS: string[] = [
  'बहुत खूब लिखा है कविवर, नववर्ष की शुभकामनाओं के साथ आपकी क़लम को सलाम!',
  'Bahut badhiya rachna hai, aise hi dil ko chhoone wali kavitaayein likhte rahiye.',
  'शब्दसंध्या पर यह कविता पढ़कर मन को बेहद अच्छा लगा। नववर्ष २०२७ की ढेरों शुभकामनाएँ!',
  'कविता की सादगी ही इसकी सबसे बड़ी ख़ूबसूरती है। बार-बार पढ़ने लायक।',
  'Dil se daad kubool karein, har pankti me ek sachcha rang nazar aata hai.',
  'शीतकालीन संध्या में चाय के साथ यह रचना पढ़ना बेहद सुखद अनुभव रहा।',
];

const ASPECTS: CritiqueAspect[] = ['भाव', 'छंद-लय', 'बिंब', 'शब्द-चयन', 'विमर्श'];

/**
 * Formats a friendly Hindi relative timestamp for community comments.
 */
export function formatCommentTime(createdAtMs?: number): string {
  if (!createdAtMs) return 'अभी-अभी';
  const diffMin = Math.max(1, Math.floor((Date.now() - createdAtMs) / 60000));
  if (diffMin < 60) return `${diffMin} मिनट पहले`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr} घंटे पहले`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay < 30) return `${diffDay} दिन पहले`;
  return 'पिछले माह';
}

/**
 * Returns diverse, realistic, non-repetitive Indian reader comments for EVERY poem
 * in the app (custom tailored comments for flagship poems, deterministic theme-aware
 * comments for all series/archive/community poems).
 */
export function getSeededCommentsForPoem(poem: Poem): Critique[] {
  const now = Date.now();
  const custom = CUSTOM_COMMENTS_BY_POEM[poem.id];

  if (custom && custom.length > 0) {
    return custom.map((spec, idx) => {
      const reader = INDIAN_READERS[spec.readerIdx % INDIAN_READERS.length];
      const hasLine =
        typeof spec.lineIndex === 'number' &&
        spec.lineIndex >= 0 &&
        spec.lineIndex < poem.lines.length;
      return {
        id: `seed-${poem.id}-${idx}`,
        poemId: poem.id,
        lineIndex: hasLine ? (spec.lineIndex as number) : -1,
        lineExcerpt: hasLine ? poem.lines[spec.lineIndex as number] : poem.title,
        authorUid: `reader-seed-${spec.readerIdx}`,
        authorName: `${reader.name} (${reader.city})`,
        aspect: spec.aspect,
        body: spec.body,
        createdAtMs: now - spec.hoursAgo * 3600 * 1000,
      };
    });
  }

  const seed = hashString(poem.id + poem.title);
  const count = 4 + (seed % 3); // 4, 5, or 6 varied comments per poem
  const primaryMood = poem.moods[0] || 'शांत';
  const moodPool = GENERIC_BY_MOOD[primaryMood] || GENERIC_BY_MOOD['शांत'];
  const secondaryMood = poem.moods[1];
  const secondaryPool = secondaryMood ? GENERIC_BY_MOOD[secondaryMood] || [] : [];

  const results: Critique[] = [];
  const usedReaders = new Set<number>();

  for (let i = 0; i < count; i++) {
    let readerIdx = (seed + i * 11 + i * i * 3) % INDIAN_READERS.length;
    while (usedReaders.has(readerIdx)) {
      readerIdx = (readerIdx + 1) % INDIAN_READERS.length;
    }
    usedReaders.add(readerIdx);
    const reader = INDIAN_READERS[readerIdx];

    let body = '';
    if (i === 0 && poem.lines.length > 0) {
      const quotedIdx = seed % Math.min(poem.lines.length, 4);
      const quote = poem.lines[quotedIdx].replace(/[।,]+$/, '').trim();
      const shortQuote = quote.length > 48 ? `${quote.slice(0, 48)}…` : quote;
      body = `“${shortQuote}” — इस पंक्ति ने सच में दिल छू लिया। ${moodPool[(seed + i) % moodPool.length]}`;
    } else if (i === 1 && secondaryPool.length > 0) {
      body = secondaryPool[(seed + i * 5) % secondaryPool.length];
    } else if (i % 2 === 0) {
      body = moodPool[(seed + i * 3) % moodPool.length];
    } else {
      body = GENERAL_CLOSERS[(seed + i * 7) % GENERAL_CLOSERS.length];
    }

    const attachLine = i === 0 && poem.lines.length > 0;
    const lineIndex = attachLine ? seed % Math.min(poem.lines.length, 4) : -1;

    results.push({
      id: `seed-${poem.id}-${i}`,
      poemId: poem.id,
      lineIndex,
      lineExcerpt: lineIndex >= 0 ? poem.lines[lineIndex] : poem.title,
      authorUid: `reader-seed-${readerIdx}`,
      authorName: `${reader.name} (${reader.city})`,
      aspect: ASPECTS[(seed + i * 2) % ASPECTS.length],
      body,
      createdAtMs: now - ((i + 1) * 3 + (seed % 7)) * 3600 * 1000,
    });
  }

  return results;
}
