import 'dotenv/config';
import express from 'express';
import http from 'http';
import crypto from 'node:crypto';
import path from 'path';
import { fileURLToPath } from 'url';
import { WebSocketServer, WebSocket } from 'ws';
import { GoogleGenAI, Type, ThinkingLevel } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = 3000;

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

// speechMetadata and speechConfig require v1beta (SDK 3.0+ defaults to v1).
const ttsAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  apiVersion: 'v1beta',
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

const ttsAudioCache = new Map<string, string>();

interface PainterlySceneMeta {
  key: string;
  url: string;
  themeSummary: string;
  defaultTitle: string;
  defaultCaption: string;
}

const PAINTERLY_SCENES: PainterlySceneMeta[] = [
  {
    key: 'twilight',
    url: '/src/assets/images/scenery_twilight_ghat_1796484369291.jpg',
    themeSummary: 'Ganga stone ghat at twilight with floating earthen clay diyas, evening calm, reflection, devotion, passing time',
    defaultTitle: 'गोधूलि घाट व तैरते दीप',
    defaultCaption: 'संध्या की धुंध में डूबे पत्थर के घाट और शांत जल पर तैरते माटी के दीये।',
  },
  {
    key: 'monsoon',
    url: '/src/assets/images/scenery_monsoon_courtyard_1796484368416.jpg',
    themeSummary: 'Monsoon rain in a traditional haveli courtyard, wet floor reflecting warm lantern light, longing, tears, virah, quiet ache',
    defaultTitle: 'पावस आँगन व भीगती लालटेन',
    defaultCaption: 'सावन की रिमझिम बूँदों में भीगता आँगन और गीले फ़र्श पर चमकती लालटेन की लौ।',
  },
  {
    key: 'candlelight',
    url: '/src/assets/images/scenery_candlelit_mushaira_1796484369254.jpg',
    themeSummary: 'Candlelit arched balcony jharokha at dusk with brass lamp and jasmine petals, ghazal atmosphere, love, mushaira, memory',
    defaultTitle: 'शमा-ए-महफ़िल व झरोखा',
    defaultCaption: 'ढलती शाम के मेहराबदार झरोखे में टिमटिमाती पीतल की शमा और ख़ामोश बाग़।',
  },
  {
    key: 'autumn',
    url: '/src/assets/images/scenery_autumn_chinar_1796484368517.jpg',
    themeSummary: 'Quiet forest trail covered with golden autumn chinar leaves fading into mountain mist, departure, rebellion, solitude, melancholy journey',
    defaultTitle: 'पतझड़ की चिनार पगडंडी',
    defaultCaption: 'संध्या के धुँधलके में चिनार के सुनहरे पत्तों से ढकी एक एकांत पगडंडी।',
  },
  {
    key: 'moonlight',
    url: '/src/assets/images/scenery_moonlit_mustard_1796484369039.jpg',
    themeSummary: 'Crescent moon over golden fields and an ancient banyan tree with distant village lights, nature, rural evening, homecoming, peace',
    defaultTitle: 'चाँदनी मैदान व बूढ़ा बरगद',
    defaultCaption: 'दूज के चाँद तले सुनहरे खेतों का सन्नाटा और क्षितिज पर खड़ा पुराना बरगद।',
  },
  {
    key: 'dawn',
    url: '/src/assets/images/scenery_himalayan_dawn_1796484369454.jpg',
    themeSummary: 'Misty Himalayan pine peaks reflected in a mirror-still dawn lake, philosophy, inner stillness, clarity, awakening',
    defaultTitle: 'हिमालय की नीरव भोर',
    defaultCaption: 'पीली भोर के कोहरे से झाँकती देवदार की चोटियाँ और शांत पर्वतीय सरोवर।',
  },
  {
    key: 'solitude',
    url: '/src/assets/images/scenery_solitude_dusk_1796558920336.jpg',
    themeSummary: 'A solitary young person standing alone on an arched balcony in warm lantern glow watching blurred people below walk their own paths — inner pain, misunderstood heart, crowd vs solitude, emotional heaviness',
    defaultTitle: 'एकांत झरोखा व अपने-अपने राग',
    defaultCaption: 'संध्या के धुँधलके में झरोखे पर खड़ा मौन मन और नीचे अपने-अपने राग में गुज़रती भीड़ के साये।',
  },
  {
    key: 'station',
    url: '/src/assets/images/scenery_rainy_station_1796558920978.jpg',
    themeSummary: 'Rainy vintage Indian railway platform at twilight with glowing golden lamps and empty tracks into mist, farewell, waiting, unfulfilled promises, distance',
    defaultTitle: 'बरसात का पुराना स्टेशन',
    defaultCaption: 'बारिश की शाम में भीगता पुराना प्लेटफ़ॉर्म, पीली लालटेनें और कोहरे में खोती पटरियाँ।',
  },
  {
    key: 'terrace',
    url: '/src/assets/images/scenery_starlit_terrace_1796558920917.jpg',
    themeSummary: 'Quiet midnight Indian rooftop terrace under crescent moon and stars with a single diya on parapet, introspection, late night thoughts, unspoken feelings',
    defaultTitle: 'तारों भरी छत व अकेला दीया',
    defaultCaption: 'अर्धरात्रि की शांत छत, मुँडेर पर जलता अकेला दीया और नीम की शाखों के पार चाँद।',
  },
  {
    key: 'spring',
    url: '/src/assets/images/scenery_spring_courtyard_1796558922721.jpg',
    themeSummary: 'Sunlit heritage sandstone courtyard garden with drifting gulmohar blossoms and warm morning rays, romance, celebration, tenderness, hope, shringar',
    defaultTitle: 'बसंत आँगन व बिखरते फूल',
    defaultCaption: 'सुनहरी सुबह में महकती हवेली का आँगन और हवा में झरते गुलाबी गुलमोहर के फूल।',
  },
  {
    key: 'riverboat',
    url: '/src/assets/images/scenery_river_mist_boat_1796558922491.jpg',
    themeSummary: 'Serene misty river at dawn with an empty wooden boat moored beside swaying reeds, existential calm, spiritual stillness, life journey, acceptance',
    defaultTitle: 'भोर की नाव व शांत सरकंडे',
    defaultCaption: 'कोहरे में डूबी शांत नदी के किनारे सरकंडों में बँधी एकाकी काठ की नाव।',
  },
  {
    key: 'studylamp',
    url: '/src/assets/images/scenery_study_lamp_1796558922823.jpg',
    themeSummary: 'Vintage wooden writing desk beside an open arched window at twilight with warm brass oil lamp, inkwell, handwritten pages, writing sorrow or memories into poetry',
    defaultTitle: 'लेखन मेज़ व अधूरी पांडुलिपि',
    defaultCaption: 'खुली खिड़की के पास पुराने काग़ज़, दवात-क़लम और पीतल के लैंप की गुनगुनी रोशनी।',
  },
  {
    key: 'crossroads',
    url: '/src/assets/images/scenery_misty_crossroads_1796575877291.jpg',
    themeSummary: 'Empty mist-veiled crossroads in an old Indian town at twilight under one golden streetlamp, diverging paths, uncertainty, confusion, loneliness in society',
    defaultTitle: 'धुँधलके का चौराहा व लैम्पपोस्ट',
    defaultCaption: 'कोहरे में डूबे पुराने शहर का चौराहा, गीली सड़क पर पीले लैम्प की झिलमिल और बिखरी राहें।',
  },
  {
    key: 'mirror',
    url: '/src/assets/images/scenery_vintage_mirror_diya_1796575878278.jpg',
    themeSummary: 'Antique carved haveli alcove with an aged mirror reflecting a glowing clay diya and scattered rose petals, self-reflection, inner truth, fragile memories',
    defaultTitle: 'पुराना झरोखा व आईने में दीया',
    defaultCaption: 'नक़्क़ाशीदार आले में पुराना आईना, झिलमिलाता मिट्टी का दीया और बिखरी गुलाब की पंखुड़ियाँ।',
  },
  {
    key: 'birds',
    url: '/src/assets/images/scenery_sunset_birds_sky_1796575878774.jpg',
    themeSummary: 'Flock of birds flying across a burnt amber dusk sky above ancient domes and calm river reflection, freedom, homecoming, longing, soaring thoughts',
    defaultTitle: 'साँझ का आकाश व लौटते परिंदे',
    defaultCaption: 'सिंदूरी-बैंगनी गोधूलि आकाश में गुंबदों के ऊपर उड़ता परिंदों का काफ़िला और शांत नदी।',
  },
  {
    key: 'letters',
    url: '/src/assets/images/scenery_aged_letters_rose_1796575879306.jpg',
    themeSummary: 'Old handwritten parchment letters tied with crimson ribbon beside a pressed dried rose at dusk window, unspoken words, nostalgia, heartbreak, cherished letters',
    defaultTitle: 'पुरानी चिट्ठियाँ व सूखा गुलाब',
    defaultCaption: 'खुली खिड़की के किनारे लाल डोरी से बँधे पुराने ख़त और पास रखा एक सूखा गुलाब।',
  },
  {
    key: 'trainrain',
    url: '/src/assets/images/scenery_train_window_rain_1796575906931.jpg',
    themeSummary: 'View from inside a rainy Indian train window at dusk watching misty fields and distant village lights pass by, travel, farewell, bittersweet memories',
    defaultTitle: 'रेल की भीगी खिड़की व धुँधले खेत',
    defaultCaption: 'बरसात की बूँदों से सजी रेलगाड़ी की खिड़की और बाहर धुंध में पीछे छूटते गाँव के दीये।',
  },
  {
    key: 'fogbench',
    url: '/src/assets/images/scenery_winter_fog_bench_1796575907749.jpg',
    themeSummary: 'Empty weathered wooden bench beneath a bare winter tree and glowing streetlamp in misty morning fog, silence, waiting, aging, quiet contemplation',
    defaultTitle: 'कोहरे में खाली बेंच व पतझड़ पेड़',
    defaultCaption: 'सर्द सुबह के कोहरे में ठिठुरता ठूँठ वृक्ष, मद्धिम रोशनी और एक प्रतीक्षारत खाली बेंच।',
  },
  {
    key: 'lanternalley',
    url: '/src/assets/images/scenery_lantern_alley_1796575907608.jpg',
    themeSummary: 'Narrow old sandstone lane after rain with hanging warm lanterns and a lone figure walking away into mist, solitude, evening stroll, searching for oneself',
    defaultTitle: 'भीगी गली व झूलती लालटेनें',
    defaultCaption: 'बारिश के बाद पत्थर की सँकरी गली में टिमटिमाती लालटेनें और दूर कोहरे में खोता मुसाफ़िर।',
  },
  {
    key: 'sitar',
    url: '/src/assets/images/scenery_sitar_veranda_1796575908069.jpg',
    themeSummary: 'Sandstone courtyard veranda at golden sunset overlooking a calm lotus pond with a sitar leaning against carved pillar, music, raag, melody, aesthetic calm',
    defaultTitle: 'कमल सरोवर व साँझ का सितार',
    defaultCaption: 'सुनहरे सूर्यास्त के सामने दालान के स्तंभ से टिका सितार, कमल ताल और उठता धूप-धुआँ।',
  },
  {
    key: 'jasmine',
    url: '/src/assets/images/scenery_jasmine_night_1796575936194.jpg',
    themeSummary: 'Moonlit haveli terrace wall draped in blooming white night jasmine vines under deep starry indigo sky, romance, quiet night breeze, tenderness',
    defaultTitle: 'रातरानी आँगन व अर्धचंद्र',
    defaultCaption: 'नीले तारों भरी रात में रातरानी की बेलों से सजा आँगन और आधी खुली खिड़की की गर्माहट।',
  },
  {
    key: 'dunes',
    url: '/src/assets/images/scenery_desert_dunes_dusk_1796575936596.jpg',
    themeSummary: 'Vast wind-carved desert sand dunes at dusty rose twilight with distant caravan silhouettes, boundless expanse, struggle, wandering soul, deep philosophy',
    defaultTitle: 'रेगिस्तान के टीले व दूर काफ़िला',
    defaultCaption: 'ढलती साँझ के मरुस्थल में हवा की लकीरें और क्षितिज पर धुँधला होता ऊँटों का काफ़िला।',
  },
  {
    key: 'teastall',
    url: '/src/assets/images/scenery_tea_stall_mist_1796575938865.jpg',
    themeSummary: 'Rustic wayside Indian tea stall under misty banyan tree at winter dawn with glowing embers and clay kulhads, everyday humanity, warmth amidst cold world',
    defaultTitle: 'भोर की धुंध व कुल्हड़ चाय',
    defaultCaption: 'सर्द कोहरे में बरगद तले दहकते चूल्हे पर केतली, मिट्टी के कुल्हड़ और भोर की खामोशी।',
  },
  {
    key: 'banyanbells',
    url: '/src/assets/images/scenery_banyan_temple_bells_1796575938689.jpg',
    themeSummary: 'Ancient stone courtyard with hanging bronze bells beneath banyan roots at crimson sunset and drifting incense mist, devotion, timeless faith, inner peace',
    defaultTitle: 'बरगद की शाख़ें व साँझ की घंटियाँ',
    defaultCaption: 'अस्त होते सूरज की लाली में प्राचीन बरगद पर टँगी काँस्य घंटियाँ और उठती धूप की सुगंध।',
  },
];

