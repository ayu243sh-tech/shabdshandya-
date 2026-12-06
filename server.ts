import 'dotenv/config';
import express from 'express';
import http from 'http';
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

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, aiReady: Boolean(process.env.GEMINI_API_KEY) });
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

  // --- API: AI Verse Analyzer -> 4 High-Quality Painterly Scenery Options ---
  app.post('/api/scenery/compose', async (req, res) => {
    try {
      const { title, form, moods, lines } = req.body ?? {};
      const cleanLines = Array.isArray(lines)
        ? lines.map((l: unknown) => String(l).trim()).filter(Boolean)
        : [];
      const cleanTitle = typeof title === 'string' ? title.trim() : '';

      if (cleanLines.length === 0) {
        res.status(400).json({
          error: 'पंक्तियों का विश्लेषण करने के लिए कृपया कविता की कम से कम एक पंक्ति लिखें।',
        });
        return;
      }

      const poemText = cleanLines.slice(0, 40).join('\n');
      const moodList = Array.isArray(moods) ? moods.join(', ') : '';
      const galleryCatalog = PAINTERLY_SCENES.map((s) => `- ${s.key}: ${s.themeSummary}`).join('\n');

      const response = await generateWithFallback({
        contents: `निम्नलिखित कविता की पंक्तियों, भाव, दर्द/उल्लास और बिंबों को गहराई से पढ़ें:\n\nशीर्षक: ${cleanTitle || 'शीर्षकहीन कविता'}\nविधा: ${form || 'कविता'}\nमूड/रस: ${moodList || 'शांत'}\n\nपंक्तियाँ:\n${poemText}\n\nउपलब्ध उच्च-गुणवत्ता वाले जल-रंग (watercolor & ink-wash) चित्र:\n${galleryCatalog}\n\nकविता की पंक्तियों के भाव के अनुसार सबसे उपयुक्त **4 अलग-अलग** चित्र ('key') चुनें (पहले स्थान पर सबसे सटीक मैच)। प्रत्येक विकल्प के लिए कविता से जुड़ा एक संक्षिप्त हिंदी शीर्षक, काव्यात्मक विवरण (sceneryCaption), और यह दृश्य इन पंक्तियों से क्यों मेल खाता है उसका 1 संक्षिप्त कारण लिखें।`,
        config: {
            systemInstruction:
              'आप शब्दसंध्या पत्रिका के वरिष्ठ कला-निदेशक एवं काव्य-मर्मज्ञ हैं। आपका कार्य कवि की पंक्तियों की गहराई समझकर उपलब्ध १२ हस्तनिर्मित जल-रंग चित्रों में से ४ सर्वाधिक उपयुक्त व भिन्न चित्रों का चयन करना और प्रत्येक के लिए मर्मस्पर्शी, स्वाभाविक हिंदी विवरण लिखना है। चारों विकल्पों में अलग-अलग key होनी चाहिए।',
            thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                options: {
                  type: Type.ARRAY,
                  description: 'Exactly 4 distinct painterly scenery options ranked from best match to 4th best match.',
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      key: {
                        type: Type.STRING,
                        enum: PAINTERLY_SCENES.map((s) => s.key),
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
          const meta = item.key ? SCENE_MAP.get(item.key) : undefined;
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

      // Guarantee 4 distinct painterly options even if the model returns duplicates or fewer items
      for (const fallbackScene of PAINTERLY_SCENES) {
        if (finalOptions.length >= 4) break;
        if (usedKeys.has(fallbackScene.key)) continue;
        usedKeys.add(fallbackScene.key);
        finalOptions.push({
          key: fallbackScene.key,
          title: fallbackScene.defaultTitle,
          sceneryCaption: fallbackScene.defaultCaption,
          sceneryUrl: fallbackScene.url,
          reason: 'कविता के समग्र वातावरण और संवेदना के अनुरूप कलात्मक दृश्य विकल्प।',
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
