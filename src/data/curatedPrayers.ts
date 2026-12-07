import { PrayerTraditionKey, SacredPrayer } from '../types/poetry';

export const SANCTUARY_ARTWORKS = {
  ghat: '/src/assets/images/sanctuary_dusk_ghat_1796645954291.jpg',
  mountain: '/src/assets/images/sanctuary_mountain_courtyard_1796645953511.jpg',
  garden: '/src/assets/images/sanctuary_starlit_garden_1796645954606.jpg',
};

export interface PrayerTraditionMeta {
  key: PrayerTraditionKey;
  labelHi: string;
  subtitleHi: string;
}

export const PRAYER_TRADITIONS: PrayerTraditionMeta[] = [
  { key: 'hindu', labelHi: 'हिंदू', subtitleHi: 'वैदिक मंत्र, शांति पाठ व संध्या स्तुति' },
  { key: 'sikh', labelHi: 'सिख', subtitleHi: 'मूल मंत्र एवं गुरबाणी संध्या पाठ' },
  { key: 'sufi', labelHi: 'सूफ़ी-इस्लाम', subtitleHi: 'हम्द, दुआ-ए-सुकून व मुनाजात' },
  { key: 'christian', labelHi: 'ईसाई', subtitleHi: 'भजन संहिता व करुणा शांति प्रार्थना' },
  { key: 'buddhist', labelHi: 'बौद्ध', subtitleHi: 'मैत्री भावना एवं त्रिशरण वंदना' },
  { key: 'jain', labelHi: 'जैन', subtitleHi: 'णमोकार महामंत्र व क्षमापना' },
];