const SCENE_MAP = new Map(PAINTERLY_SCENES.map((s) => [s.key, s]));

async function callGeminiWithRetry<T>(fn: () => Promise<T>, maxRetries = 1): Promise<T> {
  let lastErr: unknown;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (err) {
      lastErr = err;
      if (attempt < maxRetries) {
        const delayMs = 450 * Math.pow(2, attempt);
        await new Promise((resolve) => setTimeout(resolve, delayMs));
      }
    }
  }
  throw lastErr;
}

async function generateWithFallback(
  params: Omit<Parameters<typeof ai.models.generateContent>[0], 'model'>
) {
  try {
    const primaryPromise = ai.models.generateContent({
      ...params,
      model: 'gemini-4-hydrogen',
    });
    const timeoutPromise = new Promise<never>((_, reject) =>
      setTimeout(() => reject(Object.assign(new Error('Primary model timeout'), { status: 503 })), 10000)
    );
    return await Promise.race([primaryPromise, timeoutPromise]);
  } catch (err) {
    const status = (err as { status?: number })?.status;
    if (status === 503 || status === 429 || (err instanceof Error && (err.message.includes('503') || err.message.includes('timeout')))) {
      return await callGeminiWithRetry(
        () =>
          ai.models.generateContent({
            ...params,
            model: 'gemini-3.1-flash-lite',
            config: {
              ...params.config,
              thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
            },
          }),
        1
      );
    }
    throw err;
  }
}

