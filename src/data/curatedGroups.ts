import { LiteraryGroup } from '../types/poetry';

export const GROUP_COVER_IMAGES = [
  {
    label: 'शमा-ए-महफ़िल व झरोखा',
    url: '/src/assets/images/scenery_candlelit_mushaira_1796484369254.jpg',
  },
  {
    label: 'गोधूलि घाट व तैरते दीप',
    url: '/src/assets/images/scenery_twilight_ghat_1796484369291.jpg',
  },
  {
    label: 'लेखन मेज़ व पांडुलिपि',
    url: '/src/assets/images/scenery_study_lamp_1796558922823.jpg',
  },
  {
    label: 'बसंत आँगन व गुलमोहर',
    url: '/src/assets/images/scenery_spring_courtyard_1796558922721.jpg',
  },
  {
    label: 'पावस आँगन व लालटेन',
    url: '/src/assets/images/scenery_monsoon_courtyard_1796484368416.jpg',
  },
  {
    label: 'तारों भरी छत व दीया',
    url: '/src/assets/images/scenery_starlit_terrace_1796558920917.jpg',
  },
];

export const CURATED_GROUPS: LiteraryGroup[] = [
  {
    id: 'group-ghazal-shab',
    name: 'संध्या ग़ज़ल महफ़िल',
    description:
      'रदीफ़-क़ाफ़िया, बहर और उर्दू-हिंदुस्तानी ग़ज़ल के शेर साझा करने और इस्लाह-विमर्श के लिए साहित्यिक बैठक।',
    category: 'ग़ज़ल महफ़िल',
    coverImageUrl: '/src/assets/images/scenery_candlelit_mushaira_1796484369254.jpg',
    creatorUid: 'canonical-archive',
    creatorName: 'शब्दसंध्या संपादक मंडल',
    memberCount: 1,
    isPublic: true,
    isCuratedStarter: true,
  },
  {
    id: 'group-naya-kavya',
    name: 'नव-सृजन काव्य चौपाल',
    description:
      'समकालीन हिंदी कविता, मुक्तछंद, गीत और नई कलमों की मौलिक रचनाओं पर सजीव संवाद का खुला मंच।',
    category: 'हिंदी कविता',
    coverImageUrl: '/src/assets/images/scenery_study_lamp_1796558922823.jpg',
    creatorUid: 'canonical-archive',
    creatorName: 'शब्दसंध्या संपादक मंडल',
    memberCount: 1,
    isPublic: true,
    isCuratedStarter: true,
  },
  {
    id: 'group-kahani-angan',
    name: 'किस्सागोई और आँगन',
    description:
      'स्कूल-कॉलेज की यादें, प्रेम कथाएँ, संस्मरण और भारतीय जीवन के कोमल दृश्यों को शब्दों में पिरोने वालों का समूह।',
    category: 'कहानी चौपाल',
    coverImageUrl: '/src/assets/images/scenery_spring_courtyard_1796558922721.jpg',
    creatorUid: 'canonical-archive',
    creatorName: 'शब्दसंध्या संपादक मंडल',
    memberCount: 1,
    isPublic: true,
    isCuratedStarter: true,
  },
  {
    id: 'group-adab-samvad',
    name: 'अदब और फ़रहंग संवाद',
    description:
      'शास्त्रीय दोहों, उर्दू शब्दावली, अलंकारों और संवेदनशील साहित्यिक चर्चा के लिए शांत अध्ययन मंडल।',
    category: 'उर्दू अदब',
    coverImageUrl: '/src/assets/images/scenery_twilight_ghat_1796484369291.jpg',
    creatorUid: 'canonical-archive',
    creatorName: 'शब्दसंध्या संपादक मंडल',
    memberCount: 1,
    isPublic: true,
    isCuratedStarter: true,
  },
];