export const CURATED_PRAYERS: SacredPrayer[] = [
  {
    id: 'hindu-gayatri',
    tradition: 'hindu',
    traditionLabelHi: 'हिंदू',
    title: 'गायत्री महामंत्र व संध्या वंदना',
    subtitle: 'बुद्धि, तेज और मन की निर्मलता के लिए वैदिक प्रार्थना',
    originText: 'ऋग्वेद (३.६२.१०) · महर्षि विश्वामित्र',
    eveningContextHi: 'सूर्यास्त की गोधूलि वेला में भीतर के प्रकाश को जाग्रत करने और दिनभर की थकान शांत करने हेतु।',
    artworkUrl: SANCTUARY_ARTWORKS.ghat,
    recommendedRaga: 'bhairav',
    recommendedVoice: 'Kore',
    speechStyle: 'Slow, sacred Vedic chanting tone in calm Hindi-Sanskrit cadence with gentle breath pauses',
    verses: [
      {
        original: 'ॐ भूर्भुवः स्वः तत्सवितुर्वरेण्यं',
        meaningHi: 'तीनों लोकों में व्याप्त उस प्राणस्वरूप, दुःखनाशक और सुखस्वरूप सृष्टिकर्ता सविता देव के श्रेष्ठ तेज का हम ध्यान करते हैं।',
      },
      {
        original: 'भर्गो देवस्य धीमहि धियो यो नः प्रचोदयात्॥',
        meaningHi: 'वह परम दिव्य प्रकाश हमारी बुद्धि को सत्य, शांति और सन्मार्ग की ओर प्रेरित करे।',
      },
      {
        original: 'असतो मा सद्गमय, तमसो मा ज्योतिर्गमय।',
        meaningHi: 'हे प्रभु, हमें असत्य से सत्य की ओर और अज्ञान के अंधकार से ज्ञान के उजाले की ओर ले चलिए।',
      },
      {
        original: 'मृत्योर्मा अमृतं गमय, ॐ शान्तिः शान्तिः शान्तिः॥',
        meaningHi: 'भय और नश्वरता से उठाकर हमें अमृत-तुल्य शाश्वत शांति प्रदान कीजिए। तन, मन और जगत में त्रिविध शांति हो।',
      },
    ],
  },
  {
    id: 'hindu-shanti-path',
    tradition: 'hindu',
    traditionLabelHi: 'हिंदू',
    title: 'संध्या शांति पाठ (सह नाववतु)',
    subtitle: 'परस्पर सद्भाव, अभय और हृदय की स्थिरता का उपनिषद मंत्र',
    originText: 'कठोपनिषद् एवं तैत्तिरीय उपनिषद्',
    eveningContextHi: 'परिवार या एकांत के साथ शाम के समय कृतज्ञता और आंतरिक संतुलन स्थापित करने के लिए।',
    artworkUrl: SANCTUARY_ARTWORKS.mountain,
    recommendedRaga: 'pahadi',
    recommendedVoice: 'Charon',
    speechStyle: 'Deep, grounded, meditative Upanishadic recitation in Hindi with unhurried spacing',
    verses: [
      {
        original: 'ॐ सह नाववतु। सह नौ भुनक्तु।',
        meaningHi: 'हम सब एक साथ सुरक्षित रहें और परस्पर प्रेम के साथ जीवन के पोषण का आनंद प्राप्त करें।',
      },
      {
        original: 'सह वीर्यं करवावहै। तेजस्वि नावधीतमस्तु मा विद्विषावहै॥',
        meaningHi: 'हम मिलकर शुभ कर्म और ऊर्जा का सृजन करें; हमारा ज्ञान तेजस्वी हो और किसी के प्रति द्वेष न रहे।',
      },
      {
        original: 'ॐ सर्वे भवन्तु सुखिनः सर्वे सन्तु निरामयाः।',
        meaningHi: 'संसार के समस्त प्राणी सुखी हों, सभी रोगमुक्त और स्वस्थ रहें।',
      },
      {
        original: 'सर्वे भद्राणि पश्यन्तु मा कश्चिद्दुःखभाग्भवेत्॥',
        meaningHi: 'सबके जीवन में मंगल का दर्शन हो और कोई भी हृदय दुःख का भागी न बने।',
      },
    ],
  },
  {
    id: 'hindu-deep-mahamrityunjaya',
    tradition: 'hindu',
    traditionLabelHi: 'हिंदू',
    title: 'संध्या दीप व महामृत्युंजय स्तुति',
    subtitle: 'दीप प्रज्वलन के समय भयमुक्ति और आरोग्य की प्रार्थना',
    originText: 'ऋग्वेद (७.५९.१२) एवं पारंपरिक दीप-स्मरण',
    eveningContextHi: 'शाम को घर में दीपक जलाते समय मन की अशांति, भय और अनिद्रा दूर करने हेतु।',
    artworkUrl: SANCTUARY_ARTWORKS.ghat,
    recommendedRaga: 'darbari',
    recommendedVoice: 'Charon',
    speechStyle: 'Resonant, calm devotional baritone voice with steady meditative rhythm',
    verses: [
      {
        original: 'शुभं करोति कल्याणमारोग्यं धनसंपदः।',
        meaningHi: 'यह संध्या का पवित्र दीप हमारे जीवन में शुभता, कल्याण और उत्तम स्वास्थ्य का संचार करे।',
      },
      {
        original: 'शत्रुबुद्धिविनाशाय दीपज्योतिर्नमोऽस्तुते॥',
        meaningHi: 'मन के भीतर के क्रोध, अहंकार और कटुता का नाश करने वाली इस दीप-ज्योति को नमन है।',
      },
      {
        original: 'ॐ त्र्यम्बकं यजामहे सुगन्धिं पुष्टिवर्धनम्।',
        meaningHi: 'हम त्रिनेत्र, सर्वव्यापी और जीवन में सद्गुणों की सुगंध व शक्ति बढ़ाने वाले भगवान शिव का स्मरण करते हैं।',
      },
      {
        original: 'उर्वारुकमिव बन्धनान्मृत्योर्मुक्षीय माऽमृतात्॥',
        meaningHi: 'जैसे पका हुआ फल सहज ही लता से मुक्त हो जाता है, वैसे ही हमें सांसारिक भय के बंधनों से मुक्त कर असीम शांति दें।',
      },
    ],
  },
  {
    id: 'sikh-mool-mantar',
    tradition: 'sikh',
    traditionLabelHi: 'सिख',
    title: 'मूल मंत्र — इक ओंकार सतनाम',
    subtitle: 'परम सत्य, निर्भयता और असीम करुणा का आधार-मंत्र',
    originText: 'श्री गुरु ग्रंथ साहिब जी (जपुजी साहिब, अंग १)',
    eveningContextHi: 'शाम के समय चिंता और संशय छोड़कर एक परम सत्ता के भरोसे विश्राम पाने के लिए।',
    artworkUrl: SANCTUARY_ARTWORKS.mountain,
    recommendedRaga: 'yaman',
    recommendedVoice: 'Charon',
    speechStyle: 'Reverent, serene Gurbani paath delivery in warm unhurried cadence',
    verses: [
      {
        original: 'ੴ सति नामु करता पुरखु निरभउ निरवैरु।',
        meaningHi: 'ईश्वर एक है, उसका नाम ही शाश्वत सत्य है; वह समस्त सृष्टि का कर्ता, सर्वथा निर्भय और वैर-भाव से रहित है।',
      },
      {
        original: 'अकाल मूरति अजूनी सैभं गुर प्रसादि॥',
        meaningHi: 'वह काल से परे अविनाशी स्वरूप है, जन्म-मरण से मुक्त और स्वयं प्रकाशित है—गुरु की कृपा से ही उसका अनुभव होता है।',
      },
      {
        original: 'जपु॥ आदि सचु जुगादि सचु।',
        meaningHi: 'उस सत्य का मन से स्मरण करो—वह सृष्टि के आरंभ में भी सत्य था और युगों-युगों के प्रारंभ में भी सत्य था।',
      },
      {
        original: 'है भी सचु नानक होसी भी सचु॥',
        meaningHi: 'गुरु नानक देव जी कहते हैं कि वह परम सत्य आज भी विद्यमान है और सदैव सत्य ही रहेगा।',
      },
    ],
  },
  {
    id: 'sikh-so-dar-rehraas',
    tradition: 'sikh',
    traditionLabelHi: 'सिख',
    title: 'रहिरास संध्या — सो दरु तेरा केहा',
    subtitle: 'दिन ढलने पर वाहेगुरु की अनंत संगीत-सभा का संध्या गान',
    originText: 'श्री गुरु ग्रंथ साहिब जी · राग आसा (अंग ८)',
    eveningContextHi: 'शाम की थकान के बाद ईश्वर की विशाल प्रकृति और कृपा के प्रति विनम्र समर्पण हेतु।',
    artworkUrl: SANCTUARY_ARTWORKS.ghat,
    recommendedRaga: 'pahadi',
    recommendedVoice: 'Kore',
    speechStyle: 'Gentle, lyrical evening Gurbani recitation with peaceful breath spacing',
    verses: [
      {
        original: 'सो दरु तेरा केहा सो घरु केहा जितु बहि सरब समाले।',
        meaningHi: 'हे प्रभु, तेरा वह द्वार और तेरा वह निज घर कैसा अद्भुत है जहाँ बैठकर तू समस्त संसार की संभाल करता है।',
      },
      {
        original: 'वाजे तेरे नाद अनेक असंखा केते तेरे वावणहारे।',
        meaningHi: 'तेरे दरबार में अनगिनत सूक्ष्म नाद गूँजते हैं और असंख्य प्राणी तेरी महिमा का संगीत रचते हैं।',
      },
      {
        original: 'गावनु तुधनो पवणु पाणी बैसंतरु गावै राजा धरमु दुआरे।',
        meaningHi: 'हवा, जल, अग्नि और धर्म—प्रकृति के सभी तत्व अपने मौन नियम से तेरा ही गुणगान करते हैं।',
      },
      {
        original: 'नानक ते मुख उजले किती छुटी नालि॥',
        meaningHi: 'जिनके मन तेरे प्रेम में रम जाते हैं, उनके भीतर उजाला भर जाता है और अनेक हृदय उनके संग संवर जाते हैं।',
      },
    ],
  },
  {
    id: 'sufi-dua-sukoon',
    tradition: 'sufi',
    traditionLabelHi: 'सूफ़ी-इस्लाम',
    title: 'दुआ-ए-सुकून — रहमत की संध्या',
    subtitle: 'कठिनाई के बीच आश्वासन, शुक्र और हृदय के सुकून की दुआ',
    originText: 'सूफ़ी संध्या मुनाजात · अल-फ़ातिहा व अल-इंशिराह भाव',
    eveningContextHi: 'जब मन बोझिल हो या कल की चिंता सताए, तब अल्लाह की रहमत और शुक्रगुज़ारी में विश्राम पाने के लिए।',
    artworkUrl: SANCTUARY_ARTWORKS.garden,
    recommendedRaga: 'bhairavi',
    recommendedVoice: 'Charon',
    speechStyle: 'Tender, soulful Hindustani Sufi dua cadence with soft pauses and deep calm',
    verses: [
      {
        original: 'बिस्मिल्लाहिर्रहमानिर्रहीम — तमाम तारीफ़ उस परवरदिगार की जो बेहद मेहरबान है।',
        meaningHi: 'परम दयालु और करुणासागर ईश्वर के नाम से आरंभ; जो सारे जहानों को संभालने वाला और अत्यंत कृपालु है।',
      },
      {
        original: 'इय्याका नअबुदु व इय्याका नस्तईन — हम तेरी ही इबादत और तुझी से मदद माँगते हैं।',
        meaningHi: 'हे मालिक, हमारा झुकना भी केवल तेरे सामने है और कठिन घड़ी में सहारा भी हम केवल तुझी से माँगते हैं।',
      },
      {
        original: 'इहदिनस्सिरातल मुस्तक़ीम — हमें सीधी, उजली और नेक राह दिखा।',
        meaningHi: 'हमें उस सच्चाई और शांति के मार्ग पर चला जिस पर तेरे नेक और शांत बंदे चलते आए हैं।',
      },
      {
        original: 'फ़-इन्ना मअल उस्रि युसरा — हर मुश्किल के साथ यक़ीनन सुकून और आसानी जुड़ी है।',
        meaningHi: 'दिल को तसल्ली रखो, क्योंकि हर परीक्षा और अँधेरे के साथ ही राहत और सुकून की रोशनी भी उतार दी जाती है।',
      },
    ],
  },
  {
    id: 'sufi-khusrau-noor',
    tradition: 'sufi',
    traditionLabelHi: 'सूफ़ी-इस्लाम',
    title: 'मुनाजात — तेरे नूर की शाम',
    subtitle: 'अहंकार के विलय और रूहानी इश्क़ की संध्या अर्ज़ी',
    originText: 'चिश्तिया सूफ़ी परंपरा · अमीर ख़ुसरो व रूमी भाव',
    eveningContextHi: 'दिन के शोर से अलग होकर शांत आँगन में रूह की ख़ामोश पुकार सुनने हेतु।',
    artworkUrl: SANCTUARY_ARTWORKS.garden,
    recommendedRaga: 'yaman',
    recommendedVoice: 'Kore',
    speechStyle: 'Soft, poetic Hindustani Sufi recitation, gentle and heartfelt at dusk tempo',
    verses: [
      {
        original: 'ऐ दिल के क़रार और हर ज़र्रे के नूर, शाम के साये में तेरा ही शुक्र है।',
        meaningHi: 'हे हर कण में चमकने वाले प्रकाश और हृदय को शांति देने वाले ईश्वर, ढलती शाम की इस घड़ी में तेरा ही धन्यवाद है।',
      },
      {
        original: 'अहंकार की दीवारें पिघला दे, और सीने में सिर्फ़ मुहब्बत का दिया जला दे।',
        meaningHi: 'हमारे भीतर की कड़वाहट और घमंड को गलाकर वहाँ केवल करुणा और प्रेम का उजाला भर दे।',
      },
      {
        original: 'जो बिछड़े हैं उन्हें सब्र दे, जो थके हैं उनके सिर पर सुकून का हाथ रख दे।',
        meaningHi: 'हर टूटे और थके हुए मन को धैर्य और नींद की मीठी शांति प्रदान कर।',
      },
      {
        original: 'जब ख़ामोशी बोले तो हर साँस में बस तेरी ही याद की ख़ुशबू बहे।',
        meaningHi: 'रात के मौन में हमारी हर आती-जाती साँस तेरे स्मरण और शांति से महक उठे।',
      },
    ],
  },
  {
    id: 'christian-psalm-23',
    tradition: 'christian',
    traditionLabelHi: 'ईसाई',
    title: 'प्रभु मेरा चरवाहा है (भजन संहिता २३)',
    subtitle: 'हरी चरागाहों, शांत जल और निर्भय रात्रि का अभय गीत',
    originText: 'बाइबिल · भजन संहिता (Psalm 23)',
    eveningContextHi: 'असुरक्षा, अकेलेपन या भारी दिन के बाद स्नेहिल संरक्षण का अनुभव करने के लिए।',
    artworkUrl: SANCTUARY_ARTWORKS.mountain,
    recommendedRaga: 'pahadi',
    recommendedVoice: 'Kore',
    speechStyle: 'Warm, comforting, serene Hindi devotional reading with gentle cadence',
    verses: [
      {
        original: 'प्रभु मेरा चरवाहा है, मुझे किसी बात की घटी न होगी।',
        meaningHi: 'ईश्वर एक स्नेही मार्गदर्शक की तरह मेरी देखभाल करता है; उसके साथ रहते मुझे कोई अभाव नहीं रहेगा।',
      },
      {
        original: 'वह मुझे हरी-हरी चरागाहों में लिटाता और सुखदाई जल के झरनों के पास ले चलता है।',
        meaningHi: 'वह थके हुए मन को प्रकृति की गोद और शांत बहते जल जैसी ताज़गी में विश्राम देता है।',
      },
      {
        original: 'चाहे मैं घोर अंधकार की घाटी में भी चलूँ, तौभी मैं किसी विपत्ति से न डरूँगा।',
        meaningHi: 'कठिन परिस्थितियों और रात के घने अंधकार में भी मेरा मन भयभीत नहीं होगा, क्योंकि प्रभु का साथ मेरे संग है।',
      },
      {
        original: 'निश्चय भलाई और करुणा जीवन भर मेरे साथ-साथ बनी रहेंगी।',
        meaningHi: 'ईश्वर की दया, क्षमा और शुभता मेरे हर दिन और इस शांत संध्या में मेरे साथ वास करती हैं।',
      },
    ],
  },
  {
    id: 'christian-st-francis',
    tradition: 'christian',
    traditionLabelHi: 'ईसाई',
    title: 'शांति का माध्यम (संत फ़्रांसिस प्रार्थना)',
    subtitle: 'क्षमा, आशा और निस्वार्थ करुणा की कालजयी संध्या प्रार्थना',
    originText: 'ईसाई चिंतन परंपरा · संत फ़्रांसिस असिसी',
    eveningContextHi: 'दिनभर के मतभेदों को क्षमा करके हलके और उदार हृदय से विश्राम करने के लिए।',
    artworkUrl: SANCTUARY_ARTWORKS.garden,
    recommendedRaga: 'yaman',
    recommendedVoice: 'Charon',
    speechStyle: 'Calm, heartfelt, measured Hindi prayer cadence with clear emotional warmth',
    verses: [
      {
        original: 'हे प्रभु, मुझे अपनी शांति का माध्यम बना दे।',
        meaningHi: 'हे ईश्वर, मेरे जीवन और मेरे शब्दों को ऐसा बना दे कि जहाँ भी जाऊँ, वहाँ शांति फैल सके।',
      },
      {
        original: 'जहाँ घृणा हो वहाँ प्रेम, जहाँ चोट हो वहाँ क्षमा और जहाँ संदेह हो वहाँ विश्वास बोने दे।',
        meaningHi: 'कटुता के स्थान पर स्नेह, आहत मन पर मरहम और भ्रम की जगह भरोसा जगाने की शक्ति दे।',
      },
      {
        original: 'ऐसा कर कि मैं सांत्वना पाने की नहीं, बल्कि दूसरों को सांत्वना देने की चाह रखूँ।',
        meaningHi: 'दूसरों से अपेक्षा करने के बजाय मैं स्वयं पहले किसी के दुःख को सुनने और बाँटने का माध्यम बनूँ।',
      },
      {
        original: 'क्योंकि देने में ही हम पाते हैं, और क्षमा करने में ही हमें भी क्षमा और परम शांति मिलती है।',
        meaningHi: 'निस्वार्थ देने और क्षमा कर देने से ही आत्मा को सबसे गहरी तृप्ति और संध्या का सुकून मिलता है।',
      },
    ],
  },
  {
    id: 'buddhist-metta',
    tradition: 'buddhist',
    traditionLabelHi: 'बौद्ध',
    title: 'करणीय मेत्त सुत्त (मैत्री भावना)',
    subtitle: 'स्वयं और समस्त चराचर के लिए असीम मैत्री व करुणा का अभ्यास',
    originText: 'सुत्त निपात (१.८) · थेरवाद बौद्ध परंपरा',
    eveningContextHi: 'हृदय की गाँठें खोलने, क्रोध शांत करने और गहरी नींद से पहले सबका मंगल चाहने हेतु।',
    artworkUrl: SANCTUARY_ARTWORKS.mountain,
    recommendedRaga: 'bhairav',
    recommendedVoice: 'Kore',
    speechStyle: 'Ultra-calm, balanced, mindful Buddhist chant rhythm with spacious stillness',
    verses: [
      {
        original: 'सुखिनो वा खेमिनो होन्तु, सब्बे सत्ता भवन्तु सुखितत्ता।',
        meaningHi: 'सभी जीव सुखी हों, सुरक्षित हों और प्रत्येक प्राणी का मन आनंद से परिपूर्ण हो।',
      },
      {
        original: 'ये केचि पाणभूतत्थि तसा वा थावरा वा अनवसेसा।',
        meaningHi: 'चाहे जो भी प्राणी हों—चंचल या स्थिर, छोटे या बड़े, दृश्य या अदृश्य, दूर या पास बसने वाले।',
      },
      {
        original: 'न परो परं निकुब्बेथ नाति मञ्ञेथ कत्थचि न कञ्चि।',
        meaningHi: 'कोई किसी को धोखा न दे, कोई किसी का अपमान न करे, और क्रोध से किसी का अहित न सोचे।',
      },
      {
        original: 'माता यथा नियं पुत्तमायुसा एकपुत्तमनुरक्खे, एवम्पि सब्बभूतेसु मानसं भावये अपरिमाणं॥',
        meaningHi: 'जैसे माँ अपने इकलौते शिशु की प्राण देकर रक्षा करती है, वैसे ही समस्त प्राणियों के प्रति असीम मैत्री-भाव जगाएँ।',
      },
    ],
  },
  {
    id: 'buddhist-trisharan',
    tradition: 'buddhist',
    traditionLabelHi: 'बौद्ध',
    title: 'त्रिशरण वंदना (बुद्धं शरणं गच्छामि)',
    subtitle: 'जागृति, सत्य-धर्म और शांत संघ की शरण में संध्या विश्राम',
    originText: 'पालि त्रिपिटक · पारंपरिक संध्या वंदना',
    eveningContextHi: 'विचारों के शोर को शांत कर भीतर के साक्षी और बोध में ठहरने के लिए।',
    artworkUrl: SANCTUARY_ARTWORKS.ghat,
    recommendedRaga: 'pahadi',
    recommendedVoice: 'Charon',
    speechStyle: 'Deep, steady, resonant Pali-Hindi chant pace with serene contemplative pauses',
    verses: [
      {
        original: 'बुद्धं सरणं गच्छामि।',
        meaningHi: 'मैं भीतर के जाग्रत बोध, करुणा और प्रज्ञा के प्रतीक बुद्ध की शरण में जाता हूँ।',
      },
      {
        original: 'धम्मं सरणं गच्छामि।',
        meaningHi: 'मैं अहिंसा, सत्य, संतोष और प्रकृति के शाश्वत नियम—सद्धर्म की शरण में जाता हूँ।',
      },
      {
        original: 'संघं सरणं गच्छामि।',
        meaningHi: 'मैं सद्भाव, सदाचार और करुणा के मार्ग पर चलने वाले शांत साधक-समाज की शरण में जाता हूँ।',
      },
      {
        original: 'भवतु सब्ब मंगलं, सब्बे सत्ता सुखितत्ता॥',
        meaningHi: 'सभी का मंगल हो और इस साँझ हर प्राणी के हृदय में गहरी शांति का वास हो।',
      },
    ],
  },
  {
    id: 'jain-navkar',
    tradition: 'jain',
    traditionLabelHi: 'जैन',
    title: 'णमोकार महामंत्र',
    subtitle: 'अरिहंत, सिद्ध और समस्त साधु-गुणों को विनम्र वंदन',
    originText: 'जैन आगम परंपरा · पंच परमेष्ठी वंदन',
    eveningContextHi: 'अहंकार को नमन में बदलकर शाम के समय मन की पवित्रता और स्थिरता पाने के लिए।',
    artworkUrl: SANCTUARY_ARTWORKS.mountain,
    recommendedRaga: 'bhairav',
    recommendedVoice: 'Charon',
    speechStyle: 'Pure, clear, reverent Prakrit-Hindi chanting voice, slow and steady',
    verses: [
      {
        original: 'णमो अरिहंताणं, णमो सिद्धाणं।',
        meaningHi: 'राग-द्वेष जैसे आंतरिक शत्रुओं को जीतने वाले अरिहंतों और मुक्त सिद्ध आत्माओं को मेरा नमन है।',
      },
      {
        original: 'णमो आयरियाणं, णमो उवज्झायाणं।',
        meaningHi: 'आचरण और अहिंसा का मार्ग दिखाने वाले आचार्यों तथा ज्ञान बाँटने वाले उपाध्यायों को प्रणाम है।',
      },
      {
        original: 'णमो लोए सव्व साहूणं।',
        meaningHi: 'संपूर्ण लोक में आत्म-साधना और संयम से जीने वाले समस्त साधु-संतों को विनम्र वंदन है।',
      },
      {
        original: 'एसो पंच णमोक्कारो सव्व पावप्पणासणो, मंगलाणं च सव्वेसिं पढमं हवइ मंगलं॥',
        meaningHi: 'यह पाँचों परमेष्ठियों का नमन मन के सभी विकारों को शांत करने वाला और समस्त मंगलों में प्रथम मंगल है।',
      },
    ],
  },
  {
    id: 'jain-kshama-pana',
    tradition: 'jain',
    traditionLabelHi: 'जैन',
    title: 'क्षमापना व मैत्री भावना (मिच्छामि दुक्कड़म)',
    subtitle: 'सोने से पहले जाने-अनजाने हुए हर कष्ट के लिए विनम्र क्षमा-प्रार्थना',
    originText: 'आवश्यक सूत्र · संध्या प्रतिक्रमण व मैत्री भाव',
    eveningContextHi: 'दिन भर की किसी भी गलती, कटु वचन या मनमुटाव को छोड़कर हल्के मन से निद्रा लेने हेतु।',
    artworkUrl: SANCTUARY_ARTWORKS.garden,
    recommendedRaga: 'bhairavi',
    recommendedVoice: 'Kore',
    speechStyle: 'Soft, humble, deeply peaceful Hindi recitation with gentle soothing pauses',
    verses: [
      {
        original: 'खामेमि सव्वे जीवा, सव्वे जीवा खमंतु मे।',
        meaningHi: 'मैं संसार के समस्त जीवों को हृदय से क्षमा करता हूँ, और समस्त जीव मुझे भी मेरी भूलों के लिए क्षमा करें।',
      },
      {
        original: 'मित्ती मे सव्व भूएसु, वेरं मज्झं न केणइ॥',
        meaningHi: 'सभी प्राणियों के साथ मेरी मित्रता हो; मेरा किसी भी प्राणी के प्रति कोई वैर या द्वेष शेष न रहे।',
      },
      {
        original: 'दिन भर में मन, वचन या काया से यदि किसी का दिल दुखा हो तो मिच्छामि दुक्कड़म।',
        meaningHi: 'आज के दिन मेरे विचार, वाणी या व्यवहार से किसी को अनजाने में भी पीड़ा पहुँची हो, तो वह सब निष्फल हो और मैं क्षमा माँगता हूँ।',
      },
      {
        original: 'अहिंसा, करुणा और निर्मल क्षमा के साथ यह संध्या शांत और निर्भय हो।',
        meaningHi: 'सद्भाव और शुद्ध हृदय के साथ आज की शाम और रात्रि अत्यंत शांत और मंगलमय हो।',
      },
    ],
  },
];