function extractJson<T>(rawText: string | undefined, fallback = '{}'): T {
  const cleaned = (rawText ?? fallback)
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
  return JSON.parse(cleaned || fallback) as T;
}

const VAULT_SESSION_SECRET =
  process.env.SESSION_SECRET && process.env.SESSION_SECRET.length >= 16
    ? process.env.SESSION_SECRET
    : crypto.randomBytes(32).toString('hex');

const DEFAULT_ARCHIVE_SALT = '36cc6a52e1a8a0fa826d4cfe9b7f726c';
const ARCHIVE_PASSCODE_HASHES = [
  '2ebc0da9435fbd277dc7c050dd69c7b81a8670bdf0ee22ad2184ac9a28e4c69b0068d125e9c3f0f747aea401f9396bdfb5b6a9c34d2cfe28006982e01f9c5f45',
  '757899c358b409c40ce0c368536ee4ba0fcd2e0c9b65f9a3883a4489a7f07d3b58becd442b7c46c3d9134514bb028848c806e41a85c60bc54c9a415526b3a579',
  '59ab1afef0bdaeab5e2842f0293d6d754f1ac1df6118e1d810d50bc1fb64cc1c3fd476b2401ac86c2511322d766d072c3c249783d70c018400616c849805f249',
  '3a7b054893e6935bbbca5c4bceabb06bdea4649b5f7bdd8cc199538e85051da43272ac7539944076e34f71d6f625320213e642231e0b20319000ad3e54d3e52b',
  'd1b40e191e3e001cb6acc614fc53f3b70d845a0e42ff5941e7c2ec5fa6fd7d9a027e67fc048e720580c49f05105102b8f1f15cc554c12a4ec7c34f6bb34e5194',
];

