import { MushairaPrompt } from '../types/poetry';

export const WEEKLY_MUSHAIRA_PROMPTS: MushairaPrompt[] = [
  {
    weekKey: 'sandhya-week-01',
    title: 'संध्या और अनकहे पत्र',
    misra: '“दिया जलाकर रखा है झरोखे पर, कोई पुराना ख़त लौटने को है…”',
    guidance:
      'इस सप्ताह के मुशायरे में ढलती शाम, अधूरे संवाद, प्रतीक्षा या किसी अनकहे पत्र के भाव पर २ से १६ पंक्तियों की ग़ज़ल, नज़्म, दोहा या मुक्तछंद रचें।',
    suggestedForms: ['ग़ज़ल', 'नज़्म', 'मुक्तछंद'],
    moods: ['विरह', 'शांत'],
    coverImageUrl: '/src/assets/images/scenery_aged_letters_rose_1796575879306.jpg',
  },
  {
    weekKey: 'sandhya-week-02',
    title: 'भीड़ में भी एक नीरव एकांत',
    misra: '“सबने अपने-अपने राग अलापे, कोई सुन न सका मन की चुप भाषा…”',
    guidance:
      'आधुनिक जीवन के शोर, अनसुने मन और अपने भीतर के सत्य को अभिव्यक्त करती कोई रचना साझा करें।',
    suggestedForms: ['मुक्तछंद', 'नज़्म', 'गीत'],
    moods: ['दर्शन', 'करुण'],
    coverImageUrl: '/src/assets/images/scenery_solitude_dusk_1796558920336.jpg',
  },
  {
    weekKey: 'sandhya-week-03',
    title: 'बरसात की पहली चाय और यादें',
    misra: '“बाहर रिमझिम बरसती रही सावन की शाम, कुल्हड़ की भाप में कुछ नाम उतर आए…”',
    guidance:
      'सावन, मिट्टी की सोंधी गंध, शहर की धुंध और किसी आत्मीय स्मृति को शब्दों में बुनें।',
    suggestedForms: ['गीत', 'नज़्म', 'ग़ज़ल'],
    moods: ['प्रकृति', 'शृंगार'],
    coverImageUrl: '/src/assets/images/scenery_tea_stall_mist_1796575938865.jpg',
  },
  {
    weekKey: 'sandhya-week-04',
    title: 'घाट पर तैरता एक माटी का दीया',
    misra: '“अँधेरे जल पर छोड़ आया हूँ एक छोटी सी लौ, शायद किसी किनारे उम्मीद जागे…”',
    guidance:
      'आशा, आस्था, संध्या के घाट और समय के प्रवाह पर चिंतन करती कविता प्रस्तुत करें।',
    suggestedForms: ['दोहा', 'गीत', 'नज़्म'],
    moods: ['शांत', 'दर्शन'],
    coverImageUrl: '/src/assets/images/scenery_twilight_ghat_1796484369291.jpg',
  },
];

export function getActiveMushairaPrompt(date = new Date()): MushairaPrompt {
  const msPerWeek = 7 * 24 * 60 * 60 * 1000;
  const weekNum = Math.floor(date.getTime() / msPerWeek);
  const idx = Math.abs(weekNum) % WEEKLY_MUSHAIRA_PROMPTS.length;
  return WEEKLY_MUSHAIRA_PROMPTS[idx];
}