const AYUSH_FOLDER_PASSCODE_HASHES = [
  '08abe973e403d7d4b61b3dd2a0aca6e5842532fa5b77f2e4b591376ad5abf0db7d9ebf5c54f7a9d483d4d46bc97ed5bed935633af4c6e23a3613cc969bd4d160',
  '3a7b054893e6935bbbca5c4bceabb06bdea4649b5f7bdd8cc199538e85051da43272ac7539944076e34f71d6f625320213e642231e0b20319000ad3e54d3e52b',
  'd1b40e191e3e001cb6acc614fc53f3b70d845a0e42ff5941e7c2ec5fa6fd7d9a027e67fc048e720580c49f05105102b8f1f15cc554c12a4ec7c34f6bb34e5194',
];

type VaultScope = 'private-archive' | 'ayush-folder';

const vaultAttempts = new Map<string, { count: number; resetAt: number }>();

function verifyArchivePasscode(candidate: string, scope: VaultScope = 'private-archive'): boolean {
  const normalized = candidate.trim().toLowerCase();
  if (!normalized) return false;
  const derived = crypto.scryptSync(normalized, DEFAULT_ARCHIVE_SALT, 64);
  const hashes = scope === 'ayush-folder' ? AYUSH_FOLDER_PASSCODE_HASHES : ARCHIVE_PASSCODE_HASHES;
  let matched = 0;
  for (const expectedHex of hashes) {
    const expected = Buffer.from(expectedHex, 'hex');
    if (derived.length === expected.length && crypto.timingSafeEqual(derived, expected)) {
      matched |= 1;
    }
  }
  return matched === 1;
}

function issueVaultToken(scope: VaultScope = 'private-archive'): string {
  const payload = JSON.stringify({ scope, iat: Date.now() });
  const encoded = Buffer.from(payload, 'utf8').toString('base64url');
  const sig = crypto
    .createHmac('sha256', VAULT_SESSION_SECRET)
    .update(encoded)
    .digest('base64url');
  return `${encoded}.${sig}`;
}

function verifyVaultToken(token: string | undefined, expectedScope: VaultScope = 'private-archive'): boolean {
  if (!token || !token.includes('.')) return false;
  const [encoded, sig] = token.split('.');
  if (!encoded || !sig) return false;
  const expectedSig = crypto
    .createHmac('sha256', VAULT_SESSION_SECRET)
    .update(encoded)
    .digest('base64url');
  const a = Buffer.from(sig, 'utf8');
  const b = Buffer.from(expectedSig, 'utf8');
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return false;
  try {
    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as {
      scope?: string;
      iat?: number;
    };
    const twelveHoursMs = 12 * 60 * 60 * 1000;
    return (
      parsed.scope === expectedScope &&
      typeof parsed.iat === 'number' &&
      Date.now() - parsed.iat < twelveHoursMs
    );
  } catch {
    return false;
  }
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, aiReady: Boolean(process.env.GEMINI_API_KEY) });
  });

  app.post('/api/vault/unlock', (req, res) => {
    const rawBody = (req.body as { passcode?: unknown; scope?: unknown } | undefined) ?? {};
    const scope: VaultScope = rawBody.scope === 'ayush-folder' ? 'ayush-folder' : 'private-archive';
    const clientIp = `${req.ip || 'local'}:${scope}`;
    const now = Date.now();
    const record = vaultAttempts.get(clientIp);
    if (record && record.resetAt > now && record.count >= 20) {
      res.status(429).json({
        unlocked: false,
        error: 'बहुत अधिक प्रयास हो चुके हैं। कृपया कुछ मिनट बाद पुनः प्रयास करें।',
      });
      return;
    }

    const candidate = typeof rawBody.passcode === 'string' ? rawBody.passcode.trim() : '';

    if (!candidate || candidate.length > 128) {
      res.status(400).json({
        unlocked: false,
        error: 'कृपया पासवर्ड दर्ज करें।',
      });
      return;
    }

    if (!verifyArchivePasscode(candidate, scope)) {
      const nextCount = record && record.resetAt > now ? record.count + 1 : 1;
      vaultAttempts.set(clientIp, {
        count: nextCount,
        resetAt: record && record.resetAt > now ? record.resetAt : now + 10 * 60 * 1000,
      });
      res.status(401).json({
        unlocked: false,
        error: 'गलत पासवर्ड — कृपया सही पासवर्ड दर्ज करें।',
      });
      return;
    }

    vaultAttempts.delete(clientIp);
    res.json({ unlocked: true, token: issueVaultToken(scope) });
  });

  app.get('/api/vault/status', (req, res) => {
    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
    const scope: VaultScope = req.query.scope === 'ayush-folder' ? 'ayush-folder' : 'private-archive';
    res.json({ unlocked: verifyVaultToken(token, scope) });
  });

  // --- API: Poetic Analysis & Farhang (Hindi/Urdu Lexicon) ---
  app.post('/api/poems/analyze', async (req, res) => {
    try {
      const { title, poetName, form, language, lines } = req.body ?? {};
      if (!title || !Array.isArray(lines) || lines.length === 0) {
        res.status(400).json({ error: 'कविता का शीर्षक और पंक्तियाँ आवश्यक हैं।' });
        return;
      }

      const poemText = lines.slice(0, 60).join('\n');
      const response = await generateWithFallback({
        contents: `निम्नलिखित ${language || 'हिंदी/उर्दू'} ${form || 'कविता'} का गहन साहित्यिक विश्लेषण शुद्ध और सुरुचिपूर्ण हिंदी (देवनागरी) में प्रस्तुत करें:\n\nशीर्षक: ${title}\nकवि: ${poetName || 'अज्ञात'}\n\n${poemText}`,
        config: {
            systemInstruction:
              'आप एक प्रबुद्ध हिंदी एवं उर्दू साहित्य के मर्मज्ञ आलोचक हैं। सभी उत्तर केवल शुद्ध, सरल और संवेदनशील हिंदी (देवनागरी) में दें। कठिन उर्दू या तत्सम शब्दों का स्पष्ट अर्थ फ़रहंग में शामिल करें।',
            thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                bhavarth: {
                  type: Type.STRING,
                  description: 'कविता का मूल भावार्थ और केंद्रीय संवेदना (3 से 5 वाक्य, हिंदी में)',
                },
                ras: {
                  type: Type.STRING,
                  description: 'प्रमुख रस एवं मनोभाव (जैसे: शृंगार, करुण, शांत, विप्रलंभ)',
                },
                chhandCraft: {
                  type: Type.STRING,
                  description: 'छंद, बहर, तुक, रदीफ़-क़ाफ़िया और शिल्प की संक्षिप्त व्याख्या',
                },
                alankar: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      name: { type: Type.STRING },
                      explanation: { type: Type.STRING },
                    },
                  },
                  description: 'कविता में प्रयुक्त प्रमुख अलंकार व बिंब (2 से 4)',
                },
                farhang: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      word: { type: Type.STRING },
                      meaning: { type: Type.STRING },
                    },
                  },
                  description: 'कविता के 3 से 6 कठिन उर्दू/हिंदी शब्दों के अर्थ',
                },
              },
            },
          },
      });

      const parsed = extractJson<Record<string, unknown>>(response.text, '{}');
      res.json(parsed);
    } catch (err) {
      console.error('Error analyzing poem:', err);
      res.status(500).json({ error: 'काव्य विश्लेषण तैयार करने में त्रुटि हुई। कृपया पुनः प्रयास करें।' });
    }
  });

  // --- API: AI Verse Analyzer -> 4 Fresh High-Quality Painterly Scenery Options ---
  app.post('/api/scenery/compose', async (req, res) => {
    try {
      const { title, form, moods, lines, excludeKeys, variationSeed } = req.body ?? {};
      const cleanLines = Array.isArray(lines)
        ? lines.map((l: unknown) => String(l).trim()).filter(Boolean)
        : [];
      const cleanTitle = typeof title === 'string' ? title.trim() : '';
      const rawExclude = Array.isArray(excludeKeys) ? excludeKeys.map(String) : [];
      const seedNum = typeof variationSeed === 'number' ? variationSeed : 0;

      if (cleanLines.length === 0) {
        res.status(400).json({
          error: 'पंक्तियों का विश्लेषण करने के लिए कृपया कविता की कम से कम एक पंक्ति लिखें।',
        });
        return;
      }

      const excludeSet = new Set(rawExclude);
      let candidateScenes = PAINTERLY_SCENES.filter((s) => !excludeSet.has(s.key));
      if (candidateScenes.length < 4) {
        const recentFour = new Set(rawExclude.slice(-4));
        const restPool = PAINTERLY_SCENES.filter((s) => !recentFour.has(s.key) && excludeSet.has(s.key));
        candidateScenes = [...candidateScenes, ...restPool];
      }

      const poemText = cleanLines.slice(0, 40).join('\n');
      const moodList = Array.isArray(moods) ? moods.join(', ') : '';
      const galleryCatalog = candidateScenes.map((s) => `- ${s.key}: ${s.themeSummary}`).join('\n');

      const response = await generateWithFallback({
        contents: `निम्नलिखित कविता की पंक्तियों, भाव, दर्द/उल्लास और बिंबों को गहराई से पढ़ें (रचनात्मक चक्र #${seedNum + 1}):\n\nशीर्षक: ${cleanTitle || 'शीर्षकहीन कविता'}\nविधा: ${form || 'कविता'}\nमूड/रस: ${moodList || 'शांत'}\n\nपंक्तियाँ:\n${poemText}\n\nइस बार के लिए उपलब्ध जल-रंग (watercolor & ink-wash) चित्रों की सूची:\n${galleryCatalog}\n\nकेवल ऊपर दी गई सूची में से ही सबसे उपयुक्त **4 अलग-अलग** चित्र ('key') चुनें (हर बार नए और ताज़ा दृष्टिकोण से)। प्रत्येक विकल्प के लिए इस कविता की पंक्तियों के अनुरूप एक मौलिक हिंदी शीर्षक, काव्यात्मक विवरण (sceneryCaption), और यह दृश्य इन पंक्तियों से क्यों मेल खाता है उसका 1 संक्षिप्त कारण लिखें।`,
        config: {
          systemInstruction:
            'आप शब्दसंध्या पत्रिका के वरिष्ठ कला-निदेशक एवं काव्य-मर्मज्ञ हैं। आपका कार्य कवि की पंक्तियों की गहराई समझकर दी गई उपलब्ध सूची में से ४ भिन्न, अनदेखे और सर्वाधिक उपयुक्त जल-रंग चित्रों का चयन करना और प्रत्येक के लिए कविता से जुड़ा मौलिक, मर्मस्पर्शी हिंदी विवरण लिखना है। चारों विकल्पों में अलग-अलग key होनी चाहिए।',
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              options: {
                type: Type.ARRAY,
                description: 'Exactly 4 distinct painterly scenery options from the provided catalog.',
                items: {
                  type: Type.OBJECT,
                  properties: {
                    key: {
                      type: Type.STRING,
                      enum: candidateScenes.map((s) => s.key),
                    },
                    title: {
                      type: Type.STRING,
                      description: '3 से 6 शब्दों का काव्यात्मक दृश्य शीर्षक (हिंदी में)',
                    },
                    sceneryCaption: {
                      type: Type.STRING,
                      description: 'कविता की पंक्तियों से जुड़ता हुआ 1-2 वाक्यों का सुंदर हिंदी दृश्य विवरण',
                    },
                    reason: {
                      type: Type.STRING,
                      description: 'यह दृश्य कविता की किन पंक्तियों/भावों से मेल खाता है (1 संक्षिप्त हिंदी वाक्य)',
                    },
                  },
                },
              },
            },
          },
        },
      });

      const parsed = extractJson<{
        options?: Array<{ key?: string; title?: string; sceneryCaption?: string; reason?: string }>;
      }>(response.text, '{"options":[]}');

      const candidateMap = new Map(candidateScenes.map((s) => [s.key, s]));
      const usedKeys = new Set<string>();
      const finalOptions: Array<{
        key: string;
        title: string;
        sceneryCaption: string;
        sceneryUrl: string;
        reason: string;
      }> = [];

      if (Array.isArray(parsed.options)) {
        for (const item of parsed.options) {
          const meta = item.key ? candidateMap.get(item.key) : undefined;
          if (!meta || usedKeys.has(meta.key)) continue;
          usedKeys.add(meta.key);
          finalOptions.push({
            key: meta.key,
            title: (item.title || meta.defaultTitle).trim().slice(0, 80),
            sceneryCaption: (item.sceneryCaption || meta.defaultCaption).trim().slice(0, 260),
            sceneryUrl: meta.url,
            reason: (item.reason || 'कविता की पंक्तियों के आंतरिक भाव से स्वाभाविक मेल।').trim().slice(0, 180),
          });
          if (finalOptions.length === 4) break;
        }
      }

      const rotatedCandidates = [
        ...candidateScenes.slice(seedNum % candidateScenes.length),
        ...candidateScenes.slice(0, seedNum % candidateScenes.length),
      ];
      for (const fallbackScene of [...rotatedCandidates, ...PAINTERLY_SCENES]) {
        if (finalOptions.length >= 4) break;
        if (usedKeys.has(fallbackScene.key)) continue;
        usedKeys.add(fallbackScene.key);
        finalOptions.push({
          key: fallbackScene.key,
          title: fallbackScene.defaultTitle,
          sceneryCaption: fallbackScene.defaultCaption,
          sceneryUrl: fallbackScene.url,
          reason: 'कविता के समग्र वातावरण और संवेदना के अनुरूप नया कलात्मक दृश्य विकल्प।',
        });
      }

      const primary = finalOptions[0];
      res.json({
        options: finalOptions,
        sceneryCaption: primary.sceneryCaption,
        sceneryMood: primary.key,
        sceneryUrl: primary.sceneryUrl,
      });
    } catch (err) {
      console.error('Error composing scenery options:', err);
      res.status(500).json({ error: 'पंक्तियों के अनुसार दृश्य सुझाव तैयार करने में समस्या आई। कृपया पुनः प्रयास करें।' });
    }
  });

  // --- API: Hinglish / Roman Hindi -> Pure Devanagari Script Transliteration ---
  app.post('/api/poems/transliterate', async (req, res) => {
    try {
      const { title, lines } = req.body ?? {};
      const cleanTitle = typeof title === 'string' ? title.trim() : '';
      const cleanLines = Array.isArray(lines) ? lines.map((l: unknown) => String(l)) : [];

      if (!cleanTitle && cleanLines.every((l) => !l.trim())) {
        res.status(400).json({ error: 'हिंदी देवनागरी में बदलने के लिए कृपया पहले शीर्षक या पंक्तियाँ लिखें।' });
        return;
      }

      const response = await generateWithFallback({
        contents: `नीचे दिए गए रोमन-हिंदी (Hinglish) कविता शीर्षक और पंक्तियों को शुद्ध, स्वाभाविक हिंदी देवनागरी लिपि में बदलें। शब्दों का अर्थ या कविता का भाव न बदलें—केवल अंग्रेज़ी अक्षरों (Roman script) में लिखे हिंदी/उर्दू शब्दों को सही वर्तनी और मात्राओं के साथ देवनागरी हिंदी में लिखें (जैसे "Peeda apne man ki" -> "पीड़ा अपने मन की", "Sabne apni marzi thopi" -> "सबने अपनी मर्ज़ी थोपी", "duze ki man ki peeda kaun jane" -> "दूजे की मन की पीड़ा कौन जाने")। पंक्तियों की संख्या बिल्कुल बराबर रखें।\n\nशीर्षक: ${cleanTitle}\nपंक्तियाँ (JSON array):\n${JSON.stringify(cleanLines)}`,
        config: {
          systemInstruction:
            'आप एक कुशल हिंदी-उर्दू काव्य लिप्यंतरण विशेषज्ञ हैं। आप रोमन अक्षरों में लिखी हिंदी/हिंग्लिश कविता का सटीक देवनागरी लिप्यंतरण करते हैं।',
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              titleHindi: { type: Type.STRING },
              linesHindi: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
            },
          },
        },
      });

      const parsed = extractJson<{ titleHindi?: string; linesHindi?: string[] }>(response.text, '{}');
      res.json({
        titleHindi: typeof parsed.titleHindi === 'string' ? parsed.titleHindi : cleanTitle,
        linesHindi: Array.isArray(parsed.linesHindi) && parsed.linesHindi.length === cleanLines.length
          ? parsed.linesHindi.map((l) => String(l))
          : cleanLines,
      });
    } catch (err) {
      console.error('Error transliterating poem:', err);
      res.status(500).json({ error: 'देवनागरी लिप्यंतरण में समस्या आई। कृपया पुनः प्रयास करें।' });
    }
  });

  // --- API: Personalized Reading List Curator ---
  app.post('/api/poems/match', async (req, res) => {
    try {
      const { preferredMoods, preferredForms, poems } = req.body ?? {};
      if (!Array.isArray(poems) || poems.length === 0) {
        res.json({ recommendations: [] });
        return;
      }

      const compactCatalog = poems.slice(0, 20).map((p: { id: string; title: string; poetName: string; form: string; moods: string[] }) => ({
        id: p.id,
        title: p.title,
        poetName: p.poetName,
        form: p.form,
        moods: p.moods,
      }));

      const response = await generateWithFallback({
        contents: `पाठक की रुचियाँ:\nपसंदीदा मूड/रस: ${(preferredMoods || []).join(', ') || 'शांत, विरह'}\nपसंदीदा शैलियाँ: ${(preferredForms || []).join(', ') || 'ग़ज़ल, मुक्तछंद'}\n\nउपलब्ध कविताएँ:\n${JSON.stringify(compactCatalog)}\n\nपाठक की रुचि के अनुसार शीर्ष 4 कविताओं को क्रमबद्ध करें और प्रत्येक के लिए 1 संक्षिप्त, आत्मीय हिंदी कारण लिखें।`,
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              recommendations: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    poemId: { type: Type.STRING },
                    reason: { type: Type.STRING },
                  },
                },
              },
            },
          },
        },
      });

      const parsed = extractJson<{ recommendations?: unknown[] }>(
        response.text,
        '{"recommendations":[]}'
      );
      res.json({
        recommendations: Array.isArray(parsed.recommendations) ? parsed.recommendations : [],
      });
    } catch (err) {
      console.error('Error matching reading list:', err);
      res.status(500).json({ error: 'व्यक्तिगत पठन सूची सँवारने में त्रुटि हुई।' });
    }
  });

  // --- API: Hindi Voice Recitation (Gemini 3.8 Flash Lite TTS, v1beta) ---
  app.post('/api/audio/recite', async (req, res) => {
    try {
      const { text, kind, voiceName, speechStyle } = req.body ?? {};
      const cleanText = typeof text === 'string' ? text.trim().slice(0, 2600) : '';
      if (!cleanText) {
        res.status(400).json({ error: 'वाचन के लिए पाठ आवश्यक है।' });
        return;
      }

      const allowedVoices = new Set(['Kore', 'Charon', 'Puck', 'Fenrir', 'Zephyr']);
      const chosenVoice =
        typeof voiceName === 'string' && allowedVoices.has(voiceName) ? voiceName : 'Kore';
      const speechKind = kind === 'story' ? 'story' : 'poem';
      const customStyle =
        typeof speechStyle === 'string' && speechStyle.trim().length > 4
          ? speechStyle.trim().slice(0, 420)
          : '';
      const stylePrompt =
        customStyle ||
        (speechKind === 'story'
          ? 'Warm, gentle, expressive Hindi storyteller reading a literary evening tale with calm pauses.'
          : 'Soulful, unhurried, deeply expressive Hindi-Urdu poet reciting a nazm or ghazal at an intimate evening mushaira with natural pauses between lines.');

      const cacheKey = `${speechKind}:${chosenVoice}:${stylePrompt}:${cleanText}`;

      const cachedBase64 = ttsAudioCache.get(cacheKey);
      if (cachedBase64) {
        res.json({ audioBase64: cachedBase64, mimeType: 'audio/wav', source: 'gemini-tts-cache' });
        return;
      }

      const ttsResponse = await ttsAi.models.generateContent({
        model: 'gemini-3.8-flash-lite-tts',
        contents: [
          {
            role: 'user',
            parts: [
              {
                text: cleanText,
                speechMetadata: {
                  style: stylePrompt,
                },
              },
            ],
          },
        ],
        config: {
          responseModalities: ['AUDIO'],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName: chosenVoice },
            },
          },
        },
      });

      const base64Audio =
        ttsResponse.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;

      if (!base64Audio) {
        res.status(502).json({ error: 'स्वर तैयार नहीं हो सका।' });
        return;
      }

      if (ttsAudioCache.size >= 40) {
        const firstKey = ttsAudioCache.keys().next().value;
        if (firstKey) ttsAudioCache.delete(firstKey);
      }
      ttsAudioCache.set(cacheKey, base64Audio);

      res.json({
        audioBase64: base64Audio,
        mimeType: 'audio/wav',
        source: 'gemini-tts',
      });
    } catch (err) {
      console.error('Error generating TTS audio:', err);
      res.status(500).json({ error: 'हिंदी वाचन तैयार करने में त्रुटि हुई।' });
    }
  });

  const server = http.createServer(app);

  // --- Real-Time WebSocket Room Presence & Focus Sync ---
  interface ReaderPresence {
    clientId: string;
    userId: string;
    displayName: string;
    poemId: string;
    lineIndex: number;
    isTyping: boolean;
  }

  const wss = new WebSocketServer({ noServer: true });
  const clientsMap = new Map<WebSocket, ReaderPresence>();

  function broadcastRoomState(poemId: string) {
    const readers: Array<{
      clientId: string;
      userId: string;
      displayName: string;
      lineIndex: number;
      isTyping: boolean;
    }> = [];

    for (const [, info] of clientsMap.entries()) {
      if (info.poemId === poemId) {
        readers.push({
          clientId: info.clientId,
          userId: info.userId,
          displayName: info.displayName,
          lineIndex: info.lineIndex,
          isTyping: info.isTyping,
        });
      }
    }

    const payload = JSON.stringify({
      type: 'room:presence',
      poemId,
      readers,
    });

    for (const [ws, info] of clientsMap.entries()) {
      if (info.poemId === poemId && ws.readyState === WebSocket.OPEN) {
        ws.send(payload);
      }
    }
  }

  server.on('upgrade', (req, socket, head) => {
    if (req.url === '/ws') {
      wss.handleUpgrade(req, socket, head, (ws) => {
        wss.emit('connection', ws, req);
      });
    }
  });

  wss.on('connection', (ws) => {
    const clientId = Math.random().toString(36).slice(2, 10);

    ws.on('message', (raw) => {
      try {
        const msg = JSON.parse(raw.toString());
        if (msg.type === 'room:join' && typeof msg.poemId === 'string') {
          const prev = clientsMap.get(ws);
          const prevPoemId = prev?.poemId;
          clientsMap.set(ws, {
            clientId,
            userId: String(msg.userId || clientId),
            displayName: String(msg.displayName || 'अतिथि पाठक').slice(0, 60),
            poemId: msg.poemId,
            lineIndex: typeof msg.lineIndex === 'number' ? msg.lineIndex : -1,
            isTyping: false,
          });
          if (prevPoemId && prevPoemId !== msg.poemId) {
            broadcastRoomState(prevPoemId);
          }
          broadcastRoomState(msg.poemId);
        } else if (msg.type === 'room:focus') {
          const info = clientsMap.get(ws);
          if (info) {
            info.lineIndex = typeof msg.lineIndex === 'number' ? msg.lineIndex : -1;
            broadcastRoomState(info.poemId);
          }
        } else if (msg.type === 'room:typing') {
          const info = clientsMap.get(ws);
          if (info) {
            info.isTyping = Boolean(msg.isTyping);
            if (typeof msg.lineIndex === 'number') {
              info.lineIndex = msg.lineIndex;
            }
            broadcastRoomState(info.poemId);
          }
        } else if (msg.type === 'room:leave') {
          const info = clientsMap.get(ws);
          if (info) {
            const leftPoemId = info.poemId;
            clientsMap.delete(ws);
            broadcastRoomState(leftPoemId);
          }
        }
      } catch {
        // Ignore malformed WS payloads
      }
    });

    ws.on('close', () => {
      const info = clientsMap.get(ws);
      if (info) {
        const leftPoemId = info.poemId;
        clientsMap.delete(ws);
        broadcastRoomState(leftPoemId);
      }
    });
  });

  // --- Vite / Static Serving ---
  if (process.env.NODE_ENV !== 'production') {
    app.get('/manifest.webmanifest', (_req, res) => {
      res.type('application/manifest+json').json({
        id: '/',
        name: 'शब्दसंध्या — हिंदी काव्य व साहित्य',
        short_name: 'शब्दसंध्या',
        description:
          'हिंदी एवं उर्दू कविताएँ, सचित्र कहानियाँ और सादा वाचन मंच।',
        theme_color: '#9A3412',
        background_color: '#FBF7F0',
        display: 'standalone',
        start_url: '/',
        scope: '/',
        lang: 'hi',
        icons: [
          { src: '/pwa-192x192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
          { src: '/pwa-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
          { src: '/pwa-maskable-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      });
    });

    app.get('/dev-sw.js', (_req, res) => {
      res
        .type('application/javascript')
        .send(
          'self.addEventListener("install",()=>self.skipWaiting());self.addEventListener("activate",()=>self.registration.unregister());'
        );
    });

    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`ShabdSandhya server running on http://localhost:${PORT}`);
  });
}

startServer();
